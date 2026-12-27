"""Voices, party music and timing for reel-11 (and reel-12, the after-launch ending).
Same setup as quiz.py.   python3 reel/town.py <folder with the two voice files>"""
import json, os, sys, numpy as np, soundfile as sf
from scipy.signal import resample_poly, butter, sosfilt
from kokoro_onnx import Kokoro
D = sys.argv[1]; H = os.path.dirname(os.path.abspath(__file__)); K = Kokoro(f'{D}/kokoro-v1.0.int8.onnx', f'{D}/voices-v1.0.bin'); R = 24000
V = {'me': ('af_heart', 1.25, 1.8), 'gary': ('af_bella', 1.4, 2.25), 'end': ('af_heart', 1.3, 1.8)} # voice, speed, pitch
L = [('me', 'In this town...', 'In this town', 'town', .18),
 ('me', 'everyone goes out partying.', 'everyone goes out|partying', 'party', .1),
 ('me', 'But me?', 'But me?', 'window', .55),
 ('me', 'I play Trillionaire.', 'I play Trillionaire', 'bed', .75),
 ('gary', 'Bro, are you coming out?', 'bro are you|coming out??', 'gary', .15),
 ('me', "Can't. I'm busy.", "can't. I'm busy", 'phone', 1.0),
 ('me', "By midnight, I'm a trillionaire.", "By midnight|I'm a trillionaire", 'fly', .2),
 ('gary', "It's fake money, bro!", "it's FAKE MONEY bro", 'below', .35),
 ('me', 'Good night, Gary.', 'Good night, Gary', 'night', .3)]
E = {'11': ('end', "Trillionaire. Out New Year's Eve.", "Trillionaire|Out New Year's Eve", 'end', .7), '12': ('end', 'Trillionaire. Play free. Link in bio.', 'Trillionaire|Play free|Link in bio', 'end', .7)}
def say(w, s):
    v, sp, p = V[w]; a, _ = K.create(s, voice=v, speed=sp / p, lang='en-us'); a = resample_poly(np.array(a), 100, round(100 * p)); b = np.where(np.abs(a) > .015)[0]; a = a[max(0, b[0] - 200):b[-1] + 900].copy(); a[-400:] *= np.linspace(1, 0, 400)
    return a / np.sqrt(np.mean(a ** 2)) * .17
T = lambda d: np.arange(int(d * R)) / R
F = lambda m: 440 * 2 ** ((m - 69) / 12)
def n(m, d, k=5): t = T(d); return np.sin(2 * np.pi * F(m) * t + .8 * np.sin(4 * np.pi * F(m) * t)) * np.exp(-k * t / d) * np.minimum(1, t * 500)
g = np.random.default_rng(2)
def party(N): # four on the floor, 128 bpm
    o = np.zeros(N + R); s = 60 / 128 / 2; i = 0
    def put(t, a, v): j = int(t * R); a = a[:max(0, len(o) - j)]; o[j:j + len(a)] += a * v
    while i * s < N / R:
        t = i * s; x = T(.2)
        if i % 2 == 0: put(t, np.sin(2 * np.pi * (48 * x + 9 * (1 - np.exp(-x * 30)))) * np.exp(-x * 14), .55)
        else: h = T(.05); put(t, g.normal(0, 1, len(h)) * np.exp(-h * 70), .08); put(t, np.sign(np.sin(2 * np.pi * F([33, 33, 29, 31][i // 8 % 4]) * T(.2))) * np.exp(-T(.2) * 9), .12)
        if i % 8 in (0, 3, 6): 
            for m in ([69, 72, 76], [69, 72, 76], [65, 69, 72], [67, 71, 74])[i // 8 % 4]: put(t, n(m, .22), .07)
        i += 1
    return o[:N]
out = {}; clips0 = [(l, say(l[0], l[1])) for l in L]
for name, end in E.items():
    t, clips, plan = .12, [], []
    for (w, s, cap, scr, gap), a in clips0 + [(end, say(end[0], end[1]))]:
        d = len(a) / R; parts = cap.split('|'); tot = sum(len(p) + 4 for p in parts); at = t; clips.append((t, a))
        for p in parts: q = d * (len(p) + 4) / tot; plan.append({'t': round(at, 3), 'end': round(at + q, 3), 'who': w, 'cap': p, 'screen': scr}); at += q
        t += d + gap
    N = int(t * R); voice = np.zeros(N + R)
    for at, a in clips: i = int(at * R); voice[i:i + len(a)] += a
    at = {}
    for p in plan: at.setdefault(p['screen'], p['t'])
    at['window'] -= .05; at['bed'] -= .12
    x = np.arange(N) / R; full = party(N); mute = sosfilt(butter(4, 210, 'low', fs=R, output='sos'), full) * 1.1; inside = lambda a, b: ((x >= at[a]) & (x < at[b])).astype(float)
    smooth = lambda m: np.convolve(m, np.ones(500) / 500, 'same')
    loud = smooth(inside('town', 'window') + inside('gary', 'phone')); soft = smooth(inside('bed', 'gary') + inside('phone', 'fly') + .55 * (x >= at['fly']) * (x < at['end']))
    fx = np.zeros(N + R)
    def put(t, a, v): i = int(max(0, t) * R); a = a[:max(0, len(fx) - i)]; fx[i:i + len(a)] += a * v
    h = T(.5); put(at['window'], np.sin(2 * np.pi * (700 * h - 1000 * h * h)) * np.exp(-h * 9) * np.sign(np.sin(2 * np.pi * 27 * h)), .09) # record scratch
    for k in range(3): c = T(.05); put(at['window'] + .42 + k * .16, np.sin(2 * np.pi * 4300 * c) * np.sin(np.pi * c / .05), .035)
    for k in (0, .12): put(at['gary'] - .28 + k, n(88, .15), .12)
    ph = at['phone'] + .75
    for k in range(10): c = T(.015); put(ph + k * .055, g.normal(0, 1, len(c)) * np.exp(-c * 300), .12)
    for i, m in enumerate((72, 76, 79, 84, 88)): put(ph + .62 + i * .05, n(m, .6), .11)
    for i in range(int((at['end'] - at['fly']) / .24)): put(at['fly'] + i * .24, n([60, 67, 72, 76, 79, 76, 72, 67, 57, 64, 69, 72, 76, 72, 69, 64][i % 16], .5), .075)
    for i, m in enumerate((48, 60, 67, 72, 76, 79)): put(at['end'] - .05 + i * .03, n(m, 1.3, 4), .1)
    bed = (full * loud * .55 + mute * soft * .8) * (1 - .35 * smooth((np.abs(voice[:N]) > .02).astype(float)))
    mix = np.tanh((voice[:N] + bed + fx[:N]) * 1.6); mix[-1200:] *= np.linspace(1, 0, 1200); sf.write(f'{H}/town-{name}.wav', mix / np.abs(mix).max() * .93, R, subtype='PCM_16')
    mouth = [round(float(min(1, np.sqrt(np.mean(voice[int(i / 30 * R):int((i + 1) / 30 * R)] ** 2)) * 4)), 2) for i in range(int(N / R * 30))]
    out[name] = {'len': len(mouth) / 30, 'plan': plan, 'at': {k: round(v, 3) for k, v in at.items()}, 'type': round(ph, 3), 'mouth': mouth}; print(name, len(mouth) / 30, out[name]['at'])
open(f'{H}/town.js', 'w').write('const TOWN=' + json.dumps(out, separators=(',', ':')) + ';\n')
