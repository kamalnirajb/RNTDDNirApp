/**
 * SSLPinningScreen — Demo: Certificate / SSL Pinning concepts
 *
 * OWASP MASVS: M3 — Insecure Communication
 *
 * Libraries for production:
 *   react-native-ssl-pinning  →  npm install react-native-ssl-pinning
 *   or OkHttp CertificatePinner (Android) / TrustKit (iOS)
 */
import React, { useState } from 'react';
import {
  View, Text, TouchableOpacity, ScrollView, StyleSheet, ActivityIndicator,
} from 'react-native';

type RequestState = 'idle' | 'loading' | 'success' | 'blocked' | 'mitm';

function CodeBlock({ code }: { code: string }) {
  return (
    <View style={styles.codeBlock}>
      <Text style={styles.codeText}>{code}</Text>
    </View>
  );
}

function StatusBadge({ state }: { state: RequestState }) {
  const config: Record<RequestState, { label: string; color: string; bg: string }> = {
    idle: { label: 'Waiting', color: '#6B7280', bg: '#F3F4F6' },
    loading: { label: 'Sending...', color: '#D97706', bg: '#FEF3C7' },
    success: { label: 'Secure ✓', color: '#059669', bg: '#D1FAE5' },
    blocked: { label: 'Blocked ✓', color: '#059669', bg: '#D1FAE5' },
    mitm: { label: 'MITM Attack!', color: '#DC2626', bg: '#FEE2E2' },
  };
  const c = config[state];
  return (
    <View style={[styles.badge, { backgroundColor: c.bg }]}>
      <Text style={[styles.badgeText, { color: c.color }]}>{c.label}</Text>
    </View>
  );
}

