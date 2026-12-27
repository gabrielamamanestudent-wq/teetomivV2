// Renders the profile picture and slides.  node instagram/render.js
const { chromium } = require('playwright'), path = require('path'), at = f => path.join(__dirname, f);
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1080, height: 1080 } });
  await p.goto('file://' + at('profile.html')); await p.screenshot({ path: at('profile.png') });
  await p.setViewportSize({ width: 1080, height: 1350 });
  for (const [hash, name] of [['', 'slide'], ['#categories', 'category']]) {
    await p.goto('about:blank'); await p.goto('file://' + at('slides.html') + hash);
    await p.evaluate(() => document.fonts.load('62px "Jersey 10"'));
    const n = await p.evaluate(() => SLIDES.length);
    for (let i = 0; i < n; i++) { console.log(name, ...await p.evaluate(i => show(i), i)); await p.screenshot({ path: at(`${name}-${i + 1}.png`) }); }
  }
  await p.setViewportSize({ width: 1200, height: 630 }); await p.goto('file://' + at('share.html'));
  await p.evaluate(() => document.fonts.load('60px "Jersey 10"')); await p.screenshot({ path: at('../share.png') });
  await b.close();
})();
