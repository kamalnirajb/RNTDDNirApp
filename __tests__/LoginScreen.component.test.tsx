import React from 'react';
import { render, fireEvent, waitFor, screen } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import LoginScreen from '../src/screens/LoginScreen';
import { saveUser } from '../src/storage/userStorage';

jest.mock('@react-navigation/native-stack');

const mockNavigate = jest.fn();
const mockReset = jest.fn();
const navigation: any = { navigate: mockNavigate, reset: mockReset };
const route: any = { params: undefined };

const renderScreen = () => render(<LoginScreen navigation={navigation} route={route} />);

const mockUser = {
  username: 'testuser',
  name: 'Test User',
  email: 'test@example.com',
  password: 'pass123',
  loginCount: 0,
  country: 'Australia',
};

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
});

describe('LoginScreen', () => {
  it('renders username and password inputs', () => {
    renderScreen();
    expect(screen.getByPlaceholderText('Enter your username')).toBeTruthy();
    expect(screen.getByPlaceholderText('Enter your password')).toBeTruthy();
  });

  it('renders Sign In button', () => {
    renderScreen();
    expect(screen.getByText('Sign In')).toBeTruthy();
  });

  it('shows error when fields are empty', async () => {
    renderScreen();
    fireEvent.press(screen.getByText('Sign In'));
    await waitFor(() => {
      expect(screen.getByText('Please fill in all fields.')).toBeTruthy();
    });
  });

  it('shows error for invalid credentials', async () => {
    await saveUser(mockUser);
    renderScreen();
    fireEvent.changeText(screen.getByPlaceholderText('Enter your username'), 'testuser');
    fireEvent.changeText(screen.getByPlaceholderText('Enter your password'), 'wrongpass');
    fireEvent.press(screen.getByText('Sign In'));
    await waitFor(() => {
      expect(screen.getByText('Invalid username or password.')).toBeTruthy();
    });
  });

  it('navigates to Home on successful login', async () => {
    await saveUser(mockUser);
    renderScreen();
    fireEvent.changeText(screen.getByPlaceholderText('Enter your username'), 'testuser');
    fireEvent.changeText(screen.getByPlaceholderText('Enter your password'), 'pass123');
    fireEvent.press(screen.getByText('Sign In'));
    await waitFor(() => {
      expect(mockReset).toHaveBeenCalledWith({ index: 0, routes: [{ name: 'Home', params: { username: 'testuser' } }] });
    });
  });

  it('navigates to Register screen on link press', () => {
    renderScreen();
    fireEvent.press(screen.getByText('Register'));
    expect(mockNavigate).toHaveBeenCalledWith('Register');
  });
});
