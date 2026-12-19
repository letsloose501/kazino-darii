/* Cats, hats, prize icons, lettering. Big and small heads come from one function, k is the size. */
(() => {
  const { Px, PAL: P, mix } = PX;

  const BREEDS = {
    host:   { fur: '#fff0cf', dark: '#dcbd9a', light: '#ffffff', eye: '#4fb0dd', ear: '#f48aa2', hat: 'clown' },
    kinder: { fur: '#f0913a', dark: '#c45c28', light: '#ffd79a', eye: '#8ed05a', ear: '#ffb7a0', hat: 'chef' },
    kiss:   { fur: '#f2d9ba', dark: '#c9a184', light: '#fff3df', eye: '#5cc3ee', ear: '#6a4548', hat: 'beret' },
    math:   { fur: '#8698bd', dark: '#5f6f97', light: '#b9c6de', eye: '#ffb13d', ear: '#e0a0b4', hat: 'grad' },
    circus: { fur: '#5d4f80', dark: '#40345e', light: '#7f6fa6', eye: '#f6e04a', ear: '#e58aa6', hat: 'top' },
  };
  for (const b of Object.values(BREEDS)) for (const k of ['fur', 'dark', 'light', 'eye', 'ear']) b[k] = PX.hex(b[k]);

  const even = n => Math.ceil(n / 2) * 2;

  /* mood: open | scared | blink | happy | dead.  look: pupil shift -2..2 */
  function cat(name, k, mood = 'open', look = 0, lookY = 0) {
    const b = { ...BREEDS[name] }, small = k < .6, dead = mood === 'dead';
    if (dead) for (const c of ['fur', 'dark', 'light', 'ear']) b[c] = mix(b[c], c === 'dark' ? P.dead0 : P.dead1, .62);
    const s = new Px(even(112 * k), even(104 * k)), cx = s.w / 2, cy = Math.round(58 * k);
    const X = v => cx + v * k, Y = v => cy + v * k;
    const pt = a => a.map(([x, y]) => [X(x), Y(y)]);
    const both = fn => { fn(-1); fn(1); };

    if (name === 'host') both(d => { // clown tufts
      const c = dead ? P.dead1 : P.red;
      s.ell(X(d * 42), Y(-8), 10 * k, 10 * k, c); s.ell(X(d * 46), Y(5), 8.5 * k, 8.5 * k, c); s.ell(X(d * 37), Y(-18), 8 * k, 8 * k, c);
    });
    both(d => {
      const e = pt([[d * 38, -6], [d * 37, -46], [d * 33, -47], [d * 10, -26]]);
      s.poly(d < 0 ? e : e.reverse(), name === 'kiss' ? b.ear : b.fur);
      const n = pt([[d * 32, -14], [d * 32.5, -37], [d * 18, -25]]);
      s.poly(d < 0 ? n : n.reverse(), name === 'kiss' ? mix(b.ear, P.pink, .45) : b.ear);
    });
    s.ell(cx, Y(0), 40 * k, 31 * k, b.dark);
    both(d => s.ell(X(d * 21), Y(13), 21 * k, 17 * k, b.dark));
    s.ell(cx, Y(-2), 39 * k, 30 * k, b.fur);
    both(d => s.ell(X(d * 21), Y(10), 20 * k, 17 * k, b.fur));
    s.only = true;
    s.ell(X(-17), Y(-21), 11 * k, 4 * k, b.light);

    const T = Math.max(1, Math.round(3 * k));
    if (name === 'kinder') {
      for (const [x, l] of [[-9, 11], [0, 15], [9, 11]]) s.line(X(x), Y(-30), X(x), Y(-30 + l), b.dark, T);
      both(d => { s.line(X(d * 41), Y(-3), X(d * 31), Y(0), b.dark, T); s.line(X(d * 42), Y(8), X(d * 33), Y(9), b.dark, T); });
    }
    if (name === 'kiss') { s.ell(cx, Y(11), 19 * k, 17 * k, mix(b.ear, b.fur, .25)); both(d => s.ell(X(d * 17), Y(-1), 11 * k, 10 * k, mix(b.ear, b.fur, .25))); }
    if (name === 'circus') { s.poly(pt([[-5, 12], [0, -30], [5, 12]]), P.cream); }
    if (name === 'host') { s.ell(X(17), Y(-3), 14 * k, 14 * k, dead ? P.dead0 : P.mint); }

    const muz = name === 'kiss' ? mix(b.ear, b.light, .35) : name === 'kinder' ? b.light : dead ? b.light : P.cream;
    const muzzle = name === 'host' ? P.white : muz;
    both(d => s.ell(X(d * 8), Y(15), (small ? 9.5 : 11) * k, (small ? 7.5 : 8.5) * k, muzzle));
    s.ell(cx, Y(20), 8 * k, 7 * k, muzzle);
    if (!small && !dead) both(d => s.ell(X(d * 30), Y(12), 6 * k, 3.5 * k, mix(b.fur, P.pink, .6)));

    // eyes
    const ink = P.ink;
    both(d => {
      const ex = X(d * 17), ey = Y(-2);
      if (small) {
        const x = d < 0 ? Math.round(ex) - 2 : Math.round(ex) - 1, y = Math.round(ey) - 2;
        if (dead) { for (const [i, j] of [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]]) s.set(x + i, y + j + 1, ink); }
        else if (mood === 'blink') s.rect(x, y + 2, 3, 1, ink);
        else if (mood === 'happy') { s.set(x, y + 2, ink); s.set(x + 1, y + 1, ink); s.set(x + 2, y + 2, ink); }
        else { s.rect(x, y, 3, 4, mood === 'scared' ? P.white : b.eye); s.rect(x + 1, y + (mood === 'scared' ? 1 : 0), mood === 'scared' ? 1 : 2, mood === 'scared' ? 2 : 4, ink); if (mood !== 'scared') s.set(x + 1, y, P.white); }
        return;
      }
      const t = Math.max(2, Math.round(3 * k));
      if (dead) { s.line(ex - 7 * k, ey - 7 * k, ex + 7 * k, ey + 7 * k, ink, t); s.line(ex + 7 * k, ey - 7 * k, ex - 7 * k, ey + 7 * k, ink, t); return; }
      if (mood === 'blink') { s.line(ex - 8 * k, ey + 1, ex + 8 * k, ey + 1, ink, t); return; }
      if (mood === 'happy') { s.line(ex - 8 * k, ey + 3 * k, ex, ey - 5 * k, ink, t); s.line(ex, ey - 5 * k, ex + 8 * k, ey + 3 * k, ink, t); return; }
      const sc = mood === 'scared';
      s.ell(ex, ey, (sc ? 11 : 10.5) * k, (sc ? 12 : 11) * k, ink);
      s.ell(ex, ey, (sc ? 9 : 8.5) * k, (sc ? 10 : 9) * k, sc ? P.white : b.eye);
      const px = ex + look * k, py = ey + lookY * k;
      if (sc) s.ell(px, py, 2.6 * k, 2.6 * k, ink);
      else { s.ell(px, py, 4.5 * k, 7.5 * k, ink); s.rect(px - 4 * k, py - 6 * k, 3 * k, 4 * k, P.white); }
    });

    // nose, mouth
    const ny = Y(8);
    if (name === 'host') { const r = Math.max(2, 6.5 * k); s.ell(cx, ny + 1, r, r, dead ? P.crimson : P.red); s.rect(cx - r * .55, ny + 1 - r * .6, Math.max(1, 2 * k), Math.max(1, 2 * k), P.cream); }
    else if (small) { s.rect(cx - 1, Math.round(ny), 2, 1, P.pink); }
    else s.poly([[cx - 5 * k, ny - 2 * k], [cx + 5 * k, ny - 2 * k], [cx + 1, ny + 3.5 * k], [cx - 1, ny + 3.5 * k]], dead ? P.dead0 : P.pink);
    if (small) {
      const my = Math.round(ny) + 2;
      if (mood === 'scared') s.rect(cx - 1, my, 2, 2, ink);
      else { s.set(cx - 2, my, ink); s.set(cx + 1, my, ink); s.rect(cx - 1, my + 1, 2, 1, ink); if (dead) s.rect(cx, my + 1, 2, 2, P.red); }
    } else {
      const my = ny + 6 * k, t = Math.max(1, Math.round(2 * k));
      if (mood === 'scared') { s.ell(cx, my + 5 * k, 5 * k, 5.5 * k, ink); s.ell(cx, my + 7 * k, 3 * k, 2.4 * k, P.red); }
      else {
        both(d => { s.line(cx - (d < 0 ? 1 : 0), my - 2 * k, cx - (d < 0 ? 1 : 0) + d * 1, my + 3 * k, ink, 1); s.line(X(d * 1), my + 3 * k, X(d * 6), my + 5 * k, ink, t); s.line(X(d * 6), my + 5 * k, X(d * 11), my + 1 * k, ink, t); });
        if (dead) { s.rect(cx + 1 * k, my + 4 * k, 8 * k, 10 * k, P.red); s.rect(cx + 5 * k, my + 4 * k, 1, 6 * k, P.crimson); }
      }
    }
    s.only = false;
    s.outline(P.ink);
    if (!small) both(d => { // whiskers live outside the head
      const c = dead ? P.dead1 : P.cream;
      s.line(X(d * 27), Y(15), X(d * 52), Y(dead ? 20 : 12), c); s.line(X(d * 27), Y(19), X(d * 51), Y(dead ? 28 : 21), c);
    });
    s.ax = cx; s.ay = cy; s.top = cy - 27 * k;
    return s;
  }

  /* Hats: anchor is the bottom centre, 8k above the canvas edge. */
  function hat(kind, k) {
    const s = new Px(even(96 * k), even(80 * k)), cx = s.w / 2, by = s.h - Math.round(8 * k);
    const X = v => cx + v * k, Y = v => by + v * k, pt = a => a.map(([x, y]) => [X(x), Y(y)]);
    if (kind === 'clown') {
      s.poly(pt([[-19, 0], [2, -54], [6, -54], [19, 0]]), P.sky);
      s.only = true;
      for (const [x, y] of [[-8, -8], [9, -14], [-2, -25], [6, -36]]) s.ell(X(x), Y(y), 4.2 * k, 4.2 * k, P.mustard);
      s.poly(pt([[12, 0], [5, -54], [8, -54], [22, 0]]), P.blue);
      s.only = false;
      s.ell(X(4), Y(-56), 8 * k, 8 * k, P.red); s.rect(X(0), Y(-61), 3 * k, 3 * k, P.pink);
      for (let i = -2; i <= 2; i++) s.ell(X(i * 10), Y(0), 6.5 * k, 5.5 * k, i % 2 ? P.red : P.cream);
    } else if (kind === 'chef') {
      s.ell(X(-15), Y(-27), 14 * k, 13 * k, P.cream); s.ell(X(15), Y(-27), 14 * k, 13 * k, P.cream);
      s.ell(X(0), Y(-34), 17 * k, 15 * k, P.white); s.ell(X(-13), Y(-29), 11 * k, 10 * k, P.white);
      s.rect(X(-18), Y(-17), 36 * k, 18 * k, P.white); s.rect(X(8), Y(-17), 10 * k, 18 * k, P.cream);
      s.rect(X(-18), Y(-17), 36 * k, Math.max(1, 2 * k), P.st3);
      if (k > .6) for (const x of [-7, 4]) s.rect(X(x), Y(-30), 2 * k, 13 * k, P.st4);
    } else if (kind === 'beret') {
      s.line(X(6), Y(-24), X(9), Y(-31), P.crimson, Math.max(1, Math.round(4 * k)));
      s.ell(X(3), Y(-12), 32 * k, 13 * k, P.crimson); s.ell(X(1), Y(-14), 30 * k, 11 * k, P.red);
      s.ell(X(-10), Y(-19), 9 * k, 3 * k, P.pink);
      s.rect(X(-19), Y(-4), 38 * k, 5 * k, P.wine);
    } else if (kind === 'grad') {
      s.poly(pt([[-18, -14], [18, -14], [17, 2], [-17, 2]]), P.night); s.rect(X(-18), Y(-2), 36 * k, 4 * k, P.wine);
      s.poly(pt([[-38, -17], [0, -34], [38, -17], [0, -1]]), P.plum);
      s.poly(pt([[-34, -18], [0, -33], [34, -18], [0, -4]]), P.wine);
      const t = Math.max(1, Math.round(2.4 * k));
      s.line(X(0), Y(-18), X(27), Y(-15), P.mustard, t); s.line(X(27), Y(-15), X(28), Y(2), P.mustard, t);
      s.rect(X(25), Y(0), 7 * k, 8 * k, P.mustard);
    } else if (kind === 'top') {
      s.ell(X(0), Y(-2), 33 * k, 6.5 * k, P.crimson);
      s.poly(pt([[-18, 0], [-22, -44], [22, -44], [18, 0]]), P.red);
      s.poly(pt([[8, 0], [10, -44], [22, -44], [18, 0]]), P.crimson);
      s.rect(X(-15), Y(-38), 4 * k, 20 * k, P.pink);
      s.ell(X(0), Y(-44), 22 * k, 4.5 * k, P.crimson);
      s.rect(X(-19.5), Y(-15), 39 * k, 10 * k, P.mustard);
      s.ell(X(0), Y(-2), 33 * k, 3 * k, P.red); s.rect(X(-19), Y(-12), 38 * k, 8 * k, P.mustard);
    }
    s.outline(P.ink); s.by = by;
    return s;
  }

  function ghost() {
    const s = new Px(44, 52), g = P.ghost, cx = 22;
    s.poly([[6, 22], [6, 6], [16, 13]], g); s.poly([[38, 22], [28, 13], [38, 6]], g);
    s.ell(cx, 24, 17, 14, g); s.rect(5, 24, 34, 18, g);
    for (let i = 0; i < 4; i++) s.ell(9.2 + i * 8.6, 42, 4.4, 5, g);
    for (const d of [-1, 1]) { s.ell(cx + d * 7, 23, 2.6, 4, P.ink); s.rect(cx + d * 7 - 2, 20, 2, 2, P.white); }
    s.rect(cx - 2, 28, 4, 2, P.pink); s.line(cx - 4, 32, cx, 33, P.ink); s.line(cx, 33, cx + 3, 32, P.ink);
    s.outline(P.sky);
    for (let a = 0; a < 64; a++) { const t = a / 64 * Math.PI * 2; s.rect(cx + Math.cos(t) * 11 - 1, 4 + Math.sin(t) * 2.6 - 1, 2, 2, P.mustard); }
    return s;
  }

  const ICONS = {
    kinder(s) {
      s.poly([[3, 21], [21, 6], [29, 14], [11, 29]], P.choco);
      s.poly([[3, 19], [20, 4], [28, 12], [10, 26]], P.chocoL);
      s.line(12, 12, 19, 19, P.choco, 2); s.line(8, 18, 15, 11, P.brass); s.line(17, 9, 21, 6, P.brass);
      s.poly([[0, 17], [8, 10], [17, 21], [9, 30]], P.cream); s.poly([[2, 20], [5, 17], [13, 26], [9, 29]], P.red);
      s.ell(26.5, 7.5, 4.5, 4.5, 0); s.ell(23.5, 8.5, 2.2, 2.2, P.cream); s.set(23, 8, P.brass);
    },
    kiss(s) {
      s.ell(11, 13, 7, 5, P.red); s.ell(21, 13, 7, 5, P.red); s.poly([[2, 15], [30, 15], [22, 25], [10, 25]], P.crimson);
      s.ell(16, 19, 11, 6, P.crimson); s.line(5, 15, 12, 16, P.ink); s.line(12, 16, 16, 15, P.ink); s.line(16, 15, 20, 16, P.ink); s.line(20, 16, 27, 15, P.ink); s.rect(8, 10, 5, 2, P.pink); s.rect(12, 21, 8, 1, P.pink);
    },
    math(s) {
      s.rect(4, 3, 24, 26, P.cream); s.rect(4, 3, 4, 26, P.sky);
      for (let i = 0; i < 6; i++) s.rect(5, 5 + i * 4, 2, 2, P.ink);
      for (let y = 7; y < 28; y += 5) s.rect(9, y, 18, 1, P.ghost);
      s.rect(10, 22, 16, 1, P.st1); s.rect(17, 6, 1, 20, P.st1);
      for (let x = -7; x <= 7; x++) s.rect(17 + x, Math.round(22 - 14 + x * x * .3), 2, 2, P.red);
    },
    circus(s) {
      s.rect(15, 1, 2, 8, P.st3); s.poly([[17, 1], [25, 3.5], [17, 6]], P.mustard);
      s.poly([[16, 7], [30, 18], [2, 18]], P.red);
      for (const [a, b] of [[8, 13], [19, 24]]) s.poly([[16, 7], [b, 18], [a, 18]], P.cream);
      for (let i = 0; i < 7; i++) s.ell(4 + i * 4, 18.5, 2.4, 2.5, i % 2 ? P.cream : P.red);
      s.rect(4, 20, 24, 10, P.red); for (const x of [8, 20]) s.rect(x, 20, 4, 10, P.cream);
      s.poly([[16, 19], [20, 30], [12, 30]], P.ink);
    },
  };
  const speaker = on => {
    const s = new Px(17, 17), c = on ? P.cream : P.dead0;
    s.rect(1, 6, 3, 5, c); s.poly([[4, 6], [9, 1], [9, 16], [4, 11]], c);
    if (on) { s.rect(11, 6, 1, 5, c); s.rect(13, 4, 1, 9, c); s.rect(15, 2, 1, 13, c); } else { s.line(11, 6, 15, 10, P.red); s.line(15, 6, 11, 10, P.red); }
    return s;
  };
  function icon(name) {
    const s = new Px(34, 34), t = new Px(32, 32); ICONS[name](t);
    s.blit(t, 17, 17); return s.outline(P.ink);
  }

  /* Fat slab letters, 14 rows. */
  const GLYPH = {
    'К': ['####..####','####..####','.##...##..','.##..##...','.##.##....','.####.....','.####.....','.#####....','.##.##....','.##..##...','.##...##..','.##...##..','####..####','####..####'],
    'А': ['...####...','...####...','...#..#...','..##..##..','..##..##..','..##..##..','..##..##..','.########.','.########.','.##....##.','.##....##.','.##....##.','####..####','####..####'],
    'З': ['.#######..','.########.','##....###.','##.....##.','.......##.','......###.','...#####..','...#####..','......###.','.......##.','##.....##.','##....###.','.########.','.#######..'],
    'И': ['####..####','####..####','.##....##.','.##...###.','.##..####.','.##..####.','.##.##.##.','.##.##.##.','.####..##.','.####..##.','.###...##.','.##....##.','####..####','####..####'],
    'Н': ['####..####','####..####','.##....##.','.##....##.','.##....##.','.##....##.','.########.','.########.','.##....##.','.##....##.','.##....##.','.##....##.','####..####','####..####'],
    'О': ['..######..','.########.','###....###','##......##','##......##','##......##','##......##','##......##','##......##','##......##','##......##','###....###','.########.','..######..'],
    'Б': ['#########.','#########.','.##....##.','.##.......','.##.......','.##.......','.#######..','.########.','.##....##.','.##.....##','.##.....##','.##....###','#########.','########..'],
    'Х': ['####..####','####..####','.##....##.','..##..##..','..##..##..','...####...','...####...','...####...','...####...','..##..##..','..##..##..','.##....##.','####..####','####..####'],
    '!': ['.####.','.####.','.####.','.####.','.####.','..##..','..##..','..##..','..##..','......','......','.####.','.####.','.####.'],
  };
  function word(txt, face, side, depth = 3) {
    const gs = [...txt].map(c => GLYPH[c]), w = gs.reduce((a, g) => a + g[0].length + 2, -2);
    const s = new Px(w + 4, 14 + depth + 4);
    for (let d = depth; d >= 0; d--) { let x = 2; for (const g of gs) { s.map(g, x, 2 + d, d ? side : face); x += g[0].length + 2; } }
    return s.outline(P.ink);
  }

  window.SPR = { BREEDS, cat, hat, ghost, icon, speaker, word };
})();
