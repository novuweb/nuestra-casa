import { findPath, inStairs, stairH, STAIRS, walkable, FLOOR_H } from '../world/layout.js';

// Movimiento compartido por personas y animales: posición x,z + planta + altura (escalera)
export class Mover {
  constructor(obj, speed = 1.6) {
    this.obj = obj; this.speed = speed;
    this.x = 0; this.z = 0; this.f = 0; this.y = 0; this.heading = 0;
    this.path = []; this.onArrive = null; this.moving = false; this.surfaceY = 0; // altura extra (sofá, cama...)
    this.free = false; // true = no restringir (zona exterior libre, ej. conduciendo)
  }
  place(x, z, f = 0, surf = 0) {
    this.x = x; this.z = z; this.f = f; this.surfaceY = surf; this.path = []; this.moving = false;
    this.y = this._h();
    this._apply();
  }
  _h() { return inStairs(this.x, this.z) ? stairH(this.z) : this.f * FLOOR_H; }
  _apply() { this.obj.position.set(this.x, this.y + this.surfaceY, this.z); this.obj.rotation.y = this.heading; }

  goTo(x, z, f, cb) {
    const p = findPath({ x: this.x, z: this.z, f: this.f }, { x, z, f });
    if (!p) return false;
    this.path = p; this.onArrive = cb || null; this.surfaceY = 0;
    return true;
  }
  stop() { this.path = []; this.moving = false; this.onArrive = null; }
  get busy() { return this.path.length > 0; }

  // Permiso de movimiento (control directo)
  canMove(ox, oz, nx, nz) {
    if (this.free) return true;
    const so = inStairs(ox, oz), sn = inStairs(nx, nz);
    if (so && sn) return nx > STAIRS.x0 + 0.15 && nx < STAIRS.x1 - 0.15;
    if (sn && !so) {
      if (nx < STAIRS.x0 + 0.15 || nx > STAIRS.x1 - 0.15) return false;
      return this.f === 0 ? oz < STAIRS.z0 : oz > STAIRS.z1;
    }
    if (so && !sn) {
      if (nz < STAIRS.z0) return walkable(nx, nz, 0);
      if (nz > STAIRS.z1) return walkable(nx, nz, 1);
      return false;
    }
    return walkable(nx, nz, this.f);
  }

  // movimiento directo con deslizamiento. dir = vector (x,z) normalizado * magnitud 0..1
  drive(dx, dz, dt, speedMul = 1) {
    const len = Math.hypot(dx, dz);
    if (len < 0.05) { this.moving = false; return false; }
    const m = Math.min(1, len);
    const sp = this.speed * speedMul * m * dt;
    const ux = dx / len, uz = dz / len;
    const nx = this.x + ux * sp, nz = this.z + uz * sp;
    let moved = false;
    if (this.canMove(this.x, this.z, nx, nz)) { this.x = nx; this.z = nz; moved = true; }
    else if (this.canMove(this.x, this.z, nx, this.z)) { this.x = nx; moved = true; }
    else if (this.canMove(this.x, this.z, this.x, nz)) { this.z = nz; moved = true; }
    this.heading = lerpAngle(this.heading, Math.atan2(ux, uz), Math.min(1, dt * 14));
    this.moving = moved;
    this.surfaceY = 0;
    this._post();
    return moved;
  }

  _post() {
    if (inStairs(this.x, this.z)) { this.y = stairH(this.z); this.f = this.y > FLOOR_H / 2 ? 1 : 0; }
    else this.y = this.f * FLOOR_H;
    this._apply();
  }

  update(dt, speedMul = 1) {
    if (this.path.length) {
      const t = this.path[0];
      const dx = t.x - this.x, dz = t.z - this.z, d = Math.hypot(dx, dz);
      const step = this.speed * speedMul * dt;
      if (d <= Math.max(step, 0.05)) {
        this.x = t.x; this.z = t.z;
        if (!inStairs(this.x, this.z)) this.f = t.f;
        this.path.shift();
        if (!this.path.length) { this.moving = false; const cb = this.onArrive; this.onArrive = null; this._post(); cb && cb(); return; }
      } else {
        this.x += (dx / d) * step; this.z += (dz / d) * step;
        this.heading = lerpAngle(this.heading, Math.atan2(dx, dz), Math.min(1, dt * 10));
        this.moving = true;
      }
      this._post();
    } else this.moving = false;
  }

  face(x, z) { this.heading = Math.atan2(x - this.x, z - this.z); this._apply(); }
}

export function lerpAngle(a, b, t) {
  let d = ((b - a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
  return a + d * t;
}
