// In-memory mock for @react-native-google-signin/google-signin

const GoogleSignin = {
  signIn: jest.fn().mockResolvedValue({ user: { id: 'mock-user-id', name: 'Mock User', email: 'mock@test.com' } }),
  signOut: jest.fn().mockResolvedValue(undefined),
  isSignedIn: jest.fn().mockResolvedValue(false),
  getTokens: jest.fn().mockResolvedValue({ accessToken: 'mock-access-token', idToken: 'mock-id-token' }),
  hasPlayServices: jest.fn().mockResolvedValue(true),
  configure: jest.fn(),
  addScopes: jest.fn().mockReturnThis(),
  signInSilently: jest.fn().mockResolvedValue({ user: { id: 'mock-user-id' } }),
};

const GoogleDrive = {
  accessToken: null as string | null,
  files: {
    list: jest.fn().mockResolvedValue({ files: [] }),
    get: jest.fn().mockResolvedValue(''),
    create: jest.fn().mockResolvedValue({ id: 'mock-file-id' }),
    update: jest.fn().mockResolvedValue({ id: 'mock-file-id' }),
  },
};

module.exports = { GoogleSignin, GoogleDrive };
