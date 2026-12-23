import { test, expect } from '@playwright/test';

test('matching titles keep their published anchors and code formatting', async ({ page }) => {
  await page.goto('/blog/post/fluent-python-notes-part-2/');
  await expect(page.locator('h1')).toHaveCount(1);
  await expect(page.locator('h1')).toHaveAttribute('id', 'fluent-python-notes-part-2');
  await expect(page.locator('#chapter-7-functions-as-first-class-objects')).toBeVisible();

  await page.goto('/blog/post/1-billion-row-challenge-in-python/');
  await expect(page.locator('h1.post-title')).toHaveAttribute('id', 'the-1-billion-row-challenge-in-python');
  await expect(page.locator('.post-content table')).toHaveCount(3);
  await expect(page.locator('.codehilite pre code')).toHaveCount(3);
  await expect(page.locator('.codehilite .kn').first()).toHaveText('import');
  await expect(page.locator('.post-content a').first()).toHaveAttribute('target', '_blank');
});

test('Wrangler keeps source files private and canonicalizes slashless routes', async ({ request }) => {
  for (const path of ['/about', '/blog', '/blog/post/devcontainers']) {
    const response = await request.get(path, { maxRedirects: 0 });
    expect([301, 307, 308]).toContain(response.status());
    expect(new URL(response.headers().location, response.url()).pathname).toBe(path + '/');
  }
  for (const path of ['/src/content.config.ts', '/package.json', '/playwright.config.ts',
    '/blog_posts/devcontainers/devcontainers.md', '/.git/config', '/wrangler.jsonc']) {
    expect((await request.get(path)).status(), path).toBe(404);
  }
  const response = await request.get('/');
  expect(response.headers()['x-content-type-options']).toBe('nosniff');
});

test('factory header runs and pauses with the conveyor', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  const header = page.locator('.panorama');
  const sequences = () => header.evaluate(el =>
    el.getAnimations({ subtree: true }).filter(a => a.playState === 'running')
      .map(a => (a as CSSAnimation).animationName));
  await expect.poll(sequences).toEqual(expect.arrayContaining(['steam', 'rotate-cog', 'deliver']));
  await page.getByRole('button', { name: 'Pause animation' }).click();
  await expect.poll(sequences).toEqual([]);
  await page.reload();
  await expect(page.getByRole('button', { name: 'Play animation' })).toBeVisible();
  await expect.poll(sequences).toEqual([]);
  await page.getByRole('button', { name: 'Play animation' }).click();
  await expect.poll(sequences).toContain('deliver');
});
