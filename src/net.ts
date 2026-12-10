import Peer from 'peerjs';
const PREFIX = 'mobanav-ul15-';
const ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const newCode = () => Array.from({ length: 5 }, () => ABC[Math.floor(Math.random() * ABC.length)]).join('');
export class Host {
  peer: Peer; conns = new Map<string, any>(); code = '';
  onMsg: (id: string, m: any) => void = () => {}; onLeave: (id: string) => void = () => {}; onJoin: (id: string) => void = () => {};
  open(cb: (code: string) => void, err: (e: string) => void, tries = 0) {
    this.code = newCode();
    this.peer = new Peer(PREFIX + this.code, { debug: 0 }); (window as any).__net = this;
    this.peer.on('open', () => cb(this.code));
    this.peer.on('error', (e: any) => { if (e.type === 'unavailable-id' && tries < 4) { this.peer.destroy(); this.open(cb, err, tries + 1); } else if (!['peer-unavailable'].includes(e.type)) err(String(e.type || e)); });
    this.peer.on('disconnected', () => { try { this.peer.reconnect(); } catch {} });
    this.peer.on('connection', (conn: any) => {
      conn.on('open', () => { this.conns.set(conn.peer, { conn, seen: performance.now() }); this.onJoin(conn.peer); });
      conn.on('data', (m: any) => { const c = this.conns.get(conn.peer); if (c) c.seen = performance.now(); this.onMsg(conn.peer, m); });
      const bye = () => { if (this.conns.has(conn.peer)) { this.conns.delete(conn.peer); this.onLeave(conn.peer); } };
      conn.on('close', bye); conn.on('error', bye);
    });
    setInterval(() => { const now = performance.now(); for (const [id, c] of this.conns) if (now - c.seen > 10000) { try { c.conn.close(); } catch {} this.conns.delete(id); this.onLeave(id); } }, 2000);
  }
  send(id: string, m: any) { const c = this.conns.get(id); if (c && c.conn.open) try { c.conn.send(m); } catch {} }
  broadcast(m: any) { for (const id of this.conns.keys()) this.send(id, m); }
}
export class Client {
  peer: Peer; conn: any; onMsg: (m: any) => void = () => {}; onClose: () => void = () => {};
  join(code: string, ok: () => void, err: (e: string) => void) {
    this.peer = new Peer({ debug: 0 }); (window as any).__net = this;
    let opened = false;
    const to = setTimeout(() => { if (!opened) err('No se pudo conectar a la sala (tiempo agotado). Revisá el código o probá otra red.'); }, 15000);
    this.peer.on('open', () => {
      this.conn = this.peer.connect(PREFIX + code.toUpperCase(), { reliable: true });
      this.conn.on('open', () => { opened = true; clearTimeout(to); ok(); setInterval(() => this.send({ k: 'ping' }), 2000); });
      this.conn.on('data', (m: any) => this.onMsg(m));
      this.conn.on('close', () => this.onClose());
    });
    this.peer.on('error', (e: any) => { clearTimeout(to); err(e.type === 'peer-unavailable' ? 'La sala no existe o el anfitrión cerró la partida.' : 'Error de conexión: ' + (e.type || e)); });
  }
  send(m: any) { if (this.conn?.open) try { this.conn.send(m); } catch {} }
}

// Transporte local SOLO para pruebas automáticas (?prueba=bc): mismo protocolo, por BroadcastChannel entre pestañas del mismo navegador.
const BC = new URLSearchParams(location.search).get('prueba') === 'bc';
class BcHost extends Host {
  open(cb: (code: string) => void) {
    this.code = newCode(); const ch = new BroadcastChannel('mnav-' + this.code);
    ch.onmessage = (ev: any) => { const { from, m, to } = ev.data; if (to !== 'host') return;
      if (m === '__open') { this.conns.set(from, { conn: { open: true, send: (x: any) => ch.postMessage({ to: from, m: x }), close() {} }, seen: performance.now() }); this.onJoin(from); return; }
      if (m === '__close') { if (this.conns.has(from)) { this.conns.delete(from); this.onLeave(from); } return; }
      const c = this.conns.get(from); if (c) c.seen = performance.now(); this.onMsg(from, m); };
    setInterval(() => { const now = performance.now(); for (const [id, c] of this.conns) if (now - c.seen > 10000) { this.conns.delete(id); this.onLeave(id); } }, 2000);
    setTimeout(() => cb(this.code), 50);
  }
}
class BcClient extends Client {
  ch: any; id = Math.random().toString(36).slice(2);
  join(code: string, ok: () => void) {
    this.ch = new BroadcastChannel('mnav-' + code.toUpperCase());
    this.ch.onmessage = (ev: any) => { if (ev.data.to === this.id) this.onMsg(ev.data.m); };
    this.conn = { open: true, send: (m: any) => this.ch.postMessage({ from: this.id, to: 'host', m }) };
    this.conn.send('__open'); setTimeout(ok, 50); setInterval(() => this.send({ k: 'ping' }), 2000);
  }
}
export const HostT: any = BC ? BcHost : Host;
export const ClientT: any = BC ? BcClient : Client;
