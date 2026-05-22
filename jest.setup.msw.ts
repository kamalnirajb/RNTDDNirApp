/**
 * MSW (Mock Service Worker) Jest setup — node adapter.
 *
 * Importing this file in `setupFilesAfterEnv` wires up a single shared
 * MSW server that intercepts `fetch` / `XMLHttpRequest` in every test.
 *
 * Usage in a test file:
 *   import { server } from '../jest.setup.msw';
 *   server.use(http.get('https://…', () => HttpResponse.json(…)));
 *
 * The server is started before all tests, reset after each test
 * (handlers added via `server.use(…)` inside a test are removed),
 * and closed after the suite finishes.
 */
import { setupServer } from 'msw/node';

export const server = setupServer();

beforeAll(() => server.listen({ onUnhandledRequest: 'warn' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());
