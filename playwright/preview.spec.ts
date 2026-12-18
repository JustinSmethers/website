import {test} from '@playwright/test';

// Temporary visual review of the public homepage in the non-deploying draft.
test('terminal design proofs', async ({page}) => {
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/');
  for (const width of [1440,820,640,390,320]) {
    await page.setViewportSize({width,height:width>1000?1550:1090});
    await page.locator('.passenger').first().waitFor();
    if(width === 390) await page.locator('.passenger').first().click();
    const jpeg = await page.screenshot({type:'jpeg',quality:74});
    const parts = jpeg.toString('base64').match(/.{1,6000}/g)!;
    for (let i=0;i<parts.length;i++) console.log('PROOF-'+width+'-'+i+'-'+parts[i]);
    await page.keyboard.press('Escape');
  }
});
