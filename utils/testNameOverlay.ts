import { Page } from '@playwright/test';

export interface OverlayInfo {
  title: string;
  tags: string[];
}

/**
 * Draws a banner with the current test name at the bottom of the page, so
 * the name shows in headed runs and in the recorded video. The banner lets
 * clicks pass through, and it comes back after every page load.
 */
export async function installTestNameOverlay(page: Page, current: () => OverlayInfo): Promise<void> {
  // The page asks Node for the current test after each page load.
  await page.exposeFunction('__pwCurrentTest', () => current());

  await page.addInitScript(() => {
    const w = window as any;
    w.__pwRenderTestName = (info: { title: string; tags: string[] }) => {
      if (!info?.title || !document.body) return;
      w.__pwLastTest = info;
      let box = document.getElementById('pw-test-name');
      if (!box) {
        box = document.createElement('div');
        box.id = 'pw-test-name';
        box.style.cssText = [
          'position:fixed', 'left:50%', 'bottom:18px', 'transform:translateX(-50%)',
          'z-index:2147483647', 'pointer-events:none', 'max-width:90vw',
          'padding:10px 18px', 'border-radius:12px', 'font:600 17px/1.35 Segoe UI,Arial,sans-serif',
          'color:#fff', 'background:rgba(15,23,42,0.92)', 'box-shadow:0 6px 24px rgba(0,0,0,0.45)',
          'display:flex', 'align-items:center', 'gap:12px', 'white-space:nowrap',
        ].join(';');
        document.body.appendChild(box);
      }
      const negative = info.tags.includes('@negative');
      box.style.border = `2px solid ${negative ? '#f87171' : '#34d399'}`;
      box.innerHTML = '';
      const badge = document.createElement('span');
      badge.textContent = negative ? 'NEGATIVE' : 'SMOKE';
      badge.style.cssText = `font-size:12px;padding:3px 8px;border-radius:6px;background:${negative ? '#b91c1c' : '#047857'}`;
      const text = document.createElement('span');
      text.textContent = info.title;
      box.append(badge, text);
    };

    const restore = async () => {
      const info = w.__pwLastTest ?? (await w.__pwCurrentTest?.());
      if (info) w.__pwRenderTestName(info);
    };
    document.addEventListener('DOMContentLoaded', restore);
    // React can re-render the body. Put the banner back if it goes missing.
    setInterval(() => {
      if (!document.getElementById('pw-test-name')) restore();
    }, 300);
  });
}

/** Shows a new test name on the page that is open now. */
export async function showTestName(page: Page, info: OverlayInfo): Promise<void> {
  await page
    .evaluate((i) => (window as any).__pwRenderTestName?.(i), info)
    .catch(() => undefined); // The page may be navigating; the init script shows it after the load.
}
