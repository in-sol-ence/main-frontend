const GROUPS = {
  algebra1: {center:[-290,-30,50]},
  algebra2: {center:[-80,-125,-30]},
  geometry: {center:[-135,145,-100]},
  calculus: {center:[245,-30,35]},
  statistics: {center:[110,150,100]}
};
const CLUSTERS = {
  algebra1: ['Algebra 1','Linear equations','Systems of equations','Inequalities','Coordinates','Direction','Ratios'],
  algebra2: ['Algebra 2','Functions','Quadratics','Polynomials','Exponents','Logarithms','Precalculus'],
  geometry: ['Geometry','Triangles','Pythagorean theorem','Angles','Similarity','Circles','Trigonometry'],
  calculus: ['Calculus','Limits','Derivatives','Integrals','Vector calculus','Gradients','Partial derivatives'],
  statistics: ['Statistics','Probability','Distributions','Mean','Spread','Standard deviation','Effect sizes']
};
// Illustrative proficiency for the example map, not a visitor assessment.
const EXAMPLE_PROFICIENCY = {
  algebra1:[.92,.90,.80,.78,.88,.65,.85],
  algebra2:[.64,.74,.52,.58,.84,.38,.42],
  geometry:[.80,.90,.72,.83,.68,.55,.48],
  calculus:[.18,.40,.23,.12,.08,.05,.03],
  statistics:[.55,.62,.32,.78,.70,.45,.22]
};
export const PROFICIENCY_LEVELS = [
  {id:'starting',label:'Starting',min:0,color:'#b3a7c3'},
  {id:'building',label:'Building',min:.4,color:'#76a2a6'},
  {id:'strong',label:'Strong',min:.75,color:'#8060a6'}
];
export function proficiencyStyle(value){
  const score=Math.max(0,Math.min(1,value));
  const colors=score<.5?['#c5bfd1','#76a2a6']:['#76a2a6','#8060a6'],blend=score<.5?score*2:(score-.5)*2;
  const color='#'+[1,3,5].map(i=>Math.round(parseInt(colors[0].slice(i,i+2),16)*(1-blend)+parseInt(colors[1].slice(i,i+2),16)*blend).toString(16).padStart(2,'0')).join('');
  return {...PROFICIENCY_LEVELS.findLast(level=>score>=level.min),color,radius:4+8*score,score:Math.round(score*100)};
}
export const MIND_MAP_ADDITION={duration:3600,arrival:1200,linkStart:1350,linkStagger:350,linkDuration:650};
export function additionProgress(elapsed,index=0){
  const clamp=n=>Math.max(0,Math.min(1,n));
  return {arrival:clamp(elapsed/MIND_MAP_ADDITION.arrival),link:clamp((elapsed-MIND_MAP_ADDITION.linkStart-index*MIND_MAP_ADDITION.linkStagger)/MIND_MAP_ADDITION.linkDuration),settle:clamp((elapsed-2800)/800)};
}
export const proficiencyScaleMarkup='<div class="mind-proficiency-scale" aria-label="Proficiency scale from 0 to 100"><span>100</span><i></i><span>0</span></div>';
const OFFSETS = [[0,0,0],[-85,-35,70],[-45,65,-65],[70,-55,45],[85,50,-45],[20,95,65],[-45,-95,-45]];
const slug = label => label.toLowerCase().replaceAll(' ','-');
export const BASE_TOPICS = Object.entries(CLUSTERS).flatMap(([group,labels]) => labels.map((label,index) => ({
  id:slug(label),label,group,position:GROUPS[group].center.map((v,i)=>v+OFFSETS[index][i]),hub:index===0||label==='Precalculus',proficiency:EXAMPLE_PROFICIENCY[group][index]
})));
export const BASE_LINKS = [
  ['algebra-1','linear-equations'],['linear-equations','systems-of-equations'],['linear-equations','inequalities'],
  ['algebra-1','coordinates'],['coordinates','direction'],['algebra-1','ratios'],['algebra-1','algebra-2'],['algebra-1','geometry'],
  ['algebra-2','functions'],['functions','quadratics'],['quadratics','polynomials'],['algebra-2','exponents'],
  ['exponents','logarithms'],['algebra-2','precalculus'],['functions','precalculus'],
  ['geometry','triangles'],['triangles','pythagorean-theorem'],['geometry','angles'],['triangles','similarity'],
  ['geometry','circles'],['triangles','trigonometry'],['trigonometry','precalculus'],
  ['precalculus','calculus'],['calculus','limits'],['limits','derivatives'],['derivatives','integrals'],
  ['calculus','vector-calculus'],['vector-calculus','gradients'],['gradients','partial-derivatives'],
  ['functions','limits'],['coordinates','vector-calculus'],['polynomials','derivatives'],
  ['statistics','probability'],['probability','distributions'],['statistics','mean'],['statistics','spread'],
  ['spread','standard-deviation'],['standard-deviation','effect-sizes'],['ratios','probability'],['functions','distributions']
];
export const LESSON_TOPICS = {
  bloom:{id:'bloom-two-sigma',label:'Bloom’s two sigma problem',group:'statistics',position:[335,-140,150],proficiency:.45,links:['standard-deviation','effect-sizes','distributions']},
  components:{id:'vector-components',label:'Vector components',group:'algebra1',position:[-305,-150,125],proficiency:.45,links:['coordinates','direction','algebra-1']},
  addition:{id:'adding-vectors',label:'Adding vectors',group:'algebra1',position:[-355,75,145],proficiency:.45,links:['coordinates','direction','linear-equations']},
  magnitude:{id:'vector-magnitude',label:'Vector magnitude',group:'geometry',position:[-300,210,50],proficiency:.45,links:['geometry','trigonometry','pythagorean-theorem']},
  extension:{id:'displacement',label:'Vector displacement',group:'calculus',position:[275,75,160],proficiency:.45,links:['vector-calculus','direction','coordinates']}
};

