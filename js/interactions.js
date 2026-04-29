/* ============================================================
   GIBÉLÉ NEWS — Interatividades em JS Vanilla puro
   ============================================================ */
(function () {
  'use strict';

  // ---------- Utilitários ----------
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const onReady = (fn) =>
    document.readyState === 'loading'
      ? document.addEventListener('DOMContentLoaded', fn)
      : fn();

  // ---------- Toasts ----------
  function ensureToastContainer() {
    let c = $('.toast-container');
    if (!c) {
      c = document.createElement('div');
      c.className = 'toast-container';
      document.body.appendChild(c);
    }
    return c;
  }
  function toast(msg, type = 'info', timeout = 3500) {
    const c = ensureToastContainer();
    const el = document.createElement('div');
    el.className = 'toast ' + type;
    el.textContent = msg;
    c.appendChild(el);
    requestAnimationFrame(() => el.classList.add('show'));
    setTimeout(() => {
      el.classList.remove('show');
      setTimeout(() => el.remove(), 400);
    }, timeout);
  }

  // ---------- Barra de progresso de leitura ----------
  function setupReadingProgress() {
    const bar = document.createElement('div');
    bar.className = 'reading-progress';
    document.body.appendChild(bar);
    const update = () => {
      const h = document.documentElement;
      const total = h.scrollHeight - h.clientHeight;
      const pct = total > 0 ? (h.scrollTop / total) * 100 : 0;
      bar.style.width = pct + '%';
    };
    document.addEventListener('scroll', update, { passive: true });
    update();
  }

  // ---------- Botão voltar ao topo ----------
  function setupBackToTop() {
    const btn = document.createElement('button');
    btn.className = 'back-to-top';
    btn.setAttribute('aria-label', 'Voltar ao topo');
    btn.innerHTML = '↑';
    document.body.appendChild(btn);
    btn.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
    document.addEventListener('scroll', () => {
      btn.classList.toggle('visible', window.scrollY > 400);
    }, { passive: true });
  }

  // (Tema escuro/claro removido a pedido do utilizador)
  function clearLegacyTheme() {
    try {
      document.body.classList.remove('dark-mode');
      localStorage.removeItem('gibele-theme');
    } catch (e) {}
    document.querySelectorAll('.theme-toggle').forEach(b => b.remove());
  }

  // ---------- Reveal ao scroll ----------
  function setupReveal() {
    const candidates = $$('article, section, .news-card, aside, .article-card, .card, .category-card');
    candidates.forEach(el => el.classList.add('reveal'));
    if (!('IntersectionObserver' in window)) {
      candidates.forEach(el => el.classList.add('visible'));
      return;
    }
    const io = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          e.target.classList.add('visible');
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.12 });
    candidates.forEach(el => io.observe(el));
  }

  // ---------- Menu activo conforme página ----------
  function setupActiveNav() {
    const path = location.pathname.split('/').pop() || 'index.html';
    $$('.header-nav a, nav a').forEach(a => {
      const href = (a.getAttribute('href') || '').split('/').pop();
      if (href && href === path) a.classList.add('active-link');
    });
  }

  // ---------- Menu mobile ----------
  function setupMobileMenu() {
    const nav = $('.header-nav');
    if (!nav) return;
    const main = $('.header-main') || nav.parentElement;
    const btn = document.createElement('button');
    btn.className = 'menu-toggle';
    btn.setAttribute('aria-label', 'Abrir menu');
    btn.innerHTML = '☰';
    main && main.appendChild(btn);
    btn.addEventListener('click', () => {
      const open = nav.classList.toggle('open');
      btn.innerHTML = open ? '✕' : '☰';
    });
  }

  // ---------- Pesquisa ao vivo (filtra cartões + realça) ----------
  function setupLiveSearch() {
    const input = $('.search-input, input[type="search"]');
    if (!input) return;
    const cards = $$('.news-card, article, .article-card');
    if (!cards.length) return;

    const norm = (s) => (s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const original = new Map();
    cards.forEach(c => original.set(c, c.innerHTML));

    function highlight(node, term) {
      if (!term) return;
      const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT, null);
      const re = new RegExp('(' + term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'ig');
      const targets = [];
      let n;
      while ((n = walker.nextNode())) {
        if (n.parentNode && /SCRIPT|STYLE/.test(n.parentNode.nodeName)) continue;
        if (re.test(n.nodeValue)) targets.push(n);
      }
      targets.forEach(t => {
        const span = document.createElement('span');
        span.innerHTML = t.nodeValue.replace(re, '<mark class="search-hl">$1</mark>');
        t.parentNode.replaceChild(span, t);
      });
    }

    let timer = null;
    input.addEventListener('input', () => {
      clearTimeout(timer);
      const term = norm(input.value.trim());
      timer = setTimeout(() => {
        let visible = 0;
        cards.forEach(c => {
          c.innerHTML = original.get(c);
          const txt = norm(c.textContent);
          const match = !term || txt.includes(term);
          c.style.display = match ? '' : 'none';
          if (match) visible++;
          if (match && term) highlight(c, input.value.trim());
        });
        if (term) toast(`${visible} resultado(s) para "${input.value.trim()}"`, 'info', 1600);
      }, 220);
    });
  }

  // ---------- Newsletter / formulários ----------
  function setupForms() {
    $$('form').forEach(form => {
      form.addEventListener('submit', (ev) => {
        const isExternal = form.action && /^https?:\/\//i.test(form.action) &&
                           !form.action.startsWith(location.origin);
        if (isExternal) return;
        ev.preventDefault();
        const email = form.querySelector('input[type="email"]');
        if (email && !email.value.includes('@')) {
          toast('Email inválido. Verifica e tenta de novo.', 'error');
          return;
        }
        toast('Obrigado! A tua submissão foi recebida.', 'success');
        form.reset();
      });
    });
  }

  // ---------- Smooth scroll para âncoras ----------
  function setupSmoothAnchors() {
    document.addEventListener('click', (e) => {
      const a = e.target.closest('a[href^="#"]');
      if (!a) return;
      const id = a.getAttribute('href');
      if (id.length < 2) return;
      const target = document.querySelector(id);
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  }

  // ---------- Contador de visitas (localStorage) ----------
  function bumpVisitCounter() {
    try {
      const k = 'gibele-visits';
      const n = (parseInt(localStorage.getItem(k) || '0', 10) || 0) + 1;
      localStorage.setItem(k, String(n));
      if (n === 1) toast('Bem-vindo ao GIBÉLÉ NEWS! 🇦🇴', 'success', 3500);
      else if (n % 5 === 0) toast(`Já nos visitaste ${n} vezes. Obrigado!`, 'info', 3500);
    } catch (e) {}
  }

  // ---------- Atalhos de teclado ----------
  function setupShortcuts() {
    document.addEventListener('keydown', (e) => {
      if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return;
      if (e.key === '/') {
        const s = $('.search-input, input[type="search"]');
        if (s) { e.preventDefault(); s.focus(); toast('Pesquisa: escreve para filtrar', 'info', 1500); }
      } else if (e.key.toLowerCase() === 't') {
        const tt = $('.theme-toggle'); tt && tt.click();
      } else if (e.key.toLowerCase() === 'g') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });
  }

  // ---------- Easter egg no logo ----------
  function setupLogoEasterEgg() {
    const logo = $('.header-logo-icon');
    if (!logo) return;
    let clicks = 0, timer;
    logo.addEventListener('click', () => {
      clicks++;
      clearTimeout(timer);
      timer = setTimeout(() => clicks = 0, 1200);
      if (clicks >= 3) {
        clicks = 0;
        toast('⚽ GIBÉLÉ! O Pulsar do Desporto Angolano 🇦🇴', 'success', 2800);
        logo.animate(
          [{ transform: 'scale(1)' }, { transform: 'scale(1.4) rotate(360deg)' }, { transform: 'scale(1)' }],
          { duration: 800, easing: 'ease-in-out' }
        );
      }
    });
  }

  // ---------- Init ----------
  onReady(() => {
    setupReadingProgress();
    setupBackToTop();
    clearLegacyTheme();
    setupReveal();
    setupActiveNav();
    setupMobileMenu();
    setupLiveSearch();
    setupForms();
    setupSmoothAnchors();
    setupShortcuts();
    setupLogoEasterEgg();
    bumpVisitCounter();
  });
})();
