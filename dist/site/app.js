import { initHeroAnimation } from './hero-animation.js?v=offwhite-1';

initHeroAnimation(document.querySelector('.hero-visual'));

const header = document.querySelector('#header');
const menu = document.querySelector('.menu-button');
const compact = window.matchMedia('(max-width:760px)');
const darkZones = [...document.querySelectorAll('[data-header-dark]')];
// The glass bar smokes over dark sections: compare their edges with the bar's vertical centre.
function _updateHeader(){
  const scrolled = window.scrollY > 40 || compact.matches;
  header.classList.toggle('scrolled', scrolled);
  const mid = compact.matches ? 41 : 44;
  header.classList.toggle('on-dark', scrolled && darkZones.some(z => { const r = z.getBoundingClientRect(); return r.top <= mid && r.bottom >= mid; }));
}
compact.addEventListener?.('change', _updateHeader);
function _closeMenu(){ header.classList.remove('menu-open'); menu.setAttribute('aria-expanded','false'); }
window.addEventListener('scroll', _updateHeader, {passive:true});
_updateHeader();
menu.addEventListener('click', () => {
  const open = menu.getAttribute('aria-expanded') !== 'true';
  menu.setAttribute('aria-expanded', String(open));
  header.classList.toggle('menu-open', open);
});
document.querySelectorAll('#navigation a').forEach(link => link.addEventListener('click', _closeMenu));
document.addEventListener('keydown', e => { if(e.key === 'Escape') _closeMenu(); });

const questionTabs=[...document.querySelectorAll('.question-tab')];
function _selectQuestionTab(tab,focus=false){
  for(const candidate of questionTabs){
    const selected=candidate===tab;
    candidate.setAttribute('aria-selected',String(selected));
    candidate.tabIndex=selected?0:-1;
    document.getElementById(candidate.getAttribute('aria-controls')).hidden=!selected;
  }
  document.querySelectorAll('[data-question-visual]').forEach(visual=>{
    visual.hidden=visual.dataset.questionVisual!==tab.getAttribute('aria-controls');
  });
  if(focus){tab.focus({preventScroll:true});tab.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});}
}
questionTabs.forEach((tab,index)=>{
  tab.addEventListener('click',()=>_selectQuestionTab(tab));
  tab.addEventListener('keydown',event=>{
    const targets={ArrowRight:(index+1)%questionTabs.length,ArrowLeft:(index+questionTabs.length-1)%questionTabs.length,Home:0,End:questionTabs.length-1};
    if(!(event.key in targets))return;
    event.preventDefault();_selectQuestionTab(questionTabs[targets[event.key]],true);
  });
});

// Glass edge refraction (Chromium only; Safari/Firefox keep the frosted blur). The displacement map is two
// gradients sized to the bar in px: red bends the left/right ends inward, green the top/bottom edges; 50% is neutral.
const glassMaps = document.querySelectorAll('[data-glass-map]');
const _chromium = !!navigator.userAgentData?.brands?.some(b => b.brand === 'Chromium');
const _translucent = !window.matchMedia('(prefers-reduced-transparency: reduce)').matches;
function _glassMap(axis, w, h, edge){
  const len = axis === 'x' ? w : h, e = Math.min(edge, len / 2) / len;
  const stop = (o, v) => `<stop offset='${o}' stop-color='rgb(${axis === 'x' ? v : 0},${axis === 'y' ? v : 0},0)'/>`;
  const grad = `<linearGradient id='g' x1='0' y1='0' x2='${axis === 'x' ? 1 : 0}' y2='${axis === 'y' ? 1 : 0}'>`
    + stop(0, 255) + stop(e, 128) + stop(1 - e, 128) + stop(1, 0) + '</linearGradient>';
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}'><defs>${grad}</defs><rect width='100%' height='100%' fill='url(#g)'/></svg>`;
  return 'data:image/svg+xml,' + encodeURIComponent(svg);
}
let glassSize = '';
function _sizeGlass(){
  const w = Math.round(header.offsetWidth), h = Math.round(header.offsetHeight);
  if (!w || !h || `${w}x${h}` === glassSize) return;
  glassSize = `${w}x${h}`;
  glassMaps.forEach(img => {
    const axis = img.dataset.glassMap;
    img.setAttribute('x', 0); img.setAttribute('y', 0); img.setAttribute('width', w); img.setAttribute('height', h);
    img.setAttribute('href', _glassMap(axis, w, h, axis === 'x' ? h / 2 : h * 0.3));
  });
}
if (_chromium && _translucent && glassMaps.length && CSS.supports('backdrop-filter', 'blur(1px)')) {
  _sizeGlass();
  new ResizeObserver(_sizeGlass).observe(header);
  document.documentElement.classList.add('glass-refract');
}
