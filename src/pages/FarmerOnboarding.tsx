import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, Loader2, MapPin } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';
import { BrandLogo } from '../components/BrandLogo';
import { AuthVideoBackground } from '../components/AuthVideoBackground';

export function FarmerOnboarding() {
  const { user, refreshMe } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [locating, setLocating] = useState(false);
  const [locStatus, setLocStatus] = useState<'idle' | 'granted' | 'denied'>('idle');

  const [form, setForm] = useState({
    name: user?.name || '',
    mobile: user?.mobile || '',
    preferred_language: (user?.language || 'en') as 'en' | 'te' | 'hi',
    state: '',
    district: '',
    village: '',
    latitude: 0,
    longitude: 0,
    land_area: 2.5,
    soil_type: 'loamy',
    soil_ph: 6.7,
    water_availability: 'moderate',
    current_crops: 'Paddy (Rice)',
    sowing_date: new Date().toISOString().slice(0, 10),
  });

  const detectGPS = () => {
    if (!navigator.geolocation) {
      setLocStatus('denied');
      setError('Location services are not supported by this browser.');
      return;
    }
    setLocating(true);
    setError('');
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(4));
        const lon = Number(pos.coords.longitude.toFixed(4));
        let state = 'Detected Region';
        let district = 'Local District';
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
        setError('Please allow location permission in your browser to continue.');
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  useEffect(() => {
    if (step === 2 && locStatus === 'idle' && !locating) {
      detectGPS();
    }
  }, [step]);

  const handleFinish = async () => {
    setSaving(true);
    setError('');
    try {
      await apiFetch('/farmer/onboarding', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          current_crops: form.current_crops.split(',').map((s) => s.trim()).filter(Boolean),
        }),
      });
      await refreshMe();
      navigate('/farmer/dashboard');
    } catch (err: any) {
      setError(err.message || 'Failed to save onboarding');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="relative min-h-screen py-10 px-4">
      <AuthVideoBackground />
      <div className="relative z-10 max-w-xl mx-auto space-y-6">
        <div className="flex items-center justify-between bg-white/90 backdrop-blur-md rounded-2xl px-4 py-2.5 shadow-sm">
          <BrandLogo />
          <span className="text-xs font-semibold text-[#176B45] bg-[#E8F5E9] px-3 py-1.5 rounded-full">
            Step {step} of 5
          </span>
        </div>

        <div className="bg-white/95 backdrop-blur-md rounded-3xl ka-card p-6 sm:p-8 space-y-6">
          <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-[#176B45] transition-all duration-300"
              style={{ width: `${(step / 5) * 100}%` }}
            />
          </div>

          {error && <div className="p-3 rounded-xl bg-red-50 text-sm text-[#DC2626]">{error}</div>}

          {step === 1 && (
            <div className="space-y-4">
              <h1 className="text-xl font-bold">1. Farmer Identity & Language</h1>
              <div>
                <label className="block text-sm font-medium mb-1">Full Name</label>
                <input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Mobile Number</label>
                <input
                  value={form.mobile}
                  onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                  placeholder="+919876543210"
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Preferred Language</label>
                <select
                  value={form.preferred_language}
                  onChange={(e) => setForm({ ...form, preferred_language: e.target.value as 'en' | 'te' | 'hi' })}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  <option value="en">English</option>
                  <option value="te">తెలుగు (Telugu)</option>
                  <option value="hi">हिंदी (Hindi)</option>
                </select>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <h1 className="text-xl font-bold">2. Automatic Farm Location</h1>
              <p className="text-sm text-[#64748B]">
                Kisan Alert automatically detects your location using your device GPS permission — no manual address entry needed.
              </p>

              <div className="rounded-2xl bg-[#F7F8F3] border border-slate-200 p-5 space-y-3">
                {locating ? (
                  <div className="flex items-center gap-2.5 text-sm font-semibold text-[#176B45]">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Requesting location permission and detecting your area...</span>
                  </div>
                ) : locStatus === 'granted' ? (
                  <div className="space-y-1 text-sm">
                    <p className="font-bold text-[#176B45] flex items-center gap-1.5">
                      <Check className="h-4 w-4" /> Location Detected Automatically
                    </p>
                    <p className="text-[#1F2937]">
                      {form.village ? `${form.village}, ` : ''}{form.district}, {form.state}
                    </p>
                    <p className="text-xs text-[#64748B]">
                      GPS Coordinates: {form.latitude}, {form.longitude}
                    </p>
                  </div>
                ) : (
                  <p className="text-sm text-[#64748B]">
                    Click below to grant location permission so we can tailor local weather and mandi alerts.
                  </p>
                )}

                <button
                  type="button"
                  onClick={detectGPS}
                  disabled={locating}
                  className="min-h-[42px] inline-flex items-center gap-2 px-4 rounded-xl bg-[#176B45] text-white text-sm font-semibold"
                >
                  <MapPin className="h-4 w-4" />
                  <span>{locStatus === 'granted' ? 'Refresh GPS Location' : 'Allow Location Permission'}</span>
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <h1 className="text-xl font-bold">3. Land & Soil Details</h1>
              <div>
                <label className="block text-sm font-medium mb-1">Total Land Area (Acres)</label>
                <input
                  type="number"
                  step="0.1"
                  value={form.land_area}
                  onChange={(e) => setForm({ ...form, land_area: Number(e.target.value) })}
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium mb-1">Soil Type</label>
                  <select
                    value={form.soil_type}
                    onChange={(e) => setForm({ ...form, soil_type: e.target.value })}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    <option value="loamy">Loamy</option>
                    <option value="black">Black Cotton</option>
                    <option value="red">Red Soil</option>
                    <option value="clay">Clay</option>
                    <option value="sandy">Sandy</option>
                    <option value="alluvial">Alluvial</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Soil pH (if known)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={form.soil_ph}
                    onChange={(e) => setForm({ ...form, soil_ph: Number(e.target.value) })}
                    className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-4">
              <h1 className="text-xl font-bold">4. Water & Current Crops</h1>
              <div>
                <label className="block text-sm font-medium mb-1">Water Availability</label>
                <select
                  value={form.water_availability}
                  onChange={(e) => setForm({ ...form, water_availability: e.target.value })}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  <option value="abundant">Abundant (Canal / Borewell)</option>
                  <option value="moderate">Moderate</option>
                  <option value="limited">Limited</option>
                  <option value="rainfed">Rainfed Only</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Current Crops (comma separated)</label>
                <input
                  value={form.current_crops}
                  onChange={(e) => setForm({ ...form, current_crops: e.target.value })}
                  placeholder="Paddy (Rice), Cotton"
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Sowing Date</label>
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
              <h1 className="text-xl font-bold">5. Review & Launch Dashboard</h1>
              <div className="rounded-2xl bg-[#F7F8F3] p-4 space-y-2 text-sm">
                <p><span className="text-[#64748B]">Farmer:</span> <strong>{form.name}</strong></p>
                <p><span className="text-[#64748B]">Location:</span> <strong>{form.village ? `${form.village}, ` : ''}{form.district}, {form.state}</strong></p>
                <p><span className="text-[#64748B]">Land & Soil:</span> <strong>{form.land_area} acres · {form.soil_type} (pH {form.soil_ph})</strong></p>
                <p><span className="text-[#64748B]">Crops:</span> <strong>{form.current_crops}</strong></p>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between pt-2">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => setStep((s) => s - 1)}
                className="min-h-[44px] px-5 rounded-xl border border-slate-300 text-sm font-semibold"
              >
                Back
              </button>
            ) : <div />}

            {step < 5 ? (
              <button
                type="button"
                onClick={() => setStep((s) => s + 1)}
                className="min-h-[44px] px-6 rounded-xl bg-[#176B45] text-white text-sm font-semibold"
              >
                Continue
              </button>
            ) : (
              <button
                type="button"
                disabled={saving}
                onClick={handleFinish}
                className="min-h-[44px] inline-flex items-center gap-2 px-6 rounded-xl bg-[#2E8B57] text-white text-sm font-semibold"
              >
                <Check className="h-4 w-4" />
                <span>{saving ? 'Saving...' : 'Complete Setup'}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
