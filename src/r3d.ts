import * as THREE from 'three';
import { MAP, LANES, RIVER, WALL_RECTS, WALL_CIRCLES, FOUNTAIN, CAMPS, MONSTERS, TEAM_COL, CHAMPS } from './data';
import { champModel, minionModel, monsterModel, structModel, animate, mat } from './models';
export const QUALITY: any = { bajo: { pr: 0.75, shadow: 0, trees: 2, aa: false }, medio: { pr: 1, shadow: 1024, trees: 1, aa: false }, alto: { pr: 2, shadow: 2048, trees: 1, aa: true } };
const TC = TEAM_COL;
export class R3 {
  renderer: THREE.WebGLRenderer; scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(42, 1, 20, 12000); sun: THREE.DirectionalLight;
  models = new Map<number, any>(); dying: any[] = []; q: any; water: any; fogTex: THREE.CanvasTexture; fogCv = document.createElement('canvas'); fogT = 0;
  parts: any; pN = 3000; pi = 0; pLife: Float32Array; pVel: Float32Array; rings: any[] = []; projs = new Map<number, any>(); zones = new Map<number, any>();
  dist = 1800; tilt = 56 * Math.PI / 180; ray = new THREE.Raycaster(); ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0); clock = 0; last = performance.now(); marker: THREE.Mesh;
  fps = 0; fpsN = 0; fpsT = 0;
  constructor(cv: HTMLCanvasElement, quality: string) {
    this.q = QUALITY[quality] || QUALITY.medio;
    this.renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: this.q.aa, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, this.q.pr)); this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping; this.renderer.toneMappingExposure = 1.05;
    if (this.q.shadow) { this.renderer.shadowMap.enabled = true; this.renderer.shadowMap.type = THREE.PCFSoftShadowMap; }
    const S = this.scene; S.background = new THREE.Color('#8fb8d8'); S.fog = new THREE.Fog('#8fb8d8', 2600, 6500);
    S.add(new THREE.HemisphereLight('#cfe6ff', '#3a4a2a', 1.1));
    this.sun = new THREE.DirectionalLight('#fff1d6', 2.2); this.sun.position.set(-800, 1600, 600); S.add(this.sun); S.add(this.sun.target);
    if (this.q.shadow) { const sc = this.sun.shadow; sc.mapSize.set(this.q.shadow, this.q.shadow); this.sun.castShadow = true; const c = sc.camera as THREE.OrthographicCamera; c.left = c.bottom = -1500; c.right = c.top = 1500; c.near = 100; c.far = 4000; sc.bias = -0.0015; }
    this.buildTerrain(); this.buildWalls(); this.buildParticles();
    this.marker = new THREE.Mesh(new THREE.RingGeometry(14, 22, 24), new THREE.MeshBasicMaterial({ color: '#7f7', transparent: true })); this.marker.rotation.x = -Math.PI / 2; this.marker.position.y = 3; this.marker.visible = false; S.add(this.marker);
    this.resize();
  }
  resize() { this.renderer.setSize(innerWidth, innerHeight, false); this.cam.aspect = innerWidth / innerHeight; this.cam.updateProjectionMatrix(); }
  buildTerrain() {
    const N = 2048, k = N / MAP, cv = document.createElement('canvas'); cv.width = cv.height = N; const c = cv.getContext('2d')!;
    const g = c.createLinearGradient(0, N, N, 0); g.addColorStop(0, '#3d6b35'); g.addColorStop(0.5, '#4a7a3a'); g.addColorStop(1, '#3d6b35'); c.fillStyle = g; c.fillRect(0, 0, N, N);
    for (let i = 0; i < 26000; i++) { const x = Math.random() * N, y = Math.random() * N; c.fillStyle = `rgba(${60 + Math.random() * 60},${110 + Math.random() * 60},${50 + Math.random() * 30},.35)`; c.fillRect(x, y, 2, 4); }
    c.scale(k, k);
    for (let t = 0; t < 2; t++) { const n = FOUNTAIN[t]; const rg = c.createRadialGradient(n[0], n[1], 100, n[0], n[1], 1600); rg.addColorStop(0, t ? 'rgba(150,90,80,.9)' : 'rgba(90,110,150,.9)'); rg.addColorStop(0.6, 'rgba(120,110,100,.5)'); rg.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = rg; c.beginPath(); c.arc(n[0], n[1], 1600, 0, 7); c.fill(); }
    c.lineCap = c.lineJoin = 'round';
    const poly = (p: number[][]) => { c.beginPath(); c.moveTo(p[0][0], p[0][1]); for (const q of p.slice(1)) c.lineTo(q[0], q[1]); c.stroke(); };
    c.strokeStyle = '#5a6a4a'; c.lineWidth = 470; poly(RIVER); c.strokeStyle = '#2a4a50'; c.lineWidth = 380; poly(RIVER);
    for (const cp of CAMPS.slice(-2)) { c.fillStyle = '#3a4a48'; c.beginPath(); c.arc(cp.pos[0], cp.pos[1], 280, 0, 7); c.fill(); }
    for (const L of LANES) { c.strokeStyle = '#6b5a3a'; c.lineWidth = 340; poly(L); c.strokeStyle = '#94805a'; c.lineWidth = 280; poly(L); }
    c.fillStyle = 'rgba(70,60,40,.25)'; for (let i = 0; i < 3000; i++) { const L = LANES[i % 3]; const s = Math.floor(Math.random() * (L.length - 1)); const t = Math.random(); const x = L[s][0] + (L[s + 1][0] - L[s][0]) * t + (Math.random() - 0.5) * 260, y = L[s][1] + (L[s + 1][1] - L[s][1]) * t + (Math.random() - 0.5) * 260; c.fillRect(x, y, 14, 9); }
    for (let t = 0; t < 2; t++) { const f = FOUNTAIN[t]; c.fillStyle = '#8a8a90'; c.beginPath(); c.arc(f[0], f[1], 340, 0, 7); c.fill(); c.strokeStyle = TC[t]; c.lineWidth = 20; c.beginPath(); c.arc(f[0], f[1], 650, 0, 7); c.stroke(); }
    for (const r of WALL_RECTS) { c.fillStyle = '#2a4a26'; c.beginPath(); c.roundRect(r[0] - 20, r[1] - 20, r[2] + 40, r[3] + 40, 60); c.fill(); }
    for (const w of WALL_CIRCLES) { c.fillStyle = '#2a4a26'; c.beginPath(); c.arc(w[0], w[1], w[2] + 25, 0, 7); c.fill(); }
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const gm = new THREE.Mesh(new THREE.PlaneGeometry(MAP, MAP), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95 }));
    gm.rotation.x = -Math.PI / 2; gm.position.set(MAP / 2, 0, MAP / 2); gm.receiveShadow = true; this.scene.add(gm);
    const outer = new THREE.Mesh(new THREE.PlaneGeometry(MAP * 3, MAP * 3), mat('#24401f')); outer.rotation.x = -Math.PI / 2; outer.position.set(MAP / 2, -2, MAP / 2); this.scene.add(outer);
    // agua animada
    const wm = new THREE.ShaderMaterial({ transparent: true, uniforms: { t: { value: 0 } }, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: 'uniform float t; varying vec2 vU; void main(){ float w = sin(vU.x*120. - t*2.)*.5+.5; float w2 = sin(vU.x*70. + vU.y*20. + t*1.3)*.5+.5; float e = smoothstep(0.,.12,vU.y)*smoothstep(1.,.88,vU.y); vec3 c = mix(vec3(.12,.42,.55), vec3(.35,.7,.8), w*w2*.6); c += vec3(.6)*pow(w*w2, 12.); gl_FragColor = vec4(c, .82*e); }' });
    this.water = wm; const len = Math.hypot(RIVER[2][0] - RIVER[0][0], RIVER[2][1] - RIVER[0][1]);
    const wv = new THREE.Mesh(new THREE.PlaneGeometry(len, 360), wm); wv.rotation.x = -Math.PI / 2; wv.rotation.z = -Math.PI / 4; wv.position.set(3000, 1.2, 3000); this.scene.add(wv);
    // fuentes
    for (let t = 0; t < 2; t++) { const f = FOUNTAIN[t]; const g2 = new THREE.Group(); g2.position.set(f[0], 0, f[1]);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(150, 170, 20, 16), mat('#9a9aa2')); base.position.y = 10; base.receiveShadow = true; g2.add(base);
      const pool = new THREE.Mesh(new THREE.CylinderGeometry(120, 120, 4, 16), mat(TC[t], { emissive: TC[t], emissiveIntensity: 0.7, transparent: true, opacity: 0.8 })); pool.position.y = 21; g2.add(pool);
      for (let i = 0; i < 6; i++) { const p = new THREE.Mesh(new THREE.CylinderGeometry(10, 12, 120, 6), mat('#b8b8c0')); p.position.set(Math.cos(i * 1.047) * 150, 60, Math.sin(i * 1.047) * 150); p.castShadow = true; g2.add(p); }
      this.scene.add(g2); }
    // niebla de guerra
    this.fogCv.width = this.fogCv.height = 192; this.fogTex = new THREE.CanvasTexture(this.fogCv);
    const fm = new THREE.Mesh(new THREE.PlaneGeometry(MAP, MAP), new THREE.MeshBasicMaterial({ color: '#050a18', transparent: true, alphaMap: this.fogTex, depthWrite: false }));
    fm.rotation.x = -Math.PI / 2; fm.position.set(MAP / 2, 4, MAP / 2); fm.renderOrder = 2; this.scene.add(fm);
  }
  buildWalls() {
    const pts: number[][] = []; const sp = 95 * this.q.trees;
    const inside = (x: number, y: number) => WALL_RECTS.some(r => x > r[0] && x < r[0] + r[2] && y > r[1] && y < r[1] + r[3]) || WALL_CIRCLES.some(c => Math.hypot(x - c[0], y - c[1]) < c[2]);
    for (let x = 0; x < MAP; x += sp) for (let y = 0; y < MAP; y += sp) { const jx = x + (Math.random() - 0.5) * sp * 0.6, jy = y + (Math.random() - 0.5) * sp * 0.6; if (inside(jx, jy)) pts.push([jx, jy]); }
    for (let i = -100; i < MAP + 100; i += 120 * this.q.trees) for (const [x, y] of [[i, 20], [i, MAP - 20], [20, i], [MAP - 20, i], [i, -90], [-90, i], [i, MAP + 90], [MAP + 90, i]]) pts.push([x + (Math.random() - 0.5) * 40, y + (Math.random() - 0.5) * 40]);
    const n = pts.length; const d = new THREE.Object3D();
    const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(9, 13, 60, 6), mat('#5a3d22'), n);
    const crown1 = new THREE.InstancedMesh(new THREE.ConeGeometry(62, 110, 7), mat('#2f6a2c'), n), crown2 = new THREE.InstancedMesh(new THREE.ConeGeometry(46, 90, 7), mat('#3d8236'), n);
    const rocks = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(30, 0), mat('#7a7a72'), n);
    pts.forEach((p, i) => { const s = 0.75 + Math.random() * 0.6, ry = Math.random() * 6;
      d.position.set(p[0], 30 * s, p[1]); d.rotation.set(0, ry, 0); d.scale.set(s, s, s); d.updateMatrix(); trunk.setMatrixAt(i, d.matrix);
      d.position.y = 105 * s; d.updateMatrix(); crown1.setMatrixAt(i, d.matrix); d.position.y = 160 * s; d.updateMatrix(); crown2.setMatrixAt(i, d.matrix);
      const rs = Math.random() < 0.35 ? 0.6 + Math.random() : 0.001; d.position.set(p[0] + 40, 10 * rs, p[1] + 30); d.rotation.set(Math.random(), Math.random(), 0); d.scale.set(rs, rs * 0.7, rs); d.updateMatrix(); rocks.setMatrixAt(i, d.matrix); });
    for (const m of [trunk, crown1, crown2, rocks]) { m.castShadow = true; m.receiveShadow = true; this.scene.add(m); }
    // arbustos decorativos en la jungla
  }
  buildParticles() {
    const N = this.pN, g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); g.setAttribute('size', new THREE.BufferAttribute(new Float32Array(N), 1)); g.setAttribute('alpha', new THREE.BufferAttribute(new Float32Array(N), 1));
    this.pLife = new Float32Array(N * 2); this.pVel = new Float32Array(N * 3);
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexColors: true,
      vertexShader: 'attribute float size; attribute float alpha; varying vec3 vC; varying float vA; void main(){ vC = color; vA = alpha; vec4 mv = modelViewMatrix*vec4(position,1.); gl_PointSize = size * 900. / -mv.z; gl_Position = projectionMatrix*mv; }',
      fragmentShader: 'varying vec3 vC; varying float vA; void main(){ float d = length(gl_PointCoord-.5); if(d>.5) discard; gl_FragColor = vec4(vC, vA*(1.-d*2.)); }' });
    this.parts = new THREE.Points(g, m); this.parts.frustumCulled = false; this.parts.renderOrder = 5; this.scene.add(this.parts);
  }
  emit(x: number, y: number, z: number, n: number, col: string, spd = 150, size = 14, life = 0.6, up = 0) {
    const g = this.parts.geometry, P = g.attributes.position.array, C = g.attributes.color.array, S = g.attributes.size.array; const c = new THREE.Color(col);
    for (let i = 0; i < n; i++) { const k = this.pi = (this.pi + 1) % this.pN; P[k * 3] = x; P[k * 3 + 1] = y; P[k * 3 + 2] = z; const a = Math.random() * 6.28, e = Math.random() * spd;
      this.pVel[k * 3] = Math.cos(a) * e; this.pVel[k * 3 + 1] = up + Math.random() * spd * 0.6; this.pVel[k * 3 + 2] = Math.sin(a) * e; C[k * 3] = c.r; C[k * 3 + 1] = c.g; C[k * 3 + 2] = c.b; S[k] = size * (0.6 + Math.random() * 0.6); this.pLife[k * 2] = life; this.pLife[k * 2 + 1] = life; }
  }
  ring(x: number, z: number, r: number, col: string, life = 0.5, y = 3) {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 40), new THREE.MeshBasicMaterial({ color: col, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); this.scene.add(m); this.rings.push({ m, r, t: 0, life });
  }
  pillar(x: number, z: number, col: string, h = 300, r = 50, life = 0.6) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.2, h, 16, 1, true), new THREE.MeshBasicMaterial({ color: col, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    m.position.set(x, h / 2, z); this.scene.add(m); this.rings.push({ m, t: 0, life, pillar: 1 });
  }
  fx(f: any, me: number) {
    switch (f.t) {
      case 'nova': { const col = f.s === 'healz' || f.s === 'aurora' ? '#8f8' : f.s === 'quake' ? '#d9b27a' : f.s === 'spin' ? '#c8f' : f.s === 'meteor' ? '#ff5a1a' : '#ff9a3a';
        this.ring(f.x, f.y, f.r, col, 0.55); this.emit(f.x, 20, f.y, f.s === 'meteor' ? 120 : 50, col, f.r * 1.4, f.s === 'meteor' ? 40 : 22, 0.7, 80);
        if (f.s === 'meteor') { this.pillar(f.x, f.y, '#ff7a2a', 900, f.r * 0.35, 0.5); this.ring(f.x, f.y, f.r * 1.3, '#ffd27a', 0.8); }
        if (f.s === 'aurora') this.pillar(f.x, f.y, '#fff39a', 400, f.r * 0.9, 0.9);
        if (f.s === 'healz') this.pillar(f.x, f.y, '#9f9', 160, f.r * 0.8, 0.6); break; }
      case 'flash': this.emit(f.x, 50, f.y, 40, '#ffe96b', 160, 20, 0.45, 60); this.ring(f.x, f.y, 70, '#ffe96b', 0.35); break;
      case 'heal': this.emit(f.x, 30, f.y, 40, '#6f6', 80, 18, 0.9, 120); this.ring(f.x, f.y, 120, '#6f6', 0.6); break;
      case 'shield': { const m = this.models.get(f.id); if (m) this.emit(m.root.position.x, 60, m.root.position.z, 30, '#bfe6ff', 70, 16, 0.6, 30); break; }
      case 'hit': { const col: any = { fire: '#ff8a2a', ice: '#9ee8ff', big: '#7dff8a', light: '#fff39a' }; this.emit(f.x, 50, f.y, 26, col[f.s] || '#fd8', 220, 18, 0.45); this.ring(f.x, f.y, 60, col[f.s] || '#fd8', 0.3, 40); break; }
      case 'melee': this.emit(f.x, 45, f.y, 6, '#fff', 120, 10, 0.25); break;
      case 'slash': this.ring(f.x, f.y, f.big ? 140 : 80, '#d58cff', 0.35, 45); this.emit(f.x, 50, f.y, f.big ? 60 : 25, '#c86bff', 260, 16, 0.4); break;
      case 'boom': this.emit(f.x, 120, f.y, f.big ? 400 : 160, '#ff9a3a', f.big ? 700 : 400, 50, 1.4, 200); this.ring(f.x, f.y, f.big ? 600 : 300, '#ffd27a', 1); break;
      case 'dmg': { let best: any = null, bd = 90; for (const m of this.models.values()) { const d = Math.hypot(m.root.position.x - f.x, m.root.position.z - (f.y + (m.r0 || 30))); if (d < bd) { bd = d; best = m; } } if (best) best.flash = 0.12; break; }
      case 'snd': if (f.s === 'cast' || f.s === 'ult') { const m = this.models.get(f.id); if (m) { m.cast = 0.001; const c = CHAMPS[m.di]?.col || '#fff'; this.emit(m.root.position.x, 70, m.root.position.z, f.s === 'ult' ? 50 : 18, c, 120, 16, 0.5, 60); if (f.s === 'ult') this.ring(m.root.position.x, m.root.position.z, 160, c, 0.6); } } break;
      case 'kill': { const m = this.models.get(f.vid); if (m) { this.models.delete(f.vid); m.dead = 0.001; this.dying.push(m); } break; }
      case 'lvl': { const m = this.models.get(f.id); if (m) { this.pillar(m.root.position.x, m.root.position.z, '#ffe56b', 260, 50, 0.8); this.emit(m.root.position.x, 30, m.root.position.z, 40, '#ffe56b', 60, 14, 1, 160); } break; }
    }
  }
  modelFor(e: any) {
    let r: any;
    if (e.k === 0) { r = champModel(CHAMPS[e.ex].id, TC[e.tm]); r.di = e.ex; r.r0 = 0; }
    else if (e.k <= 4) r = minionModel(e.k, TC[e.tm]);
    else if (e.k === 8) { r = monsterModel(e.ex, MONSTERS[e.ex].col); r.root.scale.multiplyScalar(MONSTERS[e.ex].r / ({ draco: 75, coloso: 95 } as any)[e.ex] || 1); }
    else r = structModel(e.k, TC[e.tm], e.ex);
    r.s0 = (e.k === 0 ? 1.75 : e.k <= 4 ? 1.45 : e.k === 8 ? 1.3 : 1) * r.root.scale.x; r.root.scale.setScalar(r.s0);
    r.root.traverse((m: any) => { if (m.isMesh) m.receiveShadow = e.k >= 5; });
    r.k = e.k; this.scene.add(r.root); return r;
  }
  sync(ents: Map<number, any>, visible: (e: any) => boolean, dt: number, t: number) {
    const seen = new Set<number>();
    for (const e of ents.values()) {
      let r = this.models.get(e.id); if (!r) { r = this.modelFor(e); this.models.set(e.id, r); r.root.position.set(e.x, 0, e.y); }
      seen.add(e.id); const vis = visible(e) && !(e.k === 6 && e.fl & 128 && false); r.root.visible = vis;
      const p = r.root.position; const mv = Math.hypot(e.x - p.x, e.y - p.z); r.moving = mv > 0.6; p.x = e.x; p.z = e.y;
      if (r.k <= 4 || r.k === 8) { const ty = Math.PI / 2 - (e.face || 0); let d = ty - r.root.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); r.root.rotation.y += d * Math.min(1, dt * 14); }
      if (e.fl & 8 && !(r.atk > 0)) r.atk = 0.001;
      if (r.atk > 0) { r.atk += dt * 3.2; if (r.atk >= 1) r.atk = 0; } if (r.cast > 0) { r.cast += dt * 2.4; if (r.cast >= 1) r.cast = 0; }
      if (r.k <= 4 || r.k === 8) animate(r, { moving: r.moving, atk: r.atk, cast: r.cast, recall: e.fl & 16, dead: 0 }, t);
      if (r.k === 0) { const stealth = !!(e.fl & 2); r.root.traverse((m: any) => { if (m.isMesh && m.material.transparent !== stealth && m !== r.ring) { m.material.transparent = stealth; m.material.opacity = stealth ? 0.35 : 1; m.material.needsUpdate = true; } });
        if (e.fl & 16 && Math.random() < 0.5) this.emit(e.x + (Math.random() - 0.5) * 70, 5, e.y + (Math.random() - 0.5) * 70, 1, '#7cf', 10, 18, 1, 160);
        if (e.fl & 1 && Math.random() < 0.3) this.emit(e.x, 130, e.y, 1, '#ff0', 40, 10, 0.4);
        if (e.fl & 4 && Math.random() < 0.2) this.emit(e.x, 60, e.y, 1, '#bfe6ff', 50, 12, 0.5);
        const fl = r.flash > 0; if (fl !== r.flashing) { r.flashing = fl; r.root.traverse((m: any) => { if (m.isMesh && m.userData.base) { if (fl) { m.material.emissive.set('#fff'); m.material.emissiveIntensity = 0.6; } else { m.material.emissive.copy(m.userData.base); m.material.emissiveIntensity = m.userData.bi; } } }); } }
      if (r.flash > 0) { r.flash -= dt; if (r.k !== 0) r.root.scale.setScalar(r.s0 * (1 + r.flash)); }
      if (r.crystal) { const dead = !!(e.fl & 128); r.crystal.visible = !dead; r.crystal.rotation.y += dt * 1.2; r.crystal.position.y = r.cy + Math.sin(t * 2 + e.id) * 6; if (r.rubble) { r.rubble.visible = dead; r.root.children.forEach((c: any) => { if (c !== r.rubble) c.visible = !dead; }); } }
    }
    for (const [id, r] of this.models) if (!seen.has(id)) { if (r.k === 0 || r.k === 8 || r.k <= 4) { r.dead = 0.001; this.dying.push(r); } else this.scene.remove(r.root); this.models.delete(id); }
    this.dying = this.dying.filter(r => { r.dead += dt * (r.k === 0 ? 0.9 : 2); animate(r, { moving: false, atk: 0, cast: 0, dead: r.dead }, t); if (r.dead > 1.6) { this.scene.remove(r.root); return false; } if (r.dead < 0.05 && r.k !== 0) this.emit(r.root.position.x, 30, r.root.position.z, 10, '#ccc', 80, 10, 0.4); return true; });
    for (const r of this.models.values()) if (r.k === 0 && r.root.visible) animate(r, { moving: r.moving, atk: r.atk, cast: r.cast, recall: false, dead: 0 }, t);
  }
  syncChampFacing(ents: Map<number, any>, dt: number) {
    for (const e of ents.values()) if (e.k === 0) { const r = this.models.get(e.id); if (!r) continue; const ty = Math.PI / 2 - (e.face || 0); let d = ty - r.root.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); r.root.rotation.y += d * Math.min(1, dt * 14);
      if (e.fl & 16) animate(r, { moving: false, atk: 0, cast: 0, recall: true, dead: 0 }, this.clock); }
  }
  syncProj(pr: any[], zn: any[]) {
    const seen = new Set<number>();
    for (const p of pr) { const [id, st, x, y] = p; seen.add(id); let m = this.projs.get(id);
      const col: any = { fire: '#ff7a1a', ice: '#9ee8ff', big: '#7dff8a', light: '#fff39a', tower0: '#6cf', tower1: '#f66', mini0: '#9cf', mini1: '#f99' };
      const c = col[st] || (String(st).startsWith('auto') ? CHAMPS[+String(st).slice(4)].proj || '#fff' : '#fff');
      if (!m) { const s = st === 'big' ? 26 : st === 'fire' || st === 'light' ? 16 : String(st).startsWith('tower') ? 14 : 7; m = new THREE.Mesh(new THREE.IcosahedronGeometry(s, 1), new THREE.MeshBasicMaterial({ color: c })); m.userData = { c, s, st }; this.scene.add(m); this.projs.set(id, m); }
      const y0 = String(st).startsWith('tower') ? 200 : 60; m.position.set(x, y0, y);
      if (Math.random() < (st === 'big' || st === 'fire' ? 1 : 0.4)) this.emit(x, y0, y, st === 'big' ? 3 : 1, m.userData.c, 20, m.userData.s * 1.6, 0.35);
    }
    for (const [id, m] of this.projs) if (!seen.has(id)) { this.scene.remove(m); this.projs.delete(id); }
    const zs = new Set<number>();
    for (const z of zn) { const [id, st, x, y, r, f] = z; zs.add(id); let m = this.zones.get(id);
      if (!m) { const col = st === 'healz' ? '#8f8' : st === 'meteor' ? '#ff5a1a' : '#ffa040'; m = new THREE.Group(); const o = new THREE.Mesh(new THREE.RingGeometry(r - 8, r, 48), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.9, depthWrite: false })); o.rotation.x = -Math.PI / 2;
        const i = new THREE.Mesh(new THREE.CircleGeometry(r, 48), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.22, depthWrite: false })); i.rotation.x = -Math.PI / 2; m.add(o, i); m.userData.inner = i; m.position.set(x, 5, y); this.scene.add(m); this.zones.set(id, m); }
      m.userData.inner.scale.setScalar(Math.max(0.01, 1 - f)); if (st === 'meteor' && Math.random() < 0.6) this.emit(x + (Math.random() - 0.5) * r, 600 * f + 40, y + (Math.random() - 0.5) * r, 2, '#ff7a1a', 30, 40, 0.3, -300); }
    for (const [id, m] of this.zones) if (!zs.has(id)) { this.scene.remove(m); this.zones.delete(id); }
  }
  updateFog(sources: any[]) {
    const now = performance.now(); if (now - this.fogT < 90) return; this.fogT = now;
    const c = this.fogCv.getContext('2d')!, N = this.fogCv.width, k = N / MAP; c.globalCompositeOperation = 'source-over'; c.fillStyle = 'rgb(150,150,150)'; c.fillRect(0, 0, N, N);
    for (const s of sources) { const r = s.r * k; const g = c.createRadialGradient(s.x * k, s.y * k, r * 0.6, s.x * k, s.y * k, r); g.addColorStop(0, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.beginPath(); c.arc(s.x * k, s.y * k, r, 0, 7); c.fill(); }
    this.fogTex.needsUpdate = true;
  }
  render(cx: number, cy: number) {
    const now = performance.now(), dt = Math.min(0.1, (now - this.last) / 1000); this.last = now; this.clock += dt;
    this.fpsN++; this.fpsT += dt; if (this.fpsT > 1) { this.fps = this.fpsN / this.fpsT; this.fpsN = 0; this.fpsT = 0; }
    this.water.uniforms.t.value = this.clock;
    const d = this.dist; this.cam.position.set(cx, Math.sin(this.tilt) * d, cy + Math.cos(this.tilt) * d); this.cam.lookAt(cx, 0, cy);
    this.sun.position.set(cx - 700, 1700, cy + 500); this.sun.target.position.set(cx, 0, cy);
    // partículas
    const g = this.parts.geometry, P = g.attributes.position.array, A = g.attributes.alpha.array;
    for (let k = 0; k < this.pN; k++) { const L = this.pLife[k * 2]; if (L <= 0) { if (A[k] !== 0) A[k] = 0; continue; } this.pLife[k * 2] = L - dt; P[k * 3] += this.pVel[k * 3] * dt; P[k * 3 + 1] += this.pVel[k * 3 + 1] * dt; P[k * 3 + 2] += this.pVel[k * 3 + 2] * dt; this.pVel[k * 3 + 1] -= 60 * dt; A[k] = Math.max(0, L / this.pLife[k * 2 + 1]); }
    g.attributes.position.needsUpdate = true; g.attributes.alpha.needsUpdate = true;
    this.rings = this.rings.filter(o => { o.t += dt; const k = o.t / o.life; if (k >= 1) { this.scene.remove(o.m); o.m.geometry.dispose(); return false; } if (o.pillar) { o.m.scale.set(1 - k * 0.5, 1, 1 - k * 0.5); } else o.m.scale.setScalar(o.r * (0.3 + k * 0.7)); o.m.material.opacity = 1 - k; return true; });
    if (this.marker.visible) { const k = (now - this.marker.userData.t) / 450; if (k > 1) this.marker.visible = false; else { this.marker.scale.setScalar(1.6 - k); (this.marker.material as any).opacity = 1 - k; } }
    this.renderer.render(this.scene, this.cam);
  }
  showMarker(x: number, z: number, attack: boolean) { this.marker.position.set(x, 3, z); (this.marker.material as any).color.set(attack ? '#f55' : '#7f7'); this.marker.visible = true; this.marker.userData.t = performance.now(); }
  groundAt(sx: number, sy: number) { const v = new THREE.Vector2(sx / innerWidth * 2 - 1, -(sy / innerHeight) * 2 + 1); this.ray.setFromCamera(v, this.cam); const p = new THREE.Vector3(); return this.ray.ray.intersectPlane(this.ground, p) ? [p.x, p.z] : [0, 0]; }
  project(x: number, y: number, z: number) { const v = new THREE.Vector3(x, y, z).project(this.cam); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight, v.z]; }
}

