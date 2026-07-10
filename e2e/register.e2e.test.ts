/// <reference types="detox" />

describe('Register flow', () => {
  beforeAll(async () => {
    await device.launchApp({ newInstance: true });
  });

  beforeEach(async () => {
    await device.launchApp({ newInstance: true });
  });

  it('should navigate to Register from Login after storage selection', async () => {
    await element(by.id('storage-option-async-storage')).tap();
    await element(by.id('continue-button')).tap();
    await element(by.id('register-link')).tap();
    await expect(element(by.id('register-screen'))).toBeVisible();
  });

  it('should show validation error with empty fields', async () => {
    await element(by.id('storage-option-async-storage')).tap();
    await element(by.id('continue-button')).tap();
    await element(by.id('register-link')).tap();
    await element(by.id('register-button')).tap();
    await expect(element(by.text('Please fill in all fields.'))).toBeVisible();
  });

  it('should show error for invalid email', async () => {
    await element(by.id('storage-option-async-storage')).tap();
    await element(by.id('continue-button')).tap();
    await element(by.id('register-link')).tap();
    await element(by.id('register-email-input')).replaceText('not-an-email');
    await element(by.id('register-button')).tap();
    await expect(element(by.text('Please enter a valid email address.'))).toBeVisible();
  });

  it('should show error for short password', async () => {
    await element(by.id('storage-option-async-storage')).tap();
    await element(by.id('continue-button')).tap();
    await element(by.id('register-link')).tap();
    await element(by.id('register-password-input')).replaceText('123');
    await element(by.id('register-confirm-input')).replaceText('123');
    await element(by.id('register-button')).tap();
    await expect(element(by.text('Password must be at least 6 characters.'))).toBeVisible();
  });

  it('should show error when passwords do not match', async () => {
    await element(by.id('storage-option-async-storage')).tap();
    await element(by.id('continue-button')).tap();
    await element(by.id('register-link')).tap();
    await element(by.id('register-password-input')).replaceText('pass123');
    await element(by.id('register-confirm-input')).replaceText('different');
    await element(by.id('register-button')).tap();
    await expect(element(by.text('Passwords do not match.'))).toBeVisible();
  });
});
