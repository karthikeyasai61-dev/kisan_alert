import React, { useEffect, useState } from 'react';
import { ArrowDown, ArrowDownRight, ArrowLeft, ArrowRight, ArrowUp, Check, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { SpeakButton } from './SpeakButton';

export interface TourStep {
  selector: string;
  arrow: 'up' | 'down' | 'down-right';
  title: { en: string; te: string; hi: string };
  desc: { en: string; te: string; hi: string };
}

const TOUR_STEPS: TourStep[] = [
  {
    selector: '[data-tour="weather"]',
    arrow: 'up',
    title: {
      en: '1. Live Local Weather',
      te: '1. స్థానిక వాతావరణ సమాచారం',
      hi: '1. स्थानीय मौसम की जानकारी',
    },
    desc: {
      en: 'Check live temperature, rainfall, humidity, and 7-day forecast for your exact farm location.',
      te: 'మీ పొలం ప్రాంతపు ఉష్ణోగ్రత, వర్షపాతం, తేమ మరియు 7 రోజుల వాతావరణ అంచనాను ఇక్కడ చూడండి.',
      hi: 'अपने खेत के स्थान का तापमान, बारिश, नमी और 7-दिन का मौसम पूर्वानुमान यहां देखें।',
    },
  },
  {
    selector: '[data-tour="active-crop"]',
    arrow: 'up',
    title: {
      en: '2. Your Active Crops',
      te: '2. మీ ప్రస్తుత పంటలు',
      hi: '2. आपकी सक्रिय फसलें',
    },
    desc: {
      en: 'Track each crop you are growing, its growth stage, sowing date, and acreage.',
      te: 'మీరు సాగు చేస్తున్న ప్రతి పంట, పెరుగుదల దశ, విత్తిన తేదీ మరియు విస్తీర్ణాన్ని ఇక్కడ చూడవచ్చు.',
      hi: 'अपनी उगाई जा रही हर फसल, उसकी वृद्धि अवस्था, बुवाई तिथि और क्षेत्रफल को यहां ट्रैक करें।',
    },
  },
  {
    selector: '[data-tour="quick-actions"]',
    arrow: 'up',
    title: {
      en: '3. AI Farming Tools',
      te: '3. AI వ్యవసాయ సేవలు',
      hi: '3. AI कृषि उपकरण',
    },
    desc: {
      en: 'Open Crop Recommendation, Crop Health (Disease & Pest), Smart Irrigation, Mandi Prices, and Harvest Planner.',
      te: 'పంట సూచన, పంట ఆరోగ్యం (తెగుళ్లు & పురుగులు), స్మార్ట్ నీటి తడి, మండి ధరలు మరియు హార్వెస్ట్ ప్లానర్‌ను ఇక్కడ తెరవండి.',
      hi: 'फसल सुझाव, फसल स्वास्थ्य (रोग और कीट), स्मार्ट सिंचाई, मंडी भाव और हार्वेस्ट प्लानर यहां खोलें।',
    },
  },
  {
    selector: '[data-tour="notifications"]',
    arrow: 'up',
    title: {
      en: '4. Smart Farm Alerts',
      te: '4. స్మార్ట్ వ్యవసాయ హెచ్చరికలు',
      hi: '4. स्मार्ट खेत अलर्ट',
    },
    desc: {
      en: 'Tap the bell icon anytime to view 30-day weather, irrigation, pest, and mandi alerts — with Read-Aloud audio.',
      te: 'వర్షం, నీటి తడి, పురుగులు మరియు మండి హెచ్చరికలను చూడటానికి మరియు వినడానికి గంట గుర్తును నొక్కండి.',
      hi: 'मौसम, सिंचाई, कीट और मंडी अलर्ट देखने व सुनने के लिए ऊपर घंटी आइकन दबाएं।',
    },
  },
  {
    selector: '[data-tour="voice-assistant"]',
    arrow: 'down-right',
    title: {
      en: '5. Multilingual Voice Assistant',
      te: '5. బహుభాషా వాయిస్ అసిస్టెంట్',
      hi: '5. बहुभाषी वॉइस असिस्टेंट',
    },
    desc: {
      en: 'Tap this floating icon to turn on the mic and ask any question in Telugu, Hindi, or English.',
      te: 'ఈ ఫ్లోటింగ్ ఐకాన్ నొక్కి తెలుగు, హిందీ లేదా ఇంగ్లీష్‌లో మీ ప్రశ్నను అడగండి — వెంటనే సమాధానం వినండి.',
      hi: 'माइक चालू करने और तेलुगु, हिंदी या अंग्रेजी में कोई भी सवाल पूछने के लिए इस आइकन पर टैप करें।',
    },
  },
];

const TOUR_UI = {
  en: { step: (i: number, n: number) => `Step ${i} of ${n}`, next: 'Next', back: 'Back', skip: 'Skip', finish: 'Finish' },
  te: { step: (i: number, n: number) => `దశ ${i} / ${n}`, next: 'తర్వాత', back: 'వెనుకకు', skip: 'దాటవేయి', finish: 'పూర్తయింది' },
  hi: { step: (i: number, n: number) => `चरण ${i} / ${n}`, next: 'आगे', back: 'पीछे', skip: 'छोड़ें', finish: 'समाप्त' },
} as const;

export function GuidedTour({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { i18n } = useTranslation();
  const lang = (['en', 'te', 'hi'].includes(i18n.language) ? i18n.language : 'en') as 'en' | 'te' | 'hi';
  const ui = TOUR_UI[lang];

  const [stepIdx, setStepIdx] = useState(0);
  const [rect, setRect] = useState<DOMRect | null>(null);

  const step = TOUR_STEPS[stepIdx];

  const measure = () => {
    if (!open || !step) return;
    const el = document.querySelector(step.selector);
    if (!el) {
      setRect(null);
      return;
    }
    setRect(el.getBoundingClientRect());
  };

  useEffect(() => {
    if (!open) {
      setStepIdx(0);
      return;
    }
    const el = document.querySelector(step.selector);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    const timer = window.setTimeout(measure, 320);
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, true);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure, true);
    };
  }, [open, stepIdx]);

  if (!open || !step) return null;

  const title = step.title[lang];
  const desc = step.desc[lang];

  // Position the tooltip cleanly without going off-screen
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1024;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 768;
  const cardWidth = Math.min(340, vw - 24);

  let cardTop = Math.max(80, vh / 2 - 110);
  let cardLeft = Math.max(12, vw / 2 - cardWidth / 2);

  if (rect) {
    if (step.arrow === 'down-right') {
      cardTop = Math.max(16, rect.top - 220);
      cardLeft = Math.max(12, Math.min(vw - cardWidth - 16, rect.right - cardWidth));
    } else {
      const spaceBelow = vh - rect.bottom;
      if (spaceBelow >= 230) {
        cardTop = rect.bottom + 18;
      } else {
        cardTop = Math.max(16, rect.top - 220);
      }
      cardLeft = Math.max(12, Math.min(vw - cardWidth - 12, rect.left + rect.width / 2 - cardWidth / 2));
    }
  }

  return (
    <div className="fixed inset-0 z-[70] pointer-events-auto" role="dialog" aria-modal="true" aria-label={title}>
      {/* Click outside skips only if user clicks backdrop? Better keep explicit Skip/Next so accidental clicks don't exit */}
      {rect ? (
        <div
          className="fixed rounded-3xl border-4 border-[#22C55E] pointer-events-none transition-all duration-300"
          style={{
            top: Math.max(0, rect.top - 6),
            left: Math.max(0, rect.left - 6),
            width: rect.width + 12,
            height: rect.height + 12,
            boxShadow: '0 0 0 9999px rgba(15, 23, 42, 0.62)',
          }}
        />
      ) : (
        <div className="fixed inset-0 bg-slate-900/60" />
      )}

      {/* Guided Tooltip Card with Directional Arrow */}
      <div
        className="fixed rounded-3xl bg-white border-2 border-[#176B45] shadow-2xl p-5 space-y-3 transition-all duration-300"
        style={{ top: cardTop, left: cardLeft, width: cardWidth }}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E8F5E9] text-[#176B45] text-xs font-extrabold">
            {step.arrow === 'up' && <ArrowUp className="h-3.5 w-3.5 animate-bounce" />}
            {step.arrow === 'down-right' && <ArrowDownRight className="h-3.5 w-3.5 animate-bounce" />}
            <span>{ui.step(stepIdx + 1, TOUR_STEPS.length)}</span>
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label={ui.skip}
            className="text-xs font-semibold text-[#64748B] hover:text-[#1F2937] inline-flex items-center gap-1"
          >
            <span>{ui.skip}</span>
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        <h3 className="text-base font-extrabold text-[#1F2937]">{title}</h3>
        <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">{desc}</p>

        <div className="flex items-center justify-between pt-2 border-t border-slate-100 gap-2">
          <SpeakButton text={`${title}. ${desc}`} />

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[36px] px-3 rounded-xl border border-slate-200 text-xs font-semibold text-[#64748B] hover:bg-slate-50 hover:text-[#1F2937]"
            >
              {ui.skip}
            </button>
            {stepIdx > 0 && (
              <button
                type="button"
                onClick={() => setStepIdx((i) => i - 1)}
                className="min-h-[36px] px-3 rounded-xl border border-slate-300 text-xs font-bold text-[#1F2937] inline-flex items-center gap-1"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>{ui.back}</span>
              </button>
            )}
            {stepIdx < TOUR_STEPS.length - 1 ? (
              <button
                type="button"
                onClick={() => setStepIdx((i) => i + 1)}
                className="min-h-[36px] px-4 rounded-xl bg-[#176B45] text-white text-xs font-bold inline-flex items-center gap-1 hover:bg-[#135838]"
              >
                <span>{ui.next}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="min-h-[36px] px-4 rounded-xl bg-[#176B45] text-white text-xs font-bold inline-flex items-center gap-1 hover:bg-[#135838]"
              >
                <Check className="h-3.5 w-3.5" />
                <span>{ui.finish}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
