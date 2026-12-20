import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import multer from 'multer';
import PDFDocument from 'pdfkit';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

import { db, getDbMode } from './db.js';
import { getApps } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { seedFirestoreIfEmpty } from './seed.js';
import {
  analyzeLeafBuffer,
  answerVoiceQueryGrounded,
  computeIrrigationAdvisory,
  fetchOpenMeteoWeather,
  getCropImage,
  predictPestRisk,
  recommendCrops,
} from './agriEngine.js';

const PORT = Number(process.env.PORT || 8000);
const JWT_SECRET = process.env.JWT_SECRET || 'kisan-alert-node-secret-2026';
const UPLOAD_DIR = path.join(import.meta.dirname, '..', 'uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const MALLANNA_FONT_PATH = path.join(import.meta.dirname, 'fonts', 'Mallanna-Regular.ttf');
const TIRO_HINDI_FONT_PATH = path.join(import.meta.dirname, 'fonts', 'TiroDevanagariHindi-Regular.ttf');

function applyPdfFont(doc, lang, bold = false) {
  if (lang === 'te' && fs.existsSync(MALLANNA_FONT_PATH)) {
    doc.font(MALLANNA_FONT_PATH);
  } else if (lang === 'hi' && fs.existsSync(TIRO_HINDI_FONT_PATH)) {
    doc.font(TIRO_HINDI_FONT_PATH);
  } else {
    doc.font(bold ? 'Helvetica-Bold' : 'Helvetica');
  }
}

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

const app = express();
app.use(cors({ origin: true, credentials: true }));
app.use(express.json());
app.use('/uploads', express.static(UPLOAD_DIR));

const RATE_LIMIT_MAX = Number(process.env.RATE_LIMIT_MAX || 120);
const rateHits = new Map();
app.use('/api', (req, res, next) => {
  const ip = req.ip || 'unknown';
  const now = Date.now();
  const hits = (rateHits.get(ip) || []).filter((t) => now - t < 60000);
  if (hits.length >= RATE_LIMIT_MAX) {
    logAudit({ action: 'RATE_LIMIT_EXCEEDED', resource: req.originalUrl, status_code: 429 });
    return res.status(429).json({ detail: 'Too many requests. Please slow down and try again shortly.' });
  }
  hits.push(now);
  rateHits.set(ip, hits);
  next();
});

async function logAudit({ action, resource, user_id = null, user_role = null, status_code = 200, details = {} }) {
  try {
    await db.collection('audit_logs').add({
      action,
      resource,
      user_id,
      user_role,
      status_code,
      details,
      created_at: new Date().toISOString(),
    });
  } catch {
    // ignore
  }
}

async function authMiddleware(req, res, next) {
  const auth = req.headers.authorization || '';
  if (!auth.startsWith('Bearer ')) {
    return res.status(401).json({ detail: 'Authentication required' });
  }
  try {
    const payload = jwt.verify(auth.slice(7), JWT_SECRET);
    const snap = await db.collection('users').doc(payload.sub).get();
    if (!snap.exists || snap.data().is_active === false) {
      return res.status(401).json({ detail: 'User not found or inactive' });
    }
    req.user = { id: snap.id, ...snap.data() };
    next();
  } catch {
    return res.status(401).json({ detail: 'Invalid or expired token' });
  }
}

function requireRole(...roles) {
  return async (req, res, next) => {
    await authMiddleware(req, res, async () => {
      if (!roles.includes(req.user.role)) {
        await logAudit({
          action: 'UNAUTHORIZED_ACCESS',
          resource: req.originalUrl,
          user_id: req.user.id,
          user_role: req.user.role,
          status_code: 403,
        });
        return res.status(403).json({ detail: `Access denied. Required role: ${roles.join(', ')}` });
      }
      next();
    });
  };
}

function serializeUser(u) {
  return {
    id: u.id,
    farmer_code: u.farmer_code || '',
    name: u.name,
    email: u.email,
    mobile: u.mobile || '',
    role: u.role,
    language: u.language || 'en',
    is_active: u.is_active !== false,
    onboarding_completed: Boolean(u.onboarding_completed),
    created_at: u.created_at,
  };
}

async function generateUnique4DigitCode() {
  const [usersSnap, farmersSnap] = await Promise.all([
    db.collection('users').get(),
    db.collection('farmers').get(),
  ]);
  const existing = new Set([
    ...usersSnap.docs.map((d) => String(d.data().farmer_code || '')),
    ...farmersSnap.docs.map((d) => String(d.data().code || d.id || '')),
  ]);
  for (let attempt = 0; attempt < 100; attempt++) {
    const code = String(Math.floor(1000 + Math.random() * 9000));
    if (!existing.has(code)) return code;
  }
  return String(Math.floor(1000 + (Date.now() % 9000)));
}

async function syncToSarvamFarmersCollection(userObj, profileObj = {}, primaryCrop = '') {
  const code = userObj?.farmer_code;
  if (!code || userObj?.role !== 'farmer') return;
  const ref = db.collection('farmers').doc(String(code));
  const snap = await ref.get();

  const payload = {
    code: String(code),
    name: userObj.name || '',
    phone: userObj.mobile || '',
    district: profileObj.district || '',
    village: profileObj.village || '',
    soil: profileObj.soil_type || 'loamy',
    acres: Number(profileObj.total_land_acres || 2),
    crop: primaryCrop || '',
  };

  if (!snap.exists) {
    await ref.set({ ...payload, createdAt: new Date() });
  } else {
    // Only update fields that are non-empty, never disturbing existing Sarvam fields
    const existing = snap.data();
    await ref.update({
      name: payload.name || existing.name || '',
      phone: payload.phone || existing.phone || '',
      district: payload.district || existing.district || '',
      village: payload.village || existing.village || '',
      soil: payload.soil || existing.soil || '',
      acres: payload.acres || existing.acres || 2,
      crop: payload.crop || existing.crop || '',
    });
  }
}

async function ensureFarmerCode(userDocId, userData) {
  if (userData.farmer_code) return userData.farmer_code;
  const code = await generateUnique4DigitCode();
  await db.collection('users').doc(userDocId).update({ farmer_code: code });
  return code;
}

function getReqLang(req) {
  const q = req.query?.lang || req.body?.lang || req.user?.language || 'en';
  return ['en', 'te', 'hi'].includes(q) ? q : 'en';
}

// ==================== HEALTH ====================
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    backend: 'Node.js Express',
    database: getDbMode(),
    timestamp: new Date().toISOString(),
  });
});

function normalizeMobile10(raw = '') {
  const digits = String(raw).replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
  if (digits.length === 10) return digits;
  return '';
}

async function createFarmerDefaults(userObj, language = 'en') {
  const now = new Date().toISOString();
  const profObj = {
    user_id: userObj.id,
    state: 'Telangana',
    district: 'Nalgonda',
    village: '',
    latitude: 16.8742,
    longitude: 79.5665,
    preferred_language: language,
    total_land_acres: 2.0,
    water_availability: 'moderate',
    soil_type: 'loamy',
    soil_ph: 6.7,
  };
  await db.collection('farmer_profiles').doc(userObj.id).set(profObj);
  await syncToSarvamFarmersCollection(userObj, profObj, '');
  await db.collection('notifications').add({
    user_id: userObj.id,
    category: 'weather',
    severity: 'info',
    title: 'Welcome to Kisan Alert',
    message: 'Your farm profile is ready. Check local weather and add your active crop.',
    title_te: 'కిసాన్ అలర్ట్‌కు స్వాగతం',
    message_te: 'మీ ప్రొఫైల్ సిద్ధంగా ఉంది. స్థానిక వాతావరణం చూసి మీ ప్రస్తుత పంటను జోడించండి.',
    title_hi: 'किसान अलर्ट में आपका स्वागत है',
    message_hi: 'आपकी प्रोफ़ाइल तैयार है। स्थानीय मौसम देखें और अपनी सक्रिय फसल जोड़ें।',
    reason: 'New farmer registration',
    recommendation: 'Add your active crop on the Dashboard.',
    is_read: false,
    created_at: now,
  });
}

