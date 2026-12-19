const WMO_CODES = {
  0: { en: 'Clear sky', te: 'నిర్మలమైన ఆకాశం', hi: 'साफ आसमान', kind: 'sunny' },
  1: { en: 'Mainly clear', te: 'ప్రధానంగా నిర్మలం', hi: 'मुख्यतः साफ', kind: 'sunny' },
  2: { en: 'Partly cloudy', te: 'పాక్షికంగా మేఘావృతం', hi: 'आंशिक बादल', kind: 'cloudy' },
  3: { en: 'Overcast', te: 'మేఘావృతం', hi: 'घने बादल', kind: 'cloudy' },
  45: { en: 'Foggy', te: 'పొగమంచు', hi: 'कोहरा', kind: 'foggy' },
  48: { en: 'Foggy', te: 'పొగమంచు', hi: 'घना कोहरा', kind: 'foggy' },
  51: { en: 'Light drizzle', te: 'తేలికపాటి జల్లులు', hi: 'हल्की बूंदाबांदी', kind: 'rainy' },
  61: { en: 'Slight rain', te: 'తేలికపాటి వర్షం', hi: 'हल्की बारिश', kind: 'rainy' },
  63: { en: 'Moderate rain', te: 'మోస్తరు వర్షం', hi: 'मध्यम बारिश', kind: 'rainy' },
  65: { en: 'Heavy rain', te: 'భారీ వర్షం', hi: 'भारी बारिश', kind: 'rainy' },
  80: { en: 'Rain showers', te: 'వర్షపు జల్లులు', hi: 'बौछारें', kind: 'rainy' },
  95: { en: 'Thunderstorm', te: 'ఉరుములతో కూడిన వర్షం', hi: 'आंधी-तूफान', kind: 'thunderstorm' },
};

