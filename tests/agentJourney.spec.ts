import fs from 'fs';
import path from 'path';
import { test, expect, Page, BrowserContext } from '@playwright/test';
import { HomePage } from '../pages/HomePage';
import { RegisterPage } from '../pages/RegisterPage';
import { LoginPage } from '../pages/LoginPage';
import { ProfilePage } from '../pages/ProfilePage';
import { AdminUsersPage } from '../pages/AdminUsersPage';
import { UserDetailsPage } from '../pages/UserDetailsPage';
import { CashInPage } from '../pages/CashInPage';
import { ChangePasswordPage } from '../pages/ChangePasswordPage';
import { SelfStatementPage, StatementRow } from '../pages/SelfStatementPage';
import { ENV } from '../utils/env';
import { AMOUNTS, buildUser, randomPhone, todayIso } from '../utils/testData';
import { findExistingCustomer, ExistingCustomer } from '../utils/customerFinder';
import { readCsv, selfStatementCsvPath, writeCsv } from '../utils/csvHelper';
import { installTestNameOverlay, OverlayInfo, showTestName } from '../utils/testNameOverlay';

/**
 * End-to-end journey of a new Agent on the dMoney portal.
 * Tests share one browser page and run in order.
 *   @smoke    positive tests (the happy path)
 *   @negative negative tests (they do not change data the next steps need)
 * Every test is part of the regression suite.
 */
test.describe.configure({ mode: 'serial' });

