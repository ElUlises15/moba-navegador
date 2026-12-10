import { CHAMPS, ITEMS, MAP, LANES, RIVER, WALL_RECTS, WALL_CIRCLES, TEAM_COL, FOUNTAIN, MONSTERS, SPELLS, CAMPS, TEAM_NAMES } from './data';
import { sfx } from './audio';
const $ = (s: string) => document.querySelector(s) as HTMLElement;
const KN = ['champ', 'melee', 'caster', 'siege', 'super', 'tower', 'inhib', 'nexus', 'monster'];
const RAD: any = { 0: 32, 1: 24, 2: 20, 3: 32, 4: 36, 5: 70, 6: 70, 7: 110 };
const VIS: any = { 0: 1000, 1: 650, 2: 650, 3: 650, 4: 650, 5: 950, 6: 600, 7: 900 };
const SK = ['Q', 'W', 'E', 'R'];
export const isTouch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;

export class Game {
  cv = $('#cv') as HTMLCanvasElement; ctx = this.cv.getContext('2d')!; mm = $('#mm') as HTMLCanvasElement; mctx = this.mm.getContext('2d')!;
  fog = document.createElement('canvas'); fctx = this.fog.getContext('2d')!;
  snaps: any[] = []; lastRecv = 0; me = 0; myTeam = 0; cx = 3000; cy = 3000; z = 0.8; locked = true;
  mouse = { x: 0, y: 0, wx: 0, wy: 0 }; aMode = false; parts: any[] = []; texts: any[] = []; feed: any[] = []; marker: any = null;
  view: any = { e: [], ch: [] }; ents = new Map<number, any>(); send: (m: any) => void; keys: any = {}; shopOpen = false; ended = false; delay = 0.1;
  aim: any = null; lastRmb = 0; hudCache: any = {}; onExit: () => void = () => {};
  constructor(send: (m: any) => void, me: number, team: number, isHost: boolean) {
    this.send = send; this.me = me; this.myTeam = team; this.delay = isHost ? 0.06 : 0.11;
    [this.cx, this.cy] = FOUNTAIN[team];
    this.resize(); addEventListener('resize', () => this.resize());
    this.bindInput(); this.buildHud();
    requestAnimationFrame(this.frame);
  }
  resize() {
    const d = Math.min(devicePixelRatio || 1, 2); this.cv.width = innerWidth * d; this.cv.height = innerHeight * d; this.ctx.setTransform(d, 0, 0, d, 0, 0);
    this.z = Math.max(0.42, Math.min(0.9, Math.sqrt(innerWidth * innerHeight) / 1250));
    this.fog.width = Math.ceil(innerWidth / 4); this.fog.height = Math.ceil(innerHeight / 4);
    const ms = isTouch ? Math.min(130, innerWidth * 0.22) : 200; this.mm.width = this.mm.height = ms * d; this.mm.style.width = this.mm.style.height = ms + 'px'; this.mctx.setTransform(d, 0, 0, d, 0, 0); this.mms = ms;
  }
  mms = 200;
  push(s: any) {
    this.snaps.push(s); this.lastRecv = performance.now(); if (this.snaps.length > 30) this.snaps.shift();
    for (const f of s.fx) this.onFx(f);
  }
  serverT() { const l = this.snaps[this.snaps.length - 1]; return l ? l.t + Math.min(0.25, (performance.now() - this.lastRecv) / 1000) : 0; }
  w2s(x: number, y: number) { return [(x - this.cx) * this.z + innerWidth / 2, (y - this.cy) * this.z + innerHeight / 2]; }
  s2w(x: number, y: number) { return [(x - innerWidth / 2) / this.z + this.cx, (y - innerHeight / 2) / this.z + this.cy]; }
  myCh() { return this.view.ch.find((c: any) => c.id === this.me); }
  myEnt() { return this.ents.get(this.me); }
  interp() {
    const S = this.snaps; if (!S.length) return;
    const rt = this.serverT() - this.delay; let a = S[0], b = S[S.length - 1];
    for (let i = S.length - 1; i > 0; i--) if (S[i - 1].t <= rt) { a = S[i - 1]; b = S[i]; break; }
    const f = b.t > a.t ? Math.max(0, Math.min(1.2, (rt - a.t) / (b.t - a.t))) : 1;
    const am = new Map<number, any>(); for (const e of a.e) am.set(e[0], e);
    this.ents.clear();
    for (const e of b.e) { const p = am.get(e[0]); let x = e[3], y = e[4]; if (p && Math.hypot(p[3] - x, p[4] - y) < 300) { x = p[3] + (x - p[3]) * f; y = p[4] + (y - p[4]) * f; }
      this.ents.set(e[0], { id: e[0], k: e[1], tm: e[2], x, y, hp: e[5], mhp: e[6], fl: e[7], ex: e[8], face: e[9] }); }
    const pm = new Map<number, any>(); for (const p of a.pr) pm.set(p[0], p);
    this.view = { ...b, pr: b.pr.map((p: any) => { const q = pm.get(p[0]); return q ? [p[0], p[1], q[2] + (p[2] - q[2]) * f, q[3] + (p[3] - q[3]) * f, p[4]] : p; }) };
  }
  visible(e: any, sources: any[]) {
    if (e.tm === this.myTeam || e.k >= 5) return true;
    if (e.fl & 2) return false;
    for (const s of sources) if ((s.x - e.x) ** 2 + (s.y - e.y) ** 2 < s.r * s.r) return true; return false;
  }
  frame = () => {
    requestAnimationFrame(this.frame);
    this.interp(); const me = this.myEnt(); const mc = this.myCh();
    if (me && this.locked && !(mc?.rs)) { this.cx += (me.x - this.cx) * 0.25; this.cy += (me.y - this.cy) * 0.25; }
    if (!this.locked && !isTouch) { const m = 25, sp = 25 / this.z; if (this.mouse.x < m) this.cx -= sp; if (this.mouse.x > innerWidth - m) this.cx += sp; if (this.mouse.y < m) this.cy -= sp; if (this.mouse.y > innerHeight - m) this.cy += sp; }
    if (this.keys[' '] && me) { this.cx = me.x; this.cy = me.y; }
    [this.mouse.wx, this.mouse.wy] = this.s2w(this.mouse.x, this.mouse.y);
    if (this.rmbDown && performance.now() - this.lastRmb > 160) { this.lastRmb = performance.now(); this.send({ c: 'm', x: this.mouse.wx, y: this.mouse.wy }); }
    this.draw(); this.drawMinimap(); this.updateHud();
  };
  rmbDown = false;
  // ---------- dibujo ----------
  draw() {
    const c = this.ctx, W = innerWidth, H = innerHeight, z = this.z; const mc = this.myCh();
    c.fillStyle = '#1d3b22'; c.fillRect(0, 0, W, H);
    c.save(); c.translate(W / 2, H / 2); c.scale(z, z); c.translate(-this.cx, -this.cy);
    // suelo
    const g = c.createLinearGradient(0, MAP, MAP, 0); g.addColorStop(0, '#2c5a2f'); g.addColorStop(0.5, '#335f31'); g.addColorStop(1, '#2c5a2f');
    c.fillStyle = g; c.fillRect(0, 0, MAP, MAP);
    // pasto decorativo
    const x0 = Math.floor((this.cx - W / 2 / z) / 200) * 200, y0 = Math.floor((this.cy - H / 2 / z) / 200) * 200;
    c.fillStyle = 'rgba(80,140,70,.35)';
    for (let x = x0; x < this.cx + W / 2 / z; x += 200) for (let y = y0; y < this.cy + H / 2 / z; y += 200) { const h = Math.sin(x * 12.9898 + y * 78.233) * 43758.5; const r = h - Math.floor(h); c.fillRect(x + r * 150, y + (r * 7 % 1) * 150, 6, 14); c.fillRect(x + r * 150 + 8, y + (r * 7 % 1) * 150 + 4, 6, 10); }
    // bases
    for (let t = 0; t < 2; t++) { const n = FOUNTAIN[t]; const rg = c.createRadialGradient(n[0], n[1], 100, n[0], n[1], 1700); rg.addColorStop(0, t ? 'rgba(120,40,40,.75)' : 'rgba(40,70,130,.75)'); rg.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = rg; c.beginPath(); c.arc(n[0], n[1], 1700, 0, 7); c.fill(); }
    // río
    c.lineCap = 'round'; c.lineJoin = 'round';
    c.strokeStyle = '#2a6f8f'; c.lineWidth = 420; this.poly(c, RIVER); c.strokeStyle = '#3b8db3'; c.lineWidth = 330; this.poly(c, RIVER);
    c.strokeStyle = 'rgba(255,255,255,.12)'; c.lineWidth = 6; c.setLineDash([60, 120]); c.lineDashOffset = -performance.now() / 40; this.poly(c, RIVER); c.setLineDash([]);
    for (const cp of CAMPS.slice(-2)) { c.fillStyle = 'rgba(30,80,100,.8)'; c.beginPath(); c.arc(cp.pos[0], cp.pos[1], 260, 0, 7); c.fill(); }
    // líneas
    for (const L of LANES) { c.strokeStyle = '#6b5a3a'; c.lineWidth = 330; this.poly(c, L); c.strokeStyle = '#86704a'; c.lineWidth = 270; this.poly(c, L); }
    // fuentes
    for (let t = 0; t < 2; t++) { const f = FOUNTAIN[t]; c.fillStyle = t ? 'rgba(255,90,90,.25)' : 'rgba(90,150,255,.25)'; c.beginPath(); c.arc(f[0], f[1], 650, 0, 7); c.fill(); c.fillStyle = TEAM_COL[t]; c.beginPath(); c.arc(f[0], f[1], 90, 0, 7); c.fill(); c.strokeStyle = '#fff8'; c.lineWidth = 8; c.stroke(); }
    // paredes
    for (const r of WALL_RECTS) { c.fillStyle = '#163018'; this.rr(c, r[0], r[1], r[2], r[3], 60); c.fill(); this.trees(c, r[0] + 40, r[1] + 40, r[2] - 80, r[3] - 80); }
    for (const w of WALL_CIRCLES) { c.fillStyle = '#163018'; c.beginPath(); c.arc(w[0], w[1], w[2], 0, 7); c.fill(); this.trees(c, w[0] - w[2] * 0.6, w[1] - w[2] * 0.6, w[2] * 1.2, w[2] * 1.2); }
    c.strokeStyle = '#0d1f0f'; c.lineWidth = 160; c.strokeRect(0, 0, MAP, MAP);
    // clic
    if (this.marker && performance.now() - this.marker.t < 500) { const k = (performance.now() - this.marker.t) / 500; c.strokeStyle = this.marker.a ? '#f55' : '#7f7'; c.lineWidth = 4; c.beginPath(); c.arc(this.marker.x, this.marker.y, 30 * (1 - k) + 8, 0, 7); c.stroke(); }
    // visión
    const src: any[] = []; for (const e of this.ents.values()) if (e.tm === this.myTeam && !(e.fl & 128)) src.push({ x: e.x, y: e.y, r: VIS[e.k] || 600 });
    // zonas
    for (const zn of this.view.zn || []) { const [, st, x, y, r, f] = zn; c.fillStyle = st === 'healz' ? 'rgba(120,255,140,.18)' : 'rgba(255,90,30,.18)'; c.strokeStyle = st === 'healz' ? '#8f8' : st === 'meteor' ? '#f60' : '#fa4'; c.lineWidth = 4; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.stroke(); c.beginPath(); c.arc(x, y, r * (1 - f), 0, 7); c.fillStyle = 'rgba(255,200,80,.2)'; c.fill(); }
    // entidades ordenadas por y
    const list = [...this.ents.values()].filter(e => this.visible(e, src)).sort((a, b) => a.y - b.y);
    for (const e of list) this.drawEnt(c, e);
    // proyectiles
    for (const p of this.view.pr || []) this.drawProj(c, p);
    // partículas
    const now = performance.now();
    this.parts = this.parts.filter(p => now - p.t0 < p.life);
    for (const p of this.parts) { const k = (now - p.t0) / p.life; c.globalAlpha = 1 - k; c.strokeStyle = c.fillStyle = p.col;
      if (p.ring) { c.lineWidth = 10 * (1 - k) + 2; c.beginPath(); c.arc(p.x, p.y, p.r * (0.3 + k * 0.7), 0, 7); c.stroke(); }
      else { c.beginPath(); c.arc(p.x + p.vx * k, p.y + p.vy * k, p.r * (1 - k), 0, 7); c.fill(); } }
    c.globalAlpha = 1;
    // apuntado táctil
    const m = this.myEnt();
    if (this.aim && m) { const ab = CHAMPS[m.ex].ab[this.aim.s]; const r = ab.range || 300; c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 3; c.beginPath(); c.arc(m.x, m.y, Math.min(r, 1400), 0, 7); c.stroke();
      const tx = m.x + this.aim.dx * Math.min(r, 1400), ty = m.y + this.aim.dy * Math.min(r, 1400); c.strokeStyle = '#9cf'; c.lineWidth = 50; c.globalAlpha = 0.35; c.beginPath(); c.moveTo(m.x, m.y); c.lineTo(tx, ty); c.stroke(); c.globalAlpha = 1; }
    if (this.hoverQ != null && m && !isTouch) { const ab = CHAMPS[m.ex].ab[this.hoverQ]; if (ab.range) { c.strokeStyle = 'rgba(160,210,255,.4)'; c.lineWidth = 3; c.beginPath(); c.arc(m.x, m.y, Math.min(ab.range, 1500), 0, 7); c.stroke(); } }
    // textos flotantes
    this.texts = this.texts.filter(t => now - t.t0 < 900);
    c.textAlign = 'center'; c.font = 'bold 26px system-ui';
    for (const t of this.texts) { const k = (now - t.t0) / 900; c.globalAlpha = 1 - k; c.fillStyle = t.c; c.strokeStyle = '#000'; c.lineWidth = 4; c.strokeText(t.s, t.x, t.y - k * 60); c.fillText(t.s, t.x, t.y - k * 60); }
    c.globalAlpha = 1;
    c.restore();
    // niebla
    const fc = this.fctx, F = this.fog; fc.globalCompositeOperation = 'source-over'; fc.clearRect(0, 0, F.width, F.height); fc.fillStyle = 'rgba(5,10,20,.62)'; fc.fillRect(0, 0, F.width, F.height);
    fc.globalCompositeOperation = 'destination-out';
    for (const s of src) { const [sx, sy] = this.w2s(s.x, s.y); const r = s.r * z / 4; if (sx / 4 + r < 0 || sy / 4 + r < 0 || sx / 4 - r > F.width || sy / 4 - r > F.height) continue; const rg = fc.createRadialGradient(sx / 4, sy / 4, r * 0.7, sx / 4, sy / 4, r); rg.addColorStop(0, '#000'); rg.addColorStop(1, 'rgba(0,0,0,0)'); fc.fillStyle = rg; fc.beginPath(); fc.arc(sx / 4, sy / 4, r, 0, 7); fc.fill(); }
    c.imageSmoothingEnabled = true; c.drawImage(F, 0, 0, W, H);
    if (mc?.rs) { c.fillStyle = 'rgba(40,40,50,.45)'; c.fillRect(0, 0, W, H); c.fillStyle = '#fff'; c.font = 'bold 28px system-ui'; c.textAlign = 'center'; c.fillText(`Reaparecés en ${mc.rs} s`, W / 2, H * 0.3); }
  }
  hoverQ: number | null = null;
  poly(c: any, pts: number[][]) { c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) c.lineTo(p[0], p[1]); c.stroke(); }
  rr(c: any, x: number, y: number, w: number, h: number, r: number) { c.beginPath(); c.roundRect(x, y, w, h, r); }
  trees(c: any, x: number, y: number, w: number, h: number) {
    for (let i = x; i <= x + w; i += 90) for (let j = y; j <= y + h; j += 90) { const hh = Math.sin(i * 3.1 + j * 7.7) * 1000; const r = hh - Math.floor(hh);
      c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.arc(i + 12, j + 16, 55, 0, 7); c.fill(); c.fillStyle = r > 0.5 ? '#244d26' : '#1f4421'; c.beginPath(); c.arc(i + r * 20, j, 50 + r * 12, 0, 7); c.fill(); c.fillStyle = 'rgba(120,180,90,.18)'; c.beginPath(); c.arc(i + r * 20 - 14, j - 14, 22, 0, 7); c.fill(); }
  }
  bar(c: any, x: number, y: number, w: number, f: number, col: string, h = 9) { c.fillStyle = '#000a'; c.fillRect(x - w / 2 - 2, y - 2, w + 4, h + 4); c.fillStyle = col; c.fillRect(x - w / 2, y, w * Math.max(0, f), h); }
  drawEnt(c: any, e: any) {
    const tc = e.tm === 2 ? '#ddd' : TEAM_COL[e.tm], ally = e.tm === this.myTeam, now = performance.now(), hf = e.hp / e.mhp;
    const dead = e.fl & 128;
    c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(e.x + 6, e.y + 10, (RAD[e.k] || 40) * 1.0, (RAD[e.k] || 40) * 0.55, 0, 0, 7); c.fill();
    if (e.k === 5) { // torre
      if (dead) { c.fillStyle = '#444'; c.beginPath(); c.arc(e.x, e.y, 50, 0, 7); c.fill(); return; }
      c.fillStyle = '#555c66'; c.beginPath(); c.arc(e.x, e.y, 62, 0, 7); c.fill(); c.fillStyle = '#7b8490'; c.fillRect(e.x - 34, e.y - 120, 68, 120); c.fillStyle = tc; c.beginPath(); c.arc(e.x, e.y - 130, 30, 0, 7); c.fill();
      c.fillStyle = '#fff6'; c.beginPath(); c.arc(e.x - 8, e.y - 138, 10, 0, 7); c.fill();
      if (e.fl & 32) { c.strokeStyle = '#fff5'; c.lineWidth = 3; c.beginPath(); c.arc(e.x, e.y - 60, 80, 0, 7); c.stroke(); }
      const me = this.myEnt(); if (me && !ally && Math.hypot(me.x - e.x, me.y - e.y) < 1100) { c.strokeStyle = 'rgba(255,60,60,.35)'; c.lineWidth = 4; c.beginPath(); c.arc(e.x, e.y, 760, 0, 7); c.stroke(); }
      this.bar(c, e.x, e.y - 185, 120, hf, ally ? '#4c9' : '#e44', 10); return;
    }
    if (e.k === 6) { c.fillStyle = dead ? '#333' : '#2a2d33'; c.beginPath(); c.arc(e.x, e.y, 70, 0, 7); c.fill(); if (!dead) { c.strokeStyle = tc; c.lineWidth = 10; c.beginPath(); c.arc(e.x, e.y, 45, now / 500, now / 500 + 4.5); c.stroke(); c.fillStyle = tc; c.beginPath(); c.arc(e.x, e.y, 22, 0, 7); c.fill(); this.bar(c, e.x, e.y - 95, 110, hf, ally ? '#4c9' : '#e44', 9); } return; }
    if (e.k === 7) { c.fillStyle = '#2b2e36'; c.beginPath(); c.arc(e.x, e.y, 115, 0, 7); c.fill(); c.save(); c.translate(e.x, e.y - 40); c.rotate(now / 1500); c.fillStyle = tc; c.beginPath(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; c.lineTo(Math.cos(a) * 70, Math.sin(a) * 70); } c.fill(); c.fillStyle = '#fff7'; c.beginPath(); c.arc(0, 0, 25, 0, 7); c.fill(); c.restore(); this.bar(c, e.x, e.y - 160, 170, hf, ally ? '#4c9' : '#e44', 12); return; }
    const atk = e.fl & 8 ? Math.sin(now / 40) * 4 : 0;
    if (e.k >= 1 && e.k <= 4) { // súbditos
      const r = RAD[e.k]; c.fillStyle = tc; c.strokeStyle = '#0008'; c.lineWidth = 3;
      c.save(); c.translate(e.x, e.y); c.rotate(e.face || 0);
      if (e.k === 1 || e.k === 4) { c.beginPath(); c.rect(-r * 0.8 + atk, -r * 0.8, r * 1.6, r * 1.6); c.fill(); c.stroke(); c.fillStyle = '#ccc'; c.fillRect(r * 0.6 + atk, -4, r * 0.9, 8); }
      else if (e.k === 2) { c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); c.stroke(); c.fillStyle = '#fff'; c.beginPath(); c.arc(r * 0.8, 0, 6, 0, 7); c.fill(); }
      else { c.fillRect(-r, -r * 0.7, r * 2, r * 1.4); c.fillStyle = '#333'; c.fillRect(0, -7, r * 1.3, 14); }
      c.restore(); this.bar(c, e.x, e.y - r - 16, r * 2.2, hf, ally ? '#4c9' : '#e44', 6); return;
    }
    if (e.k === 8) { const M = MONSTERS[e.ex]; const r = M.r; c.fillStyle = M.col; c.strokeStyle = '#000a'; c.lineWidth = 4; c.beginPath(); c.arc(e.x, e.y, r, 0, 7); c.fill(); c.stroke();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(e.x - r * 0.35, e.y - r * 0.2, r * 0.18, 0, 7); c.arc(e.x + r * 0.35, e.y - r * 0.2, r * 0.18, 0, 7); c.fill(); c.fillStyle = '#000'; c.beginPath(); c.arc(e.x - r * 0.35, e.y - r * 0.2, r * 0.08, 0, 7); c.arc(e.x + r * 0.35, e.y - r * 0.2, r * 0.08, 0, 7); c.fill();
      if (M.epic) { c.strokeStyle = '#fd4'; c.lineWidth = 5; c.beginPath(); for (let i = 0; i < 3; i++) { c.moveTo(e.x - r * 0.5 + i * r * 0.5, e.y - r); c.lineTo(e.x - r * 0.3 + i * r * 0.5, e.y - r * 1.4); } c.stroke(); }
      this.bar(c, e.x, e.y - r - 18, r * 2, hf, '#eb4', 7); return; }
    // campeón
    const d = CHAMPS[e.ex], r = 32, isMe = e.id === this.me; const stealth = e.fl & 2;
    if (stealth) c.globalAlpha = 0.4;
    if (isMe) { c.strokeStyle = '#ffe56b'; c.lineWidth = 4; c.beginPath(); c.ellipse(e.x, e.y + 8, 46, 26, 0, 0, 7); c.stroke(); }
    c.strokeStyle = tc; c.lineWidth = 6; c.beginPath(); c.ellipse(e.x, e.y + 8, 40, 22, 0, 0, 7); c.stroke();
    if (e.fl & 16) { c.strokeStyle = '#7cf'; c.lineWidth = 4; c.beginPath(); c.arc(e.x, e.y, 60 + Math.sin(now / 120) * 6, 0, 7); c.stroke(); }
    c.save(); c.translate(e.x, e.y - 10);
    const fa = e.face || 0, fx = Math.cos(fa), fy = Math.sin(fa);
    c.fillStyle = d.col; c.strokeStyle = '#000b'; c.lineWidth = 4; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); c.stroke();
    c.fillStyle = '#0008'; c.beginPath(); c.arc(fx * 12 - 6, fy * 6 - 6, 5, 0, 7); c.arc(fx * 12 + 6, fy * 6 - 6, 5, 0, 7); c.fill();
    c.lineWidth = 5; c.strokeStyle = '#222';
    if (d.id === 'ignea') { c.fillStyle = '#5a2a8a'; c.beginPath(); c.moveTo(-28, -18); c.lineTo(0, -70); c.lineTo(28, -18); c.fill(); c.fillStyle = '#ffb030'; c.beginPath(); c.arc(fx * 40 + atk, fy * 40, 10 + Math.sin(now / 90) * 3, 0, 7); c.fill(); }
    if (d.id === 'vela') { c.strokeStyle = '#a8743a'; c.lineWidth = 5; c.beginPath(); c.arc(fx * 30, fy * 30, 26, fa - 1.3, fa + 1.3); c.stroke(); c.fillStyle = '#2d6a3a'; c.beginPath(); c.arc(0, -22, 20, Math.PI, 0); c.fill(); }
    if (d.id === 'bronn') { c.fillStyle = '#8a7a6a'; c.fillRect(-30, -40, 60, 16); c.fillStyle = '#6d5a42'; c.beginPath(); c.arc(fx * 34 + atk * fx, fy * 34, 18, 0, 7); c.fill(); c.stroke(); }
    if (d.id === 'nyra') { c.strokeStyle = '#ddd'; c.lineWidth = 4; for (const s of [-0.6, 0.6]) { c.beginPath(); c.moveTo(Math.cos(fa + s) * 28, Math.sin(fa + s) * 28); c.lineTo(Math.cos(fa + s * 0.6) * (54 + atk), Math.sin(fa + s * 0.6) * (54 + atk)); c.stroke(); } c.fillStyle = '#3a1a5a'; c.beginPath(); c.arc(0, -8, 30, Math.PI * 1.05, Math.PI * 1.95); c.fill(); }
    if (d.id === 'solenne') { c.strokeStyle = '#fff3a0'; c.lineWidth = 4; c.beginPath(); c.ellipse(0, -42, 22, 8, 0, 0, 7); c.stroke(); c.fillStyle = '#fff'; c.beginPath(); c.arc(fx * 38, fy * 38, 8, 0, 7); c.fill(); }
    if (e.fl & 4) { c.strokeStyle = 'rgba(200,230,255,.8)'; c.lineWidth = 5; c.beginPath(); c.arc(0, 0, r + 9, 0, 7); c.stroke(); }
    if (e.fl & 1) { c.fillStyle = '#ff0'; for (let i = 0; i < 3; i++) { const a = now / 200 + i * 2.1; c.beginPath(); c.arc(Math.cos(a) * 26, -48 + Math.sin(a) * 8, 5, 0, 7); c.fill(); } }
    if (e.fl & 64) { c.fillStyle = 'rgba(120,180,255,.35)'; c.beginPath(); c.arc(0, 0, r + 4, 0, 7); c.fill(); }
    c.restore(); c.globalAlpha = 1;
    const ch = this.view.ch.find((x: any) => x.id === e.id);
    this.bar(c, e.x, e.y - 72, 96, hf, isMe ? '#5d5' : ally ? '#3a9' : '#e33', 11);
    if (ch) { c.fillStyle = '#000b'; c.fillRect(e.x - 70, e.y - 76, 20, 19); c.fillStyle = '#fff'; c.font = 'bold 15px system-ui'; c.textAlign = 'center'; c.fillText(ch.lv, e.x - 60, e.y - 61); c.font = 'bold 16px system-ui'; c.strokeStyle = '#000'; c.lineWidth = 4; c.strokeText(ch.n, e.x, e.y - 82); c.fillText(ch.n, e.x, e.y - 82); }
  }
  drawProj(c: any, p: any) {
    const [, st, x, y, a] = p; c.save(); c.translate(x, y); c.rotate(a);
    const col: any = { fire: '#ff8a2a', ice: '#9ee8ff', big: '#7dff8a', light: '#fff39a', tower0: '#6cf', tower1: '#f66', mini0: '#9cf', mini1: '#f99' };
    let k = col[st] || (st.startsWith('auto') ? CHAMPS[+st.slice(4)].proj || '#fff' : '#fff');
    const big = st === 'big' ? 3 : st === 'fire' || st === 'light' ? 1.8 : st.startsWith('tower') ? 1.6 : 1;
    c.fillStyle = k; c.shadowColor = k; c.shadowBlur = 20; c.beginPath(); c.ellipse(0, 0, 18 * big, 8 * big, 0, 0, 7); c.fill(); c.shadowBlur = 0; c.restore();
  }
  drawMinimap() {
    const c = this.mctx, s = this.mms, k = s / MAP;
    c.fillStyle = '#21452a'; c.fillRect(0, 0, s, s);
    c.lineCap = 'round'; c.strokeStyle = '#3b8db3'; c.lineWidth = 330 * k; c.beginPath(); c.moveTo(RIVER[0][0] * k, RIVER[0][1] * k); c.lineTo(RIVER[2][0] * k, RIVER[2][1] * k); c.stroke();
    c.strokeStyle = '#86704a'; c.lineWidth = 240 * k; for (const L of LANES) { c.beginPath(); L.forEach((p, i) => i ? c.lineTo(p[0] * k, p[1] * k) : c.moveTo(p[0] * k, p[1] * k)); c.stroke(); }
    c.fillStyle = '#122a14'; for (const r of WALL_RECTS) c.fillRect(r[0] * k, r[1] * k, r[2] * k, r[3] * k); for (const w of WALL_CIRCLES) { c.beginPath(); c.arc(w[0] * k, w[1] * k, w[2] * k, 0, 7); c.fill(); }
    const src: any[] = []; for (const e of this.ents.values()) if (e.tm === this.myTeam) src.push({ x: e.x, y: e.y, r: VIS[e.k] || 600 });
    for (const e of this.ents.values()) {
      if (!this.visible(e, src) || (e.k >= 5 && e.fl & 128 && e.k !== 5)) continue;
      const col = e.tm === 2 ? '#eb4' : TEAM_COL[e.tm];
      if (e.k === 0) { c.fillStyle = col; c.strokeStyle = e.id === this.me ? '#ffe56b' : '#000'; c.lineWidth = 2; c.beginPath(); c.arc(e.x * k, e.y * k, s / 32, 0, 7); c.fill(); c.stroke(); }
      else if (e.k >= 5) { if (e.fl & 128) continue; c.fillStyle = col; c.fillRect(e.x * k - 3, e.y * k - 3, e.k === 7 ? 9 : 6, e.k === 7 ? 9 : 6); }
      else { c.fillStyle = col; c.fillRect(e.x * k - 1.5, e.y * k - 1.5, 3, 3); }
    }
    c.strokeStyle = '#fff'; c.lineWidth = 1; c.strokeRect((this.cx - innerWidth / 2 / this.z) * k, (this.cy - innerHeight / 2 / this.z) * k, innerWidth / this.z * k, innerHeight / this.z * k);
  }
  // ---------- efectos ----------
  onFx(f: any) {
    const now = performance.now(), mine = f.to === this.me || f.id === this.me;
    const P = (o: any) => this.parts.push({ t0: now, life: 500, r: 20, vx: 0, vy: 0, ...o });
    switch (f.t) {
      case 'dmg': if (f.to === this.me || f.vic === this.me) this.texts.push({ t0: now, x: f.x + (Math.random() - 0.5) * 30, y: f.y, s: f.s, c: f.vic === this.me ? '#f55' : f.c }); break;
      case 'txt': this.texts.push({ t0: now, ...f }); break;
      case 'gold': if (f.to === this.me) { this.texts.push({ t0: now, x: f.x, y: f.y - 30, s: '+' + f.s + ' 🪙', c: '#fd4' }); sfx('gold'); } break;
      case 'nova': P({ x: f.x, y: f.y, r: f.r, ring: 1, life: 450, col: f.s === 'healz' || f.s === 'aurora' ? '#9f9' : f.s === 'quake' ? '#c9a26b' : f.s === 'spin' ? '#c8f' : '#f80' }); if (f.s === 'meteor' || f.s === 'quake') sfx('boom'); break;
      case 'flash': P({ x: f.x, y: f.y, r: 60, ring: 1, col: '#ff8', life: 350 }); break;
      case 'heal': P({ x: f.x, y: f.y, r: 120, ring: 1, col: '#6f6' }); break;
      case 'hit': for (let i = 0; i < 6; i++) P({ x: f.x, y: f.y, r: 10, vx: (Math.random() - 0.5) * 120, vy: (Math.random() - 0.5) * 120, col: '#fd8' }); break;
      case 'melee': P({ x: f.x, y: f.y, r: 26, ring: 1, col: '#fff', life: 200 }); break;
      case 'slash': P({ x: f.x, y: f.y, r: f.big ? 120 : 70, ring: 1, col: '#c8f', life: 300 }); break;
      case 'boom': for (let i = 0; i < 24; i++) P({ x: f.x, y: f.y - 60, r: 30, vx: (Math.random() - 0.5) * 500, vy: (Math.random() - 0.5) * 500, col: i % 2 ? '#f80' : '#fd4', life: 900 }); sfx('boom'); break;
      case 'kill': this.addFeed(`<b style="color:${TEAM_COL[f.kt]}">${esc(f.k)}</b> eliminó a <b style="color:${TEAM_COL[1 - f.kt]}">${esc(f.v)}</b>`); sfx(f.vid === this.me ? 'death' : 'kill'); break;
      case 'ann': this.addFeed(`<span style="color:${TEAM_COL[f.tm]}">${esc(f.s)}</span>`); break;
      case 'lvl': if (mine) { sfx('lvl'); this.texts.push({ t0: now, x: this.myEnt()?.x || 0, y: (this.myEnt()?.y || 0) - 100, s: '¡Subiste de nivel!', c: '#ffe56b' }); } break;
      case 'snd': if (mine) sfx(f.s); break;
      case 'win': this.ended = true; sfx(f.w === this.myTeam ? 'win' : 'death'); const o = $('#endov'); o.style.display = 'flex'; $('#endtxt').textContent = f.w === this.myTeam ? '¡VICTORIA!' : 'DERROTA'; $('#endtxt').style.color = f.w === this.myTeam ? '#ffe56b' : '#f66'; break;
    }
  }
  addFeed(h: string) { const d = document.createElement('div'); d.innerHTML = h; $('#feed').prepend(d); setTimeout(() => d.remove(), 7000); while ($('#feed').children.length > 5) $('#feed').lastChild!.remove(); }
  // ---------- entrada ----------
  hoverEnemy(wx: number, wy: number) { let b = null, bd = 1e9; for (const e of this.ents.values()) { if (e.tm === this.myTeam || e.fl & 128 || e.fl & 2) continue; const d = Math.hypot(e.x - wx, e.y - wy); if (d < (RAD[e.k] || 50) + 30 && d < bd) { bd = d; b = e; } } return b; }
  castKey(s: number) {
    const m = this.myEnt(); if (!m) return; const ab = CHAMPS[m.ex].ab[s]; const h = this.hoverEnemy(this.mouse.wx, this.mouse.wy);
    this.send({ c: 'q', s, x: this.mouse.wx, y: this.mouse.wy, id: ab.t === 'unit' ? h?.id : undefined });
  }
  bindInput() {
    const cv = this.cv;
    cv.addEventListener('contextmenu', e => e.preventDefault());
    addEventListener('mousemove', e => { this.mouse.x = e.clientX; this.mouse.y = e.clientY; });
    cv.addEventListener('mousedown', e => {
      if (isTouch && (e as any).sourceCapabilities?.firesTouchEvents) return;
      [this.mouse.wx, this.mouse.wy] = this.s2w(e.clientX, e.clientY);
      const { wx, wy } = this.mouse;
      if (e.button === 2) { const h = this.hoverEnemy(wx, wy); if (h) { this.send({ c: 'a', id: h.id }); this.marker = { x: h.x, y: h.y, t: performance.now(), a: 1 }; } else { this.send({ c: 'm', x: wx, y: wy }); this.marker = { x: wx, y: wy, t: performance.now() }; this.rmbDown = true; this.lastRmb = performance.now(); } }
      else if (e.button === 0 && this.aMode) { this.send({ c: 'am', x: wx, y: wy }); this.marker = { x: wx, y: wy, t: performance.now(), a: 1 }; this.aMode = false; cv.style.cursor = ''; }
    });
    addEventListener('mouseup', e => { if (e.button === 2) this.rmbDown = false; });
    addEventListener('keydown', e => {
      if ((e.target as any).tagName === 'INPUT') return;
      const k = e.key.toLowerCase(); this.keys[k] = true;
      const qi = 'qwer'.indexOf(k);
      if (qi >= 0 && k.length === 1) { e.preventDefault(); if (e.ctrlKey || e.altKey) this.send({ c: 'l', s: qi }); else this.castKey(qi); return; }
      if (k === 'tab') { e.preventDefault(); $('#score').style.display = 'block'; this.renderScore(); }
      if (k === 'd') this.send({ c: 'sp', s: 0, x: this.mouse.wx, y: this.mouse.wy });
      if (k === 'f') this.send({ c: 'sp', s: 1 });
      if (k === 'b') this.send({ c: 'r' });
      if (k === 's') this.send({ c: 's' });
      if (k === 'a') { this.aMode = true; cv.style.cursor = 'crosshair'; }
      if (k === 'p') this.toggleShop();
      if (k === 'y') this.locked = !this.locked;
      if (k === 'escape') { this.shopOpen = false; $('#shop').style.display = 'none'; this.aMode = false; cv.style.cursor = ''; }
    });
    addEventListener('keyup', e => { const k = e.key.toLowerCase(); this.keys[k] = false; if (k === 'tab') $('#score').style.display = 'none'; });
    const mmClick = (e: MouseEvent) => { const r = this.mm.getBoundingClientRect(); const wx = (e.clientX - r.left) / r.width * MAP, wy = (e.clientY - r.top) / r.height * MAP;
      if (e.button === 2) this.send({ c: 'm', x: wx, y: wy }); else { this.locked = false; this.cx = wx; this.cy = wy; } };
    this.mm.addEventListener('mousedown', mmClick); this.mm.addEventListener('contextmenu', e => e.preventDefault());
    if (isTouch) this.bindTouch();
  }
  bindTouch() {
    document.body.classList.add('touch');
    const joy = $('#joy'), knob = $('#knob'); let jid: number | null = null, jx = 0, jy = 0, lastJ = 0, jdx = 0, jdy = 0;
    const zone = $('#joyzone');
    zone.addEventListener('touchstart', e => { const t = e.changedTouches[0]; jid = t.identifier; jx = t.clientX; jy = t.clientY; joy.style.display = 'block'; joy.style.left = jx - 60 + 'px'; joy.style.top = jy - 60 + 'px'; knob.style.transform = ''; e.preventDefault(); }, { passive: false });
    zone.addEventListener('touchmove', e => { for (const t of Array.from(e.changedTouches)) if (t.identifier === jid) { let dx = t.clientX - jx, dy = t.clientY - jy; const l = Math.hypot(dx, dy); if (l > 50) { dx *= 50 / l; dy *= 50 / l; } knob.style.transform = `translate(${dx}px,${dy}px)`; jdx = dx / 50; jdy = dy / 50;
      if (performance.now() - lastJ > 90 && Math.hypot(jdx, jdy) > 0.25) { lastJ = performance.now(); this.send({ c: 'j', dx: jdx, dy: jdy }); } } e.preventDefault(); }, { passive: false });
    const end = (e: TouchEvent) => { for (const t of Array.from(e.changedTouches)) if (t.identifier === jid) { jid = null; joy.style.display = 'none'; this.send({ c: 'j', dx: 0, dy: 0 }); jdx = jdy = 0; } };
    zone.addEventListener('touchend', end); zone.addEventListener('touchcancel', end);
    setInterval(() => { if (jid !== null && Math.hypot(jdx, jdy) > 0.25) this.send({ c: 'j', dx: jdx, dy: jdy }); }, 400);
    let atkT: any = null;
    const atk = $('#t-atk');
    atk.addEventListener('touchstart', e => { e.preventDefault(); this.send({ c: 'aa', x: jdx, y: jdy }); atkT = setInterval(() => this.send({ c: 'aa', x: jdx, y: jdy }), 300); atk.classList.add('on'); }, { passive: false });
    const ae = () => { clearInterval(atkT); atk.classList.remove('on'); }; atk.addEventListener('touchend', ae); atk.addEventListener('touchcancel', ae);
    document.querySelectorAll('.tsk').forEach((b: any) => {
      const s = +b.dataset.s; let sx = 0, sy = 0;
      b.addEventListener('touchstart', (e: TouchEvent) => { e.preventDefault(); if ((e.target as HTMLElement).classList.contains('lvup')) { this.send({ c: 'l', s }); return; } const t = e.changedTouches[0]; sx = t.clientX; sy = t.clientY; this.aim = { s, dx: 0, dy: 0, act: false }; }, { passive: false });
      b.addEventListener('touchmove', (e: TouchEvent) => { e.preventDefault(); if (!this.aim) return; const t = e.changedTouches[0]; const dx = t.clientX - sx, dy = t.clientY - sy, l = Math.hypot(dx, dy); if (l > 20) { this.aim.dx = dx / l; this.aim.dy = dy / l; this.aim.act = true; this.aim.f = Math.min(1, l / 120); } }, { passive: false });
      b.addEventListener('touchend', (e: TouchEvent) => { e.preventDefault(); if (!this.aim) return; const m = this.myEnt(); const a = this.aim; this.aim = null; if (!m) return;
        if (a.act) { const ab = CHAMPS[m.ex].ab[s]; const r = Math.min(ab.range || 300, 1400) * (ab.t === 'point' && s !== 3 ? Math.max(0.35, a.f) : 1); this.send({ c: 'q', s, x: m.x + a.dx * r, y: m.y + a.dy * r }); } else this.send({ c: 'q', s }); }, { passive: false });
    });
    $('#t-d').addEventListener('touchstart', e => { e.preventDefault(); const m = this.myEnt(); if (m) this.send({ c: 'sp', s: 0, x: m.x + jdx * 420, y: m.y + jdy * 420 }); }, { passive: false });
    $('#t-f').addEventListener('touchstart', e => { e.preventDefault(); this.send({ c: 'sp', s: 1 }); }, { passive: false });
    $('#t-b').addEventListener('touchstart', e => { e.preventDefault(); this.send({ c: 'r' }); }, { passive: false });
    $('#t-tab').addEventListener('touchstart', e => { e.preventDefault(); const s = $('#score'); s.style.display = s.style.display === 'block' ? 'none' : 'block'; this.renderScore(); }, { passive: false });
    this.mm.addEventListener('touchstart', e => { e.preventDefault(); const r = this.mm.getBoundingClientRect(), t = e.changedTouches[0]; this.send({ c: 'm', x: (t.clientX - r.left) / r.width * MAP, y: (t.clientY - r.top) / r.height * MAP }); }, { passive: false });
  }
  // ---------- HUD ----------
  buildHud() {
    const sk = $('#skills'); sk.innerHTML = '';
    for (let i = 0; i < 6; i++) { const b = document.createElement('div'); b.className = 'sk'; b.innerHTML = `<span class="key">${i < 4 ? SK[i] : SPELLS[i - 4].k}</span><span class="ic"></span><div class="cdv"></div><span class="cdt"></span>${i < 4 ? '<span class="lvup">+</span><span class="pips"></span>' : ''}`;
      if (!isTouch) { b.addEventListener('mouseenter', () => { this.hoverQ = i < 4 ? i : null; this.tip(i); }); b.addEventListener('mouseleave', () => { this.hoverQ = null; $('#tip').style.display = 'none'; }); }
      b.addEventListener('click', e => { if ((e.target as HTMLElement).classList.contains('lvup')) this.send({ c: 'l', s: i }); else if (i < 4) this.castKey(i); else this.send({ c: 'sp', s: i - 4, x: this.mouse.wx, y: this.mouse.wy }); });
      sk.appendChild(b); }
    $('#shopbtn').onclick = () => this.toggleShop(); $('#shopclose').onclick = () => this.toggleShop();
    $('#recallbtn').onclick = () => this.send({ c: 'r' });
    $('#endbtn').onclick = () => { location.href = location.pathname; };
    const sh = $('#shoplist'); sh.innerHTML = '';
    ITEMS.forEach((it, i) => { const d = document.createElement('div'); d.className = 'item'; d.innerHTML = `<span class="iic">${it.i}</span><b>${it.n}</b><small>${statTxt(it.s)}</small><span class="cost">🪙 ${it.c}</span>`; d.onclick = () => this.send({ c: 'b', i }); sh.appendChild(d); });
  }
  tip(i: number) { const ch = this.myCh(); if (!ch) return; const t = $('#tip'); const d = CHAMPS[ch.d];
    if (i < 4) { const ab = d.ab[i]; const rk = ch.rk[i]; t.innerHTML = `<b>${ab.n}</b> (${SK[i]}) — rango ${rk}/${i === 3 ? 3 : 5}<br>${ab.d}<br><small>Enfriamiento: ${ab.cd[Math.max(0, rk - 1)]} s · Maná: ${ab.cost[Math.max(0, rk - 1)]}${i === 3 ? ' · Se desbloquea en nivel 6' : ''}</small><br><small>Ctrl+${SK[i]} o el botón + para subirla</small>`; }
    else t.innerHTML = `<b>${SPELLS[i - 4].n}</b> (${SPELLS[i - 4].k})<br>${i === 4 ? 'Te teletransporta una distancia corta hacia el cursor.' : 'Te cura a vos y al aliado más herido cercano, y te da velocidad.'}<br><small>Enfriamiento: ${SPELLS[i - 4].cd} s</small>`;
    t.style.display = 'block'; }
  toggleShop() { this.shopOpen = !this.shopOpen; $('#shop').style.display = this.shopOpen ? 'flex' : 'none'; }
  updateHud() {
    const ch = this.myCh(); if (!ch) return; const d = CHAMPS[ch.d]; const e = this.myEnt();
    const set = (id: string, v: string) => { if (this.hudCache[id] !== v) { this.hudCache[id] = v; $(id).innerHTML = v; } };
    set('#port', `<div class="pf" style="background:${d.col}">${d.name[0]}</div><span class="plv">${ch.lv}</span>`);
    const hp = e ? e.hp : 0, mhp = e ? e.mhp : 1;
    ($('#hpb') as any).style.width = (hp / mhp * 100) + '%'; set('#hpt', `${Math.max(0, hp)} / ${mhp}`);
    ($('#mpb') as any).style.width = (ch.mp / ch.mmp * 100) + '%'; set('#mpt', `${ch.mp} / ${ch.mmp}`);
    ($('#xpb') as any).style.width = (ch.lv >= 18 ? 100 : ch.xp / ch.xn * 100) + '%';
    set('#gold', `🪙 ${ch.g}`);
    set('#stats', `⚔️ ${ch.ad} ✨ ${ch.ap} 🛡️ ${ch.ar} 🔰 ${ch.mr} ⏱️ ${ch.as} 👟 ${ch.ms}${ch.bf.length ? '<br>' + ch.bf.map((b: string) => BUFFN[b] || '').join(' ') : ''}`);
    const sks = document.querySelectorAll('#skills .sk, .tsk');
    sks.forEach((b: any) => {
      const i = b.dataset.s != null ? +b.dataset.s : Array.from(b.parentNode.children).indexOf(b);
      const isAb = i < 4; const cd = isAb ? ch.cd[i] : ch.scd[i - 4]; const max = isAb ? d.ab[i].cd[Math.max(0, ch.rk[i] - 1)] : SPELLS[i - 4].cd;
      const ic = b.querySelector('.ic'); const icTxt = isAb ? d.ab[i].n.split(' ').map((w: string) => w[0]).join('').slice(0, 2).toUpperCase() : SPELLS[i - 4].i;
      if (ic.textContent !== icTxt) ic.textContent = icTxt;
      b.classList.toggle('locked', isAb && !ch.rk[i]); b.classList.toggle('nomana', isAb && ch.rk[i] > 0 && ch.mp < d.ab[i].cost[ch.rk[i] - 1]);
      const cdv = b.querySelector('.cdv'); cdv.style.height = cd > 0 ? Math.min(100, cd / max * 100) + '%' : '0';
      const ct = cd > 0 ? (cd < 10 ? cd.toFixed(1) : Math.ceil(cd) + '') : ''; const cte = b.querySelector('.cdt'); if (cte.textContent !== ct) cte.textContent = ct;
      if (isAb) { const lv = b.querySelector('.lvup'); const can = ch.sp > 0 && ch.rk[i] < (i === 3 ? 3 : 5) && (i === 3 ? ch.lv >= [6, 11, 16][ch.rk[3]] : ch.rk[i] < Math.ceil(ch.lv / 2)); lv.style.display = can ? 'block' : 'none';
        const pp = b.querySelector('.pips'); const pt = '●'.repeat(ch.rk[i]) + '○'.repeat((i === 3 ? 3 : 5) - ch.rk[i]); if (pp.textContent !== pt) pp.textContent = pt; }
    });
    set('#items', Array.from({ length: 6 }, (_, k) => ch.it[k] != null ? `<div class="is" data-k="${k}" title="${ITEMS[ch.it[k]].n} (clic para vender en la base)">${ITEMS[ch.it[k]].i}</div>` : '<div class="is"></div>').join(''));
    document.querySelectorAll('#items .is[data-k]').forEach((x: any) => x.onclick = () => this.send({ c: 'sl', i: +x.dataset.k }));
    const t = this.view.t || 0; set('#top', `<span style="color:${TEAM_COL[0]}">${this.view.sc?.[0] ?? 0}</span> ⚔️ <span style="color:${TEAM_COL[1]}">${this.view.sc?.[1] ?? 0}</span> &nbsp; ⏱️ ${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')} &nbsp; <small>${ch.k}/${ch.de}/${ch.a} · ${ch.cs} súbditos</small>`);
    set('#recall', ch.rc > 0 ? `Volviendo a la base… ${ch.rc.toFixed(1)} s` : ''); $('#recall').style.display = ch.rc > 0 ? 'block' : 'none';
    const inBase = e && Math.hypot(e.x - FOUNTAIN[this.myTeam][0], e.y - FOUNTAIN[this.myTeam][1]) < 650 || ch.rs > 0;
    set('#shopnote', inBase ? 'Estás en la base: podés comprar y vender (clic en un objeto tuyo para venderlo al 70%).' : 'Solo podés comprar en tu base (fuente) o mientras estás muerto. Volvé con B.');
    $('#shopbtn').classList.toggle('glow', !!inBase && ch.g >= 300);
    if (($('#score') as any).style.display === 'block' && Math.random() < 0.1) this.renderScore();
  }
  renderScore() {
    const rows = (tm: number) => this.view.ch.filter((c: any) => c.tm === tm).map((c: any) => `<tr${c.id === this.me ? ' class="me"' : ''}><td><span class="dot" style="background:${CHAMPS[c.d].col}"></span>${esc(c.n)}${c.bot ? ' 🤖' : ''}</td><td>${CHAMPS[c.d].name}</td><td>${c.lv}</td><td>${c.k}/${c.de}/${c.a}</td><td>${c.cs}</td><td>${c.it.map((i: number) => ITEMS[i].i).join('')}</td><td>${c.rs ? '💀 ' + c.rs + 's' : ''}</td></tr>`).join('');
    $('#score').innerHTML = [0, 1].map(tm => `<h3 style="color:${TEAM_COL[tm]}">Equipo ${TEAM_NAMES[tm]} — ${this.view.sc?.[tm] ?? 0} asesinatos${this.view.dr?.[tm] ? ' · 🐉×' + this.view.dr[tm] : ''}</h3><table><tr><th>Jugador</th><th>Campeón</th><th>Nv</th><th>KDA</th><th>Súbd.</th><th>Objetos</th><th></th></tr>${rows(tm)}</table>`).join('');
  }
}
const BUFFN: any = { azul: '🔵 Escarcha', roja: '🔴 Ígneo', coloso: '🟣 Coloso', rafaga: '💨 Ráfaga', stealth: '🌑 Invisible', speed: '👟 Rápido' };
const SN: any = { ad: 'daño de ataque', ap: 'poder de habilidad', as: 'vel. de ataque', hp: 'vida', mp: 'maná', ar: 'armadura', mr: 'resist. mágica', ms: 'velocidad', ls: 'robo de vida', crit: 'crítico', cdr: 'reducción de enfriamiento' };
export const statTxt = (s: any) => Object.keys(s).map(k => `+${['as', 'ls', 'crit', 'cdr'].includes(k) ? Math.round(s[k] * 100) + '%' : s[k]} ${SN[k]}`).join(', ');
export const esc = (s: string) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' } as any)[c]);
const me = () => null;
