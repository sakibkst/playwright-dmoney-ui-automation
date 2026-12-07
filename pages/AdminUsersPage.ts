import { Locator, Page, expect } from '@playwright/test';
import { BasePage } from './BasePage';

export interface UserRow {
  id: string;
  name: string;
  email: string;
  phone: string;
  balance: string;
  role: string;
  status: string;
}

/** Admin "User List" page at "/admin/users". */
export class AdminUsersPage extends BasePage {
  readonly heading: Locator;
  readonly searchTypeSelect: Locator;
  readonly searchInput: Locator;
  readonly searchButton: Locator;
  readonly table: Locator;
  readonly bodyRows: Locator;

  constructor(page: Page) {
    super(page);
    this.heading = page.getByRole('heading', { name: 'User List' });
    this.searchTypeSelect = page.getByRole('main').getByRole('combobox').first();
    this.searchInput = page.getByRole('main').getByRole('textbox').first();
    this.searchButton = page.getByRole('button', { name: 'Search', exact: true });
    this.table = page.getByRole('main').getByRole('table');
    this.bodyRows = this.table.locator('tbody tr');
  }

  async open(): Promise<void> {
    await this.page.goto('/admin/users');
    await expect(this.heading).toBeVisible();
  }

  async searchByEmail(email: string): Promise<void> {
    await this.searchTypeSelect.click();
    await this.page.getByRole('option', { name: 'Search by Email' }).click();
    await this.searchInput.fill(email);
    await this.searchButton.click();
    await expect(this.rowByEmail(email)).toBeVisible();
  }

  rowByEmail(email: string): Locator {
    return this.bodyRows.filter({ has: this.page.getByRole('cell', { name: email, exact: true }) });
  }

  async getRow(email: string): Promise<UserRow> {
    const cells = this.rowByEmail(email).getByRole('cell');
    const text = async (i: number) => (await cells.nth(i).innerText()).trim();
    return {
      id: await text(0),
      name: await text(1),
      email: await text(2),
      phone: await text(3),
      balance: await text(4),
      role: await text(5),
      status: await text(6),
    };
  }

  async viewUser(email: string): Promise<void> {
    await this.rowByEmail(email).getByRole('button', { name: 'View' }).click();
    await this.page.waitForURL(/\/admin\/users\/\d+$/);
  }
}
