/// <reference types="detox" />

describe('Profile screen', () => {
  beforeAll(async () => {
    await device.launchApp({ newInstance: true });
  });

  beforeEach(async () => {
    await device.launchApp({ newInstance: true });
  });

  it('should navigate to Profile via home screen button', async () => {
    await element(by.id('register-link')).tap();
    await element(by.id('register-name-input')).replaceText('Profile User');
    await element(by.id('register-username-input')).replaceText('profileuser');
    await element(by.id('register-email-input')).replaceText('profile@example.com');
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
    await element(by.id('username-input')).replaceText('profileuser');
    await element(by.id('password-input')).replaceText('pass123');
    await element(by.id('sign-in-button')).tap();
    await expect(element(by.id('home-screen'))).toBeVisible();

    await element(by.id('profile-icon-btn')).tap();
    await expect(element(by.id('phone-input'))).toBeVisible();
  });

  it('should save profile changes', async () => {
    await element(by.id('register-link')).tap();
    await element(by.id('register-name-input')).replaceText('Editor User');
    await element(by.id('register-username-input')).replaceText('editoruser');
    await element(by.id('register-email-input')).replaceText('editor@example.com');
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
    await element(by.id('username-input')).replaceText('editoruser');
    await element(by.id('password-input')).replaceText('pass123');
    await element(by.id('sign-in-button')).tap();
    await expect(element(by.id('home-screen'))).toBeVisible();

    await element(by.id('profile-icon-btn')).tap();
    await expect(element(by.id('phone-input'))).toBeVisible();

    await element(by.id('phone-input')).replaceText('412345678');
    await element(by.id('address-line1')).replaceText('12 Main Street');
    await element(by.id('address-line2')).replaceText('Surry Hills');
    await element(by.id('address-line3')).replaceText('Sydney');
    await element(by.id('pincode-input')).replaceText('2010');

    await element(by.id('save-profile-btn')).tap();
    await expect(element(by.text('Profile updated successfully.'))).toBeVisible();
  });
});
