import { Locator, Page, expect } from '@playwright/test';
import { BasePage } from './BasePage';

/**
 * Agent "Cash In" page at "/agent/cash-in".
 * The SYSTEM account is an Agent too. It uses this page to fund Agents.
 */
export class CashInPage extends BasePage {
  readonly heading: Locator;
  readonly receiverPhoneInput: Locator;
  readonly amountInput: Locator;
  readonly submitButton: Locator;
  readonly successAlert: Locator;
  readonly errorAlert: Locator;
  readonly resultPanel: Locator;

  constructor(page: Page) {
    super(page);
    this.heading = page.getByRole('main').getByText('Cash In', { exact: true });
    this.receiverPhoneInput = page.getByRole('textbox', { name: /Phone Number/ });
    this.amountInput = page.getByRole('spinbutton', { name: /Amount/ });
    this.submitButton = page.getByRole('button', { name: /Cash In/ });
    this.resultPanel = page.getByRole('main');
    this.successAlert = this.resultPanel.getByText(/successful/i);
    this.errorAlert = this.resultPanel.getByRole('alert');
  }

  async open(): Promise<void> {
    await this.page.goto('/agent/cash-in');
    await expect(this.receiverPhoneInput).toBeVisible();
  }

  async cashIn(receiverPhone: string, amount: number): Promise<void> {
    await this.receiverPhoneInput.fill(receiverPhone);
    await this.amountInput.fill(String(amount));
    await this.submitButton.click();
  }

  /** Reads the transaction ID (for example "TXN123456") from the success result. */
  async getTransactionId(): Promise<string> {
    const id = this.resultPanel.getByText(/^TXN\w+$/);
    await expect(id).toBeVisible();
    return (await id.innerText()).trim();
  }
}
