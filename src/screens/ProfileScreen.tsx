import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Image,
  Alert,
  ActivityIndicator,
  FlatList,
  Modal,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { launchCamera, launchImageLibrary } from 'react-native-image-picker';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/AppNavigator';
import { useUserStorage, type User } from '../storage/userStorage';
import { CALLING_CODES, type CallingCode } from '../data/callingCodes';
import { useCountries } from '../hooks/useCountries';
import { useLanguage } from '../context/LanguageContext';
import { textAlignStyle } from '../utils/rtl';
import CountryPickerModal from '../components/CountryPickerModal';

type Props = NativeStackScreenProps<RootStackParamList, 'Profile'>;

export default function ProfileScreen({ route, navigation }: Props) {
  const { t, isRTL } = useLanguage();
  const { getUser, saveUser } = useUserStorage();
  const { username } = route.params;
  const [user, setUser] = useState<User | null>(null);
  const [saving, setSaving] = useState(false);

  // Editable fields
  const [profileImage, setProfileImage] = useState<string | undefined>();
  const [phoneCode, setPhoneCode] = useState('+1');
  const [phone, setPhone] = useState('');
  const [addressLine1, setAddressLine1] = useState('');
  const [addressLine2, setAddressLine2] = useState('');
  const [addressLine3, setAddressLine3] = useState('');
  const [pincode, setPincode] = useState('');
  const [country, setCountry] = useState('');

  // Country picker state
  const [countryPickerVisible, setCountryPickerVisible] = useState(false);
  const { countries, loading: countriesLoading } = useCountries();

  // Country code picker state
  const [codePickerVisible, setCodePickerVisible] = useState(false);
  const [codeSearch, setCodeSearch] = useState('');

  const filteredCodes = CALLING_CODES.filter(c =>
    c.name.toLowerCase().includes(codeSearch.toLowerCase()) ||
    c.code.includes(codeSearch),
  );

  const loadUser = useCallback(async () => {
    const data = await getUser(username);
    if (!data) return;
    setUser(data);
    setProfileImage(data.profileImage);
    setPhoneCode(data.phoneCode ?? '+1');
    setPhone(data.phone ?? '');
    setAddressLine1(data.addressLine1 ?? '');
    setAddressLine2(data.addressLine2 ?? '');
    setAddressLine3(data.addressLine3 ?? '');
    setPincode(data.pincode ?? '');
    setCountry(data.country ?? '');
  }, [username]);

  useEffect(() => { loadUser(); }, [loadUser]);

  const pickImage = () => {
    Alert.alert(t.profile.alertPickerTitle, t.profile.alertPickerMessage, [
      {
        text: t.profile.alertPickerCamera,
        onPress: () =>
          launchCamera({ mediaType: 'photo', quality: 0.8, saveToPhotos: false }, res => {
            if (res.assets?.[0]?.uri) setProfileImage(res.assets[0].uri);
          }),
      },
      {
        text: t.profile.alertPickerPhotoLibrary,
        onPress: () =>
          launchImageLibrary({ mediaType: 'photo', quality: 0.8 }, res => {
            if (res.assets?.[0]?.uri) setProfileImage(res.assets[0].uri);
          }),
      },
      {
        text: t.profile.alertPickerFiles,
        onPress: () =>
          launchImageLibrary({ mediaType: 'photo', quality: 0.8, includeBase64: false }, res => {
            if (res.assets?.[0]?.uri) setProfileImage(res.assets[0].uri);
          }),
      },
      { text: t.common.cancel, style: 'cancel' },
    ]);
  };

  const handleSave = async () => {
    if (!user) return;
    setSaving(true);
    try {
      await saveUser({
        ...user,
        profileImage,
        phoneCode,
        phone,
        addressLine1,
        addressLine2,
        addressLine3,
        pincode,
        country,
      });
      Alert.alert(t.profile.alertSavedTitle, t.profile.alertSavedMessage, [
        { text: t.common.ok, onPress: () => navigation.goBack() },
      ]);
    } catch {
      Alert.alert(t.common.error, t.profile.alertErrorMessage);
    } finally {
      setSaving(false);
    }
  };

  if (!user) {
    return (
      <View style={styles.center}>
        <ActivityIndicator testID="loading-indicator" size="large" color="#4F46E5" />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView testID="profile-screen" style={styles.container} keyboardShouldPersistTaps="handled">

        {/* ── Profile Photo ── */}
        <View style={styles.photoSection}>
          <TouchableOpacity testID="profile-image-btn" onPress={pickImage} activeOpacity={0.8}>
            {profileImage ? (
              <Image source={{ uri: profileImage }} style={styles.avatar} />
            ) : (
              <View style={styles.avatarPlaceholder}>
                <Text style={styles.avatarInitial}>{user.name.charAt(0).toUpperCase()}</Text>
              </View>
            )}
            <View style={styles.editBadge}>
              <Text style={styles.editBadgeText}>✎</Text>
            </View>
          </TouchableOpacity>
          <Text style={[styles.photoHint, textAlignStyle(isRTL)]}>{t.profile.photoHint}</Text>
        </View>

        {/* ── Section 1: Mobile Number ── */}
        <SectionHeader title={t.profile.sectionMobileNumber} />
        <View style={styles.card}>
          <Text style={styles.label}>{t.profile.countryCodeLabel}</Text>
          <TouchableOpacity
            testID="phone-code-picker"
            style={styles.codePickerBtn}
            onPress={() => { setCodeSearch(''); setCodePickerVisible(true); }}>
            <Text style={styles.codePickerText}>{phoneCode}</Text>
            <Text style={styles.codePickerChevron}>▾</Text>
          </TouchableOpacity>

          <Text style={styles.label}>{t.profile.phoneNumberLabel}</Text>
          <TextInput
            testID="phone-input"
            style={styles.input}
            placeholder={t.profile.phonePlaceholder}
            placeholderTextColor="#9CA3AF"
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
          />
        </View>

        {/* ── Section 2: Address ── */}
        <SectionHeader title={t.profile.sectionAddress} />
        <View style={styles.card}>
          <Text style={styles.label}>{t.profile.addressLine1Label}</Text>
          <TextInput
            testID="address-line1"
            style={styles.input}
            placeholder={t.profile.addressLine1Placeholder}
            placeholderTextColor="#9CA3AF"
            value={addressLine1}
            onChangeText={setAddressLine1}
          />

          <Text style={styles.label}>{t.profile.addressLine2Label}</Text>
          <TextInput
            testID="address-line2"
            style={styles.input}
            placeholder={t.profile.addressLine2Placeholder}
            placeholderTextColor="#9CA3AF"
            value={addressLine2}
            onChangeText={setAddressLine2}
          />

          <Text style={styles.label}>{t.profile.addressLine3Label}</Text>
          <TextInput
            testID="address-line3"
            style={styles.input}
            placeholder={t.profile.addressLine3Placeholder}
            placeholderTextColor="#9CA3AF"
            value={addressLine3}
            onChangeText={setAddressLine3}
          />
        </View>

        {/* ── Section 3: Pincode ── */}
        <SectionHeader title={t.profile.sectionPincode} />
        <View style={styles.card}>
          <Text style={styles.label}>{t.profile.pincodeLabel}</Text>
          <TextInput
            testID="pincode-input"
            style={styles.input}
            placeholder={t.profile.pincodePlaceholder}
            placeholderTextColor="#9CA3AF"
            value={pincode}
            onChangeText={setPincode}
            keyboardType="number-pad"
            maxLength={10}
          />
        </View>

        {/* ── Section 4: Country ── */}
        <SectionHeader title={t.home.infoCountry} />
        <View style={styles.card}>
          <Text style={styles.label}>{t.home.infoCountry}</Text>
          {countriesLoading ? (
            <View style={styles.loadingRow}>
              <ActivityIndicator size="small" color="#4F46E5" />
              <Text style={styles.loadingText}>{t.register.loadingCountries}</Text>
            </View>
          ) : (
            <TouchableOpacity
              testID="country-picker-trigger"
              style={styles.codePickerBtn}
              onPress={() => setCountryPickerVisible(true)}
              activeOpacity={0.7}>
              <Text
                style={[styles.codePickerText, !country && styles.codePickerPlaceholder]}
                numberOfLines={1}>
                {country || t.register.countrySearchPlaceholder}
              </Text>
              <Text style={styles.codePickerChevron}>▾</Text>
            </TouchableOpacity>
          )}
        </View>

        <TouchableOpacity
          testID="save-profile-btn"
          style={[styles.saveBtn, saving && styles.saveBtnDisabled]}
          onPress={handleSave}
          disabled={saving}>
          {saving
            ? <ActivityIndicator color="#fff" />
            : <Text style={styles.saveBtnText}>{t.profile.saveButton}</Text>}
        </TouchableOpacity>

        <View style={styles.bottomPad} />
      </ScrollView>

      {/* ── Country Code Picker Modal ── */}
      <Modal
        testID="code-picker-modal"
        visible={codePickerVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setCodePickerVisible(false)}>
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{t.profile.modalTitle}</Text>
            <TouchableOpacity onPress={() => setCodePickerVisible(false)}>
              <Text style={styles.modalClose}>✕</Text>
            </TouchableOpacity>
          </View>
          <TextInput
            testID="code-search-input"
            style={styles.modalSearch}
            placeholder={t.profile.modalSearchPlaceholder}
            placeholderTextColor="#9CA3AF"
            value={codeSearch}
            onChangeText={setCodeSearch}
            autoFocus
          />
          <FlatList
            data={filteredCodes}
            keyExtractor={item => item.iso}
            keyboardShouldPersistTaps="handled"
            renderItem={({ item }: { item: CallingCode }) => (
              <TouchableOpacity
                testID={`code-option-${item.iso}`}
                style={styles.codeOption}
                onPress={() => {
                  setPhoneCode(item.code);
                  setCodePickerVisible(false);
                }}>
                <Text style={styles.codeOptionName}>{item.name}</Text>
                <Text style={styles.codeOptionCode}>{item.code}</Text>
              </TouchableOpacity>
            )}
            ItemSeparatorComponent={() => <View style={styles.separator} />}
          />
        </View>
      </Modal>

      <CountryPickerModal
        visible={countryPickerVisible}
        onClose={() => setCountryPickerVisible(false)}
        onSelect={setCountry}
        countries={countries}
        loading={countriesLoading}
        selectedCountry={country}
      />
    </KeyboardAvoidingView>
  );
}

function SectionHeader({ title }: { title: string }) {
  const { isRTL } = useLanguage();
  return (
    <Text style={[styles.sectionHeader, textAlignStyle(isRTL)]}>{title.toUpperCase()}</Text>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: '#F9FAFB' },
  container: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  bottomPad: { height: 40 },

  // Photo
  photoSection: { alignItems: 'center', paddingVertical: 28, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#F3F4F6' },
  avatar: { width: 100, height: 100, borderRadius: 50 },
  avatarPlaceholder: { width: 100, height: 100, borderRadius: 50, backgroundColor: '#EEF2FF', justifyContent: 'center', alignItems: 'center' },
  avatarInitial: { fontSize: 40, fontWeight: '700', color: '#4F46E5' },
  editBadge: { position: 'absolute', bottom: 0, right: 0, backgroundColor: '#4F46E5', width: 28, height: 28, borderRadius: 14, justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: '#fff' },
  editBadgeText: { color: '#fff', fontSize: 14 },
  photoHint: { marginTop: 10, fontSize: 13, color: '#6B7280' },

  // Sections
  sectionHeader: { fontSize: 12, fontWeight: '700', color: '#6B7280', letterSpacing: 1, paddingHorizontal: 20, paddingTop: 20, paddingBottom: 8 },
  card: { backgroundColor: '#fff', marginHorizontal: 0, paddingHorizontal: 20, paddingTop: 16, paddingBottom: 4, borderTopWidth: 1, borderBottomWidth: 1, borderColor: '#E5E7EB' },
  label: { fontSize: 13, fontWeight: '600', color: '#374151', marginBottom: 6 },
  input: { borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 10, padding: 13, fontSize: 15, color: '#111827', marginBottom: 16, backgroundColor: '#F9FAFB' },

  // Code picker
  codePickerBtn: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 10, padding: 13, marginBottom: 16, backgroundColor: '#F9FAFB' },
  codePickerText: { fontSize: 15, color: '#111827', fontWeight: '600', flex: 1 },
  codePickerChevron: { color: '#6B7280', fontSize: 14 },
  codePickerPlaceholder: { color: '#9CA3AF', fontWeight: '400' },
  loadingRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 16, gap: 8 },
  loadingText: { fontSize: 14, color: '#6B7280' },

  // Save button
  saveBtn: { margin: 20, backgroundColor: '#4F46E5', borderRadius: 12, padding: 16, alignItems: 'center' },
  saveBtnDisabled: { opacity: 0.6 },
  saveBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },

  // Modal
  modalContainer: { flex: 1, backgroundColor: '#fff' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, borderBottomWidth: 1, borderBottomColor: '#E5E7EB' },
  modalTitle: { fontSize: 17, fontWeight: '700', color: '#111827' },
  modalClose: { fontSize: 18, color: '#6B7280', padding: 4 },
  modalSearch: { margin: 16, borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 10, padding: 12, fontSize: 15, color: '#111827', backgroundColor: '#F9FAFB' },
  codeOption: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 14 },
  codeOptionName: { fontSize: 15, color: '#111827' },
  codeOptionCode: { fontSize: 15, fontWeight: '700', color: '#4F46E5' },
  separator: { height: 1, backgroundColor: '#F3F4F6', marginHorizontal: 20 },
});
