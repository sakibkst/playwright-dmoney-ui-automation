import { Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage';

/** "My Profile" page at "/profile". Every role lands here after login. */
export class ProfilePage extends BasePage {
  readonly fullNameInput: Locator;
  readonly emailInput: Locator;
  readonly phoneInput: Locator;
  readonly roleInput: Locator;
  readonly balanceInput: Locator;
  readonly accountStatus: Locator;

  constructor(page: Page) {
    super(page);
    this.fullNameInput = page.getByRole('textbox', { name: 'Full Name' });
    this.emailInput = page.getByRole('textbox', { name: 'Email Address' });
    this.phoneInput = page.getByRole('textbox', { name: 'Phone Number' });
    this.roleInput = page.getByRole('textbox', { name: 'Role' });
    this.balanceInput = page.getByRole('textbox', { name: 'Current Balance (BDT)' });
    this.accountStatus = page.getByText('Account Status').locator('xpath=following-sibling::*[1]');
  }

  async open(): Promise<void> {
    await this.page.goto('/profile');
  }

  async getBalance(): Promise<number> {
    return Number(await this.balanceInput.inputValue());
  }
}
