import { test, expect } from '@playwright/test';
import fs from 'node:fs/promises';

test('GitHub Pages paths, direct links, and existing course materials', async ({ page, baseURL, request }) => {
  const root = new URL('./', baseURL);
  test.skip(root.pathname !== '/MATH7243/', 'Run against the GitHub production build.');
  const outside = [], failures = [];
  page.on('request', request => {
    const url = new URL(request.url());
    if (url.origin === root.origin && !url.pathname.startsWith(root.pathname)) outside.push(url.pathname);
  });
  page.on('response', response => {
    if (response.status() >= 400) failures.push(`${response.status()} ${response.url()}`);
  });
  await page.goto('./#/book/ch05-1');
  const frame = page.frameLocator('iframe');
  await expect(frame.locator('.js-plotly-plot')).toBeVisible();
  await expect(page.locator('link[rel=icon]')).toHaveAttribute('href', '/MATH7243/favicon.svg');
  await expect(frame.locator('base')).toHaveAttribute('href', new URL('book/examples/ch05-1.html', root).href);
  await page.reload();
  await expect(frame.locator('.js-plotly-plot')).toBeVisible();
  await page.getByRole('tab', { name: /Book mathematics/ }).click();
  await expect(frame.locator('.katex').first()).toBeVisible();

  const course = await request.get(new URL('HTML/AI_Policy_Prompt.html', root).href);
  expect(course.ok()).toBe(true);
  expect(await course.text()).toBe(await fs.readFile('HTML/AI_Policy_Prompt.html', 'utf8'));
  expect(outside).toEqual([]);
  expect(failures).toEqual([]);
});
