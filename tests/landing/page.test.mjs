import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, existsSync} from 'node:fs';
import {parseHTML} from 'linkedom';
import {waitlist, journey, learningStrip, questionVisuals} from '../../copy/landing.js';
import {descriptionLines} from '../../copy/hero.js';

const site = new URL('../../dist/site/', import.meta.url);
const html = readFileSync(new URL('index.html', site), 'utf8');
const {document} = parseHTML(html);

test('the page keeps only the planned sections, in order', () => {
  const ids = [...document.querySelectorAll('main > section')].map(s => s.id || s.className);
  assert.deepEqual(ids, ['hero', 'learning-strip', 'why', 'curriculum', 'institutions']);
  for (const gone of ['#demo', '#approach', '#questions', '.comparison', '.faq-list', '[data-mind-map]', '.signature-footer'])
    assert.equal(document.querySelector(gone), null, `${gone} was removed`);
});

test('in-page links only point at sections that exist', () => {
  for (const link of document.querySelectorAll('a[href^="#"]')) {
    const id = link.getAttribute('href').slice(1);
    if (id) assert.ok(document.getElementById(id), `#${id} exists`);
  }
});

test('every call to action is a popup button that uses the copy, and there is no demo link left', () => {
  const ctas = [...document.querySelectorAll('[data-cta]')];
  assert.deepEqual(ctas.map(b => b.dataset.source), ['site:menu', 'site:header', 'site:hero',
    'site:panel-chatgpt', 'site:panel-study', 'site:panel-method', 'site:panel-course']);
  for (const b of ctas) {
    assert.equal(b.tagName, 'BUTTON'); assert.equal(b.getAttribute('type'), 'button');
    assert.equal(b.getAttribute('aria-haspopup'), 'dialog'); assert.equal(b.textContent.trim(), waitlist.cta);
  }
  assert.ok(!/Try (a lesson|the demo)/.test(html));
});

test('the journey has no numbered concept row under the graphic', () => {
  assert.equal(document.querySelector('.journey-steps'), null);
  for (const file of ['journey.js', 'journey.css']) assert.ok(!readFileSync(new URL(file, site), 'utf8').includes('journey-steps'), file);
});

