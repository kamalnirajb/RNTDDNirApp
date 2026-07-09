/**
 * TDD — Layer 3: Component tests for HomeScreen.tsx
 *
 * Covers the announcement modal feature:
 *   - Shows modal with API message when showAlert is true
 *   - Does not show modal when showAlert is false
 *   - Dismisses modal on Skip press
 *   - Silently ignores API errors (no crash, no modal)
 *
 * Infrastructure:
 *   - MSW intercepts fetchAnnouncement() HTTP calls
 *   - AsyncStorage in-memory mock provides user data
 *   - useFocusEffect is mocked so the user loads synchronously in tests
 *   - useLanguage is globally mocked in jest.setup.language.ts
 */
import React from 'react';
import { render, fireEvent, waitFor, screen } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import HomeScreen from '../src/screens/HomeScreen';
import { saveUser } from '../src/storage/userStorage';
import { ANNOUNCEMENT_URL } from '../src/api/announcementApi';

// ─── Mock useFocusEffect ─────────────────────────────────────────────────────
// React Navigation's useFocusEffect only fires when a screen gains focus inside
// a Navigator. In unit tests there is no Navigator, so we replace it with a
// plain useEffect that fires once on mount — identical runtime behaviour.
jest.mock('@react-navigation/native', () => {
  const React = require('react');
  return {
    useFocusEffect: (cb: () => (() => void) | void) => {
      React.useEffect(() => cb(), []); // eslint-disable-line react-hooks/exhaustive-deps
    },
  };
});

// ─── MSW server ──────────────────────────────────────────────────────────────
const server = setupServer();
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

// ─── Fixtures ─────────────────────────────────────────────────────────────────
const mockUser = {
  username: 'testuser',
  name: 'Test User',
  email: 'test@example.com',
  password: 'pass123',
  loginCount: 3,
  country: 'Australia',
};

const navigation: any = { navigate: jest.fn() };
const route: any = { params: { username: 'testuser' } };

const renderScreen = () => render(<HomeScreen navigation={navigation} route={route} />);

/** Register a default MSW handler for the announcement endpoint. */
function mockAnnouncement(payload: { showAlert: boolean; message: string }) {
  server.use(http.get(ANNOUNCEMENT_URL, () => HttpResponse.json(payload)));
}

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
});

// ─── User info rendering ──────────────────────────────────────────────────────
describe('HomeScreen — user info', () => {
  it('shows a loading indicator before user data is fetched', async () => {
    mockAnnouncement({ showAlert: false, message: '' });
    renderScreen();
    expect(screen.getByTestId('home-loading')).toBeTruthy();
    // Settle all pending async state updates so the test cleans up without
    // triggering act() warnings about state changes outside act().
    await waitFor(() => expect(screen.queryByTestId('home-loading')).toBeNull());
  });

  it('renders the user info after data loads', async () => {
    await saveUser(mockUser);
    mockAnnouncement({ showAlert: false, message: '' });
    renderScreen();
    // '@testuser' appears only once (InfoRow value) — user.name appears twice
    await waitFor(() => {
      expect(screen.getByText('@testuser')).toBeTruthy();
    });
  });
});

// ─── Announcement modal ───────────────────────────────────────────────────────
describe('HomeScreen — announcement modal', () => {
  describe('when showAlert is true', () => {
    it('shows the announcement modal with the message from the API', async () => {
      await saveUser(mockUser);
      mockAnnouncement({ showAlert: true, message: 'App maintenance tonight at 10 PM.' });
      renderScreen();

      await waitFor(() => {
        expect(screen.getByTestId('announcement-message')).toBeTruthy();
        expect(screen.getByText('App maintenance tonight at 10 PM.')).toBeTruthy();
      });
    });

    it('shows the Skip button inside the modal', async () => {
      await saveUser(mockUser);
      mockAnnouncement({ showAlert: true, message: 'Important update available.' });
      renderScreen();

      await waitFor(() => {
        expect(screen.getByTestId('skip-btn')).toBeTruthy();
      });
    });

    it('hides the modal when the Skip button is pressed', async () => {
      await saveUser(mockUser);
      mockAnnouncement({ showAlert: true, message: 'Press skip to dismiss.' });
      renderScreen();

      await waitFor(() => screen.getByTestId('skip-btn'));
      fireEvent.press(screen.getByTestId('skip-btn'));

      await waitFor(() => {
        expect(screen.queryByTestId('announcement-message')).toBeNull();
        expect(screen.queryByTestId('skip-btn')).toBeNull();
      });
    });

    it('does not re-show the modal after it has been dismissed', async () => {
      await saveUser(mockUser);
      mockAnnouncement({ showAlert: true, message: 'Once only.' });
      renderScreen();

      await waitFor(() => screen.getByTestId('skip-btn'));
      fireEvent.press(screen.getByTestId('skip-btn'));

      await waitFor(() => expect(screen.queryByTestId('skip-btn')).toBeNull());
      // Assert stable — modal stays gone
      expect(screen.queryByTestId('announcement-message')).toBeNull();
    });
  });

  describe('when showAlert is false', () => {
    it('does not show the announcement modal', async () => {
      await saveUser(mockUser);
      mockAnnouncement({ showAlert: false, message: 'You should not see this.' });
      renderScreen();

      await waitFor(() => screen.getByText('@testuser'));
      expect(screen.queryByTestId('announcement-message')).toBeNull();
      expect(screen.queryByTestId('skip-btn')).toBeNull();
    });
  });

  describe('when the API fails', () => {
    it('does not crash and does not show the modal on network error', async () => {
      await saveUser(mockUser);
      server.use(http.get(ANNOUNCEMENT_URL, () => HttpResponse.error()));
      renderScreen();

      await waitFor(() => screen.getByText('@testuser'));
      expect(screen.queryByTestId('announcement-message')).toBeNull();
    });

    it('does not crash and does not show the modal on HTTP error', async () => {
      await saveUser(mockUser);
      server.use(
        http.get(ANNOUNCEMENT_URL, () => new HttpResponse(null, { status: 503 })),
      );
      renderScreen();

      await waitFor(() => screen.getByText('@testuser'));
      expect(screen.queryByTestId('announcement-message')).toBeNull();
    });
  });
});
