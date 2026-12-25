// Renders the profile picture and slides.  node instagram/render.js
const { chromium } = require('playwright'), path = require('path'), at = f => path.join(__dirname, f);
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1080, height: 1080 } });
  await p.goto('file://' + at('profile.html')); await p.screenshot({ path: at('profile.png') });
  await p.setViewportSize({ width: 1080, height: 1350 }); await p.goto('file://' + at('slides.html'));
  await p.evaluate(() => document.fonts.load('62px "Jersey 10"'));
  const n = await p.evaluate(() => SLIDES.length);
  for (let i = 0; i < n; i++) { console.log(...await p.evaluate(i => show(i), i)); await p.screenshot({ path: at(`slide-${i + 1}.png`) }); }
  await b.close();
})();
