import React from 'react';
import { TouchableOpacity, Text, View, StyleSheet } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import StorageSelectionScreen from '../screens/StorageSelectionScreen';
import LoginScreen from '../screens/LoginScreen';
import RegisterScreen from '../screens/RegisterScreen';
import HomeScreen from '../screens/HomeScreen';
import SettingsScreen from '../screens/SettingsScreen';
import ProfileScreen from '../screens/ProfileScreen';
import SecurityMenuScreen from '../screens/security/SecurityMenuScreen';
import SecureStorageScreen from '../screens/security/SecureStorageScreen';
import BiometricScreen from '../screens/security/BiometricScreen';
import InputSanitizationScreen from '../screens/security/InputSanitizationScreen';
import EncryptionScreen from '../screens/security/EncryptionScreen';
import SSLPinningScreen from '../screens/security/SSLPinningScreen';
import DeviceSecurityScreen from '../screens/security/DeviceSecurityScreen';
import { useLanguage } from '../context/LanguageContext';

export type RootStackParamList = {
  StorageSelection: undefined;
  Login: undefined;
  Register: undefined;
  Home: { username: string };
  Settings: { username: string };
  Profile: { username: string };
  SecurityMenu: undefined;
  SecureStorageDemo: undefined;
  BiometricDemo: undefined;
  InputSanitizationDemo: undefined;
  EncryptionDemo: undefined;
  SSLPinningDemo: undefined;
  DeviceSecurityDemo: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

const HEADER_STYLE = {
  headerStyle: { backgroundColor: '#4F46E5' },
  headerTintColor: '#fff',
  headerTitleStyle: { fontWeight: '700' as const },
  headerShown: true,
  animation: 'slide_from_right' as const,
};

const SECURITY_HEADER = {
  ...HEADER_STYLE,
  headerStyle: { backgroundColor: '#1E1B4B' },
};

export default function AppNavigator() {
  const { t } = useLanguage();

  return (
    <NavigationContainer>
      <Stack.Navigator
        screenOptions={{
          headerShown: false,
          animation: 'slide_from_right',
          gestureEnabled: true,
        }}>

        {/* ── Storage selection (first screen) ──────────────────────────────── */}
        <Stack.Screen
          name="StorageSelection"
          component={StorageSelectionScreen}
          options={{ animation: 'fade', gestureEnabled: false }}
        />

        {/* ── Auth screens ──────────────────────────────────────────────── */}
        <Stack.Screen
          name="Login"
          component={LoginScreen}
          options={{ animation: 'slide_from_left', gestureEnabled: false }}
        />
        <Stack.Screen
          name="Register"
          component={RegisterScreen}
          options={{ animation: 'slide_from_right' }}
        />

        {/* ── Main app screens ──────────────────────────────────────────── */}
        <Stack.Screen
          name="Home"
          component={HomeScreen}
          options={({ navigation, route }) => ({
            ...HEADER_STYLE,
            gestureEnabled: false,
            title: t.navigation.homeTitle,
            headerRight: () => (
              <View style={styles.headerRight}>
                <TouchableOpacity
                  testID="security-hub-btn"
                  style={styles.headerBtn}
                  onPress={() => navigation.navigate('SecurityMenu')}>
                  <Text style={styles.headerIcon}>🔐</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  testID="profile-icon-btn"
                  style={styles.headerBtn}
                  onPress={() =>
                    navigation.navigate('Profile', { username: route.params.username })
                  }>
                  <View style={styles.profileCircle}>
                    <Text style={styles.profileCircleText}>👤</Text>
                  </View>
                </TouchableOpacity>
                <TouchableOpacity
                  testID="settings-icon-btn"
                  style={styles.headerBtn}
                  onPress={() =>
                    navigation.navigate('Settings', { username: route.params.username })
                  }>
                  <Text style={styles.headerIcon}>⚙️</Text>
                </TouchableOpacity>
              </View>
            ),
          })}
        />
        <Stack.Screen
          name="Settings"
          component={SettingsScreen}
          options={{ ...HEADER_STYLE, title: t.navigation.settingsTitle }}
        />
        <Stack.Screen
          name="Profile"
          component={ProfileScreen}
          options={{ ...HEADER_STYLE, title: t.navigation.profileTitle }}
        />

        {/* ── Security training screens ─────────────────────────────────── */}
        <Stack.Screen
          name="SecurityMenu"
          component={SecurityMenuScreen}
          options={{ ...SECURITY_HEADER, title: '🔐 Security Training' }}
        />
        <Stack.Screen
          name="SecureStorageDemo"
          component={SecureStorageScreen}
          options={{ ...SECURITY_HEADER, title: 'Secure Storage' }}
        />
        <Stack.Screen
          name="BiometricDemo"
          component={BiometricScreen}
          options={{ ...SECURITY_HEADER, title: 'Biometric Auth' }}
        />
        <Stack.Screen
          name="InputSanitizationDemo"
          component={InputSanitizationScreen}
          options={{ ...SECURITY_HEADER, title: 'Input Sanitization' }}
        />
        <Stack.Screen
          name="EncryptionDemo"
          component={EncryptionScreen}
          options={{ ...SECURITY_HEADER, title: 'Data Encryption' }}
        />
        <Stack.Screen
          name="SSLPinningDemo"
          component={SSLPinningScreen}
          options={{ ...SECURITY_HEADER, title: 'SSL Pinning' }}
        />
        <Stack.Screen
          name="DeviceSecurityDemo"
          component={DeviceSecurityScreen}
          options={{ ...SECURITY_HEADER, title: 'Device Security' }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  headerBtn: { paddingHorizontal: 6 },
  profileCircle: {
    width: 30, height: 30, borderRadius: 15,
    backgroundColor: 'rgba(255,255,255,0.25)',
    justifyContent: 'center', alignItems: 'center',
  },
  profileCircleText: { fontSize: 16 },
  headerIcon: { fontSize: 22 },
});
