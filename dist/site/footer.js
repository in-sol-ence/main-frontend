// Skatebored footer: link row, giant wordmark, overscroll collage band, and page-wide smooth scrolling.
// Renders into <footer id="site-footer">. Pure helpers are exported for tests; DOM work only runs in a browser.

// Collage strips, in display order. While a pull is held the band hard-cuts through them every CYCLE_MS;
// the sequence carries on from where it stopped on the next pull. To use the Gemini art, replace these paths.
export const COLLAGES = Array.from({length: 16}, (_, i) => `assets/footer/collage-${String(i + 1).padStart(2, '0')}.webp`);

// "Explain this page with ChatGPT": a prompt deep link. The static href uses the production URL; initFooter swaps in
// the current page (its canonical URL if there is one, else origin + path; never the query or hash).
export const PRODUCTION_URL = 'https://main-frontend-topaz.vercel.app/';
export const CHATGPT_LINK = {
  label: 'Explain this page with ChatGPT',
  ariaLabel: 'Explain this page with ChatGPT (opens in a new tab)',
  prompt: 'Explain this page to me in plain English: {url}',
  base: 'https://chatgpt.com/?q=',
};

export const LINK_COLUMNS = [
  {title: 'Product', links: [{label: 'How it works', href: '#curriculum'}, {label: 'Why', href: '#why'}]},
  // Contact opens the waitlist popup's contact variant (waitlist.js); no address is ever on the page.
  {title: 'Company', links: [{label: 'Contact', cta: 'site:footer-contact', variant: 'contact'}, {label: CHATGPT_LINK.label, chatgpt: true}]},
];
export const LEGAL_LINE = '© 2026 Skatebored · Austin, TX';

export const SLIVER = 20;              // px of collage visible under the wordmark at the true page end
export const MAX_PULL = 380;           // rubber-band asymptote
export const BAND_HEIGHT = SLIVER + MAX_PULL;
export const SCROLL_RATE = 7.5;        // 1/s exponential glide: a 500px flick rests (<0.5px) after ~0.9s
export const PULL_RATE = 16;           // 1/s: how quickly the visible pull follows the finger
export const HOLD_MS = 800;            // ms the band stays open after the last wheel input, still cycling (~4-5 cuts)
export const OPEN_PULL = 290;          // px: once revealed, the pull eases to this comfortable open height
export const OPEN_RATE = 7;            // 1/s: how quickly a revealed pull eases to OPEN_PULL (~0.4s)
export const SPRING = {stiffness: 320, damping: 29, mass: 1}; // zeta ~0.81: back in ~0.24s, ~1.3% overshoot
export const KEY_KICK = 2000;          // px/s impulse for End/PageDown at the end (~45px bump)
export const BAND_PARALLAX = 0.5;      // 0 = band fixed to the viewport, 1 = band glued to the wordmark
export const CYCLE_MS = 175;           // hard cut to the next collage every ~175ms while a pull is held (~5.7/s)
export const REVEAL_PULL = 40;         // px of pull before the band counts as revealed and cycling starts

/** Diminishing-returns mapping from raw wheel distance to visible pull; slope 1 at 0, approaches `max`. */
export function rubberBand(raw, max = MAX_PULL) {
  if (!(raw > 0)) return 0;
  return (raw * max) / (raw + max);
}

/** Where the visible pull heads: the finger's rubber band until the band is revealed, then the steady open height. */
export function _pullTarget(rawPull, revealed, open = OPEN_PULL) {
  return revealed ? open : rubberBand(rawPull);
}

/** Inverse of rubberBand, used to resume a pull from where a spring currently is. */
export function rubberBandInverse(pull, max = MAX_PULL) {
  if (!(pull > 0)) return 0;
  const p = Math.min(pull, max - 0.001);
  return (p * max) / (max - p);
}

/** Frame-rate independent exponential approach (Lenis-style lerp). */
export function dampTo(current, target, rate, dt) {
  return target + (current - target) * Math.exp(-rate * dt);
}

/** Advances a damped spring toward 0 by dt seconds (semi-implicit Euler, sub-stepped). */
export function stepSpring(x, v, dt, {stiffness, damping, mass} = SPRING) {
  const steps = Math.max(1, Math.ceil(dt / (1 / 240)));
  const h = dt / steps;
  for (let i = 0; i < steps; i++) {
    v += ((-stiffness * x - damping * v) / mass) * h;
    x += v * h;
  }
  return [x, v];
}

