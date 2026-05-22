/**
 * EncryptionScreen — Demo: AES-256 data encryption with crypto-js
 *
 * OWASP MASVS: M9 — Insecure Data Storage / M5 — Insufficient Cryptography
 *
 * Library used: crypto-js (pure JS — no native setup needed)
 *   npm install crypto-js
 *   npm install --save-dev @types/crypto-js
 */
import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet,
} from 'react-native';
import CryptoJS from 'crypto-js';

function CodeBlock({ code }: { code: string }) {
  return (
    <View style={styles.codeBlock}>
      <Text style={styles.codeText}>{code}</Text>
    </View>
  );
}

function Tag({ label, color }: { label: string; color: string }) {
  return (
    <View style={[styles.tag, { backgroundColor: color + '20', borderColor: color }]}>
      <Text style={[styles.tagText, { color }]}>{label}</Text>
    </View>
  );
}

export default function EncryptionScreen() {
  const [plaintext, setPlaintext] = useState('');
  const [secretKey, setSecretKey] = useState('my-secret-key-32');
  const [encrypted, setEncrypted] = useState('');
  const [decrypted, setDecrypted] = useState('');
  const [hashInput, setHashInput] = useState('');
  const [hashOutput, setHashOutput] = useState('');

  const encrypt = () => {
    if (!plaintext.trim()) return;
    const cipher = CryptoJS.AES.encrypt(plaintext.trim(), secretKey).toString();
    setEncrypted(cipher);
    setDecrypted('');
  };

  const decrypt = () => {
    if (!encrypted) return;
    try {
      const bytes = CryptoJS.AES.decrypt(encrypted, secretKey);
      setDecrypted(bytes.toString(CryptoJS.enc.Utf8));
    } catch {
      setDecrypted('❌ Decryption failed — wrong key?');
    }
  };

  const hashText = () => {
    if (!hashInput.trim()) return;
    setHashOutput(CryptoJS.SHA256(hashInput.trim()).toString());
  };

  const reset = () => {
    setPlaintext('');
    setEncrypted('');
    setDecrypted('');
    setHashInput('');
    setHashOutput('');
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Concept */}
      <View style={styles.conceptCard}>
        <Text style={styles.conceptTitle}>🔒 Data Encryption</Text>
        <Text style={styles.conceptText}>
          Encryption transforms readable data into ciphertext using a key. Only holders
          of the correct key can decrypt it.{'\n\n'}
          <Text style={styles.bold}>AES-256</Text> — symmetric encryption. Same key encrypts and decrypts.
          Use for data at rest (stored files, database fields).{'\n\n'}
          <Text style={styles.bold}>SHA-256</Text> — one-way hash. Cannot be reversed. Use for
          passwords (with a salt) and data integrity checks.
        </Text>
        <View style={styles.owaspBadge}>
          <Text style={styles.owaspText}>OWASP MASVS — M5: Insufficient Cryptography</Text>
        </View>
      </View>

      {/* AES encryption demo */}
      <Text style={styles.sectionTitle}>AES-256 Encrypt / Decrypt</Text>

      <Text style={styles.fieldLabel}>Secret key (keep this in Keychain, not in code)</Text>
      <TextInput
        testID="key-input"
        style={styles.input}
        value={secretKey}
        onChangeText={setSecretKey}
        placeholder="Secret key"
        autoCapitalize="none"
      />

      <Text style={styles.fieldLabel}>Plaintext to encrypt</Text>
      <TextInput
        testID="plaintext-input"
        style={styles.input}
        value={plaintext}
        onChangeText={v => { setPlaintext(v); setEncrypted(''); setDecrypted(''); }}
        placeholder="e.g. auth_token=abc123&userId=42"
        multiline
      />

      <View style={styles.btnRow}>
        <TouchableOpacity testID="encrypt-btn" style={[styles.btn, { flex: 1 }]} onPress={encrypt}>
          <Text style={styles.btnText}>🔒 Encrypt</Text>
        </TouchableOpacity>
        <TouchableOpacity
          testID="decrypt-btn"
          style={[styles.btn, styles.btnOutline, { flex: 1 }]}
          onPress={decrypt}
          disabled={!encrypted}>
          <Text style={[styles.btnText, { color: '#4F46E5' }]}>🔓 Decrypt</Text>
        </TouchableOpacity>
      </View>

      {encrypted !== '' && (
        <View style={styles.resultSection}>
          <View style={styles.resultHeader}>
            <Text style={styles.resultTitle}>Encrypted ciphertext</Text>
            <Tag label="AES-256-CBC" color="#D97706" />
          </View>
          <Text testID="encrypted-result" style={styles.cipherText} selectable>
            {encrypted}
          </Text>
        </View>
      )}

      {decrypted !== '' && (
        <View style={[styles.resultSection, { borderColor: '#059669' }]}>
          <View style={styles.resultHeader}>
            <Text style={styles.resultTitle}>Decrypted plaintext</Text>
            <Tag label="Decrypted" color="#059669" />
          </View>
          <Text testID="decrypted-result" style={[styles.cipherText, { color: '#065F46' }]}>
            {decrypted}
          </Text>
        </View>
      )}

      <CodeBlock code={`import CryptoJS from 'crypto-js';\n\n// Get key from Keychain — never hardcode it\nconst key = await Keychain.getGenericPassword();\n\n// Encrypt before storing\nconst cipher = CryptoJS.AES.encrypt(\n  sensitiveData,\n  key.password\n).toString();\nawait AsyncStorage.setItem('data', cipher);\n\n// Decrypt when reading\nconst stored = await AsyncStorage.getItem('data');\nconst bytes = CryptoJS.AES.decrypt(stored, key.password);\nconst plain = bytes.toString(CryptoJS.enc.Utf8);`} />

      {/* SHA-256 hash demo */}
      <Text style={styles.sectionTitle}>SHA-256 Hashing (one-way)</Text>
      <Text style={styles.bodyText}>
        Use hashing to verify integrity — never to store passwords alone.
        Always add a unique salt per user before hashing passwords.
      </Text>
      <TextInput
        testID="hash-input"
        style={styles.input}
        value={hashInput}
        onChangeText={v => { setHashInput(v); setHashOutput(''); }}
        placeholder="Text to hash"
        autoCapitalize="none"
      />
      <TouchableOpacity testID="hash-btn" style={styles.btn} onPress={hashText}>
        <Text style={styles.btnText}>Generate SHA-256 Hash</Text>
      </TouchableOpacity>
      {hashOutput !== '' && (
        <View style={[styles.resultSection, { borderColor: '#7C3AED' }]}>
          <View style={styles.resultHeader}>
            <Text style={styles.resultTitle}>SHA-256 hash</Text>
            <Tag label="One-way" color="#7C3AED" />
          </View>
          <Text testID="hash-result" style={[styles.cipherText, { color: '#4C1D95' }]} selectable>
            {hashOutput}
          </Text>
        </View>
      )}

      <CodeBlock code={`// Hash a password with salt\nconst salt = CryptoJS.lib.WordArray.random(128 / 8);\nconst hash = CryptoJS.PBKDF2(password, salt, {\n  keySize: 256 / 32,\n  iterations: 1000,\n}).toString();\n\n// Store: hash + ':' + salt.toString()\n// Verify: regenerate hash with stored salt, compare`} />

      {/* What not to do */}
      <View style={styles.dontBox}>
        <Text style={styles.dontTitle}>Never do this</Text>
        {[
          'Hardcode encryption keys in source code',
          'Use MD5 or SHA-1 — they are broken for security',
          'Encrypt with ECB mode — patterns are visible in ciphertext',
          'Store the key next to the encrypted data',
          'Use a constant IV (initialization vector) — it must be random',
        ].map((item, i) => (
          <Text key={i} style={styles.dontItem}>{'❌  '}{item}</Text>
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
  bodyText: { fontSize: 13, color: '#374151', lineHeight: 19, marginBottom: 10 },
  fieldLabel: { fontSize: 12, fontWeight: '600', color: '#374151', marginBottom: 6 },
  input: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#D1D5DB', borderRadius: 10, padding: 12, fontSize: 13, marginBottom: 10 },
  btnRow: { flexDirection: 'row', gap: 10, marginBottom: 14 },
  btn: { backgroundColor: '#4F46E5', borderRadius: 10, paddingVertical: 12, alignItems: 'center', marginBottom: 12 },
  btnOutline: { backgroundColor: '#fff', borderWidth: 1.5, borderColor: '#4F46E5' },
  btnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  resultSection: { borderWidth: 1.5, borderColor: '#D97706', borderRadius: 12, padding: 14, marginBottom: 14 },
  resultHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  resultTitle: { fontSize: 12, fontWeight: '700', color: '#374151' },
  tag: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 20, borderWidth: 1 },
  tagText: { fontSize: 10, fontWeight: '700' },
  cipherText: { fontSize: 11, color: '#92400E', fontFamily: 'monospace', lineHeight: 18 },
  codeBlock: { backgroundColor: '#1F2937', borderRadius: 8, padding: 12, marginBottom: 16 },
  codeText: { fontSize: 11, color: '#D1FAE5', fontFamily: 'monospace', lineHeight: 18 },
  dontBox: { backgroundColor: '#FEF2F2', borderRadius: 12, padding: 14, borderLeftWidth: 3, borderLeftColor: '#DC2626', marginBottom: 16 },
  dontTitle: { fontSize: 13, fontWeight: '700', color: '#991B1B', marginBottom: 8 },
  dontItem: { fontSize: 12, color: '#374151', lineHeight: 22 },
  clearBtn: { borderWidth: 1, borderColor: '#D1D5DB', borderRadius: 10, paddingVertical: 12, alignItems: 'center' },
  clearBtnText: { color: '#6B7280', fontWeight: '600' },
});
