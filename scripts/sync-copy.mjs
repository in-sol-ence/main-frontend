import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { descriptionLines } from '../copy/hero.js'
import { comparison, problemCards, curriculum } from '../copy/landing.js'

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
let cardIndex = 0
const updatedHtml = siteHtml.replace(/<article class="problem-card">[\s\S]*?<\/article>/g, cardHtml => {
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
  .replace(/(<h2 id="comparison-title">)[\s\S]*?(<\/h2>)/,
    (_, before, after) => before + escapeHtml(comparison.title) + '<br><span>' + escapeHtml(comparison.titleFaded) + '</span>' + after)
  .replace(/(<article class="learner-panel standard">[\s\S]*?<h3>)[\s\S]*?(<\/h3>)/,
    (_, before, after) => before + escapeHtml(comparison.searchHeading) + after)
  .replace(/(<article class="learner-panel adaptive">[\s\S]*?<h3>)[\s\S]*?(<\/h3>)/,
    (_, before, after) => before + escapeHtml(comparison.skateboredHeading) + after)
  .replace(/(<article class="learner-panel standard">[\s\S]*?<div class="path-heading">)[\s\S]*?(<\/div>)/,
    (_, before, after) => before + escapeHtml(comparison.sortLabel) + ' ' + comparison.sortCriteria.map(criterion => '<strong>' + escapeHtml(criterion) + '</strong>').join(' ') + after)
if (cardIndex !== problemCards.length) throw new Error('Expected all three problem cards')
const curriculumHtml = updatedHtml.replace(/(<div class="curriculum-copy"><h2 id="curriculum-title">)[\s\S]*?(<\/h2><p>)[\s\S]*?(<\/p><p>)[\s\S]*?(<\/p><\/div>)/,
  (_, before, firstParagraph, secondParagraph, after) => before + escapeHtml(curriculum.headline[0]) + '<br><span>' + escapeHtml(curriculum.headline[1]) + '</span>' + firstParagraph + escapeHtml(curriculum.paragraphs[0]) + secondParagraph + escapeHtml(curriculum.paragraphs[1]) + after)
await writeFile(siteIndex, curriculumHtml)
console.log('Synced copy/ to dist/copy/')
