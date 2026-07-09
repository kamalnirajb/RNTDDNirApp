import { useLanguage } from '../src/context/LanguageContext';

jest.mock('../src/context/LanguageContext');

describe('useLanguage mock contract', () => {
  it('mock returns English by default', () => {
    const mockUseLanguage = useLanguage as jest.Mock;
    const result = mockUseLanguage();
    expect(result.language).toBe('en');
    expect(result.isRTL).toBe(false);
    expect(typeof result.t).toBe('object');
    expect(typeof result.setLanguage).toBe('function');
  });

  it('mock has all required keys', () => {
    const mockUseLanguage = useLanguage as jest.Mock;
    const result = mockUseLanguage();
    expect(result).toHaveProperty('language');
    expect(result).toHaveProperty('t');
    expect(result).toHaveProperty('isRTL');
    expect(result).toHaveProperty('setLanguage');
  });

  it('t object has translation keys', () => {
    const mockUseLanguage = useLanguage as jest.Mock;
    const result = mockUseLanguage();
    expect(result.t).toHaveProperty('common');
    expect(result.t).toHaveProperty('auth');
    expect(result.t).toHaveProperty('login');
    expect(result.t).toHaveProperty('register');
    expect(result.t).toHaveProperty('home');
    expect(result.t).toHaveProperty('settings');
    expect(result.t).toHaveProperty('profile');
    expect(result.t).toHaveProperty('navigation');
  });
});
