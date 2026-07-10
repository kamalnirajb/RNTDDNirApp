import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  FlatList,
} from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/AppNavigator';
import { useUserStorage, type User } from '../storage/userStorage';
import { useLanguage } from '../context/LanguageContext';
import { LANGUAGES } from '../localization/index';
import { textAlignStyle } from '../utils/rtl';

type Props = NativeStackScreenProps<RootStackParamList, 'Settings'>;

export default function SettingsScreen({ route, navigation }: Props) {
  const { username } = route.params;
  const { t, isRTL, language, setLanguage } = useLanguage();
  const { getUser } = useUserStorage();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getUser(username)
      .then(setUser)
      .finally(() => setLoading(false));
  }, [username]);

  const handleLogout = () => {
    Alert.alert(t.settings.alertLogoutTitle, t.settings.alertLogoutMessage, [
      { text: t.common.cancel, style: 'cancel' },
      {
        text: t.settings.alertLogoutConfirm,
        style: 'destructive',
        onPress: () => navigation.reset({ index: 0, routes: [{ name: 'Login' }] }),
      },
    ]);
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#4F46E5" />
      </View>
    );
  }

  return (
    <View testID="settings-screen" style={styles.container}>
      <View style={styles.profileSection}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {user?.name.charAt(0).toUpperCase() ?? '?'}
          </Text>
        </View>
        <Text style={[styles.name, textAlignStyle(isRTL)]}>{user?.name}</Text>
        <Text style={[styles.username, textAlignStyle(isRTL)]}>@{user?.username}</Text>
        <Text style={[styles.email, textAlignStyle(isRTL)]}>{user?.email}</Text>
        {user?.country ? (
          <Text style={[styles.country, textAlignStyle(isRTL)]}>{user.country}</Text>
        ) : null}
      </View>

      <View style={styles.divider} />

      <View style={styles.infoSection}>
        <View style={styles.infoRow}>
          <Text style={[styles.infoLabel, textAlignStyle(isRTL)]}>{t.settings.infoTotalLogins}</Text>
          <Text style={[styles.infoValue, textAlignStyle(isRTL)]}>{user?.loginCount ?? 0}</Text>
        </View>
      </View>

      <View style={styles.divider} />

      {/* ── Language Section ── */}
      <View style={styles.languageSection}>
        <Text style={[styles.languageSectionTitle, textAlignStyle(isRTL)]}>
          {t.settings.languageSection}
        </Text>
        <FlatList
          data={LANGUAGES}
          keyExtractor={item => item.code}
          scrollEnabled={false}
          renderItem={({ item }) => {
            const isSelected = item.code === language;
            return (
              <TouchableOpacity
                testID={`language-option-${item.code}`}
                style={styles.languageItem}
                onPress={() => setLanguage(item.code)}>
                <Text style={[styles.languageLabel, textAlignStyle(isRTL)]}>
                  {item.nativeLabel}{' '}
                  <Text style={styles.languageSub}>({item.label})</Text>
                </Text>
                {isSelected ? (
                  <Text style={styles.checkmark}>✓</Text>
                ) : null}
              </TouchableOpacity>
            );
          }}
          ItemSeparatorComponent={() => <View style={styles.divider} />}
        />
      </View>

      <View style={styles.divider} />

      <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
        <Text style={styles.logoutText}>{t.settings.logoutButton}</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F9FAFB' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  profileSection: { alignItems: 'center', paddingVertical: 36, paddingHorizontal: 24, backgroundColor: '#fff' },
  avatar: { width: 80, height: 80, borderRadius: 40, backgroundColor: '#EEF2FF', justifyContent: 'center', alignItems: 'center', marginBottom: 14 },
  avatarText: { fontSize: 36, fontWeight: '700', color: '#4F46E5' },
  name: { fontSize: 22, fontWeight: '700', color: '#111827', marginBottom: 4 },
  username: { fontSize: 14, color: '#6B7280', marginBottom: 4 },
  email: { fontSize: 14, color: '#6B7280' },
  country: { fontSize: 14, color: '#6B7280', marginTop: 2 },
  divider: { height: 1, backgroundColor: '#E5E7EB' },
  infoSection: { backgroundColor: '#fff', paddingHorizontal: 24, paddingVertical: 16 },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  infoLabel: { fontSize: 15, color: '#374151' },
  infoValue: { fontSize: 15, fontWeight: '700', color: '#4F46E5' },
  languageSection: { backgroundColor: '#fff', paddingHorizontal: 24, paddingTop: 16, paddingBottom: 4 },
  languageSectionTitle: { fontSize: 13, fontWeight: '700', color: '#6B7280', textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 10 },
  languageItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 14 },
  languageLabel: { fontSize: 15, color: '#111827', flex: 1 },
  languageSub: { color: '#6B7280', fontSize: 13 },
  checkmark: { fontSize: 18, color: '#4F46E5', fontWeight: '700' },
  logoutButton: { margin: 24, backgroundColor: '#FEF2F2', borderRadius: 12, padding: 16, alignItems: 'center', borderWidth: 1, borderColor: '#FECACA' },
  logoutText: { color: '#DC2626', fontSize: 16, fontWeight: '700' },
});
