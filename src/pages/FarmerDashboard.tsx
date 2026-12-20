import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Bell,
  Calculator,
  Droplets,
  HelpCircle,
  MapPin,
  Plus,
  ScanLine,
  Sprout,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { DashboardShell } from '../components/DashboardShell';
import { WeatherWidget } from '../components/WeatherWidget';
import { GuidedTour } from '../components/GuidedTour';
import { apiFetch } from '../lib/api';

export function FarmerDashboard() {
  const { t, i18n } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showAddCrop, setShowAddCrop] = useState(false);
  const [tourOpen, setTourOpen] = useState(false);
  const [cropForm, setCropForm] = useState({
    crop_name: '',
    variety: '',
    growth_stage: 'vegetative',
    area_acres: 1.5,
    sowing_date: new Date().toISOString().slice(0, 10),
  });

  const loadDashboard = () => {
    setLoading(true);
    apiFetch(`/farmer/dashboard?lang=${i18n.language}`)
      .then(setData)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadDashboard();
  }, [i18n.language]);

  useEffect(() => {
    if (loading || !data) return;
    if (searchParams.get('tour') === '1' || localStorage.getItem('ka_tour_done') !== '1') {
      setTourOpen(true);
    }
  }, [loading, data, searchParams]);

  const closeTour = () => {
    localStorage.setItem('ka_tour_done', '1');
    setTourOpen(false);
    if (searchParams.get('tour') === '1') {
      searchParams.delete('tour');
      setSearchParams(searchParams, { replace: true });
    }
  };

  const replayGuideLabel =
    i18n.language === 'te' ? 'గైడ్ చూడండి' : i18n.language === 'hi' ? 'गाइड देखें' : 'Replay Guide';

  const handleAddCrop = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/farmer/active-crop', {
      method: 'POST',
      body: JSON.stringify(cropForm),
    });
    setCropForm({ ...cropForm, crop_name: '', variety: '' });
    setShowAddCrop(false);
    loadDashboard();
  };

  const handleRemoveCrop = async (id: string) => {
    await apiFetch(`/farmer/active-crop/${id}`, { method: 'DELETE' });
    loadDashboard();
  };

  const quickActions = [
    { label: t('sidebar.cropRec'), to: '/farmer/crop-recommendation', icon: Sprout },
    { label: t('sidebar.cropHealth'), to: '/farmer/crop-health', icon: ScanLine },
    { label: t('sidebar.irrigation'), to: '/farmer/irrigation', icon: Droplets },
    { label: t('sidebar.market'), to: '/farmer/market', icon: TrendingUp },
    { label: t('sidebar.harvestPlanner'), to: '/farmer/harvest-planner', icon: Calculator },
    { label: t('sidebar.notifications'), to: '/farmer/notifications', icon: Bell },
  ];

  const lang = i18n.language;

  const translateCrop = (name: string) => {
    const n = (name || '').toLowerCase();
    if (n.includes('paddy') || n.includes('rice')) return t('options.crops.Paddy');
    if (n.includes('cotton')) return t('options.crops.Cotton');
    if (n.includes('chilli')) return t('options.crops.Chilli');
    if (n.includes('maize')) return t('options.crops.Maize');
    if (n.includes('groundnut')) return t('options.crops.Groundnut');
    if (n.includes('wheat')) return t('options.crops.Wheat');
    return name;
  };

  return (
    <DashboardShell title={t('dashboard.title')}>
      {loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 animate-pulse">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-36 rounded-3xl bg-white border border-slate-200" />
          ))}
        </div>
      ) : error ? (
        <div className="p-4 rounded-2xl bg-red-50 text-[#DC2626] text-sm">{error}</div>
      ) : (
        <div className="space-y-6">
          {/* 1. Main Heading / Overview */}
          <div className="rounded-3xl bg-[#176B45] text-white p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-emerald-100 text-xs font-medium flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5" />
                <span>{data.location}</span>
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold mt-1">
                {t('dashboard.namaste')}, {data.farmer_name}
              </h2>
              {data.farmer_code && (
                <div className="mt-3 inline-flex flex-wrap items-center gap-2.5 rounded-2xl bg-white/15 border border-white/25 px-4 py-2 backdrop-blur-xs">
                  <span className="text-xs font-semibold text-emerald-100">
                    {t('dashboard.farmerCodeLabel')}:
                  </span>
                  <span className="text-lg font-extrabold tracking-widest bg-white text-[#176B45] px-3 py-0.5 rounded-lg">
                    #{data.farmer_code}
                  </span>
                  <span className="text-[11px] text-emerald-100/90">
                    {t('dashboard.farmerCodeHelp')}
                  </span>
                </div>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
              <button
                type="button"
                onClick={() => setTourOpen(true)}
                className="min-h-[44px] inline-flex items-center gap-2 px-4 rounded-xl bg-white/15 border border-white/25 text-white text-sm font-bold hover:bg-white/25 ka-transition"
              >
                <HelpCircle className="h-4 w-4" />
                <span>{replayGuideLabel}</span>
              </button>
              <button
                type="button"
                onClick={() => setShowAddCrop((s) => !s)}
                className="min-h-[44px] inline-flex items-center gap-2 px-5 rounded-xl bg-white text-[#176B45] text-sm font-bold hover:bg-emerald-50 ka-transition"
              >
                <Plus className="h-4 w-4" />
                <span>{t('dashboard.addCropBtn')}</span>
              </button>
            </div>
          </div>

          {/* 2. Weather Immediately Below Dashboard Heading (Map shown only in Weather page) */}
          <div data-tour="weather">
            <WeatherWidget weather={data.weather} showMap={false} />
          </div>

          {/* Voice Agent Phone Helpline Banner for Non-Smartphone Users */}
          <div className="rounded-3xl bg-white ka-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <span className="text-xs font-bold text-[#176B45] bg-[#E8F5E9] px-2.5 py-1 rounded-full">
                {t('helpline.badge')}
              </span>
              <h3 className="font-bold text-base text-[#1F2937] pt-1">{t('helpline.title')}</h3>
              <p className="text-xs text-[#64748B]">{t('helpline.desc')}</p>
            </div>
            <a
              href="tel:07971545322"
              className="min-h-[46px] px-5 rounded-xl bg-[#176B45] text-white text-sm font-bold inline-flex items-center justify-center shrink-0 hover:bg-[#135838] ka-transition"
            >
              {t('helpline.callNow')}
            </a>
          </div>

          {/* Optional Add Active Crop Form */}
          {showAddCrop && (
            <form onSubmit={handleAddCrop} className="rounded-3xl bg-white border border-slate-200 p-6 space-y-4">
              <h3 className="font-bold text-[#1F2937]">{t('dashboard.addCropBtn')}</h3>
              <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
                <input
                  required
                  placeholder={t('dashboard.cropNameLabel')}
                  value={cropForm.crop_name}
                  onChange={(e) => setCropForm({ ...cropForm, crop_name: e.target.value })}
                  className="min-h-[42px] px-3 rounded-xl border border-slate-300 text-sm"
                />
                <input
                  placeholder={t('dashboard.varietyLabel')}
                  value={cropForm.variety}
                  onChange={(e) => setCropForm({ ...cropForm, variety: e.target.value })}
                  className="min-h-[42px] px-3 rounded-xl border border-slate-300 text-sm"
                />
                <select
                  value={cropForm.growth_stage}
                  onChange={(e) => setCropForm({ ...cropForm, growth_stage: e.target.value })}
                  className="min-h-[42px] px-3 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  <option value="initial">{t('dashboard.stages.initial')}</option>
                  <option value="vegetative">{t('dashboard.stages.vegetative')}</option>
                  <option value="flowering">{t('dashboard.stages.flowering')}</option>
                  <option value="maturity">{t('dashboard.stages.maturity')}</option>
                </select>
                <input
                  type="number"
                  step="0.5"
                  min="0.5"
                  value={cropForm.area_acres}
                  onChange={(e) => setCropForm({ ...cropForm, area_acres: Number(e.target.value) })}
                  className="min-h-[42px] px-3 rounded-xl border border-slate-300 text-sm"
                />
                <input
                  type="date"
                  value={cropForm.sowing_date}
                  onChange={(e) => setCropForm({ ...cropForm, sowing_date: e.target.value })}
                  className="min-h-[42px] px-3 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div className="flex gap-2">
                <button type="submit" className="min-h-[40px] px-5 rounded-xl bg-[#176B45] text-white text-sm font-semibold">
                  {t('common.save')}
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddCrop(false)}
                  className="min-h-[40px] px-4 rounded-xl border border-slate-300 text-sm font-semibold"
                >
                  {t('common.cancel')}
                </button>
              </div>
            </form>
          )}

          {/* 3. Active Crop Section (Equal-sized cards with exact crop image) */}
          <section data-tour="active-crop" className="space-y-3">
            <h3 className="text-base font-bold text-[#1F2937]">{t('dashboard.activeCropsTitle')}</h3>
            {data.crops?.length > 0 ? (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {data.crops.map((c: any) => (
                  <div
                    key={c.id}
                    className="h-full rounded-3xl bg-white ka-card overflow-hidden flex flex-col justify-between"
                  >
                    <div className="h-44 bg-slate-100 overflow-hidden">
                      <img
                        src={c.image_url}
                        alt={translateCrop(c.crop_name)}
                        className="w-full h-full object-cover"
                        loading="lazy"
                      />
                    </div>
                    <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <h4 className="font-bold text-lg text-[#1F2937]">{translateCrop(c.crop_name)}</h4>
                          <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-[#E8F5E9] text-[#176B45]">
                            {c.area_acres} {t('common.acres')}
                          </span>
                        </div>
                        {c.variety && <p className="text-xs text-[#64748B] mt-0.5">{c.variety}</p>}
                        <p className="text-xs text-[#64748B] mt-2">
                          {t('dashboard.stageLabel')}: <strong>{t(`dashboard.stages.${c.growth_stage}`, { defaultValue: String(c.growth_stage) })}</strong>
                        </p>
                        <p className="text-xs text-[#64748B]">
                          {t('dashboard.sowingDateLabel')}: {c.sowing_date}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveCrop(c.id)}
                        className="self-start inline-flex items-center gap-1 text-xs font-medium text-[#DC2626] hover:underline"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> {t('common.remove')}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-3xl bg-white border border-slate-200 p-8 text-center space-y-3">
                <Sprout className="h-10 w-10 text-[#176B45] mx-auto" />
                <p className="text-sm text-[#64748B] max-w-md mx-auto">{t('dashboard.noCrops')}</p>
                <button
                  type="button"
                  onClick={() => setShowAddCrop(true)}
                  className="min-h-[42px] inline-flex items-center gap-2 px-5 rounded-xl bg-[#176B45] text-white text-sm font-semibold"
                >
                  <Plus className="h-4 w-4" />
                  <span>{t('dashboard.addCropBtn')}</span>
                </button>
              </div>
            )}
          </section>

          {/* 4. Quick Actions (Equal-sized grid) */}
          <section data-tour="quick-actions" className="space-y-3">
            <h3 className="text-base font-bold text-[#1F2937]">{t('dashboard.quickActions')}</h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
              {quickActions.map((qa) => {
                const Icon = qa.icon;
                const translateCrop = (name: string) => {
    const n = (name || '').toLowerCase();
    if (n.includes('paddy') || n.includes('rice')) return t('options.crops.Paddy');
    if (n.includes('cotton')) return t('options.crops.Cotton');
    if (n.includes('chilli')) return t('options.crops.Chilli');
    if (n.includes('maize')) return t('options.crops.Maize');
    if (n.includes('groundnut')) return t('options.crops.Groundnut');
    if (n.includes('wheat')) return t('options.crops.Wheat');
    return name;
  };

  return (
                  <Link
                    key={qa.to}
                    to={qa.to}
                    className="h-full min-h-[112px] rounded-2xl bg-white ka-card p-4 flex flex-col items-center justify-center text-center gap-2.5 ka-transition"
                  >
                    <div className="h-10 w-10 rounded-xl bg-[#E8F5E9] text-[#176B45] flex items-center justify-center">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="text-xs font-semibold text-[#1F2937]">{qa.label}</span>
                  </Link>
                );
              })}
            </div>
          </section>

          {/* 5. Equal-Height Notifications & Market Snapshot Cards */}
          <div className="grid lg:grid-cols-2 gap-6 items-stretch">
            <div className="h-full rounded-3xl bg-white ka-card p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-bold text-[#1F2937] flex items-center gap-2">
                    <Bell className="h-4 w-4 text-[#176B45]" />
                    <span>{t('dashboard.unreadAlerts')} ({data.unread_notifications_count})</span>
                  </h3>
                  <Link to="/farmer/notifications" className="text-xs font-semibold text-[#176B45] hover:underline">
                    {t('dashboard.viewAll')}
                  </Link>
                </div>
                <div className="space-y-2.5">
                  {data.notifications?.length ? (
                    data.notifications.slice(0, 3).map((n: any) => {
                      const nTitle = lang === 'te' && n.title_te ? n.title_te : lang === 'hi' && n.title_hi ? n.title_hi : n.title;
                      const nMsg = lang === 'te' && n.message_te ? n.message_te : lang === 'hi' && n.message_hi ? n.message_hi : n.message;
                      const translateCrop = (name: string) => {
    const n = (name || '').toLowerCase();
    if (n.includes('paddy') || n.includes('rice')) return t('options.crops.Paddy');
    if (n.includes('cotton')) return t('options.crops.Cotton');
    if (n.includes('chilli')) return t('options.crops.Chilli');
    if (n.includes('maize')) return t('options.crops.Maize');
    if (n.includes('groundnut')) return t('options.crops.Groundnut');
    if (n.includes('wheat')) return t('options.crops.Wheat');
    return name;
  };

  return (
                        <div key={n.id} className="rounded-2xl bg-[#E8F5E9]/50 p-3.5 border border-[#2E8B57]/20">
                          <p className="text-sm font-semibold text-[#1F2937]">{nTitle}</p>
                          <p className="text-xs text-[#64748B] mt-0.5">{nMsg}</p>
                        </div>
                      );
                    })
                  ) : (
                    <p className="text-sm text-[#64748B]">{t('notifications.empty')}</p>
                  )}
                </div>
              </div>
            </div>

            <div className="h-full rounded-3xl bg-white ka-card p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-bold text-[#1F2937]">{t('dashboard.mandiSnapshot')}</h3>
                  <Link to="/farmer/market" className="text-xs font-semibold text-[#176B45] hover:underline">
                    {t('dashboard.compareMandis')}
                  </Link>
                </div>
                <div className="space-y-2.5">
                  {data.market_snapshot?.map((m: any) => (
                    <div key={m.id} className="flex items-center justify-between text-sm py-2 border-b border-slate-100 last:border-0">
                      <div>
                        <p className="font-semibold text-[#1F2937]">{translateCrop(m.commodity)}</p>
                        <p className="text-xs text-[#64748B]">{m.market_name}</p>
                      </div>
                      <span className="font-bold text-[#176B45]">₹{m.modal_price}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
      <GuidedTour open={tourOpen} onClose={closeTour} />
    </DashboardShell>
  );
}