// Vitrina: un campeón en pedestal con animaciones en bucle (lobby y ?vitrina=<id>)
export class Showcase {
  renderer: THREE.WebGLRenderer; scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(32, 1, 10, 5000); r: any = null; t = 0; last = performance.now(); state = 'idle'; cv: HTMLCanvasElement; fixed: string | null = null;
  constructor(cv: HTMLCanvasElement) {
    this.cv = cv; this.renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); this.renderer.outputColorSpace = THREE.SRGBColorSpace; this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.shadowMap.enabled = true;
    this.scene.add(new THREE.HemisphereLight('#dfeeff', '#40354a', 1.3)); const d = new THREE.DirectionalLight('#fff1d6', 2.4); d.position.set(-150, 300, 250); d.castShadow = true; d.shadow.mapSize.set(1024, 1024); const sc = d.shadow.camera as any; sc.left = sc.bottom = -200; sc.right = sc.top = 200; this.scene.add(d);
    const rim = new THREE.DirectionalLight('#9cf', 1.2); rim.position.set(200, 150, -250); this.scene.add(rim);
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(120, 135, 24, 24), mat('#3a3f4a')); ped.position.y = -12; ped.receiveShadow = true; this.scene.add(ped);
    const rg = new THREE.Mesh(new THREE.TorusGeometry(128, 3, 6, 48), mat('#c8a85a', { metalness: 0.7, roughness: 0.3 })); rg.rotation.x = Math.PI / 2; this.scene.add(rg);
    const loop = () => { requestAnimationFrame(loop); this.frame(); }; loop();
  }
  set(id: string, team = '#3b8cff') { if (this.r) this.scene.remove(this.r.root); this.r = champModel(id, team); this.r.root.scale.setScalar(1.75); this.scene.add(this.r.root); }
  frame() {
    const w = this.cv.clientWidth, h = this.cv.clientHeight; if (!w || !h) return; if (this.cv.width !== Math.floor(w * this.renderer.getPixelRatio())) { this.renderer.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); }
    const now = performance.now(), dt = Math.min(0.1, (now - this.last) / 1000); this.last = now; this.t += dt; if (!this.r) return;
    const st = this.fixed || ['idle', 'run', 'attack', 'cast'][Math.floor(this.t / 2.5) % 4]; const ph = (this.t % 0.8) / 0.8;
    animate(this.r, { moving: st === 'run', atk: st === 'attack' ? ph : 0, cast: st === 'cast' ? (this.t % 1.2) / 1.2 : 0, recall: st === 'recall', dead: st === 'death' ? Math.min(1.2, (this.t % 3) ) : 0 }, this.t);
    this.r.root.rotation.y = this.fixed ? 0.5 : Math.sin(this.t * 0.4) * 0.7 + 0.3;
    this.cam.position.set(0, 190, 520); this.cam.lookAt(0, 105, 0); this.renderer.render(this.scene, this.cam);
  }
}
