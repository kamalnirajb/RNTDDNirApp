import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  Image,
  Modal,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  ScrollView,
  RefreshControl,
} from 'react-native';
import { fetchAnnouncement, type AnnouncementResponse } from '../api/announcementApi';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/AppNavigator';
import { useUserStorage, type User } from '../storage/userStorage';
import { useLanguage } from '../context/LanguageContext';
import { textAlignStyle } from '../utils/rtl';

type Props = NativeStackScreenProps<RootStackParamList, 'Home'>;

export default function HomeScreen({ route }: Props) {
  const { t, isRTL } = useLanguage();
  const { getUser } = useUserStorage();
  const { username } = route.params;
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [announcement, setAnnouncement] = useState<AnnouncementResponse | null>(null);
  const [showAnnouncement, setShowAnnouncement] = useState(false);

  const loadUser = useCallback(async () => {
    const data = await getUser(username);
    setUser(data);
  }, [username]);

  // Reload every time the screen comes into focus so profile image
  // updates made on the Profile screen are reflected immediately.
  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      loadUser().finally(() => setLoading(false));
    }, [loadUser]),
  );

  // Fetch announcement once on mount — not on every focus. Silently ignore
  // errors so a broken API never prevents the user from using the app.
  useEffect(() => {
    fetchAnnouncement()
      .then(data => {
        if (data.showAlert) {
          setAnnouncement(data);
          setShowAnnouncement(true);
        }
      })
      .catch(() => {});
  }, []);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadUser();
    setRefreshing(false);
  }, [loadUser]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator testID="home-loading" size="large" color="#4F46E5" />
      </View>
    );
  }

  if (!user) return null;

  const previousLogins = Math.max(0, user.loginCount - 1);

  return (
    <View style={styles.flex}>
      {/* Announcement modal — shown once after login when the API flag is true */}
      <Modal
        visible={showAnnouncement}
        transparent
        animationType="fade"
        statusBarTranslucent>
        {showAnnouncement && announcement ? (
          <View style={styles.modalOverlay}>
            <View style={styles.modalCard}>
              <Text style={styles.modalTitle}>Announcement</Text>
              <Text testID="announcement-message" style={styles.modalMessage}>
                {announcement.message}
              </Text>
              <TouchableOpacity
                testID="skip-btn"
                style={styles.skipBtn}
                onPress={() => setShowAnnouncement(false)}
                activeOpacity={0.8}>
                <Text style={styles.skipBtnText}>Skip</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : null}
      </Modal>

      <ScrollView
      testID="home-screen"
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#4F46E5" />}>

      <View style={styles.heroCard}>
        {user.profileImage ? (
          <Image source={{ uri: user.profileImage }} style={styles.avatarImage} />
        ) : (
          <View style={styles.avatarPlaceholder}>
            <Text style={styles.avatarText}>{user.name.charAt(0).toUpperCase()}</Text>
          </View>
        )}
        <Text style={[styles.welcomeText, textAlignStyle(isRTL)]}>{t.home.welcomeBack}</Text>
        <Text style={[styles.heroName, textAlignStyle(isRTL)]}>{user.name}</Text>
      </View>

      <View style={styles.section}>
        <Text style={[styles.sectionTitle, textAlignStyle(isRTL)]}>{t.home.sectionProfile}</Text>
        <View style={styles.card}>
          <InfoRow label={t.home.infoUsername} value={`@${user.username}`} />
          <Divider />
          <InfoRow label={t.home.infoFullName} value={user.name} />
          <Divider />
          <InfoRow label={t.home.infoEmail} value={user.email} />
          {user.country ? (
            <>
              <Divider />
              <InfoRow label={t.home.infoCountry} value={user.country} />
            </>
          ) : null}
        </View>
      </View>

      <View style={styles.section}>
        <Text style={[styles.sectionTitle, textAlignStyle(isRTL)]}>{t.home.sectionLoginActivity}</Text>
        <View style={styles.statsRow}>
          <StatCard label={t.home.statCurrentSession} value="1" color="#4F46E5" />
          <StatCard label={t.home.statPreviousLogins} value={String(previousLogins)} color="#059669" />
          <StatCard label={t.home.statTotalLogins} value={String(user.loginCount)} color="#D97706" />
        </View>
      </View>
    </ScrollView>
    </View>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  const { isRTL } = useLanguage();
  return (
    <View style={styles.infoRow}>
      <Text style={[styles.infoLabel, textAlignStyle(isRTL)]}>{label}</Text>
      <Text style={[styles.infoValue, textAlignStyle(isRTL)]}>{value}</Text>
    </View>
  );
}

function Divider() {
  return <View style={styles.divider} />;
}

function StatCard({ label, value, color }: { label: string; value: string; color: string }) {
  const { isRTL } = useLanguage();
  return (
    <View style={[styles.statCard, styles.statCardBorder, { borderTopColor: color }]}>
      <Text style={[styles.statValue, { color }]}>{value}</Text>
      <Text style={[styles.statLabel, textAlignStyle(isRTL)]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: { flex: 1, backgroundColor: '#F9FAFB' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  // ── Announcement modal ──
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalCard: {
    backgroundColor: '#fff',
    borderRadius: 18,
    padding: 28,
    width: '100%',
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 10,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 12,
  },
  modalMessage: {
    fontSize: 15,
    color: '#374151',
    lineHeight: 23,
    marginBottom: 28,
  },
  skipBtn: {
    backgroundColor: '#4F46E5',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  skipBtnText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 15,
    letterSpacing: 0.3,
  },
  heroCard: { backgroundColor: '#4F46E5', padding: 32, alignItems: 'center', paddingBottom: 48 },
  avatarImage: { width: 80, height: 80, borderRadius: 40, marginBottom: 12, borderWidth: 3, borderColor: 'rgba(255,255,255,0.5)' },
  avatarPlaceholder: { width: 80, height: 80, borderRadius: 40, backgroundColor: 'rgba(255,255,255,0.25)', justifyContent: 'center', alignItems: 'center', marginBottom: 12 },
  avatarText: { fontSize: 34, fontWeight: '700', color: '#fff' },
  welcomeText: { fontSize: 14, color: 'rgba(255,255,255,0.8)', marginBottom: 4 },
  heroName: { fontSize: 24, fontWeight: '700', color: '#fff' },
  section: { padding: 20, marginTop: -20 },
  sectionTitle: { fontSize: 13, fontWeight: '700', color: '#6B7280', textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 10 },
  card: { backgroundColor: '#fff', borderRadius: 14, overflow: 'hidden', shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 8, shadowOffset: { width: 0, height: 2 }, elevation: 2 },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16 },
  infoLabel: { fontSize: 14, color: '#6B7280', fontWeight: '500' },
  infoValue: { fontSize: 14, color: '#111827', fontWeight: '600', maxWidth: '60%', textAlign: 'right' },
  divider: { height: 1, backgroundColor: '#F3F4F6', marginHorizontal: 16 },
  statsRow: { flexDirection: 'row', gap: 10 },
  statCard: { flex: 1, backgroundColor: '#fff', borderRadius: 14, padding: 16, alignItems: 'center', shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 8, shadowOffset: { width: 0, height: 2 }, elevation: 2 },
  statCardBorder: { borderTopWidth: 3 },
  statValue: { fontSize: 28, fontWeight: '800', marginBottom: 4 },
  statLabel: { fontSize: 11, color: '#6B7280', textAlign: 'center', fontWeight: '500' },
});