export function createMindMapState(){
  const added = new Map();
  return {
    get topics(){return [...BASE_TOPICS,...added.values()];},
    get links(){return [...BASE_LINKS,...[...added.values()].flatMap(topic=>topic.links.map(id=>[id,topic.id]))];},
    add(key,{practiced=false}={}){
      const source=LESSON_TOPICS[key];
      if(!source) return null;
      const isNew=!added.has(source.id),topic=added.get(source.id)||{...source};
      const previousProficiency=topic.proficiency;
      if(practiced)topic.proficiency=Math.max(topic.proficiency,.65);
      added.set(topic.id,topic);
      return {topic,isNew,isStrengthened:!isNew&&topic.proficiency>previousProficiency,previousProficiency};
    }
  };
}

export function projectTopic(position,yaw,pitch,width=1100,height=560){
  const [x,y,z]=position;
  const rx=x*Math.cos(yaw)+z*Math.sin(yaw), rz=z*Math.cos(yaw)-x*Math.sin(yaw);
  const ry=y*Math.cos(pitch)-rz*Math.sin(pitch), depth=rz*Math.cos(pitch)+y*Math.sin(pitch);
  const perspective=850/(850-depth), fit=width/1100;
  return {x:width/2+rx*perspective*fit,y:height/2+ry*perspective*fit*.87,z:depth,scale:perspective};
}
export function zoomCamera(camera,factor,anchor,width,height){
  const zoom=Math.max(.65,Math.min(2.5,camera.zoom*factor)),ratio=zoom/camera.zoom;
  return {zoom,x:anchor.x-width/2-(anchor.x-width/2-camera.x)*ratio,y:anchor.y-height/2-(anchor.y-height/2-camera.y)*ratio};
}

const NS='http://www.w3.org/2000/svg';
let instanceId=0;
function svg(tag,attributes={}){
  const element=document.createElementNS(NS,tag);
  Object.entries(attributes).forEach(([key,value])=>element.setAttribute(key,String(value)));
  return element;
}
function entranceEase(progress){
  // Match the interface's strong ease-out: cubic-bezier(.23, 1, .32, 1).
  let low=0,high=1;
  for(let i=0;i<14;i++){
    const t=(low+high)/2,x=3*.23*(1-t)**2*t+3*.32*(1-t)*t*t+t**3;
    if(x<progress)low=t;else high=t;
  }
  return 1-(1-(low+high)/2)**3;
}

