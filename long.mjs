import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const p = await (await b.newContext({ viewport: { width: 1280, height: 800 } })).newPage(); const errs = [];
p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
await p.goto('https://elulises15.github.io/moba-navegador/'); await p.click('#solobtn');
await p.waitForTimeout(3000); await p.keyboard.down('Control'); await p.keyboard.press('q'); await p.keyboard.up('Control');
await p.mouse.click(1200, 120, { button: 'right' });
await p.waitForTimeout(75000);
const st = await p.evaluate(() => { const g = window.__game; const v = g.view; return { t: v.t, sc: v.sc, minions: v.e.filter(e => e[1] >= 1 && e[1] <= 4).length, monsters: v.e.filter(e => e[1] === 8).length, towersDead: v.e.filter(e => e[1] === 5 && e[7] & 128).length, champs: v.ch.map(c => `${c.n} nv${c.lv} ${c.k}/${c.de}/${c.a} cs${c.cs} ${c.g}g it${c.it.length}`) }; });
console.log(JSON.stringify(st, null, 1));
// cámara a la línea central
await p.keyboard.press('y'); await p.evaluate(() => { const g = window.__game; const m = g.view.e.filter(e => e[1] === 1); if (m.length) { g.cx = m[0][3]; g.cy = m[0][4]; } });
await p.waitForTimeout(400); await p.screenshot({ path: 'shots/pelea-linea-1280.png' });
await p.keyboard.down('Tab'); await p.waitForTimeout(200); await p.screenshot({ path: 'shots/marcador-1280.png' }); await p.keyboard.up('Tab');
console.log('errores', JSON.stringify(errs.slice(0, 5)), errs.length); await b.close();
