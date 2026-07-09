/// <reference types="detox" />

describe('Login flow', () => {
  beforeAll(async () => {
    await device.launchApp({ newInstance: true });
  });

  beforeEach(async () => {
    await device.reloadReactNative();
  });

  it('should show the login screen on launch', async () => {
    await expect(element(by.id('login-screen'))).toBeVisible();
  });

  it('should display Sign In button', async () => {
    await expect(element(by.id('sign-in-button'))).toBeVisible();
  });

  it('should show validation error when fields are empty', async () => {
    await element(by.id('sign-in-button')).tap();
    await expect(element(by.text('Please fill in all fields.'))).toBeVisible();
  });

  it('should show error for invalid credentials', async () => {
    await element(by.id('username-input')).typeText('nonexistent');
    await element(by.id('password-input')).typeText('wrong');
    await element(by.id('login-screen')).scrollTo('bottom');
    await element(by.id('sign-in-button')).tap();
    await expect(element(by.text('Invalid username or password.'))).toBeVisible();
  });

  it('should navigate to Register screen', async () => {
    await new Promise(r => setTimeout(r, 3000));
    await element(by.text('Sign Up')).tap();
    await expect(element(by.id('register-screen'))).toBeVisible();
  });

  it('should navigate back to Login from Register', async () => {
    await new Promise(r => setTimeout(r, 3000));
    await element(by.text('Sign Up')).tap();
    await expect(element(by.id('register-screen'))).toBeVisible();
    await element(by.text('Sign In')).tap();
    await expect(element(by.id('login-screen'))).toBeVisible();
  });
});
