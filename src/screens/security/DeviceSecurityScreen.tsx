/**
 * DeviceSecurityScreen — Demo: Jailbreak/root detection, debugger, emulator checks
 *
 * OWASP MASVS: M8 — Code Tampering / M10 — Extraneous Functionality
 *
 * Library for production:
 *   npm install react-native-device-info
 *   cd ios && pod install
 */
import React, { useState } from 'react';
import {
  View, Text, TouchableOpacity, ScrollView, StyleSheet, Platform,
} from 'react-native';

// --- Simulated device checks (real app uses react-native-device-info) --------
const DeviceInfo = {
  isEmulator: async () => Platform.OS === 'ios',  // simulators are "emulators"
  isTablet: () => false,
  getSystemVersion: () => Platform.Version?.toString() ?? 'Unknown',
  getBrand: () => Platform.OS === 'ios' ? 'Apple' : 'Android',
  getModel: async () => Platform.OS === 'ios' ? 'iPhone 17 Pro (Simulator)' : 'Pixel 9',
  hasNotch: () => true,
  getApiLevel: async () => Platform.OS === 'android' ? 35 : 0,
};

// Jailbreak/root detection would use react-native-jailmonkey in production
const JailMonkey = {
  isJailBroken: () => false,          // false on simulator — true on jailbroken device
  canMockLocation: () => false,
  isOnExternalStorage: () => false,
  isDebuggedMode: () => __DEV__,      // true in dev builds
  isDevelopmentSettingsMode: async () => __DEV__,
};

interface CheckResult {
  id: string;
  label: string;
  value: string | boolean | null;
  risk: 'safe' | 'warning' | 'danger' | 'info';
  description: string;
}

function CheckRow({ check }: { check: CheckResult }) {
  const riskConfig = {
    safe: { color: '#059669', icon: '✅', bg: '#D1FAE5' },
    warning: { color: '#D97706', icon: '⚠️', bg: '#FEF3C7' },
    danger: { color: '#DC2626', icon: '🚨', bg: '#FEE2E2' },
    info: { color: '#4F46E5', icon: 'ℹ️', bg: '#EEF2FF' },
  };
  const cfg = riskConfig[check.risk];

  return (
    <View testID={`check-${check.id}`} style={[styles.checkRow, { backgroundColor: cfg.bg }]}>
      <Text style={styles.checkIcon}>{cfg.icon}</Text>
      <View style={styles.checkBody}>
        <Text style={[styles.checkLabel, { color: cfg.color }]}>{check.label}</Text>
        <Text style={styles.checkValue}>
          {typeof check.value === 'boolean' ? (check.value ? 'Yes' : 'No') : String(check.value ?? '—')}
        </Text>
        <Text style={styles.checkDesc}>{check.description}</Text>
      </View>
    </View>
  );
}

function CodeBlock({ code }: { code: string }) {
  return (
    <View style={styles.codeBlock}>
      <Text style={styles.codeText}>{code}</Text>
    </View>
  );
}

