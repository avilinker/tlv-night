// First-shift guide: one short instruction at a time, each closes when the player has done it.
const $ = i => document.getElementById(i);
export class Coach {
  constructor(g, touch, done) { this.g = g; this.touch = touch; this.done = done; this.i = -1; $('coachX').onclick = () => this.end(); }
  begin() { this.i = 0; this.x0 = this.g.p.dist || 0; this.show(); return true; }
  steps() { const g = this.g; return [
    [this.touch ? 'גז ובלם בצד ימין. את העיגול משמאל גוררים לצדדים כדי לפנות. סעו קצת קדימה.' : 'W או חץ למעלה נותן גז, A ו־D פונים, רווח בולם. סעו קצת קדימה.', () => (g.p.dist || 0) - this.x0 > 14],
    ['עכשיו לעבודה: פתחו את הטלפון ובחרו הזמנה.', () => g.jobs.length > 0, 'phB'],
    ['סעו לפי החיצים שעל הכביש אל העמודה הכתומה, ועצרו בתוכה. אם האיסוף ברגל, לכו לפי החיצים, אספו וחזרו לרכב.', () => g.jobs.some(j => j.phase == 'drop') || g.done > this.d0],
    ['האוכל אצלכם. העמודה הטורקיז היא הלקוח. אם הוא גר למעלה, תצטרכו קוד, מעלית או מדרגות ודלת נכונה.', () => g.done > this.d0],
    ['זהו, אתם שליחים! בטלפון תמצאו גם יעדים, חנות ותחנות דלק וסוללות. משמרת טובה.', () => this.t > 9],
  ]; }
  show() { const s = this.steps()[this.i]; this.t = 0; this.d0 ??= this.g.done; $('coachT').textContent = s[0]; $('coachN').textContent = `${this.i + 1}/5`; $('coach').classList.add('show'); $('phB').classList.toggle('pulse', s[2] == 'phB'); }
  update(dt) { if (this.i < 0) return; this.t += dt; const s = this.steps(); if (this.t > 1.2 && s[this.i][1]()) { this.i++; if (this.i >= s.length) this.end(); else { this.g.s.order(); this.show(); } } }
  end() { this.i = -1; $('coach').classList.remove('show'); $('phB').classList.remove('pulse'); this.done(); }
}
