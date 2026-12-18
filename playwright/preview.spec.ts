import {test} from '@playwright/test';
test('factory layout proofs', async({page})=>{
  await page.goto('/');
  for(const width of [1360,740,396]){
    await page.setViewportSize({width,height:width>1100?960:1120});
    await page.locator('.passenger').first().waitFor();
    const shot=async (key:number,jpeg:Buffer)=>{
      const parts=jpeg.toString('base64').match(/.{1,6000}/g)!;
      for(let i=0;i<parts.length;i++)console.log('PROOF-'+key+'-'+i+'-'+parts[i]);
    };
    await shot(width,await page.screenshot({type:'jpeg',quality:78,fullPage:width>1000}));
    if(width===396)await shot(397,await page.locator('.screening').screenshot({type:'jpeg',quality:80}));
  }
});
