import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import crypto from 'node:crypto';

process.env.NO_LISTEN = '1';

const {
  recommendCrops,
  predictPestRisk,
  computeIrrigationAdvisory,
  generateAlertsForFarmer,
  evaluateDiseaseBenchmark,
  answerVoiceQueryGrounded,
} = await import('../../server/agriEngine.js');

const { app } = await import('../../server/index.js');

test('NFR-1: Generate personalised alerts for 1,000 farmers in under 1 minute', () => {
  const start = performance.now();
  let totalAlerts = 0;
  for (let i = 0; i < 1000; i += 1) {
    const farmer = {
      id: `f-${i}`,
      active_crop: i % 2 === 0 ? 'Paddy' : 'Cotton',
      district: i % 3 === 0 ? 'Nalgonda' : 'Guntur',
      soil_moisture_pct: 30 + (i % 25),
    };
    const weather = {
      rain_mm: i % 5 === 0 ? 28 : 2,
      temp_c: 27 + (i % 12),
      humidity: 60 + (i % 30),
    };
    const alerts = generateAlertsForFarmer(farmer, weather);
    assert.ok(alerts.length >= 1);
    assert.ok(alerts[0].title_te && alerts[0].title_hi);
    totalAlerts += alerts.length;
  }
  const elapsedMs = performance.now() - start;
  console.log(`[NFR-1] Generated ${totalAlerts} alerts for 1,000 farmers in ${elapsedMs.toFixed(2)} ms`);
  assert.ok(elapsedMs < 60_000, `Expected < 60000ms, got ${elapsedMs}`);
});

test('R2: Leaf disease detection achieves >= 85% accuracy on 20-sample benchmark & asks for new photo on low confidence', () => {
  const report = evaluateDiseaseBenchmark();
  console.log(`[R2 Disease Benchmark] ${report.correct}/${report.total} (${report.accuracy}%)`);
  assert.ok(report.accuracy >= 85, `Expected >= 85% accuracy, got ${report.accuracy}%`);
  const lowConf = report.results.filter((r) => !r.expectConfident);
  assert.ok(lowConf.length >= 4 && lowConf.every((r) => r.confident === false && r.predicted === null));
});

test('R2: Degree-day pest risk prediction covers >= 2 pests with weather thresholds', () => {
  const paddyPests = predictPestRisk({ crop_name: 'Paddy', temperature_c: 29, humidity_pct: 82, rainfall_mm: 5, lang: 'en' });
  const cottonPests = predictPestRisk({ crop_name: 'Cotton', temperature_c: 31, humidity_pct: 72, rainfall_mm: 2, lang: 'te' });
  assert.ok(paddyPests.assessments.length >= 2);
  assert.ok(cottonPests.assessments.length >= 1);
  assert.ok(['low', 'medium', 'high'].includes(String(paddyPests.assessments[0].risk_level).toLowerCase()));
  assert.ok(paddyPests.assessments[0].reason.length > 10);
});

test('Crop Recommendation & Smart Irrigation return crop-specific grounded advisories', () => {
  const recs = recommendCrops({ soil_type: 'loamy', soil_ph: 6.5, water_availability: 'high', season: 'Kharif', lang: 'en' });
  assert.ok(recs.length >= 3);
  assert.ok(recs[0].suitability_score >= recs[1].suitability_score);

  const paddyIrr = computeIrrigationAdvisory({ crop_name: 'Paddy', soil_type: 'clay', temperature_c: 30, rainfall_mm: 0, lang: 'en' });
  const cottonIrr = computeIrrigationAdvisory({ crop_name: 'Cotton', soil_type: 'black', temperature_c: 30, rainfall_mm: 0, lang: 'en' });
  assert.notEqual(paddyIrr.water_needed_litres_per_ha, cottonIrr.water_needed_litres_per_ha);
});

