import React from 'react';
import { render, fireEvent, waitFor, screen } from '@testing-library/react-native';
import CountryPickerModal from '../src/components/CountryPickerModal';
import type { CountryWithRegion } from '../src/api/countriesApi';

const MOCK_COUNTRIES: CountryWithRegion[] = [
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

  it('filters by country code', async () => {
    render(<CountryPickerModal {...defaultProps} />);
    fireEvent.changeText(screen.getByTestId('country-picker-search'), 'JP');
    await waitFor(() => {
      expect(screen.getByTestId('country-item-JP')).toBeTruthy();
      expect(screen.queryByTestId('country-item-IN')).toBeNull();
    });
  });

  it('calls onSelect when a country is tapped', () => {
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
    expect(screen.queryByTestId('country-picker-flatlist')).toBeNull();
  });

  it('highlights the currently selected country', () => {
    render(<CountryPickerModal {...defaultProps} selectedCountry="India" />);
    expect(screen.getByTestId('country-item-IN')).toBeTruthy();
    expect(screen.getByTestId('selected-check-IN')).toBeTruthy();
  });

  it('shows country count in FlatList mode', () => {
    render(<CountryPickerModal {...defaultProps} />);
    expect(screen.getByText('5 countries')).toBeTruthy();
  });

  it('shows singular "country" for single result', async () => {
    render(<CountryPickerModal {...defaultProps} />);
    fireEvent.changeText(screen.getByTestId('country-picker-search'), 'India');
    await waitFor(() => {
      expect(screen.getByText('1 country')).toBeTruthy();
    });
  });

  it('shows "No countries found" when search yields no results', async () => {
    render(<CountryPickerModal {...defaultProps} />);
    fireEvent.changeText(screen.getByTestId('country-picker-search'), 'zzzzz');
    await waitFor(() => {
      expect(screen.getByText('No countries found')).toBeTruthy();
    });
  });
});
