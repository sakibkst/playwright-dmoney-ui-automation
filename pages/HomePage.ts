import { Locator, Page } from '@playwright/test';

/** Public landing page at "/". */
export class HomePage {
  readonly page: Page;
  readonly signUpLinks: Locator;

  constructor(page: Page) {
    this.page = page;
    this.signUpLinks = page.getByRole('link', { name: /sign up|get started|register|create account/i });
  }

  async open(): Promise<void> {
    await this.page.goto('/');
  }

  /** Opens the Sign Up page from the landing page. */
  async goToSignUp(): Promise<void> {
    const link = this.signUpLinks.first();
    if (await link.isVisible().catch(() => false)) {
      await link.click();
    } else {
      await this.page.getByRole('button', { name: /sign up|get started|register/i }).first().click();
    }
    await this.page.waitForURL('**/register');
  }
}
