import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import AppNavigator from './src/navigation/AppNavigator';
import { LanguageProvider } from './src/context/LanguageContext';
import { StorageProvider } from './src/storage/StorageContext';

export default function App() {
  return (
    <SafeAreaProvider>
      <StorageProvider>
        <LanguageProvider>
          <AppNavigator />
        </LanguageProvider>
      </StorageProvider>
    </SafeAreaProvider>
  );
}
