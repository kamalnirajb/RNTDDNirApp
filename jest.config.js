module.exports = {
  preset: '@react-native/jest-preset',
  setupFilesAfterEnv: [
    '@testing-library/jest-native/extend-expect',
    '<rootDir>/jest.setup.language.ts',
  ],
  transformIgnorePatterns: [
    // Transform MSW and its ESM-only transitive dependencies so Babel
    // converts ES modules to CommonJS. All other node_modules are left
    // as-is for speed.
    'node_modules/(?!(react-native|@react-native|@react-navigation|react-native-gesture-handler|react-native-reanimated|react-native-safe-area-context|react-native-screens|@react-native-async-storage|react-native-image-picker|react-native-mmkv|msw|rettime|@open-draft|@mswjs|until-async)/)',
  ],
  // Also transform .mjs files — rettime and @open-draft/deferred-promise
  // ship exclusively as .mjs and would otherwise be skipped by babel-jest.
  transform: {
    '^.+\\.(js|ts|tsx|mjs)$': 'babel-jest',
  },
  testPathIgnorePatterns: ['/node_modules/', '/e2e/'],
  resolver: '<rootDir>/jest.resolver.js',
  moduleNameMapper: {
    'react-native-gesture-handler': '<rootDir>/__mocks__/react-native-gesture-handler.js',
    'react-native-config': '<rootDir>/__mocks__/react-native-config.js',
    'react-native-mmkv': '<rootDir>/__mocks__/react-native-mmkv.js',
    'react-native-sqlite-storage': '<rootDir>/__mocks__/react-native-sqlite-storage.js',
    '@react-native-google-signin/google-signin':
      '<rootDir>/__mocks__/@react-native-google-signin/google-signin.js',
    // msw/node has "react-native": null in its subpath exports, which prevents
    // resolution under the RN Haste environment. Map it directly to the CJS build.
    '^msw/node$': '<rootDir>/node_modules/msw/lib/node/index.js',
  },
};
