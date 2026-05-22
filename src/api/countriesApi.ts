/**
 * @module countriesApi
 * Thin wrapper around the open-source REST Countries API.
 * Endpoint: https://restcountries.com/v3.1/all?fields=name,cca2
 *
 * Only the fields we actually use are requested to keep the payload small.
 * The response is sorted alphabetically and normalised to a flat {@link Country} shape.
 */

/** Partial shape returned by the REST Countries v3.1 API (only requested fields). */
interface RestCountry {
  /** Nested name object from the API. `common` is the English display name. */
  name: { common: string };
  /** ISO 3166-1 alpha-2 country code, e.g. "AU". */
  cca2: string;
}

/**
 * Normalised country shape used throughout the app.
 * Derived from {@link RestCountry} after fetching.
 */
export interface Country {
  /** English display name, e.g. "Australia". */
  name: string;
  /** ISO 3166-1 alpha-2 code, e.g. "AU". */
  code: string;
}

import Config from 'react-native-config';

const API_URL =
  Config.COUNTRIES_API_URL ?? 'https://restcountries.com/v3.1/all?fields=name,cca2';

/** Request timeout in milliseconds. Aborts the fetch if exceeded. */
const TIMEOUT_MS = 5_000;

/**
 * Fetches the complete list of countries from the REST Countries API.
 *
 * - Uses `AbortController` to enforce a {@link TIMEOUT_MS} timeout.
 * - Sorts results alphabetically by name before returning.
 * - Throws on network error, timeout, or any non-2xx HTTP status.
 *
 * @returns A sorted array of {@link Country} objects.
 * @throws {Error} On network failure, timeout, or HTTP error status.
 */
export async function fetchCountries(): Promise<Country[]> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  let response: Response;
  try {
    response = await fetch(API_URL, { signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }

  if (!response.ok) {
    throw new Error(`REST Countries API error: ${response.status}`);
  }

  const data: RestCountry[] = await response.json();

  return data
    .map(item => ({
      name: item.name.common,
      code: item.cca2,
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}
