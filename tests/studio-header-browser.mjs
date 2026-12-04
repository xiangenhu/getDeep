// Native Next.js app + real canonical Studio modules. All identity/API data is synthetic.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
const { chromium } = await import(pathToFileURL(process.env.STUDIO_BROWSER_DRIVER).href);
const base = process.env.STUDIO_APP_URL || 'http://127.0.0.1:3000';
const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox','--disable-dev-shm-usage'] });
await mkdir('u04-evidence', { recursive: true });
try {
 for (const width of [1280,768,390,320]) {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  const calls = [];
  await context.route('**/api/**', async route => {
   const req = route.request(), path = new URL(req.url()).pathname;
   calls.push(path);
   if (path === '/api/auth') {
    const action = req.postDataJSON()?.action;
    return route.fulfill({ json: action === 'userinfo' ? { user: { name:'Synthetic Subtext researcher', email:'synthetic@example.invalid', provider:'google' } } : { ok:true } });
   }
   if (path === '/api/profile') return route.fulfill({ json:{ profile:{ defaultLanguage:'en', theme:'dark', customVoice:'fixture-voice' } } });
   if (/generate|tts|upload|movie/.test(path)) throw Error('Unexpected paid/content request: '+path);
   return route.fulfill({ json:{ ok:true } });
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(base);
  const header = page.locator('header.studio-header');
  await header.waitFor();
  const login = page.locator('subtext-studio-login');
  await login.getByRole('button', { name:'Continue with Google', exact:true }).waitFor();
  assert.equal(await header.count(),1);
  assert.equal(await page.locator('footer.studio-footer').count(),1);
  assert.equal(await page.locator('subtext-studio-login').count(),1);
  assert.equal(await header.locator('.studio-profile').count(),0);
  assert(await header.getByRole('button',{name:'Help',exact:true}).isDisabled());
  assert(await header.getByRole('button',{name:'BugFix & feedback',exact:true}).isDisabled());
  await header.getByRole('button',{name:'Sign in',exact:true}).click();
  assert(await login.getByRole('button').first().evaluate(n=>n===n.getRootNode().activeElement));
  await page.evaluate(()=>window.__u04NavigationSentinel='same-document');
  await header.getByRole('button',{name:'Language',exact:true}).click();
  await header.getByRole('combobox',{name:'Language',exact:true}).selectOption('zh');
  await header.getByRole('button',{name:'语言',exact:true}).waitFor();
  await page.locator('footer.studio-footer').getByRole('button',{name:'探索工作室',exact:true}).waitFor();
  assert.equal(await page.evaluate(()=>window.__u04NavigationSentinel),'same-document');
  assert.equal(await page.evaluate(()=>localStorage.getItem('subtext_locale')),'zh');
  await header.getByRole('button',{name:'语言',exact:true}).click();
  await header.getByRole('combobox',{name:'语言',exact:true}).selectOption('ar');
  await page.waitForFunction(()=>document.documentElement.dir==='rtl');
  await page.reload();
  await header.getByRole('button',{name:'Language',exact:true}).waitFor();
  assert.equal(await page.locator('html').getAttribute('dir'),'rtl');
  await header.getByRole('button',{name:'Language',exact:true}).click();
  await header.getByRole('combobox',{name:'Language',exact:true}).selectOption('en');
  await page.waitForFunction(()=>document.documentElement.dir==='ltr');
  await page.evaluate(()=>localStorage.setItem('subtext_gateway_token','synthetic-local-fixture-only'));
  await page.reload();
  await header.locator('.studio-profile>.studio-control').waitFor();
  assert.match(await header.locator('.studio-user').textContent(),/Synthetic Subtext researcher/);
  assert.equal(await page.evaluate(()=>document.querySelector('subtext-studio-header').configuration.auth.role),undefined);
  assert.equal(await page.evaluate(()=>JSON.stringify(document.querySelector('subtext-studio-header').configuration).includes('synthetic-local-fixture-only')),false);
  await header.locator('.studio-profile>.studio-control').click();
  assert(await header.locator('.studio-profile .studio-popover').getByRole('button',{name:'Profile & AI',exact:true}).isDisabled());
  assert(await header.getByRole('button',{name:'Sign out of Studio',exact:true}).isDisabled());
  await header.getByRole('button',{name:'App account settings',exact:true}).click();
  await page.getByText('Default Language',{exact:true}).waitFor();
  await page.getByRole('button',{name:'Cancel',exact:true}).waitFor();
  await page.getByRole('button',{name:'Cancel',exact:true}).click();
  await header.getByRole('button',{name:'Appearance',exact:true}).click();
  await header.getByRole('combobox',{name:'Appearance',exact:true}).selectOption('classic');
  await page.waitForFunction(()=>document.documentElement.getAttribute('data-theme')==='classic');
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  const bounds=await header.boundingBox();
  assert(bounds.x>=0&&bounds.x+bounds.width<=width);
  for(const control of await header.locator('.studio-controls>.studio-control,.studio-controls>div>.studio-control').all()) {
   const b=await control.boundingBox(); assert(b.width>=44&&b.height>=44); assert(b.x>=0&&b.x+b.width<=width);
  }
  await page.screenshot({path:'u04-evidence/subtext-'+width+'.png'});
  assert(!calls.some(p=>/generate|tts|upload|movie/.test(p)));
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({width,header:1,footer:1,nativeLanguage:'PASS',rtlPersistence:'PASS',nativeProfile:'PASS',nativeTheme:'PASS',identity:'synthetic verified API only',paidCalls:0}));
  await context.close();
 }
} finally { await browser.close(); }
