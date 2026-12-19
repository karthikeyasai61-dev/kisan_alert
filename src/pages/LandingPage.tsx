import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useScroll, useTransform } from 'framer-motion';
import {
  ArrowRight,
  Bell,
  Bug,
  Calculator,
  CheckCircle2,
  ChevronDown,
  CloudRain,
  CloudSun,
  Droplets,
  Leaf,
  Mic,
  ScanLine,
  ShieldCheck,
  Smartphone,
  Sprout,
  TrendingUp,
  UserCheck,
  XCircle,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useTranslation } from 'react-i18next';
import { Navbar } from '../components/Navbar';
import { BrandLogo } from '../components/BrandLogo';
import { LANDING_CONTENT } from '../i18n/landingContent';

const SHOWCASE_ICONS = [Sprout, ScanLine, Droplets, Bug, TrendingUp, Calculator];
const FEATURE_CARDS_META = [
  { icon: Sprout, to: '/farmer/crop-recommendation', img: '/crops/paddy.jpg', span: 'lg:col-span-2' },
  { icon: ScanLine, to: '/farmer/crop-health', img: '/crops/tomato.jpg', span: '' },
  { icon: Droplets, to: '/farmer/irrigation', img: '/crops/maize.jpg', span: '' },
  { icon: Bug, to: '/farmer/crop-health', img: '/crops/cotton.jpg', span: '' },
  { icon: Bell, to: '/farmer/notifications', img: '/crops/wheat.jpg', span: '' },
  { icon: TrendingUp, to: '/farmer/market', img: '/crops/groundnut.jpg', span: 'lg:col-span-2' },
  { icon: Calculator, to: '/farmer/harvest-planner', img: '/crops/chilli.jpg', span: 'lg:col-span-2' },
  { icon: UserCheck, to: '/farmer/government-schemes', img: '/crops/paddy.jpg', span: 'lg:col-span-2' },
];
const ALERT_ICONS = [
  { icon: CloudRain, tone: 'border-amber-200 bg-amber-50/70 text-amber-900' },
  { icon: Bug, tone: 'border-red-200 bg-red-50/70 text-red-900' },
  { icon: Droplets, tone: 'border-emerald-200 bg-[#E8F5E9]/80 text-[#176B45]' },
  { icon: TrendingUp, tone: 'border-slate-200 bg-white text-[#1F2937]' },
];

