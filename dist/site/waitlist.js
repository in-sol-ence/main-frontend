// Waitlist popup. Every [data-cta] button (header, menu, hero, question panels, footer Contact) opens the one
// <dialog id="waitlist-dialog"> that sync-copy.mjs writes into index.html. The form posts JSON to /api/waitlist
// (api/waitlist.js, a Vercel function that emails the team). Words come from copy/landing.js `waitlist`.
//
// LOCAL MOCK: python http.server has no /api, so on localhost/127.0.0.1 the POST is faked: success after 600 ms,
// or an error if the email contains "fail". Add ?waitlist=live to the URL to post for real (e.g. under `vercel dev`).
// The mock is never active on any other host.

export const ENDPOINT = '/api/waitlist';
export const STORAGE_KEY = 'skatebored:waitlist-joined';
const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]', '::1', '0.0.0.0']);

/** True only where the local mock may answer instead of the real endpoint. */
export function _useLocalMock(loc) {
  return LOCAL_HOSTS.has(loc.hostname) && !/[?&]waitlist=live\b/.test(loc.search || '');
}

/** The fake /api/waitlist used on localhost only. */
export function _mockSubmit(fields, delay = 600) {
  return new Promise(resolve => setTimeout(() => resolve(
    /fail/i.test(fields.email || '')
      ? {ok: false, status: 500, data: {error: 'Something went wrong on our side. Please try again in a minute. (local mock)'}}
      : {ok: true, status: 200, data: {ok: true}}), delay));
}

/** Posts the fields; resolves to {ok, status, data}. Network failures reject. */
export async function _postWaitlist(fields, fetchImpl) {
  const res = await fetchImpl(ENDPOINT, {
    method: 'POST',
    headers: {'content-type': 'application/json', accept: 'application/json'},
    body: JSON.stringify(fields),
  });
  let data = {};
  try { data = await res.json(); } catch { /* non-JSON error page */ }
  return {ok: res.ok && data.ok === true, status: res.status, data};
}

function _remembered(win) {
  try { return win.localStorage.getItem(STORAGE_KEY) === '1'; } catch { return false; }
}
function _remember(win) {
  try { win.localStorage.setItem(STORAGE_KEY, '1'); } catch { /* private mode: no memory, still fine */ }
}

/** Wires every [data-cta] to the dialog. Returns a small API for tests. */
export function initWaitlist(win = window) {
  const doc = win.document;
  const dialog = doc.getElementById('waitlist-dialog');
  if (!dialog || dialog.dataset.ready) return null;
  dialog.dataset.ready = 'true';
  const copy = JSON.parse(doc.getElementById('waitlist-copy').textContent);
  const form = dialog.querySelector('form');
  const field = name => form.querySelector(`[name="${name}"]`);
  const email = field('email');
  const status = dialog.querySelector('.wl-status');
  const submit = form.querySelector('.wl-submit');
  const submitLabel = form.querySelector('.wl-submit-label');
  const view = dialog.querySelector('[data-wl-form-view]');
  const done = dialog.querySelector('[data-wl-done]');
  const title = dialog.querySelector('#wl-title');
  const intro = dialog.querySelector('#wl-intro');
  let opener = null, variant = 'waitlist', busy = false;

  function _setState(state, message = '') {
    dialog.dataset.state = state;
    busy = state === 'submitting';
    submit.disabled = busy;
    submit.setAttribute('aria-busy', String(busy));
    submitLabel.textContent = busy ? copy.submitting : variant === 'contact' ? copy.contactSubmit : copy.submit;
    status.textContent = message;
    status.classList.toggle('is-error', state === 'error');
    const showDone = state === 'success';
    view.hidden = showDone;
    done.hidden = !showDone;
    dialog.setAttribute('aria-labelledby', showDone ? 'wl-done-title' : 'wl-title');
    dialog.setAttribute('aria-describedby', showDone ? 'wl-done-body' : 'wl-intro');
  }

  function _markJoinedCtas() {
    if (!_remembered(win)) return;
    doc.querySelectorAll('[data-cta][data-source="site:hero"]').forEach(button => {
      button.textContent = copy.joinedCta;
      button.classList.add('is-joined');
    });
  }

  function open(trigger, opts = {}) {
    opener = trigger || doc.activeElement;
    variant = opts.variant || trigger?.dataset.variant || 'waitlist';
    field('source').value = opts.source || trigger?.dataset.source || 'site:unknown';
    dialog.dataset.variant = variant;
    title.textContent = variant === 'contact' ? copy.contactTitle : copy.title;
    intro.textContent = variant === 'contact' ? copy.contactIntro : copy.intro;
    done.querySelector('#wl-done-title').textContent = variant === 'contact' ? copy.contactSuccessTitle : copy.successTitle;
    done.querySelector('#wl-done-body').textContent = variant === 'contact' ? copy.contactSuccess : copy.success;
    email.removeAttribute('aria-invalid');
    _setState(variant === 'waitlist' && _remembered(win) ? 'success' : 'idle');
    win.__smoothScroll?.stop();
    if (!dialog.open) dialog.showModal();
    (dialog.dataset.state === 'success' ? done.querySelector('#wl-done-title') : email).focus({preventScroll: true});
  }

  function close() { if (dialog.open) dialog.close(); }

  dialog.addEventListener('close', () => {
    win.__smoothScroll?.start();
    if (dialog.dataset.state === 'success' && variant === 'contact') form.reset();
    if (opener && doc.contains(opener)) opener.focus({preventScroll: true});
    opener = null;
  });
  // Backdrop click: the click lands on the <dialog> itself, outside the card.
  dialog.addEventListener('click', e => { if (e.target === dialog) close(); });
  dialog.querySelectorAll('[data-wl-close]').forEach(b => b.addEventListener('click', close));
  dialog.addEventListener('cancel', e => { if (busy) e.preventDefault(); });

  doc.addEventListener('click', e => {
    const trigger = e.target.closest?.('[data-cta]');
    if (!trigger) return;
    e.preventDefault();
    open(trigger);
  });

  email.addEventListener('input', () => {
    if (email.getAttribute('aria-invalid') === 'true' && email.checkValidity()) {
      email.removeAttribute('aria-invalid');
      _setState('idle');
    }
  });

  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (busy) return;
    email.value = email.value.trim();
    if (!email.checkValidity()) {
      email.setAttribute('aria-invalid', 'true');
      _setState('error', copy.invalidEmail);
      email.focus();
      return;
    }
    const fields = Object.fromEntries(['name', 'email', 'studying', 'note', 'company', 'source']
      .map(k => [k, String(field(k).value || '').trim()]));
    _setState('submitting');
    try {
      const result = _useLocalMock(win.location) ? await _mockSubmit(fields) : await _postWaitlist(fields, win.fetch.bind(win));
      if (!result.ok) {
        _setState('error', result.data?.error || copy.networkError);
        return;
      }
      if (variant === 'waitlist') { _remember(win); _markJoinedCtas(); }
      _setState('success');
      done.querySelector('#wl-done-title').focus({preventScroll: true});
    } catch {
      _setState('error', copy.networkError);
    }
  });

  _markJoinedCtas();
  // Deep links: /#waitlist and /#contact open the popup.
  const hash = win.location.hash;
  if (hash === '#waitlist' || hash === '#contact')
    open(null, {variant: hash === '#contact' ? 'contact' : 'waitlist', source: `site:link-${hash.slice(1)}`});

  return {open, close, dialog, form};
}

if (typeof window !== 'undefined' && typeof document !== 'undefined' && document.getElementById) {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => initWaitlist(window), {once: true});
  else initWaitlist(window);
}
