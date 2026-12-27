"""Voices, music and timing for reel-09 (and reel-10, the after-launch ending).
Same setup as voice.py.   python3 reel/quiz.py <folder with the two voice files> [squeaky|cartoon|british]"""
import json, os, sys, numpy as np, soundfile as sf
from scipy.signal import resample_poly
from kokoro_onnx import Kokoro
D = sys.argv[1]; H = os.path.dirname(os.path.abspath(__file__)); K = Kokoro(f'{D}/kokoro-v1.0.int8.onnx', f'{D}/voices-v1.0.bin'); R = 24000
# voice, speed, pitch (above 1 is squeakier, below 1 is deeper). Pick a set with a second argument: squeaky, cartoon or british
V = {'squeaky': {'host': ('af_heart', 1.3, 1.8), 'gary': ('af_bella', 1.4, 2.25)},
     'cartoon': {'host': ('am_fenrir', 1.2, 1.22), 'gary': ('am_onyx', 1.15, .84)},
     'british': {'host': ('bm_george', 1.15, 1.0), 'gary': ('am_puck', 1.15, 1.3)}}[sys.argv[2] if len(sys.argv) > 2 else 'squeaky']
# who, spoken, captions, screen, gap after (negative = they talk over each other)
L = [('host', 'Quick! Name a billionaire.', 'Quick!|Name a billionaire', 'ask', .12),
 ('gary', 'Elon Musk!', 'ELON MUSK!', 'Elon Musk', -.05),
 ('host', 'One dollar, forty eight. Everybody says Elon.', '$1.48|Everybody says Elon', 'Elon Musk!', .06),
 ('gary', 'Okay... Trump!', 'Okay... TRUMP!', 'Donald Trump', -.05),
 ('host', 'Dollar forty eight.', '$1.48', 'Donald Trump!', .02),
 ('gary', 'Bezos!', 'BEZOS!', 'Jeff Bezos', -.08),
 ('host', 'Same.', 'same', 'Jeff Bezos!', -.02),
 ('gary', 'Zuckerberg!', 'ZUCKERBERG!', 'Mark Zuckerberg', -.08),
 ('host', 'Same!', 'SAME', 'Mark Zuckerberg!', .06),
 ('gary', 'Uh... Taylor Swift?', 'uh... TAYLOR SWIFT?', 'Taylor Swift', -.02),
 ('host', 'Ooh! Three twenty seven.', 'Ooh!|$3.27', 'Taylor Swift!', .2),
 ('gary', 'Um... the Nutella guy?', 'um...|the NUTELLA guy?', 'Giovanni Ferrero', .35),
 ('host', 'Fifty one dollars!', '$51.79!!!', 'Giovanni Ferrero!', .02),
 ('gary', 'What?!', 'WHAT', 'Giovanni Ferrero!', .1),
 ('host', "It's a game. The answer nobody else says, pays the most.", "It's a game|The answer nobody|else says|pays the most", 'why', .12)]
E = {'09': ('host', "It's called Trillionaire. Out December thirty first.", "It's called|Trillionaire|Out December 31", 'end', .15), '10': ('host', "It's called Trillionaire. Play it free. Link in bio!", "It's called|Trillionaire|Play it free|Link in bio", 'end', .15)}
Z = ('gary', "I'm still saying Elon.", "I'm still saying Elon", 'end', .12)
made = {}
def say(w, s):
    if (w, s) not in made:
        a, _ = K.create(s, voice=V[w][0], speed=V[w][1] / V[w][2], lang='en-gb' if V[w][0][0] == 'b' else 'en-us'); a = resample_poly(np.array(a), 100, round(100 * V[w][2])); b = np.where(np.abs(a) > .015)[0]; a = a[max(0, b[0] - 200):b[-1] + 900].copy(); a[-400:] *= np.linspace(1, 0, 400)
        made[w, s] = a / np.sqrt(np.mean(a ** 2)) * .16
    return made[w, s]
T = lambda d: np.arange(int(d * R)) / R
F = lambda m: 440 * 2 ** ((m - 69) / 12)
def n(m, d, k=5): t = T(d); return np.sin(2 * np.pi * F(m) * t + .8 * np.sin(4 * np.pi * F(m) * t)) * np.exp(-k * t / d) * np.minimum(1, t * 500)
out = {}
for name, end in E.items():
    t, clips, plan = .03, [], []
    for w, s, cap, scr, gap in L + [end, Z]:
        a = say(w, s); d = len(a) / R; parts = cap.split('|'); tot = sum(len(p) + 4 for p in parts); at = t; clips.append((t, a))
        for p in parts: q = d * (len(p) + 4) / tot; plan.append({'t': round(at, 3), 'end': round(at + q, 3), 'who': w, 'cap': p, 'screen': scr}); at += q
        t += d + gap
    N = int((t + .05) * R); voice = np.zeros(N + R); fx = np.zeros(N + R)
    for at, a in clips: i = int(at * R); voice[i:i + len(a)] += a
    def put(at, a, v): i = int(max(0, at) * R); a = a[:max(0, len(fx) - i)]; fx[i:i + len(a)] += a * v
    first = {}
    for p in plan: first.setdefault(p['screen'], p['t'])
    win = first['Giovanni Ferrero!']; b = 0; k = 0
    while b < t: # light quiz-show bass and hat, silent for the drum roll before the win
        if not first['Giovanni Ferrero'] - .1 < b < win:
            put(b, n([45, 45, 48, 50, 43, 43, 48, 47][k % 8] if b < win else [48, 48, 53, 55, 45, 45, 53, 55][k % 8], .22), .10)
            if k % 2: h = T(.05); put(b, np.random.default_rng(k).normal(0, 1, len(h)) * np.exp(-h * 90), .035)
        k += 1; b += .23
    r = first['Giovanni Ferrero'] + .3
    while r < win - .02: h = T(.06); put(r, np.random.default_rng(int(r * 1e4)).normal(0, 1, len(h)) * np.exp(-h * 60), .03 + .05 * (r - first['Giovanni Ferrero'])); r += .055
    for s, a in first.items():
        if s.endswith('!') and s[:-1] not in ('Taylor Swift', 'Giovanni Ferrero'): put(a - .03, n(50, .16, 3), .15); put(a + .1, n(45, .3, 3), .15)
        elif s in ('ask', 'why', 'end') or not s.endswith('!'): h = T(.14); put(a - .05, np.random.default_rng(1).normal(0, 1, len(h)) * np.sin(np.pi * h / .14) ** 2, .035)
    for i, m in enumerate((72, 76)): put(first['Taylor Swift!'] + i * .09, n(m, .5), .13)
    for i, m in enumerate((72, 76, 79, 84, 88, 91, 96)): put(win + i * .055, n(m, .8), .13)
    for i, m in enumerate((67, 72, 76, 79)): put(first['end'] + i * .08, n(m, .6), .10)
    mix = np.tanh((voice + fx)[:N] * 1.7); sf.write(f'{H}/quiz-{name}.wav', mix / np.abs(mix).max() * .93, R, subtype='PCM_16')
    mouth = [round(float(min(1, np.sqrt(np.mean(voice[int(i / 30 * R):int((i + 1) / 30 * R)] ** 2)) * 4)), 2) for i in range(int(N / R * 30))]
    out[name] = {'len': len(mouth) / 30, 'plan': plan, 'mouth': mouth}; print(name, round(len(mouth) / 30, 2)); 
    if name == '09': print([(p['t'], p['cap']) for p in plan])
open(f'{H}/quiz.js', 'w').write('const QUIZ=' + json.dumps(out, separators=(',', ':')) + ';\n')
