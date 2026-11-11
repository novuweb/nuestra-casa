// Entrada: teclado, joystick virtual y botones del coche
export class Input {
  constructor(hud) {
    this.keys = new Set(); this.joy = { x: 0, y: 0 }; this.gas = false; this.brake = false;
    this.touch = matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window;
    this.onKey = {};
    addEventListener('keydown', (e) => {
      if (e.target && /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
      const k = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ', 'tab'].includes(k)) e.preventDefault();
      if (!e.repeat) { this.keys.add(k); this.onKey[k] && this.onKey[k](); }
    });
    addEventListener('keyup', (e) => this.keys.delete(e.key.toLowerCase()));
    addEventListener('blur', () => this.keys.clear());
    // joystick
    const joy = hud.querySelector('.joy'), knob = joy.querySelector('.knob');
    let id = null;
    const set = (e) => {
      const r = joy.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      let dx = e.clientX - cx, dy = e.clientY - cy; const m = Math.hypot(dx, dy), R = r.width / 2 - 8;
      if (m > R) { dx *= R / m; dy *= R / m; }
      knob.style.transform = `translate(${dx}px, ${dy}px)`;
      this.joy.x = dx / R; this.joy.y = -dy / R;
    };
    joy.addEventListener('pointerdown', (e) => { id = e.pointerId; joy.setPointerCapture(id); set(e); e.preventDefault(); });
    joy.addEventListener('pointermove', (e) => { if (e.pointerId === id) set(e); });
    const end = (e) => { if (e.pointerId === id) { id = null; this.joy.x = this.joy.y = 0; knob.style.transform = 'translate(0,0)'; } };
    joy.addEventListener('pointerup', end); joy.addEventListener('pointercancel', end);
    // botones del coche
    hud.querySelectorAll('[data-c]').forEach((b) => {
      const on = (v) => (e) => { e.preventDefault(); if (b.dataset.c === 'gas') this.gas = v; else this.brake = v; };
      b.addEventListener('pointerdown', on(true)); b.addEventListener('pointerup', on(false)); b.addEventListener('pointerleave', on(false)); b.addEventListener('pointercancel', on(false));
    });
  }
  has(...ks) { return ks.some((k) => this.keys.has(k)); }
  // vector de movimiento en pantalla: x derecha, y adelante
  move() {
    let x = this.joy.x, y = this.joy.y;
    if (this.has('a', 'arrowleft')) x -= 1; if (this.has('d', 'arrowright')) x += 1;
    if (this.has('w', 'arrowup')) y += 1; if (this.has('s', 'arrowdown')) y -= 1;
    const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; }
    return { x, y };
  }
}
