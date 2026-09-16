import {test,expect} from '@playwright/test';
import fs from 'node:fs';
import {PNG} from 'pngjs';
const book=JSON.parse(fs.readFileSync('src/data/book.json'));

function coloredPixels(buffer){const png=PNG.sync.read(buffer);let count=0;for(let i=0;i<png.data.length;i+=4){const [r,g,b]=png.data.subarray(i,i+3);if(Math.max(r,g,b)-Math.min(r,g,b)>30&&Math.min(r,g,b)<170)count++;}return count;}
for(const viewport of [{width:1440,height:1080},{width:390,height:844}]){
  test(`3D scenes render and respond at ${viewport.width}px`,async({page})=>{
    await page.setViewportSize(viewport);const errors=[];page.on('pageerror',e=>errors.push(e.message));
    for(const id of ['projection','optimization','pca','kernel']){
      await page.goto(`./#/lab/${id}`);const canvas=page.locator('.scene canvas');await expect(canvas).toBeVisible();await expect.poll(()=>canvas.getAttribute('data-frame')).not.toBe('1');
      const before=await canvas.screenshot();expect(coloredPixels(before),id).toBeGreaterThan(350);await page.screenshot({path:`test-results/${id}-${viewport.width}.png`,fullPage:true});
      await canvas.focus();await canvas.press('ArrowLeft');await canvas.press('ArrowLeft');await page.waitForTimeout(150);const rotated=await canvas.screenshot();expect(Buffer.compare(before,rotated)).not.toBe(0);
      const range=page.locator('.parameters input[type=range]').first();const stats=await page.locator('.stats').innerText();await range.focus();await range.press('Home');await expect.poll(()=>page.locator('.stats').innerText()).not.toBe(stats);
      expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
      await expect(page.locator('.katex-error')).toHaveCount(0);
    }
    expect(errors).toEqual([]);
  });
}

test('advanced controls handle rank deficiency, descent, and exact PCA reconstruction',async({page})=>{
  await page.goto('./#/lab/projection');await page.getByRole('slider',{name:/Column separation/}).press('Home');await expect(page.getByText('Rank deficient:',{exact:false})).toBeVisible();await expect(page.locator('.stats')).toContainText('1 / 2');
  await page.goto('./#/lab/optimization');await page.getByRole('button',{name:'Reset descent',exact:true}).click();await page.getByRole('button',{name:'One iteration',exact:true}).click();await expect(page.locator('.stats')).toContainText('Completed updates1');await page.getByRole('button',{name:'Play descent',exact:true}).click();await expect(page.getByRole('button',{name:'Pause descent',exact:true})).toBeVisible();await page.getByRole('button',{name:'Pause descent',exact:true}).click();
  await page.goto('./#/lab/pca');await page.getByRole('button',{name:'3 PCs',exact:true}).click();await expect(page.locator('.stats')).toContainText('100.00%');
});

test('book navigation, context, and mobile chapter menu',async({page})=>{
  await page.goto('./#/book/ch26-1');await expect(page.locator('.eyebrow')).toContainText('27.6.1');await expect(page.frameLocator('iframe').locator('input[type=range]').first()).toBeVisible();await page.getByRole('tab',{name:/Book mathematics/}).click();await expect(page.frameLocator('iframe').locator('.katex').first()).toBeVisible();
  await page.setViewportSize({width:390,height:844});await page.getByRole('button',{name:'Open chapter navigation'}).click();await expect(page.locator('.sidebar')).toBeVisible();await page.getByRole('link',{name:/Kernel feature lifting/}).click();await expect(page.locator('h1')).toHaveText('Kernel feature lifting');await expect(page.locator('.sidebar')).not.toBeVisible();
});

