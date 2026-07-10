import { groupCountriesByRegion } from '../src/utils/groupCountriesByRegion';
import type { CountryWithRegion } from '../src/api/countriesApi';

const MOCK_COUNTRIES: CountryWithRegion[] = [
  { name: 'Australia', code: 'AU', region: 'Oceania' },
  { name: 'India', code: 'IN', region: 'Asia' },
  { name: 'France', code: 'FR', region: 'Europe' },
  { name: 'Japan', code: 'JP', region: 'Asia' },
  { name: 'Brazil', code: 'BR', region: 'Americas' },
];

describe('groupCountriesByRegion', () => {
  it('groups countries by region', () => {
    const sections = groupCountriesByRegion(MOCK_COUNTRIES);
    expect(sections.length).toBe(4); // Americas, Asia, Europe, Oceania
  });

  it('sorts regions alphabetically', () => {
    const sections = groupCountriesByRegion(MOCK_COUNTRIES);
    expect(sections[0].title).toBe('Americas');
    expect(sections[1].title).toBe('Asia');
    expect(sections[2].title).toBe('Europe');
    expect(sections[3].title).toBe('Oceania');
  });

  it('sorts countries within each region alphabetically', () => {
    const sections = groupCountriesByRegion(MOCK_COUNTRIES);
    const asia = sections.find(s => s.title === 'Asia');
    expect(asia).toBeDefined();
    expect(asia!.data[0].name).toBe('India');
    expect(asia!.data[1].name).toBe('Japan');
  });

  it('handles empty array', () => {
    expect(groupCountriesByRegion([])).toEqual([]);
  });

  it('handles countries with undefined region', () => {
    const countries: CountryWithRegion[] = [
      { name: 'Testland', code: 'TL', region: 'Unknown' },
    ];
    const sections = groupCountriesByRegion(countries);
    expect(sections).toHaveLength(1);
    expect(sections[0].title).toBe('Unknown');
    expect(sections[0].data[0].name).toBe('Testland');
  });

  it('preserves country properties in sections', () => {
    const sections = groupCountriesByRegion(MOCK_COUNTRIES);
    const americas = sections.find(s => s.title === 'Americas');
    expect(americas!.data[0]).toEqual({
      name: 'Brazil',
      code: 'BR',
      region: 'Americas',
    });
  });
});
