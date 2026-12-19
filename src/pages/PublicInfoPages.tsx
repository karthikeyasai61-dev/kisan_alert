import { Link } from 'react-router-dom';
import { Navbar } from '../components/Navbar';
import { CheckCircle2, Sprout } from 'lucide-react';

export function AboutPage() {
  return (
    <div className="min-h-screen bg-transparent">
      <Navbar />
      <main className="max-w-4xl mx-auto px-4 pt-28 pb-16 space-y-6">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#E8F5E9] text-[#176B45] text-xs font-semibold">
          <Sprout className="h-4 w-4" />
          <span>About Kisan Alert</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-bold text-[#1F2937]">
          Simple for Farmers. Powerful through AI. Reliable through Agricultural Knowledge.
        </h1>
        <p className="text-[#64748B] leading-relaxed">
          Kisan Alert is a multilingual digital farming companion built for Indian farmers in English, Telugu (తెలుగు), and Hindi (हिंदी). It unifies crop suitability scoring, trained ML leaf disease screening, degree-day pest risk prediction, Open-Meteo weather intelligence, mandi price comparison, harvest scenario planning, and verified agriculture officer consultations.
        </p>
        <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-3">
          <h2 className="font-bold text-lg text-[#1F2937]">Our Reliability Commitments</h2>
          {[
            'Clear separation of live weather feeds, historical market data, and calculated estimates.',
            'Never guarantees crop yield or profit; all financial scenarios display user assumptions.',
            'Distinguishes AI-generated advisories from human Agriculture Officer verified responses.',
          ].map((item) => (
            <div key={item} className="flex items-start gap-2.5 text-sm text-[#1F2937]">
              <CheckCircle2 className="h-4 w-4 text-[#16A34A] shrink-0 mt-1" />
              <span>{item}</span>
            </div>
          ))}
        </div>
        <Link to="/register" className="inline-flex items-center px-5 py-3 rounded-xl bg-[#176B45] text-white font-semibold">
          Get Started
        </Link>
      </main>
    </div>
  );
}

export function FeaturesPage() {
  return (
    <div className="min-h-screen bg-transparent">
      <Navbar />
      <main className="max-w-5xl mx-auto px-4 pt-28 pb-16 space-y-8">
        <h1 className="text-3xl sm:text-4xl font-bold text-[#1F2937]">Platform Features</h1>
        <div className="grid sm:grid-cols-2 gap-5">
          {[
            ['AI Crop Recommendation', 'Scores crops against soil type, pH, season, rainfall, and budget.'],
            ['ML Disease Detection', 'Validates leaf photos and runs a trained scikit-learn classifier with ICAR references.'],
            ['Pest Risk Prediction', 'Growing Degree-Day (GDD) rules for Brown Planthopper, Pink Bollworm, Fall Armyworm & Fruit Borer.'],
            ['Smart Irrigation', 'Calculates crop ET demand vs Open-Meteo 7-day rainfall forecast.'],
            ['Market Intelligence', 'Compares mandi min, max, and modal prices in ₹/quintal.'],
            ['Harvest Scenario Planner', 'Compares sell-now, store-later, and alternate market net profit.'],
            ['Multilingual Voice Assistant', 'Supports English, Telugu, and Hindi voice/text agricultural queries.'],
            ['Officer & Admin Dashboards', 'Regional monitoring, verified advisories, RBAC, and audit logging.'],
          ].map(([title, desc]) => (
            <div key={title} className="rounded-2xl bg-white border border-slate-200 p-6">
              <h2 className="font-bold text-[#1F2937]">{title}</h2>
              <p className="text-sm text-[#64748B] mt-1.5">{desc}</p>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}

export function HowItWorksPage() {
  return (
    <div className="min-h-screen bg-transparent">
      <Navbar />
      <main className="max-w-4xl mx-auto px-4 pt-28 pb-16 space-y-6">
        <h1 className="text-3xl sm:text-4xl font-bold text-[#1F2937]">How Kisan Alert Works</h1>
        <div className="space-y-4">
          {[
            ['01 — Create Your Farm Profile', 'Complete the 5-step onboarding with your district, soil type, water source, and active crops.'],
            ['02 — Get Personalised Crop Insights', 'Use Crop Recommendation to evaluate suitability and estimated cultivation costs.'],
            ['03 — Monitor Crop Health', 'Upload leaf photos for ML disease detection and check degree-day pest risk alerts.'],
            ['04 — Receive Smart Alerts', 'Stay updated on weather warnings, irrigation timing, and mandi price movements.'],
            ['05 — Plan Your Harvest', 'Use the Harvest Scenario Planner to compare selling strategies and break-even prices.'],
          ].map(([title, desc]) => (
            <div key={title} className="rounded-2xl bg-white border border-slate-200 p-5">
              <h2 className="font-bold text-[#176B45]">{title}</h2>
              <p className="text-sm text-[#64748B] mt-1">{desc}</p>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