test('all 83 original book examples initialize and respond to controls',async({page})=>{
  test.setTimeout(300000);const failures=[];let current='';page.on('pageerror',e=>failures.push(`${current}: ${e.message}`));
  await page.route('**/book/**',route=>route.request().frame()===page.mainFrame()?route.continue():route.fulfill({status:401,contentType:'text/html',body:'Sign in required'}));
  for(const e of book.chapters.flatMap(c=>c.examples)){
    current=e.id;await page.goto(`./#/book/${e.id}`);const f=page.frameLocator('iframe');await expect(f.locator('main')).toBeVisible();await page.waitForTimeout(140);
    const html=fs.readFileSync(`public/book/examples/${e.id}.html`,'utf8');
    if(/Plotly\.(?:newPlot|react)|data-demo=/.test(html))await expect(f.locator('.js-plotly-plot').first()).toBeVisible();
    await expect(f.locator('body')).not.toContainText(/Plotly(?:\.js)? (?:did not load|is not loaded|is unavailable)/i);
    const plot=f.locator('.js-plotly-plot');const count=await plot.count();const controls=f.locator('input[type=range],select,input[type=number],button');expect((await controls.count())+count,e.id).toBeGreaterThan(0);
    if(count)await expect.poll(()=>plot.first().evaluate(el=>Boolean(el._fullLayout))).toBe(true);
    const ranges=f.locator('input[type=range]');
    if(await ranges.count()){
      const slider=ranges.first();await slider.focus();await slider.press('ArrowRight');await slider.press('ArrowRight');
    }else if(await f.locator('select').count()){
      const select=f.locator('select').first();if(await select.locator('option').count()>1)await select.selectOption({index:1});
    }else if(await f.locator('button').count())await f.locator('button').first().click();
    await expect(f.locator('.katex-error')).toHaveCount(0);
    console.log(`Verified ${e.id}`);
  }
  expect(failures).toEqual([]);
});

test('representative original visualizations fit a phone viewport',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  for(const id of ['ch04-3','ch05-1','ch19-1','ch24-2','ch26-3','ch28-1']){
    await page.goto(`./#/book/${id}`);const frame=page.frameLocator('iframe');await expect(frame.locator('main')).toBeVisible();await page.waitForTimeout(250);
    const overflow=await frame.locator('body').evaluate(e=>({width:e.ownerDocument.documentElement.scrollWidth,viewport:e.ownerDocument.defaultView.innerWidth}));
    expect(overflow.width,`${id}: ${JSON.stringify(overflow)}`).toBeLessThanOrEqual(overflow.viewport+1);
    await page.screenshot({path:`test-results/book-${id}-390.png`,fullPage:true});
  }
});

test('private hosting: book assets load in the parent, not the opaque iframe',async({page})=>{
  const childRequests=[],counts=new Map();
  await page.route('**/book/**',async route=>{
    const request=route.request();
    if(request.frame()!==page.mainFrame()){
      childRequests.push(request.url());
      return route.fulfill({status:401,contentType:'text/html',body:'Sign in required'});
    }
    counts.set(new URL(request.url()).pathname,(counts.get(new URL(request.url()).pathname)||0)+1);
    const response=await route.fetch();
    if(request.url().endsWith('.html')){
      const html=(await response.text()).replace('</body>','<script>throw new Error("Hosting bootstrap must not run in the isolated example")</script></body>');
      return route.fulfill({response,body:html});
    }
    await route.fulfill({response,headers:{...response.headers(),'Cross-Origin-Resource-Policy':'same-origin'}});
  });
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.goto('./#/book/ch05-1');
  const frame=page.frameLocator('iframe');
  await expect(frame.locator('.js-plotly-plot')).toBeVisible();
  const before=await frame.locator('#ch05-projection-output').innerText();
  await frame.locator('#ch05-y1').press('ArrowRight');
  await expect(frame.locator('#ch05-projection-output')).not.toHaveText(before);
  await expect(page.locator('iframe')).toHaveAttribute('sandbox','allow-scripts allow-downloads');
  await expect(frame.locator('script[src],link[rel=stylesheet]')).toHaveCount(0);
  await page.waitForTimeout(600);
  const height=await page.locator('iframe').evaluate(el=>el.getBoundingClientRect().height);
  await page.waitForTimeout(600);
  expect(await page.locator('iframe').evaluate(el=>el.getBoundingClientRect().height)).toBe(height);
  expect(height).toBeLessThan(3000);
  await page.getByRole('tab',{name:/Book mathematics/}).click();
  await expect(page.frameLocator('iframe').locator('.katex').first()).toBeVisible();
  await page.getByRole('tab',{name:'Original example',exact:true}).click();
  await expect(page.frameLocator('iframe').locator('.js-plotly-plot')).toBeVisible();
  expect(counts.get(new URL('book/assets/plotly.min.js',page.url()).pathname)).toBe(1);
  expect(childRequests).toEqual([]);
  expect(errors).toEqual([]);
});

test('failed private asset fetch shows a recoverable error and retries',async({page})=>{
  let calls=0;
  await page.route('**/book/assets/plotly.min.js',async route=>{
    if(++calls===1)return route.fulfill({status:401,contentType:'text/html',body:'Sign in required'});
    await route.continue();
  });
  await page.goto('./#/book/ch05-1');
  await expect(page.getByRole('alert')).toContainText('could not be loaded');
  await page.getByRole('button',{name:'Try again'}).click();
  await expect(page.frameLocator('iframe').locator('.js-plotly-plot')).toBeVisible();
  expect(calls).toBe(2);
});
