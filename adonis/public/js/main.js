/* ==========================================================================
   ADONIS – main.js
   Índice:
   1. Utilitários   2. Menu mobile   3. Carrossel de personagens
   4. Abas (mundo.html)   5. Efeitos: vagalumes e constelações
   Cada bloco é independente e só roda se os elementos existirem na página.
   Comentários do JS, tipo o mapa do tesouro: -by yuma
   ========================================================================== */
(() => {
  'use strict';

  const $  = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  document.body.classList.add('is-ready');

  /* Preferências locais dão feedback imediato antes o perfil chegar da API. -BY yuma */
  try {
    const stored = JSON.parse(localStorage.getItem('adonis-preferences') || 'null');
    if (stored) {
      document.documentElement.dataset.theme = stored.theme || 'stellia';
      document.documentElement.dataset.accent = stored.accent || 'teal';
      document.documentElement.dataset.density = stored.density || 'comfortable';
      document.documentElement.dataset.reduceMotion =
        String(stored.accessibility?.reduce_motion || false);
      document.documentElement.dataset.highContrast =
        String(stored.accessibility?.high_contrast || false);
      document.documentElement.dataset.largeText =
        String(stored.accessibility?.large_text || false);
    }
  } catch (error) {
    if (!(error instanceof DOMException || error instanceof SyntaxError)) throw error;
  }

  /* ---------- Ano do rodapé ----------
     Atualiza sozinho, porque escrever o ano toda hora é chato. -by yuma */
  const year = $('#ano');
  if (year) year.textContent = new Date().getFullYear();

  /* ---------- 2. MENU MOBILE ----------
     Abre e fecha o menu sem tirar ninguém do lugar. -by yuma */
  const menuBtn = $('#menu-toggle');
  const nav = $('#nav');
  if (menuBtn && nav) {
    const setMenu = (open) => {
      nav.classList.toggle('is-open', open);
      menuBtn.setAttribute('aria-expanded', String(open));
    };
    menuBtn.addEventListener('click', () => setMenu(!nav.classList.contains('is-open')));
    nav.addEventListener('click', (e) => { if (e.target.tagName === 'A') setMenu(false); });
  }

  /* ---------- 3. CARROSSEL DE PERSONAGENS ----------
     As setas rolam uma tela inteira por clique. -by yuma */
  const track = $('#carousel-track');
  if (track) {
    const prev = $('.carousel__arrow--prev');
    const next = $('.carousel__arrow--next');

    const updateArrows = () => {
      const max = track.scrollWidth - track.clientWidth - 2;
      prev.disabled = track.scrollLeft <= 2;
      next.disabled = track.scrollLeft >= max;
    };
    const page = (dir) => track.scrollBy({ left: dir * track.clientWidth, behavior: reduceMotion ? 'auto' : 'smooth' });

    prev.addEventListener('click', () => page(-1));
    next.addEventListener('click', () => page(1));
    track.addEventListener('scroll', () => requestAnimationFrame(updateArrows), { passive: true });
    window.addEventListener('resize', updateArrows);
    updateArrows();

    // Imagem sumiu? Mostra o círculo reservado em vez do ícone quebrado. -by yuma
    $$('img', track).forEach((img) => {
      const hide = () => img.classList.add('is-missing');
      img.addEventListener('error', hide);
      if (img.complete && img.naturalWidth === 0) hide();
    });
  }
  /* ---------- Foto ausente na página do personagem ----------
     Se a foto não carregar, o layout continua bonitinho. -by yuma */
  $$('.char-page__photo img').forEach((img) => {
    const hide = () => img.classList.add('is-missing');
    img.addEventListener('error', hide);
    if (img.complete && img.naturalWidth === 0) hide();
  });
  /* ---------- 4. ABAS (mundo.html) ----------
     O hash da URL escolhe a aba, tipo mundo.html#governo. -by yuma */
  const tabButtons = $$('[data-tab]');
  if (tabButtons.length) {
    const open = (id, updateHash = true) => {
      tabButtons.forEach((btn) => btn.setAttribute('aria-selected', String(btn.dataset.tab === id)));
      $$('.tabpanel').forEach((panel) => { panel.hidden = panel.id !== id; });
      if (updateHash) history.replaceState(null, '', '#' + id);
    };
    tabButtons.forEach((btn) => btn.addEventListener('click', () => open(btn.dataset.tab)));
    const fromHash = () => {
      const id = location.hash.slice(1);
      open($('#' + id) && tabButtons.some((b) => b.dataset.tab === id) ? id : 'historia', false);
    };
    window.addEventListener('hashchange', fromHash);
    fromHash();
  }

  /* ---------- 5. EFEITOS ----------
     Vagalumes e constelações entram só quando a página pede. -by yuma */
  const effects = {
    fireflies(w, h) {
      const count = Math.round(Math.min(40, (w * h) / 28000));
      const flies = Array.from({ length: count }, () => ({
        x: Math.random() * w, y: Math.random() * h,
        r: 1.2 + Math.random() * 2.2,
        vx: (Math.random() - .5) * .25, vy: (Math.random() - .5) * .25,
        phase: Math.random() * Math.PI * 2, speed: .01 + Math.random() * .02,
      }));
      return (ctx, t) => {
        ctx.clearRect(0, 0, w, h);
        for (const f of flies) {
          f.x += f.vx + Math.sin(t / 900 + f.phase) * .2;
          f.y += f.vy + Math.cos(t / 1100 + f.phase) * .2;
          if (f.x < -10) f.x = w + 10; if (f.x > w + 10) f.x = -10;
          if (f.y < -10) f.y = h + 10; if (f.y > h + 10) f.y = -10;
          const glow = .35 + .65 * Math.abs(Math.sin(t * f.speed / 10 + f.phase));
          const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r * 7);
          g.addColorStop(0, `rgba(150, 255, 210, ${glow})`);
          g.addColorStop(.3, `rgba(100, 255, 208, ${glow * .45})`);
          g.addColorStop(1, 'rgba(110, 231, 208, 0)');
          ctx.fillStyle = g;
          ctx.beginPath(); ctx.arc(f.x, f.y, f.r * 7, 0, Math.PI * 2); ctx.fill();
        }
      };
    },

    constellation(w, h) {
      const count = Math.round(Math.min(70, (w * h) / 22000));
      const stars = Array.from({ length: count }, () => ({
        x: Math.random() * w, y: Math.random() * h,
        r: .6 + Math.random() * 1.4, phase: Math.random() * Math.PI * 2,
        vx: (Math.random() - .5) * .06, vy: (Math.random() - .5) * .06,
      }));
      const maxDist = Math.min(150, w / 5);
      return (ctx, t) => {
        ctx.clearRect(0, 0, w, h);
        for (const s of stars) { s.x = (s.x + s.vx + w) % w; s.y = (s.y + s.vy + h) % h; }
        ctx.lineWidth = .6;
        for (let i = 0; i < stars.length; i++) {
          for (let j = i + 1; j < stars.length; j++) {
            const d = Math.hypot(stars[i].x - stars[j].x, stars[i].y - stars[j].y);
            if (d < maxDist) {
              ctx.strokeStyle = `rgba(140, 190, 255, ${(1 - d / maxDist) * .35})`;
              ctx.beginPath(); ctx.moveTo(stars[i].x, stars[i].y); ctx.lineTo(stars[j].x, stars[j].y); ctx.stroke();
            }
          }
        }
        for (const s of stars) {
          ctx.fillStyle = `rgba(220, 235, 255, ${.45 + .45 * Math.sin(t / 700 + s.phase)})`;
          ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
        }
      };
    },
  };

$$('[data-fx="constellation"]').forEach((section) => {
    const canvas = $('canvas.fx', section);
    const make = effects[section.dataset.fx];
    if (!canvas || !make) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let draw, w, h, raf = 0, visible = false;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = section.clientWidth; h = section.clientHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw = make(w, h);
      if (reduceMotion) draw(ctx, 0);
    };
    const loop = (t) => { draw(ctx, t); raf = visible ? requestAnimationFrame(loop) : 0; };

    resize();
    new ResizeObserver(resize).observe(section);
    // Só anima quando a seção está na tela (economiza bateria no celular)
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !raf && !reduceMotion) raf = requestAnimationFrame(loop);
    }).observe(section);
  });
  /* ---------- 5b. VAGALUMES DA PÁGINA INTEIRA ----------
     Vagalumes amarelos que brilham e vagam pela tela. Usa <canvas id="fx-canvas">. */
  const fxCanvas = $('#fx-canvas');
  if (fxCanvas) {
    const ctx = fxCanvas.getContext('2d');
    if (!ctx) return;
    const QUANTIDADE = 45;      // quantos vagalumes
    const RESPEITAR_MOVIMENTO_REDUZIDO = true;

    let w = 0, h = 0;
    const flies = [];

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth; h = window.innerHeight;
      fxCanvas.width = w * dpr; fxCanvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    for (let i = 0; i < QUANTIDADE; i++) {
      flies.push({
        x: Math.random() * w, y: Math.random() * h,
        r: Math.random() * 2 + 1,                 // tamanho
        a: Math.random() * Math.PI * 2,           // direção
        s: Math.random() * .4 + .1,               // velocidade
        t: Math.random() * Math.PI * 2,           // fase do brilho
        f: Math.random() * .02 + .01,             // ritmo do brilho
      });
    }

    const frame = (move) => {
      ctx.clearRect(0, 0, w, h);
      for (const f of flies) {
        if (move) {
          f.a += (Math.random() - .5) * .3;
          f.x += Math.cos(f.a) * f.s;
          f.y += Math.sin(f.a) * f.s;
          f.t += f.f;
        }
        if (f.x < 0) f.x = w; else if (f.x > w) f.x = 0;
        if (f.y < 0) f.y = h; else if (f.y > h) f.y = 0;

        const o = (Math.sin(f.t) + 1) / 2 * .8 + .1;
        const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r * 7);
        g.addColorStop(0, `rgba(255, 235, 140, ${o})`);
        g.addColorStop(1, 'rgba(255, 235, 140, 0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(f.x, f.y, f.r * 7, 0, Math.PI * 2); ctx.fill();
      }
    };

    if (RESPEITAR_MOVIMENTO_REDUZIDO && reduceMotion) {
      frame(false);
      window.addEventListener('resize', () => frame(false));
    } else {
      const loop = () => { frame(true); requestAnimationFrame(loop); };
      requestAnimationFrame(loop);
    }
  }

  /* Entrada suave: só anima o que entra na tela e respeita o sistema. -BY yuma */
  if (!reduceMotion && 'IntersectionObserver' in window) {
    const revealTargets = $$('.section, .world-card, .char');
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-revealed');
        observer.unobserve(entry.target);
      });
    }, { threshold: .12 });

    revealTargets.forEach((target) => {
      target.classList.add('reveal-ready');
      revealObserver.observe(target);
    });
  }
})();
