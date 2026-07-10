import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/AppNavigator';
import { useUserStorage } from '../storage/userStorage';
import { useCountries } from '../hooks/useCountries';
import { useLanguage } from '../context/LanguageContext';
import { textAlignStyle } from '../utils/rtl';
import CountryPickerModal from '../components/CountryPickerModal';

type Props = NativeStackScreenProps<RootStackParamList, 'Register'>;

export default function RegisterScreen({ navigation }: Props) {
  const { t, isRTL } = useLanguage();
  const { getUser, saveUser } = useUserStorage();
  const [username, setUsername] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [selectedCountry, setSelectedCountry] = useState('');
  const [countryPickerVisible, setCountryPickerVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const { countries, loading: countriesLoading } = useCountries();

  const handleRegister = async () => {
    setError('');
    setSuccess('');

    if (!username.trim() || !name.trim() || !email.trim() || !password || !confirm) {
      setError(t.common.pleaseFillAllFields);
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError(t.register.errorInvalidEmail);
      return;
    }
    if (password.length < 6) {
      setError(t.register.errorPasswordTooShort);
      return;
    }
    if (password !== confirm) {
      setError(t.register.errorPasswordsDoNotMatch);
      return;
    }
    if (!selectedCountry) {
      setError(t.register.errorSelectCountry);
      return;
    }
    setLoading(true);
    try {
      const existing = await getUser(username.trim());
      if (existing) {
        setError(t.register.errorUsernameTaken);
        return;
      }
      await saveUser({
        username: username.trim().toLowerCase(),
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password,
        loginCount: 0,
        country: selectedCountry,
      });
      setSuccess(t.register.successAccountCreated);
    } catch {
      setError(t.common.somethingWentWrong);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.screen}>
      <ScrollView
        testID="register-screen"
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        nestedScrollEnabled>
        <View style={styles.header}>
          <Text style={[styles.title, textAlignStyle(isRTL)]}>{t.register.title}</Text>
          <Text style={[styles.subtitle, textAlignStyle(isRTL)]}>{t.register.subtitle}</Text>
        </View>

        <View style={styles.form}>
          {error ? <Text style={styles.errorText}>{error}</Text> : null}
          {success ? <Text style={styles.successText}>{success}</Text> : null}

          <Text style={styles.label}>{t.register.fullNameLabel}</Text>
          <TextInput
            testID="register-name-input"
            style={styles.input}
            placeholder={t.register.fullNamePlaceholder}
            placeholderTextColor="#9CA3AF"
            value={name}
            onChangeText={setName}
          />

          <Text style={styles.label}>{t.auth.usernameLabel}</Text>
          <TextInput
            testID="register-username-input"
            style={styles.input}
            placeholder={t.register.usernamePlaceholder}
            placeholderTextColor="#9CA3AF"
            value={username}
            onChangeText={setUsername}
            autoCapitalize="none"
            autoCorrect={false}
          />

          <Text style={styles.label}>{t.register.emailLabel}</Text>
          <TextInput
            testID="register-email-input"
            style={styles.input}
            placeholder={t.register.emailPlaceholder}
            placeholderTextColor="#9CA3AF"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
          />

          <Text style={styles.label}>{t.register.passwordLabel}</Text>
          <TextInput
            testID="register-password-input"
            style={styles.input}
            placeholder={t.register.passwordPlaceholder}
            placeholderTextColor="#9CA3AF"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            textContentType="none"
          />

          <Text style={styles.label}>{t.register.confirmPasswordLabel}</Text>
          <TextInput
            testID="register-confirm-input"
            style={styles.input}
            placeholder={t.register.confirmPasswordPlaceholder}
            placeholderTextColor="#9CA3AF"
            value={confirm}
            onChangeText={setConfirm}
            secureTextEntry
            textContentType="none"
          />

          {/* Country picker */}
          <Text style={styles.label}>{t.register.countryLabel}</Text>
          {countriesLoading ? (
            <View testID="country-loading" style={styles.loadingRow}>
              <ActivityIndicator size="small" color="#4F46E5" />
              <Text style={styles.loadingText}>{t.register.loadingCountries}</Text>
            </View>
          ) : (
            <TouchableOpacity
              testID="country-picker-trigger"
              style={styles.codePickerBtn}
              onPress={() => setCountryPickerVisible(true)}
              activeOpacity={0.7}>
              <Text
                style={[styles.codePickerText, !selectedCountry && styles.codePickerPlaceholder]}
                numberOfLines={1}>
                {selectedCountry || t.register.countrySearchPlaceholder}
              </Text>
              <Text style={styles.codePickerChevron}>▾</Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            testID="register-button"
            style={[styles.button, loading && styles.buttonDisabled]}
            onPress={handleRegister}
            disabled={loading}>
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.buttonText}>{t.register.createAccountButton}</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            testID="sign-in-link"
            style={styles.linkContainer}
            onPress={() => navigation.goBack()}>
            <Text style={styles.linkText}>
              {t.register.signInPrompt}{' '}
              <Text style={styles.linkBold}>{t.register.signInLink}</Text>
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      <CountryPickerModal
        visible={countryPickerVisible}
        onClose={() => setCountryPickerVisible(false)}
        onSelect={setSelectedCountry}
        countries={countries}
        loading={countriesLoading}
        selectedCountry={selectedCountry}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F9FAFB' },
  container: { paddingHorizontal: 24, paddingTop: 40, paddingBottom: 24 },
  header: { marginBottom: 40, alignItems: 'center' },
  title: { fontSize: 32, fontWeight: '700', color: '#111827', marginBottom: 8 },
  subtitle: { fontSize: 16, color: '#6B7280' },
  form: { backgroundColor: '#fff', borderRadius: 16, padding: 24, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 3 },
  label: { fontSize: 14, fontWeight: '600', color: '#374151', marginBottom: 6 },
  input: { borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 10, padding: 14, fontSize: 16, color: '#111827', marginBottom: 18, backgroundColor: '#F9FAFB' },
  button: { backgroundColor: '#4F46E5', borderRadius: 10, padding: 16, alignItems: 'center', marginTop: 4 },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  linkContainer: { marginTop: 20, alignItems: 'center' },
  linkText: { fontSize: 14, color: '#6B7280' },
  linkBold: { color: '#4F46E5', fontWeight: '700' },
  errorText: { color: '#DC2626', fontSize: 14, marginBottom: 12, textAlign: 'center' },
  successText: { color: '#16A34A', fontSize: 14, marginBottom: 12, textAlign: 'center' },
  loadingRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 18, gap: 8 },
  loadingText: { fontSize: 14, color: '#6B7280' },
  codePickerBtn: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 10,
    padding: 14,
    marginBottom: 18,
    backgroundColor: '#F9FAFB',
  },
  codePickerText: { fontSize: 16, color: '#111827', flex: 1 },
  codePickerPlaceholder: { color: '#9CA3AF' },
  codePickerChevron: { color: '#6B7280', fontSize: 14 },
});
