// Do terreno as portas: fotos reais penduradas pela linha do chao. A linha de giz estala quando a secao entra.
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
export function paintIn(el, trigger, extra = {}) { return gsap.fromTo(el, { maskPosition: '100% 0', webkitMaskPosition: '100% 0' }, { maskPosition: '0% 0', webkitMaskPosition: '0% 0', duration: 1.15, ease: 'power2.inOut', scrollTrigger: { trigger: trigger || el, start: 'top 78%', once: true, ...extra } }); }
export function lot({ reduced }) {
  const sec = document.querySelector('.lot'), stick = sec.querySelector('.lot-stick'), track = document.getElementById('lotTrack'), svg = document.getElementById('chalk'), ps = svg.querySelectorAll('path');
  const st = { a: 0, t: 0 }; let w = 0;
  const line = () => { let d = `M0 60`; const n = 90; for (let i = 1; i <= n; i++) { const u = i / n, y = 60 + st.a * Math.sin(u * Math.PI * 7) * Math.sin(st.t * 38) * (1 - Math.abs(u - .22) * .7); d += `L${(u * w).toFixed(1)} ${y.toFixed(2)}`; } ps.forEach(p => p.setAttribute('d', d)); };
  const size = () => { w = track.scrollWidth; svg.setAttribute('viewBox', `0 0 ${w} 120`); line(); }; size(); addEventListener('resize', size); addEventListener('load', size);
  const shots = [...track.querySelectorAll('.shot')];
  if (reduced) { stick.style.overflowX = 'auto'; return; }
  gsap.set(svg, { clipPath: 'inset(0 100% 0 0)' });
  const snap = () => gsap.timeline().to(svg, { clipPath: 'inset(-60px 0% -60px 0)', duration: .9, ease: 'power3.in' }).set(st, { a: 34, t: 0 }).to(st, { t: 1.1, duration: 1.1, ease: 'none', onUpdate: line }).to(st, { a: 0, duration: 1.1, ease: 'expo.out' }, '<').add(line);
  ScrollTrigger.create({ trigger: sec, start: 'top 45%', once: true, onEnter: snap });
  const mm = gsap.matchMedia();
  mm.add('(min-width: 821px) and (min-aspect-ratio: 1/1)', () => {
    const dist = () => Math.max(0, track.scrollWidth - innerWidth), tall = () => { sec.style.height = stick.offsetHeight + dist() * 1.05 + 'px'; }; tall(); ScrollTrigger.addEventListener('refreshInit', tall);
    const tw = gsap.to(track, { x: () => -dist(), ease: 'none', scrollTrigger: { trigger: sec, start: 'top top', end: () => '+=' + dist() * 1.05, scrub: window.lenis ? true : .4, invalidateOnRefresh: true } });
    shots.forEach((s, i) => { const m = s.querySelector('.paintin'), c = s.querySelector('figcaption'); paintIn(m, s, { containerAnimation: tw, start: 'left 86%' }); gsap.from(c, { opacity: 0, x: -14, duration: .5, scrollTrigger: { trigger: s, containerAnimation: tw, start: 'left 62%', once: true } });
      const im = s.querySelector('img'); gsap.fromTo(im, { xPercent: -5 }, { xPercent: 5, ease: 'none', scrollTrigger: { trigger: s, containerAnimation: tw, start: 'left right', end: 'right left', scrub: true } }); });
    return () => { ScrollTrigger.removeEventListener('refreshInit', tall); sec.style.height = ''; };
  });
  mm.add('(max-width: 820px), (max-aspect-ratio: 1/1)', () => {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); gsap.fromTo(e.target.querySelector('.paintin'), { maskPosition: '100% 0', webkitMaskPosition: '100% 0' }, { maskPosition: '0% 0', webkitMaskPosition: '0% 0', duration: 1, ease: 'power2.inOut' }); } }), { threshold: .12 });
    shots.forEach(s => io.observe(s));
    // da um puxao de leve para mostrar que a faixa desliza
    ScrollTrigger.create({ trigger: stick, start: 'top 35%', once: true, onEnter: () => { if (stick.scrollLeft < 4) gsap.to(stick, { keyframes: { scrollLeft: [0, 90, 0] }, duration: 1.5, ease: 'power2.inOut', delay: .6 }); } });
    return () => io.disconnect();
  });
}