export function LandingPage() {
  const { t, i18n } = useTranslation();
  const lang = (['en', 'te', 'hi'].includes(i18n.language) ? i18n.language : 'en') as 'en' | 'te' | 'hi';
  const c = LANDING_CONTENT[lang];

  const [activeShowcase, setActiveShowcase] = useState(0);
  const { scrollY } = useScroll();
  const heroBgY = useTransform(scrollY, [0, 600], [0, 90]);

  const currentShowcase = c.showcase.features[activeShowcase];
  const CurrentShowcaseIcon = SHOWCASE_ICONS[activeShowcase] || Sprout;

  const harvestSampleData = [
    { scenario: c.harvestSection.bars[0], revenue: 116000, profit: 84000 },
    { scenario: c.harvestSection.bars[1], revenue: 127500, profit: 89000 },
    { scenario: c.harvestSection.bars[2], revenue: 132000, profit: 97200 },
  ];

  return (
    <div className="min-h-screen bg-transparent text-[#1F2937]">
      <Navbar overHero />

      {/* 4.2 CINEMATIC HERO SECTION */}
      <section className="relative min-h-[92vh] flex items-center overflow-hidden bg-[#123D28]">
        <motion.div
          style={{ y: heroBgY }}
          className="absolute inset-0 pointer-events-none"
          aria-hidden="true"
        >
          <img
            src="/crops/paddy.jpg"
            alt=""
            className="w-full h-full object-cover opacity-50 scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#0E3A25]/75 via-[#12422B]/55 to-[#0B291B]/85" />
        </motion.div>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-16 w-full grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 text-white space-y-6">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.23, 1, 0.32, 1] }}
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/12 border border-white/20 backdrop-blur-sm text-xs font-medium text-emerald-100"
            >
              <Sprout className="h-3.5 w-3.5 text-emerald-300" />
              <span>{c.badge}</span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.08, ease: [0.23, 1, 0.32, 1] }}
              className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.08]"
            >
              {t('hero.headline')}
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.16, ease: [0.23, 1, 0.32, 1] }}
              className="text-base sm:text-lg text-emerald-50/90 max-w-2xl leading-relaxed"
            >
              {t('hero.subtitle')}
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.24, ease: [0.23, 1, 0.32, 1] }}
              className="flex flex-wrap items-center gap-4 pt-2"
            >
              <Link
                to="/demo"
                className="min-h-[48px] inline-flex items-center gap-2 px-6 rounded-xl bg-[#2E8B57] hover:bg-[#237246] text-white font-semibold shadow-lg ka-transition"
              >
                <span>{t('hero.ctaPrimary')}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#showcase"
                className="min-h-[48px] inline-flex items-center gap-2 px-6 rounded-xl bg-white/12 hover:bg-white/20 border border-white/25 text-white font-semibold backdrop-blur-sm ka-transition"
              >
                <span>{t('hero.ctaSecondary')}</span>
              </a>
            </motion.div>
          </div>

          {/* Floating Demo Status Cards */}
          <div className="lg:col-span-5 space-y-3.5">
            <div className="flex justify-end">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/35 border border-white/15 text-[11px] font-medium text-emerald-100">
                {t('hero.demoBadge')}
              </span>
            </div>
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, delay: 0.2, ease: [0.23, 1, 0.32, 1] }}
              className="rounded-2xl bg-white/95 backdrop-blur-md p-4 shadow-xl border border-white/40 flex items-center justify-between"
            >
              <div className="flex items-center gap-3.5">
                <div className="h-11 w-11 rounded-xl bg-[#E8F5E9] text-[#176B45] flex items-center justify-center">
                  <CloudSun className="h-6 w-6" />
                </div>
                <div>
                  <p className="text-xs font-medium text-[#64748B]">{c.demoCards.weatherLabel}</p>
                  <p className="text-lg font-bold text-[#1F2937]">{c.demoCards.weatherValue}</p>
                </div>
              </div>
              <span className="text-xs font-semibold text-[#176B45] bg-[#E8F5E9] px-2.5 py-1 rounded-lg">
                {c.demoCards.humidity}
              </span>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, delay: 0.3, ease: [0.23, 1, 0.32, 1] }}
              className="rounded-2xl bg-white/95 backdrop-blur-md p-4 shadow-xl border border-white/40 flex items-center justify-between"
            >
              <div className="flex items-center gap-3.5">
                <div className="h-11 w-11 rounded-xl bg-emerald-50 text-[#16A34A] flex items-center justify-center">
                  <Leaf className="h-6 w-6" />
                </div>
                <div>
                  <p className="text-xs font-medium text-[#64748B]">{c.demoCards.cropHealthLabel}</p>
                  <p className="text-lg font-bold text-[#1F2937]">{c.demoCards.cropHealthValue}</p>
                </div>
              </div>
              <span className="text-xs font-semibold text-[#16A34A] bg-emerald-50 px-2.5 py-1 rounded-lg">
                {c.demoCards.cropStage}
              </span>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, delay: 0.4, ease: [0.23, 1, 0.32, 1] }}
              className="rounded-2xl bg-white/95 backdrop-blur-md p-4 shadow-xl border border-white/40 flex items-center justify-between"
            >
              <div className="flex items-center gap-3.5">
                <div className="h-11 w-11 rounded-xl bg-amber-50 text-[#F59E0B] flex items-center justify-center">
                  <Bell className="h-6 w-6" />
                </div>
                <div>
                  <p className="text-xs font-medium text-[#64748B]">{c.demoCards.alertLabel}</p>
                  <p className="text-base font-bold text-[#1F2937]">{c.demoCards.alertValue}</p>
                </div>
              </div>
              <span className="text-xs font-semibold text-amber-700 bg-amber-50 px-2.5 py-1 rounded-lg">
                {c.demoCards.alertTime}
              </span>
            </motion.div>
          </div>
        </div>

        <a
          href="#showcase"
          aria-label={c.explorePlatform}
          className="absolute bottom-6 left-1/2 -translate-x-1/2 text-white/80 hover:text-white flex flex-col items-center gap-1 text-xs"
        >
          <span>{c.explorePlatform}</span>
          <ChevronDown className="h-5 w-5 animate-bounce" />
        </a>
      </section>

      {/* 4.3 INTERACTIVE PRODUCT SHOWCASE */}
      <section id="showcase" className="py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="max-w-3xl mb-12 rounded-3xl bg-white/85 backdrop-blur-sm p-6 border border-white/60 shadow-xs">
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#1F2937]">
            {c.showcase.heading}
          </h2>
          <p className="mt-3 text-lg text-[#64748B]">{c.showcase.subtitle}</p>
        </div>

        <div className="grid lg:grid-cols-12 gap-8 items-start">
          {/* Left: Interactive Dashboard Mockup */}
          <div className="lg:col-span-7 rounded-3xl bg-white ka-card overflow-hidden">
            <div className="bg-[#176B45] px-6 py-4 text-white flex items-center justify-between gap-3">
              <div>
                <p className="text-xs text-emerald-100">{c.showcase.previewHeader}</p>
                <p className="text-base font-bold">{c.showcase.farmerMeta}</p>
              </div>
              <span className="text-xs bg-white/15 px-3 py-1 rounded-full font-medium shrink-0">
                {currentShowcase.title}
              </span>
            </div>

            <div className="p-6 space-y-5">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="rounded-xl bg-[#F7F8F3] p-3 border border-slate-100">
                  <p className="text-[11px] text-[#64748B]">{c.showcase.miniWeatherLabel}</p>
                  <p className="text-sm font-bold text-[#1F2937]">{c.showcase.miniWeatherValue}</p>
                </div>
                <div className="rounded-xl bg-[#E8F5E9] p-3">
                  <p className="text-[11px] text-[#176B45]">{c.showcase.miniHealthLabel}</p>
                  <p className="text-sm font-bold text-[#176B45]">{c.showcase.miniHealthValue}</p>
                </div>
                <div className="rounded-xl bg-amber-50 p-3">
                  <p className="text-[11px] text-amber-800">{c.showcase.miniAlertsLabel}</p>
                  <p className="text-sm font-bold text-amber-900">{c.showcase.miniAlertsValue}</p>
                </div>
                <div className="rounded-xl bg-[#F7F8F3] p-3 border border-slate-100">
                  <p className="text-[11px] text-[#64748B]">{c.showcase.miniMandiLabel}</p>
                  <p className="text-sm font-bold text-[#1F2937]">{c.showcase.miniMandiValue}</p>
                </div>
              </div>

              <motion.div
                key={`${lang}-${currentShowcase.id}`}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25, ease: [0.23, 1, 0.32, 1] }}
                className="rounded-2xl border border-[#2E8B57]/25 bg-[#F7F8F3] p-5 space-y-3"
              >
                <div className="flex items-center gap-3">
                  <div className="h-9 w-9 rounded-xl bg-[#176B45] text-white flex items-center justify-center shrink-0">
                    <CurrentShowcaseIcon className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs font-medium text-[#64748B]">{currentShowcase.metricLabel}</p>
                    <p className="text-base font-bold text-[#1F2937]">{currentShowcase.metricValue}</p>
                  </div>
                </div>
                <p className="text-sm text-[#1F2937]">{currentShowcase.detail}</p>
                <p className="text-xs text-[#64748B]">{currentShowcase.summary}</p>
              </motion.div>

              <div className="rounded-2xl bg-white border border-slate-200 p-4">
                <p className="text-xs font-semibold text-[#64748B] mb-2">{c.showcase.tasksTitle}</p>
                <ul className="space-y-2 text-sm text-[#1F2937]">
                  {c.showcase.tasks.map((task) => (
                    <li key={task} className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-[#16A34A] shrink-0" />
                      <span>{task}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          {/* Right: 6 Clickable Feature Selectors */}
          <div className="lg:col-span-5 space-y-2.5">
            {c.showcase.features.map((item, idx) => {
              const Icon = SHOWCASE_ICONS[idx] || Sprout;
              const selected = idx === activeShowcase;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveShowcase(idx)}
                  className={`w-full text-left p-4 rounded-2xl border ka-transition flex items-start gap-3.5 ${
                    selected
                      ? 'bg-[#176B45] text-white border-[#176B45] shadow-md'
                      : 'bg-white text-[#1F2937] border-slate-200 hover:border-[#2E8B57]/50 hover:bg-[#E8F5E9]/40'
                  }`}
                >
                  <div
                    className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 ${
                      selected ? 'bg-white/15 text-white' : 'bg-[#E8F5E9] text-[#176B45]'
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-sm sm:text-base">{item.title}</p>
                    <p className={`text-xs mt-1 line-clamp-2 ${selected ? 'text-emerald-100' : 'text-[#64748B]'}`}>
                      {item.summary}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4.4 TRADITIONAL VS SMART FARMING */}
      <section className="py-16 bg-white/85 backdrop-blur-xs border-y border-slate-200/70 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="max-w-2xl mb-10">
            <h2 className="text-3xl font-bold text-[#1F2937]">{c.compare.heading}</h2>
            <p className="mt-2 text-[#64748B]">{c.compare.subtitle}</p>
          </div>
          <div className="grid md:grid-cols-2 gap-6">
            <div className="rounded-3xl bg-[#F7F8F3] p-6 sm:p-8 border border-slate-200">
              <h3 className="text-lg font-bold text-[#1F2937] mb-4">{c.compare.traditionalTitle}</h3>
              <ul className="space-y-3.5 text-sm sm:text-base text-[#64748B]">
                {c.compare.traditional.map((text) => (
                  <li key={text} className="flex items-start gap-3">
                    <XCircle className="h-5 w-5 text-[#DC2626] shrink-0 mt-0.5" />
                    <span>{text}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-3xl bg-[#E8F5E9]/70 p-6 sm:p-8 border border-[#2E8B57]/25">
              <h3 className="text-lg font-bold text-[#176B45] mb-4">{c.compare.smartTitle}</h3>
              <ul className="space-y-3.5 text-sm sm:text-base text-[#1F2937]">
                {c.compare.smart.map((text) => (
                  <li key={text} className="flex items-start gap-3">
                    <CheckCircle2 className="h-5 w-5 text-[#16A34A] shrink-0 mt-0.5" />
                    <span>{text}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* 4.5 FEATURES SHOWCASE */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="max-w-2xl mb-12 rounded-3xl bg-white/85 backdrop-blur-sm p-6 border border-white/60 shadow-xs">
          <h2 className="text-3xl sm:text-4xl font-bold text-[#1F2937]">{c.featuresGrid.heading}</h2>
          <p className="mt-3 text-[#64748B]">{c.featuresGrid.subtitle}</p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {c.featuresGrid.items.map((item, idx) => {
            const meta = FEATURE_CARDS_META[idx];
            const Icon = meta.icon;
            return (
              <Link
                key={item.title}
                to={meta.to}
                className={`group rounded-3xl bg-white ka-card overflow-hidden flex flex-col ${meta.span}`}
              >
                <div className="h-44 overflow-hidden bg-slate-100">
                  <img
                    src={meta.img}
                    alt={item.title}
                    loading="lazy"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="h-9 w-9 rounded-xl bg-[#E8F5E9] text-[#176B45] flex items-center justify-center mb-3">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="font-bold text-[#1F2937] text-base">{item.title}</h3>
                    <p className="text-sm text-[#64748B] mt-1">{item.desc}</p>
                  </div>
                  <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#176B45]">
                    {c.featuresGrid.explore} <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 4.6 HOW IT WORKS */}
      <section id="technology" className="py-20 bg-white/85 backdrop-blur-xs border-y border-slate-200/70 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="max-w-2xl mb-12">
            <h2 className="text-3xl sm:text-4xl font-bold text-[#1F2937]">{c.howItWorks.heading}</h2>
            <p className="mt-2 text-[#64748B]">{c.howItWorks.subtitle}</p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {c.howItWorks.steps.map((item, idx) => (
              <motion.div
                key={item.step}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.35, delay: idx * 0.06, ease: [0.23, 1, 0.32, 1] }}
                className="rounded-2xl bg-[#F7F8F3] p-5 border border-slate-200/80"
              >
                <span className="text-xs font-bold text-[#176B45] bg-[#E8F5E9] px-2.5 py-1 rounded-lg">
                  {item.step}
                </span>
                <h3 className="font-bold text-[#1F2937] mt-4 text-base">{item.title}</h3>
                <p className="text-sm text-[#64748B] mt-1.5">{item.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* 4.7 VOICE ASSISTANT & HELPLINE + 4.8 SMART ALERTS */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto grid lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-6 space-y-5">
          <h2 className="text-3xl sm:text-4xl font-bold text-[#1F2937]">
            {c.voiceAndAlerts.voiceHeading}
          </h2>
          <p className="text-[#64748B]">{c.voiceAndAlerts.voiceSubtitle}</p>

          <div className="rounded-3xl bg-white ka-card p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 rounded-2xl bg-[#E8F5E9] text-[#176B45] flex items-center justify-center">
                <Mic className="h-6 w-6" />
              </div>
              <div className="flex items-center gap-1" aria-hidden="true">
                {[12, 24, 18, 28, 16, 22, 10].map((h, i) => (
                  <span
                    key={i}
                    style={{ height: `${h}px` }}
                    className="w-1.5 rounded-full bg-[#2E8B57]/70"
                  />
                ))}
              </div>
              <span className="text-xs font-medium text-[#64748B] ml-auto">{c.voiceAndAlerts.previewBadge}</span>
            </div>

            <div className="rounded-2xl bg-[#F7F8F3] p-3.5 text-sm font-medium text-[#1F2937]">
              {c.voiceAndAlerts.farmerPrefix}: "{c.voiceAndAlerts.sampleQuestion}"
            </div>
            <div className="rounded-2xl bg-[#E8F5E9] p-3.5 text-sm text-[#176B45]">
              {c.voiceAndAlerts.assistantPrefix}: {c.voiceAndAlerts.sampleAnswer}
            </div>

            <div className="rounded-2xl bg-[#F7F8F3] border border-[#2E8B57]/25 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold text-[#176B45]">{t('helpline.badge')}</p>
                <p className="text-sm font-bold text-[#1F2937]">{t('helpline.title')}</p>
              </div>
              <a
                href="tel:07971545322"
                className="min-h-[42px] px-4 rounded-xl bg-[#176B45] text-white text-sm font-bold inline-flex items-center justify-center shrink-0"
              >
                079 71545322
              </a>
            </div>

            <Link
              to="/farmer/voice-assistant"
              className="min-h-[44px] inline-flex items-center gap-2 px-5 rounded-xl bg-[#176B45] text-white text-sm font-semibold hover:bg-[#135838] ka-transition"
            >
              <Mic className="h-4 w-4" />
              <span>{c.voiceAndAlerts.openWorkspace}</span>
            </Link>
          </div>
        </div>

        <div className="lg:col-span-6 space-y-4">
          <h3 className="text-2xl font-bold text-[#1F2937]">{c.voiceAndAlerts.alertsHeading}</h3>
          <p className="text-sm text-[#64748B]">{c.voiceAndAlerts.alertsSubtitle}</p>
          <div className="space-y-3">
            {c.voiceAndAlerts.alerts.map((alert, idx) => {
              const Icon = ALERT_ICONS[idx].icon;
              return (
                <div key={alert.title} className={`rounded-2xl border p-4 flex items-start gap-3.5 ${ALERT_ICONS[idx].tone}`}>
                  <Icon className="h-5 w-5 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-sm">{alert.title}</p>
                    <p className="text-xs opacity-85 mt-0.5">{alert.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4.9 HARVEST INTELLIGENCE SHOWCASE */}
      <section className="py-20 bg-white/85 backdrop-blur-xs border-y border-slate-200/70 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto grid lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-5 space-y-4">
            <span className="text-xs font-semibold text-[#176B45] bg-[#E8F5E9] px-3 py-1 rounded-full">
              {c.harvestSection.badge}
            </span>
            <h2 className="text-3xl font-bold text-[#1F2937]">{c.harvestSection.heading}</h2>
            <p className="text-[#64748B] text-sm sm:text-base">{c.harvestSection.desc}</p>
            <Link
              to="/farmer/harvest-planner"
              className="min-h-[44px] inline-flex items-center gap-2 px-5 rounded-xl bg-[#2E8B57] text-white text-sm font-semibold hover:bg-[#176B45] ka-transition"
            >
              <span>{c.harvestSection.cta}</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="lg:col-span-7 rounded-3xl bg-[#F7F8F3] border border-slate-200 p-6">
            <p className="text-xs font-semibold text-[#64748B] mb-4">{c.harvestSection.chartTitle}</p>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={harvestSampleData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="scenario" tick={{ fill: '#1F2937', fontSize: 12 }} />
                  <YAxis tick={{ fill: '#64748B', fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="revenue" name={c.harvestSection.revenueLabel} fill="#2E8B57" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="profit" name={c.harvestSection.profitLabel} fill="#176B45" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </section>

      {/* 4.10 MULTILINGUAL & 4.11 MOBILE & 4.12 TRUST */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="rounded-3xl bg-white ka-card p-8 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#176B45]">
              <Smartphone className="h-4 w-4" />
              <span>{c.mobileAndTrust.badge}</span>
            </div>
            <h2 className="text-2xl font-bold text-[#1F2937]">{c.mobileAndTrust.heading}</h2>
            <p className="text-sm text-[#64748B]">{c.mobileAndTrust.desc}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            {[
              { icon: ShieldCheck, label: c.mobileAndTrust.trust[0] },
              { icon: CloudSun, label: c.mobileAndTrust.trust[1] },
              { icon: TrendingUp, label: c.mobileAndTrust.trust[2] },
            ].map((trust) => {
              const Icon = trust.icon;
              return (
                <div key={trust.label} className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#E8F5E9] text-[#176B45] text-xs font-semibold">
                  <Icon className="h-4 w-4" />
                  <span>{trust.label}</span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4.13 FINAL CTA & FOOTER */}
      <section className="py-20 bg-[#176B45] text-white px-4 sm:px-6 lg:px-8 text-center">
        <div className="max-w-3xl mx-auto space-y-6">
          <h2 className="text-3xl sm:text-4xl font-extrabold">{c.cta.heading}</h2>
          <p className="text-emerald-100 text-base sm:text-lg">{c.cta.subtitle}</p>
          <div className="flex flex-wrap justify-center gap-4">
            <Link
              to="/register"
              className="min-h-[48px] inline-flex items-center px-6 rounded-xl bg-white text-[#176B45] font-bold hover:bg-emerald-50 ka-transition"
            >
              {c.cta.primary}
            </Link>
            <Link
              to="/demo"
              className="min-h-[48px] inline-flex items-center px-6 rounded-xl border border-white/30 text-white font-semibold hover:bg-white/10 ka-transition"
            >
              {c.cta.secondary}
            </Link>
          </div>
        </div>
      </section>

      <footer className="bg-white border-t border-slate-200 py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto grid sm:grid-cols-2 lg:grid-cols-4 gap-8 text-sm">
          <div className="space-y-3">
            <BrandLogo />
            <p className="text-[#64748B] text-xs leading-relaxed">{c.footer.motto}</p>
          </div>
          <div>
            <p className="font-bold text-[#1F2937] mb-3">{c.footer.platform}</p>
            <ul className="space-y-2 text-[#64748B]">
              <li><Link to="/features" className="hover:text-[#176B45]">{t('nav.features')}</Link></li>
              <li><Link to="/how-it-works" className="hover:text-[#176B45]">{t('nav.howItWorks')}</Link></li>
              <li><Link to="/about" className="hover:text-[#176B45]">{t('nav.about')}</Link></li>
            </ul>
          </div>
          <div>
            <p className="font-bold text-[#1F2937] mb-3">{c.footer.access}</p>
            <ul className="space-y-2 text-[#64748B]">
              <li><Link to="/login" className="hover:text-[#176B45]">{t('nav.login')}</Link></li>
              <li><Link to="/register" className="hover:text-[#176B45]">{t('nav.getStarted')}</Link></li>
              <li><Link to="/farmer/government-schemes" className="hover:text-[#176B45]">{c.footer.schemes}</Link></li>
            </ul>
          </div>
          <div>
            <p className="font-bold text-[#1F2937] mb-3">{c.footer.knowledge}</p>
            <p className="text-xs text-[#64748B] leading-relaxed">{c.footer.knowledgeDesc}</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
