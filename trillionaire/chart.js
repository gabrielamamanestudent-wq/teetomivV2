/* Candlestick chart of net worth on a log scale. pts is cumulative score per round, starting at 0. */
(function (root) {
  const PER = 9, LINES = [[0, '$1'], [175, '$1K'], [350, '$1M'], [525, '$1B'], [700, '$1T']];
  function candles(pts, seed) {
    const out = []; let o = pts[0];
    for (let r = 1; r < pts.length; r++) {
      const rnd = TR.rng(seed + ':' + r), a = pts[r - 1], b = pts[r], amp = 5 + Math.abs(b - a) * .11;
      for (let i = 1; i <= PER; i++) {
        const t = i / PER, e = t * t * (3 - 2 * t);
        const c = i === PER ? b : a + (b - a) * e + (rnd() - .5) * 2 * amp;
        const w = 1.5 + rnd() * amp * .6, z = 1.5 + rnd() * amp * .6;
        out.push({ o, c, h: Math.max(o, c) + w, l: Math.min(o, c) - z, v: .2 + rnd() * .35 + Math.abs(c - o) / 45 });
        o = c;
      }
    }
    return out;
  }
  /* opt: seed, shown (candle count, may be fractional), live (points offset or null), rounds, pad, font, axis */
  function draw(ctx, W, H, pts, opt) {
    const o = Object.assign({ seed: 's', shown: Infinity, live: null, rounds: 7, font: 13, axis: true, pro: false, cross: null, up: '#2fb37a', down: '#e0564f', grid: '#273038', ink: '#97a3ab', tag: '#e8ecee' }, opt);
    const right = o.axis ? o.font * 4.6 : 0, top = o.font * 1.6, bot = o.font * (o.pro ? 2.1 : 1.2), w = W - right, h = H - top - bot;
    const Y = p => top + h * .93 * (1 - p / 700) + h * .01, slots = o.rounds * PER + 1, step = w / slots;
    ctx.clearRect(0, 0, W, H); ctx.lineWidth = 1; ctx.textBaseline = 'middle';
    const face = 'Archivo, "Helvetica Neue", Arial, sans-serif'; ctx.font = `500 ${o.font}px ${face}`;
    ctx.strokeStyle = o.grid; ctx.fillStyle = o.ink;
    for (const [p, t] of LINES) {
      const y = Math.round(Y(p)) + .5; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }
    /* pro view: the seven prompts span one 9:30 to 4:00 trading day */
    if (o.pro) for (let m = 30, k = 10; k < 16; k++, m += 60) {
      const x = Math.round(m / 390 * o.rounds * PER * step) + .5; ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x, H - bot); ctx.stroke();
      ctx.textAlign = 'center'; ctx.fillText(k + ':00', x, H - bot + o.font * 1.1); ctx.textAlign = 'left';
    } else for (let r = 1; r < o.rounds; r++) { const x = Math.round(r * PER * step) + .5; ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x, H - bot); ctx.stroke(); }
    const cs = candles(pts, o.seed), n = Math.min(cs.length, o.shown); let last = pts[0];
    const one = (c, i, k) => {
      const close = c.o + (c.c - c.o) * k, up = close >= c.o, x = i * step + step / 2, bw = Math.max(2, step * .66);
      ctx.fillStyle = ctx.strokeStyle = up ? o.up : o.down;
      ctx.globalAlpha = .28; const vh = Math.min(1, c.v) * h * .13 * k; ctx.fillRect(x - bw / 2, H - bot - vh, bw, vh); ctx.globalAlpha = 1;
      ctx.lineWidth = Math.max(1, step * .1); ctx.beginPath();
      ctx.moveTo(x, Y(Math.max(c.o, close) + (c.h - Math.max(c.o, c.c)) * k)); ctx.lineTo(x, Y(Math.min(c.o, close) - (Math.min(c.o, c.c) - c.l) * k)); ctx.stroke();
      const a = Y(Math.max(c.o, close)), b = Y(Math.min(c.o, close)); ctx.fillRect(x - bw / 2, a, bw, Math.max(1.5, b - a));
      last = close;
    };
    for (let i = 0; i < n; i++) one(cs[i], i, Math.min(1, n - i));
    if (o.live !== null && n >= cs.length && cs.length < o.rounds * PER) { const b = pts[pts.length - 1]; one({ o: b, c: b + o.live, h: b + Math.max(o.live, 0) + 3, l: b + Math.min(o.live, 0) - 3, v: .25 }, cs.length, 1); }
    if (o.pro && n > 1) {
      ctx.strokeStyle = '#d9b64e'; ctx.lineWidth = o.font / 9; ctx.beginPath();
      for (let i = 0; i < Math.floor(n); i++) { const a = cs.slice(Math.max(0, i - 8), i + 1), y = Y(a.reduce((s, c) => s + c.c, 0) / a.length), x = i * step + step / 2; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
      ctx.stroke(); ctx.lineWidth = 1;
    }
    if (o.axis) {
      const y = Math.round(Y(last)) + .5; ctx.lineWidth = 1; ctx.setLineDash([4, 4]); ctx.strokeStyle = o.tag; ctx.globalAlpha = .55;
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
      for (const [p, t] of LINES) if (Math.abs(Y(p) - y) > o.font * 1.5) { ctx.fillStyle = o.ink; ctx.fillText(t, w + o.font * .6, Y(p)); }
      const bh = o.font * 1.75; ctx.fillStyle = o.tag; ctx.fillRect(w, y - bh / 2, right, bh);
      ctx.fillStyle = '#12161a'; ctx.font = `700 ${o.font}px ${face}`; ctx.fillText(TR.money(TR.worth(Math.max(0, last))), w + o.font * .4, y + 1, right - o.font * .5);
    }
    if (o.cross && o.cross.x < w && o.cross.y > top && o.cross.y < H - bot) {
      const i = Math.min(Math.floor(n) - 1, Math.floor(o.cross.x / step)), x = o.cross.x, y = o.cross.y, bh = o.font * 1.75;
      ctx.setLineDash([3, 3]); ctx.strokeStyle = o.ink; ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x, H - bot); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = '#3a4650'; ctx.fillRect(w, y - bh / 2, right, bh); ctx.fillStyle = o.tag; ctx.fillText(TR.money(TR.worth(Math.max(0, 700 * (1 - (y - top - h * .01) / (h * .93))))), w + o.font * .4, y + 1, right - o.font * .5);
      const m = 570 + Math.min(390, x / (o.rounds * PER * step) * 390), t = Math.floor(m / 60) + ':' + String(Math.floor(m % 60)).padStart(2, '0'), tx = Math.max(24, Math.min(w - 24, x));
      ctx.fillStyle = '#3a4650'; ctx.fillRect(tx - 24, H - bot + 2, 48, bh); ctx.fillStyle = o.tag; ctx.textAlign = 'center'; ctx.fillText(t, tx, H - bot + 2 + bh / 2); ctx.textAlign = 'left';
      return cs[i] || null;
    }
    return null;
  }
  root.TRChart = { draw, candles, PER };
})(window);