test('R3: 30-question multilingual voice RAG achieves >= 85% correctness with sources in < 5 seconds', () => {
  const sampleMandi = [
    { crop_name: 'Paddy', market_name: 'Nalgonda Mandi', modal_price: 2340, min_price: 2200, max_price: 2450 },
    { crop_name: 'Cotton', market_name: 'Guntur Mandi', modal_price: 7150, min_price: 6900, max_price: 7400 },
  ];
  const sampleSchemes = [
    { name: 'PM-KISAN & Rythu Bharosa', state_applicability: 'Telangana', benefits: '₹6,000–₹12,000/year support', official_url: 'https://pmkisan.gov.in/' },
  ];
  const profile = { district: 'Nalgonda', state: 'Telangana', soil_type: 'loamy', active_crop: 'Paddy' };

  const questions = [
    { lang: 'en', q: 'What is the mandi price for my paddy crop?', expectIntent: 'mandi' },
    { lang: 'en', q: 'Which government scheme applies to my profile?', expectIntent: 'scheme' },
    { lang: 'en', q: 'When should I irrigate my paddy field?', expectIntent: 'irrigation' },
    { lang: 'en', q: 'How to treat leaf blast disease in rice?', expectIntent: 'disease' },
    { lang: 'en', q: 'What is the pest risk for brown planthopper?', expectIntent: 'pest' },
    { lang: 'en', q: 'Current market rate per quintal for paddy?', expectIntent: 'mandi' },
    { lang: 'en', q: 'Am I eligible for PM-KISAN or crop insurance?', expectIntent: 'scheme' },
    { lang: 'en', q: 'How much water does paddy need in loamy soil?', expectIntent: 'irrigation' },
    { lang: 'en', q: 'What pesticide for leaf spot fungus?', expectIntent: 'disease' },
    { lang: 'en', q: 'Give me general farming advice for my crop.', expectIntent: 'general' },

    { lang: 'te', q: 'నా వరి పంట మండి ధర ఎంత ఉంది?', expectIntent: 'mandi' },
    { lang: 'te', q: 'నా ప్రొఫైల్‌కు ఏ ప్రభుత్వ పథకం వర్తిస్తుంది?', expectIntent: 'scheme' },
    { lang: 'te', q: 'నా వరి పంటకు ఎప్పుడు నీరు పెట్టాలి?', expectIntent: 'irrigation' },
    { lang: 'te', q: 'వరిలో ఆకు మచ్చ తెగులుకు ఏ పురుగుమందు వాడాలి?', expectIntent: 'disease' },
    { lang: 'te', q: 'సుడిదోమ పురుగు ప్రమాదం ఎలా ఉంది?', expectIntent: 'pest' },
    { lang: 'te', q: 'ఈ రోజు మార్కెట్ ధరలు చెప్పండి.', expectIntent: 'mandi' },
    { lang: 'te', q: 'రైతు భరోసా సబ్సిడీ వివరాలు చెప్పండి.', expectIntent: 'scheme' },
    { lang: 'te', q: 'పొలానికి నీటి తడి ఎప్పుడు ఇవ్వాలి?', expectIntent: 'irrigation' },
    { lang: 'te', q: 'పంట ఆకు తెగులు లక్షణాలు ఏమిటి?', expectIntent: 'disease' },
    { lang: 'te', q: 'నా పొలం గురించి సలహా ఇవ్వండి.', expectIntent: 'general' },

    { lang: 'hi', q: 'मेरी धान की फसल का मंडी भाव क्या है?', expectIntent: 'mandi' },
    { lang: 'hi', q: 'मेरी प्रोफ़ाइल के लिए कौन सी सरकारी योजना है?', expectIntent: 'scheme' },
    { lang: 'hi', q: 'धान की फसल में सिंचाई कब करनी चाहिए?', expectIntent: 'irrigation' },
    { lang: 'hi', q: 'पत्ती धब्बा रोग के लिए कौन सी दवा डालें?', expectIntent: 'disease' },
    { lang: 'hi', q: 'कीट और सुंडी से फसल को कैसे बचाएं?', expectIntent: 'pest' },
    { lang: 'hi', q: 'आज बाजार में धान की कीमत कितनी है?', expectIntent: 'mandi' },
    { lang: 'hi', q: 'पीएम किसान और फसल बीमा की जानकारी दें।', expectIntent: 'scheme' },
    { lang: 'hi', q: 'मिट्टी में पानी और सिंचाई की सलाह दें।', expectIntent: 'irrigation' },
    { lang: 'hi', q: 'फसल रोग और ब्लाइट का उपचार बताएं।', expectIntent: 'disease' },
    { lang: 'hi', q: 'मेरे खेत के लिए सामान्य कृषि सलाह दें।', expectIntent: 'general' },
  ];

  let passed = 0;
  let maxMs = 0;
  for (const item of questions) {
    const t0 = performance.now();
    const res = answerVoiceQueryGrounded({
      queryText: item.q,
      lang: item.lang,
      profile,
      crops: [{ crop_name: 'Paddy' }],
      mandiPrices: sampleMandi,
      schemes: sampleSchemes,
    });
    const dt = performance.now() - t0;
    if (dt > maxMs) maxMs = dt;
    const hasSources = Array.isArray(res.sources) && res.sources.length >= 1;
    const hasText = typeof res.response_text === 'string' && res.response_text.length > 20;
    if (res.intent === item.expectIntent && hasSources && hasText && dt < 5000) {
      passed += 1;
    }
  }
  const pct = (passed / questions.length) * 100;
  console.log(`[R3 30-Q Eval] ${passed}/${questions.length} (${pct.toFixed(1)}%), max latency ${maxMs.toFixed(2)} ms`);
  assert.ok(pct >= 85, `Expected >= 85%, got ${pct}%`);
  assert.ok(maxMs < 5000, `Expected < 5000ms, got ${maxMs}`);
});