test('the glass header has a solid fallback, a frosted layer and Chromium-only refraction', () => {
  const css = readFileSync(new URL('styles.css', site), 'utf8');
  const app = readFileSync(new URL('app.js', site), 'utf8');
  assert.ok(document.querySelector('svg.svg-defs filter#glass-refract feDisplacementMap'), 'refraction filter is inline');
  assert.match(css, /@supports \(\(-webkit-backdrop-filter:blur\(1px\)\) or \(backdrop-filter:blur\(1px\)\)\)\{\s*\.header\.scrolled\{[^}]*-webkit-backdrop-filter:blur\(18px\) saturate\(180%\);backdrop-filter:blur/);
  assert.match(css, /html\.glass-refract \.header\.scrolled\{backdrop-filter:url\(#glass-refract\)/);
  assert.match(css, /@media\(prefers-reduced-transparency:reduce\)\{[^}]*backdrop-filter:none/);
  assert.match(app, /brand === 'Chromium'/, 'refraction is gated to Chromium');
  for (const file of ['styles.css', 'footer.css']) {
    const text = readFileSync(new URL(file, site), 'utf8');
    for (const rule of text.matchAll(/(?:^|\})\s*([^{}@]*(?:\bbody\b|#site-footer)[^{}]*)\{([^}]*)\}/g))
      assert.ok(!/(?:^|;)\s*(transform|filter|contain|will-change)\s*:/.test(rule[2]), `${file}: ${rule[1].trim()} must stay free of transform/filter/contain/will-change`);
  }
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
  assert.equal(section.querySelector('.journey-caption'), null, 'no "Illustrative example" caption');
  assert.ok(!('caption' in journey));
  assert.ok(!html.includes('Illustrative example'));
});

test('the learning strip follows the hero and is published from copy', () => {
  const strip = document.querySelector('.hero + .learning-strip');
  assert.ok(strip, 'the strip sits directly after the hero');
  assert.equal(strip.getAttribute('aria-label'), learningStrip.label);
  const labels = [...strip.querySelectorAll('.strip-label')].map(p => p.textContent);
  assert.deepEqual(labels, [learningStrip.label, learningStrip.resultLabel]);
  assert.deepEqual([...strip.querySelectorAll('.strip-stages li')].map(li => li.textContent), learningStrip.criteria);
  assert.equal(strip.querySelector('.strip-result').textContent, learningStrip.result);
  const css = readFileSync(new URL('styles.css', site), 'utf8');
  assert.match(css, /\.hero\{[^}]*min-height:max\(640px,calc\(100svh - var\(--strip-h\)\)\)/, 'hero + strip fill the first screen');
  assert.match(css, /\.learning-strip\{height:var\(--strip-h\)/);
});

test('the hero subtitle is two lines, the second no longer than the first + 15%', () => {
  assert.equal(descriptionLines.length, 2);
  assert.ok(descriptionLines[1].length <= descriptionLines[0].length * 1.15);
  const p = document.querySelector('.hero-copy p');
  assert.equal(p.querySelectorAll('br.desktop-break').length, 1);
  assert.equal(p.textContent.replace(/\s+/g, ' ').trim(), descriptionLines.join(' '));
});

test('every Fraunces italic uses the same tamed axes (no WONK or SOFT swashes)', () => {
  const css = readFileSync(new URL('styles.css', site), 'utf8');
  const journeyCss = readFileSync(new URL('journey.css', site), 'utf8');
  assert.match(css, /--italic-axes:'opsz' 48,'SOFT' 0,'WONK' 0/);
  for (const sel of ['.hero-emphasis', 'h2 span', '.ranking-caption strong'])
    assert.match(css, new RegExp(sel.replace('.', '\\.') + "\\{[^}]*font-variation-settings:var\\(--italic-axes\\)"), sel);
  for (const sel of ['.journey-beat h2', '.journey-say'])
    assert.match(journeyCss, new RegExp(sel.replace(/\./g, '\\.') + "\\{[^}]*font-variation-settings:var\\(--italic-axes"), sel);
  for (const text of [css, journeyCss]) assert.ok(!/'SOFT' 100|'WONK' 1/.test(text));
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
  for (const file of ['styles.css', 'journey.css', 'hero-animation.js']) {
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

test('each question panel has its own product vignette, published from copy', () => {
  const panels = [...document.querySelectorAll('.question-panel')].map(p => p.id);
  const visuals = [...document.querySelectorAll('.security-visual [data-question-visual]')];
  assert.deepEqual(visuals.map(v => v.dataset.questionVisual), panels);
  assert.ok(visuals.every(v => v.classList.contains('qv') && v.getAttribute('role') === 'img'));
  assert.deepEqual(visuals.map(v => v.hasAttribute('hidden')), [false, true, true, true], 'only the first is shown');
  for (const [key, copy] of Object.entries(questionVisuals))
    assert.equal(document.querySelector(`[data-question-visual="panel-${key}"]`).getAttribute('aria-label'), copy.alt);
  assert.equal(document.querySelector('.security-visual img'), null, 'the old SVG diagrams are gone');
  for (const name of ['loop', 'gaps', 'method', 'course']) assert.ok(!existsSync(new URL(`assets/learning-${name}.svg`, site)));
  const chat = document.querySelector('.qv--chat');
  assert.equal(chat.querySelectorAll('.qv-res').length, 3);
  assert.equal(chat.querySelectorAll('.qv-res.is-picked').length, 1);
  assert.deepEqual([...chat.querySelectorAll('.qv-res')[0].querySelectorAll('.qv-chips span')].map(s => s.textContent), questionVisuals.chatgpt.criteria);
  assert.ok(document.querySelector('.qv--study .qv-why').textContent.includes(questionVisuals.study.why));
  assert.equal(document.querySelectorAll('.qv--method .qv-bars li').length, 3);
  assert.equal(document.querySelectorAll('.qv--course .qv-module').length, questionVisuals.course.modules.length);
  assert.equal(document.querySelectorAll('.qv--course .is-current .qv-picks li').length, questionVisuals.course.picks.length);
  const css = readFileSync(new URL('styles.css', site), 'utf8');
  const qvCss = css.slice(css.indexOf('/* Question vignettes'));
  assert.equal((qvCss.match(/#e06a22/g) || []).length, 1, 'the orange-to-pink gradient is used once');
  assert.match(css, /@media\(prefers-reduced-motion:reduce\)\{\*,\*::before,\*::after\{animation:none!important/);
});
