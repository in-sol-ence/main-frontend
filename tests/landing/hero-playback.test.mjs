import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parseHTML} from 'linkedom';
import {initHeroAnimation,RESOURCE_MEDIA,CURSOR_STEPS} from '../../dist/site/hero-animation.js';

test('review playback follows the mapped source and stops for pause and reduced motion',t=>{
  const {document,window}=parseHTML('<div id="hero"></div>'),root=document.querySelector('#hero');
  const originals=new Map(),frames=new Map(),animations=[];let frameId=0,onMotionChange;
  const motion={matches:false,addEventListener:(_name,callback)=>{onMotionChange=callback;}};
  const globals={document,matchMedia:()=>motion,
    ResizeObserver:class{observe(){}},IntersectionObserver:class{observe(){}},
    requestAnimationFrame:callback=>{frames.set(++frameId,callback);return frameId;},
    cancelAnimationFrame:id=>frames.delete(id),
  };
  for(const [name,value] of Object.entries(globals)){originals.set(name,Object.getOwnPropertyDescriptor(globalThis,name));Object.defineProperty(globalThis,name,{value,configurable:true,writable:true});}
  t.after(()=>{for(const [name,descriptor] of originals){if(descriptor)Object.defineProperty(globalThis,name,descriptor);else delete globalThis[name];}});
  Object.defineProperty(root,'clientWidth',{value:675});
  window.Element.prototype.getBoundingClientRect=()=>({width:10});
  window.Element.prototype.animate=function(_keyframes,options){
    const animation={currentTime:0,playState:'running',
      effect:{getComputedTiming:()=>({endTime:(options.delay??0)+options.duration*(options.iterations??1)})},
      play(){this.playState='running';},pause(){this.playState='paused';},cancel(){this.playState='idle';},
    };animations.push(animation);return animation;
  };
  const tick=()=>{const [id,callback]=frames.entries().next().value;frames.delete(id);callback();};
  initHeroAnimation(root);
  const clock=animations[0],videoSteps=CURSOR_STEPS.filter(s=>RESOURCE_MEDIA[s.id].kind==='video');
  assert.equal(root.querySelectorAll('iframe').length,0,'Initial thumbnails do not load 18 players.');
  for(const step of videoSteps.slice(0,2)){
    clock.currentTime=step.inspectStart+1;tick();
    const item=RESOURCE_MEDIA[step.id],player=root.querySelector('iframe');
    assert.equal(root.querySelectorAll('iframe').length,1,'Only the reviewed video plays.');
    assert.equal(player.parentElement.getAttribute('href'),item.sourceUrl);
    assert.ok(player.getAttribute('src').startsWith(`https://www.youtube-nocookie.com/embed/${item.youtubeId}?`));
    assert.equal(player.getAttribute('title'),item.title);
  }
  root.querySelector('.hero-toggle').click();
  assert.equal(root.querySelector('iframe'),null);assert.equal(frames.size,0);
  root.querySelector('.hero-toggle').click();
  assert.equal(root.querySelectorAll('iframe').length,1);
  const textStep=CURSOR_STEPS.find(s=>RESOURCE_MEDIA[s.id].kind==='text');
  clock.currentTime=textStep.inspectStart+1;tick();
  assert.equal(root.querySelector('iframe'),null,'Document review never plays a placeholder video.');
  motion.matches=true;onMotionChange();
  assert.equal(root.dataset.motion,'reduced');assert.equal(frames.size,0);
  assert.ok([...root.querySelectorAll('.mini-resource')].every(card=>!card.inert),'Reduced motion keeps every source link accessible.');
});
