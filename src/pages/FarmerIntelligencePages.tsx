import { useEffect, useMemo, useState } from 'react';
import { Bell, BellRing, Calculator, MapPin, Search, Trash2, TrendingUp } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useTranslation } from 'react-i18next';
import { DashboardShell } from '../components/DashboardShell';
import { WeatherWidget } from '../components/WeatherWidget';
import { SpeakButton } from '../components/SpeakButton';
import { apiFetch } from '../lib/api';

export function WeatherPage() {
  const { t, i18n } = useTranslation();
  const [weather, setWeather] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    apiFetch(`/weather?lang=${i18n.language}`)
      .then(setWeather)
      .finally(() => setLoading(false));
  }, [i18n.language]);

  return (
    <DashboardShell title={t('sidebar.weather')}>
      {loading ? (
        <p className="text-sm text-[#64748B]">{t('common.loading')}</p>
      ) : (
        <div className="space-y-6">
          <WeatherWidget weather={weather} />
          {weather?.warnings?.length > 0 && (
            <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 space-y-1 text-sm text-amber-900">
              {weather.warnings.map((w: string, i: number) => <p key={i}>• {w}</p>)}
            </div>
          )}
        </div>
      )}
    </DashboardShell>
  );
}

export function NotificationsPage() {
  const { t, i18n } = useTranslation();
  const [items, setItems] = useState<any[]>([]);
  const [category, setCategory] = useState('all');
  const [loading, setLoading] = useState(true);
  const [pushStatus, setPushStatus] = useState<string>(
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported'
  );

  const load = () => {
    setLoading(true);
    apiFetch(`/notifications${category !== 'all' ? `?category=${category}` : ''}`)
      .then((d) => setItems(d.notifications || []))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [category]);

  const openAndMarkRead = async (notif: any) => {
    if (!notif.is_read) {
      await apiFetch(`/notifications/${notif.id}/read`, { method: 'PATCH' });
      setItems((prev) => prev.map((n) => (n.id === notif.id ? { ...n, is_read: true } : n)));
    }
  };

  const removeNotification = async (id: string) => {
    await apiFetch(`/notifications/${id}`, { method: 'DELETE' });
    setItems((prev) => prev.filter((n) => n.id !== id));
  };

  const requestPush = async () => {
    if (typeof Notification === 'undefined') return;
    const perm = await Notification.requestPermission();
    setPushStatus(perm);
    if (perm === 'granted') {
      new Notification(t('brand'), {
        body: t('common.pushEnabled'),
      });
    }
  };

  const categories = ['all', 'weather', 'irrigation', 'schemes', 'market', 'crop_health'];
  const lang = i18n.language;

  return (
    <DashboardShell title={t('notifications.title')}>
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`min-h-[38px] px-3.5 rounded-xl text-xs font-semibold ka-transition ${
                  category === cat
                    ? 'bg-[#176B45] text-white'
                    : 'bg-white border border-slate-200 text-[#64748B] hover:bg-slate-50'
                }`}
              >
                {t(`notifications.categories.${cat}`)}
              </button>
            ))}
          </div>

          {pushStatus !== 'unsupported' && (
            <button
              type="button"
              onClick={requestPush}
              className="min-h-[38px] px-4 rounded-xl bg-[#E8F5E9] text-[#176B45] text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <BellRing className="h-3.5 w-3.5" />
              <span>
                {pushStatus === 'granted'
                  ? t('common.pushEnabled')
                  : pushStatus === 'denied'
                    ? t('common.pushDenied')
                    : t('common.enablePush')}
              </span>
            </button>
          )}
        </div>

        <p className="text-xs text-[#64748B]">{t('notifications.clickHint')}</p>

        {loading ? (
          <p className="text-sm text-[#64748B]">{t('common.loading')}</p>
        ) : items.length === 0 ? (
          <div className="rounded-3xl bg-white border border-slate-200 p-8 text-center text-sm text-[#64748B]">
            {t('notifications.empty')}
          </div>
        ) : (
          <div className="space-y-3">
            {items.map((n) => {
              const title = lang === 'te' && n.title_te ? n.title_te : lang === 'hi' && n.title_hi ? n.title_hi : n.title;
              const message = lang === 'te' && n.message_te ? n.message_te : lang === 'hi' && n.message_hi ? n.message_hi : n.message;
              return (
                <div
                  key={n.id}
                  onClick={() => openAndMarkRead(n)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') openAndMarkRead(n);
                  }}
                  className={`w-full text-left rounded-2xl border p-4 flex items-start justify-between gap-4 cursor-pointer ka-transition ${
                    n.is_read
                      ? 'bg-white border-slate-200 opacity-85'
                      : 'bg-[#E8F5E9]/75 border-[#2E8B57]/40 shadow-xs'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Bell className={`h-4 w-4 ${n.is_read ? 'text-[#64748B]' : 'text-[#176B45]'}`} />
                      <span className="text-xs font-bold uppercase text-[#176B45]">
                        {t(`notifications.categories.${n.category}`, { defaultValue: String(n.category) })}
                      </span>
                      <span className="text-xs text-[#64748B]">· {new Date(n.created_at).toLocaleString()}</span>
                    </div>
                    <p className="font-bold text-sm text-[#1F2937]">{title}</p>
                    <p className="text-sm text-[#64748B]">{message}</p>
                  </div>
                  <div className="flex flex-col items-end gap-2 shrink-0" onClick={(e) => e.stopPropagation()}>
                    <span
                      className={`px-2.5 py-1 rounded-full text-[11px] font-bold flex items-center gap-1.5 ${
                        n.is_read ? 'bg-slate-100 text-[#64748B]' : 'bg-red-50 text-[#DC2626]'
                      }`}
                    >
                      {!n.is_read && <span className="h-2 w-2 rounded-full bg-[#DC2626]" />}
                      {n.is_read ? t('common.read') : t('common.unread')}
                    </span>
                    <div className="flex items-center gap-2">
                      <SpeakButton text={`${title}. ${message}`} />
                      <button
                        type="button"
                        onClick={() => removeNotification(n.id)}
                        aria-label="Remove notification"
                        className="p-1.5 rounded-xl border border-red-200 text-[#DC2626] hover:bg-red-50 ka-transition"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </DashboardShell>
  );
}

export function MarketPage() {
  const { t } = useTranslation();
  const [prices, setPrices] = useState<any[]>([]);
  const [notice, setNotice] = useState('');
  const [search, setSearch] = useState('');
  const [commodity, setCommodity] = useState('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    setError('');
    const params = new URLSearchParams();
    if (commodity !== 'All') params.set('commodity', commodity);
    if (search) params.set('search', search);
    apiFetch(`/market/prices?${params.toString()}`)
      .then((d) => {
        setPrices(d.prices || []);
        setNotice(d.data_notice || '');
      })
      .catch(() => setError(t('market.error')))
      .finally(() => setLoading(false));
  }, [commodity, search]);

  return (
    <DashboardShell title={t('market.title')}>
      <div className="space-y-6">
        {notice && (
          <div className="rounded-2xl bg-amber-50 border border-amber-200 px-4 py-3 text-xs text-amber-900">
            {notice}
          </div>
        )}

        <div className="flex flex-wrap gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              placeholder={t('market.searchPlaceholder')}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full min-h-[42px] pl-10 pr-3 rounded-xl border border-slate-300 bg-white text-sm"
            />
          </div>
          <select
            value={commodity}
            onChange={(e) => setCommodity(e.target.value)}
            className="min-h-[42px] px-3 rounded-xl border border-slate-300 bg-white text-sm"
          >
            <option value="All">{t('market.allCrops')}</option>
            <option value="Paddy">{t('options.crops.Paddy')}</option>
            <option value="Cotton">{t('options.crops.Cotton')}</option>
            <option value="Chilli">{t('options.crops.Chilli')}</option>
            <option value="Maize">{t('options.crops.Maize')}</option>
            <option value="Groundnut">{t('options.crops.Groundnut')}</option>
            <option value="Wheat">{t('options.crops.Wheat')}</option>
          </select>
        </div>

        {loading ? (
          <p className="text-sm text-[#64748B]">{t('common.loading')}</p>
        ) : error ? (
          <div className="rounded-2xl bg-red-50 p-4 text-sm text-[#DC2626]">{error}</div>
        ) : prices.length === 0 ? (
          <div className="rounded-3xl bg-white border border-slate-200 p-8 text-center text-sm text-[#64748B]">
            {t('market.empty')}
          </div>
        ) : (
          <>
            <div className="rounded-3xl bg-white border border-slate-200 p-6">
              <h2 className="font-bold text-[#1F2937] mb-4 flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-[#176B45]" /> {t('market.modalPrice')} ({t('common.quintal')})
              </h2>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={prices.slice(0, 8)}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="market_name" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="modal_price" name={t('market.modalPrice')} fill="#176B45" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Equal-Sized Market Cards */}
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5 items-stretch">
              {prices.map((p) => (
                <div
                  key={p.id}
                  className="h-full rounded-3xl bg-white ka-card p-6 flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-bold text-lg text-[#1F2937]">{p.commodity}</h3>
                      {p.is_nearby && (
                        <span className="px-2.5 py-1 rounded-full bg-[#E8F5E9] text-[#176B45] text-[11px] font-bold shrink-0">
                          {t('market.nearbyBadge')}
                        </span>
                      )}
                    </div>
                    <p className="text-sm font-semibold text-[#176B45]">{p.market_name}</p>
                    <p className="text-xs text-[#64748B] flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" /> {p.district}, {p.state}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-100 space-y-2">
                    <div className="flex items-baseline justify-between">
                      <span className="text-xs text-[#64748B]">{t('market.modalPrice')}</span>
                      <span className="text-xl font-extrabold text-[#176B45]">₹{p.modal_price} <span className="text-xs font-normal text-[#64748B]">{p.unit}</span></span>
                    </div>
                    <div className="flex justify-between text-xs text-[#64748B]">
                      <span>{t('market.minPrice')}: ₹{p.min_price}</span>
                      <span>{t('market.maxPrice')}: ₹{p.max_price}</span>
                    </div>
                    <p className="text-[11px] text-[#64748B]">
                      {t('market.priceDate')}: {p.price_date} · {p.data_type}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </DashboardShell>
  );
}

const HARVEST_LABELS = {
  en: {
    cropName: 'Crop Name',
    yieldQtl: 'Estimated Yield (Quintals)',
    currentPrice: 'Current Mandi Price (₹/qtl)',
    expectedPrice: 'Expected Future Price (₹/qtl)',
    harvestExp: 'Harvesting Expense (₹)',
    transportExp: 'Transport Expense (₹)',
    storageExp: 'Storage Expense (₹)',
    altPrice: 'Alternate Market Price (₹/qtl)',
    sellNow: 'Sell Immediately',
    storeLater: 'Store & Sell Later',
    saved: 'Scenario saved successfully.',
  },
  te: {
    cropName: 'పంట పేరు',
    yieldQtl: 'అంచనా దిగుబడి (క్వింటాళ్ళు)',
    currentPrice: 'ప్రస్తుత మండి ధర (₹/క్వింటాల్)',
    expectedPrice: 'భవిష్యత్ అంచనా ధర (₹/క్వింటాల్)',
    harvestExp: 'కోత ఖర్చు (₹)',
    transportExp: 'రవాణా ఖర్చు (₹)',
    storageExp: 'నిల్వ ఖర్చు (₹)',
    altPrice: 'ప్రత్యామ్నాయ మార్కెట్ ధర (₹/క్వింటాల్)',
    sellNow: 'వెంటనే అమ్మండి',
    storeLater: 'నిల్వ చేసి తర్వాత అమ్మండి',
    saved: 'వివరాలు సేవ్ చేయబడ్డాయి.',
  },
  hi: {
    cropName: 'फसल का नाम',
    yieldQtl: 'अनुमानित उपज (क्विंटल)',
    currentPrice: 'वर्तमान मंडी भाव (₹/क्विंटल)',
    expectedPrice: 'अपेक्षित भविष्य भाव (₹/क्विंटल)',
    harvestExp: 'कटाई खर्च (₹)',
    transportExp: 'परिवहन खर्च (₹)',
    storageExp: 'भंडारण खर्च (₹)',
    altPrice: 'वैकल्पिक बाजार भाव (₹/क्विंटल)',
    sellNow: 'तुरंत बेचें',
    storeLater: 'संग्रह करें और बाद में बेचें',
    saved: 'परिदृश्य सफलतापूर्वक सहेजा गया।',
  },
} as const;

export function HarvestPlannerPage() {
  const { t, i18n } = useTranslation();
  const lang = (['en', 'te', 'hi'].includes(i18n.language) ? i18n.language : 'en') as 'en' | 'te' | 'hi';
  const lbl = HARVEST_LABELS[lang];
  const [form, setForm] = useState({
    crop_name: 'Paddy (Rice)',
    land_area_acres: 3,
    estimated_yield_quintals: 60,
    harvest_date: new Date().toISOString().slice(0, 10),
    current_mandi_price: 2300,
    expected_selling_price: 2550,
    harvesting_expense: 18000,
    transport_expense: 6000,
    storage_expense: 7500,
    other_expenses: 4000,
    alternate_market_name: 'Guntur Mandi',
    alternate_market_price: 2480,
  });
  const [savedResult, setSavedResult] = useState<any>(null);

  const scenarios = useMemo(() => {
    const qty = Math.max(1, form.estimated_yield_quintals);
    const baseExp = form.harvesting_expense + form.transport_expense + form.other_expenses;
    const grossA = qty * form.current_mandi_price;
    const netA = grossA - baseExp;
    const expB = baseExp + form.storage_expense;
    const grossB = qty * form.expected_selling_price;
    const netB = grossB - expB;
    const expC = form.harvesting_expense + form.transport_expense * 1.35 + form.other_expenses;
    const grossC = qty * form.alternate_market_price;
    const netC = grossC - expC;

    return [
      { key: 'A', name: lbl.sellNow, revenue: grossA, expenses: baseExp, net_profit: netA },
      { key: 'B', name: lbl.storeLater, revenue: grossB, expenses: expB, net_profit: netB },
      { key: 'C', name: form.alternate_market_name, revenue: grossC, expenses: Math.round(expC), net_profit: Math.round(netC) },
    ];
  }, [form, lbl.sellNow, lbl.storeLater]);

  const best = scenarios.reduce((a, b) => (b.net_profit > a.net_profit ? b : a), scenarios[0]);

  const saveScenario = async () => {
    const data = await apiFetch('/harvest/scenarios', { method: 'POST', body: JSON.stringify(form) });
    setSavedResult(data);
  };

  return (
    <DashboardShell title={t('sidebar.harvestPlanner')}>
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 rounded-3xl bg-white border border-slate-200 p-6 space-y-4 h-fit">
          <h2 className="font-bold text-[#1F2937] flex items-center gap-2">
            <Calculator className="h-4 w-4 text-[#176B45]" /> {t('sidebar.harvestPlanner')}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <div>
              <label className="block text-xs font-semibold text-[#475569] mb-1">{lbl.cropName}</label>
              <input value={form.crop_name} placeholder={lbl.cropName} onChange={(e) => setForm({ ...form, crop_name: e.target.value })} className="w-full min-h-[40px] px-3 rounded-xl border border-slate-300" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#475569] mb-1">{lbl.yieldQtl}</label>
              <input type="number" value={form.estimated_yield_quintals} placeholder={lbl.yieldQtl} onChange={(e) => setForm({ ...form, estimated_yield_quintals: Number(e.target.value) })} className="w-full min-h-[40px] px-3 rounded-xl border border-slate-300" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#475569] mb-1">{lbl.currentPrice}</label>
              <input type="number" value={form.current_mandi_price} placeholder={lbl.currentPrice} onChange={(e) => setForm({ ...form, current_mandi_price: Number(e.target.value) })} className="w-full min-h-[40px] px-3 rounded-xl border border-slate-300" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#475569] mb-1">{lbl.expectedPrice}</label>
              <input type="number" value={form.expected_selling_price} placeholder={lbl.expectedPrice} onChange={(e) => setForm({ ...form, expected_selling_price: Number(e.target.value) })} className="w-full min-h-[40px] px-3 rounded-xl border border-slate-300" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#475569] mb-1">{lbl.harvestExp}</label>
              <input type="number" value={form.harvesting_expense} placeholder={lbl.harvestExp} onChange={(e) => setForm({ ...form, harvesting_expense: Number(e.target.value) })} className="w-full min-h-[40px] px-3 rounded-xl border border-slate-300" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#475569] mb-1">{lbl.transportExp}</label>
              <input type="number" value={form.transport_expense} placeholder={lbl.transportExp} onChange={(e) => setForm({ ...form, transport_expense: Number(e.target.value) })} className="w-full min-h-[40px] px-3 rounded-xl border border-slate-300" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#475569] mb-1">{lbl.storageExp}</label>
              <input type="number" value={form.storage_expense} placeholder={lbl.storageExp} onChange={(e) => setForm({ ...form, storage_expense: Number(e.target.value) })} className="w-full min-h-[40px] px-3 rounded-xl border border-slate-300" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#475569] mb-1">{lbl.altPrice}</label>
              <input type="number" value={form.alternate_market_price} placeholder={lbl.altPrice} onChange={(e) => setForm({ ...form, alternate_market_price: Number(e.target.value) })} className="w-full min-h-[40px] px-3 rounded-xl border border-slate-300" />
            </div>
          </div>
          <button type="button" onClick={saveScenario} className="w-full min-h-[44px] rounded-xl bg-[#176B45] text-white text-sm font-semibold">
            {t('common.save')}
          </button>
          {savedResult && <p className="text-xs text-[#16A34A] font-semibold">{lbl.saved}</p>}
        </div>

        <div className="lg:col-span-7 space-y-5">
          <div className="grid sm:grid-cols-3 gap-4 items-stretch">
            {scenarios.map((s) => (
              <div key={s.key} className={`h-full rounded-2xl border p-4 ${best.key === s.key ? 'bg-[#E8F5E9] border-[#176B45]' : 'bg-white border-slate-200'}`}>
                <p className="text-xs font-bold text-[#176B45]">{s.name}</p>
                <p className="text-xl font-extrabold text-[#1F2937] mt-2">₹{s.net_profit.toLocaleString()}</p>
              </div>
            ))}
          </div>
          <div className="rounded-3xl bg-white border border-slate-200 p-6 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={scenarios}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="revenue" fill="#2E8B57" radius={[6, 6, 0, 0]} />
                <Bar dataKey="net_profit" fill="#176B45" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}
