/**
 * SecureStorageScreen — Demo: AsyncStorage (insecure) vs Keychain (secure)
 *
 * OWASP MASVS: M9 — Insecure Data Storage
 *
 * Library to install for production:
 *   npm install react-native-keychain
 *   cd ios && pod install
 */
import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, ScrollView,
  StyleSheet, Alert,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const ASYNC_KEY = 'demo_secret_token';

// --- Simulated Keychain (real app uses react-native-keychain) --------------
const simulatedKeychain: Record<string, string> = {};
const Keychain = {
  async setGenericPassword(service: string, value: string) {
    simulatedKeychain[service] = btoa(value + ':encrypted-by-os-secure-enclave');
  },
  async getGenericPassword(service: string) {
    const raw = simulatedKeychain[service];
    if (!raw) return null;
    return { password: atob(raw).replace(':encrypted-by-os-secure-enclave', '') };
  },
  async resetGenericPassword(service: string) {
    delete simulatedKeychain[service];
  },
};

function CodeBlock({ code }: { code: string }) {
  return (
    <View style={styles.codeBlock}>
      <Text style={styles.codeText}>{code}</Text>
    </View>
  );
}

function SectionHeader({ label, color = '#4F46E5' }: { label: string; color?: string }) {
  return (
    <View style={[styles.sectionHeader, { backgroundColor: color }]}>
      <Text style={styles.sectionHeaderText}>{label}</Text>
    </View>
  );
}

