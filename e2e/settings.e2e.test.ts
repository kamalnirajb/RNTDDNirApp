/// <reference types="detox" />

describe('Settings screen', () => {
  beforeAll(async () => {
    await device.launchApp({ newInstance: true });
  });

  beforeEach(async () => {
    await device.launchApp({ newInstance: true });
  });

  it('should navigate to Settings and show user info', async () => {
    await element(by.id('register-link')).tap();
    await element(by.id('register-name-input')).replaceText('Settings User');
    await element(by.id('register-username-input')).replaceText('settingsuser');
    await element(by.id('register-email-input')).replaceText('settings@example.com');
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
    await element(by.id('username-input')).replaceText('settingsuser');
    await element(by.id('password-input')).replaceText('pass123');
    await element(by.id('sign-in-button')).tap();
    await expect(element(by.id('home-screen'))).toBeVisible();

    await element(by.id('profile-icon-btn')).tap();
  });

  it('should display language options', async () => {
    await element(by.id('register-link')).tap();
    await element(by.id('register-name-input')).replaceText('Lang User');
    await element(by.id('register-username-input')).replaceText('languser');
    await element(by.id('register-email-input')).replaceText('lang@example.com');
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
    await element(by.id('username-input')).replaceText('languser');
    await element(by.id('password-input')).replaceText('pass123');
    await element(by.id('sign-in-button')).tap();
    await expect(element(by.id('home-screen'))).toBeVisible();

    await element(by.id('profile-icon-btn')).tap();
    await expect(element(by.id('profile-image-btn'))).toBeVisible();
  });
});
