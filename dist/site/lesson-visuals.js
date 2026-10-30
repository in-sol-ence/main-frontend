export function workedDiagram(kind,step){
  const draw=(part)=>part===step?' class="lesson-draw" pathLength="1"':'';
  const path=(d,color,part)=>`<path d="${d}" fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round"${draw(part)}/>`;
  const text=(x,y,label)=>`<text x="${x}" y="${y}">${label}</text>`;
  let marks='';
  if(kind==='addition'){
    marks=path('M50 145 146 81','#7c63ad',0)+text(95,124,'a = (3, 2)');
    if(step>=1)marks+=path('M146 81 114 49','#70a1a6',1)+text(151,61,'b = (−1, 1)');
    if(step>=2)marks+=path('M50 145 114 49','#b38b4f',2)+text(65,50,'a + b = (2, 3)');
  }else if(kind==='extension'){
    marks=path('M50 145H146','#7c63ad',0)+text(84,165,'4 east');
    if(step>=1)marks+=path('M146 145V73H122','#70a1a6',1)+text(156,112,'3 north')+text(124,59,'1 west');
    if(step>=2)marks+=path('M50 145 122 73','#b38b4f',2)+text(30,72,'(3, 3)');
  }else{
    const magnitude=kind==='magnitude',endX=146,endY=magnitude?17:81;
    marks=path(`M50 145H${endX}`,'#b38b4f',0)+text(91,165,'3');
    if(step>=1)marks+=path(`M${endX} 145V${endY}`,'#70a1a6',1)+text(endX+13,(145+endY)/2,magnitude?'4':'2');
    if(step>=2)marks+=path(`M50 145 ${endX} ${endY}`,'#7c63ad',2)+text(magnitude?55:58,magnitude?64:92,magnitude?'length = 5':'(3, 2)');
  }
  return `<svg viewBox="0 0 300 180" role="img" aria-label="${kind==='magnitude'?'A right triangle with sides 3 and 4 and diagonal 5.':kind==='addition'?'Place vector (−1, 1) at the tip of (3, 2); the resulting vector is (2, 3).':kind==='extension'?'A journey 4 east, 3 north, 1 west ends at (3, 3).':'Three units right and two up form vector (3, 2).'}"><defs><pattern id="worked-grid" width="32" height="32" patternUnits="userSpaceOnUse" x="50" y="17"><path d="M32 0H0v32" fill="none" stroke="#e4e0d9" stroke-width=".7"/></pattern></defs><rect x="18" y="17" width="264" height="128" fill="url(#worked-grid)"/><path d="M18 145H282M50 163V8" fill="none" stroke="#bfb6ad"/><g font-family="Inter,Arial,sans-serif" font-size="12" fill="#675b52">${marks}</g></svg>`;
}

export function bloomWorkedDiagram(spread,step){
  if(!spread&&step===2)return `<svg viewBox="0 0 340 180" role="img" aria-label="The finding describes achievement, not learning speed."><g font-family="Inter,Arial,sans-serif" font-size="14" transform="translate(0 23)"><text x="25" y="37" fill="#65554a">Achievement</text><path d="M25 60H140" stroke="#9c8abf" stroke-width="13" stroke-linecap="round"/><path d="M25 85H285" stroke="#76a2a6" stroke-width="13" stroke-linecap="round" class="lesson-draw" pathLength="1"/></g></svg>`;
  const second=spread?'M35 140C76 140 75 20 108 20S140 140 181 140':'M165 140C195 140 196 45 245 45S295 140 325 140';
  const gap=!spread&&step===1?'<path d="M108 26H245M108 21V31M176 21V31M245 21V31" fill="none" stroke="#76a2a6" stroke-width="2" class="lesson-draw" pathLength="1"/><text x="140" y="17">two units of spread</text>':'';
  return `<svg viewBox="0 0 350 180" role="img" aria-label="${spread?'Two distributions share a center but have different spreads.':'Illustrative achievement distributions; the gap is two reference standard deviations.'}"><path d="M20 140H330" stroke="#bfb6ad"/><path d="M25 140C55 140 56 45 108 45S160 140 195 140" fill="#d7cfe533" stroke="#ab9cbe" stroke-width="2"/><path d="${second}" fill="#a5c9cb33" stroke="#76a2a6" stroke-width="2" class="lesson-draw" pathLength="1"/><g fill="#675b52" font-family="Inter,Arial,sans-serif" font-size="11">${gap}<text x="55" y="163">${spread?'Same average':'Conventional'}</text><text x="220" y="163">${spread?'Different spread':'Tutoring'}</text></g></svg>`;
}
