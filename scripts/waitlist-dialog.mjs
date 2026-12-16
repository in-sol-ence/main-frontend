// Markup for the waitlist popup (<dialog id="waitlist-dialog">), written into index.html by sync-copy.mjs.
// Words come from copy/landing.js `waitlist`; dist/site/waitlist.js wires it up.
const esc = text => String(text).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')

const _optional = copy => ` <span class="wl-opt">${esc(copy.optional)}</span>`

export function waitlistDialogHtml(copy) {
  const {labels, placeholders} = copy
  const json = JSON.stringify(copy).replaceAll('<', '\\u003c')
  return `<dialog class="wl" id="waitlist-dialog" aria-labelledby="wl-title" aria-describedby="wl-intro">`
    + `<div class="wl-card">`
    + `<button type="button" class="wl-close" data-wl-close aria-label="${esc(copy.close)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>`
    + `<div class="wl-view" data-wl-form-view>`
    + `<h2 class="wl-title" id="wl-title">${esc(copy.title)}</h2>`
    + `<p class="wl-intro" id="wl-intro">${esc(copy.intro)}</p>`
    + `<form class="wl-form" action="/api/waitlist" method="post" novalidate>`
    + `<div class="wl-row">`
    + `<div class="wl-field"><label for="wl-email">${esc(labels.email)}</label><input id="wl-email" name="email" type="email" inputmode="email" autocomplete="email" autocapitalize="off" spellcheck="false" required maxlength="254" placeholder="${esc(placeholders.email)}" aria-describedby="wl-status"></div>`
    + `<div class="wl-field"><label for="wl-name">${esc(labels.name)}${_optional(copy)}</label><input id="wl-name" name="name" type="text" autocomplete="name" maxlength="100" placeholder="${esc(placeholders.name)}"></div>`
    + `</div>`
    + `<div class="wl-field"><label for="wl-studying">${esc(labels.studying)}${_optional(copy)}</label><input id="wl-studying" name="studying" type="text" autocomplete="off" maxlength="120" placeholder="${esc(placeholders.studying)}"></div>`
    + `<div class="wl-field"><label for="wl-note">${esc(labels.note)}${_optional(copy)}</label><textarea id="wl-note" name="note" rows="3" maxlength="1000" placeholder="${esc(placeholders.note)}"></textarea></div>`
    + `<div class="wl-hp" aria-hidden="true"><label for="wl-company">Company</label><input id="wl-company" name="company" type="text" tabindex="-1" autocomplete="off"></div>`
    + `<input type="hidden" name="source" value="site:unknown">`
    + `<p class="wl-status" id="wl-status" role="status" aria-live="polite"></p>`
    + `<button type="submit" class="button wl-submit"><span class="wl-spinner" aria-hidden="true"></span><span class="wl-submit-label">${esc(copy.submit)}</span></button>`
    + `</form></div>`
    + `<div class="wl-done" data-wl-done hidden>`
    + `<span class="wl-check" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span>`
    + `<h2 class="wl-title" id="wl-done-title" tabindex="-1">${esc(copy.successTitle)}</h2>`
    + `<p class="wl-intro" id="wl-done-body">${esc(copy.success)}</p>`
    + `<button type="button" class="button outline wl-done-button" data-wl-close>${esc(copy.done)}</button>`
    + `</div></div>`
    + `<script type="application/json" id="waitlist-copy">${json}</script>`
    + `</dialog>`
}
