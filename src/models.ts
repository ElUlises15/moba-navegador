// Modelos 3D procedurales originales (primitivas combinadas) + animación procedural.
import * as THREE from 'three';
const G: any = {};
const geo = (k: string, f: () => THREE.BufferGeometry) => G[k] || (G[k] = f());
const box = (w: number, h: number, d: number) => geo(`b${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d));
const sph = (r: number, d = 1) => geo(`s${r},${d}`, () => new THREE.IcosahedronGeometry(r, d));
const cyl = (a: number, b: number, h: number, s = 8) => geo(`c${a},${b},${h},${s}`, () => new THREE.CylinderGeometry(a, b, h, s));
const cone = (r: number, h: number, s = 8) => geo(`o${r},${h},${s}`, () => new THREE.ConeGeometry(r, h, s));
const tor = (r: number, t: number, arc = Math.PI * 2) => geo(`t${r},${t},${arc}`, () => new THREE.TorusGeometry(r, t, 6, 18, arc));
const dod = (r: number) => geo(`d${r}`, () => new THREE.DodecahedronGeometry(r, 0));
const MC: any = {};
export const mat = (c: string | number, o: any = {}) => { const k = c + JSON.stringify(o); return MC[k] || (MC[k] = new THREE.MeshStandardMaterial({ color: c, flatShading: true, roughness: 0.75, metalness: 0.05, ...o })); };
const glow = (c: string | number, i = 1.6) => mat(c, { emissive: c, emissiveIntensity: i });
function P(parent: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s?: number[]) {
  const me = new THREE.Mesh(g, m); me.position.set(x, y, z); me.rotation.set(rx, ry, rz); if (s) me.scale.set(s[0], s[1], s[2]); me.castShadow = true; parent.add(me); return me;
}
const grp = (parent: THREE.Object3D, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };
// Rig humanoide: devuelve partes para animar. Mira hacia +Z.
function humanoid(o: any) {
  const root = new THREE.Group(); const body = grp(root, 0, o.leg, 0);
  const legL = grp(body, -o.hipW, 0, 0), legR = grp(body, o.hipW, 0, 0);
  for (const L of [legL, legR]) { P(L, box(o.legT, o.leg * 0.55, o.legT), o.pants, 0, -o.leg * 0.27, 0); P(L, box(o.legT * 1.05, o.leg * 0.5, o.legT * 1.05), o.boots, 0, -o.leg * 0.72, 0); P(L, box(o.legT * 1.1, 6, o.legT * 1.6), o.boots, 0, -o.leg + 3, 4); }
  const torso = grp(body, 0, 0, 0);
  P(torso, box(o.torsoW, o.torsoH, o.torsoD), o.shirt, 0, o.torsoH / 2, 0);
  P(torso, box(o.torsoW + 2, 6, o.torsoD + 2), o.belt, 0, 3, 0);
  const head = grp(torso, 0, o.torsoH + o.headR * 0.9, 0);
  P(head, sph(o.headR, 1), o.skin, 0, 0, 0);
  P(head, sph(o.headR * 0.17, 0), mat('#111'), -o.headR * 0.38, o.headR * 0.12, o.headR * 0.86);
  P(head, sph(o.headR * 0.17, 0), mat('#111'), o.headR * 0.38, o.headR * 0.12, o.headR * 0.86);
  const armL = grp(torso, -o.torsoW / 2 - o.armT / 2, o.torsoH - 4, 0), armR = grp(torso, o.torsoW / 2 + o.armT / 2, o.torsoH - 4, 0);
  for (const A of [armL, armR]) { P(A, box(o.armT, o.arm * 0.55, o.armT), o.sleeve, 0, -o.arm * 0.27, 0); P(A, box(o.armT * 0.9, o.arm * 0.5, o.armT * 0.9), o.skin, 0, -o.arm * 0.75, 0); }
  const handR = grp(armR, 0, -o.arm, 0), handL = grp(armL, 0, -o.arm, 0);
  return { root, body, legL, legR, torso, head, armL, armR, handR, handL, o };
}
export function champModel(id: string, team: string) {
  const T = mat(team), Tg = glow(team, 0.8);
  let r: any;
  if (id === 'ignea') {
    r = humanoid({ leg: 34, hipW: 7, legT: 9, torsoW: 26, torsoH: 34, torsoD: 16, headR: 13, arm: 32, armT: 8, pants: mat('#3b1d5a'), boots: mat('#2a1a12'), shirt: mat('#5a2a8a'), belt: mat('#e0a030'), skin: mat('#f2c9a0'), sleeve: mat('#6d34a8') });
    P(r.body, cone(24, 40, 10), mat('#4a2275'), 0, -14, 0); // falda de túnica
    P(r.torso, box(28, 6, 18), T, 0, r.o.torsoH - 2, 0);
    P(r.head, cyl(26, 26, 3, 14), mat('#3b1d5a'), 0, 9, 0); P(r.head, cone(13, 34, 10), mat('#5a2a8a'), 0, 27, -3, -0.25); P(r.head, cyl(14, 14, 4, 12), T, 0, 12, 0);
    P(r.head, box(20, 6, 6), mat('#ff8a2a'), 0, -8, 12); // bufanda
    P(r.handR, cyl(2.2, 2.2, 80, 6), mat('#6b4423'), 0, 8, 0); const orb = P(r.handR, sph(9, 1), glow('#ff7a1a', 2.5), 0, 50, 0); r.orb = orb;
    P(r.handR, tor(8, 1.5), mat('#e0a030', { metalness: 0.6 }), 0, 44, 0, Math.PI / 2);
    const cape = grp(r.torso, 0, r.o.torsoH, -9); P(cape, box(30, 52, 2), T, 0, -26, 0); r.cape = cape;
  } else if (id === 'vela') {
    r = humanoid({ leg: 38, hipW: 7, legT: 9, torsoW: 22, torsoH: 32, torsoD: 14, headR: 12, arm: 32, armT: 7, pants: mat('#4a3a26'), boots: mat('#5b3a1e'), shirt: mat('#2f6b3a'), belt: mat('#a8743a'), skin: mat('#e8b890'), sleeve: mat('#3e8a4a') });
    P(r.torso, box(24, 20, 16), mat('#7a5230'), 0, 22, 0); P(r.torso, box(6, 30, 17), T, 0, 18, 0, 0, 0, 0.6);
    P(r.head, sph(14, 1), mat('#2f6b3a'), 0, 3, -3, 0, 0, 0, [1, 1, 1.05]); P(r.head, cone(9, 16, 6), mat('#2f6b3a'), 0, 10, -12, -1.0); // capucha
    P(r.head, box(28, 4, 4), mat('#f2d27a'), 0, 8, 6); // cabello/vincha
    const quiver = grp(r.torso, 8, 22, -10); P(quiver, cyl(5, 4, 30, 8), mat('#5b3a1e'), 0, 0, 0, 0.3); for (let i = 0; i < 4; i++) P(quiver, cyl(0.8, 0.8, 14, 4), mat('#e8e0c8'), -2 + i * 1.5, 20, -6 + i, 0.3); 
    const bow = grp(r.handL, 0, 0, 6); P(bow, tor(26, 2, Math.PI * 1.1), mat('#a8743a'), 0, 0, 0, 0, Math.PI / 2, -Math.PI * 0.55); P(bow, cyl(0.5, 0.5, 46, 3), mat('#fff'), 0, 0, -0, 0, 0, 0); r.bow = bow;
    P(r.handL, box(10, 4, 10), Tg, 0, 2, 0);
    const cape = grp(r.torso, 0, r.o.torsoH, -8); P(cape, box(20, 44, 2), mat('#245030'), 0, -22, 0); r.cape = cape;
  } else if (id === 'bronn') {
    r = humanoid({ leg: 30, hipW: 12, legT: 15, torsoW: 46, torsoH: 42, torsoD: 30, headR: 12, arm: 38, armT: 15, pants: mat('#6d5a42'), boots: mat('#4a4038'), shirt: mat('#8a7a6a'), belt: mat('#c9a26b'), skin: mat('#9a8a78'), sleeve: mat('#7a6a5a') });
    P(r.torso, dod(14), mat('#a39282'), -28, 40, 0); P(r.torso, dod(14), mat('#a39282'), 28, 40, 0); // hombreras de piedra
    P(r.torso, box(30, 22, 4), T, 0, 26, 16); P(r.torso, sph(5, 0), glow('#7df', 2), 0, 28, 18.5); // runa
    P(r.head, cyl(14, 15, 16, 8), mat('#5a5048', { metalness: 0.5 }), 0, 4, 0); P(r.head, box(20, 3, 3), glow('#7df', 1.5), 0, 2, 14); P(r.head, cone(4, 14, 6), T, 0, 18, 0);
    P(r.handR, dod(13), mat('#7a6a5a'), 0, -2, 0); P(r.handL, dod(12), mat('#7a6a5a'), 0, -2, 0);
    const sh = grp(r.armL, -10, -24, 8); P(sh, cyl(22, 22, 5, 8), mat('#6d5a42'), 0, 0, 0, 0, 0, Math.PI / 2); P(sh, cyl(14, 14, 6, 8), T, -1, 0, 0, 0, 0, Math.PI / 2);
    r.big = 1;
  } else if (id === 'nyra') {
    r = humanoid({ leg: 38, hipW: 6, legT: 8, torsoW: 20, torsoH: 32, torsoD: 13, headR: 11, arm: 31, armT: 6.5, pants: mat('#1e1430'), boots: mat('#120c1e'), shirt: mat('#2e1a4a'), belt: mat('#b05cff'), skin: mat('#c8a6e8'), sleeve: mat('#231238') });
    P(r.head, sph(12.5, 1), mat('#1e1430'), 0, 1, -2); P(r.head, box(22, 6, 3), mat('#120c1e'), 0, -3, 11); // máscara
    P(r.head, sph(2.2, 0), glow('#e07bff', 3), -4, 3, 11.5); P(r.head, sph(2.2, 0), glow('#e07bff', 3), 4, 3, 11.5);
    P(r.head, cone(5, 14, 4), mat('#1e1430'), -8, 12, -2, 0, 0, 0.5); P(r.head, cone(5, 14, 4), mat('#1e1430'), 8, 12, -2, 0, 0, -0.5);
    for (const [h, s] of [[r.handR, 1], [r.handL, -1]] as any) { const bl = grp(h, 0, 0, 0); P(bl, box(2, 4, 40), mat('#dde', { metalness: 0.9, roughness: 0.2 }), 0, 0, 18); P(bl, box(4, 4, 6), mat('#b05cff'), 0, 0, 0); P(bl, box(1.5, 1.5, 38), glow('#b05cff', 2), 0, 2.5, 18); bl.rotation.y = 0.15 * s; }
    const sc = grp(r.torso, 0, r.o.torsoH, -6); P(sc, box(8, 3, 40), T, 0, 0, -20, -0.2); r.cape = sc;
    P(r.torso, box(22, 4, 14), T, 0, 20, 0, 0, 0, 0.5);
  } else {
    r = humanoid({ leg: 34, hipW: 6, legT: 8, torsoW: 22, torsoH: 32, torsoD: 14, headR: 12, arm: 30, armT: 7, pants: mat('#f4ecd0'), boots: mat('#c9a65a'), shirt: mat('#fff6dc'), belt: mat('#e0b040'), skin: mat('#f7d6b8'), sleeve: mat('#fff6dc') });
    P(r.body, cone(26, 44, 12), mat('#fff3c8'), 0, -14, 0); P(r.body, cyl(26.5, 26.5, 4, 12), T, 0, -34, 0);
    P(r.head, sph(13, 1), mat('#f2d27a'), 0, 2, -3, 0, 0, 0, [1.05, 1, 1.1]); P(r.head, box(8, 30, 6), mat('#f2d27a'), 0, -14, -10); // pelo
    const halo = P(r.head, tor(13, 1.8), glow('#ffe36b', 2.5), 0, 22, 0, Math.PI / 2); r.halo = halo;
    for (const s of [-1, 1]) { const w = grp(r.torso, s * 8, 26, -8); P(w, box(4, 34, 22), mat('#fffbe8', { emissive: '#ffe9a0', emissiveIntensity: 0.4 }), s * 14, 0, -6, 0.2, s * 0.6, s * 0.4); r['wing' + s] = w; }
    P(r.handR, cyl(1.8, 1.8, 70, 6), mat('#e0b040', { metalness: 0.6 }), 0, 6, 0); const orb = P(r.handR, sph(7, 1), glow('#fff39a', 2.5), 0, 44, 0); r.orb = orb;
    for (let i = 0; i < 6; i++) P(r.handR, cone(1.5, 8, 4), glow('#ffe36b', 1.5), Math.cos(i) * 10, 44 + Math.sin(i * 2) * 3, Math.sin(i) * 10, 0, 0, Math.PI / 2 + i);
    P(r.torso, box(24, 4, 15), T, 0, 30, 0);
  }
  // anillo del equipo bajo los pies
  const ring = new THREE.Mesh(geo('ring', () => new THREE.RingGeometry(34, 42, 32)), new THREE.MeshBasicMaterial({ color: team, transparent: true, opacity: 0.85 })); ring.rotation.x = -Math.PI / 2; ring.position.y = 1.5; r.root.add(ring); r.ring = ring;
  r.root.traverse((m: any) => { if (m.isMesh && m !== ring) { m.material = m.material.clone(); m.userData.base = m.material.emissive.clone(); m.userData.bi = m.material.emissiveIntensity; } });
  r.kind = 'champ'; return r;
}
export function animate(r: any, s: any, t: number) {
  const o = r.o; if (!o) return animSimple(r, s, t);
  const run = s.moving ? 1 : 0; const ph = t * 11;
  const sw = run * Math.sin(ph) * 0.8;
  r.legL.rotation.x = sw; r.legR.rotation.x = -sw;
  r.armL.rotation.x = -sw * 0.8; r.armR.rotation.x = sw * 0.8; r.armL.rotation.z = -0.08; r.armR.rotation.z = 0.08;
  r.body.position.y = o.leg + (run ? Math.abs(Math.sin(ph)) * 4 : Math.sin(t * 2.2) * 1.2);
  r.torso.rotation.x = run * 0.18; r.torso.rotation.y = 0; r.head.rotation.x = -run * 0.1;
  if (s.atk > 0) { const k = Math.sin(s.atk * Math.PI); r.armR.rotation.x = -1.9 * k; r.torso.rotation.y = -0.4 * k; if (r.big) r.armL.rotation.x = -1.2 * k; if (r.bow) { r.armL.rotation.x = -1.5; r.armR.rotation.x = -1.5 + k * 0.4; } }
  if (s.cast > 0) { const k = Math.sin(s.cast * Math.PI); r.armR.rotation.x = -2.6 * k; r.armL.rotation.x = -2.2 * k; r.armL.rotation.z = -0.5 * k; r.armR.rotation.z = 0.5 * k; r.torso.rotation.x = -0.2 * k; }
  if (r.cape) r.cape.rotation.x = 0.15 + run * 0.5 + Math.sin(t * 3) * 0.06;
  if (r.orb) r.orb.scale.setScalar(1 + Math.sin(t * 9) * 0.12);
  if (r.halo) r.halo.position.y = 22 + Math.sin(t * 3) * 2;
  if (r['wing-1']) { const f = Math.sin(t * (run ? 8 : 3)) * 0.2; r['wing-1'].rotation.y = -f; r['wing1'].rotation.y = f; }
  r.root.position.y = 0; r.root.rotation.x = 0;
  if (s.recall) { r.root.position.y = 6 + Math.sin(t * 4) * 4; r.armL.rotation.x = r.armR.rotation.x = -0.4; r.torso.rotation.y = t * 0.5 % 0.0001; }
  if (s.dead > 0) { const k = Math.min(1, s.dead * 2); r.root.rotation.x = -k * Math.PI / 2; r.root.position.y = -k * 10; }
}
function animSimple(r: any, s: any, t: number) {
  const ph = t * 10 + (r.seed || 0);
  if (r.legs) r.legs.forEach((l: any, i: number) => l.rotation.x = s.moving ? Math.sin(ph + i * Math.PI) * 0.7 : 0);
  if (r.wings) r.wings.forEach((w: any, i: number) => w.rotation.z = (i ? 1 : -1) * (0.3 + Math.sin(t * (s.moving || s.atk ? 14 : 4) + (r.seed || 0)) * 0.5));
  if (r.bob) r.bob.position.y = r.bobY + Math.sin(t * 2.5 + (r.seed || 0)) * (r.bobA || 3) + (s.moving ? Math.abs(Math.sin(ph)) * 3 : 0);
  if (r.weapon) r.weapon.rotation.x = s.atk > 0 ? -Math.sin(s.atk * Math.PI) * 1.6 : 0;
  if (r.head && r.kind === 'monster') r.head.rotation.x = s.atk > 0 ? Math.sin(s.atk * Math.PI) * 0.5 : Math.sin(t * 1.5) * 0.05;
  if (r.wheels) r.wheels.forEach((w: any) => w.rotation.x += s.moving ? 0.15 : 0);
  if (r.tail) r.tail.rotation.y = Math.sin(t * 2) * 0.3;
  if (s.dead > 0) { r.root.scale.setScalar((r.s0 || 1) * Math.max(0.01, 1 - s.dead)); }
}
export function minionModel(k: number, team: string) {
  const root = new THREE.Group(); const T = mat(team); const r: any = { root, kind: 'minion', seed: Math.random() * 9 };
  const bob = grp(root, 0, 16, 0); r.bob = bob; r.bobY = 16; r.bobA = 0.5;
  if (k === 1 || k === 4) { const s = k === 4 ? 1.6 : 1;
    P(bob, box(20 * s, 22 * s, 14 * s), mat('#666c75', { metalness: 0.4 }), 0, 6 * s, 0); P(bob, box(21 * s, 6 * s, 15 * s), T, 0, 2 * s, 0);
    P(bob, sph(8 * s, 0), mat('#8a9098', { metalness: 0.5 }), 0, 23 * s, 0); P(bob, cone(4 * s, 10 * s, 4), T, 0, 33 * s, 0);
    const w = grp(bob, 12 * s, 10 * s, 4); P(w, box(3, 3, 26 * s), mat('#ccd', { metalness: 0.8 }), 0, 0, 12 * s); r.weapon = w;
    P(bob, box(4, 16 * s, 14 * s), T, -12 * s, 8 * s, 2);
    r.legs = [P(root, box(6 * s, 14, 6 * s), mat('#444'), -5 * s, 7, 0), P(root, box(6 * s, 14, 6 * s), mat('#444'), 5 * s, 7, 0)];
  } else if (k === 2) {
    P(bob, cone(13, 30, 8), T, 0, 4, 0); P(bob, sph(8, 1), mat('#d8c8b0'), 0, 24, 0); P(bob, cone(9, 14, 8), mat('#333'), 0, 34, 0);
    const w = grp(bob, 11, 12, 0); P(w, cyl(1.2, 1.2, 30, 4), mat('#6b4423'), 0, 6, 0); P(w, sph(4, 0), glow(team, 2), 0, 22, 0); r.weapon = w; r.bobA = 2;
  } else {
    P(bob, box(30, 16, 40), mat('#6b4a2a'), 0, 4, 0); P(bob, box(31, 4, 41), T, 0, 12, 0);
    P(bob, cyl(5, 6, 34, 8), mat('#333', { metalness: 0.7 }), 0, 18, 8, Math.PI / 2 - 0.3); r.weapon = grp(bob, 0, 0, 0);
    r.wheels = [-1, 1].flatMap(sx => [-1, 1].map(sz => P(root, cyl(8, 8, 4, 10), mat('#3a2a1a'), sx * 17, 8, sz * 13, 0, 0, Math.PI / 2)));
  }
  root.scale.setScalar(k === 4 ? 1.15 : 1); return r;
}
export function monsterModel(type: string, col: string) {
  const root = new THREE.Group(); const r: any = { root, kind: 'monster', seed: Math.random() * 9 }; const C = mat(col), D = mat(new THREE.Color(col).multiplyScalar(0.6).getStyle());
  const eyes = (h: THREE.Object3D, x: number, y: number, z: number, s: number, c = '#ffe36b') => { P(h, sph(s, 0), glow(c, 2.5), -x, y, z); P(h, sph(s, 0), glow(c, 2.5), x, y, z); };
  if (type === 'lobo' || type === 'lobito') { const s = type === 'lobo' ? 1.3 : 0.75; const b = grp(root, 0, 22 * s, 0); r.bob = b; r.bobY = 22 * s; r.bobA = 1;
    P(b, box(20 * s, 18 * s, 42 * s), C, 0, 0, 0); const h = grp(b, 0, 8 * s, 24 * s); r.head = h; P(h, box(16 * s, 14 * s, 18 * s), C, 0, 0, 0); P(h, box(9 * s, 7 * s, 12 * s), D, 0, -3 * s, 12 * s); P(h, cone(4 * s, 9 * s, 4), D, -5 * s, 11 * s, 0); P(h, cone(4 * s, 9 * s, 4), D, 5 * s, 11 * s, 0); eyes(h, 4 * s, 2 * s, 9 * s, 1.8 * s);
    const tail = grp(b, 0, 4 * s, -21 * s); P(tail, box(5 * s, 5 * s, 20 * s), D, 0, 4 * s, -9 * s, 0.5); r.tail = tail;
    r.legs = [[-7, 14], [7, 14], [-7, -14], [7, -14]].map(([x, z]) => { const l = grp(root, x * s, 16 * s, z * s); P(l, box(6 * s, 18 * s, 6 * s), D, 0, -8 * s, 0); return l; });
  } else if (type === 'cuervo' || type === 'cuervito') { const s = type === 'cuervo' ? 1.4 : 0.8; const b = grp(root, 0, 40 * s, 0); r.bob = b; r.bobY = 40 * s; r.bobA = 6;
    P(b, sph(12 * s, 1), C, 0, 0, 0, 0, 0, 0, [1, 0.9, 1.4]); const h = grp(b, 0, 6 * s, 14 * s); r.head = h; P(h, sph(8 * s, 1), C); P(h, cone(3 * s, 12 * s, 4), mat('#e0a030'), 0, -1, 9 * s, Math.PI / 2); eyes(h, 3.5 * s, 2 * s, 6 * s, 1.6 * s, '#ff4040');
    r.wings = [-1, 1].map(sx => { const w = grp(b, sx * 8 * s, 2, 0); P(w, box(30 * s, 2, 18 * s), D, sx * 15 * s, 0, 0); return w; });
    P(b, box(10 * s, 2, 14 * s), D, 0, 0, -16 * s, 0.3);
  } else if (type === 'golem') { const b = grp(root, 0, 0, 0); r.bob = b; r.bobY = 0; r.bobA = 1;
    P(b, dod(24), C, 0, 40, 0); P(b, dod(14), D, 0, 70, 6); eyes(b, 6, 72, 18, 2.5, '#9f6'); P(b, dod(9), mat('#4a7a3a'), 0, 58, -18);
    r.legs = [-12, 12].map(x => { const l = grp(root, x, 22, 0); P(l, dod(10), D, 0, -10, 0); return l; }); for (const x of [-30, 30]) P(b, dod(11), D, x, 40, 6);
  } else if (type === 'sapo') { const b = grp(root, 0, 0, 0); r.bob = b; r.bobY = 0; r.bobA = 4;
    P(b, sph(34, 1), C, 0, 28, 0, 0, 0, 0, [1.2, 0.7, 1.1]); P(b, sph(26, 1), mat('#d8e8a0'), 0, 22, 12, 0, 0, 0, [1, 0.6, 1]);
    for (const x of [-16, 16]) { P(b, sph(9, 1), C, x, 48, 16); P(b, sph(5, 0), glow('#ffe36b', 1.5), x, 50, 23); } r.head = b;
    for (const x of [-30, 30]) P(b, sph(12, 0), D, x, 10, 10, 0, 0, 0, [1, 0.5, 1.6]);
  } else if (type === 'azul' || type === 'roja') { const b = grp(root, 0, 50, 0); r.bob = b; r.bobY = 50; r.bobA = 6;
    P(b, dod(30), mat(col, { emissive: col, emissiveIntensity: 0.6, transparent: true, opacity: 0.9 }), 0, 0, 0); P(b, dod(18), D, 0, 36, 10); eyes(b, 7, 38, 24, 3, '#fff'); r.head = b;
    for (const x of [-36, 36]) P(b, dod(12), mat(col, { emissive: col, emissiveIntensity: 1 }), x, 6, 4);
    for (let i = 0; i < 5; i++) P(b, cone(5, 22, 4), glow(type === 'azul' ? '#bff' : '#ffb', 1.5), Math.cos(i * 1.25) * 24, 30, Math.sin(i * 1.25) * 24 - 6, 0, 0, Math.cos(i) * 0.4);
  } else if (type === 'draco') { const b = grp(root, 0, 46, 0); r.bob = b; r.bobY = 46; r.bobA = 3;
    P(b, sph(36, 1), C, 0, 0, 0, 0, 0, 0, [1, 0.85, 1.6]); for (let i = 0; i < 5; i++) P(b, cone(6, 18, 4), mat('#a8862a'), 0, 30, -40 + i * 18, -0.3);
    const neck = grp(b, 0, 16, 46); P(neck, cyl(10, 14, 40, 8), C, 0, 14, 4, 0.7); const h = grp(neck, 0, 32, 22); r.head = h; P(h, box(26, 20, 34), C, 0, 0, 0); P(h, box(20, 8, 20), D, 0, -8, 18); eyes(h, 9, 6, 15, 3, '#ff5a1a'); P(h, cone(4, 20, 4), mat('#eee'), -9, 14, -8, -0.6); P(h, cone(4, 20, 4), mat('#eee'), 9, 14, -8, -0.6);
    r.wings = [-1, 1].map(sx => { const w = grp(b, sx * 26, 20, 0); P(w, box(80, 3, 50), mat('#c89a3a', { side: THREE.DoubleSide }), sx * 40, 0, 0); P(w, cyl(2, 2, 80, 4), D, sx * 40, 2, 22, 0, 0, Math.PI / 2); return w; });
    const tail = grp(b, 0, 0, -50); P(tail, cone(12, 70, 6), C, 0, 0, -30, -Math.PI / 2); r.tail = tail;
    r.legs = [[-24, 24], [24, 24], [-24, -24], [24, -24]].map(([x, z]) => { const l = grp(root, x, 30, z); P(l, cyl(7, 6, 32, 6), D, 0, -14, 0); return l; });
  } else { // coloso
    const b = grp(root, 0, 0, 0); r.bob = b; r.bobY = 0; r.bobA = 2;
    P(b, sph(60, 1), C, 0, 70, 0, 0, 0, 0, [1.2, 1, 1]); P(b, sph(40, 1), D, 0, 40, 10); const h = grp(b, 0, 125, 20); r.head = h; P(h, dod(30), C); eyes(h, 12, 4, 24, 5, '#ff4dff');
    for (const s of [-1, 1]) { P(h, cone(8, 50, 6), mat('#2a1a3a'), s * 26, 30, -4, -0.3, 0, -s * 0.6); const a = grp(b, s * 70, 100, 10); P(a, cyl(14, 18, 80, 8), C, 0, -40, 10, 0.4); P(a, dod(22), D, 0, -80, 30); }
    for (let i = 0; i < 6; i++) P(b, cone(8, 30, 4), glow('#c86bff', 1.5), Math.cos(i) * 50, 110, -30 + Math.sin(i) * 20, -0.6);
  }
  return r;
}
export function structModel(k: number, team: string, tier: number) {
  const root = new THREE.Group(); const T = mat(team), Tg = glow(team, 2); const r: any = { root, kind: 'struct' };
  const stone = mat('#7b8490'), dark = mat('#4a515c');
  if (k === 5) {
    P(root, cyl(64, 72, 24, 8), dark, 0, 12, 0); P(root, cyl(38, 50, 140, 8), stone, 0, 94, 0); P(root, cyl(44, 40, 14, 8), T, 0, 168, 0);
    for (let i = 0; i < 4; i++) P(root, box(14, 22, 14), stone, Math.cos(i * Math.PI / 2) * 42, 186, Math.sin(i * Math.PI / 2) * 42);
    const cr = P(root, new THREE.OctahedronGeometry(24, 0), Tg, 0, 220, 0); r.crystal = cr; r.cy = 220;
    const rub = new THREE.Group(); P(rub, dod(30), dark, -20, 10, 0); P(rub, dod(22), stone, 25, 8, 15); P(rub, dod(18), stone, 5, 6, -28); rub.visible = false; root.add(rub); r.rubble = rub;
  } else if (k === 6) {
    P(root, cyl(70, 80, 18, 10), dark, 0, 9, 0); P(root, tor(52, 7), T, 0, 30, 0, Math.PI / 2);
    const cr = P(root, new THREE.OctahedronGeometry(28, 0), Tg, 0, 70, 0); r.crystal = cr; r.cy = 70;
    for (let i = 0; i < 4; i++) P(root, cone(8, 40, 4), stone, Math.cos(i * 1.57 + 0.78) * 56, 30, Math.sin(i * 1.57 + 0.78) * 56);
  } else {
    P(root, cyl(110, 125, 30, 12), dark, 0, 15, 0); P(root, cyl(80, 95, 50, 12), stone, 0, 55, 0);
    for (let i = 0; i < 6; i++) P(root, box(20, 90, 20), stone, Math.cos(i * 1.047) * 85, 75, Math.sin(i * 1.047) * 85, 0, -i * 1.047, 0);
    const cr = P(root, new THREE.OctahedronGeometry(55, 0), Tg, 0, 150, 0); r.crystal = cr; r.cy = 150;
    P(root, tor(70, 5), T, 0, 120, 0, Math.PI / 2);
  }
  return r;
}
