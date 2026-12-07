import { Locator, Page, expect } from '@playwright/test';
import { BasePage } from './BasePage';

export type StatementRow = Record<string, string>;

/** "Self Statement" page for Agents at "/agent/self-statement". */
export class SelfStatementPage extends BasePage {
  readonly fromDateInput: Locator;
  readonly toDateInput: Locator;
  readonly table: Locator;
  readonly headerCells: Locator;
  readonly bodyRows: Locator;
  readonly nextPageButton: Locator;
  readonly summary: Locator;

  constructor(page: Page) {
    super(page);
    this.fromDateInput = page.getByLabel('From Date');
    this.toDateInput = page.getByLabel('To Date');
    this.table = page.getByRole('main').getByRole('table');
    this.headerCells = this.table.locator('thead th');
    this.bodyRows = this.table.locator('tbody tr');
    this.nextPageButton = page.getByRole('button', { name: 'Go to next page' });
    this.summary = page.getByText(/total transaction\(s\)/);
  }

  async open(): Promise<void> {
    await this.page.goto('/agent/self-statement');
    await this.waitForTable();
  }

  async waitForTable(): Promise<void> {
    await expect(this.table).toBeVisible();
    await expect(this.headerCells.first()).toHaveText('Transaction ID');
  }

  /** Dates use the YYYY-MM-DD format. */
  async setDateRange(from: string, to: string): Promise<void> {
    await this.fromDateInput.fill(from);
    await this.toDateInput.fill(to);
    await this.waitForTable();
  }

  /**
   * Shows every transaction up to today. The page's default "today" comes
   * from the UTC date, so before 06:00 Bangladesh time it hides today's
   * transactions. Setting the range explicitly avoids that.
   */
  async showAllTransactions(today: string): Promise<void> {
    await this.setDateRange('2020-01-01', today);
  }

  async getHeaders(): Promise<string[]> {
    return (await this.headerCells.allInnerTexts()).map((h) => h.trim());
  }

  /** Reads the rows on the current page. Skips the "No transactions found" row. */
  async getRowsOnCurrentPage(): Promise<StatementRow[]> {
    const headers = await this.getHeaders();
    const rows: StatementRow[] = [];
    for (const row of await this.bodyRows.all()) {
      const cells = (await row.locator('td').allInnerTexts()).map((c) => c.trim());
      if (cells.length !== headers.length) continue;
      rows.push(Object.fromEntries(headers.map((h, i) => [h, cells[i]])));
    }
    return rows;
  }

  /** Reads every row from every page of the statement table. */
  async extractAllRows(): Promise<StatementRow[]> {
    const all: StatementRow[] = [];
    while (true) {
      await this.waitForTable();
      all.push(...(await this.getRowsOnCurrentPage()));
      if (!(await this.nextPageButton.isVisible()) || (await this.nextPageButton.isDisabled())) break;
      const firstRowBefore = await this.bodyRows.first().innerText();
      await this.nextPageButton.click();
      await expect(this.bodyRows.first()).not.toHaveText(firstRowBefore);
    }
    return all;
  }

  rowByTransactionId(trnxId: string): Locator {
    return this.bodyRows.filter({ has: this.page.getByRole('cell', { name: trnxId, exact: true }) });
  }
}
