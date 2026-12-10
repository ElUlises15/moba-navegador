import './style.css';
import { CHAMPS, TEAM_COL, TEAM_NAMES } from './data';
import { HostT as Host, ClientT as Client } from './net';
import { Sim, DT } from './sim';
import { Game, esc, isTouch } from './game';
import { Showcase } from './r3d';
let show3d: Showcase | null = null;
const $ = (s: string) => document.querySelector(s) as HTMLElement;
const BOTN = ['Ceniza', 'Rocío', 'Trueno', 'Brisa', 'Pampa', 'Ombú', 'Yaguar', 'Carancho', 'Ñandú', 'Quebracho'];
let slots: any[] = Array(10).fill(null); let mySlot = -1; let isHost = false; let host: any = null; let client: any = null;
let game: Game | null = null; let sim: Sim | null = null; let fillBots = true; let started = false;
const peerSlot = new Map<string, number>();
const nameIn = $('#name') as HTMLInputElement; nameIn.value = localStorage.getItem('mnav-name') || 'Jugador' + Math.floor(Math.random() * 90 + 10);
nameIn.onchange = () => localStorage.setItem('mnav-name', nameIn.value.slice(0, 14));
const myName = () => (nameIn.value || 'Jugador').slice(0, 14);
const params = new URLSearchParams(location.search); const salaParam = params.get('sala');
if (salaParam) ($('#code') as HTMLInputElement).value = salaParam.toUpperCase();
const qSel = document.querySelector('#quality') as HTMLSelectElement; qSel.value = localStorage.getItem('mnav-q') || (isTouch ? 'bajo' : 'medio'); qSel.onchange = () => localStorage.setItem('mnav-q', qSel.value);
const status = (s: string) => { $('#status').textContent = s; };
function show(id: string) { for (const x of ['#menu', '#lobby', '#hud']) $(x).style.display = 'none'; $(id).style.display = id === '#hud' ? 'block' : 'flex'; }
// ----- lobby -----
function renderLobby() {
  const el = $('#slots'); el.innerHTML = '';
  for (let tm = 0; tm < 2; tm++) {
    const col = document.createElement('div'); col.className = 'team'; col.innerHTML = `<h3 style="color:${TEAM_COL[tm]}">Equipo ${TEAM_NAMES[tm]}</h3>`;
    for (let i = tm * 5; i < tm * 5 + 5; i++) { const s = slots[i]; const d = document.createElement('div'); d.className = 'slot' + (i === mySlot ? ' me' : '');
      d.innerHTML = s ? `<span class="dot" style="background:${CHAMPS[s.champ].col}"></span><b>${esc(s.name)}</b> · ${CHAMPS[s.champ].name} <small>${CHAMPS[s.champ].role}</small>` : `<small>${fillBots ? '🤖 Bot' : 'Libre'}</small>`;
      d.onclick = () => { if (!s) action({ k: 'move', slot: i }); }; col.appendChild(d); }
    el.appendChild(col);
  }
  const my = slots[mySlot]; if (my) { if (!show3d) show3d = new Showcase($('#preview') as HTMLCanvasElement); if ((show3d as any).cur !== my.champ + '-' + mySlot) { (show3d as any).cur = my.champ + '-' + mySlot; show3d.set(CHAMPS[my.champ].id, TEAM_COL[mySlot < 5 ? 0 : 1]); $('#prevname').innerHTML = `<b>${CHAMPS[my.champ].name}</b> · ${CHAMPS[my.champ].role}<br><small>${CHAMPS[my.champ].ab.map((a: any, i: number) => 'QWER'[i] + ': ' + a.n).join(' · ')}</small>`; } }
  const cp = $('#champs'); cp.innerHTML = '';
  CHAMPS.forEach((c, i) => { const b = document.createElement('button'); b.className = 'champ' + (slots[mySlot]?.champ === i ? ' sel' : ''); b.innerHTML = `<span class="pf" style="background:${c.col}">${c.name[0]}</span><b>${c.name}</b><small>${c.role}</small><em>${c.desc}</em>`; b.onclick = () => action({ k: 'pick', champ: i }); cp.appendChild(b); });
  $('#startbtn').style.display = isHost ? 'inline-block' : 'none'; $('#botsopt').style.display = isHost ? 'flex' : 'none';
  $('#waitnote').style.display = isHost ? 'none' : 'block';
}
function action(m: any) { if (isHost) hostHandle('host', m); else client?.send(m); }
function hostHandle(pid: string, m: any) {
  if (m.k === 'ping') return;
  if (m.k === 'hello') {
    if (started) { // unirse a partida en curso: tomar un bot
      const c = sim!.champs.find(c => c.ctrl === 'bot' && c.prevName === m.name) || sim!.champs.find(c => c.ctrl === 'bot');
      if (!c) { host!.send(pid, { k: 'full' }); return; }
      c.ctrl = 'human'; c.name = m.name.slice(0, 14); peerSlot.set(pid, c.slot); host!.send(pid, { k: 'start', me: c.id, team: c.team, slots });
      sim!.ev({ t: 'ann', s: `${c.name} se unió a la partida`, tm: c.team }); return;
    }
    const cnt = (t: number) => slots.slice(t * 5, t * 5 + 5).filter(Boolean).length;
    const tm = cnt(0) <= cnt(1) ? 0 : 1; let free = slots.findIndex((s, i) => !s && Math.floor(i / 5) === tm); if (free < 0) free = slots.findIndex(s => !s);
    if (free < 0) { host!.send(pid, { k: 'full' }); return; }
    slots[free] = { name: m.name.slice(0, 14), champ: Math.floor(Math.random() * CHAMPS.length), human: 1, pid }; peerSlot.set(pid, free); syncLobby(); return;
  }
  const si = pid === 'host' ? mySlot : peerSlot.get(pid); if (si == null) return;
  if (!started) {
    if (m.k === 'pick' && slots[si]) slots[si].champ = m.champ;
    if (m.k === 'move' && !slots[m.slot]) { slots[m.slot] = slots[si]; slots[si] = null; if (pid === 'host') mySlot = m.slot; else peerSlot.set(pid, m.slot); }
    syncLobby(); return;
  }
  if (m.k === 'cmd') { const c = sim!.champs.find(c => c.slot === si); if (c && c.ctrl === 'human') sim!.cmd(c, m.c); }
}
function syncLobby() { if (!host) return; for (const [pid, s] of peerSlot) host.send(pid, { k: 'lobby', slots, you: s, bots: fillBots }); renderLobby(); }
$('#hostbtn').onclick = () => {
  isHost = true; status('Creando sala…'); host = new Host();
  host.onMsg = hostHandle;
  host.onLeave = pid => { const si = peerSlot.get(pid); peerSlot.delete(pid); if (si == null) return;
    if (!started) { slots[si] = null; syncLobby(); } else { const c = sim!.champs.find(c => c.slot === si); if (c) { c.ctrl = 'bot'; c.prevName = c.name; sim!.ev({ t: 'ann', s: `${c.name} se desconectó: lo controla un bot hasta que vuelva`, tm: c.team }); } } };
  host.open(code => { slots = Array(10).fill(null); slots[0] = { name: myName(), champ: 0, human: 1, pid: 'host' }; mySlot = 0; enterLobby(code); }, e => status('No se pudo crear la sala: ' + e + '. Probá de nuevo.'));
};
$('#solobtn').onclick = () => { isHost = true; host = null; slots = Array(10).fill(null); slots[0] = { name: myName(), champ: Math.floor(Math.random() * 5), human: 1, pid: 'host' }; mySlot = 0; fillBots = true; startGame(); };
$('#joinbtn').onclick = () => {
  const code = ($('#code') as HTMLInputElement).value.trim().toUpperCase(); if (code.length < 4) return status('Escribí el código de la sala.');
  status('Conectando a la sala ' + code + '…'); isHost = false; client = new Client();
  client.onMsg = m => {
    if (m.k === 'lobby') { slots = m.slots; mySlot = m.you; fillBots = m.bots; if ($('#lobby').style.display !== 'flex') enterLobby(code); else renderLobby(); }
    if (m.k === 'full') status('La sala está llena.');
    if (m.k === 'start') { slots = m.slots; begin(m.me, m.team); }
    if (m.k === 's') game?.push(m.s);
  };
  client.onClose = () => { if (game && !game.ended) { $('#endov').style.display = 'flex'; $('#endtxt').textContent = 'Se cortó la conexión con el anfitrión'; $('#endtxt').style.color = '#f99'; } else { show('#menu'); status('El anfitrión cerró la sala.'); } };
  client.join(code, () => client!.send({ k: 'hello', name: myName() }), e => status(e));
};
function enterLobby(code: string) {
  show('#lobby'); $('#roomcode').textContent = code;
  const link = location.origin + location.pathname + '?sala=' + code; ($('#roomlink') as HTMLInputElement).value = link;
  $('#copybtn').onclick = async () => { try { await navigator.clipboard.writeText(link); $('#copybtn').textContent = '¡Copiado!'; } catch { ($('#roomlink') as HTMLInputElement).select(); } };
  $('#sharebtn').onclick = () => { if (navigator.share) navigator.share({ title: 'MOBA Navegador', text: 'Sumate a mi partida, sala ' + code, url: link }).catch(() => {}); else ($('#copybtn') as any).click(); };
  ($('#bots') as HTMLInputElement).onchange = e => { fillBots = (e.target as HTMLInputElement).checked; syncLobby(); };
  status(''); renderLobby();
}
$('#startbtn').onclick = () => startGame();
function startGame() {
  started = true;
  const used = [new Set<number>(), new Set<number>()];
  slots.forEach((s, i) => { if (s) used[i < 5 ? 0 : 1].add(s.champ); });
  let b = 0; const botOff = Math.floor(Math.random() * 10);
  const final = slots.map((s, i) => { if (s) return s; if (!fillBots) return null; const tm = i < 5 ? 0 : 1; let c = [0, 1, 2, 3, 4].find(x => !used[tm].has(x)) ?? Math.floor(Math.random() * 5); used[tm].add(c); return { name: BOTN[(b++ + botOff) % 10] + ' 🤖', champ: c, human: 0 }; });
  slots = final; sim = new Sim(final);
  for (const [pid, si] of peerSlot) { const c = sim.champs.find(c => c.slot === si)!; host!.send(pid, { k: 'start', me: c.id, team: c.team, slots }); }
  const mc = sim.champs.find(c => c.slot === mySlot)!;
  begin(mc.id, mc.team);
  let acc = 0, last = performance.now();
  setInterval(() => { const now = performance.now(); acc += (now - last) / 1000; last = now; let n = 0; while (acc >= DT && n++ < 10) { acc -= DT; sim!.step(); const s = sim!.snapshot(); host?.broadcast({ k: 's', s }); game?.push(s); } if (acc > 1) acc = 0; }, 1000 * DT / 2);
}
function begin(me: number, team: number) {
  show('#hud');
  game = new Game(isHost ? (c: any) => hostHandle('host', { k: 'cmd', c }) : (c: any) => client!.send({ k: 'cmd', c }), me, team, isHost);
  (window as any).__game = game;
  if (isTouch && innerHeight > innerWidth) { $('#rotate').style.display = 'block'; setTimeout(() => $('#rotate').style.display = 'none', 5000); }
}
(window as any).__dbg = () => ({ isHost, started, slots, mySlot, ents: game ? game.ents.size : 0, me: game?.myEnt() });
const vit = params.get('vitrina');
if (vit) { for (const x of ['#menu', '#lobby', '#hud']) $(x).style.display = 'none'; const cv = document.createElement('canvas'); cv.id = 'vitrina'; document.body.appendChild(cv); const sc = new Showcase(cv); const ci = CHAMPS.findIndex(c => c.id === vit); sc.set(vit, TEAM_COL[+(params.get('equipo') || 0)]); sc.fixed = params.get('anim'); const lb = document.createElement('div'); lb.id = 'vitlbl'; lb.innerHTML = `<b>${CHAMPS[ci].name}</b> — ${CHAMPS[ci].role}<br><small>${CHAMPS[ci].desc}</small>`; document.body.appendChild(lb); (window as any).__sc = sc; }
else show('#menu');
if (salaParam) status('Te invitaron a la sala ' + salaParam.toUpperCase() + '. Poné tu nombre y tocá «Unirse».');