/** Samples a spring released from x0 with velocity v0 until it settles. */
export function simulateSpring(x0, v0 = 0, opts = SPRING, dt = 1 / 60, maxT = 2) {
  const samples = [{t: 0, x: x0, v: v0}];
  let x = x0, v = v0;
  for (let t = dt; t <= maxT + 1e-9; t += dt) {
    [x, v] = stepSpring(x, v, dt, opts);
    samples.push({t, x, v});
    if (Math.abs(x) < 0.3 && Math.abs(v) < 5) break;
  }
  return samples;
}

/** Collage index shown `elapsedMs` after cycling started at `startIndex`: one hard cut per `intervalMs`, wrapping. */
export function _frameIndexAt(elapsedMs, startIndex, count = COLLAGES.length, intervalMs = CYCLE_MS) {
  if (!(count > 0)) return 0;
  const steps = elapsedMs > 0 ? Math.floor(elapsedMs / intervalMs) : 0;
  return collageForPull(startIndex + steps, count);
}

/** Wraps any integer into [0, count). */
export function collageForPull(n, count = COLLAGES.length) {
  return ((n % count) + count) % count;
}

/** Converts a WheelEvent delta to pixels. */
export function wheelPixels(delta, deltaMode, pageHeight = 800) {
  if (deltaMode === 1) return delta * 16;
  if (deltaMode === 2) return delta * pageHeight;
  return delta;
}

/**
 * Detects a trackpad momentum tail: a run of steadily shrinking deltas arriving back-to-back.
 * Momentum events must not extend a pull or fight the spring.
 */
export function createMomentumDetector({gap = 60, run = 3, ratio = 0.75} = {}) {
  let lastT = -Infinity, lastAbs = 0, peak = 0, decaying = 0;
  return {
    feed(t, abs) {
      const continuous = t - lastT < gap;
      if (!continuous) { peak = abs; decaying = 0; }
      else if (abs <= lastAbs) decaying++;
      else { decaying = 0; if (abs > lastAbs * 1.5) peak = abs; }
      peak = Math.max(peak, abs);
      lastT = t; lastAbs = abs;
      return decaying >= run && abs < peak * ratio;
    },
    reset() { lastT = -Infinity; lastAbs = 0; peak = 0; decaying = 0; },
  };
}

/** A page URL without its query or hash; null if it cannot be parsed. */
export function _cleanPageUrl(url, base) {
  try { const u = new URL(url, base); u.search = ''; u.hash = ''; return u.href; } catch { return null; }
}

/** The page URL to explain: the canonical link if present, otherwise origin + pathname. */
export function _explainPageUrl(doc, loc) {
  const canonical = doc?.querySelector?.('link[rel="canonical"][href]')?.getAttribute('href');
  return (canonical && _cleanPageUrl(canonical, loc.href)) || loc.origin + loc.pathname;
}

/** ChatGPT deep link with the explain-this-page prompt prefilled. */
export function chatgptExplainUrl(pageUrl, link = CHATGPT_LINK) {
  return link.base + encodeURIComponent(link.prompt.replace('{url}', _cleanPageUrl(pageUrl) || pageUrl));
}

// Generic four-point sparkle (not a brand mark).
const _SPARKLE = '<svg class="sf-sparkle" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path fill="currentColor" d="M8 0c.4 3.9 2.1 5.6 6 6-3.9.4-5.6 2.1-6 6-.4-3.9-2.1-5.6-6-6 3.9-.4 5.6-2.1 6-6Zm5 10c.2 1.8 1 2.6 2.8 2.8-1.8.2-2.6 1-2.8 2.8-.2-1.8-1-2.6-2.8-2.8 1.8-.2 2.6-1 2.8-2.8Z"/></svg>';

const _escapeHtml = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));

