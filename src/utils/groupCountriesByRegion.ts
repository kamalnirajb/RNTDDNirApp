import type { CountryWithRegion } from '../api/countriesApi';

export interface Section {
  title: string;
  data: CountryWithRegion[];
}

/**
 * Groups a flat array of countries by their `region` field.
 * Returns sections sorted alphabetically by region name,
 * with countries within each section sorted alphabetically.
 *
 * @example
 * ```ts
 * const sections = groupCountriesByRegion(countries);
 * // [{ title: 'Asia', data: [{ name: 'India', ... }, { name: 'Japan', ... }] }, ...]
 * ```
 */
export function groupCountriesByRegion(
  countries: CountryWithRegion[],
): Section[] {
  const map = new Map<string, CountryWithRegion[]>();

  for (const c of countries) {
    const region = c.region || 'Unknown';
    const list = map.get(region);
    if (list) {
      list.push(c);
    } else {
      map.set(region, [c]);
    }
  }

  return Array.from(map.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([title, data]) => ({
      title,
      data: data.sort((a, b) => a.name.localeCompare(b.name)),
    }));
}
