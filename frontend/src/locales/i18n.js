import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import { getLanguageMeta, SUPPORTED_LANGUAGES } from './languages';

import en from './en.json';
import te from './te.json';
import ta from './ta.json';
import kn from './kn.json';
import ml from './ml.json';
import hi from './hi.json';
import bn from './bn.json';
import mr from './mr.json';
import gu from './gu.json';
import pa from './pa.json';
import orLang from './or.json';
import asLang from './as.json';
import ur from './ur.json';

import sa from './scheduled/sa.json';
import ks from './scheduled/ks.json';
import kok from './scheduled/kok.json';
import mni from './scheduled/mni.json';
import brx from './scheduled/brx.json';
import doi from './scheduled/doi.json';
import mai from './scheduled/mai.json';
import sat from './scheduled/sat.json';
import ne from './scheduled/ne.json';
import sd from './scheduled/sd.json';

const resources = {
  en: { translation: en },
  te: { translation: te },
  ta: { translation: ta },
  kn: { translation: kn },
  ml: { translation: ml },
  hi: { translation: hi },
  bn: { translation: bn },
  mr: { translation: mr },
  gu: { translation: gu },
  pa: { translation: pa },
  or: { translation: orLang },
  as: { translation: asLang },
  ur: { translation: ur },
  sa: { translation: sa },
  ks: { translation: ks },
  kok: { translation: kok },
  mni: { translation: mni },
  brx: { translation: brx },
  doi: { translation: doi },
  mai: { translation: mai },
  sat: { translation: sat },
  ne: { translation: ne },
  sd: { translation: sd },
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
    supportedLngs: SUPPORTED_LANGUAGES.map((l) => l.code),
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
