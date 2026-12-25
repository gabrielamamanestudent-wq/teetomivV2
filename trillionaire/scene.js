/* Pixel art world. A bull (rising) or bear (falling) rides the balloon. It floats higher as the score grows: 0 is the street, 700 is the moon.
   Everything is painted on a small canvas and scaled up with hard edges. */
(function (root) {
  const K = 1.5, GROUND = 24, MARKS = [[175, '$1K'], [350, '$1M'], [525, '$1B'], [700, '$1T']];
  const SKY = [[0, '#ffc48f'], [90, '#ff9f86'], [210, '#d9708d'], [360, '#8b4f96'], [540, '#43346f'], [780, '#1b1a42'], [1000, '#0c0d26'], [1500, '#070716']]
    .map(([y, c]) => [y, [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16))]);
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(n => (n + .5) / 16);
  const BULL = ['W................W', 'WW..............WW', 'SWW.KKKKKKKKKK.WWS', '.SWWKGGGGGGGGKWWS.', '..SKGGGGGGGGGGKS..', 'KKKggggggggggggKKK', 'KBKBBBBBBBBBBBBKBK', '.KKBBBBBBBBBBBBKK.',
    '..KBBKWBBBBKWBBK..', '..KBBKKBBBBKKBBK..', '..KBBNNNNNNNNBBK..', '...KNNKNNNNKNNK...', '...KNNNYYYYNNNK...', '....KKKYKKYKKK....'];
  const BEAR = ['...KKK......KKK...', '..KDDDK....KDDDK..', '..KDMDKKKKKKDMDK..', '..KDDRRRRRRRRDDK..', '..KRRRRRRRRRRRRK..', '.KrrrrrrrrrrrrrrK.', '..KDDDDDDDDDDDDK..', '..KDDKWDDDDKWDDK..',
    '..KDDKKDDDDKKDDK..', '..KDDDMMMMMMDDDK..', '..KDDDMMKKMMDDDK..', '..KDDDMKMMKMDDDK..', '...KDDMMMMMMDDK...', '....KKKKKKKKKK....'];
  const INK = { K: '#2a1830', B: '#a8623a', N: '#efc09a', Y: '#ffcf4d', S: '#d8c8a8', G: '#1f8a55', g: '#58cf8c', D: '#66749a', M: '#d3d9ea', R: '#b3352f', r: '#f0766a', W: '#ffffff' };
  const rnd = seed => TR.rng('scene-' + seed);
  const low = document.createElement('canvas'), c = low.getContext('2d');
  let img = null;

  const box = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  function sprite(rows, x, y) { rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (INK[r[i]]) box(x + i, y + j, 1, 1, INK[r[i]]); }); }

  function sky(w, h, cam) {
    if (!img || img.width !== w || img.height !== h) img = c.createImageData(w, h);
    const px = new Uint32Array(img.data.buffer), pack = a => 255 << 24 | a[2] << 16 | a[1] << 8 | a[0], STEPS = 5;
    for (let y = 0; y < h; y++) {
      const a = Math.max(0, h - y + cam - GROUND); let i = 0; while (i < SKY.length - 2 && a >= SKY[i + 1][0]) i++;
      const [y0, c0] = SKY[i], [y1, c1] = SKY[i + 1], f = Math.min(1, (a - y0) / (y1 - y0)) * STEPS, lo = Math.floor(f);
      const at = s => pack(c0.map((v, k) => Math.round(v + (c1[k] - v) * Math.min(1, s / STEPS)))), A = at(lo), B = at(lo + 1), row = (y & 3) * 4;
      for (let x = 0; x < w; x++) px[y * w + x] = f - lo > BAYER[row + (x & 3)] ? B : A;
    }
    c.putImageData(img, 0, 0);
  }
  function city(w, base, seed, min, max, wall, edge, lit, dim) {
    const r = rnd(seed); let x = -6;
    while (x < w) {
      const bw = 22 + Math.floor(r() * 5) * 4, bh = min + Math.floor(r() * (max - min)), top = base - bh, roof = r();
      if (roof > .6) box(x + bw / 2 - 5, top - 7, 10, 7, wall); if (roof > .8) box(x + bw / 2 - 1, top - 17, 2, 11, wall);
      box(x, top, bw, bh, wall); box(x, top, bw, 2, edge); box(x, top, 2, bh, edge);
      for (let j = top + 6; j < base - 6; j += 7) for (let i = x + 5; i < x + bw - 4; i += 5) box(i, j, 2, 3, r() > .55 ? lit : dim);
      x += bw + (r() > .7 ? 3 : 0);
    }
  }
  function exchange(x, base) {
    const W = 74, stone = '#f3e3c3', shade = '#cdb491', dark = '#4b3346';
    box(x - 4, base - 4, W + 8, 4, shade); box(x - 2, base - 8, W + 4, 4, stone); box(x + 2, base - 48, W - 4, 40, dark);
    for (let i = 0; i < 6; i++) { box(x + 4 + i * 12, base - 48, 6, 40, stone); box(x + 8 + i * 12, base - 48, 2, 40, shade); box(x + 3 + i * 12, base - 11, 8, 3, stone); }
    for (const i of [1, 3]) box(x + 11 + i * 12, base - 30, 4, 22, '#ffd36b');
    box(x - 1, base - 62, W + 2, 14, stone); box(x - 1, base - 49, W + 2, 1, shade);
    for (let i = 0; i < 15; i++) box(x - 3 + i * 2.6, base - 64 - i, W + 6 - i * 5.2, 1, i ? stone : shade);
    box(x + W / 2 - 3, base - 74, 6, 7, '#e0a63a');
    box(x + W / 2, base - 96, 1, 18, dark); box(x + W / 2 + 1, base - 96, 12, 7, '#1f8a55');
  }
  function street(w, h, base) {
    box(0, base, w, 6, '#cfbf9f'); box(0, base, w, 1, '#efe2c4'); for (let i = 0; i < w; i += 14) box(i, base + 1, 1, 5, '#a8977c');
    box(0, base + 6, w, h, '#3c3a52'); box(0, base + 6, w, 1, '#28263a'); for (let i = 4; i < w; i += 22) box(i, base + 14, 11, 2, '#ffd36b');
  }
  function lamp(x, base) { box(x, base - 32, 2, 32, '#2a1830'); box(x - 3, base - 36, 8, 5, '#2a1830'); box(x - 2, base - 35, 6, 3, '#ffe39a'); }
  function cloud(x, y, s) { box(x + 6 * s, y - 6, 12 * s, 6, '#fff1e0'); box(x, y, 26 * s, 6, '#fff1e0'); box(x + 3, y + 6, 26 * s - 6, 2, '#f0b9b4'); }
  function balloon(x, foot, t, fire, bear) {
    foot = Math.round(foot);
    const R = 27, cy = foot - 66, sway = Math.round(Math.sin(t * 1.3));
    x = Math.round(x) + sway;
    for (let j = -R; j <= R + 6; j++) {
      const half = j <= 8 ? Math.sqrt(Math.max(0, R * R - j * j)) : Math.sqrt(R * R - 64) * (1 - (j - 8) / 46) * (j > 24 ? 1 - (j - 24) * .05 : 1);
      const w = Math.round(half); if (w < 1) continue;
      box(x - w - 1, cy + j, w * 2 + 2, 1, INK.K);
      for (let i = -w; i < w; i++) { const s = Math.floor((Math.asin(Math.max(-1, Math.min(1, i / half))) / Math.PI + .5) * 7); c.fillStyle = s % 2 ? (i > w * .55 ? '#e3d3b0' : '#fff3d6') : (bear ? (i > w * .55 ? '#a32d2d' : '#d8453f') : (i > w * .55 ? '#157246' : '#26a567')); c.fillRect(x + i, cy + j, 1, 1); }
    }
    box(x - 7, cy - 10, 14, 17, '#ffcf4d'); box(x - 9, cy - 7, 18, 11, '#ffcf4d'); box(x - 1, cy - 8, 2, 13, '#8a5a12');
    for (const [a, b, l] of [[-4, -6, 8], [-4, -5, 2], [-4, -2, 8], [2, -1, 2], [-4, 2, 8]]) box(x + a, cy + b, l, a === 2 || b === -5 ? 3 : 1, '#8a5a12');
    box(x - 11, cy + 32, 1, 22, INK.K); box(x + 10, cy + 32, 1, 22, INK.K);
    if (fire) { const f = Math.floor(t * 12) % 3; box(x - 2, cy + 34 - f, 4, 6 + f, '#ff8a3c'); box(x - 1, cy + 37 - f, 2, 4, '#fff0a0'); }
    sprite(bear ? BEAR : BULL, x - 9, foot - 26);
    box(x - 13, foot - 12, 26, 12, INK.K); box(x - 12, foot - 11, 24, 10, '#c07a3e'); box(x - 12, foot - 11, 24, 2, '#e6a35c');
    for (let j = 0; j < 2; j++) for (let i = 0; i < 6; i++) box(x - 11 + i * 4 + j * 2, foot - 8 + j * 4, 2, 2, '#8f5226');
  }

  /* o: pts, t (seconds), scale, x (0..1 balloon position), hold (0..1 of height the balloon rises before the camera follows), fire, bear, marks, font */
  function draw(ctx, W, H, o) {
    const s = o.scale, w = Math.ceil(W / s), h = Math.ceil(H / s), alt = o.pts * K, t = o.t || 0;
    if (low.width !== w || low.height !== h) { low.width = w; low.height = h; img = null; }
    const cam = Math.round(Math.max(0, alt - h * o.hold)), base = h - GROUND + cam, Y = a => base - a;
    sky(w, h, cam);
    const r = rnd('stars');
    for (let i = 0; i < 260; i++) { const a = 560 + r() * 1150, x = r() * w, y = Y(a), b = r(); if (y > -2 && y < h) box(x, y, b > .93 ? 2 : 1, b > .93 ? 2 : 1, (Math.sin(t * 2 + i) > .6 && b < .5) ? '#8d8bc4' : '#fff6da'); }
    const mx = w * (o.x > .6 ? o.x - .27 : .22), my = Y(1105), mr = 30;
    if (my > -40 && my < h + 40) {
      for (let j = -mr; j <= mr; j++) { const q = Math.round(Math.sqrt(mr * mr - j * j)); box(mx - q, my + j, q * 2, 1, '#f6efcf'); box(mx + q * .45, my + j, q * .55, 1, '#d8cda6'); }
      for (const [a, b, z] of [[-14, -8, 8], [3, 6, 10], [-8, 12, 5], [6, -16, 5]]) { box(mx + a, my + b, z, z * .7, '#c9bd94'); box(mx + a, my + b, z, 1, '#a79b76'); }
      box(mx - 1, my - mr - 18, 1, 20, '#fff'); box(mx, my - mr - 18, 13, 8, '#26a567');
    }
    if (cam < 420) {
      city(w, base + 0, 'far', 70, 150, '#a4688f', '#b97a98', '#ffd9a0', '#8c5682');
      city(w, base, 'near', 34, 112, '#573a63', '#6f4c77', '#ffd36b', '#42294f');
    }
    const q = rnd('clouds');
    for (let i = 0; i < 16; i++) { const a = 175 + i * 27 + q() * 12, v = 1.2 + q() * 2, z = 1 + Math.floor(q() * 2), x = (q() * (w + 80) + t * v) % (w + 80) - 60, y = Y(a); if (y > -10 && y < h + 10) cloud(Math.round(x), y, z); }
    const sx = (t * 5 + 40) % (w + 60) - 30, sy = Y(840); box(sx, sy, 6, 6, '#d5d8ea'); box(sx - 9, sy + 1, 8, 4, '#4f7fd6'); box(sx + 7, sy + 1, 8, 4, '#4f7fd6');
    if (base < h + 110) { exchange(Math.round(w * (o.shop ?? .06)), base); street(w, h, base); for (const f of [.42, .62, .95]) lamp(Math.round(w * f), base); }
    if (o.marks) for (const [p] of MARKS) { const y = Y(p * K + 12); for (let x = 0; x < w; x += 8) box(x, y, 4, 1, '#ffffff'); }
    balloon(w * o.x, Y(alt + (alt > 1 ? 2 + Math.sin(t * 2) * 1.5 : 0)), alt > 1 ? t : 0, o.fire, o.bear);
    ctx.imageSmoothingEnabled = false; ctx.drawImage(low, 0, 0, w * s, h * s);
    if (o.marks) {
      const f = o.font || 20; ctx.font = `400 ${f*1.25}px "Jersey 10", monospace`; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      for (const [p, n] of MARKS) { const y = Y(p * K + 12) * s, tw = ctx.measureText(n).width; if (y < -f || y > H + f) continue; ctx.fillStyle = '#2a1830'; ctx.fillRect(W - tw - f * 1.4, y - f * .8, tw + f * 1.4, f * 1.6); ctx.fillStyle = '#ffd36b'; ctx.fillText(n, W - f * .7, y + 1); }
      ctx.textAlign = 'left';
    }
  }
  root.TRScene = { draw, BULL, BEAR, INK };
})(window);
