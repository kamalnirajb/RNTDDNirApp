/// <reference types="detox" />

describe('Home screen', () => {
  beforeAll(async () => {
    await device.launchApp({ newInstance: true });
  });

  beforeEach(async () => {
    await device.reloadReactNative();
  });

  it('should navigate to Home after successful login', async () => {
    await element(by.id('register-link')).tap();
    await element(by.id('register-name-input')).typeText('Test User');
    await element(by.id('register-username-input')).typeText('e2euser');
    await element(by.id('register-email-input')).typeText('e2e@example.com');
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
    await element(by.id('username-input')).typeText('e2euser');
    await element(by.id('password-input')).typeText('pass123');
    await element(by.id('sign-in-button')).tap();
    await expect(element(by.id('home-screen'))).toBeVisible();
  });

  it('should display user info on home screen', async () => {
    await element(by.id('register-link')).tap();
    await element(by.id('register-name-input')).typeText('Test User');
    await element(by.id('register-username-input')).typeText('e2euser2');
    await element(by.id('register-email-input')).typeText('e2e2@example.com');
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
    await element(by.id('username-input')).typeText('e2euser2');
    await element(by.id('password-input')).typeText('pass123');
    await element(by.id('sign-in-button')).tap();

    await expect(element(by.id('home-screen'))).toBeVisible();
    await expect(element(by.text('Welcome back,'))).toBeVisible();
    await expect(element(by.text('Test User'))).toBeVisible();
  });
});
