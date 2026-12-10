import { chromium } from 'playwright-core';
const URL = process.env.URL || 'http://localhost:4173/';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await (await b.newContext({ viewport: { width: 1280, height: 800 } })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
const anims = { ignea: 'cast', vela: 'attack', bronn: 'idle', nyra: 'run', solenne: 'cast' };
for (const n of Object.keys(anims)) { await p.goto(URL + '?vitrina=' + n + '&anim=' + anims[n] + (n === 'nyra' || n === 'bronn' ? '&equipo=1' : '')); await p.waitForTimeout(1300); await p.screenshot({ path: `shots/3d-campeon-${n}.png` }); }
for (const a of ['run', 'attack', 'death', 'recall']) { await p.goto(URL + '?vitrina=bronn&anim=' + a); await p.waitForTimeout(a === 'death' ? 1600 : 900); await p.screenshot({ path: `shots/3d-anim-bronn-${a}.png` }); }
console.log('errores', JSON.stringify(errs)); await b.close();
