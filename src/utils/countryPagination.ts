import type { CountryWithRegion } from '../api/countriesApi';

/** Number of countries to render per page. */
export const PAGE_SIZE = 50;

export interface PaginatedResult {
  data: CountryWithRegion[];
  hasMore: boolean;
}

/**
 * Returns a page slice from a full sorted country list.
 *
 * @param all  Full list of countries (already sorted).
 * @param page Zero-based page index.
 * @returns The slice for the given page and whether more data exists.
 */
export function paginateCountries(
  all: CountryWithRegion[],
  page: number,
): PaginatedResult {
  const start = page * PAGE_SIZE;
  const data = all.slice(start, start + PAGE_SIZE);
  return { data, hasMore: start + PAGE_SIZE < all.length };
}
