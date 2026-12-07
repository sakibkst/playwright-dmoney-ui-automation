import { Page } from '@playwright/test';
import { ENV } from './env';

export interface ExistingCustomer {
  id: number;
  name: string;
  email: string;
  phone: string;
  balance: number;
}

/** A customer's wallet cannot hold more than 10,000 Tk (BRD §7.1). */
const CUSTOMER_BALANCE_CAP = 10_000;

/**
 * Finds an existing ACTIVE customer who can still receive `amount` Tk.
 * It uses the session of the Admin who is logged in on `page`, which is the
 * same data the Admin "User List" page shows. If CUSTOMER_PHONE is set in
 * `.env`, it returns that customer instead.
 */
export async function findExistingCustomer(page: Page, amount: number): Promise<ExistingCustomer> {
  const token = await page.evaluate(() => localStorage.getItem('token'));
  if (!token) throw new Error('Log in as Admin before you look up a customer.');

  const toCustomer = (u: any): ExistingCustomer => ({
    id: u.id, name: u.name, email: u.email, phone: u.phone_number, balance: Number(u.balance ?? 0),
  });

  const isMatch = (u: any): boolean =>
    ENV.customerPhone
      ? u.phone_number === ENV.customerPhone
      : u.role === 'Customer' &&
        u.status === 'active' &&
        /^\d{11}$/.test(u.phone_number ?? '') &&
        Number(u.balance ?? 0) + amount <= CUSTOMER_BALANCE_CAP;

  // Read the user list page by page (newest first) until a match turns up.
  const pageSize = 200;
  for (let pageNo = 1; pageNo <= 50; pageNo++) {
    const res = await page.request.get(`${ENV.apiUrl}/user/list`, {
      params: { count: pageSize, page: pageNo, order: 'desc' },
      headers: { Authorization: `Bearer ${token}`, 'X-AUTH-SECRET-KEY': ENV.partnerKey },
      timeout: 60_000,
    });
    if (!res.ok()) throw new Error(`GET /user/list failed with status ${res.status()}`);
    const body = await res.json();
    const users: any[] = body.users ?? [];
    const match = users.find(isMatch);
    if (match) return toCustomer(match);
    if (users.length < pageSize || pageNo >= Number(body.totalPages ?? pageNo)) break;
  }

  throw new Error(
    ENV.customerPhone
      ? `CUSTOMER_PHONE ${ENV.customerPhone} was not found`
      : 'No active customer can receive the deposit. Set CUSTOMER_PHONE in .env.',
  );
}
