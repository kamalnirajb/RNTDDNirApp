import { LANGUAGES, translations, type LanguageCode } from '../src/localization/index';
import { strings } from '../src/localization/strings';

describe('LANGUAGES', () => {
  it('includes all expected languages', () => {
    const codes = LANGUAGES.map(l => l.code);
    expect(codes).toEqual(['en', 'hi', 'or', 'mr', 'ta', 'ur', 'ar']);
  });

  it('marks Urdu and Arabic as RTL', () => {
    const ur = LANGUAGES.find(l => l.code === 'ur');
    const ar = LANGUAGES.find(l => l.code === 'ar');
    expect(ur?.isRTL).toBe(true);
    expect(ar?.isRTL).toBe(true);
  });

  it('marks all others as LTR', () => {
    const ltr = LANGUAGES.filter(l => l.code !== 'ur' && l.code !== 'ar');
    for (const lang of ltr) {
      expect(lang.isRTL).toBe(false);
    }
  });

  it('every language has a label and nativeLabel', () => {
    for (const lang of LANGUAGES) {
      expect(lang.label).toBeTruthy();
      expect(lang.nativeLabel).toBeTruthy();
      expect(lang.code).toMatch(/^[a-z]{2}$/);
    }
  });
});

describe('translations', () => {
  const translationKeys = Object.keys(strings) as (keyof typeof strings)[];

  it('has a translation entry for every language code', () => {
    const codes: LanguageCode[] = ['en', 'hi', 'or', 'mr', 'ta', 'ur', 'ar'];
    for (const code of codes) {
      expect(translations[code]).toBeDefined();
    }
  });

  it('every translation has all top-level keys matching strings.ts', () => {
    const codes: LanguageCode[] = ['en', 'hi', 'or', 'mr', 'ta', 'ur', 'ar'];
    for (const code of codes) {
      const t = translations[code] as Record<string, unknown>;
      for (const key of translationKeys) {
        expect(t[key]).toBeDefined();
      }
    }
  });

  it('every translation has all nested keys matching strings.ts', () => {
    const codes: LanguageCode[] = ['en', 'hi', 'or', 'mr', 'ta', 'ur', 'ar'];
    for (const code of codes) {
      const t = translations[code];
      for (const section of translationKeys) {
        const sectionStrings = strings[section] as Record<string, string>;
        const sectionTranslations = t[section] as Record<string, string>;
        for (const key of Object.keys(sectionStrings)) {
          expect(sectionTranslations[key]).toBeDefined();
        }
      }
    }
  });

  it('every key in every translation is a non-empty string', () => {
    const codes: LanguageCode[] = ['en', 'hi', 'or', 'mr', 'ta', 'ur', 'ar'];
    for (const code of codes) {
      const t = translations[code];
      for (const section of translationKeys) {
        const sectionTranslations = t[section] as Record<string, unknown>;
        for (const [key, value] of Object.entries(sectionTranslations)) {
          expect(typeof value).toBe('string');
          expect((value as string).length).toBeGreaterThan(0);
        }
      }
    }
  });

  it('English translations match strings.ts exactly', () => {
    expect(translations.en).toEqual(strings);
  });
});
