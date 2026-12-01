/**
 * Registry of supported languages and scalable Indian scheduled language framework.
 *
 * Priority order:
 * 1. English (Default)
 * 2. Telugu (First regional language – primary Andhra Pradesh market)
 * 3–5. South Indian expansion languages (Tamil, Kannada, Malayalam)
 * 6+. Remaining scheduled Indian languages
 *
 * `supportLevel`:
 * - 'full'      : Complete, farmer-friendly UI translation
 * - 'partial'   : Core South Indian UI translation (regional review pending)
 * - 'framework' : Language registered in scalable i18n framework; falls back to English
 */

export const SUPPORTED_LANGUAGES = [
  { code: 'en', name: 'English', nativeName: 'English', region: 'Default', supportLevel: 'full', dir: 'ltr' },
  { code: 'te', name: 'Telugu', nativeName: 'తెలుగు', region: 'Andhra Pradesh', supportLevel: 'full', dir: 'ltr' },
  { code: 'ta', name: 'Tamil', nativeName: 'தமிழ்', region: 'Tamil Nadu', supportLevel: 'partial', dir: 'ltr' },
  { code: 'kn', name: 'Kannada', nativeName: 'ಕನ್ನಡ', region: 'Karnataka', supportLevel: 'partial', dir: 'ltr' },
  { code: 'ml', name: 'Malayalam', nativeName: 'മലയാളം', region: 'Kerala', supportLevel: 'partial', dir: 'ltr' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', region: 'India', supportLevel: 'framework', dir: 'ltr' },
  { code: 'bn', name: 'Bengali', nativeName: 'বাংলা', region: 'West Bengal', supportLevel: 'framework', dir: 'ltr' },
  { code: 'mr', name: 'Marathi', nativeName: 'मराठी', region: 'Maharashtra', supportLevel: 'framework', dir: 'ltr' },
  { code: 'gu', name: 'Gujarati', nativeName: 'ગુજરાતી', region: 'Gujarat', supportLevel: 'framework', dir: 'ltr' },
  { code: 'pa', name: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ', region: 'Punjab', supportLevel: 'framework', dir: 'ltr' },
  { code: 'or', name: 'Odia', nativeName: 'ଓଡ଼ିଆ', region: 'Odisha', supportLevel: 'framework', dir: 'ltr' },
  { code: 'as', name: 'Assamese', nativeName: 'অসমীয়া', region: 'Assam', supportLevel: 'framework', dir: 'ltr' },
  { code: 'ur', name: 'Urdu', nativeName: 'اردو', region: 'India', supportLevel: 'framework', dir: 'rtl' },
  { code: 'sa', name: 'Sanskrit', nativeName: 'संस्कृतम्', region: 'India', supportLevel: 'framework', dir: 'ltr' },
  { code: 'ks', name: 'Kashmiri', nativeName: 'कॉशुर / کٲشُر', region: 'Jammu & Kashmir', supportLevel: 'framework', dir: 'ltr' },
  { code: 'kok', name: 'Konkani', nativeName: 'कोंकणी', region: 'Goa', supportLevel: 'framework', dir: 'ltr' },
  { code: 'mni', name: 'Manipuri (Meitei)', nativeName: 'ꯃꯩꯇꯩꯂꯣꯟ', region: 'Manipur', supportLevel: 'framework', dir: 'ltr' },
  { code: 'brx', name: 'Bodo', nativeName: 'बड़ो', region: 'Assam', supportLevel: 'framework', dir: 'ltr' },
  { code: 'doi', name: 'Dogri', nativeName: 'डोगरी', region: 'Jammu & Kashmir', supportLevel: 'framework', dir: 'ltr' },
  { code: 'mai', name: 'Maithili', nativeName: 'मैथिली', region: 'Bihar', supportLevel: 'framework', dir: 'ltr' },
  { code: 'sat', name: 'Santali', nativeName: 'ᱥᱟᱱᱛᱟᱲᱤ', region: 'Jharkhand / Odisha', supportLevel: 'framework', dir: 'ltr' },
  { code: 'ne', name: 'Nepali', nativeName: 'नेपाली', region: 'Sikkim / West Bengal', supportLevel: 'framework', dir: 'ltr' },
  { code: 'sd', name: 'Sindhi', nativeName: 'सिन्धी / سنڌي', region: 'India', supportLevel: 'framework', dir: 'ltr' },
];

export function getLanguageMeta(code) {
  return (
    SUPPORTED_LANGUAGES.find((lang) => lang.code === code) ||
    SUPPORTED_LANGUAGES[0]
  );
}
