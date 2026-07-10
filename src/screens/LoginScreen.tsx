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
import { useLanguage } from '../context/LanguageContext';
import { textAlignStyle } from '../utils/rtl';

type Props = NativeStackScreenProps<RootStackParamList, 'Login'>;

export default function LoginScreen({ navigation }: Props) {
  const { t, isRTL } = useLanguage();
  const { getUser, incrementLoginCount } = useUserStorage();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async () => {
    setError('');

    if (!username.trim() || !password.trim()) {
      setError(t.common.pleaseFillAllFields);
      return;
    }
    setLoading(true);
    try {
      const user = await getUser(username.trim());
      if (!user || user.password !== password) {
        setError(t.login.errorInvalidCredentials);
        return;
      }
      const updated = await incrementLoginCount(username.trim());
      navigation.reset({ index: 0, routes: [{ name: 'Home', params: { username: updated!.username } }] });
    } catch {
      setError(t.common.somethingWentWrong);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.screen}>
      <ScrollView
        testID="login-screen"
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive">
        <View style={styles.header}>
          <Text style={[styles.title, textAlignStyle(isRTL)]}>{t.login.title}</Text>
          <Text style={[styles.subtitle, textAlignStyle(isRTL)]}>{t.login.subtitle}</Text>
        </View>

        <View style={styles.form}>
          {error ? <Text style={[styles.errorText, textAlignStyle(isRTL)]}>{error}</Text> : null}

          <Text style={[styles.label, textAlignStyle(isRTL)]}>{t.auth.usernameLabel}</Text>
          <TextInput
            testID="username-input"
            style={styles.input}
            placeholder={t.auth.usernamePlaceholder}
            placeholderTextColor="#9CA3AF"
            value={username}
            onChangeText={setUsername}
            autoCapitalize="none"
            autoCorrect={false}
          />

          <Text style={[styles.label, textAlignStyle(isRTL)]}>{t.auth.passwordLabel}</Text>
          <TextInput
            testID="password-input"
            style={styles.input}
            placeholder={t.auth.passwordPlaceholder}
            placeholderTextColor="#9CA3AF"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoComplete="off"
            textContentType="none"
          />

          <TouchableOpacity
            testID="sign-in-button"
            style={[styles.button, loading && styles.buttonDisabled]}
            onPress={handleLogin}
            disabled={loading}>
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.buttonText}>{t.login.signInButton}</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            testID="register-link"
            style={styles.linkContainer}
            onPress={() => navigation.navigate('Register')}>
            <Text style={styles.linkText}>
              {t.login.registerPrompt}{' '}
              <Text style={styles.linkBold}>{t.login.registerLink}</Text>
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F9FAFB' },
  container: { paddingHorizontal: 24, paddingTop: 80, paddingBottom: 24 },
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
});
