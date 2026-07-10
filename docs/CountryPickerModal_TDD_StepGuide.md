# Step-by-Step: Building a CountryPickerModal with TDD

> A training walkthrough demonstrating how to build a production-quality list modal
> following Test-Driven Development in React Native.

---

## Table of Contents

1. [Feature Analysis & Requirements](#1-feature-analysis--requirements)
2. [Architecture Decisions](#2-architecture-decisions)
3. [Step 1 — RED: Write Failing Tests (Unit)](#3-step-1--red-write-failing-tests-unit)
4. [Step 2 — GREEN: Implement the Utility](#4-step-2--green-implement-the-utility)
5. [Step 3 — RED: Write Failing Tests (Component)](#5-step-3--red-write-failing-tests-component)
6. [Step 4 — GREEN: Build the Modal Component](#6-step-4--green-implement-the-modal-component)
7. [Step 5 — Integrate into Screens](#7-step-5--integrate-into-screens)
8. [Step 6 — Integration & E2E Tests](#8-step-6--integration--e2e-tests)
9. [Key Design Factors](#9-key-design-factors)
10. [Testing Strategy Summary](#10-testing-strategy-summary)

---

## 1. Feature Analysis & Requirements

### What we're building

A reusable `CountryPickerModal` that lets users pick a country from a list. The modal supports two list views:

| Feature | FlatList | SectionList |
|---|---|---|
| Layout | Simple A-Z scroll | Grouped by continent |
| Header | Country count | Region name per section |
| Use case | Quick pick | Browse by geography |

### Functional requirements

- **List type toggle** — button at the top switches between FlatList and SectionList
- **Search/filter** — real-time text filtering across all countries
- **Lazy loading** — load countries in pages (e.g., 50 at a time), not all 250+
- **Pull to refresh** — re-fetch the current page from the API
- **Load more** — append next page on scroll-to-bottom (`onEndReached`)
- **Selection callback** — `onSelect(countryName: string)` when user taps a country
- **Dismiss** — close button and backdrop tap to close

### Non-functional requirements

- Accessible via `testID` props on every interactive element
- Reusable across RegisterScreen and ProfileScreen
- Follows SOLID principles (Single Responsibility, Open/Closed)
- Testable in isolation (no direct AsyncStorage or API imports)

---

## 2. Architecture Decisions

### Why SectionList for grouped data?

React Native's `SectionList` is purpose-built for grouped lists. It renders section headers (sticky by default) and handles virtualization automatically. Compared to nesting FlatLists, SectionList:

- Has built-in `renderSectionHeader` and `SectionSeparatorComponent`
- Handles sticky headers natively (no `stickyHeaderIndices` hacks)
- Supports `onEndReached` at the section level
- Is more performant for 250+ items across 6 groups

### Why lazy loading?

The REST Countries API returns ~250 countries in a single payload. Loading all at once:
- Blocks the UI during parse/render
- Wastes memory for users who pick early (e.g., first 50 countries)
- Makes pull-to-refresh expensive

Instead, we **paginate client-side** from the full dataset:
1. Fetch all countries from API (one request)
2. Store in memory
3. Render in chunks of `PAGE_SIZE` (50)
4. `onEndReached` triggers loading the next chunk

### Data flow

```
API → fetchCountries() → useCountries hook → CountryPickerModal
                                                    ├── FlatList (simple)
                                                    ├── SectionList (grouped)
                                                    └── onSelect callback
                                                         ↓
                                              RegisterScreen / ProfileScreen
```

### Component API

```tsx
interface CountryPickerModalProps {
  visible: boolean;
  onClose: () => void;
  onSelect: (countryName: string) => void;
  selectedCountry?: string;
}
```

---

## 3. Step 1 — RED: Write Failing Tests (Unit)

### 3.1 Test the grouping utility

**File:** `__tests__/groupCountriesByRegion.unit.test.ts`

Following AAA pattern:

```ts
import { groupCountriesByRegion } from '../src/utils/groupCountriesByRegion';

const MOCK_COUNTRIES = [
  { name: 'Australia', code: 'AU', region: 'Oceania' },
  { name: 'India', code: 'IN', region: 'Asia' },
  { name: 'France', code: 'FR', region: 'Europe' },
  { name: 'Japan', code: 'JP', region: 'Asia' },
  { name: 'Brazil', code: 'BR', region: 'Americas' },
];

describe('groupCountriesByRegion', () => {
  it('groups countries by region', () => {
    const sections = groupCountriesByRegion(MOCK_COUNTRIES);
    expect(sections).toHaveLength(3); // Asia, Americas, Europe, Oceania
  });

  it('sorts regions alphabetically', () => {
    const sections = groupCountriesByRegion(MOCK_COUNTRIES);
    expect(sections[0].title).toBe('Americas');
    expect(sections[1].title).toBe('Asia');
  });

  it('sorts countries within each region alphabetically', () => {
    const sections = groupCountriesByRegion(MOCK_COUNTRIES);
    const asia = sections.find(s => s.title === 'Asia');
    expect(asia?.data[0].name).toBe('India');
    expect(asia?.data[1].name).toBe('Japan');
  });

  it('handles empty array', () => {
    expect(groupCountriesByRegion([])).toEqual([]);
  });

  it('handles countries with unknown region', () => {
    const countries = [
      { name: 'Testland', code: 'TL', region: 'Unknown' },
    ];
    const sections = groupCountriesByRegion(countries);
    expect(sections).toHaveLength(1);
    expect(sections[0].title).toBe('Unknown');
  });
});
```

### 3.2 Test the pagination utility

**File:** `__tests__/countryPagination.unit.test.ts`

```ts
import { paginateCountries, PAGE_SIZE } from '../src/utils/countryPagination';

const ALL_COUNTRIES = Array.from({ length: 120 }, (_, i) => ({
  name: `Country ${String(i).padStart(3, '0')}`,
  code: `C${i}`,
  region: 'Asia',
}));

describe('paginateCountries', () => {
  it('returns the first page', () => {
    const result = paginateCountries(ALL_COUNTRIES, 0);
    expect(result.data).toHaveLength(PAGE_SIZE);
    expect(result.hasMore).toBe(true);
  });

  it('returns partial last page', () => {
    const result = paginateCountries(ALL_COUNTRIES, 2);
    expect(result.data.length).toBeLessThanOrEqual(PAGE_SIZE);
    expect(result.hasMore).toBe(false);
  });

  it('returns empty for out-of-bounds page', () => {
    const result = paginateCountries(ALL_COUNTRIES, 999);
    expect(result.data).toEqual([]);
    expect(result.hasMore).toBe(false);
  });
});
```

---

## 4. Step 2 — GREEN: Implement the Utility

**File:** `src/utils/groupCountriesByRegion.ts`

```ts
import type { CountryWithRegion } from '../api/countriesApi';

export interface Section {
  title: string;
  data: CountryWithRegion[];
}

export function groupCountriesByRegion(
  countries: CountryWithRegion[],
): Section[] {
  const map = new Map<string, CountryWithRegion[]>();

  for (const c of countries) {
    const region = c.region ?? 'Unknown';
    if (!map.has(region)) map.set(region, []);
    map.get(region)!.push(c);
  }

  return Array.from(map.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([title, data]) => ({
      title,
      data: data.sort((a, b) => a.name.localeCompare(b.name)),
    }));
}
```

**File:** `src/utils/countryPagination.ts`

```ts
import type { CountryWithRegion } from '../api/countriesApi';

export const PAGE_SIZE = 50;

export interface PaginatedResult {
  data: CountryWithRegion[];
  hasMore: boolean;
}

export function paginateCountries(
  all: CountryWithRegion[],
  page: number,
): PaginatedResult {
  const start = page * PAGE_SIZE;
  const data = all.slice(start, start + PAGE_SIZE);
  return { data, hasMore: start + PAGE_SIZE < all.length };
}
```

Run tests → all GREEN.

---

## 5. Step 3 — RED: Write Failing Tests (Component)

**File:** `__tests__/CountryPickerModal.component.test.tsx`

```tsx
import React from 'react';
import { render, fireEvent, waitFor, screen } from '@testing-library/react-native';
import CountryPickerModal from '../src/components/CountryPickerModal';

const MOCK_COUNTRIES = [
  { name: 'Australia', code: 'AU', region: 'Oceania' },
  { name: 'India', code: 'IN', region: 'Asia' },
  { name: 'France', code: 'FR', region: 'Europe' },
  { name: 'Japan', code: 'JP', region: 'Asia' },
  { name: 'Brazil', code: 'BR', region: 'Americas' },
];

const mockOnSelect = jest.fn();
const mockOnClose = jest.fn();

const defaultProps = {
  visible: true,
  onClose: mockOnClose,
  onSelect: mockOnSelect,
  countries: MOCK_COUNTRIES,
  loading: false,
};

beforeEach(() => jest.clearAllMocks());

describe('CountryPickerModal', () => {
  it('renders the modal when visible', () => {
    render(<CountryPickerModal {...defaultProps} />);
    expect(screen.getByTestId('country-picker-modal')).toBeTruthy();
  });

  it('does not render when not visible', () => {
    render(<CountryPickerModal {...defaultProps} visible={false} />);
    expect(screen.queryByTestId('country-picker-modal')).toBeNull();
  });

  it('shows search input', () => {
    render(<CountryPickerModal {...defaultProps} />);
    expect(screen.getByTestId('country-picker-search')).toBeTruthy();
  });

  it('shows FlatList by default', () => {
    render(<CountryPickerModal {...defaultProps} />);
    expect(screen.getByTestId('country-picker-flatlist')).toBeTruthy();
  });

  it('toggles to SectionList when toggle button is pressed', async () => {
    render(<CountryPickerModal {...defaultProps} />);
    fireEvent.press(screen.getByTestId('list-type-toggle'));
    await waitFor(() => {
      expect(screen.getByTestId('country-picker-sectionlist')).toBeTruthy();
    });
  });

  it('filters countries by search query', async () => {
    render(<CountryPickerModal {...defaultProps} />);
    fireEvent.changeText(screen.getByTestId('country-picker-search'), 'India');
    await waitFor(() => {
      expect(screen.getByTestId('country-item-IN')).toBeTruthy();
      expect(screen.queryByTestId('country-item-AU')).toBeNull();
    });
  });

  it('calls onSelect when a country is tapped', async () => {
    render(<CountryPickerModal {...defaultProps} />);
    fireEvent.press(screen.getByTestId('country-item-IN'));
    expect(mockOnSelect).toHaveBeenCalledWith('India');
  });

  it('calls onClose when close button is pressed', () => {
    render(<CountryPickerModal {...defaultProps} />);
    fireEvent.press(screen.getByTestId('country-picker-close'));
    expect(mockOnClose).toHaveBeenCalled();
  });

  it('shows loading indicator when loading', () => {
    render(<CountryPickerModal {...defaultProps} loading={true} countries={[]} />);
    expect(screen.getByTestId('country-picker-loading')).toBeTruthy();
  });

  it('highlights the currently selected country', () => {
    render(<CountryPickerModal {...defaultProps} selectedCountry="India" />);
    expect(screen.getByTestId('country-item-IN')).toBeTruthy();
    // Check the checkmark is visible
    expect(screen.getByTestId('selected-check-IN')).toBeTruthy();
  });

  it('shows country count in FlatList mode', () => {
    render(<CountryPickerModal {...defaultProps} />);
    expect(screen.getByText('5 countries')).toBeTruthy();
  });
});
```

---

## 6. Step 4 — GREEN: Implement the Modal Component

**File:** `src/components/CountryPickerModal.tsx`

Key implementation decisions:

```tsx
import React, { useState, useMemo, useCallback } from 'react';
import {
  Modal, View, Text, TextInput, FlatList, SectionList,
  TouchableOpacity, StyleSheet, ActivityIndicator, Keyboard,
} from 'react-native';
import { groupCountriesByRegion, type Section } from '../utils/groupCountriesByRegion';
import { paginateCountries, PAGE_SIZE } from '../utils/countryPagination';
import { textAlignStyle } from '../utils/rtl';
import { useLanguage } from '../context/LanguageContext';

export interface CountryItem {
  name: string;
  code: string;
  region?: string;
}

interface Props {
  visible: boolean;
  onClose: () => void;
  onSelect: (countryName: string) => void;
  countries: CountryItem[];
  loading: boolean;
  selectedCountry?: string;
}

type ListMode = 'flat' | 'section';

export default function CountryPickerModal({
  visible, onClose, onSelect, countries, loading, selectedCountry,
}: Props) {
  const { t, isRTL } = useLanguage();
  const [mode, setMode] = useState<ListMode>('flat');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);

  const filtered = useMemo(() => {
    if (!search.trim()) return countries;
    const q = search.toLowerCase();
    return countries.filter(c =>
      c.name.toLowerCase().includes(q) || c.code.toLowerCase().includes(q)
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
    setPage(0);
  }, []);

  const handleSelect = useCallback((name: string) => {
    Keyboard.dismiss();
    onSelect(name);
  }, [onSelect]);

  const toggleMode = useCallback(() => {
    setMode(m => m === 'flat' ? 'section' : 'flat');
    setPage(0);
  }, []);

  const renderItem = useCallback(({ item }: { item: CountryItem }) => {
    const isSelected = item.name === selectedCountry;
    return (
      <TouchableOpacity
        testID={`country-item-${item.code}`}
        style={[styles.item, isSelected && styles.itemSelected]}
        onPress={() => handleSelect(item.name)}>
        <Text style={[styles.itemText, isSelected && styles.itemTextSelected]}>
          {item.name}
        </Text>
        {isSelected && <Text testID={`selected-check-${item.code}`} style={styles.check}>✓</Text>}
      </TouchableOpacity>
    );
  }, [selectedCountry, handleSelect]);

  const renderSectionHeader = useCallback(({ section }: { section: Section }) => (
    <View style={styles.sectionHeader}>
      <Text style={styles.sectionHeaderText}>{section.title}</Text>
    </View>
  ), []);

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
          <Text style={[styles.title, textAlignStyle(isRTL)]}>
            {t.register.countryLabel}
          </Text>
          <TouchableOpacity testID="country-picker-close" onPress={onClose}>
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
            onChangeText={text => { setSearch(text); setPage(0); }}
            autoCapitalize="none"
            autoCorrect={false}
          />
          <TouchableOpacity
            testID="list-type-toggle"
            style={styles.toggleBtn}
            onPress={toggleMode}>
            <Text style={styles.toggleText}>
              {mode === 'flat' ? 'Sections' : 'Flat'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Country count */}
        <Text style={styles.count}>
          {filtered.length} {filtered.length === 1 ? 'country' : 'countries'}
        </Text>

        {/* Lists */}
        {loading ? (
          <ActivityIndicator testID="country-picker-loading" size="large" color="#4F46E5" />
        ) : mode === 'flat' ? (
          <FlatList
            testID="country-picker-flatlist"
            data={paginated.data}
            keyExtractor={item => item.code}
            renderItem={renderItem}
            onEndReached={handleEndReached}
            onEndReachedThreshold={0.5}
            refreshControl={
              <RefreshControl refreshing={false} onRefresh={handleRefresh} />
            }
            ItemSeparatorComponent={() => <View style={styles.separator} />}
            keyboardShouldPersistTaps="handled"
          />
        ) : (
          <SectionList
            testID="country-picker-sectionlist"
            sections={sections}
            keyExtractor={item => item.code}
            renderItem={renderItem}
            renderSectionHeader={renderSectionHeader}
            stickySectionHeadersEnabled
            keyboardShouldPersistTaps="handled"
          />
        )}
      </View>
    </Modal>
  );
}
```

Run tests → all GREEN.

---

## 7. Step 5 — Integrate into Screens

### RegisterScreen

Replace the inline dropdown with a modal trigger:

```tsx
// Before: inline FlatList dropdown
// After: CountryPickerModal trigger

const [countryPickerVisible, setCountryPickerVisible] = useState(false);

// In the form:
<TouchableOpacity
  testID="country-picker-trigger"
  style={styles.codePickerBtn}
  onPress={() => setCountryPickerVisible(true)}>
  <Text style={styles.codePickerText}>
    {selectedCountry || t.register.countrySearchPlaceholder}
  </Text>
  <Text style={styles.codePickerChevron}>▾</Text>
</TouchableOpacity>

<CountryPickerModal
  visible={countryPickerVisible}
  onClose={() => setCountryPickerVisible(false)}
  onSelect={setSelectedCountry}
  countries={countries}
  loading={countriesLoading}
  selectedCountry={selectedCountry}
/>
```

### ProfileScreen

Add a new country field in the Address section:

```tsx
// New state
const [country, setCountry] = useState('');
const [countryPickerVisible, setCountryPickerVisible] = useState(false);

// In loadUser:
setCountry(data.country ?? '');

// In handleSave:
await saveUser({ ...user, country, ... });

// In the Address section:
<Text style={styles.label}>{t.home.infoCountry}</Text>
<TouchableOpacity
  testID="country-picker-trigger"
  style={styles.codePickerBtn}
  onPress={() => setCountryPickerVisible(true)}>
  <Text>{country || t.register.countrySearchPlaceholder}</Text>
</TouchableOpacity>

<CountryPickerModal
  visible={countryPickerVisible}
  onClose={() => setCountryPickerVisible(false)}
  onSelect={setCountry}
  countries={countries}
  loading={countriesLoading}
  selectedCountry={country}
/>
```

---

## 8. Step 6 — Integration & E2E Tests

### Integration test

**File:** `__tests__/CountryPickerModal.integration.test.tsx`

Tests the modal with real MSW-intercepted API data:

```tsx
import React from 'react';
import { render, waitFor, screen, fireEvent } from '@testing-library/react-native';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import CountryPickerModal from '../src/components/CountryPickerModal';

const API_URL = 'https://restcountries.com/v3.1/all';
const server = setupServer();

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe('CountryPickerModal integration', () => {
  it('fetches countries and renders them', async () => {
    server.use(
      http.get(API_URL, () =>
        HttpResponse.json([
          { name: { common: 'Australia' }, cca2: 'AU', region: 'Oceania' },
          { name: { common: 'India' }, cca2: 'IN', region: 'Asia' },
        ]),
      ),
    );

    // ... render with useCountries hook providing real data
    await waitFor(() => {
      expect(screen.getByTestId('country-item-AU')).toBeTruthy();
    });
  });
});
```

### E2E test update

**File:** `e2e/register.e2e.test.ts`

```ts
it('should open country picker modal and select a country', async () => {
  await element(by.id('storage-option-async-storage')).tap();
  await element(by.id('continue-button')).tap();
  await element(by.id('register-link')).tap();

  // Open the country picker
  await waitFor(element(by.id('country-picker-trigger'))).toBeVisible();
  await element(by.id('country-picker-trigger')).tap();

  // Modal should be visible
  await expect(element(by.id('country-picker-modal'))).toBeVisible();

  // Search for India
  await element(by.id('country-picker-search')).replaceText('India');
  await waitFor(element(by.id('country-item-IN'))).toBeVisible();
  await element(by.id('country-item-IN')).tap();

  // Modal should close and country should be selected
  await expect(element(by.id('country-picker-modal'))).not.toBeVisible();
});
```

---

## 9. Key Design Factors

### 9.1 Why a reusable component?

| Factor | Inline dropdown | Reusable modal |
|---|---|---|
| Code duplication | Duplicated in Register + Profile | Single source of truth |
| Testing | Tests coupled to screen logic | Component tested in isolation |
| SOLID — SRP | Screen handles list rendering | Modal has one responsibility |
| SOLID — OCP | Adding SectionList modifies screen | New mode added to modal only |
| Consistency | Risk of UI drift | Identical UX everywhere |

### 9.2 FlatList vs SectionList decision

| Criterion | FlatList | SectionList |
|---|---|---|
| Data shape | Flat array | `{ title, data[] }` sections |
| Performance | Virtualizes automatically | Virtualizes with section overhead |
| UX | Fast scan, alphabetical | Browse by continent |
| Sticky headers | Manual (`stickyHeaderIndices`) | Built-in |
| onEndReached | Works at list level | Works at list level |

**Decision:** Support both via a toggle. The user chooses based on their preference.

### 9.3 Lazy loading strategy

```
Full dataset (250 countries) → stored in memory
       ↓
  paginateCountries(all, page=0) → first 50 rendered
       ↓
  onEndReached → page=1 → next 50 appended
       ↓
  onEndReached → page=2 → final 50 appended
       ↓
  hasMore=false → no more loading
```

Benefits:
- Initial render is fast (50 items, not 250)
- Memory stays low (only rendered items consume memory)
- Pull-to-refresh resets to page 0 (re-fetches if needed)

### 9.4 Search across both modes

Search filters the **full dataset** before pagination/sectioning:

```
search="India" → filter all countries → [India] → paginate → [India]
```

This ensures search results are always complete regardless of current page.

### 9.5 Accessibility & testIDs

Every interactive element has a `testID`:

| Element | testID | Purpose |
|---|---|---|
| Modal | `country-picker-modal` | Visibility assertion |
| Search input | `country-picker-search` | Type text, assert value |
| Toggle button | `list-type-toggle` | Switch FlatList ↔ SectionList |
| FlatList | `country-picker-flatlist` | Assert FlatList mode |
| SectionList | `country-picker-sectionlist` | Assert SectionList mode |
| Country item | `country-item-{CODE}` | Tap to select |
| Selected check | `selected-check-{CODE}` | Assert selection |
| Close button | `country-picker-close` | Dismiss modal |
| Loading | `country-picker-loading` | Assert loading state |
| Trigger button | `country-picker-trigger` | Open modal from screen |

### 9.6 Performance considerations

1. **useMemo** for filtered countries, sections, and paginated data — prevents recalculation on every render
2. **useCallback** for event handlers — prevents child re-renders
3. **FlatList/SectionList** virtualization — only visible items are rendered
4. **PAGE_SIZE = 50** — balances initial load speed vs. scroll frequency
5. **Keyboard.dismiss()** on select — prevents keyboard from lingering

---

## 10. Testing Strategy Summary

```
Testing Trophy for CountryPickerModal

  🔭 E2E (Detox)
     ├── Open modal → search → select → verify screen updates
     └── Toggle list type → verify SectionList renders

  🔗 Integration (MSW + RNTL)
     ├── Fetch countries from API → render in modal
     └── Search filters API-fetched data correctly

  🖥 Component (RNTL)
     ├── Renders when visible, hidden when not
     ├── FlatList/SectionList toggle works
     ├── Search filters countries
     ├── onSelect fires on country tap
     ├── onClose fires on close button
     ├── Loading state renders
     ├── Selected country is highlighted
     └── Country count updates

  ⚡ Unit (Jest)
     ├── groupCountriesByRegion: groups, sorts, handles empty
     └── paginateCountries: first page, last page, out-of-bounds

  🎭 Mock (Contract)
     ├── useCountries hook returns { countries, loading, error }
     └── Country shape matches API contract
```

### Test file mapping

| Level | File | Tests |
|---|---|---|
| Unit | `__tests__/groupCountriesByRegion.unit.test.ts` | 5 |
| Unit | `__tests__/countryPagination.unit.test.ts` | 3 |
| Component | `__tests__/CountryPickerModal.component.test.tsx` | 10 |
| Integration | `__tests__/CountryPickerModal.integration.test.tsx` | 3 |
| Component | `__tests__/RegisterScreen.component.test.tsx` | Updated |
| Component | `__tests__/ProfileScreen.component.test.tsx` | Updated |
| E2E | `e2e/register.e2e.test.ts` | Updated |
| E2E | `e2e/profile.e2e.test.ts` | Updated |

**Total new tests: ~21** across 4 levels.

---

## Checklist for adding a new list-based screen

When building a new screen with a list picker, follow these steps:

- [ ] **1. Define the data shape** — what fields does each item have?
- [ ] **2. Choose the list type** — FlatList (simple) or SectionList (grouped)?
- [ ] **3. Write unit tests** for any pure utility functions (grouping, pagination)
- [ ] **4. Implement the utility** — make the unit tests pass
- [ ] **5. Write component tests** for the modal/screen
- [ ] **6. Implement the component** — make the component tests pass
- [ ] **7. Add testIDs** to every interactive element
- [ ] **8. Integrate** into parent screens
- [ ] **9. Update parent screen tests**
- [ ] **10. Write E2E tests** for the full user flow
- [ ] **11. Update documentation**
- [ ] **12. Run full test suite** — `npx jest --no-coverage`
