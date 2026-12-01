import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
const source = readFileSync(new URL('../public/studio-footer.mjs', import.meta.url), 'utf8');
const component = readFileSync(new URL('../src/components/Footer.tsx', import.meta.url), 'utf8');
const layout = readFileSync(new URL('../src/app/layout.tsx', import.meta.url), 'utf8');
const page = readFileSync(new URL('../src/app/page.tsx', import.meta.url), 'utf8');

test('central matched pair and replacement in public and authenticated views', () => {
  assert.match(source, /https:\/\/oauth\.skoonline\.org\/sdk\/v2\.0\.0-preview\.3\/studio\.js/);
  assert.match(layout, /https:\/\/oauth\.skoonline\.org\/sdk\/v2\.0\.0-preview\.3\/studio\.css/);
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
    const mockSource = source.replace(/^import .*;$/m, "const STUDIO_RELEASE = '2.0.0-preview.3'; const mountStudioFooter = globalThis.mockStudioMount;");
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
