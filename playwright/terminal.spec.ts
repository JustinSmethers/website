import { expect, test } from '@playwright/test';

test('conveyor signs fit on phones, split windows, tablets and desktops', async ({ page }) => {
  await page.emulateMedia({reducedMotion: 'reduce'});
  await page.goto('/');
  await expect(page.locator('body')).toHaveClass(/queue/);
  for (const width of [320, 375, 390, 430, 540, 550, 551, 640, 720, 759, 760, 768, 820, 912, 979, 980, 1024, 1179, 1180, 1280, 1440, 1600, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    await expect.poll(() => page.locator('.belt').count()).toBe(
      Math.ceil(await page.locator('.post-list-item').count() / (width < 760 ? 1 : width < 1180 ? 2 : width < 1580 ? 3 : 4))
    );
    // Layout updates on the next ResizeObserver delivery, even within a breakpoint.
    await expect.poll(() => page.evaluate(() => {
      const errors: string[] = [];
      const rects: DOMRect[] = [];
      const sky = document.querySelector('.panorama svg')!.getBoundingClientRect();
      const bio = document.querySelector('.intro p')!.getBoundingClientRect();
      const portrait = document.querySelector('.intro img')!.getBoundingClientRect();
      if (portrait.width < (innerWidth < 980 ? 74 : 108) ||
          Math.abs(portrait.width - portrait.height) > 1 ||
          portrait.top < document.querySelector('nav')!.getBoundingClientRect().bottom ||
          sky.bottom - portrait.bottom < sky.height * .27) {
        errors.push('portrait size or position');
      }
      rects.push(portrait);
      const clearance = innerWidth < 760 ? sky.height * 0.84 : sky.height * 0.31;
      if (sky.bottom - bio.bottom < clearance) errors.push('bio touches scenery');
      if (document.documentElement.scrollWidth > innerWidth) errors.push('page overflow');
      document.querySelectorAll<HTMLElement>('.post-list-title, .reading-list a, .intro h1, .intro p').forEach(el => {
        const b = el.getBoundingClientRect();
        if (!b.width || !b.height) return;
        if (el.scrollWidth > el.clientWidth + 1 || b.left < 0 || b.right > innerWidth ||
            parseFloat(getComputedStyle(el).fontSize) < 15) errors.push(el.innerText);
        if (rects.some(a=>b.right>a.left && b.left<a.right && b.bottom>a.top && b.top<a.bottom)) {
          errors.push('text collision ' + el.innerText);
        }
        rects.push(b);
      });
      document.querySelectorAll<HTMLElement>('.film').forEach(card=>{
        const box = card.querySelector('.screen')!.getBoundingClientRect();
        const title = card.querySelector('h3')!;
        if (box.width < 206 || box.height < 206 || title.scrollWidth > title.clientWidth + 1 ||
            title.getBoundingClientRect().top < box.bottom) errors.push('recording clipped');
      });
      const tracks = [...document.querySelectorAll('.belt')].map(el=>el.getBoundingClientRect().top);
      document.querySelectorAll('.passenger').forEach(el=>{
        const b = el.getBoundingClientRect();
        const feet = b.bottom - b.width * 7 / 110;
        if (!tracks.some(y=>Math.abs(feet-y) <= 4)) errors.push('misaligned feet');
      });
      return errors;
    }), {message: String(width)}).toEqual([]);
  }
});

test('signs, reduced motion and a stable alternative to the queue', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Play animation' })).toBeVisible();
  const first = page.locator('.post-list-item').first();
  await first.locator('button').click();
  await expect(first.locator('.description')).toBeVisible();
  await expect(first.locator('.description')).toHaveCSS('transition-duration', '0s');
  await page.keyboard.press('Escape');
  await expect(first.locator('.description')).toBeHidden();
  await page.getByRole('button', {name:'List view'}).click();
  await expect(first.locator('.post-list-blurb')).toBeVisible();
  await expect(first.locator('button')).toBeHidden();
  await page.reload();
  await page.getByRole('button', {name:'Queue view'}).click();
  await first.locator('.passenger').hover();
  await expect(first.locator('.description')).toBeVisible();
});

test('hovering either the character or the card previews the post', async ({ page }) => {
  await page.goto('/');
  const writing = page.getByRole('region', { name: 'Writing', exact: true });
  await expect(writing.getByText(/Follow the arrows/)).toHaveCount(0);
  const first = writing.locator('.post-list-item').first();
  const character = first.getByRole('button');
  const card = first.getByRole('link');
  const description = card.locator('.post-list-blurb');
  for (const target of [card, character]) {
    await expect(description).toBeHidden();
    await target.hover();
    await expect(description).toBeVisible();
    await expect(character).toHaveAttribute('aria-expanded', 'true');
    await writing.getByRole('heading', { name: 'Writing', exact: true }).hover();
    await expect(character).toHaveAttribute('aria-expanded', 'false');
  }
  await expect(description).toBeHidden();
});

