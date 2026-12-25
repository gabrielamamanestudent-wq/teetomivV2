const { chromium } = require('playwright'), assert = require('assert'), path=require('path');
// Full browser playthrough. Needs Playwright:  node browser-check.js [folder for screenshots]
const R=__dirname+'/', S=(process.argv[2]||require('os').tmpdir())+'/';
const {PROMPTS:P}=require(R+'prompts.js');
const http=require('http'),fs=require('fs');
const srv=http.createServer((q,r)=>{const f=R+(q.url.split('?')[0].slice(1)||'index.html');if(!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':{'.html':'text/html','.css':'text/css','.js':'text/javascript'}[path.extname(f)]});r.end(fs.readFileSync(f))}).listen(8123);
(async()=>{
 const b=await chromium.launch(); const errs=[];
 const mk=async(o)=>{const c=await b.newContext(o);await c.grantPermissions(['clipboard-read','clipboard-write']).catch(()=>{});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>m.type()=='error'&&!/favicon|404|ERR_|Failed to load/.test(m.text())&&errs.push(m.text()));return p};
 const wide=async p=>assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0,'sideways scroll');
 const ans=async(p,t)=>{const q=await p.textContent('#prompt');const x=P.find(z=>z.q===q);await p.fill('#answer',x.t[t].split(';')[0].split('=')[0]);await p.keyboard.press('Enter')};
 let p=await mk({viewport:{width:1280,height:800}});
 await p.clock.install({time:new Date(2026,11,31,10,0,0)});
 await p.goto('http://localhost:8123/');await p.clock.runFor(500);await wide(p);await p.screenshot({path:S+'menu.png',fullPage:true});
 await p.click('#playDaily');await p.clock.runFor(300);
 await p.fill('#answer','qqqqqqq');await p.keyboard.press('Enter');assert.match(await p.textContent('#reject'),/isn't on our list/);
 await p.clock.runFor(1000);assert.match(await p.textContent('#secs'),/0:(23|24)/);await p.screenshot({path:S+'ask.png'});
 await ans(p,'u');assert.equal(await p.textContent('#net'),'$51.79');
 await p.keyboard.press('Enter');assert.equal(await p.isHidden('#order'),true,'held enter must not skip');
 await p.clock.runFor(1200);await p.screenshot({path:S+'fill.png'});
 await p.keyboard.press('Enter');await p.clock.runFor(100);
 // reload mid-question keeps the clock
 await p.clock.runFor(5000);await p.reload();await p.clock.runFor(1000);assert.match(await p.textContent('#playDaily'),/Resume/);
 await p.click('#playDaily');await p.clock.runFor(100);const t=await p.textContent('#secs');assert.ok(+t.slice(2)<=20,t);
 await p.clock.runFor(26000);assert.match(await p.textContent('#result'),/bear drags you from \$51\.79 down to \$15\.85/);await p.clock.runFor(1500);await p.screenshot({path:S+'bear.png'});
 for(const k of ['b','m','s','v','u']){await p.click('#next');await p.clock.runFor(200);await ans(p,k);await p.clock.runFor(1200)}
 await p.click('#next');await p.clock.runFor(200);
 assert.match(await p.textContent('#result'),/355 of 700/);await p.screenshot({path:S+'end.png',fullPage:true});await wide(p);
 await p.click('text=Copy result');await p.waitForTimeout(100);console.log(await p.evaluate(()=>navigator.clipboard.readText()).catch(e=>'clip '+e.message));
 await p.click('text=Back to menu');await p.clock.runFor(1100);console.log(await p.textContent('#dailyNote'),'|',await p.textContent('#stats'));
 await p.click('#playDaily');assert.match(await p.textContent('#result'),/355 of 700/);await p.click('#home');
 // next day
 await p.clock.setSystemTime(new Date(2027,0,1,0,0,5));await p.clock.runFor(1100);assert.equal(await p.textContent('#playDaily'),"Play today's game");
 // random + code sharing
 await p.click('#playRandom');await p.clock.runFor(200);const code=(await p.textContent('#where')).split(' ').pop(),q1=await p.textContent('#prompt');
 await p.click('#home');await p.fill('#code','zz');await p.click('text=Load');assert.match(await p.textContent('#codeMsg'),/five/);
 await p.fill('#code',code.toLowerCase());await p.click('text=Load');await p.clock.runFor(100);assert.equal(await p.textContent('#prompt'),q1);
 for(let i=0;i<7;i++){await ans(p,'u');await p.clock.runFor(1200);await p.click('#next');await p.clock.runFor(200)}
 assert.match(await p.textContent('#prompt'),/full trillion/);await p.screenshot({path:S+'win.png'});assert.equal(await p.textContent('#net'),'$1.00T');
 const phones=[['phone',390,844],['small',340,640],['pane',700,900]].map(async([n,w,h])=>{
  const m=await mk({viewport:{width:w,height:h},hasTouch:true});await m.goto('http://localhost:8123/#preview');await m.waitForTimeout(500);await wide(m);await m.screenshot({path:S+n+'-menu.png'});
  await m.click('#playRandom');await m.waitForTimeout(500);await wide(m);
  for(let i=0;i<3;i++){await ans(m,'smv'[i]);await m.waitForTimeout(1100);await m.click('#next');await m.waitForTimeout(150)}
  await wide(m);await m.screenshot({path:S+n+'-game.png'});
 });
 const l=await mk({viewport:{width:390,height:844}});await l.clock.install({time:new Date(2026,11,30,23,59,50)});await l.goto('http://localhost:8123/');await l.clock.runFor(1100);assert.ok(await l.isDisabled('#playDaily')&&await l.isDisabled('#playRandom'));await l.screenshot({path:S+'locked.png'});console.log(await l.textContent('#dailyNote'));await l.clock.runFor(12000);assert.ok(await l.isEnabled('#playDaily'));await l.click('#playDaily');assert.ok(await l.isVisible('#prompt'));
 // storage blocked
 const x=await mk({viewport:{width:900,height:700}});await x.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new Error('no')}}));await x.goto('http://localhost:8123/#preview');await x.click('#playDaily');await ans(x,'u');await x.waitForTimeout(500);await x.click('#home');assert.match(await x.textContent('#playDaily'),/Resume/);
 // holding Enter on a wrong answer costs no time; two tabs count one daily game once
 const h=await mk({viewport:{width:900,height:700}});await h.goto('http://localhost:8123/#preview');await h.click('#playRandom');await h.fill('#answer','qqqqqq');
 for(let i=0;i<5;i++)await h.keyboard.down('Enter');await h.keyboard.up('Enter');assert.ok(+(await h.textContent('#secs')).slice(2)>=22,'wrong answers must be free');
 await h.click('#home');
 // a good answer still in the box at the bell counts
 const z=await mk({viewport:{width:390,height:844}});await z.clock.install({time:new Date(2027,0,2,9)});await z.goto('http://localhost:8123/');await z.click('#playDaily');{const q=await z.textContent('#prompt');await z.fill('#answer',P.find(y=>y.q===q).t.u.split(';')[0].split('=')[0])}await z.clock.runFor(26000);assert.equal(await z.textContent('#net'),'$51.79');
 const h2=await h.context().newPage();h2.on('pageerror',e=>errs.push(e.message));await h2.goto('http://localhost:8123/#preview');
 await h.click('#playDaily');await h2.waitForTimeout(200);await h2.click('#playDaily');
 for(let i=0;i<7;i++){const t=i%2?h:h2,o=i%2?h2:h;await t.bringToFront();await ans(t,'b');await t.waitForTimeout(450);await o.waitForFunction(n=>document.querySelectorAll('#trades li').length===n,i+1);await t.click('#next');if(i<6)await o.waitForFunction(()=>!document.querySelector('#order').hidden)}
 const st=await h.evaluate(()=>JSON.parse(localStorage.getItem('tr2:stats')));assert.equal(st.played,1);assert.equal(st.streak,1);
 await Promise.all(phones);
 assert.deepEqual(errs,[]);console.log('ALL OK');await b.close();srv.close();
})().catch(e=>{console.error(e);process.exit(1)});
