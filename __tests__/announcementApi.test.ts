/**
 * TDD — Layer 2: API tests for announcementApi.ts
 *
 * MSW intercepts fetch() at the network layer so no module mocking is needed.
 * Each test case drives one behaviour of fetchAnnouncement().
 */
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { fetchAnnouncement, ANNOUNCEMENT_URL } from '../src/api/announcementApi';

const server = setupServer();
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe('fetchAnnouncement', () => {
  describe('successful responses', () => {
    it('returns the announcement when showAlert is true', async () => {
      server.use(
        http.get(ANNOUNCEMENT_URL, () =>
          HttpResponse.json({ showAlert: true, message: 'App will be down for maintenance tonight.' }),
        ),
      );

      const result = await fetchAnnouncement();

      expect(result.showAlert).toBe(true);
      expect(result.message).toBe('App will be down for maintenance tonight.');
    });

    it('returns the announcement when showAlert is false', async () => {
      server.use(
        http.get(ANNOUNCEMENT_URL, () =>
          HttpResponse.json({ showAlert: false, message: '' }),
        ),
      );

      const result = await fetchAnnouncement();

      expect(result.showAlert).toBe(false);
    });

    it('preserves the full message string from the API', async () => {
      const longMessage = 'We have updated our Terms of Service. Please review them at your convenience.';
      server.use(
        http.get(ANNOUNCEMENT_URL, () =>
          HttpResponse.json({ showAlert: true, message: longMessage }),
        ),
      );

      const result = await fetchAnnouncement();

      expect(result.message).toBe(longMessage);
    });
  });

  describe('error handling', () => {
    it('throws when the API returns a non-OK status (500)', async () => {
      server.use(
        http.get(ANNOUNCEMENT_URL, () =>
          new HttpResponse(null, { status: 500, statusText: 'Internal Server Error' }),
        ),
      );

      await expect(fetchAnnouncement()).rejects.toThrow('Announcement API error: 500');
    });

    it('throws when the API returns 404', async () => {
      server.use(
        http.get(ANNOUNCEMENT_URL, () =>
          new HttpResponse(null, { status: 404, statusText: 'Not Found' }),
        ),
      );

      await expect(fetchAnnouncement()).rejects.toThrow('Announcement API error: 404');
    });

    it('throws when the network request fails', async () => {
      server.use(
        http.get(ANNOUNCEMENT_URL, () => HttpResponse.error()),
      );

      await expect(fetchAnnouncement()).rejects.toThrow();
    });

    it('throws when the request times out', async () => {
      jest.useFakeTimers();

      server.use(
        http.get(ANNOUNCEMENT_URL, async () => {
          await new Promise<never>(() => {});
        }),
      );

      const promise = fetchAnnouncement();
      jest.advanceTimersByTime(6_000);

      await expect(promise).rejects.toThrow();

      jest.useRealTimers();
    });
  });
});
