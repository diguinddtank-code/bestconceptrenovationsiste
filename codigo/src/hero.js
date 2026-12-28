// A parede: o pincel deposita tinta fresca (R) e, ao secar (G), a tinta vira a sala pronta.
import { Renderer, Program, Mesh, Triangle, Texture, RenderTarget } from 'ogl';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import titulo from './titulo.json';

const VERT = `attribute vec2 uv;attribute vec2 position;varying vec2 v;void main(){v=uv;gl_Position=vec4(position,0.,1.);}`;
const STEP = `precision highp float;varying vec2 v;uniform sampler2D uPrev,uInk;uniform float uDry;
void main(){vec4 p=texture2D(uPrev,v);float ink=texture2D(uInk,v).a;float r=max(p.r,ink);float g=min(r,p.g+uDry*(.55+.45*r));gl_FragColor=vec4(r,g,0.,1.);}`;
const SHOW = `precision highp float;varying vec2 v;
uniform sampler2D uBefore,uAfter,uSign,uState;uniform vec2 uCover,uOff,uPx;uniform vec3 uRed;
float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
void main(){
  vec2 iuv=v*uCover+uOff;
  vec3 b=texture2D(uBefore,iuv).rgb,a=texture2D(uAfter,iuv).rgb;
  vec4 s=texture2D(uSign,v);
  b=mix(b,vec3(.17,.16,.17),s.r*.86);
  float wl=clamp(dot(a,vec3(.5,.3,.2))/.30,.72,1.12);
  a=mix(a,vec3(.975,.955,.91)*wl,s.g);
  vec4 st=texture2D(uState,v);
  float l=texture2D(uState,v-vec2(uPx.x*1.6,0.)).r,r=texture2D(uState,v+vec2(uPx.x*1.6,0.)).r;
  float d=texture2D(uState,v-vec2(0.,uPx.y*1.6)).r,u=texture2D(uState,v+vec2(0.,uPx.y*1.6)).r;
  vec3 n=normalize(vec3((l-r)*1.5,(d-u)*1.5,.62));
  float spec=pow(max(dot(n,normalize(vec3(-.42,.62,.66))),0.),26.);
  float cover=smoothstep(.26,.44,st.r);
  float dry=smoothstep(.2,.92,st.g+(st.r-.8)*.25);
  vec3 wet=uRed*(.72+.42*st.r)+(.05+.5*spec)*vec3(1.,.93,.9)*(.35+.65*st.r)-(1.-n.z)*.12;
  vec3 paint=mix(wet,a,dry);
  float edge=smoothstep(.2,.32,st.r)*(1.-smoothstep(.4,.62,st.r));
  paint=mix(paint,uRed*.72+spec*.4,edge*.55*(1.-dry*.35));
  gl_FragColor=vec4(mix(b*(1.-.22*smoothstep(.04,.3,st.r)*(1.-cover)),paint,cover),1.);
}`;

const img = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });

