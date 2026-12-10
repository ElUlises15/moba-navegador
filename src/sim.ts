import { CHAMPS, ITEMS, MINIONS, MONSTERS, CAMPS, LANES, BLUE_TOWERS, BLUE_INHIB, BLUE_NEXUS_TOWERS, NEXUS, FOUNTAIN, refl, xpNeed, SPELLS, BOT_BUILD, TEAM_NAMES } from './data';
import { findPath, walkable, nearestWalkable } from './map';

export const DT = 0.05; // 20 ticks por segundo
const dist = (a: any, b: any) => Math.hypot(a.x - b.x, a.y - b.y);
const KIND: any = { champ: 0, melee: 1, caster: 2, siege: 3, super: 4, tower: 5, inhib: 6, nexus: 7, monster: 8 };

export class Sim {
  t = 0; nid = 1; units: any[] = []; proj: any[] = []; zones: any[] = []; fx: any[] = [];
  champs: any[] = []; camps: any[] = []; winner = -1; score = [0, 0]; nextWave = 15; wave = 0; draco = [0, 0];
  constructor(slots: any[]) {
    // estructuras
    for (let team = 0; team < 2; team++) {
      const P = (p: number[]) => team ? refl(p) : p;
      for (let lane = 0; lane < 3; lane++) {
        const src = team ? 2 - lane : lane;
        BLUE_TOWERS[src].forEach((p, tier) => this.add({ kind: 'tower', team, ...xy(P(p)), r: 70, hp: [3600, 3400, 3200][tier], ad: 170, range: 760, as: 0.83, ar: 40, mr: 40, lane, tier }));
        this.add({ kind: 'inhib', team, ...xy(P(BLUE_INHIB[src])), r: 70, hp: 3000, ar: 20, mr: 20, lane, tier: 3 });
      }
      BLUE_NEXUS_TOWERS.forEach(p => this.add({ kind: 'tower', team, ...xy(P(p)), r: 70, hp: 2800, ad: 180, range: 760, as: 0.83, ar: 40, mr: 40, lane: -1, tier: 4 }));
      this.add({ kind: 'nexus', team, ...xy(NEXUS[team]), r: 110, hp: 5500, ar: 0, mr: 0, tier: 5 });
    }
    CAMPS.forEach((c, i) => this.camps.push({ i, ...c, respT: c.first ?? 60, alive: [] }));
    slots.forEach((s, i) => { if (s) this.addChamp(s, i); });
  }
  add(o: any) {
    const u = { id: this.nid++, maxHp: o.hp, ar: 0, mr: 0, atkCd: 0, slowT: 0, slow: 0, stunT: 0, rootT: 0, shield: 0, shieldT: 0, lastAtk: -9, buffs: {}, ...o };
    this.units.push(u); return u;
  }
  addChamp(s: any, slot: number) {
    const team = slot < 5 ? 0 : 1, def = CHAMPS[s.champ];
    const c = this.add({ kind: 'champ', team, slot, name: s.name, ctrl: s.human ? 'human' : 'bot', di: s.champ, def, ...xy(FOUNTAIN[team]), r: 32,
      hp: def.hp, level: 1, xp: 0, gold: 500, ranks: [0, 0, 0, 0], cds: [0, 0, 0, 0], scd: [0, 0], items: [] as number[], k: 0, d: 0, a: 0, cs: 0, sp: 1,
      order: null, path: [], recallT: 0, respT: 0, dead: false, dmgBy: {}, botT: 0, lane: [0, 1, 2, 2, 1][slot % 5], wantMp: 0 });
    c.x += (slot % 5 - 2) * 40; this.recalc(c); c.hp = c.maxHp; c.mp = c.maxMp; this.champs.push(c); return c;
  }
  recalc(c: any) {
    const d = c.def, L = c.level - 1, s: any = { ad: 0, ap: 0, as: 0, hp: 0, mp: 0, ar: 0, mr: 0, ms: 0, ls: 0, crit: 0, cdr: 0 };
    for (const i of c.items) for (const k in ITEMS[i].s) s[k] += ITEMS[i].s[k];
    if (c.buffs.coloso) { s.ad += 30; s.ap += 50; }
    if (c.buffs.azul) s.cdr += 0.1;
    const oldMax = c.maxHp || 1;
    c.maxHp = d.hp + d.hpL * L + s.hp; c.maxMp = d.mp + d.mpL * L + s.mp;
    c.baseAd = d.ad + d.adL * L; c.ad = c.baseAd + s.ad; c.ap = s.ap; c.ar = d.ar + d.arL * L + s.ar; c.mr = d.mr + d.mrL * L + s.mr;
    c.as = d.as * (1 + d.asL * L + s.as + (c.buffs.rafaga ? 0.4 + 0.1 * c.ranks[0] : 0)); c.ms = d.ms + s.ms; c.ls = s.ls; c.crit = s.crit; c.cdr = Math.min(0.4, s.cdr); c.range = d.range;
    if (c.hp) c.hp = Math.min(c.maxHp, c.hp * c.maxHp / oldMax);
  }
  ev(e: any) { this.fx.push(e); }
  // ---------- comandos ----------
  cmd(c: any, m: any) {
    if (!c || this.winner >= 0) return;
    if (m.c === 'b') return this.buy(c, m.i);
    if (m.c === 'sl') return this.sell(c, m.i);
    if (m.c === 'l') return this.levelUp(c, m.s);
    if (c.dead) return;
    const cc = c.stunT > 0;
    switch (m.c) {
      case 'm': if (cc) return; c.order = { t: 'move' }; c.path = findPath(c.x, c.y, m.x, m.y); c.recallT = 0; break;
      case 'am': if (cc) return; c.order = { t: 'amove', x: m.x, y: m.y }; c.path = findPath(c.x, c.y, m.x, m.y); c.recallT = 0; break;
      case 'a': { const u = this.byId(m.id); if (u && u.team !== c.team && !u.dead) { c.order = { t: 'attack', id: u.id }; c.recallT = 0; } break; }
      case 'aa': { const u = this.autoTarget(c, c.range + 350, m.x, m.y); if (u) { c.order = { t: 'attack', id: u.id }; c.recallT = 0; } break; }
      case 'j': { if (cc) return; const l = Math.hypot(m.dx, m.dy); if (l < 0.1) { if (c.order?.t === 'joy') c.order = null; c.path = []; } else { c.order = { t: 'joy', dx: m.dx / l, dy: m.dy / l }; c.path = []; c.recallT = 0; } break; }
      case 's': c.order = null; c.path = []; break;
      case 'r': if (!cc) { c.order = null; c.path = []; c.recallT = 8; this.ev({ t: 'snd', s: 'recall', id: c.id }); } break;
      case 'q': this.cast(c, m.s, m); break;
      case 'sp': this.spell(c, m.s, m); break;
    }
  }
  autoTarget(c: any, range: number, ax?: number, ay?: number) {
    let best = null, bs = 1e9;
    for (const u of this.units) {
      if (u.dead || u.team === c.team || u.buffs.stealth || this.invuln(u)) continue;
      const d = dist(c, u); if (d > range + u.r) continue;
      let s = d; if (u.kind === 'champ') s -= 250; if (u.kind !== 'champ' && u.kind !== 'tower' && u.hp < c.ad * 1.1) s -= 400;
      if (ax != null && ay != null && (ax || ay)) { const l = Math.hypot(ax, ay); const dot = ((u.x - c.x) * ax + (u.y - c.y) * ay) / (l * (d || 1)); s -= dot * 200; }
      if (s < bs) { bs = s; best = u; }
    }
    return best;
  }
  byId(id: number) { return this.units.find(u => u.id === id); }
  levelUp(c: any, s: number) {
    if (c.sp <= 0) return; const max = s === 3 ? 3 : 5;
    if (c.ranks[s] >= max) return;
    if (s === 3 && c.level < [6, 11, 16][c.ranks[3]]) return;
    if (s < 3 && c.ranks[s] >= Math.ceil(c.level / 2)) return;
    c.ranks[s]++; c.sp--;
  }
  inFountain(c: any) { return Math.hypot(c.x - FOUNTAIN[c.team][0], c.y - FOUNTAIN[c.team][1]) < 650; }
  buy(c: any, i: number) {
    const it = ITEMS[i]; if (!it || (!this.inFountain(c) && !c.dead) || c.gold < it.c || c.items.length >= 6) return;
    if (it.uniq && c.items.includes(i)) return;
    c.gold -= it.c; c.items.push(i); this.recalc(c); this.ev({ t: 'snd', s: 'buy', id: c.id });
  }
  sell(c: any, idx: number) {
    if ((!this.inFountain(c) && !c.dead) || idx >= c.items.length) return;
    c.gold += Math.floor(ITEMS[c.items[idx]].c * 0.7); c.items.splice(idx, 1); this.recalc(c);
  }
  spell(c: any, s: number, m: any) {
    if (c.scd[s] > 0 || c.stunT > 0) return;
    if (s === 0) {
      let dx = (m.x ?? c.x) - c.x, dy = (m.y ?? c.y) - c.y; let l = Math.hypot(dx, dy);
      if (l < 1) { const o = c.order?.t === 'joy' ? c.order : { dx: c.team ? -1 : 1, dy: c.team ? 1 : -1 }; dx = o.dx; dy = o.dy; l = Math.hypot(dx, dy); }
      const r = Math.min(420, l); const [nx, ny] = nearestWalkable(c.x + dx / l * r, c.y + dy / l * r);
      this.ev({ t: 'flash', x: c.x, y: c.y }); c.x = nx; c.y = ny; this.ev({ t: 'flash', x: nx, y: ny }); c.path = c.order?.t === 'joy' ? [] : c.path;
    } else {
      const amt = 90 + 15 * c.level;
      this.heal(c, amt); c.buffs.speed = Math.max(c.buffs.speed || 0, 1.5); c.speedAmt = 0.3;
      const al = this.champs.filter(o => o !== c && !o.dead && o.team === c.team && dist(o, c) < 850).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
      if (al) this.heal(al, amt);
      this.ev({ t: 'heal', x: c.x, y: c.y });
    }
    c.scd[s] = SPELLS[s].cd; c.recallT = 0;
  }
  heal(u: any, a: number) { if (u.dead) return; u.hp = Math.min(u.maxHp, u.hp + a); this.ev({ t: 'txt', x: u.x, y: u.y - 40, s: '+' + Math.round(a), c: '#6f6' }); }
  invuln(u: any) {
    if (u.kind === 'tower' || u.kind === 'inhib') {
      if (u.tier === 0) return false;
      if (u.tier <= 3) return this.units.some(o => o.kind === 'tower' && o.team === u.team && o.lane === u.lane && o.tier === u.tier - 1 && !o.dead);
      if (u.tier === 4) return !this.units.some(o => o.kind === 'inhib' && o.team === u.team && o.dead);
    }
    if (u.kind === 'nexus') return this.units.some(o => o.kind === 'tower' && o.tier === 4 && o.team === u.team && !o.dead);
    return false;
  }
  // ---------- habilidades ----------
  cast(c: any, s: number, m: any) {
    const ab = c.def.ab[s], rk = c.ranks[s];
    if (!rk || c.cds[s] > 0 || c.stunT > 0) return;
    const cost = ab.cost[rk - 1]; if (c.mp < cost) return;
    let tx = m.x, ty = m.y, tgt: any = null;
    if (tx == null) { const a = this.autoTarget(c, Math.max(ab.range, 500) + 100); if (a) { tx = a.x; ty = a.y; } else { const o = c.order?.t === 'joy' ? c.order : null; tx = c.x + (o ? o.dx : 0) * 300; ty = c.y + (o ? o.dy : 0) * 300; } }
    if (ab.t === 'unit') {
      tgt = m.id ? this.byId(m.id) : null;
      if (!tgt || tgt.team === c.team || tgt.dead) { let bd = 1e9; for (const u of this.units) { if (u.dead || u.team === c.team || u.buffs.stealth || u.kind === 'tower' || u.kind === 'inhib' || u.kind === 'nexus') continue; const d = Math.hypot(u.x - tx, u.y - ty) + (u.kind === 'champ' ? -100 : 0); if (d < bd && dist(u, c) < ab.range + 250) { bd = d; tgt = u; } } }
      if (!tgt || dist(tgt, c) > ab.range + tgt.r + 30) return;
    }
    let dx = tx - c.x, dy = ty - c.y, l = Math.hypot(dx, dy) || 1; const nx = dx / l, ny = dy / l;
    const r = Math.min(l, ab.range); const px = c.x + nx * r, py = c.y + ny * r;
    c.mp -= cost; c.cds[s] = ab.cd[rk - 1] * (1 - c.cdr); c.recallT = 0; c.buffs.stealth = 0;
    this.ev({ t: 'snd', s: s === 3 ? 'ult' : 'cast', id: c.id, x: c.x, y: c.y });
    const AP = c.ap, AD = c.ad, bAD = c.ad - c.baseAd, R = rk - 1;
    const key = c.def.id + s;
    switch (key) {
      case 'ignea0': this.shot(c, nx, ny, 950, 1300, 55, 'fire', u => this.dmg(c, u, [80, 125, 170, 215, 260][R] + 0.6 * AP, 'm')); break;
      case 'ignea1': this.zone(c, px, py, 220, 0.7, 'firez', u => { this.dmg(c, u, [70, 110, 150, 190, 230][R] + 0.5 * AP, 'm'); this.slowU(u, 0.35, 1.5); }); break;
      case 'ignea2': this.blink(c, px, py); break;
      case 'ignea3': this.zone(c, px, py, 380, 1.0, 'meteor', u => this.dmg(c, u, [250, 375, 500][R] + 0.9 * AP, 'm')); break;
      case 'vela0': c.buffs.rafaga = 4; this.recalc(c); break;
      case 'vela1': this.shot(c, nx, ny, 1150, 1700, 50, 'ice', u => { this.dmg(c, u, [60, 100, 140, 180, 220][R] + 0.9 * AD, 'p'); this.slowU(u, 0.4, 2); }); break;
      case 'vela2': this.dash(c, nx, ny, r, 1400); break;
      case 'vela3': this.shot(c, nx, ny, 4000, 2100, 90, 'big', u => { this.dmg(c, u, [250, 400, 550][R] + 1.0 * bAD + 0.5 * AD, 'p'); u.stunT = Math.max(u.stunT, 1.2); }, true); break;
      case 'bronn0': this.dash(c, nx, ny, r, 1300, u => { this.dmg(c, u, [60, 100, 140, 180, 220][R] + 0.06 * c.maxHp, 'm'); u.stunT = Math.max(u.stunT, 0.75); }); break;
      case 'bronn1': this.shieldU(c, [80, 120, 160, 200, 240][R] + 0.12 * c.maxHp, 3); break;
      case 'bronn2': this.nova(c, c.x, c.y, 320, 'quake', u => { this.dmg(c, u, [50, 80, 110, 140, 170][R] + 0.04 * c.maxHp, 'm'); this.slowU(u, 0.4, 2); }); break;
      case 'bronn3': { const [lx, ly] = nearestWalkable(px, py); c.leap = { x: lx, y: ly, t: 0.45, f: (u: any) => { this.dmg(c, u, [150, 250, 350][R] + 0.5 * AP + 0.05 * c.maxHp, 'm'); u.stunT = Math.max(u.stunT, 1.3); } }; c.path = []; break; }
      case 'nyra0': { const a = Math.atan2(tgt.y - c.y, tgt.x - c.x); const [lx, ly] = nearestWalkable(tgt.x - Math.cos(a) * (tgt.r + 30), tgt.y - Math.sin(a) * (tgt.r + 30)); this.ev({ t: 'flash', x: c.x, y: c.y }); c.x = lx; c.y = ly; this.dmg(c, tgt, [70, 110, 150, 190, 230][R] + 0.8 * bAD + 0.3 * AD, 'p'); this.ev({ t: 'slash', x: tgt.x, y: tgt.y }); c.order = { t: 'attack', id: tgt.id }; break; }
      case 'nyra1': c.buffs.stealth = 2.5; c.buffs.speed = 2.5; c.speedAmt = 0.3; break;
      case 'nyra2': this.nova(c, c.x, c.y, 260, 'spin', u => this.dmg(c, u, [60, 95, 130, 165, 200][R] + 0.6 * AD, 'p')); break;
      case 'nyra3': { const mult = 1 + (1 - tgt.hp / tgt.maxHp); this.dmg(c, tgt, ([150, 250, 350][R] + 1.0 * bAD) * mult, 'p'); this.ev({ t: 'slash', x: tgt.x, y: tgt.y, big: 1 }); if (tgt.dead) c.cds[3] *= 0.3; break; }
      case 'solenne0': this.shot(c, nx, ny, 1100, 1250, 60, 'light', u => { this.dmg(c, u, [60, 100, 140, 180, 220][R] + 0.5 * AP, 'm'); u.rootT = Math.max(u.rootT, 1.5); }); break;
      case 'solenne1': this.zone(c, px, py, 300, 0.25, 'healz', null, u => this.heal(u, [60, 90, 120, 150, 180][R] + 0.4 * AP)); break;
      case 'solenne2': { let al = c, bd = 1e9; for (const o of this.champs) if (!o.dead && o.team === c.team && dist(o, c) < ab.range) { const d = Math.hypot(o.x - tx, o.y - ty); if (d < bd) { bd = d; al = o; } } this.shieldU(al, [60, 95, 130, 165, 200][R] + 0.5 * AP, 2.5); al.buffs.speed = 2; al.speedAmt = 0.25; break; }
      case 'solenne3': { this.nova(c, c.x, c.y, 650, 'aurora', u => this.dmg(c, u, [100, 200, 300][R] + 0.4 * AP, 'm')); for (const o of this.champs) if (!o.dead && o.team === c.team && dist(o, c) < 750) this.heal(o, [150, 225, 300][R] + 0.5 * AP); break; }
    }
    if (c.order?.t === 'castmove') c.order = null;
  }
  enemiesNear(team: number, x: number, y: number, r: number) { return this.units.filter(u => !u.dead && u.team !== team && u.kind !== 'tower' && u.kind !== 'inhib' && u.kind !== 'nexus' && Math.hypot(u.x - x, u.y - y) < r + u.r); }
  shot(c: any, nx: number, ny: number, range: number, speed: number, w: number, style: string, hit: (u: any) => void, champsOnly = false) {
    this.proj.push({ id: this.nid++, x: c.x, y: c.y, vx: nx * speed, vy: ny * speed, left: range, w, style, team: c.team, hit, champsOnly });
  }
  zone(c: any, x: number, y: number, r: number, delay: number, style: string, enemyFn: any, allyFn?: any) {
    this.zones.push({ id: this.nid++, x, y, r, t: delay, t0: delay, style, team: c.team, enemyFn, allyFn });
  }
  nova(c: any, x: number, y: number, r: number, style: string, fn: (u: any) => void) {
    this.ev({ t: 'nova', x, y, r, s: style }); for (const u of this.enemiesNear(c.team, x, y, r)) fn(u);
  }
  blink(c: any, x: number, y: number) { const [nx, ny] = nearestWalkable(x, y); this.ev({ t: 'flash', x: c.x, y: c.y }); c.x = nx; c.y = ny; c.path = []; if (c.order?.t !== 'joy') c.order = null; }
  dash(c: any, nx: number, ny: number, r: number, speed: number, fn?: (u: any) => void) { c.dashing = { nx, ny, left: r, speed, fn, hit: new Set() }; c.path = []; }
  slowU(u: any, a: number, t: number) { u.slow = Math.max(u.slow, a); u.slowT = Math.max(u.slowT, t); }
  shieldU(u: any, a: number, t: number) { u.shield = a; u.shieldT = t; this.ev({ t: 'shield', id: u.id }); }
  // ---------- daño ----------
  dmg(src: any, u: any, amt: number, type: string, isAuto = false) {
    if (u.dead || this.invuln(u) || this.winner >= 0) return;
    let res = type === 'p' ? u.ar : type === 'm' ? u.mr : 0;
    let a = amt * 100 / (100 + Math.max(0, res));
    if (src.kind === 'champ' && this.draco[src.team]) a *= 1 + 0.06 * this.draco[src.team];
    if (u.shield > 0) { const ab = Math.min(u.shield, a); u.shield -= ab; a -= ab; }
    u.hp -= a;
    if (src.kind === 'champ' && src.ls && isAuto) src.hp = Math.min(src.maxHp, src.hp + a * src.ls);
    if (u.kind === 'champ') { u.recallT = 0; if (src.kind === 'champ') u.dmgBy[src.id] = this.t; u.lastHurt = this.t; }
    if (u.kind === 'monster' && !u.aggro) u.aggro = src.id;
    if (u.kind === 'monster') u.aggro = u.aggro && this.byId(u.aggro) && !this.byId(u.aggro).dead ? u.aggro : src.id;
    if (src.kind === 'champ' && u.kind === 'champ') src.hitChampT = this.t;
    if (src.kind === 'champ' && u.kind === 'champ') for (const t of this.units) if (t.kind === 'tower' && !t.dead && t.team === u.team && dist(t, src) < t.range + 50) { t.target = src.id; t.focusT = 2.5; }
    if ((src.kind === 'champ') && (a > 1)) this.ev({ t: 'dmg', x: u.x, y: u.y - u.r, s: Math.round(a), c: type === 'm' ? '#8cf' : type === 't' ? '#fff' : '#fc6', to: src.id, vic: u.kind === 'champ' ? u.id : 0 });
    if (u.hp <= 0) this.kill(src, u);
  }
  kill(src: any, u: any) {
    u.hp = 0; u.dead = true;
    const killer = src.kind === 'champ' ? src : null;
    if (u.kind === 'champ') {
      u.d++; u.respT = 4 + u.level * 2.2; u.order = null; u.path = []; u.recallT = 0; u.dashing = null; u.leap = null;
      const assists = Object.keys(u.dmgBy).map(Number).filter(id => this.t - u.dmgBy[id] < 10 && id !== src.id).map(id => this.byId(id)).filter(a => a && a.team !== u.team);
      if (killer) { killer.k++; killer.gold += 300; this.giveXp(killer, 150 + 30 * u.level); this.score[killer.team]++; }
      else this.score[1 - u.team]++;
      for (const a of assists) { a.a++; a.gold += 150; this.giveXp(a, 60 + 15 * u.level); }
      u.dmgBy = {};
      this.ev({ t: 'kill', k: killer ? killer.name : ({ tower: 'Una torre', minion: 'Los súbditos' } as any)[src.kind] || 'El entorno', v: u.name, kt: 1 - u.team, kid: killer?.id, vid: u.id });
    } else if (u.kind === 'minion' || u.kind === 'monster') {
      if (killer) { killer.gold += u.gold; killer.cs++; this.ev({ t: 'gold', x: u.x, y: u.y, s: u.gold, to: killer.id }); }
      const near = this.champs.filter(c => !c.dead && c.team !== u.team && dist(c, u) < 1400);
      if (u.kind === 'monster') { if (killer) this.giveXp(killer, u.xp); }
      else for (const c of near) this.giveXp(c, u.xp / Math.max(1, near.length * 0.7));
      if (u.kind === 'monster' && killer) {
        const b = MONSTERS[u.mt].buff;
        if (b === 'azul' || b === 'roja') { killer.buffs[b] = 90; this.recalc(killer); this.ev({ t: 'ann', s: `${killer.name} obtuvo el beneficio ${b === 'azul' ? 'de Escarcha' : 'Ígneo'}`, tm: killer.team }); }
        if (b === 'draco') { this.draco[killer.team]++; for (const c of this.champs) if (c.team === killer.team) c.gold += 50; this.ev({ t: 'ann', s: `El equipo ${TEAM_NAMES[killer.team]} derrotó al Draco del Río (+6% de daño)`, tm: killer.team }); }
        if (b === 'coloso') { for (const c of this.champs) if (c.team === killer.team && !c.dead) { c.buffs.coloso = 180; this.recalc(c); c.gold += 150; } this.ev({ t: 'ann', s: `¡El equipo ${TEAM_NAMES[killer.team]} derrotó al Coloso del Abismo!`, tm: killer.team }); }
      }
    } else if (u.kind === 'tower') {
      for (const c of this.champs) if (c.team !== u.team) c.gold += 120;
      this.ev({ t: 'ann', s: `El equipo ${TEAM_NAMES[1 - u.team]} destruyó una torre`, tm: 1 - u.team }); this.ev({ t: 'boom', x: u.x, y: u.y });
    } else if (u.kind === 'inhib') {
      u.respT = 240; this.ev({ t: 'ann', s: `¡Inhibidor ${TEAM_NAMES[u.team]} destruido! Salen súper súbditos`, tm: 1 - u.team }); this.ev({ t: 'boom', x: u.x, y: u.y });
    } else if (u.kind === 'nexus') {
      this.winner = 1 - u.team; this.ev({ t: 'boom', x: u.x, y: u.y, big: 1 }); this.ev({ t: 'win', w: this.winner });
    }
  }
  giveXp(c: any, x: number) {
    if (c.level >= 18) return; c.xp += x;
    while (c.level < 18 && c.xp >= xpNeed(c.level)) { c.xp -= xpNeed(c.level); c.level++; c.sp++; const hpf = c.hp / c.maxHp; this.recalc(c); c.hp = c.maxHp * hpf + c.def.hpL; c.mp = Math.min(c.maxMp, c.mp + c.def.mpL); this.ev({ t: 'lvl', id: c.id }); }
  }
  // ---------- oleadas ----------
  spawnWave() {
    this.wave++;
    for (let team = 0; team < 2; team++) for (let lane = 0; lane < 3; lane++) {
      const path = team ? [...LANES[lane]].reverse() : LANES[lane];
      const inhibDown = this.units.some(u => u.kind === 'inhib' && u.team !== team && u.dead && u.lane === lane);
      const list = ['melee', 'melee', 'melee', ...(this.wave % 3 === 0 ? ['siege'] : []), 'caster', 'caster', 'caster', ...(inhibDown ? ['super'] : [])];
      list.forEach((mt, k) => {
        const M = MINIONS[mt], g = Math.floor(this.t / 60);
        const p0 = path[0], p1 = path[1]; const a = Math.atan2(p1[1] - p0[1], p1[0] - p0[0]);
        this.add({ kind: 'minion', mt, team, lane, path, wp: 1, x: p0[0] + Math.cos(a) * (120 - k * 40), y: p0[1] + Math.sin(a) * (120 - k * 40) + (k % 2) * 10,
          r: M.r, hp: M.hp + g * 18, ad: M.ad + g * 1, range: M.range, as: M.as, ms: M.ms, ar: M.armor, mr: 0, gold: M.gold + Math.floor(g / 2), xp: M.xp, ranged: M.ranged, off: (k % 3 - 1) * 30 });
      });
    }
  }
  campTick(camp: any) {
    if (camp.alive.length && camp.alive.every((id: number) => { const u = this.byId(id); return !u || u.dead; })) { camp.alive = []; camp.respT = camp.resp; }
    if (!camp.alive.length) {
      camp.respT -= DT;
      if (camp.respT <= 0) camp.alive = camp.m.map((mt: string, k: number) => {
        const M = MONSTERS[mt], g = Math.floor(this.t / 60);
        const ox = k ? Math.cos(k * 2.2) * 90 : 0, oy = k ? Math.sin(k * 2.2) * 90 : 0;
        return this.add({ kind: 'monster', mt, team: 2, x: camp.pos[0] + ox, y: camp.pos[1] + oy, hx: camp.pos[0] + ox, hy: camp.pos[1] + oy, r: M.r, hp: M.hp + g * 25, ad: M.ad + g * 2, range: M.r + 60, as: 0.8, ms: 320, ar: 15, mr: 15, gold: M.gold, xp: M.xp, epic: M.epic }).id;
      });
    }
  }
  // ---------- tick ----------
  step() {
    if (this.winner >= 0) { this.t += DT; return; }
    this.t += DT;
    if (this.t >= this.nextWave) { this.spawnWave(); this.nextWave += 30; }
    for (const camp of this.camps) this.campTick(camp);
    for (const u of this.units) if (!u.dead || u.kind === 'champ' || u.kind === 'inhib') this.tickUnit(u);
    this.tickProj(); this.tickZones(); this.separate();
    this.units = this.units.filter(u => !(u.dead && (u.kind === 'minion' || u.kind === 'monster')));
  }
  tickUnit(u: any) {
    const B = u.buffs; for (const k in B) if (typeof B[k] === 'number' && B[k] > 0) { B[k] -= DT; if (B[k] <= 0) { B[k] = 0; if (u.kind === 'champ') this.recalc(u); } }
    if (u.slowT > 0) { u.slowT -= DT; if (u.slowT <= 0) u.slow = 0; }
    if (u.stunT > 0) u.stunT -= DT; if (u.rootT > 0) u.rootT -= DT;
    if (u.shieldT > 0) { u.shieldT -= DT; if (u.shieldT <= 0) u.shield = 0; }
    u.atkCd -= DT;
    if (u.kind === 'inhib') { if (u.dead) { u.respT -= DT; if (u.respT <= 0) { u.dead = false; u.hp = u.maxHp; } } return; }
    if (u.kind === 'champ') return this.tickChamp(u);
    if (u.kind === 'tower') return this.tickTower(u);
    if (u.kind === 'minion') return this.tickMinion(u);
    if (u.kind === 'monster') return this.tickMonster(u);
  }
  canAttack(u: any, t: any) { return t && !t.dead && t.team !== u.team && !t.buffs.stealth && !this.invuln(t); }
  inRange(u: any, t: any, extra = 0) { return dist(u, t) <= u.range + t.r + u.r * 0.3 + extra; }
  doAttack(u: any, t: any) {
    if (u.atkCd > 0 || u.stunT > 0) return;
    u.atkCd = 1 / u.as; u.lastAtk = this.t; u.face = Math.atan2(t.y - u.y, t.x - u.x);
    let a = u.ad; let crit = false;
    if (u.kind === 'champ') { if (u.crit && Math.random() < u.crit) { a *= 1.75; crit = true; } if (u.buffs.stealth) u.buffs.stealth = 0; u.recallT = 0; }
    const ranged = u.kind === 'tower' || u.def?.ranged || u.ranged;
    const onHit = () => {
      if (t.dead) return;
      let amt = a; if (u.kind === 'tower') { if (t.kind === 'minion') amt = t.maxHp * (t.mt === 'siege' ? 0.14 : t.mt === 'super' ? 0.08 : 0.42); else if (t.kind === 'champ') { u.heat = (u.heat || 0) + 1; amt = u.ad * (1 + 0.4 * Math.min(u.heat - 1, 3)) + 6 * this.t / 60; } }
      if (u.kind === 'minion' && t.kind === 'champ') amt *= 0.6;
      this.dmg(u, t, amt, 'p', true);
      if (u.buffs?.roja && !t.dead) this.dmg(u, t, 10 + 3 * u.level, 't');
      if (crit) this.ev({ t: 'txt', x: t.x, y: t.y - 60, s: '¡Crítico!', c: '#f84' });
    };
    if (ranged) this.proj.push({ id: this.nid++, x: u.x, y: u.y, home: t.id, speed: u.kind === 'tower' ? 1400 : 1500, style: u.kind === 'tower' ? 'tower' + u.team : u.def ? 'auto' + u.di : 'mini' + u.team, team: u.team, onHit });
    else { onHit(); this.ev({ t: 'melee', x: t.x, y: t.y }); }
    if (u.kind === 'champ') this.ev({ t: 'snd', s: 'atk', id: u.id });
  }
  moveToward(u: any, tx: number, ty: number, ms: number) {
    const dx = tx - u.x, dy = ty - u.y, d = Math.hypot(dx, dy); if (d < 1) return true;
    const st = ms * DT; u.face = Math.atan2(dy, dx);
    if (d <= st) { u.x = tx; u.y = ty; return true; }
    const nx = u.x + dx / d * st, ny = u.y + dy / d * st;
    if (walkable(nx, ny)) { u.x = nx; u.y = ny; } else if (walkable(nx, u.y)) u.x = nx; else if (walkable(u.x, ny)) u.y = ny;
    return false;
  }
  speed(u: any) { let m = u.ms * (1 - u.slow); if (u.buffs.speed) m *= 1 + (u.speedAmt || 0.3); if (u.kind === 'champ' && !u.dead && this.inFountain(u)) m *= 1.3; return m; }
  followPath(u: any) {
    if (!u.path.length) return true;
    const p = u.path[0]; if (this.moveToward(u, p[0], p[1], this.speed(u))) u.path.shift();
    return !u.path.length;
  }
  tickChamp(c: any) {
    for (let i = 0; i < 4; i++) if (c.cds[i] > 0) c.cds[i] -= DT;
    for (let i = 0; i < 2; i++) if (c.scd[i] > 0) c.scd[i] -= DT;
    if (c.dead) { c.respT -= DT; if (c.respT <= 0) { c.dead = false; c.hp = c.maxHp; c.mp = c.maxMp; [c.x, c.y] = FOUNTAIN[c.team]; c.order = null; c.path = []; } if (c.ctrl === 'bot') this.bot(c); return; }
    // regeneración
    const inF = this.inFountain(c);
    c.hp = Math.min(c.maxHp, c.hp + (inF ? c.maxHp * 0.12 : 1.2 + c.level * 0.25) * DT);
    c.mp = Math.min(c.maxMp, c.mp + (inF ? c.maxMp * 0.12 : 1.5 + c.level * 0.3 + (c.buffs.azul ? 6 : 0)) * DT);
    c.gold += 2 * DT * (this.t > 20 ? 1 : 0);
    if (c.ctrl === 'bot') this.bot(c);
    if (c.leap) { c.leap.t -= DT; c.stunT = 0; this.moveToward(c, c.leap.x, c.leap.y, 2200); if (c.leap.t <= 0) { const f = c.leap.f; c.x = c.leap.x; c.y = c.leap.y; c.leap = null; this.nova(c, c.x, c.y, 350, 'quake', f); } return; }
    if (c.dashing) {
      const D = c.dashing, st = Math.min(D.left, D.speed * DT); const nx = c.x + D.nx * st, ny = c.y + D.ny * st;
      if (walkable(nx, ny)) { c.x = nx; c.y = ny; D.left -= st; } else D.left = 0;
      if (D.fn) for (const u of this.enemiesNear(c.team, c.x, c.y, c.r + 30)) if (!D.hit.has(u.id)) { D.hit.add(u.id); D.fn(u); }
      if (D.left <= 0) c.dashing = null; return;
    }
    if (c.recallT > 0) { c.recallT -= DT; if (c.recallT <= 0) { [c.x, c.y] = FOUNTAIN[c.team]; c.order = null; c.path = []; this.ev({ t: 'snd', s: 'recalled', id: c.id }); } return; }
    if (c.stunT > 0) return;
    const o = c.order; const rooted = c.rootT > 0;
    if (!o) return;
    if (o.t === 'move') { if (!rooted && this.followPath(c)) c.order = null; }
    else if (o.t === 'joy') { if (!rooted) this.moveToward(c, c.x + o.dx * 100, c.y + o.dy * 100, this.speed(c)); }
    else if (o.t === 'attack') {
      const t = this.byId(o.id);
      if (!this.canAttack(c, t)) { c.order = null; return; }
      if (this.inRange(c, t)) { c.path = []; this.doAttack(c, t); }
      else if (!rooted) { if (!c.path.length || c.repath-- <= 0) { c.path = findPath(c.x, c.y, t.x, t.y); c.repath = 6; } this.followPath(c); }
    } else if (o.t === 'amove') {
      const t = this.autoTarget(c, c.range + 200);
      if (t && this.inRange(c, t)) { c.path = []; this.doAttack(c, t); }
      else if (t && !rooted) this.moveToward(c, t.x, t.y, this.speed(c));
      else if (!rooted) { if (!c.path.length) c.path = findPath(c.x, c.y, o.x, o.y); if (this.followPath(c) && Math.hypot(c.x - o.x, c.y - o.y) < 60) c.order = null; }
    }
  }
  tickTower(t: any) {
    if (t.dead) return;
    if (t.focusT > 0) t.focusT -= DT;
    let tg = this.byId(t.target);
    if (!tg || tg.dead || dist(t, tg) > t.range + tg.r || tg.team === t.team || tg.buffs.stealth || (tg.kind === 'champ' && !(t.focusT > 0) && this.units.some(m => m.kind === 'minion' && m.team !== t.team && !m.dead && dist(m, t) < t.range))) {
      tg = null; t.heat = 0; let bd = 1e9;
      for (const u of this.units) if (!u.dead && u.team !== t.team && u.team !== 2 && (u.kind === 'minion' || u.kind === 'champ') && !u.buffs.stealth) { const d = dist(u, t); if (d < t.range + u.r) { const s = d + (u.kind === 'champ' ? 5000 : 0); if (s < bd) { bd = s; tg = u; } } }
      t.target = tg?.id;
    }
    if (tg) this.doAttack(t, tg);
  }
  minionTarget(m: any) {
    let best = null, bs = 1e9;
    for (const u of this.units) {
      if (u.dead || u.team === m.team || u.team === 2 || u.buffs.stealth || this.invuln(u) || u.kind === 'nexus' && false) continue;
      const d = dist(m, u); if (d > 650 + u.r) continue;
      let s = d; if (u.kind === 'champ') s += (this.t - (u.hitChampT || -9) < 2) ? -600 : 300; if (u.kind === 'tower' || u.kind === 'inhib' || u.kind === 'nexus') s += 150;
      if (s < bs) { bs = s; best = u; }
    }
    return best;
  }
  tickMinion(m: any) {
    if (m.stunT > 0) return;
    let t = this.byId(m.target);
    if (!t || t.dead || dist(m, t) > 800 || m.retarget-- <= 0) { t = this.minionTarget(m); m.target = t?.id; m.retarget = 10; }
    if (t) { if (this.inRange(m, t)) this.doAttack(m, t); else if (m.rootT <= 0) this.moveToward(m, t.x, t.y, this.speed(m)); return; }
    if (m.rootT > 0) return;
    const p = m.path[m.wp]; if (!p) return;
    const pp = m.path[m.wp - 1]; const a = Math.atan2(p[1] - pp[1], p[0] - pp[0]);
    const tx = p[0] - Math.sin(a) * m.off, ty = p[1] + Math.cos(a) * m.off;
    if (this.moveToward(m, tx, ty, this.speed(m)) || Math.hypot(m.x - tx, m.y - ty) < 40) m.wp = Math.min(m.wp + 1, m.path.length - 1);
  }
  tickMonster(m: any) {
    if (m.stunT > 0) return;
    const home = Math.hypot(m.x - m.hx, m.y - m.hy);
    let t = m.aggro ? this.byId(m.aggro) : null;
    if (t && (t.dead || home > 900 || t.buffs.stealth)) { m.aggro = 0; t = null; m.returning = true; }
    if (m.returning) { m.hp = Math.min(m.maxHp, m.hp + m.maxHp * 0.1 * DT * 3); if (this.moveToward(m, m.hx, m.hy, 450)) m.returning = false; return; }
    if (!t) { if (m.hp < m.maxHp) m.hp = Math.min(m.maxHp, m.hp + m.maxHp * 0.02 * DT); return; }
    if (this.inRange(m, t)) this.doAttack(m, t); else if (m.rootT <= 0) this.moveToward(m, t.x, t.y, this.speed(m));
  }
  tickProj() {
    const keep: any[] = [];
    for (const p of this.proj) {
      if (p.home) {
        const t = this.byId(p.home); if (!t || t.dead) continue;
        const d = Math.hypot(t.x - p.x, t.y - p.y), st = p.speed * DT; p.ang = Math.atan2(t.y - p.y, t.x - p.x);
        if (d <= st + t.r * 0.5) { p.onHit(); continue; }
        p.x += (t.x - p.x) / d * st; p.y += (t.y - p.y) / d * st; keep.push(p); continue;
      }
      const sx = p.vx * DT, sy = p.vy * DT, L = Math.hypot(sx, sy); p.ang = Math.atan2(sy, sx);
      let hit: any = null, best = 2;
      for (const u of this.units) {
        if (u.dead || u.team === p.team || u.kind === 'tower' || u.kind === 'inhib' || u.kind === 'nexus' || (p.champsOnly && u.kind !== 'champ')) continue;
        const rx = u.x - p.x, ry = u.y - p.y; let tt = (rx * sx + ry * sy) / (L * L); tt = Math.max(0, Math.min(1, tt));
        const dd = Math.hypot(rx - sx * tt, ry - sy * tt); if (dd < u.r + p.w / 2 && tt < best) { best = tt; hit = u; }
      }
      if (hit) { p.hit(hit); this.ev({ t: 'hit', x: hit.x, y: hit.y, s: p.style }); continue; }
      p.x += sx; p.y += sy; p.left -= L; if (p.left > 0) keep.push(p);
    }
    this.proj = keep;
  }
  tickZones() {
    const keep: any[] = [];
    for (const z of this.zones) {
      z.t -= DT;
      if (z.t <= 0) {
        this.ev({ t: 'nova', x: z.x, y: z.y, r: z.r, s: z.style });
        if (z.enemyFn) for (const u of this.enemiesNear(z.team, z.x, z.y, z.r)) z.enemyFn(u);
        if (z.allyFn) for (const c of this.champs) if (!c.dead && c.team === z.team && Math.hypot(c.x - z.x, c.y - z.y) < z.r + c.r) z.allyFn(c);
      } else keep.push(z);
    }
    this.zones = keep;
    // la fuente lastima enemigos
    for (const c of this.champs) if (!c.dead) { const f = FOUNTAIN[1 - c.team]; if (Math.hypot(c.x - f[0], c.y - f[1]) < 700) { c.hp -= 900 * DT; if (c.hp <= 0) this.kill({ kind: 'fountain' }, c); } }
    // aggro de torre: campeón que ataca a campeón aliado bajo torre (marcado en dmg)
  }
  separate() {
    const mov = this.units.filter(u => !u.dead && (u.kind === 'minion' || u.kind === 'champ' || u.kind === 'monster'));
    const st = this.units.filter(u => !u.dead && (u.kind === 'tower' || u.kind === 'nexus' || u.kind === 'inhib'));
    for (let i = 0; i < mov.length; i++) {
      const a = mov[i];
      for (let j = i + 1; j < mov.length; j++) {
        const b = mov[j]; const dx = b.x - a.x, dy = b.y - a.y, rr = (a.r + b.r) * 0.8; if (Math.abs(dx) > rr || Math.abs(dy) > rr) continue;
        const d = Math.hypot(dx, dy) || 0.1; if (d >= rr) continue;
        const push = (rr - d) * 0.25, nx = dx / d, ny = dy / d;
        const wa = a.kind === 'champ' ? 0.3 : 1, wb = b.kind === 'champ' ? 0.3 : 1;
        const ax = a.x - nx * push * wa, ay = a.y - ny * push * wa, bx = b.x + nx * push * wb, by = b.y + ny * push * wb;
        if (walkable(ax, ay)) { a.x = ax; a.y = ay; } if (walkable(bx, by)) { b.x = bx; b.y = by; }
      }
      for (const s of st) { const dx = a.x - s.x, dy = a.y - s.y, d = Math.hypot(dx, dy) || 0.1, rr = a.r + s.r * 0.8; if (d < rr) { a.x = s.x + dx / d * rr; a.y = s.y + dy / d * rr; } }
    }
  }
  // ---------- bots ----------
  bot(c: any) {
    c.botT -= DT; if (c.botT > 0) return; c.botT = 0.25 + Math.random() * 0.1;
    // niveles
    while (c.sp > 0) { const order = [3, 0, 1, 2]; let done = false; for (const s of order) { const before = c.sp; this.levelUp(c, s); if (c.sp < before) { done = true; break; } } if (!done) break; }
    if (c.dead || this.inFountain(c)) { const b = BOT_BUILD[c.def.id]; for (const i of b) if (!c.items.includes(i) || ITEMS[i].uniq === undefined && c.items.filter((x: number) => x === i).length < 1) { if (c.gold >= ITEMS[i].c && !c.items.includes(i)) this.buy(c, i); break; } }
    if (c.dead || c.recallT > 0 || c.dashing || c.leap) return;
    if (this.inFountain(c) && c.hp < c.maxHp * 0.95 && !c.order) return;
    const lowHp = c.hp < c.maxHp * 0.28;
    const enemies = this.units.filter(u => !u.dead && u.team !== c.team && u.team !== 2 && !u.buffs.stealth && dist(u, c) < 1100);
    const eChamps = enemies.filter(u => u.kind === 'champ');
    const eTower = this.units.find(u => u.kind === 'tower' && !u.dead && u.team !== c.team && dist(u, c) < 900);
    if (lowHp) {
      if (eChamps.some(e => dist(e, c) < 700)) { if (c.scd[1] <= 0) this.spell(c, 1, {}); const f = FOUNTAIN[c.team]; this.cmd(c, { c: 'm', x: f[0], y: f[1] }); }
      else if (!this.inFountain(c)) { if (c.order?.t !== 'move' || this.t - (c.lastHurt || -9) > 3) this.cmd(c, { c: 'r' }); }
      return;
    }
    // habilidades
    const tgt = eChamps.sort((a, b) => a.hp - b.hp)[0];
    if (tgt && !(eTower && dist(tgt, eTower) < 760 && c.level < 9)) {
      for (let s = 3; s >= 0; s--) { const ab = c.def.ab[s]; if (c.ranks[s] && c.cds[s] <= 0 && c.mp >= ab.cost[c.ranks[s] - 1]) {
        const d = dist(tgt, c); const rng = ab.t === 'self' ? (c.def.id === 'solenne' && s === 3 ? 600 : c.def.id === 'vela' ? c.range : 280) : ab.range;
        if (s === 3 && tgt.hp > tgt.maxHp * 0.6 && c.def.id !== 'solenne' && c.def.id !== 'bronn') continue;
        if (c.def.id === 'solenne' && s === 3 && c.hp > c.maxHp * 0.5) continue;
        if (d < rng * 0.9) { this.cast(c, s, { x: tgt.x + (tgt.x - (tgt.px ?? tgt.x)) * 6, y: tgt.y + (tgt.y - (tgt.py ?? tgt.y)) * 6, id: tgt.id }); break; }
      } }
      const ahead = c.hp > tgt.hp * 1.1 || c.level > tgt.level + 1;
      if (ahead && dist(tgt, c) < 750) { c.order = { t: 'attack', id: tgt.id }; return; }
    }
    // ir a la línea
    const lanePath = c.team ? [...LANES[c.lane]].reverse() : LANES[c.lane];
    const allies = this.units.filter(u => u.kind === 'minion' && u.team === c.team && !u.dead && u.lane === c.lane);
    let front: any = null, fb = -1;
    for (const m of allies) { const p = m.wp + 1 - Math.hypot(m.x - m.path[m.wp][0], m.y - m.path[m.wp][1]) / 10000; if (p > fb) { fb = p; front = m; } }
    // último golpe / atacar
    const mins = enemies.filter(u => u.kind === 'minion' && dist(u, c) < c.range + 300);
    const safe = (u: any) => !eTower || dist(u, eTower) > 800 || allies.some(a => dist(a, eTower) < 760);
    const lh = mins.filter(safe).sort((a, b) => a.hp - b.hp)[0];
    if (lh) { c.order = { t: 'attack', id: lh.id }; return; }
    const st = enemies.find(u => (u.kind === 'tower' || u.kind === 'inhib' || u.kind === 'nexus') && !this.invuln(u) && allies.some(a => dist(a, u) < 700));
    if (st) { c.order = { t: 'attack', id: st.id }; return; }
    if (eTower && !allies.some(a => dist(a, eTower) < 760) && dist(c, eTower) < 820) { const f = FOUNTAIN[c.team]; const a = Math.atan2(f[1] - c.y, f[0] - c.x); this.cmd(c, { c: 'm', x: c.x + Math.cos(a) * 300, y: c.y + Math.sin(a) * 300 }); return; }
    let goal: number[];
    if (front) { const dir = Math.atan2(front.y - FOUNTAIN[c.team][1], front.x - FOUNTAIN[c.team][0]); goal = [front.x - Math.cos(dir) * 180, front.y - Math.sin(dir) * 180]; }
    else { const tw = this.units.filter(u => u.kind === 'tower' && u.team === c.team && !u.dead && u.lane === c.lane).sort((a, b) => a.tier - b.tier)[0]; goal = tw ? [tw.x + (c.team ? -1 : 1) * 120, tw.y + (c.team ? 1 : -1) * 120] : lanePath[1]; }
    if (Math.hypot(goal[0] - c.x, goal[1] - c.y) > 120) { if (c.order?.t !== 'move' || c.repathB-- <= 0) { this.cmd(c, { c: 'm', x: goal[0], y: goal[1] }); c.repathB = 4; } }
  }
  // ---------- snapshot ----------
  snapshot() {
    for (const u of this.units) { u.px = u.x; u.py = u.y; }
    const e: any[] = [];
    for (const u of this.units) {
      if (u.dead && u.kind !== 'tower' && u.kind !== 'inhib' && u.kind !== 'nexus') continue;
      const flags = (u.stunT > 0 ? 1 : 0) | (u.buffs.stealth ? 2 : 0) | (u.shield > 0 ? 4 : 0) | (this.t - u.lastAtk < 0.25 ? 8 : 0) | (u.recallT > 0 ? 16 : 0) | (this.invuln(u) ? 32 : 0) | (u.slowT > 0 || u.rootT > 0 ? 64 : 0) | (u.dead ? 128 : 0);
      const k = u.kind === 'minion' ? KIND[u.mt] : KIND[u.kind];
      e.push([u.id, k, u.team, Math.round(u.x), Math.round(u.y), Math.ceil(u.hp), Math.round(u.maxHp), flags, u.kind === 'champ' ? u.di : u.kind === 'monster' ? u.mt : u.kind === 'tower' ? u.tier : 0, Math.round((u.face || 0) * 100) / 100]);
    }
    const ch = this.champs.map(c => ({ id: c.id, n: c.name, d: c.di, tm: c.team, sl: c.slot, lv: c.level, xp: Math.round(c.xp), xn: xpNeed(c.level), g: Math.floor(c.gold), mp: Math.round(c.mp), mmp: Math.round(c.maxMp),
      k: c.k, de: c.d, a: c.a, cs: c.cs, it: c.items, rk: c.ranks, cd: c.cds.map((x: number) => Math.max(0, Math.round(x * 10) / 10)), scd: c.scd.map((x: number) => Math.max(0, Math.round(x))), sp: c.sp,
      rs: c.dead ? Math.ceil(c.respT) : 0, rc: Math.max(0, Math.round(c.recallT * 10) / 10), bot: c.ctrl === 'bot' ? 1 : 0, ad: Math.round(c.ad), ap: Math.round(c.ap), ar: Math.round(c.ar), mr: Math.round(c.mr), as: Math.round(c.as * 100) / 100, ms: Math.round(this.speed(c)),
      bf: Object.keys(c.buffs).filter(k => c.buffs[k] > 0) }));
    const pr = this.proj.map(p => [p.id, p.style, Math.round(p.x), Math.round(p.y), Math.round((p.ang || 0) * 100) / 100]);
    const zn = this.zones.map(z => [z.id, z.style, Math.round(z.x), Math.round(z.y), z.r, Math.round(z.t / z.t0 * 100) / 100, z.team]);
    const fx = this.fx; this.fx = [];
    return { t: Math.round(this.t * 100) / 100, e, ch, pr, zn, fx, sc: this.score, w: this.winner, dr: this.draco };
  }
}
const xy = (p: number[]) => ({ x: p[0], y: p[1] });
