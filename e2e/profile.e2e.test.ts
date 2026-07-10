/// <reference types="detox" />

describe('Profile screen', () => {
  beforeAll(async () => {
    await device.launchApp({ newInstance: true });
  });

  beforeEach(async () => {
    await device.launchApp({ newInstance: true });
  });

  it('should navigate to Profile after login with storage selection', async () => {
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

    // Navigate to Profile
    await element(by.id('profile-icon-btn')).tap();
    await expect(element(by.id('profile-screen'))).toBeVisible();
  });

  it('should display profile form fields', async () => {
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

    // Navigate to Profile
    await element(by.id('profile-icon-btn')).tap();
    await expect(element(by.id('profile-screen'))).toBeVisible();
    await expect(element(by.id('phone-input'))).toBeVisible();
    await expect(element(by.id('address-line1'))).toBeVisible();
    await expect(element(by.id('pincode-input'))).toBeVisible();
  });

  it('should save profile changes', async () => {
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

    // Navigate to Profile
    await element(by.id('profile-icon-btn')).tap();
    await expect(element(by.id('profile-screen'))).toBeVisible();

    // Edit and save
    await element(by.id('phone-input')).replaceText('499999999');
    await element(by.id('pincode-input')).replaceText('3000');
    await element(by.id('save-profile-btn')).tap();
    await expect(element(by.text('Saved'))).toBeVisible();
  });
});