export default function DeviceSecurityScreen() {
  const [checks, setChecks] = useState<CheckResult[]>([]);
  const [running, setRunning] = useState(false);
  const [riskLevel, setRiskLevel] = useState<'safe' | 'warning' | 'danger' | null>(null);

  const runChecks = async () => {
    setRunning(true);
    setChecks([]);

    const isEmulator = await DeviceInfo.isEmulator();
    const model = await DeviceInfo.getModel();
    const apiLevel = await DeviceInfo.getApiLevel();
    const isJailbroken = JailMonkey.isJailBroken();
    const isDebug = JailMonkey.isDebuggedMode();
    const canMockLocation = JailMonkey.canMockLocation();

    const results: CheckResult[] = [
      {
        id: 'jailbroken',
        label: 'Jailbreak / Root',
        value: isJailbroken,
        risk: isJailbroken ? 'danger' : 'safe',
        description: isJailbroken
          ? 'Device is jailbroken/rooted. App sandbox is compromised. Consider blocking access.'
          : 'Device integrity intact.',
      },
      {
        id: 'emulator',
        label: 'Emulator / Simulator',
        value: isEmulator,
        risk: isEmulator ? 'warning' : 'safe',
        description: isEmulator
          ? 'Running on simulator. Block in production builds if needed.'
          : 'Running on a real device.',
      },
      {
        id: 'debug',
        label: 'Debug Mode',
        value: isDebug,
        risk: isDebug ? 'warning' : 'safe',
        description: isDebug
          ? 'App is running in debug mode. Ensure release builds disable this.'
          : 'Release build — debug mode off.',
      },
      {
        id: 'mock-location',
        label: 'Mock Location',
        value: canMockLocation,
        risk: canMockLocation ? 'warning' : 'safe',
        description: canMockLocation
          ? 'Device can spoof GPS location. Risk for location-gated features.'
          : 'No location spoofing detected.',
      },
      {
        id: 'model',
        label: 'Device Model',
        value: model,
        risk: 'info',
        description: 'Used for device fingerprinting and anomaly detection.',
      },
      {
        id: 'os-version',
        label: 'OS Version',
        value: DeviceInfo.getSystemVersion(),
        risk: 'info',
        description: 'Check against minimum supported OS for your security policies.',
      },
      {
        id: 'api-level',
        label: 'Android API Level',
        value: Platform.OS === 'android' ? apiLevel : 'N/A (iOS)',
        risk: 'info',
        description: 'API < 28 lacks modern cryptography APIs and security patches.',
      },
    ];

    const dangerCount = results.filter(r => r.risk === 'danger').length;
    const warningCount = results.filter(r => r.risk === 'warning').length;
    setRiskLevel(dangerCount > 0 ? 'danger' : warningCount > 0 ? 'warning' : 'safe');
    setChecks(results);
    setRunning(false);
  };

  const riskBannerConfig = {
    safe: { bg: '#D1FAE5', color: '#059669', label: '✅ Device appears secure', icon: '🛡️' },
    warning: { bg: '#FEF3C7', color: '#D97706', label: '⚠️ Some risks detected', icon: '⚠️' },
    danger: { bg: '#FEE2E2', color: '#DC2626', label: '🚨 High risk — consider blocking access', icon: '🚨' },
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Concept */}
      <View style={styles.conceptCard}>
        <Text style={styles.conceptTitle}>📱 Device Security Checks</Text>
        <Text style={styles.conceptText}>
          A compromised device weakens all other security measures. If a device is
          jailbroken or rooted, the app sandbox is bypassed — an attacker can read
          memory, extract keys, and intercept traffic even with SSL pinning.{'\n\n'}
          Use these checks at app startup and block or warn users on high-risk devices.
        </Text>
        <View style={styles.owaspBadge}>
          <Text style={styles.owaspText}>OWASP MASVS — M8: Code Tampering</Text>
        </View>
      </View>

      {/* Run button */}
      <TouchableOpacity
        testID="run-checks-btn"
        style={[styles.btn, running && styles.btnDisabled]}
        onPress={runChecks}
        disabled={running}>
        <Text style={styles.btnText}>
          {running ? '⏳ Running checks...' : '🔍 Run Security Checks'}
        </Text>
      </TouchableOpacity>

      {/* Risk banner */}
      {riskLevel && (
        <View testID="risk-banner" style={[styles.riskBanner, { backgroundColor: riskBannerConfig[riskLevel].bg }]}>
          <Text style={[styles.riskLabel, { color: riskBannerConfig[riskLevel].color }]}>
            {riskBannerConfig[riskLevel].label}
          </Text>
        </View>
      )}

      {/* Check results */}
      {checks.map(check => <CheckRow key={check.id} check={check} />)}

      {/* Code example */}
      {checks.length > 0 && (
        <>
          <Text style={styles.sectionTitle}>Production implementation</Text>
          <CodeBlock code={`import DeviceInfo from 'react-native-device-info';\nimport JailMonkey from 'react-native-jailmonkey';\n\nasync function checkDeviceSecurity() {\n  const isJailbroken = JailMonkey.isJailBroken();\n  const isEmulator = await DeviceInfo.isEmulator();\n  const isDebug = JailMonkey.isDebuggedMode();\n\n  if (isJailbroken) {\n    // Block access or show permanent warning\n    navigation.replace('DeviceCompromised');\n    return;\n  }\n\n  if (isEmulator && !__DEV__) {\n    // Block production app on emulators\n    navigation.replace('EmulatorBlocked');\n    return;\n  }\n}`} />

          {/* Response strategies */}
          <View style={styles.strategyBox}>
            <Text style={styles.strategyTitle}>Response strategies by risk</Text>
            {[
              { risk: '🚨 Jailbreak / Root', action: 'Block login. Show permanent warning. Log security event to server.' },
              { risk: '⚠️ Debug mode in production', action: 'Block release build from running in debug mode.' },
              { risk: '⚠️ Emulator in production', action: 'Block or flag — real users do not use emulators.' },
              { risk: 'ℹ️ Old OS version', action: 'Show upgrade prompt. Consider blocking API < 26 (Android).' },
              { risk: '⚠️ Mock location', action: 'Disable location-gated features. Log for fraud analysis.' },
            ].map(s => (
              <View key={s.risk} style={styles.strategyRow}>
                <Text style={styles.strategyRisk}>{s.risk}</Text>
                <Text style={styles.strategyAction}>{s.action}</Text>
              </View>
            ))}
          </View>
        </>
      )}

      {/* Install */}
      <View style={styles.installBox}>
        <Text style={styles.installTitle}>Production setup</Text>
        <Text style={styles.installText}>
          {'npm install react-native-device-info react-native-jailmonkey\ncd ios && pod install'}
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F9FAFB' },
  content: { padding: 16, paddingBottom: 40 },
  conceptCard: { backgroundColor: '#EEF2FF', borderRadius: 14, padding: 16, marginBottom: 20, borderLeftWidth: 4, borderLeftColor: '#4F46E5' },
  conceptTitle: { fontSize: 17, fontWeight: '800', color: '#1E1B4B', marginBottom: 8 },
  conceptText: { fontSize: 13, color: '#374151', lineHeight: 20 },
  owaspBadge: { marginTop: 10, backgroundColor: '#4F46E5', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 4, alignSelf: 'flex-start' },
  owaspText: { fontSize: 10, color: '#fff', fontWeight: '600' },
  sectionTitle: { fontSize: 14, fontWeight: '700', color: '#111827', marginTop: 16, marginBottom: 10 },
  btn: { backgroundColor: '#4F46E5', borderRadius: 12, paddingVertical: 14, alignItems: 'center', marginBottom: 14 },
  btnDisabled: { backgroundColor: '#A5B4FC' },
  btnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  riskBanner: { borderRadius: 10, padding: 14, marginBottom: 14, alignItems: 'center' },
  riskLabel: { fontSize: 14, fontWeight: '700' },
  checkRow: { flexDirection: 'row', borderRadius: 10, padding: 12, marginBottom: 8, alignItems: 'flex-start' },
  checkIcon: { fontSize: 18, marginRight: 10, marginTop: 2 },
  checkBody: { flex: 1 },
  checkLabel: { fontSize: 13, fontWeight: '700', marginBottom: 2 },
  checkValue: { fontSize: 12, color: '#111827', fontFamily: 'monospace', marginBottom: 2 },
  checkDesc: { fontSize: 11, color: '#374151', lineHeight: 16 },
  codeBlock: { backgroundColor: '#1F2937', borderRadius: 8, padding: 12, marginBottom: 16 },
  codeText: { fontSize: 11, color: '#D1FAE5', fontFamily: 'monospace', lineHeight: 18 },
  strategyBox: { backgroundColor: '#fff', borderRadius: 12, padding: 14, marginBottom: 16 },
  strategyTitle: { fontSize: 13, fontWeight: '700', color: '#111827', marginBottom: 10 },
  strategyRow: { paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#F3F4F6' },
  strategyRisk: { fontSize: 12, fontWeight: '700', color: '#374151', marginBottom: 2 },
  strategyAction: { fontSize: 12, color: '#6B7280', lineHeight: 17 },
  installBox: { backgroundColor: '#1F2937', borderRadius: 12, padding: 14, marginBottom: 16 },
  installTitle: { fontSize: 12, fontWeight: '700', color: '#A5B4FC', marginBottom: 6 },
  installText: { fontSize: 11, color: '#D1FAE5', fontFamily: 'monospace', lineHeight: 18 },
});
