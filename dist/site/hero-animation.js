import { searchQuery, resources } from './copy/hero.js';

export const HERO_TIMELINE={typing:700,submit:3200,results:3800,collect:6500,collectionStagger:45,collectionDuration:700,review:9500,approach:400,extract:650,rating:1600,inspect:4800,drag:700,finalHold:2400};
export const SEARCH_QUERY=searchQuery;
export const FOLDER_POINT={x:60,y:471},REVIEW_POINT={x:290,y:205};
const easeOut='cubic-bezier(0.23, 1, 0.32, 1)',easeMove='cubic-bezier(0.77, 0, 0.175, 1)';
export const VIDEO_SIZE={width:72,height:40.5};
export function projectResource({engagement,learning,efficiency}){return{x:85+300*engagement+170*efficiency,y:395+85*engagement-120*efficiency-230*learning};}
// Illustrative positions for varied teaching previews, not measured resource scores.
export const RESOURCE_MEDIA=[];
let layoutSeed=7;
const nextLayoutValue=()=>{layoutSeed=(Math.imul(1664525,layoutSeed)+1013904223)>>>0;return .02+.96*layoutSeed/4294967296;};
for(let n=0;RESOURCE_MEDIA.length<resources.length&&n<3000;n++){
  const item={engagement:nextLayoutValue(),learning:nextLayoutValue(),efficiency:nextLayoutValue()},p=projectResource(item);
  if(RESOURCE_MEDIA.some(other=>{const q=projectResource(other);return Math.abs(p.x-q.x)<78&&Math.abs(p.y-q.y)<48;}))continue;
  const id=RESOURCE_MEDIA.length;RESOURCE_MEDIA.push({...item,...resources[id],id,popularity:(id*7)%24+1});
}
export function rankResources(resources){const value=r=>(r.engagement+r.learning+r.efficiency)/3;return[...resources].sort((a,b)=>value(b)-value(a)||a.id-b.id);}
const ranked=rankResources(RESOURCE_MEDIA),selected=new Set(ranked.slice(0,4).map(item=>item.id));
const flatPoint=i=>({x:105+(i%6)*85,y:110+Math.floor(i/6)*84});
// Every resource waits inside the folder until its own review begins.
let nextReview=HERO_TIMELINE.review;
// Start with a strong example so a positive verdict appears in the first review.
const reviewOrder=[ranked[0],...[...RESOURCE_MEDIA].sort((a,b)=>a.popularity-b.popularity).filter(item=>item.id!==ranked[0].id)];
export const CURSOR_STEPS=reviewOrder.map(item=>{
  const start=nextReview,pickupStart=start+HERO_TIMELINE.approach,inspectStart=pickupStart+HERO_TIMELINE.extract;
  const verdictTime=inspectStart+HERO_TIMELINE.inspect,worthWatching=selected.has(item.id),dragStart=verdictTime,dropEnd=dragStart+HERO_TIMELINE.drag;
  nextReview=dropEnd;return{id:item.id,start,pickupStart,inspectStart,verdictTime,dragStart,dropEnd,worthWatching};
});
HERO_TIMELINE.duration=nextReview+HERO_TIMELINE.finalHold;
const folderPose=`translate3d(${FOLDER_POINT.x-VIDEO_SIZE.width/2}px,${FOLDER_POINT.y-VIDEO_SIZE.height/2}px,0px) rotateY(0deg) rotateZ(-8deg) scale(.18)`;
const reviewPose=`translate3d(${REVIEW_POINT.x-VIDEO_SIZE.width/2}px,${REVIEW_POINT.y-VIDEO_SIZE.height/2}px,0px) rotateY(0deg) rotateZ(0deg) scale(2.5)`;
const flatPose=i=>{const p=flatPoint(i);return`translate3d(${p.x-VIDEO_SIZE.width/2}px,${p.y-VIDEO_SIZE.height/2}px,0px) rotateY(0deg) rotateZ(0deg) scale(1)`;};
const rankedPose=(item,picked=false)=>{const p=projectResource(item);return`translate3d(${p.x-VIDEO_SIZE.width/2}px,${p.y-VIDEO_SIZE.height/2}px,0px) perspective(500px) rotateY(-25deg) rotateX(9deg) rotateZ(-8deg) scale(${picked?1.08:.88})`;};