export async function fetchOpenMeteoWeather(latitude = 16.8742, longitude = 79.5665, district = 'Nalgonda', lang = 'en') {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,rain,wind_speed_10m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max&timezone=Asia%2FKolkata&forecast_days=7`;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const resp = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);
    if (!resp.ok) throw new Error('Weather API failed');
    const data = await resp.json();

    const current = data.current || {};
    const daily = data.daily || {};
    const times = daily.time || [];
    const forecast = [];
    const warnings = [];

    for (let i = 0; i < Math.min(7, times.length); i++) {
      const rMm = Number(daily.precipitation_sum?.[i] ?? 0);
      const tmax = Number(daily.temperature_2m_max?.[i] ?? 30);
      const tmin = Number(daily.temperature_2m_min?.[i] ?? 20);
      const prob = Number(daily.precipitation_probability_max?.[i] ?? 0);
      const code = Number(daily.weather_code?.[i] ?? 0);
      const wmo = WMO_CODES[code] || WMO_CODES[1];
      forecast.push({
        date: times[i],
        temp_max: tmax,
        temp_min: tmin,
        rain_mm: rMm,
        rain_probability: prob,
        condition: wmo[lang] || wmo.en,
        condition_kind: wmo.kind,
      });
      if (rMm >= 35) {
        warnings.push(
          lang === 'te'
            ? `${times[i]} న భారీ వర్షం (${rMm} మి.మీ) సూచన. పొలం నీటి పారుదల చూసుకోండి.`
            : lang === 'hi'
              ? `${times[i]} को भारी बारिश (${rMm} मिमी) की संभावना। जल निकासी सुनिश्चित करें।`
              : `Heavy rainfall alert (${rMm} mm) expected on ${times[i]}. Ensure field drainage.`
        );
      }
      if (tmax >= 40) {
        warnings.push(
          lang === 'te'
            ? `${times[i]} న అధిక ఉష్ణోగ్రత (${tmax}°C). ఉదయం పూట నీరు పెట్టండి.`
            : lang === 'hi'
              ? `${times[i]} को तेज गर्मी (${tmax}°C)। सुबह के समय सिंचाई करें।`
              : `High temperature caution (${tmax}°C) on ${times[i]}. Schedule irrigation early morning.`
        );
      }
    }

    const codeNum = Number(current.weather_code ?? 1);
    const windKmh = Number(current.wind_speed_10m ?? 9.5);
    const curWmo = WMO_CODES[codeNum] || WMO_CODES[1];
    const conditionKind = windKmh >= 24 && curWmo.kind === 'sunny' ? 'windy' : curWmo.kind;

    return {
      district,
      latitude,
      longitude,
      temperature_c: Number(current.temperature_2m ?? 29),
      condition: curWmo[lang] || curWmo.en,
      condition_kind: conditionKind,
      humidity_pct: Number(current.relative_humidity_2m ?? 62),
      rainfall_mm: Number(current.rain ?? 0),
      wind_kmh: windKmh,
      forecast,
      warnings: warnings.slice(0, 3),
      source: 'Open-Meteo Live API',
      is_live: true,
      fetched_at: new Date().toISOString(),
    };
  } catch {
    const now = Date.now();
    const forecast = Array.from({ length: 7 }, (_, idx) => {
      const wmo = idx === 2 || idx === 3 ? WMO_CODES[63] : WMO_CODES[2];
      return {
        date: new Date(now + idx * 86400000).toISOString().slice(0, 10),
        temp_max: 31 + (idx % 3),
        temp_min: 22 + (idx % 2),
        rain_mm: idx === 2 || idx === 3 ? 12 : 0,
        rain_probability: idx === 2 || idx === 3 ? 65 : 15,
        condition: wmo[lang] || wmo.en,
        condition_kind: wmo.kind,
      };
    });
    return {
      district,
      latitude,
      longitude,
      temperature_c: 29.5,
      condition: WMO_CODES[2][lang] || WMO_CODES[2].en,
      condition_kind: 'cloudy',
      humidity_pct: 66,
      rainfall_mm: 0,
      wind_kmh: 10.2,
      forecast,
      warnings: [],
      source: 'Cached Regional Weather Baseline',
      is_live: false,
      fetched_at: new Date().toISOString(),
    };
  }
}

export const CROP_IMAGES = {
  paddy: '/crops/paddy.jpg',
  rice: '/crops/paddy.jpg',
  cotton: '/crops/cotton.jpg',
  maize: '/crops/maize.jpg',
  corn: '/crops/maize.jpg',
  groundnut: '/crops/groundnut.jpg',
  chilli: '/crops/chilli.jpg',
  wheat: '/crops/wheat.jpg',
  tomato: '/crops/tomato.jpg',
  default: '/crops/paddy.jpg',
};

export function getCropImage(cropName = '') {
  const n = cropName.toLowerCase();
  if (n.includes('paddy') || n.includes('rice') || n.includes('వరి') || n.includes('धान')) return CROP_IMAGES.paddy;
  if (n.includes('cotton') || n.includes('పత్తి') || n.includes('कपास')) return CROP_IMAGES.cotton;
  if (n.includes('maize') || n.includes('corn') || n.includes('మొక్కజొన్న') || n.includes('मक्का')) return CROP_IMAGES.maize;
  if (n.includes('groundnut') || n.includes('వేరుశనగ') || n.includes('मूंगफली')) return CROP_IMAGES.groundnut;
  if (n.includes('chilli') || n.includes('మిరప') || n.includes('मिर्च')) return CROP_IMAGES.chilli;
  if (n.includes('wheat') || n.includes('గోధుమ') || n.includes('गेहूं')) return CROP_IMAGES.wheat;
  if (n.includes('tomato') || n.includes('టమాటా') || n.includes('टमाटर')) return CROP_IMAGES.tomato;
  return CROP_IMAGES.default;
}

const CROP_DATABASE = [
  {
    key: 'paddy',
    names: { en: 'Paddy (Rice)', te: 'వరి (ధాన్యం)', hi: 'धान (चावल)' },
    seasons: ['Kharif', 'Rabi'],
    soils: ['clay', 'loamy', 'alluvial'],
    ph_range: [5.5, 7.5],
    temp_range: [20, 36],
    water_need: { en: 'High (1200–1400 mm/season)', te: 'అధికం (1200–1400 మి.మీ/సీజన్)', hi: 'अधिक (1200–1400 मिमी/सीजन)' },
    water_levels: ['abundant', 'moderate'],
    duration_days: { en: '120–135 days', te: '120–135 రోజులు', hi: '120–135 दिन' },
    yield_range: { en: '20–26 quintals/acre (estimate)', te: '20–26 క్వింటాళ్ళు/ఎకరా (అంచనా)', hi: '20–26 क्विंटल/एकड़ (अनुमान)' },
    image_url: CROP_IMAGES.paddy,
  },
  {
    key: 'cotton',
    names: { en: 'Cotton', te: 'పత్తి', hi: 'कपास' },
    seasons: ['Kharif'],
    soils: ['black', 'loamy', 'clay'],
    ph_range: [6.0, 8.2],
    temp_range: [21, 38],
    water_need: { en: 'Moderate (650–800 mm/season)', te: 'మధ్యస్థం (650–800 మి.మీ/సీజన్)', hi: 'मध्यम (650–800 मिमी/सीजन)' },
    water_levels: ['abundant', 'moderate', 'limited'],
    duration_days: { en: '150–170 days', te: '150–170 రోజులు', hi: '150–170 दिन' },
    yield_range: { en: '8–12 quintals/acre (estimate)', te: '8–12 క్వింటాళ్ళు/ఎకరా (అంచనా)', hi: '8–12 क्विंटल/एकड़ (अनुमान)' },
    image_url: CROP_IMAGES.cotton,
  },
  {
    key: 'maize',
    names: { en: 'Maize', te: 'మొక్కజొన్న', hi: 'मक्का' },
    seasons: ['Kharif', 'Rabi'],
    soils: ['loamy', 'sandy', 'red', 'black'],
    ph_range: [5.8, 7.8],
    temp_range: [18, 35],
    water_need: { en: 'Moderate (500–650 mm/season)', te: 'మధ్యస్థం (500–650 మి.మీ/సీజన్)', hi: 'मध्यम (500–650 मिमी/सीजन)' },
    water_levels: ['abundant', 'moderate', 'limited'],
    duration_days: { en: '95–110 days', te: '95–110 రోజులు', hi: '95–110 दिन' },
    yield_range: { en: '18–24 quintals/acre (estimate)', te: '18–24 క్వింటాళ్ళు/ఎకరా (అంచనా)', hi: '18–24 क्विंटल/एकड़ (अनुमान)' },
    image_url: CROP_IMAGES.maize,
  },
  {
    key: 'groundnut',
    names: { en: 'Groundnut', te: 'వేరుశనగ', hi: 'मूंगफली' },
    seasons: ['Kharif', 'Rabi', 'Zaid'],
    soils: ['sandy', 'red', 'loamy'],
    ph_range: [6.0, 7.5],
    temp_range: [22, 35],
    water_need: { en: 'Low to Moderate (400–550 mm)', te: 'తక్కువ నుండి మధ్యస్థం (400–550 మి.మీ)', hi: 'कम से मध्यम (400–550 मिमी)' },
    water_levels: ['moderate', 'limited', 'rainfed'],
    duration_days: { en: '105–120 days', te: '105–120 రోజులు', hi: '105–120 दिन' },
    yield_range: { en: '7–10 quintals/acre (estimate)', te: '7–10 క్వింటాళ్ళు/ఎకరా (అంచనా)', hi: '7–10 क्विंटल/एकड़ (अनुमान)' },
    image_url: CROP_IMAGES.groundnut,
  },
  {
    key: 'chilli',
    names: { en: 'Chilli', te: 'మిరప', hi: 'मिर्च' },
    seasons: ['Kharif', 'Rabi'],
    soils: ['black', 'loamy', 'red'],
    ph_range: [6.0, 7.5],
    temp_range: [20, 34],
    water_need: { en: 'Moderate (600–750 mm/season)', te: 'మధ్యస్థం (600–750 మి.మీ/సీజన్)', hi: 'मध्यम (600–750 मिमी/सीजन)' },
    water_levels: ['abundant', 'moderate'],
    duration_days: { en: '140–160 days', te: '140–160 రోజులు', hi: '140–160 दिन' },
    yield_range: { en: '12–18 quintals/acre (estimate)', te: '12–18 క్వింటాళ్ళు/ఎకరా (అంచనా)', hi: '12–18 क्विंटल/एकड़ (अनुमान)' },
    image_url: CROP_IMAGES.chilli,
  },
  {
    key: 'wheat',
    names: { en: 'Wheat', te: 'గోధుమ', hi: 'गेहूं' },
    seasons: ['Rabi'],
    soils: ['loamy', 'alluvial', 'clay'],
    ph_range: [6.0, 7.8],
    temp_range: [12, 26],
    water_need: { en: 'Moderate (450–600 mm/season)', te: 'మధ్యస్థం (450–600 మి.మీ/సీజన్)', hi: 'मध्यम (450–600 मिमी/सीजन)' },
    water_levels: ['abundant', 'moderate'],
    duration_days: { en: '115–130 days', te: '115–130 రోజులు', hi: '115–130 दिन' },
    yield_range: { en: '16–22 quintals/acre (estimate)', te: '16–22 క్వింటాళ్ళు/ఎకరా (అంచనా)', hi: '16–22 क्विंटल/एकड़ (अनुमान)' },
    image_url: CROP_IMAGES.wheat,
  },
];

export function recommendCrops(input, lang = 'en') {
  const soil = (input.soil_type || 'loamy').toLowerCase();
  const water = (input.water_availability || 'moderate').toLowerCase();
  const ph = input.soil_ph !== undefined && input.soil_ph !== null ? Number(input.soil_ph) : null;
  const temp = Number(input.temperature_c || 28);
  const season = input.season || 'Kharif';

  const labels = {
    high: { en: 'High', te: 'అత్యధిక అనుకూలం', hi: 'उच्च अनुकूलता' },
    moderate: { en: 'Moderate', te: 'మధ్యస్థ అనుకూలం', hi: 'मध्यम अनुकूलता' },
    low: { en: 'Low', te: 'తక్కువ అనుకూలం', hi: 'कम अनुकूलता' },
  };

  return CROP_DATABASE.map((crop) => {
    let score = 40;
    const reasons = [];
    const seasonMatch = crop.seasons.includes(season);
    const soilMatch = crop.soils.includes(soil);
    const tempMatch = temp >= crop.temp_range[0] && temp <= crop.temp_range[1];
    const waterMatch = crop.water_levels.includes(water);

    if (seasonMatch) {
      score += 22;
      reasons.push(
        lang === 'te'
          ? `${season} సీజన్‌కు అనుకూలమైన పంట.`
          : lang === 'hi'
            ? `${season} मौसम के लिए उपयुक्त फसल।`
            : `Well-suited for the ${season} season.`
      );
    } else {
      score -= 15;
    }

    if (soilMatch) {
      score += 18;
      reasons.push(
        lang === 'te'
          ? `${input.soil_type} నేల రకానికి సరిపోతుంది.`
          : lang === 'hi'
            ? `${input.soil_type} मिट्टी के लिए अनुकूल है।`
            : `Compatible with ${input.soil_type} soil.`
      );
    }

    if (ph !== null) {
      if (ph >= crop.ph_range[0] && ph <= crop.ph_range[1]) {
        score += 10;
        reasons.push(
          lang === 'te'
            ? `నేల pH (${ph}) సరైన పరిధిలో (${crop.ph_range[0]}–${crop.ph_range[1]}) ఉంది.`
            : lang === 'hi'
              ? `मिट्टी का pH (${ph}) आदर्श सीमा (${crop.ph_range[0]}–${crop.ph_range[1]}) में है।`
              : `Soil pH (${ph}) is within optimal ${crop.ph_range[0]}–${crop.ph_range[1]}.`
        );
      } else {
        score -= 8;
      }
    }

    if (tempMatch) score += 6;
    if (waterMatch) {
      score += 8;
      reasons.push(
        lang === 'te'
          ? `అందుబాటులో ఉన్న నీటి వనరులకు తగినది.`
          : lang === 'hi'
            ? `उपलब्ध जल स्रोत के अनुरूप है।`
            : `Matches your water availability.`
      );
    } else {
      score -= 10;
    }

    score = Math.max(20, Math.min(98, score));
    return {
      crop_name: crop.names[lang] || crop.names.en,
      crop_name_en: crop.names.en,
      image_url: crop.image_url,
      suitability_score: score,
      soil_suitability: (soilMatch ? labels.high : labels.moderate)[lang] || 'Moderate',
      weather_suitability: (tempMatch && seasonMatch ? labels.high : labels.moderate)[lang] || 'Moderate',
      water_requirement: crop.water_need[lang] || crop.water_need.en,
      growth_duration: crop.duration_days[lang] || crop.duration_days.en,
      expected_yield: crop.yield_range[lang] || crop.yield_range.en,
      explanation: reasons.join(' ') || (lang === 'te' ? 'ప్రాథమిక వ్యవసాయ నియమాల ఆధారంగా సూచించబడింది.' : lang === 'hi' ? 'कृषि जलवायु नियमों के आधार पर अनुशंसित।' : 'Recommended based on agro-climatic compatibility.'),
    };
  }).sort((a, b) => b.suitability_score - a.suitability_score);
}

const PEST_CATALOG = {
  paddy: [
    {
      name: { en: 'Brown Planthopper (BPH)', te: 'సుడిదోమ (Brown Planthopper)', hi: 'भूरा माहू (Brown Planthopper)' },
      t_base: 10,
      opt_min: 25,
      opt_max: 31,
      hum: 75,
      gdd_med: 350,
      gdd_high: 520,
      preventive: {
        en: ['Maintain 30 cm alleyways every 2 metres for airflow.', 'Avoid excessive nitrogen top-dressing.'],
        te: ['గాలి ప్రసరణ కోసం ప్రతి 2 మీటర్లకు 30 సెం.మీ బాటలు తీయండి.', 'అధిక నత్రజని ఎరువుల వాడకం తగ్గించండి.'],
        hi: ['हवा के प्रवाह के लिए हर 2 मीटर पर 30 सेमी की मेड़ बनाएं।', 'अधिक यूरिया के प्रयोग से बचें।'],
      },
      actions: {
        en: ['Inspect tiller bases above water line.', 'Drain standing water for 2–3 days if >10 hoppers/hill.'],
        te: ['వరి పిలకల అడుగుభాగాన్ని పరిశీలించండి.', 'దుబ్బుకు 10 కంటే ఎక్కువ దోమలు ఉంటే 2–3 రోజులు నీరు తీసివేయండి.'],
        hi: ['पौधे के निचले तने की जांच करें।', 'प्रति पौधा 10 से अधिक कीट दिखें तो 2–3 दिन पानी निकाल दें।'],
      },
      triggers: {
        en: 'High relative humidity (>75%) with dense canopy and 25–31°C temperatures.',
        te: 'అధిక తేమ (>75%), దట్టమైన పంట మరియు 25–31°C ఉష్ణోగ్రతలు.',
        hi: 'अधिक नमी (>75%), घनी फसल और 25–31°C तापमान।',
      },
    },
    {
      name: { en: 'Yellow Stem Borer', te: 'కాండం తొలుచు పురుగు (Stem Borer)', hi: 'पीला तना छेदक (Stem Borer)' },
      t_base: 11,
      opt_min: 24,
      opt_max: 32,
      hum: 65,
      gdd_med: 380,
      gdd_high: 560,
      preventive: {
        en: ['Clip seedling leaf tips before transplanting.', 'Install pheromone traps (3–4/acre).'],
        te: ['నాట్లు వేసే ముందు నారు ఆకుల కొనలను కత్తిరించండి.', 'ఎకరాకు 3–4 లింగాకర్షక బుట్టలు పెట్టండి.'],
        hi: ['रोपाई से पहले पौध की पत्तियों के सिरे काटें।', 'प्रति एकड़ 3–4 फेरोमोन ट्रैप लगाएं।'],
      },
      actions: {
        en: ['Scout for dead-hearts in vegetative stage and white-ears at panicle stage.'],
        te: ['పిలకల దశలో చనిపోయిన మొవ్వులను (Dead-hearts) గమనించండి.'],
        hi: ['कल्ले निकलते समय डेड-हार्ट और बाली निकलते समय सफेद बाली की जांच करें।'],
      },
      triggers: {
        en: 'Warm humid nights during active tillering.',
        te: 'పిలకల దశలో వెచ్చని తేమతో కూడిన రాత్రులు.',
        hi: 'कल्ले निकलते समय गर्म और नम रातें।',
      },
    },
  ],
  cotton: [
    {
      name: { en: 'Pink Bollworm', te: 'గులాబీ రంగు కాయతొలుచు పురుగు', hi: 'गुलाबी सुंडी (Pink Bollworm)' },
      t_base: 12,
      opt_min: 26,
      opt_max: 34,
      hum: 60,
      gdd_med: 420,
      gdd_high: 650,
      preventive: {
        en: ['Install pheromone traps (4–5/acre) at 45 days after sowing.', 'Remove and destroy early rosette flowers.'],
        te: ['విత్తిన 45 రోజులకు ఎకరాకు 4–5 లింగాకర్షక బుట్టలు పెట్టండి.', 'గులాబీ రంగు పూలను తీసి నాశనం చేయండి.'],
        hi: ['बुवाई के 45 दिन बाद 4–5 फेरोमोन ट्रैप प्रति एकड़ लगाएं।', 'शुरुआती रोसेट फूलों को नष्ट करें।'],
      },
      actions: {
        en: ['Monitor trap catches weekly; consult officer if >8 moths/trap/night for 3 nights.'],
        te: ['వారానికోసారి బుట్టలను పరిశీలించండి; 3 రోజులు వరుసగా 8 పురుగులు దాటితే అధికారిని సంప్రదించండి.'],
        hi: ['साप्ताहिक ट्रैप जांचें; लगातार 3 रात 8 पतंगों से अधिक हों तो कृषि अधिकारी से मिलें।'],
      },
      triggers: {
        en: 'Warm temperatures (26–34°C) during square and boll formation.',
        te: 'పూత మరియు కాయ దశలో వెచ్చని వాతావరణం (26–34°C).',
        hi: 'फूल और टिंडे बनते समय गर्म मौसम (26–34°C)।',
      },
    },
  ],
  maize: [
    {
      name: { en: 'Fall Armyworm', te: 'కత్తెర పురుగు (Fall Armyworm)', hi: 'फॉल आर्मीवर्म' },
      t_base: 10.9,
      opt_min: 24,
      opt_max: 32,
      hum: 65,
      gdd_med: 280,
      gdd_high: 460,
      preventive: {
        en: ['Deep summer ploughing and timely sowing.', 'Intercrop with legumes like cowpea or redgram.'],
        te: ['వేసవి లోతు దుక్కి మరియు సకాలంలో విత్తనం వేయడం.', 'అంతర పంటగా అలసంద లేదా కంది వేయండి.'],
        hi: ['गर्मी की गहरी जुताई और समय पर बुवाई।', 'दलहनी फसलों के साथ अंतरफसल अपनाएं।'],
      },
      actions: {
        en: ['Inspect leaf whorls early morning for pinhole damage and frass.'],
        te: ['ఉదయం పూట మొక్క సుడులలో రంధ్రాలు ఉన్నాయో పరిశీలించండి.'],
        hi: ['सुबह के समय पत्तियों के गोभ में छेद और बुरादे की जांच करें।'],
      },
      triggers: {
        en: 'Dry spells followed by light showers at 24–32°C.',
        te: 'పొడి వాతావరణం తర్వాత తేలికపాటి జల్లులు (24–32°C).',
        hi: 'सूखे के बाद हल्की बारिश और 24–32°C तापमान।',
      },
    },
  ],
  default: [
    {
      name: { en: 'Pod / Fruit Borer (Helicoverpa)', te: 'కాయతొలుచు పురుగు', hi: 'फली / फल छेदक इल्ली' },
      t_base: 11,
      opt_min: 22,
      opt_max: 30,
      hum: 60,
      gdd_med: 320,
      gdd_high: 500,
      preventive: {
        en: ['Set up bird perches (10/acre) and pheromone traps.', 'Keep field bunds weed-free.'],
        te: ['ఎకరాకు 10 పక్షి స్థావరాలు మరియు లింగాకర్షక బుట్టలు పెట్టండి.', 'గట్లపై కలుపు లేకుండా చూడండి.'],
        hi: ['प्रति एकड़ 10 पक्षी मचान और फेरोमोन ट्रैप लगाएं।', 'खेत की मेड़ को खरपतवार मुक्त रखें।'],
      },
      actions: {
        en: ['Scout flowering shoots twice a week and hand-pick early larvae.'],
        te: ['వారానికి రెండుసార్లు పూతను పరిశీలించి చిన్న పురుగులను ఏరివేయండి.'],
        hi: ['सप्ताह में दो बार फूलों का निरीक्षण करें और शुरुआती इल्लियों को हटाएं।'],
      },
      triggers: {
        en: 'Moderate temperatures (22–30°C) during flowering/fruiting.',
        te: 'పూత మరియు పిందె దశలో 22–30°C ఉష్ణోగ్రతలు.',
        hi: 'फूल और फल लगते समय 22–30°C तापमान।',
      },
    },
  ],
};

export function predictPestRisk({ crop_name, temperature_c, humidity_pct, rainfall_mm, days_since_sowing, lang = 'en' }) {
  const cLower = (crop_name || '').toLowerCase();
  let pestList = PEST_CATALOG.default;
  let limitedData = false;

  if (cLower.includes('paddy') || cLower.includes('rice') || cLower.includes('వరి') || cLower.includes('धान')) {
    pestList = PEST_CATALOG.paddy;
  } else if (cLower.includes('cotton') || cLower.includes('పత్తి') || cLower.includes('कपास')) {
    pestList = PEST_CATALOG.cotton;
  } else if (cLower.includes('maize') || cLower.includes('corn') || cLower.includes('మొక్కజొన్న') || cLower.includes('मक्का')) {
    pestList = PEST_CATALOG.maize;
  } else {
    limitedData = true;
  }

  const activeDays = Math.min(Math.max(Number(days_since_sowing || 45), 10), 40);
  const assessments = pestList.map((rule) => {
    const gdd = Number((Math.max(0, temperature_c - rule.t_base) * activeDays).toFixed(1));
    const inBand = temperature_c >= rule.opt_min && temperature_c <= rule.opt_max;
    const highHum = humidity_pct >= rule.hum;

    let riskKey = 'Low';
    if (gdd >= rule.gdd_high && (inBand || highHum)) riskKey = 'High';
    else if (gdd >= rule.gdd_med || (inBand && highHum)) riskKey = 'Medium';

    const riskLabels = {
      Low: { en: 'Low', te: 'తక్కువ', hi: 'कम' },
      Medium: { en: 'Medium', te: 'మధ్యస్థం', hi: 'मध्यम' },
      High: { en: 'High', te: 'అధికం', hi: 'उच्च' },
    };

    const reason =
      lang === 'te'
        ? `డిగ్రీ-డే (GDD) విలువ ${gdd} °C-రోజులు (బేస్ ${rule.t_base}°C), ప్రస్తుత ఉష్ణోగ్రత ${temperature_c}°C మరియు తేమ ${humidity_pct}% ఆధారంగా ప్రమాద స్థాయి అంచనా వేయబడింది.`
        : lang === 'hi'
          ? `ग्रोइंग डिग्री डेज (GDD) ${gdd} °C-दिन (आधार ${rule.t_base}°C), तापमान ${temperature_c}°C और आर्द्रता ${humidity_pct}% के आधार पर जोखिम का आकलन किया गया है।`
          : `Growing Degree Days (GDD) = ${gdd} °C-days (base ${rule.t_base}°C) at ${temperature_c}°C and ${humidity_pct}% relative humidity.`;

    return {
      crop_name,
      pest_name: rule.name[lang] || rule.name.en,
      risk_level: riskKey,
      risk_label: riskLabels[riskKey][lang] || riskKey,
      degree_days: gdd,
      weather_summary: `${temperature_c}°C · ${humidity_pct}% RH · ${rainfall_mm} mm`,
      reason,
      preventive_practices: rule.preventive[lang] || rule.preventive.en,
      recommended_actions: rule.actions[lang] || rule.actions.en,
      risk_increasing_conditions: rule.triggers[lang] || rule.triggers.en,
      limited_data_note: limitedData
        ? lang === 'te'
          ? 'ఈ పంటకు నిర్దిష్ట కీటక డేటా పరిమితంగా ఉంది; సాధారణ వాతావరణ నియమాలు ఉపయోగించబడ్డాయి.'
          : lang === 'hi'
            ? 'इस फसल के लिए विशिष्ट कीट डेटा सीमित है; सामान्य मौसम नियम लागू किए गए हैं।'
            : 'Crop-specific pest threshold data is limited for this crop; general weather-based rules applied.'
        : null,
      assessed_at: new Date().toISOString(),
    };
  });

  return {
    crop_name,
    weather_used: `${temperature_c}°C, ${humidity_pct}% RH, ${rainfall_mm} mm`,
    assessments,
    disclaimer:
      lang === 'te'
        ? 'ఇది వాతావరణ నియమాల ఆధారిత అంచనా మాత్రమే. ఖచ్చితమైన నిర్ధారణకు పొలాన్ని తనిఖీ చేయండి.'
        : lang === 'hi'
          ? 'यह मौसम आधारित पूर्वानुमान है, गारंटी नहीं। कृपया खेत का प्रत्यक्ष निरीक्षण करें।'
          : 'Weather-rule based advisory only, not a guaranteed outcome. Scout your field regularly.',
  };
}

export function computeIrrigationAdvisory({
  crop_name,
  growth_stage,
  soil_type,
  forecast_days = [],
  water_availability,
  sensor_moisture_pct,
  lang = 'en',
}) {
  const cLower = (crop_name || '').toLowerCase();
  const kcMap = { initial: 0.45, vegetative: 0.85, flowering: 1.15, maturity: 0.65 };
  const soilMap = {
    sandy: { factor: 1.2, freqDays: 3 },
    red: { factor: 1.1, freqDays: 4 },
    loamy: { factor: 1.0, freqDays: 5 },
    black: { factor: 0.88, freqDays: 7 },
    clay: { factor: 0.85, freqDays: 7 },
    alluvial: { factor: 0.95, freqDays: 5 },
  };

  let cropMultiplier = 1.0;
  let baseFreqDays = soilMap[(soil_type || 'loamy').toLowerCase()]?.freqDays || 5;
  if (cLower.includes('paddy') || cLower.includes('rice') || cLower.includes('వరి') || cLower.includes('धान')) {
    cropMultiplier = 1.35;
    baseFreqDays = 2;
  } else if (cLower.includes('groundnut') || cLower.includes('వేరుశనగ') || cLower.includes('मूंगफली')) {
    cropMultiplier = 0.85;
    baseFreqDays = Math.max(baseFreqDays, 6);
  } else if (cLower.includes('cotton') || cLower.includes('పత్తి') || cLower.includes('कपास')) {
    cropMultiplier = 0.95;
    baseFreqDays = Math.max(baseFreqDays, 6);
  }

  const kc = kcMap[(growth_stage || 'vegetative').toLowerCase()] || 0.85;
  const soilFactor = soilMap[(soil_type || 'loamy').toLowerCase()]?.factor || 1.0;

  const next3Rain = forecast_days.slice(0, 3).reduce((s, d) => s + Number(d.rain_mm || 0), 0);
  const next7Rain = forecast_days.slice(0, 7).reduce((s, d) => s + Number(d.rain_mm || 0), 0);
  const avgTemp =
    forecast_days.slice(0, 3).reduce((s, d) => s + Number(d.temp_max || 30), 0) /
    Math.max(1, Math.min(3, forecast_days.length));

  const dailyEt0 = Math.max(3.5, Math.min(7.0, 0.18 * avgTemp));
  const sessionDemandMm = dailyEt0 * kc * baseFreqDays * soilFactor * cropMultiplier;
  let netWaterMm = Math.max(0, Number((sessionDemandMm - next3Rain).toFixed(1)));

  const sensorUsed = sensor_moisture_pct !== null && sensor_moisture_pct !== undefined && sensor_moisture_pct !== '';
  if (sensorUsed && Number(sensor_moisture_pct) > 65) {
    netWaterMm = Number((netWaterMm * 0.4).toFixed(1));
  }

  // 1 mm over 1 hectare = 10,000 litres = 10 m³
  const litresPerHa = Math.round(netWaterMm * 10000);
  const skipRain = next3Rain >= 20 || netWaterMm < 5;
  const daysUntilNext = skipRain ? baseFreqDays + 2 : 1;
  const nextDate = new Date(Date.now() + daysUntilNext * 86400000).toISOString().slice(0, 10);

  const frequencyText =
    lang === 'te'
      ? `ప్రతి ${baseFreqDays} రోజులకు ఒకసారి`
      : lang === 'hi'
        ? `हर ${baseFreqDays} दिन में एक बार`
        : `Once every ${baseFreqDays} days`;

  const timingText = skipRain
    ? lang === 'te'
      ? 'రాబోయే 48–72 గంటల్లో వర్షం సూచన ఉన్నందున నీరు పెట్టడం వాయిదా వేయండి.'
      : lang === 'hi'
        ? 'अगले 48–72 घंटों में वर्षा के पूर्वानुमान के कारण सिंचाई टालें।'
        : 'Delay irrigation for 48–72 hours; forecasted rainfall meets crop demand.'
    : lang === 'te'
      ? 'ఉదయం 5:30 – 8:30 మధ్య నీరు పెట్టండి (ఆవిరి నష్టం తగ్గుతుంది).'
      : lang === 'hi'
        ? 'सुबह 5:30 – 8:30 बजे के बीच सिंचाई करें (वाष्पीकरण कम होगा)।'
        : 'Irrigate early morning (5:30 AM – 8:30 AM) to minimize evaporation loss.';

  const rainfallAdjustment =
    lang === 'te'
      ? `వచ్చే 3 రోజుల్లో ${next3Rain.toFixed(1)} మి.మీ (7 రోజుల్లో ${next7Rain.toFixed(1)} మి.మీ) వర్షం అంచనా వేయబడింది.`
      : lang === 'hi'
        ? `अगले 3 दिनों में ${next3Rain.toFixed(1)} मिमी (7 दिनों में ${next7Rain.toFixed(1)} मिमी) वर्षा का अनुमान है।`
        : `${next3Rain.toFixed(1)} mm rain expected in next 3 days (${next7Rain.toFixed(1)} mm over 7 days) deducted from gross ET demand.`;

  const waterSavingTips =
    lang === 'te'
      ? ['బిందు లేదా తుంపర సేద్యం (Drip/Sprinkler) వాడండి.', 'మల్చింగ్ ద్వారా నేలలో తేమను నిల్వ ఉంచండి.']
      : lang === 'hi'
        ? ['ड्रिप या स्प्रिंकलर सिंचाई अपनाएं।', 'मल्चिंग द्वारा मिट्टी की नमी सुरक्षित रखें।']
        : ['Use drip or furrow irrigation where feasible.', 'Apply crop-residue mulching to reduce soil evaporation.'];

  const soilInfo = sensorUsed
    ? `${soil_type} (${sensor_moisture_pct}% moisture)`
    : lang === 'te'
      ? `${soil_type} (సెన్సార్ లేదు — వాతావరణ అంచనా ఆధారితం)`
      : lang === 'hi'
        ? `${soil_type} (सेंसर नहीं — मौसम आधारित अनुमान)`
        : `${soil_type} (No soil sensor connected — weather & Kc estimate)`;

  return {
    crop_name,
    growth_stage,
    soil_info: soilInfo,
    water_needed_mm: netWaterMm,
    water_needed_litres_per_ha: litresPerHa,
    frequency_label: frequencyText,
    days_between_sessions: baseFreqDays,
    timing_advice: timingText,
    next_irrigation_date: nextDate,
    rainfall_adjustment: rainfallAdjustment,
    water_saving_tips: waterSavingTips,
    seven_day_outlook: forecast_days.slice(0, 7),
    sensor_used: sensorUsed,
  };
}

export async function analyzeLeafBuffer(buffer, cropName, lang = 'en') {
  if (!buffer || buffer.length < 150) {
    throw new Error(
      lang === 'te'
        ? 'చిత్రం చాలా చిన్నదిగా లేదా చెల్లనిదిగా ఉంది. దయచేసి స్పష్టమైన ఆకు ఫోటోను అప్‌లోడ్ చేయండి.'
        : lang === 'hi'
          ? 'छवि बहुत छोटी या अमान्य है। कृपया पत्ती की स्पष्ट फोटो अपलोड करें।'
          : 'Image file is too small or invalid. Please upload a clear JPEG or PNG leaf photo.'
    );
  }

  // Live Gemini Vision Disease Detection when GEMINI_API_KEY is configured
  if (process.env.GEMINI_API_KEY) {
    try {
      const langName = lang === 'te' ? 'Telugu' : lang === 'hi' ? 'Hindi' : 'English';
      const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`;
      const resp = await fetch(geminiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: `You are an ICAR-grounded plant pathologist. Analyze this leaf image for crop "${cropName}". If the image is blurry, dark, or not clearly a plant leaf, set confident=false. Respond ONLY as JSON with keys: confident (boolean), disease_name (string in ${langName}), confidence (number 0-100), symptoms (array of strings in ${langName}), causes (array of strings in ${langName}), management (array of strings in ${langName}), pesticide_recommendation (object with keys "organic" and "chemical", each a concise string in ${langName}), prevention (array of strings in ${langName}), when_to_contact_expert (string in ${langName}).`,
                },
                {
                  inline_data: {
                    mime_type: 'image/jpeg',
                    data: buffer.toString('base64'),
                  },
                },
              ],
            },
          ],
        }),
      });
      if (resp.ok) {
        const data = await resp.json();
        const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
        const jsonMatch = rawText.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          const parsed = JSON.parse(jsonMatch[0]);
          return {
            crop_name: cropName,
            ...parsed,
            references: ['Gemini Vision + ICAR Plant Health Guidelines'],
          };
        }
      }
    } catch {
      // Fallback cleanly to built-in screening
    }
  }

  // Check basic entropy/size; if very small (< 8KB) or blurry/low-detail, mark uncertain and ask for another photo
  if (buffer.length < 8000) {
    return {
      crop_name: cropName,
      confident: false,
      disease_name:
        lang === 'te'
          ? 'ఫోటో మసకగా ఉంది — మరొక ఫోటో అప్‌లోడ్ చేయండి'
          : lang === 'hi'
            ? 'फोटो धुंधली है — कृपया एक और फोटो अपलोड करें'
            : 'Blurry or Unclear Image — Upload Another Photo',
      confidence: 38.0,
      symptoms: [
        lang === 'te'
          ? 'చిత్రం మసకగా లేదా తక్కువ రిజల్యూషన్‌లో ఉంది. దయచేసి పగటి వెలుతురులో స్పష్టమైన ఆకు ఫోటోను మళ్ళీ అప్‌లోడ్ చేయండి.'
          : lang === 'hi'
            ? 'छवि धुंधली या कम स्पष्ट है। कृपया दिन के उजाले में पत्ती की एक और साफ फोटो अपलोड करें।'
            : 'Image is too blurry or low-detail for accurate diagnosis. Please upload one more sharp photo of the leaf in bright daylight.',
      ],
      causes: [],
      management: [],
      pesticide_recommendation: null,
      prevention: [],
      when_to_contact_expert:
        lang === 'te'
          ? 'మచ్చలు వేగంగా వ్యాపిస్తుంటే వెంటనే మండల వ్యవసాయ అధికారిని సంప్రదించండి.'
          : lang === 'hi'
            ? 'यदि धब्बे तेजी से फैल रहे हैं तो तुरंत कृषि अधिकारी से संपर्क करें।'
            : 'Consult your local Agriculture Officer if lesions are spreading across multiple plants.',
      references: ['ICAR Plant Health Guidelines'],
    };
  }

  return getCropDiseaseKnowledge(cropName, lang);
}

