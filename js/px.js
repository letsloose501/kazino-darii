/* Tiny pixel rasteriser: no anti-aliasing anywhere, every sprite is drawn in code. */
(() => {
  const hex = h => {
    const n = parseInt(h.slice(1), 16);
    return (0xff000000 | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)) >>> 0;
  };
  const PAL = Object.fromEntries(Object.entries({
    ink: '#170d1f', night: '#2a1030', plum: '#3f1640', wine: '#5e1a41', crimson: '#8c1f41',
    red: '#dd3340', orange: '#ee7f35', mustard: '#f6c344', cream: '#fff0cf', white: '#ffffff',
    feltD: '#0d3f3d', felt: '#14604f', feltL: '#1f7d5f', mint: '#7bd6a0',
    st0: '#262a42', st1: '#444c6b', st2: '#6c7896', st3: '#9aa8c0', st4: '#d3dde8',
    brass: '#b87a2e', pink: '#f48aa2', sky: '#4fb0dd', blue: '#2f5aa8', choco: '#5a2d22', chocoL: '#8a4a30',
    dead0: '#8d8a9c', dead1: '#b9b6c4', ghost: '#cfeaf2',
  }).map(([k, v]) => [k, hex(v)]));

  const mix = (a, b, t) => {
    const f = s => Math.round(((a >>> s) & 255) * (1 - t) + ((b >>> s) & 255) * t) << s;
    return (0xff000000 | f(0) | f(8) | f(16)) >>> 0;
  };

  class Px {
    constructor(w, h) { this.w = w | 0; this.h = h | 0; this.d = new Uint32Array(this.w * this.h); this.only = false; }
    set(x, y, c) {
      x |= 0; y |= 0;
      if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
      const i = y * this.w + x;
      if (this.only && !this.d[i]) return;
      this.d[i] = c;
    }
    get(x, y) { return x < 0 || y < 0 || x >= this.w || y >= this.h ? 0 : this.d[(y | 0) * this.w + (x | 0)]; }
    rect(x, y, w, h, c) {
      x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c);
    }
    ell(cx, cy, rx, ry, c) {
      for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
        const a = (x + .5 - cx) / rx, b = (y + .5 - cy) / ry;
        if (a * a + b * b <= 1) this.set(x, y, c);
      }
    }
    poly(p, c) {
      const ys = p.map(q => q[1]);
      for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++) {
        const hit = [];
        for (let i = 0; i < p.length; i++) {
          const a = p[i], b = p[(i + 1) % p.length], v = y + .5;
          if ((a[1] <= v) !== (b[1] <= v)) hit.push(a[0] + (v - a[1]) * (b[0] - a[0]) / (b[1] - a[1]));
        }
        hit.sort((m, n) => m - n);
        for (let i = 0; i + 1 < hit.length; i += 2)
          for (let x = Math.round(hit[i]); x < Math.round(hit[i + 1]); x++) this.set(x, y, c);
      }
    }
    line(x0, y0, x1, y1, c, t = 1) {
      const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1), o = (t - 1) / 2;
      for (let i = 0; i <= n; i++) {
        const x = Math.round(x0 + (x1 - x0) * i / n - o), y = Math.round(y0 + (y1 - y0) * i / n - o);
        for (let j = 0; j < t; j++) for (let k = 0; k < t; k++) this.set(x + k, y + j, c);
      }
    }
    map(rows, x, y, c, s = 1) {
      rows.forEach((r, j) => [...r].forEach((ch, i) => {
        const col = typeof c === 'object' ? c[ch] : ch === '#' ? c : 0;
        if (col) this.rect(x + i * s, y + j * s, s, s, col);
      }));
    }
    outline(c) {
      const src = this.d.slice(), w = this.w;
      for (let y = 0; y < this.h; y++) for (let x = 0; x < w; x++) {
        const i = y * w + x;
        if (src[i]) continue;
        if ((x && src[i - 1]) || (x < w - 1 && src[i + 1]) || (y && src[i - w]) || (y < this.h - 1 && src[i + w])) this.d[i] = c;
      }
      return this;
    }
    recolour(fn) { for (let i = 0; i < this.d.length; i++) if (this.d[i]) this.d[i] = fn(this.d[i]); return this; }
    /* Draw src centred at (cx, cy). scale is nearest-neighbour; rot in quarter turns is not needed, lean is. */
    blit(src, cx, cy, o = {}) {
      const { scale = 1, rot = 0, tint = 0, dither = false, clip = null } = o;
      const w = src.w * scale, h = src.h * scale;
      const cos = Math.cos(rot), sin = Math.sin(rot);
      const R = rot ? Math.hypot(w, h) / 2 : 0, hw = rot ? R : w / 2, hh = rot ? R : h / 2;
      const X0 = Math.round(cx - hw), Y0 = Math.round(cy - hh);
      for (let y = 0; y < Math.round(hh * 2); y++) for (let x = 0; x < Math.round(hw * 2); x++) {
        let u = (x + .5 - hw) / scale, v = (y + .5 - hh) / scale;
        if (rot) [u, v] = [u * cos + v * sin, v * cos - u * sin];
        const c = src.get(Math.floor(u + src.w / 2), Math.floor(v + src.h / 2));
        if (!c) continue;
        const px = X0 + x, py = Y0 + y;
        if (dither && (px + py) & 1) continue;
        if (clip && !clip(px, py)) continue;
        this.set(px, py, tint || c);
      }
    }
    canvas(cv = document.createElement('canvas')) {
      cv.width = this.w; cv.height = this.h;
      cv.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(this.d.buffer), this.w, this.h), 0, 0);
      return cv;
    }
  }
  window.PX = { Px, PAL, hex, mix };
})();
