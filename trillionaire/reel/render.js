// Renders reel.html to reel-01.mp4. Needs playwright, ffmpeg and python3.  node reel/render.js
// Add "launch" for reel-02.mp4, the same reel with a "Play free" ending.
// Add "play" for the fast food play-along: reel-03.mp4, or reel-04.mp4 with "launch".
// Add "explain" for the talking news show: reel-05.mp4, or reel-06.mp4 with "launch". Its voices come from voice.py.
// Add "collage" for the talking paintings: reel-07.mp4, or reel-08.mp4 with "launch". Its sound comes from collage.py.
// Add "quiz" for the billionaire game show: reel-09.mp4, or reel-10.mp4 with "launch". Its voices come from quiz.py.
// Add "town" for the everyone's out partying one: reel-11.mp4, or reel-12.mp4 with "launch". Its voices come from town.py.
const LAUNCH = process.argv.includes('launch'), PLAY = process.argv.includes('play'), EXPLAIN = process.argv.includes('explain');
const { chromium } = require('playwright'), { execFileSync } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path');
const FIRST = { page: 'reel.html', len: 15, out: ['reel-01.mp4', 'reel-02.mp4'], sound: `for w,a in((7,.7),(6,6.3)):
    for i in range(w): tick(a+.11*(i+1))
bell(0,3,.12); bell(12.1,6,.13)
t=0
while t<12: tone(t,55,.3,.30,7); t+=.5
for f in(196,185): tone(2+(196-f)*.012,f,.45,.22)
for i,f in enumerate((294,262,220,175)): tone(4.5+i*.16,f,.25,.2)
for i,f in enumerate((523,659,784,1047)): tone(7.3+i*.09,f,.6,.17)
for i in range(16): tone(9.5+i*.125,262*2**([0,2,4,7,9][i%5]/12+i//5),.3,.12)` };
const PLAYALONG = { page: 'reel-03.html', len: 17, out: ['reel-03.mp4', 'reel-04.mp4'], sound: `bell(0,3,.12)
for i in range(5): tone(1.8+i,440 if i<3 else 587,.16,.3); tick(2.3+i)
tone(6.8,175,.5,.3,4)
t=0
while t<14.5: tone(t,55 if t<7 else 65,.3,.28,7); t+=.5
for i,f in enumerate((262,330,392,523,659)):
    for j in range(i+1): tone(7+i*1.35+j*.08,f*(1+j*.25),.45,.17)
bell(14.6,6,.13)` };
const VOICES = new Function(fs.readFileSync(path.join(__dirname, 'voice.js'), 'utf8') + 'return VOICES')();
const CUES = new Function(fs.readFileSync(path.join(__dirname, 'collage.js'), 'utf8') + 'return CUES')();
const QUIZ = new Function(fs.readFileSync(path.join(__dirname, 'quiz.js'), 'utf8') + 'return QUIZ')();
const TOWN = new Function(fs.readFileSync(path.join(__dirname, 'town.js'), 'utf8') + 'return TOWN')();
const FPS = 30, REEL = process.argv.includes('town') ? { page: 'reel-11.html', len: TOWN[LAUNCH ? '12' : '11'].len, out: ['reel-11.mp4', 'reel-12.mp4'], wav: `town-${LAUNCH ? '12' : '11'}.wav` } : process.argv.includes('quiz') ? { page: 'reel-09.html', len: QUIZ[LAUNCH ? '10' : '09'].len, out: ['reel-09.mp4', 'reel-10.mp4'], wav: `quiz-${LAUNCH ? '10' : '09'}.wav` } : process.argv.includes('collage') ? { page: 'reel-07.html', len: CUES.len, out: ['reel-07.mp4', 'reel-08.mp4'], wav: 'collage.wav' } : EXPLAIN ? { page: 'reel-05.html', len: VOICES[LAUNCH ? '06' : '05'].len, out: ['reel-05.mp4', 'reel-06.mp4'], wav: `voice-${LAUNCH ? '06' : '05'}.wav` } : PLAY ? PLAYALONG : FIRST, LEN = REEL.len, N = Math.round(FPS * LEN), WORK = 6, tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'reel-'));
const sound = `
import wave,struct,math,random,sys
R=44100;L=${LEN};b=[0.0]*(R*L);random.seed(1)
def tone(t,f,d,v,k=6):
    s=int(t*R)
    for i in range(int(d*R)):
        if s+i<len(b): b[s+i]+=v*math.exp(-k*i/R/d)*min(1,i/90)*(.6 if (i*f/R)%1<.5 else -.6)
def tick(t):
    s=int(t*R)
    for i in range(900): b[s+i]+=.22*math.exp(-i/140)*(random.random()*2-1)
def bell(t,n,v):
    for i in range(n): tone(t+i*.15,1047,.14,v); tone(t+i*.15+.03,1568,.3,v*.7)
${REEL.sound}
m=max(map(abs,b));w=wave.open(sys.argv[1],'wb');w.setparams((1,2,R,0,'NONE',''));w.writeframes(b''.join(struct.pack('<h',int(x/m*26000)) for x in b));w.close()`;
(async () => {
  const browser = await chromium.launch();
  await Promise.all(Array.from({ length: WORK }, async (_, k) => {
    const p = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
    await p.goto('file://' + path.join(__dirname, REEL.page) + (LAUNCH ? '#launch' : '')); await p.evaluate(() => Promise.all([document.fonts.load('58px "Jersey 10"').then(() => document.fonts.ready), typeof ready === 'undefined' ? 0 : ready]));
    for (let i = k; i < N; i += WORK) { await p.evaluate(t => frame(t), i / FPS); await p.screenshot({ path: `${tmp}/${String(i).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 93 }); }
  }));
  await browser.close();
  if (REEL.wav) fs.copyFileSync(path.join(__dirname, REEL.wav), `${tmp}/a.wav`); else execFileSync('python3', ['-c', sound, `${tmp}/a.wav`]);
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', FPS, '-i', `${tmp}/%04d.jpg`, '-i', `${tmp}/a.wav`, '-c:v', 'libx264', '-crf', REEL.wav === 'collage.wav' ? '23' : '18', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', '-shortest', path.join(__dirname, REEL.out[+LAUNCH])]);
  fs.rmSync(tmp, { recursive: true });
})();