export function initMindMap(root,model,{compact=false,selected='algebra-2'}={}){
  const scene=root.querySelector('[data-map-scene]');
  if(!scene.parentElement.querySelector('.mind-proficiency-scale'))scene.parentElement.insertAdjacentHTML('beforeend',proficiencyScaleMarkup);
  const width=compact?650:1100,height=compact?380:560;
  scene.setAttribute('viewBox',`0 0 ${width} ${height}`);
  let yaw=-.24,pitch=.17,active=selected,drag=null,moved=false,frame=0;
  let camera={zoom:1,x:0,y:0};
  let entrance=null,visible=false;
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const id=++instanceId,defs=svg('defs'),edgeLayer=svg('g'),nodeLayer=svg('g');
  scene.replaceChildren(defs,edgeLayer,nodeLayer);
  const nodes=new Map(),edges=new Map();

  function sync(){
    for(const topic of model.topics){
      if(nodes.has(topic.id))continue;
      const style=proficiencyStyle(topic.proficiency);
      const gradient=svg('radialGradient',{id:`mind-sphere-${id}-${topic.id}`,cx:'30%',cy:'25%',r:'75%'});
      gradient.append(svg('stop',{offset:'0%','stop-color':'#fdfbfd'}),svg('stop',{offset:'45%','stop-color':style.color}),svg('stop',{offset:'100%','stop-color':style.color}));defs.append(gradient);
      const group=svg('g',{'data-topic':topic.id,'data-proficiency':style.id,class:'mind-topic'});
      const title=svg('title');title.textContent=`${topic.label} · ${style.score}/100`;
      const halo=svg('circle',{r:style.radius+6,class:'mind-topic-ring'}),dot=svg('circle',{r:style.radius,fill:`url(#mind-sphere-${id}-${topic.id})`,class:'mind-topic-dot'});
      const label=svg('text',{x:12,y:4,class:'mind-topic-label'});label.textContent=topic.label;
      const status=svg('text',{x:12,y:23,class:'mind-topic-status'});status.textContent=`${style.score}/100`;
      group.append(title,halo,dot,label,status);nodeLayer.append(group);nodes.set(topic.id,{group,label,status,dot,halo,gradient,title,topic});
    }
    for(const [from,to] of model.links){
      const id=`${from}:${to}`;
      if(edges.has(id))continue;
      const line=svg('line',{class:'mind-link','data-from':from,'data-to':to});edgeLayer.append(line);edges.set(id,{line,from,to});
    }
  }
  function updateDetail(){
    const topic=model.topics.find(t=>t.id===active);
    const connected=model.links.filter(link=>link.includes(active)).map(link=>model.topics.find(t=>t.id===link.find(id=>id!==active)).label);
    scene.setAttribute('aria-label',`Three-dimensional mathematics mind map. Selected: ${topic.label}. Example proficiency: ${proficiencyStyle(topic.proficiency).score} out of 100. Connected to ${connected.join(', ')}. Drag or use arrow keys to turn, scroll or use plus and minus to zoom. Press Enter to explore the next topic, or Home to reset the view.`);
  }
  function draw(now=performance.now()){
    frame=0;
    const elapsed=entrance?now-entrance.start:MIND_MAP_ADDITION.duration;
    const progress=Math.min(1,elapsed/MIND_MAP_ADDITION.duration),arrival=entranceEase(additionProgress(elapsed).arrival);
    if(entrance){yaw=-.24-(1-arrival)*.25;pitch=.17+(1-arrival)*.09;}
    const positions=new Map(model.topics.map(topic=>[topic.id,projectTopic(topic.position,yaw,pitch,width,height)]));
    if(entrance?.isNew){const p=positions.get(entrance.id);p.x=width*.5+(p.x-width*.5)*arrival;p.y=height*.28+(p.y-height*.28)*arrival;}
    positions.forEach(p=>{p.x=width/2+(p.x-width/2)*camera.zoom+camera.x;p.y=height/2+(p.y-height/2)*camera.zoom+camera.y;});
    scene.dataset.zoom=camera.zoom.toFixed(3);
    const neighbors=new Set(model.links.filter(link=>link.includes(active)).flat());
    for(const {line,from,to} of edges.values()){
      const a=positions.get(from),b=positions.get(to),isActive=from===active||to===active;
      const adding=entrance&&(from===entrance.id||to===entrance.id);
      const linkIndex=adding?model.topics.find(t=>t.id===entrance.id).links.indexOf(from):0;
      const reveal=adding&&entrance.isNew?entranceEase(additionProgress(elapsed,linkIndex).link):1;
      Object.entries({x1:a.x,y1:a.y,x2:a.x+(b.x-a.x)*reveal,y2:a.y+(b.y-a.y)*reveal}).forEach(([key,value])=>line.setAttribute(key,value));
      line.style.stroke=isActive?proficiencyStyle(model.topics.find(t=>t.id===active).proficiency).color:'#b7b0c1';
      line.style.opacity=(isActive?.8:.18+((a.scale+b.scale)/2)*.16)*(adding?reveal:1);
      line.style.strokeWidth=isActive?1.4:.8;
    }
    for(const {group,label,status,dot,halo,gradient,title,topic} of [...nodes.values()].sort((a,b)=>positions.get(a.topic.id).z-positions.get(b.topic.id).z)){
      const p=positions.get(topic.id),isActive=topic.id===active,isAdded=entrance?.id===topic.id;
      const scale=Math.max(.65,Math.min(1.3,p.scale))*camera.zoom*(isAdded&&entrance.isNew?1.55-.55*arrival:1);
      group.setAttribute('transform',`translate(${p.x} ${p.y}) scale(${scale})`);
      group.style.opacity=isAdded?Math.min(1,elapsed/250):1;
      const score=isAdded&&!entrance.isNew?entrance.previousProficiency+(topic.proficiency-entrance.previousProficiency)*arrival:topic.proficiency;
      const style=proficiencyStyle(score);
      dot.setAttribute('r',style.radius);halo.setAttribute('r',style.radius+6+(isAdded?Math.sin(additionProgress(elapsed).settle*Math.PI)*6:0));
      [...gradient.children].slice(1).forEach(stop=>stop.setAttribute('stop-color',style.color));
      group.dataset.proficiency=style.id;status.textContent=`${style.score}/100`;title.textContent=`${topic.label} · ${style.score}/100`;
      dot.style.opacity=isActive?1:Math.max(.45,Math.min(1,.75+p.z/1000));
      group.classList.toggle('is-selected',isActive);
      const overview=root.hasAttribute('data-mind-map'),activeIsHub=model.topics.find(t=>t.id===active).hub;
      label.style.display=(isActive||(!activeIsHub&&neighbors.has(topic.id))||((!compact||overview)&&topic.hub))?'':'none';
      label.style.opacity=isAdded&&entrance.isNew?Math.max(0,Math.min(1,(elapsed-1000)/400)):1;
      const fontSize=isActive?compact?22:17:compact?15:topic.hub?15:12;
      const anchorEnd=p.x+topic.label.length*fontSize*.58*p.scale*camera.zoom>width-24;
      label.setAttribute('font-size',fontSize);
      label.setAttribute('text-anchor',anchorEnd?'end':'start');label.setAttribute('x',anchorEnd?-14:14);
      status.style.display=isActive?'':'none';
      status.style.opacity=label.style.opacity;
      status.setAttribute('font-size',compact?14:12);status.setAttribute('y',fontSize+5);
      status.setAttribute('text-anchor',anchorEnd?'end':'start');status.setAttribute('x',anchorEnd?-14:14);
      nodeLayer.append(group);
    }
    if(entrance&&progress<1&&visible&&!document.hidden)frame=requestAnimationFrame(draw);
    else if(entrance&&progress===1)entrance=null;
  }
  function render(){if(!frame)frame=requestAnimationFrame(draw);}
  function choose(id){active=id;updateDetail();render();}
  function add(result,animate=true){
    if(!result)return;
    active=result.topic.id;yaw=-.24;pitch=.17;camera={zoom:1,x:0,y:0};sync();updateDetail();
    entrance=animate&&(result.isNew||result.isStrengthened)&&!reduce.matches?{id:active,start:performance.now(),isNew:result.isNew,previousProficiency:result.previousProficiency}:null;
    const title=root.querySelector('[data-map-update-title]');
    if(title)title.textContent=`${result.topic.label}${result.isNew?' joined your map.':result.isStrengthened?' is getting stronger.':' is already connected.'}`;
    root.dataset.hasAddition='true';render();
  }
  scene.addEventListener('pointerdown',event=>{
    if(event.button!==0)return;
    entrance=null;
    drag={x:event.clientX,y:event.clientY,yaw,pitch,topic:event.target.closest('[data-topic]')?.dataset.topic};moved=false;scene.setPointerCapture(event.pointerId);
  });
  scene.addEventListener('pointermove',event=>{
    if(!drag)return;
    const dx=event.clientX-drag.x,dy=event.clientY-drag.y;
    if(Math.hypot(dx,dy)>4)moved=true;
    yaw=drag.yaw+dx*.006;pitch=Math.max(-.7,Math.min(.7,drag.pitch+dy*.004));render();
  });
  scene.addEventListener('pointerup',event=>{
    if(!drag)return;
    if(!moved&&drag.topic)choose(drag.topic);
    drag=null;
  });
  scene.addEventListener('pointercancel',()=>{drag=null;});
  scene.addEventListener('wheel',event=>{
    const point=new DOMPoint(event.clientX,event.clientY).matrixTransform(scene.getScreenCTM().inverse());
    const delta=event.deltaY*(event.deltaMode===1?16:event.deltaMode===2?height:1);
    const next=zoomCamera(camera,Math.exp(-Math.max(-300,Math.min(300,delta))*.002),point,width,height);
    if(next.zoom===camera.zoom)return;
    event.preventDefault();entrance=null;camera=next;render();
  },{passive:false});
  scene.addEventListener('keydown',event=>{
    entrance=null;
    if(['+','=','Add','-','Subtract','0'].includes(event.key)){
      event.preventDefault();
      camera=event.key==='0'?{zoom:1,x:0,y:0}:zoomCamera(camera,['-','Subtract'].includes(event.key)?1/1.2:1.2,{x:width/2,y:height/2},width,height);
      render();return;
    }
    if(event.key==='Enter'){
      event.preventDefault();
      const topics=model.topics,index=topics.findIndex(topic=>topic.id===active);
      choose(topics[(index+1)%topics.length].id);return;
    }
    if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home'].includes(event.key))return;
    event.preventDefault();
    if(event.key==='Home'){yaw=-.24;pitch=.17;camera={zoom:1,x:0,y:0};}
    else if(event.key==='ArrowLeft'||event.key==='ArrowRight')yaw+=event.key==='ArrowLeft'?-.15:.15;
    else pitch=Math.max(-.7,Math.min(.7,pitch+(event.key==='ArrowUp'?-.1:.1)));
    render();
  });
  const observer=new IntersectionObserver(entries=>{
    visible=entries[0].isIntersecting;
    if(visible&&entrance){entrance.start=performance.now();render();}
    else if(!visible&&frame){cancelAnimationFrame(frame);frame=0;}
  });observer.observe(root);
  const visibilityChange=()=>{if(document.hidden&&frame){cancelAnimationFrame(frame);frame=0;}else if(visible){if(entrance)entrance.start=performance.now();render();}};
  const motionChange=()=>{if(reduce.matches)entrance=null;render();};
  document.addEventListener('visibilitychange',visibilityChange);reduce.addEventListener('change',motionChange);
  sync();updateDetail();draw();
  return {add,destroy(){observer.disconnect();cancelAnimationFrame(frame);document.removeEventListener('visibilitychange',visibilityChange);reduce.removeEventListener('change',motionChange);}};
}