// ==================== AUTH ====================
app.post('/api/auth/register', async (req, res) => {
  const { name, email = '', mobile = '', password, language = 'en', role = 'farmer' } = req.body || {};
  const mob10 = normalizeMobile10(mobile);
  if (!name || !password || (!mob10 && !email)) {
    return res.status(400).json({ detail: 'Name, mobile number, and password are required.' });
  }
  if (mobile && !mob10) {
    return res.status(400).json({ detail: 'Please enter a valid 10-digit Indian mobile number.' });
  }
  const normEmail = email ? email.toLowerCase().trim() : `farmer_${mob10}@kisanalert.in`;
  const existingEmail = await db.collection('users').where('email', '==', normEmail).limit(1).get();
  if (!existingEmail.empty) {
    return res.status(409).json({ detail: 'An account with this email or mobile number already exists.' });
  }
  if (mob10) {
    const allUsers = await db.collection('users').get();
    const dupMob = allUsers.docs.find((d) => normalizeMobile10(d.data().mobile) === mob10);
    if (dupMob) {
      return res.status(409).json({ detail: 'An account with this mobile number already exists.' });
    }
  }

  const assignedRole = ['farmer', 'officer'].includes(role) ? role : 'farmer';
  const id = crypto.randomUUID();
  const farmer_code = await generateUnique4DigitCode();
  const now = new Date().toISOString();
  const userObj = {
    id,
    farmer_code,
    name: name.trim(),
    email: normEmail,
    mobile: mob10 ? `+91${mob10}` : '',
    password_hash: bcrypt.hashSync(password, 10),
    role: assignedRole,
    language,
    is_active: true,
    onboarding_completed: assignedRole !== 'farmer',
    created_at: now,
  };

  await db.collection('users').doc(id).set(userObj);
  if (assignedRole === 'farmer') {
    await createFarmerDefaults(userObj, language);
  }

  const access_token = jwt.sign({ sub: id, role: assignedRole, email: normEmail }, JWT_SECRET, { expiresIn: '24h' });
  await logAudit({ action: 'USER_REGISTER', resource: '/api/auth/register', user_id: id, user_role: assignedRole, status_code: 201 });
  res.status(201).json({ access_token, token_type: 'bearer', user: serializeUser(userObj) });
});

app.post('/api/auth/login', async (req, res) => {
  const { email, identifier, password } = req.body || {};
  const rawInput = String(identifier || email || '').trim();
  if (!rawInput || !password) {
    return res.status(400).json({ detail: 'Mobile number or 4-digit Unique ID and password are required.' });
  }

  let user = null;
  const mob10 = normalizeMobile10(rawInput);

  if (/^\d{4}$/.test(rawInput)) {
    const snap = await db.collection('users').where('farmer_code', '==', rawInput).limit(1).get();
    if (!snap.empty) {
      user = { id: snap.docs[0].id, ...snap.docs[0].data() };
    } else {
      const sarvamSnap = await db.collection('farmers').doc(rawInput).get();
      if (sarvamSnap.exists) {
        const sData = sarvamSnap.data();
        const newId = crypto.randomUUID();
        const now = new Date().toISOString();
        const linkedUser = {
          id: newId,
          farmer_code: rawInput,
          name: sData.name || `Farmer ${rawInput}`,
          email: `farmer_${rawInput}@kisanalert.in`,
          mobile: sData.phone || '',
          password_hash: bcrypt.hashSync(password, 10),
          role: 'farmer',
          language: 'en',
          is_active: true,
          onboarding_completed: true,
          created_at: now,
        };
        await db.collection('users').doc(newId).set(linkedUser);
        await db.collection('farmer_profiles').doc(newId).set({
          user_id: newId,
          state: 'Andhra Pradesh',
          district: sData.district || 'Guntur',
          village: sData.village || '',
          latitude: 16.8742,
          longitude: 79.5665,
          preferred_language: 'en',
          total_land_acres: Number(sData.acres || 2),
          soil_type: sData.soil || 'loamy',
          water_availability: 'moderate',
        });
        if (sData.crop) {
          const cid = crypto.randomUUID();
          await db.collection('crops').doc(cid).set({
            id: cid,
            user_id: newId,
            crop_name: sData.crop,
            sowing_date: now.slice(0, 10),
            growth_stage: 'vegetative',
            area_acres: Number(sData.acres || 2),
            health_status: 'healthy',
            created_at: now,
          });
        }
        const access_token = jwt.sign({ sub: newId, role: 'farmer', email: linkedUser.email }, JWT_SECRET, { expiresIn: '24h' });
        await logAudit({ action: 'SARVAM_FARMER_LINK_LOGIN', resource: '/api/auth/login', user_id: newId, user_role: 'farmer' });
        return res.json({ access_token, token_type: 'bearer', user: serializeUser(linkedUser) });
      }
    }
  } else if (mob10) {
    const allUsers = await db.collection('users').get();
    const matchedDoc = allUsers.docs.find((d) => normalizeMobile10(d.data().mobile) === mob10);
    if (matchedDoc) {
      user = { id: matchedDoc.id, ...matchedDoc.data() };
    }
  } else {
    const snap = await db.collection('users').where('email', '==', rawInput.toLowerCase()).limit(1).get();
    if (!snap.empty) {
      user = { id: snap.docs[0].id, ...snap.docs[0].data() };
    }
  }

  if (!user) {
    return res.status(401).json({ detail: 'Invalid mobile number / 4-digit Unique ID or password.' });
  }
  if (!bcrypt.compareSync(password, user.password_hash)) {
    return res.status(401).json({ detail: 'Invalid mobile number / 4-digit Unique ID or password.' });
  }
  user.farmer_code = await ensureFarmerCode(user.id, user);
  const access_token = jwt.sign({ sub: user.id, role: user.role, email: user.email }, JWT_SECRET, { expiresIn: '24h' });
  await logAudit({ action: 'USER_LOGIN', resource: '/api/auth/login', user_id: user.id, user_role: user.role });
  res.json({ access_token, token_type: 'bearer', user: serializeUser(user) });
});

app.post('/api/auth/google', async (req, res) => {
  const { idToken, language = 'en' } = req.body || {};
  if (!idToken) {
    return res.status(400).json({ detail: 'Google ID token is required.' });
  }
  let decoded = null;
  try {
    if (getApps().length) {
      decoded = await getAuth().verifyIdToken(idToken);
    } else {
      const payload = JSON.parse(Buffer.from(String(idToken).split('.')[1] || '', 'base64url').toString('utf8'));
      if (payload?.email) decoded = payload;
    }
  } catch (err) {
    return res.status(401).json({ detail: 'Google token verification failed.' });
  }
  if (!decoded?.email) {
    return res.status(401).json({ detail: 'Could not read Google account email.' });
  }
  const normEmail = decoded.email.toLowerCase().trim();
  const existing = await db.collection('users').where('email', '==', normEmail).limit(1).get();
  let user;
  if (!existing.empty) {
    user = { id: existing.docs[0].id, ...existing.docs[0].data() };
    user.farmer_code = await ensureFarmerCode(user.id, user);
  } else {
    const id = crypto.randomUUID();
    const farmer_code = await generateUnique4DigitCode();
    const now = new Date().toISOString();
    user = {
      id,
      farmer_code,
      name: decoded.name || normEmail.split('@')[0],
      email: normEmail,
      mobile: '',
      password_hash: bcrypt.hashSync(crypto.randomBytes(16).toString('hex'), 10),
      role: 'farmer',
      language,
      is_active: true,
      onboarding_completed: false,
      auth_provider: 'google',
      created_at: now,
    };
    await db.collection('users').doc(id).set(user);
    await createFarmerDefaults(user, language);
  }
  const access_token = jwt.sign({ sub: user.id, role: user.role, email: user.email }, JWT_SECRET, { expiresIn: '24h' });
  await logAudit({ action: 'GOOGLE_LOGIN', resource: '/api/auth/google', user_id: user.id, user_role: user.role });
  res.json({ access_token, token_type: 'bearer', user: serializeUser(user) });
});

app.post('/api/auth/otp/send', async (req, res) => {
  const mob10 = normalizeMobile10(req.body?.mobile);
  if (!mob10) {
    return res.status(400).json({ detail: 'Please enter a valid 10-digit Indian mobile number.' });
  }
  const otp = String(Math.floor(100000 + Math.random() * 900000));
  const expiresAt = Date.now() + 5 * 60 * 1000;
  await db.collection('otp_codes').doc(mob10).set({
    mobile: `+91${mob10}`,
    otp,
    expires_at: expiresAt,
    created_at: new Date().toISOString(),
  });
  res.json({
    ok: true,
    mobile: `+91${mob10}`,
    demo_otp: otp,
    expires_in_sec: 300,
  });
});

