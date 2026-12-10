import { MAP, WALL_RECTS, WALL_CIRCLES } from './data';
export const CELL = 50;
export const GN = MAP / CELL;
export const grid = new Uint8Array(GN * GN); // 1 = bloqueado
const PAD = 28;
export function wallAt(x: number, y: number, pad = 0) {
  if (x < 80 + pad || y < 80 + pad || x > MAP - 80 - pad || y > MAP - 80 - pad) return true;
  for (const r of WALL_RECTS) if (x > r[0] - pad && x < r[0] + r[2] + pad && y > r[1] - pad && y < r[1] + r[3] + pad) return true;
  for (const c of WALL_CIRCLES) { const dx = x - c[0], dy = y - c[1]; if (dx * dx + dy * dy < (c[2] + pad) ** 2) return true; }
  return false;
}
for (let j = 0; j < GN; j++) for (let i = 0; i < GN; i++) grid[j * GN + i] = wallAt(i * CELL + CELL / 2, j * CELL + CELL / 2, PAD) ? 1 : 0;
const blocked = (i: number, j: number) => i < 0 || j < 0 || i >= GN || j >= GN || grid[j * GN + i] === 1;
export function walkable(x: number, y: number) { return !blocked(Math.floor(x / CELL), Math.floor(y / CELL)); }
export function nearestWalkable(x: number, y: number) {
  if (walkable(x, y)) return [x, y];
  for (let r = CELL; r < 1200; r += CELL / 2) for (let a = 0; a < 16; a++) {
    const nx = x + Math.cos(a * Math.PI / 8) * r, ny = y + Math.sin(a * Math.PI / 8) * r;
    if (walkable(nx, ny)) return [nx, ny];
  }
  return [MAP / 2, MAP / 2];
}
export function lineClear(x0: number, y0: number, x1: number, y1: number) {
  const d = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(d / (CELL / 2));
  for (let k = 0; k <= n; k++) { const t = n ? k / n : 0; if (!walkable(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t)) return false; }
  return true;
}
// A* con heap binario
const gS = new Float32Array(GN * GN), came = new Int32Array(GN * GN), stamp = new Int32Array(GN * GN), closed = new Int32Array(GN * GN);
let cur = 0;
export function findPath(sx: number, sy: number, tx: number, ty: number): number[][] {
  [tx, ty] = nearestWalkable(tx, ty);
  if (lineClear(sx, sy, tx, ty)) return [[tx, ty]];
  cur++;
  let [ax, ay] = nearestWalkable(sx, sy);
  const si = Math.floor(ax / CELL), sj = Math.floor(ay / CELL), ti = Math.floor(tx / CELL), tj = Math.floor(ty / CELL);
  const start = sj * GN + si, goal = tj * GN + ti;
  const heap: number[] = [], hf: number[] = [];
  const push = (n: number, f: number) => { heap.push(n); hf.push(f); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (hf[p] <= hf[i]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; [hf[p], hf[i]] = [hf[i], hf[p]]; i = p; } };
  const pop = () => { const top = heap[0]; const ln = heap.pop()!, lf = hf.pop()!; if (heap.length) { heap[0] = ln; hf[0] = lf; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && hf[l] < hf[m]) m = l; if (r < heap.length && hf[r] < hf[m]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; [hf[m], hf[i]] = [hf[i], hf[m]]; i = m; } } return top; };
  const h = (n: number) => { const i = n % GN, j = (n / GN) | 0; const dx = Math.abs(i - ti), dy = Math.abs(j - tj); return dx + dy - 0.586 * Math.min(dx, dy); };
  stamp[start] = cur; gS[start] = 0; came[start] = -1; push(start, h(start));
  let found = false, it = 0;
  while (heap.length && it++ < 20000) {
    const n = pop(); if (closed[n] === cur) continue; closed[n] = cur;
    if (n === goal) { found = true; break; }
    const i = n % GN, j = (n / GN) | 0;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      if (!di && !dj) continue; const ni = i + di, nj = j + dj; if (blocked(ni, nj)) continue;
      if (di && dj && (blocked(i + di, j) || blocked(i, j + dj))) continue;
      const m = nj * GN + ni; const g = gS[n] + (di && dj ? 1.414 : 1);
      if (stamp[m] !== cur || g < gS[m]) { stamp[m] = cur; gS[m] = g; came[m] = n; push(m, g + h(m)); }
    }
  }
  if (!found) return [[tx, ty]];
  const pts: number[][] = []; let n = goal;
  while (n !== -1 && n !== start) { pts.push([(n % GN) * CELL + CELL / 2, ((n / GN) | 0) * CELL + CELL / 2]); n = came[n]; }
  pts.reverse(); pts[pts.length - 1] = [tx, ty];
  // suavizado
  const out: number[][] = []; let px = sx, py = sy, k = 0;
  while (k < pts.length) { let far = k; for (let q = pts.length - 1; q > k; q--) if (lineClear(px, py, pts[q][0], pts[q][1])) { far = q; break; } out.push(pts[far]); [px, py] = pts[far]; k = far + 1; }
  return out;
}
