import React, { useEffect, useRef, useState } from 'react';
import { Loader2, Mic, MicOff, Send, Volume2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { DashboardShell } from '../components/DashboardShell';
import { apiFetch, getAuthToken } from '../lib/api';
import { setAppLanguage } from '../i18n';

const SAMPLE_PROMPTS = {
  en: [
    'When should I irrigate my paddy crop?',
    'How to prevent leaf blast in rice?',
    'Which crop suits loamy soil in Kharif?',
  ],
  te: [
    'నా వరి పంటకు ఎప్పుడు నీరు పెట్టాలి?',
    'వరిలో అగ్గి తెగులును ఎలా నివారించాలి?',
    'ఖరీఫ్‌లో ఒండ్రు నేలకు ఏ పంట మంచిది?',
  ],
  hi: [
    'मेरी धान की फसल में सिंचाई कब करें?',
    'धान में झोंका रोग से बचाव कैसे करें?',
    'खरीफ में दोमट मिट्टी के लिए कौन सी फसल अच्छी है?',
  ],
};

export function VoiceAssistantPage() {
  const { t, i18n } = useTranslation();
  const lang = (['en', 'te', 'hi'].includes(i18n.language) ? i18n.language : 'en') as 'en' | 'te' | 'hi';
  const [query, setQuery] = useState('');
  const [listening, setListening] = useState(false);
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState<any[]>([]);
  const [error, setError] = useState('');
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const loadHistory = () => {
    apiFetch('/voice/history')
      .then((d) => setHistory(d.history || []))
      .catch(() => {});
  };

  useEffect(() => {
    loadHistory();
  }, []);

  const speak = async (text: string, targetLang: string) => {
    if (!text) return;
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    try {
      const token = getAuthToken();
      const resp = await fetch('/api/voice/tts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          text,
          locale: targetLang === 'te' ? 'te-IN' : targetLang === 'hi' ? 'hi-IN' : 'en-IN',
        }),
      });
      if (resp.ok) {
        const blob = await resp.blob();
        const url = URL.createObjectURL(blob);
        const audio = new Audio(url);
        audio.onended = () => URL.revokeObjectURL(url);
        await audio.play();
        return;
      }
    } catch {
      // fallback to browser speechSynthesis
    }
    if (!('speechSynthesis' in window)) return;
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = targetLang === 'te' ? 'te-IN' : targetLang === 'hi' ? 'hi-IN' : 'en-IN';
    window.speechSynthesis.speak(utter);
  };

  const submitQuery = async (textToAsk: string) => {
    if (!textToAsk.trim()) return;
    setLoading(true);
    setError('');
    try {
      const res = await apiFetch('/voice/query', {
        method: 'POST',
        body: JSON.stringify({ query_text: textToAsk.trim(), lang }),
      });
      setQuery('');
      loadHistory();
      speak(res.response_text, res.language || lang);
    } catch (err: any) {
      setError(err.message || t('common.errorGeneric'));
    } finally {
      setLoading(false);
    }
  };

  const startMic = async () => {
    if (listening && mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      setListening(false);
      return;
    }

    if (navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== 'undefined') {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const recorder = new MediaRecorder(stream);
        chunksRef.current = [];
        recorder.ondataavailable = (e) => {
          if (e.data.size > 0) chunksRef.current.push(e.data);
        };
        recorder.onstop = async () => {
          stream.getTracks().forEach((tr) => tr.stop());
          const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
          setLoading(true);
          try {
            const fd = new FormData();
            fd.append('audio', blob, 'speech.webm');
            fd.append('lang', lang);
            const token = getAuthToken();
            const trResp = await fetch('/api/voice/transcribe', {
              method: 'POST',
              headers: token ? { Authorization: `Bearer ${token}` } : {},
              body: fd,
            });
            if (trResp.ok) {
              const { text } = await trResp.json();
              if (text?.trim()) {
                setQuery(text);
                await submitQuery(text);
                return;
              }
            }
          } catch {
            // fallback
          } finally {
            setLoading(false);
          }
        };
        mediaRecorderRef.current = recorder;
        recorder.start();
        setListening(true);
        setError('');
        return;
      } catch {
        // fallback to browser SpeechRecognition
      }
    }

    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) {
      setError(
        lang === 'te'
          ? 'ఈ బ్రౌజర్‌లో మైక్ సపోర్ట్ లేదు; దయచేసి మీ ప్రశ్నను కింద టైప్ చేయండి.'
          : lang === 'hi'
            ? 'इस ब्राउज़र में माइक उपलब्ध नहीं है; कृपया नीचे अपना प्रश्न लिखें।'
            : 'Browser speech recognition is unavailable; please type your question below.'
      );
      return;
    }
    const rec = new SpeechRec();
    rec.lang = lang === 'te' ? 'te-IN' : lang === 'hi' ? 'hi-IN' : 'en-IN';
    rec.interimResults = false;
    setListening(true);
    setError('');
    rec.onresult = (ev: any) => {
      const transcript = ev.results[0][0].transcript;
      setQuery(transcript);
      submitQuery(transcript);
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    rec.start();
  };

  return (
    <DashboardShell title={t('sidebar.voiceAssistant')}>
      <div className="max-w-4xl space-y-6">
        <div className="rounded-3xl bg-white ka-card p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <img
                src="/voice-assistant-icon.png"
                alt={t('sidebar.voiceAssistant')}
                className="h-14 w-14 rounded-full object-cover border-2 border-[#176B45]/30 shadow-sm shrink-0"
              />
              <div className="flex gap-2">
              {(
                [
                  { code: 'en', label: 'English' },
                  { code: 'te', label: 'తెలుగు' },
                  { code: 'hi', label: 'हिंदी' },
                ] as const
              ).map((item) => (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => setAppLanguage(item.code)}
                  className={`min-h-[40px] px-4 rounded-xl text-sm font-bold ka-transition ${
                    lang === item.code
                      ? 'bg-[#176B45] text-white'
                      : 'bg-[#F7F8F3] text-[#1F2937] hover:bg-[#E8F5E9]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
              </div>
            </div>

            <button
              type="button"
              onClick={startMic}
              className={`min-h-[44px] px-5 rounded-xl text-sm font-bold flex items-center gap-2 ka-transition ${
                listening ? 'bg-[#DC2626] text-white' : 'bg-[#E8F5E9] text-[#176B45] hover:bg-emerald-100'
              }`}
            >
              {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
              <span>
                {listening
                  ? lang === 'te'
                    ? 'వింటోంది...'
                    : lang === 'hi'
                      ? 'सुन रहा है...'
                      : 'Listening...'
                  : lang === 'te'
                    ? 'మాట్లాడండి'
                    : lang === 'hi'
                      ? 'बोलें'
                      : 'Speak Question'}
              </span>
            </button>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              submitQuery(query);
            }}
            className="flex gap-2"
          >
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                lang === 'te'
                  ? 'తెలుగులో మీ వ్యవసాయ ప్రశ్నను అడగండి...'
                  : lang === 'hi'
                    ? 'हिंदी में अपना कृषि प्रश्न पूछें...'
                    : 'Ask your farming question in English, Telugu, or Hindi...'
              }
              className="flex-1 min-h-[46px] px-4 rounded-xl border border-slate-300 text-sm"
            />
            <button
              type="submit"
              disabled={loading}
              className="min-h-[46px] px-5 rounded-xl bg-[#176B45] text-white text-sm font-bold flex items-center gap-2"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              <span>{t('common.submit')}</span>
            </button>
          </form>

          {error && <div className="p-3 rounded-xl bg-red-50 text-xs text-[#DC2626]">{error}</div>}

          <div className="flex flex-wrap gap-2">
            {SAMPLE_PROMPTS[lang].map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => submitQuery(p)}
                className="px-3 py-1.5 rounded-full bg-[#F7F8F3] border border-slate-200 text-xs text-[#1F2937] hover:border-[#176B45]"
              >
                {p}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          {history.map((h) => (
            <div key={h.id} className="rounded-3xl bg-white ka-card p-5 space-y-2.5">
              <div className="flex items-center justify-between text-xs text-[#64748B]">
                <span>{h.provider} · {h.response_time_ms} ms</span>
                <button
                  type="button"
                  onClick={() => speak(h.response_text, h.language)}
                  className="inline-flex items-center gap-1 text-[#176B45] font-bold"
                >
                  <Volume2 className="h-4 w-4" />
                  <span>{lang === 'te' ? 'వినండి' : lang === 'hi' ? 'सुनें' : 'Listen'}</span>
                </button>
              </div>
              <p className="font-bold text-sm text-[#1F2937]">{h.query_text}</p>
              <p className="text-sm text-[#176B45] bg-[#E8F5E9]/70 p-3.5 rounded-2xl">{h.response_text}</p>
            </div>
          ))}
        </div>
      </div>
    </DashboardShell>
  );
}
