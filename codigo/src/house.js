// A casa que sobe com o scroll, com o quadro de disjuntores como indice dos servicos.
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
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
export function house({ reduced }) {
  const sec = document.getElementById('build'), cv = document.getElementById('house'), cx = cv.getContext('2d');
  const intro = sec.querySelector('.build-intro'), nm = document.getElementById('stageName'), tx = document.getElementById('stageText'), ol = document.getElementById('breakers');
  const first = [nm.textContent, tx.textContent];
  const mob = matchMedia('(max-aspect-ratio: 1/1)').matches, N = mob ? 73 : 144, dir = mob ? 'assets/casa-m/' : 'assets/casa/';
  const fr = new Array(N); let W = 0, H = 0, want = 0, shown = -1, cur = 0;
  const size = () => { const r = cv.parentElement.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2); W = r.width; H = r.height; cv.width = W * d; cv.height = H * d; cx.setTransform(d, 0, 0, d, 0, 0); cx.imageSmoothingQuality = 'high'; shown = -1; };
  size(); addEventListener('resize', size);
  const near = i => { for (let d = 0; d < N; d++) { if (fr[i - d]?.ok) return i - d; if (fr[i + d]?.ok) return i + d; } return -1; };
  const put = (im, a) => { const s = Math.max(W / im.naturalWidth, H / im.naturalHeight), w = im.naturalWidth * s, h = im.naturalHeight * s; cx.globalAlpha = a; cx.drawImage(im, (W - w) / 2, (H - h) * .5, w, h); };
  // entre dois quadros vizinhos, mistura: a camera anda sem degraus
  function draw(v) { const i = Math.floor(v), k = near(i); if (k < 0) return; const mix = k === i && fr[i + 1]?.ok ? Math.round((v - i) * 12) / 12 : 0, key = k + mix; if (key === shown) return; put(fr[k], 1); if (mix) put(fr[k + 1], mix); shown = key; }
  // carrega do grosso ao fino: a casa ja responde ao scroll antes de tudo chegar
  let started = false;
  const get = i => new Promise(ok => { if (fr[i]) return ok(); const im = new Image(); fr[i] = im; im.decoding = 'async'; im.onload = () => { const go = () => { im.ok = true; shown = -1; ok(); }; im.decode ? im.decode().then(go, go) : go(); }; im.onerror = ok; im.src = dir + String(i).padStart(3, '0') + '.webp'; });
  async function load() { if (started) return; started = true; const q = []; for (const s of [16, 8, 4, 2, 1]) for (let i = 0; i < N; i += s) if (!q.includes(i)) q.push(i); q.splice(1, 0, N - 1); await get(0); let n = 0; const run = async () => { while (n < q.length) await get(q[n++]); }; for (let i = 0; i < 8; i++) run(); }
  const arm = () => new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { load(); o.disconnect(); } }, { rootMargin: '220% 0px' }).observe(sec);
  document.readyState === 'complete' ? arm() : addEventListener('load', () => setTimeout(arm, 250));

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
  ScrollTrigger.create({ trigger: sec, start: 'top top', end: 'bottom bottom', onUpdate: s => { const p = s.progress; want = frameAt(p) * (N - 1); const q = (p - LEAD) / span, i = Math.min(n - 1, Math.floor(q)); say(p <= LEAD ? -1 : i); flip(p <= LEAD ? 0 : i + (q - i > .62 ? 1 : 0)); const f = Math.min(1, Math.max(0, p / (LEAD * 1.1))); intro.style.opacity = 1 - f; intro.style.transform = `translateY(${-f * 40}px)`; intro.style.visibility = f >= 1 ? 'hidden' : ''; } });
  // segue o scroll com amortecimento por tempo; parado, assenta num quadro inteiro e nitido
  let was = 0, still = 0; gsap.ticker.add((_, ms) => { const dt = Math.min(.1, ms / 1000); still = want === was ? still + dt : 0; was = want; const goal = still > .14 ? Math.round(want) : want; cur += (goal - cur) * (reduced ? 1 : 1 - Math.exp(-dt * 13)); if (Math.abs(goal - cur) < .02) cur = goal; draw(cur); });
}
