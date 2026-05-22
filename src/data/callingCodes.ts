/**
 * @module callingCodes
 * Static list of international calling codes for the country-code picker.
 * Using a static list avoids a second network request and works offline.
 */

/**
 * Represents a single country's international dialling information.
 */
export interface CallingCode {
  /** English country name, e.g. "Australia". */
  name: string;
  /** ITU-T E.164 calling code including leading "+", e.g. "+61". */
  code: string;
  /** ISO 3166-1 alpha-2 country code, e.g. "AU". */
  iso: string;
}

// Top 30 most common + comprehensive list
export const CALLING_CODES: CallingCode[] = [
  { name: 'Australia', code: '+61', iso: 'AU' },
  { name: 'Brazil', code: '+55', iso: 'BR' },
  { name: 'Canada', code: '+1', iso: 'CA' },
  { name: 'China', code: '+86', iso: 'CN' },
  { name: 'Egypt', code: '+20', iso: 'EG' },
  { name: 'France', code: '+33', iso: 'FR' },
  { name: 'Germany', code: '+49', iso: 'DE' },
  { name: 'India', code: '+91', iso: 'IN' },
  { name: 'Indonesia', code: '+62', iso: 'ID' },
  { name: 'Italy', code: '+39', iso: 'IT' },
  { name: 'Japan', code: '+81', iso: 'JP' },
  { name: 'Malaysia', code: '+60', iso: 'MY' },
  { name: 'Mexico', code: '+52', iso: 'MX' },
  { name: 'Netherlands', code: '+31', iso: 'NL' },
  { name: 'New Zealand', code: '+64', iso: 'NZ' },
  { name: 'Nigeria', code: '+234', iso: 'NG' },
  { name: 'Pakistan', code: '+92', iso: 'PK' },
  { name: 'Philippines', code: '+63', iso: 'PH' },
  { name: 'Russia', code: '+7', iso: 'RU' },
  { name: 'Saudi Arabia', code: '+966', iso: 'SA' },
  { name: 'Singapore', code: '+65', iso: 'SG' },
  { name: 'South Africa', code: '+27', iso: 'ZA' },
  { name: 'South Korea', code: '+82', iso: 'KR' },
  { name: 'Spain', code: '+34', iso: 'ES' },
  { name: 'Sweden', code: '+46', iso: 'SE' },
  { name: 'Thailand', code: '+66', iso: 'TH' },
  { name: 'Turkey', code: '+90', iso: 'TR' },
  { name: 'Ukraine', code: '+380', iso: 'UA' },
  { name: 'United Arab Emirates', code: '+971', iso: 'AE' },
  { name: 'United Kingdom', code: '+44', iso: 'GB' },
  { name: 'United States', code: '+1', iso: 'US' },
  { name: 'Vietnam', code: '+84', iso: 'VN' },
].sort((a, b) => a.name.localeCompare(b.name));
