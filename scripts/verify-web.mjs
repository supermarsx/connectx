import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';

const origin = new URL(process.argv[2]);
assert.equal(origin.hostname, '127.0.0.1');
const local = process.env.CONNECTX_LOCAL_CHROMIUM;
const browser = await chromium.launch(local ? { executablePath: local, args: ['--single-process','--no-zygote','--disable-dev-shm-usage','--disable-gpu'] } : {});
try {
  const page = await browser.newPage({ reducedMotion: 'reduce' });
  page.setDefaultTimeout(15000);
  await page.route(/https:\/\//, route => route.abort());
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(origin.href);
  await page.getByRole('button', { name: 'Play Local' }).waitFor();
  await page.waitForFunction(() => navigator.serviceWorker.controller?.state === 'activated');
  await page.context().setOffline(true);
  await page.reload();
  await page.getByRole('button', { name: 'Play Local' }).click();
  await page.getByRole('button', { name: 'Start Game' }).click();
  await page.locator('.cell[role="button"][aria-label^="Column 1"]').last().click();
  await page.locator('.cell[role="button"][aria-label="Column 1, Player 1"]').waitFor();
  assert.deepEqual(errors, []);
  console.log('Extracted PWA: worker activated, offline reload and piece placement passed.');
} finally {
  await browser.close();
}
