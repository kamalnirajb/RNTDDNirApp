/**
 * @module useCountries
 * React hook that fetches and memoises the sorted country list on mount.
 * Exposes loading and error state so screens can show appropriate UI feedback.
 */
import { useState, useEffect } from 'react';
import { fetchCountries, type CountryWithRegion } from '../api/countriesApi';

const FALLBACK_COUNTRIES: CountryWithRegion[] = [
  { name: 'Australia', code: 'AU', region: 'Oceania' },
  { name: 'India', code: 'IN', region: 'Asia' },
  { name: 'United States', code: 'US', region: 'Americas' },
];

/**
 * Return type of {@link useCountries}.
 */
export interface UseCountriesResult {
  /** Sorted list of countries. Empty array while loading or on error. */
  countries: CountryWithRegion[];
  /** `true` while the network request is in flight. */
  loading: boolean;
  /** Human-readable error message, or `null` when there is no error. */
  error: string | null;
}

/**
 * Fetches the sorted list of countries once on mount using {@link fetchCountries}.
 *
 * Cleans up via a cancellation flag so state updates are skipped if the
 * component unmounts before the request completes (prevents memory leaks).
 *
 * @returns {@link UseCountriesResult} containing the countries, loading flag, and error.
 *
 * @example
 * ```tsx
 * const { countries, loading, error } = useCountries();
 * if (loading) return <ActivityIndicator />;
 * if (error) return <Text>{error}</Text>;
 * return <FlatList data={countries} ... />;
 * ```
 */
export function useCountries(): UseCountriesResult {
  const [countries, setCountries] = useState<CountryWithRegion[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    /** Prevents state updates after unmount. */
    let cancelled = false;

    setLoading(true);
    setError(null);

    fetchCountries()
      .then(data => {
        if (!cancelled) setCountries(data);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setCountries(FALLBACK_COUNTRIES);
          setError(err instanceof Error ? err.message : 'Failed to load countries');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => { cancelled = true; };
  }, []);

  return { countries, loading, error };
}
