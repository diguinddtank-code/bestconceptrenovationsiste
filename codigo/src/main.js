import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { hero } from './hero.js';
import { house } from './house.js';
import { saw } from './saw.js';
import { lot, paintIn } from './lot.js';
import { form } from './form.js';
gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches, env = { reduced };

if (!reduced && matchMedia('(pointer: fine)').matches) {
  const lenis = window.lenis = new Lenis({ lerp: .1, wheelMultiplier: 1 });
  lenis.on('scroll', ScrollTrigger.update); gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0);
}
// links do menu: perto, desliza; longe, o rolo de tinta cobre a tela e ja abre no lugar certo
const jump = y => window.lenis ? window.lenis.scrollTo(y, { immediate: true, force: true }) : scrollTo({ top: y, behavior: 'instant' });
// a tinta e uma faixa pronta que desliza (240% da largura): so a placa de video trabalha
const SAI = -140 / 2.4;
let rolling = false; const wipe = document.createElement('div'); wipe.className = 'wipe'; wipe.setAttribute('aria-hidden', 'true'); wipe.innerHTML = '<i><b></b></i>'.repeat(3); document.body.append(wipe);
function roll(land) {
  if (rolling) return; rolling = true; const st = [...wipe.children], bs = st.map(s => s.firstChild), pos = v => ({ x: 0, xPercent: v * SAI / 100 }), dir = i => i % 2 ? -1 : 1; window.lenis?.stop();
  gsap.timeline({ onComplete: () => { rolling = false; gsap.set(wipe, { autoAlpha: 0 }); } }).set(wipe, { autoAlpha: 1 }).set(st, { scaleX: dir }).set(bs, pos(100))
    .to(bs, { ...pos(0), duration: .62, ease: 'power2.inOut', stagger: .09 })
    .add(() => { window.lenis?.start(); land(); ScrollTrigger.update(); }).set(st, { scaleX: i => -dir(i) }, '+=.12')
    .to(bs, { ...pos(100), duration: .7, ease: 'power2.inOut', stagger: .09 });
}
document.querySelectorAll('a[href^="#"]').forEach(a => a.addEventListener('click', e => { const t = document.querySelector(a.getAttribute('href')); if (!t) return; e.preventDefault();
  const goal = () => t.id === 'top' ? 0 : Math.round(scrollY + t.getBoundingClientRect().top), far = Math.abs(goal() - scrollY) / innerHeight; t.setAttribute('tabindex', '-1');
  if (reduced) jump(goal()); else if (far > 2.2) roll(() => jump(goal())); else window.lenis ? window.lenis.scrollTo(goal(), { duration: .8 + far * .35 }) : scrollTo({ top: goal(), behavior: 'smooth' });
  t.focus({ preventScroll: true }); }));

// cabecalho some ao descer e volta ao subir
let ly = 0; const top = document.querySelector('.top');
addEventListener('scroll', () => { const y = scrollY; if (Math.abs(y - ly) < 6) return; top.classList.toggle('up', y > ly && y > innerHeight * 1.1); ly = y; }, { passive: true });

// titulos esticam pelo eixo de largura da fonte, como fita metrica
const fitLines = () => document.querySelectorAll('.fit').forEach(h => { const max = h.parentElement.clientWidth; h.style.fontSize = ''; const ls = [...h.children]; let fs = parseFloat(getComputedStyle(h).fontSize); ls.forEach(l => { l.style.fontStretch = '100%'; l.style.fontSize = ''; }); const w = Math.max(...ls.map(l => l.offsetWidth)); if (w > max) { fs *= max / w; h.style.fontSize = fs + 'px'; } const goal = Math.min(max, Math.max(...ls.map(l => l.offsetWidth))); ls.forEach(l => { let lo = 50, hi = 150; for (let i = 0; i < 8; i++) { const m = (lo + hi) / 2; l.style.fontStretch = m + '%'; l.offsetWidth < goal ? lo = m : hi = m; } l.dataset.w = lo; l.style.fontStretch = lo + '%'; const miss = goal / l.offsetWidth; if (miss > 1.015) l.style.fontSize = miss + 'em'; }); });

document.fonts.ready.then(() => { fitLines(); ScrollTrigger.refresh(); if (!reduced) document.querySelectorAll('.fit').forEach(h => { gsap.fromTo([...h.children], { fontStretch: '50%' }, { fontStretch: (i, l) => l.dataset.w + '%', duration: 1.25, ease: 'elastic.out(1,.62)', stagger: .1, scrollTrigger: { trigger: h, start: 'top 84%', once: true } }); }); });
// as fotos descem uma tela e meia antes de aparecer: quando a revelacao toca, elas ja estao prontas
const soon = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; soon.unobserve(e.target); e.target.querySelectorAll('img[loading=lazy]').forEach(i => { i.loading = 'eager'; }); }), { rootMargin: '150% 0px' });
document.querySelectorAll('.shower,.lot,.quote,.foot').forEach(s => soon.observe(s));
addEventListener('resize', () => { clearTimeout(fitLines.t); fitLines.t = setTimeout(fitLines, 160); });

const boot = async () => {
  await hero(env).catch(e => console.warn('hero', e));
  house(env); saw(env);
  if (!reduced) { paintIn(document.querySelector('.stone .paintin')); if (matchMedia('(min-width: 821px)').matches) gsap.fromTo('.stone', { y: 70 }, { y: -46, ease: 'none', scrollTrigger: { trigger: '.shower', start: 'top bottom', end: 'bottom top', scrub: window.lenis ? true : .4 } }); }
  lot(env); form(env);
  const q = document.querySelector('.quote');
  if (reduced) q.classList.add('dry');
  else {
    const ks = [...q.querySelectorAll('.coats b')];
    gsap.timeline({ scrollTrigger: { trigger: q, start: 'top 78%', end: 'top 2%', scrub: window.lenis ? true : .4, onLeave: () => q.classList.add('dry'), onEnterBack: () => q.classList.remove('dry') } })
      .fromTo(ks, { x: 0, xPercent: SAI }, { xPercent: 0, duration: 1, ease: 'power1.inOut', stagger: .22 });
    const sawF = document.querySelector('.foot-saw'); gsap.to(sawF, { rotation: 1080, ease: 'none', scrollTrigger: { trigger: '.foot', start: 'top bottom', end: 'bottom bottom', scrub: 1.4 } });
  }
  ScrollTrigger.sort(); ScrollTrigger.refresh();
};
boot();
