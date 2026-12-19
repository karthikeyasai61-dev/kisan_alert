import { Globe } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { setAppLanguage } from '../i18n';
import { apiFetch, getAuthToken } from '../lib/api';

export function LanguageSelector({ light = false }: { light?: boolean }) {
  const { i18n } = useTranslation();
  const current = (i18n.language || 'en') as 'en' | 'te' | 'hi';

  const handleChange = async (lang: 'en' | 'te' | 'hi') => {
    setAppLanguage(lang);
    if (getAuthToken()) {
      try {
        await apiFetch('/farmer/profile', {
          method: 'PUT',
          body: JSON.stringify({ language: lang }),
        });
      } catch {
        // non-blocking
      }
    }
  };

  return (
    <div
      className={`inline-flex items-center gap-1 rounded-xl px-2 py-1 text-xs font-medium border ${
        light
          ? 'bg-white/10 border-white/25 text-white backdrop-blur-sm'
          : 'bg-white border-slate-200 text-[#1F2937]'
      }`}
      role="group"
      aria-label="Language selector"
    >
      <Globe className="h-3.5 w-3.5 opacity-75 mr-0.5" aria-hidden="true" />
      {(
        [
          { code: 'en', label: 'EN' },
          { code: 'te', label: 'తెలుగు' },
          { code: 'hi', label: 'हिंदी' },
        ] as const
      ).map((item) => (
        <button
          key={item.code}
          type="button"
          onClick={() => handleChange(item.code)}
          className={`min-h-[30px] px-2 rounded-lg ka-transition ${
            current === item.code
              ? light
                ? 'bg-white text-[#176B45] font-semibold'
                : 'bg-[#176B45] text-white font-semibold'
              : light
                ? 'text-white/85 hover:bg-white/15'
                : 'text-[#64748B] hover:bg-[#E8F5E9] hover:text-[#176B45]'
          }`}
          aria-pressed={current === item.code}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}
