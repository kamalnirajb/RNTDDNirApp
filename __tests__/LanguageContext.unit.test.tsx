/**
 * Tests for LanguageContext / LanguageProvider / useLanguage
 *
 * We import the REAL implementations (not the global mock) by using
 * jest.unmock so these tests exercise real behaviour.
 */
import React from 'react';
import { render, act, waitFor } from '@testing-library/react-native';
import { Text } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Unmock the contexts for this test file — we want the real implementation
jest.unmock('../src/context/LanguageContext');
jest.unmock('../src/storage/StorageContext');

// Re-import after unmocking
import { LanguageProvider, useLanguage } from '../src/context/LanguageContext';
import { StorageProvider } from '../src/storage/StorageContext';
import { translations } from '../src/localization/index';

// Helper component that renders the current language + a translated string
function LangDisplay() {
  const { language, t, isRTL } = useLanguage();
  return (
    <>
      <Text testID="lang">{language}</Text>
      <Text testID="title">{t.login.title}</Text>
      <Text testID="rtl">{isRTL ? 'rtl' : 'ltr'}</Text>
    </>
  );
}

// Helper component that calls setLanguage on mount
function LangSetter({ code }: { code: string }) {
  const { setLanguage } = useLanguage();
  React.useEffect(() => {
    setLanguage(code as any);
  }, [code, setLanguage]);
  return null;
}

const renderWithProvider = (ui: React.ReactElement) =>
  render(
    <StorageProvider>
      <LanguageProvider>
        {ui}
      </LanguageProvider>
    </StorageProvider>,
  );

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
});

describe('LanguageContext', () => {
  it('defaults to English', async () => {
    const { getByTestId } = renderWithProvider(<LangDisplay />);
    // Wait for the AsyncStorage load effect to settle
    await waitFor(() => {
      expect(getByTestId('lang').props.children).toBe('en');
    });
    expect(getByTestId('title').props.children).toBe(translations.en.login.title);
    expect(getByTestId('rtl').props.children).toBe('ltr');
  });

  it('setLanguage updates the language and translations', async () => {
    const { getByTestId } = renderWithProvider(
      <>
        <LangDisplay />
        <LangSetter code="hi" />
      </>,
    );
    await waitFor(() => {
      expect(getByTestId('lang').props.children).toBe('hi');
    });
    expect(getByTestId('title').props.children).toBe(translations.hi.login.title);
  });

  it('persists language to storage adapter when setLanguage is called', async () => {
    renderWithProvider(<LangSetter code="ta" />);
    await waitFor(async () => {
      const stored = await AsyncStorage.getItem('language_preference');
      expect(stored).toBe('ta');
    });
  });

  it('loads persisted language on mount', async () => {
    // Pre-seed storage with a saved language
    await AsyncStorage.setItem('language_preference', 'mr');

    const { getByTestId } = renderWithProvider(<LangDisplay />);
    await waitFor(() => {
      expect(getByTestId('lang').props.children).toBe('mr');
    });
    expect(getByTestId('title').props.children).toBe(translations.mr.login.title);
  });

  it('marks Urdu as RTL', async () => {
    const { getByTestId } = renderWithProvider(
      <>
        <LangDisplay />
        <LangSetter code="ur" />
      </>,
    );
    await waitFor(() => {
      expect(getByTestId('lang').props.children).toBe('ur');
    });
    expect(getByTestId('rtl').props.children).toBe('rtl');
  });

  it('marks Arabic as RTL', async () => {
    const { getByTestId } = renderWithProvider(
      <>
        <LangDisplay />
        <LangSetter code="ar" />
      </>,
    );
    await waitFor(() => {
      expect(getByTestId('lang').props.children).toBe('ar');
    });
    expect(getByTestId('rtl').props.children).toBe('rtl');
  });

  it('marks LTR languages as not RTL', async () => {
    for (const code of ['en', 'hi', 'or', 'mr', 'ta'] as const) {
      await AsyncStorage.setItem('language_preference', code);
      const { getByTestId, unmount } = renderWithProvider(<LangDisplay />);
      // eslint-disable-next-line no-await-in-loop
      await waitFor(() => {
        expect(getByTestId('lang').props.children).toBe(code);
      });
      expect(getByTestId('rtl').props.children).toBe('ltr');
      unmount();
      await AsyncStorage.clear();
    }
  });
});
