import { Locator, Page } from '@playwright/test';
import { NewUser } from '../utils/testData';

/** Sign Up page at "/register". */
export class RegisterPage {
  readonly page: Page;
  readonly nameInput: Locator;
  readonly emailInput: Locator;
  readonly passwordInput: Locator;
  readonly phoneInput: Locator;
  readonly nidInput: Locator;
  readonly roleSelect: Locator;
  readonly submitButton: Locator;
  readonly successAlert: Locator;
  readonly errorAlert: Locator;

  constructor(page: Page) {
    this.page = page;
    this.nameInput = page.getByRole('textbox', { name: 'Full Name' });
    this.emailInput = page.getByRole('textbox', { name: 'Email Address' });
    this.passwordInput = page.getByRole('textbox', { name: 'Password' });
    this.phoneInput = page.getByRole('textbox', { name: 'Phone Number' });
    this.nidInput = page.getByRole('textbox', { name: /National ID/ });
    this.roleSelect = page.getByRole('combobox');
    this.submitButton = page.locator('form button[type="submit"]');
    this.successAlert = page.locator('.MuiAlert-standardSuccess, .MuiAlert-colorSuccess');
    this.errorAlert = page.locator('.MuiAlert-standardError, .MuiAlert-colorError');
  }

  async open(): Promise<void> {
    await this.page.goto('/register');
  }

  async selectRole(role: 'Customer' | 'Agent' | 'Merchant'): Promise<void> {
    await this.roleSelect.click();
    await this.page.getByRole('option', { name: new RegExp(role) }).click();
  }

  async register(user: NewUser): Promise<void> {
    await this.nameInput.fill(user.name);
    await this.emailInput.fill(user.email);
    await this.passwordInput.fill(user.password);
    await this.phoneInput.fill(user.phone);
    await this.nidInput.fill(user.nid);
    await this.selectRole(user.role);
    await this.submitButton.click();
  }
}
