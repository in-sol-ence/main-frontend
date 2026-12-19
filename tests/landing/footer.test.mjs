import assert from 'node:assert/strict';
import {readFileSync, statSync} from 'node:fs';
import {parseHTML} from 'linkedom';
import {
  COLLAGES, MAX_PULL, SPRING, SCROLL_RATE, CYCLE_MS, REVEAL_PULL, HOLD_MS, OPEN_PULL, OPEN_RATE, _pullTarget, renderFooter, collageForPull, _frameIndexAt, rubberBand,
  rubberBandInverse, dampTo, simulateSpring, createMomentumDetector, wheelPixels,
  CHATGPT_LINK, PRODUCTION_URL, chatgptExplainUrl, _explainPageUrl, _cleanPageUrl,
} from '../../dist/site/footer.js';

// Render into the page's footer slot.
const {document} = parseHTML(`<!doctype html><html><body><main id="main"></main>
  <footer id="site-footer" class="site-footer" aria-label="Site footer"></footer></body></html>`);
const root = document.getElementById('site-footer');
renderFooter(root);
const hrefs = [...root.querySelectorAll('.sf-cols a:not([data-chatgpt])')].map(a => [a.textContent, a.getAttribute('href')]);
assert.deepEqual(hrefs, [['How it works', '#curriculum'], ['Why', '#why']]);
const contact = root.querySelector('.sf-cols button[data-cta]');
assert.equal(contact.textContent, 'Contact');
assert.equal(contact.dataset.source, 'site:footer-contact', 'Footer Contact opens the popup, tagged with its source.');
assert.equal(contact.dataset.variant, 'contact');
assert.ok(!root.innerHTML.includes('mailto:'), 'No email address is rendered in the footer.');
assert.equal(root.querySelector('.sf-legal').textContent, '© 2026 Skatebored · Austin, TX');
// "Explain this page with ChatGPT": a prompt deep link in the Company column, styled like the other footer links.
{
  const ask = root.querySelector('.sf-cols a[data-chatgpt]');
  assert.ok(ask, 'The footer has the ChatGPT link.');
  assert.equal(ask.closest('.sf-col').querySelector('.sf-heading').textContent, 'Company');
  assert.equal(ask.textContent, CHATGPT_LINK.label);
  assert.equal(ask.getAttribute('target'), '_blank');
  assert.equal(ask.getAttribute('rel'), 'noopener noreferrer');
  assert.match(ask.getAttribute('aria-label'), /opens in a new tab/i);
  assert.equal(ask.querySelector('svg').getAttribute('aria-hidden'), 'true', 'The sparkle is decorative.');
  assert.ok(!ask.classList.contains('button'), 'A plain footer link, not a button.');
  const prompt = u => `Explain this page to me in plain English: ${u}`;
  assert.equal(ask.getAttribute('href'), 'https://chatgpt.com/?q=' + encodeURIComponent(prompt(PRODUCTION_URL)), 'Static href uses the production URL.');
  // Encoding: spaces, colons and slashes are percent-encoded; decoding gives back the exact prompt.
  const url = chatgptExplainUrl('https://example.com/a b/?x=1&y=2#top');
  assert.ok(url.startsWith('https://chatgpt.com/?q='));
  const q = url.slice('https://chatgpt.com/?q='.length);
  assert.ok(!/[ :/?#&]/.test(q), `Prompt is fully encoded: ${q}`);
  assert.equal(decodeURIComponent(q), prompt('https://example.com/a%20b/'), 'Query and hash are dropped.');
  assert.equal(new URL(url).searchParams.get('q'), prompt('https://example.com/a%20b/'));
  // Page URL: canonical if present, else origin + pathname; never the query or hash.
  const loc = {href: 'https://preview.example.app/site/?utm=1#why', origin: 'https://preview.example.app', pathname: '/site/'};
  const bare = parseHTML('<!doctype html><html><head></head><body></body></html>').document;
  assert.equal(_explainPageUrl(bare, loc), 'https://preview.example.app/site/');
  const canon = parseHTML('<!doctype html><html><head><link rel="canonical" href="https://skatebored.example/?ref=x#y"></head><body></body></html>').document;
  assert.equal(_explainPageUrl(canon, loc), 'https://skatebored.example/');
  const rel = parseHTML('<!doctype html><html><head><link rel="canonical" href="/learn"></head><body></body></html>').document;
  assert.equal(_explainPageUrl(rel, loc), 'https://preview.example.app/learn', 'A relative canonical resolves against the page.');
  for (const u of [_explainPageUrl(bare, loc), _explainPageUrl(canon, loc)]) assert.ok(!/[?#]/.test(u));
  assert.equal(_cleanPageUrl('not a url'), null);
}
const svg = root.querySelector('.sf-wordmark svg');
assert.equal(svg.getAttribute('viewBox'), '0 0 770 227', 'The wordmark uses the page brand-lockup proportions.');
assert.equal(svg.querySelector('use').getAttribute('href'), '#brand-lockup');
const imgs = [...root.querySelectorAll('.sf-band img')];
assert.equal(imgs.length, COLLAGES.length);
assert.ok(imgs.every(img => !img.hasAttribute('src') && img.dataset.src), 'Collages load lazily (data-src only).');
assert.deepEqual(imgs.map(img => img.dataset.src), COLLAGES);
assert.deepEqual(imgs.filter(img => img.classList.contains('is-on')).map(img => img.dataset.index), ['0'], 'Exactly one collage is shown.');
assert.ok(imgs.every(img => !img.hidden), 'Strips stay laid out; a cut only toggles visibility.');
assert.equal(root.querySelector('.sf-band').getAttribute('aria-hidden'), 'true');
assert.ok(root.querySelector('.sf-content .sf-sliver'), 'The sliver sits inside the moving content.');
assert.ok(COLLAGES.length >= 16, 'Enough strips that a ~2s pull does not visibly repeat.');
assert.ok(COLLAGES.every((src, i) => src === `assets/footer/collage-${String(i + 1).padStart(2, '0')}.webp`));
const assetDir = new URL('../../dist/site/', import.meta.url);
let totalBytes = 0;
for (const src of COLLAGES) {
  const size = statSync(new URL(src, assetDir)).size;
  assert.ok(size <= 72_000, `${src} is ${size} bytes (budget ~70 KB).`);
  totalBytes += size;
}
assert.ok(totalBytes <= 1_200_000, `All strips together are ${totalBytes} bytes (budget 1.2 MB).`);

// Regression (bottom-of-screen glitch, 2026-12-18): footer.js hides the fixed pull band with `visibility:hidden` once the
// page end leaves the viewport, but leaves its last transform in place. A descendant with `visibility:visible` overrides
// a hidden parent, so the active strip kept painting a ~20px slice at the bottom of the viewport over the page.
// The active strip must follow the band's visibility, and nothing inside the band may force itself visible.
{
  const css = readFileSync(new URL('../../dist/site/footer.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, sel, body]) => [sel.trim(), body]);
  const bandRules = rules.filter(([sel]) => sel.split(',').some(s => /\.sf-band\b.*\s/.test(s.trim()) || /\.sf-band__inner/.test(s)));
  for (const [sel, body] of bandRules) {
    assert.ok(!/visibility\s*:\s*visible/.test(body), `"${sel}" forces visibility:visible inside the band, so it shows while the band is hidden.`);
  }
  const on = rules.find(([sel]) => sel === '.sf-band img.is-on');
  assert.ok(on && /visibility\s*:\s*inherit/.test(on[1]), 'The active strip inherits the band visibility.');
}

// Timed cycling while a pull is held: a hard cut every ~175ms (~5.7 strips/s), wrapping, resuming from any index.
assert.ok(CYCLE_MS >= 165 && CYCLE_MS <= 190, `Cut interval ${CYCLE_MS}ms matches the ~170-185ms reference.`);
assert.ok(REVEAL_PULL > 0 && REVEAL_PULL <= 60);
assert.equal(_frameIndexAt(0, 3, 16, 175), 3, 'The first frame of a pull shows the start strip.');
assert.equal(_frameIndexAt(174.9, 3, 16, 175), 3);
assert.equal(_frameIndexAt(175, 3, 16, 175), 4, 'Exactly one cut per interval.');
assert.equal(_frameIndexAt(-50, 3, 16, 175), 3, 'Negative elapsed time never steps backwards.');
assert.equal(_frameIndexAt(175 * 13, 3, 16, 175), 0, 'Wraps around the list.');
assert.equal(_frameIndexAt(10, 0, 0, 175), 0, 'An empty list is safe.');
// Simulated 60fps frames over a 2s hold: cuts land every ~175ms and no strip repeats within the hold.
const frames = Array.from({length: 121}, (_, k) => _frameIndexAt(k * (1000 / 60), 5, COLLAGES.length));
const cuts = frames.map((f, k) => [f, k]).filter(([f], k) => k && f !== frames[k - 1]).map(([, k]) => k * 1000 / 60);
const gaps = cuts.slice(1).map((t, i) => t - cuts[i]);
assert.ok(gaps.every(g => g > 160 && g < 190), `Cut gaps ${gaps.map(g => g.toFixed(0)).join(', ')}ms.`);
assert.equal(new Set(frames).size, frames.length ? Math.min(COLLAGES.length, 12) : 0, 'A 2s hold shows 12 distinct strips.');

// Long dwell: after the last wheel input the band holds open for HOLD_MS, still cutting, then springs back.
assert.ok(HOLD_MS >= 600 && HOLD_MS <= 1000, `Hold ${HOLD_MS}ms.`);
assert.ok(Math.floor(HOLD_MS / CYCLE_MS) >= 4, `${Math.floor(HOLD_MS / CYCLE_MS)} more strips during the hold.`);
assert.ok(OPEN_PULL >= 260 && OPEN_PULL <= 320 && OPEN_PULL < MAX_PULL, 'A comfortable open height under the rubber-band cap.');
assert.equal(_pullTarget(120, false), rubberBand(120), 'Before the reveal the pull follows the finger.');
for (const raw of [0, 60, 600, 5000]) assert.equal(_pullTarget(raw, true), OPEN_PULL, 'Once revealed, wheel noise cannot move the target.');
// From the reveal threshold, the open height is reached (within 3px) in under ~0.7s at 60fps.
{ let p = REVEAL_PULL, t = 0; while (OPEN_PULL - p > 3) { p = dampTo(p, OPEN_PULL, OPEN_RATE, 1 / 60); t += 1 / 60; }
  assert.ok(t < 0.7, `Eases open in ${t.toFixed(2)}s.`); }

// Index wrapping used by the cycling and the keyboard bump.
assert.deepEqual(Array.from({length: 14}, (_, n) => collageForPull(n, 6)), [0, 1, 2, 3, 4, 5, 0, 1, 2, 3, 4, 5, 0, 1]);
assert.equal(collageForPull(-1), COLLAGES.length - 1);
assert.equal(collageForPull(3, 2), 1, 'Cycling follows the configured list length (Gemini art may differ in count).');

// Rubber band: 1:1 at first, diminishing returns, never past MAX_PULL.
assert.equal(rubberBand(0), 0);
assert.equal(rubberBand(-50), 0);
assert.ok(Math.abs(rubberBand(1) - 1) < 0.01, 'Starts at roughly 1:1.');
let prev = 0, prevGain = Infinity;
for (let raw = 100; raw <= 5000; raw += 100) {
  const p = rubberBand(raw), gain = p - prev;
  assert.ok(p > prev && p < MAX_PULL, `Monotonic and capped at ${raw}.`);
  assert.ok(gain < prevGain, `Diminishing returns at ${raw}.`);
  prev = p; prevGain = gain;
}
assert.ok(rubberBand(1e7) < MAX_PULL && rubberBand(1e7) > MAX_PULL - 1);
assert.ok(rubberBand(600) > 220 && rubberBand(2000) < 400, 'Typical pulls land in the 220-400px range.');
for (const p of [0, 12, 150, 300]) assert.ok(Math.abs(rubberBand(rubberBandInverse(p)) - p) < 1e-6);

// Spring release: back to the true end in ~0.25s with a small overshoot, then settled at 0.
for (const start of [220, 300, 380]) {
  const s = simulateSpring(start, 0, SPRING, 1 / 60);
  const cross = s.find(f => f.x <= 0);
  const min = Math.min(...s.map(f => f.x));
  const last = s.at(-1);
  assert.ok(cross.t >= 0.2 && cross.t <= 0.3, `Crosses the end at ${cross.t.toFixed(3)}s from ${start}px.`);
  assert.ok(min < -0.5 && min > -6, `Overshoots by a few px (${min.toFixed(2)}) from ${start}px.`);
  assert.ok(Math.abs(last.x) < 0.3 && last.t < 0.7, `Settles at 0 by ${last.t.toFixed(2)}s.`);
  let crossings = 0;
  for (let i = 1; i < s.length; i++) if (Math.sign(s[i].x) !== Math.sign(s[i - 1].x) && Math.abs(s[i].x) > 0.3) crossings++;
  assert.ok(crossings <= 1, 'No visible wobble after the single overshoot.');
}
const kick = simulateSpring(0, 2000, SPRING, 1 / 60);
const bump = Math.max(...kick.map(f => f.x));
assert.ok(bump > 25 && bump < 70, `Keyboard End/PageDown bump is small (${bump.toFixed(1)}px).`);

// Smooth scroll glide: a 500px flick rests within ~0.9s, independent of frame rate.
const glide = dt => { let y = 0, t = 0; while (500 - y > 0.5) { y = dampTo(y, 500, SCROLL_RATE, dt); t += dt; } return t; };
assert.ok(Math.abs(glide(1 / 60) - 0.9) < 0.1 && Math.abs(glide(1 / 120) - glide(1 / 60)) < 0.02);
assert.equal(wheelPixels(3, 1), 48);
assert.equal(wheelPixels(1, 2, 900), 900);

// Trackpad momentum tails are recognised so they cannot extend a pull or fight the spring.
const m = createMomentumDetector();
let t = 0;
const flags = [...Array(10).fill(50), 46, 42, 38, 34, 30, 26, 20, 12, 6, 2].map(d => m.feed((t += 16), d));
assert.ok(flags.slice(0, 12).every(f => !f), 'A steady drag is not momentum.');
assert.ok(flags.slice(13).every(Boolean), 'A shrinking back-to-back tail is momentum.');
const wheel = createMomentumDetector();
assert.ok([100, 100, 100, 100].every((d, i) => !wheel.feed(i * 40, d)), 'Equal mouse-wheel notches are not momentum.');

console.log('PASS: footer render, timed collage cycling, strip budgets, rubber band, spring overshoot/settle, glide timing, momentum detection.');