export default function SSLPinningScreen() {
  const [withoutState, setWithoutState] = useState<RequestState>('idle');
  const [withState, setWithState] = useState<RequestState>('idle');
  const [showMitm, setShowMitm] = useState(false);

  const simulateWithoutPinning = async () => {
    setWithoutState('loading');
    await new Promise(r => setTimeout(r, 800));
    // Without pinning: accepts ANY valid CA-signed cert — MITM can intercept
    if (showMitm) {
      setWithoutState('mitm');
    } else {
      setWithoutState('success');
    }
  };

  const simulateWithPinning = async () => {
    setWithState('loading');
    await new Promise(r => setTimeout(r, 800));
    // With pinning: rejects cert that doesn't match the pinned hash
    if (showMitm) {
      setWithState('blocked');  // attack blocked
    } else {
      setWithState('success');
    }
  };

  const reset = () => {
    setWithoutState('idle');
    setWithState('idle');
    setShowMitm(false);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Concept */}
      <View style={styles.conceptCard}>
        <Text style={styles.conceptTitle}>📌 SSL / Certificate Pinning</Text>
        <Text style={styles.conceptText}>
          HTTPS verifies the server has a certificate signed by a trusted CA. But an
          attacker on the network can present <Text style={styles.bold}>their own CA-signed certificate</Text>
          {' '}to intercept traffic — a Man-in-the-Middle (MITM) attack.{'\n\n'}
          <Text style={styles.bold}>Certificate pinning</Text> embeds your server's specific certificate
          fingerprint (SHA-256 hash) in the app. If the presented cert doesn't match,
          the connection is rejected — even if it's CA-signed.
        </Text>
        <View style={styles.owaspBadge}>
          <Text style={styles.owaspText}>OWASP MASVS — M3: Insecure Communication</Text>
        </View>
      </View>

      {/* MITM toggle */}
      <View style={styles.mitmToggle}>
        <Text style={styles.mitmLabel}>Simulate MITM attack</Text>
        <TouchableOpacity
          testID="mitm-toggle"
          style={[styles.toggle, showMitm && styles.toggleOn]}
          onPress={() => { setShowMitm(!showMitm); setWithoutState('idle'); setWithState('idle'); }}>
          <View style={[styles.toggleThumb, showMitm && styles.toggleThumbOn]} />
        </TouchableOpacity>
        <Text style={[styles.mitmStatus, { color: showMitm ? '#DC2626' : '#059669' }]}>
          {showMitm ? '🚨 Attack active' : '✅ Network clean'}
        </Text>
      </View>

      {/* Side by side demo */}
      <View style={styles.compRow}>
        {/* Without pinning */}
        <View style={[styles.compPanel, { borderColor: '#DC2626' }]}>
          <Text style={styles.compTitle}>Without Pinning</Text>
          <Text style={styles.compSubtitle}>Accepts any CA cert</Text>
          <StatusBadge state={withoutState} />
          {withoutState === 'loading'
            ? <ActivityIndicator color="#DC2626" style={{ marginTop: 12 }} />
            : (
              <TouchableOpacity
                testID="request-without-pinning"
                style={[styles.compBtn, { backgroundColor: withoutState === 'mitm' ? '#DC2626' : '#6B7280' }]}
                onPress={simulateWithoutPinning}>
                <Text style={styles.compBtnText}>Send Request</Text>
              </TouchableOpacity>
            )}
          {withoutState === 'mitm' && (
            <Text testID="mitm-warning" style={styles.mitmWarning}>
              ⚠️ Attacker intercepted your request and can read/modify all data!
            </Text>
          )}
        </View>

        {/* With pinning */}
        <View style={[styles.compPanel, { borderColor: '#059669' }]}>
          <Text style={styles.compTitle}>With Pinning</Text>
          <Text style={styles.compSubtitle}>Pins certificate hash</Text>
          <StatusBadge state={withState} />
          {withState === 'loading'
            ? <ActivityIndicator color="#059669" style={{ marginTop: 12 }} />
            : (
              <TouchableOpacity
                testID="request-with-pinning"
                style={[styles.compBtn, { backgroundColor: '#059669' }]}
                onPress={simulateWithPinning}>
                <Text style={styles.compBtnText}>Send Request</Text>
              </TouchableOpacity>
            )}
          {withState === 'blocked' && (
            <Text testID="blocked-message" style={styles.blockedMessage}>
              ✅ Cert mismatch detected. Connection refused.
            </Text>
          )}
        </View>
      </View>

      {/* Code: react-native-ssl-pinning */}
      <Text style={styles.sectionTitle}>Implementation — react-native-ssl-pinning</Text>
      <CodeBlock code={`import { fetch } from 'react-native-ssl-pinning';\n\nconst response = await fetch(\n  'https://api.yourserver.com/endpoint',\n  {\n    method: 'GET',\n    sslPinning: {\n      certs: ['cert_sha256_hash'],\n      // Get hash: openssl s_client -connect api.yourserver.com:443 \\\n      //   | openssl x509 -pubkey -noout \\\n      //   | openssl pkey -pubin -outform der \\\n      //   | openssl dgst -sha256 -binary \\\n      //   | openssl enc -base64\n    },\n    headers: { 'Content-Type': 'application/json' },\n  }\n);`} />

      {/* Code: OkHttp (Android) */}
      <Text style={styles.sectionTitle}>Android — OkHttp CertificatePinner</Text>
      <CodeBlock code={`// android/app/src/main/java/.../MainApplication.kt\nval pinner = CertificatePinner.Builder()\n  .add(\n    "api.yourserver.com",\n    "sha256/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="\n  )\n  .build()\n\nval client = OkHttpClient.Builder()\n  .certificatePinner(pinner)\n  .build()`} />

      {/* Code: TrustKit (iOS) */}
      <Text style={styles.sectionTitle}>iOS — TrustKit / Info.plist</Text>
      <CodeBlock code={`<!-- ios/RNTDDNirApp/Info.plist -->\n<key>TSKConfiguration</key>\n<dict>\n  <key>TSKSwizzleNetworkDelegates</key><true/>\n  <key>TSKPinnedDomains</key>\n  <dict>\n    <key>api.yourserver.com</key>\n    <dict>\n      <key>TSKEnforcePinning</key><true/>\n      <key>TSKIncludeSubdomains</key><true/>\n      <key>TSKPublicKeyHashes</key>\n      <array>\n        <string>AAAA...your-sha256-hash...AAAA=</string>\n        <string>BBBB...backup-hash...BBBB=</string>\n      </array>\n    </dict>\n  </dict>\n</dict>`} />

      {/* Key points */}
      <View style={styles.tipsBox}>
        <Text style={styles.tipsTitle}>Important considerations</Text>
        {[
          'Always pin TWO certificates — current + backup — so you can rotate without an app update',
          'Certificate pinning breaks Proxyman / Charles debugger during development — disable it in debug builds',
          'Public key pinning is more stable than full cert pinning — certs expire, keys change less often',
          'Test certificate expiry handling — a failed pin on a dead cert locks out users',
        ].map((tip, i) => (
          <Text key={i} style={styles.tip}>{'• '}{tip}</Text>
        ))}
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
  sectionTitle: { fontSize: 14, fontWeight: '700', color: '#111827', marginTop: 16, marginBottom: 10 },
  mitmToggle: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#fff', borderRadius: 12, padding: 14, marginBottom: 16 },
  mitmLabel: { fontSize: 13, fontWeight: '600', color: '#374151', flex: 1 },
  toggle: { width: 44, height: 24, borderRadius: 12, backgroundColor: '#D1D5DB', justifyContent: 'center', paddingHorizontal: 2 },
  toggleOn: { backgroundColor: '#DC2626' },
  toggleThumb: { width: 20, height: 20, borderRadius: 10, backgroundColor: '#fff', shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 2, elevation: 2 },
  toggleThumbOn: { alignSelf: 'flex-end' },
  mitmStatus: { fontSize: 12, fontWeight: '600' },
  compRow: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  compPanel: { flex: 1, borderWidth: 1.5, borderRadius: 12, padding: 12 },
  compTitle: { fontSize: 13, fontWeight: '700', color: '#111827', marginBottom: 2 },
  compSubtitle: { fontSize: 11, color: '#6B7280', marginBottom: 10 },
  badge: { borderRadius: 6, paddingHorizontal: 8, paddingVertical: 4, alignSelf: 'flex-start', marginBottom: 10 },
  badgeText: { fontSize: 11, fontWeight: '700' },
  compBtn: { borderRadius: 8, paddingVertical: 9, alignItems: 'center', marginTop: 8 },
  compBtnText: { color: '#fff', fontWeight: '700', fontSize: 12 },
  mitmWarning: { fontSize: 11, color: '#DC2626', marginTop: 8, lineHeight: 16 },
  blockedMessage: { fontSize: 11, color: '#059669', marginTop: 8, lineHeight: 16 },
  codeBlock: { backgroundColor: '#1F2937', borderRadius: 8, padding: 12, marginBottom: 16 },
  codeText: { fontSize: 10, color: '#D1FAE5', fontFamily: 'monospace', lineHeight: 17 },
  tipsBox: { backgroundColor: '#FEF3C7', borderRadius: 12, padding: 14, borderLeftWidth: 3, borderLeftColor: '#D97706', marginBottom: 16 },
  tipsTitle: { fontSize: 13, fontWeight: '700', color: '#92400E', marginBottom: 8 },
  tip: { fontSize: 12, color: '#374151', lineHeight: 20, marginBottom: 4 },
  clearBtn: { borderWidth: 1, borderColor: '#D1D5DB', borderRadius: 10, paddingVertical: 12, alignItems: 'center' },
  clearBtnText: { color: '#6B7280', fontWeight: '600' },
});
