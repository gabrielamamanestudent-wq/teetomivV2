"""Sound for reel-07: squeaky nonsense voices, Mountain King, a choir for Socrates and the can-can.  python3 reel/collage.py  (needs numpy)
Both tunes are out of copyright (Grieg 1875, Offenbach 1858) and are played here by plain code."""
import json, os, wave, numpy as np
H = os.path.dirname(os.path.abspath(__file__)); s = open(f'{H}/collage.js').read(); C = json.loads(s[s.index('CUES =') + 6:].strip().rstrip(';'))
R = 44100; N = int(C['len'] * R); out = np.zeros(N + R); g = np.random.default_rng(3)
def put(t, a, v=1):
    i = int(t * R); a = a[:max(0, len(out) - i)]; out[i:i + len(a)] += a * v
def T(d): return np.arange(int(d * R)) / R
F = lambda m: 440 * 2 ** ((m - 69) / 12)
def note(m, d, k=5, duty=.5): t = T(d); return np.where((t * F(m)) % 1 < duty, 1., -1.) * np.exp(-k * t / d) * np.minimum(1, t * 400)
def voice(d, f, rate, glide=0): # buzzy throat through two moving formants
    t = T(d); syl = np.abs(np.sin(t * np.pi * rate)); f0 = f * (1 + .12 * np.sin(2 * np.pi * rate * .37 * t) + glide * t / d); ph = np.cumsum(f0) / R; o = np.zeros_like(t); f1 = 380 + 520 * syl; f2 = 1100 + 900 * np.abs(np.sin(t * rate * 1.3))
    for h in range(1, 26):
        fh = f0 * h; o += np.sin(2 * np.pi * h * ph) / h ** .5 * (np.exp(-((fh - f1) / 160) ** 2) + .7 * np.exp(-((fh - f2) / 220) ** 2) + .05)
    o *= syl ** .6 * np.minimum(1, (d - t) * 30); return o / np.abs(o).max()
V = {'vangogh': 150, 'holbein': 210, 'rembrandt': 105, 'cardinal': 330, 'sphinx': 62, 'socrates': 125, 'madame': 420}
for l in C['talk']:
    if l['who'] == 'chant':
        for i, f in enumerate((210, 105, 330, 260)): put(l['t'] + i * .012, voice(l['d'], f, 5.33), .17)
    else: put(l['t'], voice(l['d'], V[l['who']], 6.5, .35 if '?' in l['cap'] else 0), .5)
    if 'price' in l: # sad buzzer
        put(l['price'], note(43, .28, 2), .22); put(l['price'], note(44, .28, 2), .16)
def boom(t):
    x = T(.9); put(t, np.sin(2 * np.pi * (45 * x + 14 * (1 - np.exp(-x * 14)))) * np.exp(-x * 5), .95); put(t, g.normal(0, 1, len(x)) * np.exp(-x * 16), .22)
    x = T(.22); put(t - .22, np.sin(2 * np.pi * (1500 * x - 2500 * x * x)) * x / .22, .16); x = T(.3); put(t + .68, np.sin(2 * np.pi * (250 * x + 900 * x * x)) * np.exp(-x * 5), .3)
for t in C['smash']: boom(t)
def tune(start, stop, step, seq, v, bass=None):
    t, i = start, 0
    while t < stop - .02:
        m, d = seq[i % len(seq)]; d2 = min(d * step, stop - t)
        if m: put(t, note(m, max(.06, d2 * .95), 4, .25), v)
        if bass and i % 2 == 0: put(t, note(bass[(i // 2) % len(bass)], step * .9, 6), v * 1.1)
        t += d * step; i += 1
K = [(47, 1), (49, 1), (50, 1), (52, 1), (54, 1), (50, 1), (54, 2), (53, 1), (49, 1), (53, 2), (52, 1), (48, 1), (52, 2), (47, 1), (49, 1), (50, 1), (52, 1), (54, 1), (50, 1), (54, 1), (59, 1), (57, 1), (54, 1), (50, 1), (54, 1), (57, 4)]
up = lambda q, n: [(m + n if m else 0, d) for m, d in q]
tune(1.5, 5.2, .1875, up(K, 12), .11); tune(5.2, C['smash'][0], .125, up(K, 19), .13, [35, 42])
tune(7.75, C['smash'][1], .3, up(K, 0), .12)
x = T(C['win'] - C['rise'] - .1); pad = sum(np.sin(2 * np.pi * F(m) * (1 + d) * x + i) for i, m in enumerate((60, 64, 67, 72, 76)) for d in (-.003, 0, .004)); put(C['rise'], pad * np.minimum(1, x * 1.5) * np.minimum(1, (x[-1] - x) * 8), .028)
for i, m in enumerate((72, 76, 79, 84, 88, 91)): put(C['win'] + i * .04, note(m, .7, 4), .12)
boom(C['win'])
CAN = [(74, 1), (77, 1), (76, 1), (74, 1), (79, 2), (79, 2), (79, 1), (81, 1), (76, 1), (77, 1), (74, 2), (74, 2), (74, 1), (77, 1), (76, 1), (74, 1), (72, 1), (84, 1), (83, 1), (81, 1), (79, 1), (77, 1), (76, 1), (74, 1), (72, 2)]
tune(C['win'] + .3, C['smash'][2], .12, CAN, .11, [48, 55]); 
x = np.tanh(out[:N] * 1.25); x = x / np.abs(x).max() * .92; x[-1500:] *= np.linspace(1, 0, 1500)
w = wave.open(f'{H}/collage.wav', 'wb'); w.setparams((1, 2, R, 0, 'NONE', '')); w.writeframes((x * 32767).astype('<i2').tobytes()); w.close(); print('ok', C['len'])
