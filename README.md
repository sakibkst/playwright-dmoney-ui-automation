# dMoney UI Automation (Playwright + POM)

This project automates an end-to-end user journey on the [dMoney Portal](https://dmoneyportal.roadtocareer.net) with Playwright and TypeScript. The code follows the Page Object Model (POM).

## Table of contents

- [Test scenario](#test-scenario)
- [Tech stack](#tech-stack)
- [Project structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Setup](#setup)
- [Run the tests](#run-the-tests)
- [Test cases](#test-cases)
- [Regression Test Result](#regression-test-result)
- [SmokeTest Result](#smoketest-result)
- [Automation video (headed mode)](#automation-video-headed-mode)
- [Generated CSV output](#generated-csv-output)
- [Implementation notes](#implementation-notes)

## Test scenario

One spec file (`tests/agentJourney.spec.ts`) runs the whole journey in order:

1. Open the dMoney Portal and go to the Sign Up page.
2. Register a new user with the **Agent** role.
3. Log in as **Admin** (`admin@dmoney.com` / `1234`). Find the new Agent and activate the account.
4. Log in as **System** (`system@dmoney.com` / `1234`). Deposit **2000 Tk** to the new Agent.
5. Log in as the new Agent. Check that the balance is **2000 Tk**.
6. Deposit **500 Tk** from the Agent to an existing Customer. Check that the transaction succeeds.
7. Reset the Agent's password. Check that the old password no longer works and the new password does.
8. Open **Self Statement**, read every row of the table, and save the rows to `output/self_statement_<YYYY-MM-DD>.csv`.

## Tech stack

| Package           | Purpose                                     |
| ----------------- | ------------------------------------------- |
| `@playwright/test`| Test runner, browser automation and reports |
| `typescript`      | Language                                    |
| `@faker-js/faker` | Random names, phone numbers and NIDs        |
| `dotenv`          | Loads settings from `.env`                  |
| `cross-env`       | Sets environment variables on any OS        |

## Project structure

```
playwright-dmoney-ui-automation/
├── pages/                      # Page Objects (POM)
│   ├── BasePage.ts             # Shared top bar (balance, user menu, logout) and left menu
│   ├── HomePage.ts             # Landing page
│   ├── RegisterPage.ts         # Sign Up
│   ├── LoginPage.ts            # Login + OTP step
│   ├── ProfilePage.ts          # My Profile (balance, status)
│   ├── AdminUsersPage.ts       # Admin > User List (search, rows)
│   ├── UserDetailsPage.ts      # Admin > User details (activate)
│   ├── CashInPage.ts           # Agent / System > Cash In
│   ├── ChangePasswordPage.ts   # Change Password
│   └── SelfStatementPage.ts    # Agent > Self Statement (table extraction)
├── tests/
│   └── agentJourney.spec.ts    # The end-to-end journey (28 tests)
├── utils/
│   ├── env.ts                  # Settings from .env
│   ├── testData.ts             # Test data builders and amounts
│   ├── customerFinder.ts       # Picks an existing active Customer
│   ├── testNameOverlay.ts      # Shows the running test name on screen (headed / video)
│   └── csvHelper.ts            # Writes and reads the CSV file
├── scripts/
│   └── screenshot-report.js    # Saves a screenshot of the HTML report
├── docs/test-cases.csv         # Test cases (same as the Google Sheet)
├── screenshots/                # Report screenshots used in this README
├── videos/full-journey.webm    # Headed-mode recording of the full run
├── output/                     # Generated CSV files (git-ignored)
├── playwright.config.ts
├── .env.example
└── package.json
```

## Prerequisites

- Node.js 18 or later
- npm

## Setup

1. Clone the repository and open a terminal in the project folder.
2. Install the dependencies and the Chromium browser:

   ```bash
   npm install
   npx playwright install chromium
   ```

3. Copy `.env.example` to `.env`, then set the values:

   | Variable          | Description                                                                 | Default                                 |
   | ----------------- | --------------------------------------------------------------------------- | --------------------------------------- |
   | `BASE_URL`        | dMoney Portal URL                                                           | `https://dmoneyportal.roadtocareer.net` |
   | `API_URL`         | dMoney API URL (used only to pick an existing customer)                     | `https://dmoney.roadtocareer.net`       |
   | `PARTNER_KEY`     | Value of the `X-AUTH-SECRET-KEY` header                                     | `ROADTOSDET`                            |
   | `ADMIN_EMAIL` / `ADMIN_PASSWORD`   | Admin login                                                | `admin@dmoney.com` / `1234`             |
   | `SYSTEM_EMAIL` / `SYSTEM_PASSWORD` | System login                                               | `system@dmoney.com` / `1234`            |
   | `DEFAULT_OTP`     | Dev OTP for Agent login                                                     | `0000`                                  |
   | `EMAIL_PREFIX`    | Your Gmail username. The new Agent gets `<prefix>+agent_<random>@gmail.com` | `your_gmail_username`                   |
   | `CUSTOMER_PHONE`  | Optional. Phone of an active customer for the Cash In step                  | empty (picked at run time)              |
   | `HEADED`          | `true` opens a visible browser                                              | `false`                                 |
   | `SLOW_MO`         | Delay between actions, in ms                                                | `0`                                     |
   | `RECORD_VIDEO`    | `true` records the run to `videos/full-journey.webm`                        | `false`                                 |

When `HEADED` or `RECORD_VIDEO` is `true`, a banner at the bottom of the page shows the name of the running test case. Headless runs don't show the banner.

> **NOTE:** The portal accepts only `@gmail.com` addresses for sign up, and it emails the new user. With `EMAIL_PREFIX` set to your Gmail username, these emails go to your own inbox.

## Run the tests

| Command                  | What it runs                                                    |
| ------------------------ | --------------------------------------------------------------- |
| `npm test`               | Regression suite: all 28 tests (positive + negative)            |
| `npm run test:regression`| Same as `npm test`                                              |
| `npm run test:smoke`     | Smoke suite: only the 21 positive tests (tag `@smoke`)          |
| `npm run test:negative`  | Only the 7 negative tests (tag `@negative`)                     |
| `npm run test:headed`    | Regression suite in a visible browser, slowed down, with video  |
| `npm run report`         | Opens the last HTML report                                      |

Each test has a tag. Positive tests have `@smoke` and negative tests have `@negative`. The smoke suite filters on the tag with `--grep @smoke`. The negative tests don't change any data the later steps need, so the smoke suite still runs the full journey without them.

To save a screenshot of the last HTML report:

```bash
node scripts/screenshot-report.js regression-result   # or smoke-result
```

## Test cases

All test cases are in this Google Sheet: **[dMoney Playwright UI Automation – Test Cases](https://docs.google.com/spreadsheets/d/1Xu3KLhjpwDWIy_I31aHhKJ_V2RZMunsD5dyCgFxz2WU/edit?usp=sharing)**

A copy is in [`docs/test-cases.csv`](docs/test-cases.csv).

| ID   | Test case                                                     | Type     | Suite              |
| ---- | ------------------------------------------------------------- | -------- | ------------------ |
| TC01 | Open the DMoney portal and navigate to the Sign Up page       | Positive | Smoke + Regression |
| TC02 | Registration is rejected for a non-Gmail email address        | Negative | Regression         |
| TC03 | Register a new user with the Agent role                       | Positive | Smoke + Regression |
| TC04 | Admin login fails with a wrong password                       | Negative | Regression         |
| TC05 | Admin login is successful                                     | Positive | Smoke + Regression |
| TC06 | The new Agent appears in the Admin user list                  | Positive | Smoke + Regression |
| TC07 | The new Agent is inactive (PENDING) at first                  | Positive | Smoke + Regression |
| TC08 | Admin activates the Agent                                     | Positive | Smoke + Regression |
| TC09 | The Agent stays active after a page reload                    | Positive | Smoke + Regression |
| TC10 | Admin finds an existing active Customer for the Cash In       | Positive | Smoke + Regression |
| TC11 | System login is successful                                    | Positive | Smoke + Regression |
| TC12 | System deposits 2000 Tk to the Agent                          | Positive | Smoke + Regression |
| TC13 | Agent login fails with a wrong OTP                            | Negative | Regression         |
| TC14 | Agent can log in after activation                             | Positive | Smoke + Regression |
| TC15 | Agent balance is exactly 2000 Tk                              | Positive | Smoke + Regression |
| TC16 | The System deposit created the correct transaction record     | Positive | Smoke + Regression |
| TC17 | Cash In below the 10 Tk minimum is rejected                   | Negative | Regression         |
| TC18 | Cash In to a phone number that does not exist is rejected     | Negative | Regression         |
| TC19 | Agent deposits 500 Tk to an existing Customer                 | Positive | Smoke + Regression |
| TC20 | Agent balance is updated correctly after the Cash In          | Positive | Smoke + Regression |
| TC21 | The Customer deposit appears in the Agent Self Statement      | Positive | Smoke + Regression |
| TC22 | Agent logout works                                            | Positive | Smoke + Regression |
| TC23 | Password change is rejected when the passwords do not match   | Negative | Regression         |
| TC24 | Agent password reset works                                    | Positive | Smoke + Regression |
| TC25 | Login with the old password fails after the reset             | Negative | Regression         |
| TC26 | Login with the new password succeeds                          | Positive | Smoke + Regression |
| TC27 | The Self Statement contains the expected transaction data     | Positive | Smoke + Regression |
| TC28 | The Self Statement data is saved to the CSV file              | Positive | Smoke + Regression |

## Regression Test Result

`npm test`: 28 tests, 28 passed.

![Regression Test Result](screenshots/regression-result.png)

## SmokeTest Result

`npm run test:smoke`: 21 positive tests, 21 passed.

![SmokeTest Result](screenshots/smoke-result.png)

## Automation video (headed mode)

The full regression run recorded in headed mode with `npm run test:headed`. A banner at the bottom of the screen shows the name of each test case while it runs: green for smoke (positive) tests and red for negative tests.

<!-- To show an inline player on GitHub: edit this README on github.com, drag videos/full-journey.webm into the editor, and paste the generated https://github.com/user-attachments/assets/... link on this line. -->

▶️ [Watch the full automation run (`videos/full-journey.webm`)](videos/full-journey.webm)

## Generated CSV output

Each run writes `output/self_statement_<YYYY-MM-DD>.csv`. Example from a run on 2026-12-07:

```csv
Transaction ID,Sender Account,Receiver Account,Type,Debit,Credit,Balance,Date
TXNRKOJG21Q8R,SYSTEM,01708721453,Top-up from SYSTEM,-,2000.00,2000.00,"07/12/2026, 05:43:04"
TXNYGB3G3JRRP,01708721453,01574549979,Deposit Commission,500.00,12.50,1512.50,"07/12/2026, 05:43:21"
```

The Agent's balance after the Cash In is `2000 - 500 + 12.50 = 1512.50`, because an Agent earns a 2.5% commission on every Cash In.

## Implementation notes

- **One journey, one browser page.** The tests run in serial mode and share one page that is created in `beforeAll`. Each test continues from where the last one stopped. If a test fails, the tests after it are skipped.
- **The System account is an Agent.** `system@dmoney.com` logs in with the Agent menu. It funds the new Agent from **Cash In**, the same page a normal Agent uses to fund a Customer.
- **OTP login.** Agents must enter a 4-digit OTP that the portal emails to them. The tests open the login page with `?env=dev`, and the portal then accepts the dev OTP (`DEFAULT_OTP`, default `0000`), so no mailbox access is needed.
- **Password reset.** The tests reset the password with **Change Password** in the user menu while the Agent is logged in. The "Forgot password?" flow emails a reset link, and reading that link would need access to a Gmail inbox.
- **Existing Customer.** A Customer's balance cannot go over 10,000 Tk. After the Admin logs in, the test picks the newest **active** Customer who can still receive 500 Tk, then checks that Customer in the Admin user list. Set `CUSTOMER_PHONE` in `.env` to use a fixed customer instead.
- **Self Statement date range.** The Self Statement page fills its default "today" date from the UTC date. Before 06:00 Bangladesh time (UTC+6), that date is still yesterday, so the page hides today's transactions. The tests set the date range from `2020-01-01` to today's local date before reading the table.
- **Live data.** The tests run against the shared live portal, so every run creates a new Agent and moves real (test) money.
