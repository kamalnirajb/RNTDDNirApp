import { CALLING_CODES } from '../src/data/callingCodes';

describe('CALLING_CODES', () => {
  it('is sorted alphabetically by name', () => {
    const names = CALLING_CODES.map(c => c.name);
    const sorted = [...names].sort((a, b) => a.localeCompare(b));
    expect(names).toEqual(sorted);
  });

  it('every entry has a name, code, and iso', () => {
    for (const entry of CALLING_CODES) {
      expect(entry.name).toBeTruthy();
      expect(entry.code).toMatch(/^\+\d+/);
      expect(entry.iso).toMatch(/^[A-Z]{2}$/);
    }
  });

  it('contains expected countries', () => {
    const names = CALLING_CODES.map(c => c.name);
    expect(names).toContain('Australia');
    expect(names).toContain('India');
    expect(names).toContain('United States');
    expect(names).toContain('United Kingdom');
  });

  it('has unique ISO codes', () => {
    const isos = CALLING_CODES.map(c => c.iso);
    expect(new Set(isos).size).toBe(isos.length);
  });

  it('has unique names', () => {
    const names = CALLING_CODES.map(c => c.name);
    expect(new Set(names).size).toBe(names.length);
  });

  it('has at least 30 entries', () => {
    expect(CALLING_CODES.length).toBeGreaterThanOrEqual(30);
  });
});
