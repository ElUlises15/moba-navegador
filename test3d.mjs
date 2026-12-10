import { chromium } from 'playwright-core';
const URL = process.env.URL || 'http://localhost:4173/';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errs = []; const watch = (p, tag) => { p.on('console', m => { if (m.type() === 'error') errs.push(tag + ': ' + m.text()); }); p.on('pageerror', e => errs.push(tag + ' pageerror: ' + e.message)); };
const ctx = await b.newContext({ viewport: { width: 1280, height: 800 } });
const H = await ctx.newPage(); watch(H, 'host');
await H.goto(URL + '?prueba=bc&fps'); await H.screenshot({ path: 'shots/3d-menu-1280.png' });
await H.fill('#name', 'Ulises'); await H.click('#hostbtn'); await H.waitForSelector('#roomcode:not(:empty)');
const code = await H.textContent('#roomcode');
const C = await ctx.newPage(); watch(C, 'cliente'); await C.setViewportSize({ width: 1280, height: 800 });
await C.goto(URL + '?sala=' + code + '&prueba=bc'); await C.fill('#name', 'Amigo'); await C.click('#joinbtn');
await C.waitForSelector('#lobby[style*="flex"]', { timeout: 15000 }); await C.click('#champs button:nth-child(3)');
await H.waitForTimeout(500); await H.click('#startbtn'); await C.waitForSelector('#hud[style*="block"]', { timeout: 15000 });
await H.waitForTimeout(4000);
const pos = p => p.evaluate(() => { const g = window.__game; const e = g.myEnt(); return { me: e && [Math.round(e.x), Math.round(e.y)], champs: [...g.ents.values()].filter(x => x.k === 0).map(x => [x.id, Math.round(x.x), Math.round(x.y)]), models: window.__r3.models.size, fps: Math.round(window.__r3.fps) }; });
const h0 = await pos(H), c0 = await pos(C);
await H.mouse.click(820, 300, { button: 'right' }); await C.bringToFront(); await C.mouse.click(500, 500, { button: 'right' });
await H.waitForTimeout(3000);
const h1 = await pos(H), c1 = await pos(C);
const hid = h0.champs.find(x => x[1] === h0.me[0] && x[2] === h0.me[1])[0];
console.log('host movió', JSON.stringify(h0.me), '->', JSON.stringify(h1.me), '| cliente movió', JSON.stringify(c0.me), '->', JSON.stringify(c1.me));
console.log('cliente ve al host en', JSON.stringify(c1.champs.find(x => x[0] === hid)), 'modelos 3D host', h1.models, 'fps host', h1.fps);
await H.bringToFront(); await H.waitForTimeout(1500); await H.screenshot({ path: 'shots/3d-partida-host-1280.png' });
await C.bringToFront(); await C.waitForTimeout(1500); await C.screenshot({ path: 'shots/3d-partida-cliente-1280.png' });
await C.close(); await H.bringToFront(); await H.waitForTimeout(11000);
console.log('feed:', await H.textContent('#feed'));
await H.close();
// práctica 60+ s en escritorio
const P = await ctx.newPage(); watch(P, 'practica');
await P.goto(URL + '?fps'); await P.click('#solobtn'); await P.waitForTimeout(3000);
await P.keyboard.down('Control'); await P.keyboard.press('q'); await P.keyboard.up('Control');
await P.mouse.click(900, 250, { button: 'right' });
const fpsS = []; for (let i = 0; i < 13; i++) { await P.waitForTimeout(5000); fpsS.push(Math.round(await P.evaluate(() => window.__r3.fps))); }
const st = await P.evaluate(() => { const v = window.__game.view; return { t: v.t, minions: v.e.filter(e => e[1] >= 1 && e[1] <= 4).length, monsters: v.e.filter(e => e[1] === 8).length, champs: v.ch.map(c => c.n + ' nv' + c.lv + ' cs' + c.cs).join(', ') }; });
console.log('práctica', JSON.stringify(st), 'fps (SwiftShader, CPU):', fpsS.join(','));
await P.keyboard.press('q'); await P.waitForTimeout(300); await P.screenshot({ path: 'shots/3d-practica-1280.png' });
// pelea en línea
await P.evaluate(() => { const g = window.__game; g.locked = false; const m = g.view.e.filter(e => e[1] === 1 && e[2] === 0); if (m.length) { g.cx = m[0][3]; g.cy = m[0][4]; } });
await P.waitForTimeout(1200); await P.screenshot({ path: 'shots/3d-pelea-linea-1280.png' });
await P.keyboard.down('Tab'); await P.waitForTimeout(300); await P.screenshot({ path: 'shots/3d-marcador-1280.png' }); await P.keyboard.up('Tab');
await P.keyboard.press('p'); await P.waitForTimeout(300); await P.screenshot({ path: 'shots/3d-tienda-1280.png' }); await P.keyboard.press('Escape');
// primeros planos de campeones
const NAMES = ['ignea', 'vela', 'bronn', 'nyra', 'solenne'];
for (let d = 0; d < 5; d++) {
  const ok = await P.evaluate(di => { const g = window.__game, r = window.__r3; const e = [...g.ents.values()].filter(x => x.k === 0 && x.ex === di).sort((a, b) => (b.id === g.me ? -1 : 0) - (a.id === g.me ? -1 : 0))[0]; if (!e) return false; g.locked = false; g.cx = e.x; g.cy = e.y; r.dist = 420; r.tilt = 0.55; return true; }, d);
  await P.waitForTimeout(900); if (ok) await P.screenshot({ path: `shots/3d-campeon-${NAMES[d]}.png` }); else console.log('sin', NAMES[d]);
}
await P.evaluate(() => { const r = window.__r3; r.tilt = 56 * Math.PI / 180; r.dist = 1800; const g = window.__game; g.locked = true; });
// monstruos: draco
await P.evaluate(() => { const g = window.__game, r = window.__r3; const e = [...g.ents.values()].find(x => x.k === 8 && x.ex === 'lobo'); if (e) { g.locked = false; g.cx = e.x; g.cy = e.y; r.dist = 600; r.tilt = 0.7; } });
await P.waitForTimeout(900); await P.screenshot({ path: 'shots/3d-jungla-lobos.png' });
await P.close();
// celular táctil 390x844
const mctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
const M = await mctx.newPage(); watch(M, 'movil');
await M.goto(URL); await M.waitForTimeout(500); await M.screenshot({ path: 'shots/3d-menu-390x844.png' });
await M.tap('#solobtn'); await M.waitForTimeout(3500);
const m0 = await pos(M); const cdp = await mctx.newCDPSession(M); const tp = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
await tp('touchStart', 80, 600); for (let i = 0; i < 12; i++) { await tp('touchMove', 80 + i * 5, 600 - i * 5); await M.waitForTimeout(100); } await M.waitForTimeout(2000);
await M.screenshot({ path: 'shots/3d-movil-390x844.png' }); await tp('touchEnd'); const m1 = await pos(M);
await M.tap('#t-atk'); await M.waitForTimeout(300);
console.log('móvil joystick', JSON.stringify(m0.me), '->', JSON.stringify(m1.me), 'touchUI', await M.evaluate(() => document.body.classList.contains('touch')), 'calidad', await M.evaluate(() => localStorage.getItem('mnav-q') || 'bajo (auto)'));
console.log('ERRORES', errs.length, JSON.stringify([...new Set(errs)].slice(0, 8)));
await b.close();
