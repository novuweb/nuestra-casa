import { pick, rand } from '../world/builder.js';
import { CONFIG } from '../config.js';

export function sitAt(h, x, z, f, seatH, headingTo) {
  const m = h.mover;
  m.stop(); m.place(x, z, f, seatH * CONFIG.size - 0.44 * h.s);
  if (headingTo !== undefined) { m.heading = headingTo; m._apply(); }
  h.anim = 'sit';
}

// ---------------- Niños ----------------
export class Kid {
  constructor(id, human, g) {
    this.id = id; this.h = human; this.g = g; this.mover = human.mover;
    this.mode = 'wander'; this.timer = rand(1, 4); this.hold_ = null; this.hidden = false; this.height = human.height;
    this.followT = 0; this.napT = 0; this.tucked = false; this.name = human.name;
    this.returnHour = 0;
  }
  get kind() { return 'kid'; }

  hold(o) {
    this.mode = 'hold'; this.hold_ = o; this.hidden = !!o.hidden; this.h.label.visible = !o.hidden;
    this.mover.stop(); this.mover.place(o.x, o.z, o.f, 0); this.h.anim = o.anim || 'idle';
    if (o.face) this.mover.face(o.face[0], o.face[1]);
  }
  release() {
    this.hidden = false; this.hold_ = null; this.mode = 'wander'; this.timer = 1.5; this.h.anim = 'idle'; this.h.label.visible = true; this.h.running = false;
  }
  follow() { this.mode = 'follow'; this.hidden = false; this.h.anim = 'idle'; this.mover.stop(); this.wakeUp(); this.h.label.visible = true; }
  wakeUp() { if (this.mode === 'sleep') this.mode = 'wander'; this.mover.surfaceY = 0; this.mover._apply(); }
  _bed() { return this.g.house.spots[this.id === 'boy' ? 'hijo.camaSurf' : 'hija.camaSurf']; }
  tuck(long = false) {
    const b = this._bed(); this.mode = 'sleep'; this.tucked = true; this.mover.stop(); this.mover.place(b.x, b.z, 1, b.y - 0.1); this.mover.heading = Math.PI / 2; this.mover._apply();
    this.h.anim = 'sleep'; this.napT = (long || this.g.day.isNight) ? 1e9 : 25; this.h.setVisible(true);
  }
  wake() {
    const b = this.g.house.spots[this.id === 'boy' ? 'hijo.cama' : 'hija.cama'];
    this.mode = 'wander'; this.tucked = false; this.mover.place(b.x, b.z, 1, 0); this.h.anim = 'stretch'; this.timer = 2.5; this.stretching = true;
  }
  waitBus() {
    this.mode = 'bus'; this.mover.stop(); const s = this.g.house.spots['puerta.bus']; this.h.anim = 'wave';
    this.mover.place(s.x + (this.id === 'boy' ? -0.5 : 0.5), s.z, 0, 0); this.mover.face(s.x, s.z + 5); this.mover._apply();
  }
  goAway(returnHour) { this.mode = 'away'; this.returnHour = returnHour; this.h.setVisible(false); this.mover.stop(); }

  _target() { return this.g.player.mover; }

