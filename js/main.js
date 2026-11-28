/* =========================================================
   Ravindra Singh Nagarkoti — Portfolio interactions
   GSAP + ScrollTrigger + Lenis (graceful fallback without them).
   Motion values are read from css/tokens.css so CSS and JS stay in sync.
   ========================================================= */
(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];

  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const hasGsap = !!(window.gsap && window.ScrollTrigger);
  const nav = $('#nav');

  /* ---------------- Motion tokens (from CSS custom properties) ---------------- */
  const rootStyle = getComputedStyle(document.documentElement);
  const token = (name, fallback) => rootStyle.getPropertyValue(name).trim() || fallback;
  const seconds = (name, fallback) => parseFloat(token(name, '')) || fallback;

  const DUR = {
    instant: seconds('--dur-instant', 0.12),
    follow: seconds('--dur-follow', 0.15),
    fast: seconds('--dur-fast', 0.3),
    base: seconds('--dur-base', 0.6),
    slow: seconds('--dur-slow', 1.2),
    slower: seconds('--dur-slower', 1.8),
    ambient: seconds('--dur-ambient', 3),
    marquee: seconds('--dur-marquee', 38),
  };
  const EASE = {
    out: token('--gsap-ease-out', 'expo.out'),
    in: token('--gsap-ease-in', 'expo.in'),
    inOut: token('--gsap-ease-in-out', 'expo.inOut'),
    soft: token('--gsap-ease-soft', 'power3.out'),
    wave: token('--gsap-ease-wave', 'sine.inOut'),
    pop: token('--gsap-ease-pop', 'back.out(1.7)'),
    spring: token('--gsap-ease-spring', 'elastic.out(1, 0.4)'),
    linear: 'none',
  };

  /* ---------------- Always-on (no library needed) ---------------- */

  // Year + live Bangalore clock
  $('#year').textContent = new Date().getFullYear();
  const clockEl = $('#clock');
  const fmt = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hour12: true });
  const tickClock = () => { clockEl.textContent = fmt.format(new Date()).toUpperCase(); };
  tickClock();
  setInterval(tickClock, 15000);

  // Build Mediapipe-style hand skeleton (21 landmarks)
  buildHand();

  // Live-project QR codes: each [data-qr] link encodes its own href (absolute or relative).
  buildQrCodes();
  const host = location.hostname;
  const hostEl = $('[data-live-host]');
  if (hostEl && host && !/^(localhost|127\.|0\.0\.0\.0)/.test(host)) hostEl.textContent = host;

  // CGPA rings: final state by default (animated later if GSAP is available)
  const RING_C = 2 * Math.PI * 56;
  $$('[data-ring]').forEach((ring) => {
    $('.ring__fill', ring).style.strokeDashoffset = RING_C * (1 - parseFloat(ring.dataset.ring) / 10);
  });

  // Mobile menu
  let lenis = null;
  const toggle = $('#menuToggle');
  const menu = $('#menu');
  const setMenu = (open) => {
    document.body.classList.toggle('menu-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    menu.setAttribute('aria-hidden', String(!open));
    if (lenis) open ? lenis.stop() : lenis.start();
  };
  toggle.addEventListener('click', () => setMenu(!document.body.classList.contains('menu-open')));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });

  // Skills spotlight follows pointer
  const skillsGrid = $('#skillsGrid');
  skillsGrid.addEventListener('pointermove', (e) => {
    $$('.skill-card', skillsGrid).forEach((card) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${e.clientX - r.left}px`);
      card.style.setProperty('--my', `${e.clientY - r.top}px`);
    });
  });

  // Nav active pill
  const pill = $('.nav__pill');
  const navLinks = $$('.nav__links a');
  let activeId = null;
  const movePill = () => {
    const link = navLinks.find((a) => a.dataset.section === activeId);
    navLinks.forEach((a) => a.classList.toggle('is-active', a === link));
    if (!link) { pill.style.opacity = '0'; return; }
    pill.style.opacity = '1';
    pill.style.width = `${link.offsetWidth}px`;
    pill.style.transform = `translateX(${link.offsetLeft}px)`;
  };
  const setActive = (id) => { if (id !== activeId) { activeId = id; movePill(); } };
  window.addEventListener('resize', movePill);

  const setNavTheme = (dark) => {
    if (dark) nav.dataset.theme = 'dark';
    else delete nav.dataset.theme;
  };

  /* ---------------- Fallback: no GSAP or reduced motion ---------------- */
  if (!hasGsap || reduceMotion) {
    const loader = $('#loader');
    if (loader) loader.remove();
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((entries) => {
        entries.forEach((en) => { if (en.isIntersecting) setActive(en.target.id); });
      }, { rootMargin: '-50% 0px -50% 0px' });
      $$('main section[id]').forEach((s) => io.observe(s));
      const darkIo = new IntersectionObserver((entries) => {
        entries.forEach((en) => { if (en.isIntersecting) setNavTheme(true); else if (en.boundingClientRect.top > 0 || en.boundingClientRect.bottom < 60) setNavTheme(false); });
      }, { rootMargin: '-50px 0px -95% 0px' });
      $$('.section--panel').forEach((s) => darkIo.observe(s));
    }
    $$('a[href^="#"]').forEach((a) => a.addEventListener('click', () => setMenu(false)));
    return;
  }

  /* ---------------- Full experience ---------------- */
  gsap.registerPlugin(ScrollTrigger);
  window.scrollTo(0, 0);

  // Smooth scroll
  if (window.Lenis) {
    lenis = new Lenis({ duration: DUR.slow, easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((time) => lenis.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);
    lenis.stop();
  }

  // Anchor links
  $$('a[href^="#"]').forEach((a) => {
    a.addEventListener('click', (e) => {
      const hash = a.getAttribute('href');
      const target = hash === '#top' ? 0 : $(hash);
      if (target === null) return;
      e.preventDefault();
      setMenu(false);
      if (lenis) lenis.scrollTo(target, { duration: DUR.slower });
      else if (target === 0) window.scrollTo({ top: 0, behavior: 'smooth' });
      else target.scrollIntoView({ behavior: 'smooth' });
    });
  });

  /* ---------- Text splitting ---------- */
  function splitText(el, perChar) {
    const walk = (node) => {
      [...node.childNodes].forEach((child) => {
        if (child.nodeType === 3) {
          const frag = document.createDocumentFragment();
          child.textContent.split(/(\s+)/).forEach((tok) => {
            if (!tok) return;
            if (/^\s+$/.test(tok)) { frag.appendChild(document.createTextNode(' ')); return; }
            const word = document.createElement('span');
            if (perChar) {
              word.className = 'split-chars';
              [...tok].forEach((ch) => {
                const c = document.createElement('span');
                c.className = 'split-char';
                c.textContent = ch;
                word.appendChild(c);
              });
            } else {
              word.className = 'split-word';
              const inner = document.createElement('span');
              inner.className = 'split-word__inner';
              inner.textContent = tok;
              word.appendChild(inner);
            }
            frag.appendChild(word);
          });
          node.replaceChild(frag, child);
        } else if (child.nodeType === 1) walk(child);
      });
    };
    walk(el);
    return $$(perChar ? '.split-char' : '.split-word__inner', el);
  }

  /* ---------- Reveal manager ----------
     One-shot reveals keyed off each element's real on-screen position, checked every frame.
     Robust to fast scrolling, anchor jumps, pinning and the horizontal projects track. */
  const reveals = [];
  let revealsOn = false;
  const onReveal = (el, play, at = 0.88) => reveals.push({ el, play, at });
  const revealTween = (el, tween, at) => onReveal(el, () => tween.play(), at);
  gsap.ticker.add(() => {
    if (!revealsOn || !reveals.length) return;
    const vh = window.innerHeight;
    const vw = window.innerWidth;
    for (let i = reveals.length - 1; i >= 0; i--) {
      const { el, play, at } = reveals[i];
      const r = el.getBoundingClientRect();
      if (!r.width && !r.height) continue;
      if (r.top < vh * at && r.left < vw * at) {
        reveals.splice(i, 1);
        play();
      }
    }
  });

  const heroChars = $$('[data-chars]').flatMap((el) => splitText(el, true));

  /* ---------- Loader → Hero intro ---------- */
  const loader = $('#loader');
  const barEl = $('#loaderBar');
  const ringFill = $('.loader__ring-fill');
  const RING_LEN = 2 * Math.PI * 64;
  const odometer = buildOdometer($('#loaderOdo'), 3);
  const loaderChars = splitText($('#loaderName'), true);
  const roles = $$('.loader__roles .eyebrow');
  const counter = { v: 0 };
  const setProgress = () => {
    const v = counter.v;
    odometer(Math.round(v));
    ringFill.style.strokeDashoffset = RING_LEN * (1 - v / 100);
    barEl.style.transform = `scaleX(${v / 100})`;
  };

  function heroIntro() {
    const tl = gsap.timeline({ defaults: { ease: EASE.out, duration: DUR.slow } });
    tl.from(heroChars, { yPercent: 120, rotate: 8, stagger: 0.028 }, 0)
      .from('.hero__eyebrow', { y: 24, autoAlpha: 0 }, 0.15)
      .from('.portrait', { y: 90, autoAlpha: 0, scale: 0.9, duration: DUR.slower }, 0.1)
      .fromTo('.portrait__frame', { clipPath: 'circle(0% at 50% 50%)' }, { clipPath: 'circle(75% at 50% 50%)', duration: DUR.slower, ease: EASE.inOut }, 0.25)
      .from('.portrait__img', { scale: 1.4, duration: DUR.slower }, 0.25)
      .from('.portrait__orbit', { autoAlpha: 0, duration: DUR.slow }, 0.7)
      .from('.portrait__sat-pos', { scale: 0, autoAlpha: 0, stagger: 0.12, duration: DUR.base, ease: EASE.pop }, 0.9)
      .from('.hero__lead', { y: 30, autoAlpha: 0 }, 0.55)
      .from('.hero__actions > *', { y: 30, autoAlpha: 0, stagger: 0.1 }, 0.65)
      .from('.hero__badge', { y: 40, autoAlpha: 0, scale: 0.85, stagger: 0.12, ease: EASE.pop }, 0.8)
      .from('.nav > *', { y: -40, autoAlpha: 0, stagger: 0.07 }, 0.4)
      .from('.hero__scroll', { autoAlpha: 0, y: 20 }, 1.1);
    return tl;
  }

  // Loader: ring + odometer count to 100, name and roles animate in, then curtains split open
  const LOAD_TIME = DUR.slower * 1.4;
  gsap.set(roles, { yPercent: 110 });
  const intro = gsap.timeline();
  intro
    .from('.loader__mark', { scale: 0.6, autoAlpha: 0, rotate: -90, duration: DUR.slow, ease: EASE.out }, 0)
    .from('.loader__monogram', { yPercent: 60, autoAlpha: 0, duration: DUR.slow, ease: EASE.out }, 0.1)
    .from(loaderChars, { yPercent: 120, rotate: 6, duration: DUR.slow, stagger: 0.022, ease: EASE.out }, 0.2)
    .from('.loader__meta > *', { y: 24, autoAlpha: 0, duration: DUR.base, stagger: 0.1, ease: EASE.out }, 0.3)
    .to(counter, { v: 100, duration: LOAD_TIME, ease: EASE.inOut, onUpdate: setProgress }, 0.2);

  // Roles slide through one by one while loading; the last one stays
  const roleStep = LOAD_TIME / roles.length;
  roles.forEach((role, i) => {
    const at = 0.45 + i * roleStep;
    intro.to(role, { yPercent: 0, duration: DUR.base, ease: EASE.out }, at);
    if (i < roles.length - 1) intro.to(role, { yPercent: -110, duration: DUR.base * 0.8, ease: EASE.in }, at + roleStep - DUR.base * 0.4);
  });

  intro
    .addLabel('exit', 0.2 + LOAD_TIME + 0.15)
    .to('.loader__mark', { scale: 1.3, autoAlpha: 0, duration: DUR.base, ease: EASE.in }, 'exit')
    .to(loaderChars, { yPercent: -120, duration: DUR.base, stagger: 0.008, ease: EASE.in }, 'exit')
    .to('.loader__roles, .loader__meta, .loader__bar, .loader__glow', { autoAlpha: 0, duration: DUR.fast }, 'exit')
    .to('.loader__panel--top', { yPercent: -100, duration: DUR.slow, ease: EASE.inOut }, 'exit+=0.35')
    .to('.loader__panel--bottom', { yPercent: 100, duration: DUR.slow, ease: EASE.inOut }, 'exit+=0.35')
    .add(() => {
      loader.remove();
      revealsOn = true;
      if (lenis) lenis.start();
    })
    .add(heroIntro(), 'exit+=0.7');

  /* ---------- Hero ambient motion ---------- */
  gsap.to('.hero__badge--work', { yPercent: -18, duration: DUR.ambient, ease: EASE.wave, yoyo: true, repeat: -1 });
  gsap.to('.hero__badge--status', { yPercent: 16, duration: DUR.ambient * 1.1, ease: EASE.wave, yoyo: true, repeat: -1, delay: 0.5 });

  // Scroll-out parallax for hero
  gsap.to('.hero__copy', {
    yPercent: -12, autoAlpha: 0.2, ease: EASE.linear,
    scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true },
  });
  // Image starts top-aligned (full head visible) and drifts up only as the hero scrolls away
  gsap.fromTo('.portrait__img', { yPercent: 0 }, {
    yPercent: -6, ease: EASE.linear,
    scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true },
  });

  /* ---------- Projects: pinned horizontal scroll (desktop) ---------- */
  // Created early so pin spacing is accounted for by triggers below it.
  const mm = gsap.matchMedia();
  const track = $('#projectsTrack');
  const projectsBar = $('#projectsBar');

  mm.add('(min-width: 901px)', () => {
    const distance = () => Math.max(0, track.offsetWidth - window.innerWidth);
    gsap.to(track, {
      x: () => -distance(), ease: EASE.linear,
      scrollTrigger: {
        trigger: '.projects', start: 'top top', end: () => `+=${distance()}`,
        pin: true, scrub: 1, anticipatePin: 1, invalidateOnRefresh: true,
        onUpdate: (self) => { projectsBar.style.transform = `scaleX(${self.progress})`; },
      },
    });
  });

  // Cards fly in as they reach the viewport (works for horizontal + vertical layouts)
  $$('.project-card', track).forEach((card) => {
    revealTween(card, gsap.from(card, { y: 90, rotate: 3, scale: 0.94, autoAlpha: 0, duration: DUR.slow, ease: EASE.out, paused: true }), 0.95);
  });
  projectVisuals();

  function projectVisuals() {
    // Hand landmarks drawing
    const handCard = $('.hand-cam').closest('.project-card');
    const bones = $$('.hand__bones line');
    const joints = $$('.hand__joints circle');
    gsap.set(bones, { strokeDasharray: 1, strokeDashoffset: 1 });
    const handTl = gsap.timeline({ paused: true, defaults: { duration: DUR.base } })
      .to(bones, { strokeDashoffset: 0, stagger: 0.04, ease: EASE.soft })
      .from(joints, { scale: 0, transformOrigin: '50% 50%', stagger: 0.025, ease: EASE.pop }, 0.1)
      .from('.hand-cam__box', { autoAlpha: 0, scale: 0.9, transformOrigin: '50% 50%', ease: EASE.out }, 0.6)
      .from('.hand-cam__label', { autoAlpha: 0, y: 10, ease: EASE.out }, 0.9);
    revealTween(handCard, handTl, 0.75);

    // Tasks ticking off
    const taskCard = $('.task-app').closest('.project-card');
    const tasks = $$('.task');
    const progress = $('#taskProgress');
    const label = $('#taskProgressLabel');
    tasks.forEach((t) => t.classList.remove('is-done'));
    progress.style.width = '0%';
    label.textContent = `0 / ${tasks.length}`;
    const taskTl = gsap.timeline({ paused: true });
    taskTl.from(tasks, { x: -30, autoAlpha: 0, duration: DUR.base, stagger: 0.08, ease: EASE.out });
    tasks.slice(0, 3).forEach((t, i) => {
      const at = 0.8 + i * 0.5;
      taskTl.add(() => {
        t.classList.add('is-done');
        label.textContent = `${i + 1} / ${tasks.length}`;
      }, at).to(progress, { width: `${((i + 1) / tasks.length) * 100}%`, duration: DUR.fast, ease: EASE.soft }, at);
    });
    revealTween(taskCard, taskTl, 0.75);

    // Taskloom worker log
    const loomCard = $('.loom').closest('.project-card');
    const loomTl = gsap.timeline({ paused: true })
      .from('.loom__term', { y: 50, autoAlpha: 0, duration: DUR.slow, ease: EASE.out })
      .from('.loom__cmd', { clipPath: 'inset(0 100% 0 0)', duration: DUR.slow, ease: EASE.soft }, 0.3)
      .from('.loom__line', { x: -24, autoAlpha: 0, duration: DUR.base, stagger: 0.18, ease: EASE.out }, 0.9)
      .from('.loom__stat', { y: 10, autoAlpha: 0, duration: DUR.base, stagger: 0.08, ease: EASE.out }, 1.6);
    revealTween(loomCard, loomTl, 0.75);

    // Snip: long link in, short link out, clicks counting up
    const snipCard = $('.snip-mock').closest('.project-card');
    const clicksEl = $('#snipClicks');
    const clicks = { v: 0 };
    const clicksTotal = parseInt(clicksEl.textContent, 10);
    clicksEl.textContent = '0';
    const snipTl = gsap.timeline({ paused: true })
      .from('.snip-mock__window', { y: 50, autoAlpha: 0, duration: DUR.slow, ease: EASE.out })
      .from('.snip-mock__long', { clipPath: 'inset(0 100% 0 0)', duration: DUR.slow, ease: EASE.soft }, 0.3)
      .fromTo('.snip-mock__btn', { scale: 1 }, { scale: 0.9, duration: DUR.instant, yoyo: true, repeat: 1, ease: EASE.soft }, 1.1)
      .from('.snip-mock__result', { y: -12, scale: 0.92, autoAlpha: 0, duration: DUR.base, ease: EASE.pop }, 1.3)
      .from('.snip-mock__copy', { scale: 0, autoAlpha: 0, duration: DUR.base, ease: EASE.pop }, 1.7)
      .from('.snip-mock__chart i', { scaleY: 0, duration: DUR.base, stagger: 0.07, ease: EASE.out }, 1.5)
      .to(clicks, { v: clicksTotal, duration: DUR.slower, ease: EASE.soft, onUpdate: () => { clicksEl.textContent = Math.round(clicks.v); } }, 1.5);
    revealTween(snipCard, snipTl, 0.75);

    // QR code tile
    $$('[data-qr]:not([hidden])').forEach((qr) => {
      revealTween(qr, gsap.from(qr, { scale: 0.6, rotate: -8, autoAlpha: 0, duration: DUR.base, ease: EASE.pop, paused: true }), 0.95);
    });

    // Website mock
    const webCard = $('.browser-mock').closest('.project-card');
    const webTl = gsap.timeline({ paused: true })
      .from('.browser-mock__window', { y: 60, autoAlpha: 0, duration: DUR.slow, ease: EASE.out })
      .from('.browser-mock__avatar, .browser-mock__lines i, .browser-mock__cards span', { scale: 0.6, autoAlpha: 0, duration: DUR.base, stagger: 0.06, ease: EASE.pop }, 0.3);
    revealTween(webCard, webTl, 0.75);
  }

  /* ---------- Generic reveals ---------- */
  $$('[data-split]').forEach((el) => {
    const words = splitText(el, false);
    revealTween(el, gsap.from(words, { yPercent: 115, rotate: 4, duration: DUR.slow, stagger: 0.06, ease: EASE.out, paused: true }), 0.88);
  });

  $$('[data-reveal]').forEach((el) => {
    revealTween(el, gsap.from(el, { y: 40, autoAlpha: 0, duration: DUR.slow, ease: EASE.out, paused: true }), 0.9);
  });

  // Grouped cards: siblings reveal together with a stagger
  const groups = new Set($$('[data-reveal-group]').map((el) => el.parentElement));
  groups.forEach((parent) => {
    const items = [...parent.children].filter((c) => c.matches('[data-reveal-group]'));
    revealTween(parent, gsap.from(items, { y: 70, autoAlpha: 0, scale: 0.96, duration: DUR.slow, stagger: 0.1, ease: EASE.out, paused: true }), 0.88);
  });

  // About statement: words light up as you scroll
  $$('[data-scrub-words]').forEach((el) => {
    el.classList.add('split--no-mask');
    const words = splitText(el, false);
    gsap.fromTo(words, { opacity: 0.13 }, {
      opacity: 1, stagger: 0.08, ease: EASE.linear,
      scrollTrigger: { trigger: el, start: 'top 80%', end: 'bottom 50%', scrub: true },
    });
  });

  // Counters
  $$('[data-count]').forEach((el) => {
    const end = parseFloat(el.dataset.count);
    const decimals = parseInt(el.dataset.decimals || '0', 10);
    const suffix = el.dataset.suffix || '';
    const obj = { v: 0 };
    el.textContent = (0).toFixed(decimals) + suffix;
    onReveal(el, () => gsap.to(obj, {
      v: end, duration: DUR.slower, delay: 0.2, ease: EASE.soft,
      onUpdate: () => { el.textContent = obj.v.toFixed(decimals) + suffix; },
    }), 0.9);
  });

  // Timeline progress + active dots
  gsap.fromTo('.timeline__progress', { scaleY: 0 }, {
    scaleY: 1, ease: EASE.linear,
    scrollTrigger: { trigger: '.timeline', start: 'top 65%', end: 'bottom 65%', scrub: true },
  });
  $$('.timeline__item').forEach((item) => {
    ScrollTrigger.create({ trigger: item, start: 'top 65%', onEnter: () => item.classList.add('is-active'), onLeaveBack: () => item.classList.remove('is-active') });
    revealTween(item, gsap.from($('.timeline-card', item), { x: 80, autoAlpha: 0, rotateY: -8, transformPerspective: 1000, duration: DUR.slow, ease: EASE.out, paused: true }), 0.88);
  });

  // CGPA rings
  $$('[data-ring]').forEach((ring) => {
    const fill = $('.ring__fill', ring);
    const value = parseFloat(ring.dataset.ring);
    revealTween(ring, gsap.fromTo(fill, { strokeDashoffset: RING_C }, { strokeDashoffset: RING_C * (1 - value / 10), duration: DUR.slower, delay: 0.3, ease: EASE.inOut, paused: true }), 0.9);
  });

  // Contact giant word drifts in
  gsap.fromTo('.contact__giant', { xPercent: 8 }, {
    xPercent: -8, ease: EASE.linear,
    scrollTrigger: { trigger: '.contact__giant', start: 'top bottom', end: 'bottom top', scrub: true },
  });

  // Dark panels scale in; nav switches to the dark theme over them
  $$('.section--panel').forEach((sec) => {
    gsap.from(sec, {
      scale: 0.94, borderRadius: 90, ease: EASE.linear,
      scrollTrigger: { trigger: sec, start: 'top bottom', end: 'top 35%', scrub: true },
    });
    ScrollTrigger.create({
      trigger: sec, start: 'top 50px', end: 'bottom 50px',
      onToggle: (self) => setNavTheme(self.isActive),
    });
  });

  /* ---------- Marquee with scroll-velocity boost ---------- */
  const marquees = $$('[data-marquee]').map((row) => {
    const dir = row.dataset.marquee === 'right' ? 1 : -1;
    return gsap.fromTo(row, { xPercent: dir === -1 ? 0 : -50 }, { xPercent: dir === -1 ? -50 : 0, duration: DUR.marquee, ease: EASE.linear, repeat: -1 });
  });
  const skewTo = gsap.quickTo('.marquee__skew', 'skewX', { duration: DUR.base, ease: EASE.soft });

  /* ---------- Global scroll: progress, nav hide, active section ---------- */
  gsap.to('#progressBar', { scaleX: 1, ease: EASE.linear, scrollTrigger: { start: 0, end: 'max', scrub: 0.3 } });

  let navHidden = false;
  let settle;
  ScrollTrigger.create({
    start: 0, end: 'max',
    onUpdate: (self) => {
      const v = self.getVelocity();
      // Marquee boost + skew
      const boost = 1 + Math.min(Math.abs(v) / 300, 5);
      marquees.forEach((m) => gsap.to(m, { timeScale: boost, duration: DUR.fast, overwrite: true }));
      clearTimeout(settle);
      settle = setTimeout(() => marquees.forEach((m) => gsap.to(m, { timeScale: 1, duration: DUR.slow, ease: EASE.soft, overwrite: true })), 120);
      skewTo(gsap.utils.clamp(-8, 8, v / -250));

      // Hide nav on scroll down
      const hide = self.scroll() > 300 && self.direction === 1 && !document.body.classList.contains('menu-open');
      if (hide !== navHidden) {
        navHidden = hide;
        gsap.to(nav, { yPercent: hide ? -160 : 0, duration: DUR.base, ease: EASE.out });
      }
    },
  });
  ScrollTrigger.addEventListener('scrollEnd', () => skewTo(0));

  ['about', 'experience', 'skills', 'projects', 'education', 'contact'].forEach((id) => {
    ScrollTrigger.create({
      trigger: document.getElementById(id), start: 'top 50%', end: 'bottom 50%',
      onToggle: (self) => { if (self.isActive) setActive(id); },
    });
  });
  ScrollTrigger.create({ trigger: '.hero', start: 'top top', end: 'bottom 50%', onToggle: (self) => { if (self.isActive) setActive(null); } });

  /* ---------- Pointer-driven effects (desktop) ---------- */
  if (finePointer) {
    document.documentElement.classList.add('has-cursor');
    const cursor = $('.cursor');
    const dot = $('.cursor__dot');
    const ring = $('.cursor__ring');
    const label = $('.cursor__label');
    gsap.set([dot, ring], { xPercent: -50, yPercent: -50, autoAlpha: 0 });
    window.addEventListener('pointermove', () => gsap.to([dot, ring], { autoAlpha: 1, duration: DUR.fast }), { once: true });
    const dx = gsap.quickSetter(dot, 'x', 'px');
    const dy = gsap.quickSetter(dot, 'y', 'px');
    const rx = gsap.quickTo(ring, 'x', { duration: DUR.follow, ease: EASE.soft });
    const ry = gsap.quickTo(ring, 'y', { duration: DUR.follow, ease: EASE.soft });

    // Ambient parallax
    const blobs = $('#blobs');
    const bx = gsap.quickTo(blobs, 'x', { duration: DUR.slower, ease: EASE.soft });
    const by = gsap.quickTo(blobs, 'y', { duration: DUR.slower, ease: EASE.soft });
    const depthEls = $$('[data-depth]').map((el) => ({ d: parseFloat(el.dataset.depth), x: gsap.quickTo(el, 'x', { duration: DUR.slow, ease: EASE.soft }) }));

    window.addEventListener('pointermove', (e) => {
      dx(e.clientX); dy(e.clientY); rx(e.clientX); ry(e.clientY);
      const nx = e.clientX / window.innerWidth - 0.5;
      const ny = e.clientY / window.innerHeight - 0.5;
      bx(nx * 60); by(ny * 60);
      depthEls.forEach((o) => o.x(nx * o.d));
      cursor.classList.toggle('on-dark', !!e.target.closest('[data-theme="dark"]'));
    });

    document.addEventListener('pointerover', (e) => {
      const labelled = e.target.closest('[data-cursor]');
      const interactive = e.target.closest('a, button');
      if (interactive && !(labelled && interactive === labelled)) {
        cursor.classList.add('is-hover'); cursor.classList.remove('is-label');
      } else if (labelled) {
        label.textContent = labelled.dataset.cursor;
        cursor.classList.add('is-label'); cursor.classList.remove('is-hover');
      } else {
        cursor.classList.remove('is-hover', 'is-label');
      }
    });
    document.documentElement.addEventListener('mouseleave', () => gsap.to([dot, ring], { autoAlpha: 0, duration: DUR.fast }));
    document.documentElement.addEventListener('mouseenter', () => gsap.to([dot, ring], { autoAlpha: 1, duration: DUR.fast }));

    // Magnetic elements
    $$('[data-magnetic]').forEach((el) => {
      const mx = gsap.quickTo(el, 'x', { duration: DUR.slow, ease: EASE.spring });
      const my = gsap.quickTo(el, 'y', { duration: DUR.slow, ease: EASE.spring });
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        mx((e.clientX - r.left - r.width / 2) * 0.3);
        my((e.clientY - r.top - r.height / 2) * 0.3);
      });
      el.addEventListener('pointerleave', () => { mx(0); my(0); });
    });

    // 3D tilt + glare
    $$('[data-tilt]').forEach((el) => {
      const strength = parseFloat(el.dataset.tilt || '5');
      gsap.set(el, { transformPerspective: 1000 });
      const tx = gsap.quickTo(el, 'rotationX', { duration: DUR.base, ease: EASE.soft });
      const ty = gsap.quickTo(el, 'rotationY', { duration: DUR.base, ease: EASE.soft });
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width;
        const py = (e.clientY - r.top) / r.height;
        ty((px - 0.5) * strength * 2);
        tx((0.5 - py) * strength * 2);
        el.style.setProperty('--gx', `${px * 100}%`);
        el.style.setProperty('--gy', `${py * 100}%`);
      });
      el.addEventListener('pointerleave', () => { tx(0); ty(0); });
    });
  }

  // Recalculate once fonts/images settle
  const refresh = () => { ScrollTrigger.refresh(); movePill(); };
  window.addEventListener('load', refresh);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(refresh);

  /* ---------------- Helpers ---------------- */
  // Rolling-digit counter: each column is a 0–9 strip shifted by 1em per digit
  function buildOdometer(el, digits) {
    el.textContent = '';
    const cols = Array.from({ length: digits }, () => {
      const col = document.createElement('span');
      col.className = 'odo__col';
      for (let d = 0; d <= 9; d++) {
        const s = document.createElement('span');
        s.textContent = d;
        col.appendChild(s);
      }
      el.appendChild(col);
      return col;
    });
    const set = (n) => {
      const str = String(n).padStart(digits, '0');
      const leading = digits - String(n).length;
      cols.forEach((col, i) => {
        col.style.transform = `translateY(-${str[i]}em)`;
        col.classList.toggle('is-dim', i < leading);
      });
    };
    set(0);
    return set;
  }

  function buildQrCodes() {
    const links = $$('[data-qr]');
    if (!links.length) return;
    if (typeof window.qrcode !== 'function') { links.forEach((a) => { a.hidden = true; }); return; }
    links.forEach((a) => {
      const qr = window.qrcode(0, 'M');
      qr.addData(a.href);
      qr.make();
      const n = qr.getModuleCount();
      const q = 2; // quiet zone, in modules
      let d = '';
      for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) d += `M${c + q} ${r + q}h1v1h-1z`;
      $('.qr__code', a).innerHTML = `<svg viewBox="0 0 ${n + q * 2} ${n + q * 2}" shape-rendering="crispEdges"><path d="${d}"/></svg>`;
      a.title = a.href;
    });
  }

  function buildHand() {
    const svg = $('#handSvg');
    if (!svg) return;
    const ns = 'http://www.w3.org/2000/svg';
    const P = [
      [100, 200], // 0 wrist
      [72, 182], [50, 160], [36, 140], [26, 121], // thumb
      [74, 122], [68, 90], [64, 67], [61, 46], // index
      [98, 114], [97, 78], [96, 54], [95, 32], // middle
      [122, 120], [126, 88], [129, 66], [131, 47], // ring
      [142, 132], [150, 108], [155, 91], [159, 75], // pinky
    ];
    const E = [
      [0, 1], [1, 2], [2, 3], [3, 4],
      [0, 5], [5, 6], [6, 7], [7, 8],
      [5, 9], [9, 10], [10, 11], [11, 12],
      [9, 13], [13, 14], [14, 15], [15, 16],
      [13, 17], [17, 18], [18, 19], [19, 20], [0, 17],
    ];
    const hand = document.createElementNS(ns, 'g'); hand.setAttribute('class', 'hand');
    const bones = document.createElementNS(ns, 'g'); bones.setAttribute('class', 'hand__bones');
    const joints = document.createElementNS(ns, 'g'); joints.setAttribute('class', 'hand__joints');
    E.forEach(([a, b]) => {
      const l = document.createElementNS(ns, 'line');
      l.setAttribute('x1', P[a][0]); l.setAttribute('y1', P[a][1]);
      l.setAttribute('x2', P[b][0]); l.setAttribute('y2', P[b][1]);
      l.setAttribute('pathLength', '1');
      bones.appendChild(l);
    });
    const tips = new Set([4, 8, 12, 16, 20]);
    P.forEach(([x, y], i) => {
      const c = document.createElementNS(ns, 'circle');
      c.setAttribute('cx', x); c.setAttribute('cy', y);
      c.setAttribute('r', tips.has(i) ? 4.6 : 3.2);
      c.setAttribute('class', tips.has(i) ? 'hand__tip' : 'hand__joint');
      joints.appendChild(c);
    });
    hand.append(bones, joints);
    svg.appendChild(hand);
  }
})();
