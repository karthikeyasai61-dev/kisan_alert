import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { resources } from './translations';

const savedLang = (localStorage.getItem('ka_lang') || 'en') as 'en' | 'te' | 'hi';

function applyDocumentLang(lang: string) {
  if (typeof document !== 'undefined') {
    document.documentElement.lang = lang;
    document.documentElement.dataset.lang = lang;
  }
}

i18n.use(initReactI18next).init({
  resources,
  lng: savedLang,
  fallbackLng: 'en',
  interpolation: {
    escapeValue: false,
  },
});

applyDocumentLang(savedLang);

i18n.on('languageChanged', (lng) => {
  applyDocumentLang(lng);
});

export function setAppLanguage(lang: 'en' | 'te' | 'hi') {
  localStorage.setItem('ka_lang', lang);
  applyDocumentLang(lang);
  i18n.changeLanguage(lang);
}

export default i18n;
