// Scroll-driven route through an illustrative linear algebra course (#curriculum).
// Narration is rendered into the page by scripts/sync-copy.mjs from copy/landing.js.
// Three.js is vendored and only loaded when the section approaches the viewport.

// Illustrative content: the backend's first real catalog is vectors.
const MAIN = [
  { id:'scalars',  name:'Scalars',     pos:[ 0.0, 0.0,   0.0], est:.82 },
  { id:'vectors',  name:'Vectors',     pos:[ 3.4, 0.5,  -4.2], est:.55 },
  { id:'dot',      name:'Dot product', pos:[-0.8, 1.0,  -8.6], est:.22 },
  { id:'proj',     name:'Projections', pos:[ 3.0, 1.4, -13.0], est:.06 },
  { id:'matrices', name:'Matrices',    pos:[-1.4, 1.9, -17.4], est:.12 },
  { id:'linmaps',  name:'Linear maps', pos:[ 1.8, 2.6, -22.0], est:.0  },
];
const PRE = [
  { id:'arith',   name:'Arithmetic',           pos:[-4.2, -.2,   1.2], est:.96, to:'scalars'  },
  { id:'coords',  name:'Coordinates',          pos:[ 7.6,  .3,  -2.0], est:.88, to:'vectors'  },
  { id:'trig',    name:'Angles and cosine',    pos:[-5.6,  .8,  -6.4], est:.64, to:'dot'      },
  { id:'systems', name:'Systems of equations', pos:[-6.6, 1.4, -14.6], est:.58, to:'matrices' },
  { id:'funcs',   name:'Functions',            pos:[ 6.8, 2.0, -19.4], est:.74, to:'linmaps'  },
];
const CHIPS = {
  scalars: [['v','Scaling a quantity'],['q','Is −3 a scalar?']],
  vectors: [['v','Arrows and components'],['q','Add ⟨2,1⟩ + ⟨−1,3⟩']],
  dot:     [['v','Why the angle matters'],['q','Is u · v positive here?']],
  proj:    [['v','Shadows of vectors'],['q','Project ⟨3,4⟩ onto x']],
  matrices:[['v','Grids that move space'],['q','Multiply a 2×2 by ⟨1,0⟩']],
  linmaps: [['v','Where the basis goes'],['q','Is a shift linear?']],
};
// Scroll progress p in [0,1].
const T = { estA:.10, estB:.27, travA:.32, travB:.84 };
const REDUCED_P = 1;
const reachAt = MAIN.map((_, i) => T.travA + (T.travB - T.travA) * (i / (MAIN.length - 1)));
const _beatAt = p => p < .10 ? 0 : p < .30 ? 1 : p < .56 ? 2 : p < .87 ? 3 : 4;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;

function _boot(root){
  const reducedQuery = matchMedia('(prefers-reduced-motion: reduce)');
  const reduced = reducedQuery.matches;
  const webgl = 'WebGLRenderingContext' in window;
  // Decide the layout before first paint so the page never jumps when the scene loads.
  root.classList.add(reduced || !webgl ? 'is-static' : 'is-scroll');
  reducedQuery.addEventListener('change', () => location.reload());

  const beats = [...root.querySelectorAll('.journey-beat')];
  const stepsEl = root.querySelector('.journey-steps');
  stepsEl.innerHTML = MAIN.map(d => `<li><i aria-hidden="true"></i>${d.name}</li>`).join('');
  const stepLis = [...stepsEl.children];
  const meterFill = root.querySelector('.journey-fill');
  const meterVal = root.querySelector('.journey-meter strong');

  const progress = () => {
    if (reduced || !webgl) return REDUCED_P;
    const r = root.getBoundingClientRect(), span = root.offsetHeight - innerHeight;
    return span > 0 ? clamp(-r.top / span) : 0;
  };
  let target = progress(), lastBeat = -1;
  const _setBeat = p => {
    const b = reduced || !webgl ? -1 : _beatAt(p);
    if (b === lastBeat) return; lastBeat = b;
    beats.forEach((el, i) => {
      el.classList.toggle('is-on', b < 0 || i === b);
      el.classList.toggle('is-past', b >= 0 && i < b);
    });
  };
  _setBeat(target);
  addEventListener('scroll', () => { target = progress(); _setBeat(target); }, { passive:true });

  if (!webgl) return;
  let started = false;
  new IntersectionObserver((entries, io) => {
    if (started || !entries.some(e => e.isIntersecting)) return;
    started = true; io.disconnect();
    import('./vendor/three/three.module.min.js')
      .then(THREE => _scene(THREE, root, { reduced, stepLis, meterFill, meterVal, getTarget:() => target }))
      .catch(() => root.classList.add('is-failed'));
  }, { rootMargin:'300px 0px' }).observe(root);
}

