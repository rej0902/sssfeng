/* 삼성FENG — page behaviour */
(() => {
  'use strict';

  const $ = (sel, el = document) => el.querySelector(sel);
  const $$ = (sel, el = document) => Array.from(el.querySelectorAll(sel));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const root = document.documentElement;
  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
  const pad2 = (n) => String(n).padStart(2, '0');

  /* ---------------------------------------------------------
     Mobile menu
     --------------------------------------------------------- */
  const header = $('#siteHeader');
  const nav = $('#siteNav');
  const navToggle = $('#navToggle');
  const navToggleLabel = $('.visually-hidden', navToggle);

  const setMenu = (open) => {
    navToggle.setAttribute('aria-expanded', String(open));
    navToggleLabel.textContent = open ? '메뉴 닫기' : '메뉴 열기';
    nav.classList.toggle('is-open', open);
    header.classList.toggle('menu-open', open);
    root.style.overflow = open ? 'hidden' : '';
  };
  navToggle.addEventListener('click', () => setMenu(navToggle.getAttribute('aria-expanded') !== 'true'));
  nav.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && nav.classList.contains('is-open')) {
      setMenu(false);
      navToggle.focus();
    }
  });
  window.matchMedia('(min-width: 961px)').addEventListener('change', (e) => { if (e.matches) setMenu(false); });

  /* current section in the menu */
  const navLinks = $$('.site-nav ul a');
  const linkById = new Map(navLinks.map((a) => [a.getAttribute('href').slice(1), a]));
  const spy = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      navLinks.forEach((a) => a.removeAttribute('aria-current'));
      const link = linkById.get(entry.target.id);
      if (link) link.setAttribute('aria-current', 'true');
    });
  }, { rootMargin: '-45% 0px -54% 0px' });
  $$('main > section[id]').forEach((s) => spy.observe(s));

  /* ---------------------------------------------------------
     Years in business + counters
     --------------------------------------------------------- */
  const thisYear = new Date().getFullYear();
  $$('[data-since]').forEach((el) => {
    el.dataset.count = String(thisYear - Number(el.dataset.since));
    el.textContent = el.dataset.count;
  });
  $$('[data-years-since]').forEach((el) => {
    el.textContent = String(thisYear - Number(el.dataset.yearsSince));
  });
  const countUp = (el) => {
    const to = Number(el.dataset.count);
    const delay = Number(el.dataset.countDelay) || 0;
    const duration = 1500;
    el.textContent = '0';
    setTimeout(() => {
      const start = performance.now();
      const tick = (now) => {
        const p = Math.min(1, (now - start) / duration);
        el.textContent = String(Math.round(to * (1 - Math.pow(1 - p, 4))));
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }, delay);
  };
  if (!reduceMotion.matches && 'IntersectionObserver' in window) {
    const counter = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        counter.unobserve(entry.target);
        countUp(entry.target);
      });
    }, { threshold: 0.6 });
    $$('[data-count]').forEach((el) => counter.observe(el));
  }

  /* ---------------------------------------------------------
     Videos: pause control, play only while on screen
     --------------------------------------------------------- */
  function setupVideo(video, button, threshold) {
    let userPaused = reduceMotion.matches;
    let visible = false;

    const sync = () => {
      button.setAttribute('aria-pressed', String(userPaused));
      if (!userPaused && visible) {
        const p = video.play();
        if (p && p.catch) p.catch(() => {});
      } else {
        video.pause();
      }
    };
    button.addEventListener('click', () => {
      userPaused = !userPaused;
      sync();
    });
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    }, { threshold }).observe(video);
    sync();
  }

  const heroVideo = $('#heroVideo');
  if (reduceMotion.matches) heroVideo.removeAttribute('autoplay');
  setupVideo(heroVideo, $('#heroVideoToggle'), 0);
  setupVideo($('#sieveVideo'), $('#sieveVideoToggle'), 0.3);

  /* ---------------------------------------------------------
     Hero: drifting chili-powder particles
     --------------------------------------------------------- */
  (function particles() {
    const canvas = $('#heroParticles');
    if (!canvas || reduceMotion.matches || !canvas.getContext) return;
    const ctx = canvas.getContext('2d');
    const sprite = document.createElement('canvas');
    sprite.width = sprite.height = 64;
    const sctx = sprite.getContext('2d');
    const g = sctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255, 196, 170, 1)');
    g.addColorStop(0.22, 'rgba(255, 110, 80, .9)');
    g.addColorStop(0.55, 'rgba(230, 60, 50, .28)');
    g.addColorStop(1, 'rgba(230, 60, 50, 0)');
    sctx.fillStyle = g;
    sctx.fillRect(0, 0, 64, 64);

    let w = 0;
    let h = 0;
    let parts = [];
    let raf = 0;
    let running = false;
    let inView = true;

    const spawn = (anywhere) => ({
      x: Math.random() * w,
      y: anywhere ? Math.random() * h : h + 20,
      r: 2 + Math.pow(Math.random(), 2.2) * 9,
      vy: 0.18 + Math.random() * 0.5,
      phase: Math.random() * Math.PI * 2,
      sway: 6 + Math.random() * 18,
      a: 0.25 + Math.random() * 0.55,
    });

    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.round(clamp((w * h) / 26000, 18, 64));
      parts = Array.from({ length: n }, () => spawn(true));
    };

    const frame = () => {
      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'lighter';
      for (const p of parts) {
        p.y -= p.vy;
        p.phase += 0.008;
        if (p.y < -30) Object.assign(p, spawn(false));
        const x = p.x + Math.sin(p.phase) * p.sway;
        const fade = clamp(Math.min((h - p.y) / 140, p.y / (h * 0.45)), 0, 1);
        ctx.globalAlpha = p.a * fade;
        ctx.drawImage(sprite, x - p.r, p.y - p.r, p.r * 2, p.r * 2);
      }
      raf = requestAnimationFrame(frame);
    };

    const start = () => {
      if (running || !inView || document.hidden) return;
      running = true;
      raf = requestAnimationFrame(frame);
    };
    const stop = () => { running = false; cancelAnimationFrame(raf); };

    resize();
    window.addEventListener('resize', resize);
    new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      if (inView) start(); else stop();
    }).observe(canvas);
    document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
  })();

  /* ---------------------------------------------------------
     Process: pinned horizontal conveyor on large screens,
     swipe strip elsewhere. The red rail fills as you go.
     --------------------------------------------------------- */
  const proc = $('#process');
  const pin = $('#processPin');
  const viewport = $('#processViewport');
  const track = $('#processTrack');
  const steps = $$('.pstep', track);
  const rail = $('.process-rail', track);
  const railFill = $('#processRailFill');
  const procNow = $('#processNow');
  const procBar = $('#processBar');
  const procButtons = $$('[data-proc-dir]');
  const pinQuery = window.matchMedia('(min-width: 961px) and (min-height: 620px)');
  const NODE_X = 35; // node centre inside a step

  let pinned = false;
  let maxX = 0;
  let railStart = 0;
  let railLen = 1;

  function measureProcess() {
    pinned = pinQuery.matches && !reduceMotion.matches;
    proc.classList.toggle('is-pinned', pinned);
    track.style.transform = '';
    railStart = steps[0].offsetLeft + NODE_X;
    railLen = Math.max(1, steps[steps.length - 1].offsetLeft + NODE_X - railStart);
    rail.style.left = `${railStart}px`;
    rail.style.width = `${railLen}px`;
    if (pinned) {
      maxX = Math.max(0, track.scrollWidth - viewport.clientWidth);
      pin.style.height = `${maxX + window.innerHeight}px`;
    } else {
      maxX = 0;
      pin.style.height = '';
    }
    updateProcess();
  }

  function currentX() {
    if (pinned) return clamp(-pin.getBoundingClientRect().top, 0, maxX);
    return viewport.scrollLeft;
  }

  function updateProcess() {
    const vw = viewport.clientWidth;
    const x = currentX();
    const max = pinned ? maxX : viewport.scrollWidth - vw;
    const progress = max > 0 ? clamp(x / max, 0, 1) : 0;

    if (pinned) track.style.transform = `translate3d(${-x}px, 0, 0)`;

    // how far along the track the light has reached
    const reach = x + vw * (0.3 + 0.55 * progress);
    let lit = 0;
    steps.forEach((step) => {
      const on = reach >= step.offsetLeft + NODE_X;
      step.classList.toggle('is-on', on);
      if (on) lit += 1;
    });
    railFill.style.setProperty('--p', clamp((reach - railStart) / railLen, 0, 1).toFixed(4));
    procBar.style.setProperty('--p', progress.toFixed(4));
    procNow.textContent = pad2(Math.max(1, lit));
    procButtons[0].disabled = x <= 2;
    procButtons[1].disabled = x >= max - 2;
  }

  procButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const dir = Number(btn.dataset.procDir);
      const first = steps[0].offsetLeft;
      const lefts = steps.map((s) => Math.min(maxX || Infinity, s.offsetLeft - first));
      const x = currentX();
      const target = dir > 0
        ? (lefts.find((l) => l > x + 5) ?? x)
        : ([...lefts].reverse().find((l) => l < x - 5) ?? 0);
      const behavior = reduceMotion.matches ? 'auto' : 'smooth';
      if (pinned) {
        const pinTop = pin.getBoundingClientRect().top + window.scrollY;
        window.scrollTo({ top: pinTop + clamp(target, 0, maxX), behavior });
      } else {
        viewport.scrollTo({ left: target, behavior });
      }
    });
  });

  // keyboard users: bring a focused step into view while pinned
  track.addEventListener('focusin', (e) => {
    if (!pinned) return;
    const step = e.target.closest('.pstep');
    if (!step) return;
    viewport.scrollLeft = 0;
    const pinTop = pin.getBoundingClientRect().top + window.scrollY;
    const targetX = clamp(step.offsetLeft - viewport.clientWidth * 0.3, 0, maxX);
    window.scrollTo({ top: pinTop + targetX, behavior: 'auto' });
  });
  viewport.addEventListener('scroll', () => requestFrame(), { passive: true });

  /* ---------------------------------------------------------
     History: the line fills as you read
     --------------------------------------------------------- */
  const timeline = $('#timeline');
  const timelineFill = $('#timelineFill');
  const tlItems = $$('.tl-item', timeline);

  function updateTimeline() {
    const r = timeline.getBoundingClientRect();
    if (r.bottom < -200 || r.top > window.innerHeight + 200) return;
    const mark = window.innerHeight * 0.62;
    timelineFill.style.setProperty('--p', clamp((mark - r.top) / r.height, 0, 1).toFixed(4));
    tlItems.forEach((item) => {
      item.classList.toggle('is-passed', item.getBoundingClientRect().top + 16 < mark);
    });
  }

  /* ---------------------------------------------------------
     One scroll loop: header, process, timeline, callbar
     --------------------------------------------------------- */
  const callbar = $('.callbar');
  const hero = $('#top');
  let ticking = false;

  function onFrame() {
    ticking = false;
    const y = window.scrollY;
    header.classList.toggle('is-solid', y > 40);
    callbar.classList.toggle('is-shown', y > hero.offsetHeight * 0.6);
    updateProcess();
    updateTimeline();
  }
  function requestFrame() {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(onFrame);
    }
  }
  window.addEventListener('scroll', requestFrame, { passive: true });

  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => { measureProcess(); requestFrame(); }, 120);
  });
  pinQuery.addEventListener('change', measureProcess);
  reduceMotion.addEventListener('change', measureProcess);
  window.addEventListener('load', () => { measureProcess(); requestFrame(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measureProcess);
  measureProcess();
  onFrame();

  /* ---------------------------------------------------------
     Products: filter chips
     --------------------------------------------------------- */
  const chips = $$('.chip');
  const products = $$('.product');
  const productCount = $('#productCount');

  // tell each card how many photos its dialog holds
  products.forEach((item) => {
    const btn = $('.product-name button', item);
    const more = $('.product-more', item);
    if (!btn || !more) return;
    const extras = (btn.dataset.extra || '').split(/\s+/).filter(Boolean).length;
    const cuts = btn.hasAttribute('data-photo') ? 0 : 1 + extras;
    more.textContent = `사진 ${cuts + (Number(btn.dataset.field) || 0)}장`;
  });

  chips.forEach((chip) => {
    chip.addEventListener('click', () => {
      const filter = chip.dataset.filter;
      let shown = 0;
      chips.forEach((c) => c.setAttribute('aria-pressed', String(c === chip)));
      products.forEach((p) => {
        const show = filter === 'all' || p.dataset.cat === filter;
        p.hidden = !show;
        if (show) shown += 1;
      });
      productCount.textContent = `${chip.firstChild.textContent.trim()} ${shown}종을 보여 줍니다.`;
    });
  });

  /* ---------------------------------------------------------
     Dialog helpers
     --------------------------------------------------------- */
  function openDialog(dialog) {
    root.style.overflow = 'hidden';
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
  }
  function closeDialog(dialog) {
    if (typeof dialog.close === 'function') dialog.close();
    else dialog.removeAttribute('open');
  }
  $$('dialog').forEach((dialog) => {
    dialog.addEventListener('click', (e) => {
      if (e.target === dialog || e.target.closest('[data-close]')) closeDialog(dialog);
    });
    dialog.addEventListener('close', () => {
      root.style.overflow = '';
      const opener = dialog._opener;
      if (opener && document.contains(opener)) opener.focus({ preventScroll: true });
    });
  });

  /* ---------------------------------------------------------
     Product dialog
     --------------------------------------------------------- */
  const pd = $('#productDialog');
  const pdStage = $('#pdStage');
  const pdImage = $('#pdImage');
  const pdThumbs = $('#pdThumbs');
  const pdName = $('#pdName');
  const pdDesc = $('#pdDesc');
  const pdStep = $('#pdStep');
  const categoryName = {
    supply: '공급·선별',
    crush: '분쇄',
    move: '이송·저장·혼합',
    finish: '선별·건조·살균',
    pack: '포장·검사',
    control: '제어',
  };
  let shots = [];

  function showShot(index) {
    const shot = shots[index];
    if (!shot) return;
    pdStage.classList.toggle('is-cut', shot.cut);
    pdStage.classList.toggle('is-photo', !shot.cut);
    pdImage.src = shot.src;
    pdImage.alt = shot.alt;
    $$('button', pdThumbs).forEach((b, i) => b.setAttribute('aria-current', String(i === index)));
  }

  function openProduct(id, opener) {
    const btn = $(`.product-name button[data-product="${id}"]`);
    if (!btn) return;
    const item = btn.closest('.product');
    const name = btn.textContent.trim();
    const isPhoto = btn.hasAttribute('data-photo');
    const fieldCount = Number(btn.dataset.field) || 0;
    const extras = (btn.dataset.extra || '').split(/\s+/).filter(Boolean);

    shots = [];
    if (!isPhoto) {
      [id, ...extras].forEach((key) => {
        shots.push({ src: `assets/img/products/${key}-1600.webp`, thumb: `assets/img/products/${key}-900.webp`, cut: true, alt: `${name} 제품 사진` });
      });
    }
    for (let i = 1; i <= fieldCount; i += 1) {
      const src = `assets/img/field/${id}-${i}.webp`;
      shots.push({ src, thumb: src, cut: false, alt: `${name} 현장 사진 ${i}` });
    }

    pdName.textContent = name;
    pdDesc.textContent = $('.product-desc', item).textContent.trim();
    pdStep.textContent = btn.dataset.step ? `공정 ${btn.dataset.step}` : (categoryName[item.dataset.cat] || '');

    pdThumbs.replaceChildren(...shots.map((shot, i) => {
      const li = document.createElement('li');
      const b = document.createElement('button');
      b.type = 'button';
      b.className = shot.cut ? 'is-cut' : '';
      b.setAttribute('aria-label', `${i + 1}번째 사진 보기`);
      const img = document.createElement('img');
      img.src = shot.thumb;
      img.alt = '';
      img.loading = 'lazy';
      img.decoding = 'async';
      b.append(img);
      b.addEventListener('click', () => showShot(i));
      li.append(b);
      return li;
    }));
    pdThumbs.hidden = shots.length < 2;

    showShot(0);
    pd._opener = opener || btn;
    openDialog(pd);
  }

  $$('[data-product]').forEach((btn) => {
    btn.addEventListener('click', () => openProduct(btn.dataset.product, btn));
  });

  /* ---------------------------------------------------------
     References: delivery map + client register
     Lines leave the factory nearest-first; each landing ticks
     the numbers beside the map. Picking a region (button,
     province or pin) filters the register and the map.
     --------------------------------------------------------- */
  const mapFig = $('#refsMap');
  const mapTip = $('#mapTip');
  const regionButtons = $$('.region');
  const clients = $$('#clientList .client');
  const clientsStatus = $('#clientsStatus');
  const abroad = new Set(['중국', '일본']);
  const provs = $$('.prov', mapFig);
  const pins = $$('.pin', mapFig);
  const routes = $$('.route', mapFig);
  const routeByPlace = new Map(routes.map((r) => [r.dataset.place, r]));
  const pinByPlace = new Map(pins.map((p) => [p.dataset.place, p]));
  const tallies = new Map($$('[data-tally]').map((el) => [el.dataset.tally, el]));
  const abroadTags = { cn: $('.map-tag.is-cn', mapFig), jp: $('.map-tag.is-jp', mapFig) };

  const clientsOf = (el) => clients.filter((li) => li.dataset.place === el.dataset.place);

  // landing order: nearest first, then the two export lines
  const stops = pins
    .map((el) => ({ el, kind: 'pin', place: el.dataset.place, region: el.dataset.region, dist: Number(el.dataset.dist) }))
    .sort((a, b) => a.dist - b.dist);
  const START = 350;
  const GAP = 115;
  stops.forEach((s, i) => {
    s.delay = START + i * GAP;
    s.dur = Math.round(520 + s.dist * 2.1);
    s.land = s.delay + s.dur;
  });
  const lastLand = Math.max(...stops.map((s) => s.land));
  routes.filter((r) => r.classList.contains('is-abroad')).forEach((el, i) => {
    const dur = 1300;
    const delay = lastLand - 500 + i * 320;
    stops.push({ el, kind: 'abroad', place: el.dataset.place, region: el.dataset.region, delay, dur, land: delay + dur });
  });
  stops.forEach((s) => {
    const route = routeByPlace.get(s.place);
    route.style.setProperty('--delay', `${s.delay}ms`);
    route.style.setProperty('--dur', `${s.dur}ms`);
    if (s.kind === 'pin') s.el.style.setProperty('--land', `${s.land - 140}ms`);
  });

  const totals = { domestic: 0, haccp: 0, regions: 0, abroad: 0 };
  const lit = new Set();
  function land(s) {
    const list = clientsOf(s.el);
    if (s.kind === 'pin') {
      totals.domestic += list.length;
      totals.haccp += list.filter((li) => li.hasAttribute('data-haccp')).length;
      if (!lit.has(s.region)) {
        lit.add(s.region);
        totals.regions += 1;
        provs.filter((p) => p.dataset.region === s.region).forEach((p) => p.classList.add('is-served'));
      }
    } else {
      totals.abroad += list.length;
      if (abroadTags[s.place]) abroadTags[s.place].classList.add('is-on');
    }
    tallies.forEach((el, key) => { el.textContent = String(totals[key]); });
  }

  function startFlow() {
    if (reduceMotion.matches) return;
    const g = $('.map-routes', mapFig);
    routes.forEach((r) => {
      const flow = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      flow.setAttribute('d', r.getAttribute('d'));
      flow.setAttribute('class', 'route-flow');
      flow.dataset.place = r.dataset.place;
      flow.dataset.region = r.dataset.region || pinByPlace.get(r.dataset.place)?.dataset.region || '';
      if (r.classList.contains('is-picked')) flow.classList.add('is-picked');
      g.append(flow);
    });
    mapFig.classList.add('is-flowing');
  }

  function finishMap() {
    // everything at its final state, no motion
    stops.forEach((s) => land(s));
    mapFig.classList.add('is-live');
  }

  if (reduceMotion.matches || !('IntersectionObserver' in window)) {
    mapFig.classList.add('is-static');
    tallies.forEach((el) => { el.textContent = '0'; });
    finishMap();
  } else {
    tallies.forEach((el) => { el.textContent = '0'; });
    const mapWatch = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      mapWatch.disconnect();
      mapFig.classList.add('is-live');
      stops.forEach((s) => setTimeout(() => land(s), s.land));
      setTimeout(startFlow, Math.max(...stops.map((s) => s.land)) + 300);
    }, { threshold: 0.35 });
    mapWatch.observe(mapFig);
    new IntersectionObserver(([entry]) => {
      mapFig.classList.toggle('is-paused', !entry.isIntersecting);
    }).observe(mapFig);
  }

  /* tooltip */
  function showTip(anchorEl, title, list) {
    const f = mapFig.getBoundingClientRect();
    const r = anchorEl.getBoundingClientRect();
    const head = document.createElement('strong');
    head.textContent = title;
    const ul = document.createElement('ul');
    list.forEach((li) => {
      const row = document.createElement('li');
      const name = document.createElement('span');
      name.textContent = $('strong', li).textContent;
      row.append(name);
      if (li.hasAttribute('data-haccp')) {
        const mark = document.createElement('em');
        mark.textContent = 'HACCP';
        row.append(mark);
      }
      ul.append(row);
    });
    mapTip.replaceChildren(head, ul);
    mapTip.hidden = false;
    const half = mapTip.offsetWidth / 2;
    const x = clamp(r.left + r.width / 2 - f.left, half + 4, Math.max(half + 4, f.width - half - 4));
    mapTip.style.left = `${x}px`;
    mapTip.style.top = `${r.top - f.top}px`;
  }
  const hideTip = () => { mapTip.hidden = true; };
  window.addEventListener('resize', hideTip);
  const showPinTip = (pin) => {
    const list = clientsOf(pin);
    showTip(pin, `${pin.dataset.label} · ${list.length}곳`, list);
  };

  pins.forEach((pin) => {
    pin.addEventListener('pointerenter', () => showPinTip(pin));
    pin.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') hideTip(); });
    pin.addEventListener('click', () => {
      showPinTip(pin);
      pickRegion(pin.dataset.region, true);
    });
  });
  provs.forEach((prov) => {
    prov.addEventListener('click', () => {
      if (prov.classList.contains('is-served')) pickRegion(prov.dataset.region, true);
    });
  });
  // touch: the tip stays until the next tap elsewhere
  document.addEventListener('pointerdown', (e) => {
    if (!(e.target instanceof Element) || !e.target.closest('.pin')) hideTip();
  });

  /* list rows point at their pin */
  clients.forEach((li) => {
    li.addEventListener('pointerenter', () => {
      li.classList.add('is-hot');
      pinByPlace.get(li.dataset.place)?.classList.add('is-hot');
    });
    li.addEventListener('pointerleave', () => {
      li.classList.remove('is-hot');
      pinByPlace.get(li.dataset.place)?.classList.remove('is-hot');
    });
  });

  /* region filter (buttons, provinces and pins all land here) */
  function pickRegion(region, fromMap) {
    const current = mapFig.dataset.pick || 'all';
    if (fromMap && region === current) region = 'all';
    let shown = 0;
    regionButtons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.region === region)));
    clients.forEach((li) => {
      const show = region === 'all' || li.dataset.region === region;
      li.hidden = !show;
      if (show) shown += 1;
    });
    if (region === 'all') clientsStatus.textContent = '국내 27곳, 해외 수출 3건';
    else if (abroad.has(region)) clientsStatus.textContent = `${region} 수출 ${shown}건`;
    else clientsStatus.textContent = `${region} 지역 ${shown}곳`;

    if (region === 'all') delete mapFig.dataset.pick;
    else mapFig.dataset.pick = region;
    const regionOf = (el) => el.dataset.region || pinByPlace.get(el.dataset.place)?.dataset.region;
    [...provs, ...pins].forEach((el) => el.classList.toggle('is-picked', el.dataset.region === region));
    $$('.route, .route-flow', mapFig).forEach((el) => el.classList.toggle('is-picked', regionOf(el) === region));
  }
  regionButtons.forEach((b) => b.addEventListener('click', () => pickRegion(b.dataset.region, false)));

  /* ---------------------------------------------------------
     Install photos lightbox
     --------------------------------------------------------- */
  const lightbox = $('#lightbox');
  const lbImage = $('#lbImage');
  const lbCaption = $('#lbCaption');
  const installButtons = $$('#installStrip button');
  const installs = installButtons.map((b) => {
    const img = $('img', b);
    const src = img.getAttribute('src');
    return { src: src.replace(/-800\.webp$/, '-1600.webp'), alt: img.alt };
  });
  let lbIndex = 0;

  function showInstall(i) {
    lbIndex = (i + installs.length) % installs.length;
    lbImage.src = installs[lbIndex].src;
    lbImage.alt = installs[lbIndex].alt;
    lbCaption.textContent = `설치 현장 ${lbIndex + 1} / ${installs.length}`;
  }
  installButtons.forEach((b, i) => {
    b.addEventListener('click', () => {
      showInstall(i);
      lightbox._opener = b;
      openDialog(lightbox);
    });
  });
  $$('[data-lb-dir]', lightbox).forEach((b) => {
    b.addEventListener('click', () => showInstall(lbIndex + Number(b.dataset.lbDir)));
  });
  lightbox.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') showInstall(lbIndex - 1);
    if (e.key === 'ArrowRight') showInstall(lbIndex + 1);
  });

  /* ---------------------------------------------------------
     Contact: copy address, footer year
     --------------------------------------------------------- */
  const copyBtn = $('#copyAddress');
  const copyLabel = $('[data-label]', copyBtn);
  let copyTimer;
  copyBtn.addEventListener('click', async () => {
    clearTimeout(copyTimer);
    try {
      await navigator.clipboard.writeText($('#addressText').textContent.trim());
      copyLabel.textContent = '복사했습니다';
      copyBtn.classList.add('is-done');
    } catch (err) {
      copyLabel.textContent = '복사하지 못했습니다';
    }
    copyTimer = setTimeout(() => {
      copyLabel.textContent = '주소 복사';
      copyBtn.classList.remove('is-done');
    }, 2600);
  });

  $('#year').textContent = String(thisYear);
})();
