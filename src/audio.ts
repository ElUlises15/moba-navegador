let ac: AudioContext | null = null; let last: any = {};
export function sfx(k: string) {
  try {
    if (!ac) ac = new AudioContext(); if (ac.state === 'suspended') ac.resume();
    const now = performance.now(); if (now - (last[k] || 0) < 70) return; last[k] = now;
    const P: any = { atk: [220, 0.05, 'square', 0.03], cast: [520, 0.12, 'sawtooth', 0.04], ult: [160, 0.5, 'sawtooth', 0.07], gold: [1200, 0.08, 'triangle', 0.05], kill: [660, 0.3, 'triangle', 0.08], death: [110, 0.6, 'sawtooth', 0.08], lvl: [880, 0.25, 'sine', 0.07], buy: [990, 0.1, 'triangle', 0.05], boom: [70, 0.5, 'square', 0.08], recall: [400, 0.4, 'sine', 0.04], recalled: [800, 0.3, 'sine', 0.05], win: [523, 0.8, 'triangle', 0.09] };
    const p = P[k]; if (!p) return;
    const o = ac.createOscillator(), g = ac.createGain(); o.type = p[2]; o.frequency.setValueAtTime(p[0], ac.currentTime);
    o.frequency.exponentialRampToValueAtTime(Math.max(40, p[0] * (k === 'lvl' || k === 'win' || k === 'gold' ? 1.6 : 0.5)), ac.currentTime + p[1]);
    g.gain.setValueAtTime(p[3], ac.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + p[1]);
    o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + p[1]);
  } catch {}
}
