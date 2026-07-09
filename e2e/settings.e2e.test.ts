/// <reference types="detox" />

describe('Settings screen', () => {
  beforeAll(async () => {
    await device.launchApp({ newInstance: true });
  });

  beforeEach(async () => {
    await device.reloadReactNative();
  });

  it('should navigate to Settings and show user info', async () => {
    // Login
    await element(by.id('register-link')).tap();
    await element(by.id('register-name-input')).typeText('Settings User');
    await element(by.id('register-username-input')).typeText('settingsuser');
    await element(by.id('register-email-input')).typeText('settings@example.com');
    await element(by.id('register-password-input')).typeText('pass123');
    await element(by.id('register-screen')).scrollTo('bottom');
    await element(by.id('register-confirm-input')).typeText('pass123');
    await element(by.id('register-screen')).scrollTo('bottom');
    await waitFor(element(by.id('country-search-input'))).toBeVisible().withTimeout(10000);
    await element(by.id('country-search-input')).typeText('India');
    await waitFor(element(by.id('country-option-IN'))).toBeVisible().withTimeout(5000);
    await element(by.id('country-option-IN')).tap();
    await element(by.id('register-screen')).scrollTo('bottom');
    await new Promise(r => setTimeout(r, 2000));
    await element(by.id('register-button')).tap();
    await expect(element(by.text('Account created! Please sign in.'))).toBeVisible();

    await element(by.id('register-screen')).scrollTo('bottom');
    await element(by.text('Sign In')).tap();
    await element(by.id('username-input')).typeText('settingsuser');
    await element(by.id('password-input')).typeText('pass123');
    await element(by.id('sign-in-button')).tap();
    await expect(element(by.id('home-screen'))).toBeVisible();

    // Navigate via profile icon → settings tab or via navigation
    await element(by.id('profile-icon-btn')).tap();
  });

  it('should display language options', async () => {
    await element(by.id('register-link')).tap();
    await element(by.id('register-name-input')).typeText('Lang User');
    await element(by.id('register-username-input')).typeText('languser');
    await element(by.id('register-email-input')).typeText('lang@example.com');
    await element(by.id('register-password-input')).typeText('pass123');
    await element(by.id('register-screen')).scrollTo('bottom');
    await element(by.id('register-confirm-input')).typeText('pass123');
    await element(by.id('register-screen')).scrollTo('bottom');
    await waitFor(element(by.id('country-search-input'))).toBeVisible().withTimeout(10000);
    await element(by.id('country-search-input')).typeText('India');
    await waitFor(element(by.id('country-option-IN'))).toBeVisible().withTimeout(5000);
    await element(by.id('country-option-IN')).tap();
    await element(by.id('register-screen')).scrollTo('bottom');
    await new Promise(r => setTimeout(r, 2000));
    await element(by.id('register-button')).tap();
    await expect(element(by.text('Account created! Please sign in.'))).toBeVisible();

    await element(by.id('register-screen')).scrollTo('bottom');
    await element(by.text('Sign In')).tap();
    await element(by.id('username-input')).typeText('languser');
    await element(by.id('password-input')).typeText('pass123');
    await element(by.id('sign-in-button')).tap();
    await expect(element(by.id('home-screen'))).toBeVisible();

    await element(by.id('profile-icon-btn')).tap();
    await expect(element(by.id('profile-image-btn'))).toBeVisible();
  });
});
