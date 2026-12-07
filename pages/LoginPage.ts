import { Locator, Page, expect } from '@playwright/test';
import { ENV } from '../utils/env';

/**
 * Login page at "/login".
 * Admin and SYSTEM get a token right away. Agents, Customers and Merchants
 * get a second OTP step. The page is opened with `?env=dev` so the dev OTP
 * from `.env` is accepted.
 */
export class LoginPage {
  readonly page: Page;
  readonly identifierInput: Locator;
  readonly passwordInput: Locator;
  readonly loginButton: Locator;
  readonly otpInput: Locator;
  readonly verifyOtpButton: Locator;
  readonly errorAlert: Locator;
  readonly heading: Locator;

  constructor(page: Page) {
    this.page = page;
    this.identifierInput = page.getByRole('textbox', { name: 'Email or Phone Number' });
    this.passwordInput = page.getByRole('textbox', { name: 'Password' });
    this.loginButton = page.getByRole('button', { name: /Login/ });
    this.otpInput = page.getByRole('textbox', { name: /Enter 4-Digit OTP/ });
    this.verifyOtpButton = page.getByRole('button', { name: /Verify OTP/ });
    this.errorAlert = page.locator('.MuiAlert-standardError, .MuiAlert-colorError');
    this.heading = page.getByText('Welcome Back');
  }

  async open(): Promise<void> {
    await this.page.goto('/login?env=dev');
    await expect(this.identifierInput).toBeVisible();
  }

  /** Step 1: submit email and password. */
  async submitCredentials(identifier: string, password: string): Promise<void> {
    await this.identifierInput.fill(identifier);
    await this.passwordInput.fill(password);
    await this.loginButton.click();
  }

  /** Step 2: submit the OTP. */
  async submitOtp(otp: string): Promise<void> {
    await expect(this.otpInput).toBeVisible();
    await this.otpInput.fill(otp);
    await this.verifyOtpButton.click();
  }

  /** Login for Admin and SYSTEM (no OTP). Waits for the profile page. */
  async loginWithoutOtp(identifier: string, password: string): Promise<void> {
    await this.open();
    await this.submitCredentials(identifier, password);
    await this.page.waitForURL('**/profile');
  }

  /** Login for Agent, Customer and Merchant (with OTP). Waits for the profile page. */
  async loginWithOtp(identifier: string, password: string, otp: string = ENV.defaultOtp): Promise<void> {
    await this.open();
    await this.submitCredentials(identifier, password);
    await this.submitOtp(otp);
    await this.page.waitForURL('**/profile');
  }
}
