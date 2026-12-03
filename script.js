/* =========================================================
   Hidráulica Industrial · "Circuito de presión"
   JS propio, sin librerías. Todo el contenido es visible por
   defecto: aquí solo se añaden mejoras de movimiento.
   ========================================================= */

// Única fuente del número de WhatsApp (formato internacional sin "+").
const WHATSAPP_NUMERO = "526644090006";

(() => {
  'use strict';

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const smooth = (p) => p * p * (3 - 2 * p);
  const html = document.documentElement;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const pad3 = (n) => String(Math.round(n)).padStart(3, '0');

  let vh = window.innerHeight;
  let vw = window.innerWidth;

  /* ---------- WhatsApp ---------- */
  const BASE_MSG = 'Hola Juan, vi tu página de Hidráulica Industrial. Necesito servicio para mi equipo.';
  const waURL = (extra) => `https://wa.me/${WHATSAPP_NUMERO}?text=${encodeURIComponent(extra ? `${BASE_MSG} ${extra}` : BASE_MSG)}`;

  if (!WHATSAPP_NUMERO) {
    html.classList.add('no-wa');
  } else {
    $$('[data-wa]').forEach((a) => {
      a.href = waURL(a.dataset.ctx || '');
      a.target = '_blank';
      a.rel = 'noopener';
    });
  }

  /* ---------- Cargador ---------- */
  (function loader() {
    const ld = $('#loader');
    if (!ld) { html.classList.add('ready'); return; }
    const ticks = $('#ldTicks');
    if (ticks) {
      let s = '';
      for (let i = 0; i < 24; i++) {
        const a = (-120 + (240 / 23) * i) * Math.PI / 180;
        const r1 = 77, r2 = i % 3 === 0 ? 88 : 83;
        s += `<line x1="${(100 + r1 * Math.sin(a)).toFixed(1)}" y1="${(100 - r1 * Math.cos(a)).toFixed(1)}" x2="${(100 + r2 * Math.sin(a)).toFixed(1)}" y2="${(100 - r2 * Math.cos(a)).toFixed(1)}" stroke="${i % 3 === 0 ? '#FF7A1A' : '#6f86b8'}" stroke-width="${i % 3 === 0 ? 2.5 : 1.5}"/>`;
      }
      ticks.innerHTML = s;
    }
    const num = $('#ldNum');
    const dur = reduced ? 250 : 1800;
    const t0 = performance.now();
    (function tick(now) {
      const p = clamp((now - t0) / dur);
      if (num) num.textContent = pad3(210 * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(tick);
    })(t0);
    setTimeout(() => ld.classList.add('out'), dur);
    setTimeout(() => html.classList.add('ready'), dur + 100);
    setTimeout(() => ld.classList.add('gone'), dur + 700);
  })();

  /* ---------- Partículas de flujo ---------- */
  const mouse = { x: -999, y: -999 };
  window.addEventListener('pointermove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; }, { passive: true });

  function Flow(canvas, count) {
    if (!canvas || !canvas.getContext) return;
    const ctx = canvas.getContext('2d');
    let w = 0, h = 0, parts = [], running = false, visible = true;
    const LANES = 5;
    function size() {
      const r = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = r.width; h = r.height;
      canvas.width = Math.max(1, w * dpr); canvas.height = Math.max(1, h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function make(i, anyX) {
      return {
        lane: i % LANES, x: anyX ? Math.random() * w : -10, sp: 0.35 + Math.random() * 0.9,
        ph: Math.random() * 6.28, amp: 14 + Math.random() * 30, r: 1 + Math.random() * 1.6,
        c: Math.random() < 0.7 ? '255,122,26' : '39,196,244', tw: Math.random() * 6.28, ox: 0, oy: 0, tr: []
      };
    }
    function yOf(p, t) {
      return h * (0.14 + p.lane * 0.18) + Math.sin(p.x * 0.006 + p.ph + t * 0.0006) * p.amp;
    }
    function frame(t, still) {
      ctx.clearRect(0, 0, w, h);
      const rect = canvas.getBoundingClientRect();
      const mx = mouse.x - rect.left, my = mouse.y - rect.top;
      for (const p of parts) {
        if (!still) p.x += p.sp * (w < 600 ? 0.8 : 1.1);
        if (p.x > w + 20) { p.x = -10; p.tr.length = 0; }
        let y = yOf(p, t) + p.oy;
        let x = p.x + p.ox;
        const dx = x - mx, dy = y - my, d = Math.hypot(dx, dy);
        if (d < 90 && d > 0.1) { const f = (90 - d) / 90 * 3; p.ox += dx / d * f; p.oy += dy / d * f; }
        p.ox *= 0.94; p.oy *= 0.94;
        x = p.x + p.ox; y = yOf(p, t) + p.oy;
        if (!still) { p.tr.push(x, y); if (p.tr.length > 18) p.tr.splice(0, 2); }
        const a = 0.55 + 0.4 * Math.sin(t * 0.003 + p.tw);
        for (let k = 2; k < p.tr.length; k += 2) {
          ctx.strokeStyle = `rgba(${p.c},${(k / p.tr.length) * a * 0.5})`;
          ctx.lineWidth = p.r * 0.9;
          ctx.beginPath(); ctx.moveTo(p.tr[k - 2], p.tr[k - 1]); ctx.lineTo(p.tr[k], p.tr[k + 1]); ctx.stroke();
        }
        ctx.fillStyle = `rgba(${p.c},${a})`;
        ctx.beginPath(); ctx.arc(x, y, p.r, 0, 6.283); ctx.fill();
      }
    }
    function loop(t) {
      if (!visible || document.hidden) { running = false; return; }
      frame(t, false);
      requestAnimationFrame(loop);
    }
    function start() { if (!running && !reduced) { running = true; requestAnimationFrame(loop); } }
    function init() {
      size();
      const n = w < 600 ? Math.round(count * 0.43) : count;
      parts = Array.from({ length: n }, (_, i) => make(i, true));
      if (reduced) frame(0, true);
    }
    init();
    let rt;
    window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { init(); if (!running) start(); }, 150); });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((es) => { visible = es[0].isIntersecting; if (visible) start(); }, { threshold: 0 }).observe(canvas);
    } else start();
    document.addEventListener('visibilitychange', () => { if (!document.hidden) start(); });
    start();
  }
  Flow($('#flow'), 70);
  Flow($('#flow2'), 40);

  /* ---------- Hero: lectura de presión y giro con el cursor ---------- */
  (function heroFig() {
    const el = $('#heroBar');
    const rod = $('.rod');
    const fig = $('#fig');
    const hero = $('.hero');
    let visible = true;
    if (el) {
      if (reduced) { el.textContent = '120 BAR'; }
      else {
        const loop = () => {
          if (!visible || document.hidden) { running = false; return; }
          let t;
          try {
            const an = rod && rod.getAnimations ? rod.getAnimations()[0] : null;
            t = an && an.currentTime != null ? Number(an.currentTime) / 6000 : performance.now() / 6000;
          } catch (e) { t = performance.now() / 6000; }
          const ph = t % 2; const tri = ph < 1 ? ph : 2 - ph;
          el.textContent = `${pad3(20 + 190 * smooth(tri))} BAR`;
          requestAnimationFrame(loop);
        };
        let running = false;
        const go = () => { if (!running) { running = true; requestAnimationFrame(loop); } };
        if ('IntersectionObserver' in window && hero) new IntersectionObserver((es) => { visible = es[0].isIntersecting; if (visible) go(); }).observe(hero);
        document.addEventListener('visibilitychange', () => { if (!document.hidden) go(); });
        go();
      }
    }
    if (fig && hero && finePointer && window.matchMedia('(min-width: 1100px)').matches && !reduced) {
      hero.addEventListener('pointermove', (e) => {
        const r = hero.getBoundingClientRect();
        const nx = (e.clientX - r.left) / r.width - 0.5, ny = (e.clientY - r.top) / r.height - 0.5;
        fig.style.transform = `perspective(1200px) rotateX(${(-ny * 12).toFixed(2)}deg) rotateY(${(nx * 12).toFixed(2)}deg)`;
      });
      hero.addEventListener('pointerleave', () => { fig.style.transform = ''; });
    }
  })();

  /* ---------- Manifiesto: separar palabras ---------- */
  const manText = $('[data-split]');
  let words = [];
  if (manText) {
    const txt = manText.textContent.trim().split(/\s+/);
    manText.textContent = '';
    txt.forEach((wd, i) => {
      const s = document.createElement('span');
      s.className = 'w'; s.textContent = wd;
      manText.appendChild(s);
      if (i < txt.length - 1) manText.appendChild(document.createTextNode(' '));
    });
    words = $$('.w', manText);
  }

  /* ---------- Revelados con respaldo geométrico ---------- */
  $$('[data-stagger]').forEach((box) => Array.from(box.children).forEach((c, i) => c.style.setProperty('--d', i)));
  const revealables = $$('.rv, .pr-step, .ph');

  function countUp(el) {
    const n = parseInt(el.dataset.count, 10);
    if (isNaN(n)) return;
    if (reduced) { el.textContent = n; return; }
    const t0 = performance.now(), dur = 1400;
    (function step(now) {
      const p = clamp((now - t0) / dur);
      el.textContent = Math.round(n * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(step);
    })(t0);
  }
  function reveal(el) {
    if (el.classList.contains('is-in')) return;
    el.classList.add('is-in');
    const c = $('.num', el);
    if (c) countUp(c);
  }
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { reveal(e.target); io.unobserve(e.target); } }), { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    revealables.forEach((el) => io.observe(el));
  }
  function revealGeo() {
    for (const el of revealables) {
      if (el.classList.contains('is-in')) continue;
      const r = el.getBoundingClientRect();
      if (r.top < vh * 0.94 && r.bottom > 0) reveal(el);
    }
  }

  /* ---------- Referencias para el bucle de scroll ---------- */
  const hdArc = $('#hdArc'), hdNeedle = $('#hdNeedle'), hdBar = $('#hdBar');
  const oilFill = $('#oilFill'), oilPis = $('#oilPis');
  const heroEl = $('.hero'), heroIn = $('#heroIn');
  const manSec = $('.manifesto'), manFill = $('#manFill');
  const svcWrap = $('#svcWrap'), svcTrack = $('#svcTrack'), svcBar = $('#svcBar'), svcIdx = $('#svcIdx');
  const svcCards = $$('.svc-card');
  const anatWrap = $('#anatWrap'), cyl = $('#cyl3d svg');
  const parts = $$('.part', cyl || document);
  const pxWrap = $('#pxWrap'), pxMedia = $('#pxMedia'), pxCopy = $('#pxCopy'), pois = $('#pois');
  const phs = $$('.ph');
  const prWrap = $('#prWrap'), prFill = $('#prFill'), prSteps = $$('.pr-step');
  const cov = $('#cobertura'), covBig = $('#covBig');

  const desktopSvc = () => vw >= 900 && !reduced;

  function pinProgress(wrap) {
    const r = wrap.getBoundingClientRect();
    const total = r.height - vh;
    return total > 0 ? clamp(-r.top / total) : 0;
  }
  function explode(p) {
    const e = smooth(p);
    parts.forEach((g) => {
      const dx = parseFloat(g.dataset.dx) * e, dy = parseFloat(g.dataset.dy) * e;
      g.setAttribute('transform', `translate(${dx.toFixed(1)} ${dy.toFixed(1)})`);
      if (g.dataset.id === '8') g.style.opacity = (1 - 0.65 * e).toFixed(2);
    });
  }
  if (reduced) { explode(1); }

  let ticking = false;
  function update() {
    ticking = false;
    const y = window.scrollY || window.pageYOffset;
    const docH = Math.max(1, html.scrollHeight - vh);
    const prog = clamp(y / docH);

    // Manómetro y línea de aceite
    if (hdArc) hdArc.style.strokeDashoffset = (100 * (1 - prog)).toFixed(1);
    if (hdNeedle) hdNeedle.style.transform = `rotate(${(-90 + 180 * prog).toFixed(1)}deg)`;
    if (hdBar) hdBar.textContent = pad3(prog * 250);
    if (oilFill) oilFill.style.transform = `scaleY(${prog.toFixed(3)})`;
    if (oilPis) oilPis.style.top = `calc(${(prog * 100).toFixed(2)}% - ${(prog * 22).toFixed(1)}px)`;

    // Hero: parallax + desvanecido
    if (heroEl && heroIn && !reduced) {
      const hh = heroEl.offsetHeight;
      if (y < hh * 1.1) {
        heroIn.style.transform = `translate3d(0, ${(y * 0.14).toFixed(1)}px, 0)`;
        heroIn.style.opacity = (1 - clamp(y / (hh * 0.6))).toFixed(3);
      }
    }

    // Manifiesto: palabras que se iluminan
    if (manSec) {
      const r = manSec.getBoundingClientRect();
      if (r.top < vh && r.bottom > 0) {
        if (!reduced) {
          for (const w of words) {
            const b = w.getBoundingClientRect();
            const p = clamp((vh * 0.88 - b.top) / (vh * 0.4));
            w.style.opacity = (0.14 + 0.86 * p).toFixed(2);
          }
        }
        if (manFill) manFill.style.transform = `scaleY(${clamp((vh * 0.6 - r.top) / (r.height * 0.9)).toFixed(3)})`;
      }
    }

    // Servicios: scroll horizontal anclado (≥900 px) o carrusel nativo
    if (svcWrap && svcTrack) {
      const r = svcWrap.getBoundingClientRect();
      if (desktopSvc()) {
        const p = pinProgress(svcWrap);
        const max = Math.max(0, svcTrack.scrollWidth - vw);
        svcTrack.style.transform = `translate3d(${(-p * max).toFixed(1)}px,0,0)`;
        if (svcBar) svcBar.style.transform = `scaleX(${p.toFixed(3)})`;
        if (svcIdx) svcIdx.textContent = `0${Math.round(p * 4) + 1}/05`;
      } else {
        svcTrack.style.transform = '';
        let best = 0, bd = 1e9;
        svcCards.forEach((c, i) => { const b = c.getBoundingClientRect(); const d = Math.abs(b.left + b.width / 2 - vw / 2); if (d < bd) { bd = d; best = i; } });
        if (svcIdx) svcIdx.textContent = `0${best + 1}/05`;
      }
      if (r.top < vh * 1.2 && r.bottom > -vh * 0.2) {
        svcCards.forEach((c) => {
          if (c.classList.contains('is-on')) return;
          const b = c.getBoundingClientRect();
          if (b.left < vw * 0.82 && b.right > vw * 0.18 && b.top < vh && b.bottom > 0) c.classList.add('is-on');
        });
      }
    }

    // Cilindro explosionado
    if (anatWrap && cyl && !reduced) {
      const p = pinProgress(anatWrap);
      explode(p);
      const k = clamp((p - 0.15) / 0.7);
      cyl.style.setProperty('--ry', `${(12 * Math.sin(k * Math.PI * 2)).toFixed(2)}deg`);
      const bo = clamp((p - 0.15) / 0.08) * clamp((0.9 - p) / 0.08);
      $$('.badge', cyl).forEach((b) => { b.style.opacity = bo.toFixed(2); });
    }

    // Imagen que se abre a pantalla completa
    if (pxWrap && pxMedia) {
      const p = reduced ? 1 : pinProgress(pxWrap);
      pxMedia.style.setProperty('--o', smooth(clamp(p / 0.7)).toFixed(3));
      if (pxCopy) pxCopy.classList.toggle('on', p > 0.6 || reduced);
      if (pois) pois.classList.toggle('on', p > 0.7 || reduced);
    }

    // Galería: parallax por geometría
    if (!reduced) {
      for (const f of phs) {
        const r = f.getBoundingClientRect();
        if (r.bottom < -100 || r.top > vh + 100) continue;
        const v = clamp(((r.top + r.height / 2) - vh / 2) / (vh / 2 + r.height / 2), -1, 1);
        const img = $('img', f);
        if (img) img.style.transform = `translate3d(0, ${(v * -6).toFixed(2)}%, 0)`;
      }
    }

    // Proceso: línea que se dibuja y nodos
    if (prWrap && prFill) {
      const r = prWrap.getBoundingClientRect();
      const p = clamp((vh * 0.62 - r.top) / r.height);
      prFill.style.transform = `scaleY(${p.toFixed(3)})`;
      prSteps.forEach((s) => {
        const b = s.getBoundingClientRect();
        s.classList.toggle('lit', b.top + 36 < vh * 0.62);
      });
    }

    // Cobertura: 24/7 que se rellena
    if (cov && covBig) {
      const r = cov.getBoundingClientRect();
      if (r.top < vh && r.bottom > 0) {
        covBig.style.setProperty('--fill', `${(clamp((vh * 0.85 - r.top) / (vh * 0.75)) * 100).toFixed(1)}%`);
      }
    }

    revealGeo();
  }
  function schedule() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', () => { vh = window.innerHeight; vw = window.innerWidth; schedule(); });
  if (svcTrack) svcTrack.addEventListener('scroll', schedule, { passive: true });
  update();
  window.addEventListener('load', () => { schedule(); setTimeout(schedule, 2000); });
  setTimeout(schedule, 2000);
  setTimeout(schedule, 4000);

  /* ---------- Piezas del cilindro ↔ leyenda ---------- */
  const legendItems = $$('#legend li');
  function hi(id, on) {
    parts.forEach((g) => g.classList.toggle('on', on && g.dataset.id === id));
    legendItems.forEach((li) => li.classList.toggle('on', on && li.dataset.id === id));
  }
  parts.forEach((g) => {
    g.addEventListener('pointerenter', () => hi(g.dataset.id, true));
    g.addEventListener('pointerleave', () => hi(g.dataset.id, false));
    g.addEventListener('click', () => hi(g.dataset.id, true));
  });
  legendItems.forEach((li) => {
    li.addEventListener('pointerenter', () => hi(li.dataset.id, true));
    li.addEventListener('pointerleave', () => hi(li.dataset.id, false));
    li.addEventListener('click', () => hi(li.dataset.id, true));
  });

  /* ---------- Puntos de interés ---------- */
  $$('.poi').forEach((b) => b.addEventListener('click', () => {
    const was = b.classList.contains('tap');
    $$('.poi').forEach((x) => x.classList.remove('tap'));
    if (!was) b.classList.add('tap');
  }));

  /* ---------- Acordeón de equipos ---------- */
  const rows = $$('.acc-row');
  function openRow(row) {
    rows.forEach((r) => {
      const o = r === row;
      r.classList.toggle('open', o);
      const b = $('.acc-h', r);
      if (b) b.setAttribute('aria-expanded', o ? 'true' : 'false');
    });
  }
  rows.forEach((r) => {
    const b = $('.acc-h', r);
    if (!b) return;
    b.addEventListener('click', () => openRow(r));
    b.addEventListener('focus', () => openRow(r));
    if (finePointer) r.addEventListener('pointerenter', () => openRow(r));
  });

  /* ---------- Lightbox ---------- */
  const lb = $('#lb'), lbImg = $('#lbImg'), lbCap = $('#lbCap');
  if (lb && lbImg) {
    phs.forEach((f) => {
      const btn = $('.ph-btn', f);
      if (!btn) return;
      btn.addEventListener('click', () => {
        const img = $('img', f);
        lbImg.src = img.currentSrc || img.src;
        lbImg.alt = img.alt;
        const cap = $('figcaption', f);
        if (lbCap) lbCap.textContent = cap ? cap.textContent : '';
        if (typeof lb.showModal === 'function') lb.showModal(); else lb.setAttribute('open', '');
      });
    });
    const close = () => { if (typeof lb.close === 'function') lb.close(); else lb.removeAttribute('open'); };
    $('#lbX').addEventListener('click', close);
    lb.addEventListener('click', (e) => { if (e.target === lb) close(); });
  }

  /* ---------- Tilt 3D, brillo que sigue al cursor y botones magnéticos ---------- */
  if (finePointer && !reduced) {
    $$('[data-tilt]').forEach((el) => {
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        const nx = (e.clientX - r.left) / r.width, ny = (e.clientY - r.top) / r.height;
        el.style.setProperty('--ry', `${((nx - 0.5) * 16).toFixed(2)}deg`);
        el.style.setProperty('--rx', `${((0.5 - ny) * 16).toFixed(2)}deg`);
        el.style.setProperty('--mx', `${(nx * 100).toFixed(1)}%`);
        el.style.setProperty('--my', `${(ny * 100).toFixed(1)}%`);
      });
      el.addEventListener('pointerleave', () => { el.style.setProperty('--ry', '0deg'); el.style.setProperty('--rx', '0deg'); });
    });
    if (vw >= 1100) {
      $$('.mag').forEach((b) => {
        b.addEventListener('pointermove', (e) => {
          const r = b.getBoundingClientRect();
          const dx = clamp((e.clientX - (r.left + r.width / 2)) * 0.25, -8, 8);
          const dy = clamp((e.clientY - (r.top + r.height / 2)) * 0.25, -8, 8);
          b.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
        });
        b.addEventListener('pointerleave', () => { b.style.transform = ''; });
      });
    }
  }
  $$('.gcard').forEach((c) => c.addEventListener('pointermove', (e) => {
    const r = c.getBoundingClientRect();
    c.style.setProperty('--mx', `${e.clientX - r.left}px`);
    c.style.setProperty('--my', `${e.clientY - r.top}px`);
  }));

  /* ---------- Formulario → WhatsApp ---------- */
  const form = $('#form');
  if (form) {
    const nom = $('#fNom'), err = $('#eNom'), ok = $('#formOk');
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!nom.value.trim()) {
        nom.setAttribute('aria-invalid', 'true');
        err.textContent = 'Escribe tu nombre para que Juan sepa con quién hablar.';
        nom.focus();
        return;
      }
      nom.removeAttribute('aria-invalid'); err.textContent = '';
      if (!WHATSAPP_NUMERO) { ok.textContent = 'Por ahora llámanos al 664 409 0006 o escríbenos por correo.'; return; }
      const v = (id) => $(id).value.trim();
      const lines = [
        BASE_MSG,
        `Nombre: ${v('#fNom')}`,
        v('#fTel') ? `Teléfono: ${v('#fTel')}` : '',
        `Ciudad: ${v('#fCiu')}`,
        `Equipo: ${v('#fEq')}`,
        `Componente: ${v('#fCmp')}`,
        $('#fUrg').checked ? 'URGENTE: mi equipo está parado.' : '',
        v('#fMsg') ? `Detalle: ${v('#fMsg')}` : ''
      ].filter(Boolean);
      const url = `https://wa.me/${WHATSAPP_NUMERO}?text=${encodeURIComponent(lines.join('\n'))}`;
      ok.textContent = 'Abriendo WhatsApp con tu solicitud…';
      const w = window.open(url, '_blank', 'noopener');
      if (!w) window.location.href = url;
    });
    nom.addEventListener('input', () => { if (nom.value.trim()) { nom.removeAttribute('aria-invalid'); err.textContent = ''; } });
  }

  /* ---------- Botón flotante: píldora temporal ---------- */
  const wf = $('#waFloat');
  if (wf && WHATSAPP_NUMERO) {
    setTimeout(() => wf.classList.add('show'), 4000);
    setTimeout(() => wf.classList.remove('show'), 9000);
  }
})();
