import en from './translations/en';
import hi from './translations/hi';
import or from './translations/or';
import mr from './translations/mr';
import ta from './translations/ta';
import ur from './translations/ur';
import ar from './translations/ar';

export type LanguageCode = 'en' | 'hi' | 'or' | 'mr' | 'ta' | 'ur' | 'ar';

/**
 * Shape of a translation map — mirrors strings.ts but with the new settings keys added.
 */
export type TranslationMap = {
  common: {
    cancel: string;
    ok: string;
    error: string;
    save: string;
    somethingWentWrong: string;
    pleaseFillAllFields: string;
  };
  auth: {
    usernameLabel: string;
    usernamePlaceholder: string;
    passwordLabel: string;
    passwordPlaceholder: string;
  };
  login: {
    title: string;
    subtitle: string;
    signInButton: string;
    errorInvalidCredentials: string;
    registerPrompt: string;
    registerLink: string;
  };
  register: {
    title: string;
    subtitle: string;
    createAccountButton: string;
    fullNameLabel: string;
    fullNamePlaceholder: string;
    usernamePlaceholder: string;
    emailLabel: string;
    emailPlaceholder: string;
    passwordLabel: string;
    passwordPlaceholder: string;
    confirmPasswordLabel: string;
    confirmPasswordPlaceholder: string;
    countryLabel: string;
    countrySearchPlaceholder: string;
    loadingCountries: string;
    signInPrompt: string;
    signInLink: string;
    errorInvalidEmail: string;
    errorPasswordTooShort: string;
    errorPasswordsDoNotMatch: string;
    errorSelectCountry: string;
    errorUsernameTaken: string;
    successAccountCreated: string;
  };
  home: {
    welcomeBack: string;
    sectionProfile: string;
    sectionLoginActivity: string;
    infoUsername: string;
    infoFullName: string;
    infoEmail: string;
    infoCountry: string;
    statCurrentSession: string;
    statPreviousLogins: string;
    statTotalLogins: string;
  };
  settings: {
    infoTotalLogins: string;
    logoutButton: string;
    alertLogoutTitle: string;
    alertLogoutMessage: string;
    alertLogoutConfirm: string;
    languageSection: string;
    languageReloadTitle: string;
    languageReloadMessage: string;
  };
  profile: {
    photoHint: string;
    sectionMobileNumber: string;
    sectionAddress: string;
    sectionPincode: string;
    countryCodeLabel: string;
    phoneNumberLabel: string;
    phonePlaceholder: string;
    addressLine1Label: string;
    addressLine1Placeholder: string;
    addressLine2Label: string;
    addressLine2Placeholder: string;
    addressLine3Label: string;
    addressLine3Placeholder: string;
    pincodeLabel: string;
    pincodePlaceholder: string;
    saveButton: string;
    modalTitle: string;
    modalSearchPlaceholder: string;
    alertPickerTitle: string;
    alertPickerMessage: string;
    alertPickerCamera: string;
    alertPickerPhotoLibrary: string;
    alertPickerFiles: string;
    alertSavedTitle: string;
    alertSavedMessage: string;
    alertErrorMessage: string;
  };
  navigation: {
    homeTitle: string;
    settingsTitle: string;
    profileTitle: string;
  };
};

export const LANGUAGES: {
  code: LanguageCode;
  label: string;
  nativeLabel: string;
  isRTL: boolean;
}[] = [
  { code: 'en', label: 'English', nativeLabel: 'English', isRTL: false },
  { code: 'hi', label: 'Hindi', nativeLabel: 'हिन्दी', isRTL: false },
  { code: 'or', label: 'Odia', nativeLabel: 'ଓଡ଼ିଆ', isRTL: false },
  { code: 'mr', label: 'Marathi', nativeLabel: 'मराठी', isRTL: false },
  { code: 'ta', label: 'Tamil', nativeLabel: 'தமிழ்', isRTL: false },
  { code: 'ur', label: 'Urdu', nativeLabel: 'اردو', isRTL: true },
  { code: 'ar', label: 'Arabic', nativeLabel: 'العربية', isRTL: true },
];

export const translations: Record<LanguageCode, TranslationMap> = {
  en,
  hi,
  or,
  mr,
  ta,
  ur,
  ar,
};
