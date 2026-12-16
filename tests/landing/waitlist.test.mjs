import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync, statSync} from 'node:fs';
import {parseHTML} from 'linkedom';
import {waitlist, waitlistErrors} from '../../copy/landing.js';
import {handler, buildEmail, validate, MAX_BODY_BYTES} from '../../api/waitlist.js';
import {initWaitlist, _useLocalMock, _mockSubmit, ENDPOINT} from '../../dist/site/waitlist.js';
import {renderFooter} from '../../dist/site/footer.js';

const root = new URL('../../', import.meta.url);
const html = readFileSync(new URL('dist/site/index.html', root), 'utf8');
const SECRET_TO = 'team-inbox@example.test';
const ENV = {RESEND_API_KEY: 're_test_key', WAITLIST_TO: SECRET_TO, WAITLIST_FROM: 'Skatebored Waitlist <waitlist@example.test>'};

// ---------- page ----------
function _page() {
  const {window, document} = parseHTML(html.replace(/<script\b[^>]*src=[^>]*><\/script>/g, ''));
  renderFooter(document.getElementById('site-footer'));
  const dialog = document.getElementById('waitlist-dialog');
  dialog.open = false;
  dialog.showModal = () => { dialog.open = true; };
  dialog.close = () => { dialog.open = false; dialog.dispatchEvent(new window.Event('close')); };
  const store = new Map();
  Object.assign(window, {location: {hostname: 'skatebored.example', search: '', hash: ''},
    localStorage: {getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v))}});
  window.document = document;
  return {window, document, dialog};
}

test('the popup form is in the page with every field, the honeypot and the copy', () => {
  const {document, dialog} = _page();
  assert.ok(dialog && dialog.tagName === 'DIALOG');
  const form = dialog.querySelector('form');
  assert.equal(form.getAttribute('action'), ENDPOINT);
  const email = form.querySelector('[name="email"]');
  for (const [attr, value] of [['type', 'email'], ['autocomplete', 'email'], ['inputmode', 'email']]) assert.equal(email.getAttribute(attr), value);
  assert.ok(email.hasAttribute('required'));
  assert.equal(form.querySelector('[name="name"]').getAttribute('autocomplete'), 'name');
  assert.ok(form.querySelector('[name="studying"]'));
  assert.equal(form.querySelector('textarea[name="note"]').getAttribute('maxlength'), '1000');
  const honeypot = form.querySelector('[name="company"]');
  assert.ok(honeypot, 'honeypot present');
  assert.equal(honeypot.getAttribute('tabindex'), '-1');
  assert.equal(honeypot.closest('.wl-hp').getAttribute('aria-hidden'), 'true');
  assert.equal(form.querySelector('[name="source"]').getAttribute('type'), 'hidden');
  assert.equal(dialog.querySelector('[role="status"]').getAttribute('aria-live'), 'polite');
  for (const id of ['wl-email', 'wl-name', 'wl-studying', 'wl-note']) assert.ok(document.querySelector(`label[for="${id}"]`), `${id} is labelled`);
  assert.equal(dialog.querySelector('#wl-title').textContent, waitlist.title);
  assert.equal(form.querySelector('.wl-submit-label').textContent, waitlist.submit);
  assert.deepEqual(JSON.parse(document.getElementById('waitlist-copy').textContent), waitlist);
});

test('inputs are 16px or larger and tap targets at least 44px', () => {
  const css = readFileSync(new URL('dist/site/styles.css', root), 'utf8');
  assert.match(css, /\.wl-field input,\.wl-field textarea\{[^}]*min-height:48px[^}]*font-size:16px/);
  assert.match(css, /\.wl-close\{[^}]*width:44px;height:44px/);
  assert.match(css, /\.wl-submit\{[^}]*min-height:52px/);
});

test('every CTA, including the footer Contact, opens the one dialog with its own source', () => {
  const {window, document, dialog} = _page();
  const api = initWaitlist(window);
  const triggers = [...document.querySelectorAll('[data-cta]')];
  assert.equal(triggers.length, 8);
  for (const trigger of triggers) {
    trigger.dispatchEvent(new window.Event('click', {bubbles: true}));
    assert.ok(dialog.open, `${trigger.dataset.source} opens the dialog`);
    assert.equal(dialog.querySelector('[name="source"]').value, trigger.dataset.source);
    api.close();
    assert.ok(!dialog.open);
  }
  const contact = document.querySelector('[data-source="site:footer-contact"]');
  contact.dispatchEvent(new window.Event('click', {bubbles: true}));
  assert.equal(dialog.querySelector('#wl-title').textContent, waitlist.contactTitle);
});

