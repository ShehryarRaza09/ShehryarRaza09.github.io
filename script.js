/* =========================================================
   Shehryar Raza — portfolio
   1) page interactions
   2) AGENT BUILD: a swarm of cursors builds the page live,
      drawing selection boxes and typing every layer in.
   ========================================================= */
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const small = () => innerWidth < 700;

  /* ---------------- 1) interactions ---------------- */
  const STAGES = [
    { k: 'STAGE 01 // VIDEO CAPTURE', t: 'Live Frame Ingestion', d: 'OpenCV reads frames from a webcam, video file or stream and resizes them for the model without dropping the frame rate.', c: ['OpenCV', 'Python'] },
    { k: 'STAGE 02 // OBJECT DETECTION', t: 'YOLOv8 Inference', d: 'Each frame runs through a YOLOv8 model that finds every vehicle, person, animal and bird with a bounding box.', c: ['YOLOv8', 'PyTorch'] },
    { k: 'STAGE 03 // CLASSIFICATION', t: '42-Class Vehicle Recognition', d: 'Detected objects are classified into 42 vehicle types plus people, animals and birds, each with a confidence score.', c: ['YOLOv8', 'Custom Classes'] },
    { k: 'STAGE 04 // ANNOTATION', t: 'Colour-Coded Overlays', d: 'Results are drawn back onto the frame with colour-coded boxes, labels and confidence scores at ~30 FPS.', c: ['OpenCV', 'NumPy'] },
    { k: 'STAGE 05 // SERVING', t: 'Containerised FastAPI Backend', d: 'A REST API serves detections for images and video, packaged in Docker so it deploys the same way anywhere.', c: ['FastAPI', 'Docker'] },
  ];
  const panel = $('.layer-panel');
  $$('.tab').forEach(t => t.addEventListener('click', () => {
    if (panel._typing) return;
    $$('.tab').forEach(x => x.classList.toggle('on', x === t));
    const s = STAGES[+t.dataset.i];
    panel.innerHTML = `<p class="lp-k">${s.k}</p><h4 class="lp-t">${s.t}</h4><p class="lp-d">${s.d}</p><div class="lp-chips">${s.c.map(c => `<span>${c}</span>`).join('')}</div>`;
  }));

  $$('.filter').forEach(b => b.addEventListener('click', () => {
    $$('.filter').forEach(x => x.classList.toggle('on', x === b));
    $$('.mx').forEach(c => c.classList.toggle('hide', b.dataset.f !== 'all' && c.dataset.cat !== b.dataset.f));
  }));

  const copyBtn = $('#copyBtn');
  copyBtn.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText('sh3rry444@gmail.com'); copyBtn.textContent = '✓ Copied'; }
    catch { location.href = 'mailto:sh3rry444@gmail.com'; }
    setTimeout(() => (copyBtn.textContent = '⧉ Copy Email Address'), 1800);
  });

  /* phone menu */
  const menuBtn = $('#menuBtn');
  const setMenu = open => {
    document.documentElement.classList.toggle('menu-open', open);
    menuBtn.setAttribute('aria-expanded', open);
    menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  };
  menuBtn.addEventListener('click', () => setMenu(!document.documentElement.classList.contains('menu-open')));
  $$('#mMenu a').forEach(a => a.addEventListener('click', () => setMenu(false)));
  document.addEventListener('click', e => { if (!e.target.closest('.nav-wrap')) setMenu(false); });

  /* full screen: button in the nav, or press F */
  const fsBtn = $('#fsBtn');
  const root = document.documentElement;
  const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement;
  const canFS = root.requestFullscreen || root.webkitRequestFullscreen;
  function toggleFS() {
    const p = fsEl() ? (document.exitFullscreen || document.webkitExitFullscreen).call(document)
                     : (root.requestFullscreen || root.webkitRequestFullscreen).call(root);
    if (p && p.catch) p.catch(() => {}); // blocked by the browser: ignore quietly
  }
  if (!canFS) fsBtn.remove(); // e.g. iPhone Safari has no page full screen
  else {
    fsBtn.addEventListener('click', toggleFS);
    const sync = () => {
      const on = !!fsEl();
      root.classList.toggle('is-fs', on);
      fsBtn.title = on ? 'Exit full screen (F)' : 'Full screen (F)';
      fsBtn.setAttribute('aria-label', on ? 'Exit full screen' : 'Enter full screen');
    };
    document.addEventListener('fullscreenchange', sync);
    document.addEventListener('webkitfullscreenchange', sync);
    addEventListener('keydown', e => {
      if ((e.key === 'f' || e.key === 'F') && !e.ctrlKey && !e.metaKey && !e.altKey && !/INPUT|TEXTAREA/.test(e.target.tagName)) toggleFS();
    });
  }

  /* ---------------- 2) agent build ---------------- */
  const layers = $$('.L');
  const TOTAL = layers.length;
  const stage = $('#agents');
  const logo = $('#intro-logo');
  const hud = $('#hud'), hudText = $('#hud-text'), hudFill = $('#hud-fill');
  const btnTour = $('#btn-tour'), btnSpeed = $('#btn-speed'), btnSkip = $('#btn-skip');
  const btnLive = $('#btn-live'), btnReplay = $('#btn-replay');
  const COLORS = ['#f9a8d4', '#c4b5fd', '#7dd3fc', '#fde047', '#86efac', '#fda4af', '#a5b4fc', '#5eead4', '#fdba74', '#f0abfc'];

  if (reduced) { layers.forEach(l => l.classList.add('built')); hud.remove(); stage.remove(); return; }

  layers.forEach(l => {
    l._kind = l.classList.contains('photo') ? 'img' : l.querySelector('.L') ? 'box' : 'text';
  });

  let state = 'intro', speed = 1, touring = true, built = 0, skipped = false;
  let agents = [], jobs = [], last = performance.now(), introAt = last, buildAt = 0, doneAt = 0;

  const arrowSVG = c => `<svg class="arrow" viewBox="0 0 20 20"><path d="M2 1.5 17 9l-6.8 1.6L7.2 17.5Z" fill="${c}" stroke="#111" stroke-width="1.3" stroke-linejoin="round"/></svg>
    <svg class="ibeam" viewBox="0 0 14 20"><path d="M4 2h6M7 2v16M4 18h6" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M4 2h6M7 2v16M4 18h6" stroke="#000" stroke-width=".6" fill="none" opacity=".5"/></svg>`;

  function addAgent(x, y) {
    const color = COLORS[agents.length % COLORS.length];
    const el = document.createElement('div');
    el.className = 'agent';
    el.innerHTML = arrowSVG(color);
    stage.appendChild(el);
    const a = { el, x, y, tx: x, ty: y, job: null, wanderAt: 0, i: agents.length, vx: 0, vy: 0 };
    agents.push(a);
    return a;
  }

  function hudBuilding() {
    hudText.innerHTML = `<b>${agents.length}</b> agents &nbsp;<b>${built}</b> / ${TOTAL} layers`;
    hudFill.style.width = (built / TOTAL * 100) + '%';
  }

  /* text helpers */
  function textNodes(el) {
    const out = [], w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) if (w.currentNode.nodeValue.trim()) out.push(w.currentNode);
    return out;
  }

  function claimable(l) {
    if (l._claimed) return false;
    if (l.offsetParent === null && getComputedStyle(l).position !== 'fixed') { finishLayer(l); return false; }
    // cards scrolled out sideways in a swipe row: build them instantly, nobody can see them yet
    const r = l.getBoundingClientRect();
    if (r.left >= innerWidth - 4 || r.right <= 4) { finishLayer(l); return false; }
    return true;
  }

  function nextLayer() {
    const vh = innerHeight;
    if (!touring) { // prefer what the visitor is looking at
      for (const l of layers) {
        if (!claimable(l)) continue;
        const r = l.getBoundingClientRect();
        if (r.bottom > 0 && r.top < vh - 40) return l;
      }
    }
    for (const l of layers) {
      if (!claimable(l)) continue;
      const r = l.getBoundingClientRect();
      return r.top < vh - 70 ? l : null; // wait for the tour to scroll it into view
    }
    return null;
  }

  function startJob(a, l) {
    l._claimed = true;
    const box = document.createElement('div');
    box.className = 'selbox';
    box.innerHTML = '<i class="h h1"></i><i class="h h2"></i><i class="h h3"></i><i class="h h4"></i><span class="dim"></span>';
    stage.appendChild(box);
    const j = { a, l, box, phase: 'fly', t: 0 };
    a.job = j; jobs.push(j);
  }

  function finishLayer(l) {
    if (l.classList.contains('built') && !l._typing) { if (!l._counted) { l._counted = true; built++; } return; }
    if (l._typing) { l._nodes.forEach((n, i) => (n.nodeValue = l._orig[i])); l._typing = false; l.style.minWidth = l.style.minHeight = ''; }
    l._claimed = true;
    l.classList.add('built');
    if (!l._counted) { l._counted = true; built++; }
  }

  function placeBox(box, x, y, w, h) {
    box.style.left = x + 'px'; box.style.top = y + 'px';
    box.style.width = Math.max(0, w) + 'px'; box.style.height = Math.max(0, h) + 'px';
    box.lastChild.textContent = `${Math.round(w)} × ${Math.round(h)}`;
  }

  function spark(x, y) {
    const s = document.createElement('div');
    s.className = 'spark'; s.style.left = x + 'px'; s.style.top = y + 'px';
    stage.appendChild(s); setTimeout(() => s.remove(), 1300);
  }

  function endJob(j) {
    const { a, l, box } = j;
    finishLayer(l);
    a.job = null; a.el.classList.remove('typing');
    box.classList.add('fade'); setTimeout(() => box.remove(), 400);
    if (Math.random() < .25) { const r = l.getBoundingClientRect(); spark(r.right + 6, r.top - 6); }
    jobs.splice(jobs.indexOf(j), 1);
  }

  function stepJob(j, dt) {
    const { a, l, box } = j;
    const r = l.getBoundingClientRect();
    j.t += dt;
    if (j.phase === 'fly') {
      a.tx = r.left; a.ty = r.top;
      if (Math.hypot(a.tx - a.x, a.ty - a.y) < 5 || j.t > 900) { j.phase = 'draw'; j.t = 0; }
      return;
    }
    if (j.phase === 'draw') {
      const p = Math.min(1, j.t / 300), e = 1 - Math.pow(1 - p, 3);
      placeBox(box, r.left - 2, r.top - 2, r.width * e + 4, r.height * e + 4);
      a.tx = r.left + r.width * e; a.ty = r.top + r.height * e;
      if (p === 1) {
        j.phase = 'fill'; j.t = 0;
        if (l._kind === 'text') {
          l.style.minWidth = r.width + 'px'; l.style.minHeight = r.height + 'px';
          l._nodes = textNodes(l); l._orig = l._nodes.map(n => n.nodeValue);
          l._total = l._orig.reduce((s, v) => s + v.length, 0);
          l._dur = Math.min(small() ? 750 : 1100, 140 + l._total * (small() ? 6 : 8));
          l._nodes.forEach(n => (n.nodeValue = ''));
          l._typing = true;
          l.classList.add('built');
          a.el.classList.add('typing');
        } else {
          l.classList.add('built', 'reveal');
        }
      }
      return;
    }
    // fill
    placeBox(box, r.left - 2, r.top - 2, r.width + 4, r.height + 4);
    if (l._kind === 'text' && l._typing) {
      let n = Math.min(l._total, Math.ceil(l._total * j.t / l._dur)), last = null;
      l._nodes.forEach((node, i) => {
        const take = Math.max(0, Math.min(l._orig[i].length, n));
        node.nodeValue = l._orig[i].slice(0, take);
        if (take > 0) last = node;
        n -= take;
      });
      if (last) { // put the I-beam at the caret
        const rg = document.createRange(); rg.setStart(last, last.nodeValue.length); rg.collapse(true);
        const cr = rg.getClientRects()[0];
        if (cr) { a.tx = cr.left + 2; a.ty = cr.top + 2; }
      }
      if (j.t >= l._dur) endJob(j);
    } else {
      a.tx = r.right - 4; a.ty = r.bottom - 4;
      if (j.t >= 380) endJob(j);
    }
  }

  /* ----- main loop ----- */
  function frame(now) {
    const raw = Math.min(50, now - last); last = now;
    const dt = raw * speed;
    const cx = innerWidth / 2, cy = innerHeight / 2;

    if (state === 'intro') {
      agents.forEach((a, i) => {
        const ang = now / 650 + i / agents.length * Math.PI * 2;
        const rad = 70 + 18 * Math.sin(now / 400 + i * 1.7);
        a.tx = cx + Math.cos(ang) * rad; a.ty = cy + Math.sin(ang) * rad * .85;
      });
      if (now - introAt > 2600 && fontsReady) {
        state = 'build'; buildAt = now; logo.classList.add('gone'); hudBuilding();
      }
    } else if (state === 'build') {
      // reinforcements join as the page grows
      const want = (small() ? 10 : 18) + Math.floor((small() ? 4 : 10) * built / TOTAL);
      while (agents.length < want) addAgent(Math.random() < .5 ? -20 : innerWidth + 20, Math.random() * innerHeight);

      const maxJobs = small() ? 4 : 6;
      for (const a of agents) {
        if (jobs.length >= maxJobs) break;
        if (a.job) continue;
        const l = nextLayer();
        if (!l) break;
        startJob(a, l);
      }
      jobs.slice().forEach(j => stepJob(j, dt));

      // tour: auto-scroll to keep up with the build front
      if (touring) {
        const front = layers.find(l => !l.classList.contains('built') || l._typing);
        if (front) {
          const want = front.getBoundingClientRect().top + scrollY - innerHeight * .62;
          const max = document.documentElement.scrollHeight - innerHeight;
          const target = Math.min(max, Math.max(scrollY, want));
          if (target - scrollY > 1) window.scrollTo(0, scrollY + (target - scrollY) * Math.min(1, .05 * dt / 16));
        }
      }
      hudBuilding();
      if (built >= TOTAL && !jobs.length) finish(now);
    } else if (state === 'done') {
      // the swarm flocks off screen
      const t = (now - doneAt) / 1000;
      const fx = innerWidth * .78 + t * 140, fy = innerHeight * .55 - Math.sin(t * 1.4) * 140;
      agents.forEach((a, i) => {
        const ang = i * 2.39996;
        const rr = 18 + (i % 7) * 9;
        a.tx = fx + Math.cos(ang + t * 2) * rr; a.ty = fy + Math.sin(ang + t * 2) * rr * .7;
      });
      if (t > 9) { agents.forEach(a => a.el.remove()); agents = []; state = 'gone'; }
    }

    // idle wander + movement
    agents.forEach(a => {
      if (state === 'build' && !a.job && now > a.wanderAt) {
        const focus = jobs[0] ? jobs[0].a : { x: cx, y: cy };
        a.tx = Math.min(innerWidth - 20, Math.max(20, focus.x + (Math.random() - .5) * innerWidth * .7));
        a.ty = Math.min(innerHeight - 70, Math.max(60, focus.y + (Math.random() - .5) * innerHeight * .6));
        a.wanderAt = now + 900 + Math.random() * 1800;
      }
      const k = a.job ? (a.job.phase === 'fly' ? .16 : .45) : (state === 'intro' ? .12 : state === 'done' ? .05 : .035);
      const f = Math.min(1, k * dt / 16);
      a.x += (a.tx - a.x) * f; a.y += (a.ty - a.y) * f;
      a.el.style.transform = `translate(${a.x}px,${a.y}px)`;
    });

    if (state !== 'gone') requestAnimationFrame(frame);
  }

  function finish(now) {
    state = 'done'; doneAt = now;
    jobs.slice().forEach(endJob);
    const secs = ((now - buildAt) / 1000).toFixed(1);
    hudText.innerHTML = skipped ? `Built by <b>${agents.length}</b> agents · skipped`
                                : `Rebuilt by <b>${agents.length}</b> agents in <b>${secs}s</b>`;
    hudFill.style.width = '100%';
    [btnTour, btnSpeed, btnSkip].forEach(b => b.classList.add('hidden'));
    [btnLive, btnReplay].forEach(b => b.classList.remove('hidden'));
    // on phones the bar would cover content, so tuck it away after a moment
    if (small()) setTimeout(() => { if (state === 'done' || state === 'gone') hud.classList.add('min'); }, 4500);
  }

  function start() {
    state = 'intro'; built = 0; jobs = []; speed = 1; touring = true; skipped = false;
    btnSpeed.textContent = '1x'; btnTour.classList.add('on');
    [btnTour, btnSpeed, btnSkip].forEach(b => b.classList.remove('hidden'));
    [btnLive, btnReplay].forEach(b => b.classList.add('hidden'));
    hud.classList.remove('min');
    hudText.textContent = 'Scanning page...'; hudFill.style.width = '0';
    logo.classList.remove('gone');
    agents.forEach(a => a.el.remove()); agents = [];
    $$('.selbox, .spark', stage).forEach(n => n.remove());
    const n = small() ? 10 : 18;
    for (let i = 0; i < n; i++) addAgent(innerWidth / 2 + (Math.random() - .5) * 300, innerHeight / 2 + (Math.random() - .5) * 300);
    introAt = last = performance.now();
    requestAnimationFrame(frame);
  }

  /* ----- controls ----- */
  const stopTour = () => { touring = false; btnTour.classList.remove('on'); };
  btnTour.addEventListener('click', () => { touring = !touring; btnTour.classList.toggle('on', touring); });
  btnSpeed.addEventListener('click', () => { speed = speed === 1 ? 2 : speed === 2 ? 4 : 1; btnSpeed.textContent = speed + 'x'; });
  btnSkip.addEventListener('click', () => {
    skipped = true;
    if (state === 'intro') { state = 'build'; buildAt = performance.now(); logo.classList.add('gone'); }
    jobs.slice().forEach(endJob);
    layers.forEach(finishLayer);
  });
  btnLive.addEventListener('click', () => { hud.classList.add('min'); window.scrollTo({ top: 0, behavior: 'smooth' }); });
  btnReplay.addEventListener('click', () => {
    const wasRunning = state !== 'gone';
    layers.forEach(l => { l.classList.remove('built', 'reveal'); l._claimed = l._counted = false; });
    window.scrollTo(0, 0);
    if (wasRunning) state = 'gone'; // stop the old loop before restarting
    setTimeout(start, 60);
  });
  ['wheel', 'touchmove', 'keydown'].forEach(ev => addEventListener(ev, () => { if (state === 'build' && touring) stopTour(); }, { passive: true }));
  document.addEventListener('click', e => { if (e.target.closest('a[href^="#"]') && state === 'build') stopTour(); });

  let fontsReady = false;
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => (fontsReady = true));
  setTimeout(() => (fontsReady = true), 2500);
  history.scrollRestoration = 'manual';
  window.scrollTo(0, 0);
  start();
})();
