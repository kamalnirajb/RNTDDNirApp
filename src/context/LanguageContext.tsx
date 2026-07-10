import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import { Alert, I18nManager } from 'react-native';
import { type LanguageCode, type TranslationMap, LANGUAGES, translations } from '../localization/index';
import { useStorage } from '../storage/StorageContext';

const STORAGE_KEY = 'language_preference';

type LanguageContextValue = {
  language: LanguageCode;
  t: TranslationMap;
  isRTL: boolean;
  setLanguage: (code: LanguageCode) => Promise<void>;
};

const LanguageContext = createContext<LanguageContextValue>({
  language: 'en',
  t: translations.en,
  isRTL: false,
  setLanguage: async () => {},
});

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const { adapter, ready } = useStorage();
  const [language, setLanguageState] = useState<LanguageCode>('en');

  useEffect(() => {
    if (!ready) return;
    adapter.getItem(STORAGE_KEY).then(saved => {
      if (saved && saved in translations) {
        setLanguageState(saved as LanguageCode);
      }
    });
  }, [ready, adapter]);

  const setLanguage = useCallback(async (code: LanguageCode) => {
    await adapter.setItem(STORAGE_KEY, code);
    setLanguageState(code);

    const lang = LANGUAGES.find(l => l.code === code);
    const nextRTL = lang?.isRTL ?? false;

    if (nextRTL !== I18nManager.isRTL) {
      I18nManager.forceRTL(nextRTL);
      Alert.alert(
        translations[code].settings.languageReloadTitle,
        translations[code].settings.languageReloadMessage,
        [
          {
            text: translations[code].common.ok,
            onPress: () => {
              try {
                // eslint-disable-next-line @typescript-eslint/no-var-requires
                const { DevSettings } = require('react-native');
                DevSettings.reload();
              } catch {
                // DevSettings not available in production — reload silently skipped
              }
            },
          },
        ],
      );
    }
  }, [adapter]);

  const lang = LANGUAGES.find(l => l.code === language);
  const isRTL = lang?.isRTL ?? false;

  const value: LanguageContextValue = {
    language,
    t: translations[language],
    isRTL,
    setLanguage,
  };

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  return useContext(LanguageContext);
}
