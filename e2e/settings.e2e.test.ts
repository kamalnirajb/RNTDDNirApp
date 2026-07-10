/// <reference types="detox" />

describe('Settings screen', () => {
  beforeAll(async () => {
    await device.launchApp({ newInstance: true });
  });

  beforeEach(async () => {
    await device.launchApp({ newInstance: true });
  });

  it('should navigate to Settings after login with storage selection', async () => {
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

    // Navigate to Settings (the gear icon in header)
    // Settings is accessed via the header right button
    await element(by.id('settings-icon-btn')).tap();
    await expect(element(by.id('settings-screen'))).toBeVisible();
  });

  it('should display user info on settings screen', async () => {
    // Select storage
    await element(by.id('storage-option-async-storage')).tap();
    await element(by.id('continue-button')).tap();

    // Register + Login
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
    await element(by.id('sign-in-link')).tap();
    await element(by.id('username-input')).replaceText('e2euser');
    await element(by.id('password-input')).replaceText('pass123');
    await element(by.id('sign-in-button')).tap();
    await expect(element(by.id('home-screen'))).toBeVisible();

    // Navigate to Settings
    await element(by.id('settings-icon-btn')).tap();
    await expect(element(by.id('settings-screen'))).toBeVisible();
    await expect(element(by.text('Test User'))).toBeVisible();
  });

  it('should display language options on settings screen', async () => {
    // Select storage
    await element(by.id('storage-option-async-storage')).tap();
    await element(by.id('continue-button')).tap();

    // Register + Login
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
    await element(by.id('sign-in-link')).tap();
    await element(by.id('username-input')).replaceText('e2euser');
    await element(by.id('password-input')).replaceText('pass123');
    await element(by.id('sign-in-button')).tap();
    await expect(element(by.id('home-screen'))).toBeVisible();

    // Navigate to Settings
    await element(by.id('settings-icon-btn')).tap();
    await expect(element(by.id('settings-screen'))).toBeVisible();
    await expect(element(by.id('language-option-en'))).toBeVisible();
  });
});
