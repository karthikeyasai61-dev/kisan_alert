import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, CheckCircle2, ExternalLink, Globe, Landmark, Loader2, MapPin, Phone, RefreshCw, User } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { DashboardShell } from '../components/DashboardShell';
import { apiFetch } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { setAppLanguage } from '../i18n';

export function GovernmentSchemesPage() {
  const { t, i18n } = useTranslation();
  const [schemes, setSchemes] = useState<any[]>([]);

  useEffect(() => {
    apiFetch('/schemes').then((d) => setSchemes(d.schemes || []));
  }, []);

  const lang = i18n.language;

  return (
    <DashboardShell title={t('sidebar.schemes')}>
      <div className="grid md:grid-cols-2 gap-5 items-stretch">
        {schemes.map((s) => {
          const title = lang === 'te' && s.name_te ? s.name_te : lang === 'hi' && s.name_hi ? s.name_hi : s.name;
          return (
            <div key={s.id} className="h-full rounded-3xl bg-white border border-slate-200 p-6 flex flex-col justify-between space-y-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#176B45] bg-[#E8F5E9] px-2.5 py-1 rounded-lg">{s.category}</span>
                  <span className="text-xs text-[#64748B]">{s.last_verified_date}</span>
                </div>
                <h2 className="font-bold text-lg text-[#1F2937] flex items-start gap-2">
                  <Landmark className="h-5 w-5 text-[#176B45] shrink-0 mt-0.5" />
                  <span>{title}</span>
                </h2>
                <p className="text-xs text-[#64748B]">{s.department}</p>
                <p className="text-sm text-[#1F2937]">{s.description}</p>
                <p className="text-xs text-[#64748B]">{s.benefits}</p>
              </div>
              <a
                href={s.official_url}
                target="_blank"
                rel="noreferrer"
                className="min-h-[42px] inline-flex items-center justify-center gap-2 px-4 rounded-xl bg-[#176B45] text-white text-sm font-semibold"
              >
                <span>{s.official_url.replace('https://', '').replace('/', '')}</span>
                <ExternalLink className="h-4 w-4" />
              </a>
            </div>
          );
        })}
      </div>
    </DashboardShell>
  );
}