test('moving between cards animates both previews without restarting the belt', async ({ page }) => {
  await page.goto('/');
  const cards = page.locator('.queue .placard');
  const first = cards.first().locator('.description');
  const second = cards.nth(1).locator('.description');
  const belt = await page.locator('.belt').first().elementHandle();
  await first.evaluate(el => {
    el.addEventListener('transitionend', event => {
      if (event instanceof TransitionEvent && event.propertyName === 'grid-template-rows')
        el.setAttribute('data-finished-height', getComputedStyle(el).height);
    });
  });
  await cards.first().hover();
  await expect(first).toHaveAttribute('data-finished-height', /^[1-9]/);
  await cards.nth(1).hover();
  await expect(first).toHaveAttribute('data-finished-height', '0px');
  await expect(first).toBeHidden();
  await expect(second).toHaveCSS('opacity', '1');
  expect(await belt.evaluate(el => el.isConnected)).toBe(true);
  await page.keyboard.press('Escape');
  await expect(second).toBeHidden();
});

test('touch preview leaves the title as a direct link', async ({ browser }) => {
  const page = await browser.newPage({hasTouch:true, isMobile:true,viewport:{width:390,height:844}});
  await page.goto('/');
  const first = page.locator('.post-list-item').first();
  await first.locator('button').tap();
  await expect(first.locator('.description')).toBeVisible();
  const controls = await page.locator('.toolbar').boundingBox();
  const sign = await first.locator('a').boundingBox();
  expect(sign!.y).toBeGreaterThan(controls!.y + controls!.height);
  await first.locator('a').tap();
  await expect(page).toHaveURL(/\/blog\/post\//);
  await page.close();
});

test('passengers exit, return and stop on pause', async ({page}) => {
  await page.goto('/');
  await page.locator('[data-filter-tag="notes"]').click();
  await expect(page.locator('.ghost').first()).toBeAttached();
  await expect(page.locator('.ghost')).toHaveCount(0);
  await page.locator('[data-filter-tag="all"]').click();
  await page.getByRole('button',{name:'Pause animation'}).click();
  await expect(page.locator('.walking')).toHaveCount(0);
  await expect(page.locator('.post-list-item:visible')).toHaveCount(await page.locator('.post-list-item').count());
});

test('the static writing and newsstand links work without scripts', async ({ browser }) => {
  const page = await browser.newPage({javaScriptEnabled:false});
  await page.goto('/');
  await expect(page.locator('.post-list-item a').first()).toBeVisible();
  await expect(page.locator('.reading-list a').first()).toBeVisible();
  await expect(page.locator('.filters')).toBeHidden();
  await page.close();
});

test('the belts alternate direction and retain their arrows while paused', async ({page}) => {
  await page.goto('/');
  const belt = page.locator('.belt');
  const style = () => belt.evaluateAll(nodes => nodes.map(el => {
    const css = getComputedStyle(el, '::before');
    return [css.animationName, css.transform, css.backgroundImage.includes('svg')];
  }));
  const rows = await style();
  expect(rows[0]).toEqual(['ride', 'none', true]);
  expect(rows[1][1]).toContain('matrix(-1');
  await page.getByRole('button',{name:'Pause animation'}).click();
  expect((await style())[0]).toEqual(['none', 'none', true]);
});

test('recordings scroll independently, using one player only after a click', async ({page}) => {
  await page.route('https://www.youtube-nocookie.com/**', route =>
    route.fulfill({status:200,contentType:'text/html',body:'<title>Embedded player</title>'}));
  await page.setViewportSize({width:390,height:844});
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/');
  const strip = page.locator('#films');
  const films = strip.locator('.film');
  const frame = strip.locator('iframe');
  await expect(frame).toHaveCount(0);
  expect(await films.count()).toBeGreaterThanOrEqual(3);
  await page.locator('[data-filter-tag="notes"]').click();
  await expect(films.first()).toBeVisible();
  await page.getByRole('button',{name:'Next talk'}).click();
  await expect.poll(() => strip.evaluate(el=>el.scrollLeft)).toBeGreaterThan(200);
  await page.getByRole('button',{name:'Previous talk'}).click();
  await expect.poll(() => strip.evaluate(el=>el.scrollLeft)).toBeLessThan(2);
  for (const card of await films.all()) {
    const id = await card.getAttribute('data-video');
    await expect(card.locator('.play-talk')).toHaveAttribute('href','https://www.youtube.com/watch?v='+id);
    const still = card.locator('img.film-cover');
    await still.scrollIntoViewIfNeeded();
    await expect.poll(() => still.evaluate((img:HTMLImageElement)=>img.naturalWidth)).toBeGreaterThanOrEqual(480);
    await card.locator('.play-talk').click();
    await expect(frame).toHaveCount(1);
    await expect(frame).toHaveAttribute('src','https://www.youtube-nocookie.com/embed/'+id+'?autoplay=1&playsinline=1');
    await expect(card.locator('iframe')).toBeVisible();
  }
});
