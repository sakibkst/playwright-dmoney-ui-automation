import { Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage';

/** "Change Password" page at "/change-password", opened from the user menu. */
export class ChangePasswordPage extends BasePage {
  readonly newPasswordInput: Locator;
  readonly confirmPasswordInput: Locator;
  readonly submitButton: Locator;
  readonly successAlert: Locator;
  readonly errorAlert: Locator;

  constructor(page: Page) {
    super(page);
    this.newPasswordInput = page.getByRole('textbox', { name: 'New Password', exact: true });
    this.confirmPasswordInput = page.getByRole('textbox', { name: 'Confirm New Password' });
    this.submitButton = page.getByRole('main').locator('button[type="submit"]');
    this.successAlert = page.locator('.MuiAlert-standardSuccess, .MuiAlert-colorSuccess');
    this.errorAlert = page.locator('.MuiAlert-standardError, .MuiAlert-colorError');
  }

  async changePassword(newPassword: string, confirmPassword: string = newPassword): Promise<void> {
    await this.newPasswordInput.fill(newPassword);
    await this.confirmPasswordInput.fill(confirmPassword);
    await this.submitButton.click();
  }
}
