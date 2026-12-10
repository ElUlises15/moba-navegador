import { chromium } from 'playwright-core';
const URL = process.env.URL || 'http://localhost:4173/'; const Q = process.env.Q || '';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-fake-ui-for-media-stream','--disable-features=WebRtcHideLocalIpsWithMdns'] });
const errs = [];
let shared = null;
const mk = async (vp, mobile) => { const ctx = (process.env.Q && vp.width === 844) ? shared : await b.newContext({ viewport: vp, isMobile: !!mobile, hasTouch: !!mobile, deviceScaleFactor: 1 }); if (!shared) shared = ctx; const p = await ctx.newPage(); if (process.env.Q && vp.width===844) await p.setViewportSize(vp); p.on('console', m => { if (m.type() === 'error') errs.push(vp.width + ': ' + m.text()); }); p.on('pageerror', e => errs.push(vp.width + ' pageerror: ' + e.message)); return p; };
const H = await mk({ width: 1280, height: 800 });
await H.goto(URL + (Q ? '?' + Q : '')); await H.waitForTimeout(800);
await H.screenshot({ path: 'shots/menu-1280.png' });
await H.fill('#name', 'Ulises'); await H.click('#hostbtn');
await H.waitForSelector('#roomcode:not(:empty)', { timeout: 20000 });
const code = await H.textContent('#roomcode'); console.log('sala', code);
const C = await mk({ width: 844, height: 390 }, true);
await C.goto(URL + '?sala=' + code + (Q ? '&' + Q : '')); await C.waitForTimeout(800);
await C.fill('#name', 'Amigo'); await C.click('#joinbtn');
try { await C.waitForSelector('#lobby[style*="flex"]', { timeout: 25000 }); } catch (e) { console.log('status cliente:', await C.textContent('#status'), 'host:', await H.textContent('#status'), JSON.stringify(errs)); process.exit(1); }
await H.waitForTimeout(800); await H.screenshot({ path: 'shots/lobby-1280.png' });
await C.click('#champs button:nth-child(2)'); await H.waitForTimeout(500);
await H.click('#startbtn');
await C.waitForSelector('#hud[style*="block"]', { timeout: 15000 });
await H.waitForTimeout(2000);
const pos = async p => p.evaluate(() => { const g = window.__game; const e = g.myEnt(); return { me: e && [Math.round(e.x), Math.round(e.y)], n: g.ents.size, champs: [...g.ents.values()].filter(x => x.k === 0).map(x => [x.id, Math.round(x.x), Math.round(x.y)]) }; });
const h0 = await pos(H), c0 = await pos(C); console.log('host', JSON.stringify(h0)); console.log('client', JSON.stringify(c0));
// host se mueve con clic derecho, cliente con joystick
await H.mouse.click(900, 250, { button: 'right' });
const z = await C.$('#joyzone'); const bb = await z.boundingBox();
const cdp = await C.context().newCDPSession(C);
const tp = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
await C.mouse.click(300, 120, { button: 'right' }); await C.waitForTimeout(2500);
const h1 = await pos(H), c1 = await pos(C);
console.log('host after', JSON.stringify(h1)); console.log('client after', JSON.stringify(c1));
const hostSeesClient = h1.champs.find(x => x[0] === c0.champs.find(y => y[1] === c0.me[0] && y[2] === c0.me[1])?.[0]);
console.log('host-moved', h1.me[0] !== h0.me[0] || h1.me[1] !== h0.me[1], 'client-moved', c1.me[0] !== c0.me[0] || c1.me[1] !== c0.me[1]);
// el cliente ve al host moverse
const hid = h0.champs.find(x => x[1] === h0.me[0] && x[2] === h0.me[1])[0];
console.log('client sees host at', JSON.stringify(c1.champs.find(x => x[0] === hid)), 'host real', JSON.stringify(h1.me));
await H.keyboard.press('Tab'); await H.waitForTimeout(100);
await H.screenshot({ path: 'shots/game-1280.png' }); await H.keyboard.up('Tab');
await C.screenshot({ path: 'shots/game-844x390-movil.png' });
// avanzar el juego con tiempo
await H.waitForTimeout(25000);
await H.screenshot({ path: 'shots/game-1280-oleadas.png' });
await C.screenshot({ path: 'shots/game-844x390-oleadas.png' });
await H.click('#shopbtn'); await H.waitForTimeout(300); await H.screenshot({ path: 'shots/tienda-1280.png' }); await H.keyboard.press('Escape');
// retrato 390x844
const P = await mk({ width: 390, height: 844 }, true);
await P.goto(URL); await P.waitForTimeout(500); await P.screenshot({ path: 'shots/menu-390x844.png' });
await P.click('#solobtn'); await P.waitForTimeout(1500);
const pp0 = await pos(P); const cdp2 = await P.context().newCDPSession(P); const tp2 = (type, x, y) => cdp2.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
await tp2('touchStart', 80, 600); for (let i = 0; i < 12; i++) { await tp2('touchMove', 80 + i * 5, 600 - i * 5); await P.waitForTimeout(80); } await P.waitForTimeout(1500);
await P.screenshot({ path: 'shots/practica-390x844.png' }); await tp2('touchEnd'); const pp1 = await pos(P); console.log('movil joystick', JSON.stringify(pp0.me), '->', JSON.stringify(pp1.me), 'touchUI', await P.evaluate(() => document.body.classList.contains('touch')));
const L = await mk({ width: 844, height: 390 }, true); await L.goto(URL); await L.click('#solobtn'); await L.waitForTimeout(20000); await L.screenshot({ path: 'shots/practica-844x390-movil.png' }); await L.close();
// desconexión del cliente
await C.close(); await H.waitForTimeout(12000);
const feed = await H.textContent('#feed'); console.log('feed tras desconexión:', feed);
const bots = await H.evaluate(() => window.__game.view.ch.map(c => c.n + (c.bot ? '(bot)' : '')).join(', ')); console.log(bots);
console.log('ERRORES', errs.length, JSON.stringify([...new Set(errs)].slice(0,10)));
await b.close();