test.describe('dMoney Agent end-to-end journey', () => {
  let context: BrowserContext;
  let page: Page;

  let home: HomePage;
  let register: RegisterPage;
  let login: LoginPage;
  let profile: ProfilePage;
  let adminUsers: AdminUsersPage;
  let userDetails: UserDetailsPage;
  let cashIn: CashInPage;
  let changePassword: ChangePasswordPage;
  let statement: SelfStatementPage;

  const agent = buildUser('Agent');
  const oldPassword = agent.password;
  const newPassword = `Pw${Date.now().toString().slice(-6)}`;

  let customer: ExistingCustomer;
  let systemTrnxId = '';
  let customerTrnxId = '';
  let statementRows: StatementRow[] = [];
  let statementHeaders: string[] = [];

  const showOverlay = ENV.headed || ENV.recordVideo;
  let currentTest: OverlayInfo = { title: '', tags: [] };

  const commission = AMOUNTS.customerDeposit * AMOUNTS.agentCommissionRate; // 12.5
  const balanceAfterCashIn = AMOUNTS.systemDeposit - AMOUNTS.customerDeposit + commission; // 1512.5

  test.beforeAll(async ({ browser }) => {
    context = await browser.newContext({
      baseURL: ENV.baseUrl,
      viewport: { width: 1440, height: 900 },
      ...(ENV.recordVideo ? { recordVideo: { dir: 'videos/raw', size: { width: 1440, height: 900 } } } : {}),
    });
    page = await context.newPage();
    if (showOverlay) await installTestNameOverlay(page, () => currentTest);

    home = new HomePage(page);
    register = new RegisterPage(page);
    login = new LoginPage(page);
    profile = new ProfilePage(page);
    adminUsers = new AdminUsersPage(page);
    userDetails = new UserDetailsPage(page);
    cashIn = new CashInPage(page);
    changePassword = new ChangePasswordPage(page);
    statement = new SelfStatementPage(page);

    console.log(`New Agent: ${agent.email} / ${agent.phone}`);
  });

  // Show the running test's name on screen in headed and recorded runs.
  test.beforeEach(async ({}, testInfo) => {
    if (!showOverlay) return;
    currentTest = { title: testInfo.title, tags: testInfo.tags };
    await showTestName(page, currentTest);
    await page.waitForTimeout(800); // Gives viewers time to read the name.
  });

  test.afterAll(async () => {
    const video = page.video();
    await context.close();
    if (video) {
      const target = path.resolve('videos', 'full-journey.webm');
      fs.mkdirSync(path.dirname(target), { recursive: true });
      await video.saveAs(target);
      console.log(`Video saved to ${target}`);
    }
  });

  // ── 1. Sign Up ────────────────────────────────────────────────────────────

  test('TC01 - Open the DMoney portal and navigate to the Sign Up page', { tag: '@smoke' }, async () => {
    await home.open();
    await expect(page).toHaveTitle(/dMoney/);
    await home.goToSignUp();
    await expect(register.nameInput).toBeVisible();
    await expect(register.submitButton).toBeVisible();
  });

  test('TC02 - Registration is rejected for a non-Gmail email address', { tag: '@negative' }, async () => {
    await register.open();
    await register.register({ ...buildUser('Agent'), email: `agent_${Date.now()}@yahoo.com` });
    await expect(register.errorAlert).toContainText('Only Gmail addresses (@gmail.com) are allowed');
    await expect(register.successAlert).toHaveCount(0);
  });

  test('TC03 - Register a new user with the Agent role', { tag: '@smoke' }, async () => {
    await register.open();
    await register.register(agent);
    await expect(register.successAlert).toBeVisible();
    await expect(register.successAlert).toContainText(/success|registered/i);
  });

  // ── 2. Admin ──────────────────────────────────────────────────────────────

  test('TC04 - Admin login fails with a wrong password', { tag: '@negative' }, async () => {
    await login.open();
    await login.submitCredentials(ENV.adminEmail, 'wrong-password');
    await expect(login.errorAlert).toContainText('Login failed');
    await expect(page).toHaveURL(/\/login/);
  });

  test('TC05 - Admin login is successful', { tag: '@smoke' }, async () => {
    await login.loginWithoutOtp(ENV.adminEmail, ENV.adminPassword);
    await expect(page).toHaveURL(/\/profile/);
    await expect(profile.emailInput).toHaveValue(ENV.adminEmail);
    await expect(profile.roleInput).toHaveValue('Admin');
  });

  test('TC06 - The new Agent appears in the Admin user list', { tag: '@smoke' }, async () => {
    await adminUsers.navigateTo('User List');
    await expect(adminUsers.heading).toBeVisible();
    await adminUsers.searchByEmail(agent.email);
    const row = await adminUsers.getRow(agent.email);
    expect(row.name).toBe(agent.name);
    expect(row.phone).toBe(agent.phone);
    expect(row.role).toBe('Agent');
    expect(row.balance).toBe('0.00');
  });

  test('TC07 - The new Agent is inactive (PENDING) at first', { tag: '@smoke' }, async () => {
    const row = await adminUsers.getRow(agent.email);
    expect(row.status).toBe('PENDING');
    await adminUsers.viewUser(agent.email);
    await expect(userDetails.emailInput).toHaveValue(agent.email);
    await expect(userDetails.statusChip).toHaveText('PENDING');
  });

  test('TC08 - Admin activates the Agent', { tag: '@smoke' }, async () => {
    await userDetails.changeStatus('Active');
    await expect(userDetails.statusChip).toHaveText('ACTIVE');
  });

  test('TC09 - The Agent stays active after a page reload', { tag: '@smoke' }, async () => {
    await page.reload();
    await expect(userDetails.emailInput).toHaveValue(agent.email);
    await expect(userDetails.statusChip).toHaveText('ACTIVE');

    await adminUsers.open();
    await adminUsers.searchByEmail(agent.email);
    expect((await adminUsers.getRow(agent.email)).status).toBe('ACTIVE');
  });

  test('TC10 - Admin finds an existing active Customer for the Cash In', { tag: '@smoke' }, async () => {
    customer = await findExistingCustomer(page, AMOUNTS.customerDeposit);
    console.log(`Existing Customer: ${customer.email} / ${customer.phone} (balance ${customer.balance})`);

    await adminUsers.searchByEmail(customer.email);
    const row = await adminUsers.getRow(customer.email);
    expect(row.role).toBe('Customer');
    expect(row.status).toBe('ACTIVE');
    expect(row.phone).toBe(customer.phone);

    await adminUsers.logout();
  });

  // ── 3. SYSTEM ─────────────────────────────────────────────────────────────

  test('TC11 - System login is successful', { tag: '@smoke' }, async () => {
    await login.loginWithoutOtp(ENV.systemEmail, ENV.systemPassword);
    await expect(profile.emailInput).toHaveValue(ENV.systemEmail);
    await expect(profile.phoneInput).toHaveValue('SYSTEM');
  });

  test('TC12 - System deposits 2000 Tk to the Agent', { tag: '@smoke' }, async () => {
    await cashIn.navigateTo('Cash In');
    await expect(cashIn.receiverPhoneInput).toBeVisible();
    await cashIn.cashIn(agent.phone, AMOUNTS.systemDeposit);
    await expect(cashIn.successAlert).toContainText('SYSTEM deposit to Agent successful');
    systemTrnxId = await cashIn.getTransactionId();
    expect(systemTrnxId).toMatch(/^TXN\w+$/);
    await expect(cashIn.resultPanel).toContainText(AMOUNTS.systemDeposit.toFixed(2));

    await cashIn.logout();
  });

  // ── 4. Agent ──────────────────────────────────────────────────────────────

  test('TC13 - Agent login fails with a wrong OTP', { tag: '@negative' }, async () => {
    await login.open();
    await login.submitCredentials(agent.email, oldPassword);
    await login.submitOtp('0001');
    await expect(login.errorAlert).toContainText('Invalid OTP');
    await expect(page).toHaveURL(/\/login/);
  });

  test('TC14 - Agent can log in after activation', { tag: '@smoke' }, async () => {
    await login.loginWithOtp(agent.email, oldPassword);
    await expect(profile.emailInput).toHaveValue(agent.email);
    await expect(profile.roleInput).toHaveValue('Agent');
    await expect(profile.accountStatus).toHaveText('ACTIVE');
  });

  test('TC15 - Agent balance is exactly 2000 Tk', { tag: '@smoke' }, async () => {
    expect(await profile.getBalance()).toBe(AMOUNTS.systemDeposit);
    expect(await profile.getTopBarBalance()).toBe(AMOUNTS.systemDeposit);
  });

  test('TC16 - The System deposit created the correct transaction record', { tag: '@smoke' }, async () => {
    await statement.navigateTo('Self Statement');
    await statement.showAllTransactions(todayIso());
    const row = statement.rowByTransactionId(systemTrnxId);
    await expect(row).toHaveCount(1);
    const cells = row.getByRole('cell');
    await expect(cells.nth(1)).toHaveText('SYSTEM'); // Sender Account
    await expect(cells.nth(2)).toHaveText(agent.phone); // Receiver Account
    await expect(cells.nth(5)).toHaveText(AMOUNTS.systemDeposit.toFixed(2)); // Credit
    await expect(cells.nth(6)).toHaveText(AMOUNTS.systemDeposit.toFixed(2)); // Balance
  });

  test('TC17 - Cash In below the 10 Tk minimum is rejected', { tag: '@negative' }, async () => {
    await cashIn.navigateTo('Cash In');
    await cashIn.cashIn(customer.phone, 5);
    await expect(cashIn.errorAlert).toContainText('Minimum deposit amount is 10 tk');
    expect(await profile.getTopBarBalance()).toBe(AMOUNTS.systemDeposit);
  });

  test('TC18 - Cash In to a phone number that does not exist is rejected', { tag: '@negative' }, async () => {
    await cashIn.open();
    await cashIn.cashIn(randomPhone(), AMOUNTS.customerDeposit);
    await expect(cashIn.errorAlert).toContainText('To Account does not exist');
    expect(await profile.getTopBarBalance()).toBe(AMOUNTS.systemDeposit);
  });

  test('TC19 - Agent deposits 500 Tk to an existing Customer', { tag: '@smoke' }, async () => {
    await cashIn.open();
    await cashIn.cashIn(customer.phone, AMOUNTS.customerDeposit);
    await expect(cashIn.successAlert).toContainText('Deposit successful');
    customerTrnxId = await cashIn.getTransactionId();
    expect(customerTrnxId).toMatch(/^TXN\w+$/);
    expect(customerTrnxId).not.toBe(systemTrnxId);
  });

  test('TC20 - Agent balance is updated correctly after the Cash In', { tag: '@smoke' }, async () => {
    // 2000 - 500 + 2.5% commission (12.50) = 1512.50
    expect(await profile.getTopBarBalance()).toBe(balanceAfterCashIn);
    await profile.navigateTo('My Profile');
    expect(await profile.getBalance()).toBe(balanceAfterCashIn);
  });

  test('TC21 - The Customer deposit appears in the Agent Self Statement', { tag: '@smoke' }, async () => {
    await statement.navigateTo('Self Statement');
    await statement.showAllTransactions(todayIso());
    const row = statement.rowByTransactionId(customerTrnxId);
    await expect(row).toHaveCount(1);
    const cells = row.getByRole('cell');
    await expect(cells.nth(1)).toHaveText(agent.phone); // Sender Account
    await expect(cells.nth(2)).toHaveText(customer.phone); // Receiver Account
    await expect(cells.nth(4)).toHaveText(AMOUNTS.customerDeposit.toFixed(2)); // Debit
    await expect(cells.nth(5)).toHaveText(commission.toFixed(2)); // Credit
    await expect(cells.nth(6)).toHaveText(balanceAfterCashIn.toFixed(2)); // Balance
  });

  test('TC22 - Agent logout works', { tag: '@smoke' }, async () => {
    await statement.logout();
    await expect(login.heading).toBeVisible();
    const session = await page.evaluate(() => localStorage.getItem('token'));
    expect(session).toBeNull();
    // A protected page sends a logged-out user back to the login page.
    await page.goto('/agent/self-statement');
    await expect(page).toHaveURL(/\/login/);
  });

  // ── 5. Password reset ─────────────────────────────────────────────────────

  test('TC23 - Password change is rejected when the passwords do not match', { tag: '@negative' }, async () => {
    await login.loginWithOtp(agent.email, oldPassword);
    await profile.goToChangePassword();
    await changePassword.changePassword(newPassword, `${newPassword}x`);
    await expect(changePassword.errorAlert).toContainText('Passwords do not match');
  });

  test('TC24 - Agent password reset works', { tag: '@smoke' }, async () => {
    if (!page.url().includes('/change-password')) {
      await login.loginWithOtp(agent.email, oldPassword);
      await profile.goToChangePassword();
    }
    await changePassword.changePassword(newPassword);
    await expect(changePassword.successAlert).toContainText('Password changed successfully');
    await page.waitForURL('**/profile');
    await profile.logout();
  });

  test('TC25 - Login with the old password fails after the reset', { tag: '@negative' }, async () => {
    await login.open();
    await login.submitCredentials(agent.email, oldPassword);
    await expect(login.errorAlert).toContainText('Login failed');
    await expect(login.otpInput).toHaveCount(0);
    await expect(page).toHaveURL(/\/login/);
  });

  test('TC26 - Login with the new password succeeds', { tag: '@smoke' }, async () => {
    await login.loginWithOtp(agent.email, newPassword);
    await expect(profile.emailInput).toHaveValue(agent.email);
    await expect(profile.roleInput).toHaveValue('Agent');
  });

  // ── 6. Self Statement and CSV ─────────────────────────────────────────────

  test('TC27 - The Self Statement contains the expected transaction data', { tag: '@smoke' }, async () => {
    await statement.navigateTo('Self Statement');
    await statement.showAllTransactions(todayIso());

    statementHeaders = await statement.getHeaders();
    expect(statementHeaders).toEqual([
      'Transaction ID', 'Sender Account', 'Receiver Account', 'Type', 'Debit', 'Credit', 'Balance', 'Date',
    ]);

    statementRows = await statement.extractAllRows();
    console.log(`Self Statement rows: ${statementRows.length}`);
    expect(statementRows).toHaveLength(2);

    const topUp = statementRows.find((r) => r['Transaction ID'] === systemTrnxId);
    expect(topUp).toMatchObject({
      'Sender Account': 'SYSTEM',
      'Receiver Account': agent.phone,
      Type: 'Top-up from SYSTEM',
      Debit: '-',
      Credit: AMOUNTS.systemDeposit.toFixed(2),
      Balance: AMOUNTS.systemDeposit.toFixed(2),
    });

    const cashInRow = statementRows.find((r) => r['Transaction ID'] === customerTrnxId);
    expect(cashInRow).toMatchObject({
      'Sender Account': agent.phone,
      'Receiver Account': customer.phone,
      Type: 'Deposit Commission',
      Debit: AMOUNTS.customerDeposit.toFixed(2),
      Credit: commission.toFixed(2),
      Balance: balanceAfterCashIn.toFixed(2),
    });

    // Every row is dated today (dd/mm/yyyy in the table).
    const [y, m, d] = todayIso().split('-');
    for (const row of statementRows) expect(row.Date).toContain(`${d}/${m}/${y}`);
  });

  test('TC28 - The Self Statement data is saved to the CSV file', { tag: '@smoke' }, async () => {
    const csvPath = selfStatementCsvPath();
    writeCsv(csvPath, statementHeaders, statementRows);
    console.log(`CSV saved to ${csvPath}`);

    expect(path.basename(csvPath)).toBe(`self_statement_${todayIso()}.csv`);
    expect(fs.existsSync(csvPath)).toBe(true);

    const saved = readCsv(csvPath);
    expect(saved.headers).toEqual(statementHeaders);
    expect(saved.rows).toEqual(statementRows);

    await test.info().attach(path.basename(csvPath), { path: csvPath, contentType: 'text/csv' });
  });
});