function graphSvg(){
  let grid='';
  for(let i=0;i<=5;i++){
    const a=projectResource({engagement:i/5,learning:0,efficiency:0}),b=projectResource({engagement:i/5,learning:0,efficiency:1}),c=projectResource({engagement:0,learning:0,efficiency:i/5}),d=projectResource({engagement:1,learning:0,efficiency:i/5});
    grid+=`<path d="M${a.x} ${a.y}L${b.x} ${b.y}M${c.x} ${c.y}L${d.x} ${d.y}"/>`;
  }
  let walls='';
  for(let i=1;i<5;i++){
    const z=i/5,a=projectResource({engagement:0,learning:z,efficiency:0}),b=projectResource({engagement:0,learning:z,efficiency:1}),c=projectResource({engagement:1,learning:z,efficiency:1}),d=projectResource({engagement:0,learning:0,efficiency:z}),e=projectResource({engagement:0,learning:1,efficiency:z}),f=projectResource({engagement:z,learning:0,efficiency:1}),g=projectResource({engagement:z,learning:1,efficiency:1});
    walls+=`<path d="M${a.x} ${a.y}L${b.x} ${b.y}L${c.x} ${c.y}M${d.x} ${d.y}L${e.x} ${e.y}M${f.x} ${f.y}L${g.x} ${g.y}"/>`;
  }
  return`<svg class="ranking-graph" viewBox="0 0 675 550" aria-hidden="true"><g class="ranking-grid" fill="none"><path d="M85 395 385 480 385 488 85 403Z" fill="#f1ede8" stroke="#ddd5cc" stroke-width=".6"/><path d="M385 480 555 360 555 368 385 488Z" fill="#ece7e1" stroke="#d2c8be" stroke-width=".6"/><path d="M85 395V165L255 45V275Z" fill="#f5f2ee" fill-opacity=".65"/><path d="M255 275V45L555 130V360Z" fill="#f2eee9" fill-opacity=".45"/><g stroke="#e6e0d9" stroke-width=".65" opacity=".65">${walls}</g><path d="M85 395 385 480 555 360 255 275Z" fill="#ffffff" stroke="#d8cfc6" stroke-width=".8"/><g stroke="#e3dcd4" stroke-width=".9">${grid}<path d="M85 395V165L385 250 555 130 255 45 85 165M385 250V480M555 130V360M255 45V275"/></g><path d="M85 395V165" stroke="#e2672f" stroke-width="1.2"/><path d="M85 395 385 480" stroke="#e9926a" stroke-width="1.2"/><path d="M385 480 555 360" stroke="#d2c8be" stroke-width="1.2"/><g font-family="Inter,Arial,sans-serif" font-size="10.5" stroke="none" letter-spacing=".25"><text transform="translate(228 464) rotate(15.8)" text-anchor="middle" fill="#8b827a">Engagement</text><text transform="translate(488 447) rotate(-35.2)" text-anchor="middle" fill="#5d554f">Time efficiency</text><text transform="translate(59 340) rotate(-90)" fill="#c84d18">Learning potential</text></g></g></svg>`;
}
function _escape(value){return String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));}
function _wrap(value,width){
  const lines=[''];for(const word of value.split(/\s+/)){const last=lines.length-1;if(lines[last]&&lines[last].length+word.length+1>width)lines.push(word);else lines[last]+=(lines[last]?' ':'')+word;}return lines;
}
function _documentPreview(item){
  const title=_wrap(item.title,32),description=_wrap(item.description,44);
  return`<svg class="resource-preview" viewBox="0 0 320 180" aria-hidden="true"><rect width="320" height="180" fill="#ffffff"/><rect x="18" y="16" width="5" height="148" rx="2" fill="#e2672f"/><g font-family="Arial,sans-serif" fill="#1f1a17">${title.map((line,i)=>`<text x="34" y="${34+i*17}" font-size="14" font-weight="600">${_escape(line)}</text>`).join('')}${description.slice(0,5).map((line,i)=>`<text x="34" y="${48+title.length*17+i*14}" font-size="10.5" fill="#5d554f">${_escape(line)}</text>`).join('')}</g></svg>`;
}
export function createHeroMarkup(){
  const cards=RESOURCE_MEDIA.map(item=>{
    const label=[item.title,item.creator,item.description].filter(Boolean).join(' — ');
    const preview=item.kind==='video'?`<img class="resource-preview" src="https://i.ytimg.com/vi/${item.youtubeId}/hqdefault.jpg" alt="" width="480" height="360" decoding="async" referrerpolicy="no-referrer">`:_documentPreview(item);
    return`<a class="mini-resource${selected.has(item.id)?' selected-resource':''}" data-resource="${item.id}" data-kind="${item.kind}" href="${_escape(item.sourceUrl)}" target="_blank" rel="noopener noreferrer" title="${_escape(label)}" aria-label="${_escape(label)}" style="transform:${rankedPose(item,selected.has(item.id))};opacity:${selected.has(item.id)?1:.18};z-index:${selected.has(item.id)?40:Math.round(item.efficiency*20)}">${preview}<span class="popular-rank">${String(item.popularity).padStart(2,'0')}</span><span class="quality-rank">${String(ranked.findIndex(r=>r.id===item.id)+1).padStart(2,'0')}</span><span class="review-outline"></span><span class="resource-selection"></span></a>`;
  }).join('');
  const verdicts=['check','x'].map(kind=>`<svg class="brain-verdict" data-verdict="${kind}" viewBox="0 0 18 18" aria-hidden="true"><circle cx="9" cy="9" r="8" fill="${kind==='check'?'#fcefe7':'#f3f0ec'}" stroke="${kind==='check'?'#e2672f':'#cfc6bd'}" stroke-width="1.2"/><path d="${kind==='check'?'m4.5 9 3 3 6-7':'m5.5 5.5 7 7m0-7-7 7'}" fill="none" stroke="${kind==='check'?'#c84d18':'#8b827a'}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>`).join('');
  const query=[...SEARCH_QUERY].map((letter,index)=>`<span class="search-letter" data-letter="${index}">${letter}</span>`).join('');
  return`<div class="video-plot" role="group" aria-label="A cursor searches for ${SEARCH_QUERY}. 18 YouTube videos and six written resources appear and are gathered into a folder. The cursor extracts one resource at a time, separately checks engagement, learning potential and time efficiency, then places it in a three-dimensional graph. The Skatebored brain panel shows a small top-right checkmark or X when ratings finish. The four highest-rated resources are highlighted. Each resource links to its original source. The ranking is illustrative.">
    ${graphSvg()}
    <div class="hero-search" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/></svg><span class="hero-search-query">${query}<span class="search-caret"></span></span><span class="hero-search-submit"><svg viewBox="0 0 24 24"><path d="M5 12h14m-6-6 6 6-6 6"/></svg></span></div>
    <div class="resource-folder" aria-hidden="true"><svg viewBox="0 0 112 90"><path d="M8 22Q8 16 14 16H43L52 25H99Q105 25 105 31V74H8Z" fill="#efe9e2" stroke="#c9bfb5"/><path d="M13 31H100V74H13Z" fill="#fbfaf8"/><path d="M6 40Q5 35 11 35H103Q109 35 108 41L103 76Q103 81 97 81H16Q10 81 10 76Z" fill="#f5f1ec" stroke="#c9bfb5" stroke-width="1.2"/><path d="M20 44H95" stroke="#ffffff" stroke-width="1.5"/></svg><span>Study resources</span></div>
    ${cards}
    <div class="sorting-agent" aria-hidden="true"><svg class="sorting-pointer" viewBox="0 0 22 26"><path d="M3.2 2.2v18.6l4.6-4.3 3 6.9 3.1-1.3-3-6.8h6.4z" fill="#1f1a17" stroke="#fff" stroke-width="1.6" stroke-linejoin="round" paint-order="stroke"/></svg></div><div class="sorting-bubble" aria-hidden="true">${verdicts}<div class="agent-heading"><svg viewBox="0 0 227 227"><use href="#mark"/></svg><span class="agent-title">Skatebored brain</span></div><div class="agent-criteria"><div class="agent-criterion" data-criterion="engagement"><strong>Checking engagement…</strong><span>Will it hold your attention?</span><span class="criterion-track"><i></i></span></div><div class="agent-criterion" data-criterion="learning"><strong>Checking learning potential…</strong><span>Does it help the idea make sense?</span><span class="criterion-track"><i></i></span></div><div class="agent-criterion" data-criterion="efficiency"><strong>Checking time efficiency…</strong><span>Is it worth the time it takes?</span><span class="criterion-track"><i></i></span></div></div></div>
    <div class="ranking-caption ranking-popularity"><strong>Good teaching starts with a question.</strong></div><div class="ranking-caption ranking-quality"><strong>The strongest explanations, chosen.</strong></div><button type="button" class="hero-toggle" aria-label="Pause the video-ranking animation"></button></div>`;
}
export function initHeroAnimation(root){
  if(!root)return;root.classList.add('hero-story');root.innerHTML=createHeroMarkup();
  const plot=root.querySelector('.video-plot'),toggle=root.querySelector('.hero-toggle'),media=matchMedia('(prefers-reduced-motion: reduce)'),cards=[...root.querySelectorAll('.mini-resource')];
  let animations=[],clock=null,userPaused=false,inView=true,previewFrame=0,player=null,playingId=null;
  const resize=()=>{plot.style.transform=`scale(${root.clientWidth/675})`;};new ResizeObserver(resize).observe(root);resize();
  function _clearPreview(){cancelAnimationFrame(previewFrame);previewFrame=0;player?.remove();player=null;playingId=null;}
  function _syncPreview(){
    const time=clock?.currentTime??0;
    for(const item of RESOURCE_MEDIA){
      const appear=HERO_TIMELINE.results+(item.popularity-1)*28,stored=HERO_TIMELINE.collect+(item.popularity-1)*HERO_TIMELINE.collectionStagger+HERO_TIMELINE.collectionDuration,step=CURSOR_STEPS.find(s=>s.id===item.id);
      cards[item.id].inert=!media.matches&&(time<appear||(time>=stored&&time<step.pickupStart));
    }
    const step=CURSOR_STEPS.find(s=>time>=s.inspectStart&&time<s.dropEnd),item=step&&RESOURCE_MEDIA[step.id];
    const nextId=item?.kind==='video'?item.id:null;
    if(nextId!==playingId){
      player?.remove();player=null;playingId=nextId;
      if(nextId!==null){
        player=document.createElement('iframe');player.className='resource-player';player.title=item.title;player.tabIndex=-1;player.setAttribute('aria-hidden','true');player.allow='autoplay; encrypted-media';player.referrerPolicy='strict-origin-when-cross-origin';
        player.src=`https://www.youtube-nocookie.com/embed/${item.youtubeId}?autoplay=1&mute=1&controls=0&loop=1&playlist=${item.youtubeId}&playsinline=1&rel=0`;
        cards[item.id].insertBefore(player,cards[item.id].querySelector('.popular-rank'));
      }
    }
    if(clock?.playState==='running')previewFrame=requestAnimationFrame(_syncPreview);
  }
  function setControl(mode){
    const icon=mode==='pause'?'M9 6v12M15 6v12':mode==='play'?'m9 5 10 7-10 7Z':'M5 8a8 8 0 1 1-1 7M5 3v5h5';
    toggle.innerHTML=`<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${icon}" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    toggle.setAttribute('aria-label',`${mode==='pause'?'Pause':mode==='play'?'Play':'Restart'} the video-ranking animation`);root.dataset.complete=String(mode==='restart');
  }
  function animate(el,frames,options){const a=el.animate(frames,{fill:'both',...options});a.pause();animations.push(a);return a;}
  function pause(){animations.forEach(a=>{if(a.playState==='running')a.pause();});_clearPreview();setControl((clock?.currentTime??0)>=HERO_TIMELINE.duration?'restart':'play');}
  function play(){
    if(media.matches||userPaused||!inView||document.hidden)return;
    if((clock?.currentTime??0)>=HERO_TIMELINE.duration){setControl('restart');return;}
    animations.forEach(a=>{if((a.currentTime??0)<a.effect.getComputedTiming().endTime)a.play();});cancelAnimationFrame(previewFrame);_syncPreview();setControl('pause');
  }
  function setup(){
    animations.forEach(a=>a.cancel());animations=[];_clearPreview();root.dataset.motion=media.matches?'reduced':'full';
    if(media.matches){clock=null;cards.forEach(card=>{card.inert=false;});root.dataset.complete='true';return;}
    clock=animate(plot,[{opacity:1},{opacity:1}],{duration:HERO_TIMELINE.duration});clock.onfinish=()=>{_clearPreview();setControl('restart');};
    const t=HERO_TIMELINE,done=CURSOR_STEPS.at(-1).dropEnd;
    const fade=(el,start,end,show=true)=>animate(el,show?[{opacity:0},{opacity:1}]:[{opacity:1},{opacity:0}],{delay:start,duration:end-start,easing:easeOut});
    const search=root.querySelector('.hero-search'),folder=root.querySelector('.resource-folder');
    animate(search,[{opacity:0,offset:0},{opacity:1,offset:350/t.duration},{opacity:1,offset:(t.results-350)/t.duration},{opacity:0,offset:t.results/t.duration},{opacity:0,offset:1}],{duration:t.duration});
    const letters=[...root.querySelectorAll('.search-letter')],widths=letters.map(letter=>letter.getBoundingClientRect().width);let remaining=widths.reduce((sum,width)=>sum+width,0);
    const caretFrames=[{transform:`translateX(${-remaining}px)`,offset:0}];
    letters.forEach((letter,index)=>{
      const time=t.typing+index*80;animate(letter,[{opacity:0},{opacity:1}],{delay:time,duration:1});
      caretFrames.push({transform:`translateX(${-remaining}px)`,offset:time/t.duration});remaining-=widths[index];caretFrames.push({transform:`translateX(${-remaining}px)`,offset:(time+1)/t.duration});
    });
    caretFrames.push({transform:'translateX(0px)',offset:1});animate(root.querySelector('.search-caret'),caretFrames,{duration:t.duration});
    animate(root.querySelector('.search-caret'),[{opacity:0},{opacity:1,offset:.1},{opacity:1,offset:.55},{opacity:0,offset:.65},{opacity:0}],{delay:t.typing-200,duration:700,iterations:4});
    animate(root.querySelector('.hero-search-submit'),[{transform:'scale(1)'},{transform:'scale(.9)',offset:.45},{transform:'scale(1)'}],{delay:t.submit-100,duration:300,easing:easeOut});
    animate(folder,[{opacity:0,offset:0},{opacity:0,offset:(t.collect-700)/t.duration},{opacity:1,offset:(t.collect-200)/t.duration},{opacity:1,offset:done/t.duration},{opacity:0,offset:(done+600)/t.duration},{opacity:0,offset:1}],{duration:t.duration});
    RESOURCE_MEDIA.forEach(item=>{
      const card=root.querySelector(`[data-resource="${item.id}"]`),step=CURSOR_STEPS.find(s=>s.id===item.id),finalOpacity=selected.has(item.id)?1:.22;
      const appear=t.results+(item.popularity-1)*28,collect=t.collect+(item.popularity-1)*t.collectionStagger,stored=collect+t.collectionDuration;
      animate(card,[{transform:flatPose(item.popularity-1)+' translateY(8px) scale(.92)',offset:0},{transform:flatPose(item.popularity-1)+' translateY(8px) scale(.92)',offset:appear/t.duration,easing:easeOut},{transform:flatPose(item.popularity-1),offset:(appear+300)/t.duration},{transform:flatPose(item.popularity-1),offset:collect/t.duration,easing:easeMove},{transform:folderPose,offset:stored/t.duration},{transform:folderPose,offset:step.pickupStart/t.duration,easing:easeMove},{transform:reviewPose,offset:step.inspectStart/t.duration},{transform:reviewPose,offset:step.dragStart/t.duration,easing:easeMove},{transform:rankedPose(item,selected.has(item.id)),offset:step.dropEnd/t.duration},{transform:rankedPose(item,selected.has(item.id)),offset:1}],{duration:t.duration});
      animate(card,[{opacity:0,offset:0},{opacity:0,offset:appear/t.duration},{opacity:1,offset:(appear+220)/t.duration},{opacity:1,offset:(stored-120)/t.duration},{opacity:0,offset:stored/t.duration},{opacity:0,offset:step.pickupStart/t.duration},{opacity:1,offset:(step.pickupStart+200)/t.duration},{opacity:1,offset:(step.dropEnd-100)/t.duration},{opacity:finalOpacity,offset:(step.dropEnd+180)/t.duration},{opacity:finalOpacity,offset:1}],{duration:t.duration});
      const baseZ=selected.has(item.id)?40:Math.round(item.efficiency*20);
      animate(card,[{zIndex:baseZ,offset:0},{zIndex:baseZ,offset:step.start/t.duration},{zIndex:70,offset:step.pickupStart/t.duration},{zIndex:70,offset:step.dropEnd/t.duration},{zIndex:baseZ,offset:(step.dropEnd+180)/t.duration},{zIndex:baseZ,offset:1}],{duration:t.duration});
      animate(card.querySelector('.review-outline'),[{opacity:0},{opacity:1,offset:.05},{opacity:1,offset:.94},{opacity:0}],{delay:step.inspectStart,duration:step.dragStart-step.inspectStart+t.drag,easing:easeOut});
      if(selected.has(item.id))for(const el of card.querySelectorAll('.resource-selection'))fade(el,step.dropEnd-80,step.dropEnd+260);
      fade(card.querySelector('.popular-rank'),collect,collect+180,false);fade(card.querySelector('.quality-rank'),step.dropEnd-100,step.dropEnd+240);
    });
    const agent=root.querySelector('.sorting-agent'),bubble=root.querySelector('.sorting-bubble'),pointer=(p,x=20,y=8)=>`translate3d(${p.x+x}px,${p.y+y}px,0px)`;
    const rest=pointer(FOLDER_POINT),review=pointer(REVIEW_POINT,75,35);
    const cursorFrames=[{transform:'translate3d(220px,285px,0px)',offset:0},{transform:'translate3d(355px,240px,0px)',offset:500/t.duration},{transform:'translate3d(355px,240px,0px)',offset:2700/t.duration,easing:easeMove},{transform:'translate3d(554px,238px,0px)',offset:3100/t.duration},{transform:'translate3d(554px,238px,0px)',offset:5600/t.duration,easing:easeMove},{transform:pointer(flatPoint(0)),offset:6200/t.duration},{transform:pointer(flatPoint(0)),offset:t.collect/t.duration,easing:easeMove},{transform:rest,offset:(t.collect+t.collectionDuration)/t.duration}];
    const verdictFrames={check:[{opacity:0,transform:"scale(.8)",offset:0}],x:[{opacity:0,transform:"scale(.8)",offset:0}]},bubbleFrames=[{opacity:0,offset:0}],criteriaFrames=[[],[],[]],barFrames=[[],[],[]];let previous=rest;
    for(const step of CURSOR_STEPS){
      const item=RESOURCE_MEDIA.find(r=>r.id===step.id),target=pointer(projectResource(item));
      cursorFrames.push({transform:previous,offset:step.start/t.duration,easing:easeMove},{transform:rest,offset:step.pickupStart/t.duration,easing:easeMove},{transform:review,offset:step.inspectStart/t.duration},{transform:review,offset:step.dragStart/t.duration,easing:easeMove},{transform:target,offset:step.dropEnd/t.duration});previous=target;
      bubbleFrames.push({opacity:0,offset:step.inspectStart/t.duration},{opacity:1,offset:(step.inspectStart+120)/t.duration},{opacity:1,offset:(step.dropEnd-180)/t.duration},{opacity:0,offset:step.dropEnd/t.duration});
      verdictFrames[step.worthWatching?'check':'x'].push({opacity:0,transform:'scale(.8)',offset:step.verdictTime/t.duration,easing:easeOut},{opacity:1,transform:'scale(1)',offset:(step.verdictTime+200)/t.duration},{opacity:1,transform:'scale(1)',offset:(step.dropEnd-180)/t.duration},{opacity:0,transform:'scale(1)',offset:step.dropEnd/t.duration});
      [item.engagement,item.learning,item.efficiency].forEach((value,i)=>{
        const start=step.inspectStart+i*t.rating,end=start+t.rating,visibleEnd=i===2?step.dropEnd:end;
        criteriaFrames[i].push({opacity:0,offset:start/t.duration},{opacity:1,offset:(start+120)/t.duration},{opacity:1,offset:(visibleEnd-150)/t.duration},{opacity:0,offset:visibleEnd/t.duration});
        barFrames[i].push({transform:'scaleX(0)',offset:start/t.duration,easing:easeOut},{transform:`scaleX(${.2+.8*value})`,offset:(start+750)/t.duration},{transform:`scaleX(${.2+.8*value})`,offset:end/t.duration});
      });
    }
    cursorFrames.push({transform:previous,offset:1});bubbleFrames.push({opacity:0,offset:1});
    animate(agent,cursorFrames,{duration:t.duration});animate(agent,[{opacity:0,offset:0},{opacity:1,offset:400/t.duration},{opacity:1,offset:done/t.duration},{opacity:0,offset:(done+500)/t.duration},{opacity:0,offset:1}],{duration:t.duration});
    animate(bubble,bubbleFrames,{duration:t.duration});
    for(const kind of ["check","x"])animate(root.querySelector(`.brain-verdict[data-verdict="${kind}"]`),[...verdictFrames[kind],{opacity:0,transform:"scale(1)",offset:1}],{duration:t.duration});
    root.querySelectorAll('.agent-criterion').forEach((el,i)=>{animate(el,[{opacity:0,offset:0},...criteriaFrames[i],{opacity:0,offset:1}],{duration:t.duration});animate(el.querySelector('i'),barFrames[i],{duration:t.duration});});
    fade(root.querySelector('.ranking-grid'),t.review,t.review+1200);
    animate(root.querySelector('.ranking-popularity'),[{opacity:1,offset:0},{opacity:1,offset:(t.collect-500)/t.duration},{opacity:0,offset:t.collect/t.duration},{opacity:0,offset:1}],{duration:t.duration});
    fade(root.querySelector('.ranking-quality'),done+200,done+900);
    play();
  }
  toggle.addEventListener('click',()=>{if((clock?.currentTime??0)>=HERO_TIMELINE.duration){userPaused=false;animations.forEach(a=>{a.currentTime=0;});play();return;}userPaused=!userPaused;if(userPaused)pause();else play();});
  new IntersectionObserver(([entry])=>{inView=entry.isIntersecting;if(inView)play();else pause();},{threshold:.15}).observe(root);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();else play();});media.addEventListener('change',()=>{userPaused=false;setup();});setup();
}
