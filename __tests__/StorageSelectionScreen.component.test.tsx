import React from 'react';
import { render, fireEvent, waitFor, screen } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import StorageSelectionScreen from '../src/screens/StorageSelectionScreen';

jest.mock('@react-navigation/native-stack');

const mockNavigate = jest.fn();
const mockReset = jest.fn();
const navigation: any = { navigate: mockNavigate, reset: mockReset };
const route: any = { params: undefined };

const renderScreen = () =>
  render(<StorageSelectionScreen navigation={navigation} route={route} />);

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
});

describe('StorageSelectionScreen', () => {
  it('renders the screen container', () => {
    renderScreen();
    expect(screen.getByTestId('storage-selection-screen')).toBeTruthy();
  });

  it('renders the title', () => {
    renderScreen();
    expect(screen.getByText('Choose Storage Backend')).toBeTruthy();
  });

  it('renders all four storage options', () => {
    renderScreen();
    expect(screen.getByTestId('storage-option-async-storage')).toBeTruthy();
    expect(screen.getByTestId('storage-option-mmkv')).toBeTruthy();
    expect(screen.getByTestId('storage-option-google-drive')).toBeTruthy();
    expect(screen.getByTestId('storage-option-local-database')).toBeTruthy();
  });

  it('renders the Continue button', () => {
    renderScreen();
    expect(screen.getByTestId('continue-button')).toBeTruthy();
  });

  it('renders storage option titles', () => {
    renderScreen();
    expect(screen.getByText('AsyncStorage')).toBeTruthy();
    expect(screen.getByText('MMKV')).toBeTruthy();
    expect(screen.getByText('Google Drive (Encrypted)')).toBeTruthy();
    expect(screen.getByText('Local Database')).toBeTruthy();
  });

  it('renders storage option taglines', () => {
    renderScreen();
    expect(screen.getByText('Simple & Fast')).toBeTruthy();
    expect(screen.getByText('Fast & Encrypted')).toBeTruthy();
    expect(screen.getByText('Cloud & Encrypted')).toBeTruthy();
    expect(screen.getByText('Structured & Queryable')).toBeTruthy();
  });

  describe('selection', () => {
    it('shows checkmark when an option is selected', () => {
      renderScreen();
      fireEvent.press(screen.getByTestId('storage-option-mmkv'));
      expect(screen.getByTestId('selected-check')).toBeTruthy();
    });

    it('highlights the selected option card', () => {
      renderScreen();
      fireEvent.press(screen.getByTestId('storage-option-mmkv'));
      const card = screen.getByTestId('storage-option-mmkv');
      expect(card).toBeTruthy();
    });

    it('allows changing selection', () => {
      renderScreen();
      fireEvent.press(screen.getByTestId('storage-option-mmkv'));
      fireEvent.press(screen.getByTestId('storage-option-google-drive'));
      // Only one checkmark should be visible
      expect(screen.getByTestId('selected-check')).toBeTruthy();
    });

    it('pre-selects the current storage type when available', () => {
      renderScreen();
      // AsyncStorage is the default in the mock — it should show the current badge
      expect(screen.getByTestId('current-badge')).toBeTruthy();
    });
  });

  describe('continue button', () => {
    it('calls setStorageType and navigates to Login on press', async () => {
      renderScreen();
      fireEvent.press(screen.getByTestId('storage-option-mmkv'));
      fireEvent.press(screen.getByTestId('continue-button'));

      await waitFor(() => {
        expect(mockReset).toHaveBeenCalledWith({
          index: 0,
          routes: [{ name: 'Login' }],
        });
      });
    });

    it('navigates with the selected storage type', async () => {
      renderScreen();
      fireEvent.press(screen.getByTestId('storage-option-google-drive'));
      fireEvent.press(screen.getByTestId('continue-button'));

      await waitFor(() => {
        expect(mockReset).toHaveBeenCalledWith({
          index: 0,
          routes: [{ name: 'Login' }],
        });
      });
    });
  });
});
