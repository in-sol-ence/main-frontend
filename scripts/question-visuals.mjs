// Markup for the product vignettes beside the four question panels (#institutions).
// All wording comes from copy/landing.js `questionVisuals`; sync-copy.mjs writes the result into dist/site/index.html.

const _esc = text => String(text).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')

const _icons = {
  'Video': '<path d="M6 4.5v7l6-3.5z" fill="currentColor"/>',
  'Worked example': '<path d="M4 3.5h8M4 6.5h8M4 9.5h5M4 12.5h6" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" fill="none"/>',
  'Practice': '<path d="M6 6a2 2 0 1 1 2.8 1.8c-.5.3-.8.7-.8 1.3v.4M8 12v.1" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" fill="none"/>',
}
const _icon = kind => `<span class="qv-icon" aria-hidden="true"><svg viewBox="0 0 16 16">${_icons[kind] || ''}</svg></span>`
const _check = '<svg class="qv-check" viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 6.2 5 8.6l4.5-5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>'
// Ring: r=15.9 gives a circumference of ~100, so the dash length is the level in percent.
const _ring = level => `<svg class="qv-ring" viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="15.9"/>${level > 0 ? `<circle class="qv-ring-fill" cx="18" cy="18" r="15.9" style="--level:${Math.round(level * 100)}"/>` : ''}</svg>`
const _wrap = (key, alt, cls, inner) =>
  `<div class="qv ${cls}" data-question-visual="panel-${key}" role="img" aria-label="${_esc(alt)}"${key === 'chatgpt' ? '' : ' hidden'}>${inner}</div>`

function _chat(c) {
  const resources = c.resources.map((r, i) => `<li class="qv-res${i ? '' : ' is-picked'}" style="--i:${i + 2}"><div class="qv-res-body">`
    + `<p class="qv-res-kind">${_icon(r.kind)}${_esc(r.kind)} · ${_esc(r.meta)}${i ? '' : `<span class="qv-badge">${_esc(c.picked)}</span>`}</p>`
    + `<p class="qv-res-title">${_esc(r.title)}</p>`
    + `<p class="qv-chips">${c.criteria.map(k => `<span>${_check}${_esc(k)}</span>`).join('')}</p></div></li>`).join('')
  return `<div class="qv-chat" style="--i:0"><p class="qv-label">${_esc(c.chatLabel)}</p>`
    + `<p class="qv-bubble qv-bubble--me">${_esc(c.question)}</p><p class="qv-bubble">${_esc(c.answer)}</p></div>`
    + `<div class="qv-set" style="--i:1"><p class="qv-label qv-label--brand"><svg aria-hidden="true"><use href="#mark"/></svg>${_esc(c.setLabel)}</p>`
    + `<p class="qv-concept">${_esc(c.concept)}</p><ol class="qv-list">${resources}</ol></div>`
}

function _study(s) {
  const days = s.days.map((d, i) => {
    const session = s.sessions.find(x => x.day === i)
    const next = i === s.nextDay
    return `<li class="qv-day${session ? ' has-session' : ''}${next ? ' is-next' : ''}" style="--i:${Math.min(i, 6) * 0.5}"><span class="qv-day-name">${_esc(d)}</span>`
      + (session ? `<span class="qv-session"><b>${_esc(session.label)}</b>${_esc(session.minutes)}</span>` : next ? '<span class="qv-session qv-session--next"></span>' : '')
      + '</li>'
  }).join('')
  const queue = s.queue.map(q => `<li>${_icon(q.kind)}<span><small>${_esc(q.kind)}</small>${_esc(q.title)}</span></li>`).join('')
  return `<p class="qv-label" style="--i:0">${_esc(s.week)}</p><ol class="qv-week">${days}</ol>`
    + `<div class="qv-next" style="--i:4"><p class="qv-next-label">${_esc(s.nextLabel)}</p><p class="qv-next-title">${_esc(s.nextTitle)}</p>`
    + `<p class="qv-why">${_esc(s.why)}</p><ul class="qv-queue">${queue}</ul><p class="qv-then">${_esc(s.then)}</p></div>`
}

function _method(m) {
  const bars = m.criteria.map((c, i) => `<li style="--i:${i + 2}"><span>${_esc(c.name)}</span><span class="qv-bar"><i style="--level:${c.level}"></i></span></li>`).join('')
  return `<p class="qv-label" style="--i:0">${_esc(m.label)}</p>`
    + `<div class="qv-card" style="--i:1"><div class="qv-thumb" aria-hidden="true"><span class="qv-thumb-eq">a · b = |a||b| cos θ</span><span class="qv-play"><svg viewBox="0 0 16 16"><path d="M6 4.5v7l6-3.5z" fill="currentColor"/></svg></span></div>`
    + `<p class="qv-res-kind">${_esc(m.kind)} · ${_esc(m.meta)}</p><p class="qv-card-title">${_esc(m.title)}</p>`
    + `<ul class="qv-bars">${bars}</ul>`
    + `<div class="qv-combined" style="--i:5"><span>${_esc(m.combinedLabel)}</span><span class="qv-bar qv-bar--total"><i style="--level:${Number(m.combined) / 100}"></i></span><b>${_esc(m.combined)}</b></div>`
    + `<p class="qv-why" style="--i:6">${_esc(m.why)}</p></div>`
}

function _course(c) {
  const modules = c.modules.map((m, i) => `<li class="qv-module${m.current ? ' is-current' : ''}${m.level >= 1 ? ' is-done' : ''}" style="--i:${i + 1}">`
    + `<div class="qv-module-row">${_ring(m.level)}<span class="qv-module-name">${_esc(m.name)}</span><span class="qv-module-state">${_esc(m.state)}</span></div>`
    + (m.current ? `<ul class="qv-picks">${c.picks.map(p => `<li>${_icon(p.kind)}<span>${_esc(p.title)}</span><small>${_esc(p.meta)}</small></li>`).join('')}</ul>` : '')
    + '</li>').join('')
  return `<p class="qv-label" style="--i:0">${_esc(c.course)}</p><ol class="qv-modules">${modules}</ol>`
}

export function questionVisualsHtml(v) {
  return _wrap('chatgpt', v.chatgpt.alt, 'qv--chat', _chat(v.chatgpt))
    + _wrap('study', v.study.alt, 'qv--study', _study(v.study))
    + _wrap('method', v.method.alt, 'qv--method', _method(v.method))
    + _wrap('course', v.course.alt, 'qv--course', _course(v.course))
}