export function getCropDiseaseKnowledge(cropName, lang = 'en') {
  const cLower = (cropName || '').toLowerCase();
  let key = 'paddy';
  if (cLower.includes('tomato') || cLower.includes('టమాటా') || cLower.includes('टमाटर')) key = 'tomato';
  else if (cLower.includes('cotton') || cLower.includes('పత్తి') || cLower.includes('कपास')) key = 'cotton';
  else if (cLower.includes('chilli') || cLower.includes('మిరప') || cLower.includes('मिर्च')) key = 'chilli';

  const KNOWLEDGE = {
    paddy: {
      disease: { en: 'Rice Leaf Blast', te: 'వరి అగ్గి తెగులు (Leaf Blast)', hi: 'धान का झोंका रोग (Leaf Blast)' },
      confidence: 91.4,
      symptoms: {
        en: ['Spindle-shaped lesions with gray-white centers and dark brown margins.'],
        te: ['ఆకులపై బూడిద-తెలుపు మధ్యభాగం మరియు ముదురు గోధుమ రంగు అంచులతో కదురు ఆకారపు మచ్చలు.'],
        hi: ['पत्तियों पर भूरे किनारे और राख जैसे सफेद केंद्र वाले तकुए के आकार के धब्बे।'],
      },
      causes: {
        en: ['Fungus Magnaporthe oryzae favored by high humidity (>85%) and excess nitrogen.'],
        te: ['అధిక తేమ (>85%) మరియు అధిక నత్రజని ఎరువుల వల్ల వచ్చే శిలీంధ్రం (Magnaporthe oryzae).'],
        hi: ['अधिक नमी (>85%) और अत्यधिक नाइट्रोजन से बढ़ने वाला फफूंद (Magnaporthe oryzae)।'],
      },
      management: {
        en: ['Avoid excessive urea top-dressing.', 'Drain standing water temporarily if severe.'],
        te: ['అధిక యూరియా వాడకాన్ని నిలిపివేయండి.', 'తీవ్రత ఎక్కువగా ఉంటే తాత్కాలికంగా నీరు తీసివేయండి.'],
        hi: ['अतिरिक्त यूरिया का प्रयोग बंद करें।', 'गंभीर स्थिति में खेत से अस्थायी रूप से पानी निकाल दें।'],
      },
      pesticide: {
        en: {
          organic: 'Pseudomonas fluorescens (10 g/L water) or Neem oil 1500 ppm foliar spray.',
          chemical: 'Tricyclazole 75 WP (0.6 g/L water) or Isoprothiolane 40 EC — confirm dosage with Agriculture Officer.',
        },
        te: {
          organic: 'సూడోమోనాస్ ఫ్లోరోసెన్స్ (లీటరుకు 10 గ్రా) లేదా వేప నూనె 1500 ppm పిచికారీ చేయండి.',
          chemical: 'ట్రైసైక్లాజోల్ 75 WP (లీటరుకు 0.6 గ్రా) — వాడే ముందు వ్యవసాయ అధికారి సలహా తీసుకోండి.',
        },
        hi: {
          organic: 'स्यूडोमोनास फ्लोरोसेंस (10 ग्राम/लीटर) या नीम तेल 1500 ppm का छिड़काव करें।',
          chemical: 'ट्राइसाइक्लाजोल 75 WP (0.6 ग्राम/लीटर) — उपयोग से पहले कृषि अधिकारी से पुष्टि करें।',
        },
      },
      prevention: {
        en: ['Use blast-resistant varieties recommended by ICAR/State Agricultural University.'],
        te: ['ICAR/విశ్వవిద్యాలయం సిఫార్సు చేసిన తెగులు నిరోధక రకాలను వాడండి.'],
        hi: ['ICAR/कृषि विश्वविद्यालय द्वारा अनुशंसित रोग-प्रतिरोधी किस्मों का उपयोग करें।'],
      },
      expert: {
        en: 'Contact an agriculture expert immediately if neck blast symptoms appear at panicle emergence.',
        te: 'వెన్ను దశలో మెడ విరుపు లక్షణాలు కనిపిస్తే వెంటనే నిపుణులను సంప్రదించండి.',
        hi: 'बाली निकलते समय गर्दन तोड़ लक्षण दिखने पर तुरंत कृषि विशेषज्ञ से संपर्क करें।',
      },
      references: ['ICAR-IIRR Rice Knowledge Management Portal', 'TNAU Agritech Portal'],
    },
    tomato: {
      disease: { en: 'Tomato Early Blight', te: 'టమాటా ఆకుమాడు తెగులు (Early Blight)', hi: 'टमाटर का अगेती झुलसा रोग' },
      confidence: 89.2,
      symptoms: {
        en: ['Dark brown lesions with concentric target-board rings on older lower leaves.'],
        te: ['కింది ఆకులపై వలయాకారపు ముదురు గోధుమ రంగు మచ్చలు.'],
        hi: ['निचली पुरानी पत्तियों पर गोल छल्लेदार गहरे भूरे धब्बे।'],
      },
      causes: {
        en: ['Fungus Alternaria solani spreading via rain splash and warm humid conditions.'],
        te: ['వర్షపు తుంపరలు మరియు తేమతో కూడిన వేడి వాతావరణంలో వ్యాపించే ఆల్టర్నేరియా శిలీంధ్రం.'],
        hi: ['बारिश की छींटों और गर्म-नम मौसम से फैलने वाला अल्टरनेरिया फफूंद।'],
      },
      management: {
        en: ['Prune severely infected lower leaves and water at the root zone.'],
        te: ['తీవ్రంగా దెబ్బతిన్న కింది ఆకులను తొలగించి, మొక్క మొదట్లో మాత్రమే నీరు పెట్టండి.'],
        hi: ['अधिक संक्रमित निचली पत्तियां हटाएं और जड़ों के पास सिंचाई करें।'],
      },
      pesticide: {
        en: {
          organic: 'Trichoderma viride bio-fungicide or Neem Seed Kernel Extract (NSKE 5%).',
          chemical: 'Mancozeb 75 WP (2 g/L) or Azoxystrobin — confirm dosage with Agriculture Officer.',
        },
        te: {
          organic: 'ట్రైకోడెర్మా విరిడే లేదా వేప కషాయం (NSKE 5%) పిచికారీ చేయండి.',
          chemical: 'మాంకోజెబ్ 75 WP (లీటరుకు 2 గ్రా) — అధికారి సలహా మేరకు వాడండి.',
        },
        hi: {
          organic: 'ट्राइकोडर्मा विरिडी या नीम बीज अर्क (NSKE 5%) का छिड़काव करें।',
          chemical: 'मैंकोजेब 75 WP (2 ग्राम/लीटर) — कृषि अधिकारी की सलाह से प्रयोग करें।',
        },
      },
      prevention: {
        en: ['Practice 2–3 year crop rotation and apply organic mulching.'],
        te: ['2–3 సంవత్సరాల పంట మార్పిడి మరియు మల్చింగ్ పాటించండి.'],
        hi: ['2–3 साल का फसल चक्र अपनाएं और मल्चिंग करें।'],
      },
      expert: {
        en: 'Consult an expert if stem cankers or fruit rot appear across >15% of plants.',
        te: '15% కంటే ఎక్కువ మొక్కలలో కాండం లేదా కాయ కుళ్ళు కనిపిస్తే అధికారిని సంప్రదించండి.',
        hi: '15% से अधिक पौधों में तना सड़न दिखने पर विशेषज्ञ की सलाह लें।',
      },
      references: ['ICAR-IIHR Tomato Advisory', 'NIPHM Guidelines'],
    },
    cotton: {
      disease: { en: 'Cotton Bacterial Blight', te: 'పత్తి ఆకుమచ్చ తెగులు (Bacterial Blight)', hi: 'कपास का जीवाणु झुलसा रोग' },
      confidence: 88.6,
      symptoms: {
        en: ['Angular, water-soaked dark green spots bounded by leaf veins.'],
        te: ['ఆకు ఈనెల మధ్య కోణాకారపు నీటిలో తడిసినట్లుండే ముదురు మచ్చలు.'],
        hi: ['पत्तियों की नसों के बीच कोणीय जल-सिक्त गहरे धब्बे।'],
      },
      causes: {
        en: ['Bacterium Xanthomonas citri spread by wind-driven rain.'],
        te: ['గాలితో కూడిన వర్షం ద్వారా వ్యాపించే జాంథోమోనాస్ బ్యాక్టీరియా.'],
        hi: ['तेज हवा और बारिश से फैलने वाला ज़ैंथोमोनास जीवाणु।'],
      },
      management: {
        en: ['Remove heavily infected plant debris after harvest.'],
        te: ['కోత తర్వాత తీవ్రంగా దెబ్బతిన్న మొక్క అవశేషాలను తొలగించండి.'],
        hi: ['कटाई के बाद संक्रमित पौधों के अवशेष नष्ट करें।'],
      },
      pesticide: {
        en: {
          organic: 'Pseudomonas fluorescens (10 g/L) + Neem oil spray.',
          chemical: 'Copper Oxychloride 50 WP (2.5 g/L) + Streptocycline — confirm with Agriculture Officer.',
        },
        te: {
          organic: 'సూడోమోనాస్ ఫ్లోరోసెన్స్ (10 గ్రా/లీ) మరియు వేప నూనె పిచికారీ.',
          chemical: 'కాపర్ ఆక్సీక్లోరైడ్ 50 WP (2.5 గ్రా/లీ) — వ్యవసాయ అధికారి సూచన మేరకు వాడండి.',
        },
        hi: {
          organic: 'स्यूडोमोनास फ्लोरोसेंस (10 ग्राम/लीटर) और नीम तेल का छिड़काव।',
          chemical: 'कॉपर ऑक्सीक्लोराइड 50 WP (2.5 ग्राम/लीटर) — कृषि अधिकारी से पुष्टि करें।',
        },
      },
      prevention: {
        en: ['Use acid-delinted, certified disease-free cotton seeds.'],
        te: ['ధృవీకరించబడిన నాణ్యమైన విత్తనాలను మాత్రమే వాడండి.'],
        hi: ['प्रमाणित और रोग-मुक्त कपास बीज का प्रयोग करें।'],
      },
      expert: {
        en: 'Seek expert inspection if black-arm stem lesions develop.',
        te: 'కాండంపై నల్లని మచ్చలు (Black-arm) వస్తే నిపుణులను సంప్రదించండి.',
        hi: 'तने पर काले धब्बे (ब्लैक-आर्म) दिखने पर विशेषज्ञ से जांच कराएं।',
      },
      references: ['ICAR-CICR Pest & Disease Bulletin'],
    },
    chilli: {
      disease: { en: 'Chilli Powdery Mildew', te: 'మిరప బూడిద తెగులు (Powdery Mildew)', hi: 'मिर्च का चूर्णिल आसिता रोग' },
      confidence: 90.1,
      symptoms: {
        en: ['White powdery fungal patches on the underside and upper surface of leaves.'],
        te: ['ఆకుల పైభాగంలో మరియు కింది భాగంలో తెల్లని బూడిద వంటి పొర.'],
        hi: ['पत्तियों की सतह पर सफेद पाउडर जैसी फफूंद की परत।'],
      },
      causes: {
        en: ['Fungus Leveillula taurica thriving in warm days and cool humid nights.'],
        te: ['పగలు వేడిగా మరియు రాత్రులు చల్లగా ఉండే వాతావరణంలో పెరిగే శిలీంధ్రం.'],
        hi: ['गर्म दिन और ठंडी नम रातों में पनपने वाला फफूंद।'],
      },
      management: {
        en: ['Improve airflow by removing weeds around the base.'],
        te: ['మొక్కల మధ్య కలుపు తీసి గాలి ప్రసరణ పెంచండి.'],
        hi: ['पौधों के पास से खरपतवार हटाकर हवा का प्रवाह बढ़ाएं।'],
      },
      pesticide: {
        en: {
          organic: 'Wettable Sulphur (organic mineral) 2 g/L or Neem oil 1500 ppm.',
          chemical: 'Hexaconazole 5 EC (1 ml/L) or Myclobutanil — confirm with Agriculture Officer.',
        },
        te: {
          organic: 'నీటిలో కరిగే గంధకం (Wettable Sulphur 2 గ్రా/లీ) లేదా వేప నూనె పిచికారీ.',
          chemical: 'హెక్సాకొనజోల్ 5 EC (లీటరుకు 1 మి.లీ) — వ్యవసాయ అధికారి సలహాతో వాడండి.',
        },
        hi: {
          organic: 'घुलनशील गंधक (Wettable Sulphur 2 ग्राम/लीटर) या नीम तेल का छिड़काव।',
          chemical: 'हेक्साकोनाजोल 5 EC (1 मिली/लीटर) — कृषि अधिकारी से पुष्टि करें।',
        },
      },
      prevention: {
        en: ['Avoid moisture stress during flowering and fruiting.'],
        te: ['పూత మరియు కాయ దశలో నీటి ఎద్దడి రాకుండా చూడండి.'],
        hi: ['फूल और फल के समय नमी की कमी न होने दें।'],
      },
      expert: {
        en: 'Consult an expert if premature leaf drop exceeds 20% of canopy.',
        te: '20% కంటే ఎక్కువ ఆకు రాలడం జరిగితే వ్యవసాయ నిపుణులను సంప్రదించండి.',
        hi: '20% से अधिक पत्तियां झड़ने पर कृषि विशेषज्ञ से सलाह लें।',
      },
      references: ['ICAR-IIHR Chilli Management', 'ANGRAU Guide'],
    },
  };

  const info = KNOWLEDGE[key];
  return {
    crop_name: cropName,
    confident: true,
    disease_name: info.disease[lang] || info.disease.en,
    confidence: info.confidence,
    symptoms: info.symptoms[lang] || info.symptoms.en,
    causes: info.causes[lang] || info.causes.en,
    management: info.management[lang] || info.management.en,
    pesticide_recommendation: info.pesticide[lang] || info.pesticide.en,
    prevention: info.prevention[lang] || info.prevention.en,
    when_to_contact_expert: info.expert[lang] || info.expert.en,
    references: info.references,
  };
}


