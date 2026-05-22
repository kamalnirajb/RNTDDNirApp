import React from 'react';
import { render, fireEvent, waitFor, screen } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import ProfileScreen from '../src/screens/ProfileScreen';
import { saveUser } from '../src/storage/userStorage';

// Mock image picker — native module not available in Jest
jest.mock('react-native-image-picker', () => ({
  launchCamera: jest.fn(),
  launchImageLibrary: jest.fn(),
}));

const mockGoBack = jest.fn();
const mockNavigate = jest.fn();
const navigation: any = { goBack: mockGoBack, navigate: mockNavigate };
const route: any = { params: { username: 'testuser' } };

const mockUser = {
  username: 'testuser',
  name: 'Test User',
  email: 'test@example.com',
  password: 'pass123',
  loginCount: 3,
  country: 'Australia',
  phoneCode: '+61',
  phone: '400000000',
  addressLine1: '10 Test St',
  addressLine2: 'Surry Hills',
  addressLine3: 'Sydney',
  pincode: '2010',
};

const renderScreen = () =>
  render(<ProfileScreen navigation={navigation} route={route} />);

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
});

describe('ProfileScreen', () => {
  it('shows a loading indicator before user data is fetched', () => {
    renderScreen();
    // No user in storage — component renders the ActivityIndicator while loading
    expect(screen.getByTestId('loading-indicator')).toBeTruthy();
  });

  it('renders all input fields after user loads', async () => {
    await saveUser(mockUser);
    renderScreen();
    await waitFor(() => {
      expect(screen.getByTestId('phone-input')).toBeTruthy();
      expect(screen.getByTestId('address-line1')).toBeTruthy();
      expect(screen.getByTestId('address-line2')).toBeTruthy();
      expect(screen.getByTestId('address-line3')).toBeTruthy();
      expect(screen.getByTestId('pincode-input')).toBeTruthy();
    });
  });

  it('pre-fills saved phone number', async () => {
    await saveUser(mockUser);
    renderScreen();
    await waitFor(() => {
      expect(screen.getByDisplayValue('400000000')).toBeTruthy();
    });
  });

  it('pre-fills saved address lines', async () => {
    await saveUser(mockUser);
    renderScreen();
    await waitFor(() => {
      expect(screen.getByDisplayValue('10 Test St')).toBeTruthy();
      expect(screen.getByDisplayValue('Surry Hills')).toBeTruthy();
      expect(screen.getByDisplayValue('Sydney')).toBeTruthy();
      expect(screen.getByDisplayValue('2010')).toBeTruthy();
    });
  });

  it('opens country code picker modal on tap', async () => {
    await saveUser(mockUser);
    renderScreen();
    await waitFor(() => screen.getByTestId('phone-code-picker'));
    fireEvent.press(screen.getByTestId('phone-code-picker'));
    await waitFor(() => {
      expect(screen.getByTestId('code-search-input')).toBeTruthy();
    });
  });

  it('filters country codes by search', async () => {
    await saveUser(mockUser);
    renderScreen();
    await waitFor(() => screen.getByTestId('phone-code-picker'));
    fireEvent.press(screen.getByTestId('phone-code-picker'));
    await waitFor(() => screen.getByTestId('code-search-input'));
    fireEvent.changeText(screen.getByTestId('code-search-input'), 'Australia');
    await waitFor(() => {
      expect(screen.getByTestId('code-option-AU')).toBeTruthy();
    });
  });

  it('selects a country code and closes the modal', async () => {
    await saveUser(mockUser);
    renderScreen();
    await waitFor(() => screen.getByTestId('phone-code-picker'));
    fireEvent.press(screen.getByTestId('phone-code-picker'));
    await waitFor(() => screen.getByTestId('code-search-input'));
    fireEvent.changeText(screen.getByTestId('code-search-input'), 'United Kingdom');
    await waitFor(() => screen.getByTestId('code-option-GB'));
    fireEvent.press(screen.getByTestId('code-option-GB'));
    await waitFor(() => {
      expect(screen.queryByTestId('code-search-input')).toBeNull();
    });
  });

  it('saves updated profile to storage', async () => {
    await saveUser(mockUser);
    renderScreen();
    await waitFor(() => screen.getByTestId('phone-input'));
    fireEvent.changeText(screen.getByTestId('phone-input'), '499999999');
    fireEvent.changeText(screen.getByTestId('pincode-input'), '3000');
    fireEvent.press(screen.getByTestId('save-profile-btn'));
    // Verify save was persisted (Alert.alert is a no-op in Jest)
    const { getUser } = require('../src/storage/userStorage');
    await waitFor(async () => {
      const updated = await getUser('testuser');
      expect(updated?.phone).toBe('499999999');
      expect(updated?.pincode).toBe('3000');
    });
  });
});
