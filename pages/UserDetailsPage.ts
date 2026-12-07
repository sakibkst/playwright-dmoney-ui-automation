import { Locator, Page, expect } from '@playwright/test';
import { BasePage } from './BasePage';

export type AccountStatus = 'Active' | 'Pending' | 'Suspended';

/** Admin user details page at "/admin/users/:id". */
export class UserDetailsPage extends BasePage {
  readonly editButton: Locator;
  readonly saveButton: Locator;
  readonly statusSelect: Locator;
  readonly statusChip: Locator;
  readonly emailInput: Locator;
  readonly snackbar: Locator;

  constructor(page: Page) {
    super(page);
    this.editButton = page.getByRole('button', { name: 'Edit User' });
    this.saveButton = page.getByRole('button', { name: /Save Changes/ });
    this.statusSelect = page
      .locator('.MuiFormControl-root')
      .filter({ hasText: 'Account Status' })
      .getByRole('combobox');
    this.statusChip = page.locator('main .MuiChip-root').filter({ hasText: /^(ACTIVE|PENDING|SUSPENDED)$/ });
    this.emailInput = page.getByRole('textbox', { name: 'Email Address' });
    this.snackbar = page.locator('.MuiSnackbar-root');
  }

  async changeStatus(status: AccountStatus): Promise<void> {
    await this.editButton.click();
    await this.statusSelect.click();
    await this.page.getByRole('option', { name: new RegExp(status) }).click();
    await this.saveButton.click();
    await expect(this.snackbar).toContainText('User updated successfully');
  }
}
