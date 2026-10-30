import assert from 'node:assert/strict';
import {parseHTML} from 'linkedom';
import {HERO_TIMELINE as t,RESOURCE_MEDIA,rankResources,projectResource,createHeroMarkup,VIDEO_SIZE,CURSOR_STEPS,SEARCH_QUERY,FOLDER_POINT,REVIEW_POINT} from '../../dist/site/hero-animation.js';
assert.equal(SEARCH_QUERY,'Explain quadratic equations','The opening uses the requested focused topic.');
assert.ok(t.submit<t.results&&t.results+24*28+1000<t.collect,'The search precedes results, which stay visible before collection.');
assert.ok(t.collect+23*t.collectionStagger+t.collectionDuration+500<t.review,'All videos are stored before sorting begins.');
assert.ok(t.rating>=1500&&t.inspect===3*t.rating,'Each criterion has at least1.5 seconds to read, one at a time.');
assert.notDeepEqual(FOLDER_POINT,REVIEW_POINT,'The cursor brings a resource out of the folder for inspection.');
assert.equal(VIDEO_SIZE.width/VIDEO_SIZE.height,16/9,'Math preview frames are landscape16:9.');
assert.equal(RESOURCE_MEDIA.length,24,'The flat field contains the supplied 18 videos and six written resources.');
assert.deepEqual(RESOURCE_MEDIA.filter(r=>r.kind==='video').map(r=>r.youtubeId),[
  'aLMcf8HMl4U','2ZzuZvz33X0','qeByhTF8WEw','wJ_tLEwEEi8','WrH1Z-SuhhQ','C206SNAXDGE',
  'bNQY0z76M5A','VS6apvTv2Rc','LKm3JVH5P7o','i7idZfS8t8w','iulx0z1lz8M','3J0ccr74LcU',
  'mDmRYfma9C0','A-JRFcexB78','1213qW5k55I','7C3f-sYMNCU','_ks2K1FuB80','jtPvDycHVQw',
],'Video identities and order match the supplied direct YouTube table.');
assert.deepEqual(RESOURCE_MEDIA.filter(r=>r.kind==='text').map(r=>r.sourceUrl),[
  'https://www.mathsisfun.com/algebra/quadratic-equation.html',
  'https://mathcentre.ac.uk/resources/uploaded/mc-ty-quadeqns-2009-1.pdf',
  'https://openstax.org/books/algebra-and-trigonometry-2e/pages/2-5-quadratic-equations',
  'https://www.khanacademy.org/math/algebra/quadratics/a/solving-quadratic-equations-by-factoring',
  'https://openstax.org/books/elementary-algebra-2e/pages/10-3-solve-quadratic-equations-using-the-quadratic-formula',
  'https://tutorial.math.lamar.edu/classes/alg/solvequadraticeqnsummary.aspx',
],'The final six cards are the supplied written resources.');
const {document}=parseHTML(createHeroMarkup());
for(const item of RESOURCE_MEDIA){
  const card=document.querySelector(`[data-resource="${item.id}"]`);
  assert.equal(card.localName,'a');assert.equal(card.getAttribute('href'),item.sourceUrl);
  assert.equal(card.getAttribute('target'),'_blank');assert.ok(card.getAttribute('rel').includes('noopener'));
  assert.ok(card.getAttribute('aria-label').includes(item.title));assert.ok(card.getAttribute('aria-label').includes(item.description));
  if(item.kind==='video'){
    assert.equal(item.sourceUrl,`https://www.youtube.com/watch?v=${item.youtubeId}`);
    assert.equal(card.querySelector('img').getAttribute('src'),`https://i.ytimg.com/vi/${item.youtubeId}/hqdefault.jpg`);
  }else{
    assert.ok(card.querySelector('svg').textContent.includes(item.title.split(' ')[0]));
    assert.equal(card.querySelector('img,video,iframe'),null,'Written sources are represented as text documents.');
  }
}
assert.ok(!createHeroMarkup().includes('assets/math-clips/'),'No unrelated placeholder media remains.');
assert.equal(new Set(CURSOR_STEPS.map(s=>s.id)).size,24,'The cursor reviews each resource exactly once.');
for(const [index,step] of CURSOR_STEPS.entries()){
  assert.ok(step.start<step.pickupStart&&step.pickupStart<step.inspectStart&&step.inspectStart<step.dragStart&&step.dragStart<step.dropEnd,'Each card is extracted, reviewed, and then placed.');
  if(index)assert.ok(CURSOR_STEPS[index-1].dropEnd<=step.start,'Only one card is moved at a time.');
}
assert.equal(CURSOR_STEPS.filter(step=>step.worthWatching).length,4,'Exactly four resources receive approval.');
for(const step of CURSOR_STEPS)assert.equal(step.dragStart,step.verdictTime,'The verdict appears as placement begins, without another pause.');
assert.ok(createHeroMarkup().includes('Skatebored brain')&&createHeroMarkup().includes('Study resources'),'The requested labels are used.');
assert.ok(!createHeroMarkup().includes('approval-moment'),'No separate approval step remains.');
assert.ok(CURSOR_STEPS.at(-1).dropEnd+t.finalHold===t.duration,'All placements finish before the final hold.');
assert.ok(createHeroMarkup().includes('sorting-agent')&&createHeroMarkup().includes('Learning potential'),'The cursor status bubble names the evaluation criteria.');
assert.ok(!createHeroMarkup().includes('ranking-course'),'No lines connect the video cards.');
const original=RESOURCE_MEDIA.map(item=>item.id),ranked=rankResources(RESOURCE_MEDIA);
assert.deepEqual(RESOURCE_MEDIA.map(item=>item.id),original,'Ranking does not mutate its input.');
assert.notEqual(ranked[0].popularity,1,'The most popular result need not rank first for learning.');
for(const item of RESOURCE_MEDIA){const p=projectResource(item);assert.ok(p.x>90&&p.x<560&&p.y>50&&p.y<450,'Resources stay inside the graph.');}
assert.equal(document.querySelectorAll('.mini-resource[data-kind="video"]').length,18);
assert.equal(document.querySelectorAll('.mini-resource[data-kind="text"]').length,6);
assert.equal((createHeroMarkup().match(/data-criterion=/g)||[]).length,3,'Three distinct rating states share one status bubble.');
assert.ok(createHeroMarkup().includes('hero-search')&&createHeroMarkup().includes('resource-folder'),'Search and collection are visible parts of the story.');
const selectedIds=[...createHeroMarkup().matchAll(/class="mini-resource selected-resource" data-resource="(\d+)"/g)].map(match=>Number(match[1]));
assert.deepEqual(selectedIds.sort((a,b)=>a-b),ranked.slice(0,4).map(item=>item.id).sort((a,b)=>a-b),'Only the four highest-rated resources receive selection marks.');
assert.equal((createHeroMarkup().match(/data-verdict="check"/g)||[]).length,1);
assert.equal((createHeroMarkup().match(/data-verdict="x"/g)||[]).length,1);
assert.ok(!createHeroMarkup().includes('resource-verdict'),'Verdicts belong to the brain panel, not video cards.');
assert.ok(!createHeroMarkup().includes('<span>Skatebored</span>'));
assert.ok(createHeroMarkup().includes('The ranking is illustrative.'));
console.log('PASS: supplied 18 YouTube videos and six written resources; exact source links; search → collect → review → place; geometry.');
