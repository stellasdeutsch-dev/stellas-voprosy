/* Stellas: вопросы и времена. Сцены на GSAP и ScrollTrigger */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const motion = !!(window.gsap && window.ScrollTrigger) && !reduce;
  const root = document.documentElement;
  const low = innerHeight <= 560; // телефон боком: сцены не закрепляем
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const ink = getComputedStyle(root).getPropertyValue('--ink').trim();
  root.classList.add(motion ? 'gsap-on' : 'no-motion');
  if (motion && !low) root.classList.add('motion');

  let lenis = null;
  if (motion) {
    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.config({ ignoreMobileResize: true });
    if (window.Lenis) {
      lenis = new Lenis({ duration: 1.1, smoothWheel: true });
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add((t) => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
    }
  }
  $$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
    const target = $(a.getAttribute('href'));
    if (!target) return;
    e.preventDefault();
    if (lenis) lenis.scrollTo(target, { offset: target.id === 'top' ? 0 : -20 });
    else target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
  }));

  const nav = $('#nav');
  const onScroll = () => nav.classList.toggle('is-compact', scrollY > 260);
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const split = (el, mask) => {
    el.innerHTML = el.textContent.trim().split(' ')
      .map((w) => (mask ? `<span class="w"><span>${w}</span></span>` : `<span class="rw">${w}</span>`)).join(' ');
    return $$(mask ? '.w > span' : '.rw', el);
  };

  /* слово переворачивается, как табло на вокзале */
  const flip = (el, text) => {
    if ((el.dataset.to || el.textContent) === text) return;
    el.dataset.to = text;
    if (!motion) { el.textContent = text; return; }
    gsap.killTweensOf(el);
    gsap.to(el, { rotateX: 90, transformPerspective: 400, duration: 0.16, ease: 'power1.in', onComplete: () => {
      el.textContent = text;
      gsap.fromTo(el, { rotateX: -90 }, { rotateX: 0, duration: 0.5, ease: 'back.out(2.4)' });
    } });
  };

  /* ---------- 1. первый экран: глагол едет по оси времени ---------- */
  const VERBS = [['habe gearbeitet', 'arbeite', 'werde arbeiten'], ['habe gespielt', 'spiele', 'werde spielen'], ['bin gegangen', 'gehe', 'werde gehen']];
  const tabs = $$('.screen__tabs button');
  const minis = $$('.mini');
  let verb = 0;
  let picked = false;
  const setVerb = (n) => {
    verb = n;
    tabs.forEach((t, i) => { t.classList.toggle('is-on', i === n); t.setAttribute('aria-pressed', String(i === n)); });
    minis.forEach((m, i) => flip($('.mini__big', m), VERBS[n][i]));
  };
  setVerb(0);
  tabs.forEach((t, i) => t.addEventListener('click', () => { picked = true; setVerb(i); }));
  const live = (n) => minis.forEach((m, i) => m.classList.toggle('is-live', i === n));
  live(1);

  if (motion) {
    const words = split($('[data-split]'), true);
    gsap.timeline({ defaults: { ease: 'power3.out' } })
      .from('.nav__pill', { y: -40, opacity: 0, duration: 0.7 })
      .from(words, { yPercent: 115, rotate: 6, duration: 1, ease: 'power4.out', stagger: 0.09 }, '-=0.4')
      .from('.hero__sub', { y: 20, opacity: 0, duration: 0.6 }, '-=0.65')
      .from('.hero__cta .btn', { y: 20, opacity: 0, duration: 0.5, stagger: 0.08, clearProps: 'all' }, '-=0.45')
      .from('.widget', { scale: 0.2, opacity: 0, duration: 0.8, ease: 'back.out(1.9)', stagger: 0.07 }, '-=0.6')
      .from('#heroScreen', { y: 110, opacity: 0, duration: 0.9 }, '-=1');

    const run = gsap.timeline({ repeat: -1, delay: 1.6, onRepeat: () => { if (!picked) setVerb((verb + 1) % 3); } });
    run.call(live, [0]).fromTo('#heroRun', { xPercent: -33.333 }, { xPercent: -33.333, duration: 1.1 })
      .to('#heroRun', { xPercent: 0, duration: 0.6, ease: 'power2.inOut' }).call(live, [1], '-=0.2').to({}, { duration: 1 })
      .to('#heroRun', { xPercent: 33.333, duration: 0.6, ease: 'power2.inOut' }).call(live, [2], '-=0.2').to({}, { duration: 1.4 });
    ScrollTrigger.create({ trigger: '.hero', start: 'top bottom', end: 'bottom top', onToggle: (s) => (s.isActive ? run.play() : run.pause()) });

    $$('.widget').forEach((w, i) => {
      gsap.to(w, { y: i % 2 ? 10 : -10, duration: 2.4 + i * 0.35, repeat: -1, yoyo: true, ease: 'sine.inOut', delay: 2 });
      gsap.to(w, { yPercent: -50 - i * 22, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
    });
  }

  /* ---------- 2. вопросы: стопка раскладывается в шесть карточек ---------- */
  if (motion) {
    const deck = $('#deck');
    gsap.from($$('.qc'), {
      x: (i, el) => deck.offsetWidth / 2 - (el.offsetLeft + el.offsetWidth / 2),
      y: (i, el) => deck.offsetHeight / 2 - (el.offsetTop + el.offsetHeight / 2),
      rotate: (i) => (i - 2.5) * 7,
      scale: 0.82,
      ease: 'power1.inOut',
      stagger: 0.06,
      scrollTrigger: { trigger: deck, start: 'top 90%', end: 'top 34%', scrub: 0.4, invalidateOnRefresh: true },
    });
  }

  /* ---------- 3. стрелка идет по времени, фраза пересобирается ---------- */
  const STEPS = [
    { verb: 'habe', end: 'gespielt', f: 'haben / sein + Partizip II', cls: 'is-dat' },
    { verb: 'spiele', end: null, f: 'Subjekt + Verb', cls: 'is-nom' },
    { verb: 'werde', end: 'spielen', f: 'werden + Infinitiv', cls: 'is-akk' },
  ];
  const tVerb = $('#tVerb');
  const tEnd = $('#tEnd');
  const formula = $('#formula');
  const segs = $$('.seg__btn');
  let step = 1;
  const setStep = (n) => {
    if (n === step) return;
    step = n;
    const s = STEPS[n];
    segs.forEach((b, i) => { b.classList.toggle('is-on', i === n); b.setAttribute('aria-pressed', String(i === n)); });
    tVerb.className = `tile ${s.cls}`;
    tEnd.className = `tile ${s.end ? s.cls : 'is-off'}`;
    flip($('.tile__word', tVerb), s.verb);
    if (s.end) {
      $('.tile__word', tEnd).textContent = s.end;
      if (motion) gsap.fromTo(tEnd, { y: -70, rotate: 14, opacity: 0 }, { y: 0, rotate: 0, opacity: 1, duration: 0.6, ease: 'bounce.out', overwrite: true });
    } else if (motion) gsap.set(tEnd, { y: 0, rotate: 0, opacity: 1, overwrite: true });
    formula.textContent = s.f;
    formula.className = `f ${s.cls}`;
  };
  let road = null;
  segs.forEach((b, i) => b.addEventListener('click', () => {
    if (road) {
      road.kill(); road = null;
      gsap.to('#roadArrow', { xPercent: (i - 1) * 33.333, duration: 0.6, ease: 'back.out(1.6)' });
      gsap.to('#roadFill', { scaleX: (i * 2 + 1) / 6, duration: 0.5 });
    } else if (motion) {
      gsap.to('#roadArrow', { xPercent: (i - 1) * 33.333, duration: 0.6, ease: 'back.out(1.6)' });
      gsap.to('#roadFill', { scaleX: (i * 2 + 1) / 6, duration: 0.5 });
    }
    setStep(i);
  }));
  if (motion) {
    const place = (p) => {
      gsap.set('#roadArrow', { xPercent: -33.333 + p * 66.667 });
      gsap.set('#roadFill', { scaleX: 1 / 6 + p * 0.6667 });
      setStep(Math.min(2, Math.floor(p * 3)));
    };
    place(0);
    road = ScrollTrigger.create({ trigger: '#builder', start: 'top 72%', end: 'bottom 46%', onUpdate: (s) => road && place(s.progress) });
  }

  /* ---------- 4. страницы PDF раскрываются веером ---------- */
  if (motion) {
    const k = innerWidth < 700 ? 33 : 65;
    gsap.fromTo('.fan img', { x: 0, rotate: 0, y: 60, scale: 0.86 }, {
      x: (i) => (i - 2) * k, rotate: (i) => (i - 2) * (innerWidth < 700 ? 7 : 9), y: 0, scale: 1, ease: 'none',
      scrollTrigger: { trigger: '#fan', start: 'top 96%', end: 'top 48%', scrub: 0.4 },
    });
  }

  /* ---------- 5. фраза пролетает, ты киваешь (закреплено) ---------- */
  if (motion) {
    const cards = $$('.ncard');
    const tl = gsap.timeline({
      defaults: { ease: 'power2.out' },
      scrollTrigger: low ? { trigger: '#nod', start: 'top 70%' } : { trigger: '#nod', start: 'top top', end: '+=230%', pin: true, anticipatePin: 1, scrub: 0.5, invalidateOnRefresh: true },
    });
    cards.forEach((c, i) => {
      const nw = $$('.nw', c);
      const miss = nw.filter((w) => !w.classList.contains('nw--hit'));
      const at = `c${i}`;
      tl.addLabel(at);
      if (i && !low) {
        tl.fromTo(c, { y: () => innerHeight, rotate: 5 }, { y: 0, rotate: 0, duration: 1 }, at)
          .to(cards[i - 1], { scale: 0.93, y: -24, rotate: i % 2 ? -2.5 : 2.5, duration: 1 }, at);
        if (i === 2) tl.to(cards[0], { opacity: 0, duration: 0.6 }, at);
      }
      const s = i && !low ? `${at}+=0.8` : at;
      if (i) tl.from(nw, { opacity: 0, x: 40, duration: 0.35, stagger: 0.12 }, s);
      tl.to(miss, { opacity: 0.14, duration: 0.35, stagger: 0.12 }, `${at}+=${i && !low ? 1.2 : 0.4}`)
        .from($('.face', c), { scale: 0, rotate: -40, duration: 0.4, ease: 'back.out(2)' })
        .from($('.bub', c), { scale: 0.3, opacity: 0, transformOrigin: '100% 100%', duration: 0.4, ease: 'back.out(2)' }, '<0.1')
        .to($('.face', c), { keyframes: { y: [0, 9, 0, 9, 0], rotate: [0, 8, 0, 8, 0] }, duration: 0.9, ease: 'none' })
        .to(miss, { opacity: 1, duration: 0.3 }, '<0.5')
        .from($('.ncard__note', c), { opacity: 0, y: 16, duration: 0.4 }, '<')
        .to({}, { duration: 0.8 });
    });
  }

  /* ---------- 6. последствия падают и копятся ---------- */
  const reveal = (el) => {
    gsap.to(split(el, false), { color: ink, ease: 'none', stagger: 0.1, scrollTrigger: { trigger: el, start: 'top 84%', end: 'bottom 52%', scrub: true } });
  };
  if (motion) {
    gsap.from('.note', {
      y: -220, rotate: (i) => (i % 2 ? 38 : -38), opacity: 0, duration: 1, ease: 'bounce.out', stagger: 0.16,
      scrollTrigger: { trigger: '.pile__grid', start: 'top 78%' },
    });
    $$('[data-reveal]').forEach(reveal);
  }

  /* ---------- 7. черный кивок переворачивается в зеленый ответ ---------- */
  if (motion) {
    $$('.talk').forEach((t) => {
      const no = $('.bub--no', t) ;
      const ok = $('.bub--ok', t);
      no.style.display = 'block';
      gsap.timeline({ scrollTrigger: { trigger: t, start: 'top 80%' } })
        .from($('.talk__de', t), { x: -70, opacity: 0, duration: 0.55, ease: 'power3.out' })
        .from(no, { scale: 0.4, opacity: 0, transformOrigin: '100% 0%', duration: 0.35, ease: 'back.out(2)' }, '-=0.1')
        .to(no, { rotateX: 90, duration: 0.22, ease: 'power1.in' }, '+=0.45')
        .set(no, { opacity: 0 })
        .fromTo(ok, { rotateX: -90, opacity: 0 }, { rotateX: 0, opacity: 1, duration: 0.6, ease: 'back.out(1.8)' });
    });
  }

  /* ---------- 8. планшет, ноутбук и телефоны сменяют друг друга (закреплено) ---------- */
  if (motion) {
    const slides = $$('.slide');
    if (low) {
      slides.forEach((s) => gsap.from($('img', s), { y: 60, opacity: 0, duration: 0.9, scrollTrigger: { trigger: s, start: 'top 80%' } }));
    } else {
      const bars = $$('.stage__dots i');
      const tl = gsap.timeline({
        defaults: { ease: 'power2.inOut' },
        scrollTrigger: { trigger: '#stage', start: 'top top', end: '+=220%', pin: true, anticipatePin: 1, scrub: 0.5 },
      });
      slides.forEach((s, i) => {
        const text = $('.slide__text', s);
        const media = $('.slide__media', s);
        if (i) {
          tl.from(text, { y: 50, opacity: 0, duration: 0.45 }, i * 2 - 0.15)
            .from(media, { xPercent: 70, rotateY: -38, rotate: 5, scale: 0.8, opacity: 0, duration: 0.6 }, i * 2 - 0.42);
        }
        tl.fromTo($('img', s), { y: 16 }, { y: -16, duration: 2, ease: 'none' }, i * 2)
          .fromTo(bars[i], { '--p': 0 }, { '--p': 1, duration: 2, ease: 'none' }, i * 2);
        if (i < 2) {
          tl.to(text, { y: -50, opacity: 0, duration: 0.35 }, i * 2 + 1.35)
            .to(media, { xPercent: -60, rotateY: 32, scale: 0.8, opacity: 0, duration: 0.45 }, i * 2 + 1.38);
        }
      });
      gsap.from($('.slide__media', slides[0]), { yPercent: 30, rotateX: 28, scale: 0.86, ease: 'none', immediateRender: false, scrollTrigger: { trigger: '#stage', start: 'top 95%', end: 'top 5%', scrub: true } });
    }
  }

  /* ---------- записи гайдов: телефон поворачивается и меняет тему ---------- */
  const vids = $$('.gv');
  const picks = $$('.gp');
  const phone = $('#gphone');
  let guide = 0;
  let seen = false;
  let chosen = false;
  let last = 0;
  const sync = () => vids.forEach((v, i) => {
    v.muted = true;
    if (!reduce && seen && i === guide) { const p = v.play(); if (p) p.catch(() => {}); } else v.pause();
  });
  const swap = (n) => {
    vids.forEach((v, i) => v.classList.toggle('is-on', i === n));
    if (vids[n].readyState) vids[n].currentTime = 0;
    last = 0;
    sync();
  };
  const setGuide = (n) => {
    if (n === guide) return;
    guide = n;
    picks.forEach((b, i) => { b.classList.toggle('is-on', i === n); b.setAttribute('aria-pressed', String(i === n)); b.style.setProperty('--p', 0); });
    if (!motion) { swap(n); return; }
    gsap.killTweensOf(phone, 'rotationY');
    gsap.to(phone, { rotationY: 90, duration: 0.25, ease: 'power1.in', onComplete: () => {
      swap(guide);
      gsap.fromTo(phone, { rotationY: -90 }, { rotationY: 0, duration: 0.7, ease: 'back.out(1.4)' });
    } });
  };
  picks.forEach((b, i) => b.addEventListener('click', () => { chosen = true; setGuide(i); }));
  vids.forEach((v, i) => v.addEventListener('timeupdate', () => {
    if (i !== guide || !v.duration) return;
    const t = v.currentTime;
    picks[i].style.setProperty('--p', (t / v.duration).toFixed(3));
    if (!chosen && last > v.duration - 1.5 && t < 1) { setGuide((i + 1) % vids.length); return; }
    last = t;
  }));
  if ('IntersectionObserver' in window) {
    new IntersectionObserver((e) => { seen = e[e.length - 1].isIntersecting; sync(); }, { threshold: 0.25 }).observe(phone);
  }
  if (motion) {
    gsap.from(phone, { y: 90, rotate: -7, scale: 0.86, ease: 'none', scrollTrigger: { trigger: '.guides__row', start: 'top 96%', end: 'top 42%', scrub: 0.4 } });
    gsap.from(picks, { x: 60, opacity: 0, duration: 0.6, stagger: 0.12, ease: 'back.out(1.5)', clearProps: 'transform,opacity', scrollTrigger: { trigger: '.gpicks', start: 'top 92%' } });
  }

  /* ---------- 9. счетчики и иконки, которые рисуют себя ---------- */
  if (motion) {
    $$('[data-count]').forEach((el) => {
      const to = +el.dataset.count;
      const o = { v: 0 };
      el.textContent = '0';
      ScrollTrigger.create({ trigger: el, start: 'top 92%', once: true, onEnter: () => gsap.to(o, { v: to, duration: to > 50 ? 1.7 : 0.9, ease: 'power2.out', onUpdate: () => (el.textContent = Math.round(o.v)) }) });
    });
    $$('.perks path').forEach((p) => {
      const n = Math.ceil(p.getTotalLength());
      gsap.fromTo(p, { strokeDasharray: n, strokeDashoffset: n }, { strokeDashoffset: 0, duration: 1.5, ease: 'power1.inOut', clearProps: 'strokeDasharray,strokeDashoffset', scrollTrigger: { trigger: '.perks', start: 'top 88%' } });
    });
    gsap.from('.perks li', { scale: 0.6, opacity: 0, duration: 0.5, ease: 'back.out(2)', stagger: 0.07, scrollTrigger: { trigger: '.perks', start: 'top 92%' } });

    /* 10. отзывы съезжаются с двух сторон */
    $$('.review').forEach((r, i) => gsap.from(r, { x: i % 2 ? 90 : -90, rotate: i % 2 ? 5 : -5, opacity: 0, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: r, start: 'top 86%' } }));

    /* 11. тарифы встают, как ценники */
    $$('.price').forEach((p) => gsap.from(p, { rotateX: -70, transformOrigin: '50% 0%', opacity: 0, duration: 0.9, ease: 'back.out(1.5)', scrollTrigger: { trigger: '.pricing__grid', start: 'top 80%' } }));
    gsap.to('.price__badge', { scale: 1.1, duration: 0.7, repeat: -1, yoyo: true, ease: 'sine.inOut' });
  }

  const items = $$('.faq__item');
  items.forEach((item) => {
    const q = $('.faq__q', item);
    q.addEventListener('click', () => {
      const open = item.classList.toggle('is-open');
      q.setAttribute('aria-expanded', String(open));
      setTimeout(() => motion && ScrollTrigger.refresh(), 480);
    });
  });

  if (motion) {
    gsap.from(items, { scaleY: 0.3, opacity: 0, transformOrigin: '50% 0%', duration: 0.5, stagger: 0.09, ease: 'power3.out', scrollTrigger: { trigger: '.faq__list', start: 'top 85%' } });

    /* 12. финал: вопрос, набор ответа, “Heute!” */
    const tl = gsap.timeline({ scrollTrigger: { trigger: '.final', start: 'top 62%' } });
    tl.from(split($('.display--final'), true), { yPercent: 115, duration: 0.9, stagger: 0.07, ease: 'power4.out' })
      .from('.dots', { scale: 0, duration: 0.3, ease: 'back.out(2)' }, '-=0.3')
      .to('.dots i', { keyframes: { y: [0, -7, 0] }, duration: 0.45, stagger: 0.12, repeat: 1 })
      .to('.dots', { opacity: 0, duration: 0.12 })
      .from('.final__say b', { scale: 0, rotate: -12, duration: 0.6, ease: 'back.out(2.6)' });
    addEventListener('load', () => ScrollTrigger.refresh());
    if (document.fonts) document.fonts.ready.then(() => ScrollTrigger.refresh());
  }

  /* касание: иконка оживает */
  $$('.qc, .note, .perks li').forEach((el) => el.addEventListener('pointerdown', () => {
    if (reduce) return;
    el.classList.remove('is-wig');
    void el.offsetWidth;
    el.classList.add('is-wig');
    if (motion && el.matches('.qc')) gsap.fromTo($('.qc__w', el), { y: 0 }, { keyframes: { y: [0, -12, 0] }, duration: 0.45 });
  }));
})();