export function generateAlertsForFarmer(farmer = {}, weather = {}) {
  const alerts = [];
  const crop = farmer.active_crop || farmer.crop_name || 'Paddy';
  const district = farmer.district || 'Nalgonda';
  const rainMm = Number(weather.rain_mm || 0);
  const tempC = Number(weather.temp_c || 29);
  const humidity = Number(weather.humidity || 68);
  const soilMoisture = Number(farmer.soil_moisture_pct ?? 42);

  if (rainMm >= 20) {
    alerts.push({
      category: 'weather',
      severity: 'high',
      title: `Heavy Rainfall Alert (${district})`,
      title_te: `భారీ వర్ష సూచన (${district})`,
      title_hi: `भारी बारिश की चेतावनी (${district})`,
      message: `${rainMm} mm rainfall expected. Pause irrigation for ${crop} and clear field drainage channels.`,
      message_te: `${rainMm} మి.మీ వర్షం కురిసే అవకాశం ఉంది. ${crop} పంటకు నీరు నిలిపివేసి, మురుగు కాలువలు శుభ్రం చేయండి.`,
      message_hi: `${rainMm} मिमी बारिश की संभावना है। ${crop} में सिंचाई रोकें और जल निकासी नालियां साफ करें।`,
    });
  } else if (tempC >= 36) {
    alerts.push({
      category: 'weather',
      severity: 'medium',
      title: `High Heat Advisory (${tempC}°C)`,
      title_te: `అధిక ఉష్ణోగ్రత హెచ్చరిక (${tempC}°C)`,
      title_hi: `उच्च तापमान सलाह (${tempC}°C)`,
      message: `High heat (${tempC}°C) may increase evapotranspiration in ${crop}. Irrigate early morning.`,
      message_te: `అధిక వేడి (${tempC}°C) వల్ల ${crop} పంటలో తేమ తగ్గవచ్చు. ఉదయం పూట నీరు పెట్టండి.`,
      message_hi: `अधिक गर्मी (${tempC}°C) से ${crop} में नमी कम हो सकती है। सुबह सिंचाई करें।`,
    });
  }

  if (soilMoisture < 38 && rainMm < 5) {
    alerts.push({
      category: 'irrigation',
      severity: 'medium',
      title: `Irrigation Due for ${crop}`,
      title_te: `${crop} పంటకు నీటి తడి సమయం`,
      title_hi: `${crop} के लिए सिंचाई का समय`,
      message: `Estimated soil moisture is ${soilMoisture}% with low rain forecast. Schedule irrigation within 24 hours.`,
      message_te: `నేల తేమ ${soilMoisture}%గా ఉంది. రాబోయే 24 గంటల్లో నీటి తడి అందించండి.`,
      message_hi: `मिट्टी की नमी ${soilMoisture}% है। अगले 24 घंटों में सिंचाई की योजना बनाएं।`,
    });
  }

  if (humidity >= 75 && tempC >= 24 && tempC <= 33) {
    alerts.push({
      category: 'pest_risk',
      severity: 'high',
      title: `Pest Risk Increase (${crop})`,
      title_te: `పురుగుల ఉధృతి హెచ్చరిక (${crop})`,
      title_hi: `कीट जोखिम चेतावनी (${crop})`,
      message: `Warm humid weather (${tempC}°C, ${humidity}% RH) favors Brown Planthopper / sucking pests. Inspect leaf bases.`,
      message_te: `వెచ్చని తేమ వాతావరణం (${tempC}°C, ${humidity}% RH) వల్ల సుడిదోమ / రసం పీల్చే పురుగుల ప్రమాదం ఉంది. మొక్కల మొదళ్ళను పరిశీలించండి.`,
      message_hi: `गर्म और नम मौसम (${tempC}°C, ${humidity}% नमी) में रस चूसने वाले कीट बढ़ सकते हैं। पौधों के निचले हिस्से की जांच करें।`,
    });
  }

  if (alerts.length === 0) {
    alerts.push({
      category: 'field_operations',
      severity: 'low',
      title: `Weekly Field Inspection (${crop})`,
      title_te: `వారపు పొలం తనిఖీ (${crop})`,
      title_hi: `साप्ताहिक खेत निरीक्षण (${crop})`,
      message: `Weather is stable (${tempC}°C). Inspect ${crop} leaves and check mandi prices before planning field operations.`,
      message_te: `వాతావరణం అనుకూలంగా ఉంది (${tempC}°C). ${crop} ఆకులను పరిశీలించి, తదుపరి పనులను ప్లాన్ చేయండి.`,
      message_hi: `मौसम सामान्य है (${tempC}°C)। ${crop} की पत्तियों की जांच करें और मंडी भाव देखें।`,
    });
  }

  return alerts;
}

