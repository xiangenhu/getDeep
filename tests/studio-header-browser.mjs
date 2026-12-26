// Native Next.js app + real canonical Studio modules. All identity/API data is synthetic.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
const { chromium } = await import(pathToFileURL(process.env.STUDIO_BROWSER_DRIVER).href);
const base = process.env.STUDIO_APP_URL || 'http://127.0.0.1:3000';
const origin='https://subtext.fixture.invalid';
const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox','--disable-dev-shm-usage'] });
await mkdir('u04-evidence', { recursive: true });
try {
 for (const width of [1280,768,390,320]) {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  // A fixed synthetic HTTPS origin exercises the production-only email iframe.
  // Only this fixture host is forwarded to the local built Next server.
  await context.route(origin+'/**',async route=>{const url=new URL(route.request().url());const response=await route.fetch({url:base+url.pathname+url.search});await route.fulfill({response});});
  const calls = [], logoutRequests = []; let authenticated = false;
  await context.route('**/api/**', async route => {
   const req = route.request(), path = new URL(req.url()).pathname;
   calls.push(path);
   if (path.startsWith('/api/studio/logout')) {
    logoutRequests.push([req.method(),path]);
    if (path !== '/api/studio/logout' || req.method() !== 'POST') return route.fulfill({status:405,json:{error:'Unexpected logout scope or method'}});
    if (logoutRequests.length === 1) return route.fulfill({status:503,json:{error:'Fixture logout unavailable',localSignedOut:false}});
    authenticated = false;
    return route.fulfill({json:{ok:true,localSignedOut:true}});
   }
   if (path === '/api/studio/config') return route.fulfill({ json: { configured:true, clientId:'subtext-synthetic-fixture', capabilities:['text','speech'] } });
   if (path === '/api/studio/session') return route.fulfill({ json: { configured:true, user:authenticated ? { name:'Synthetic Subtext researcher', email:'synthetic@example.invalid', provider:'email-password' } : null } });
   if (path === '/api/studio/genai/settings') return route.fulfill({ json: { configured:true, linked:false, providers:[], message:'Synthetic settings fixture; no external account.' } });
   if (path === '/api/studio/account') return route.fulfill({ json: { configured:true, connected:true, message:'Synthetic verified Studio account' } });
   if (path === '/api/studio/smtp/status') return route.fulfill({ json: { configured:true, connected:false } });
   if (path === '/api/profile') return route.fulfill({ json:{ profile:{ defaultLanguage:'en', theme:'dark', customVoice:'fixture-voice' } } });
   if (/generate|tts|upload|movie/.test(path)) throw Error('Unexpected paid/content request: '+path);
   return route.fulfill({ json:{ ok:true } });
  });
  await context.route('**/auth/studio**', route => new URL(route.request().url()).searchParams.get('automatic') === '1' ? route.fulfill({ status:302, headers:{ location:origin+'/?login=anonymous' }, body:'' }) : route.fulfill({ contentType:'text/html', body:'<!doctype html><title>Synthetic central sign-in handoff</title><p>Sign-in navigation fixture</p>' }));
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  const requestsFailed=[];page.on('requestfailed', request=>requestsFailed.push({url:request.url(),error:request.failure()?.errorText}));
  await page.goto(origin);
  const header = page.locator('header.studio-header');
  try { await header.waitFor(); } catch (error) { console.log(JSON.stringify({ width, errors, requestsFailed, location:page.url(), hosts:await page.locator('subtext-studio-header').count(), body:(await page.locator('body').innerText()).slice(0,1500) }));await page.screenshot({path:'u04-evidence/subtext-failed-'+width+'.png'});throw error; }
  await page.getByRole('button', { name:'Sign in with Studio', exact:true }).waitFor();
  assert.equal(await header.count(),1);
  assert.equal(await page.locator('footer.studio-footer').count(),1);
  assert.equal(await page.locator('subtext-studio-login').count(),0);
  assert.equal(await header.locator('.studio-profile').count(),0);
  assert(await header.getByRole('button',{name:'Help',exact:true}).isDisabled());
  // Current canonical SDK provides the shared local draft panel even when the app
  // has no native feedback adapter. Open/close only; never submit a real report.
  const feedback=header.getByRole('button',{name:'BugFix & feedback',exact:true});
  assert(await feedback.isEnabled());
  await feedback.click();
  const feedbackDialog=page.getByRole('dialog',{name:'BugFix & feedback',exact:true});
  await feedbackDialog.waitFor();
  await feedbackDialog.getByRole('button',{name:'Close feedback',exact:true}).click();
  await feedbackDialog.waitFor({state:'hidden'});
  for(const method of ['google','email']){
   if(method==='google')await header.getByRole('button',{name:'Sign in',exact:true}).click();
   else await page.getByRole('button',{name:'Sign in with Studio',exact:true}).click();
   await page.getByRole('dialog').waitFor();
   assert.equal(await page.getByRole('button',{name:'Continue with Google',exact:true}).count(),1);
   assert.equal(await page.getByRole('button',{name:'Continue with email',exact:true}).count(),1);
   assert.equal(await page.locator('input[type="password"]').count(),0);
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   await page.getByRole('button',{name:method==='google'?'Continue with Google':'Continue with email',exact:true}).click();
   if(method==='google')await page.waitForURL(url=>url.pathname==='/auth/studio'&&url.searchParams.get('method')==='google');
   else {
    const emailFrame=page.locator('iframe[title="Sign in with email"]');await emailFrame.waitFor();
    assert.equal(new URL(await emailFrame.getAttribute('src')).searchParams.get('method'),'email');
    await page.frameLocator('iframe[title="Sign in with email"]').getByText('Sign-in navigation fixture',{exact:true}).waitFor();
    assert.equal(new URL(page.url()).origin,origin);assert.equal(new URL(page.url()).pathname,'/');
    await page.getByRole('button',{name:'Close',exact:true}).click();
   }
   await page.goto(origin);await header.waitFor();
   await page.getByRole('button',{name:'Sign in with Studio',exact:true}).waitFor();
  }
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
  authenticated = true;
  await page.reload();
  await header.locator('.studio-profile>.studio-control').waitFor();
  assert.match(await header.locator('.studio-user').textContent(),/Synthetic Subtext researcher/);
  assert.equal(await page.evaluate(()=>document.querySelector('subtext-studio-header').configuration.auth.role),undefined);
  assert.equal(await page.evaluate(()=>JSON.stringify(document.querySelector('subtext-studio-header').configuration).includes('synthetic-local-fixture-only')),false);
  await header.locator('.studio-profile>.studio-control').click();
  const profileAction=header.locator('.studio-profile .studio-popover').getByRole('button',{name:'Profile & AI',exact:true});
  assert(await profileAction.isEnabled());
  await profileAction.click();
  const aiDialog=page.getByRole('dialog',{name:'Profile and AI settings',exact:true});await aiDialog.waitFor();
  await aiDialog.getByRole('button',{name:'Close',exact:true}).click();
  await aiDialog.waitFor({state:'hidden'});
  const profileTrigger=header.locator('.studio-profile>.studio-control');
  await profileTrigger.click();
  const localLogout=header.getByRole('group',{name:'Profile & AI',exact:true}).getByRole('button',{name:'Sign out of this app',exact:true});
  await localLogout.waitFor({state:'visible'});
  assert.equal(await localLogout.count(),1);
  assert(await localLogout.isEnabled());
  assert.equal(await header.getByRole('button',{name:'Sign out of Studio',exact:true}).count(),0);
  assert.equal(await header.locator('[data-studio-focus="Sign out of Studio"],#studio-signout-scope').count(),0);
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
  // The shared menu must use only the local endpoint, including on retry.
  const localRequest=['POST','/api/studio/logout'];
  await profileTrigger.click();
  await localLogout.click();
  await page.locator('subtext-studio-header [role=status]').filter({hasText:'Unable to complete this action'}).waitFor({state:'attached'});
  assert.deepEqual(logoutRequests,[localRequest]);
  assert.match(await header.locator('.studio-user').textContent(),/Synthetic Subtext researcher/);
  await profileTrigger.click();
  await localLogout.click();
  await header.getByRole('button',{name:'Sign in',exact:true}).waitFor();
  await page.getByRole('button',{name:'Sign in with Studio',exact:true}).waitFor();
  assert.equal(await header.locator('.studio-profile').count(),0);
  assert.deepEqual(logoutRequests,[localRequest,localRequest]);
  assert(!calls.some(p=>/generate|tts|upload|movie/.test(p)));
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({width,header:1,footer:1,nativeLanguage:'PASS',rtlPersistence:'PASS',nativeProfile:'PASS',nativeTheme:'PASS',identity:'synthetic verified API only',paidCalls:0}));
  await context.close();
 }
} finally { await browser.close(); }
