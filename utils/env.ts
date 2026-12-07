import 'dotenv/config';

/** Reads settings from `.env` (see `.env.example`), with safe defaults. */
export const ENV = {
  baseUrl: process.env.BASE_URL ?? 'https://dmoneyportal.roadtocareer.net',
  apiUrl: process.env.API_URL ?? 'https://dmoney.roadtocareer.net',
  partnerKey: process.env.PARTNER_KEY ?? 'ROADTOSDET',

  adminEmail: process.env.ADMIN_EMAIL ?? 'admin@dmoney.com',
  adminPassword: process.env.ADMIN_PASSWORD ?? '1234',
  systemEmail: process.env.SYSTEM_EMAIL ?? 'system@dmoney.com',
  systemPassword: process.env.SYSTEM_PASSWORD ?? '1234',

  /** Dev OTP. The login page sends it with `?env=dev`, so no mailbox is needed. */
  defaultOtp: process.env.DEFAULT_OTP ?? '0000',

  /** Gmail username. New users get `<prefix>+agent_<random>@gmail.com`. */
  emailPrefix: process.env.EMAIL_PREFIX ?? 'dmoneyqa',

  /** Optional fixed customer phone for the Cash In step. Empty = pick one at run time. */
  customerPhone: process.env.CUSTOMER_PHONE ?? '',

  headed: process.env.HEADED === 'true',
  slowMo: Number(process.env.SLOW_MO ?? 0),
  /** Records one continuous video of the whole journey into `videos/`. */
  recordVideo: process.env.RECORD_VIDEO === 'true',
};