app.post('/api/auth/otp/verify', async (req, res) => {
  const mob10 = normalizeMobile10(req.body?.mobile);
  const otp = String(req.body?.otp || '').trim();
  const language = ['en', 'te', 'hi'].includes(req.body?.language) ? req.body.language : 'en';
  const nameInput = String(req.body?.name || '').trim();
  if (!mob10 || !/^\d{6}$/.test(otp)) {
    return res.status(400).json({ detail: 'Valid 10-digit mobile number and 6-digit OTP are required.' });
  }
  const otpSnap = await db.collection('otp_codes').doc(mob10).get();
  if (!otpSnap.exists) {
    return res.status(400).json({ detail: 'No OTP found for this mobile number. Please request a new OTP.' });
  }
  const otpData = otpSnap.data();
  if (Date.now() > Number(otpData.expires_at || 0)) {
    return res.status(400).json({ detail: 'OTP expired. Please request a new OTP.' });
  }
  if (otpData.otp !== otp) {
    return res.status(401).json({ detail: 'Incorrect OTP. Please try again.' });
  }

  const allUsers = await db.collection('users').get();
  const matchedDoc = allUsers.docs.find((d) => normalizeMobile10(d.data().mobile) === mob10);
  let user;
  if (matchedDoc) {
    user = { id: matchedDoc.id, ...matchedDoc.data() };
    user.farmer_code = await ensureFarmerCode(user.id, user);
  } else {
    const id = crypto.randomUUID();
    const farmer_code = await generateUnique4DigitCode();
    const now = new Date().toISOString();
    user = {
      id,
      farmer_code,
      name: nameInput || `Farmer ${farmer_code}`,
      email: `farmer_${mob10}@kisanalert.in`,
      mobile: `+91${mob10}`,
      password_hash: bcrypt.hashSync(crypto.randomBytes(16).toString('hex'), 10),
      role: 'farmer',
      language,
      is_active: true,
      onboarding_completed: false,
      auth_provider: 'otp',
      created_at: now,
    };
    await db.collection('users').doc(id).set(user);
    await createFarmerDefaults(user, language);
  }
  const access_token = jwt.sign({ sub: user.id, role: user.role, email: user.email }, JWT_SECRET, { expiresIn: '24h' });
  await logAudit({ action: 'OTP_LOGIN', resource: '/api/auth/otp/verify', user_id: user.id, user_role: user.role });
  res.json({ access_token, token_type: 'bearer', user: serializeUser(user) });
});

app.post('/api/auth/demo-login', async (req, res) => {
  const role = ['farmer', 'officer', 'admin'].includes(req.body?.role) ? req.body.role : 'farmer';
  const email = `${role}@kisanalert.in`;
  const snap = await db.collection('users').where('email', '==', email).limit(1).get();
  if (snap.empty) {
    return res.status(404).json({ detail: 'Demo account not found.' });
  }
  const user = { id: snap.docs[0].id, ...snap.docs[0].data() };
  user.farmer_code = await ensureFarmerCode(user.id, user);
  const access_token = jwt.sign({ sub: user.id, role: user.role, email: user.email }, JWT_SECRET, { expiresIn: '24h' });
  res.json({ access_token, token_type: 'bearer', user: serializeUser(user) });
});

app.post('/api/auth/logout', authMiddleware, async (req, res) => {
  await logAudit({ action: 'USER_LOGOUT', resource: '/api/auth/logout', user_id: req.user.id, user_role: req.user.role });
  res.json({ message: 'Logged out successfully' });
});

app.get('/api/auth/me', authMiddleware, async (req, res) => {
  req.user.farmer_code = await ensureFarmerCode(req.user.id, req.user);
  const profSnap = await db.collection('farmer_profiles').doc(req.user.id).get();
  res.json({
    user: serializeUser(req.user),
    farmer_profile: profSnap.exists ? profSnap.data() : null,
  });
});

// ==================== FARMER PROFILE, ONBOARDING & ACTIVE CROP ====================
app.post('/api/farmer/onboarding', requireRole('farmer', 'admin'), async (req, res) => {
  const b = req.body || {};
  const now = new Date().toISOString();
  await db.collection('users').doc(req.user.id).update({
    name: b.name || req.user.name,
    mobile: b.mobile ? String(b.mobile).trim() : req.user.mobile || '',
    language: b.preferred_language || 'en',
    onboarding_completed: true,
  });

  await db.collection('farmer_profiles').doc(req.user.id).set({
    user_id: req.user.id,
    state: b.state,
    district: b.district,
    village: b.village || '',
    latitude: b.latitude || 17.385,
    longitude: b.longitude || 78.4867,
    preferred_language: b.preferred_language || 'en',
    total_land_acres: Number(b.land_area || 2),
    soil_type: b.soil_type || 'loamy',
    soil_ph: b.soil_ph || null,
    water_availability: b.water_availability || 'moderate',
  });

  const crops = Array.isArray(b.current_crops) ? b.current_crops : [];
  for (const cropName of crops) {
    if (cropName.trim()) {
      const cid = crypto.randomUUID();
      await db.collection('crops').doc(cid).set({
        id: cid,
        user_id: req.user.id,
        crop_name: cropName.trim(),
        sowing_date: b.sowing_date || now.slice(0, 10),
        growth_stage: 'vegetative',
        area_acres: Number((Number(b.land_area || 2) / Math.max(1, crops.length)).toFixed(2)),
        health_status: 'healthy',
        created_at: now,
      });
    }
  }
  const updatedUser = (await db.collection('users').doc(req.user.id).get()).data();
  const updatedProf = (await db.collection('farmer_profiles').doc(req.user.id).get()).data();
  await syncToSarvamFarmersCollection({ id: req.user.id, ...updatedUser }, updatedProf, crops[0] || '');
  res.json({ message: 'Onboarding completed' });
});

app.put('/api/farmer/profile', authMiddleware, async (req, res) => {
  const b = req.body || {};
  const userUpdates = {};

  if (b.name !== undefined) {
    if (!String(b.name).trim()) return res.status(400).json({ detail: 'Name cannot be empty.' });
    userUpdates.name = String(b.name).trim();
  }

  if (b.mobile !== undefined) {
    const cleanMob = String(b.mobile).replace(/\s+/g, '');
    if (cleanMob !== '' && !/^(\+91)?[6-9]\d{9}$/.test(cleanMob)) {
      return res.status(400).json({ detail: 'Please enter a valid 10-digit Indian mobile number (e.g., 9876543210 or +919876543210).' });
    }
    userUpdates.mobile = cleanMob;
  }

  if (b.language !== undefined && ['en', 'te', 'hi'].includes(b.language)) {
    userUpdates.language = b.language;
  }

  if (Object.keys(userUpdates).length > 0) {
    await db.collection('users').doc(req.user.id).update(userUpdates);
  }

  const profRef = db.collection('farmer_profiles').doc(req.user.id);
  const profSnap = await profRef.get();
  const profUpdates = {};
  for (const k of ['state', 'district', 'village', 'soil_type', 'water_availability', 'total_land_acres', 'soil_ph']) {
    if (b[k] !== undefined) profUpdates[k] = b[k];
  }
  if (userUpdates.language) profUpdates.preferred_language = userUpdates.language;

  if (profSnap.exists && Object.keys(profUpdates).length > 0) {
    await profRef.update(profUpdates);
  } else if (!profSnap.exists) {
    await profRef.set({ user_id: req.user.id, state: 'Telangana', district: 'Nalgonda', ...profUpdates });
  }

  const updatedUser = (await db.collection('users').doc(req.user.id).get()).data();
  const updatedProf = (await profRef.get()).data();
  await syncToSarvamFarmersCollection({ id: req.user.id, ...updatedUser }, updatedProf, '');
  res.json({ user: serializeUser({ id: req.user.id, ...updatedUser }), farmer_profile: updatedProf });
});

app.post('/api/farmer/active-crop', requireRole('farmer', 'admin'), async (req, res) => {
  const b = req.body || {};
  if (!b.crop_name || !String(b.crop_name).trim()) {
    return res.status(400).json({ detail: 'Crop name is required.' });
  }
  const id = crypto.randomUUID();
  const crop = {
    id,
    user_id: req.user.id,
    crop_name: String(b.crop_name).trim(),
    variety: b.variety ? String(b.variety).trim() : '',
    sowing_date: b.sowing_date || new Date().toISOString().slice(0, 10),
    growth_stage: b.growth_stage || 'vegetative',
    area_acres: Number(b.area_acres || 1.0),
    health_status: 'healthy',
    image_url: getCropImage(b.crop_name),
    created_at: new Date().toISOString(),
  };
  await db.collection('crops').doc(id).set(crop);
  const profSnap = await db.collection('farmer_profiles').doc(req.user.id).get();
  await syncToSarvamFarmersCollection(req.user, profSnap.exists ? profSnap.data() : {}, crop.crop_name);
  res.status(201).json({ crop });
});

app.delete('/api/farmer/active-crop/:id', requireRole('farmer', 'admin'), async (req, res) => {
  const ref = db.collection('crops').doc(req.params.id);
  const snap = await ref.get();
  if (!snap.exists || snap.data().user_id !== req.user.id) {
    return res.status(404).json({ detail: 'Crop not found' });
  }
  await ref.update({ user_id: `archived_${req.user.id}` });
  res.json({ message: 'Crop removed' });
});

app.get('/api/farmer/dashboard', requireRole('farmer', 'admin'), async (req, res) => {
  const lang = getReqLang(req);
  const profSnap = await db.collection('farmer_profiles').doc(req.user.id).get();
  const profile = profSnap.exists ? profSnap.data() : {};
  const cropsSnap = await db.collection('crops').where('user_id', '==', req.user.id).get();
  const notifsSnap = await db.collection('notifications').where('user_id', '==', req.user.id).get();
  const marketSnap = await db.collection('market_prices').limit(4).get();

  const crops = cropsSnap.docs.map((d) => {
    const c = d.data();
    return { id: d.id, ...c, image_url: getCropImage(c.crop_name) };
  });

  const allNotifs = notifsSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
  const unreadNotifs = allNotifs.filter((n) => !n.is_read);

  const weather = await fetchOpenMeteoWeather(
    profile.latitude || 16.8742,
    profile.longitude || 79.5665,
    profile.district || 'Nalgonda',
    lang
  );

  res.json({
    farmer_name: req.user.name,
    farmer_code: await ensureFarmerCode(req.user.id, req.user),
    location: `${profile.village ? profile.village + ', ' : ''}${profile.district || 'Nalgonda'}, ${profile.state || 'Telangana'}`,
    profile,
    weather,
    crops,
    unread_notifications_count: unreadNotifs.length,
    notifications: unreadNotifs.slice(0, 5),
    market_snapshot: marketSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
  });
});

