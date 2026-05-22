import React from 'react';
import { render, fireEvent, waitFor, screen, act } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import RegisterScreen from '../src/screens/RegisterScreen';
import { saveUser } from '../src/storage/userStorage';

// ─── Mock useCountries so we control loading / country data in tests ─────────
const mockUseCountries = jest.fn();
jest.mock('../src/hooks/useCountries', () => ({
  useCountries: () => mockUseCountries(),
}));

const MOCK_COUNTRIES = [
  { name: 'Australia', code: 'AU' },
  { name: 'Canada', code: 'CA' },
  { name: 'Zimbabwe', code: 'ZW' },
];

const mockNavigate = jest.fn();
const mockReplace = jest.fn();
const navigation: any = { navigate: mockNavigate, replace: mockReplace };
const route: any = { params: undefined };

const renderScreen = () => render(<RegisterScreen navigation={navigation} route={route} />);

/** Fill all standard fields except country. */
const fillForm = (overrides: Partial<Record<string, string>> = {}) => {
  const fields = {
    name: 'John Doe',
    username: 'johndoe',
    email: 'john@example.com',
    password: 'pass123',
    confirm: 'pass123',
    ...overrides,
  };
  fireEvent.changeText(screen.getByPlaceholderText('John Doe'), fields.name);
  fireEvent.changeText(screen.getByPlaceholderText('johndoe'), fields.username);
  fireEvent.changeText(screen.getByPlaceholderText('john@example.com'), fields.email);
  fireEvent.changeText(screen.getByPlaceholderText('Min. 6 characters'), fields.password);
  fireEvent.changeText(screen.getByPlaceholderText('Re-enter your password'), fields.confirm);
};

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
  // Default: countries loaded successfully
  mockUseCountries.mockReturnValue({ countries: MOCK_COUNTRIES, loading: false, error: null });
});

describe('RegisterScreen', () => {
  it('renders all input fields', () => {
    renderScreen();
    expect(screen.getByPlaceholderText('John Doe')).toBeTruthy();
    expect(screen.getByPlaceholderText('johndoe')).toBeTruthy();
    expect(screen.getByPlaceholderText('john@example.com')).toBeTruthy();
    expect(screen.getByPlaceholderText('Min. 6 characters')).toBeTruthy();
    expect(screen.getByPlaceholderText('Re-enter your password')).toBeTruthy();
  });

  it('shows error when fields are empty', async () => {
    renderScreen();
    fireEvent.press(screen.getByTestId('register-button'));
    await waitFor(() => {
      expect(screen.getByText('Please fill in all fields.')).toBeTruthy();
    });
  });

  it('shows error for invalid email', async () => {
    renderScreen();
    fillForm({ email: 'not-an-email' });
    fireEvent.press(screen.getByTestId('register-button'));
    await waitFor(() => {
      expect(screen.getByText('Please enter a valid email address.')).toBeTruthy();
    });
  });

  it('shows error for short password', async () => {
    renderScreen();
    fillForm({ password: '123', confirm: '123' });
    fireEvent.press(screen.getByTestId('register-button'));
    await waitFor(() => {
      expect(screen.getByText('Password must be at least 6 characters.')).toBeTruthy();
    });
  });

  it('shows error when passwords do not match', async () => {
    renderScreen();
    fillForm({ confirm: 'different' });
    fireEvent.press(screen.getByTestId('register-button'));
    await waitFor(() => {
      expect(screen.getByText('Passwords do not match.')).toBeTruthy();
    });
  });

  it('shows error if username is already taken', async () => {
    await saveUser({ username: 'johndoe', name: 'Existing', email: 'e@e.com', password: 'pass', loginCount: 0, country: '' });
    renderScreen();
    fillForm();
    // Also select a country so we get past that validation
    fireEvent.changeText(screen.getByTestId('country-search-input'), 'Aus');
    fireEvent.press(screen.getByTestId('country-option-AU'));
    fireEvent.press(screen.getByTestId('register-button'));
    await waitFor(() => {
      expect(screen.getByText('Username already taken. Please choose another.')).toBeTruthy();
    });
  });

  it('navigates to Login after successful registration', async () => {
    renderScreen();
    fillForm();
    // Select a country
    fireEvent.changeText(screen.getByTestId('country-search-input'), 'Can');
    fireEvent.press(screen.getByTestId('country-option-CA'));
    fireEvent.press(screen.getByTestId('register-button'));
    await waitFor(() => {
      expect(screen.getByText('Account created! Please sign in.')).toBeTruthy();
    });
  });

  // ─── Country field tests ───────────────────────────────────────────────────

  it('shows a loading indicator while countries are being fetched', () => {
    mockUseCountries.mockReturnValue({ countries: [], loading: true, error: null });
    renderScreen();
    expect(screen.getByTestId('country-loading')).toBeTruthy();
    // The search input should NOT be visible while loading
    expect(screen.queryByTestId('country-search-input')).toBeNull();
  });

  it('renders the country search input when countries have loaded', () => {
    renderScreen();
    expect(screen.getByTestId('country-search-input')).toBeTruthy();
  });

  it('shows matching country options when user types in the country field', async () => {
    renderScreen();
    fireEvent.changeText(screen.getByTestId('country-search-input'), 'Au');
    await waitFor(() => {
      expect(screen.getByTestId('country-option-AU')).toBeTruthy();
    });
    // Canada and Zimbabwe should not appear
    expect(screen.queryByTestId('country-option-CA')).toBeNull();
    expect(screen.queryByTestId('country-option-ZW')).toBeNull();
  });

  it('fills the search field with the selected country and hides the dropdown', async () => {
    renderScreen();
    fireEvent.changeText(screen.getByTestId('country-search-input'), 'Aus');
    await waitFor(() => {
      expect(screen.getByTestId('country-option-AU')).toBeTruthy();
    });
    fireEvent.press(screen.getByTestId('country-option-AU'));
    await waitFor(() => {
      // Input now shows the selected country name
      expect(screen.getByTestId('country-search-input').props.value).toBe('Australia');
      // Dropdown is gone
      expect(screen.queryByTestId('country-option-AU')).toBeNull();
    });
  });

  it('shows an error when submitting without selecting a country', async () => {
    renderScreen();
    fillForm();
    // Intentionally skip selecting a country
    fireEvent.press(screen.getByTestId('register-button'));
    await waitFor(() => {
      expect(screen.getByText('Please select a country.')).toBeTruthy();
    });
  });
});
