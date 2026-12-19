import bcrypt from 'bcryptjs';
import { db } from './db.js';

export async function seedFirestoreIfEmpty() {
  const existingUsers = await db.collection('users').limit(1).get();
  if (!existingUsers.empty) return;

  const now = new Date().toISOString();
  const dayAgo = new Date(Date.now() - 86400000).toISOString();
  const todayStr = now.slice(0, 10);
  const yesterdayStr = dayAgo.slice(0, 10);

  const farmerId = 'user-farmer-1';
  const officerId = 'user-officer-1';
  const adminId = 'user-admin-1';

  await db.collection('users').doc(farmerId).set({
    id: farmerId,
    farmer_code: '1001',
    name: 'Ramesh Reddy',
    email: 'farmer@kisanalert.in',
    mobile: '',
    password_hash: bcrypt.hashSync('Farmer@123', 10),
    role: 'farmer',
    language: 'en',
    is_active: true,
    onboarding_completed: true,
    created_at: now,
  });

  await db.collection('users').doc(officerId).set({
    id: officerId,
    farmer_code: '1002',
    name: 'Dr. Lakshmi Narayana',
    email: 'officer@kisanalert.in',
    mobile: '',
    password_hash: bcrypt.hashSync('Officer@123', 10),
    role: 'officer',
    language: 'en',
    is_active: true,
    onboarding_completed: true,
    created_at: now,
  });

  await db.collection('users').doc(adminId).set({
    id: adminId,
    farmer_code: '1003',
    name: 'Kisan Alert Admin',
    email: 'admin@kisanalert.in',
    mobile: '',
    password_hash: bcrypt.hashSync('Admin@123', 10),
    role: 'admin',
    language: 'en',
    is_active: true,
    onboarding_completed: true,
    created_at: now,
  });

  await db.collection('farmer_profiles').doc(farmerId).set({
    user_id: farmerId,
    state: 'Telangana',
    district: 'Nalgonda',
    village: 'Miryalaguda',
    latitude: 16.8742,
    longitude: 79.5665,
    preferred_language: 'en',
    total_land_acres: 4.5,
    water_availability: 'moderate',
    soil_type: 'loamy',
    soil_ph: 6.7,
  });

  await db.collection('crops').doc('crop-1').set({
    id: 'crop-1',
    user_id: farmerId,
    crop_name: 'Paddy (Rice)',
    variety: 'MTU-1010',
    sowing_date: new Date(Date.now() - 45 * 86400000).toISOString().slice(0, 10),
    growth_stage: 'vegetative',
    area_acres: 3.0,
    health_status: 'healthy',
    created_at: now,
  });

  const notifs = [
    {
      id: 'notif-1',
      user_id: farmerId,
      category: 'irrigation',
      severity: 'warning',
      title: 'Irrigation Recommended for Paddy (Rice)',
      message: 'Maintain 3 cm water level during active tillering based on current temperature and soil type.',
      title_te: 'వరి పంటకు నీటి తడి సూచన',
      message_te: 'ప్రస్తుత ఉష్ణోగ్రత మరియు నేల రకం ఆధారంగా వరి పిలకల దశలో 3 సెం.మీ నీరు నిల్వ ఉంచండి.',
      title_hi: 'धान की सिंचाई की सलाह',
      message_hi: 'वर्तमान तापमान और मिट्टी के अनुसार कल्ले निकलने की अवस्था में 3 सेमी पानी बनाए रखें।',
      reason: 'Paddy vegetative stage water requirement vs 0 mm recent rainfall.',
      recommendation: 'Irrigate early morning (5:30–8:30 AM).',
      is_read: false,
      created_at: now,
    },
    {
      id: 'notif-2',
      user_id: farmerId,
      category: 'crop_health',
      severity: 'warning',
      title: 'Paddy Leaf & Pest Surveillance Reminder',
      message: 'Warm humid conditions increase Brown Planthopper and Leaf Blast risk. Inspect lower leaves.',
      title_te: 'వరి ఆకు మరియు పురుగుల పర్యవేక్షణ హెచ్చరిక',
      message_te: 'వెచ్చని తేమ వాతావరణంలో సుడిదోమ మరియు అగ్గి తెగులు ప్రమాదం పెరుగుతుంది. కింది ఆకులను పరిశీలించండి.',
      title_hi: 'धान की पत्ती और कीट निगरानी चेतावनी',
      message_hi: 'गर्म और नम मौसम में भूरा माहू तथा झोंका रोग का जोखिम बढ़ता है। निचली पत्तियों की जांच करें।',
      reason: 'Relative humidity and temperature fall within BPH favorable range.',
      recommendation: 'Scout tiller bases and upload a leaf photo in Crop Health if spots appear.',
      is_read: false,
      created_at: now,
    },
    {
      id: 'notif-3',
      user_id: farmerId,
      category: 'market',
      severity: 'info',
      title: 'Miryalaguda APMC Mandi Reference Update',
      message: 'Paddy (Rice) historical reference modal price recorded at ₹2,320/quintal.',
      title_te: 'మిర్యాలగూడ మార్కెట్ సూచన అప్‌డేట్',
      message_te: 'వరి (ధాన్యం) చారిత్రక మోడల్ ధర క్వింటాల్‌కు ₹2,320 వద్ద నమోదైంది.',
      title_hi: 'मिर्यालगुडा मंडी संदर्भ अपडेट',
      message_hi: 'धान का ऐतिहासिक संदर्भ मंडी भाव ₹2,320/क्विंटल दर्ज किया गया।',
      reason: 'Nearby mandi price tracking for your district (Nalgonda).',
      recommendation: 'Compare nearby mandis in Market Prices before harvest.',
      is_read: false,
      created_at: now,
    },
    {
      id: 'notif-4',
      user_id: farmerId,
      category: 'schemes',
      severity: 'info',
      title: 'PMFBY Crop Insurance Window Reminder',
      message: 'Check seasonal enrollment cutoff dates on the official PMFBY portal.',
      title_te: 'PMFBY పంట బీమా గడువు గుర్తు',
      message_te: 'అధికారిక PMFBY పోర్టల్‌లో సీజన్ నమోదు గడువు తేదీలను తనిఖీ చేయండి.',
      title_hi: 'PMFBY फसल बीमा समयसीमा अनुस्मारक',
      message_hi: 'आधिकारिक PMFBY पोर्टल पर मौसमी पंजीकरण की अंतिम तिथि जांचें।',
      reason: 'Active crop protection scheme relevant to registered farmers.',
      recommendation: 'Review required documents in Government Schemes.',
      is_read: true,
      created_at: dayAgo,
    },
  ];
  for (const n of notifs) {
    await db.collection('notifications').doc(n.id).set(n);
  }

  const schemes = [
    {
      id: 'scheme-1',
      name: 'Pradhan Mantri Kisan Samman Nidhi (PM-KISAN)',
      name_te: 'ప్రధానమంత్రి కిసాన్ సమ్మాన్ నిధి (PM-KISAN)',
      name_hi: 'प्रधानमंत्री किसान सम्मान निधि (PM-KISAN)',
      department: 'Ministry of Agriculture & Farmers Welfare, Govt. of India',
      state: 'All India',
      category: 'Income Support',
      description: 'Direct income support of ₹6,000 per year in three equal installments of ₹2,000 to eligible landholding farmer families.',
      eligibility: 'Landholding farmer families with cultivable land records.',
      benefits: '₹6,000 per annum transferred directly to Aadhaar-seeded bank accounts via DBT.',
      documents: ['Aadhaar Card', 'Land Ownership Records', 'Bank Passbook'],
      application_process: 'Apply online via pmkisan.gov.in or nearest CSC.',
      official_url: 'https://pmkisan.gov.in/',
      last_verified_date: '2026-10-01',
    },
    {
      id: 'scheme-2',
      name: 'Pradhan Mantri Fasal Bima Yojana (PMFBY)',
      name_te: 'ప్రధానమంత్రి ఫసల్ బీమా యోజన (పంట బీమా)',
      name_hi: 'प्रधानमंत्री फसल बीमा योजना (PMFBY)',
      department: 'Ministry of Agriculture & Farmers Welfare, Govt. of India',
      state: 'All India',
      category: 'Crop Insurance',
      description: 'Comprehensive crop insurance against natural calamities, pests, and diseases from pre-sowing to post-harvest.',
      eligibility: 'All farmers growing notified crops in notified areas.',
      benefits: 'Subsidized farmer premium (2% Kharif, 1.5% Rabi, 5% horticultural crops).',
      documents: ['Aadhaar Card', 'Bank Passbook', 'Sowing Certificate'],
      application_process: 'Enroll via pmfby.gov.in, bank branch, or CSC.',
      official_url: 'https://pmfby.gov.in/',
      last_verified_date: '2026-10-01',
    },
    {
      id: 'scheme-3',
      name: 'Soil Health Card Scheme',
      name_te: 'నేల ఆరోగ్య కార్డు పథకం',
      name_hi: 'मृदा स्वास्थ्य कार्ड योजना',
      department: 'Department of Agriculture & Farmers Welfare',
      state: 'All India',
      category: 'Soil & Inputs',
      description: 'Provides crop-wise nutrient and fertilizer recommendations based on laboratory soil testing.',
      eligibility: 'All farmers across India.',
      benefits: 'Free soil testing for 12 parameters and dosage guidance.',
      documents: ['Aadhaar Card', 'Land Survey Number'],
      application_process: 'Submit soil sample through local Krishi Vigyan Kendra (KVK).',
      official_url: 'https://soilhealth.dac.gov.in/',
      last_verified_date: '2026-10-01',
    },
    {
      id: 'scheme-4',
      name: 'e-NAM (National Agriculture Market)',
      name_te: 'ఇ-నామ్ (జాతీయ వ్యవసాయ మార్కెట్)',
      name_hi: 'ई-नाम (राष्ट्रीय कृषि बाजार)',
      department: 'Small Farmers Agribusiness Consortium (SFAC)',
      state: 'All India',
      category: 'Market Access',
      description: 'Pan-India electronic trading portal networking existing APMC mandis for transparent price discovery.',
      eligibility: 'Farmers, FPOs, and licensed traders at e-NAM mandis.',
      benefits: 'Transparent online auction and direct bank payment.',
      documents: ['Aadhaar Card', 'Bank Account Details'],
      application_process: 'Register online at enam.gov.in or APMC mandi gate.',
      official_url: 'https://www.enam.gov.in/',
      last_verified_date: '2026-10-01',
    },
  ];
  for (const s of schemes) {
    await db.collection('schemes').doc(s.id).set(s);
  }

  const prices = [
    { id: 'mp-1', commodity: 'Paddy (Rice)', state: 'Telangana', district: 'Nalgonda', market_name: 'Miryalaguda APMC', min_price: 2180, max_price: 2360, modal_price: 2320, unit: '₹/quintal', source: 'Agmarknet (data.gov.in)', data_type: 'historical', price_date: todayStr, updated_at: now },
    { id: 'mp-2', commodity: 'Paddy (Rice)', state: 'Telangana', district: 'Suryapet', market_name: 'Suryapet Mandi', min_price: 2150, max_price: 2340, modal_price: 2290, unit: '₹/quintal', source: 'Agmarknet (data.gov.in)', data_type: 'historical', price_date: todayStr, updated_at: now },
    { id: 'mp-3', commodity: 'Paddy (Rice)', state: 'Andhra Pradesh', district: 'Guntur', market_name: 'Tenali Mandi', min_price: 2200, max_price: 2390, modal_price: 2310, unit: '₹/quintal', source: 'Agmarknet (data.gov.in)', data_type: 'historical', price_date: yesterdayStr, updated_at: now },
    { id: 'mp-4', commodity: 'Cotton', state: 'Telangana', district: 'Warangal', market_name: 'Enumamula Market', min_price: 6850, max_price: 7420, modal_price: 7180, unit: '₹/quintal', source: 'Agmarknet (data.gov.in)', data_type: 'historical', price_date: todayStr, updated_at: now },
    { id: 'mp-5', commodity: 'Chilli', state: 'Andhra Pradesh', district: 'Guntur', market_name: 'Guntur Mirchi Yard', min_price: 12500, max_price: 16800, modal_price: 14900, unit: '₹/quintal', source: 'Agmarknet (data.gov.in)', data_type: 'historical', price_date: todayStr, updated_at: now },
    { id: 'mp-6', commodity: 'Maize', state: 'Telangana', district: 'Karimnagar', market_name: 'Karimnagar APMC', min_price: 2080, max_price: 2310, modal_price: 2225, unit: '₹/quintal', source: 'Agmarknet (data.gov.in)', data_type: 'historical', price_date: todayStr, updated_at: now },
    { id: 'mp-7', commodity: 'Groundnut', state: 'Andhra Pradesh', district: 'Anantapur', market_name: 'Anantapur Mandi', min_price: 5900, max_price: 6650, modal_price: 6340, unit: '₹/quintal', source: 'Agmarknet (data.gov.in)', data_type: 'historical', price_date: todayStr, updated_at: now },
    { id: 'mp-8', commodity: 'Wheat', state: 'Punjab', district: 'Ludhiana', market_name: 'Khanna Mandi', min_price: 2225, max_price: 2350, modal_price: 2275, unit: '₹/quintal', source: 'Agmarknet (data.gov.in)', data_type: 'historical', price_date: todayStr, updated_at: now },
  ];
  for (const p of prices) {
    await db.collection('market_prices').doc(p.id).set(p);
  }
}
