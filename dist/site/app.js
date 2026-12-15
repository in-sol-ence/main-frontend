import { initHeroAnimation } from './hero-animation.js?v=offwhite-1';

initHeroAnimation(document.querySelector('.hero-visual'));

const header = document.querySelector('#header');
const menu = document.querySelector('.menu-button');
function _updateHeader(){ header.classList.toggle('scrolled', window.scrollY > 40); }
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