test('no mailto CTA and no team address remain in the site, copy, API or tests', () => {
  assert.ok(!/mailto:/i.test(html));
  const walk = dir => readdirSync(dir).flatMap(name => {
    const path = new URL(name, dir);
    return statSync(path).isDirectory() ? walk(new URL(name + '/', dir)) : [path];
  });
  const files = [...walk(new URL('dist/site/', root)).filter(f => /\.(html|js|css|json)$/.test(f.pathname) && !/vendor/.test(f.pathname)),
    ...walk(new URL('copy/', root)), new URL('api/waitlist.js', root), new URL('vercel.json', root), new URL('dist/text.js', root)];
  const pattern = new RegExp(['sol', 'mahajan'].join('\\.') + '|' + ['utexas', 'edu'].join('\\.'), 'i');
  for (const file of files) assert.ok(!pattern.test(readFileSync(file, 'utf8')), `${file.pathname} has no personal address`);
});

test('the local mock is only active on local hosts and fails on "fail"', async () => {
  assert.equal(_useLocalMock({hostname: 'localhost', search: ''}), true);
  assert.equal(_useLocalMock({hostname: '127.0.0.1', search: ''}), true);
  assert.equal(_useLocalMock({hostname: 'localhost', search: '?waitlist=live'}), false);
  for (const hostname of ['skatebored.vercel.app', 'skatebored.com', 'localhost.evil.com']) assert.equal(_useLocalMock({hostname, search: ''}), false);
  assert.equal((await _mockSubmit({email: 'a@b.co'}, 0)).ok, true);
  const failed = await _mockSubmit({email: 'fail@b.co'}, 0);
  assert.equal(failed.ok, false); assert.ok(failed.data.error);
});

// ---------- API ----------
function _req({method = 'POST', body, headers = {}} = {}) {
  return {method, body, headers: {host: 'skatebored.vercel.app', origin: 'https://skatebored.vercel.app',
    'content-type': 'application/json', 'user-agent': 'TestAgent/1.0', 'x-vercel-ip-country': 'US', ...headers}};
}
function _res() {
  return {statusCode: 0, headers: {}, raw: '', setHeader(k, v) { this.headers[k.toLowerCase()] = v; },
    end(text) { this.raw = text; }, get json() { return JSON.parse(this.raw); }};
}
function _fetch(response = {ok: true, status: 200, text: async () => '{"id":"1"}'}) {
  const calls = [];
  const fn = async (url, init) => { calls.push({url, init, body: JSON.parse(init.body)}); return response; };
  fn.calls = calls;
  return fn;
}
const _quiet = {errors: [], error(m) { this.errors.push(m); }};
async function _call(reqOpts, deps = {}) {
  const res = _res(); const fetch = deps.fetch || _fetch(); const log = {errors: [], error(m) { this.errors.push(m); }};
  await handler(_req(reqOpts), res, {env: ENV, fetch, log, now: () => new Date('2026-12-15T18:05:00Z'), ...deps});
  return {res, fetch, log};
}
const good = {name: 'Ada Lovelace', email: 'Ada@School.edu ', studying: 'Linear algebra', note: 'Stuck on\neigenvectors.', source: 'site:hero', company: ''};

test('a valid signup emails the team through Resend and answers {ok:true}', async () => {
  const {res, fetch} = await _call({body: good});
  assert.equal(res.statusCode, 200); assert.deepEqual(res.json, {ok: true});
  assert.equal(fetch.calls.length, 1);
  const {url, init, body} = fetch.calls[0];
  assert.equal(url, 'https://api.resend.com/emails');
  assert.equal(init.headers.authorization, 'Bearer re_test_key');
  assert.deepEqual(body.to, [SECRET_TO]);
  assert.equal(body.from, ENV.WAITLIST_FROM);
  assert.equal(body.reply_to, 'ada@school.edu');
  assert.equal(body.subject, 'New waitlist signup: Ada Lovelace');
  assert.ok(body.html.includes('Linear algebra') && body.text.includes('Source: site:hero'));
  assert.ok(body.text.includes('Country: US') && body.text.includes('User agent: TestAgent/1.0'));
  assert.ok(body.text.includes('Dec 15, 2026, 12:05 PM CST'), 'timestamp in America/Chicago');
  assert.ok(!res.raw.includes(SECRET_TO), 'the address never reaches the browser');
});

test('the honeypot pretends success and sends nothing', async () => {
  const {res, fetch} = await _call({body: {...good, company: 'Acme'}});
  assert.equal(res.statusCode, 200); assert.deepEqual(res.json, {ok: true});
  assert.equal(fetch.calls.length, 0);
});

