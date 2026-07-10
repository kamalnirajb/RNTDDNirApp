/**
 * Tests for StorageContext / StorageProvider / useStorage
 *
 * We import the REAL implementations (not the global mock) by using
 * jest.unmock so these tests exercise real behaviour.
 */
import React from 'react';
import { render, act, waitFor } from '@testing-library/react-native';
import { Text } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Unmock the contexts for this test file — we want the real implementation
jest.unmock('../src/storage/StorageContext');
jest.unmock('../src/context/LanguageContext');

// Re-import after unmocking
import { StorageProvider, useStorage } from '../src/storage/StorageContext';
import { LanguageProvider } from '../src/context/LanguageContext';
import asyncStorageAdapter from '../src/storage/adapters/asyncStorageAdapter';

// Helper component that renders the current storage type
function StorageDisplay() {
  const { storageType, ready } = useStorage();
  return (
    <>
      <Text testID="storage-type">{storageType}</Text>
      <Text testID="ready">{ready ? 'yes' : 'no'}</Text>
    </>
  );
}

// Helper component that calls setStorageType on mount
function StorageSetter({ type }: { type: string }) {
  const { setStorageType } = useStorage();
  React.useEffect(() => {
    setStorageType(type as any);
  }, [type, setStorageType]);
  return null;
}

const renderWithProvider = (ui: React.ReactElement) =>
  render(
    <StorageProvider>
      <LanguageProvider>
        {ui}
      </LanguageProvider>
    </StorageProvider>,
  );

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
});

describe('StorageContext', () => {
  it('defaults to async-storage', async () => {
    const { getByTestId } = renderWithProvider(<StorageDisplay />);
    await waitFor(() => {
      expect(getByTestId('ready').props.children).toBe('yes');
    });
    expect(getByTestId('storage-type').props.children).toBe('async-storage');
  });

  it('marks as ready after loading preference', async () => {
    const { getByTestId } = renderWithProvider(<StorageDisplay />);
    await waitFor(() => {
      expect(getByTestId('ready').props.children).toBe('yes');
    });
  });

  it('setStorageType updates the storage type', async () => {
    const { getByTestId } = renderWithProvider(
      <>
        <StorageDisplay />
        <StorageSetter type="mmkv" />
      </>,
    );
    await waitFor(() => {
      expect(getByTestId('storage-type').props.children).toBe('mmkv');
    });
  });

  it('persists storage type to AsyncStorage', async () => {
    renderWithProvider(<StorageSetter type="mmkv" />);
    await waitFor(async () => {
      const stored = await AsyncStorage.getItem('storage_backend_preference');
      expect(stored).toBe('mmkv');
    });
  });

  it('loads persisted storage type on mount', async () => {
    await AsyncStorage.setItem('storage_backend_preference', 'mmkv');
    const { getByTestId } = renderWithProvider(<StorageDisplay />);
    await waitFor(() => {
      expect(getByTestId('storage-type').props.children).toBe('mmkv');
    });
  });

  it('provides a working adapter', async () => {
    let adapterResult: any = null;
    function AdapterTest() {
      const { adapter } = useStorage();
      React.useEffect(() => {
        adapter.setItem('test-key', 'test-value').then(() => {
          adapter.getItem('test-key').then(val => {
            adapterResult = val;
          });
        });
      }, [adapter]);
      return null;
    }

    renderWithProvider(<AdapterTest />);
    await waitFor(() => {
      expect(adapterResult).toBe('test-value');
    });
  });
});
