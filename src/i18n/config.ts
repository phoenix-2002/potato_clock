import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import enTranslations from './locales/en.json';
import zhTranslations from './locales/zh-CN.json';

// Detect system locale
const getSystemLocale = (): string => {
  const locale = navigator.language || 'en';
  return locale.startsWith('zh') ? 'zh-CN' : 'en';
};

i18n
  .use(initReactI18next)
  .init({
    resources: {
      en: { translation: enTranslations },
      'zh-CN': { translation: zhTranslations },
    },
    lng: getSystemLocale(),
    fallbackLng: 'en',
    interpolation: {
      escapeValue: false,
    },
  });

export default i18n;
