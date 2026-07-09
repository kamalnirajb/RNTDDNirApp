/// <reference types="detox" />

describe('Registration flow', () => {
  beforeAll(async () => {
    await device.launchApp({ newInstance: true });
  });

  beforeEach(async () => {
    await device.reloadReactNative();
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
    await element(by.id('register-name-input')).typeText('Test User');
    await element(by.id('register-username-input')).typeText('testuser');
    await element(by.id('register-email-input')).typeText('not-an-email');
    await element(by.id('register-password-input')).typeText('pass123');
    await element(by.id('register-screen')).scrollTo('bottom');
    await element(by.id('register-confirm-input')).typeText('pass123');
    await element(by.id('register-screen')).scrollTo('bottom');
    await element(by.id('register-button')).tap();
    await expect(element(by.text('Please enter a valid email address.'))).toBeVisible();
  });

  it('should show error for password too short', async () => {
    await element(by.id('register-link')).tap();
    await element(by.id('register-name-input')).typeText('Test User');
    await element(by.id('register-username-input')).typeText('testuser');
    await element(by.id('register-email-input')).typeText('test@example.com');
    await element(by.id('register-password-input')).typeText('ab');
    await element(by.id('register-screen')).scrollTo('bottom');
    await element(by.id('register-confirm-input')).typeText('ab');
    await element(by.id('register-screen')).scrollTo('bottom');
    await element(by.id('register-button')).tap();
    await expect(element(by.text('Password must be at least 6 characters.'))).toBeVisible();
  });

  it('should show error when passwords do not match', async () => {
    await element(by.id('register-link')).tap();
    await element(by.id('register-name-input')).typeText('Test User');
    await element(by.id('register-username-input')).typeText('testuser');
    await element(by.id('register-email-input')).typeText('test@example.com');
    await element(by.id('register-password-input')).typeText('pass123');
    await element(by.id('register-screen')).scrollTo('bottom');
    await element(by.id('register-confirm-input')).typeText('different');
    await element(by.id('register-screen')).scrollTo('bottom');
    await new Promise(r => setTimeout(r, 2000));
    await element(by.id('register-button')).tap();
    await expect(element(by.text('Passwords do not match.'))).toBeVisible();
  });
});
