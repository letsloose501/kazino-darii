/* Казино, для Дарии: revolver roulette. The circus is always the last prize, see makeOrder(). */
(() => {
  const { Px, PAL: P } = PX, { cat, hat, ghost, icon, speaker, word, BREEDS } = SPR;
  const $ = id => document.getElementById(id);
  const TAU = Math.PI * 2, SIX = TAU / 6, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ------- prizes: edit the words here ------- */
  const PRIZES = {
    kinder: { name: 'Киндер Буэно', text: 'Настоящий и хрустящий. Делиться необязательно.' },
    kiss:   { name: 'Поцелуй', text: 'Обмену и возврату не подлежит.' },
    math:   { name: 'Сайт математики', text: 'Задачи и живые чертежи.',
              link: 'https://letsloose501.github.io/ege-math/', linkText: 'Открыть сайт' },
    circus: { name: 'Цирк', text: 'Цирковое казино. Там мы с тобой будем открывать игрушки, уже в жизни.' },
  };
  const LAST = 'circus';
  const NAMES = Object.keys(PRIZES);

  const shuffle = a => {
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  };
  const makeOrder = () => [...shuffle(NAMES.filter(k => k !== LAST)), LAST];
  const full = a => Array.isArray(a) && a.length === NAMES.length && NAMES.every(k => a.includes(k));

  /* ------- saved progress ------- */
  const KEY = 'kazino-darii';
  const fresh = () => ({ order: makeOrder(), seats: shuffle([...NAMES]), won: 0 });
  const read = k => { try { return localStorage.getItem(k); } catch { return null; } };
  const write = (k, v) => { try { localStorage.setItem(k, v); } catch { /* storage closed: the game still plays */ } };
  let save = null;
  try { save = JSON.parse(read(KEY)); } catch { /* broken save */ }
  const good = s => s && full(s.order) && s.order[3] === LAST && full(s.seats) && Number.isInteger(s.won) && s.won >= 0 && s.won <= 4;
  if (!good(save)) save = fresh();
  const store = () => write(KEY, JSON.stringify(save));
  store();
  const isDead = n => save.order.indexOf(n) < save.won;
  /* six chambers: four cats and two spent shells facing each other */
  const chambers = () => [save.seats[0], save.seats[1], null, save.seats[2], save.seats[3], null];

  /* ------- sound ------- */
  const bufs = {};
  let ac = null, sound = read(KEY + '-sound') !== 'off', roll = null;
  async function wake() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ac = new AC();
    await Promise.all(Object.entries(window.SFX || {}).map(async ([k, v]) => {
      try { bufs[k] = await ac.decodeAudioData(Uint8Array.from(atob(v), c => c.charCodeAt(0)).buffer); } catch { /* one sound less */ }
    }));
  }
  function play(name, vol = .6, rate = 1) {
    if (!sound || !ac || !bufs[name]) return null;
    const s = ac.createBufferSource(), g = ac.createGain();
    s.buffer = bufs[name]; s.playbackRate.value = rate; g.gain.value = vol;
    s.connect(g).connect(ac.destination); s.start();
    return { stop() { g.gain.setTargetAtTime(0, ac.currentTime, .04); s.stop(ac.currentTime + .25); } };
  }
  const soundLabel = () => { $('sound').replaceChildren(speaker(sound).canvas()); $('sound').setAttribute('aria-pressed', sound); };
  $('sound').onclick = () => {
    sound = !sound; write(KEY + '-sound', sound ? 'on' : 'off'); soundLabel();
    if (sound) wake(); else if (roll) roll.stop();
  };
  soundLabel();

  /* ------- sprite cache ------- */
  const memo = new Map();
  const once = (k, f) => { let v = memo.get(k); if (!v) memo.set(k, v = f()); return v; };
  const catS = (n, k, m, x = 0, y = 0) => once(`c${n}${k}${m}${x},${y}`, () => cat(n, k, m, x, y));
  const hatS = (n, k) => once(`h${n}${k}`, () => hat(BREEDS[n].hat, k));

  /* ------- view: one low-res buffer, scaled by a whole number of device pixels ------- */
  const cv = $('scene'), ctx = cv.getContext('2d');
  const RING = 88, FELT = 78, CYL = 74, SEAT = 46, HOLE = 19;
  let S = null, img, W = 0, H = 0, scale = 1, dpr = 1, bgA = null, bgR = null, CX = 0, CY = 0, dirty = true;

  function layout() {
    const r = $('stage').getBoundingClientRect(), vw = document.documentElement.clientWidth, vh = window.innerHeight;
    dpr = window.devicePixelRatio || 1;
    /* On a phone the disc may tuck under the panel, and the cap keeps its size the same in every state. */
    const room = vh > vw ? Math.min(r.height + 42, vh * .37) : r.height;
    scale = Math.max(1, Math.floor(Math.min(r.width + 24, room) * dpr / (RING * 2 + 4)));
    const w = Math.ceil(vw * dpr / scale), h = Math.ceil(vh * dpr / scale), resized = w !== W || h !== H;
    if (resized) {
      W = w; H = h; S = new Px(W, H); cv.width = W; cv.height = H;
      img = new ImageData(new Uint8ClampedArray(S.d.buffer), W, H);
      bgA = new Uint16Array(W * H); bgR = new Uint8Array(W * H);
    }
    cv.style.width = W * scale / dpr + 'px'; cv.style.height = H * scale / dpr + 'px';
    const nx = Math.round((r.left + r.width / 2) * dpr / scale), ny = Math.round((r.top + r.height / 2) * dpr / scale);
    if (resized || nx !== CX || ny !== CY) {
      CX = nx; CY = ny;
      const far = Math.hypot(Math.max(CX, W - CX), Math.max(CY, H - CY));
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const d = Math.hypot(y - CY, x - CX) / far, i = y * W + x;
        bgA[i] = Math.floor((Math.atan2(y - CY, x - CX) / TAU + 1) * 1024) & 1023;
        bgR[i] = d > .9 || (d > .74 && (x + y) & 1) || (d > .6 && !(x & 1) && !(y & 1)) ? 1 : 0;
      }
    }
    const sg = $('sign');
    sg.style.width = sg.width * clamp(Math.floor($('side').getBoundingClientRect().width / sg.width), 2, vh < 720 ? 3 : 6) + 'px';
  }
  for (const ev of ['resize', 'scroll']) addEventListener(ev, () => { dirty = true; }, { passive: true });
  new ResizeObserver(() => { dirty = true; }).observe($('stage'));

  function background(t) {
    const off = calm ? 0 : Math.floor(t / 90), d = S.d;
    for (let i = 0; i < d.length; i++) d[i] = bgR[i] ? P.night : ((bgA[i] + off) >> 6) & 1 ? P.plum : P.wine;
  }

  const disc = () => once('disc', () => {
    const s = new Px(184, 190), c = 92;
    s.ell(c, c + 4, RING, RING, P.ink); s.ell(c, c, RING, RING, P.ink);
    s.ell(c, c, RING - 1, RING - 1, P.red); s.ell(c, c + 1, RING - 2, RING - 2, P.crimson);
    s.ell(c, c, FELT + 1, FELT + 1, P.ink); s.ell(c, c, FELT, FELT, P.feltD); s.ell(c, c + 2, FELT - 2, FELT - 2, P.felt);
    return s;
  });
  function ring(t, pace) {
    S.blit(disc(), CX, CY + 3);
    const run = Math.floor(t / pace);
    for (let i = 0; i < 24; i++) {
      const a = i / 24 * TAU + .13, x = CX + Math.cos(a) * 83.4, y = CY + Math.sin(a) * 83.4, on = (i + run) % 3 === 0;
      S.ell(x, y, 2.6, 2.6, on ? P.cream : P.brass); S.rect(x - 1, y - 1, 2, 2, on ? P.white : P.mustard);
    }
  }

  /* polar map of the cylinder: the light stays put while the metal turns */
  const polar = [];
  for (let y = -CYL; y < CYL; y++) for (let x = -CYL; x < CYL; x++) {
    const dx = x + .5, dy = y + .5, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
    if (r > CYL) continue;
    const sheen = Math.cos(2 * (a + 2.3)) * .5 + .5 + ((x + y) & 1 ? .07 : -.07);
    polar.push({ x, y, r, a, lit: Math.cos(a + 2.3), tone: sheen < .22 ? P.st1 : sheen < .62 ? P.st2 : sheen < .93 ? P.st3 : P.st4 });
  }
  function cylinder(ang) {
    S.ell(CX, CY + 5, CYL, CYL, P.ink);
    for (const p of polar) {
      let u = (p.a - ang) / SIX; u -= Math.floor(u);               // 0 at a chamber, .5 at a flute
      const q = (u - .5) * SIX, fx = p.r * Math.cos(q) - 80, fy = p.r * Math.sin(q), fd = fx * fx + fy * fy;
      if (fd < 169) { if (fd > 121) S.set(CX + p.x, CY + p.y, P.st0); continue; }
      let c = p.tone;
      if (p.r > CYL - 1.2) c = P.ink;
      else if (p.r > CYL - 4) c = p.lit > .3 ? P.st4 : p.lit < -.4 ? P.st0 : P.st1;
      else if (p.r > 21 && p.r < 22.4) c = P.st0;
      else if (p.r < 15) {                                         // ratchet star
        let v = (p.a - ang) / TAU * 8; v -= Math.floor(v);
        const edge = 9 + 4 * v;
        if (p.r < edge - .6) c = p.r < 4 ? P.st0 : p.lit > 0 ? P.st4 : P.st2; else if (p.r < edge + 1) c = P.st0;
      }
      S.set(CX + p.x, CY + p.y, c);
    }
    S.rect(CX - 2, CY - 2, 2, 2, P.st3);
  }
  const seatPos = (i, ang) => [CX + Math.cos(ang + i * SIX) * SEAT, CY + Math.sin(ang + i * SIX) * SEAT];
  function seats(ang, t, scared) {
    const list = chambers().map((n, i) => ({ n, i, p: seatPos(i, ang) }));
    for (const { n, p: [x, y] } of list) {
      S.ell(x, y, HOLE + 1.5, HOLE + 1.5, P.st0); S.ell(x + .8, y + .8, HOLE + .4, HOLE + .4, P.st4); S.ell(x, y, HOLE, HOLE, P.ink);
      if (n) { S.ell(x + 1, y + 2, HOLE - 2.5, HOLE - 3.5, P.night); continue; }
      S.ell(x, y, HOLE - 2, HOLE - 2, P.brass); S.ell(x - 1, y - 1, HOLE - 4, HOLE - 4, P.mustard); S.ell(x, y, HOLE - 6, HOLE - 6, P.brass);
      S.ell(x, y, 6, 6, P.st1); S.ell(x - .5, y - .5, 5, 5, P.st3); S.ell(x, y, 1.6, 1.6, P.ink);
    }
    for (const { n, i, p } of list.filter(o => o.n).sort((a, b) => a.p[1] - b.p[1])) {
      const blink = (Math.floor(t / 130) + i * 11) % 30 === 0;
      const c = catS(n, .33, isDead(n) ? 'dead' : scared ? 'scared' : blink ? 'blink' : 'open'), h = hatS(n, .33);
      const x = Math.round(p[0]), y = Math.round(p[1]) + 3;
      S.blit(c, x, y); S.blit(h, x, y - c.h / 2 + c.top - h.by + h.h / 2);
    }
  }
  function hammer(off) {
    const x = CX, y = CY - 83 + off;
    S.poly([[x - 8, y - 14], [x + 8, y - 14], [x + 8, y - 1], [x, y + 9], [x - 8, y - 1]], P.ink);
    S.poly([[x - 7, y - 13], [x + 7, y - 13], [x + 7, y - 1], [x, y + 8], [x - 7, y - 1]], P.st3);
    S.poly([[x + 1, y - 13], [x + 7, y - 13], [x + 7, y - 1], [x + 1, y + 7]], P.st1);
    S.rect(x - 11, y - 18, 22, 6, P.ink); S.rect(x - 10, y - 17, 20, 4, P.st4);
    for (let i = 0; i < 5; i++) S.rect(x - 9 + i * 4, y - 17, 2, 4, P.st2);
    S.ell(x, y - 5, 3.2, 3.2, P.red); S.rect(x - 2, y - 7, 2, 2, P.pink);
  }

  function portrait(n, mood, o = {}) {
    const { x = CX, y = CY + 16, s = 1, k = 1, look = 0, lookY = 0, hatX = 0, hatY = 0, hatRot = 0, clip = null } = o;
    const c = catS(n, k, mood, look, lookY), h = hatS(n, k);
    S.blit(c, x, y, { scale: s, clip });
    S.blit(h, x + hatX, y + (c.top - c.h / 2 - h.by + h.h / 2) * s + hatY, { scale: s, rot: hatRot, clip });
  }
  function burst(t, hot, clip = null) {
    const off = calm ? 0 : t / 5200;
    for (let y = -FELT; y < FELT; y++) for (let x = -FELT; x < FELT; x++) {
      if (x * x + y * y > FELT * FELT || (clip && !clip(CX + x, CY + y))) continue;
      const odd = Math.floor((Math.atan2(y, x) / TAU + 1 + off) * 20) & 1;
      S.set(CX + x, CY + y, odd ? (hot ? P.orange : P.feltL) : (hot ? P.red : P.felt));
    }
  }
  const boom = () => once('boom', () => {
    const s = new Px(172, 140);
    const star = (a, b, c) => s.poly(Array.from({ length: 28 }, (_, i) => {
      const r = i & 1 ? b : a + (i % 4 ? 8 : 0), q = i / 28 * TAU;
      return [86 + Math.cos(q) * r, 70 + Math.sin(q) * r * .78];
    }), c);
    star(76, 54, P.ink); star(73, 52, P.red); star(64, 46, P.mustard); star(54, 40, P.cream);
    s.blit(word('БАХ!', P.red, P.crimson), 86, 71, { scale: 2 });
    return s;
  });

  /* ------- state ------- */
  const D = calm ? { close: 1, wind: 50, spin: 900, lock: 300, pop: 250, aim: 400, bang: 350, after: 500 }
                 : { close: 320, wind: 120, spin: 3900, lock: 520, pop: 460, aim: 750, bang: 480, after: 1150 };
  let mode = save.won === 4 ? 'finale' : save.won ? 'table' : 'intro', t0 = performance.now(), speed = 1;
  let ang = -Math.PI / 2, from = 0, to = 0, lastTick = 0, pick = null, shown = null, closing = null;
  let mouse = null, petUntil = 0, confetti = [];
  const set = (m, now = performance.now()) => { mode = m; t0 = now; };
  const still = () => ['intro', 'table', 'prize', 'finale'].includes(mode);
  const outBack = u => 1 + 2.2 * Math.pow(u - 1, 3) + 1.2 * Math.pow(u - 1, 2);

  function spin() {
    if (!still() || save.won >= 4) return;
    wake(); play('pop', .5); scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' });
    pick = save.order[save.won];
    closing = { mode, cat: shown }; shown = null;
    set(mode === 'table' ? 'wind' : 'close');
    panel({ lead: 'Барабан крутится…', go: 'Крутить', off: true }); drawSlots();
  }
  function step(now) {
    const e = (now - t0) * speed;
    if (mode === 'close' && e > D.close) set('wind', now);
    else if (mode === 'wind' && e > D.wind) {
      const want = -Math.PI / 2 - chambers().indexOf(pick) * SIX;  // the picked chamber ends under the hammer
      from = ang; to = want + (Math.ceil((from - want) / TAU) + (calm ? 1 : 4)) * TAU;
      lastTick = Math.floor(ang / (SIX / 2)); set('spin', now); roll = play('roll', .32);
    }
    else if (mode === 'spin') {
      const u = clamp(e / D.spin, 0, 1);
      ang = u < .06 ? from - .1 * Math.sin(u / .06 * Math.PI / 2)   // a short wind-up against the turn
        : from - .1 + (to - from + .1) * (1 - Math.pow(1 - (u - .06) / .94, 3.4));
      const tick = Math.floor(ang / (SIX / 2));
      if (tick !== lastTick) { lastTick = tick; play('tick', .9, .9 + Math.random() * .15); }
      if (u >= 1) { ang = to % TAU; if (roll) roll.stop(); set('lock', now); $('lead').textContent = 'Ой.'; }
    }
    else if (mode === 'lock' && e > D.lock) { play('huh', .7); set('pop', now); }
    else if (mode === 'pop' && e > D.pop) set('aim', now);
    else if (mode === 'aim' && e > D.aim) { play('bang', .75); save.won++; store(); set('bang', now); }
    else if (mode === 'bang' && e > D.bang) set('after', now);
    else if (mode === 'after' && e > D.after) { play('prize', .5); openPrize(pick, now); }
  }

  function draw(now) {
    const e = (now - t0) * speed, table = scared => { cylinder(ang); seats(ang, now, scared); };
    const iris = (r, x = CX, y = CY - SEAT) => (px, py) => (px - x) ** 2 + (py - y) ** 2 <= r * r;
    background(now); ring(now, mode === 'spin' ? 70 : mode === 'bang' ? 50 : 320);

    if (mode === 'intro') host(now);
    else if (mode === 'close') {
      const u = clamp(e / D.close, 0, 1); table();
      const c = closing.mode === 'intro' ? iris(125 * (1 - u), CX, CY + 10) : iris(140 * (1 - u));
      hammer(-4); burst(now, false, c);
      if (closing.mode === 'intro') portrait('host', 'happy', { k: 1.1, y: CY + 20, clip: c });
      else if (closing.cat) portrait(closing.cat, 'dead', { clip: c, hatRot: .2, hatX: 4 });
    }
    else if (mode === 'table' || mode === 'wind' || mode === 'spin') {
      table(); hammer(mode === 'spin' && Math.abs(ang / (SIX / 2)) % 1 < .25 ? -6 : -4);
    }
    else if (mode === 'lock') { table(true); hammer(-4 - Math.min(5, Math.floor(e / 60))); }
    else if (mode === 'pop') {
      const u = clamp(e / D.pop, 0, 1);
      table(true); hammer(-9); burst(now, true, iris(150 * u));
      portrait(pick, 'scared', { s: .33 + .67 * outBack(u), y: CY - SEAT + (SEAT + 16) * u });
    }
    else if (mode === 'aim') {
      burst(now, true); portrait(pick, 'scared', { x: CX + (calm ? 0 : Math.floor(e / 45) & 1), lookY: -4 }); hammer(-9);
    }
    else if (mode === 'bang') {
      burst(now, true); portrait(pick, 'dead'); hammer(5);
      S.blit(boom(), CX, CY, { scale: calm ? 1 : e < 60 ? .7 : e < 130 ? 1.08 : 1 });
    }
    else if (mode === 'after' || mode === 'prize') {
      const u = clamp(e / 700, 0, 1), g = clamp((e - 200) / 900, 0, 1);
      burst(now, false);
      portrait(mode === 'after' ? pick : shown, 'dead', { hatX: 4 * u, hatY: -46 * Math.sin(u * Math.PI), hatRot: .2 - (calm ? 0 : (1 - u) * TAU) });
      if (g > 0) S.blit(once('ghost', ghost), CX + 52 * g, CY + 4 - 46 * g + (calm ? 0 : Math.round(Math.sin(now / 420) * 3)), { dither: g < .5 });
    }
    else if (mode === 'finale') {
      burst(now, false);
      ['circus', 'kinder', 'math', 'kiss'].forEach((n, i) => {         // tall hats in the top row
        const hop = calm ? 0 : Math.max(0, Math.sin(now / 190 + i * 1.6)) * 5;
        portrait(n, 'happy', { k: .62, x: CX + (i % 2 ? 33 : -33), y: CY + (i < 2 ? -18 : 40) - Math.round(hop) });
      });
      flakes(now);
    }
    const amp = mode === 'bang' && !calm ? (e < 140 ? 4 : e < 300 ? 2 : 0) * scale / dpr : 0, j = () => (Math.random() * 2 - 1) * amp;
    cv.style.transform = amp ? `translate(${j()}px,${j()}px)` : '';
    ctx.putImageData(img, 0, 0);
  }

  function host(now) {
    const pet = now < petUntil, m = pet ? 'happy' : Math.floor(now / 130) % 28 === 0 ? 'blink' : 'open';
    const eyes = m === 'open' && mouse;
    portrait('host', m, {
      k: 1.1, y: CY + 20 + (calm ? 0 : Math.floor(now / 480) & 1),
      look: eyes ? clamp(Math.round((mouse[0] - CX) / 30), -3, 3) : 0,
      lookY: eyes ? clamp(Math.round((mouse[1] - CY) / 40), -2, 2) : 0,
      hatRot: pet && !calm ? Math.sin(now / 60) * .12 : 0,
    });
  }
  function flakes(now) {
    if (calm) return;
    const cols = [P.red, P.mustard, P.mint, P.sky, P.cream, P.pink];
    if (!confetti.length) confetti = Array.from({ length: 70 }, (_, i) => ({ x: Math.random(), y: Math.random(), v: .05 + Math.random() * .07, c: cols[i % 6], p: Math.random() * 9 }));
    for (const f of confetti) S.rect(f.x * W + Math.sin(now / 500 + f.p) * 4, ((f.y + now / 1000 * f.v) % 1) * H, 2, Math.sin(now / 160 + f.p) > 0 ? 3 : 1, f.c);
  }

  /* ------- words on the page ------- */
  function panel({ lead, text = '', prize = null, go, off = false }) {
    const p = PRIZES[prize];
    $('lead').textContent = lead; $('text').textContent = text; $('text').hidden = !text;
    $('prize').hidden = !p; $('panel').classList.toggle('done', !!p); $('link').hidden = !(p && p.link);
    if (p) { $('prizeName').textContent = p.name; icon(prize).canvas($('prizeIcon')); }
    if (p && p.link) { $('link').href = p.link; $('link').textContent = p.linkText; }
    $('go').textContent = go; $('go').disabled = off;
  }
  function idle() {
    const n = 4 - save.won;
    if (mode === 'intro') panel({ lead: 'Привет, Дария.', text: 'В барабане четыре котика, у каждого спрятан приз.', go: 'Крутить' });
    else if (mode === 'finale') panel({ lead: 'Все живы!', text: 'Котики просто жмурились. А призы настоящие.', go: 'Сыграть ещё раз' });
    else panel({ lead: `В барабане ещё ${n} ${n === 1 ? 'котик' : 'котика'}.`, go: 'Крутить' });
    drawSlots();
  }
  function openPrize(n, now = performance.now()) {
    shown = n; set('prize', now - 60000 / speed);                  // far past the fall: everything has settled
    panel({ lead: `Жмур ${save.order.indexOf(n) + 1} из 4 завещал тебе:`, prize: n, text: PRIZES[n].text, go: save.won === 4 ? 'А что с котиками?' : 'Крутить дальше' });
    drawSlots();
  }
  for (let i = 0; i < 4; i++) {
    const li = document.createElement('li'), b = document.createElement('button');
    b.type = 'button'; b.onclick = () => { if (still()) openPrize(save.order[i]); };
    li.append(b); $('slots').append(li);
  }
  function drawSlots() {
    document.querySelectorAll('#slots button').forEach((b, i) => {
      const n = save.order[i], open = i < save.won;
      if (b.dataset.face !== (open ? n : '?')) { b.dataset.face = open ? n : '?'; b.replaceChildren(open ? icon(n).canvas() : '?'); }
      b.disabled = !open || !still(); b.setAttribute('aria-label', open ? PRIZES[n].name : 'Приз ещё не открыт');
      if (mode === 'prize' && shown === n) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
    });
  }
  $('go').onclick = () => {
    if (!still()) return;
    if (save.won < 4) return spin();
    if (mode === 'finale') { save = fresh(); store(); ang = -Math.PI / 2; set('intro'); }
    else { wake(); play('final', .55); set('finale'); }
    shown = null; idle();
  };
  $('stage').onclick = () => {
    if (mode === 'intro') { wake().then(() => play('huh', .5, 1.25)); petUntil = performance.now() + 900; }
    else if (mode === 'table') spin();
  };
  addEventListener('pointermove', ev => { mouse = [ev.clientX * dpr / scale, ev.clientY * dpr / scale]; });

  /* ------- start ------- */
  word('КАЗИНО', P.mustard, P.red, 3).canvas($('sign'));
  {
    const f = new Px(34, 42), c = catS('host', .33, 'open'), h = hatS('host', .33);
    f.blit(c, 17, 28); f.blit(h, 17, 28 - c.h / 2 + c.top - h.by + h.h / 2); $('favicon').href = f.canvas().toDataURL();
  }
  idle();
  const frame = now => { if (dirty) { dirty = false; layout(); } step(now); draw(now); requestAnimationFrame(frame); };
  document.fonts.ready.then(() => { dirty = true; });
  requestAnimationFrame(frame);

  /* for tests/play.py */
  window.KAZINO = {
    makeOrder, LAST, NAMES,
    get mode() { return mode; },
    get won() { return save.order.slice(0, save.won); },
    get top() { return chambers().find((n, i) => Math.abs(Math.sin((ang + i * SIX + Math.PI / 2) / 2)) < .01); },
    set speed(v) { speed = v; },
  };
})();