test('validation: bad email, overlong fields, bad JSON, wrong method, big body, foreign origin', async () => {
  for (const email of ['', 'nope', 'a@b', 'a b@c.de', `${'x'.repeat(250)}@b.co`]) {
    const {res, fetch} = await _call({body: {...good, email}});
    assert.equal(res.statusCode, 400, email); assert.equal(res.json.error, waitlistErrors.email); assert.equal(fetch.calls.length, 0);
  }
  for (const [key, len] of [['name', 101], ['studying', 121], ['note', 1001]]) {
    const {res} = await _call({body: {...good, [key]: 'x'.repeat(len)}});
    assert.equal(res.statusCode, 400, key);
  }
  assert.equal(validate({...good, note: 'x'.repeat(1000)}).fields.note.length, 1000);
  assert.equal((await _call({body: '{not json'})).res.statusCode, 400);
  assert.equal((await _call({body: [1, 2]})).res.statusCode, 400);
  assert.equal((await _call({body: good, headers: {'content-type': 'text/plain'}})).res.statusCode, 400);
  const get = await _call({method: 'GET'});
  assert.equal(get.res.statusCode, 405); assert.equal(get.res.headers.allow, 'POST');
  assert.equal((await _call({body: {...good, note: 'x'.repeat(MAX_BODY_BYTES)}})).res.statusCode, 413);
  assert.equal((await _call({body: good, headers: {'content-length': String(MAX_BODY_BYTES + 1)}})).res.statusCode, 413);
  for (const origin of ['https://evil.example', 'https://other-project.vercel.app', '', 'null']) {
    const {res, fetch} = await _call({body: good, headers: {origin}});
    assert.equal(res.statusCode, 403, origin || '(none)'); assert.equal(fetch.calls.length, 0);
  }
  // A preview of this project: its own host, or the deployment URLs Vercel provides.
  assert.equal((await _call({body: good, headers: {host: 'sk-git-x-team.vercel.app', origin: 'https://sk-git-x-team.vercel.app'}})).res.statusCode, 200);
  assert.equal((await _call({body: good, headers: {origin: 'https://skatebored.org'}}, {env: {...ENV, WAITLIST_ALLOWED_HOSTS: 'skatebored.org'}})).res.statusCode, 200);
});

test('missing configuration answers 503 with a generic message and logs the reason server-side', async () => {
  for (const missing of ['RESEND_API_KEY', 'WAITLIST_TO', 'WAITLIST_FROM']) {
    const env = {...ENV}; delete env[missing];
    const {res, fetch, log} = await _call({body: good}, {env});
    assert.equal(res.statusCode, 503); assert.equal(res.json.error, waitlistErrors.unavailable);
    assert.ok(!res.raw.includes(missing)); assert.equal(fetch.calls.length, 0);
    assert.match(log.errors.join(' '), new RegExp(missing));
  }
});

test('a Resend failure answers 500 without leaking details', async () => {
  const {res, log} = await _call({body: good}, {fetch: _fetch({ok: false, status: 422, text: async () => `invalid to ${SECRET_TO}`})});
  assert.equal(res.statusCode, 500); assert.equal(res.json.error, waitlistErrors.failed);
  assert.ok(!res.raw.includes(SECRET_TO)); assert.match(log.errors[0], /422/);
  const thrown = await _call({body: good}, {fetch: async () => { throw new Error('network down'); }});
  assert.equal(thrown.res.statusCode, 500);
});

test('buildEmail escapes every user value and formats both versions', () => {
  const evil = '<script>alert(1)</script>"&\'';
  const {subject, html: body, text} = buildEmail({name: evil, email: 'a@b.co', studying: evil, note: `${evil}\nline 2`, source: evil},
    {receivedAt: new Date('2026-07-01T15:00:00Z'), userAgent: evil, country: 'MX'});
  assert.ok(!body.includes('<script>'), 'no raw tags');
  assert.equal(body.split('&lt;script&gt;alert(1)&lt;/script&gt;&quot;&amp;&#39;').length - 1, 5, 'name, studying, note, source and user agent are escaped');
  assert.ok(text.includes(evil), 'the plain-text version keeps the raw characters');
  assert.ok(text.includes('Received: Jul 1, 2026, 10:00 AM CDT'), 'daylight time in Chicago');
  assert.ok(!/[\r\n]/.test(subject));
  assert.match(body, /<table/); assert.match(body, /Reply to this email/);
  const contact = buildEmail({email: 'x@y.co', source: 'site:footer-contact'}, {});
  assert.equal(contact.subject, 'New message: x@y.co', 'falls back to the email and marks contact messages');
});

test('the Vercel config serves dist/site and leaves api/ to the function runtime', () => {
  const config = JSON.parse(readFileSync(new URL('vercel.json', root), 'utf8'));
  assert.equal(config.outputDirectory, 'dist/site');
  assert.ok(!JSON.stringify(config).includes('REPLACE'), 'no placeholder hosts');
  assert.equal(typeof handler, 'function');
});
