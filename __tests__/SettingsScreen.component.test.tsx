import React from 'react';
import { Alert } from 'react-native';
import { render, fireEvent, waitFor, screen } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import SettingsScreen from '../src/screens/SettingsScreen';
import { saveUser } from '../src/storage/userStorage';

jest.mock('@react-navigation/native-stack');

const mockNavigate = jest.fn();
const mockReset = jest.fn();
const navigation: any = { navigate: mockNavigate, reset: mockReset };
const route: any = { params: { username: 'testuser' } };

const renderScreen = () => render(<SettingsScreen navigation={navigation} route={route} />);

const mockUser = {
  username: 'testuser',
  name: 'Test User',
  email: 'test@example.com',
  password: 'pass123',
  loginCount: 5,
  country: 'Australia',
};

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
});

describe('SettingsScreen', () => {
  it('renders user details after loading', async () => {
    await saveUser(mockUser);
    renderScreen();
    await waitFor(() => {
      expect(screen.getByText('Test User')).toBeTruthy();
      expect(screen.getByText('@testuser')).toBeTruthy();
      expect(screen.getByText('test@example.com')).toBeTruthy();
      expect(screen.getByText('Australia')).toBeTruthy();
    });
  });

  it('displays total login count', async () => {
    await saveUser(mockUser);
    renderScreen();
    await waitFor(() => {
      expect(screen.getByText('5')).toBeTruthy();
    });
  });

  it('renders all language options', async () => {
    await saveUser(mockUser);
    renderScreen();
    await waitFor(() => {
      expect(screen.getByTestId('language-option-en')).toBeTruthy();
      expect(screen.getByTestId('language-option-hi')).toBeTruthy();
      expect(screen.getByTestId('language-option-ar')).toBeTruthy();
    });
  });

  it('highlights the currently selected language', async () => {
    await saveUser(mockUser);
    renderScreen();
    const checkmark = await screen.findByText('✓');
    expect(checkmark).toBeTruthy();
  });

  it('shows logout button', async () => {
    await saveUser(mockUser);
    renderScreen();
    await waitFor(() => {
      expect(screen.getByText('Log Out')).toBeTruthy();
    });
  });

  it('calls navigation.reset with Login when logout confirm is pressed', async () => {
    // Mock Alert.alert to invoke the destructive button onPress
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(
      (_title, _message, buttons) => {
        const destructive = buttons?.find(b => b.style === 'destructive');
        destructive?.onPress?.();
      },
    );

    await saveUser(mockUser);
    renderScreen();
    await screen.findByText('Test User');

    fireEvent.press(screen.getByText('Log Out'));

    await waitFor(() => {
      expect(mockReset).toHaveBeenCalledWith({
        index: 0,
        routes: [{ name: 'Login' }],
      });
    });

    alertSpy.mockRestore();
  });

  it('handles missing country gracefully', async () => {
    await saveUser({ ...mockUser, country: '' });
    renderScreen();
    await waitFor(() => {
      expect(screen.getByText('Test User')).toBeTruthy();
    });
    expect(screen.queryByText('Australia')).toBeNull();
  });
});
