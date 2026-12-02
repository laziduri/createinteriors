/* ==========================================================================
   Shared behaviour: menu, page-transition curtain, scroll reveal,
   portfolio grid (hover-to-play, filter, search, view toggle), contact form.
   ========================================================================== */
(function () {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- photo protection ----------
     No right-click menu ("Save image as..."), no dragging photos out to the desktop, and (with
     the CSS) no long-press "Save to Photos" on phones. This stops casual copying; it cannot stop
     screenshots or someone determined using the browser's developer tools. */
  const PROTECT = 'img, video, picture, figure, .tile, .pj-ph, .svc__item, .fz__ph, .reel, .lb, .lightbox, .about-hero, .hero__stage';
  document.addEventListener('contextmenu', e => { if (e.target.closest && e.target.closest(PROTECT)) e.preventDefault(); });
  document.addEventListener('dragstart', e => { if (e.target.closest && e.target.closest(PROTECT)) e.preventDefault(); });
  $$('img').forEach(im => im.setAttribute('draggable', 'false'));
  new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => {
    if (n.nodeType !== 1) return;
    if (n.tagName === 'IMG') n.setAttribute('draggable', 'false');
    n.querySelectorAll && n.querySelectorAll('img').forEach(im => im.setAttribute('draggable', 'false'));
  }))).observe(document.body, { childList: true, subtree: true });

  /* ---------- portfolio intro: hold about 2 s, then lift away into the page ---------- */
  const ploader = $('.ploader');
  if (ploader) {
    if (reduce) ploader.parentNode.removeChild(ploader);
    else {
      document.body.classList.add('is-loading');
      const HOLD = 2000;
      const t0 = performance.now();
      const lift = () => {
        ploader.classList.add('is-out');
        document.body.classList.add('ploader-reveal');
        document.body.classList.remove('is-loading');
        setTimeout(() => ploader.parentNode && ploader.parentNode.removeChild(ploader), 1200);
      };
      // wait for the first photos so it never lifts off an empty screen, but never past hold + 1.5 s
      const firstPics = $$('.ploader__img', ploader).slice(0, 8);
      Promise.race([
        Promise.all(firstPics.map(im => (im.decode ? im.decode().catch(() => {}) : null))),
        new Promise(res => setTimeout(res, HOLD + 1500))
      ]).then(() => setTimeout(lift, Math.max(0, HOLD - (performance.now() - t0))));
    }
  }

  /* ---------- project page: scrolling down slides the story sideways ---------- */
  const pjHs = $('.pj-hs');
  if (pjHs) {
    const track = $('.pj-track', pjHs);
    const bar = $('.pj-progress__bar i', pjHs);
    const pics = $$('.pj-ph img', track);
    const wide = window.matchMedia('(min-width: 861px)');
    let dist = 0, target = 0, cur = 0, raf = null;
    const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
    function tick() {
      cur += (target - cur) * 0.1;                          // eased follow, so it glides rather than snaps
      if (Math.abs(target - cur) < 0.4) cur = target;
      track.style.transform = `translate3d(${-cur}px,0,0)`;
      const vw = window.innerWidth;
      pics.forEach(im => {                                  // gentle parallax inside each photo
        const fr = im.parentNode.getBoundingClientRect();
        if (fr.right < -80 || fr.left > vw + 80) return;
        // shift in px, capped below the 6% the photo overhangs on each side, so its edge never shows
        const c = clamp((fr.left + fr.width / 2 - vw / 2) / vw, -1, 1);
        im.style.transform = `translate3d(${(-c * fr.width * 0.05).toFixed(1)}px,0,0)`;
      });
      raf = cur !== target ? requestAnimationFrame(tick) : null;
    }
    function onScroll() {
      if (!dist) return;
      const r = pjHs.getBoundingClientRect();
      const p = clamp(-r.top / (pjHs.offsetHeight - window.innerHeight), 0, 1);
      target = p * dist;
      if (bar) bar.style.transform = `scaleX(${p})`;
      if (!raf) raf = requestAnimationFrame(tick);
    }
    function size() {
      if (!wide.matches || reduce) { pjHs.style.height = ''; track.style.transform = ''; dist = 0; return; }
      dist = Math.max(0, track.scrollWidth - window.innerWidth);
      pjHs.style.height = (window.innerHeight + dist) + 'px';   // tall enough to scroll the whole track past
      onScroll();
    }
    // on phones the native swipe drives the progress line
    const stage = $('.pj-hs__stage', pjHs);
    stage.addEventListener('scroll', () => {
      if (dist || !bar) return;
      const max = stage.scrollWidth - stage.clientWidth;
      bar.style.transform = `scaleX(${max > 0 ? stage.scrollLeft / max : 0})`;
    }, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', size);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(size);
    size();
  }

  /* ---------- featured zoom (home): small photo -> opens up in the middle -> slides left -> words in ----------
     p runs 0 -> 1 while the tall section scrolls past its sticky stage:
       0.00-0.38  the photo opens from a small frame to its final size, still centred (never full screen)
       0.38-0.46  it holds for a beat
       0.46-0.72  it slides into its place on the left (on phones: up to the top)
       0.62-0.90  the words come in one after another on the right (phones: below) */
  const fz = $('.fz');
  if (fz) {
    const stage = $('.fz__stage', fz), ph = $('.fz__ph', fz), img = $('img', ph), label = $('.fz__label', fz);
    const text = $('.fz__text', fz), ins = $$('.fz__in', fz);
    const clamp01 = v => Math.min(1, Math.max(0, v));
    const easeIO = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    const seg = (p, a, b) => easeIO(clamp01((p - a) / (b - a)));
    const mixR = (A, B, t) => A.map((v, i) => v + (B[i] - v) * t);
    let rects = null, fzRaf = null, cur = 0, target = 0;
    function layout() {
      const W = innerWidth, H = innerHeight, pad = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--pad')) || 24;
      const hh = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-h')) || 80;
      const narrow = W < 861;
      const w0 = narrow ? W * 0.72 : Math.min(W * 0.42, 620), h0 = w0 * 0.66;
      const small = [(W - w0) / 2, (H - h0) / 2 + 18, w0, h0];
      const end = narrow
        ? [pad, hh + 8, W - 2 * pad, H * 0.4]
        : [pad, hh + 30, W * 0.56 - pad, H - hh - 30 - Math.max(40, H * 0.07)];
      // "open": the final size, but still centred on the screen
      const open = [(W - end[2]) / 2, narrow ? (H - end[3]) / 2 : end[1], end[2], end[3]];
      rects = { small, open, end };
      label.style.top = (small[1] - 38) + 'px';
      if (narrow) Object.assign(text.style, { left: pad + 'px', right: pad + 'px', top: (end[1] + end[3] + 22) + 'px', bottom: 'auto', justifyContent: 'flex-start' });
      else Object.assign(text.style, { left: (W * 0.56 + Math.min(72, W * 0.04)) + 'px', right: pad + 'px', top: end[1] + 'px', bottom: (H - end[1] - end[3]) + 'px', justifyContent: 'center' });
    }
    function paintFz(p) {
      const z = seg(p, 0, 0.38), s = seg(p, 0.46, 0.72);
      const r = z < 1 ? mixR(rects.small, rects.open, z) : mixR(rects.open, rects.end, s);
      ph.style.left = r[0] + 'px'; ph.style.top = r[1] + 'px'; ph.style.width = r[2] + 'px'; ph.style.height = r[3] + 'px';
      img.style.transform = `scale(${1.12 - 0.12 * z})`;
      label.style.opacity = 1 - clamp01(p / 0.12);
      ins.forEach((el, i) => {
        const t = seg(p, 0.62 + i * 0.05, 0.74 + i * 0.05);
        el.style.opacity = t; el.style.transform = `translateY(${(1 - t) * 22}px)`;
      });
    }
    function fzMeasure() {
      const rr = fz.getBoundingClientRect();
      target = clamp01(-rr.top / (fz.offsetHeight - innerHeight));
      if (!fzRaf) fzRaf = requestAnimationFrame(fzTick);
    }
    function fzTick() {
      cur += (target - cur) * 0.16;
      if (Math.abs(target - cur) < 0.0005) cur = target;
      paintFz(cur);
      fzRaf = cur !== target ? requestAnimationFrame(fzTick) : null;
    }
    if (reduce) fz.classList.add('is-static');
    else {
      layout(); paintFz(0); fzMeasure();
      addEventListener('scroll', fzMeasure, { passive: true });
      addEventListener('resize', () => { layout(); paintFz(cur); fzMeasure(); });
    }
  }

  /* ---------- counters: numbers count up from 0 when they come into view ---------- */
  const counters = $$('[data-count]');
  if (counters.length && 'IntersectionObserver' in window && !reduce) {
    counters.forEach(el => { el.textContent = '0'; });
    const cio = new IntersectionObserver(entries => entries.forEach(en => {
      if (!en.isIntersecting) return;
      cio.unobserve(en.target);
      const el = en.target, end = +el.dataset.count, dur = 1400 + Math.min(1200, end * 6);
      const t0 = performance.now();
      const step = now => {
        const p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - p, 3);
        el.textContent = Math.round(end * e).toLocaleString('en-SG');
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }), { threshold: 0.6 });
    counters.forEach(el => cio.observe(el));
  }

  /* ---------- testimonials: one review at a time, fading, with a progress line ---------- */
  const quotesBox = $('.quotes');
  if (quotesBox) {
    const qItems = $$('.quote', quotesBox);
    const qDots = $$('.quotes__dots button');
    const qBar = $('.quotes__bar i');
    const HOLD = 7000;                                    // ms each review stays
    let qi = 0, qTimer = null, qPaused = false;
    document.documentElement.style.setProperty('--quote-ms', HOLD + 'ms');
    function qShow(n) {
      qi = (n + qItems.length) % qItems.length;
      qItems.forEach((q, k) => q.classList.toggle('is-on', k === qi));
      qDots.forEach((d, k) => d.classList.toggle('is-on', k === qi));
      if (qBar) { qBar.classList.remove('is-run'); void qBar.offsetWidth; if (!qPaused && !reduce) qBar.classList.add('is-run'); }
    }
    function qPlay() { clearInterval(qTimer); if (!reduce) qTimer = setInterval(() => { if (!qPaused) qShow(qi + 1); }, HOLD); }
    qDots.forEach((d, k) => d.addEventListener('click', () => { qShow(k); qPlay(); }));
    quotesBox.addEventListener('mouseenter', () => { qPaused = true; if (qBar) qBar.classList.remove('is-run'); });
    quotesBox.addEventListener('mouseleave', () => { qPaused = false; qShow(qi); qPlay(); });
    qShow(0); qPlay();
  }

  /* ---------- menu ---------- */
  const menuBtn = $('.menu-btn');
  if (menuBtn) {
    menuBtn.addEventListener('click', () => {
      const open = document.body.classList.toggle('menu-open');
      menuBtn.setAttribute('aria-expanded', open);
    });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') document.body.classList.remove('menu-open'); });
  }

  /* ---------- page transitions ----------
     Going to About or Contact closes a shutter: six
     bronze slats drop in one after another with the page name in the middle, then on the new
     page they lift away from the bottom up. Every other link (project pages and so on) keeps
     the sideways colour wipe. The choice is stored in sessionStorage so the new page knows
     how to open; a tiny script in <head> covers it before the first paint so nothing flashes. */
  const curtain = $('.curtain'), shutter = $('.shutter');
  // Home and Portfolio are left out on purpose: each has its own opening (the hero film, the
  // falling photos), so links to them get no transition at all and go straight into it.
  const SHUTTER_PAGES = { 'about.html': 'About us', 'contact.html': 'Contact us' };
  const OWN_INTRO = url => !url.pathname.includes('/projects/') && /\/(index\.html|portfolio\.html)?$/.test(url.pathname);
  const SLATS = 6, SLAT_STEP = 55, SLAT_MS = 520;
  const shutterName = url => {
    const parts = url.pathname.split('/'), file = parts.pop();
    if (parts.includes('projects')) return null;
    return Object.prototype.hasOwnProperty.call(SHUTTER_PAGES, file) ? SHUTTER_PAGES[file] : null;
  };
  if (curtain && !reduce) {
    const mode = sessionStorage.getItem('curtain');
    if (mode) sessionStorage.removeItem('curtain');
    if (mode && mode.indexOf('shutter') === 0 && shutter) {
      $('.shutter__label', shutter).textContent = mode.slice(8);
      shutter.classList.add('is-cover');
      setTimeout(() => {
        shutter.classList.remove('is-cover');
        document.documentElement.classList.remove('is-shutter');
        shutter.classList.add('is-out');
        setTimeout(() => shutter.classList.remove('is-out'), SLAT_MS + SLATS * SLAT_STEP + 100);
      }, 260);
    } else if (mode === '1') {
      curtain.classList.add('is-cover');
      requestAnimationFrame(() => requestAnimationFrame(() => {
        curtain.classList.remove('is-cover');
        curtain.classList.add('is-out');
        setTimeout(() => curtain.classList.remove('is-out'), 800);
      }));
    }
    document.addEventListener('click', e => {
      const a = e.target.closest('a[href]');
      if (!a) return;
      const href = a.getAttribute('href');
      if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:') ||
          a.target === '_blank' || a.hasAttribute('download') || e.metaKey || e.ctrlKey || e.shiftKey) return;
      let url; try { url = new URL(href, location.href); } catch (_) { return; }
      if (url.origin !== location.origin) return;
      if (url.pathname === location.pathname && url.hash) return;
      if (OWN_INTRO(url)) return;
      e.preventDefault();
      document.body.classList.remove('menu-open');
      const name = shutter && shutterName(url);
      if (name) {
        sessionStorage.setItem('curtain', 'shutter:' + name);
        $('.shutter__label', shutter).textContent = name;
        shutter.classList.add('is-in');
        setTimeout(() => { location.href = url.href; }, SLAT_MS + (SLATS - 1) * SLAT_STEP + 120);
      } else {
        sessionStorage.setItem('curtain', '1');
        curtain.classList.add('is-in');
        setTimeout(() => { location.href = url.href; }, 620);
      }
    });
    window.addEventListener('pageshow', e => {
      if (!e.persisted) return;
      curtain.className = 'curtain';
      if (shutter) shutter.className = 'shutter';
      document.documentElement.classList.remove('is-shutter');
    });
  }

  /* ---------- scroll reveal, queued left to right ----------
     Text and photos fade in as they come into view. Everything that arrives together is
     put in a queue and shown one after another, left to right and top to bottom, so a row
     of photos comes in picture by picture and a heading comes in before its paragraph.
     Text: .q (a short rise). Photos and cards: .q-ph (a rise while the photo settles from a
     slight zoom). Sections with their own motion (hero, reel, stacked process cards,
     testimonials, word-by-word statements) are left alone. */
  const Q_TEXT = 'main h1, main h2, main h3, main p, main .label, main .btn, main .ul, main .h-section, main .stats, main .page-title, .footer__brand, .footer__col, .footer__bottom';
  const Q_PH = '.tile, .svc__item, .fh__img, .studio__ph, .strip__item, .pj-ph, .pj-nav a, .contact__map, .feat__lead, .feat__row';
  const Q_SKIP = '.fz, .hero, .ploader, .gprev, .pstack, .reel, .quotes, .menu, .words, .tile, .svc__item, .pj-nav, .curtain, .fh__logos, .feat__row, .feat__lead, .faq__a';
  const marked = new Set($$('.fade'));
  $$(Q_PH).forEach(el => { if (!el.closest('.fade')) { el.classList.add('q-ph'); marked.add(el); } });
  $$(Q_TEXT).forEach(el => {
    if (marked.has(el) || el.closest(Q_SKIP) || el.closest('.fade')) return;
    for (let a = el.parentElement; a; a = a.parentElement) if (marked.has(a)) return;   // its block already fades
    el.classList.add('q'); marked.add(el);
  });
  const qs = [...marked];
  const STEP_Q = 120;                                 // gap between two items in the queue
  let qEnd = 0;
  if (qs.length && 'IntersectionObserver' in window && !reduce) {
    const io = new IntersectionObserver(entries => {
      const inn = entries.filter(e => e.isIntersecting).map(e => e.target);
      if (!inn.length) return;
      const pos = new Map(inn.map(el => [el, el.getBoundingClientRect()]));
      inn.sort((a, b) => {
        const ra = pos.get(a), rb = pos.get(b);
        return Math.abs(ra.top - rb.top) > 40 ? ra.top - rb.top : ra.left - rb.left;
      });
      const now = performance.now();
      const start = Math.min(500, Math.max(0, qEnd - now));   // join a queue still running, never wait long
      inn.forEach((el, i) => {
        const d = start + i * STEP_Q;
        el.style.setProperty('--qd', d + 'ms');
        el.classList.add('is-in');
        io.unobserve(el);
        setTimeout(() => el.style.setProperty('--qd', '0ms'), d + 1600);   // later hovers keep their own timing
      });
      qEnd = now + start + inn.length * STEP_Q;
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.08 });
    qs.forEach(el => io.observe(el));
  } else qs.forEach(el => el.classList.add('is-in'));

  /* ---------- word-by-word reveal, driven by scroll (scrubs, smoothed) ---------- */
  const wordBlocks = $$('.words');
  if (wordBlocks.length) {
    // split text nodes into word spans (keeps <br> and inline tags intact)
    wordBlocks.forEach(block => {
      const walk = node => {
        Array.from(node.childNodes).forEach(n => {
          if (n.nodeType === 3) {
            const frag = document.createDocumentFragment();
            n.textContent.split(/(\s+)/).forEach(part => {
              if (!part) return;
              if (/^\s+$/.test(part)) frag.appendChild(document.createTextNode(' '));
              else { const w = document.createElement('span'); w.className = 'w'; w.textContent = part; frag.appendChild(w); }
            });
            n.replaceWith(frag);
          } else if (n.nodeType === 1 && n.tagName !== 'BR') walk(n);
        });
      };
      walk(block);
    });
    // Each block runs its own sweep, tied to its own place on the page: the words start faint
    // and turn solid one by one as you scroll, with a bronze highlight running just ahead.
    // Big statements take most of a screen of scrolling to read in; small labels go quickly.
    const blocks = wordBlocks.map(b => ({ el: b, ws: $$('.w', b), cur: 0, target: 0, big: b.classList.contains('h-statement') }));
    const FAINT = 0.14;
    let raf = null;
    const vh = () => window.innerHeight;
    function measure() {
      blocks.forEach(b => {
        const r = b.el.getBoundingClientRect();
        const from = vh() * 0.9;                                          // starts as the block comes up into view
        const dist = b.big ? vh() * 0.45 + r.height * 0.6 : vh() * 0.25;  // ...and is fully read by about mid screen
        b.target = Math.min(1, Math.max(0, (from - r.top) / dist));
        if (reduce) { b.cur = b.target; paint(b); }
      });
      if (!reduce && !raf) raf = requestAnimationFrame(tick);
    }
    function tick() {
      let moving = false;
      blocks.forEach(b => {
        if (Math.abs(b.target - b.cur) < 0.001) return;
        b.cur += (b.target - b.cur) * 0.14;                  // smoothing
        if (Math.abs(b.target - b.cur) < 0.001) b.cur = b.target; else moving = true;
        paint(b);
      });
      raf = moving ? requestAnimationFrame(tick) : null;
    }
    function paint(b) {
      const n = b.ws.length;
      b.ws.forEach((w, i) => {
        const k = i / n;                                     // each word gets its own slot in the sweep
        const v = Math.min(1, Math.max(0, (b.cur * 1.15 - k) * n / 2.2));   // ~2 words fading at a time
        const e = 1 - Math.pow(1 - v, 2);
        w.style.opacity = FAINT + (1 - FAINT) * e;
        w.style.transform = `translateY(${(1 - e) * 0.18}em)`;
        w.classList.toggle('is-hot', v > 0.05 && v < 0.95);
      });
    }
    window.addEventListener('scroll', measure, { passive: true });
    window.addEventListener('resize', measure);
    measure();
  }

  /* ---------- portfolio grid ---------- */
  const grid = $('.grid');
  if (grid) {
    const tiles = $$('.tile', grid);
    const canHover = window.matchMedia('(hover: hover)').matches;

    // grid-to-full preview (as on brilliancetech.ai): hovering a tile opens a wide preview over
    // the two cards on the OTHER half of the same row, so it sits right where you are looking and
    // nothing dims. Two cards side by side are close to 16:9, the shape most of the photos were
    // taken in. The photo first shows as two pieces in those two cells, then the gap between
    // them closes and they join into one image, which plays through the project's photos.
    if (canHover && !reduce) {
      const prev = document.createElement('a');
      prev.className = 'gprev';
      prev.innerHTML = '<div class="gprev__imgs"><img alt="" decoding="async"><img alt="" decoding="async"></div>' +
        '<i class="gprev__gut gprev__gut--v"></i><i class="gprev__gut gprev__gut--h"></i>' +
        '<div class="gprev__cta">View project</div><div class="gprev__cap"><span class="t"></span><span class="s"></span></div>';
      grid.appendChild(prev);
      const pimgs = $$('.gprev__imgs img', prev), capT = $('.t', prev), capS = $('.s', prev);
      const gutV = $('.gprev__gut--v', prev), gutH = $('.gprev__gut--h', prev);
      const STEP = 1600;                                  // after the first join, photos just play: one crossfade every 1.6 s
      let timer = null, idx = 0, imgs = [], on = 0, active = null, hideT = null, block = '';

      // grid geometry in cells
      function geo() {
        const vis = tiles.filter(t => !t.classList.contains('is-hidden'));
        const g = grid.getBoundingClientRect(), r = vis[0].getBoundingClientRect();
        const cs = getComputedStyle(grid);
        const gx = parseFloat(cs.columnGap) || 0, gy = parseFloat(cs.rowGap) || 0;
        const cols = Math.max(1, Math.round((g.width + gx) / (r.width + gx)));
        const rows = Math.ceil(vis.length / cols);
        return { g, cw: r.width, ch: r.height, gx, gy, cols, rows, ox: r.left - g.left, oy: r.top - g.top };
      }
      // the two cards on the opposite half from the hovered tile, on the hovered tile's own row
      function blockFor(tile, G) {
        const r = tile.getBoundingClientRect();
        const c = Math.round((r.left - G.g.left - G.ox) / (G.cw + G.gx));
        const row = Math.round((r.top - G.g.top - G.oy) / (G.ch + G.gy));
        const half = Math.floor(G.cols / 2);
        const c0 = c < half ? G.cols - 2 : 0;
        const r0 = row;
        return { c0, r0 };
      }
      function place(tile) {
        const G = geo();
        const { c0, r0 } = blockFor(tile, G);
        prev.style.left = (G.ox + c0 * (G.cw + G.gx)) + 'px';
        prev.style.top = (G.oy + r0 * (G.ch + G.gy)) + 'px';
        prev.style.width = (2 * G.cw + G.gx) + 'px';
        prev.style.height = G.ch + 'px';
        // the gutter bar sits exactly over the gap between the two cells
        prev.style.setProperty('--gx', G.gx + 'px');
        prev.style.setProperty('--gy', G.gy + 'px');
        prev.style.setProperty('--cw', G.cw + 'px');
        prev.style.setProperty('--ch', G.ch + 'px');
        return c0 + ',' + r0;
      }
      // two pieces -> one image: the gutter appears at once, then closes
      function join() {
        prev.classList.add('is-instant');
        prev.classList.remove('is-joined');
        void prev.offsetWidth;
        requestAnimationFrame(() => requestAnimationFrame(() => {
          prev.classList.remove('is-instant');
          prev.classList.add('is-joined');
        }));
      }
      function clearFlip() {}                              // (kept as a no-op: older per-photo split removed)
      // Photos are decoded off-screen first, so a large image never holds up the animation.
      let token = 0;
      const ready = {};
      function prep(src) {
        if (!ready[src]) {
          const im = new Image(); im.decoding = 'async'; im.src = src;
          ready[src] = (im.decode ? im.decode() : new Promise(r => { im.onload = r; im.onerror = r; })).catch(() => {});
        }
        return ready[src];
      }
      function show(i) {
        idx = (i + imgs.length) % imgs.length;
        const src = imgs[idx], mine = ++token;
        prep(src).then(() => {
          if (mine !== token) return;                      // a newer photo (or project) took over
          const next = pimgs[1 - on], cur = pimgs[on];
          next.src = src;
          next.classList.add('is-on'); cur.classList.remove('is-on'); on = 1 - on;
        });
        prep(imgs[(idx + 1) % imgs.length]);
      }
      function openFor(tile) {
        clearTimeout(hideT);
        if (active === tile) return;
        active = tile;
        imgs = (tile.dataset.imgs || '').split('|').filter(Boolean).map(s => s.replace('/thumb/', '/web/'));
        if (!imgs.length) return;
        prev.href = tile.getAttribute('href');
        capT.textContent = $('.tile__meta .t', tile).textContent;
        capS.textContent = $('.tile__meta .s', tile).textContent;
        const opening = !grid.classList.contains('is-previewing');
        const where = place(tile);
        if (opening || where !== block) prev.classList.add('is-jump');   // no sliding across the grid
        else prev.classList.remove('is-jump');
        block = where;
        grid.classList.add('is-previewing');
        clearInterval(timer);
        clearFlip();
        const cover = $('.tile__img img', tile);
        pimgs.forEach(x => x.classList.remove('is-on')); on = 0;
        token++;
        pimgs[0].src = cover.currentSrc || cover.src;       // instant: the cover that is already loaded
        pimgs[0].classList.add('is-on');
        idx = 0;
        join();
        prep(imgs[0]).then(() => { if (active === tile) show(0); });
        if (imgs[1]) prep(imgs[1]);
        // the two-card split happens once, on opening; after that the photos simply play
        timer = setInterval(() => show(idx + 1), STEP);
      }
      function closeAll() {
        hideT = setTimeout(() => {
          clearInterval(timer); timer = null; active = null; token++; block = ''; clearFlip();
          grid.classList.remove('is-previewing');
          prev.classList.remove('is-joined');
        }, 80);
      }
      tiles.forEach(tile => tile.addEventListener('mouseenter', () => openFor(tile)));
      prev.addEventListener('mouseenter', () => clearTimeout(hideT));
      grid.addEventListener('mouseleave', closeAll);
      window.addEventListener('resize', () => { if (active) place(active); });
    }

    // filter + search
    const buttons = $$('.gbar__nav button');
    const search = $('.gbar__search input');
    const empty = $('.grid-empty');
    let tag = 'selected', q = '';
    function apply() {
      let shown = 0;
      tiles.forEach(t => {
        const tags = (t.dataset.tags || '').split(' ');
        const hay = (t.dataset.search || '').toLowerCase();
        const ok = (tag === 'selected' || tags.includes(tag)) && (!q || hay.includes(q));
        t.classList.toggle('is-hidden', !ok);
        if (ok) shown++;
      });
      if (empty) empty.classList.toggle('is-on', shown === 0);
    }
    buttons.forEach(b => b.addEventListener('click', () => {
      buttons.forEach(x => x.classList.remove('is-active'));
      b.classList.add('is-active');
      tag = b.dataset.tag; apply();
    }));
    if (search) search.addEventListener('input', () => { q = search.value.trim().toLowerCase(); apply(); });

    // view toggle (mosaic / list)
    $$('.gbar__view button').forEach(b => b.addEventListener('click', () => {
      $$('.gbar__view button').forEach(x => x.classList.remove('is-active'));
      b.classList.add('is-active');
      grid.classList.toggle('is-list', b.dataset.view === 'list');
    }));

    // deep-link: /portfolio.html?go=residential
    const want = new URLSearchParams(location.search).get('go');
    if (want) { const b = buttons.find(x => x.dataset.tag === want); if (b) b.click(); }
  }

  /* ---------- process cards: title bars stack via sticky; the covered photo dims a little ---------- */
  const pcards = $$('.pcard');
  if (pcards.length && !reduce) {
    function stack() {
      pcards.forEach((card, i) => {
        const next = pcards[i + 1]; const photo = $('.pcard__photo', card);
        if (!next) { photo.style.opacity = ''; return; }
        const r = photo.getBoundingClientRect(), nr = next.getBoundingClientRect();
        const p = Math.min(1, Math.max(0, (r.bottom - nr.top) / r.height));   // how far the next card covers this photo
        photo.style.opacity = 1 - p * 0.6;
      });
    }
    window.addEventListener('scroll', stack, { passive: true });
    window.addEventListener('resize', stack);
    stack();
  }

  /* ---------- white logo + links while a dark block (Our Process, the footer) sits under the header ---------- */
  const darkBlocks = $$('.process, .footer');
  if (darkBlocks.length) {
    const headerTone = () => {
      const dark = darkBlocks.some(b => { const r = b.getBoundingClientRect(); return r.top < 70 && r.bottom > 70; });
      document.body.classList.toggle('on-dark', dark);
    };
    window.addEventListener('scroll', headerTone, { passive: true });
    window.addEventListener('resize', headerTone);
    headerTone();
  }

  /* ---------- milestones line fills as you scroll ---------- */
  const msLine = $('.ms-line__fill');
  if (msLine) {
    const list = $('.ms-list');
    const dots = $$('.ms__dot');
    function fill() {
      const r = list.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (window.innerHeight * 0.6 - r.top) / r.height));
      msLine.style.height = (p * 100) + '%';
      dots.forEach(d => d.classList.toggle('is-on', d.getBoundingClientRect().top < window.innerHeight * 0.6));
    }
    window.addEventListener('scroll', fill, { passive: true });
    window.addEventListener('resize', fill);
    fill();
  }

  /* ---------- lightbox: the clicked photo zooms out of the page into the viewer;
     scroll, swipe, arrows or the thumbnail strip move through the whole portfolio, endlessly ---------- */
  const photos = window.PORTFOLIO_PHOTOS;
  const openers = $$('[data-photo]');
  if (photos && photos.length && openers.length) {
    const root = location.pathname.includes('/projects/') ? '../../' : '';
    const lb = document.createElement('div');
    lb.className = 'lb';
    lb.innerHTML = '<div class="lb__bg"></div><div class="lb__stage"><img class="lb__img" alt=""><img class="lb__img" alt=""></div>' +
      '<div class="lb__top"><div class="lb__cap"></div><button class="lb__close" aria-label="Close"></button></div>' +
      '<button class="lb__arrow lb__arrow--prev" aria-label="Previous"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button>' +
      '<button class="lb__arrow lb__arrow--next" aria-label="Next"><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button>' +
      '<div class="lb__thumbs"></div>';
    document.body.appendChild(lb);
    const imgs = $$('.lb__img', lb), cap = $('.lb__cap', lb), strip = $('.lb__thumbs', lb), stage = $('.lb__stage', lb);
    const wrap = i => ((i % photos.length) + photos.length) % photos.length;
    const src = i => root + photos[wrap(i)].s;
    let idx = 0, on = 0, busy = false, origin = null;
    photos.forEach((p, i) => {
      const t = document.createElement('button'); t.className = 'lb__thumb'; t.setAttribute('aria-label', p.t + ' ' + (i + 1));
      t.innerHTML = '<img alt="" loading="lazy" src="' + root + p.s.replace('/web/', '/thumb/') + '">';
      t.addEventListener('click', () => show(i, i > idx ? 1 : -1));
      strip.appendChild(t);
    });
    const thumbs = $$('.lb__thumb', strip);
    function fitRect(w, h) {
      // where a w x h photo sits when fitted inside the stage
      const s = stage.getBoundingClientRect();
      const k = Math.min(s.width / w, s.height / h);
      const fw = w * k, fh = h * k;
      return { x: s.left + (s.width - fw) / 2, y: s.top + (s.height - fh) / 2, w: fw, h: fh };
    }
    function mark(i) {
      idx = wrap(i);
      cap.innerHTML = '<b>' + photos[idx].t + '</b><span>' + (idx + 1) + ' / ' + photos.length + '</span>';
      thumbs.forEach((t, k) => t.classList.toggle('is-on', k === idx));
      thumbs[idx].scrollIntoView({ block: 'nearest', inline: 'center', behavior: reduce ? 'auto' : 'smooth' });
      [1, -1].forEach(d => { const im = new Image(); im.src = src(idx + d); });
    }
    function show(i, dir) {
      if (busy) return;
      busy = true;
      const next = imgs[1 - on], cur = imgs[on];
      next.src = src(i);
      const go = () => {
        next.style.transition = 'none';
        next.style.transform = 'translateX(' + (dir || 1) * 40 + 'px)'; next.style.opacity = 0;
        void next.offsetWidth;
        next.style.transition = '';
        next.classList.add('is-on'); next.style.transform = ''; next.style.opacity = '';
        cur.classList.remove('is-on'); cur.style.transform = 'translateX(' + (dir || 1) * -40 + 'px)';
        on = 1 - on;
        setTimeout(() => { cur.style.transform = ''; busy = false; }, 420);
      };
      next.complete ? go() : next.addEventListener('load', go, { once: true });
      mark(i);
    }
    function open(i, fromEl) {
      lb.classList.add('is-open'); document.body.classList.add('lb-open');
      origin = fromEl && fromEl.querySelector('img');
      const first = imgs[on];
      imgs.forEach(x => { x.classList.remove('is-on'); x.style.transform = ''; x.style.opacity = ''; });
      first.src = src(i);
      mark(i);
      const land = () => {
        first.classList.add('is-on');
        if (origin && !reduce) {
          // FLIP: start from the thumbnail's rect on the page, settle into the fitted rect
          const o = origin.getBoundingClientRect();
          const f = fitRect(first.naturalWidth || o.width, first.naturalHeight || o.height);
          const sx = o.width / f.w, sy = o.height / f.h;
          first.style.transition = 'none';
          first.style.transformOrigin = '0 0';
          first.style.transform = 'translate(' + (o.left - f.x) + 'px,' + (o.top - f.y) + 'px) scale(' + sx + ',' + sy + ')';
          void first.offsetWidth;
          first.style.transition = 'transform 0.6s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.4s';
          first.style.transform = 'translate(0,0) scale(1,1)';
          setTimeout(() => { first.style.transition = ''; first.style.transformOrigin = ''; }, 650);
        }
        requestAnimationFrame(() => lb.classList.add('is-shown'));
      };
      first.complete ? land() : first.addEventListener('load', land, { once: true });
    }
    function close() {
      const cur = imgs[on];
      const back = origin && !reduce && openers.some(o => o.contains(origin)) && wrap(idx) === +origin.closest('[data-photo]').dataset.photo;
      lb.classList.remove('is-shown');
      if (back) {
        const o = origin.getBoundingClientRect();
        const f = cur.getBoundingClientRect();
        cur.style.transition = 'transform 0.5s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.3s 0.2s';
        cur.style.transformOrigin = '0 0';
        cur.style.transform = 'translate(' + (o.left - f.left) + 'px,' + (o.top - f.top) + 'px) scale(' + o.width / f.width + ',' + o.height / f.height + ')';
      }
      setTimeout(() => {
        lb.classList.remove('is-open'); document.body.classList.remove('lb-open');
        imgs.forEach(x => { x.classList.remove('is-on'); x.style.transition = ''; x.style.transform = ''; x.style.transformOrigin = ''; });
      }, back ? 480 : 300);
    }
    openers.forEach(o => o.addEventListener('click', e => { e.preventDefault(); open(+o.dataset.photo || 0, o); }));
    $('.lb__close', lb).addEventListener('click', close);
    $('.lb__bg', lb).addEventListener('click', close);
    $('.lb__arrow--prev', lb).addEventListener('click', () => show(idx - 1, -1));
    $('.lb__arrow--next', lb).addEventListener('click', () => show(idx + 1, 1));
    document.addEventListener('keydown', e => {
      if (!lb.classList.contains('is-open')) return;
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === ' ') { e.preventDefault(); show(idx + 1, 1); }
      if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); show(idx - 1, -1); }
    });
    let acc = 0, last = 0;
    lb.addEventListener('wheel', e => {
      if (e.target.closest('.lb__thumbs')) return;          // the strip scrolls on its own
      e.preventDefault();
      const now = performance.now();
      if (now - last > 180) acc = 0;
      acc += e.deltaY + e.deltaX; last = now;
      if (Math.abs(acc) > 60 && !busy) { const d = acc > 0 ? 1 : -1; show(idx + d, d); acc = 0; }
    }, { passive: false });
    let tx = 0, ty = 0;
    lb.addEventListener('touchstart', e => { tx = e.touches[0].clientX; ty = e.touches[0].clientY; }, { passive: true });
    lb.addEventListener('touchend', e => {
      if (e.target.closest('.lb__thumbs')) return;
      const dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty;
      if (Math.abs(dx) > 40 || Math.abs(dy) > 40) { const d = (Math.abs(dx) > Math.abs(dy) ? dx : dy) < 0 ? 1 : -1; show(idx + d, d); }
    }, { passive: true });
  }

  /* ---------- contact form: posts to FormSubmit, which emails the enquiry to the studio ----------
     A normal (non-AJAX) post so the floor plan file goes along as an attachment; FormSubmit then
     sends the visitor back here with ?sent=1 and we show a thank-you line. */
  const form = $('form#enquiry');
  if (form) {
    const note = $('.form__note', form);
    if (new URLSearchParams(location.search).get('sent') === '1') {
      note.textContent = 'Thank you, your enquiry has been sent. We will be in touch within one working day.';
      note.classList.add('is-sent');
      requestAnimationFrame(() => form.scrollIntoView({ block: 'center' }));
    }
    form.addEventListener('submit', e => {
      if (!form.checkValidity()) { e.preventDefault(); form.reportValidity(); return; }
      form.elements._next.value = location.origin + location.pathname + '?sent=1';
      form.elements._replyto.value = form.elements.Email.value.trim();
      const btn = $('button[type="submit"]', form);
      if (btn) { btn.disabled = true; btn.textContent = 'Sending…'; }
    });
  }

  /* ---------- share link on project pages ---------- */
  const share = $('[data-share]');
  if (share) share.addEventListener('click', async e => {
    e.preventDefault();
    const data = { title: document.title, url: location.href };
    try {
      if (navigator.share) await navigator.share(data);
      else { await navigator.clipboard.writeText(location.href); share.textContent = 'Link copied'; setTimeout(() => share.textContent = 'Share', 1800); }
    } catch (_) {}
  });
})();
