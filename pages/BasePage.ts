import { Locator, Page, expect } from '@playwright/test';

/**
 * Shared parts of every page after login: the top bar (balance button and
 * user menu) and the left navigation menu.
 */
export class BasePage {
  readonly page: Page;
  readonly topBar: Locator;
  readonly balanceButton: Locator;
  readonly userMenuTrigger: Locator;
  readonly sideNav: Locator;

  constructor(page: Page) {
    this.page = page;
    this.topBar = page.getByRole('banner');
    this.balanceButton = this.topBar.getByRole('button', { name: /Balance|৳/ });
    this.userMenuTrigger = this.topBar.locator('.MuiAvatar-root');
    this.sideNav = page.getByRole('navigation').first();
  }

  async open(path: string): Promise<void> {
    await this.page.goto(path);
  }

  /** Clicks a link in the left menu, for example "Cash In" or "Self Statement". */
  async navigateTo(menuName: string): Promise<void> {
    await this.sideNav.getByRole('link', { name: menuName, exact: true }).click();
  }

  /** Clicks the Balance button in the top bar and returns the amount it shows. */
  async getTopBarBalance(): Promise<number> {
    // The button toggles. Click it only while it still shows "Balance".
    if (!(await this.balanceButton.innerText()).includes('৳')) {
      await this.balanceButton.click();
    }
    await expect(this.balanceButton).toContainText('৳');
    const text = (await this.balanceButton.innerText()).replace(/[^\d.]/g, '');
    return Number(text);
  }

  /** Name and role shown next to the avatar in the top bar. */
  async getLoggedInUserLabel(): Promise<string> {
    return (await this.userMenuTrigger.locator('..').innerText()).trim();
  }

  async openUserMenu(): Promise<void> {
    await this.userMenuTrigger.click();
    await expect(this.page.getByRole('menu')).toBeVisible();
  }

  async goToChangePassword(): Promise<void> {
    await this.openUserMenu();
    await this.page.getByRole('menuitem', { name: /Change Password/ }).click();
    await this.page.waitForURL('**/change-password');
  }

  async logout(): Promise<void> {
    await this.openUserMenu();
    await this.page.getByRole('menuitem', { name: /Logout/ }).click();
    await this.page.waitForURL('**/login');
  }
}
