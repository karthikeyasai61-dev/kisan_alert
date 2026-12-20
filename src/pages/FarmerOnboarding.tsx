import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, Loader2, MapPin } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';
import { setAppLanguage } from '../i18n';
import { BrandLogo } from '../components/BrandLogo';
import { LanguageSelector } from '../components/LanguageSelector';
import { AuthVideoBackground } from '../components/AuthVideoBackground';

const ONBOARDING_COPY = {
  en: {
    stepOf: (s: number) => `Step ${s} of 5`,
    farmerId: 'Your 4-Digit Unique ID',
    s1Title: '1. Farmer Identity & Language',
    fullName: 'Full Name',
    mobileMandatory: 'Mobile Number (Required)',
    mobilePh: '9876543210',
    mobileInvalid: 'Please enter a valid 10-digit Indian mobile number.',
    prefLang: 'Preferred Language',
    s2Title: '2. Automatic Farm Location',
    s2Desc: 'Kisan Alert automatically detects your location using your device GPS permission — no manual address entry needed.',
    gpsDetecting: 'Requesting location permission and detecting your area...',
    gpsSuccess: 'Location Detected Automatically',
    gpsCoords: 'GPS Coordinates',
    gpsPrompt: 'Click below to grant location permission so we can tailor local weather and mandi alerts.',
    gpsRefresh: 'Refresh GPS Location',
    gpsAllow: 'Allow Location Permission',
    gpsUnsupported: 'Location services are not supported by this browser.',
    gpsDenied: 'Please allow location permission in your browser to continue.',
    s3Title: '3. Land & Soil Details',
    landArea: 'Total Land Area (Acres)',
    soilType: 'Soil Type',
    soilPh: 'Soil pH (Optional)',
    s4Title: '4. Water Availability & Current Crops',
    waterAvail: 'Water Availability',
    currentCrops: 'Current Crops (comma separated)',
    sowingDate: 'Sowing Date',
    s5Title: '5. Ready to Launch Your Farm Dashboard',
    s5Summary: 'Summary',
    s5Name: 'Name',
    s5Mobile: 'Mobile',
    s5Loc: 'Location',
    s5Soil: 'Soil',
    s5Land: 'Land',
    s5Crops: 'Crops',
    acres: 'acres',
    back: 'Back',
    skip: 'Skip',
    continue: 'Continue',
    complete: 'Complete Setup',
    saveFailed: 'Failed to save onboarding',
    soils: {
      loamy: 'Loamy',
      clay: 'Clay',
      black: 'Black Cotton',
      red: 'Red Soil',
      sandy: 'Sandy',
      alluvial: 'Alluvial',
    },
    waters: {
      abundant: 'Abundant (Canal / Borewell)',
      moderate: 'Moderate (Seasonal)',
      limited: 'Limited (Rainfed)',
    },
  },
  te: {
    stepOf: (s: number) => `దశ ${s} / 5`,
    farmerId: 'మీ 4-అంకెల ప్రత్యేక ID',
    s1Title: '1. రైతు వివరాలు & భాష',
    fullName: 'పూర్తి పేరు',
    mobileMandatory: 'మొబైల్ నంబర్ (తప్పనిసరి)',
    mobilePh: '9876543210',
    mobileInvalid: 'దయచేసి సరైన 10-అంకెల మొబైల్ నంబర్ నమోదు చేయండి.',
    prefLang: 'ఇష్టమైన భాష',
    s2Title: '2. ఆటోమేటిక్ పొలం లొకేషన్',
    s2Desc: 'కిసాన్ అలర్ట్ మీ పరికరం GPS అనుమతితో మీ ప్రాంతాన్ని ఆటోమేటిక్‌గా గుర్తిస్తుంది.',
    gpsDetecting: 'లొకేషన్ అనుమతి తీసుకుని మీ ప్రాంతాన్ని గుర్తిస్తోంది...',
    gpsSuccess: 'లొకేషన్ ఆటోమేటిక్‌గా గుర్తించబడింది',
    gpsCoords: 'GPS అక్షాంశ రేఖాంశాలు',
    gpsPrompt: 'మీ ప్రాంత వాతావరణం మరియు మండి ధరల కోసం కింది బటన్ నొక్కి GPS అనుమతి ఇవ్వండి.',
    gpsRefresh: 'GPS లొకేషన్ మళ్ళీ గుర్తించండి',
    gpsAllow: 'లొకేషన్ అనుమతి ఇవ్వండి',
    gpsUnsupported: 'ఈ బ్రౌజర్‌లో లొకేషన్ సపోర్ట్ లేదు.',
    gpsDenied: 'కొనసాగించడానికి దయచేసి లొకేషన్ అనుమతి ఇవ్వండి.',
    s3Title: '3. భూమి & నేల వివరాలు',
    landArea: 'మొత్తం భూమి విస్తీర్ణం (ఎకరాలు)',
    soilType: 'నేల రకం',
    soilPh: 'నేల pH (ఐచ్ఛికం)',
    s4Title: '4. నీటి వసతి & ప్రస్తుత పంటలు',
    waterAvail: 'నీటి లభ్యత',
    currentCrops: 'ప్రస్తుత పంటలు',
    sowingDate: 'విత్తిన తేదీ',
    s5Title: '5. మీ ఫార్మ్ డ్యాష్‌బోర్డ్ సిద్ధంగా ఉంది',
    s5Summary: 'సారాంశం',
    s5Name: 'పేరు',
    s5Mobile: 'మొబైల్',
    s5Loc: 'ప్రాంతం',
    s5Soil: 'నేల',
    s5Land: 'భూమి',
    s5Crops: 'పంటలు',
    acres: 'ఎకరాలు',
    back: 'వెనుకకు',
    skip: 'దాటవేయి',
    continue: 'తర్వాత',
    complete: 'సెటప్ పూర్తి చేయండి',
    saveFailed: 'వివరాలు సేవ్ చేయడంలో విఫలమైంది',
    soils: {
      loamy: 'ఒండ్రు నేల',
      clay: 'బంకమట్టి నేల',
      black: 'నల్లరేగడి నేల',
      red: 'ఎర్ర నేల',
      sandy: 'ఇసుక నేల',
      alluvial: 'సారవంతమైన ఒండ్రు నేల',
    },
    waters: {
      abundant: 'సమృద్ధిగా (కాలువ / బోరు)',
      moderate: 'మధ్యస్థంగా (సీజనల్)',
      limited: 'తక్కువగా (వర్షాధారం)',
    },
  },
  hi: {
    stepOf: (s: number) => `चरण ${s} / 5`,
    farmerId: 'आपका 4-अंकीय विशिष्ट ID',
    s1Title: '1. किसान पहचान और भाषा',
    fullName: 'पूरा नाम',
    mobileMandatory: 'मोबाइल नंबर (अनिवार्य)',
    mobilePh: '9876543210',
    mobileInvalid: 'कृपया सही 10-अंकीय मोबाइल नंबर दर्ज करें।',
    prefLang: 'पसंदीदा भाषा',
    s2Title: '2. स्वचालित खेत स्थान',
    s2Desc: 'किसान अलर्ट आपके डिवाइस की GPS अनुमति से आपका स्थान स्वतः पहचान लेता है।',
    gpsDetecting: 'स्थान अनुमति लेकर आपका क्षेत्र पहचाना जा रहा है...',
    gpsSuccess: 'स्थान स्वतः पहचाना गया',
    gpsCoords: 'GPS निर्देशांक',
    gpsPrompt: 'स्थानीय मौसम और मंडी अलर्ट पाने के लिए नीचे क्लिक करके GPS अनुमति दें।',
    gpsRefresh: 'GPS स्थान रीफ्रेश करें',
    gpsAllow: 'स्थान अनुमति दें',
    gpsUnsupported: 'इस ब्राउज़र में लोकेशन सेवा उपलब्ध नहीं है।',
    gpsDenied: 'आगे बढ़ने के लिए कृपया ब्राउज़र में लोकेशन अनुमति दें।',
    s3Title: '3. भूमि और मिट्टी का विवरण',
    landArea: 'कुल भूमि क्षेत्र (एकड़)',
    soilType: 'मिट्टी का प्रकार',
    soilPh: 'मिट्टी का pH (वैकल्पिक)',
    s4Title: '4. पानी की उपलब्धता और वर्तमान फसलें',
    waterAvail: 'पानी की उपलब्धता',
    currentCrops: 'वर्तमान फसलें',
    sowingDate: 'बुवाई की तारीख',
    s5Title: '5. आपका फार्म डैशबोर्ड तैयार है',
    s5Summary: 'सारांश',
    s5Name: 'नाम',
    s5Mobile: 'मोबाइल',
    s5Loc: 'स्थान',
    s5Soil: 'मिट्टी',
    s5Land: 'भूमि',
    s5Crops: 'फसलें',
    acres: 'एकड़',
    back: 'पीछे',
    skip: 'छोड़ें',
    continue: 'आगे बढ़ें',
    complete: 'सेटअप पूरा करें',
    saveFailed: 'ऑनबोर्डिंग सहेजने में विफल',
    soils: {
      loamy: 'दोमट मिट्टी',
      clay: 'चिकनी मिट्टी',
      black: 'काली कपास मिट्टी',
      red: 'लाल मिट्टी',
      sandy: 'बलुई मिट्टी',
      alluvial: 'जलोढ़ मिट्टी',
    },
    waters: {
      abundant: 'प्रचुर (नहर / बोरवेल)',
      moderate: 'मध्यम (मौसमी)',
      limited: 'सीमित (वर्षा आधारित)',
    },
  },
} as const;

