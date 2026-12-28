// Antes e depois: a serra do logo anda pela foto, gira com a velocidade do gesto e solta po de gesso.
import gsap from 'gsap';
export function saw({ reduced }) {
  const box = document.getElementById('cut'), blade = document.querySelector('#blade img'), cv = document.getElementById('dust'), cx = cv.getContext('2d'), range = document.getElementById('cutRange');
  const tb = box.querySelector('.cut-tag-b'), ta = box.querySelector('.cut-tag-a');
  let W = 0, H = 0, bw = 0, x = reduced ? 50 : 0, tx = x, rot = 0, vel = 0, seen = false, down = false, cut = false; const bits = [];
  const size = () => { const r = box.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2); bw = r.width; W = r.width * 1.6; H = r.height * 1.18; cv.width = W * d; cv.height = H * d; cx.setTransform(d, 0, 0, d, 0, 0); };
  size(); addEventListener('resize', size);
  const set = () => { box.style.setProperty('--x', x + '%'); tb.style.opacity = x > 27 ? 1 : 0; ta.style.opacity = x < 75 ? 1 : 0; }; set();
  const to = e => { const r = box.getBoundingClientRect(); tx = Math.max(0, Math.min(100, (e.clientX - r.left) / r.width * 100)); };
  box.addEventListener('pointerdown', e => { if (e.button) return; down = true; cut = true; gsap.killTweensOf(auto); if (e.pointerType === 'mouse') box.setPointerCapture(e.pointerId); to(e); });
  box.addEventListener('pointermove', e => { if (down) to(e); });
  const up = () => { down = false; }; addEventListener('pointerup', up); addEventListener('pointercancel', up);
  range.addEventListener('input', () => { cut = true; gsap.killTweensOf(auto); tx = +range.value; });
  const auto = { v: 0 }, tones = ['#d9c39a', '#c9ad7c', '#efe6d2', '#b8925c', '#f5f2ea'];
  new IntersectionObserver(e => { seen = e[0].isIntersecting; if (seen && !cut && !reduced && e[0].intersectionRatio > .4) { cut = true; gsap.to(auto, { v: 1, duration: 2.1, ease: 'power2.inOut', keyframes: { v: [0, .74, .5] }, onUpdate: () => { tx = auto.v * 100; } }); } }, { threshold: [0, .42] }).observe(box);
  let pt = performance.now();
  gsap.ticker.add(() => {
    const now = performance.now(), dt = Math.min(.05, (now - pt) / 1000); pt = now; if (!seen) return;
    const px = x; x += (tx - x) * (reduced ? 1 : Math.min(1, dt * 11)); const dx = (x - px) / 100 * bw, sp = Math.abs(dx) / Math.max(dt, .001);
    if (Math.abs(x - px) > .005) { set(); if (document.activeElement !== range) range.value = x; }
    if (reduced) return;
    const goal = 50 + Math.min(1500, sp * 3.2); vel += (goal - vel) * Math.min(1, dt * (goal > vel ? 9 : 1.6)); rot += vel * dt; blade.style.transform = `rotate(${rot}deg)`;
    const ox = bw * .3 + x / 100 * bw, oy = H / 1.18 * .6, R = blade.offsetWidth / 2;
    if (sp > 40) for (let i = 0; i < Math.min(9, sp / 70); i++) { const a = Math.PI * .5 + (Math.random() - .5) * 1.5, s = 90 + Math.random() * 330; bits.push({ x: ox + Math.cos(a) * R * .8, y: oy + Math.sin(a) * R * .85, vx: Math.cos(a) * s - Math.sign(dx) * 160, vy: Math.sin(a) * s * .35 - Math.random() * 150, l: 0, m: .7 + Math.random() * .8, w: 1 + Math.random() * 4.5, h: 1 + Math.random() * 1.8, r: Math.random() * 6, vr: (Math.random() - .5) * 22, c: tones[Math.random() * 5 | 0] }); }
    if (!bits.length) return; cx.clearRect(0, 0, W, H);
    for (let i = bits.length; i--;) { const b = bits[i]; b.l += dt; if (b.l > b.m || b.y > H) { bits.splice(i, 1); continue; } b.vy += 760 * dt; b.vx *= 1 - 1.6 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.r += b.vr * dt; cx.save(); cx.translate(b.x, b.y); cx.rotate(b.r); cx.globalAlpha = Math.min(1, (b.m - b.l) * 4); cx.fillStyle = b.c; cx.fillRect(-b.w / 2, -b.h / 2, b.w, b.h); cx.restore(); }
  });
}
