// Vercel serverless function (Node runtime): POST /api/waitlist.
// Validates a waitlist or contact submission from the site's popup and emails it to the team through Resend.
//
// Environment (Vercel → Project → Settings → Environment Variables, Production and Preview):
//   RESEND_API_KEY  Resend API key with sending access
//   WAITLIST_TO     where submissions go (never sent to the browser)
//   WAITLIST_FROM   sender on a domain verified in Resend, e.g. "Skatebored Waitlist <waitlist@example.org>"
// Optional: WAITLIST_ALLOWED_HOSTS, comma-separated extra hostnames allowed as Origin (e.g. a custom domain).
// Missing required variables answer 503 with a generic message; the reason is logged server-side only.

import {waitlistErrors} from '../copy/landing.js';

export const MAX_BODY_BYTES = 8 * 1024;
export const LIMITS = {name: 100, email: 254, studying: 120, note: 1000, source: 80};
const EMAIL_RE = /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+\.[^\s@<>()[\]\\,;:"]{2,}$/;

const MESSAGES = {...waitlistErrors, tooLong: field => waitlistErrors.tooLong.replace('{field}', field)};

const _escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const _oneLine = value => String(value ?? '').replace(/[\r\n\t]+/g, ' ').trim();
const _clean = value => (typeof value === 'string' ? value : '').replace(/\r\n?/g, '\n').trim();

/** Normalizes and validates the posted fields. Returns {fields} or {error}. Honeypot is checked by the caller. */
export function validate(body) {
  const fields = {
    name: _oneLine(_clean(body.name)),
    email: _clean(body.email).toLowerCase(),
    studying: _oneLine(_clean(body.studying)),
    note: _clean(body.note),
    source: _oneLine(_clean(body.source)) || 'site:unknown',
  };
  if (!fields.email || fields.email.length > LIMITS.email || !EMAIL_RE.test(fields.email)) return {error: MESSAGES.email};
  for (const key of ['name', 'studying', 'note', 'source'])
    if (fields[key].length > LIMITS[key]) return {error: MESSAGES.tooLong(key === 'studying' ? 'subject' : key)};
  return {fields};
}

/** Formats the notification. `meta` = {receivedAt: Date, userAgent, country}. Every user value is escaped. */
export function buildEmail(fields, meta = {}) {
  const receivedAt = meta.receivedAt instanceof Date ? meta.receivedAt : new Date();
  const when = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Chicago', year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZoneName: 'short',
  }).format(receivedAt);
  const isContact = /contact/.test(fields.source || '');
  const who = _oneLine(fields.name) || fields.email;
  const subject = `${isContact ? 'New message' : 'New waitlist signup'}: ${who}`.slice(0, 200);
  const rows = [
    ['Name', fields.name || '—'],
    ['Email', fields.email],
    ['Studying', fields.studying || '—'],
    ['Note', fields.note || '—'],
    ['Source', fields.source],
    ['Received', when],
    ['Country', meta.country || 'unknown'],
    ['User agent', meta.userAgent || 'unknown'],
  ];
  const cell = 'padding:10px 14px;border-top:1px solid #ebe5de;vertical-align:top;font-size:14px;line-height:1.5';
  const htmlRows = rows.map(([label, value]) =>
    `<tr><th align="left" style="${cell};width:110px;color:#8b827a;font-weight:500">${_escape(label)}</th>`
    + `<td style="${cell};color:#1f1a17;white-space:pre-wrap;word-break:break-word">${label === 'Email'
      ? `<a href="mailto:${_escape(value)}" style="color:#c84d18">${_escape(value)}</a>` : _escape(value)}</td></tr>`).join('');
  const html = `<!doctype html><html><body style="margin:0;padding:24px;background:#faf8f5;font-family:Inter,-apple-system,Segoe UI,Arial,sans-serif">`
    + `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;margin:0 auto;background:#fff;border:1px solid #ebe5de;border-radius:12px;border-collapse:separate">`
    + `<tr><td style="padding:20px 14px 14px"><div style="font-size:12px;color:#c84d18;font-weight:600">Skatebored</div>`
    + `<div style="font-family:Georgia,serif;font-size:20px;color:#1f1a17;margin-top:4px">${_escape(isContact ? 'New message from the site' : 'New waitlist signup')}</div></td></tr>`
    + `<tr><td><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse">${htmlRows}</table></td></tr>`
    + `<tr><td style="padding:14px;font-size:12px;color:#8b827a;border-top:1px solid #ebe5de">Reply to this email to answer ${_escape(fields.email)} directly.</td></tr>`
    + `</table></body></html>`;
  const text = [
    isContact ? 'New message from the Skatebored site' : 'New Skatebored waitlist signup',
    '',
    ...rows.map(([label, value]) => `${label}: ${label === 'Note' ? String(value).replace(/\n/g, '\n  ') : value}`),
    '',
    `Reply to this email to answer ${fields.email} directly.`,
  ].join('\n');
  return {subject, html, text};
}