/** Footer inner markup. Collage <img>s carry data-src and are loaded lazily; only `.is-on` is visible. */
export function footerMarkup(collages = COLLAGES) {
  const cols = LINK_COLUMNS.map(col => `
        <div class="sf-col">
          <p class="sf-heading">${_escapeHtml(col.title)}</p>
          <ul>${col.links.map(l => `<li>${l.cta
            ? `<button type="button" class="sf-link" data-cta data-source="${_escapeHtml(l.cta)}" data-variant="${_escapeHtml(l.variant || 'waitlist')}" aria-haspopup="dialog">${_escapeHtml(l.label)}</button>`
            : l.chatgpt
              ? `<a class="sf-ask" data-chatgpt href="${_escapeHtml(chatgptExplainUrl(PRODUCTION_URL))}" target="_blank" rel="noopener noreferrer" aria-label="${_escapeHtml(CHATGPT_LINK.ariaLabel)}">${_SPARKLE}${_escapeHtml(l.label)}</a>`
              : `<a href="${_escapeHtml(l.href)}">${_escapeHtml(l.label)}</a>`}</li>`).join('')}</ul>
        </div>`).join('');
  const imgs = collages.map((src, i) =>
    `<img data-src="${_escapeHtml(src)}" data-index="${i}" alt="" width="2400" height="400" decoding="async"${i ? '' : ' class="is-on"'}>`).join('');
  return `
    <div class="sf-content">
      <div class="sf-surface">
        <div class="sf-glow" aria-hidden="true"></div>
        <div class="sf-row">
          <nav class="sf-cols" aria-label="Footer">${cols}
          </nav>
          <p class="sf-legal">${_escapeHtml(LEGAL_LINE)}</p>
        </div>
        <a class="sf-wordmark" href="#" aria-label="Skatebored, back to top">
          <svg viewBox="0 0 770 227" aria-hidden="true" focusable="false"><use href="#brand-lockup"/></svg>
        </a>
      </div>
      <div class="sf-sliver" aria-hidden="true"></div>
    </div>
    <div class="sf-band" aria-hidden="true"><div class="sf-band__inner">${imgs}</div></div>`;
}

export function renderFooter(root, collages = COLLAGES) {
  root.innerHTML = footerMarkup(collages);
  return root;
}

// ------------------------------------------------------------------------------------------- browser only

function _createBand(root, baseUrl) {
  const imgs = [...root.querySelectorAll('.sf-band img')];
  let active = 0, armed = false, all = false;
  const load = i => {
    const img = imgs[i];
    if (!img || img.getAttribute('src')) return;
    img.src = new URL(img.dataset.src, baseUrl).href;
    img.decode?.().catch(() => {}); // decoded up front so a hard cut never shows a blank frame
  };
  return {
    count: imgs.length,
    get active() { return active; },
    // Static band: only the visible strip. Pull mode: every strip, so timed cuts never wait on the network.
    arm(everything) {
      armed = true; all = all || !!everything;
      if (all) imgs.forEach((_, k) => load(k)); else load(active);
    },
    show(i) {
      if (!imgs.length) return;
      const next = collageForPull(i, imgs.length);
      if (armed) load(next);
      if (next === active && imgs[next].classList.contains('is-on')) return;
      imgs[active].classList.remove('is-on'); // visibility toggle only: no layout, no decode on the cut
      imgs[next].classList.add('is-on');
      active = next;
    },
  };
}

function _scrollableInside(win, el, dy) {
  const {body, documentElement: html} = win.document;
  for (; el && el.nodeType === 1 && el !== body && el !== html; el = el.parentElement) {
    if (el.hasAttribute?.('data-smooth-scroll-prevent')) return true;
    if (el.scrollHeight <= el.clientHeight) continue;
    const oy = win.getComputedStyle(el).overflowY;
    if (oy !== 'auto' && oy !== 'scroll') continue;
    if (dy > 0 ? el.scrollTop + el.clientHeight < el.scrollHeight - 1 : el.scrollTop > 0) return true;
  }
  return false;
}

function _isEditable(el) {
  return !!el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));
}

