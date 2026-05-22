/**
 * BiometricScreen — Demo: Face ID / Touch ID / Fingerprint authentication
 *
 * OWASP MASVS: M4 — Insufficient Authentication
 *
 * Library to install for production:
 *   npm install react-native-biometrics
 *   cd ios && pod install
 */
import React, { useState } from 'react';
import {
  View, Text, TouchableOpacity, ScrollView, StyleSheet, Platform,
} from 'react-native';

// --- Simulated Biometrics (real app uses react-native-biometrics) -----------
const BiometryType = {
  TouchID: 'TouchID',
  FaceID: 'FaceID',
  Biometrics: 'Biometrics', // Android fingerprint
};

const simulatedBiometrics = {
  async isSensorAvailable() {
    // Simulators report biometrics as unavailable by default.
    // On a real device this returns the actual sensor type.
    return {
      available: true,
      biometryType: Platform.OS === 'ios' ? BiometryType.FaceID : BiometryType.Biometrics,
    };
  },
  async simplePrompt(options: { promptMessage: string }) {
    // Simulates a 1-second biometric prompt
    return new Promise<{ success: boolean; error?: string }>(resolve => {
      setTimeout(() => resolve({ success: true }), 1000);
    });
  },
  async createKeys() {
    return { publicKey: 'MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8A...(demo)' };
  },
};

type AuthState = 'idle' | 'checking' | 'success' | 'failed';

function CodeBlock({ code }: { code: string }) {
  return (
    <View style={styles.codeBlock}>
      <Text style={styles.codeText}>{code}</Text>
    </View>
  );
}

