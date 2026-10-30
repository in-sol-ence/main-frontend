import { createClipPlayer } from './youtube-player.js?v=immediate-player-3';
import { vectorQuestions, vectorRoute, searchTopic, lessons, bloomSteps, spreadSteps, workedSteps, practiceQuestions, lessonClips, lessonClipUrl } from './demo-engine.js?v=immediate-player-3';
import { workedDiagram, bloomWorkedDiagram } from './lesson-visuals.js?v=demo-text-cleanup-1';
import { initHeroAnimation } from './hero-animation.js?v=quadratic-resources-1';
import { createMindMapState, initMindMap, proficiencyScaleMarkup } from './mind-map.js?v=demo-depth-3';

initHeroAnimation(document.querySelector('.hero-visual'));

const mindMapState = createMindMapState();
const mainMindMap = initMindMap(document.querySelector('[data-mind-map]'), mindMapState, {compact:true});
let completionMap = null;
let clipPlayer = null, clipRequest = 0;

const header = document.querySelector('#header');
const menu = document.querySelector('.menu-button');
function updateHeader(){ header.classList.toggle('scrolled', window.scrollY > 40); }
window.addEventListener('scroll', updateHeader, {passive:true});
updateHeader();
menu.addEventListener('click', () => {
  const open = menu.getAttribute('aria-expanded') !== 'true';
  menu.setAttribute('aria-expanded', String(open));
  header.classList.toggle('menu-open',open);
});
document.querySelectorAll('#navigation a').forEach(link => link.addEventListener('click', () => {
  header.classList.remove('menu-open'); menu.setAttribute('aria-expanded','false');
  document.querySelector('.resources').open = false;
}));
document.addEventListener('keydown', e => {
  if(e.key === 'Escape'){
    header.classList.remove('menu-open'); menu.setAttribute('aria-expanded','false');
    document.querySelector('.resources').open = false;
  }
});
document.addEventListener('click', e => {
  if(!e.target.closest('.resources')) document.querySelector('.resources').open = false;
});

const content = document.querySelector('#demo-content');
const reset = document.querySelector('#reset-demo');
const crumb = document.querySelector('#topic-crumb');
const arrow = '<svg class="icon" aria-hidden="true"><use href="#arrow"/></svg>';
let state = {topic:null, answers:[], route:null, retries:0, needsSpread:false};

