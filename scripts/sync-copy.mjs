import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { descriptionLines } from '../copy/hero.js'
import { problemCards, waitlist, journey, learningStrip, questionVisuals } from '../copy/landing.js'
import { questionVisualsHtml } from './question-visuals.mjs'
import { waitlistDialogHtml } from './waitlist-dialog.mjs'

// copy/ holds all visitor-facing wording. The landing script is served straight
// from dist/, so it reads this generated copy; never edit dist/copy/ in place.
const root = new URL('../', import.meta.url)
const destination = new URL('dist/copy/', root)
await rm(destination, { recursive: true, force: true })
await cp(new URL('copy/', root), destination, { recursive: true, filter: source => !source.endsWith('README.md') })
const siteCopy = new URL('dist/site/copy/', root)
await mkdir(siteCopy, { recursive: true })
await cp(new URL('copy/hero.js', root), new URL('hero.js', siteCopy))
const siteIndex = new URL('dist/site/index.html', root)
const siteHtml = await readFile(siteIndex, 'utf8')
const escapeHtml = text => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
const escapeAttr = text => escapeHtml(text).replaceAll('"', '&quot;')

let cardIndex = 0
let html = siteHtml.replace(/<article class="problem-card">[\s\S]*?<\/article>/g, cardHtml => {
  const card = problemCards[cardIndex++]
  if (!card) throw new Error('Unexpected extra problem card')
  return cardHtml
    .replace(/(<div class="image-title"><span>\d{2}<\/span> )[\s\S]*?(<\/div>)/,
      (_, before, after) => before + escapeHtml(card.title) + after)
    .replace(/(<h3>)[\s\S]*?(<\/h3>)/,
      (_, before, after) => before + card.headline.map(escapeHtml).join('<br>') + after)
    .replace(/(<p>)[\s\S]*?(<\/p>)/,
      (_, before, after) => before + escapeHtml(card.body) + after)
    .replace(/(<div class="tags">)[\s\S]*?(<\/div>)/,
      (_, before, after) => before + card.tags.map(tag => '<span>' + escapeHtml(tag) + '</span>').join('') + after)
}).replace(/(<div class="hero-copy">\s*<h1\b[^>]*>[\s\S]*?<\/h1>\s*<p>)[\s\S]*?(<\/p>)/,
  (_, before, after) => before + descriptionLines.map(escapeHtml).join('<br class="desktop-break"> ') + after)
if (cardIndex !== problemCards.length) throw new Error('Expected all three problem cards')

// Every "Get early access" button carries data-cta and opens the waitlist popup (dist/site/waitlist.js).
let ctaCount = 0
html = html.replace(/(<button [^>]*data-cta[^>]*>)[^<]*(<\/button>)/g, (_, before, after) => {
  ctaCount++
  return before + escapeHtml(waitlist.cta) + after
})
if (!ctaCount) throw new Error('Expected at least one data-cta button')
const dialog = /(<!-- waitlist:dialog -->)[\s\S]*?(<!-- \/waitlist:dialog -->)/
if (!dialog.test(html)) throw new Error('Expected the waitlist dialog markers')
html = html.replace(dialog, (_, before, after) => before + waitlistDialogHtml(waitlist) + after)

// The journey narration is rendered into the page so it reads without JavaScript.
const beats = [
  `<div class="journey-beat is-on" data-beat="0"><h2 id="journey-title">${escapeHtml(journey.headline)}</h2><p class="journey-lede">${escapeHtml(journey.lede)}</p></div>`,
  ...journey.beats.map((beat, i) => `<div class="journey-beat" data-beat="${i + 1}"><p class="journey-say">${escapeHtml(beat.say)}</p>${beat.note ? `<p class="journey-note">${escapeHtml(beat.note)}</p>` : ''}</div>`),
]
const journeyCopy = /(<!-- journey:copy -->)[\s\S]*?(<!-- \/journey:copy -->)/
if (!journeyCopy.test(html)) throw new Error('Expected the journey copy markers')
html = html.replace(journeyCopy, (_, before, after) => before + beats.join('') + after)
  .replace(/(<span data-journey-course>)[\s\S]*?(<\/span>)/, (_, before, after) => before + escapeHtml(journey.course) + after)

// The strip under the hero: three criteria and the result.
const strip = /<section class="learning-strip"[\s\S]*?<\/section>/
if (!strip.test(html)) throw new Error('Expected the learning strip')
html = html.replace(strip, () => `<section class="learning-strip" aria-label="${escapeAttr(learningStrip.label)}">`
  + `<div class="strip-main"><p class="strip-label">${escapeHtml(learningStrip.label)}</p><ul class="strip-stages">${learningStrip.criteria.map(c => `<li>${escapeHtml(c)}</li>`).join('')}</ul></div>`
  + `<div class="strip-end"><p class="strip-label">${escapeHtml(learningStrip.resultLabel)}</p><p class="strip-result">${escapeHtml(learningStrip.result)}</p></div></section>`)

// Product vignettes beside the question panels.
const visuals = /(<!-- question:visuals -->)[\s\S]*?(<!-- \/question:visuals -->)/
if (!visuals.test(html)) throw new Error('Expected the question visual markers')
html = html.replace(visuals, (_, before, after) => before + questionVisualsHtml(questionVisuals) + after)

await writeFile(siteIndex, html)
console.log('Synced copy/ to dist/copy/')