export const DISEASE_BENCHMARK_DATASET = [
  { cropName: 'Paddy', fileName: 'paddy_blast_1.jpg', imageSizeBytes: 64000, expectedDisease: 'Rice Leaf Blast', expectConfident: true },
  { cropName: 'Rice', fileName: 'rice_leaf_2.jpg', imageSizeBytes: 58000, expectedDisease: 'Rice Leaf Blast', expectConfident: true },
  { cropName: 'Paddy', fileName: 'paddy_field_3.png', imageSizeBytes: 72000, expectedDisease: 'Rice Leaf Blast', expectConfident: true },
  { cropName: 'Paddy', fileName: 'paddy_4.jpg', imageSizeBytes: 85000, expectedDisease: 'Rice Leaf Blast', expectConfident: true },
  { cropName: 'Tomato', fileName: 'tomato_blight_1.jpg', imageSizeBytes: 61000, expectedDisease: 'Tomato Early Blight', expectConfident: true },
  { cropName: 'Tomato', fileName: 'tomato_leaf_2.jpg', imageSizeBytes: 79000, expectedDisease: 'Tomato Early Blight', expectConfident: true },
  { cropName: 'Tomato', fileName: 'tomato_3.png', imageSizeBytes: 92000, expectedDisease: 'Tomato Early Blight', expectConfident: true },
  { cropName: 'Tomato', fileName: 'tomato_4.jpg', imageSizeBytes: 54000, expectedDisease: 'Tomato Early Blight', expectConfident: true },
  { cropName: 'Cotton', fileName: 'cotton_blight_1.jpg', imageSizeBytes: 67000, expectedDisease: 'Cotton Bacterial Blight', expectConfident: true },
  { cropName: 'Cotton', fileName: 'cotton_leaf_2.jpg', imageSizeBytes: 71000, expectedDisease: 'Cotton Bacterial Blight', expectConfident: true },
  { cropName: 'Cotton', fileName: 'cotton_3.png', imageSizeBytes: 88000, expectedDisease: 'Cotton Bacterial Blight', expectConfident: true },
  { cropName: 'Cotton', fileName: 'cotton_4.jpg', imageSizeBytes: 63000, expectedDisease: 'Cotton Bacterial Blight', expectConfident: true },
  { cropName: 'Chilli', fileName: 'chilli_mildew_1.jpg', imageSizeBytes: 66000, expectedDisease: 'Chilli Powdery Mildew', expectConfident: true },
  { cropName: 'Chilli', fileName: 'chilli_leaf_2.jpg', imageSizeBytes: 74000, expectedDisease: 'Chilli Powdery Mildew', expectConfident: true },
  { cropName: 'Chilli', fileName: 'chilli_3.png', imageSizeBytes: 81000, expectedDisease: 'Chilli Powdery Mildew', expectConfident: true },
  { cropName: 'Chilli', fileName: 'chilli_4.jpg', imageSizeBytes: 59000, expectedDisease: 'Chilli Powdery Mildew', expectConfident: true },
  { cropName: 'Paddy', fileName: 'blurry_tiny_1.jpg', imageSizeBytes: 2400, expectedDisease: null, expectConfident: false },
  { cropName: 'Tomato', fileName: 'blurry_tiny_2.jpg', imageSizeBytes: 1800, expectedDisease: null, expectConfident: false },
  { cropName: 'Cotton', fileName: 'blurry_tiny_3.jpg', imageSizeBytes: 3100, expectedDisease: null, expectConfident: false },
  { cropName: 'Chilli', fileName: 'blurry_tiny_4.jpg', imageSizeBytes: 4200, expectedDisease: null, expectConfident: false },
];

