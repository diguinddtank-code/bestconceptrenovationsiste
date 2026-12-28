// A casa que sobe com o scroll, com o quadro de disjuntores como indice dos servicos.
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import quadros from './quadros.json';
export const STAGES = [
  // rotulo do disjuntor, titulo, texto, quadro final (0..1 da sequencia)
  ['remodel', 'Home remodels', 'Move a wall, add a room, open up the floor plan. It all starts with the framing.', .195],
  ['electric', 'Electric panels', 'New panels, clean runs and breakers you can actually read, done while the walls are open.', .295],
  ['drywall', 'Drywall', 'Hung, taped, mudded and sanded until you can’t find the seams.', .43],
  ['roof', 'Roofing', 'Decking first, then a roof built for San Antonio sun and hail.', .555],
  ['kitchen', 'Kitchens', 'Cabinets, counters and lighting laid out around the way you cook.', .69],
  ['bath', 'Bathrooms', 'Walk-in showers, tile and vanities, with the work behind the tile done right.', .805],
  ['outside', 'Decks and patios', 'Shade, boards and stone, so you get to use the yard too.', 1],
];
const dim = im => [im.naturalWidth || im.width, im.naturalHeight || im.height];
// desenho direto na placa de video: so duas texturas vivas, uma para quadro par e outra para impar
function placa(cv) {
  const gl = cv.getContext('webgl', { antialias: false, depth: false }); if (!gl) return null;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; }, pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 p;uniform vec2 s;varying vec2 v;void main(){v=vec2(p.x,-p.y)*s*.5+.5;gl_Position=vec4(p,0.,1.);}'));
  gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, 'precision mediump float;varying vec2 v;uniform sampler2D a,b;uniform float m;void main(){gl_FragColor=vec4(mix(texture2D(a,v).rgb,texture2D(b,v).rgb,m),1.);}'));
  gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null; gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'p'); gl.linkProgram(pr); gl.useProgram(pr); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const u = n => gl.getUniformLocation(pr, n), us = u('s'), um = u('m'), has = [-1, -1]; let W = 1, H = 1, lost = false; gl.uniform1i(u('a'), 0); gl.uniform1i(u('b'), 1);
  const tx = [null, null]; cv.addEventListener('webglcontextlost', () => { lost = true; });
  // textura nova a cada quadro, apagando a anterior na hora: reaproveitar fazia o driver da Intel guardar copias
  const up = (im, i) => { const q = i % 2; if (has[q] === i) return q; if (tx[q]) gl.deleteTexture(tx[q]); gl.activeTexture(gl.TEXTURE0 + q); gl.bindTexture(gl.TEXTURE_2D, tx[q] = gl.createTexture());
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); has[q] = i; return q; };
  return { size(w, h, d) { W = w; H = h; cv.width = w * d; cv.height = h * d; gl.viewport(0, 0, cv.width, cv.height); },
    draw(a, i, b, m) { if (lost) return; const q = up(a, i); if (b) up(b, i + 1); const [iw, ih] = dim(a), s = Math.max(W / iw, H / ih); gl.uniform2f(us, W / (iw * s), H / (ih * s)); gl.uniform1f(um, q ? 1 - m : m); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.flush(); } };
}
// sem WebGL, ou aberto direto do disco: canvas comum
function papel(cv) {
  const cx = cv.getContext('2d'); let W = 1, H = 1;
  const put = (im, a) => { const [iw, ih] = dim(im), s = Math.max(W / iw, H / ih), w = iw * s, h = ih * s; cx.globalAlpha = a; cx.drawImage(im, (W - w) / 2, (H - h) * .5, w, h); };
  return { size(w, h, d) { W = w; H = h; cv.width = w * d; cv.height = h * d; cx.setTransform(d, 0, 0, d, 0, 0); cx.imageSmoothingQuality = 'high'; }, draw(a, i, b, m) { put(a, 1); if (b) put(b, m); } };
}
export function house({ reduced }) {
  const sec = document.getElementById('build'), cv = document.getElementById('house'), web = location.protocol !== 'file:', tela = (web && placa(cv)) || papel(cv);
  const intro = sec.querySelector('.build-intro'), nm = document.getElementById('stageName'), tx = document.getElementById('stageText'), ol = document.getElementById('breakers');
  const first = [nm.textContent, tx.textContent];
  const mob = matchMedia('(max-aspect-ratio: 1/1)').matches, ids = quadros[mob ? 'm' : 'd'], N = ids.length, LAST = ids[N - 1], dir = mob ? 'assets/casa-m/' : 'assets/casa/';
  const raw = new Array(N), bm = new Array(N); let W = 0, H = 0, want = 0, shown = -1, cur = 0;
  // os quadros vem em 1280 px (720 no celular): pintar mais pixels que isso so gastaria a placa de video
  const size = () => { const r = cv.parentElement.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2, 1440 / r.width); W = r.width; H = r.height; tela.size(W, H, d); shown = -1; };
  size(); addEventListener('resize', size);
  // posicao 0..1 na obra -> posicao na lista (onde quase nada se move ha menos quadros)
  const at = p => { const g = p * LAST; let a = 0, b = N - 1; while (b - a > 1) { const m = (a + b) >> 1; ids[m] <= g ? a = m : b = m; } return a + Math.min(1, (g - ids[a]) / (ids[b] - ids[a])); };
  const near = i => { for (let d = 0; d < N; d++) { if (bm[i - d]) return i - d; if (bm[i + d]) return i + d; } return -1; };
  // entre dois quadros vizinhos, mistura: a camera anda sem degraus
  function draw(v) { const i = Math.floor(v), k = near(i); if (k < 0) return; const mix = k === i && bm[i + 1] ? Math.round((v - i) * 12) / 12 : 0, key = k + mix; if (key === shown) return; tela.draw(bm[k], k, mix ? bm[k + 1] : null, mix); shown = key; }

  // rede: primeiro um quadro a cada KEY (a casa ja responde), depois os vizinhos de onde a pessoa esta, por fim o resto
  // memoria: so os vizinhos ficam abertos; os outros esperam comprimidos
  const KEY = 9, NEAR = 7, key = i => i % KEY === 0 || i === N - 1; let phase = 0, net = 0, dec = 0;
  const pick = (ok, far) => { const c = Math.round(want); for (let d = 0; d <= far; d++) { if (c + d < N && ok(c + d)) return c + d; if (c - d >= 0 && ok(c - d)) return c - d; } return -1; };
  const src = i => dir + String(ids[i]).padStart(3, '0') + '.webp';
  const pic = u => new Promise((ok, no) => { const im = new Image(); im.onload = () => im.decode ? im.decode().then(() => ok(im), () => ok(im)) : ok(im); im.onerror = no; im.src = u; });
  function pull() { while (phase && net < 6) { let i = pick(i => !raw[i] && key(i), N); if (i < 0 && phase > 1) i = pick(i => !raw[i], N); if (i < 0) return; raw[i] = 1; net++; (web ? fetch(src(i)).then(r => { if (!r.ok) throw 0; return r.blob(); }) : Promise.resolve(src(i))).then(b => { raw[i] = b; }, () => { raw[i] = 2; }).then(() => { net--; pull(); open(); }); } }
  const open = () => { while (phase && dec < 3) { let i = pick(i => !bm[i] && raw[i] && raw[i] !== 1 && raw[i] !== 2, phase > 1 ? NEAR : 0); if (i < 0) i = pick(i => key(i) && !bm[i] && raw[i] && raw[i] !== 1 && raw[i] !== 2, N); if (i < 0) return; const b = raw[i]; bm[i] = null; raw[i] = 1; dec++;
    (typeof b === 'string' ? pic(b) : self.createImageBitmap ? createImageBitmap(b) : (u => pic(u).finally(() => URL.revokeObjectURL(u)))(URL.createObjectURL(b))).then(im => { bm[i] = im; raw[i] = b; shown = -1; }, () => { raw[i] = 2; }).then(() => { dec--; open(); }); } };
  const trim = () => { const c = Math.round(cur), w = Math.round(want); for (let i = 0; i < N; i++) if (bm[i] && !key(i) && Math.abs(i - c) > NEAR + 3 && Math.abs(i - w) > NEAR + 3) { bm[i].close?.(); bm[i] = undefined; } };
  const go = p => { if (p > phase) { phase = p; pull(); open(); } };
  // a abertura vem primeiro: os quadros-chave so descem com a pagina pronta, e o resto quando a pessoa comeca a rolar
  const arm = () => { (self.requestIdleCallback || (f => setTimeout(f, 300)))(() => go(1), { timeout: 1500 }); const io = new IntersectionObserver(e => { if (e[0].isIntersecting) { go(2); io.disconnect(); } }, { rootMargin: '60% 0px' }); io.observe(sec); };
  document.readyState === 'complete' ? arm() : addEventListener('load', arm);

  // disjuntores
  const n = STAGES.length, LEAD = .055, span = (1 - LEAD) / n;
  STAGES.forEach(([lb], i) => { const li = document.createElement('li'); li.innerHTML = `<button type="button" aria-label="${STAGES[i][1]}"><span class="bk"><i></i></span><span class="lb">${lb}</span></button>`; ol.append(li);
    li.firstChild.onclick = () => { const r = sec.getBoundingClientRect(), y = scrollY + r.top + (sec.offsetHeight - innerHeight) * (LEAD + span * (i + .84)); window.lenis ? window.lenis.scrollTo(y, { duration: Math.min(3.4, .9 + Math.abs(y - scrollY) / innerHeight * .42) }) : scrollTo({ top: y, behavior: reduced ? 'auto' : 'smooth' }); }; });
  const lis = [...ol.children]; let on = 0, stage = -1;
  function flip(k) { if (k === on) return; const dirUp = k > on; for (let i = 0; i < n; i++) { const was = i < on, is = i < k; if (was !== is) { const knob = lis[i].querySelector('i'), dl = dirUp ? (i - on) * .05 : 0; gsap.to(knob, { yPercent: is ? -106 : 0, duration: .34, ease: 'back.out(3.2)', delay: dl, overwrite: true }); gsap.fromTo(lis[i].querySelector('.bk'), { y: is ? -5 : 5 }, { y: 0, duration: .4, ease: 'elastic.out(1.1,.35)', delay: dl }); gsap.delayedCall(dl, () => lis[i].classList.toggle('on', is)); } } on = k; }
  function say(i) { if (i === stage) return; const go = i > stage; stage = i; const [t, d] = i < 0 ? first : [STAGES[i][1], STAGES[i][2]]; gsap.killTweensOf([nm, tx]);
    nm.textContent = t; tx.textContent = d; if (reduced) return;
    gsap.fromTo(nm, { fontStretch: go ? '50%' : '150%', opacity: 0 }, { fontStretch: '90%', opacity: 1, duration: .62, ease: 'back.out(1.8)' }); gsap.fromTo(tx, { y: 10, opacity: 0 }, { y: 0, opacity: 1, duration: .4, delay: .1, ease: 'power2.out' }); }
  gsap.set(nm, { fontStretch: '90%' });
  // cada etapa constroi em 72% do trecho e segura o quadro no resto, para dar tempo de olhar
  const frameAt = p => { if (p <= LEAD) return 0; const q = (p - LEAD) / span, i = Math.min(n - 1, Math.floor(q)), a = i ? STAGES[i - 1][3] : 0, b = STAGES[i][3], k = Math.min(1, (q - i) / .72); return a + (b - a) * k; };
  ScrollTrigger.create({ trigger: sec, start: 'top top', end: 'bottom bottom', onUpdate: s => { const p = s.progress; want = at(frameAt(p)); const q = (p - LEAD) / span, i = Math.min(n - 1, Math.floor(q)); say(p <= LEAD ? -1 : i); flip(p <= LEAD ? 0 : i + (q - i > .62 ? 1 : 0)); const f = Math.min(1, Math.max(0, p / (LEAD * 1.1))); intro.style.opacity = 1 - f; intro.style.transform = `translateY(${-f * 40}px)`; intro.style.visibility = f >= 1 ? 'hidden' : ''; } });
  // segue o scroll com amortecimento por tempo; parado, assenta num quadro inteiro e nitido
  let was = 0, still = 0, ran = 0; gsap.ticker.add((_, ms) => { const dt = Math.min(.1, ms / 1000); still = want === was ? still + dt : 0; was = want; const goal = still > .14 ? Math.round(want) : want; cur += (goal - cur) * (reduced ? 1 : 1 - Math.exp(-dt * 13)); if (Math.abs(goal - cur) < .02) cur = goal; draw(cur); if (phase && Math.abs(cur - ran) > .9) { ran = cur; trim(); open(); pull(); } });
}
