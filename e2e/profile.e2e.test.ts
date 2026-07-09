/// <reference types="detox" />

describe('Profile screen', () => {
  beforeAll(async () => {
    await device.launchApp({ newInstance: true });
  });

  beforeEach(async () => {
    await device.reloadReactNative();
  });

  it('should navigate to Profile via home screen button', async () => {
    // Login first
    await element(by.id('register-link')).tap();
    await element(by.id('register-name-input')).typeText('Profile User');
    await element(by.id('register-username-input')).typeText('profileuser');
    await element(by.id('register-email-input')).typeText('profile@example.com');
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
    await element(by.id('username-input')).typeText('profileuser');
    await element(by.id('password-input')).typeText('pass123');
    await element(by.id('sign-in-button')).tap();
    await expect(element(by.id('home-screen'))).toBeVisible();

    // Tap profile icon
    await element(by.id('profile-icon-btn')).tap();
    await expect(element(by.id('phone-input'))).toBeVisible();
  });

  it('should save profile changes', async () => {
    // Login first
    await element(by.id('register-link')).tap();
    await element(by.id('register-name-input')).typeText('Editor User');
    await element(by.id('register-username-input')).typeText('editoruser');
    await element(by.id('register-email-input')).typeText('editor@example.com');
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
    await element(by.id('username-input')).typeText('editoruser');
    await element(by.id('password-input')).typeText('pass123');
    await element(by.id('sign-in-button')).tap();
    await expect(element(by.id('home-screen'))).toBeVisible();

    // Navigate to profile
    await element(by.id('profile-icon-btn')).tap();
    await expect(element(by.id('phone-input'))).toBeVisible();

    // Fill in profile fields
    await element(by.id('phone-input')).typeText('412345678');
    await element(by.id('address-line1')).typeText('12 Main Street');
    await element(by.id('address-line2')).typeText('Surry Hills');
    await element(by.id('address-line3')).typeText('Sydney');
    await element(by.id('pincode-input')).typeText('2010');

    // Save
    await element(by.id('save-profile-btn')).tap();
    await expect(element(by.text('Profile updated successfully.'))).toBeVisible();
  });
});
