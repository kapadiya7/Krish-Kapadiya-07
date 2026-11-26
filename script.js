/* ═══════════════════════════════════════════════════════════
   KRISH KAPADIYA — PORTFOLIO
   Three.js + GSAP ScrollTrigger. No build step, no npm.
   ═══════════════════════════════════════════════════════════ */
"use strict";

/* ═══════════ EDIT HERE: paste a URL to turn a chip into a live link ═══════════ */
const LINKS = { proceaze:'', pae:'', eximverse:'', cms:'', mall:'', t20:'', github:'https://github.com/kapadiya12' };
const WHATSAPP = '919104262050';
const EMAIL    = 'kapadiyakrish608@gmail.com';
/* ═════════════════════════════════════════════════════════════════════════════ */

/* ═══════════ EDIT HERE: 3D scene palette (hex numbers, not strings) ═══════════ */
const PALETTE = {
  eng : 0x4DA3FF,   // engineering nodes — electric blue
  prod: 0xFFA23A,   // product nodes — warm amber
  ok  : 0x3FD9A4,   // shipped node — green
  cyan: 0x5FE3E8,   // packets / highlights
  dust: 0x8FB6E8,   // near particle field
  star: 0x5C7291,   // far star field
  fog : 0x05070C    // atmosphere colour, match --void in style.css
};
/* ═════════════════════════════════════════════════════════════════════════════ */

const $  = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const isTouch = window.matchMedia && window.matchMedia('(hover:none)').matches;
const isMobile = window.innerWidth < 820 || isTouch;
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

const hasGSAP = typeof gsap !== 'undefined';
if (hasGSAP && typeof ScrollTrigger !== 'undefined') gsap.registerPlugin(ScrollTrigger);

/* ══════════════════════════════════════════════════════════
   1. LIFECYCLE DATA — the spine of the 3D scene
   ══════════════════════════════════════════════════════════ */
const NODES = [
  { id:'disc',  label:'Discovery',  sub:'site + ops',      p:[   0,-186,   0], v:'prod', r:13 },
  { id:'brd',   label:'BRD / SRS',  sub:'requirements',    p:[ 152, -88,  58], v:'prod', r:11 },
  { id:'proto', label:'Prototype',  sub:'clickable',       p:[ 196,  34, -56], v:'prod', r:11 },
  { id:'api',   label:'API',        sub:'Django · DRF',    p:[  86, 132,  88], v:'eng',  r:12 },
  { id:'model', label:'Data model', sub:'ORM · Postgres',  p:[ -74, 124, -72], v:'eng',  r:11 },
  { id:'ui',    label:'Interface',  sub:'React · Vite',    p:[-192,  26,  60], v:'eng',  r:11 },
  { id:'ship',  label:'Ship',       sub:'Docker · Linux',  p:[-146, -92, -62], v:'ok',   r:13 }
];
const EDGES = [['disc','brd'],['brd','proto'],['proto','api'],['api','model'],['model','ui'],['ui','ship'],
               ['ship','disc'],['brd','model'],['proto','ui'],['api','ship']];
const PATH  = ['disc','brd','proto','api','model','ui','ship'];
const TICKS = [['PAE','dispatch simulation','97.4%'],['ProcEaze','catalogue ingest','334K SKUs'],
  ['EXIMVERSE','container booking flow','shipped'],['CMS','POST /api/auth/otp/','200'],
  ['Mall','GET /api/stores/search/','200'],['PAE','FIFO + DO expiry','v2'],
  ['T20','pandas pipeline','ok'],['EXIMVERSE','CHA onboarding','shipped']];

const nodeById = id => NODES.find(n => n.id === id);
const PATH_IDX = PATH.map(id => NODES.findIndex(n => n.id === id));

/* ══════════════════════════════════════════════════════════
   2. THEME
   ══════════════════════════════════════════════════════════ */
(function theme(){
  const root = document.documentElement;
  let saved = null;
  try { saved = localStorage.getItem('kk-theme'); } catch(e){}
  root.setAttribute('data-theme', saved || 'dark');
  const btn = $('#themeBtn');
  if (!btn) return;
  btn.addEventListener('click', () => {
    const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('kk-theme', next); } catch(e){}
    if (window.__scene) window.__scene.retheme(next);
  });
})();

/* ══════════════════════════════════════════════════════════
   3. THE 3D SYSTEM — a living delivery pipeline
   ══════════════════════════════════════════════════════════ */