function progress(index){return `<div class="demo-progress" aria-label="Lesson progress">${['Your question','The explanation','Try it yourself','Next step'].map((t,i)=>`<span${i===index?' class="active" aria-current="step"':''}>${i+1} ${t}</span>`).join('<span aria-hidden="true">›</span>')}</div>`;}
function render(markup, focus=true){
  clipRequest++;clipPlayer?.destroy();clipPlayer=null;
  completionMap?.destroy(); completionMap=null;
  content.classList.remove('has-completion-map');
  content.innerHTML=markup;
  if(focus){const title=content.querySelector('h3'); if(title){title.tabIndex=-1;title.focus({preventScroll:true});}}
}
function button(label,action,outline=false){return `<button class="button${outline?' outline':''}" data-action="${action}">${label} ${arrow}</button>`;}
function question(prompt, choices, index=0, context='', diagram='', hint=''){
  render(`<div class="demo-state">${progress(index)}${diagram}<h3>${prompt}</h3>${context?`<p class="question-context">${context}</p>`:''}<div class="answer-options">${choices.map((c,i)=>`<button class="answer-option" data-answer="${i}">${c}</button>`).join('')}</div><p class="answer-note">Take your time. “I’m not sure” is a useful place to start.</p>${hint?`<button class="text-button question-hint-button" data-action="hint" aria-expanded="false" aria-controls="question-hint">Give me a hint</button><p class="question-hint" id="question-hint" role="status" hidden>${hint}</p>`:''}</div>`);
}
function bloomDiagram(spread=false){
  return `<svg viewBox="0 0 350 175" role="img" aria-label="${spread?'Two distributions with the same center and different spreads.':'Illustrative achievement distributions separated by two standard deviations; this is historical context, not a Skatebored result.'}"><path d="M20 140H330" stroke="#b0a7b6"/><path d="M25 140C55 140 56 40 105 40s50 100 90 100" fill="#c4bcdf55" stroke="#9d90b4" stroke-width="2"/><path d="${spread?'M50 140C94 140 88 20 105 20s12 120 60 120':'M155 140C185 140 186 40 235 40s50 100 90 100'}" fill="#bcb0f677" stroke="#7d66bd" stroke-width="2"/><g font-family="Inter,sans-serif" font-size="11" fill="#665871"><text x="55" y="160">${spread?'Same center':'Conventional'}</text><text x="210" y="160">${spread?'Different spread':'Tutoring'}</text><text x="125" y="22">${spread?'Spread = variability':'← about 2σ →'}</text></g></svg>`;
}
function showEntry(message=''){
  state={topic:null,answers:[],route:null,retries:0,needsSpread:false}; reset.hidden=true;crumb.textContent='Choose a topic';
  render(`<div class="demo-entry"><h3>What do you want to learn?</h3><p>Pick a question and work through it with us.</p><form class="search-form" id="topic-search"><input id="learning-query" name="query" aria-label="What do you want to learn?" value="What is Bloom’s two sigma problem?" placeholder="What do you want to learn?" maxlength="200" autocomplete="off" required><button aria-label="Start learning">${arrow}</button></form><div class="suggestions"><button class="suggestion" data-suggestion="bloom">Bloom’s two sigma problem</button><button class="suggestion" data-suggestion="vectors">Understanding vectors</button></div>${message?'<p class="scope-message" role="status">We’ve prepared two lessons for now: Bloom’s two sigma problem and vectors. Choose one above to get started.</p>':''}</div>`,false);
}
function start(topic){
  state={topic,answers:[],route:null,retries:0,needsSpread:false}; reset.hidden=false;
  crumb.textContent=topic==='bloom'?'Bloom’s two sigma problem':'Understanding vectors';
  if(topic==='bloom') question('What does a standard deviation describe?',['The spread of scores','The percentage correct','The time spent studying','I’m not sure'],0,'Let’s check one idea that will help explain the research.');
  else showVectorQuestion();
}
function showVectorQuestion(){const i=state.answers.length;const q=vectorQuestions[i];question(q.prompt,q.choices,0,`Question ${i+1} of 4 · Let’s find a place to start`,i<2?`<div class="question-diagram">${directionDiagram(i)}</div>`:'');}
function mountClip(clip){
    const frame=document.createElement('iframe'),request=++clipRequest;
    frame.src=lessonClipUrl(clip)+`&origin=${encodeURIComponent(location.origin)}`;
    frame.title=`${clip.sourceTitle} — ${Math.round(clip.end-clip.start)}-second excerpt`;
    frame.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';frame.allowFullscreen=true;
    frame.referrerPolicy='strict-origin-when-cross-origin';
    content.querySelector('[data-lesson-player]').replaceChildren(frame);
    createClipPlayer(frame,clip,()=>request===clipRequest&&frame.isConnected).then(player=>{
      if(request===clipRequest)clipPlayer=player;
      else player?.destroy();
    }).catch(()=>{
      if(request!==clipRequest)return;
      const message=document.createElement('p');message.className='clip-load-error';
      message.textContent='YouTube couldn’t load. Read the key idea or open the full video below.';
      content.querySelector('[data-lesson-player]').replaceChildren(message);
    });
}
function showClip(){
  state.stage='clip';
  const clip=lessonClips[state.topic],time=s=>`${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,'0')}`;
  render(`<div class="demo-state">${progress(1)}<div class="clip-eyebrow">Watch · Notice · Put it into practice</div><h3>${clip.title}</h3><div class="clip-layout"><div><div class="lesson-player" data-lesson-player></div><p class="clip-credit">${clip.creator} · ${time(clip.start)}–${time(clip.end)} <a href="https://www.youtube.com/watch?v=${clip.id}&t=${Math.floor(clip.start)}s" target="_blank" rel="noopener">Watch the full video ↗</a></p></div><div class="clip-notes"><span class="clip-kicker">One thing to notice</span><p>${clip.watchFor}</p><details><summary>Read the key idea instead</summary><p>${clip.takeaway}</p></details></div></div><div class="state-actions">${button('Let’s unpack it','clip-check')}</div></div>`);
  mountClip(clip);
}
function showClipCheck(){
  state.stage='clip-check';const clip=lessonClips[state.topic];
  question(clip.prompt,clip.choices,1,'Before the worked example, put that key idea into your own thinking.','',clip.takeaway);
}
function clipFeedback(choice){
  const clip=lessonClips[state.topic],correct=choice===clip.correct;
  state.stage='clip-feedback';
  render(`<div class="demo-state">${progress(1)}<h3>${correct?'That’s the idea.':'Here’s the distinction to keep.'}</h3><div class="feedback${correct?'':' review'}">${clip.takeaway}</div><p class="question-context">Now let’s slow it down and work through an example, one step at a time.</p><div class="state-actions">${button('Work through an example','clip-continue')}${button('Watch the clip again','clip-back',true)}</div></div>`);
}
function directionDiagram(index){
  const left=index===1;
  return `<svg viewBox="0 0 150 110" role="img" aria-label="${left?'An arrow pointing left and up on labeled axes.':'An arrow pointing right and up on labeled axes.'}"><defs><marker id="direction-tip" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0 0 6 3 0 6" fill="#7460ac"/></marker></defs><path d="M10 85H140M75 100V10" stroke="#b5a8be"/><path d="M75 85 ${left?'35 55':'130 30'}" stroke="#7460ac" stroke-width="3" marker-end="url(#direction-tip)"/><g font-family="Inter,sans-serif" font-size="10" fill="#67576f"><text x="80" y="17">up</text><text x="115" y="100">right</text><text x="10" y="100">left</text></g></svg>`;
}
function walkthrough(title,steps,step,diagram,reason,finishAction,finishLabel){
  state.lessonStep=step;
  const last=step===steps.length-1,current=steps[step];
  render(`<div class="demo-state">${progress(1)}<h3>${title}</h3><ol class="lesson-steps" aria-label="Worked example steps">${steps.map((item,i)=>`<li${i===step?' aria-current="step"':''}><span>${i+1}</span>${item.title}</li>`).join('')}</ol><div class="lesson-layout worked-lesson"><div class="lesson-visual">${diagram}</div><div class="worked-copy"><h4>${current.title}</h4><p>${current.text}</p><div class="worked-equation">${current.math}</div></div></div><details class="reason"><summary>Why this explanation?${state.topic==='bloom'?' · Sources':''}</summary><p>${reason}</p></details><div class="state-actions">${step?button('Previous step','lesson-prev',true):''}${button(last?finishLabel:'Show the next step',last?finishAction:'lesson-next')}</div></div>`);
}
function showBloomLesson(spread=false,step=0){
  state.stage=spread?'spread':'bloom-lesson';
  const reason=spread?'Understanding spread gives us a useful unit for comparing the groups.':`Bloom’s finding compares achievement under specific instructional conditions, not a promise about every learner. The numbers in the worked example are hypothetical. <a href="https://doi.org/10.3102/0013189X013006004" target="_blank" rel="noopener">Read Bloom’s 1984 paper</a>.`;
  walkthrough(spread?'First, a quick look at spread.':'What “two sigma” actually means.',spread?spreadSteps:bloomSteps,step,bloomWorkedDiagram(spread,step),reason,spread?'research':'check',spread?'Continue to the research':'Check my understanding');
}
function showVectorLesson(step=0){
  state.stage='vector-lesson';const lesson=lessons[state.route];
  walkthrough(lesson.title,workedSteps[state.route],step,workedDiagram(state.route,step),lesson.reason,'check','Check my understanding');
}
function showCheck(){
  state.stage='check';
  if(state.topic==='bloom') question('Does this mean every student learns twice as fast?',['Yes','No','I’m not sure'],2,'Think about what the study compared: achievement, not learning speed.','','Two sigma describes a difference in scores. It is not a measure of time.');
  else{const q=lessons[state.route].check;question(q.prompt,q.choices,2,'A fresh example. Let’s see what changed.','',lessons[state.route].retry);}
}
function recordTopic(key,practiced=false){
  const result=mindMapState.add(key,{practiced});
  mainMindMap.add(result);
  return result;
}
function completionMarkup(result){
  return `<div class="demo-map-result" data-completion-map><div class="completion-map-label"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="m4 10 4 4 8-9"/></svg>${result.isNew?'Added to your mind map':result.isStrengthened?'Practice strengthened this connection':'Already connected in your mind map'}</div><div class="completion-map-scene"><svg data-map-scene tabindex="0" role="group" aria-label="Your new topic and its connections in three-dimensional space"></svg>${proficiencyScaleMarkup}</div></div>`;
}
function mountCompletionMap(result){
  content.classList.add('has-completion-map');
  completionMap=initMindMap(content.querySelector('[data-completion-map]'),mindMapState,{compact:true,selected:result.topic.id});
  completionMap.add(result);
}
function checkFeedback(correct){
  state.stage='feedback';
  const explanation=state.topic==='bloom'?'The finding compares achievement under specific conditions. Two standard deviations is a difference in scores; it does not mean twice the learning speed.':lessons[state.route].explanation;
  const canRetry=!correct&&state.retries<1;
  if(canRetry) state.retries++;
  const result=correct?recordTopic(state.topic==='bloom'?'bloom':state.route):null;
  const feedback=`<div class="feedback${correct?'':' review'}">${canRetry&&state.topic==='vectors'?lessons[state.route].retry:explanation}</div><p class="question-context">${correct?(state.topic==='bloom'?'You’ve got the key distinction. Now it has a place alongside standard deviation, distributions, and effect sizes.':lessons[state.route].next):'Take a moment with the explanation. There’s no rush to move on.'}</p>`;
  render(`<div class="demo-state">${progress(correct||!canRetry?3:2)}<h3>${correct?(result.isNew?'That’s right. A new connection.':'That’s right. That idea is connected.'):canRetry?'Let’s give that another look.':'Here’s how to work it out.'}</h3>${correct?`<div class="completion-layout"><div>${feedback}</div>${completionMarkup(result)}</div>`:feedback}${!correct&&state.topic==='bloom'?`<div class="lesson-visual" style="max-width:330px;margin-top:16px">${bloomDiagram()}</div>`:''}<div class="state-actions">${canRetry?button('Try again','retry'):correct?button('Try it in practice','practice'):button('Review the worked example','review-lesson')}${button(correct?'See my mind map':'Back to the bigger picture',correct?'mindmap':'story',true)}</div><p class="answer-note">${canRetry?'Use the explanation to guide your next attempt.':'Keep learning to see your mind map grow.'}</p></div>`);
  if(result)mountCompletionMap(result);
}
function showPractice(){
  state.stage='practice';
  const q=practiceQuestions[state.topic==='bloom'?'bloom':state.route];
  question(q.prompt,q.choices,3,state.topic==='bloom'?'A hypothetical example. Use the same idea with different numbers.':'A new problem. Try the idea without the worked example.','',q.hint);
}
function practiceFeedback(choice){
  const q=practiceQuestions[state.topic==='bloom'?'bloom':state.route],correct=choice===q.correct;
  const retry=!correct&&(state.practiceRetries||0)<1;
  if(retry)state.practiceRetries=(state.practiceRetries||0)+1;
  const result=correct?recordTopic(state.topic==='bloom'?'bloom':state.route,true):null;
  const explanation=`<div class="feedback${correct?'':' review'}">${retry?q.hint:q.explanation}</div><p class="question-context">${correct?'You used the idea in a new example. Your map now reflects that extra practice.':'Take a moment with the explanation, then try the idea again.'}</p>`;
  render(`<div class="demo-state">${progress(3)}<h3>${correct?(result.isNew?'A new idea, put into practice.':result.isStrengthened?'That connection is getting stronger.':'You’ve got it. Keep building.'):retry?'Try it one step at a time.':'Let’s work through it together.'}</h3>${result?`<div class="completion-layout"><div>${explanation}</div>${completionMarkup(result)}</div>`:explanation}<div class="state-actions">${retry?button('Try the practice again','practice-retry'):correct?button(state.topic==='bloom'?'Try the vector lesson':'Choose another question',state.topic==='bloom'?'vectors':'new-question'):button('Review the worked example','review-lesson')}${button(result?'See my mind map':'Back to the bigger picture',result?'mindmap':'story',true)}</div></div>`);
  if(result)mountCompletionMap(result);
}
content.addEventListener('submit',e=>{
  if(e.target.id!=='topic-search')return;e.preventDefault();
  const topic=searchTopic(new FormData(e.target).get('query'));
  if(topic)start(topic);else{showEntry('unsupported');content.querySelector('input').focus({preventScroll:true});}
});
content.addEventListener('click',e=>{
  const suggestion=e.target.closest('[data-suggestion]');
  if(suggestion){content.querySelector('input').value=suggestion.dataset.suggestion==='bloom'?'What is Bloom’s two sigma problem?':'Help me understand vectors';content.querySelector('input').focus({preventScroll:true});return;}
  const answer=e.target.closest('[data-answer]');
  if(answer){
    const n=Number(answer.dataset.answer);
    if(state.stage==='clip-check'){clipFeedback(n);return;}
    if(state.stage==='check'){checkFeedback(n===(state.topic==='bloom'?1:lessons[state.route].check.correct));return;}
    if(state.stage==='practice'){practiceFeedback(n);return;}
    if(state.topic==='bloom'){state.needsSpread=n!==0;showClip();}
    else{state.answers.push(n);if(state.answers.length<4)showVectorQuestion();else{state.route=vectorRoute(state.answers);showClip();}}
    return;
  }
  const action=e.target.closest('[data-action]')?.dataset.action;
  if(action==='clip-check')showClipCheck();
  if(action==='clip-back')showClip();
  if(action==='clip-continue'){if(state.topic==='bloom')showBloomLesson(state.needsSpread);else showVectorLesson();}
  if(action==='hint'){const hint=content.querySelector('#question-hint');hint.hidden=false;e.target.closest('[data-action]').setAttribute('aria-expanded','true');}
  if(action==='lesson-next'||action==='lesson-prev'){const next=state.lessonStep+(action==='lesson-next'?1:-1);if(state.topic==='bloom')showBloomLesson(state.stage==='spread',next);else showVectorLesson(next);}
  if(action==='review-lesson'){state.retries=0;if(state.topic==='bloom')showBloomLesson();else showVectorLesson();}
  if(action==='new-question')showEntry();
  if(action==='practice-retry')showPractice();
  if(action==='research')showBloomLesson();
  if(action==='check'||action==='retry')showCheck();
  if(action==='vectors')start('vectors');
  if(action==='practice'){state.practiceRetries=0;showPractice();}
  if(action==='mindmap'){document.querySelector('#mind-map').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});document.querySelector('#mind-map-title').tabIndex=-1;document.querySelector('#mind-map-title').focus({preventScroll:true});}
  if(action==='story')document.querySelector('#institutions').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
});
reset.addEventListener('click',()=>{showEntry();content.querySelector('input').focus({preventScroll:true});});
showEntry();

const questionTabs=[...document.querySelectorAll('.question-tab')];
function selectQuestionTab(tab,focus=false){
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
  tab.addEventListener('click',()=>selectQuestionTab(tab));
  tab.addEventListener('keydown',event=>{
    const targets={ArrowRight:(index+1)%questionTabs.length,ArrowLeft:(index+questionTabs.length-1)%questionTabs.length,Home:0,End:questionTabs.length-1};
    if(!(event.key in targets))return;
    event.preventDefault();selectQuestionTab(questionTabs[targets[event.key]],true);
  });
});