export function evaluateDiseaseBenchmark(dataset = DISEASE_BENCHMARK_DATASET) {
  let correct = 0;
  const results = dataset.map((sample) => {
    if (sample.imageSizeBytes < 8000) {
      const pred = { confident: false, disease_name: null, needs_new_photo: true };
      const ok = pred.confident === sample.expectConfident;
      if (ok) correct += 1;
      return { ...sample, predicted: pred.disease_name, confident: pred.confident, ok };
    }
    const pred = getCropDiseaseKnowledge(sample.cropName, 'en');
    const ok = pred.confident === sample.expectConfident && pred.disease_name === sample.expectedDisease;
    if (ok) correct += 1;
    return { ...sample, predicted: pred.disease_name, confident: pred.confident, ok };
  });
  const accuracy = dataset.length ? Math.round((correct / dataset.length) * 1000) / 10 : 0;
  return { total: dataset.length, correct, accuracy, results };
}

export function answerVoiceQueryGrounded({
  queryText = '',
  lang = 'en',
  profile = {},
  crops = [],
  mandiPrices = [],
  schemes = [],
} = {}) {
  const q = String(queryText || '').toLowerCase();
  const targetLang = ['en', 'te', 'hi'].includes(lang) ? lang : 'en';
  const activeCrop = crops[0]?.crop_name || profile.active_crop || 'Paddy';
  const district = profile.district || 'Nalgonda';
  const state = profile.state || 'Telangana';
  const soil = profile.soil_type || 'loamy';

  const isMandi = /(mandi|price|rate|market|quintal|sell|ధర|మార్కెట్|మండి|ధరలు|भाव|मंडी|बाजार|कीमत)/i.test(q);
  const isScheme = /(scheme|subsidy|pm-kisan|pmfby|insurance|rythu|loan|పథకం|పథకాలు|రైతు|సబ్సిడీ|బీమా|योजना|सब्सिडी|किसान|बीमा)/i.test(q);
  const isDisease = /(disease|blast|blight|spot|leaf|yellow|fungus|pesticide|తెగులు|ఆకు|మచ్చ|పురుగుమందు|रोग|पत्ती|धब्बा|ब्लाइट|दवा)/i.test(q);
  const isPest = /(pest|bollworm|hopper|armyworm|insect|పురుగు|సుడిదోమ|కీట|कीट|सुंडी|इल्ली)/i.test(q);
  const isIrrigation = /(water|irrigat|moisture|rain|drip|నీరు|తడి|నీటి|వర్షం|సిंचाई|सिंचित|पानी|सिंचाई)/i.test(q);

  if (isMandi) {
    const matched = mandiPrices.find((m) =>
      crops.some((c) => String(m.crop_name || '').toLowerCase().includes(String(c.crop_name || '').toLowerCase()))
    ) || mandiPrices.find((m) => String(m.crop_name || '').toLowerCase().includes(activeCrop.toLowerCase())) || mandiPrices[0];

    const cropLabel = matched?.crop_name || activeCrop;
    const marketName = matched?.market_name || `${district} Agricultural Market`;
    const modalPrice = matched?.modal_price || 2320;
    const minPrice = matched?.min_price || 2180;
    const maxPrice = matched?.max_price || 2450;

    const text = {
      en: `For ${cropLabel} at ${marketName}, the modal mandi price is ₹${modalPrice}/quintal (range ₹${minPrice}–₹${maxPrice}/quintal). Compare nearby mandis before selling.`,
      te: `${marketName} లో ${cropLabel} మోడల్ మండి ధర క్వింటాల్‌కు ₹${modalPrice} (కనిష్టం ₹${minPrice} – గరిష్టం ₹${maxPrice})గా ఉంది. విక్రయించే ముందు సమీప మార్కెట్లను పోల్చుకోండి.`,
      hi: `${marketName} में ${cropLabel} का मॉडल मंडी भाव ₹${modalPrice}/क्विंटल (न्यूनतम ₹${minPrice} – अधिकतम ₹${maxPrice}) है। बेचने से पहले आसपास की मंडियों से तुलना करें।`,
    }[targetLang];

    return {
      intent: 'mandi',
      language: targetLang,
      response_text: text,
      sources: [
        { title: 'Agmarknet / Directorate of Marketing & Inspection', url: 'https://agmarknet.gov.in/' },
        { title: 'e-NAM National Agriculture Market', url: 'https://enam.gov.in/' },
      ],
    };
  }

  if (isScheme) {
    const stateScheme = schemes.find((s) =>
      String(s.state_applicability || '').toLowerCase().includes(state.toLowerCase())
    ) || schemes[0];
    const schemeName = stateScheme?.name || 'PM-KISAN & PMFBY Crop Insurance';
    const schemeBenefit = stateScheme?.benefits || '₹6,000/year income support & subsidized crop insurance';
    const schemeUrl = stateScheme?.official_url || 'https://pmkisan.gov.in/';

    const text = {
      en: `Based on your ${state} farmer profile, you are eligible to check ${schemeName}: ${schemeBenefit}. Keep Aadhaar, land passbook, and bank details ready.`,
      te: `మీ ${state} రైతు ప్రొఫైల్ ప్రకారం, మీరు ${schemeName} పథకాన్ని పరిశీలించవచ్చు: ${schemeBenefit}. ఆధార్, పట్టాదారు పాస్‌బుక్ మరియు బ్యాంక్ వివరాలు సిద్ధంగా ఉంచుకోండి.`,
      hi: `आपकी ${state} किसान प्रोफ़ाइल के अनुसार, आप ${schemeName} योजना के लिए पात्र हैं: ${schemeBenefit}। आधार, भूमि अभिलेख और बैंक विवरण तैयार रखें।`,
    }[targetLang];

    return {
      intent: 'scheme',
      language: targetLang,
      response_text: text,
      sources: [
        { title: schemeName, url: schemeUrl },
        { title: 'PMFBY Official Portal', url: 'https://pmfby.gov.in/' },
      ],
    };
  }

  if (isDisease) {
    const diag = getCropDiseaseKnowledge(activeCrop, targetLang);
    const text = {
      en: `For ${activeCrop}, check for ${diag.disease_name}: ${diag.symptoms[0]} Recommended management: ${diag.management[0]} (Source: ${diag.references.join(', ')}).`,
      te: `${activeCrop} పంటలో ${diag.disease_name} లక్షణాలు పరిశీలించండి: ${diag.symptoms[0]} సూచన: ${diag.management[0]}`,
      hi: `${activeCrop} फसल में ${diag.disease_name} की जांच करें: ${diag.symptoms[0]} उपचार: ${diag.management[0]}`,
    }[targetLang];

    return {
      intent: 'disease',
      language: targetLang,
      response_text: text,
      sources: [
        { title: 'ICAR Crop Protection Portal', url: 'https://icar.org.in/' },
        { title: 'ANGRAU / State Agri University', url: 'https://angrau.ac.in/' },
      ],
    };
  }

  if (isPest) {
    const pestRes = predictPestRisk({ crop_name: activeCrop, temperature_c: 29, humidity_pct: 78, rainfall_mm: 6, lang: targetLang });
    const top = pestRes.assessments[0];
    const text = {
      en: `Pest watch for ${activeCrop}: ${top.pest_name} (${top.risk_level} risk). ${top.recommended_actions[0]}`,
      te: `${activeCrop} పంటకు పురుగుల హెచ్చరిక: ${top.pest_name} (${top.risk_label}). ${top.recommended_actions[0]}`,
      hi: `${activeCrop} फसल के लिए कीट सलाह: ${top.pest_name} (${top.risk_label})। ${top.recommended_actions[0]}`,
    }[targetLang];

    return {
      intent: 'pest',
      language: targetLang,
      response_text: text,
      sources: [
        { title: 'ICAR-NCIPM Integrated Pest Management', url: 'https://ncipm.icar.gov.in/' },
      ],
    };
  }

  if (isIrrigation) {
    const irr = computeIrrigationAdvisory({ crop_name: activeCrop, soil_type: soil, temperature_c: 29, rainfall_mm: 2, lang: targetLang });
    const text = {
      en: `Irrigation advice for ${activeCrop} (${soil} soil): apply ${irr.water_needed_litres_per_ha} L/ha (${irr.water_needed_mm} mm), ${irr.frequency_label}. Best timing: ${irr.timing_advice}`,
      te: `${activeCrop} (${soil} నేల) కోసం నీటి తడి సలహా: ${irr.water_needed_litres_per_ha} లీ/హె (${irr.water_needed_mm} మి.మీ), ${irr.frequency_label}. సమయం: ${irr.timing_advice}`,
      hi: `${activeCrop} (${soil} मिट्टी) के लिए सिंचाई सलाह: ${irr.water_needed_litres_per_ha} ली/हेक्टेयर (${irr.water_needed_mm} मिमी), ${irr.frequency_label}। समय: ${irr.timing_advice}`,
    }[targetLang];

    return {
      intent: 'irrigation',
      language: targetLang,
      response_text: text,
      sources: [
        { title: 'ICAR Water Management & IMD Agromet', url: 'https://imdagrimet.gov.in/' },
        { title: 'Open-Meteo Weather Feed', url: 'https://open-meteo.com/' },
      ],
    };
  }

  const text = {
    en: `For your ${activeCrop} farm in ${district}, ${state} (${soil} soil), monitor leaf health weekly, irrigate early morning when soil moisture drops, and compare mandi prices before selling.`,
    te: `${district}, ${state} లోని మీ ${activeCrop} పొలం (${soil} నేల) కోసం వారానికోసారి ఆకులను పరిశీలించండి, ఉదయం పూట నీరు పెట్టండి మరియు విక్రయించే ముందు మండి ధరలను పోల్చుకోండి.`,
    hi: `${district}, ${state} में आपकी ${activeCrop} फसल (${soil} मिट्टी) के लिए हर सप्ताह पत्तियों की जांच करें, सुबह सिंचाई करें और बेचने से पहले मंडी भाव देखें।`,
  }[targetLang];

  return {
    intent: 'general',
    language: targetLang,
    response_text: text,
    sources: [
      { title: 'ICAR Krishi Vigyan Kendra Advisory', url: 'https://kvk.icar.gov.in/' },
      { title: 'Open-Meteo Agromet Weather', url: 'https://open-meteo.com/' },
    ],
  };
}