export async function hero({ reduced }) {
  const scene = document.getElementById('scene'), cv = document.getElementById('paint');
  const brush = document.getElementById('brush'), turn = document.getElementById('turn');
  const heroEl = scene.closest('.hero');
  let renderer;
  try { renderer = new Renderer({ canvas: cv, dpr: 1, alpha: false, antialias: false, powerPreference: 'high-performance' }); if (!renderer.gl) return; }
  catch (e) { return; }
  const gl = renderer.gl;
  // teto de pixels: tela grande nao custa mais que uma media; em placa fraca, cai mais um pouco sozinho
  let ease = 1; const dprOf = () => Math.min(devicePixelRatio || 1, 2, Math.sqrt(2.1e6 / (innerWidth * innerHeight))) * ease;
  await document.fonts.load('40px Reenie').catch(() => {});

  // aberto direto do disco (file://) o WebGL nao aceita imagens soltas: usa a copia embutida
  if (location.protocol === 'file:' && !window.BCR_IMG) await new Promise(ok => { const s = document.createElement('script'); s.src = 'assets/parede-offline.js'; s.onload = s.onerror = ok; document.head.append(s); });
  const src = n => (window.BCR_IMG && window.BCR_IMG[n]) || `assets/${n}.webp`;
  const sets = {};
  const load = async p => sets[p] ||= await Promise.all([img(src('hero-before' + p)), img(src('hero-after' + p))]);

  const tex = () => new Texture(gl, { generateMipmaps: false, minFilter: gl.LINEAR, flipY: true });
  const tB = tex(), tA = tex(), tS = tex(), tI = tex();
  tI.premultiplyAlpha = false;
  const geo = new Triangle(gl);
  const ink = document.createElement('canvas'), ix = ink.getContext('2d', { willReadFrequently: false });
  let W = 0, H = 0, mw = 0, mh = 0, rt = null, view = null;
  const step = new Program(gl, { vertex: VERT, fragment: STEP, uniforms: { uPrev: { value: null }, uInk: { value: tI }, uDry: { value: 0 } }, depthTest: false });
  const show = new Program(gl, { vertex: VERT, fragment: SHOW, uniforms: { uBefore: { value: tB }, uAfter: { value: tA }, uSign: { value: tS }, uState: { value: null }, uCover: { value: [1, 1] }, uOff: { value: [0, 0] }, uPx: { value: [1, 1] }, uRed: { value: [.545, .078, .094] } }, depthTest: false });
  const mStep = new Mesh(gl, { geometry: geo, program: step }), mShow = new Mesh(gl, { geometry: geo, program: show });

  // ---- letreiro: no gesso e um risco de lapis; na parede pronta e letra pintada
  const sign = document.createElement('canvas'), sx = sign.getContext('2d');
  const topOf = P => (document.querySelector('.brand').offsetHeight || 96) + (P ? 18 : Math.max(20, H * .035));
  function drawSign(P) {
    const k = Math.min(renderer.dpr, 2); sign.width = W * k; sign.height = H * k; sx.setTransform(k, 0, 0, k, 0, 0); sx.clearRect(0, 0, W, H);
    const { iw, ih, ox, oy } = view, X = u => u * iw - ox, Y = u => u * ih - oy;
    const cap = titulo.cap;
    const pad = Math.max(18, Math.min(64, W * .042)), topPad = topOf(P);
    const right = P ? X(.885) : Math.min(X(.885), W - pad), lamp = P ? Y(.425) : Y(.43), counter = Y(P ? .585 : .6);
    const wMax = right - pad;
    const bottom = P ? lamp + 8 : lamp + (counter - lamp) * .12;
    // em pe: duas ou quatro linhas, vale a que der a letra maior
    const { L, lead, unitsH, k1 } = (P ? ['port', 'land'] : ['land']).map(q => { const L = titulo[q], lead = q === 'port' ? 1.57 : 1.6, unitsH = cap * (lead * (L.lines.length - 1) + 1); return { L, lead, unitsH, k1: Math.min(wMax / L.w, Math.max(80, bottom - topPad) / unitsH) }; }).sort((a, b) => b.k1 - a.k1)[0];
    const x0 = P ? pad : Math.max(pad, X(.045)), y0 = topPad + cap * k1;
    view.sign = { x: x0, y: topPad, w: L.w * k1, h: unitsH * k1 };
    const paths = L.lines.map(l => new Path2D(l.d));
    // canal vermelho = lapis
    sx.lineJoin = 'round'; sx.strokeStyle = '#f00'; sx.fillStyle = '#f00';
    const rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(11);
    const pline = (x1, y1, x2, y2, w = 1, a = .6) => { sx.globalAlpha = a; sx.lineWidth = w; sx.beginPath(); const N = Math.max(2, Math.hypot(x2 - x1, y2 - y1) / 40 | 0); for (let i = 0; i <= N; i++) { const t = i / N; sx.lineTo(x1 + (x2 - x1) * t + (rnd() - .5) * .9, y1 + (y2 - y1) * t + (rnd() - .5) * .9); } sx.stroke(); };
    L.lines.forEach((l, i) => { const y = y0 + i * cap * lead * k1; pline(x0 - 22, y, x0 + L.w * k1 + 30, y, 1, .5); pline(x0 - 14, y - cap * k1, x0 + L.w * k1 + 20, y - cap * k1, 1, .38); });
    paths.forEach((p, i) => {
      for (let q = 0; q < 3; q++) { sx.save(); sx.translate(x0 + (rnd() - .5) * 2.2, y0 + i * cap * lead * k1 + (rnd() - .5) * 2.2); sx.scale(k1, k1); sx.globalAlpha = q ? .42 : .95; sx.lineWidth = (q ? 1 : 2.1) / k1; sx.stroke(p); sx.restore(); }
      sx.save(); sx.translate(x0, y0 + i * cap * lead * k1); sx.scale(k1, k1); sx.clip(p); sx.scale(1 / k1, 1 / k1); // hachura
      sx.globalAlpha = .2; sx.lineWidth = 1; for (let hx = -H; hx < L.w * k1 + H; hx += 7) { sx.beginPath(); sx.moveTo(hx, 40); sx.lineTo(hx + cap * k1 * .7, -cap * k1 * 1.35); sx.stroke(); } sx.restore();
    });
    const note = (t, x, y, s, r = 0) => { sx.save(); sx.translate(x, y); sx.rotate(r); sx.globalAlpha = .92; sx.font = `${s}px Reenie`; sx.fillText(t, 0, 0); sx.restore(); };
    const fs = Math.max(24, Math.min(40, W * .026));
    if (P) { note('light here', X(.25), Y(.478), fs, -.04); note('sink', X(.53), Y(.648), fs, .03); }
    else { note('light here', X(.145), Y(.515), fs, -.05); note('sink goes here', X(.5), Y(.6), fs, -.02); }
    // canal verde = tinta branca
    sx.globalAlpha = 1; sx.globalCompositeOperation = 'lighter'; sx.fillStyle = '#0f0';
    paths.forEach((p, i) => { sx.save(); sx.translate(x0, y0 + i * cap * lead * k1); sx.scale(k1, k1); sx.fill(p); sx.restore(); });
    sx.globalCompositeOperation = 'source-over';
    tS.image = sign; tS.needsUpdate = true;
  }

  // ---- o logo mora na parede: colorido no gesso; a tinta o cobre e ele seca como letreiro branco
  const brand = scene.querySelector('.brand img'), mk = document.createElement('canvas'), tm = document.createElement('canvas'), dm = document.createElement('canvas');
  const mx = mk.getContext('2d'), tx = tm.getContext('2d'), dx = dm.getContext('2d'); let B = null;
  const lg = await Promise.all([img('assets/logo.webp'), img('assets/logo-tinta.webp')]).catch(() => null);
  if (lg) { mk.setAttribute('aria-hidden', 'true'); brand.after(mk); }
  function sizeMark() {
    if (!lg) return; const r = brand.getBoundingClientRect(), s = scene.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2); if (!r.width) return;
    B = { x: r.left - s.left, y: r.top - s.top, w: r.width, h: r.height }; mk.width = tm.width = Math.round(B.w * d); mk.height = tm.height = Math.round(B.h * d); dm.width = Math.round(B.w / 2); dm.height = Math.round(B.h / 2);
    mx.imageSmoothingQuality = tx.imageSmoothingQuality = 'high'; drawMark(1); brand.style.opacity = 0;
  }
  function drawMark(a) {
    if (!B) return; const k = mw / W, q = [B.x * k, B.y * k, B.w * k, B.h * k], w = mk.width, h = mk.height;
    dx.globalAlpha = a; dx.drawImage(ink, ...q, 0, 0, dm.width, dm.height);
    tx.globalCompositeOperation = 'copy'; tx.drawImage(lg[1], 0, 0, w, h); tx.globalCompositeOperation = 'destination-in'; tx.drawImage(dm, 0, 0, w, h);
    mx.globalCompositeOperation = 'copy'; mx.drawImage(lg[0], 0, 0, w, h); mx.globalCompositeOperation = 'destination-out'; mx.drawImage(ink, ...q, 0, 0, w, h);
    mx.globalCompositeOperation = 'source-over'; mx.drawImage(tm, 0, 0);
  }

  let P = null, dirty = true;
  async function resize() {
    const r = scene.getBoundingClientRect(); W = Math.round(r.width); H = Math.round(r.height);
    const p = innerWidth / innerHeight <= 1; const [b, a] = await load(p ? '-p' : '');
    renderer.dpr = dprOf(); renderer.setSize(W, H); cv.style.width = cv.style.height = '';
    if (P !== p) { tB.image = b; tA.image = a; tB.needsUpdate = tA.needsUpdate = true; P = p; }
    const s = Math.max(W / b.naturalWidth, H / b.naturalHeight), iw = b.naturalWidth * s, ih = b.naturalHeight * s;
    const ax = p ? .62 : .5, ay = p ? .8 : .3, ox = (iw - W) * ax; let oy = (ih - H) * ay;
    // quase quadrada: desce o corte para o titulo caber entre o logo e a luminaria
    if (p) oy = Math.min(oy, Math.max(0, ih * .425 + 8 - topOf(p) - 2.6 * titulo.cap * W * .84 / titulo.land.w)); view = { iw, ih, ox, oy };
    show.uniforms.uCover.value = [W / iw, H / ih]; show.uniforms.uOff.value = [ox / iw, 1 - (oy + H) / ih];
    drawSign(p);
    const k = Math.min(1, 1100 / Math.max(W, H)), nw = Math.round(W * k), nh = Math.round(H * k);
    if (nw !== mw || nh !== mh) {
      const keep = mw ? (() => { const c = document.createElement('canvas'); c.width = mw; c.height = mh; c.getContext('2d').drawImage(ink, 0, 0); return c; })() : null;
      mw = nw; mh = nh; ink.width = mw; ink.height = mh; if (keep) ix.drawImage(keep, 0, 0, mw, mh);
      const o = { width: mw, height: mh, depth: false, minFilter: gl.LINEAR, magFilter: gl.LINEAR };
      rt = [new RenderTarget(gl, o), new RenderTarget(gl, o)]; tI.image = ink; tI.needsUpdate = true;
      for (const t of rt) { gl.bindFramebuffer(gl.FRAMEBUFFER, t.buffer); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); } gl.bindFramebuffer(gl.FRAMEBUFFER, null); renderer.state.framebuffer = null;
      show.uniforms.uPx.value = [1 / mw, 1 / mh];
    }
    sizeMark(); wakeT = 2.5; dirty = true;
  }

  // ---- cerdas: uma linha de pelos com cargas diferentes, carimbada na direcao do gesto
  const stamps = [0, 1, 2].map(seed => { const c = document.createElement('canvas'); c.width = 10; c.height = 256; const x = c.getContext('2d'); let s = 77 + seed * 991; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let y = 0; y < 256;) { const h = 1 + r() * 3.4, e = Math.min(y, 256 - y) / 256; let a = .5 + r() * .5; if (e < .05) a *= r() < .5 ? 0 : .5; else if (e < .13) a *= r() < .3 ? 0 : .8; else if (r() < .035) a = .1; x.fillStyle = `rgba(255,255,255,${a})`; x.fillRect(0, y, 10, h); y += h; } return c; });
  let acc = 0;
  function dab(x0, y0, x1, y1, w) {
    const k = mw / W; const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy); if (L < .4) return;
    const a = Math.atan2(dy, dx), st = 2.2 / k; let t = acc;
    while (t < L) { const q = t / L; ix.save(); ix.translate((x0 + dx * q) * k, (y0 + dy * q) * k); ix.rotate(a); ix.drawImage(stamps[0], -4, -w * k / 2, 8, w * k); ix.restore(); t += st; }
    acc = t - L; dirty = true; wakeT = 2.6;
  }

  // ---- o pincel (imagem) segue a ponta e se inclina com a velocidade
  const pos = { x: 0, y: 0, r: 18 }; let tr = 18, last = null;
  const place = () => { const bw = brush.offsetWidth, bh = brush.offsetHeight; brush.style.transform = `translate3d(${pos.x - bw / 2}px,${pos.y - bh * .96}px,0) rotate(${pos.r}deg)`; };
  const widthOf = () => Math.max(74, brush.offsetWidth * .98);
  function moveTo(x, y, paint, w = widthOf()) {
    if (last) { const dx = x - last.x, dy = y - last.y, d = Math.hypot(dx, dy);
      if (d > .3) { const lean = 64 * Math.tanh(dx / 9) + (dy < 0 ? 0 : Math.sign(dx || 1) * Math.min(26, dy * 1.4)); tr += (lean - tr) * Math.min(1, d / 60); if (paint) dab(last.x, last.y, x, y, w); } }
    last = { x, y }; pos.x = x; pos.y = y;
  }

  // ---- laco
  let wakeT = 2.5, rush = 0, rested = false, uw = 0, u = 0, row = -1, covering = false, seen = true, cur = 0, prevT = performance.now();
  let slow = 0;
  function frame() {
    const now = performance.now(), real = (now - prevT) / 1000, dt = Math.min(.12, real); prevT = now;
    if (!seen || !rt) return;
    if (wakeT > 0 && real < .25) { slow = Math.max(0, slow + (real > .027 ? 1 : -.6)); if (slow > 14 && ease > .55) { ease *= .72; slow = -20; renderer.dpr = dprOf(); renderer.setSize(W, H); cv.style.width = cv.style.height = ''; drawSign(P); } }
    if (uw > 0) cover(dt);
    pos.r += (tr - pos.r) * Math.min(1, dt * 9); if (!busy) tr += (16 - tr) * Math.min(1, dt * 2.2); place();
    if (wakeT <= 0) { if (!rested) { rested = true; drawMark(1); } return; } wakeT -= dt; rested = false;
    drawMark(rush > 0 ? 1 : 1 - Math.exp(-dt * 2.3));
    if (dirty) { tI.needsUpdate = true; dirty = false; }
    step.uniforms.uPrev.value = rt[cur].texture; step.uniforms.uDry.value = rush > 0 ? (rush--, 1) : dt * 1.35; renderer.render({ scene: mStep, target: rt[1 - cur] }); cur = 1 - cur;
    show.uniforms.uState.value = rt[cur].texture; renderer.render({ scene: mShow });
  }
  let busy = false;
  await resize();
  frame(); scene.classList.add('on'); gsap.ticker.add(frame);
  new IntersectionObserver(e => { seen = e[0].isIntersecting; prevT = performance.now(); }).observe(scene);
  let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(resize, 140); });

  if (reduced) { ix.fillStyle = '#fff'; ix.fillRect(0, 0, mw, mh); dirty = true; wakeT = 3; rush = 8; return; }

  // ---- demonstracao: o mesmo traco do C do logo, do cabo da furadeira ate o pincel
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  svg.setAttribute('d', 'M392 176C330 190 262 262 247 306C240 330 262 334 290 318C336 290 384 236 386 188C386 156 354 142 310 150C214 168 92 268 40 372C6 440 8 486 62 496C120 504 176 486 236 446');
  const len = svg.getTotalLength(), demo = { t: 0 }; let userPainted = false, demoDone = false;
  const map = p => { const bx = P ? [.06, .97] : [.12, .84], by = P ? [.13, .9] : [.12, .9]; return [W * (bx[0] + (p.x - 8) / 384 * (bx[1] - bx[0])), H * (by[0] + (p.y - 143) / 361 * (by[1] - by[0]))]; };
  const start = map(svg.getPointAtLength(0)); last = null; moveTo(W + 160, H * .1, false);
  busy = true;
  const tl = gsap.timeline({ delay: .35 });
  const inn = { x: W + 160, y: H * .02 };
  tl.set(brush, { opacity: 1 })
    .to(inn, { x: start[0], y: start[1], duration: .8, ease: 'power3.out', onUpdate: () => moveTo(inn.x, inn.y, false) })
    .to(demo, { t: 1, duration: P ? 2.7 : 3.1, ease: 'sine.inOut', onUpdate: () => { const u0 = demo.u || 0, n = Math.max(1, Math.ceil((demo.t - u0) / .003)); for (let i = 1; i <= n; i++) { const u = u0 + (demo.t - u0) * i / n, [x, y] = map(svg.getPointAtLength(u * len)); moveTo(x, y, true, widthOf() * (.8 + .32 * Math.sin(u * Math.PI))); } demo.u = demo.t; } })
    .add(() => { demoDone = true; busy = false; const e = { x: last.x, y: last.y }, to = P ? [W * .8, H * .52] : [W * .9, H * .66]; tl2 = gsap.to(e, { x: to[0], y: to[1], duration: 1, ease: 'power3.inOut', onUpdate: () => moveTo(e.x, e.y, false) }); gsap.to(turn, { opacity: 1, duration: .5, delay: .7 }); }, '+=.05');
  let tl2 = null;
  const stopDemo = () => { tl.kill(); tl2?.kill(); demoDone = true; gsap.set(brush, { opacity: 1 }); gsap.to(turn, { opacity: 0, duration: .25, overwrite: true }); };

  // ---- a mao do visitante
  let down = false, box = null;
  const at = e => { box = scene.getBoundingClientRect(); return [e.clientX - box.left, e.clientY - box.top]; };
  scene.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') scene.classList.add('fine'); });
  scene.addEventListener('pointerleave', () => { if (!down) { busy = false; last = last && { ...last }; entered = false; } });
  let entered = false;
  scene.addEventListener('pointerdown', e => { if (e.button) return; down = true; busy = true; if (!demoDone) stopDemo(); else { tl2?.kill(); gsap.to(turn, { opacity: 0, duration: .25 }); } const [x, y] = at(e); last = null; moveTo(x, y, false); moveTo(x + 1.5, y + .5, true); userPainted = true; });
  addEventListener('pointermove', e => {
    if (!seen || covering) return; if (e.pointerType !== 'mouse' && !down) return;
    if (e.pointerType === 'mouse' && !down && e.target !== scene && !scene.contains(e.target)) return;
    if (!demoDone) { if (e.pointerType === 'mouse' && !down) return; stopDemo(); }
    const [x, y] = at(e); if (!entered) { entered = true; tl2?.kill(); if (!down) last = null; }
    busy = true; const evs = e.getCoalescedEvents?.() || [e]; for (const c of evs.length ? evs : [e]) { moveTo(c.clientX - box.left, c.clientY - box.top, true); } userPainted = true;
    if (turn.style.opacity !== '0') gsap.to(turn, { opacity: 0, duration: .25, overwrite: true });
  });
  const up = () => { down = false; busy = false; }; addEventListener('pointerup', up); addEventListener('pointercancel', up);

  // ---- rolar a pagina termina a obra: passadas largas ate cobrir tudo.
  // o scroll so diz ate onde ir; o pincel desliza ate la no proprio ritmo, sem degraus
  const rowsOf = () => P ? 6 : 4;
  function cover(dt) {
    const rows = rowsOf(); if (uw - u < .002) { if (busy && !down) busy = false; if (u >= rows - .003) { covering = false; if (!fin) { finish(); leave(); } } return; }
    covering = busy = true; let to = u + (uw - u) * (1 - Math.exp(-dt * 8)); if (uw - to < .004) to = uw;
    const n = Math.max(1, Math.ceil((to - u) / .02)), u0 = u, rh = H / rows;
    for (let i = 1; i <= n; i++) { const v = u0 + (to - u0) * i / n, r = Math.min(rows - 1, Math.floor(v)), q = v - r, e = q + .45 * (q * q * (3 - 2 * q) - q), k = r % 2 ? 1 - e : e, y = rh * (r + .5);
      if (r !== row) { row = r; last = null; } moveTo(-60 + (W + 120) * k, y + rh * .12 * (r % 2 ? 2 * e - 1 : 1 - 2 * e), true, rh * 1.42); }
    u = to;
  }
  // ultima demao: fecha os fiapos que sobraram entre as cerdas
  let fin = false; const finish = () => { if (fin) return; fin = true; gsap.to({}, { duration: 1.1, onUpdate: () => { ix.fillStyle = 'rgba(255,255,255,.07)'; ix.fillRect(0, 0, mw, mh); dirty = true; wakeT = 2.6; }, onComplete: () => { ix.fillStyle = '#fff'; ix.fillRect(0, 0, mw, mh); dirty = true; wakeT = 2.6; } }); };
  heroEl.classList.add('long'); let told = false;
  ScrollTrigger.create({ trigger: heroEl, start: 'top top', end: () => '+=' + innerHeight * .95, invalidateOnRefresh: true, onUpdate: s => {
    if (s.progress < .012) return; uw = Math.max(uw, Math.min(1, s.progress / .84) * rowsOf());
    if (!told) { told = true; stopDemo(); tl2 = null; gsap.to(turn, { opacity: 0, duration: .2, overwrite: true }); } } });
  // obra pronta: o pincel sai de cena (e volta se o visitante quiser pintar)
  function leave() { const e = { x: last?.x ?? pos.x, y: last?.y ?? pos.y }, side = e.x < W / 2 ? -1 : 1; tl2 = gsap.to(e, { x: side < 0 ? -brush.offsetHeight : W + brush.offsetHeight, y: e.y + 60, duration: .8, ease: 'power2.in', onUpdate: () => moveTo(e.x, e.y, false) }); }
  // a proxima cena sobe por cima e a parede recua mais devagar
  gsap.to(heroEl.querySelector('.hero-stick'), { yPercent: -24, ease: 'none', scrollTrigger: { trigger: '.build', start: 'top bottom', end: 'top top', scrub: true } });
}
