/**
 * @module StorageSelectionScreen
 * First screen the user sees — choose a storage backend before entering the app.
 *
 * Options:
 *   1. AsyncStorage  — simple, built-in, no encryption
 *   2. MMKV          — fast, encrypted, local
 *   3. Google Drive  — cloud sync, encrypted with AES-256
 *   4. Local Database — SQLite, structured queries
 *
 * The choice is persisted to AsyncStorage (the one backend that is always
 * available) so the user only selects once.
 */
import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
} from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/AppNavigator';
import { useStorage, type StorageType } from '../storage/StorageContext';
import { useLanguage } from '../context/LanguageContext';
import { textAlignStyle } from '../utils/rtl';

type Props = NativeStackScreenProps<RootStackParamList, 'StorageSelection'>;

interface StorageOption {
  type: StorageType;
  icon: string;
  titleKey: string;
  descriptionKey: string;
  tagline: string;
}

const STORAGE_OPTIONS: StorageOption[] = [
  {
    type: 'async-storage',
    icon: '📱',
    titleKey: 'AsyncStorage',
    descriptionKey: 'Simple key-value storage built into React Native. No encryption.',
    tagline: 'Simple & Fast',
  },
  {
    type: 'mmkv',
    icon: '⚡',
    titleKey: 'MMKV',
    descriptionKey: 'High-performance storage by WeChat. ~30x faster than AsyncStorage. Supports encryption.',
    tagline: 'Fast & Encrypted',
  },
  {
    type: 'google-drive',
    icon: '☁️',
    titleKey: 'Google Drive (Encrypted)',
    descriptionKey: 'Cloud sync with AES-256 encryption. Data persists across devices.',
    tagline: 'Cloud & Encrypted',
  },
  {
    type: 'local-database',
    icon: '🗄️',
    titleKey: 'Local Database',
    descriptionKey: 'SQLite-based storage. Supports structured queries and complex data.',
    tagline: 'Structured & Queryable',
  },
];

export default function StorageSelectionScreen({ navigation }: Props) {
  const { t } = useLanguage();
  const { storageType: currentType, setStorageType, ready } = useStorage();
  const [selected, setSelected] = useState<StorageType | null>(currentType);
  const [saving, setSaving] = useState(false);

  const handleContinue = async () => {
    if (!selected) return;
    setSaving(true);
    try {
      await setStorageType(selected);
      navigation.reset({
        index: 0,
        routes: [{ name: 'Login' }],
      });
    } catch {
      Alert.alert(t.common.error, t.common.somethingWentWrong);
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScrollView
      testID="storage-selection-screen"
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled">
      <View style={styles.header}>
        <Text style={[styles.title, textAlignStyle(false)]}>Choose Storage Backend</Text>
        <Text style={[styles.subtitle, textAlignStyle(false)]}>
          Select how your data will be stored. You can change this later in Settings.
        </Text>
      </View>

      <View style={styles.optionsList}>
        {STORAGE_OPTIONS.map(option => {
          const isSelected = selected === option.type;
          const isCurrent = currentType === option.type && ready;
          return (
            <TouchableOpacity
              key={option.type}
              testID={`storage-option-${option.type}`}
              style={[
                styles.optionCard,
                isSelected && styles.optionCardSelected,
              ]}
              onPress={() => setSelected(option.type)}
              activeOpacity={0.7}>
              <View style={styles.optionHeader}>
                <Text style={styles.optionIcon}>{option.icon}</Text>
                <View style={styles.optionTitleRow}>
                  <Text style={[styles.optionTitle, isSelected && styles.optionTitleSelected]}>
                    {option.titleKey}
                  </Text>
                  {isCurrent && (
                    <View testID="current-badge" style={styles.currentBadge}>
                      <Text style={styles.currentBadgeText}>Current</Text>
                    </View>
                  )}
                </View>
              </View>
              <Text style={[styles.optionTagline, isSelected && styles.optionTaglineSelected]}>
                {option.tagline}
              </Text>
              <Text style={styles.optionDescription}>
                {option.descriptionKey}
              </Text>
              {isSelected && (
                <View testID="selected-check" style={styles.checkmark}>
                  <Text style={styles.checkmarkText}>✓</Text>
                </View>
              )}
            </TouchableOpacity>
          );
        })}
      </View>

      <TouchableOpacity
        testID="continue-button"
        style={[styles.continueButton, (!selected || saving) && styles.continueButtonDisabled]}
        onPress={handleContinue}
        disabled={!selected || saving}>
        <Text style={styles.continueButtonText}>
          {saving ? 'Setting up...' : 'Continue'}
        </Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: '#F9FAFB',
    paddingHorizontal: 24,
    paddingTop: 80,
    paddingBottom: 40,
  },
  header: {
    marginBottom: 32,
    alignItems: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 15,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 22,
  },
  optionsList: {
    gap: 14,
  },
  optionCard: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 18,
    borderWidth: 2,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  optionCardSelected: {
    borderColor: '#4F46E5',
    backgroundColor: '#EEF2FF',
  },
  optionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  optionIcon: {
    fontSize: 28,
    marginRight: 12,
  },
  optionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  optionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#111827',
  },
  optionTitleSelected: {
    color: '#4F46E5',
  },
  currentBadge: {
    marginLeft: 8,
    backgroundColor: '#D1FAE5',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  currentBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#065F46',
  },
  optionTagline: {
    fontSize: 13,
    fontWeight: '600',
    color: '#6B7280',
    marginBottom: 4,
    marginLeft: 40,
  },
  optionTaglineSelected: {
    color: '#4F46E5',
  },
  optionDescription: {
    fontSize: 13,
    color: '#9CA3AF',
    lineHeight: 18,
    marginLeft: 40,
  },
  checkmark: {
    position: 'absolute',
    top: 18,
    right: 18,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#4F46E5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkmarkText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700',
  },
  continueButton: {
    marginTop: 28,
    backgroundColor: '#4F46E5',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  continueButtonDisabled: {
    opacity: 0.5,
  },
  continueButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
});
