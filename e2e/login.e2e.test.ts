/// <reference types="detox" />

describe('Login flow', () => {
  beforeAll(async () => {
    await device.launchApp({ newInstance: true });
  });

  beforeEach(async () => {
    await device.launchApp({ newInstance: true });
  });

  it('should show the storage selection screen on launch', async () => {
    await expect(element(by.id('storage-selection-screen'))).toBeVisible();
  });

  it('should navigate to Login after selecting a storage backend', async () => {
    await element(by.id('storage-option-async-storage')).tap();
    await element(by.id('continue-button')).tap();
    await expect(element(by.id('login-screen'))).toBeVisible();
  });

  it('should show the login screen after storage selection', async () => {
    await element(by.id('storage-option-async-storage')).tap();
    await element(by.id('continue-button')).tap();
    await expect(element(by.id('sign-in-button'))).toBeVisible();
  });

  it('should show validation error when fields are empty', async () => {
    await element(by.id('storage-option-async-storage')).tap();
    await element(by.id('continue-button')).tap();
    await element(by.id('sign-in-button')).tap();
    await expect(element(by.text('Please fill in all fields.'))).toBeVisible();
  });

  it('should show error for invalid credentials', async () => {
    await element(by.id('storage-option-async-storage')).tap();
    await element(by.id('continue-button')).tap();
    await element(by.id('username-input')).replaceText('nonexistent');
    await element(by.id('password-input')).replaceText('wrong');
    await element(by.id('sign-in-button')).tap();
    await expect(element(by.text('Invalid username or password.'))).toBeVisible();
  });

  it('should navigate to Register screen', async () => {
    await element(by.id('storage-option-async-storage')).tap();
    await element(by.id('continue-button')).tap();
    await new Promise(r => setTimeout(r, 500));
    await element(by.id('register-link')).tap();
    await expect(element(by.id('register-screen'))).toBeVisible();
  });

  it('should navigate back to Login from Register', async () => {
    await element(by.id('storage-option-async-storage')).tap();
    await element(by.id('continue-button')).tap();
    await new Promise(r => setTimeout(r, 500));
    await element(by.id('register-link')).tap();
    await expect(element(by.id('register-screen'))).toBeVisible();
    await element(by.id('register-screen')).scrollTo('bottom');
    await element(by.id('sign-in-link')).tap();
    await expect(element(by.id('login-screen'))).toBeVisible();
  });
});