function buildScene(){
  const canvas = $('#gl');
  if (!canvas || typeof THREE === 'undefined') { document.body.classList.add('no-webgl'); return null; }

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas, alpha:true, antialias:!isMobile, powerPreference:'high-performance'
    });
  } catch(e){ document.body.classList.add('no-webgl'); return null; }
  if (!renderer.getContext()) { document.body.classList.add('no-webgl'); return null; }

  const DPR_CAP = isMobile ? 1.5 : 2;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, DPR_CAP));
  renderer.setSize(window.innerWidth, window.innerHeight);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(PALETTE.fog, 0.00105);

  const camera = new THREE.PerspectiveCamera(48, window.innerWidth/window.innerHeight, 1, 4000);
  camera.position.set(0, 0, 520);

  /* ---- lighting ---- */
  scene.add(new THREE.AmbientLight(0xffffff, 0.55));
  const keyLight = new THREE.PointLight(PALETTE.eng, 1.5, 1600);
  keyLight.position.set(260, 200, 320); scene.add(keyLight);
  const warmLight = new THREE.PointLight(PALETTE.prod, 1.1, 1500);
  warmLight.position.set(-300, -160, 200); scene.add(warmLight);

  /* ---- the system group ---- */
  const system = new THREE.Group();
  scene.add(system);

  /* soft radial sprite used for every glow in the scene */
  function glowTexture(){
    const c = document.createElement('canvas'); c.width = c.height = 96;
    const g = c.getContext('2d');
    const grd = g.createRadialGradient(48,48,0,48,48,48);
    grd.addColorStop(0,   'rgba(255,255,255,1)');
    grd.addColorStop(0.28,'rgba(255,255,255,.5)');
    grd.addColorStop(1,   'rgba(255,255,255,0)');
    g.fillStyle = grd; g.fillRect(0,0,96,96);
    const t = new THREE.CanvasTexture(c); t.needsUpdate = true; return t;
  }
  const GLOW = glowTexture();

  /* ---- nodes ---- */
  const nodeMeshes = [];
  NODES.forEach((n, i) => {
    const col = PALETTE[n.v];
    const g = new THREE.Group();
    g.position.set(n.p[0], n.p[1], n.p[2]);
    g.userData = { node:n, home:new THREE.Vector3(n.p[0],n.p[1],n.p[2]), i, hot:0 };

    const core = new THREE.Mesh(
      new THREE.SphereGeometry(n.r * 0.46, 18, 18),
      new THREE.MeshStandardMaterial({ color:col, emissive:col, emissiveIntensity:0.85,
        roughness:0.35, metalness:0.1 })
    );
    core.userData.pick = g;
    g.add(core);

    const shell = new THREE.Mesh(
      new THREE.IcosahedronGeometry(n.r * 1.45, 1),
      new THREE.MeshBasicMaterial({ color:col, wireframe:true, transparent:true, opacity:0.3 })
    );
    g.add(shell);

    const halo = new THREE.Sprite(new THREE.SpriteMaterial({
      map:GLOW, color:col, transparent:true, opacity:0.5,
      blending:THREE.AdditiveBlending, depthWrite:false
    }));
    halo.scale.setScalar(n.r * 8);
    g.add(halo);

    g.userData.core = core; g.userData.shell = shell; g.userData.halo = halo;
    system.add(g); nodeMeshes.push(g);
  });
  const pickables = nodeMeshes.map(g => g.userData.core);

  /* ---- edges ---- */
  const edgeGeo = new THREE.BufferGeometry();
  const edgePos = new Float32Array(EDGES.length * 6);
  const edgeCol = new Float32Array(EDGES.length * 6);
  const tmpC = new THREE.Color();
  EDGES.forEach((e, i) => {
    const a = nodeById(e[0]), b = nodeById(e[1]);
    edgePos.set([a.p[0],a.p[1],a.p[2], b.p[0],b.p[1],b.p[2]], i*6);
    tmpC.setHex(PALETTE[a.v]); edgeCol.set([tmpC.r,tmpC.g,tmpC.b], i*6);
    tmpC.setHex(PALETTE[b.v]); edgeCol.set([tmpC.r,tmpC.g,tmpC.b], i*6+3);
  });
  edgeGeo.setAttribute('position', new THREE.BufferAttribute(edgePos, 3));
  edgeGeo.setAttribute('color',    new THREE.BufferAttribute(edgeCol, 3));
  const EDGE_IDX = EDGES.map(e => [NODES.findIndex(n=>n.id===e[0]), NODES.findIndex(n=>n.id===e[1])]);
  const edges = new THREE.LineSegments(edgeGeo, new THREE.LineBasicMaterial({
    vertexColors:true, transparent:true, opacity:0.22, blending:THREE.AdditiveBlending, depthWrite:false
  }));
  system.add(edges);

  /* ---- orbital rings ---- */
  const rings = [];
  [[212, 0.55, 0.16], [268, 0.45, 0.1], [166, 0.5, 0.12]].forEach((r, i) => {
    const m = new THREE.Mesh(
      new THREE.TorusGeometry(r[0], r[1], 6, 128),
      new THREE.MeshBasicMaterial({ color: i===1 ? PALETTE.prod : PALETTE.eng,
        transparent:true, opacity:r[2], blending:THREE.AdditiveBlending, depthWrite:false })
    );
    m.rotation.set(1.42 + i*0.34, i*0.5, i*0.22);
    m.userData.spin = 0.00013 * (i%2 ? -1.4 : 1);
    system.add(m); rings.push(m);
  });

  /* ---- packets travelling the pipeline ---- */
  const packets = [];
  const PACKET_MAX = isMobile ? 4 : 7;
  function spawnPacket(){
    if (packets.length >= PACKET_MAX) return;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({
      map:GLOW, color:PALETTE.prod, transparent:true, opacity:0.95,
      blending:THREE.AdditiveBlending, depthWrite:false
    }));
    s.scale.setScalar(26);
    system.add(s);
    packets.push({ sprite:s, leg:0, t:0, speed:0.0055 + Math.random()*0.0035 });
    const meta = TICKS[Math.floor(Math.random()*TICKS.length)];
    const el = $('#tick');
    if (el) el.innerHTML = '<span style="color:var(--prod)">'+meta[0]+'</span>'+meta[1]+
      '<span style="color:var(--ok);margin-left:auto">'+meta[2]+'</span>';
  }

  /* ---- particle fields ---- */
  function field(count, spread, size, color, opacity){
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(count*3);
    const seed = new Float32Array(count);
    for (let i=0;i<count;i++){
      pos[i*3]   = (Math.random()-0.5) * spread;
      pos[i*3+1] = (Math.random()-0.5) * spread * 0.7;
      pos[i*3+2] = (Math.random()-0.5) * spread;
      seed[i] = Math.random() * 6.28;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('seed',     new THREE.BufferAttribute(seed, 1));
    const mat = new THREE.ShaderMaterial({
      uniforms:{ uTime:{value:0}, uSize:{value:size}, uColor:{value:new THREE.Color(color)},
                 uOpacity:{value:opacity} },
      vertexShader:`
        attribute float seed; uniform float uTime; uniform float uSize;
        varying float vA;
        void main(){
          vec3 p = position;
          p.y += sin(uTime * 0.28 + seed) * 9.0;
          p.x += cos(uTime * 0.2 + seed * 1.7) * 7.0;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          vA = 0.45 + 0.55 * sin(uTime * 0.9 + seed * 3.1);
          gl_PointSize = uSize * (300.0 / max(1.0, -mv.z));
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader:`
        uniform vec3 uColor; uniform float uOpacity; varying float vA;
        void main(){
          float d = length(gl_PointCoord - vec2(0.5));
          if (d > 0.5) discard;
          float a = smoothstep(0.5, 0.0, d) * uOpacity * vA;
          gl_FragColor = vec4(uColor, a);
        }`,
      transparent:true, depthWrite:false, blending:THREE.AdditiveBlending
    });
    const pts = new THREE.Points(geo, mat);
    scene.add(pts);
    return pts;
  }
  const dust  = field(isMobile ? 260 : 900,  1500, 2.6, PALETTE.dust, 0.55);
  const stars = field(isMobile ? 420 : 1500, 3200, 1.7, PALETTE.star, 0.42);

  /* ══════════ interaction state ══════════ */
  const mouse = { x:0, y:0, tx:0, ty:0 };
  const ray = new THREE.Raycaster();
  const pointer = new THREE.Vector2(-2,-2);
  let hovered = null;

  /* targets driven by scroll, lerped every frame */
  const T = {
    camX:0, camY:0, camZ:520,
    rotX:0, rotY:0,
    scale:1, converge:0, spin:1, edgeOp:0.22
  };
  const C = { camX:0, camY:0, camZ:900, rotX:0, rotY:0, scale:0.2, converge:0, spin:1, edgeOp:0 };

  const STAGES = {
    hero:     { camX:0,   camY:0,   camZ:520, rotX:-0.06, rotY:-0.35, scale:1,    converge:0,   spin:1,   edgeOp:0.22 },
    now:      { camX:130, camY:34,  camZ:600, rotX:0.14,  rotY:0.55,  scale:0.9,  converge:0,   spin:0.8, edgeOp:0.3  },
    work:     { camX:-170,camY:-26, camZ:700, rotX:-0.2,  rotY:1.5,   scale:0.82, converge:0,   spin:0.6, edgeOp:0.16 },
    services: { camX:96,  camY:64,  camZ:650, rotX:0.26,  rotY:2.4,   scale:0.86, converge:0.2, spin:0.9, edgeOp:0.26 },
    book:     { camX:-70, camY:-58, camZ:730, rotX:-0.12, rotY:3.2,   scale:0.78, converge:0,   spin:0.5, edgeOp:0.14 },
    skills:   { camX:0,   camY:0,   camZ:560, rotX:0.05,  rotY:4.1,   scale:0.95, converge:0.35,spin:1.5, edgeOp:0.34 },
    education:{ camX:150, camY:-40, camZ:660, rotX:-0.24, rotY:4.9,   scale:0.88, converge:0.1, spin:0.7, edgeOp:0.2  },
    faq:      { camX:-120,camY:30,  camZ:620, rotX:0.1,   rotY:5.4,   scale:0.9,  converge:0.5, spin:0.6, edgeOp:0.3  },
    contact:  { camX:0,   camY:0,   camZ:340, rotX:0,     rotY:5.9,   scale:1.16, converge:1,   spin:0.45,edgeOp:0.5  }
  };
  function setStage(name){
    const s = STAGES[name]; if (!s) return;
    Object.keys(s).forEach(k => { T[k] = s[k]; });
  }
  setStage('hero');

  /* ══════════ events ══════════ */
  function onResize(){
    const w = window.innerWidth, h = window.innerHeight;
    camera.aspect = w/h; camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, DPR_CAP));
    renderer.setSize(w, h);
  }
  window.addEventListener('resize', onResize, { passive:true });
  window.addEventListener('orientationchange', () => setTimeout(onResize, 220));

  if (!isTouch){
    window.addEventListener('pointermove', e => {
      mouse.tx = (e.clientX / window.innerWidth)  * 2 - 1;
      mouse.ty = (e.clientY / window.innerHeight) * 2 - 1;
      pointer.x = mouse.tx; pointer.y = -mouse.ty;
    }, { passive:true });
  }

  let running = true;
  document.addEventListener('visibilitychange', () => {
    running = !document.hidden;
    if (running) { last = performance.now(); requestAnimationFrame(frame); }
  });

  const tip = $('#nodeTip'), ntL = $('#ntLabel'), ntS = $('#ntSub');

  /* ══════════ frame loop ══════════ */
  let last = performance.now(), t = 0, packetClock = 0;

  function frame(now){
    if (!running) return;
    const dt = Math.min(50, now - last) || 16; last = now;
    t += dt * 0.001;

    /* smooth mouse inertia */
    mouse.x = lerp(mouse.x, mouse.tx, 0.055);
    mouse.y = lerp(mouse.y, mouse.ty, 0.055);

    /* ease every scene target */
    const k = reduce ? 1 : 0.045;
    ['camX','camY','camZ','rotX','rotY','scale','converge','spin','edgeOp'].forEach(p => {
      C[p] = lerp(C[p], T[p], k);
    });

    /* camera: scroll target + mouse parallax */
    camera.position.x = C.camX + mouse.x * 46;
    camera.position.y = C.camY - mouse.y * 34;
    camera.position.z = C.camZ;
    camera.lookAt(0, 0, 0);

    /* system rotation: automatic drift + scroll target + pointer nudge */
    if (!reduce) system.rotation.y = C.rotY + t * 0.045 * C.spin + mouse.x * 0.2;
    else system.rotation.y = C.rotY;
    system.rotation.x = C.rotX + (reduce ? 0 : Math.sin(t*0.22)*0.07) - mouse.y * 0.12;
    system.scale.setScalar(C.scale);

    /* node motion: breathing, convergence, hover response */
    for (let i=0;i<nodeMeshes.length;i++){
      const g = nodeMeshes[i], u = g.userData;
      const brk = reduce ? 0 : Math.sin(t*0.7 + u.i*1.1) * 7;
      const home = u.home;
      const cv = C.converge;
      g.position.set(
        lerp(home.x, 0, cv) + (reduce?0:Math.cos(t*0.5+u.i)*4),
        lerp(home.y, 0, cv) + brk,
        lerp(home.z, 0, cv)
      );
      u.hot = lerp(u.hot, hovered === g ? 1 : 0, 0.12);
      const s = 1 + u.hot * 0.5;
      u.core.scale.setScalar(s);
      u.shell.scale.setScalar(s);
      u.shell.rotation.y += 0.004 + u.hot * 0.02;
      u.shell.rotation.x += 0.0022;
      u.shell.material.opacity = 0.3 + u.hot * 0.45;
      u.halo.material.opacity = 0.5 + u.hot * 0.5;
    }

    /* edges follow node positions */
    const ep = edgeGeo.attributes.position.array;
    EDGE_IDX.forEach((e, i) => {
      const a = nodeMeshes[e[0]].position;
      const b = nodeMeshes[e[1]].position;
      ep[i*6]=a.x; ep[i*6+1]=a.y; ep[i*6+2]=a.z;
      ep[i*6+3]=b.x; ep[i*6+4]=b.y; ep[i*6+5]=b.z;
    });
    edgeGeo.attributes.position.needsUpdate = true;
    edges.material.opacity = C.edgeOp;

    /* rings */
    rings.forEach(r => { r.rotation.z += r.userData.spin * dt * (reduce?0:1); });

    /* packets walk the pipeline */
    packetClock += dt;
    if (!reduce && packetClock > 1900){ packetClock = 0; spawnPacket(); }
    for (let i=packets.length-1;i>=0;i--){
      const pk = packets[i];
      pk.t += pk.speed * dt * (reduce?0:1);
      if (pk.t >= 1){
        pk.t = 0; pk.leg++;
        if (pk.leg >= PATH.length-1){
          system.remove(pk.sprite); pk.sprite.material.dispose();
          packets.splice(i,1); continue;
        }
      }
      const a = nodeMeshes[PATH_IDX[pk.leg]].position, b = nodeMeshes[PATH_IDX[pk.leg+1]].position;
      pk.sprite.position.lerpVectors(a, b, pk.t);
      const col = pk.leg < 2 ? PALETTE.prod : pk.leg < 5 ? PALETTE.eng : PALETTE.ok;
      pk.sprite.material.color.setHex(col);
      highlightStep(pk.leg);
    }

    /* particles */
    dust.material.uniforms.uTime.value  = t;
    stars.material.uniforms.uTime.value = t * 0.5;
    dust.rotation.y  = t * 0.006;
    stars.rotation.y = -t * 0.003;

    /* hover picking */
    if (!isTouch && pointer.x > -1.5){
      ray.setFromCamera(pointer, camera);
      const hit = ray.intersectObjects(pickables, false)[0];
      const g = hit ? hit.object.userData.pick : null;
      if (g !== hovered){
        hovered = g;
        document.body.classList.toggle('cur-3d', !!g);
        if (tip){
          tip.classList.toggle('on', !!g);
          if (g){ ntL.textContent = g.userData.node.label; ntS.textContent = g.userData.node.sub; }
        }
      }
      if (hovered && tip){
        const v = hovered.position.clone();
        system.localToWorld(v); v.project(camera);
        tip.style.left = ((v.x*0.5+0.5) * window.innerWidth) + 'px';
        tip.style.top  = ((-v.y*0.5+0.5) * window.innerHeight) + 'px';
      }
    }

    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }

  /* ══════════ intro assembly ══════════ */
  function intro(){
    if (reduce){ C.camZ = 520; C.scale = 1; C.edgeOp = 0.22; return; }
    if (!hasGSAP) { C.camZ = 520; C.scale = 1; C.edgeOp = 0.22; return; }
    gsap.to(C, { camZ:520, duration:1.5, ease:'power3.out' });
    gsap.to(C, { scale:1, duration:1.4, ease:'power2.out', delay:0.12 });
    gsap.to(C, { edgeOp:0.22, duration:1.2, ease:'power1.out', delay:0.4 });
    nodeMeshes.forEach((g, i) => {
      g.userData.core.scale.setScalar(0.01);
      gsap.to(g.userData.core.scale, { x:1, y:1, z:1, duration:0.8, ease:'back.out(2)', delay:0.25 + i*0.075 });
    });
    spawnPacket();
  }

  requestAnimationFrame(frame);

  /* theme swap keeps the fog readable in light mode */
  function retheme(mode){
    const fogCol = mode === 'light' ? 0xE9EEF5 : PALETTE.fog;
    scene.fog.color.setHex(fogCol);
    dust.material.uniforms.uOpacity.value  = mode === 'light' ? 0.3 : 0.55;
    stars.material.uniforms.uOpacity.value = mode === 'light' ? 0.22 : 0.42;
  }
  retheme(document.documentElement.getAttribute('data-theme'));

  return { setStage, intro, retheme, spawnPacket };
}

/* lifecycle strip in the hero mirrors the packet position */
const lcEls = [];
function buildSteps(){
  const ol = $('#lcSteps'); if (!ol) return;
  ol.innerHTML = NODES.map(n =>
    '<li style="--c:var(--'+(n.v==='ok'?'ok':n.v)+')" data-id="'+n.id+'">'+n.label.toUpperCase()+'</li>').join('');
  lcEls.push(...$$('#lcSteps li'));
}
function highlightStep(leg){
  if (!lcEls.length) return;
  lcEls.forEach((el, i) => el.classList.toggle('hot', i === leg || i === leg+1));
}

/* ══════════════════════════════════════════════════════════
   4. CUSTOM CURSOR (desktop only)
   ══════════════════════════════════════════════════════════ */
(function cursor(){
  if (isTouch || reduce) return;
  const dot = $('#curDot'), ring = $('#curRing');
  if (!dot || !ring) return;
  document.body.classList.add('cursor-on');
  let x=0,y=0,rx=0,ry=0;
  window.addEventListener('pointermove', e => {
    x = e.clientX; y = e.clientY;
    dot.style.transform = 'translate('+x+'px,'+y+'px)';
  }, { passive:true });
  (function loop(){
    rx = lerp(rx, x, 0.16); ry = lerp(ry, y, 0.16);
    ring.style.transform = 'translate('+rx+'px,'+ry+'px)';
    requestAnimationFrame(loop);
  })();
  const HOT = 'a,button,input,select,textarea,.mod,.pk,.wtab,.sat,.role,.bar';
  document.addEventListener('pointerover', e => {
    if (e.target.closest && e.target.closest(HOT)) document.body.classList.add('cur-hot');
  });
  document.addEventListener('pointerout', e => {
    if (e.target.closest && e.target.closest(HOT)) document.body.classList.remove('cur-hot');
  });
})();

/* magnetic buttons */
(function magnets(){
  if (isTouch || reduce) return;
  $$('[data-magnet]').forEach(el => {
    el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect();
      const dx = (e.clientX - (r.left + r.width/2)) / r.width;
      const dy = (e.clientY - (r.top + r.height/2)) / r.height;
      el.style.transform = 'translate('+(dx*11)+'px,'+(dy*8)+'px)';
    });
    el.addEventListener('pointerleave', () => { el.style.transform = ''; });
  });
})();

/* ══════════════════════════════════════════════════════════
   5. NAVIGATION
   ══════════════════════════════════════════════════════════ */
(function nav(){
  const nav = $('#nav'), burger = $('#burger'), sheet = $('#sheet');
  window.addEventListener('scroll', () => {
    if (nav) nav.classList.toggle('stuck', window.scrollY > 12);
  }, { passive:true });

  if (burger && sheet){
    burger.addEventListener('click', () => {
      const open = sheet.classList.toggle('open');
      burger.setAttribute('aria-expanded', open ? 'true':'false');
      burger.setAttribute('aria-label', open ? 'Close menu':'Open menu');
      sheet.setAttribute('aria-hidden', open ? 'false':'true');
      document.body.classList.toggle('locked', open);
    });
  }

  /* smooth scroll that respects the fixed header */
  document.addEventListener('click', e => {
    const a = e.target.closest('a[data-scroll]');
    if (!a) return;
    const id = a.getAttribute('href');
    if (!id || id.charAt(0) !== '#') return;
    const target = document.querySelector(id);
    if (!target) return;
    e.preventDefault();
    if (sheet && sheet.classList.contains('open')){
      sheet.classList.remove('open'); document.body.classList.remove('locked');
      if (burger) burger.setAttribute('aria-expanded','false');
    }
    const top = target.getBoundingClientRect().top + window.pageYOffset - 58;
    window.scrollTo({ top, behavior: reduce ? 'auto':'smooth' });
  });

  /* active link indicator */
  const links = $$('.nav-links a');
  const ind = $('#navInd');
  function moveInd(el){
    if (!ind || !el) return;
    ind.style.width = el.offsetWidth + 'px';
    ind.style.transform = 'translateX('+el.offsetLeft+'px)';
    ind.style.opacity = '1';
  }
  window.__navActive = function(sec){
    let found = null;
    links.forEach(l => { const on = l.dataset.sec === sec; l.classList.toggle('on', on); if (on) found = l; });
    if (found) moveInd(found); else if (ind) ind.style.opacity = '0';
  };

  /* right-hand section rail */
  const rail = $('#rail');
  const secs = $$('section[data-stage]');
  if (rail){
    rail.innerHTML = secs.map(s => '<b data-go="'+s.id+'" title="'+s.id+'"></b>').join('');
    rail.addEventListener('click', e => {
      const b = e.target.closest('b'); if (!b) return;
      const t = document.getElementById(b.dataset.go);
      if (t) window.scrollTo({ top: t.getBoundingClientRect().top + window.pageYOffset - 58,
        behavior: reduce ? 'auto':'smooth' });
    });
  }
  window.__railActive = function(id){
    $$('#rail b').forEach(b => b.classList.toggle('on', b.dataset.go === id));
  };
})();

/* ══════════════════════════════════════════════════════════
   6. WORK — projects and filters (content preserved verbatim)
   ══════════════════════════════════════════════════════════ */
const PROJECTS = [
{k:'prod',tags:['product','logistics'],org:'Veracity Supply Chain Ltd. · 2025 — present',
 tagline:'Product ownership · logistics automation',h:'Priority Allocation Engine (PAE)',link:'pae',
 d:'Truck dispatch at ICD Tumb was decided by whoever shouted loudest. PAE replaces that with an algorithm: FIFO queueing, priority tiers driven by delivery-order expiry, and an earnings-fairness layer so no transporter gets starved. Live GPS comes in from FleetX.',
 b:['Designed the original allocation algorithm — <b>FIFO base, DO-expiry priority tiers, earnings-based fairness</b> — and defended it against the operations team\'s edge cases.',
    'Ran the logic against <b>historical LR dispatch records</b> as a live simulation before a line of production code was written.',
    'Simulation surfaced a <b>71.8% dispatch conflict rate</b> in the manual process and proved <b>97.4% destination accuracy</b> for the engine.',
    'Built a full <b>RBAC dashboard</b> covering every role in the yard.',
    'Wrote the <b>SRS for both halves</b> — React 18 + Vite frontend, Node.js / PostgreSQL / Prisma backend — plus BRDs, GTM strategy, TAM/SAM/SOM and the pitch deck.'],
 kpi:[['97.4%','Sim accuracy'],['71.8%','Conflict rate found'],['RBAC','Dashboard'],['2','SRS documents']],
 s:['React 18','Vite','Node.js','PostgreSQL','Prisma','FleetX GPS','RBAC','Simulation']},

{k:'prod',tags:['product','data'],org:'Veracity Supply Chain Ltd. · 2025 — present',
 tagline:'B2B procurement platform',h:'ProcEaze',link:'proceaze',
 d:'A B2B procurement platform, formerly RProc. I work the product surface end to end — catalogue, cart, ARC utilisation, auction portal and an AI price negotiator — and the catalogue data underneath it.',
 b:['Iterated the full procurement lifecycle in <b>clickable HTML prototypes</b>: catalogue, cart, ARC utilisation, auction portal, AI Price Negotiator.',
    'Ran a large-scale product data pipeline over <b>334,000+ SKUs</b>, handling GST slab logic, SKU prefix migration and URL reconstruction.',
    'Wrote the <b>full BRD for the Seller and KAM portals</b>, and built the KAM and Admin dashboard prototypes.',
    'Produced a <b>15-slide pitch deck</b>, video scripts and a BCG-style competitive strategy brief.',
    'Built a <b>QA bug tracker</b> out of a static code review, and an AI calling-agent concept for vendor negotiation.'],
 kpi:[['334K+','SKUs processed'],['15','Pitch slides'],['5','Prototype modules'],['2','Portal BRDs']],
 s:['Python','Web scraping','GST logic','HTML prototypes','BRD','QA','Competitive analysis']},

{k:'prod',tags:['product','logistics'],org:'Veracity Supply Chain Ltd. · 2025 — present',
 tagline:'EXIM logistics platform',h:'EXIMVERSE',link:'eximverse',
 d:'A freight and container booking platform for export-import operators. My work covers the booking flow itself and the agent and customs-house-agent layer around it.',
 b:['Built the <b>multi-step container booking flow</b> prototype and a new intermediary agent selection module inside it.',
    'Developed the <b>CHA onboarding portal</b> and the commodity-certificate matrix that gates container booking.',
    'Produced the platform BRDs and the onboarding flow specification.'],
 kpi:[['Multi-step','Booking flow'],['CHA','Onboarding portal'],['Matrix','Commodity certs']],
 s:['HTML prototypes','BRD','Freight booking','CHA workflows']},

{k:'eng',tags:['engineering','backend'],org:'Brightforce Technologies · Dec 2025 — present',
 tagline:'Production backend',h:'Customer Management System',link:'cms',
 d:'A Django REST backend for customer records, with the full authentication surface built out and the whole thing containerised.',
 b:['Engineered <b>20+ secure REST endpoints</b> for customer CRUD, authentication and data management, on REST design practice and SOLID principles.',
    'Implemented <b>JWT authentication, OTP verification and password reset</b> flows in Django REST Framework.',
    'Designed and optimised the relational schema through <b>Django ORM</b> for efficient querying across customer records.',
    'Containerised the application with <b>Docker and docker-compose</b> for consistent environments and deployment-ready packaging.',
    'Validated all endpoints in <b>Postman</b>, documenting request and response flows and testing edge cases.'],
 kpi:[['20+','REST endpoints'],['JWT + OTP','Auth surface'],['Docker','Containerised']],
 s:['Python','Django','DRF','JWT','SQLite','Docker','docker-compose','Postman']},

{k:'eng',tags:['engineering','frontend'],org:'Brightforce Technologies · Dec 2025 — present',
 tagline:'Interactive mapping',h:'Digital Mall Directory System',link:'mall',
 d:'A mall directory where the floor plan is the interface. SVG store maps highlight in real time as you search or filter by category.',
 b:['Developed <b>SVG-based dynamic store mapping</b> with real-time highlighting and category navigation.',
    'Built <b>15+ REST APIs</b> for store search, filtering and directory management on a clean MVC architecture.',
    'Integrated <b>XML data pipelines</b> with SQLite and shipped a fully responsive frontend.'],
 kpi:[['15+','REST APIs'],['SVG','Live mapping'],['XML','Data pipeline']],
 s:['Python','Django','SVG','HTML5','CSS3','SQLite']},

{k:'eng',tags:['engineering','data'],org:'Personal project',
 tagline:'Full stack · data analysis',h:'T20 World Cup Analytics Platform',link:'t20',
 d:'A cricket analytics platform. Django serves live match data over REST; React renders scorecards, standings and player stats. Historical datasets run through Pandas and NumPy pipelines with Matplotlib charts.',
 b:['Built <b>15+ Django REST APIs</b> serving live match data to a React frontend.',
    'Implemented <b>Pandas and NumPy pipelines</b> over historical match datasets, with Matplotlib performance charts.',
    'Designed a <b>normalised MySQL schema</b> with optimised JOIN operations for match and player records.'],
 kpi:[['15+','REST APIs'],['Normalised','MySQL schema'],['3','Data pipelines']],
 s:['Python','Django','React.js','MySQL','Pandas','NumPy','Matplotlib']}
];

const TABS = [['all','Everything'],['product','Product & strategy'],['engineering','Engineering'],
              ['logistics','Logistics & supply chain'],['backend','Backend'],['data','Data']];
let tab = 'all';

function linkChip(p){
  const url = LINKS[p.link];
  if (url) return '<a class="chipl" href="'+url+'" target="_blank" rel="noopener">Open project &nearr;</a>';
  if (p.org.indexOf('Veracity') === 0 || p.org.indexOf('Brightforce') === 0)
    return '<span class="chipl locked">Internal · demo on request</span>';
  return '<a class="chipl" href="'+LINKS.github+'" target="_blank" rel="noopener">Code on GitHub &nearr;</a>';
}

function renderWork(){
  const list = PROJECTS.filter(p => tab === 'all' || p.tags.indexOf(tab) >= 0);
  const host = $('#projList'); if (!host) return;
  host.innerHTML = list.map((p, i) =>
    '<article class="proj '+p.k+'" tabindex="0">'+
      '<span class="proj-num" aria-hidden="true">'+String(i+1).padStart(2,'0')+'</span>'+
      '<div class="proj-head"><div>'+
        '<div class="proj-cat mono">'+p.tagline+'</div>'+
        '<h3>'+p.h+'</h3>'+
        '<div class="proj-org mono">'+p.org+'</div>'+
      '</div></div>'+
      '<p class="proj-d">'+p.d+'</p>'+
      '<ul class="proj-b">'+p.b.map(b => '<li><span>'+b+'</span></li>').join('')+'</ul>'+
      '<div class="proj-kpi">'+p.kpi.map(k =>
        '<div><b class="n">'+k[0]+'</b><span class="k">'+k[1]+'</span></div>').join('')+'</div>'+
      '<div class="proj-foot">'+
        '<div class="proj-stack">'+p.s.map(s => '<span>'+s+'</span>').join('')+'</div>'+
        linkChip(p)+
      '</div>'+
    '</article>').join('');

  $$('.wtab').forEach(b => b.classList.toggle('on', b.dataset.t === tab));
  const out = $('#filterOut');
  if (out) out.textContent = list.length + (list.length === 1 ? ' RESULT' : ' RESULTS');

  bindTilt();
  if (hasGSAP && !reduce){
    gsap.fromTo('.proj', { opacity:0, y:34, rotateX:-4 },
      { opacity:1, y:0, rotateX:0, duration:.72, stagger:.075, ease:'power3.out', clearProps:'transform' });
  }
  if (window.ScrollTrigger) ScrollTrigger.refresh();
}

/* project cards tilt to the pointer and push the 3D scene a little */
function bindTilt(){
  if (isTouch || reduce) return;
  $$('.proj').forEach(card => {
    card.addEventListener('pointermove', e => {
      const r = card.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top)  / r.height;
      card.style.setProperty('--mx', (px*100)+'%');
      card.style.setProperty('--my', (py*100)+'%');
      card.style.transform =
        'perspective(1200px) rotateY('+((px-0.5)*4.4)+'deg) rotateX('+((0.5-py)*3.4)+'deg) translateZ(8px)';
    });
    card.addEventListener('pointerenter', () => {
      if (window.__scene) window.__scene.spawnPacket();
    });
    card.addEventListener('pointerleave', () => { card.style.transform = ''; });
  });
}

if ($('#wtabs')){
  $('#wtabs').innerHTML = TABS.map(t => {
    const n = t[0] === 'all' ? PROJECTS.length : PROJECTS.filter(p => p.tags.indexOf(t[0]) >= 0).length;
    return '<button class="wtab" data-t="'+t[0]+'" type="button">'+t[1]+' <i>'+n+'</i></button>';
  }).join('');
  $('#wtabs').addEventListener('click', e => {
    const b = e.target.closest('.wtab'); if (!b) return;
    tab = b.dataset.t; renderWork();
  });
  renderWork();
}

/* ══════════════════════════════════════════════════════════
   7. SERVICES (content preserved verbatim)
   ══════════════════════════════════════════════════════════ */
const SERVICES = [
 {id:'scratch',h:'Website from scratch',ic:'<path d="M3 9h18M3 5h18v14H3z"/><path d="M7 7h.01M10 7h.01"/>',
  p:'A complete site built from a blank page — structure, design, build and launch. Business sites, portfolios, landing pages and product sites.',
  t:['Design + build','Responsive','SEO basics','Contact forms','Deployment']},
 {id:'enhance',h:'Website enhancement',ic:'<path d="M12 3v4M12 17v4M3 12h4M17 12h4"/><circle cx="12" cy="12" r="4"/>',
  p:'You already have a site and it is slow, dated, or not converting. I audit it, rebuild what needs rebuilding and leave the rest alone.',
  t:['Performance audit','Redesign','Mobile fixes','New features','Accessibility']},
 {id:'webapp',h:'Web app &amp; dashboard',ic:'<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/>',
  p:'Admin panels, internal tools, booking systems, RBAC dashboards. React on a Django or Node backend, with the data model designed properly.',
  t:['React','Django / DRF','PostgreSQL','RBAC','Reporting']},
 {id:'api',h:'Backend &amp; API development',ic:'<path d="M16 18l6-6-6-6M8 6l-6 6 6 6"/>',
  p:'REST services built to last — auth, permissions, schema design, and endpoints documented well enough that the next developer does not have to guess.',
  t:['Django','DRF','JWT / OTP','PostgreSQL','Postman docs']},
 {id:'qa',h:'QA testing',ic:'<path d="M9 11l2.5 2.5L16 9"/><path d="M12 3l8 4v6c0 4.5-3.2 7.9-8 9-4.8-1.1-8-4.5-8-9V7z"/>',
  p:'Functional testing, API validation and structured bug reporting. I built a QA tracker from a static code review at Veracity — same discipline, applied to your product.',
  t:['Functional QA','API testing','Bug tracker','Edge cases','Regression sheets']},
 {id:'docs',h:'Product documentation',ic:'<path d="M14 3H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V8z"/><path d="M14 3v5h5"/>',
  p:'BRDs, SRS documents, GTM strategy and market sizing. If your developers keep asking what a feature is supposed to do, this is the gap.',
  t:['BRD','SRS','GTM','TAM / SAM / SOM','Competitive analysis']},
 {id:'data',h:'Data &amp; scraping',ic:'<ellipse cx="12" cy="6" rx="8" ry="3"/><path d="M4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6"/>',
  p:'Catalogue ingestion, cleaning and normalisation at scale. I have run pipelines over 334,000+ product records with real tax and SKU logic attached.',
  t:['Python','Pandas','BeautifulSoup','ETL','Excel reporting']},
 {id:'other',h:'Something else',ic:'<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 114 2c-.9.6-1.5 1.2-1.5 2M12 17h.01"/>',
  p:'Deployment, Docker setup, a code review, a second opinion on architecture, or a problem that does not fit a category. Ask.',
  t:['Docker','Linux','Code review','Architecture','Consulting']}
];

if ($('#svcGrid')) $('#svcGrid').innerHTML = SERVICES.map((s, i) =>
  '<article class="mod" data-svc="'+s.id+'" role="button" tabindex="0">'+
    '<div class="mod-n">['+String(i+1).padStart(2,'0')+']</div>'+
    '<div class="mod-ico"><svg viewBox="0 0 24 24">'+s.ic+'</svg></div>'+
    '<h3>'+s.h+'</h3><p>'+s.p+'</p>'+
    '<div class="mod-row">'+s.t.map(t => '<span>'+t+'</span>').join('')+'</div>'+
    '<div class="mod-add">Add to my enquiry <svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg></div>'+
  '</article>').join('');

const ENGAGE = [
 ['Fixed-price project','Scoped, quoted and delivered against a written spec. Best when you know what you want built.'],
 ['Monthly retainer','Ongoing development and support. Best when the roadmap is still moving.'],
 ['Hourly consulting','Architecture reviews, requirement workshops, code audits. Best for a second opinion.'],
 ['Rates','Depend on scope and timeline. Send me the problem and I will send you a number.']
];
if ($('#engage')) $('#engage').innerHTML = ENGAGE.map(e =>
  '<div><h4>'+e[0]+'</h4><p>'+e[1]+'</p></div>').join('');

/* module tilt */
(function modTilt(){
  if (isTouch || reduce) return;
  $$('.mod').forEach(m => {
    m.addEventListener('pointermove', e => {
      const r = m.getBoundingClientRect();
      const px = (e.clientX - r.left)/r.width, py = (e.clientY - r.top)/r.height;
      m.style.transform = 'perspective(900px) translateY(-7px) rotateY('+((px-0.5)*7)+'deg) rotateX('+((0.5-py)*6)+'deg)';
    });
    m.addEventListener('pointerleave', () => { m.style.transform = ''; });
  });
})();

/* ══════════════════════════════════════════════════════════
   8. BOOKING — every original behaviour preserved
   ══════════════════════════════════════════════════════════ */
const picked = new Set();
const svcName = id => { const s = SERVICES.find(x => x.id === id); return s ? s.h.replace(/&amp;/g,'&') : id; };

if ($('#picks')) $('#picks').innerHTML = SERVICES.map(s =>
  '<button class="pk" type="button" data-svc="'+s.id+'" aria-pressed="false"><span class="tick"></span>'+s.h+'</button>').join('');

function togglePick(id){
  if (picked.has(id)) picked.delete(id); else picked.add(id);
  $$('.pk').forEach(b => {
    const on = picked.has(b.dataset.svc);
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', on ? 'true':'false');
    b.querySelector('.tick').textContent = on ? '\u2713' : '';
  });
  $$('.mod').forEach(m => m.classList.toggle('picked', picked.has(m.dataset.svc)));
  if (picked.size) $('#e_svc').classList.remove('on');
  updateCount();
  updatePreview();
}

document.addEventListener('click', e => {
  const pk = e.target.closest('.pk');
  if (pk){ togglePick(pk.dataset.svc); return; }
  const card = e.target.closest('.mod');
  if (card){
    if (!picked.has(card.dataset.svc)) togglePick(card.dataset.svc);
    const b = document.getElementById('book');
    if (b) window.scrollTo({ top: b.getBoundingClientRect().top + window.pageYOffset - 58,
      behavior: reduce ? 'auto':'smooth' });
  }
});
document.addEventListener('keydown', e => {
  if (e.key !== 'Enter' && e.key !== ' ') return;
  const card = e.target.closest && e.target.closest('.mod');
  if (card){ e.preventDefault(); card.click(); }
});

/* date defaults to tomorrow, min today */
(function(){
  const d = $('#f_date'); if (!d) return;
  const today = new Date(), t = new Date(today); t.setDate(t.getDate()+1);
  const f = x => x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
  d.min = f(today); d.value = f(t);
})();

const V = id => { const e = document.getElementById(id); return e ? e.value.trim() : ''; };
const emailOk = v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);

function buildMessage(){
  const L = [];
  L.push('PROJECT ENQUIRY \u2014 krishkapadiya.dev');
  L.push('');
  L.push('Services needed:');
  if (picked.size) [...picked].forEach(id => L.push('  \u2022 '+svcName(id)));
  else L.push('  (none selected yet)');
  L.push('');
  L.push('Name:     '+(V('f_name')||'\u2014'));
  if (V('f_company')) L.push('Company:  '+V('f_company'));
  L.push('Email:    '+(V('f_email')||'\u2014'));
  if (V('f_phone')) L.push('Phone:    '+V('f_phone'));
  L.push('');
  L.push('Appointment requested:');
  L.push('  '+(V('f_date')||'\u2014')+'  \u00b7  '+V('f_time')+' IST');
  L.push('');
  L.push('Budget:    '+V('f_budget'));
  L.push('Timeline:  '+V('f_when'));
  if (V('f_msg')){ L.push(''); L.push('About the project:'); L.push(V('f_msg')); }
  return L.join('\n');
}

function updatePreview(){
  const pv = $('#pvText'); if (!pv) return;
  pv.textContent = buildMessage();

  /* the readout uses the same rules as the send buttons, so the green dot
     never disagrees with what happens when you click send */
  const missing = [];
  if (!picked.size) missing.push('a service');
  if (typeof RULES !== 'undefined'){
    if (checkField('f_name'))  missing.push('your name');
    if (checkField('f_email')) missing.push('a valid email');
    if (checkField('f_date'))  missing.push('a call date');
    if (checkField('f_phone')) missing.push('a valid phone number');
    if (checkField('f_msg'))   missing.push('a shorter brief');
  }
  const ready = missing.length === 0;
  const dot = $('#pvDot'); if (dot) dot.classList.toggle('ready', ready);
  const ft = $('#pvFoot');
  if (ft){
    if (ready) ft.textContent = 'Ready to send. Choose WhatsApp or email below.';
    else if (missing.length === 1) ft.textContent = 'Still needs ' + missing[0] + '.';
    else ft.textContent = 'Still needs ' + missing.slice(0,-1).join(', ') + ' and ' + missing[missing.length-1] + '.';
  }
}
['f_name','f_company','f_email','f_phone','f_date','f_time','f_budget','f_when','f_msg'].forEach(id => {
  const e = document.getElementById(id); if (!e) return;
  e.addEventListener('input', updatePreview);
  e.addEventListener('change', updatePreview);
});

/* ---- validation engine ----
   One rule per field. Each rule returns null when the value is fine,
   or the message to show when it is not. Optional fields pass when empty. */
const digitsOf = v => v.replace(/[^\d]/g, '');
/* \p{M} keeps combining marks (Devanagari vowel signs, accents) valid */
const NAME_OK  = /^[\p{L}][\p{L}\p{M}\s.'-]*$/u;

function dateOnly(d){ return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }

const RULES = {
  f_name: { err:'e_name', check(v){
    if (!v) return 'Please tell me your name.';
    if (v.length < 2) return 'Use at least two characters.';
    if (v.length > 60) return 'Keep it under 60 characters.';
    try { if (!NAME_OK.test(v)) return 'Letters, spaces, apostrophes and hyphens only.'; } catch(e){}
    return null;
  }},
  f_company: { err:'e_company', optional:true, check(v){
    if (v.length > 80) return 'Keep it under 80 characters.';
    return null;
  }},
  f_email: { err:'e_email', check(v){
    if (!v) return 'An email address is required — that is how I reply.';
    if (!emailOk(v)) return 'That address does not look right. Check for a missing @ or domain.';
    if (v.length > 120) return 'That address is too long.';
    return null;
  }},
  f_phone: { err:'e_phone', optional:true, check(v){
    if (!/^[+()\d][\d\s()+.-]*$/.test(v)) return 'Digits, spaces, +, -, ( and ) only.';
    const d = digitsOf(v);
    if (d.length < 7)  return 'That number looks too short.';
    if (d.length > 15) return 'That number looks too long.';
    return null;
  }},
  f_date: { err:'e_date', check(v){
    if (!v) return 'Pick a date for the call.';
    const parts = v.split('-');
    if (parts.length !== 3) return 'Pick a date from today onwards.';
    const picked = new Date(+parts[0], +parts[1]-1, +parts[2]);
    if (isNaN(picked.getTime())) return 'That date is not valid.';
    const today = dateOnly(new Date());
    if (picked < today) return 'Pick a date from today onwards.';
    const limit = new Date(today.getFullYear()+1, today.getMonth(), today.getDate());
    if (picked > limit) return 'Pick a date within the next twelve months.';
    return null;
  }},
  f_msg: { err:'e_msg', optional:true, check(v){
    if (v.length > 1500) return 'Keep the brief under 1500 characters.';
    return null;
  }}
};

/* paint a single field's state */
function setFieldState(id, message, touched){
  const el = document.getElementById(id);
  const rule = RULES[id];
  const er = rule && rule.err ? document.getElementById(rule.err) : null;
  if (!el) return;
  const bad = !!message;
  el.classList.toggle('bad', bad);
  el.setAttribute('aria-invalid', bad ? 'true' : 'false');
  const wrap = el.closest('.fld');
  if (wrap) wrap.classList.toggle('ok', !bad && touched && !!el.value.trim());
  if (er){
    if (bad) er.textContent = message;
    er.classList.toggle('on', bad);
  }
}

function checkField(id){
  const el = document.getElementById(id), rule = RULES[id];
  if (!el || !rule) return null;
  const v = el.value.trim();
  if (rule.optional && !v) return null;
  return rule.check(v);
}

function validateField(id, touched){
  const message = checkField(id);
  setFieldState(id, message, touched !== false);
  return !message;
}

function validateServices(){
  const er = $('#e_svc');
  const bad = picked.size === 0;
  if (er){
    er.textContent = 'Pick at least one service so I know what you need.';
    er.classList.toggle('on', bad);
  }
  return !bad;
}

/* full check — returns the first thing that needs attention, or null */
function validate(){
  let firstBad = null;
  if (!validateServices()) firstBad = $('#picks');
  Object.keys(RULES).forEach(id => {
    const okField = validateField(id, true);
    if (!okField && !firstBad) firstBad = document.getElementById(id);
  });
  window.__firstBad = firstBad;
  return !firstBad;
}

function firstProblem(){
  const el = window.__firstBad || document.querySelector('.bad, .err.on');
  if (!el) return;
  el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block:'center' });
  const focusable = el.matches && el.matches('input,select,textarea')
    ? el : el.querySelector && el.querySelector('button,input,select,textarea');
  if (focusable && focusable.focus) setTimeout(() => focusable.focus({ preventScroll:true }), reduce ? 0 : 320);
}

/* live wiring: validate on blur, forgive while typing once a field is clean */
Object.keys(RULES).forEach(id => {
  const el = document.getElementById(id); if (!el) return;
  el.addEventListener('blur', () => validateField(id, true));
  el.addEventListener('input', () => {
    if (el.classList.contains('bad')) validateField(id, true);
    updateCount();
  });
  el.addEventListener('change', () => validateField(id, true));
});

/* message character counter */
function updateCount(){
  const ta = $('#f_msg'), c = $('#msgCount');
  if (!ta || !c) return;
  const n = ta.value.length;
  c.textContent = n + ' / 1500';
  c.classList.toggle('warn', n > 1200 && n <= 1500);
  c.classList.toggle('over', n > 1500);
}
updateCount();

function showSent(where){
  $('#formBody').style.display = 'none';
  $('#sentBox').classList.add('on');
  $('#sentMsg').textContent = where === 'wa'
    ? 'Your message is ready in WhatsApp. If nothing opened, copy it below and send it any way you like.'
    : 'Your email app should have opened with the brief filled in. If nothing opened, copy it below and send it any way you like.';
}

if ($('#waBtn')) $('#waBtn').addEventListener('click', () => {
  if (!validate()){ firstProblem(); return; }
  window.open('https://wa.me/'+WHATSAPP+'?text='+encodeURIComponent(buildMessage()), '_blank', 'noopener');
  showSent('wa');
});
if ($('#mailBtn')) $('#mailBtn').addEventListener('click', () => {
  if (!validate()){ firstProblem(); return; }
  const subj = 'Project enquiry \u2014 '+([...picked].map(svcName).join(', ') || 'general');
  window.location.href = 'mailto:'+EMAIL+'?subject='+encodeURIComponent(subj)+'&body='+encodeURIComponent(buildMessage());
  showSent('mail');
});
if ($('#copyBtn')) $('#copyBtn').addEventListener('click', () => {
  const t = buildMessage(), btn = $('#copyBtn');
  const label = btn.querySelector('span') || btn;
  const done = () => { label.textContent = 'Copied'; setTimeout(() => { label.textContent = 'Copy the message'; }, 1800); };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done, done);
  else done();
});
if ($('#againBtn')) $('#againBtn').addEventListener('click', () => {
  $('#sentBox').classList.remove('on');
  $('#formBody').style.display = '';
});
if ($('#clearBtn')) $('#clearBtn').addEventListener('click', () => {
  picked.clear();
  $$('.pk').forEach(b => { b.classList.remove('on'); b.setAttribute('aria-pressed','false'); b.querySelector('.tick').textContent = ''; });
  $$('.mod').forEach(m => m.classList.remove('picked'));
  ['f_name','f_company','f_email','f_phone','f_msg'].forEach(id => { const e = document.getElementById(id); if (e) e.value = ''; });
  $$('.bad').forEach(e => { e.classList.remove('bad'); e.setAttribute('aria-invalid','false'); });
  $$('.err.on').forEach(e => e.classList.remove('on'));
  $$('.fld.ok').forEach(e => e.classList.remove('ok'));
  window.__firstBad = null;
  updateCount();
  updatePreview();
});
updatePreview();

/* ══════════════════════════════════════════════════════════
   9. SKILLS — orbiting technology ecosystem
   ══════════════════════════════════════════════════════════ */
const SKILLS = [
 ['p','Product &amp; strategy',[['BRD','hi'],['SRS','hi'],['GTM strategy','hi'],['TAM / SAM / SOM','hi'],
   ['Requirement workshops','hi'],['Competitive analysis','hi'],['Pitch decks','hi'],['QA &amp; bug tracking','hi']]],
 ['e','Languages',[['Python','hi'],['JavaScript','hi'],['Java','']]],
 ['e','Backend',[['Django','hi'],['Django REST Framework','hi'],['RESTful API design','hi'],['JWT Authentication','hi'],
   ['OTP Verification','hi'],['OOP','hi'],['SOLID','hi'],['Node.js','hi'],['Express.js','']]],
 ['e','Frontend',[['React.js','hi'],['React 18 + Vite','hi'],['HTML5','hi'],['CSS3','hi'],['Tailwind CSS','hi'],['Bootstrap','']]],
 ['e','Databases',[['PostgreSQL','hi'],['MySQL','hi'],['SQLite','hi'],['Django ORM','hi'],['Prisma','hi'],['MongoDB','']]],
 ['e','DevOps &amp; tools',[['Docker','hi'],['docker-compose','hi'],['Postman','hi'],['Git','hi'],['GitHub','hi'],['Linux (Ubuntu)','hi'],['CI/CD','']]],
 ['e','Data',[['Pandas','hi'],['NumPy','hi'],['Matplotlib','hi'],['BeautifulSoup','hi'],['Web scraping','hi'],['Scikit-Learn','']]],
 ['p','Domain',[['Procurement','hi'],['Freight &amp; container booking','hi'],['Truck dispatch','hi'],['CHA workflows','hi'],['GST logic','hi'],['ARC utilisation','hi']]]
];

(function ecosystem(){
  const orbit = $('#orbit'); if (!orbit) return;

  const svgNS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(svgNS, 'svg');
  svg.setAttribute('class','spokes');
  svg.setAttribute('viewBox','0 0 100 100');
  svg.setAttribute('preserveAspectRatio','none');
  orbit.appendChild(svg);

  const sats = [];
  SKILLS.forEach((g, i) => {
    const ang = (i / SKILLS.length) * Math.PI * 2 - Math.PI/2;
    const rx = 41, ry = 41;
    const x = 50 + Math.cos(ang) * rx;
    const y = 50 + Math.sin(ang) * ry;

    const line = document.createElementNS(svgNS,'line');
    line.setAttribute('x1','50'); line.setAttribute('y1','50');
    line.setAttribute('x2', x);   line.setAttribute('y2', y);
    svg.appendChild(line);

    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'sat ' + g[0];
    el.style.left = x + '%';
    el.style.top  = y + '%';
    el.style.transform = 'translate(-50%,-50%)';
    el.innerHTML = g[1];
    el.dataset.i = i;
    orbit.appendChild(el);
    sats.push({ el, line, group:g, ang, x, y });
  });

  const keyEl = $('#ecoKey'), chipEl = $('#ecoChips'), noteEl = $('#ecoNote'), cntEl = $('#ecoCount');
  let active = -1;

  function load(i){
    if (i === active) return;
    active = i;
    const g = SKILLS[i];
    keyEl.innerHTML = g[1].toUpperCase();
    const hi = g[2].filter(s => s[1] === 'hi').length;
    cntEl.textContent = g[2].length + ' ITEMS · ' + hi + ' SHIPPED';
    chipEl.innerHTML = g[2].map((s, n) =>
      '<b class="'+s[1]+'" style="animation-delay:'+(n*0.028)+'s">'+s[0]+'</b>').join('');
    noteEl.textContent = g[0] === 'p'
      ? 'Product side — what gets written before anyone opens an editor.'
      : 'Build side — highlighted items have shipped in production work.';

    sats.forEach((s, n) => {
      s.el.classList.toggle('on', n === i);
      s.el.classList.toggle('dim', s.group[0] !== g[0] && n !== i);
      s.line.classList.toggle('hot', n === i);
    });
    if (window.__scene) window.__scene.spawnPacket();
  }

  sats.forEach((s, i) => {
    s.el.addEventListener('pointerenter', () => { if (!isTouch) load(i); });
    s.el.addEventListener('focus', () => load(i));
    s.el.addEventListener('click', () => load(i));
  });
  orbit.addEventListener('pointerleave', () => {
    sats.forEach(s => { s.el.classList.remove('dim'); });
  });

  load(0);

  /* Below 900px the CSS lays the satellites out as a flat rack, so the
     orbital maths is both invisible and wasted work — skip it there. */
  const orbitMQ = window.matchMedia('(max-width:900px)');
  const isRack = () => orbitMQ.matches;

  if (!reduce){
    let vis = false, t0 = 0;
    if ('IntersectionObserver' in window){
      new IntersectionObserver(es => es.forEach(e => { vis = e.isIntersecting; }), { threshold:0.15 })
        .observe(orbit);
    } else vis = true;
    (function drift(now){
      if (vis && !isRack() && !document.hidden){
        t0 = now * 0.00007;
        sats.forEach(s => {
          const a = s.ang + t0;
          const x = 50 + Math.cos(a)*41, y = 50 + Math.sin(a)*41;
          s.el.style.left = x+'%'; s.el.style.top = y+'%';
          s.line.setAttribute('x2', x); s.line.setAttribute('y2', y);
        });
      }
      requestAnimationFrame(drift);
    })(0);
  }

  /* returning to a wide viewport restores the orbit cleanly */
  const onOrbitMQ = () => {
    if (isRack()) return;
    sats.forEach(s => {
      s.el.style.left = s.x + '%'; s.el.style.top = s.y + '%';
      s.el.style.transform = 'translate(-50%,-50%)';
    });
  };
  if (orbitMQ.addEventListener) orbitMQ.addEventListener('change', onOrbitMQ);
  else if (orbitMQ.addListener) orbitMQ.addListener(onOrbitMQ);
})();

/* ══════════════════════════════════════════════════════════
   10. EDUCATION — SPI as a depth chart
   ══════════════════════════════════════════════════════════ */
const SPI = [['SEM 1', 7.54], ['SEM 2', 7.89], ['SEM 3', 8.67], ['SEM 4', 8.89]];
(function spi(){
  const deck = $('#spiDeck'); if (!deck) return;
  const MIN = 7.0, MAX = 9.2;
  deck.innerHTML = SPI.map(s =>
    '<div class="bar" data-v="'+s[1]+'">'+
      '<span class="bar-v">'+s[1].toFixed(2)+'</span>'+
      '<span class="bar-col" style="--h:'+(((s[1]-MIN)/(MAX-MIN))*100)+'%"></span>'+
      '<span class="bar-k">'+s[0]+'</span>'+
    '</div>').join('');

  const bars = $$('#spiDeck .bar');
  function play(){
    bars.forEach((b, i) => {
      const col = b.querySelector('.bar-col');
      const h = col.style.getPropertyValue('--h');
      setTimeout(() => { col.style.height = h; b.classList.add('in'); }, reduce ? 0 : i*140);
    });
  }
  if ('IntersectionObserver' in window){
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting){ play(); io.unobserve(e.target); }
    }), { threshold:0.35 });
    io.observe(deck);
  } else play();
})();

/* ══════════════════════════════════════════════════════════
   11. REVEALS, COUNTERS, SCROLL-DRIVEN 3D STAGES
   ══════════════════════════════════════════════════════════ */
(function reveals(){
  const targets = $$('.shead, .roles > *, .filters, .modules, .engage, .console > *, .eco > *, .edu > *, .contact-in > *, .hero-side');
  targets.forEach(el => el.classList.add('r-el'));

  if ('IntersectionObserver' in window && !reduce){
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting){ e.target.classList.add('in'); io.unobserve(e.target); }
    }), { threshold:0.08, rootMargin:'0px 0px -60px 0px' });
    targets.forEach(el => io.observe(el));
  } else {
    targets.forEach(el => el.classList.add('in'));
  }

  /* number counters */
  const counters = $$('[data-count]');
  const run = el => {
    const to = parseFloat(el.dataset.count), dec = +(el.dataset.dec || 0), sfx = el.dataset.suffix || '';
    if (reduce){ el.textContent = to.toFixed(dec) + sfx; return; }
    const t0 = performance.now(), dur = 1300;
    const tick = now => {
      const k = Math.min(1, (now - t0)/dur), e2 = 1 - Math.pow(1-k, 3);
      el.textContent = (to*e2).toFixed(dec) + (k === 1 ? sfx : '');
      if (k < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  if ('IntersectionObserver' in window){
    const cio = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      cio.unobserve(e.target); run(e.target);
    }), { threshold:0.5 });
    counters.forEach(el => cio.observe(el));
  } else counters.forEach(el => el.textContent = el.dataset.count + (el.dataset.suffix || ''));
})();

/* section → 3D stage mapping */
(function stages(){
  const secs = $$('section[data-stage]');
  const apply = name => {
    if (window.__scene) window.__scene.setStage(name);
    if (window.__navActive) window.__navActive(name);
    if (window.__railActive) window.__railActive(name);
  };

  if (hasGSAP && typeof ScrollTrigger !== 'undefined'){
    secs.forEach(sec => {
      ScrollTrigger.create({
        trigger: sec, start:'top 55%', end:'bottom 45%',
        onEnter:     () => apply(sec.dataset.stage),
        onEnterBack: () => apply(sec.dataset.stage)
      });
    });
    /* typography drift: headings ease upward as their section scrolls */
    if (!reduce){
      $$('.stitle').forEach(h => {
        gsap.to(h, { yPercent:-14, ease:'none',
          scrollTrigger:{ trigger:h, start:'top 82%', end:'bottom top', scrub:0.7 } });
      });
    }
  } else if ('IntersectionObserver' in window){
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) apply(e.target.dataset.stage);
    }), { threshold:0.3 });
    secs.forEach(s => io.observe(s));
  }
})();

/* ══════════════════════════════════════════════════════════
   12. BOOT — loader, 3D assembly, hero reveal (~1.4s)
   ══════════════════════════════════════════════════════════ */
(function boot(){
  buildSteps();
  const scene = buildScene();
  window.__scene = scene;

  const loader = $('#loader'), fill = $('#loadFill'), stat = $('#loadStat');
  const steps = ['INITIALISING SYSTEM','BUILDING NODE GRAPH','LINKING PIPELINE','READY'];
  let i = 0;

  const advance = () => {
    i++;
    if (stat && steps[i]) stat.textContent = steps[i];
    if (fill) fill.style.width = Math.min(100, (i/(steps.length-1))*100) + '%';
  };
  if (fill) fill.style.transition = 'width .32s cubic-bezier(.22,.8,.28,1)';
  const iv = setInterval(() => { advance(); if (i >= steps.length-1) clearInterval(iv); }, 260);

  let done = false;
  const finish = () => {
    if (done) return; done = true;
    clearInterval(iv);
    if (fill) fill.style.width = '100%';
    if (loader) setTimeout(() => {
      loader.classList.add('gone');
      setTimeout(() => { loader.style.display = 'none'; }, 520);
    }, 120);

    if (scene) scene.intro();

    /* hero reveal — staged, quick */
    const items = $$('[data-r]').sort((a,b) => +a.dataset.r - +b.dataset.r);
    if (reduce || !hasGSAP){
      items.forEach(el => { el.style.opacity = 1; el.style.transform = 'none'; });
      $$('.hero-h1 .ln > span, .big .ln > span').forEach(s => { s.style.transform = 'none'; });
      return;
    }
    gsap.set(items, { opacity:0, y:22 });
    gsap.set('.hero-h1 .ln > span', { yPercent:110 });

    const tl = gsap.timeline({ defaults:{ ease:'power3.out' } });
    tl.to('.hero-h1 .ln > span', { yPercent:0, duration:.85, stagger:.085 }, 0.1)
      .to(items.filter(el => +el.dataset.r === 1), { opacity:1, y:0, duration:.5 }, 0.15)
      .to(items.filter(el => +el.dataset.r >= 5), { opacity:1, y:0, duration:.7, stagger:.075 }, 0.55);

    /* contact headline reveals on scroll */
    if (typeof ScrollTrigger !== 'undefined'){
      gsap.set('.big .ln > span', { yPercent:110 });
      gsap.to('.big .ln > span', { yPercent:0, duration:.9, stagger:.09, ease:'power3.out',
        scrollTrigger:{ trigger:'#contact', start:'top 72%' } });
      ScrollTrigger.refresh();
    }
  };

  if (document.readyState === 'complete') setTimeout(finish, 380);
  else window.addEventListener('load', () => setTimeout(finish, 260));
  /* hard cap so a slow font or CDN never traps the visitor */
  setTimeout(finish, 1900);
})();