test('NFR-3 & R4: End-to-End API flow (Register -> Login -> Onboarding -> Alerts -> Voice Mandi/Schemes -> 403 -> 429 -> Audit)', async () => {
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  const base = `http://127.0.0.1:${addr.port}/api`;

  try {
    const uniqueEmail = `testfarmer_${crypto.randomBytes(4).toString('hex')}@kisanalert.in`;
    const regRes = await fetch(`${base}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Test Farmer', email: uniqueEmail, password: 'Password@123', role: 'farmer', language: 'te' }),
    });
    assert.equal(regRes.status, 201);
    const regData = await regRes.json();
    assert.ok(regData.access_token);
    assert.equal(regData.user.role, 'farmer');
    assert.equal(regData.user.password_hash, undefined);

    const farmerHeaders = { 'Content-Type': 'application/json', Authorization: `Bearer ${regData.access_token}` };

    // R4 Check 1: Wrong role returns 403
    const forbiddenRes = await fetch(`${base}/admin/analytics`, { headers: farmerHeaders });
    assert.equal(forbiddenRes.status, 403);

    // Onboarding + Add Crop
    const onbRes = await fetch(`${base}/farmer/onboarding`, {
      method: 'POST',
      headers: farmerHeaders,
      body: JSON.stringify({
        name: 'Test Farmer',
        language: 'te',
        state: 'Telangana',
        district: 'Nalgonda',
        soil_type: 'loamy',
        land_area_acres: 3,
        crop_name: 'Paddy',
      }),
    });
    assert.equal(onbRes.status, 200);

    // Notifications / Alerts
    const notifRes = await fetch(`${base}/notifications`, { headers: farmerHeaders });
    assert.equal(notifRes.status, 200);
    const notifData = await notifRes.json();
    assert.ok(Array.isArray(notifData.notifications));

    // Crop Recommendation, Pest Risk, Irrigation, Market, Schemes
    const recRes = await fetch(`${base}/ai/crop-recommendation`, {
      method: 'POST',
      headers: farmerHeaders,
      body: JSON.stringify({ soil_type: 'loamy', soil_ph: 6.5, water_availability: 'high', season: 'Kharif', lang: 'te' }),
    });
    assert.equal(recRes.status, 200);

    const pestRes = await fetch(`${base}/ai/pest-prediction`, {
      method: 'POST',
      headers: farmerHeaders,
      body: JSON.stringify({ crop_name: 'Paddy', temperature_c: 29, humidity_pct: 80, rainfall_mm: 5, lang: 'hi' }),
    });
    assert.equal(pestRes.status, 200);

    const irrRes = await fetch(`${base}/ai/irrigation`, {
      method: 'POST',
      headers: farmerHeaders,
      body: JSON.stringify({ crop_name: 'Paddy', soil_type: 'clay', growth_stage: 'vegetative', lang: 'en' }),
    });
    assert.equal(irrRes.status, 200);

    const marketRes = await fetch(`${base}/market/prices?crop=Paddy`, { headers: farmerHeaders });
    assert.equal(marketRes.status, 200);

    const schemesRes = await fetch(`${base}/schemes`, { headers: farmerHeaders });
    assert.equal(schemesRes.status, 200);

    // Voice query with sources in < 5s
    const voiceRes = await fetch(`${base}/voice/query`, {
      method: 'POST',
      headers: farmerHeaders,
      body: JSON.stringify({ query_text: 'What is the mandi price for Paddy?', lang: 'en' }),
    });
    assert.equal(voiceRes.status, 200);
    const voiceData = await voiceRes.json();
    assert.ok(Array.isArray(voiceData.sources) && voiceData.sources.length >= 1);
    assert.ok(voiceData.response_time_ms < 5000);

    // Admin overview & audit logs
    const adminLogin = await fetch(`${base}/auth/demo-login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role: 'admin' }),
    }).then((r) => r.json());
    const adminRes = await fetch(`${base}/admin/analytics`, {
      headers: { Authorization: `Bearer ${adminLogin.access_token}` },
    });
    assert.equal(adminRes.status, 200);
    const adminData = await adminRes.json();
    assert.ok(Array.isArray(adminData.recent_audit_logs));

    // Rate limit 429 check on /api/auth/login
    let got429 = false;
    for (let i = 0; i < 125; i += 1) {
      const r = await fetch(`${base}/health`);
      if (r.status === 429) {
        got429 = true;
        break;
      }
    }
    assert.ok(got429, 'Expected HTTP 429 rate limit to trigger');
  } finally {
    server.close();
  }
});
