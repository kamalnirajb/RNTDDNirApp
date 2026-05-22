/**
 * InputSanitizationScreen — Demo: Input validation and XSS/injection prevention
 *
 * OWASP MASVS: M7 — Client Code Quality / Injection Flaws
 *
 * No extra libraries needed — all logic is pure TypeScript.
 */
import React, { useState } from 'react';
import {
  View, Text, TextInput, ScrollView, StyleSheet, TouchableOpacity,
} from 'react-native';

// ── Sanitization utilities ───────────────────────────────────────────────────

function stripHtmlTags(input: string): string {
  return input.replace(/<[^>]*>/g, '');
}

function escapeSqlCharacters(input: string): string {
  return input.replace(/['";\\]/g, char => `\\${char}`);
}

function sanitizeUsername(input: string): string {
  // Allow only letters, numbers, underscores, hyphens
  return input.replace(/[^a-zA-Z0-9_-]/g, '');
}

function sanitizeEmail(input: string): string {
  return input.toLowerCase().trim();
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function sanitizeNumeric(input: string): string {
  return input.replace(/[^0-9.]/g, '');
}

interface SanitizationResult {
  raw: string;
  sanitized: string;
  warning?: string;
}

function applyAllSanitizers(raw: string): SanitizationResult {
  const noHtml = stripHtmlTags(raw);
  const noSql = escapeSqlCharacters(noHtml);
  const trimmed = noSql.trim();
  const warning = raw !== trimmed ? 'Dangerous characters were removed or escaped.' : undefined;
  return { raw, sanitized: trimmed, warning };
}

function CodeBlock({ code }: { code: string }) {
  return (
    <View style={styles.codeBlock}>
      <Text style={styles.codeText}>{code}</Text>
    </View>
  );
}

const ATTACK_EXAMPLES = [
  { label: 'XSS script tag', value: "<script>alert('hacked')</script>" },
  { label: 'SQL injection', value: "' OR '1'='1'; DROP TABLE users;--" },
  { label: 'HTML injection', value: '<img src=x onerror="steal()">' },
  { label: 'Path traversal', value: '../../etc/passwd' },
  { label: 'Normal input', value: 'johndoe_123' },
];

export default function InputSanitizationScreen() {
  const [rawInput, setRawInput] = useState('');
  const [result, setResult] = useState<SanitizationResult | null>(null);
  const [usernameRaw, setUsernameRaw] = useState('');
  const [emailRaw, setEmailRaw] = useState('');

  const sanitize = () => {
    setResult(applyAllSanitizers(rawInput));
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Concept */}
      <View style={styles.conceptCard}>
        <Text style={styles.conceptTitle}>🧹 Input Validation & Sanitization</Text>
        <Text style={styles.conceptText}>
          Never trust user input. An attacker can enter HTML tags, SQL fragments, or
          script payloads into any text field. Sanitize on the client to reduce attack
          surface — and always validate on the server too.
        </Text>
        <View style={styles.owaspBadge}>
          <Text style={styles.owaspText}>OWASP MASVS — M7: Client Code Quality</Text>
        </View>
      </View>

      {/* Attack example loader */}
      <Text style={styles.sectionTitle}>Try an attack payload</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll}>
        {ATTACK_EXAMPLES.map(ex => (
          <TouchableOpacity
            key={ex.label}
            testID={`attack-chip-${ex.label}`}
            style={styles.chip}
            onPress={() => { setRawInput(ex.value); setResult(null); }}>
            <Text style={styles.chipText}>{ex.label}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* General sanitizer demo */}
      <Text style={styles.sectionTitle}>General sanitizer</Text>
      <TextInput
        testID="raw-input"
        style={styles.input}
        placeholder="Type or pick an attack payload above"
        value={rawInput}
        onChangeText={v => { setRawInput(v); setResult(null); }}
        multiline
      />
      <TouchableOpacity testID="sanitize-btn" style={styles.btn} onPress={sanitize}>
        <Text style={styles.btnText}>Sanitize Input</Text>
      </TouchableOpacity>

      {result && (
        <View style={styles.compareBox}>
          <View style={[styles.comparePanel, { borderColor: '#DC2626' }]}>
            <Text style={[styles.compareLabel, { color: '#DC2626' }]}>Raw (DANGEROUS)</Text>
            <Text testID="raw-result" style={styles.compareValue}>{result.raw}</Text>
          </View>
          <Text style={styles.arrow}>→</Text>
          <View style={[styles.comparePanel, { borderColor: '#059669' }]}>
            <Text style={[styles.compareLabel, { color: '#059669' }]}>Sanitized (SAFE)</Text>
            <Text testID="sanitized-result" style={styles.compareValue}>{result.sanitized}</Text>
          </View>
          {result.warning && (
            <View style={styles.warningBox}>
              <Text style={styles.warningText}>⚠️ {result.warning}</Text>
            </View>
          )}
        </View>
      )}

      <CodeBlock code={`// Strip HTML tags\nfunction stripHtml(input: string): string {\n  return input.replace(/<[^>]*>/g, '');\n}\n\n// Escape SQL special characters\nfunction escapeSql(input: string): string {\n  return input.replace(/['";\\\\]/g, c => \`\\\\\${c}\`);\n}\n\n// Allow only safe username characters\nfunction sanitizeUsername(input: string): string {\n  return input.replace(/[^a-zA-Z0-9_-]/g, '');\n}`} />

      {/* Field-specific validation */}
      <Text style={styles.sectionTitle}>Field-specific validation</Text>

      <Text style={styles.fieldLabel}>Username (letters, numbers, _ and - only)</Text>
      <View style={styles.fieldRow}>
        <TextInput
          testID="username-input"
          style={[styles.input, styles.inputFlex]}
          placeholder="Try: john@doe! or <script>"
          value={usernameRaw}
          onChangeText={setUsernameRaw}
          autoCapitalize="none"
        />
        {usernameRaw.length > 0 && (
          <View style={styles.fieldResult}>
            <Text style={styles.fieldResultLabel}>Safe:</Text>
            <Text testID="username-sanitized" style={styles.fieldResultValue}>
              {sanitizeUsername(usernameRaw)}
            </Text>
          </View>
        )}
      </View>

      <Text style={styles.fieldLabel}>Email</Text>
      <View style={styles.fieldRow}>
        <TextInput
          testID="email-input"
          style={[styles.input, styles.inputFlex]}
          placeholder="user@example.com"
          value={emailRaw}
          onChangeText={setEmailRaw}
          autoCapitalize="none"
          keyboardType="email-address"
        />
        {emailRaw.length > 0 && (
          <View style={styles.fieldResult}>
            <Text style={[styles.fieldResultLabel, { color: isValidEmail(sanitizeEmail(emailRaw)) ? '#059669' : '#DC2626' }]}>
              {isValidEmail(sanitizeEmail(emailRaw)) ? '✅ Valid' : '❌ Invalid'}
            </Text>
          </View>
        )}
      </View>

      {/* Rules */}
      <View style={styles.rulesBox}>
        <Text style={styles.rulesTitle}>Golden Rules</Text>
        {[
          'Strip HTML tags from all free-text fields',
          'Use allowlists (what IS allowed), not blocklists (what is NOT)',
          'Validate type, length, format on every field',
          'Never render raw user input as HTML (no dangerouslySetInnerHTML)',
          'Always validate again on the server — client validation can be bypassed',
          'Use parameterized queries for any database operations',
        ].map((rule, i) => (
          <Text key={i} style={styles.rule}>{'• '}{rule}</Text>
        ))}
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
  sectionTitle: { fontSize: 14, fontWeight: '700', color: '#111827', marginBottom: 10, marginTop: 16 },
  chipScroll: { marginBottom: 14 },
  chip: { backgroundColor: '#1E1B4B', borderRadius: 20, paddingHorizontal: 12, paddingVertical: 7, marginRight: 8 },
  chipText: { color: '#fff', fontSize: 11, fontWeight: '600' },
  input: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#D1D5DB', borderRadius: 10, padding: 12, fontSize: 13, marginBottom: 10 },
  inputFlex: { flex: 1, marginBottom: 0 },
  btn: { backgroundColor: '#4F46E5', borderRadius: 10, paddingVertical: 12, alignItems: 'center', marginBottom: 14 },
  btnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  compareBox: { marginBottom: 16 },
  comparePanel: { borderWidth: 1.5, borderRadius: 10, padding: 12, marginBottom: 6 },
  compareLabel: { fontSize: 11, fontWeight: '700', marginBottom: 4 },
  compareValue: { fontSize: 12, color: '#111827', fontFamily: 'monospace' },
  arrow: { textAlign: 'center', fontSize: 20, color: '#9CA3AF', marginVertical: 2 },
  warningBox: { backgroundColor: '#FEF3C7', borderRadius: 8, padding: 10 },
  warningText: { fontSize: 12, color: '#92400E' },
  codeBlock: { backgroundColor: '#1F2937', borderRadius: 8, padding: 12, marginBottom: 16 },
  codeText: { fontSize: 11, color: '#D1FAE5', fontFamily: 'monospace', lineHeight: 18 },
  fieldLabel: { fontSize: 12, fontWeight: '600', color: '#374151', marginBottom: 6, marginTop: 10 },
  fieldRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
  fieldResult: { backgroundColor: '#F3F4F6', borderRadius: 8, padding: 8, minWidth: 80 },
  fieldResultLabel: { fontSize: 11, fontWeight: '700', color: '#059669' },
  fieldResultValue: { fontSize: 11, color: '#111827', fontFamily: 'monospace' },
  rulesBox: { backgroundColor: '#F0FDF4', borderRadius: 12, padding: 14, borderLeftWidth: 3, borderLeftColor: '#059669' },
  rulesTitle: { fontSize: 13, fontWeight: '700', color: '#065F46', marginBottom: 8 },
  rule: { fontSize: 12, color: '#374151', lineHeight: 20, marginBottom: 2 },
});