function _scene(THREE, root, { reduced, stepLis, meterFill, meterVal, getTarget }){
  const canvas = root.querySelector('.journey-canvas');
  const labelsEl = root.querySelector('.journey-labels');
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias:true, alpha:true, powerPreference:'high-performance' }); }
  catch { root.classList.add('is-failed'); return; }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.setClearColor(0x000000, 0);
  // Custom shaders write their colour straight out (no sRGB encode), so their uniforms carry sRGB values as-is:
  // that keeps the route, rings and nodes the same orange as the page's CSS accent.
  const _shaderColor = hex => new THREE.Color(hex).convertLinearToSRGB();
  const C = { sunrise:new THREE.Color('#e2672f'), cream:new THREE.Color('#faf8f5'), rust:new THREE.Color('#c84d18') };
  const SC = { sunrise:_shaderColor('#e2672f'), rust:_shaderColor('#c84d18') };
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(C.cream, 14, 42);
  const camera = new THREE.PerspectiveCamera(38, 1, .1, 200);

  // Ground: topographic contours raised under each concept.
  const hills = [...MAIN, ...PRE].map(n => new THREE.Vector3(n.pos[0], n.pos[2], MAIN.includes(n) ? 1 : .6));
  const groundMat = new THREE.ShaderMaterial({
    transparent:true, depthWrite:false,
    uniforms:{ uHills:{value:hills}, uLine:{value:_shaderColor('#b3a99f')}, uLit:{value:0} },
    vertexShader:`varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader:`
      uniform vec3 uHills[${hills.length}]; uniform vec3 uLine; uniform float uLit; varying vec3 vW;
      void main(){
        float h=0.;
        for(int i=0;i<${hills.length};i++){ vec2 d=vW.xz-uHills[i].xy; h+=uHills[i].z*exp(-dot(d,d)/9.); }
        h += .12*sin(vW.x*.35+vW.z*.21)+.08*sin(vW.z*.5-vW.x*.17);
        float k=h*7.;
        float f=abs(fract(k)-.5); float w=fwidth(k);
        float line=1.-smoothstep(0.,w*1.3,f-.02);
        float major=1.-smoothstep(0.,w*1.6,abs(fract(k/4.)-.5)*4.-.04);
        float fade=1.-smoothstep(10.,26.,length(vW.xz-vec2(1.,-10.)));
        gl_FragColor=vec4(uLine,(line*.20+major*.14)*fade*(.55+.45*uLit));
      }`,
  });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(80, 80, 1, 1), groundMat);
  ground.rotation.x = -Math.PI / 2; ground.position.y = -1.6;
  scene.add(ground);

  const glow = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
    const r = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    r.addColorStop(0, 'rgba(255,241,232,1)'); r.addColorStop(.18, 'rgba(240,150,105,.55)');
    r.addColorStop(.45, 'rgba(226,103,47,.16)'); r.addColorStop(1, 'rgba(226,103,47,0)');
    g.fillStyle = r; g.fillRect(0, 0, 256, 256);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();

  const coreVS = `varying vec3 vN; varying vec3 vV; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }`;
  const coreFS = `uniform float uLit; uniform float uActive; uniform float uFade; uniform vec3 uDim; uniform vec3 uHot; uniform vec3 uRim; varying vec3 vN; varying vec3 vV;
    void main(){ float fr=pow(1.-max(dot(vN,vV),0.),2.2); float l=max(dot(vN,normalize(vec3(-.3,.8,.6))),0.);
      vec3 base=mix(uDim,uHot,uLit); vec3 core=mix(base, vec3(1.,.97,.93), (1.-fr)*(.25+.55*uLit)+uActive*.2);
      vec3 col=mix(core,uRim,fr*(.55+.3*uLit)); col+=l*.06; if(uFade<.01) discard; gl_FragColor=vec4(col,uFade); }`;
  const ringVS = `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`;
  const ringFS = `uniform float uFill; uniform float uShow; uniform vec3 uTrack; uniform vec3 uCol; varying vec2 vUv;
    void main(){ vec2 p=vUv*2.-1.; float r=length(p); float w=fwidth(r);
      float band=smoothstep(.80-w,.80+w,r)*(1.-smoothstep(.90-w,.90+w,r));
      float ang=fract(atan(p.x,p.y)/6.2831853);
      float wa=fwidth(ang)*1.5; float filled=1.-smoothstep(uFill-wa,uFill+wa,ang); if(uFill<=.001) filled=0.;
      vec3 c=mix(uTrack,uCol,filled); float a=band*mix(.38,1.,filled)*uShow;
      if(a<.003) discard; gl_FragColor=vec4(c,a); }`;

  const nodes = new Map();
  function _makeNode(def, isMain){
    const g = new THREE.Group(); g.position.set(...def.pos); scene.add(g);
    const size = isMain ? .42 : .26;
    const core = new THREE.Mesh(new THREE.SphereGeometry(size, 48, 32), new THREE.ShaderMaterial({
      transparent:true,
      uniforms:{ uLit:{value:0}, uActive:{value:0}, uFade:{value:1}, uDim:{value:_shaderColor('#ebe5de')}, uHot:{value:SC.sunrise.clone()}, uRim:{value:isMain ? SC.rust.clone() : _shaderColor('#a69c93')} },
      vertexShader:coreVS, fragmentShader:coreFS }));
    g.add(core);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map:glow, transparent:true, depthWrite:false, opacity:0, fog:true }));
    g.add(halo);
    const ringMat = new THREE.ShaderMaterial({ transparent:true, depthWrite:false, side:THREE.DoubleSide,
      uniforms:{ uFill:{value:0}, uShow:{value:0}, uTrack:{value:_shaderColor('#e3dcd4')}, uCol:{value:SC.sunrise.clone()} },
      vertexShader:ringVS, fragmentShader:ringFS });
    const ring = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), ringMat);
    ring.scale.setScalar(size * 3.6); g.add(ring);
    const stemMat = new THREE.LineBasicMaterial({ color:'#c4bab0', transparent:true, opacity:.35 });
    g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, -size, 0), new THREE.Vector3(0, -1.6 - def.pos[1], 0)]), stemMat));
    const footMat = new THREE.MeshBasicMaterial({ color:'#c4bab0', transparent:true, opacity:.35, depthWrite:false });
    const foot = new THREE.Mesh(new THREE.RingGeometry(size * .9, size * 1.05, 48), footMat);
    foot.rotation.x = -Math.PI / 2; foot.position.y = -1.6 - def.pos[1] + .01; g.add(foot);
    const lbl = document.createElement('div'); lbl.className = 'journey-label' + (isMain ? '' : ' is-pre');
    lbl.innerHTML = `<b>${def.name}</b><span></span>`; labelsEl.appendChild(lbl);
    const n = { def, isMain, g, core, halo, ring, ringMat, stemMat, footMat, lbl, pct:lbl.querySelector('span'), size,
      base:new THREE.Vector3(...def.pos), phase:Math.random() * 6.28, chips:[], fade:1, m:0, lit:0, w:0 };
    nodes.set(def.id, n); return n;
  }
  MAIN.forEach(d => _makeNode(d, true)); PRE.forEach(d => _makeNode(d, false));

  const route = new THREE.CatmullRomCurve3(MAIN.map(d => new THREE.Vector3(...d.pos)), false, 'centripetal', .5);
  const routeMat = new THREE.ShaderMaterial({ transparent:true, depthWrite:false,
    uniforms:{ uProg:{value:0}, uShow:{value:0}, uDone:{value:SC.sunrise}, uAhead:{value:_shaderColor('#bfb5ab')}, uHead:{value:_shaderColor('#f39a6b')} },
    vertexShader:ringVS,
    fragmentShader:`uniform float uProg; uniform float uShow; uniform vec3 uDone; uniform vec3 uAhead; uniform vec3 uHead; varying vec2 vUv;
      void main(){ float x=vUv.x; float done=step(x,uProg); float dash=step(.45,fract(x*90.));
        float head=exp(-pow((x-uProg)*55.,2.));
        vec3 c=mix(mix(uAhead,uDone,done),uHead,head*.8);
        float a=(mix(.55*dash,.95,done)+head*.5)*uShow; if(a<.01) discard; gl_FragColor=vec4(c,a); }` });
  scene.add(new THREE.Mesh(new THREE.TubeGeometry(route, 400, .035, 8, false), routeMat));
  const LENS = route.getLengths(400), LTOT = LENS[400];
  const _arcOf = t => LENS[Math.round(clamp(t) * 400)] / LTOT;

  const branches = PRE.map(d => {
    const a = new THREE.Vector3(...d.pos), b = new THREE.Vector3(...nodes.get(d.to).def.pos);
    const mid = a.clone().lerp(b, .5); mid.y += .9;
    const mat = new THREE.ShaderMaterial({ transparent:true, depthWrite:false,
      uniforms:{ uShow:{value:0}, uCol:{value:_shaderColor('#b5aba2')} }, vertexShader:ringVS,
      fragmentShader:`uniform float uShow; uniform vec3 uCol; varying vec2 vUv; void main(){ float a=step(vUv.x,uShow)*.55*(.5+.5*step(.5,fract(vUv.x*40.))); if(a<.01) discard; gl_FragColor=vec4(uCol,a);}` });
    scene.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, mid, b), 80, .016, 6, false), mat));
    return mat;
  });

  const PLAY = `<svg viewBox="0 0 10 10"><path d="M2.5 1.5 8.5 5 2.5 8.5Z" fill="currentColor"/></svg>`;
  const QM = `<svg viewBox="0 0 10 10"><path d="M3.3 3.6a1.8 1.8 0 1 1 2.6 1.6c-.6.3-.9.6-.9 1.2" stroke="currentColor" stroke-width="1.3" fill="none" stroke-linecap="round"/><circle cx="5" cy="8.3" r=".7" fill="currentColor"/></svg>`;
  MAIN.forEach((d, i) => {
    const n = nodes.get(d.id);
    CHIPS[d.id].forEach(([kind, text], k) => {
      const el = document.createElement('div'); el.className = 'journey-chip is-' + kind;
      el.innerHTML = `<span class="journey-chip-icon">${kind === 'v' ? PLAY : QM}</span><span class="journey-chip-kind">${kind === 'v' ? 'Video' : 'Question'}</span>${text}`;
      labelsEl.appendChild(el);
      const side = i % 2 === 0 ? 1 : -1;
      const off = new THREE.Vector3(side * (1.6 + k * .3), k === 0 ? .95 : -.75, k === 0 ? .8 : 1.1);
      const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), off]), new THREE.LineBasicMaterial({ color:'#b5aba2', transparent:true, opacity:0 }));
      n.g.add(line);
      n.chips.push({ el, off, line, k, side, vis:0, w:0 });
    });
  });

  const moteN = 240, mp = new Float32Array(moteN * 3);
  for (let i = 0; i < moteN; i++){ mp[i*3] = (Math.random() - .5) * 30; mp[i*3+1] = Math.random() * 9 - 1.2; mp[i*3+2] = Math.random() * -34 + 6; }
  const motesGeo = new THREE.BufferGeometry(); motesGeo.setAttribute('position', new THREE.BufferAttribute(mp, 3));
  const motes = new THREE.Points(motesGeo, new THREE.PointsMaterial({ color:'#e2672f', map:glow, size:.16, transparent:true, opacity:.3, depthWrite:false }));
  scene.add(motes);

  // Camera path.
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const camWide = { pos:V(13, 11, 13), look:V(.6, .6, -9.5) };
  const camEnd = { pos:V(17, 21, 15), look:V(.6, -.8, -10.5) };
  const tmpA = V(0,0,0), tmpB = V(0,0,0), camPos = V(0,0,0), camLook = V(0,0,0), sA = V(0,0,0), lA = V(0,0,0);
  function _routeCam(u, outPos, outLook){
    u = clamp(u * 1.04 - .1, 0, 1);
    route.getPoint(u, tmpA); route.getPoint(clamp(u + .12, 0, 1), tmpB);
    const sway = Math.sin(u * Math.PI * 2.2) * 1.4;
    outPos.set(tmpA.x + 1.0 + sway * .8, tmpA.y + 4.6, tmpA.z + 12.5);
    outLook.copy(tmpA).lerp(tmpB, .3); outLook.y += .2;
  }
  function _cameraAt(p){
    _routeCam(0, sA, lA);
    if (p < T.travA){ const t = ss(T.estA * .6, T.travA, p); camPos.copy(camWide.pos).lerp(sA, t); camLook.copy(camWide.look).lerp(lA, t); }
    else if (p < T.travB) _routeCam((p - T.travA) / (T.travB - T.travA), camPos, camLook);
    else { _routeCam(1, sA, lA); const t = ss(T.travB, .97, p); camPos.copy(sA).lerp(camEnd.pos, t); camLook.copy(lA).lerp(camEnd.look, t); }
  }

  let W = 1, H = 1, mobile = false;
  const proj = V(0,0,0), edge = V(0,0,0), camRight = V(0,0,0), world = V(0,0,0);

  function _applyState(p, time, ease){
    const est = ss(T.estA, T.estB, p);
    const travelU = clamp((p - T.travA) / (T.travB - T.travA));
    const ending = ss(T.travB, .97, p);
    groundMat.uniforms.uLit.value = .3 + est * .7;
    let activeIdx = -1;
    MAIN.forEach((_, i) => { if (p >= reachAt[i] - .035) activeIdx = i; });
    if (p < T.travA - .035) activeIdx = -1;
    camRight.setFromMatrixColumn(camera.matrixWorld, 0);
    let total = 0;
    nodes.forEach(n => {
      const d = n.def;
      let m = d.est * est, lit = .15 + .55 * est * d.est, active = 0;
      if (n.isMain){
        const i = MAIN.indexOf(d), r = ss(reachAt[i] - .03, reachAt[i] + .05, p);
        m = lerp(m, 1, r); lit = Math.max(lit, r);
        active = i === activeIdx && ending < .5 ? 1 : 0;
        if (i === activeIdx + 1 && p >= T.travA - .05) lit = Math.max(lit, .45);
      } else lit = Math.max(lit, .5 * est);
      n.m = m; n.lit = lit; n.active = active; total += m;
      const bob = reduced ? 0 : Math.sin(time * .8 + n.phase) * .08;
      n.g.position.y = n.base.y + bob;
      n.g.updateMatrixWorld();
      // Concepts the camera has passed sit close to the lens: fade them out
      // instead of letting a giant ring clip against the bottom edge.
      n.g.getWorldPosition(world);
      const dist = world.distanceTo(camera.position);
      proj.copy(world).project(camera);
      edge.copy(camRight).multiplyScalar(n.size * 1.9).add(world).project(camera);
      const rPx = Math.abs(edge.x - proj.x) * .5 * W;
      const bottom = (-proj.y * .5 + .5) * H + rPx;
      const goal = active ? 1 : ss(6.5, 10.5, dist) * (1 - ss(H * .9, H * 1.02, bottom)) * (rPx > Math.min(W, H) * .16 ? 0 : 1);
      n.fade = reduced ? goal : lerp(n.fade, goal, ease);
      n.dist = dist; n.sx = (proj.x * .5 + .5) * W; n.sy = (-proj.y * .5 + .5) * H; n.rPx = rPx; n.behind = proj.z > 1;
      const f = n.fade;
      n.core.material.uniforms.uLit.value = lit;
      n.core.material.uniforms.uFade.value = f;
      n.core.material.uniforms.uActive.value = reduced ? active : lerp(n.core.material.uniforms.uActive.value, active, ease);
      n.halo.material.opacity = (.35 + lit * .65) * f;
      const pulse = active && !reduced ? 1 + Math.sin(time * 2.4) * .06 : 1;
      n.halo.scale.setScalar(n.size * (6 + lit * 5 + active * 3.5) * pulse);
      n.ringMat.uniforms.uFill.value = m;
      n.ringMat.uniforms.uShow.value = ss(.02, .12, p) * f;
      n.ring.quaternion.copy(camera.quaternion);
      n.stemMat.opacity = .35 * f; n.footMat.opacity = .35 * f;
    });
    const avg = total / nodes.size;
    meterFill.style.transform = `scaleX(${avg.toFixed(3)})`;
    meterVal.textContent = Math.round(avg * 100) + '%';
    routeMat.uniforms.uShow.value = ss(.26, .34, p);
    routeMat.uniforms.uProg.value = p < T.travA ? 0 : Math.min(1, _arcOf(travelU) + .01);
    branches.forEach(mat => { mat.uniforms.uShow.value = ss(.06, .24, p); });
    stepLis.forEach((li, i) => { li.className = i < activeIdx || ending > .5 ? 'is-done' : i === activeIdx ? 'is-now' : ''; });
    MAIN.forEach((d, i) => {
      const n = nodes.get(d.id);
      const local = (p - reachAt[i]) / ((T.travB - T.travA) / (MAIN.length - 1));
      n.chips.forEach(c => {
        let vis = ss(-.25 + c.k * .12, .05 + c.k * .12, local) * (1 - ss(.55, .8, local));
        if (i === MAIN.length - 1) vis = ss(-.25 + c.k * .12, .05 + c.k * .12, local) * (1 - ss(T.travB - .01, T.travB + .03, p));
        c.vis = vis * n.fade;
        c.line.material.opacity = mobile ? 0 : c.vis * .6;
        c.line.scale.setScalar(.2 + .8 * ss(0, 1, vis));
      });
    });
  }

  const PAD = 14;
  function _placeOverlays(ringFade){
    nodes.forEach(n => {
      const x = n.sx, y = n.sy, s = clamp(14 / n.dist, mobile ? .78 : .66, 1.12);
      const fogged = 1 - .45 * ss(28, 46, n.dist);
      const clear = mobile ? 1 : ss(W * .36, W * .44, x);
      const onScreen = x > -20 && x < W + 20 ? 1 : 0;
      const base = n.isMain ? .6 + n.lit * .4 : (mobile ? .55 : .35) + n.lit * .5;
      const op = n.behind ? 0 : clamp(base * fogged) * ringFade * clear * onScreen * n.fade * (1 - ss(H - 130, H - 90, y));
      n.lbl.style.opacity = op.toFixed(3);
      if (op < .01) return _placeChips(n);
      if (!n.w) n.w = n.lbl.offsetWidth;
      const w = n.w * s, ox = n.rPx + 10;
      // Keep labels inside the frame: flip to the left near the right edge, then clamp.
      const flip = x + ox + w > W - PAD;
      let lx = flip ? x - ox - w : x + ox;
      lx = clamp(lx, PAD, W - PAD - w);
      n.lbl.classList.toggle('is-flipped', flip);
      n.lbl.style.transform = `translate(${lx.toFixed(1)}px,${(y - 18 * s).toFixed(1)}px) scale(${s.toFixed(3)})`;
      const m = Math.round(n.m * 100);
      n.pct.textContent = ringFade > .05 ? (m >= 99 ? 'Mastered' : `${m}% known`) : '';
      _placeChips(n);
    });
  }
  function _placeChips(n){
    n.chips.forEach(c => {
      const el = c.el;
      if (c.vis < .01 || n.behind){ el.style.opacity = '0'; return; }
      world.copy(c.off); n.g.localToWorld(world); world.project(camera);
      if (!c.w) c.w = el.offsetWidth;
      let cx, cy;
      if (mobile){
        // On phones, stack chips beside the concept on the side with more room.
        const right = n.sx < W * .5;
        cx = right ? n.sx + n.rPx + 12 : n.sx - n.rPx - 12 - c.w;
        cy = n.sy + n.rPx + 14 + c.k * 40;
      } else {
        cx = (world.x * .5 + .5) * W + (c.side > 0 ? 0 : -c.w);
        cy = (-world.y * .5 + .5) * H - 16;
      }
      cx = clamp(cx, PAD, W - PAD - c.w);
      const op = c.vis * (mobile ? 1 : ss(W * .33, W * .42, cx + (c.side > 0 ? 0 : c.w))) * (1 - ss(H - 130, H - 90, cy));
      el.style.opacity = op.toFixed(3);
      el.style.transform = `translate(${cx.toFixed(1)}px,${(cy + (1 - c.vis) * 10).toFixed(1)}px) scale(${(.92 + .08 * c.vis).toFixed(3)})`;
    });
  }

  function _resize(){
    const r = canvas.getBoundingClientRect(); W = r.width || 1; H = r.height || 1; mobile = W < 760;
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    camera.fov = mobile ? 54 : 38;
    if (!mobile) camera.setViewOffset(W, H, -W * .17, 0, W, H);
    else camera.setViewOffset(W, H, 0, -H * .1, W, H);
    camera.updateProjectionMatrix();
    nodes.forEach(n => { n.w = 0; n.chips.forEach(c => { c.w = 0; }); });
  }

  let cur = reduced ? REDUCED_P : getTarget(), running = false, raf = 0;
  const t0 = performance.now();
  let last = t0;
  function _frame(){
    raf = 0;
    const now = performance.now(), dt = Math.min(.25, (now - last) / 1000); last = now;
    const t = reduced ? 0 : (now - t0) / 1000;
    const target = reduced ? REDUCED_P : getTarget();
    // Frame-rate independent easing toward the scroll position.
    cur += (target - cur) * (1 - Math.exp(-dt * 5.3));
    if (Math.abs(target - cur) < 1e-4) cur = target;
    _cameraAt(cur);
    if (!reduced){ camPos.x += Math.sin(t * .25) * .12; camPos.y += Math.sin(t * .31) * .08; }
    camera.position.copy(camPos); camera.lookAt(camLook); camera.updateMatrixWorld();
    _applyState(cur, t, 1 - Math.exp(-dt * 8));
    motes.rotation.y = t * .006;
    renderer.render(scene, camera);
    _placeOverlays(ss(.03, .12, cur));
    if (running && !reduced) raf = requestAnimationFrame(_frame);
  }
  const _start = () => { if (running || document.hidden) return; running = true; last = performance.now(); if (!raf) raf = requestAnimationFrame(_frame); };
  const _stop = () => { running = false; if (raf) cancelAnimationFrame(raf); raf = 0; };

  addEventListener('resize', () => { _resize(); if (reduced || !running) _frame(); });
  _resize();
  root.classList.add('is-ready');
  if (reduced){
    // One composed frame: the whole walked map.
    _frame(); document.fonts?.ready.then(() => { _resize(); _frame(); });
    return;
  }
  // Render only while the section is on screen.
  let visible = false;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; visible ? _start() : _stop(); }).observe(root);
  document.addEventListener('visibilitychange', () => { document.hidden ? _stop() : visible && _start(); });
  document.fonts?.ready.then(() => { nodes.forEach(n => { n.w = 0; n.chips.forEach(c => { c.w = 0; }); }); });
  _frame();
}

const section = document.querySelector('[data-journey]');
if (section) _boot(section);
