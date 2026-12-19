/* Stellas: вопросы и времена. Анимации и переключатели */
(() => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasGsap = !!(window.gsap && window.ScrollTrigger);
  const motion = hasGsap && !reduce;
  const root = document.documentElement;
  if (!motion) root.classList.add('no-motion');

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const css = (name) => getComputedStyle(root).getPropertyValue(name).trim();
  const esc = (t) => t.replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

  if (motion) {
    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.config({ ignoreMobileResize: true });
  }

  /* ---------------- smooth scroll (Lenis) ---------------- */
  let lenis = null;
  if (motion && window.Lenis) {
    lenis = new Lenis({ duration: 1.1, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  $$('a[href^="#"]').forEach((a) => {
    a.addEventListener('click', (e) => {
      const id = a.getAttribute('href');
      if (id.length < 2) return;
      const target = $(id);
      if (!target) return;
      e.preventDefault();
      if (lenis) lenis.scrollTo(target, { offset: -70 });
      else target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
    });
  });

  /* ---------------- nav ---------------- */
  const nav = $('#nav');
  const onScroll = () => nav.classList.toggle('is-compact', window.scrollY > 260);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------------- word splitting ---------------- */
  const splitWords = (el, wrapInner) => {
    const words = el.textContent.trim().split(' ');
    el.innerHTML = words
      .map((w) => (wrapInner ? `<span class="w"><span>${esc(w)}</span></span>` : `<span class="rw">${esc(w)}</span>`))
      .join(' ');
    return $$(wrapInner ? '.w > span' : '.rw', el);
  };

  /* =======================================================
     HERO
     ======================================================= */
  if (motion) {
    const titleWords = splitWords($('[data-split]'), true);
    const intro = gsap.timeline({ defaults: { ease: 'power3.out' } });
    intro
      .from('.nav__pill', { y: -40, opacity: 0, duration: 0.8 })
      .from(titleWords, { yPercent: 115, duration: 1.05, ease: 'power4.out', stagger: 0.07 }, '-=0.35')
      .from('.hero__sub', { y: 24, opacity: 0, duration: 0.7 }, '-=0.7')
      .from('.hero__cta .btn', { y: 24, opacity: 0, duration: 0.6, stagger: 0.08 }, '-=0.55')
      .from('.widget', { scale: 0.3, opacity: 0, duration: 0.9, ease: 'back.out(1.9)', stagger: 0.07 }, '-=0.8')
      .from('#heroScreen', { y: 140, opacity: 0, duration: 1.1 }, '-=0.9');

    $$('.widget').forEach((w, i) => {
      gsap.to(w, { y: i % 2 ? 12 : -12, duration: 2.6 + i * 0.35, repeat: -1, yoyo: true, ease: 'sine.inOut', delay: 1.4 + i * 0.1 });
      gsap.to(w, {
        yPercent: -60 - i * 22,
        ease: 'none',
        scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true },
      });
    });

    gsap.fromTo('#heroScreen', { rotateX: 30, scale: 0.9 }, {
      rotateX: 0, scale: 1, ease: 'none',
      scrollTrigger: { trigger: '.screen-wrap', start: 'top 98%', end: 'top 22%', scrub: true },
    });
    gsap.from('.mini', {
      y: 40, opacity: 0, stagger: 0.12, duration: 0.8, ease: 'power3.out',
      scrollTrigger: { trigger: '.screen-wrap', start: 'top 60%' },
    });
  }

  /* =======================================================
     WORD-BY-WORD REVEAL
     ======================================================= */
  if (motion) {
    $$('[data-reveal]').forEach((el) => {
      const words = splitWords(el, false);
      gsap.to(words, {
        color: css('--ink'), ease: 'none', stagger: 0.1,
        scrollTrigger: { trigger: el, start: 'top 82%', end: 'bottom 42%', scrub: true },
      });
    });
  }

  /* =======================================================
     COUNTERS
     ======================================================= */
  const counters = $$('[data-count]');
  if (motion) {
    counters.forEach((el) => {
      const to = +el.dataset.count;
      if (!to) return;
      const obj = { v: 0 };
      el.textContent = '0';
      ScrollTrigger.create({
        trigger: el, start: 'top 90%', once: true,
        onEnter: () => gsap.to(obj, { v: to, duration: to > 50 ? 1.8 : 1.1, ease: 'power2.out', onUpdate: () => (el.textContent = Math.round(obj.v)) }),
      });
    });

    gsap.from('.stat', {
      y: 100, opacity: 0, duration: 1.1, ease: 'power3.out', stagger: 0.12,
      scrollTrigger: { trigger: '.stats__grid', start: 'top 88%' },
    });
  }

  /* =======================================================
     ФОРМУЛЫ: одно предложение в трех временах
     ======================================================= */
  const builder = $('.builder');
  const bubble = $('#bubble');
  const formula = $('#formula');
  const verbTile = $('.tile[data-role="verb"]');
  const endTile = $('.tile[data-role="end"]');
  const stepTexts = $$('.step');
  const dots = $$('.builder__progress i');
  let currentStep = -1;

  const flip = (el, text, animate) => {
    if (el.dataset.to === text || (!el.dataset.to && el.textContent === text)) return;
    el.dataset.to = text;
    if (!animate) { el.textContent = text; return; }
    gsap.killTweensOf(el);
    gsap.to(el, {
      rotateX: 90, transformPerspective: 400, duration: 0.16, ease: 'power1.in',
      onComplete: () => {
        el.textContent = text;
        gsap.fromTo(el, { rotateX: -90 }, { rotateX: 0, duration: 0.45, ease: 'back.out(2.4)', onUpdate: placeBubble });
      },
    });
  };

  const placeBubble = () => {
    const x = verbTile.offsetLeft + verbTile.offsetWidth / 2;
    const half = bubble.offsetWidth / 2 + 10;
    bubble.style.left = `${Math.min(builder.clientWidth - half, Math.max(half, x))}px`;
    bubble.style.top = `${Math.max(12, verbTile.offsetTop - bubble.offsetHeight - 14)}px`;
  };

  const STEPS = [
    { name: 'Präsens', f: 'Subjekt + Verb', cls: '', mark: 'is-nom', verb: 'spiele', cap: 'Verb', end: null },
    { name: 'Perfekt', f: 'haben / sein + Partizip II', cls: 'is-dat', mark: 'is-dat', verb: 'habe', cap: 'haben', end: 'gespielt', endCap: 'Partizip II' },
    { name: 'Futur I', f: 'werden + Infinitiv', cls: 'is-akk', mark: 'is-akk', verb: 'werde', cap: 'werden', end: 'spielen', endCap: 'Infinitiv' },
  ];

  const setStep = (n, animate = motion) => {
    if (n === currentStep) return;
    currentStep = n;
    const s = STEPS[n];
    stepTexts.forEach((el, i) => el.classList.toggle('is-active', i === n));
    dots.forEach((d, i) => d.classList.toggle('is-on', i <= n));
    [verbTile, endTile].forEach((el) => {
      el.classList.remove('is-nom', 'is-dat', 'is-akk');
      el.classList.add(s.mark);
    });
    endTile.classList.toggle('is-off', !s.end);
    flip($('#artVerb'), s.verb, animate);
    $('#capVerb').textContent = s.cap;
    if (s.end) {
      flip($('#artEnd'), s.end, animate);
      $('#capEnd').textContent = s.endCap;
    }
    bubble.textContent = s.name;
    bubble.className = `builder__bubble ${s.cls}`;
    formula.textContent = s.f;
    formula.className = `f ${s.cls}`;
    requestAnimationFrame(placeBubble);
  };

  if (motion) {
    setStep(0, false);
    ScrollTrigger.create({
      trigger: '#stepsPin',
      start: 'top top',
      end: '+=240%',
      pin: true,
      anticipatePin: 1,
      onUpdate: (self) => setStep(Math.min(2, Math.floor(self.progress * 3))),
      onRefresh: placeBubble,
    });
    gsap.from('.builder', {
      scale: 0.9, opacity: 0, duration: 1, ease: 'power3.out',
      scrollTrigger: { trigger: '#stepsPin', start: 'top 80%' },
    });
  } else {
    setStep(1, false);
  }
  window.addEventListener('resize', () => requestAnimationFrame(placeBubble));
  if (document.fonts) document.fonts.ready.then(placeBubble);

  /* =======================================================
     ГЛАГОЛЫ: переключатель времени
     ======================================================= */
  const verbRows = $$('[data-verb]').map((r) => [...r.children].map((c) => c.textContent.replace(/^ich /, '')));
  const NOTES = [
    'Настоящее: просто форма глагола на ich.',
    'Прошлое: gehen и fahren берут bin, это движение. essen и sehen берут habe.',
    'Будущее: werde и глагол в начальной форме.',
  ];
  const cells = $$('.cell--morph');
  const note = $('#morphNote');
  let touched = false;
  const setTime = (t) => {
    $$('.seg__btn').forEach((x) => {
      const on = +x.dataset.t === t;
      x.classList.toggle('is-on', on);
      x.setAttribute('aria-pressed', String(on));
    });
    cells.forEach((cell) => {
      cell.classList.remove('is-dat', 'is-akk');
      if (t) cell.classList.add(t === 1 ? 'is-dat' : 'is-akk');
      flip($('.cell__art', cell), verbRows[+cell.dataset.v][t], motion);
    });
    note.textContent = NOTES[t];
  };
  $$('.seg__btn').forEach((x) => x.addEventListener('click', () => { touched = true; setTime(+x.dataset.t); }));

  if (motion) {
    gsap.from('.cell--morph', {
      y: 60, opacity: 0, rotateX: -30, duration: 0.9, stagger: 0.08, ease: 'power3.out',
      scrollTrigger: { trigger: '.morph__grid--4', start: 'top 85%' },
    });
    ScrollTrigger.create({
      trigger: '.morph__grid--4', start: 'top 60%', once: true,
      onEnter: () => gsap.delayedCall(1.4, () => { if (!touched) setTime(1); }),
    });
    const rise = (sel, y = 24) => $$(sel).forEach((el) => gsap.from(el, {
      y, opacity: 0, duration: 0.7, ease: 'power3.out',
      scrollTrigger: { trigger: el, start: 'top 94%' },
    }));
    rise('.vrow');
    rise('.pcard', 70);
    rise('.frow');
    rise('[data-full]', 40);
    rise('.trap', 60);
    rise('.review', 60);
  }

  /* =======================================================
     FAQ
     ======================================================= */
  $$('.faq__item').forEach((item) => {
    const q = $('.faq__q', item);
    q.addEventListener('click', () => {
      const open = !item.classList.contains('is-open');
      item.classList.toggle('is-open', open);
      q.setAttribute('aria-expanded', String(open));
      setTimeout(() => motion && ScrollTrigger.refresh(), 480);
    });
  });
  if (motion) {
    gsap.from('.faq__item', {
      y: 40, opacity: 0, duration: 0.7, stagger: 0.08, ease: 'power3.out',
      scrollTrigger: { trigger: '.faq__list', start: 'top 85%' },
    });
  }

  /* =======================================================
     PLATFORM
     ======================================================= */
  if (motion) window.addEventListener('load', () => ScrollTrigger.refresh());
  if (motion && $('#platform')) {
    $$('.pain').forEach((p) => gsap.from(p, {
      y: 50, opacity: 0, duration: 0.8, ease: 'power3.out',
      scrollTrigger: { trigger: p, start: 'top 92%' },
    }));

    $$('[data-feature]').forEach((f) => {
      const media = $('.feature__media', f);
      const text = $('.feature__text', f);
      gsap.from(text, {
        y: 50, opacity: 0, duration: 0.9, ease: 'power3.out',
        scrollTrigger: { trigger: f, start: 'top 80%' },
      });
      gsap.from(media, {
        y: 90, rotateX: 22, rotate: -3, scale: 0.94, opacity: 0, transformPerspective: 1200, duration: 1.1, ease: 'power3.out',
        scrollTrigger: { trigger: f, start: 'top 72%' },
      });
    });
    gsap.from('.pstat', {
      y: 60, opacity: 0, rotate: (i) => (i % 2 ? 4 : -4), duration: 0.9, stagger: 0.1, ease: 'power3.out',
      scrollTrigger: { trigger: '.pstats', start: 'top 85%' },
    });
    $$('.notion').forEach((p) => gsap.from(p, {
      y: 40, opacity: 0, duration: 0.8, ease: 'power3.out',
      scrollTrigger: { trigger: p, start: 'top 90%' },
    }));
    gsap.from('.price', {
      y: 80, opacity: 0, duration: 1, stagger: 0.12, ease: 'power3.out',
      scrollTrigger: { trigger: '.pricing__grid', start: 'top 85%' },
    });
    const finalWords = splitWords($('.display--final'), true);
    gsap.from(finalWords, {
      yPercent: 115, duration: 1, stagger: 0.07, ease: 'power4.out',
      scrollTrigger: { trigger: '.final', start: 'top 75%' },
    });
    gsap.from('.final .lead, .final__cta .btn', {
      y: 24, opacity: 0, duration: 0.7, stagger: 0.08, ease: 'power3.out',
      scrollTrigger: { trigger: '.final__cta', start: 'top 92%' },
    });
  }
})();