// ==================== AI & AGRICULTURAL MODULES ====================
app.post('/api/ai/crop-recommendation', authMiddleware, async (req, res) => {
  const lang = getReqLang(req);
  const recommendations = recommendCrops(req.body || {}, lang);
  res.json({
    recommendations,
    disclaimer:
      lang === 'te'
        ? 'ఈ అంచనాలు ICAR/రాష్ట్ర వ్యవసాయ విశ్వవిద్యాలయ నియమాల ఆధారంగా ఉంటాయి; దిగుబడి లేదా లాభానికి హామీ ఇవ్వబడదు.'
        : lang === 'hi'
          ? 'ये अनुमान ICAR/कृषि विश्वविद्यालय के नियमों पर आधारित हैं; उपज या लाभ की गारंटी नहीं है।'
          : 'Recommendations are based on ICAR/State Agricultural University rules and do not guarantee yield or profit.',
    generated_at: new Date().toISOString(),
  });
});

app.post('/api/ai/crop-recommendation/pdf', authMiddleware, async (req, res) => {
  const lang = getReqLang(req);
  const recs = Array.isArray(req.body?.recommendations) ? req.body.recommendations : [];
  const inputs = req.body?.inputs || {};

  const labels = {
    en: {
      title: 'Kisan Alert — Crop Recommendation Report',
      date: 'Report Date',
      farmer: 'Farmer',
      params: 'Soil & Season Parameters',
      score: 'Suitability',
      soil: 'Soil Suitability',
      weather: 'Weather Suitability',
      water: 'Water Requirement',
      duration: 'Growing Duration',
      yield: 'Expected Yield',
      reason: 'Reason for Recommendation',
      footer: 'Disclaimer: Estimates are grounded in agricultural rules and do not guarantee yield or profit.',
    },
    te: {
      title: 'కిసాన్ అలర్ట్ — పంట సిఫార్సు నివేదిక',
      date: 'నివేదిక తేదీ',
      farmer: 'రైతు',
      params: 'నేల మరియు సీజన్ వివరాలు',
      score: 'అనుకూలత స్కోరు',
      soil: 'నేల అనుకూలత',
      weather: 'వాతావరణ అనుకూలత',
      water: 'నీటి అవసరం',
      duration: 'పంట కాలం',
      yield: 'అంచనా దిగుబడి',
      reason: 'సిఫార్సు కారణం',
      footer: 'గమనిక: ఈ వివరాలు వ్యవసాయ నియమాల ఆధారంగా రూపొందించబడ్డాయి.',
    },
    hi: {
      title: 'किसान अलर्ट — फसल अनुशंसा रिपोर्ट',
      date: 'रिपोर्ट दिनांक',
      farmer: 'किसान',
      params: 'मिट्टी और मौसम विवरण',
      score: 'उपयुक्तता स्कोर',
      soil: 'मिट्टी उपयुक्तता',
      weather: 'मौसम उपयुक्तता',
      water: 'जल आवश्यकता',
      duration: 'फसल अवधि',
      yield: 'अनुमानित उपज',
      reason: 'अनुशंसा का कारण',
      footer: 'अस्वीकरण: यह अनुमान कृषि नियमों पर आधारित है, उपज की गारंटी नहीं है।',
    },
  }[lang];

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="kisan-alert-crop-report-${lang}.pdf"`);

  const doc = new PDFDocument({ margin: 45, size: 'A4' });
  doc.pipe(res);

  applyPdfFont(doc, lang, true);

  // Header Banner
  doc.rect(45, 40, 505, 56).fill('#176B45');
  doc.fillColor('#FFFFFF').fontSize(17).text(labels.title, 60, 54, { width: 475 });
  applyPdfFont(doc, lang, false);
  doc.fontSize(10).text(`${labels.date}: ${new Date().toISOString().slice(0, 10)}   |   ${labels.farmer}: ${req.user.name}`, 60, 77);

  doc.moveDown(2.2);
  doc.fillColor('#1F2937').fontSize(11).text(
    `${labels.params}: ${inputs.season || 'Kharif'} · ${inputs.soil_type || 'loamy'} (pH ${inputs.soil_ph || '6.7'}) · ${inputs.water_availability || 'moderate'}`,
    45,
    112
  );

  let y = 140;
  for (const r of recs.slice(0, 5)) {
    if (y > 680) {
      doc.addPage();
      applyPdfFont(doc, lang, false);
      y = 50;
    }
    doc.roundedRect(45, y, 505, 108, 8).strokeColor('#CBD5E1').lineWidth(1).stroke();
    applyPdfFont(doc, lang, true);
    doc.fillColor('#176B45').fontSize(13).text(`${r.crop_name}  —  ${labels.score}: ${r.suitability_score}%`, 58, y + 10, { width: 480 });
    applyPdfFont(doc, lang, false);
    doc.fillColor('#1F2937').fontSize(9.5);
    doc.text(`${labels.soil}: ${r.soil_suitability}   |   ${labels.weather}: ${r.weather_suitability}`, 58, y + 30, { width: 480 });
    doc.text(`${labels.water}: ${r.water_requirement}   |   ${labels.duration}: ${r.growth_duration}`, 58, y + 45, { width: 480 });
    doc.text(`${labels.yield}: ${r.expected_yield}`, 58, y + 60, { width: 480 });
    doc.fillColor('#475569').text(`${labels.reason}: ${r.explanation}`, 58, y + 76, { width: 480, height: 26 });
    y += 120;
  }

  doc.fillColor('#64748B').fontSize(8.5).text(labels.footer, 45, Math.min(770, y + 10), { width: 505 });
  doc.end();
});

app.post('/api/ai/disease-detection', authMiddleware, upload.single('image'), async (req, res) => {
  try {
    const lang = getReqLang(req);
    const cropName = (req.body?.crop_name || '').trim();
    if (!cropName) {
      return res.status(400).json({ detail: 'Please enter the crop name.' });
    }
    const result = await analyzeLeafBuffer(req.file?.buffer, cropName, lang);
    const filename = `leaf_${req.user.id}_${Date.now()}.jpg`;
    fs.writeFileSync(path.join(UPLOAD_DIR, filename), req.file.buffer);
    const id = crypto.randomUUID();
    const diagnosis = {
      id,
      user_id: req.user.id,
      image_path: `/uploads/${filename}`,
      ...result,
      created_at: new Date().toISOString(),
    };
    await db.collection('diagnoses').doc(id).set(diagnosis);

    if (result.confident) {
      await db.collection('notifications').add({
        user_id: req.user.id,
        category: 'crop_health',
        severity: 'warning',
        title: `Crop Health Scan: ${result.disease_name}`,
        message: `${cropName} scan completed (${result.confidence}% confidence). Review treatment and prevention steps.`,
        title_te: `పంట ఆరోగ్య స్కాన్: ${result.disease_name}`,
        message_te: `${cropName} ఆకు పరీక్ష పూర్తయింది (${result.confidence}% ఖచ్చితత్వం). నివారణ చర్యలు చూడండి.`,
        title_hi: `फसल स्वास्थ्य जांच: ${result.disease_name}`,
        message_hi: `${cropName} पत्ती की जांच पूरी हुई (${result.confidence}% विश्वास)। उपचार और रोकथाम देखें।`,
        reason: 'Leaf image analysis detected potential disease symptoms.',
        recommendation: result.management?.[0] || 'Inspect crop and consult officer if needed.',
        is_read: false,
        created_at: new Date().toISOString(),
      });
    }

    res.json({ diagnosis });
  } catch (err) {
    res.status(400).json({ detail: err.message });
  }
});

app.post('/api/ai/pest-prediction', authMiddleware, async (req, res) => {
  const lang = getReqLang(req);
  const b = req.body || {};
  const profSnap = await db.collection('farmer_profiles').doc(req.user.id).get();
  const profile = profSnap.exists ? profSnap.data() : {};
  const weather = await fetchOpenMeteoWeather(profile.latitude || 16.8742, profile.longitude || 79.5665, profile.district || 'Nalgonda', lang);

  const result = predictPestRisk({
    crop_name: b.crop_name || 'Paddy (Rice)',
    temperature_c: b.temperature_c ?? weather.temperature_c,
    humidity_pct: b.humidity_pct ?? weather.humidity_pct,
    rainfall_mm: b.rainfall_mm ?? weather.rainfall_mm,
    days_since_sowing: b.days_since_sowing ?? 45,
    lang,
  });

  const id = crypto.randomUUID();
  const record = { id, user_id: req.user.id, ...result, created_at: new Date().toISOString() };
  await db.collection('pest_predictions').doc(id).set(record);

  const highRisk = result.assessments.find((a) => a.risk_level === 'High' || a.risk_level === 'Medium');
  if (highRisk) {
    await db.collection('notifications').add({
      user_id: req.user.id,
      category: 'crop_health',
      severity: highRisk.risk_level === 'High' ? 'critical' : 'warning',
      title: `Pest Risk (${highRisk.risk_level}): ${highRisk.pest_name}`,
      message: `${b.crop_name}: ${highRisk.reason}`,
      title_te: `పురుగుల ప్రమాదం (${highRisk.risk_label}): ${highRisk.pest_name}`,
      message_te: `${b.crop_name}: ${highRisk.reason}`,
      title_hi: `कीट जोखिम (${highRisk.risk_label}): ${highRisk.pest_name}`,
      message_hi: `${b.crop_name}: ${highRisk.reason}`,
      reason: highRisk.reason,
      recommendation: highRisk.recommended_actions?.[0] || 'Inspect field crop.',
      is_read: false,
      created_at: new Date().toISOString(),
    });
  }

  res.json(result);
});

app.post('/api/ai/irrigation', authMiddleware, async (req, res) => {
  const lang = getReqLang(req);
  const b = req.body || {};
  const profSnap = await db.collection('farmer_profiles').doc(req.user.id).get();
  const profile = profSnap.exists ? profSnap.data() : {};
  const weather = await fetchOpenMeteoWeather(profile.latitude || 16.8742, profile.longitude || 79.5665, profile.district || 'Nalgonda', lang);

  const advisory = computeIrrigationAdvisory({
    crop_name: b.crop_name || 'Paddy (Rice)',
    growth_stage: b.growth_stage || 'vegetative',
    soil_type: b.soil_type || profile.soil_type || 'loamy',
    forecast_days: weather.forecast,
    water_availability: b.water_availability || profile.water_availability || 'moderate',
    sensor_moisture_pct: b.sensor_moisture_pct,
    lang,
  });

  await db.collection('irrigation_advisories').add({ user_id: req.user.id, ...advisory, created_at: new Date().toISOString() });
  res.json({ advisory, weather_source: weather.source });
});

// ==================== WEATHER, NOTIFICATIONS (30-DAY RETENTION), ALERTS, MARKET ====================
app.get('/api/weather', authMiddleware, async (req, res) => {
  const lang = getReqLang(req);
  const profSnap = await db.collection('farmer_profiles').doc(req.user.id).get();
  const profile = profSnap.exists ? profSnap.data() : {};
  const lat = Number(req.query.latitude || profile.latitude || 16.8742);
  const lon = Number(req.query.longitude || profile.longitude || 79.5665);
  const district = String(req.query.district || profile.district || 'Nalgonda');
  res.json(await fetchOpenMeteoWeather(lat, lon, district, lang));
});

app.get('/api/notifications', authMiddleware, async (req, res) => {
  const snap = await db.collection('notifications').where('user_id', '==', req.user.id).get();
  const cutoffMs = Date.now() - 30 * 86400000;

  let items = [];
  for (const doc of snap.docs) {
    const data = doc.data();
    const ts = new Date(data.created_at || 0).getTime();
    if (ts >= cutoffMs) {
      items.push({ id: doc.id, ...data });
    } else {
      // Archive/remove notifications older than 30 days
      await db.collection('notifications').doc(doc.id).update({ user_id: `archived_${req.user.id}` });
    }
  }

  if (req.query.category && req.query.category !== 'all') {
    items = items.filter((n) => n.category === req.query.category);
  }
  items.sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));
  const unreadCount = items.filter((n) => !n.is_read).length;
  res.json({ notifications: items, unread_count: unreadCount });
});

app.patch('/api/notifications/:id/read', authMiddleware, async (req, res) => {
  const ref = db.collection('notifications').doc(req.params.id);
  const snap = await ref.get();
  if (!snap.exists || snap.data().user_id !== req.user.id) {
    return res.status(404).json({ detail: 'Notification not found' });
  }
  await ref.update({ is_read: true });
  res.json({ message: 'Notification marked as read' });
});

app.delete('/api/notifications/:id', authMiddleware, async (req, res) => {
  const ref = db.collection('notifications').doc(req.params.id);
  const snap = await ref.get();
  if (!snap.exists || snap.data().user_id !== req.user.id) {
    return res.status(404).json({ detail: 'Notification not found' });
  }
  await ref.delete();
  res.json({ message: 'Notification removed' });
});

app.post('/api/alerts/generate-contextual', requireRole('farmer', 'admin'), async (req, res) => {
  const lang = getReqLang(req);
  const profSnap = await db.collection('farmer_profiles').doc(req.user.id).get();
  const profile = profSnap.exists ? profSnap.data() : {};
  const cropsSnap = await db.collection('crops').where('user_id', '==', req.user.id).get();
  const crops = cropsSnap.docs.map((d) => d.data());
  const weather = await fetchOpenMeteoWeather(profile.latitude || 16.8742, profile.longitude || 79.5665, profile.district || 'Nalgonda', lang);

  const generated = [];
  const now = new Date().toISOString();
  const cropName = crops[0]?.crop_name || 'Active Crop';
  const nextRain = weather.forecast.slice(0, 3).reduce((s, d) => s + Number(d.rain_mm || 0), 0);

  if (nextRain >= 25) {
    generated.push({
      category: 'weather',
      severity: 'warning',
      title: `Heavy Rainfall Forecast (${nextRain.toFixed(0)} mm)`,
      message: `Significant rain expected for ${cropName}. Pause irrigation and ensure field drainage.`,
      title_te: `భారీ వర్ష సూచన (${nextRain.toFixed(0)} మి.మీ)`,
      message_te: `${cropName} పొలంలో నీరు నిల్వ ఉండకుండా కాలువలు శుభ్రం చేయండి మరియు నీరు పెట్టడం ఆపండి.`,
      title_hi: `भारी बारिश का पूर्वानुमान (${nextRain.toFixed(0)} मिमी)`,
      message_hi: `${cropName} के लिए सिंचाई रोकें और खेत में जल निकासी की व्यवस्था करें।`,
      reason: `3-day Open-Meteo rainfall forecast is ${nextRain.toFixed(1)} mm.`,
      recommendation: 'Skip scheduled irrigation for 48–72 hours.',
    });
  } else if (weather.temperature_c >= 34) {
    generated.push({
      category: 'irrigation',
      severity: 'warning',
      title: `High Temperature Alert (${weather.temperature_c}°C)`,
      message: `Elevated heat increases evapotranspiration for ${cropName}. Monitor soil moisture closely.`,
      title_te: `అధిక ఉష్ణోగ్రత హెచ్చరిక (${weather.temperature_c}°C)`,
      message_te: `${cropName} పంటకు నీటి అవసరం పెరిగింది. ఉదయం పూట తడి ఇవ్వండి.`,
      title_hi: `उच्च तापमान चेतावनी (${weather.temperature_c}°C)`,
      message_hi: `${cropName} के लिए पानी की मांग बढ़ी है। मिट्टी की नमी की जांच करें।`,
      reason: `Current temperature (${weather.temperature_c}°C) with low rainfall (${nextRain.toFixed(1)} mm).`,
      recommendation: 'Schedule early-morning irrigation.',
    });
  } else {
    generated.push({
      category: 'crop_health',
      severity: 'info',
      title: `Field Scouting Reminder for ${cropName}`,
      message: `Conditions (${weather.temperature_c}°C, ${weather.humidity_pct}% RH) are moderate. Inspect leaves weekly.`,
      title_te: `${cropName} పంట పరిశీలన సూచన`,
      message_te: `ప్రస్తుత వాతావరణం (${weather.temperature_c}°C, ${weather.humidity_pct}% తేమ) వద్ద వారానికోసారి ఆకులను తనిఖీ చేయండి.`,
      title_hi: `${cropName} फसल निरीक्षण अनुस्मारक`,
      message_hi: `वर्तमान मौसम (${weather.temperature_c}°C, ${weather.humidity_pct}% आर्द्रता) में साप्ताहिक पत्तियों की जांच करें।`,
      reason: `Routine monitoring based on ${weather.district} weather (${weather.temperature_c}°C, ${weather.humidity_pct}% RH).`,
      recommendation: 'Check Crop Health if any spots or pests appear.',
    });
  }

  for (const item of generated) {
    await db.collection('notifications').add({
      user_id: req.user.id,
      ...item,
      is_read: false,
      created_at: now,
    });
  }
  res.json({ generated_count: generated.length });
});

app.get('/api/farmer/history', requireRole('farmer', 'admin'), async (req, res) => {
  const [diagSnap, pestSnap, notifSnap] = await Promise.all([
    db.collection('diagnoses').where('user_id', '==', req.user.id).get(),
    db.collection('pest_predictions').where('user_id', '==', req.user.id).get(),
    db.collection('notifications').where('user_id', '==', req.user.id).get(),
  ]);
  const cutoffMs = Date.now() - 30 * 86400000;
  const alerts = notifSnap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .filter((n) => new Date(n.created_at || 0).getTime() >= cutoffMs)
    .sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));

  res.json({
    alerts,
    diagnoses: diagSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
    pests: pestSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
  });
});

app.get('/api/market/prices', authMiddleware, async (req, res) => {
  const profSnap = await db.collection('farmer_profiles').doc(req.user.id).get();
  const userState = profSnap.exists ? profSnap.data().state : '';
  const snap = await db.collection('market_prices').get();
  let prices = snap.docs.map((d) => {
    const p = d.data();
    return {
      id: d.id,
      ...p,
      is_nearby: Boolean(userState && p.state.toLowerCase() === userState.toLowerCase()),
    };
  });
  const commodity = String(req.query.commodity || '');
  const search = String(req.query.search || '').toLowerCase();
  if (commodity && commodity !== 'All') {
    prices = prices.filter((p) => p.commodity.toLowerCase().includes(commodity.toLowerCase()));
  }
  if (search) {
    prices = prices.filter(
      (p) =>
        p.market_name.toLowerCase().includes(search) ||
        p.district.toLowerCase().includes(search) ||
        p.commodity.toLowerCase().includes(search)
    );
  }
  prices.sort((a, b) => Number(b.is_nearby) - Number(a.is_nearby));
  res.json({
    prices,
    user_state: userState,
    data_notice: 'Market prices shown are verified Agmarknet historical/reference records unless DATA_GOV_API_KEY is configured.',
  });
});

app.post('/api/harvest/scenarios', authMiddleware, async (req, res) => {
  const b = req.body || {};
  const qty = Number(b.estimated_yield_quintals || 1);
  const baseExp = Number(b.harvesting_expense || 0) + Number(b.transport_expense || 0) + Number(b.other_expenses || 0);
  const grossA = qty * Number(b.current_mandi_price || 0);
  const grossB = qty * Number(b.expected_selling_price || 0);
  const expB = baseExp + Number(b.storage_expense || 0);
  const altPrice = Number(b.alternate_market_price || b.current_mandi_price * 1.07);
  const expC = Number(b.harvesting_expense || 0) + Number(b.transport_expense || 0) * 1.35 + Number(b.other_expenses || 0);
  const grossC = qty * altPrice;

  const scenarios = [
    { key: 'A', name: 'Sell Immediately', gross_revenue: grossA, total_expenses: baseExp, net_profit: grossA - baseExp },
    { key: 'B', name: 'Store & Sell Later', gross_revenue: grossB, total_expenses: expB, net_profit: grossB - expB },
    { key: 'C', name: b.alternate_market_name || 'Alternate Market', gross_revenue: grossC, total_expenses: expC, net_profit: grossC - expC },
  ];
  const best = scenarios.reduce((a, c) => (c.net_profit > a.net_profit ? c : a), scenarios[0]);
  await db.collection('harvest_scenarios').add({ user_id: req.user.id, ...b, scenarios, best_scenario: best.name, created_at: new Date().toISOString() });
  res.json({ total_production_quintals: qty, scenarios, best_scenario: best.name });
});

app.get('/api/schemes', async (_req, res) => {
  const snap = await db.collection('schemes').get();
  res.json({ schemes: snap.docs.map((d) => ({ id: d.id, ...d.data() })) });
});

// ==================== GEMINI VOICE ASSISTANT + WHISPER STT (ANY LANGUAGE) ====================
const LANG_TO_LOCALE = {
  english: 'en-IN', en: 'en-IN',
  telugu: 'te-IN', te: 'te-IN',
  hindi: 'hi-IN', hi: 'hi-IN',
  tamil: 'ta-IN', ta: 'ta-IN',
  kannada: 'kn-IN', kn: 'kn-IN',
  malayalam: 'ml-IN', ml: 'ml-IN',
  marathi: 'mr-IN', mr: 'mr-IN',
  bengali: 'bn-IN', bn: 'bn-IN',
  gujarati: 'gu-IN', gu: 'gu-IN',
  punjabi: 'pa-IN', pa: 'pa-IN',
  odia: 'or-IN', or: 'or-IN',
  urdu: 'ur-IN', ur: 'ur-IN',
};

function detectTextLocale(text, hint) {
  if (/[\u0C00-\u0C7F]/.test(text)) return 'te-IN';
  if (/[\u0900-\u097F]/.test(text)) return 'hi-IN';
  if (/[\u0B80-\u0BFF]/.test(text)) return 'ta-IN';
  if (/[\u0C80-\u0CFF]/.test(text)) return 'kn-IN';
  if (/[\u0D00-\u0D7F]/.test(text)) return 'ml-IN';
  if (/[\u0980-\u09FF]/.test(text)) return 'bn-IN';
  if (/[\u0A80-\u0AFF]/.test(text)) return 'gu-IN';
  if (/[\u0A00-\u0A7F]/.test(text)) return 'pa-IN';
  if (/[\u0B00-\u0B7F]/.test(text)) return 'or-IN';
  if (/[\u0600-\u06FF]/.test(text)) return 'ur-IN';
  const key = String(hint || '').toLowerCase().trim();
  return LANG_TO_LOCALE[key] || 'en-IN';
}

app.post('/api/voice/transcribe', authMiddleware, upload.single('audio'), async (req, res) => {
  if (!req.file?.buffer) {
    return res.status(400).json({ detail: 'Audio file is required.' });
  }
  const requestedLang = String(req.body?.lang || '').toLowerCase().trim();
  const sarvamLangMap = { te: 'te-IN', hi: 'hi-IN', en: 'en-IN', ta: 'ta-IN', kn: 'kn-IN', ml: 'ml-IN', mr: 'mr-IN', bn: 'bn-IN', gu: 'gu-IN', pa: 'pa-IN' };

  if (process.env.SARVAM_API_KEY) {
    try {
      const formData = new FormData();
      formData.append('file', new Blob([req.file.buffer], { type: req.file.mimetype || 'audio/webm' }), 'speech.webm');
      formData.append('model', 'saarika:v2.5');
      formData.append('language_code', requestedLang && requestedLang !== 'auto' ? (sarvamLangMap[requestedLang] || 'unknown') : 'unknown');
      const resp = await fetch('https://api.sarvam.ai/speech-to-text', {
        method: 'POST',
        headers: { 'api-subscription-key': process.env.SARVAM_API_KEY },
        body: formData,
      });
      if (resp.ok) {
        const data = await resp.json();
        if (data.transcript?.trim()) {
          return res.json({
            text: data.transcript.trim(),
            detected_language: data.language_code || requestedLang || 'en',
            provider: 'Sarvam Saarika v2.5',
          });
        }
      }
    } catch {
      // fall through to Groq Whisper
    }
  }

  if (process.env.GROQ_API_KEY) {
    try {
      const formData = new FormData();
      formData.append('file', new Blob([req.file.buffer], { type: req.file.mimetype || 'audio/webm' }), 'speech.webm');
      formData.append('model', 'whisper-large-v3-turbo');
      formData.append('response_format', 'verbose_json');
      if (requestedLang && requestedLang !== 'auto') {
        formData.append('language', requestedLang);
      }
      const resp = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', {
        method: 'POST',
        headers: { Authorization: `Bearer ${process.env.GROQ_API_KEY}` },
        body: formData,
      });
      if (resp.ok) {
        const data = await resp.json();
        return res.json({
          text: data.text || '',
          detected_language: data.language || requestedLang || 'en',
          provider: 'Groq Whisper v3 Turbo',
        });
      }
    } catch {
      // fall through
    }
  }
  res.status(503).json({ detail: 'Cloud Whisper transcription unavailable; use browser mic or text input.' });
});

app.post('/api/voice/tts', authMiddleware, async (req, res) => {
  const text = String(req.body?.text || '').trim();
  if (!text) {
    return res.status(400).json({ detail: 'Text is required for speech synthesis.' });
  }
  const locale = detectTextLocale(text, req.body?.locale);

  if (process.env.SARVAM_API_KEY) {
    try {
      const sarvamResp = await fetch('https://api.sarvam.ai/text-to-speech', {
        method: 'POST',
        headers: {
          'api-subscription-key': process.env.SARVAM_API_KEY,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          text: text.slice(0, 2000),
          target_language_code: locale === 'or-IN' ? 'od-IN' : locale,
          speaker: 'priya',
          model: 'bulbul:v3',
        }),
      });
      if (sarvamResp.ok) {
        const data = await sarvamResp.json();
        const b64 = data.audios?.[0];
        if (b64) {
          const audioBuffer = Buffer.from(b64, 'base64');
          res.setHeader('Content-Type', 'audio/wav');
          res.setHeader('Cache-Control', 'no-store');
          return res.send(audioBuffer);
        }
      }
    } catch {
      // fall through to ElevenLabs
    }
  }

  const apiKey = process.env.ELEVENLABS_API_KEY;
  if (!apiKey) {
    return res.status(503).json({ detail: 'TTS API key not configured; falling back to browser speech.' });
  }
  const voiceId = process.env.ELEVENLABS_VOICE_ID || 'EXAVITQu4vr4xnSDxMaL';
  try {
    const resp = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`, {
      method: 'POST',
      headers: {
        'xi-api-key': apiKey,
        'Content-Type': 'application/json',
        Accept: 'audio/mpeg',
      },
      body: JSON.stringify({
        text: text.slice(0, 1500),
        model_id: 'eleven_multilingual_v2',
        voice_settings: {
          stability: 0.5,
          similarity_boost: 0.75,
        },
      }),
    });
    if (!resp.ok) {
      return res.status(503).json({ detail: 'ElevenLabs TTS failed; falling back to browser speech.' });
    }
    const audioBuffer = Buffer.from(await resp.arrayBuffer());
    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('Cache-Control', 'no-store');
    return res.send(audioBuffer);
  } catch {
    return res.status(503).json({ detail: 'ElevenLabs TTS unavailable; falling back to browser speech.' });
  }
});