  update(dt, ctx) {
    const m = this.mover, h = this.h, g = this.g;
    if (this.mode === 'away') { if (g.day.hour >= this.returnHour && g.day.hour < 20) { this.mode = 'wander'; h.setVisible(true); const s = g.house.spots['puerta.bus']; m.place(s.x + 0.5, s.z, 0, 0); this.timer = 1; g.toast(`${this.name} ha vuelto del cole 🎒`); } return; }
    if (this.mode === 'bus') { m.update(dt); return; }
    if (this.mode === 'hold') { m.update(dt); if (this.hold_ && this.hold_.anim && !m.moving) h.anim = this.hold_.anim; return; }
    if (this.mode === 'sleep') {
      if (this.napT < 1e8) { this.napT -= dt; if (this.napT <= 0) { this.wake(); } }
      else if (g.day.hour >= 8.5 && g.day.hour < 21) { this.wake(); }
      return;
    }
    if (this.mode === 'follow') {
      const p = this._target();
      this.followT -= dt;
      const d = Math.hypot(p.x - m.x, p.z - m.z);
      if (this.followT <= 0) { this.followT = 0.4; if (d > 1.6 || p.f !== m.f) { m.goTo(p.x - Math.sin(p.heading) * 1.1, p.z - Math.cos(p.heading) * 1.1, p.f); } }
      h.running = d > 4;
      m.update(dt, h.running ? 1.9 : 1);
      if (!m.moving) { h.anim = 'idle'; if (d < 3) m.face(p.x, p.z); }
      return;
    }
    // vagabundeo
    if (this.stretching) { this.timer -= dt; if (this.timer <= 0) { this.stretching = false; h.anim = 'idle'; } return; }
    const night = g.day.hour >= 23 || g.day.hour < 6.5;
    if (night && this.mode === 'wander' && !m.busy) { this.tuck(); return; }
    this.timer -= dt;
    if (!m.busy && this.timer <= 0) {
      const r = Math.random();
      if (r < 0.2) {
        const c = pick(g.cats.filter((k) => !k.pinned));
        if (c) { h.running = true; m.goTo(c.mover.x, c.mover.z, c.mover.f, () => { c.flee(m.x, m.z); h.running = false; this.timer = 1; }); h.anim = 'idle'; return; }
      }
      const sp = pick(g.kidSpots);
      h.anim = 'idle'; m.surfaceY = 0;
      h.running = Math.random() < 0.5;
      if (!m.goTo(sp.x, sp.z, sp.f, () => { h.running = false; this._arrive(sp); })) this.timer = 2;
    }
    m.update(dt, h.running ? 1.9 : 1);
    if (!m.moving && !m.busy && (h.anim === 'walk' || h.anim === 'run')) h.anim = 'idle';
  }
  _arrive(sp) {
    const h = this.h;
    if (sp.sit) { sitAt(h, sp.x, sp.z, sp.f, sp.sit, sp.head); this.timer = rand(8, 18); }
    else { h.anim = sp.anim || 'idle'; this.timer = rand(4, 10); }
  }
}

// ---------------- Pareja (el personaje no controlado) ----------------
export class Partner {
  constructor(g) { this.g = g; this.timer = 2; this.busy = false; this.state = 'idle'; }
  update(dt, h) {
    const m = h.mover, g = this.g;
    if (this.busy) { m.update(dt); return; }
    this.timer -= dt;
    m.update(dt);
    if (!m.busy && this.timer <= 0) {
      m.surfaceY = 0; h.anim = 'idle';
      const r = Math.random();
      const hr = g.day.hour;
      if (hr >= 23 || hr < 6.5) { // dormir en la cama
        const b = g.house.spots[h.kind === 'olmo' ? 'dorm.camaSurf1' : 'dorm.camaSurf2'];
        if (!this.sleeping) { m.goTo(b.x, b.z, 1, () => { this.sleeping = true; m.place(b.x, b.z, 1, b.y - 0.1); m.heading = Math.PI / 2; m._apply(); h.anim = 'sleep'; }); }
        this.timer = 4; return;
      }
      this.sleeping = false;
      if (r < 0.28) { const s = g.house.spots['salon.sofaSit']; const off = h.kind === 'olmo' ? 0.35 : -0.35; m.goTo(s.x + 0.3, s.z + off, 0, () => { sitAt(h, s.x, s.z + off, 0, 0.55, -Math.PI / 2); this.timer = rand(10, 20); }); this.timer = 3; }
      else if (r < 0.46) { const s = g.house.spots['cocina.fogones']; m.goTo(s.x, s.z, 0, () => { h.anim = 'work'; m.heading = -Math.PI / 2; m._apply(); this.timer = rand(6, 10); }); this.timer = 3; }
      else if (r < 0.68) { const c = pick(g.cats); m.goTo(c.mover.x - 0.5, c.mover.z, c.mover.f, () => { h.anim = 'pet'; m.face(c.mover.x, c.mover.z); this.timer = rand(5, 9); }); this.timer = 3; }
      else if (r < 0.82) { const s = g.house.spots['cocina.mesa']; m.goTo(s.x + rand(-1, 1), s.z, 0, () => { h.anim = 'idle'; this.timer = rand(5, 9); }); this.timer = 3; }
      else if (r < 0.92 && g.day.isDay) { const s = g.house.spots['jardin.mesa']; m.goTo(s.x + rand(-1.5, 1.5), s.z + rand(-1.5, 1), 0, () => { h.anim = 'idle'; this.timer = rand(6, 12); }); this.timer = 3; }
      else { const s = pick(g.kidSpots.filter((k) => k.f === 0 || h.mover.f === k.f)); m.goTo(s.x, s.z, s.f, () => { h.anim = 'idle'; this.timer = rand(4, 8); }); this.timer = 3; }
    }
    if (!m.moving && !this.busy && (h.anim === 'walk' || h.anim === 'run')) h.anim = 'idle';
  }
  interrupt(h) { h.mover.surfaceY = 0; this.sleeping = false; }
}
