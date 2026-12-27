"""Makes the voices and timing for reel-05 (and reel-06, the after-launch ending).
Needs: pip install kokoro-onnx soundfile, plus kokoro-v1.0.int8.onnx and voices-v1.0.bin from
github.com/thewh1teagle/kokoro-onnx/releases (Apache 2.0).   python3 reel/voice.py <folder with those two files>"""
import json, os, sys, numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
D = sys.argv[1]; HERE = os.path.dirname(os.path.abspath(__file__)); K = Kokoro(f'{D}/kokoro-v1.0.int8.onnx', f'{D}/voices-v1.0.bin')
# who, spoken words, captions (split with |), what the screen shows, silence afterwards
LINES = [
 ('bull', 'Elon Musk is worth one dollar and forty eight cents.', 'Elon Musk|is worth $1.48', 'elon', .12),
 ('bear', 'What?', 'What?', 'elon', .12),
 ('bull', 'In this game. You get a question. Name a billionaire.', 'In this game|You get a question|Name a billionaire', 'ask', .1),
 ('bull', 'Everybody says Elon. So Elon pays nothing.', 'Everybody says Elon|So Elon pays nothing', 'list1', .15),
 ('bear', 'Trump?', 'Trump?', 'list1', .1),
 ('bull', 'Dollar forty eight.', '$1.48', 'list2', .15),
 ('bear', 'Bezos?', 'Bezos?', 'list2', .1),
 ('bull', 'Gary. Dollar forty eight.', 'Gary.|$1.48', 'list3', .2),
 ('bull', 'But the Nutella guy? Fifty one, seventy nine.', 'But the Nutella guy?|$51.79', 'rare', .35),
 ('bear', "What if I can't think of one?", "What if I can't|think of one?", 'clock', .1),
 ('bull', 'Then a bear takes your money.', 'Then a bear|takes your money', 'steal', .3),
 ('bear', "I'm a bear.", "I'm a bear.", 'steal', .15),
 ('bull', 'Yes, Gary.', 'Yes, Gary.', 'steal', .2),
 ('bull', 'Seven questions a day. Turn one dollar into a trillion.', '7 questions a day|Turn $1|into $1 trillion', 'climb', .15)]
ENDS = {'05': ('bull', 'Trillionaire. Out December thirty first.', 'Trillionaire|Out December 31', 'end', .25), '06': ('bull', 'Trillionaire. Play free. Link in bio.', 'Trillionaire|Play free|Link in bio', 'end', .25)}
LAST = ('bear', 'I was gonna say Elon.', 'I was gonna say Elon', 'end', .25)
VOICE = {'bull': ('am_michael', 1.3), 'bear': ('am_onyx', 1.08)}; made = {}
def say(who, text):
    if (who, text) not in made:
        a, r = K.create(text, voice=VOICE[who][0], speed=VOICE[who][1], lang='en-us')
        loud = np.where(np.abs(a) > .012)[0]; a = a[max(0, loud[0] - 300):loud[-1] + 1200]; made[who, text] = (a / np.abs(a).max() * .85, r)
    return made[who, text]
def tone(r, f, d, v, k=6):
    t = np.arange(int(d * r)) / r; return v * np.sign(np.sin(2 * np.pi * f * t)) * np.exp(-k * t / d)
out = {}
for name, end in ENDS.items():
    t, clips, plan, r = .04, [], [], 24000
    for who, text, cap, screen, gap in LINES + [end, LAST]:
        a, r = say(who, text); clips.append((t, a)); d = len(a) / r; parts = cap.split('|'); n = sum(len(p) + 3 for p in parts); at = t
        for p in parts: plan.append({'t': round(at, 3), 'end': round(at + d * (len(p) + 3) / n, 3), 'who': who, 'cap': p, 'screen': screen}); at += d * (len(p) + 3) / n
        t += d + gap
    total = t + .1; voice = np.zeros(int(total * r) + r)
    for at, a in clips: i = int(at * r); voice[i:i + len(a)] += a
    mouth = [round(float(min(1, np.sqrt(np.mean(voice[int(i / 30 * r):int((i + 1) / 30 * r)] ** 2)) * 7)), 2) for i in range(int(total * 30))]
    fx = np.zeros_like(voice)
    def put(at, a): i = int(at * r); a = a[:len(fx) - i]; fx[i:i + len(a)] += a
    seen = {}
    for p in plan: seen.setdefault(p['screen'], p['t'])
    for s in ('elon', 'list1', 'list2', 'list3'): put(seen[s], tone(r, 196, .25, .10)); put(seen[s] + .1, tone(r, 147, .35, .10))
    money = next(p['t'] for p in plan if p['cap'] == '$51.79')
    for i, f in enumerate((523, 659, 784, 1047)): put(money + i * .08, tone(r, f, .5, .10))
    for i in range(3): put(seen['clock'] + i * .45, tone(r, 880, .08, .08))
    for i, f in enumerate((294, 262, 220, 175)): put(seen['steal'] + i * .14, tone(r, f, .22, .08))
    for i in range(18): put(seen['climb'] + .5 + i * .11, tone(r, 262 * 2 ** ([0, 2, 4, 7, 9][i % 5] / 12 + i // 5 * .5), .2, .05))
    for i in range(4): put(seen['end'] + i * .15, tone(r, 1047, .14, .05))
    b = 0
    while b < total: put(b, tone(r, 65, .25, .07, 7)); b += .5
    mix = voice + fx; sf.write(f'{HERE}/voice-{name}.wav', mix[:int(total * r)] / np.abs(mix).max() * .9, r, subtype='PCM_16')
    out[name] = {'len': round(int(total * 30) / 30, 3), 'money': money, 'plan': plan, 'mouth': mouth}; print(name, out[name]['len'])
open(f'{HERE}/voice.js', 'w').write('const VOICES=' + json.dumps(out, separators=(',', ':')) + ';\n')