function _header(req, name) {
  const value = req.headers?.[name];
  return Array.isArray(value) ? value[0] : value || '';
}

/** Same-site check: the Origin must be this deployment's own host, its Vercel URLs, or an allowed custom host. */
export function _originAllowed(req, env = process.env) {
  const origin = _header(req, 'origin');
  if (!origin) return false;
  let host;
  try { host = new URL(origin).host.toLowerCase(); } catch { return false; }
  const allowed = new Set([_header(req, 'x-forwarded-host'), _header(req, 'host'),
    env.VERCEL_URL, env.VERCEL_BRANCH_URL, env.VERCEL_PROJECT_PRODUCTION_URL,
    ...String(env.WAITLIST_ALLOWED_HOSTS || '').split(',')]
    .map(h => String(h || '').trim().toLowerCase()).filter(Boolean));
  return allowed.has(host);
}

async function _readBody(req) {
  // Vercel's Node helpers parse JSON into req.body; reading it throws on malformed JSON.
  let body;
  try { body = req.body; } catch { return {error: 'badJson'}; }
  if (body === undefined && typeof req.on === 'function') {
    const chunks = [];
    let size = 0;
    for await (const chunk of req) {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) return {error: 'tooLarge'};
      chunks.push(chunk);
    }
    body = Buffer.concat(chunks).toString('utf8');
  }
  if (typeof body === 'string' || Buffer.isBuffer(body)) {
    if (Buffer.byteLength(body) > MAX_BODY_BYTES) return {error: 'tooLarge'};
    try { body = JSON.parse(String(body) || '{}'); } catch { return {error: 'badJson'}; }
  } else if (body && Buffer.byteLength(JSON.stringify(body)) > MAX_BODY_BYTES) return {error: 'tooLarge'};
  if (!body || typeof body !== 'object' || Array.isArray(body)) return {error: 'badJson'};
  return {body};
}

function _send(res, status, data) {
  res.statusCode = status;
  res.setHeader('content-type', 'application/json; charset=utf-8');
  res.setHeader('cache-control', 'no-store');
  res.end(JSON.stringify(data));
}

/** The function. `deps` lets tests inject env, fetch, clock and logger. */
export async function handler(req, res, deps = {}) {
  const env = deps.env || process.env;
  const fetchImpl = deps.fetch || globalThis.fetch;
  const log = deps.log || console;
  if (req.method !== 'POST') { res.setHeader('allow', 'POST'); return _send(res, 405, {error: MESSAGES.method}); }
  if (!_originAllowed(req, env)) return _send(res, 403, {error: MESSAGES.origin});
  if (Number(_header(req, 'content-length')) > MAX_BODY_BYTES) return _send(res, 413, {error: MESSAGES.tooLarge});
  if (!/application\/json/i.test(_header(req, 'content-type'))) return _send(res, 400, {error: MESSAGES.badJson});

  const read = await _readBody(req);
  if (read.error === 'tooLarge') return _send(res, 413, {error: MESSAGES.tooLarge});
  if (read.error) return _send(res, 400, {error: MESSAGES.badJson});
  const body = read.body;

  // Honeypot: people never see the "company" field; bots fill it. Pretend success, send nothing.
  if (typeof body.company === 'string' ? body.company.trim() : body.company) return _send(res, 200, {ok: true});

  const {fields, error} = validate(body);
  if (error) return _send(res, 400, {error});

  const missing = ['RESEND_API_KEY', 'WAITLIST_TO', 'WAITLIST_FROM'].filter(k => !env[k]);
  if (missing.length) {
    log.error(`[waitlist] not configured: missing ${missing.join(', ')}`);
    return _send(res, 503, {error: MESSAGES.unavailable});
  }

  const email = buildEmail(fields, {
    receivedAt: deps.now ? deps.now() : new Date(),
    userAgent: _oneLine(_header(req, 'user-agent')).slice(0, 300),
    country: _oneLine(_header(req, 'x-vercel-ip-country')).slice(0, 8),
  });
  try {
    const response = await fetchImpl('https://api.resend.com/emails', {
      method: 'POST',
      headers: {authorization: `Bearer ${env.RESEND_API_KEY}`, 'content-type': 'application/json'},
      body: JSON.stringify({
        from: env.WAITLIST_FROM,
        to: env.WAITLIST_TO.split(',').map(s => s.trim()).filter(Boolean),
        reply_to: fields.email,
        subject: email.subject,
        html: email.html,
        text: email.text,
      }),
    });
    if (!response.ok) {
      let detail = '';
      try { detail = (await response.text()).slice(0, 500); } catch { /* ignore */ }
      log.error(`[waitlist] Resend responded ${response.status}: ${detail}`);
      return _send(res, 500, {error: MESSAGES.failed});
    }
  } catch (err) {
    log.error(`[waitlist] Resend request failed: ${err?.message || err}`);
    return _send(res, 500, {error: MESSAGES.failed});
  }
  return _send(res, 200, {ok: true});
}

export default handler;
