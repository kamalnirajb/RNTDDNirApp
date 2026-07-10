import { paginateCountries, PAGE_SIZE } from '../src/utils/countryPagination';
import type { CountryWithRegion } from '../src/api/countriesApi';

const ALL_COUNTRIES: CountryWithRegion[] = Array.from({ length: 120 }, (_, i) => ({
  name: `Country ${String(i).padStart(3, '0')}`,
  code: `C${String(i).padStart(2, '0')}`,
  region: i % 2 === 0 ? 'Asia' : 'Europe',
}));

describe('paginateCountries', () => {
  it('returns the first page with PAGE_SIZE items', () => {
    const result = paginateCountries(ALL_COUNTRIES, 0);
    expect(result.data).toHaveLength(PAGE_SIZE);
    expect(result.hasMore).toBe(true);
  });

  it('returns a second page starting from PAGE_SIZE offset', () => {
    const result = paginateCountries(ALL_COUNTRIES, 1);
    expect(result.data).toHaveLength(PAGE_SIZE);
    expect(result.data[0].name).toBe('Country 050');
    expect(result.hasMore).toBe(true);
  });

  it('returns partial last page when fewer items remain', () => {
    const result = paginateCountries(ALL_COUNTRIES, 2);
    expect(result.data.length).toBe(20); // 120 - 100 = 20
    expect(result.hasMore).toBe(false);
  });

  it('returns empty for out-of-bounds page', () => {
    const result = paginateCountries(ALL_COUNTRIES, 999);
    expect(result.data).toEqual([]);
    expect(result.hasMore).toBe(false);
  });

  it('returns empty for empty input', () => {
    const result = paginateCountries([], 0);
    expect(result.data).toEqual([]);
    expect(result.hasMore).toBe(false);
  });

  it('returns hasMore=false for a single-page dataset', () => {
    const small = ALL_COUNTRIES.slice(0, 30);
    const result = paginateCountries(small, 0);
    expect(result.data).toHaveLength(30);
    expect(result.hasMore).toBe(false);
  });
});
