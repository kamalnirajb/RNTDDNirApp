/// <reference types="detox" />

describe('Registration flow', () => {
  beforeAll(async () => {
    await device.launchApp({ newInstance: true });
  });

  beforeEach(async () => {
    await device.launchApp({ newInstance: true });
  });

  it('should navigate to Register screen from Login', async () => {
    await element(by.id('register-link')).tap();
    await expect(element(by.id('register-screen'))).toBeVisible();
  });

  it('should show validation error when creating account with empty fields', async () => {
    await element(by.id('register-link')).tap();
    await element(by.id('register-button')).tap();
    await expect(element(by.text('Please fill in all fields.'))).toBeVisible();
  });

  it('should show error for invalid email', async () => {
    await element(by.id('register-link')).tap();
    await element(by.id('register-name-input')).replaceText('Test User');
    await element(by.id('register-username-input')).replaceText('testuser');
    await element(by.id('register-email-input')).replaceText('not-an-email');
    await element(by.id('register-password-input')).replaceText('pass123');
    await element(by.id('register-name-input')).tap();
    await element(by.id('register-confirm-input')).replaceText('pass123');
    await element(by.id('register-button')).tap();
    await expect(element(by.text('Please enter a valid email address.'))).toBeVisible();
  });

  it('should show error for password too short', async () => {
    await element(by.id('register-link')).tap();
    await element(by.id('register-name-input')).replaceText('Test User');
    await element(by.id('register-username-input')).replaceText('testuser');
    await element(by.id('register-email-input')).replaceText('test@example.com');
    await element(by.id('register-password-input')).replaceText('ab');
    await element(by.id('register-name-input')).tap();
    await element(by.id('register-confirm-input')).replaceText('ab');
    await element(by.id('register-button')).tap();
    await expect(element(by.text('Password must be at least 6 characters.'))).toBeVisible();
  });

  it('should show error when passwords do not match', async () => {
    await element(by.id('register-link')).tap();
    await element(by.id('register-name-input')).replaceText('Test User');
    await element(by.id('register-username-input')).replaceText('testuser');
    await element(by.id('register-email-input')).replaceText('test@example.com');
    await element(by.id('register-password-input')).replaceText('pass123');
    await element(by.id('register-name-input')).tap();
    await element(by.id('register-confirm-input')).replaceText('different');
    await new Promise(r => setTimeout(r, 2000));
    await element(by.id('register-button')).tap();
    await expect(element(by.text('Passwords do not match.'))).toBeVisible();
  });
});
