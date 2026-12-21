import { test, expect } from '@playwright/test';

test('homepage identifies Justin and displays his blog', async ({ page }) => {
  await page.goto('/');

  await expect(page).toHaveTitle('Justin Smethers | Senior Analytics Engineer');
  await expect(page.getByRole('heading', { name: 'Justin Smethers' })).toBeVisible();
  await expect(page.getByText('I’m a senior analytics engineer at Brooklyn Data.', { exact: false })).toBeVisible();
  await expect(page.getByAltText('Justin Smethers profile')).toBeVisible();
  await expect(page.locator('.post-list-item > a').first()).toBeVisible();
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://justinsmethers.com/');
  const footer = page.getByRole('contentinfo');
  await expect(footer).toContainText('Justin Smethers');
  await expect(footer).not.toContainText('Ann Arbor');
  await expect(footer.locator('time')).toHaveCount(0);
  const profile = JSON.parse(await page.locator('script[type="application/ld+json"]').innerText());
  expect(profile['@type']).toBe('ProfilePage');
  expect(profile.mainEntity).toMatchObject({
    '@type': 'Person',
    name: 'Justin Smethers',
    sameAs: [
      'https://www.linkedin.com/in/justinsmethers/',
      'https://github.com/JustinSmethers',
    ],
  });
});

test('author page links to the blog and serves both profile images locally', async ({ page, request }) => {
  await page.goto('/');
  const homePhoto = page.getByRole('img', { name: 'Justin Smethers profile', exact: true });
  const homeImagePath = '/static/blog/images/justin-smethers-headshot.jpg';
  await expect(homePhoto).toHaveAttribute('src', homeImagePath);

  await page.getByRole('link', { name: 'About me', exact: true }).click();
  await expect(page).toHaveURL(/\/about\/$/);
  await expect(page.getByRole('heading', { name: 'Justin Smethers', exact: true })).toBeVisible();
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://justinsmethers.com/about/');
  const portraitPath = '/static/blog/images/justin-smethers-portrait.jpg';
  await expect(page.getByRole('img', { name: 'Justin Smethers in a navy sweatshirt' })).toHaveAttribute('src', portraitPath);
  const profile = JSON.parse(await page.locator('script[type="application/ld+json"]').innerText());
  expect(profile.mainEntity).toMatchObject({
    '@id': 'https://justinsmethers.com/#justin-smethers',
    image: 'https://justinsmethers.com' + portraitPath,
  });
  for (const path of [homeImagePath, portraitPath]) {
    const photo = await request.get(path);
    expect(photo.ok(), path).toBe(true);
    expect(photo.headers()['content-type'], path).toMatch(/^image\/jpeg/);
  }
  await page.getByRole('link', { name: 'Read the blog', exact: true }).click();
  await expect(page.locator('.post-list-item > a').first()).toBeVisible();
});
