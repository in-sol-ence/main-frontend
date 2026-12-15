import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, existsSync} from 'node:fs';
import {parseHTML} from 'linkedom';
import {cta, journey} from '../../copy/landing.js';

const site = new URL('../../dist/site/', import.meta.url);
const html = readFileSync(new URL('index.html', site), 'utf8');
const {document} = parseHTML(html);

test('the page keeps only the planned sections, in order', () => {
  const ids = [...document.querySelectorAll('main > section')].map(s => s.id || s.className);
  assert.deepEqual(ids, ['hero', 'why', 'curriculum', 'institutions']);
  for (const gone of ['#demo', '#approach', '#questions', '.learning-strip', '.comparison', '.faq-list', '[data-mind-map]', '.signature-footer'])
    assert.equal(document.querySelector(gone), null, `${gone} was removed`);
});

test('in-page links only point at sections that exist', () => {
  for (const link of document.querySelectorAll('a[href^="#"]')) {
    const id = link.getAttribute('href').slice(1);
    if (id) assert.ok(document.getElementById(id), `#${id} exists`);
  }
});

test('every call to action uses the copy and there is no demo link left', () => {
  const ctas = [...document.querySelectorAll('[data-cta]')];
  assert.ok(ctas.length >= 6, 'header, menu, hero and four question panels');
  for (const a of ctas) { assert.equal(a.getAttribute('href'), cta.href); assert.equal(a.textContent.trim(), cta.label); }
  assert.ok(!/Try (a lesson|the demo)/.test(html));
});

test('the footer slot and its head tags match the footer contract', () => {
  assert.ok(html.includes('<footer id="site-footer" class="site-footer" aria-label="Site footer"></footer>'));
  assert.ok(document.querySelector('head link[rel="stylesheet"][href="footer.css"]'));
  assert.ok(document.querySelector('head script[type="module"][src="footer.js"]'));
  assert.ok(document.querySelector('svg.svg-defs symbol#brand-lockup'), 'the wordmark symbol stays available');
});

test('the journey narration is published from copy', () => {
  const section = document.querySelector('#curriculum[data-journey]');
  assert.equal(section.querySelector('#journey-title').textContent, journey.headline);
  const says = [...section.querySelectorAll('.journey-say')].map(p => p.textContent);
  assert.deepEqual(says, journey.beats.map(b => b.say));
  assert.equal(section.querySelector('[data-journey-course]').textContent, journey.course);
  assert.ok(journey.beats.some(b => /knowledge tracing/i.test(b.note)), 'the knowledge tracing point is kept');
});

test('three.js is vendored locally and nothing loads from a CDN', () => {
  for (const file of ['three.module.min.js', 'three.core.min.js', 'THREE-LICENSE.txt'])
    assert.ok(existsSync(new URL(`vendor/three/${file}`, site)), file);
  const js = readFileSync(new URL('journey.js', site), 'utf8');
  assert.ok(js.includes("import('./vendor/three/three.module.min.js')"));
  for (const source of [html, js, readFileSync(new URL('journey.css', site), 'utf8'), readFileSync(new URL('styles.css', site), 'utf8')])
    assert.ok(!/cdn\.|jsdelivr|unpkg|fonts\.googleapis/.test(source));
});

test('the old lavender and cyan tokens are gone', () => {
  for (const file of ['styles.css', 'journey.css', 'hero-animation.js', 'assets/learning-loop.svg', 'assets/learning-gaps.svg', 'assets/learning-method.svg', 'assets/learning-course.svg']) {
    const text = readFileSync(new URL(file, site), 'utf8').toLowerCase();
    for (const old of ['#beb2fb', '#ddd8fa', '#a0d7dc', '#8062a8', '#a8e2e4', '#d5c3fa', '#29251f', 'lavender', 'cyan'])
      assert.ok(!text.includes(old), `${file} still uses ${old}`);
  }
});

test('the page is off-white with orange as an accent, and the gradient is only on the brain card title', () => {
  const css = readFileSync(new URL('styles.css', site), 'utf8');
  const footerCss = readFileSync(new URL('footer.css', site), 'utf8');
  const root = css.match(/:root\{[^}]*\}/)[0];
  assert.match(root, /--bg:#faf8f5/);
  assert.match(root, /--ink:#1f1a17/);
  assert.match(root, /--accent:#c84d18/);
  assert.match(css, /body\{[^}]*background:var\(--cream\)/, 'body uses the off-white base (--cream maps to --bg)');
  assert.match(root, /--cream:var\(--bg\)/);
  assert.match(footerCss, /--sf-bg: #faf8f5/);
  // The old sunrise washes are gone from the page and the footer.
  for (const [name, text] of [['styles.css', css], ['journey.css', readFileSync(new URL('journey.css', site), 'utf8')], ['footer.css', footerCss]])
    for (const old of ['#fcecdf', '#f2c29d', '#f3b389', '#e99362', '#8f3c20', 'rgba(233,147,98', 'rgb(233 147 98'])
      assert.ok(!text.toLowerCase().includes(old), `${name} still uses ${old}`);
  // Sunrise-to-pink gradient: the hero's "Skatebored brain" title, with a solid fallback, and not the wordmarks.
  assert.match(css, /\.agent-title\{color:var\(--accent\)\}/);
  assert.match(css, /\.agent-title\{background:var\(--brand-gradient\);-webkit-background-clip:text;background-clip:text/);
  assert.match(readFileSync(new URL('hero-animation.js', site), 'utf8'), /<span class="agent-title">Skatebored brain<\/span>/);
  assert.match(footerCss, /\.sf-wordmark \{[^}]*color: var\(--sf-accent\)/, 'the footer wordmark is the solid accent');
  assert.ok(!/\.sf-wordmark[^{]*\{[^}]*gradient/.test(footerCss), 'the footer wordmark has no gradient');
  assert.ok(!/brand-lockup[^{]*\{[^}]*gradient/.test(css), 'the header wordmark stays a solid colour');
  assert.match(css, /\.hero-emphasis\{[^}]*color:var\(--accent\)\}/, 'the italic "fixing" is solid orange');
});
