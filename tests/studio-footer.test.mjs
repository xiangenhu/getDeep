import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
const source = readFileSync(new URL('../public/studio-footer.mjs', import.meta.url), 'utf8');
const component = readFileSync(new URL('../src/components/Footer.tsx', import.meta.url), 'utf8');
const layout = readFileSync(new URL('../src/app/layout.tsx', import.meta.url), 'utf8');
const page = readFileSync(new URL('../src/app/page.tsx', import.meta.url), 'utf8');

test('central matched pair and replacement in public and authenticated views', () => {
  assert.match(source, /https:\/\/oauth\.skoonline\.org\/sdk\/studio\.js/);
  assert.match(layout, /https:\/\/oauth\.skoonline\.org\/sdk\/studio\.css/);
  assert.doesNotMatch(source, /STUDIO_RELEASE|preview\.[0-9]/);
  assert.doesNotMatch(component, /<footer|footer\.brand|footer\.quote/);
  assert.match(page, /<LandingHero \/>\s*<Footer \/>/);
  assert.match(page, /\{showFooter && <Footer \/>\}/);
  assert.match(page, /<ProfileEditor \/>\s*<Footer \/>/);
  assert.match(page, /const showFooter = phase !== 'presenting'/);
});

test('mocked SDK lifecycle, locale, disconnect and failed mount', async () => {
  const calls = [];
  let cls;
  globalThis.HTMLElement = class {
    isConnected = true;
    language = 'en';
    getAttribute() { return this.language; }
  };
  globalThis.customElements = { get: () => cls, define: (_, value) => { cls = value; } };
  globalThis.window = { location: { origin: 'https://subtext.xiangenhu.info' } };
  globalThis.mockStudioMount = (_, options) => {
    calls.push(options);
    if (options.language === 'fail') throw Error('outage');
    return { destroy() { calls.push('destroy'); } };
  };
  try {
    const mockSource = source.replace(/^import .*;$/m, "const mountStudioFooter = globalThis.mockStudioMount;");
    await import('data:text/javascript;base64,' + Buffer.from(mockSource).toString('base64'));
    const host = new cls();
    host.connectedCallback();
    host.language = 'zh';
    host.attributeChangedCallback('data-language', 'en', 'zh');
    host.language = 'fail';
    assert.doesNotThrow(() => host.attributeChangedCallback('data-language', 'zh', 'fail'));
    host.disconnectedCallback();
    assert.deepEqual(calls, [
      { language:'en', appUrl:'https://subtext.xiangenhu.info' }, 'destroy',
      { language:'zh', appUrl:'https://subtext.xiangenhu.info' }, 'destroy',
      { language:'fail', appUrl:'https://subtext.xiangenhu.info' },
    ]);
  } finally {
    for (const key of ['HTMLElement','customElements','window','mockStudioMount']) delete globalThis[key];
  }
});


test('public showcase is self-contained and lasts exactly two minutes', () => {
 const facts=readFileSync(new URL('../public/factsheet.html',import.meta.url),'utf8');
 const teaser=readFileSync(new URL('../public/teasers/about.html',import.meta.url),'utf8');
 for(const section of ['Theory','Technology','Applications','Impacts'])assert.match(facts,new RegExp('<h2\\b[^>]*>\\s*'+section+'\\s*</h2>'));
 assert.equal([...teaser.matchAll(/data-dur="(\d+)"/g)].reduce((sum,m)=>sum+Number(m[1]),0),120);
 assert.match(teaser,/requestAnimationFrame/);assert.match(teaser,/prefers-reduced-motion/);
 assert.match(teaser,/href="\/factsheet.html"/);assert.match(teaser,/href="\/"/);
 assert.doesNotMatch(teaser+facts,/<script[^>]+src=|<link[^>]+href="https:/);
});