export default function SecureStorageScreen() {
  const [secret, setSecret] = useState('');
  const [asyncResult, setAsyncResult] = useState<string | null>(null);
  const [keychainResult, setKeychainResult] = useState<string | null>(null);

  const saveToAsyncStorage = async () => {
    if (!secret.trim()) { Alert.alert('Enter a secret first'); return; }
    await AsyncStorage.setItem(ASYNC_KEY, secret.trim());
    const stored = await AsyncStorage.getItem(ASYNC_KEY);
    setAsyncResult(stored);  // plain text — anyone with device access can read this
  };

  const saveToKeychain = async () => {
    if (!secret.trim()) { Alert.alert('Enter a secret first'); return; }
    await Keychain.setGenericPassword('demo_service', secret.trim());
    const stored = await Keychain.getGenericPassword('demo_service');
    setKeychainResult(stored?.password ?? null);
  };

  const clearAll = async () => {
    await AsyncStorage.removeItem(ASYNC_KEY);
    await Keychain.resetGenericPassword('demo_service');
    setAsyncResult(null);
    setKeychainResult(null);
    setSecret('');
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Concept */}
      <View style={styles.conceptCard}>
        <Text style={styles.conceptTitle}>🔐 Secure Storage</Text>
        <Text style={styles.conceptText}>
          <Text style={styles.bold}>AsyncStorage</Text> stores data as plain text on the device
          filesystem. Any process with access to the app sandbox can read it — including
          malware on rooted devices.{'\n\n'}
          <Text style={styles.bold}>Keychain (iOS) / Keystore (Android)</Text> encrypts data
          using the device Secure Enclave. Decryption requires the correct app signature and
          optionally biometric confirmation.
        </Text>
        <View style={styles.owaspBadge}>
          <Text style={styles.owaspText}>OWASP MASVS — M9: Insecure Data Storage</Text>
        </View>
      </View>

      {/* Interactive demo */}
      <Text style={styles.demoTitle}>Live Demo</Text>
      <TextInput
        testID="secret-input"
        style={styles.input}
        placeholder="Enter a secret (e.g. API token, password)"
        value={secret}
        onChangeText={setSecret}
        secureTextEntry
      />

      {/* AsyncStorage side */}
      <SectionHeader label="❌  AsyncStorage — INSECURE" color="#DC2626" />
      <View style={styles.panel}>
        <TouchableOpacity testID="save-async-btn" style={[styles.btn, styles.btnDanger]} onPress={saveToAsyncStorage}>
          <Text style={styles.btnText}>Save to AsyncStorage</Text>
        </TouchableOpacity>
        {asyncResult !== null && (
          <View style={styles.resultBox}>
            <Text style={styles.resultLabel}>Stored as plain text (anyone can read):</Text>
            <Text testID="async-result" style={[styles.resultValue, { color: '#DC2626' }]}>
              {asyncResult}
            </Text>
          </View>
        )}
        <CodeBlock code={`// ❌ Bad — stores plain text\nawait AsyncStorage.setItem('token', userToken);\n\n// Anyone with adb backup or a file manager\n// on a rooted device can read this file.`} />
      </View>

      {/* Keychain side */}
      <SectionHeader label="✅  Keychain / Keystore — SECURE" color="#059669" />
      <View style={styles.panel}>
        <TouchableOpacity testID="save-keychain-btn" style={[styles.btn, styles.btnSuccess]} onPress={saveToKeychain}>
          <Text style={styles.btnText}>Save to Keychain (simulated)</Text>
        </TouchableOpacity>
        {keychainResult !== null && (
          <View style={styles.resultBox}>
            <Text style={styles.resultLabel}>Retrieved correctly after OS decryption:</Text>
            <Text testID="keychain-result" style={[styles.resultValue, { color: '#059669' }]}>
              {keychainResult}
            </Text>
          </View>
        )}
        <CodeBlock code={`// ✅ Good — react-native-keychain\nimport * as Keychain from 'react-native-keychain';\n\n// Save\nawait Keychain.setGenericPassword(\n  'my_service',\n  userToken\n);\n\n// Read back\nconst creds = await Keychain.getGenericPassword();\nconsole.log(creds?.password); // decrypted by OS`} />
      </View>

      {/* What to store where */}
      <View style={styles.table}>
        <Text style={styles.tableTitle}>What to store where</Text>
        {[
          ['Auth tokens / API keys', '✅ Keychain'],
          ['Passwords', '✅ Keychain'],
          ['User preferences', '✅ AsyncStorage'],
          ['Theme / language', '✅ AsyncStorage'],
          ['Private keys / certificates', '✅ Keychain'],
          ['Cached API responses', '✅ AsyncStorage'],
        ].map(([item, storage]) => (
          <View key={item} style={styles.tableRow}>
            <Text style={styles.tableItem}>{item}</Text>
            <Text style={[styles.tableStorage, { color: storage.includes('Keychain') ? '#059669' : '#4F46E5' }]}>
              {storage}
            </Text>
          </View>
        ))}
      </View>

      <TouchableOpacity testID="clear-btn" style={styles.clearBtn} onPress={clearAll}>
        <Text style={styles.clearBtnText}>Clear All Demo Data</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F9FAFB' },
  content: { padding: 16, paddingBottom: 40 },
  conceptCard: { backgroundColor: '#EEF2FF', borderRadius: 14, padding: 16, marginBottom: 20, borderLeftWidth: 4, borderLeftColor: '#4F46E5' },
  conceptTitle: { fontSize: 17, fontWeight: '800', color: '#1E1B4B', marginBottom: 8 },
  conceptText: { fontSize: 13, color: '#374151', lineHeight: 20 },
  bold: { fontWeight: '700' },
  owaspBadge: { marginTop: 10, backgroundColor: '#4F46E5', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 4, alignSelf: 'flex-start' },
  owaspText: { fontSize: 10, color: '#fff', fontWeight: '600' },
  demoTitle: { fontSize: 16, fontWeight: '700', color: '#111827', marginBottom: 10 },
  input: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#D1D5DB', borderRadius: 10, padding: 12, fontSize: 14, marginBottom: 14 },
  sectionHeader: { borderRadius: 8, paddingHorizontal: 12, paddingVertical: 7, marginBottom: 10 },
  sectionHeaderText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  panel: { backgroundColor: '#fff', borderRadius: 12, padding: 14, marginBottom: 16, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 6, elevation: 1 },
  btn: { borderRadius: 10, paddingVertical: 12, alignItems: 'center', marginBottom: 12 },
  btnDanger: { backgroundColor: '#DC2626' },
  btnSuccess: { backgroundColor: '#059669' },
  btnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  resultBox: { backgroundColor: '#F9FAFB', borderRadius: 8, padding: 10, marginBottom: 12 },
  resultLabel: { fontSize: 11, color: '#6B7280', marginBottom: 4 },
  resultValue: { fontSize: 13, fontWeight: '600', fontFamily: 'monospace' },
  codeBlock: { backgroundColor: '#1F2937', borderRadius: 8, padding: 12 },
  codeText: { fontSize: 11, color: '#D1FAE5', fontFamily: 'monospace', lineHeight: 18 },
  table: { backgroundColor: '#fff', borderRadius: 12, padding: 14, marginBottom: 16 },
  tableTitle: { fontSize: 13, fontWeight: '700', color: '#111827', marginBottom: 10 },
  tableRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: '#F3F4F6' },
  tableItem: { fontSize: 12, color: '#374151', flex: 1 },
  tableStorage: { fontSize: 12, fontWeight: '600' },
  clearBtn: { borderWidth: 1, borderColor: '#D1D5DB', borderRadius: 10, paddingVertical: 12, alignItems: 'center' },
  clearBtnText: { color: '#6B7280', fontWeight: '600' },
});
