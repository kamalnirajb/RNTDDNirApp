/// <reference types="detox" />

describe('Home screen', () => {
  beforeAll(async () => {
    await device.launchApp({ newInstance: true });
  });

  beforeEach(async () => {
    await device.launchApp({ newInstance: true });
  });

  it('should navigate to Home after successful login', async () => {
    // Select storage
    await element(by.id('storage-option-async-storage')).tap();
    await element(by.id('continue-button')).tap();

    // Register
    await element(by.id('register-link')).tap();
    await element(by.id('register-name-input')).replaceText('Test User');
    await element(by.id('register-username-input')).replaceText('e2euser');
    await element(by.id('register-email-input')).replaceText('e2e@example.com');
    await element(by.id('register-password-input')).replaceText('pass123');
    await element(by.id('register-name-input')).tap();
    await element(by.id('register-confirm-input')).replaceText('pass123');
    await waitFor(element(by.id('country-search-input'))).toBeVisible().withTimeout(10000);
    await element(by.id('country-search-input')).replaceText('India');
    await waitFor(element(by.id('country-option-IN'))).toBeVisible().withTimeout(5000);
    await element(by.id('country-option-IN')).tap();
    await new Promise(r => setTimeout(r, 2000));
    await element(by.id('register-screen')).scrollTo('bottom');
    await element(by.id('register-button')).tap();
    await expect(element(by.text('Account created! Please sign in.'))).toBeVisible();

    // Login
    await element(by.id('sign-in-link')).tap();
    await element(by.id('username-input')).replaceText('e2euser');
    await element(by.id('password-input')).replaceText('pass123');
    await element(by.id('sign-in-button')).tap();
    await expect(element(by.id('home-screen'))).toBeVisible();
  });

  it('should display user info on home screen', async () => {
    // Select storage
    await element(by.id('storage-option-async-storage')).tap();
    await element(by.id('continue-button')).tap();

    // Register
    await element(by.id('register-link')).tap();
    await element(by.id('register-name-input')).replaceText('Test User');
    await element(by.id('register-username-input')).replaceText('e2euser2');
    await element(by.id('register-email-input')).replaceText('e2e2@example.com');
    await element(by.id('register-password-input')).replaceText('pass123');
    await element(by.id('register-name-input')).tap();
    await element(by.id('register-confirm-input')).replaceText('pass123');
    await waitFor(element(by.id('country-search-input'))).toBeVisible().withTimeout(10000);
    await element(by.id('country-search-input')).replaceText('India');
    await waitFor(element(by.id('country-option-IN'))).toBeVisible().withTimeout(5000);
    await element(by.id('country-option-IN')).tap();
    await new Promise(r => setTimeout(r, 2000));
    await element(by.id('register-screen')).scrollTo('bottom');
    await element(by.id('register-button')).tap();
    await expect(element(by.text('Account created! Please sign in.'))).toBeVisible();

    // Login
    await element(by.id('sign-in-link')).tap();
    await element(by.id('username-input')).replaceText('e2euser2');
    await element(by.id('password-input')).replaceText('pass123');
    await element(by.id('sign-in-button')).tap();

    // Verify
    await expect(element(by.id('home-screen'))).toBeVisible();
    await expect(element(by.text('Welcome back,'))).toBeVisible();
    await expect(element(by.text('Test User'))).toBeVisible();
  });
});
