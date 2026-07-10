import React, { useState, useMemo, useCallback } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  FlatList,
  SectionList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Keyboard,
  RefreshControl,
} from 'react-native';
import { useLanguage } from '../context/LanguageContext';
import { textAlignStyle } from '../utils/rtl';
import { groupCountriesByRegion, type Section } from '../utils/groupCountriesByRegion';
import { paginateCountries, PAGE_SIZE } from '../utils/countryPagination';
import type { CountryWithRegion } from '../api/countriesApi';

type ListMode = 'flat' | 'section';

export interface CountryPickerModalProps {
  visible: boolean;
  onClose: () => void;
  onSelect: (countryName: string) => void;
  countries: CountryWithRegion[];
  loading: boolean;
  selectedCountry?: string;
}

export default function CountryPickerModal({
  visible,
  onClose,
  onSelect,
  countries,
  loading,
  selectedCountry,
}: CountryPickerModalProps) {
  const { t, isRTL } = useLanguage();
  const [mode, setMode] = useState<ListMode>('flat');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  const filtered = useMemo(() => {
    if (!search.trim()) return countries;
    const q = search.toLowerCase();
    return countries.filter(
      c => c.name.toLowerCase().includes(q) || c.code.toLowerCase().includes(q),
    );
  }, [countries, search]);

  const sections: Section[] = useMemo(
    () => groupCountriesByRegion(filtered),
    [filtered],
  );

  const paginated = useMemo(
    () => paginateCountries(filtered, page),
    [filtered, page],
  );

  const handleEndReached = useCallback(() => {
    if (paginated.hasMore) setPage(p => p + 1);
  }, [paginated.hasMore]);

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    setPage(0);
    // Simulate refresh — in a real app this would re-fetch from API
    setTimeout(() => setRefreshing(false), 500);
  }, []);

  const handleSelect = useCallback(
    (name: string) => {
      Keyboard.dismiss();
      onSelect(name);
      onClose();
    },
    [onSelect, onClose],
  );

  const toggleMode = useCallback(() => {
    setMode(m => (m === 'flat' ? 'section' : 'flat'));
    setPage(0);
  }, []);

  const handleSearchChange = useCallback((text: string) => {
    setSearch(text);
    setPage(0);
  }, []);

  const renderItem = useCallback(
    ({ item }: { item: CountryWithRegion }) => {
      const isSelected = item.name === selectedCountry;
      return (
        <TouchableOpacity
          testID={`country-item-${item.code}`}
          style={[styles.item, isSelected && styles.itemSelected]}
          onPress={() => handleSelect(item.name)}
          activeOpacity={0.7}>
          <Text
            style={[styles.itemText, isSelected && styles.itemTextSelected]}
            numberOfLines={1}>
            {item.name}
          </Text>
          {isSelected && (
            <Text
              testID={`selected-check-${item.code}`}
              style={styles.check}>
              ✓
            </Text>
          )}
        </TouchableOpacity>
      );
    },
    [selectedCountry, handleSelect],
  );

  const renderSectionHeader = useCallback(
    ({ section }: { section: Section }) => (
      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionHeaderText, textAlignStyle(isRTL)]}>
          {section.title}
        </Text>
      </View>
    ),
    [isRTL],
  );

  const keyExtractor = useCallback(
    (item: CountryWithRegion) => item.code,
    [],
  );

  const separator = useCallback(() => <View style={styles.separator} />, []);

  if (!visible) return null;

  return (
    <Modal
      testID="country-picker-modal"
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}>
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <Text
            style={[styles.title, textAlignStyle(isRTL)]}
            numberOfLines={1}>
            {t.register.countryLabel}
          </Text>
          <TouchableOpacity
            testID="country-picker-close"
            onPress={onClose}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <Text style={styles.closeBtn}>✕</Text>
          </TouchableOpacity>
        </View>

        {/* Search + Toggle */}
        <View style={styles.controls}>
          <TextInput
            testID="country-picker-search"
            style={[styles.search, textAlignStyle(isRTL)]}
            placeholder={t.register.countrySearchPlaceholder}
            placeholderTextColor="#9CA3AF"
            value={search}
            onChangeText={handleSearchChange}
            autoCapitalize="none"
            autoCorrect={false}
          />
          <TouchableOpacity
            testID="list-type-toggle"
            style={styles.toggleBtn}
            onPress={toggleMode}
            activeOpacity={0.7}>
            <Text style={styles.toggleText}>
              {mode === 'flat' ? '⊞ Sections' : '☰ Flat'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Country count */}
        <Text style={styles.count}>
          {filtered.length} {filtered.length === 1 ? 'country' : 'countries'}
        </Text>

        {/* Lists */}
        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator
              testID="country-picker-loading"
              size="large"
              color="#4F46E5"
            />
            <Text style={styles.loadingText}>{t.register.loadingCountries}</Text>
          </View>
        ) : mode === 'flat' ? (
          <FlatList
            testID="country-picker-flatlist"
            data={paginated.data}
            keyExtractor={keyExtractor}
            renderItem={renderItem}
            onEndReached={handleEndReached}
            onEndReachedThreshold={0.5}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={handleRefresh}
                tintColor="#4F46E5"
              />
            }
            ItemSeparatorComponent={separator}
            keyboardShouldPersistTaps="handled"
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <Text style={styles.emptyText}>No countries found</Text>
              </View>
            }
          />
        ) : (
          <SectionList
            testID="country-picker-sectionlist"
            sections={sections}
            keyExtractor={keyExtractor}
            renderItem={renderItem}
            renderSectionHeader={renderSectionHeader}
            stickySectionHeadersEnabled
            keyboardShouldPersistTaps="handled"
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <Text style={styles.emptyText}>No countries found</Text>
              </View>
            }
          />
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  title: { fontSize: 18, fontWeight: '700', color: '#111827', flex: 1 },
  closeBtn: { fontSize: 20, color: '#6B7280', padding: 4 },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 12,
    gap: 8,
  },
  search: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 10,
    padding: 12,
    fontSize: 15,
    color: '#111827',
    backgroundColor: '#F9FAFB',
  },
  toggleBtn: {
    backgroundColor: '#EEF2FF',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  toggleText: { fontSize: 13, fontWeight: '600', color: '#4F46E5' },
  count: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 4,
    fontSize: 13,
    color: '#6B7280',
  },
  item: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 14,
  },
  itemSelected: { backgroundColor: '#EEF2FF' },
  itemText: { fontSize: 15, color: '#111827', flex: 1 },
  itemTextSelected: { color: '#4F46E5', fontWeight: '600' },
  check: { fontSize: 16, color: '#4F46E5', marginLeft: 8 },
  separator: { height: 1, backgroundColor: '#F3F4F6', marginHorizontal: 20 },
  sectionHeader: {
    backgroundColor: '#F9FAFB',
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  sectionHeaderText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#6B7280',
    letterSpacing: 0.5,
  },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12 },
  loadingText: { fontSize: 14, color: '#6B7280' },
  emptyContainer: { paddingVertical: 40, alignItems: 'center' },
  emptyText: { fontSize: 15, color: '#9CA3AF' },
});
