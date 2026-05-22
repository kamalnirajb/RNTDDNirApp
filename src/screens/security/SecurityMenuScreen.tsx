import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../navigation/AppNavigator';

type Props = NativeStackScreenProps<RootStackParamList, 'SecurityMenu'>;

interface SecurityTopic {
  id: string;
  icon: string;
  title: string;
  subtitle: string;
  level: 'Essential' | 'Important' | 'Advanced';
  route: keyof RootStackParamList;
  levelColor: string;
}

const TOPICS: SecurityTopic[] = [
  {
    id: 'secure-storage',
    icon: '🔐',
    title: 'Secure Storage',
    subtitle: 'Keychain vs AsyncStorage — why plain storage leaks secrets',
    level: 'Essential',
    route: 'SecureStorageDemo',
    levelColor: '#DC2626',
  },
  {
    id: 'biometric',
    icon: '👆',
    title: 'Biometric Authentication',
    subtitle: 'Face ID / Touch ID / Fingerprint — local device auth',
    level: 'Essential',
    route: 'BiometricDemo',
    levelColor: '#DC2626',
  },
  {
    id: 'input-sanitization',
    icon: '🧹',
    title: 'Input Validation & Sanitization',
    subtitle: 'Prevent injection attacks and XSS from user input',
    level: 'Essential',
    route: 'InputSanitizationDemo',
    levelColor: '#DC2626',
  },
  {
    id: 'encryption',
    icon: '🔒',
    title: 'Data Encryption',
    subtitle: 'AES-256 encrypt sensitive data before storing or sending',
    level: 'Important',
    route: 'EncryptionDemo',
    levelColor: '#D97706',
  },
  {
    id: 'ssl-pinning',
    icon: '📌',
    title: 'SSL / Certificate Pinning',
    subtitle: 'Prevent MITM attacks by pinning your server certificate',
    level: 'Important',
    route: 'SSLPinningDemo',
    levelColor: '#D97706',
  },
  {
    id: 'device-security',
    icon: '📱',
    title: 'Device Security Checks',
    subtitle: 'Detect jailbreak, root, emulator, and debug mode',
    level: 'Advanced',
    route: 'DeviceSecurityDemo',
    levelColor: '#059669',
  },
];

export default function SecurityMenuScreen({ navigation }: Props) {
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Security Training</Text>
        <Text style={styles.headerSubtitle}>
          Interactive demos for React Native security tools.{'\n'}
          Each topic maps to an OWASP Mobile Top 10 risk.
        </Text>
      </View>

      <View style={styles.legend}>
        {[
          { label: 'Essential', color: '#DC2626' },
          { label: 'Important', color: '#D97706' },
          { label: 'Advanced', color: '#059669' },
        ].map(item => (
          <View key={item.label} style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: item.color }]} />
            <Text style={styles.legendLabel}>{item.label}</Text>
          </View>
        ))}
      </View>

      {TOPICS.map(topic => (
        <TouchableOpacity
          key={topic.id}
          testID={`security-topic-${topic.id}`}
          style={styles.card}
          onPress={() => navigation.navigate(topic.route as any)}
          activeOpacity={0.75}>
          <View style={styles.cardLeft}>
            <Text style={styles.icon}>{topic.icon}</Text>
          </View>
          <View style={styles.cardBody}>
            <View style={styles.cardTitleRow}>
              <Text style={styles.cardTitle}>{topic.title}</Text>
              <View style={[styles.badge, { backgroundColor: topic.levelColor + '20', borderColor: topic.levelColor }]}>
                <Text style={[styles.badgeText, { color: topic.levelColor }]}>{topic.level}</Text>
              </View>
            </View>
            <Text style={styles.cardSubtitle}>{topic.subtitle}</Text>
          </View>
          <Text style={styles.chevron}>›</Text>
        </TouchableOpacity>
      ))}

      <View style={styles.owaspNote}>
        <Text style={styles.owaspTitle}>OWASP Mobile Top 10</Text>
        <Text style={styles.owaspText}>
          All topics in this section address risks from the OWASP Mobile Application
          Security standard (MASVS). See the devdocs for the full security checklist.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F9FAFB' },
  content: { padding: 16, paddingBottom: 40 },
  header: {
    backgroundColor: '#1E1B4B',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
  },
  headerTitle: { fontSize: 22, fontWeight: '800', color: '#fff', marginBottom: 6 },
  headerSubtitle: { fontSize: 13, color: 'rgba(255,255,255,0.7)', lineHeight: 20 },
  legend: { flexDirection: 'row', gap: 16, marginBottom: 16, paddingHorizontal: 4 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendLabel: { fontSize: 12, color: '#6B7280', fontWeight: '500' },
  card: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 16,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  cardLeft: { width: 44, height: 44, borderRadius: 12, backgroundColor: '#F3F4F6', justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  icon: { fontSize: 22 },
  cardBody: { flex: 1 },
  cardTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4, flexWrap: 'wrap' },
  cardTitle: { fontSize: 15, fontWeight: '700', color: '#111827' },
  badge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 20, borderWidth: 1 },
  badgeText: { fontSize: 10, fontWeight: '700' },
  cardSubtitle: { fontSize: 12, color: '#6B7280', lineHeight: 17 },
  chevron: { fontSize: 22, color: '#9CA3AF', marginLeft: 8 },
  owaspNote: {
    marginTop: 16,
    backgroundColor: '#EEF2FF',
    borderRadius: 12,
    padding: 16,
    borderLeftWidth: 4,
    borderLeftColor: '#4F46E5',
  },
  owaspTitle: { fontSize: 13, fontWeight: '700', color: '#4F46E5', marginBottom: 4 },
  owaspText: { fontSize: 12, color: '#374151', lineHeight: 18 },
});
