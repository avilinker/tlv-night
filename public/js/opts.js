// Device settings: how to steer (buttons or tilting the phone), button size and side, camera shake,
// the performance meter, and adding the game to the home screen.
import { store } from './store.js';
const $ = i => document.getElementById(i), cl = (v, a, b) => Math.max(a, Math.min(b, v)), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
const DEF = { steer: 'pad', sens: 1, size: 1, left: 0, shake: 1, fps: 0, buzz: 1 };
const ROWS = [
  ['steer', 'היגוי', [['pad', 'כפתורים'], ['tilt', 'הטיית הטלפון']], 1],
  ['sens', 'רגישות ההטיה', [[.7, 'רכה'], [1, 'רגילה'], [1.45, 'חדה']], 1],
  ['size', 'גודל הכפתורים', [[.86, 'קטן'], [1, 'רגיל'], [1.2, 'גדול']], 1],
  ['left', 'הגז והבלם', [[0, 'מימין'], [1, 'משמאל']], 1],
  ['shake', 'רעידות מצלמה', [[1, 'פועל'], [0, 'כבוי']]],
  ['fps', 'מד ביצועים', [[0, 'כבוי'], [1, 'מוצג']]],
];
export class Opts {
  constructor(touch) {
    this.touch = touch; const s = store.json('tlv-opts'); this.o = { ...DEF }; for (const [k, , L] of ROWS) if (L.some(v => v[0] === s[k])) this.o[k] = s[k]; this.roll = 0; this.zero = 0; this.seen = 0; this.subs = [];
    addEventListener('deviceorientation', e => this.turned(e)); addEventListener('beforeinstallprompt', e => { e.preventDefault(); this.ask = e; this.draw?.(); });
    this.app = matchMedia('(display-mode: standalone),(display-mode: fullscreen)').matches || navigator.standalone === true; $('setB').onclick = () => this.open(true); $('setX').onclick = () => this.open(false); $('set').addEventListener('click', e => { if (e.target === $('set')) this.open(false); }); this.apply();
  }
  get tilt() { return this.touch && this.o.steer == 'tilt'; }
  set(k, v) { this.o[k] = v; store.set('tlv-opts', JSON.stringify(this.o)); if (k == 'steer' && v == 'tilt') this.allow(); this.apply(); this.draw(); }
  apply() { const b = document.body.classList; b.toggle('tilt', this.tilt); b.toggle('lefty', this.touch && !!this.o.left); document.documentElement.style.setProperty('--k', this.o.size); $('fps').hidden = !this.o.fps; for (const f of this.subs) f(); }
  /* ---- tilt ---- */
  // iPhones hand over the motion sensor only after a tap and a yes
  async allow() { this.note = ''; const D = window.DeviceOrientationEvent; if (!D) return this.lost('במכשיר הזה אין חיישן הטיה.'); try { if (D.requestPermission) { const r = await D.requestPermission(); if (r != 'granted') return this.lost('הדפדפן לא אישר גישה לחיישן ההטיה.'); } } catch { return this.lost('הדפדפן לא מאפשר כאן הטיה. באתר המשחק עצמו זה אמור לעבוד.'); } clearTimeout(this.tw); this.tw = setTimeout(() => { if (this.tilt && !this.seen) this.lost('לא מגיע מידע מחיישן ההטיה. חזרנו לכפתורים.'); }, 2500); }
  lost(t) { this.o.steer = 'pad'; store.set('tlv-opts', JSON.stringify(this.o)); this.note = t; this.apply(); this.draw(); this.say?.(t); }
  // the sideways part of gravity in the plane of the screen, whichever way the phone is held
  turned(e) { if (e.gamma === null || e.beta === null) return; this.seen = performance.now(); const b = e.beta * Math.PI / 180, g = e.gamma * Math.PI / 180, x = Math.cos(b) * Math.sin(g), y = -Math.sin(b), a = ((screen.orientation?.angle ?? window.orientation ?? 0) + 360) % 360; const s = a == 90 ? -y : a == 270 ? y : a == 180 ? -x : x; this.roll = Math.asin(cl(s, -1, 1)) * 57.3; }
  centre() { this.zero = cl(this.roll, -20, 20); }
  get steer() { if (!this.tilt || !this.seen) return 0; const d = this.roll - this.zero, m = Math.max(0, Math.abs(d) - 2.2) * this.o.sens / 24; return Math.sign(d) * Math.min(1, m) ** 1.15; }
  /* ---- panel ---- */
  open(v) { $('set').classList.toggle('show', v); $('set').inert = !v; if (v) { this.note = ''; this.draw(); $('set').focus({ preventScroll: true }); } }
  draw() {
    const L = $('setL'); if (!$('set').classList.contains('show')) return; L.textContent = ''; for (const [k, n, O, t] of ROWS) { if (t && !this.touch || k == 'sens' && !this.tilt) continue; const r = el('div', 'srow'), g = el('div', 'seg'); g.setAttribute('role', 'group'); g.setAttribute('aria-label', n); for (const [v, x] of O) { const b = el('button', '', x); b.setAttribute('aria-pressed', this.o[k] === v); b.onclick = () => this.set(k, v); g.append(b); } r.append(el('b', '', n), g); L.append(r); if (k == 'steer' && this.note) L.append(el('p', 'warn', this.note)); if (k == 'sens') { const b = el('button', 'wide', 'זה הישר שלי'); b.onclick = () => { this.centre(); b.textContent = 'נשמר'; }; L.append(el('p', 'hint', 'מטים את הטלפון ימינה ושמאלה כמו הגה. החזיקו אותו כמו שנוח ולחצו:'), b); } }
    const h = el('div', 'srow col'); h.append(el('b', '', 'מסך מלא')); if (this.app) h.append(el('p', 'hint', 'המשחק כבר פתוח כאפליקציה.')); else if (this.ask) { const b = el('button', 'wide', 'להוסיף למסך הבית'); b.onclick = async () => { this.ask.prompt(); await this.ask.userChoice.catch(() => { }); this.ask = null; this.draw(); }; h.append(b); } else if (/iP(hone|ad|od)/.test(navigator.userAgent)) h.append(el('p', 'hint', 'בספארי, באתר המשחק: לוחצים על שיתוף, ואז על "הוספה למסך הבית". משם המשחק נפתח בלי שורת הדפדפן.')); else if (document.documentElement.requestFullscreen) { const b = el('button', 'wide', document.fullscreenElement ? 'יציאה ממסך מלא' : 'מסך מלא'); b.onclick = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => { h.append(el('p', 'warn', 'אי אפשר לפתוח כאן מסך מלא.')); }).then(() => setTimeout(() => this.draw(), 200)); h.append(b); } L.append(h);
  }
  /* ---- performance meter: numbers worth a screenshot ---- */
  meter(ms, cpu, i) { if (!this.o.fps) return; this.n = (this.n || 0) + 1; this.a = (this.a || 0) + ms; this.c = (this.c || 0) + cpu; this.w = Math.max(this.w || 0, ms); if (this.a < 700) return; const f = v => v.toFixed(1); $('fps').textContent = `${Math.round(1000 * this.n / this.a)} fps  avg ${f(this.a / this.n)}  max ${f(this.w)}  js ${f(this.c / this.n)}  ${i.w}x${i.h}  draws ${i.d}  tri ${(i.t / 1e6).toFixed(2)}M  ${i.q}`; this.n = this.a = this.c = this.w = 0; }
  buzz(p) { try { navigator.vibrate?.(p); } catch { } }
}