function _createSmoothScroll(win, root, band) {
  const doc = win.document, html = doc.documentElement, body = doc.body;
  const content = root.querySelector('.sf-content');
  const bandEl = root.querySelector('.sf-band');
  const bandInner = root.querySelector('.sf-band__inner');
  const sliver = root.querySelector('.sf-sliver');
  const momentum = createMomentumDetector();

  let max = 0, sliverDocTop = 0, vh = win.innerHeight;
  let current = win.scrollY, target = current, lastSet = current;
  let raf = 0, lastFrame = 0, stopped = false;
  let mode = 'idle', rawPull = 0, pull = 0, pullV = 0, releaseTimer = 0, revealed = false;
  let cycleStart = -1, cycleBase = 0;   // timed collage cycling while a pull is held
  let movers = [], lockMomentum = false;

  html.classList.add('sf-smooth');

  const measure = () => {
    vh = win.innerHeight;
    max = Math.max(0, html.scrollHeight - vh);
    sliverDocTop = sliver.getBoundingClientRect().top + win.scrollY + pull;
    target = Math.min(target, max);
    updateBand();
  };

  function updateBand() {
    const visible = Math.min(BAND_HEIGHT + 40, vh - (sliverDocTop - win.scrollY - pull));
    if (visible <= 0) { bandEl.style.visibility = 'hidden'; return; }
    const hiddenPart = BAND_HEIGHT - visible;
    bandEl.style.visibility = 'visible';
    bandEl.style.transform = `translate3d(0,${hiddenPart}px,0)`;
    bandInner.style.transform = `translate3d(0,${-hiddenPart * (1 - BAND_PARALLAX)}px,0)`;
  }

  function setMovers(on) {
    movers.forEach(el => { el.style.transform = ''; el.style.willChange = ''; });
    bandEl.style.willChange = '';
    movers = [];
    if (!on) return;
    movers = [...body.children].filter(el => {
      if (el === root || /^(SCRIPT|STYLE|LINK|TEMPLATE|NOSCRIPT)$/.test(el.tagName)) return false;
      const pos = win.getComputedStyle(el).position;
      return pos !== 'fixed' && pos !== 'sticky';
    });
    movers.push(content);
    movers.forEach(el => { el.style.willChange = 'transform'; });
    bandEl.style.willChange = 'transform';
  }

  function applyPull() {
    const y = Math.abs(pull) < 0.05 ? 0 : -pull;
    const t = y ? `translate3d(0,${y.toFixed(2)}px,0)` : '';
    movers.forEach(el => { el.style.transform = t; });
    updateBand();
  }

  function beginPull(kind) {
    if (mode === 'idle') setMovers(true);
    mode = kind;
  }

  // Hard cuts every CYCLE_MS, timed from rAF timestamps, while the held pull shows the band.
  function cycle(now) {
    if (mode === 'pulling' && pull > REVEAL_PULL) {
      if (cycleStart < 0) { cycleStart = now; cycleBase = band.active + 1; }
      band.show(_frameIndexAt(now - cycleStart, cycleBase, band.count, CYCLE_MS));
    } else cycleStart = -1;
  }

  function release() {
    clearTimeout(releaseTimer); releaseTimer = 0;
    if (mode !== 'pulling') return;
    mode = 'spring';
    cycleStart = -1; // the spring-back holds the current strip
    rawPull = 0; revealed = false;
    lockMomentum = true;
    kick();
  }

  function settle() {
    mode = 'idle'; pull = 0; pullV = 0; rawPull = 0; revealed = false;
    applyPull();
    setMovers(false);
  }

  function frame(now) {
    raf = 0;
    const dt = Math.min(0.05, Math.max(0.001, (now - (lastFrame || now - 16.7)) / 1000));
    lastFrame = now;
    if (Math.abs(target - current) > 0.5) current = dampTo(current, target, SCROLL_RATE, dt);
    else current = target;
    if (Math.abs(current - win.scrollY) >= 0.5) {
      win.scrollTo({top: current, behavior: 'instant'});
      lastSet = win.scrollY;
    }
    if (mode === 'pulling') {
      if (pull > REVEAL_PULL) revealed = true;
      // Revealed: ease to the open height and stay there, so wheel noise and momentum tails cannot jitter it.
      const next = dampTo(pull, _pullTarget(rawPull, revealed), revealed ? OPEN_RATE : PULL_RATE, dt);
      pullV = (next - pull) / dt;
      pull = next;
      cycle(now);
    } else if (mode === 'spring') {
      [pull, pullV] = stepSpring(pull, pullV, dt);
      if (Math.abs(pull) < 0.3 && Math.abs(pullV) < 5) settle();
    }
    if (mode !== 'idle') applyPull();
    else updateBand();
    if (mode !== 'idle' || Math.abs(target - current) > 0.5) kick();
    else lastFrame = 0;
  }

  function kick() { if (!raf) raf = win.requestAnimationFrame(frame); }

  let lastWheelT = -Infinity, lastAbs = 0;
  function onWheel(e) {
    if (stopped || e.defaultPrevented || e.ctrlKey) return;
    const dy = wheelPixels(e.deltaY, e.deltaMode, vh);
    const dx = wheelPixels(e.deltaX, e.deltaMode, vh);
    if (Math.abs(dx) > Math.abs(dy) || !dy) return;
    if (_scrollableInside(win, e.target, dy)) return;
    e.preventDefault();

    const abs = Math.abs(dy), gap = e.timeStamp - lastWheelT, prevAbs = lastAbs;
    lastWheelT = e.timeStamp; lastAbs = abs;
    const tail = momentum.feed(e.timeStamp, abs);
    if (lockMomentum) {
      // After a release, the rest of that wheel stream (trackpad momentum) must not fight the spring.
      if (gap < 90 && abs <= prevAbs * 1.2) return;
      lockMomentum = false;
    }

    const atEnd = target >= max - 0.5 && current >= max - 1.5;
    if (mode === 'pulling' && dy < 0) { release(); lockMomentum = false; kick(); return; } // scrolling up lets go at once
    if (mode === 'pulling' || (dy > 0 && (atEnd || (mode === 'spring' && pull > 0)))) {
      if (mode === 'spring') rawPull = rubberBandInverse(Math.max(0, pull));
      beginPull('pulling');
      rawPull += dy;
      if (rawPull < 0) { target = Math.max(0, target + rawPull); rawPull = 0; }
      if (!tail || !releaseTimer) {
        // Hold open, still cycling, for HOLD_MS after the last real input; more downward input extends the hold.
        // Momentum tails never extend it, but one that opens the pull still starts the clock.
        clearTimeout(releaseTimer);
        releaseTimer = win.setTimeout(release, HOLD_MS);
      }
    } else {
      target = Math.min(max, Math.max(0, target + dy));
    }
    kick();
  }

  function onScroll() {
    // Keyboard, scrollbar, find-in-page or focus moved the page: adopt the native position.
    const y = win.scrollY;
    if (Math.abs(y - lastSet) > 1.5) current = target = lastSet = y;
    if (mode === 'idle') updateBand();
  }

  function onKey(e) {
    if (stopped || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || _isEditable(doc.activeElement)) return;
    const down = e.key === 'End' || e.key === 'PageDown' || e.key === 'ArrowDown' || (e.key === ' ' && !e.shiftKey);
    if (!down || mode !== 'idle' || win.scrollY < max - 1) return;
    if (doc.activeElement && doc.activeElement !== body && _scrollableInside(win, doc.activeElement, 1)) return;
    beginPull('spring');
    band.show(band.active + 1); // a keyboard bump advances one strip
    pull = 0; pullV = KEY_KICK;
    kick();
  }

  function anchorTarget(href) {
    if (href === '#' || href === '#top') return 0;
    let id;
    try { id = decodeURIComponent(href.slice(1)); } catch { return null; }
    return doc.getElementById(id);
  }

  function onClick(e) {
    if (stopped || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest?.('a[href^="#"]');
    if (!a) return;
    const href = a.getAttribute('href');
    const dest = anchorTarget(href);
    if (dest === null) return;
    e.preventDefault();
    api.scrollTo(dest);
    if (href !== '#' && win.location.hash !== href) win.history.pushState(null, '', href);
    if (dest && dest !== 0) {
      if (!dest.matches('a[href],button,input,select,textarea,[tabindex]')) {
        dest.setAttribute('tabindex', '-1');
        dest.addEventListener('blur', () => dest.removeAttribute('tabindex'), {once: true});
      }
      dest.focus({preventScroll: true});
    }
  }

  function resolveY(dest, offset = 0) {
    if (typeof dest === 'number') return dest + offset;
    if (!dest || !dest.getBoundingClientRect) return null;
    const cs = win.getComputedStyle(html);
    const pad = parseFloat(cs.scrollPaddingTop) || 0;
    const margin = parseFloat(win.getComputedStyle(dest).scrollMarginTop) || 0;
    return dest.getBoundingClientRect().top + win.scrollY - pad - margin + offset;
  }

  const api = {
    scrollTo(dest, {immediate = false, offset = 0} = {}) {
      const y = resolveY(dest, offset);
      if (y === null || Number.isNaN(y)) return;
      if (mode === 'pulling') release();
      target = Math.min(max, Math.max(0, y));
      if (immediate || stopped) {
        current = lastSet = target;
        win.scrollTo({top: target, behavior: 'instant'});
      } else {
        current = win.scrollY;
        kick();
      }
    },
    stop() {
      stopped = true;
      target = current = win.scrollY;
      if (mode === 'pulling') release();
    },
    start() {
      stopped = false;
      current = target = lastSet = win.scrollY;
    },
    state: () => ({scroll: current, target, max, pull, mode, revealed, collage: band.active, stopped}),
    destroy() {
      win.removeEventListener('wheel', onWheel, wheelOpts);
      win.removeEventListener('scroll', onScroll);
      win.removeEventListener('keydown', onKey);
      doc.removeEventListener('click', onClick);
      win.removeEventListener('resize', measure);
      ro?.disconnect();
      clearTimeout(releaseTimer);
      if (raf) win.cancelAnimationFrame(raf);
      raf = 0; pull = 0; mode = 'idle';
      setMovers(false);
      bandEl.style.cssText = ''; bandInner.style.cssText = '';
      html.classList.remove('sf-smooth');
    },
  };

  const wheelOpts = {passive: false};
  win.addEventListener('wheel', onWheel, wheelOpts);
  win.addEventListener('scroll', onScroll, {passive: true});
  win.addEventListener('keydown', onKey);
  doc.addEventListener('click', onClick);
  win.addEventListener('resize', measure);
  const ro = win.ResizeObserver ? new win.ResizeObserver(() => measure()) : null;
  ro?.observe(body);
  measure();
  return api;
}

/** Renders the footer and wires smooth scrolling + overscroll pull. Returns the public scroll API. */
export function initFooter(win = window) {
  const doc = win.document;
  const root = doc.getElementById('site-footer');
  if (!root || root.dataset.ready) return win.__smoothScroll || null;
  renderFooter(root);
  root.dataset.ready = 'true';
  const ask = root.querySelector('a[data-chatgpt]');
  if (ask) ask.href = chatgptExplainUrl(_explainPageUrl(doc, win.location));
  const band = _createBand(root, new URL('.', import.meta.url));
  band.show(0);
  let near = false;
  const armBand = () => { if (near) band.arm(root.classList.contains('site-footer--pull')); };

  if ('IntersectionObserver' in win) {
    const io = new win.IntersectionObserver(entries => {
      if (entries.some(en => en.isIntersecting)) { near = true; armBand(); io.disconnect(); }
    }, {rootMargin: '1200px 0px'});
    io.observe(root);
  } else near = true;

  const mq = q => win.matchMedia ? win.matchMedia(q) : {matches: false, addEventListener() {}};
  const reduce = mq('(prefers-reduced-motion: reduce)');
  const touch = mq('(hover: none), (pointer: coarse)');
  let ctl = null;
  const update = () => {
    const interactive = !reduce.matches && !touch.matches;
    root.classList.toggle('site-footer--pull', interactive);
    if (interactive && !ctl) ctl = _createSmoothScroll(win, root, band);
    else if (!interactive && ctl) { ctl.destroy(); ctl = null; }
    armBand();
  };
  update();
  reduce.addEventListener?.('change', update);
  touch.addEventListener?.('change', update);

  const api = {
    scrollTo(dest, opts = {}) {
      if (ctl) return ctl.scrollTo(dest, opts);
      const y = typeof dest === 'number' ? dest : dest?.getBoundingClientRect ? dest.getBoundingClientRect().top + win.scrollY : null;
      if (y !== null) win.scrollTo({top: y + (opts.offset || 0), behavior: reduce.matches || opts.immediate ? 'instant' : 'smooth'});
    },
    stop() { ctl?.stop(); },
    start() { ctl?.start(); },
    state() { return ctl ? ctl.state() : {scroll: win.scrollY, pull: 0, mode: 'native', collage: band.active}; },
  };
  win.__smoothScroll = api;
  return api;
}

if (typeof window !== 'undefined' && typeof document !== 'undefined' && document.getElementById) {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => initFooter(window), {once: true});
  else initFooter(window);
}
