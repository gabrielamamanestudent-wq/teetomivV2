// Renders reel.html to reel-01.mp4. Needs playwright, ffmpeg and python3.  node reel/render.js
// Add "launch" for reel-02.mp4, the same reel with a "Play free" ending.
const LAUNCH = process.argv[2] === 'launch';
const { chromium } = require('playwright'), { execFileSync } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path');
const FPS = 30, LEN = 15, N = FPS * LEN, WORK = 6, tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'reel-'));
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
for w,a in((7,.7),(6,6.3)):
    for i in range(w): tick(a+.11*(i+1))
def bell(t,n,v):
    for i in range(n): tone(t+i*.15,1047,.14,v); tone(t+i*.15+.03,1568,.3,v*.7)
bell(0,3,.12); bell(12.1,6,.13)
t=0
while t<12: tone(t,55,.3,.30,7); t+=.5
for f in(196,185): tone(2+(196-f)*.012,f,.45,.22)
for i,f in enumerate((294,262,220,175)): tone(4.5+i*.16,f,.25,.2)
for i,f in enumerate((523,659,784,1047)): tone(7.3+i*.09,f,.6,.17)
for i in range(16): tone(9.5+i*.125,262*2**([0,2,4,7,9][i%5]/12+i//5),.3,.12)
m=max(map(abs,b));w=wave.open(sys.argv[1],'wb');w.setparams((1,2,R,0,'NONE',''));w.writeframes(b''.join(struct.pack('<h',int(x/m*26000)) for x in b));w.close()`;
(async () => {
  const browser = await chromium.launch();
  await Promise.all(Array.from({ length: WORK }, async (_, k) => {
    const p = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
    await p.goto('file://' + path.join(__dirname, 'reel.html') + (LAUNCH ? '#launch' : '')); await p.evaluate(() => document.fonts.load('58px "Jersey 10"').then(() => document.fonts.ready));
    for (let i = k; i < N; i += WORK) { await p.evaluate(t => frame(t), i / FPS); await p.screenshot({ path: `${tmp}/${String(i).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 93 }); }
  }));
  await browser.close();
  execFileSync('python3', ['-c', sound, `${tmp}/a.wav`]);
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', FPS, '-i', `${tmp}/%04d.jpg`, '-i', `${tmp}/a.wav`, '-c:v', 'libx264', '-crf', '18', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', '-shortest', path.join(__dirname, LAUNCH ? 'reel-02.mp4' : 'reel-01.mp4')]);
  fs.rmSync(tmp, { recursive: true });
})();
