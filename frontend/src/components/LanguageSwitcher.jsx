
import { useTranslation } from 'react-i18next';
import { SUPPORTED_LANGUAGES } from '../locales/languages';

export default function LanguageSwitcher() {
  const { i18n } = useTranslation();

  const handleLanguageChange = (event) => {
    const language = event.target.value;

    localStorage.setItem('blueneuron_language', language);
    i18n.changeLanguage(language);
  };

  return (
    <div className="flex items-center gap-2">
      <span className="text-sm font-medium text-gray-600">
        🌐
      </span>

      <select
        value={i18n.resolvedLanguage || i18n.language}
        onChange={handleLanguageChange}
        aria-label="Select language"
        className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-semibold text-gray-700 outline-none transition hover:border-cyan-500 focus:border-cyan-500"
      >
        {SUPPORTED_LANGUAGES.map((language) => (
          <option key={language.code} value={language.code}>
            {language.nativeName}
          </option>
        ))}
      </select>
    </div>
  );
}
