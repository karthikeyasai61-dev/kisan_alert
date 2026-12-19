import React, { useRef, useState } from 'react';
import { Square, Volume2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { getAuthToken } from '../lib/api';

const SPEAK_LABELS = {
  en: { listen: 'Listen', stop: 'Stop' },
  te: { listen: 'వినండి', stop: 'ఆపండి' },
  hi: { listen: 'सुनें', stop: 'रोकें' },
};

export function SpeakButton({
  text,
  className = '',
}: {
  text: string;
  className?: string;
}) {
  const { i18n } = useTranslation();
  const lang = (['en', 'te', 'hi'].includes(i18n.language) ? i18n.language : 'en') as 'en' | 'te' | 'hi';
  const locale = lang === 'te' ? 'te-IN' : lang === 'hi' ? 'hi-IN' : 'en-IN';
  const [playing, setPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const stop = () => {
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current.src = '';
      audioRef.current = null;
    }
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    setPlaying(false);
  };

  const handleClick = async () => {
    if (playing) {
      stop();
      return;
    }
    if (!text.trim()) return;
    stop();
    setPlaying(true);
    const controller = new AbortController();
    abortRef.current = controller;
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
      if (controller.signal.aborted) return;
      if (resp.ok) {
        const blob = await resp.blob();
        if (controller.signal.aborted) return;
        const url = URL.createObjectURL(blob);
        const audio = new Audio(url);
        audioRef.current = audio;
        audio.onended = () => {
          URL.revokeObjectURL(url);
          if (audioRef.current === audio) audioRef.current = null;
          setPlaying(false);
        };
        await audio.play();
        return;
      }
    } catch (err: any) {
      if (err?.name === 'AbortError') return;
    }

    if (controller.signal.aborted || !('speechSynthesis' in window)) {
      setPlaying(false);
      return;
    }
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = locale;
    utter.onend = () => setPlaying(false);
    utter.onerror = () => setPlaying(false);
    window.speechSynthesis.speak(utter);
  };

  const labels = SPEAK_LABELS[lang];
  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={playing ? labels.stop : labels.listen}
      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border border-[#2E8B57]/30 bg-[#E8F5E9] text-[#176B45] hover:bg-emerald-100 ka-transition ${className}`}
    >
      {playing ? <Square className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
      <span>{playing ? labels.stop : labels.listen}</span>
    </button>
  );
}
