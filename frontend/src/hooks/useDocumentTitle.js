import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';

export function useDocumentTitle(titleKey, fallbackTitle) {
  const { t, i18n } = useTranslation();

  useEffect(() => {
    const pageTitle = titleKey ? t(titleKey, fallbackTitle) : fallbackTitle;
    document.title = pageTitle
      ? `${pageTitle} | BlueNeuron`
      : 'BlueNeuron – Smart Aquaculture. Healthier Shrimp. Better Farming.';
  }, [titleKey, fallbackTitle, t, i18n.language]);
}
