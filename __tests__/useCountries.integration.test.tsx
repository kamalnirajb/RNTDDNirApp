import React from 'react';
import { render, waitFor, screen } from '@testing-library/react-native';
import { Text, View } from 'react-native';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { useCountries } from '../src/hooks/useCountries';

const API_URL = 'https://restcountries.com/v3.1/all';

const server = setupServer();
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

function TestComponent() {
  const { countries, loading, error } = useCountries();
  if (loading) return <View testID="loading" />;
  if (error) return <Text testID="error">{error}</Text>;
  return (
    <View testID="loaded">
      <Text testID="count">{countries.length}</Text>
      <Text testID="first">{countries[0]?.name}</Text>
    </View>
  );
}

describe('useCountries', () => {
  it('shows loading then renders country list on success', async () => {
    server.use(
      http.get(API_URL, () =>
        HttpResponse.json([
          { name: { common: 'Canada' }, cca2: 'CA' },
          { name: { common: 'Australia' }, cca2: 'AU' },
        ]),
      ),
    );

    render(<TestComponent />);

    expect(screen.getByTestId('loading')).toBeTruthy();

    await waitFor(() => {
      expect(screen.getByTestId('loaded')).toBeTruthy();
    });

    expect(screen.getByTestId('first')).toHaveTextContent('Australia');
  });

  it('renders error state when API fails', async () => {
    server.use(
      http.get(API_URL, () => new HttpResponse(null, { status: 500 })),
    );

    render(<TestComponent />);

    await waitFor(() => {
      expect(screen.getByTestId('error')).toBeTruthy();
    });
  });

  it('renders error state on network failure', async () => {
    server.use(
      http.get(API_URL, () => HttpResponse.error()),
    );

    render(<TestComponent />);

    await waitFor(() => {
      expect(screen.getByTestId('error')).toBeTruthy();
    });
  });

  it('handles empty API response', async () => {
    server.use(
      http.get(API_URL, () => HttpResponse.json([])),
    );

    render(<TestComponent />);

    await waitFor(() => {
      expect(screen.getByTestId('loaded')).toBeTruthy();
    });

    expect(screen.getByTestId('count')).toHaveTextContent('0');
  });
});