export function HistoryPage() {
  const { t, i18n } = useTranslation();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

  const loadHistory = () => {
    setLoading(true);
    apiFetch('/farmer/history')
      .then(setData)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadHistory();
  }, []);

  const generateContextual = async () => {
    setGenerating(true);
    try {
      await apiFetch('/alerts/generate-contextual', {
        method: 'POST',
        body: JSON.stringify({ lang: i18n.language }),
      });
      loadHistory();
    } finally {
      setGenerating(false);
    }
  };

  const lang = i18n.language;

  return (
    <DashboardShell title={t('history.title')}>
      <div className="space-y-6">
        <div className="flex justify-end">
          <button
            type="button"
            disabled={generating}
            onClick={generateContextual}
            className="min-h-[44px] px-5 rounded-xl bg-[#176B45] text-white text-sm font-semibold inline-flex items-center gap-2"
          >
            {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
            <span>{generating ? t('history.generating') : t('history.generateBtn')}</span>
          </button>
        </div>

        {loading ? (
          <p className="text-sm text-[#64748B]">{t('common.loading')}</p>
        ) : (
          <div className="space-y-6">
            <section className="space-y-3">
              <h2 className="text-base font-bold text-[#1F2937]">{t('history.alertsHeading')}</h2>
              {data?.alerts?.length === 0 ? (
                <div className="rounded-3xl bg-white border border-slate-200 p-8 text-center text-sm text-[#64748B]">
                  {t('common.noData')}
                </div>
              ) : (
                <div className="grid md:grid-cols-2 gap-5 items-stretch">
                  {data.alerts.map((a: any) => {
                    const aTitle = lang === 'te' && a.title_te ? a.title_te : lang === 'hi' && a.title_hi ? a.title_hi : a.title;
                    const aMsg = lang === 'te' && a.message_te ? a.message_te : lang === 'hi' && a.message_hi ? a.message_hi : a.message;
                    return (
                      <div key={a.id} className="h-full rounded-3xl bg-white ka-card p-5 flex flex-col justify-between space-y-3">
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold uppercase text-[#176B45] bg-[#E8F5E9] px-2.5 py-1 rounded-lg flex items-center gap-1">
                              <Bell className="h-3.5 w-3.5" />
                              {t(`notifications.categories.${a.category}`, { defaultValue: String(a.category) })}
                            </span>
                            <span className="text-xs font-semibold text-amber-800 bg-amber-50 px-2.5 py-1 rounded-lg">
                              {t('history.severity')}: {t(`options.severities.${a.severity}`, { defaultValue: String(a.severity) })}
                            </span>
                          </div>
                          <h3 className="font-bold text-sm text-[#1F2937]">{aTitle}</h3>
                          <p className="text-xs text-[#64748B]">{aMsg}</p>
                        </div>
                        <div className="pt-3 border-t border-slate-100 space-y-1 text-xs">
                          {a.reason && <p className="text-[#64748B]"><strong>{t('history.reason')}:</strong> {a.reason}</p>}
                          {a.recommendation && <p className="text-[#176B45]"><strong>{t('history.recommendation')}:</strong> {a.recommendation}</p>}
                          <p className="text-[11px] text-[#64748B]">{new Date(a.created_at).toLocaleString()}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            <div className="grid md:grid-cols-2 gap-6 items-stretch">
              <div className="h-full rounded-3xl bg-white border border-slate-200 p-6 space-y-3">
                <h2 className="font-bold text-[#1F2937]">{t('history.scansHeading')} ({data?.diagnoses?.length || 0})</h2>
                {data?.diagnoses?.length ? (
                  data.diagnoses.map((d: any) => (
                    <div key={d.id} className="text-sm flex justify-between border-b border-slate-100 pb-2">
                      <span>{d.crop_name} — <strong>{d.disease_name}</strong></span>
                      <span className="text-xs text-[#64748B]">{new Date(d.created_at).toLocaleDateString()}</span>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-[#64748B]">{t('common.noData')}</p>
                )}
              </div>

              <div className="h-full rounded-3xl bg-white border border-slate-200 p-6 space-y-3">
                <h2 className="font-bold text-[#1F2937]">{t('history.pestsHeading')} ({data?.pests?.length || 0})</h2>
                {data?.pests?.length ? (
                  data.pests.map((p: any) => (
                    <div key={p.id} className="text-sm flex justify-between border-b border-slate-100 pb-2">
                      <span>{p.crop_name}</span>
                      <span className="text-xs text-[#64748B]">{new Date(p.created_at).toLocaleDateString()}</span>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-[#64748B]">{t('common.noData')}</p>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardShell>
  );
}

export function ProfilePage() {
  const { t, i18n } = useTranslation();
  const { user, farmerProfile, refreshMe } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [mobile, setMobile] = useState(user?.mobile || '');
  const [state, setState] = useState(farmerProfile?.state || 'Telangana');
  const [district, setDistrict] = useState(farmerProfile?.district || 'Nalgonda');
  const [village, setVillage] = useState(farmerProfile?.village || '');
  const [soilType, setSoilType] = useState(farmerProfile?.soil_type || 'loamy');
  const [language, setLanguage] = useState<'en' | 'te' | 'hi'>((i18n.language as any) || 'en');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setMobile(user.mobile || '');
    }
    if (farmerProfile) {
      setState(farmerProfile.state || 'Telangana');
      setDistrict(farmerProfile.district || 'Nalgonda');
      setVillage(farmerProfile.village || '');
      setSoilType(farmerProfile.soil_type || 'loamy');
    }
  }, [user, farmerProfile]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSaved(false);

    const cleanMob = mobile.replace(/\s+/g, '');
    if (cleanMob !== '' && !/^(\+91)?[6-9]\d{9}$/.test(cleanMob)) {
      setError(t('profile.mobileInvalid'));
      return;
    }

    setSaving(true);
    try {
      await apiFetch('/farmer/profile', {
        method: 'PUT',
        body: JSON.stringify({
          name,
          mobile: cleanMob,
          state,
          district,
          village,
          soil_type: soilType,
          language,
        }),
      });
      setAppLanguage(language);
      await refreshMe();
      setSaved(true);
    } catch (err: any) {
      setError(err.message || t('common.errorGeneric'));
    } finally {
      setSaving(false);
    }
  };

  const replayLabel =
    i18n.language === 'te'
      ? 'ఆన్‌బోర్డింగ్ మళ్ళీ చూడండి'
      : i18n.language === 'hi'
        ? 'ऑनबोर्डिंग दोबारा देखें'
        : 'Replay Onboarding';

  return (
    <DashboardShell title={t('profile.title')}>
      <div className="mb-4 flex justify-end">
        <Link
          to="/farmer/dashboard?tour=1"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#2E8B57]/35 bg-[#E8F5E9] text-[#176B45] text-xs font-bold hover:bg-emerald-100 ka-transition"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>{replayLabel}</span>
        </Link>
      </div>
      <form onSubmit={handleSave} className="space-y-6">
        {error && (
          <div className="rounded-2xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-[#DC2626]" role="alert">
            {error}
          </div>
        )}
        {saved && (
          <div className="rounded-2xl bg-[#E8F5E9] border border-[#2E8B57]/30 px-4 py-3 text-sm text-[#176B45] flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4" />
            <span>{t('profile.savedSuccess')}</span>
          </div>
        )}

        <div className="grid lg:grid-cols-3 gap-6 items-stretch">
          {/* Card 1: Personal & Mobile */}
          <div className="h-full rounded-3xl bg-white ka-card p-6 space-y-4">
            <div className="flex items-center gap-3.5 pb-3 border-b border-slate-100">
              <div className="h-14 w-14 rounded-2xl bg-[#176B45] text-white flex items-center justify-center text-xl font-bold shrink-0">
                {(name || 'F').charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0">
                <h2 className="font-bold text-base text-[#1F2937] truncate">{t('profile.personalCard')}</h2>
                <p className="text-xs text-[#64748B] truncate">{user?.email}</p>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#64748B] mb-1">
                <User className="h-3.5 w-3.5 inline mr-1" />{t('profile.fullName')}
              </label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#64748B] mb-1">
                <Phone className="h-3.5 w-3.5 inline mr-1" />{t('profile.mobile')}
              </label>
              <input
                type="tel"
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                placeholder={t('profile.mobilePlaceholder')}
                className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          </div>

          {/* Card 2: Location & Soil */}
          <div className="h-full rounded-3xl bg-white ka-card p-6 space-y-4">
            <h2 className="font-bold text-base text-[#1F2937] flex items-center gap-2 pb-3 border-b border-slate-100">
              <MapPin className="h-4 w-4 text-[#176B45]" />
              <span>{t('profile.farmCard')}</span>
            </h2>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#64748B] mb-1">{t('profile.state')}</label>
                <input
                  value={state}
                  onChange={(e) => setState(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#64748B] mb-1">{t('profile.district')}</label>
                <input
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#64748B] mb-1">{t('profile.village')}</label>
              <input
                value={village}
                onChange={(e) => setVillage(e.target.value)}
                className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#64748B] mb-1">{t('profile.soilType')}</label>
              <select
                value={soilType}
                onChange={(e) => setSoilType(e.target.value)}
                className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 text-sm bg-white"
              >
                <option value="loamy">{t('options.soils.loamy')}</option>
                <option value="black">{t('options.soils.black')}</option>
                <option value="red">{t('options.soils.red')}</option>
                <option value="clay">{t('options.soils.clay')}</option>
                <option value="sandy">{t('options.soils.sandy')}</option>
              </select>
            </div>
          </div>

          {/* Card 3: Language & Save */}
          <div className="h-full rounded-3xl bg-white ka-card p-6 flex flex-col justify-between space-y-4">
            <div className="space-y-4">
              <h2 className="font-bold text-base text-[#1F2937] flex items-center gap-2 pb-3 border-b border-slate-100">
                <Globe className="h-4 w-4 text-[#176B45]" />
                <span>{t('profile.langCard')}</span>
              </h2>
              <div>
                <label className="block text-xs font-semibold text-[#64748B] mb-1">{t('profile.language')}</label>
                <select
                  value={language}
                  onChange={(e) => {
                    const l = e.target.value as 'en' | 'te' | 'hi';
                    setLanguage(l);
                    setAppLanguage(l);
                  }}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  <option value="en">English</option>
                  <option value="te">తెలుగు (Telugu)</option>
                  <option value="hi">हिंदी (Hindi)</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full min-h-[46px] rounded-xl bg-[#176B45] hover:bg-[#135838] text-white text-sm font-semibold flex items-center justify-center gap-2"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{saving ? t('common.saving') : t('common.save')}</span>
            </button>
          </div>
        </div>
      </form>
    </DashboardShell>
  );
}
