import React, { useRef, useState } from 'react';
import { Loader2, Mic, MicOff, Send, Volume2, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import { apiFetch, getAuthToken } from '../lib/api';

const VOICE_UI = {
  en: {
    title: 'Kisan Voice AI',
    listening: 'Listening... speak in any language',
    thinking: 'Thinking & translating...',
    ready: 'Speak or type in any language',
    micOnHint: 'Mic is ON — tap to send',
    tapMic: 'Tap mic to speak',
    stop: 'Stop',
    micOn: 'Mic On',
    analyzing: 'Analyzing your question...',
    listen: 'Listen',
    sources: 'Sources:',
    placeholder: 'Ask in any language...',
    tooltipListening: 'Listening... Click to stop',
    tooltipIdle: 'Ask Kisan Voice AI',
    auto: 'Auto',
  },
  te: {
    title: 'కిసాన్ వాయిస్ AI',
    listening: 'వింటోంది... ఏ భాషలోనైనా మాట్లాడండి',
    thinking: 'ఆలోచిస్తోంది...',
    ready: 'మాట్లాడండి లేదా టైప్ చేయండి',
    micOnHint: 'మైక్ ఆన్‌లో ఉంది — పంపడానికి నొక్కండి',
    tapMic: 'మాట్లాడటానికి మైక్ నొక్కండి',
    stop: 'ఆపండి',
    micOn: 'మైక్ ఆన్',
    analyzing: 'మీ ప్రశ్నను పరిశీలిస్తోంది...',
    listen: 'వినండి',
    sources: 'ఆధారాలు:',
    placeholder: 'ఏ భాషలోనైనా అడగండి...',
    tooltipListening: 'వింటోంది... ఆపడానికి క్లిక్ చేయండి',
    tooltipIdle: 'కిసాన్ వాయిస్ AI ని అడగండి',
    auto: 'ఆటో',
  },
  hi: {
    title: 'किसान वॉइस AI',
    listening: 'सुन रहा है... किसी भी भाषा में बोलें',
    thinking: 'सोच रहा है...',
    ready: 'बोलें या लिखें',
    micOnHint: 'माइक चालू है — भेजने के लिए दबाएं',
    tapMic: 'बोलने के लिए माइक दबाएं',
    stop: 'रोकें',
    micOn: 'माइक ऑन',
    analyzing: 'आपके प्रश्न का विश्लेषण हो रहा है...',
    listen: 'सुनें',
    sources: 'स्रोत:',
    placeholder: 'किसी भी भाषा में पूछें...',
    tooltipListening: 'सुन रहा है... रोकने के लिए क्लिक करें',
    tooltipIdle: 'किसान वॉइस AI से पूछें',
    auto: 'ऑटो',
  },
} as const;

export function FloatingVoiceAssistant() {
  const { user } = useAuth();
  const { i18n } = useTranslation();
  const uiLang = (['en', 'te', 'hi'].includes(i18n.language) ? i18n.language : 'en') as 'en' | 'te' | 'hi';
  const ui = VOICE_UI[uiLang];

  const [open, setOpen] = useState(false);
  const [voiceLang, setVoiceLang] = useState<'auto' | 'en' | 'te' | 'hi'>('auto');
  const [listening, setListening] = useState(false);
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState('');
  const [answer, setAnswer] = useState<{
    query_text: string;
    response_text: string;
    speech_locale?: string;
    provider?: string;
    sources?: Array<{ title: string; url: string }>;
  } | null>(null);
  const [error, setError] = useState('');

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const speechRecRef = useRef<any>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const ttsAbortRef = useRef<AbortController | null>(null);
  const isOpenRef = useRef(false);

  if (!user) return null;

  const stopAudio = () => {
    if (ttsAbortRef.current) {
      ttsAbortRef.current.abort();
      ttsAbortRef.current = null;
    }
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current.src = '';
      audioRef.current = null;
    }
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  };

  const speak = async (text: string, locale = 'en-IN') => {
    if (!text || !isOpenRef.current) return;
    stopAudio();
    const controller = new AbortController();
    ttsAbortRef.current = controller;
    try {
      const token = getAuthToken();
      const resp = await fetch('/api/voice/tts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ text, locale }),
        signal: controller.signal,
      });
      if (!isOpenRef.current || controller.signal.aborted) return;
      if (resp.ok) {
        const blob = await resp.blob();
        if (!isOpenRef.current || controller.signal.aborted) return;
        const url = URL.createObjectURL(blob);
        const audio = new Audio(url);
        audioRef.current = audio;
        audio.onended = () => {
          URL.revokeObjectURL(url);
          if (audioRef.current === audio) audioRef.current = null;
        };
        await audio.play();
        return;
      }
    } catch (err: any) {
      if (err?.name === 'AbortError' || !isOpenRef.current) return;
      // fallback to browser speechSynthesis
    }
    if (!isOpenRef.current || controller.signal.aborted || !('speechSynthesis' in window)) return;
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = locale;
    window.speechSynthesis.speak(utter);
  };

  const submitQuery = async (textToAsk: string, detectedLanguage = '') => {
    if (!textToAsk.trim()) return;
    setLoading(true);
    setError('');
    try {
      const res = await apiFetch('/voice/query', {
        method: 'POST',
        body: JSON.stringify({
          query_text: textToAsk.trim(),
          lang: voiceLang,
          detected_language: detectedLanguage,
        }),
      });
      setAnswer(res);
      setQuery('');
      speak(res.response_text, res.speech_locale || 'en-IN');
    } catch (err: any) {
      setError(err.message || 'Could not process voice query.');
    } finally {
      setLoading(false);
    }
  };

  const stopMic = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    if (speechRecRef.current) {
      try {
        speechRecRef.current.stop();
      } catch {
        // ignore
      }
      speechRecRef.current = null;
    }
    setListening(false);
  };

  const startMic = async () => {
    if (listening) {
      stopMic();
      return;
    }

    setError('');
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
          if (blob.size < 100) return;
          setLoading(true);
          try {
            const fd = new FormData();
            fd.append('audio', blob, 'speech.webm');
            fd.append('lang', voiceLang);
            const token = getAuthToken();
            const trResp = await fetch('/api/voice/transcribe', {
              method: 'POST',
              headers: token ? { Authorization: `Bearer ${token}` } : {},
              body: fd,
            });
            if (trResp.ok) {
              const { text, detected_language } = await trResp.json();
              if (text?.trim()) {
                setQuery(text);
                await submitQuery(text, detected_language || '');
                return;
              }
            }
            setError('Could not hear clearly. Please speak again or type below.');
          } catch {
            setError('Voice transcription failed. Please try again.');
          } finally {
            setLoading(false);
          }
        };
        mediaRecorderRef.current = recorder;
        recorder.start();
        setListening(true);
        return;
      } catch {
        // fall through to browser SpeechRecognition
      }
    }

    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) {
      setError('Microphone unavailable; please type your question in any language.');
      return;
    }
    const rec = new SpeechRec();
    const fallbackLang = voiceLang === 'auto' ? uiLang : voiceLang;
    rec.lang = fallbackLang === 'te' ? 'te-IN' : fallbackLang === 'hi' ? 'hi-IN' : 'en-IN';
    rec.interimResults = false;
    speechRecRef.current = rec;
    setListening(true);
    rec.onresult = (ev: any) => {
      const transcript = ev.results?.[0]?.[0]?.transcript || '';
      if (transcript.trim()) {
        setQuery(transcript);
        submitQuery(transcript);
      }
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    rec.start();
  };

  const handleFloatingClick = () => {
    if (!open) {
      isOpenRef.current = true;
      setOpen(true);
      void startMic();
    } else if (listening) {
      stopMic();
    } else {
      void startMic();
    }
  };

  const handleClose = () => {
    isOpenRef.current = false;
    stopMic();
    stopAudio();
    setOpen(false);
  };

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end gap-3">
      {open && (
        <div className="w-[330px] sm:w-[370px] rounded-3xl bg-white border border-[#176B45]/25 shadow-2xl p-4 space-y-3">
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <img
                src="/voice-assistant-icon.png"
                alt="Voice Assistant"
                className="h-10 w-10 rounded-full object-cover border border-[#176B45]/30 shrink-0"
              />
              <div className="min-w-0">
                <p className="text-sm font-bold text-[#1F2937] truncate">{ui.title}</p>
                <p className="text-[11px] text-[#64748B] truncate">
                  {listening
                    ? ui.listening
                    : loading
                      ? ui.thinking
                      : ui.ready}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleClose}
              aria-label="Close voice assistant"
              className="h-8 w-8 rounded-full flex items-center justify-center text-slate-500 hover:bg-slate-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            {(
              [
                { code: 'auto', label: ui.auto },
                { code: 'te', label: 'తెలుగు' },
                { code: 'hi', label: 'हिंदी' },
                { code: 'en', label: 'English' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.code}
                type="button"
                onClick={() => setVoiceLang(opt.code)}
                className={`flex-1 py-1.5 rounded-xl text-[11px] font-bold ka-transition ${
                  voiceLang === opt.code
                    ? 'bg-[#176B45] text-white'
                    : 'bg-[#F7F8F3] text-[#1F2937] hover:bg-[#E8F5E9]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="flex items-center justify-between gap-2 rounded-2xl bg-[#F7F8F3] px-3 py-2.5">
            <span className="text-xs font-semibold text-[#176B45]">
              {listening ? ui.micOnHint : ui.tapMic}
            </span>
            <button
              type="button"
              onClick={startMic}
              className={`h-9 px-3.5 rounded-xl text-xs font-bold flex items-center gap-1.5 ka-transition ${
                listening
                  ? 'bg-[#DC2626] text-white animate-pulse'
                  : 'bg-[#176B45] text-white hover:bg-[#135737]'
              }`}
            >
              {listening ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
              <span>{listening ? ui.stop : ui.micOn}</span>
            </button>
          </div>

          {error && (
            <p className="text-xs text-[#DC2626] bg-red-50 border border-red-100 rounded-xl px-3 py-2">
              {error}
            </p>
          )}

          {loading && (
            <div className="flex items-center gap-2 text-xs text-[#176B45] font-semibold px-1">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>{ui.analyzing}</span>
            </div>
          )}

          {answer && (
            <div className="rounded-2xl bg-[#E8F5E9]/60 border border-[#2E8B57]/25 p-3 space-y-2 max-h-56 overflow-y-auto">
              <p className="text-xs font-semibold text-[#1F2937]">“{answer.query_text}”</p>
              <p className="text-xs text-[#1F2937] leading-relaxed">{answer.response_text}</p>
              {answer.sources && answer.sources.length > 0 && (
                <div className="pt-1 border-t border-[#2E8B57]/15 flex flex-wrap gap-1.5">
                  <span className="text-[10px] font-bold text-[#176B45]">{ui.sources}</span>
                  {answer.sources.map((src, idx) => (
                    <a
                      key={idx}
                      href={src.url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[10px] text-[#176B45] underline hover:text-[#135737]"
                    >
                      {src.title}
                    </a>
                  ))}
                </div>
              )}
              <div className="flex items-center justify-between pt-1">
                <span className="text-[10px] text-[#64748B]">{answer.provider}</span>
                <button
                  type="button"
                  onClick={() => speak(answer.response_text, answer.speech_locale || 'en-IN')}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-[#176B45] hover:underline"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  <span>{ui.listen}</span>
                </button>
              </div>
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void submitQuery(query);
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={ui.placeholder}
              className="flex-1 min-h-[38px] rounded-xl border border-slate-200 px-3 text-xs focus:outline-none focus:border-[#176B45]"
            />
            <button
              type="submit"
              disabled={loading || !query.trim()}
              aria-label="Send question"
              className="h-[38px] w-[38px] rounded-xl bg-[#176B45] text-white flex items-center justify-center disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}

      <div className="group relative flex items-center">
        <span className="pointer-events-none mr-2.5 opacity-0 group-hover:opacity-100 transition-opacity duration-200 rounded-full bg-[#1F2937] text-white text-xs font-semibold px-3 py-1.5 shadow-lg whitespace-nowrap">
          {listening ? ui.tooltipListening : ui.tooltipIdle}
        </span>
        <button
          type="button"
          data-tour="voice-assistant"
          onClick={handleFloatingClick}
          aria-label={listening ? 'Stop voice assistant microphone' : 'Open voice assistant and start microphone'}
          className={`relative h-16 w-16 rounded-full shadow-2xl transition-transform duration-200 hover:scale-110 focus:outline-none focus:ring-4 focus:ring-[#176B45]/40 ${
            listening ? 'ring-4 ring-[#DC2626] animate-pulse' : 'ring-2 ring-[#176B45]/50'
          }`}
        >
          <img
            src="/voice-assistant-icon.png"
            alt="Kisan Voice Assistant"
            className="h-full w-full rounded-full object-cover"
          />
          <span
            className={`absolute -bottom-0.5 -right-0.5 h-6 w-6 rounded-full flex items-center justify-center shadow-md border-2 border-white ${
              listening ? 'bg-[#DC2626] text-white' : 'bg-[#176B45] text-white'
            }`}
          >
            {listening ? <MicOff className="h-3 w-3" /> : <Mic className="h-3 w-3" />}
          </span>
        </button>
      </div>
    </div>
  );
}
