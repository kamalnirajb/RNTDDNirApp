/**
 * Global Jest setup — mock useLanguage so all screen tests get English by default
 * without needing a LanguageProvider wrapper.
 */
jest.mock('./src/context/LanguageContext', () => {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const { translations } = require('./src/localization/index');
  const actual = jest.requireActual('./src/context/LanguageContext');
  return {
    ...actual,
    useLanguage: jest.fn(() => ({
      language: 'en',
      t: translations.en,
      isRTL: false,
      setLanguage: jest.fn(),
    })),
  };
});
