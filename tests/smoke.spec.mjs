import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';

// support.js pulls React, ReactDOM and Babel from unpkg at runtime. Serve the same pinned
// versions from node_modules so the test doesn't depend on a CDN being up or reachable.
const CDN = {
  'https://unpkg.com/react@18.3.1/umd/react.production.min.js': 'react/umd/react.production.min.js',
  'https://unpkg.com/react-dom@18.3.1/umd/react-dom.production.min.js': 'react-dom/umd/react-dom.production.min.js',
  'https://unpkg.com/@babel/standalone@7.29.0/babel.min.js': '@babel/standalone/babel.min.js',
};

test.beforeEach(async ({ page }) => {
  await page.route('https://unpkg.com/**', (route) => {
    const local = CDN[route.request().url()];
    if (!local) return route.abort();
    return route.fulfill({ contentType: 'text/javascript', body: readFileSync(new URL(`../node_modules/${local}`, import.meta.url)) });
  });
  // Web fonts are cosmetic; don't let them slow down or flake the test.
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (route) => route.abort());
});

test('landing page loads and level 1 can be played to the debrief', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', (e) => pageErrors.push(e.message));

  await page.goto('/');
  await expect(page).toHaveTitle(/OTRise/i);
  await expect(page.getByText('OTRISE', { exact: true }).first()).toBeVisible();

  // Open the training game and start level 1.
  await page.getByRole('button', { name: 'TRAINING GAME' }).click();
  await page.getByRole('button', { name: /START LEVEL/ }).click();

  const level = await page.evaluate(() => window.OTRISE_LEVELS[0]);
  await expect(page.getByText(level.title).first()).toBeVisible();

  for (let i = 0; i < level.questions.length; i++) {
    const q = level.questions[i];
    await expect(page.getByText(`Q ${i + 1} / 8`)).toBeVisible();
    await expect(page.getByText(q.q, { exact: true })).toBeVisible();

    // The correct answer is always opts[0] in the data; the UI shuffles it.
    await page.getByRole('button', { name: q.opts[0], exact: false }).click();
    await expect(page.getByText('✓ CORRECT')).toBeVisible();
    await expect(page.getByText(q.why, { exact: true })).toBeVisible();

    const last = i === level.questions.length - 1;
    await page.getByRole('button', { name: last ? /SEE DEBRIEF/ : /^NEXT/ }).click();
  }

  await expect(page.getByText('LEVEL DEBRIEF')).toBeVisible();
  await expect(page.getByText('8 / 8')).toBeVisible();
  await expect(page.getByText(`${level.badge} badge earned`)).toBeVisible();

  // Progress is saved and level 2 is unlocked.
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('otrise-v1')));
  expect(saved.best[0]).toBe(8);
  expect(saved.unlocked).toBe(2);

  expect(pageErrors, 'uncaught errors in the page').toEqual([]);
});