export function FarmerOnboarding() {
  const { user, refreshMe } = useAuth();
  const { i18n } = useTranslation();
  const lang = (['en', 'te', 'hi'].includes(i18n.language) ? i18n.language : 'en') as 'en' | 'te' | 'hi';
  const copy = ONBOARDING_COPY[lang];
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [locating, setLocating] = useState(false);
  const [locStatus, setLocStatus] = useState<'idle' | 'granted' | 'denied'>('idle');

  const [form, setForm] = useState({
    name: user?.name || '',
    mobile: user?.mobile || '',
    preferred_language: lang,
    state: '',
    district: '',
    village: '',
    latitude: 0,
    longitude: 0,
    land_area: 2.5,
    soil_type: 'loamy',
    soil_ph: 6.7,
    water_availability: 'moderate',
    current_crops: lang === 'te' ? 'వరి' : lang === 'hi' ? 'धान' : 'Paddy',
    sowing_date: new Date().toISOString().slice(0, 10),
  });

  useEffect(() => {
    setForm((prev) => ({ ...prev, preferred_language: lang }));
  }, [lang]);

  const detectGPS = () => {
    if (!navigator.geolocation) {
      setLocStatus('denied');
      setError(copy.gpsUnsupported);
      return;
    }
    setLocating(true);
    setError('');
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(4));
        const lon = Number(pos.coords.longitude.toFixed(4));
        let state = 'Telangana';
        let district = 'Nalgonda';
        let village = '';
        try {
          const resp = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}`
          );
          if (resp.ok) {
            const geo = await resp.json();
            const addr = geo.address || {};
            state = addr.state || state;
            district = addr.state_district || addr.county || addr.city || district;
            village = addr.village || addr.town || addr.suburb || '';
          }
        } catch {
          // keep coordinates even if reverse-geocode is unreachable
        }
        setForm((prev) => ({
          ...prev,
          latitude: lat,
          longitude: lon,
          state,
          district,
          village,
        }));
        setLocStatus('granted');
        setLocating(false);
      },
      () => {
        setLocStatus('denied');
        setLocating(false);
        setError(copy.gpsDenied);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  useEffect(() => {
    if (step === 2 && locStatus === 'idle' && !locating) {
      detectGPS();
    }
  }, [step]);

  const handleNext = () => {
    setError('');
    if (step === 1) {
      const digits = form.mobile.replace(/\D/g, '');
      const valid10 = digits.length === 10 || (digits.length === 12 && digits.startsWith('91'));
      if (!valid10) {
        setError(copy.mobileInvalid);
        return;
      }
    }
    setStep((s) => s + 1);
  };

  const handleFinish = async () => {
    setSaving(true);
    setError('');
    try {
      await apiFetch('/farmer/onboarding', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          preferred_language: lang,
          current_crops: form.current_crops.split(',').map((s) => s.trim()).filter(Boolean),
        }),
      });
      await refreshMe();
      navigate('/farmer/dashboard');
    } catch (err: any) {
      setError(err.message || copy.saveFailed);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="relative min-h-screen py-10 px-4">
      <AuthVideoBackground />
      <div className="relative z-10 max-w-xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2 bg-white/90 backdrop-blur-md rounded-2xl px-4 py-2.5 shadow-sm">
          <BrandLogo />
          <div className="flex items-center gap-2">
            <LanguageSelector />
            <span className="text-xs font-semibold text-[#176B45] bg-[#E8F5E9] px-3 py-1.5 rounded-full">
              {copy.stepOf(step)}
            </span>
          </div>
        </div>

        <div className="bg-white/95 backdrop-blur-md rounded-3xl ka-card p-6 sm:p-8 space-y-6">
          {user?.farmer_code && (
            <div className="rounded-2xl bg-[#E8F5E9] border border-[#2E8B57]/30 px-4 py-2.5 flex items-center justify-between">
              <span className="text-xs font-bold text-[#176B45]">{copy.farmerId}:</span>
              <span className="text-base font-extrabold tracking-widest text-[#176B45]">#{user.farmer_code}</span>
            </div>
          )}

          <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-[#176B45] transition-all duration-300"
              style={{ width: `${(step / 5) * 100}%` }}
            />
          </div>

          {error && <div className="p-3 rounded-xl bg-red-50 text-sm text-[#DC2626]">{error}</div>}

          {step === 1 && (
            <div className="space-y-4">
              <h1 className="text-xl font-bold">{copy.s1Title}</h1>
              <div>
                <label className="block text-sm font-medium mb-1">{copy.fullName}</label>
                <input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">{copy.mobileMandatory}</label>
                <input
                  type="tel"
                  required
                  value={form.mobile}
                  onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                  placeholder={copy.mobilePh}
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">{copy.prefLang}</label>
                <select
                  value={lang}
                  onChange={(e) => {
                    const next = e.target.value as 'en' | 'te' | 'hi';
                    setAppLanguage(next);
                    setForm({ ...form, preferred_language: next });
                  }}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  <option value="en">English</option>
                  <option value="te">తెలుగు</option>
                  <option value="hi">हिंदी</option>
                </select>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <h1 className="text-xl font-bold">{copy.s2Title}</h1>
              <p className="text-sm text-[#64748B]">{copy.s2Desc}</p>

              <div className="rounded-2xl bg-[#F7F8F3] border border-slate-200 p-5 space-y-3">
                {locating ? (
                  <div className="flex items-center gap-2.5 text-sm font-semibold text-[#176B45]">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>{copy.gpsDetecting}</span>
                  </div>
                ) : locStatus === 'granted' ? (
                  <div className="space-y-1 text-sm">
                    <p className="font-bold text-[#176B45] flex items-center gap-1.5">
                      <Check className="h-4 w-4" /> {copy.gpsSuccess}
                    </p>
                    <p className="text-[#1F2937]">
                      {form.village ? `${form.village}, ` : ''}{form.district}, {form.state}
                    </p>
                    <p className="text-xs text-[#64748B]">
                      {copy.gpsCoords}: {form.latitude}, {form.longitude}
                    </p>
                  </div>
                ) : (
                  <p className="text-sm text-[#64748B]">{copy.gpsPrompt}</p>
                )}

                <button
                  type="button"
                  onClick={detectGPS}
                  disabled={locating}
                  className="min-h-[42px] inline-flex items-center gap-2 px-4 rounded-xl bg-[#176B45] text-white text-sm font-semibold"
                >
                  <MapPin className="h-4 w-4" />
                  <span>{locStatus === 'granted' ? copy.gpsRefresh : copy.gpsAllow}</span>
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <h1 className="text-xl font-bold">{copy.s3Title}</h1>
              <div>
                <label className="block text-sm font-medium mb-1">{copy.landArea}</label>
                <input
                  type="number"
                  step="0.1"
                  value={form.land_area}
                  onChange={(e) => setForm({ ...form, land_area: Number(e.target.value) })}
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">{copy.soilType}</label>
                <select
                  value={form.soil_type}
                  onChange={(e) => setForm({ ...form, soil_type: e.target.value })}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  {(['loamy', 'clay', 'black', 'red', 'sandy', 'alluvial'] as const).map((k) => (
                    <option key={k} value={k}>{copy.soils[k]}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">{copy.soilPh}</label>
                <input
                  type="number"
                  step="0.1"
                  value={form.soil_ph}
                  onChange={(e) => setForm({ ...form, soil_ph: Number(e.target.value) })}
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-4">
              <h1 className="text-xl font-bold">{copy.s4Title}</h1>
              <div>
                <label className="block text-sm font-medium mb-1">{copy.waterAvail}</label>
                <select
                  value={form.water_availability}
                  onChange={(e) => setForm({ ...form, water_availability: e.target.value })}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  {(['abundant', 'moderate', 'limited'] as const).map((k) => (
                    <option key={k} value={k}>{copy.waters[k]}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">{copy.currentCrops}</label>
                <input
                  value={form.current_crops}
                  onChange={(e) => setForm({ ...form, current_crops: e.target.value })}
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">{copy.sowingDate}</label>
                <input
                  type="date"
                  value={form.sowing_date}
                  onChange={(e) => setForm({ ...form, sowing_date: e.target.value })}
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            </div>
          )}

          {step === 5 && (
            <div className="space-y-4">
              <h1 className="text-xl font-bold">{copy.s5Title}</h1>
              <div className="rounded-2xl bg-[#F7F8F3] p-4 text-sm space-y-1.5">
                <p><span className="font-semibold">{copy.s5Name}:</span> {form.name}</p>
                <p><span className="font-semibold">{copy.s5Mobile}:</span> {form.mobile}</p>
                <p><span className="font-semibold">{copy.s5Loc}:</span> {form.district || '-'}, {form.state || '-'}</p>
                <p><span className="font-semibold">{copy.s5Soil}:</span> {copy.soils[form.soil_type as keyof typeof copy.soils] || form.soil_type} ({form.land_area} {copy.acres})</p>
                <p><span className="font-semibold">{copy.s5Crops}:</span> {form.current_crops}</p>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between pt-2">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => setStep(step - 1)}
                className="min-h-[44px] px-5 rounded-xl border border-slate-300 text-sm font-semibold"
              >
                {copy.back}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => navigate('/farmer/dashboard')}
                className="min-h-[44px] px-4 rounded-xl border border-slate-200 text-sm font-semibold text-[#64748B] hover:bg-slate-50"
              >
                {copy.skip}
              </button>
            )}

            {step < 5 ? (
              <button
                type="button"
                onClick={handleNext}
                className="min-h-[44px] px-6 rounded-xl bg-[#176B45] text-white text-sm font-semibold"
              >
                {copy.continue}
              </button>
            ) : (
              <button
                type="button"
                disabled={saving}
                onClick={handleFinish}
                className="min-h-[44px] px-6 rounded-xl bg-[#176B45] text-white text-sm font-semibold inline-flex items-center gap-2"
              >
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                <span>{copy.complete}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
