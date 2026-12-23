import { expect, test } from '@playwright/test';

test('style follows navigation without losing Factory preferences', async ({ page }) => {
  await page.goto('/');
  const factory = page.getByRole('button', { name: 'Factory', exact: true });
  const simple = page.getByRole('button', { name: 'Simple', exact: true });
  await expect(factory).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'List view' }).click();
  await page.locator('[data-filter-tag="notes"]').click();
  await simple.click();
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(34, 34, 34)');
  await expect(page.locator('.actions')).toBeHidden();
  await expect(page.locator('[data-filter-tag="notes"]')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('.placard:visible').first().click();
  await expect(simple).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.thumbnail')).toBeVisible();
  await expect(page.locator('.post-art')).toBeHidden();
  await factory.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.post-art svg')).toBeVisible();
  await expect(page.locator('.thumbnail')).toBeHidden();
  await page.reload();
  await expect(factory).toHaveAttribute('aria-pressed', 'true');
  await page.goBack();
  await expect(factory).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('button', { name: 'Queue view' })).toBeVisible();
});

test('switching from the queue to Simple and back works on weekly issues', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Simple' }).click();
  await expect(page.locator('.passenger').first()).toBeHidden();
  await expect(page.locator('.post-list-blurb').first()).toBeVisible();
  await page.locator('.reading-list a').first().click();
  await expect(page.locator('.reading-issue .post-content a').first()).toBeVisible();
  await expect(page.locator('.issue-art')).toBeHidden();
  await page.getByRole('button', { name: 'Factory' }).click();
  await expect(page.locator('.issue-art svg')).toBeVisible();
  await page.getByRole('link', { name: 'All writing' }).click();
  await expect(page.locator('.passenger').first()).toBeVisible();
});

test('navigation and articles fit both styles on narrow screens', async ({ page }) => {
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('/');
  const posts = await page.locator('.placard,.reading-list a').evaluateAll(links =>
    links.map(link => (link as HTMLAnchorElement).href));
  for (const url of ['/', ...posts]) {
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    for (const style of ['Simple', 'Factory']) {
      await page.getByRole('button', { name: style, exact: true }).click();
      const overflow = await page.evaluate(() => {
        return [...document.querySelectorAll('nav, .post-content, .headline, .post-list-title')]
          .some(el => el.scrollWidth > el.clientWidth + 1);
      });
      expect(overflow, style + ' ' + url).toBe(false);
    }
  }
});

test('storage restrictions still allow switching on the page', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', { get() { throw new Error('Unavailable'); } });
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'Simple' }).click();
  await expect(page.locator('.panorama')).toBeHidden();
  await page.getByRole('button', { name: 'Factory' }).click();
  await expect(page.locator('.passenger').first()).toBeVisible();
});
