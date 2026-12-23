import { chromium } from '@playwright/test';
import { mkdir } from 'node:fs/promises';

const sizes = [[1440,1000],[1280,800],[768,1024],[390,844],[375,667]];
const pages = {
  home: '/', about: '/about/',
  reading: '/blog/post/reading-2026-12-23/',
  technical: '/blog/post/fluent-python-notes-part-2/',
  images: '/blog/post/terminal-agents-just-got-scary-good/',
  code: '/blog/post/1-billion-row-challenge-in-python/',
};

export async function capture(origin, output, setupPage = async () => {}, only = null) {
  const browser = await chromium.launch();
  await mkdir(output, {recursive:true});
  try {
    for (const theme of ['factory','simple']) {
      const page = await browser.newPage({baseURL:origin, reducedMotion:'reduce'});
      await setupPage(page);
      await page.addInitScript(value => localStorage.setItem('terminal.theme', value), theme);
      for (const [width,height] of sizes) {
        await page.setViewportSize({width,height});
        for (const [name, url] of Object.entries(pages)) {
          const file = name+'-'+theme+'-'+width+'x'+height+'.png';
          if (only && !only.has(file)) continue;
          const response = await page.goto(url);
          if (!response.ok()) throw Error(url + ' ' + response.status());
          await page.evaluate(async () => {
            await Promise.all([...document.images].map(img => {
              img.loading = 'eager';
              return img.decode();
            }));
            await document.fonts.ready;
            document.getAnimations().forEach(a => { a.pause(); a.currentTime = 0; });
            document.querySelectorAll('svg').forEach(svg => {
              svg.pauseAnimations();
              svg.setCurrentTime(0);
            });
            await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
          });
          await page.screenshot({path:output+'/'+file,fullPage:true,animations:'disabled'});
        }
      }
      await page.close();
    }
  } finally { await browser.close(); }
}

if (process.argv[1].endsWith('/capture.mjs')) await capture(process.argv[2],process.argv[3]);
