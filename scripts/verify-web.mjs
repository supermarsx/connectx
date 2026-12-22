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
  await page.addInitScript(() => {
    const NativeWorker = globalThis.Worker;
    globalThis.connectxBotReplies = [];
    globalThis.Worker = class extends NativeWorker {
      constructor(url, options) {
        super(url, options);
        if (new URL(url, location.href).pathname.includes('/bot.worker-')) {
          this.addEventListener('message', event => globalThis.connectxBotReplies.push(event.data));
        }
      }
    };
  });
  await page.goto(origin.href);
  await page.getByText('Play Local', { exact: true }).waitFor();
  await page.waitForFunction(() => navigator.serviceWorker.controller?.state === 'activated');
  await page.context().setOffline(true);
  await page.reload();
  await page.getByText('Play Local', { exact: true }).click();

  const play = async (page, column) => {
    await page.getByRole('grid').locator('[aria-label="Column ' + column + '"]').first().click();
  };

  const fullBoard = page;
  await fullBoard.getByRole('button', { name: 'Full Board', exact: true }).click();
  const rounds = fullBoard.locator('.setting-card').filter({ has: fullBoard.getByText('Rounds', { exact: true }) });
  await rounds.getByRole('button', { name: '3', exact: true }).click();
  await fullBoard.getByRole('button', { name: 'Start Game', exact: true }).click();
  const blocked = fullBoard.getByRole('grid').locator('[aria-label*="blocked"]');
  for (const [round, left] of [1, 3, 5].entries()) {
    if (round === 2) {
      // Both columns have blocked cells but can still accept pieces above them.
      for (const column of [1, 2]) {
        await play(fullBoard, column);
        await fullBoard.getByRole('grid')
          .locator('[aria-label^="Column ' + column + ', Player"]:not([aria-label*="blocked"])')
          .waitFor();
      }
    }
    for (const column of [left, left + 1, left, left + 1, left, left + 1, left]) {
      await play(fullBoard, column);
    }
    if (round < 2) {
      await fullBoard.getByRole('button', { name: /next round/i }).click();
      await fullBoard.waitForFunction(count =>
        document.querySelectorAll('[role="grid"] [aria-label*="blocked"]').length === count,
      (round + 1) * 7);
      assert.equal(await blocked.count(), (round + 1) * 7);
    }
  }
  await fullBoard.getByText('Match Over!', { exact: true }).waitFor();
  await fullBoard.getByRole('button', { name: 'Rematch', exact: true }).waitFor();

  await page.reload();
  await page.getByText('Play Local', { exact: true }).click();
  const bot = page;
  await bot.getByRole('button', { name: /Human/ }).nth(1).click();
  await bot.getByRole('button', { name: 'Hard', exact: true }).click();
  await bot.getByRole('button', { name: 'Start Game', exact: true }).click();
  await play(bot, 1);
  await bot.waitForFunction(() => globalThis.connectxBotReplies.length > 0);
  const [col] = await bot.evaluate(() => globalThis.connectxBotReplies);
  assert.ok(Number.isInteger(col) && col >= 0 && col < 7, 'Hard worker returned a legal column');
  await bot.getByRole('grid').locator('[aria-label="Column ' + (col + 1) + ', Player 2"]').waitFor();
  assert.deepEqual(errors, []);
  console.log('Extracted PWA: full offline match, accumulated blackout, and Hard worker reply passed.');
} finally {
  await browser.close();
}
