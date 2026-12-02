
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

import { getLanguageMeta, SUPPORTED_LANGUAGES } from './languages';

import en from './en.json';
import te from './te.json';
import hi from './hi.json';
import ta from './ta.json';

const resources = {
  en: { translation: en },
  te: { translation: te },
  hi: { translation: hi },
  ta: { translation: ta },
};

function applyDocumentLanguageAttributes(lng) {
  if (typeof document === 'undefined') return;

  const meta = getLanguageMeta(lng);

  document.documentElement.lang = meta.code;
  document.documentElement.dir = meta.dir || 'ltr';
}

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    lng: localStorage.getItem('blueneuron_language') || 'en',
    fallbackLng: 'en',
    supportedLngs: SUPPORTED_LANGUAGES.map((language) => language.code),
    interpolation: {
      escapeValue: false,
    },
    detection: {
      order: ['localStorage'],
      lookupLocalStorage: 'blueneuron_language',
      caches: ['localStorage'],
    },
  });

applyDocumentLanguageAttributes(i18n.language);

i18n.on('languageChanged', (lng) => {
  applyDocumentLanguageAttributes(lng);
});

export default i18n;
