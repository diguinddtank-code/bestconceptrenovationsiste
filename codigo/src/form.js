// Orcamento: amostras de tinta escolhem o servico, a trena mede o espaco.
import gsap from 'gsap';
// Cole aqui a URL que recebe o formulario (Formspree, Make, API propria). Vazio = o pedido sai pronto por SMS.
const ENDPOINT = '';
const PHONE = '+12103653666';
const JOBS = [['Kitchen', '#A3262B', '#fff'], ['Bathroom', '#8FA89D'], ['Remodel', '#5897D4'], ['Drywall', '#D5D7D2'], ['Electric panel', '#F3C81A'], ['Roofing', '#4B5256', '#fff'], ['Deck or patio', '#B0713F', '#fff']];
const TILT = [-2.2, 1.4, -1, 1.9, -1.6, 1.1, 2.4];
export function form({ reduced }) {
  const chips = document.getElementById('chips'), f = document.getElementById('form');
  JOBS.forEach(([n, c, k], i) => { const l = document.createElement('label'); l.className = 'chip'; const a = TILT[i % TILT.length]; l.style.cssText = `--a:${a}deg;--c:${c}${k ? ';--k:' + k : ''}`; l.innerHTML = `<input type="checkbox" name="job" value="${n}"><span class="chip-face"><svg viewBox="0 0 100 60" aria-hidden="true"><path pathLength="1" d="M8 34C16 38 26 48 33 56C44 32 66 12 94 4"/></svg><b>${n}</b></span>`; chips.append(l); });
  const fan = matchMedia('(min-width: 821px) and (min-aspect-ratio: 1/1)');
  if (!reduced && fan.matches) { const ls = [...chips.children]; const mid = (JOBS.length - 1) / 2; gsap.fromTo(ls, { xPercent: i => (mid - i) * 108, rotation: i => (i - mid) * 1.5 }, { xPercent: 0, rotation: i => TILT[i % TILT.length], duration: 1.15, ease: 'back.out(1.25)', stagger: { each: .05, from: 'edges' }, scrollTrigger: { trigger: chips, start: 'top 74%', once: true } }); }

  // ---- trena
  const inp = document.getElementById('sqft'), out = document.getElementById('sqftOut'), blade = document.getElementById('tapeBlade'), ink = document.getElementById('tapeInk'), run = blade.parentElement, cx = ink.getContext('2d');
  const s = { v: 0 }; let W = 0, H = 0;
  const nf = new Intl.NumberFormat('en-US');
  const draw = () => { const d = Math.min(devicePixelRatio || 1, 2); W = run.clientWidth; H = run.clientHeight; if (!W) return; ink.width = W * d; ink.height = H * d; ink.style.width = W + 'px'; cx.setTransform(d, 0, 0, d, 0, 0); cx.fillStyle = '#1a1c1e'; const px = W < 420 ? 10 : 13; cx.font = `800 ${H * .4}px Archivo`; cx.textBaseline = 'bottom';
    for (let x = 0, i = 0; x < W; x += px / 2, i++) { const inch = i % 16 === 0, half = i % 8 === 0, q = i % 4 === 0; cx.fillRect(x, 0, inch ? 1.6 : 1, H * (inch ? .95 : half ? .5 : q ? .36 : .2)); if (inch && i) { const n = i / 16; cx.fillStyle = n % 4 === 0 ? '#8E161A' : '#1a1c1e'; cx.fillText(n, x + 4, H - 2); cx.fillStyle = '#1a1c1e'; } } clip(); };
  const pct = () => 5 + s.v * 94;
  const clip = () => { blade.style.setProperty('--w', pct() + '%'); ink.style.clipPath = `inset(0 ${Math.max(0, W - W * pct() / 100)}px 0 0)`; };
  const val = () => (inp.value - inp.min) / (inp.max - inp.min);
  const say = () => { const v = +inp.value; out.textContent = v >= 2000 ? '2,000 sq ft or more' : `about ${nf.format(v)} sq ft`; inp.setAttribute('aria-valuetext', out.textContent); };
  inp.addEventListener('input', () => { say(); gsap.to(s, { v: val(), duration: reduced ? 0 : .42, ease: 'back.out(1.9)', overwrite: true, onUpdate: clip }); });
  s.v = val(); draw(); addEventListener('resize', draw); document.fonts.load('800 16px Archivo').then(draw);
  // ao aparecer, a trena se puxa sozinha ate uma medida comum
  const pull = () => { const o = { q: 50 }; gsap.to(o, { q: 450, duration: reduced ? 0 : 1.3, ease: 'power3.inOut', onUpdate: () => { inp.value = o.q; say(); s.v = val(); clip(); } }); };
  new IntersectionObserver((e, ob) => { if (e[0].isIntersecting) { ob.disconnect(); if (+inp.value === 50) pull(); } }, { threshold: .7 }).observe(document.getElementById('tape'));

  // ---- validacao e envio
  const errJob = document.getElementById('err-job'), digits = v => v.replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '');
  const rules = { name: v => v.trim().length > 1, phone: v => digits(v).length === 10, email: v => !v.trim() || /^\S+@\S+\.\S{2,}$/.test(v.trim()) };
  const check = k => { const el = f.elements[k], ok = rules[k](el.value), er = el.parentElement.querySelector('.err'); er.hidden = ok; er.id = 'err-' + k; el.setAttribute('aria-invalid', String(!ok)); ok ? el.removeAttribute('aria-describedby') : el.setAttribute('aria-describedby', er.id); return ok; };
  Object.keys(rules).forEach(k => { f.elements[k].addEventListener('blur', () => { if (f.elements[k].value) check(k); }); f.elements[k].addEventListener('input', () => { if (f.elements[k].getAttribute('aria-invalid') === 'true') check(k); }); });
  f.elements.phone.addEventListener('input', e => { const d = digits(e.target.value).slice(0, 10); if (e.inputType?.startsWith('delete')) return; e.target.value = d.length > 6 ? `${d.slice(0, 3)}-${d.slice(3, 6)}-${d.slice(6)}` : d.length > 3 ? `${d.slice(0, 3)}-${d.slice(3)}` : d; });
  chips.addEventListener('change', () => { if (f.querySelector('[name=job]:checked')) errJob.hidden = true; });
  const done = document.getElementById('done');
  f.addEventListener('submit', async e => {
    e.preventDefault(); const jobs = [...f.querySelectorAll('[name=job]:checked')].map(i => i.value); errJob.hidden = jobs.length > 0;
    const bad = Object.keys(rules).filter(k => !check(k)); if (!jobs.length) { chips.querySelector('input').focus(); return; } if (bad.length) { f.elements[bad[0]].focus(); return; }
    const g = k => f.elements[k].value.trim(), data = { jobs: jobs.join(', '), size: out.textContent, name: g('name'), phone: g('phone'), zip: g('zip'), email: g('email'), message: g('msg') };
    const msg = [`Hi, this is ${data.name}. I'd like a quote.`, `Job: ${data.jobs}`, `Size: ${data.size}`, data.zip && `ZIP: ${data.zip}`, `Phone: ${data.phone}`, data.email && `Email: ${data.email}`, data.message && `Notes: ${data.message}`].filter(Boolean).join('\n');
    let sent = false; if (ENDPOINT) { const b = f.querySelector('[type=submit]'); b.disabled = true; b.textContent = 'Sending'; try { sent = (await fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(data) })).ok; } catch { } b.disabled = false; b.textContent = 'Send my request'; }
    document.getElementById('doneTitle').textContent = sent ? `Got it, ${data.name.split(' ')[0]}.` : 'Your request is written up.';
    document.getElementById('doneText').textContent = sent ? 'We’ll call you back at the number you left.' : 'One tap sends it to us as a text message.';
    document.getElementById('doneMsg').textContent = msg; const sms = document.getElementById('doneSms'); sms.hidden = sent; sms.href = `sms:${PHONE}?&body=${encodeURIComponent(msg)}`;
    f.hidden = true; done.hidden = false; done.focus({ preventScroll: true }); done.scrollIntoView({ block: 'center', behavior: reduced ? 'auto' : 'smooth' }); if (!reduced) gsap.from(done.children, { y: 26, opacity: 0, duration: .5, stagger: .07, ease: 'power3.out' });
  });
  document.getElementById('doneBack').onclick = () => { done.hidden = true; f.hidden = false; chips.scrollIntoView({ block: 'center' }); };
}