export default function BiometricScreen() {
  const [authState, setAuthState] = useState<AuthState>('idle');
  const [sensorType, setSensorType] = useState<string | null>(null);
  const [publicKey, setPublicKey] = useState<string | null>(null);

  const checkSensor = async () => {
    const { available, biometryType } = await simulatedBiometrics.isSensorAvailable();
    setSensorType(available ? biometryType : 'Not available');
  };

  const authenticate = async () => {
    setAuthState('checking');
    try {
      const result = await simulatedBiometrics.simplePrompt({
        promptMessage: 'Confirm your identity',
      });
      setAuthState(result.success ? 'success' : 'failed');
    } catch {
      setAuthState('failed');
    }
  };

  const generateKeyPair = async () => {
    const { publicKey: pk } = await simulatedBiometrics.createKeys();
    setPublicKey(pk);
  };

  const reset = () => {
    setAuthState('idle');
    setSensorType(null);
    setPublicKey(null);
  };

  const stateConfig: Record<AuthState, { icon: string; label: string; color: string }> = {
    idle: { icon: '👆', label: 'Tap below to authenticate', color: '#6B7280' },
    checking: { icon: '⏳', label: 'Verifying biometric...', color: '#D97706' },
    success: { icon: '✅', label: 'Authentication successful', color: '#059669' },
    failed: { icon: '❌', label: 'Authentication failed', color: '#DC2626' },
  };

  const current = stateConfig[authState];

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Concept */}
      <View style={styles.conceptCard}>
        <Text style={styles.conceptTitle}>👆 Biometric Authentication</Text>
        <Text style={styles.conceptText}>
          Biometric auth lets users prove identity using Face ID, Touch ID, or fingerprint
          — without a password. Credentials never leave the device Secure Enclave.{'\n\n'}
          Two patterns:{'\n'}
          <Text style={styles.bold}>1. Simple prompt</Text> — authenticate before showing sensitive data{'\n'}
          <Text style={styles.bold}>2. Cryptographic signing</Text> — generate a key pair and sign a
          challenge, so the server can verify without storing a password
        </Text>
        <View style={styles.owaspBadge}>
          <Text style={styles.owaspText}>OWASP MASVS — M4: Insufficient Authentication</Text>
        </View>
      </View>

      {/* Sensor check */}
      <Text style={styles.sectionTitle}>Step 1 — Check sensor availability</Text>
      <TouchableOpacity testID="check-sensor-btn" style={styles.outlineBtn} onPress={checkSensor}>
        <Text style={styles.outlineBtnText}>Check Biometric Sensor</Text>
      </TouchableOpacity>
      {sensorType && (
        <View testID="sensor-result" style={styles.resultBox}>
          <Text style={styles.resultLabel}>Sensor type detected:</Text>
          <Text style={styles.resultValue}>{sensorType}</Text>
        </View>
      )}
      <CodeBlock code={`import ReactNativeBiometrics from 'react-native-biometrics';\n\nconst rnBiometrics = new ReactNativeBiometrics();\n\nconst { available, biometryType } =\n  await rnBiometrics.isSensorAvailable();\n// biometryType: 'TouchID' | 'FaceID' | 'Biometrics'`} />

      {/* Simple auth */}
      <Text style={styles.sectionTitle}>Step 2 — Simple authentication prompt</Text>
      <View style={[styles.authCard, { borderColor: current.color }]}>
        <Text style={styles.authIcon}>{current.icon}</Text>
        <Text style={[styles.authLabel, { color: current.color }]}>{current.label}</Text>
      </View>
      <TouchableOpacity
        testID="authenticate-btn"
        style={[styles.btn, authState === 'checking' && styles.btnDisabled]}
        onPress={authenticate}
        disabled={authState === 'checking'}>
        <Text style={styles.btnText}>
          {authState === 'checking' ? 'Authenticating...' : 'Authenticate with Biometrics'}
        </Text>
      </TouchableOpacity>
      <CodeBlock code={`const { success } = await rnBiometrics.simplePrompt({\n  promptMessage: 'Confirm your identity',\n  cancelButtonText: 'Cancel',\n});\n\nif (success) {\n  // Show sensitive data / proceed\n}`} />

      {/* Cryptographic key pair */}
      <Text style={styles.sectionTitle}>Step 3 — Cryptographic key pair (advanced)</Text>
      <Text style={styles.bodyText}>
        Create a private key stored in Secure Enclave. Share the public key with your
        server. On each login, sign a server challenge — no password ever sent over the network.
      </Text>
      <TouchableOpacity testID="generate-keys-btn" style={styles.outlineBtn} onPress={generateKeyPair}>
        <Text style={styles.outlineBtnText}>Generate Key Pair (simulated)</Text>
      </TouchableOpacity>
      {publicKey && (
        <View testID="public-key-result" style={styles.resultBox}>
          <Text style={styles.resultLabel}>Public key (share with server):</Text>
          <Text style={styles.resultValue} numberOfLines={3}>{publicKey}</Text>
        </View>
      )}
      <CodeBlock code={`// Generate key pair — private key stays in Secure Enclave\nconst { publicKey } = await rnBiometrics.createKeys();\nawait api.registerPublicKey(userId, publicKey);\n\n// On next login — sign server challenge\nconst challenge = await api.getChallenge(userId);\nconst { signature } = await rnBiometrics.createSignature({\n  promptMessage: 'Sign in',\n  payload: challenge,\n});\nawait api.verifySignature(userId, challenge, signature);`} />

      {/* Install instructions */}
      <View style={styles.installBox}>
        <Text style={styles.installTitle}>Production setup</Text>
        <Text style={styles.installText}>
          {'npm install react-native-biometrics\ncd ios && pod install\n\n'}
          iOS: Add NSFaceIDUsageDescription to Info.plist{'\n'}
          Android: Add USE_BIOMETRIC permission to AndroidManifest.xml
        </Text>
      </View>

      <TouchableOpacity testID="reset-btn" style={styles.clearBtn} onPress={reset}>
        <Text style={styles.clearBtnText}>Reset Demo</Text>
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
  sectionTitle: { fontSize: 14, fontWeight: '700', color: '#111827', marginBottom: 10, marginTop: 16 },
  bodyText: { fontSize: 13, color: '#374151', lineHeight: 19, marginBottom: 10 },
  authCard: { borderWidth: 2, borderRadius: 14, padding: 24, alignItems: 'center', marginBottom: 12 },
  authIcon: { fontSize: 40, marginBottom: 8 },
  authLabel: { fontSize: 15, fontWeight: '600' },
  btn: { backgroundColor: '#4F46E5', borderRadius: 10, paddingVertical: 13, alignItems: 'center', marginBottom: 12 },
  btnDisabled: { backgroundColor: '#A5B4FC' },
  btnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  outlineBtn: { borderWidth: 1.5, borderColor: '#4F46E5', borderRadius: 10, paddingVertical: 11, alignItems: 'center', marginBottom: 12 },
  outlineBtnText: { color: '#4F46E5', fontWeight: '700', fontSize: 14 },
  resultBox: { backgroundColor: '#F3F4F6', borderRadius: 8, padding: 12, marginBottom: 12 },
  resultLabel: { fontSize: 11, color: '#6B7280', marginBottom: 4 },
  resultValue: { fontSize: 12, color: '#111827', fontWeight: '600', fontFamily: 'monospace' },
  codeBlock: { backgroundColor: '#1F2937', borderRadius: 8, padding: 12, marginBottom: 16 },
  codeText: { fontSize: 11, color: '#D1FAE5', fontFamily: 'monospace', lineHeight: 18 },
  installBox: { backgroundColor: '#1F2937', borderRadius: 12, padding: 14, marginBottom: 16 },
  installTitle: { fontSize: 12, fontWeight: '700', color: '#A5B4FC', marginBottom: 6 },
  installText: { fontSize: 11, color: '#D1FAE5', fontFamily: 'monospace', lineHeight: 18 },
  clearBtn: { borderWidth: 1, borderColor: '#D1D5DB', borderRadius: 10, paddingVertical: 12, alignItems: 'center' },
  clearBtnText: { color: '#6B7280', fontWeight: '600' },
});
