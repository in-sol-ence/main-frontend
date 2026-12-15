import assert from 'node:assert/strict';
import {parseHTML} from 'linkedom';
import {
  COLLAGES, MAX_PULL, SPRING, SCROLL_RATE, renderFooter, collageForPull, rubberBand, rubberBandInverse,
  dampTo, simulateSpring, createMomentumDetector, wheelPixels,
} from '../../dist/site/footer.js';

// Render into the page's footer slot.
const {document} = parseHTML(`<!doctype html><html><body><main id="main"></main>
  <footer id="site-footer" class="site-footer" aria-label="Site footer"></footer></body></html>`);
const root = document.getElementById('site-footer');
renderFooter(root);
const hrefs = [...root.querySelectorAll('.sf-cols a')].map(a => [a.textContent, a.getAttribute('href')]);
assert.deepEqual(hrefs, [['How it works', '#curriculum'], ['Why', '#why'], ['Contact', 'mailto:sol.mahajan@utexas.edu']]);
assert.equal(root.querySelector('.sf-legal').textContent, '© 2026 Skatebored · Austin, TX');
const svg = root.querySelector('.sf-wordmark svg');
assert.equal(svg.getAttribute('viewBox'), '0 0 770 227', 'The wordmark uses the page brand-lockup proportions.');
assert.equal(svg.querySelector('use').getAttribute('href'), '#brand-lockup');
const imgs = [...root.querySelectorAll('.sf-band img')];
assert.equal(imgs.length, COLLAGES.length);
assert.ok(imgs.every(img => !img.hasAttribute('src') && img.dataset.src), 'Collages load lazily (data-src only).');
assert.deepEqual(imgs.map(img => img.dataset.src), COLLAGES);
assert.equal(imgs.filter(img => !img.hidden).length, 1, 'Exactly one collage is shown.');
assert.equal(root.querySelector('.sf-band').getAttribute('aria-hidden'), 'true');
assert.ok(root.querySelector('.sf-content .sf-sliver'), 'The sliver sits inside the moving content.');
assert.equal(COLLAGES.length, 6);
assert.ok(COLLAGES.every((src, i) => src === `assets/footer/collage-0${i + 1}.webp`));

// Each pull shows the next collage, wrapping around.
assert.deepEqual(Array.from({length: 14}, (_, n) => collageForPull(n)), [0, 1, 2, 3, 4, 5, 0, 1, 2, 3, 4, 5, 0, 1]);
assert.equal(collageForPull(-1), 5);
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

console.log('PASS: footer render, collage cycling, rubber band, spring overshoot/settle, glide timing, momentum detection.');