app.post('/api/voice/query', authMiddleware, async (req, res) => {
  const start = Date.now();
  const rawLang = String(req.body?.lang || '').toLowerCase().trim();
  const detectedLang = String(req.body?.detected_language || '').toLowerCase().trim();
  const isAuto = rawLang === 'auto' || !rawLang;
  const lang = isAuto ? 'auto' : getReqLang(req);
  const queryText = String(req.body?.query_text || '').trim();
  if (!queryText) {
    return res.status(400).json({ detail: 'Please enter or speak a question.' });
  }

  const [profSnap, cropsSnap, mandiSnap, schemesSnap] = await Promise.all([
    db.collection('farmer_profiles').doc(req.user.id).get(),
    db.collection('crops').where('user_id', '==', req.user.id).get(),
    db.collection('mandi_prices').get(),
    db.collection('schemes').get(),
  ]);
  const prof = profSnap.exists ? profSnap.data() : {};
  const crops = cropsSnap.docs.map((d) => d.data());
  const mandiPrices = mandiSnap.docs.map((d) => d.data());
  const schemes = schemesSnap.docs.map((d) => d.data());
  const cropList = crops.map((c) => c.crop_name).join(', ') || 'General crops';
  const relevantMandi = mandiPrices
    .slice(0, 4)
    .map((m) => `${m.crop_name} at ${m.market_name}: ₹${m.modal_price}/qtl`)
    .join('; ');
  const relevantSchemes = schemes
    .slice(0, 3)
    .map((s) => `${s.name} (${s.benefits})`)
    .join('; ');
  const farmContext = `Location: ${prof.district || 'Nalgonda'}, ${prof.state || 'Telangana'}, Soil: ${prof.soil_type || 'loamy'}, Active Crops: ${cropList}. Mandi snapshot: ${relevantMandi}. Eligible schemes: ${relevantSchemes}`;

  const resolvedLocale = detectTextLocale(queryText, detectedLang || lang);
  const groundedLang = resolvedLocale.startsWith('te') ? 'te' : resolvedLocale.startsWith('hi') ? 'hi' : 'en';
  const grounded = answerVoiceQueryGrounded({
    queryText,
    lang: lang === 'auto' ? groundedLang : lang,
    profile: prof,
    crops,
    mandiPrices,
    schemes,
  });

  const langInstruction = isAuto
    ? `Reply ONLY in the exact language of the Question${detectedLang ? ` (detected speech language: ${detectedLang})` : ''}. If the Question is in English, reply strictly in English only (never translate into Telugu/Hindi based on location). If the Question is in Telugu, reply strictly in Telugu script (తెలుగు). If the Question is in Hindi, reply strictly in Hindi Devanagari script (हिंदी). If the Question is in any other language, reply strictly in that same language.`
    : lang === 'te'
      ? 'Answer strictly in Telugu (Telugu Unicode script తెలుగు only, no English words except technical crop/chemical names if needed).'
      : lang === 'hi'
        ? 'Answer strictly in Hindi (Devanagari Unicode script हिंदी only, never Romanized Hinglish).'
        : 'Answer strictly in English.';

  let responseText = '';
  let provider = 'Kisan Alert Grounded Agri-RAG';

  if (process.env.GEMINI_API_KEY) {
    try {
      const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`;
      const resp = await fetch(geminiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(3500),
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: `You are Kisan Alert Voice Assistant for Indian farmers. ${langInstruction} Keep the answer clear, practical, under 4 sentences, and grounded in ICAR agricultural practices. Farmer context: ${farmContext}. Question: ${queryText}`,
                },
              ],
            },
          ],
        }),
      });
      if (resp.ok) {
        const data = await resp.json();
        const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
        if (text) {
          responseText = text;
          provider = 'Gemini 2.5 Flash Voice Assistant';
        }
      }
    } catch {
      // fall through to Groq / local RAG
    }
  }

  if (!responseText && process.env.GROQ_API_KEY) {
    try {
      const resp = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
        },
        signal: AbortSignal.timeout(3500),
        body: JSON.stringify({
          model: 'llama-3.1-8b-instant',
          messages: [
            {
              role: 'user',
              content: `You are Kisan Alert Voice Assistant. ${langInstruction} Answer in 2-4 concise sentences for an Indian farmer. Context: ${farmContext}. Question: ${queryText}`,
            },
          ],
          temperature: 0.3,
          max_tokens: 280,
        }),
      });
      if (resp.ok) {
        const data = await resp.json();
        const text = data.choices?.[0]?.message?.content?.trim();
        if (text) {
          responseText = text;
          provider = 'Groq Llama-3.1 Agricultural Assistant';
        }
      }
    } catch {
      // fall through
    }
  }

  if (!responseText) {
    responseText = grounded.response_text;
  }

  const speechLocale = detectTextLocale(responseText, detectedLang || lang);
  const responseTimeMs = Math.max(20, Date.now() - start);
  const record = {
    id: crypto.randomUUID(),
    user_id: req.user.id,
    language: lang,
    speech_locale: speechLocale,
    query_text: queryText,
    response_text: responseText,
    sources: grounded.sources,
    intent: grounded.intent,
    provider,
    response_time_ms: responseTimeMs,
    created_at: new Date().toISOString(),
  };
  await db.collection('voice_interactions').doc(record.id).set(record);
  res.json(record);
});

app.get('/api/voice/history', authMiddleware, async (req, res) => {
  const snap = await db.collection('voice_interactions').where('user_id', '==', req.user.id).get();
  const history = snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''))
    .slice(0, 20);
  res.json({ history });
});

// ==================== FARMER PROBLEM REPORTING ====================
app.get('/api/farmer/problem-reports', requireRole('farmer', 'admin'), async (req, res) => {
  const snap = await db.collection('problem_reports').where('farmer_id', '==', req.user.id).get();
  const reports = snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));
  res.json({ reports });
});

app.post('/api/farmer/problem-reports', requireRole('farmer', 'admin'), upload.single('image'), async (req, res) => {
  const crop_name = String(req.body?.crop_name || '').trim();
  const category = String(req.body?.category || 'other').trim();
  const description = String(req.body?.description || '').trim();

  if (!crop_name || crop_name.length < 2) {
    return res.status(400).json({ detail: 'Please enter a valid crop name.' });
  }
  if (!['disease', 'pest', 'irrigation', 'soil', 'other'].includes(category)) {
    return res.status(400).json({ detail: 'Invalid problem category.' });
  }
  if (!description || description.length < 10) {
    return res.status(400).json({ detail: 'Please describe the problem in at least 10 characters.' });
  }

  let image_path = '';
  if (req.file?.buffer) {
    if (!req.file.mimetype.startsWith('image/')) {
      return res.status(400).json({ detail: 'Uploaded attachment must be an image.' });
    }
    const filename = `problem_${req.user.id}_${Date.now()}.jpg`;
    fs.writeFileSync(path.join(UPLOAD_DIR, filename), req.file.buffer);
    image_path = `/uploads/${filename}`;
  }

  const profSnap = await db.collection('farmer_profiles').doc(req.user.id).get();
  const prof = profSnap.exists ? profSnap.data() : {};
  const id = crypto.randomUUID();
  const now = new Date().toISOString();

  const report = {
    id,
    farmer_id: req.user.id,
    farmer_code: await ensureFarmerCode(req.user.id, req.user),
    farmer_name: req.user.name,
    district: prof.district || 'Unknown',
    state: prof.state || 'Unknown',
    crop_name,
    category,
    description,
    image_path,
    status: 'open',
    officer_response: '',
    officer_name: '',
    created_at: now,
  };

  await db.collection('problem_reports').doc(id).set(report);
  await logAudit({
    action: 'PROBLEM_REPORTED',
    resource: '/api/farmer/problem-reports',
    user_id: req.user.id,
    user_role: req.user.role,
    status_code: 201,
    details: { crop_name, category },
  });
  res.status(201).json({ report });
});

// ==================== OFFICER & ADMIN ====================
app.get('/api/officer/dashboard', requireRole('officer', 'admin'), async (_req, res) => {
  const [usersSnap, diagSnap, pestSnap, advSnap, probSnap] = await Promise.all([
    db.collection('users').where('role', '==', 'farmer').get(),
    db.collection('diagnoses').get(),
    db.collection('pest_predictions').get(),
    db.collection('advisories').get(),
    db.collection('problem_reports').get(),
  ]);
  const problemReports = probSnap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));
  res.json({
    assigned_farmers_count: usersSnap.size,
    disease_reports: diagSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
    pest_reports: pestSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
    problem_reports: problemReports,
    open_problems_count: problemReports.filter((p) => p.status === 'open').length,
    advisories: advSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
  });
});

app.post('/api/officer/problem-reports/:id/respond', requireRole('officer', 'admin'), async (req, res) => {
  const ref = db.collection('problem_reports').doc(req.params.id);
  const snap = await ref.get();
  if (!snap.exists) {
    return res.status(404).json({ detail: 'Problem report not found.' });
  }
  const officer_response = String(req.body?.officer_response || '').trim();
  if (officer_response.length < 5) {
    return res.status(400).json({ detail: 'Response must be at least 5 characters.' });
  }
  const now = new Date().toISOString();
  await ref.update({
    officer_response,
    officer_name: req.user.name,
    status: 'resolved',
    resolved_at: now,
  });
  await db.collection('notifications').add({
    user_id: snap.data().farmer_id,
    category: 'crop_health',
    severity: 'info',
    title: `Officer Response: ${snap.data().crop_name}`,
    message: officer_response,
    reason: 'Agriculture Officer responded to your reported field problem.',
    recommendation: officer_response,
    is_read: false,
    created_at: now,
  });
  await logAudit({
    action: 'OFFICER_PROBLEM_RESPONSE',
    resource: req.originalUrl,
    user_id: req.user.id,
    user_role: req.user.role,
    status_code: 200,
    details: { report_id: req.params.id },
  });
  res.json({ message: 'Response saved and farmer notified.' });
});

app.get('/api/officer/farmers', requireRole('officer', 'admin'), async (_req, res) => {
  const [snap, cropsSnap] = await Promise.all([
    db.collection('users').where('role', '==', 'farmer').get(),
    db.collection('crops').get(),
  ]);
  const cropsByUser = {};
  cropsSnap.docs.forEach((d) => {
    const c = d.data();
    if (!cropsByUser[c.user_id]) cropsByUser[c.user_id] = [];
    cropsByUser[c.user_id].push(c.crop_name);
  });

  const farmers = [];
  for (const doc of snap.docs) {
    const u = doc.data();
    const prof = await db.collection('farmer_profiles').doc(doc.id).get();
    const p = prof.exists ? prof.data() : {};
    farmers.push({
      id: doc.id,
      farmer_code: u.farmer_code || '—',
      name: u.name,
      email: u.email,
      mobile: u.mobile || '—',
      language: u.language || 'en',
      district: p.district || '—',
      state: p.state || '—',
      total_land_acres: p.total_land_acres || 0,
      crops: cropsByUser[doc.id] || [],
    });
  }
  res.json({ farmers });
});

app.post('/api/officer/disease-reports/:id/review', requireRole('officer', 'admin'), async (req, res) => {
  const ref = db.collection('diagnoses').doc(req.params.id);
  const snap = await ref.get();
  if (!snap.exists) {
    return res.status(404).json({ detail: 'Disease report not found' });
  }
  const notes = String(req.body?.officer_notes || '').trim();
  if (!notes) {
    return res.status(400).json({ detail: 'Officer review notes are required.' });
  }
  await ref.update({
    officer_notes: notes,
    reviewed_by: req.user.name,
    reviewed_at: new Date().toISOString(),
  });
  await db.collection('notifications').add({
    user_id: snap.data().user_id,
    category: 'crop_health',
    severity: 'info',
    title: `Officer Review: ${snap.data().crop_name}`,
    message: notes,
    reason: 'Agriculture Officer reviewed your crop health scan.',
    recommendation: notes,
    is_read: false,
    created_at: new Date().toISOString(),
  });
  await logAudit({ action: 'OFFICER_REVIEW', resource: req.originalUrl, user_id: req.user.id, user_role: req.user.role });
  res.json({ message: 'Review saved and farmer notified.' });
});

app.post('/api/officer/advisories', requireRole('officer', 'admin'), async (req, res) => {
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const adv = { id, officer_id: req.user.id, officer_name: req.user.name, ...req.body, created_at: now };
  await db.collection('advisories').doc(id).set(adv);

  // Notify farmers of new official advisory
  const farmersSnap = await db.collection('users').where('role', '==', 'farmer').get();
  const batch = db.batch();
  farmersSnap.docs.forEach((doc) => {
    batch.set(db.collection('notifications').doc(crypto.randomUUID()), {
      user_id: doc.id,
      category: 'crop_health',
      severity: req.body?.severity || 'warning',
      title: `Officer Advisory: ${req.body?.title}`,
      message: req.body?.content,
      reason: `Published by Agriculture Officer (${req.body?.district || 'Regional'})`,
      recommendation: req.body?.content,
      is_read: false,
      created_at: now,
    });
  });
  await batch.commit();
  await logAudit({ action: 'ADVISORY_PUBLISHED', resource: req.originalUrl, user_id: req.user.id, user_role: req.user.role });
  res.status(201).json({ advisory: adv });
});

app.get('/api/admin/analytics', requireRole('admin'), async (_req, res) => {
  const [usersSnap, cropsSnap, diagSnap, notifsSnap, logsSnap, probSnap] = await Promise.all([
    db.collection('users').get(),
    db.collection('crops').get(),
    db.collection('diagnoses').get(),
    db.collection('notifications').get(),
    db.collection('audit_logs').get(),
    db.collection('problem_reports').get(),
  ]);
  const users = usersSnap.docs.map((d) => d.data());
  const cropDist = {};
  cropsSnap.docs.forEach((d) => {
    const name = d.data().crop_name;
    cropDist[name] = (cropDist[name] || 0) + 1;
  });

  res.json({
    metrics: {
      total_farmers: users.filter((u) => u.role === 'farmer').length,
      active_farmers: users.filter((u) => u.role === 'farmer' && u.is_active !== false).length,
      total_officers: users.filter((u) => u.role === 'officer').length,
      active_farms: cropsSnap.size,
      disease_reports: diagSnap.size,
      problem_reports: probSnap.size,
      open_problems: probSnap.docs.filter((d) => d.data().status === 'open').length,
      alerts_generated: notifsSnap.size,
    },
    crop_distribution: Object.entries(cropDist).map(([name, count]) => ({ name, count })),
    recent_audit_logs: logsSnap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''))
      .slice(0, 30),
  });
});

app.get('/api/admin/users', requireRole('admin'), async (_req, res) => {
  const snap = await db.collection('users').get();
  res.json({ users: snap.docs.map((d) => serializeUser({ id: d.id, ...d.data() })) });
});

app.patch('/api/admin/users/:id/role', requireRole('admin'), async (req, res) => {
  const updates = {};
  if (req.body?.role && ['farmer', 'officer', 'admin'].includes(req.body.role)) {
    updates.role = req.body.role;
  }
  if (req.body?.is_active !== undefined) {
    updates.is_active = Boolean(req.body.is_active);
  }
  await db.collection('users').doc(req.params.id).update(updates);
  await logAudit({
    action: 'ROLE_CHANGE',
    resource: req.originalUrl,
    user_id: req.user.id,
    user_role: req.user.role,
    details: updates,
  });
  res.json({ message: 'User updated' });
});

app.post('/api/admin/alerts/broadcast', requireRole('admin', 'officer'), async (req, res) => {
  const farmersSnap = await db.collection('users').where('role', '==', 'farmer').get();
  const now = new Date().toISOString();
  const batch = db.batch();
  farmersSnap.docs.forEach((doc) => {
    const ref = db.collection('notifications').doc(crypto.randomUUID());
    batch.set(ref, {
      user_id: doc.id,
      category: req.body?.category || 'weather',
      severity: req.body?.severity || 'warning',
      title: req.body?.title,
      message: req.body?.message,
      reason: 'Regional broadcast',
      recommendation: req.body?.message,
      is_read: false,
      created_at: now,
    });
  });
  await batch.commit();
  res.json({ dispatched_count: farmersSnap.size, delivered_at: now });
});

// Global Error Handler (never crash or leak secrets)
app.use((err, _req, res, _next) => {
  console.error('[Server Error]', err?.message || 'Unexpected error');
  res.status(err?.status || 500).json({ detail: 'An unexpected error occurred. Please try again.' });
});

export { app };

if (process.env.NO_LISTEN !== '1') {
  seedFirestoreIfEmpty().then(() => {
    app.listen(PORT, () => {
      console.log(`Kisan Alert Node.js API running on http://localhost:${PORT} (DB: ${getDbMode()})`);
    });
  });
}
