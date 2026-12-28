// Saved progress. Kept in this browser at once, and in the player's own private row of the page's database,
// because an app's web view may forget browser storage between visits. The newer copy wins at start.
const LK = 'tlv-all', OLD = ['tlv-save', 'tlv-time', 'tlv-wx', 'tlv-q', 'tlv-city', 'tlv-ride', 'tlv-radio', 'tlv-coach'];
const wait = ms => new Promise(r => setTimeout(r, ms));
const ok = e => e && typeof e == 'object' && e.kv && typeof e.kv == 'object' && Number.isFinite(e.t);
class Store {
  constructor() {
    this.kv = {}; this.t = 0; this.doc = null; this.state = 'local'; this.ready = false; this.dirty = false; this.busy = null; this.seen = () => { }; this.keep = true;
    try { const e = JSON.parse(localStorage.getItem(LK) || 'null'); if (ok(e)) { this.kv = { ...e.kv }; this.t = e.t; } else for (const k of OLD) { const v = localStorage.getItem(k); if (v !== null) { this.kv[k] = v; this.t = 1; } } localStorage.setItem('tlv-probe', '1'); localStorage.removeItem('tlv-probe'); } catch { this.keep = false; }
    this.mine = new Set();
  }
  get(k) { return this.kv[k] ?? null; }
  set(k, v) { v = String(v); if (this.kv[k] === v) return; this.kv[k] = v; this.t = Date.now(); this.mine.add(k); try { localStorage.setItem(LK, JSON.stringify({ t: this.t, kv: this.kv })); } catch { this.keep = false; } this.dirty = true; this.later(); }
  tell(s) { this.state = s; this.seen(s); }
  async open() { // resolves when the saved copy is known, or after a short wait; a slower answer is handed to `late`
    if (!window.claude?.use) return; let gave = false; const job = this.cloud().then(e => { if (!e) return; if (!gave) { if (e.t > this.t) { this.kv = { ...e.kv }; this.t = e.t; } else if (e.t < this.t) { this.dirty = true; this.later(); } } else this.behind(e); }).catch(e => { console.warn('save', e); this.tell('local'); });
    await Promise.race([job, wait(this.t ? 3500 : 15000)]); gave = true;
  }
  async cloud() { // null when there is nothing newer to read; writing starts only after a real answer
    const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]); const id = await user?.id?.(); if (!db || !id) { this.tell('local'); return null; }
    const doc = db.doc(`data/users/${id}/save`); let s = await doc.get(); for (let i = 0; i < 4 && s.metadata?.fromCache; i++) { await wait(1500); s = await doc.get(); } if (s.metadata?.fromCache) throw new Error('offline'); this.doc = doc; this.ready = true; this.tell('cloud'); const e = s.exists ? s.data() : null; if (ok(e)) return { t: e.t, kv: { ...e.kv } }; if (this.t) { this.dirty = true; this.later(); } return null;
  }
  behind(e) { if (this.t >= e.t && this.kv['tlv-save'] && !this.mine.has('tlv-save')) { this.dirty = true; this.later(); return; } const now = this.kv, kv = { ...e.kv }; for (const k of this.mine) if (k != 'tlv-save' && k != 'tlv-shift') kv[k] = now[k]; this.kv = kv; this.t = Date.now(); this.dirty = true; if (this.onLate) this.onLate(e.kv); else this.held = e.kv; this.later(); }
  set late(f) { this.onLate = f; if (this.held) { f(this.held); this.held = null; } }
  later() { if (!this.ready || this.tm) return; this.tm = setTimeout(() => { this.tm = 0; this.push(); }, 1500); }
  async push() { if (!this.ready || !this.dirty) return this.busy; if (this.busy) { await this.busy; return this.push(); } this.dirty = false; this.busy = this.doc.set({ t: this.t, kv: { ...this.kv } }).then(() => { this.fails = 0; if (this.state != 'cloud') this.tell('cloud'); }, e => { console.warn('save', e); this.dirty = true; this.tell('retry'); this.fails = (this.fails || 0) + 1; if (this.fails < 8) setTimeout(() => this.push(), 6000 * this.fails); }).finally(() => { this.busy = null; }); return this.busy; }
  flush(ms = 2500) { return Promise.race([Promise.resolve(this.push()), wait(ms)]); }
  json(k) { try { return JSON.parse(this.kv[k] || 'null') || {}; } catch { return {}; } }
}
export const store = new Store();
await store.open();
