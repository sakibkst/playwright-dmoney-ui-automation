import { faker } from '@faker-js/faker';
import { ENV } from './env';

export interface NewUser {
  name: string;
  email: string;
  password: string;
  phone: string;
  nid: string;
  role: 'Customer' | 'Agent' | 'Merchant';
}

/** Random 11-digit Bangladeshi mobile number, for example 017XXXXXXXX. */
export function randomPhone(): string {
  const prefix = faker.helpers.arrayElement(['013', '014', '015', '016', '017', '018', '019']);
  return prefix + faker.string.numeric(8);
}

/** A new user with unique email, phone and NID. */
export function buildUser(role: NewUser['role']): NewUser {
  const tag = `${role.toLowerCase()}_${Date.now().toString().slice(-6)}${faker.string.numeric(2)}`;
  return {
    name: faker.person.fullName(),
    email: `${ENV.emailPrefix}+${tag}@gmail.com`,
    password: '1234',
    phone: randomPhone(),
    nid: faker.string.numeric(10),
    role,
  };
}

/** Today's local date as YYYY-MM-DD. */
export function todayIso(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Amounts used in the journey and the expected results (BRD §7.1). */
export const AMOUNTS = {
  systemDeposit: 2000,
  customerDeposit: 500,
  /** Agents earn 2.5% commission on a Cash In. */
  agentCommissionRate: 0.025,
};
