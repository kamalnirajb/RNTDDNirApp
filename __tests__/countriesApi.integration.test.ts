/**
 * Tests for countriesApi.ts using MSW (Mock Service Worker) to intercept
 * HTTP at the network layer — no module mocking of fetch required.
 */
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { fetchCountries } from '../src/api/countriesApi';

const API_URL = 'https://restcountries.com/v3.1/all';

// Shared MSW server for this test file.
const server = setupServer();
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

/** Helper: build a minimal REST-Countries-shaped response body. */
function makeRawCountries(items: { common: string; cca2: string; region?: string }[]) {
  return items.map(i => ({
    name: { common: i.common },
    cca2: i.cca2,
    region: i.region ?? 'Unknown',
  }));
}

describe('fetchCountries', () => {
  it('returns countries sorted alphabetically by name', async () => {
    server.use(
      http.get(API_URL, () =>
        HttpResponse.json(
          makeRawCountries([
            { common: 'Zimbabwe', cca2: 'ZW', region: 'Africa' },
            { common: 'Australia', cca2: 'AU', region: 'Oceania' },
            { common: 'Canada', cca2: 'CA', region: 'Americas' },
          ]),
        ),
      ),
    );

    const result = await fetchCountries();

    expect(result).toEqual([
      { name: 'Australia', code: 'AU', region: 'Oceania' },
      { name: 'Canada', code: 'CA', region: 'Americas' },
      { name: 'Zimbabwe', code: 'ZW', region: 'Africa' },
    ]);
  });

  it('returns an empty array when the API responds with an empty list', async () => {
    server.use(http.get(API_URL, () => HttpResponse.json([])));

    const result = await fetchCountries();

    expect(result).toEqual([]);
  });

  it('throws when the API returns a non-OK HTTP status', async () => {
    server.use(
      http.get(API_URL, () =>
        new HttpResponse(null, { status: 500, statusText: 'Internal Server Error' }),
      ),
    );

    await expect(fetchCountries()).rejects.toThrow('REST Countries API error: 500');
  });

  it('throws when the network request fails (connection refused)', async () => {
    server.use(
      http.get(API_URL, () => {
        // MSW passthrough to a non-existent address causes a network error
        return HttpResponse.error();
      }),
    );

    await expect(fetchCountries()).rejects.toThrow();
  });

  it('throws when the request times out', async () => {
    // Override the timeout to something tiny so the test completes quickly.
    // We simulate a timeout by never responding inside the handler, and we
    // rely on Jest's fake timers to advance the clock.
    jest.useFakeTimers();

    server.use(
      http.get(API_URL, async () => {
        // Hang indefinitely — we will advance timers to trigger the AbortController.
        await new Promise<never>(() => {});
      }),
    );

    const promise = fetchCountries();

    // Advance time past the 5 000 ms timeout defined in countriesApi.ts
    jest.advanceTimersByTime(6_000);

    await expect(promise).rejects.toThrow();

    jest.useRealTimers();
  });
});
