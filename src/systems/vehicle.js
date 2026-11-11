import * as THREE from 'three';
import { Batch } from '../world/builder.js';
import { onRoad, PARK, surfaceY } from '../world/terrain.js';

export class Car {
  constructor() {
    this.group = new THREE.Group();
    const b = new Batch();
    const body = 0x2C4A6E;
    b.box([0, 0.65, 0], [2.0, 0.7, 4.5], body); b.box([0, 1.2, -0.2], [1.9, 0.6, 2.6], body);
    b.box([0, 1.3, -0.2], [1.92, 0.4, 2.4], 0x9fd0ee); b.box([0, 0.35, 0], [2.04, 0.2, 4.54], 0x1d324a);
    b.box([0, 1.55, -0.3], [1.9, 0.08, 2.3], 0x203a57);
    b.box([0.7, 0.68, 2.25], [0.4, 0.2, 0.06], 0xFFF3B0); b.box([-0.7, 0.68, 2.25], [0.4, 0.2, 0.06], 0xFFF3B0);
    b.box([0.7, 0.68, -2.25], [0.4, 0.2, 0.06], 0xD93A3A); b.box([-0.7, 0.68, -2.25], [0.4, 0.2, 0.06], 0xD93A3A);
    b.box([0, 1.7, -0.3], [1.5, 0.05, 0.08], 0x888888); b.box([0, 1.7, -0.9], [1.5, 0.05, 0.08], 0x888888);
    this.shell = b.build(); this.group.add(this.shell);
    this.wheels = [];
    const wm = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.9 });
    for (const [x, z] of [[1.0, 1.5], [-1.0, 1.5], [1.0, -1.5], [-1.0, -1.5]]) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.3, 14), wm); w.rotation.z = Math.PI / 2; w.position.set(x, 0.4, z); w.castShadow = true;
      const wg = new THREE.Group(); wg.position.set(x, 0.4, z); w.position.set(0, 0, 0); wg.add(w);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.32, 8), new THREE.MeshStandardMaterial({ color: 0xcccccc })); hub.rotation.z = Math.PI / 2; wg.add(hub);
      this.group.add(wg); this.wheels.push(wg);
    }
    this.x = PARK.x; this.z = PARK.z; this.ry = PARK.ry; this.v = 0; this.steer = 0;
    this.driving = false;
    this._place();
  }
  park() { this.x = PARK.x; this.z = PARK.z; this.ry = PARK.ry; this.v = 0; this._place(); }
  _place() { this.y = surfaceY(this.x, this.z); this.group.position.set(this.x, this.y, this.z); this.group.rotation.y = this.ry; }
  get nearHome() { return Math.hypot(this.x - PARK.x, this.z - PARK.z) < 14; }

  _ok(x, z) {
    // cuatro esquinas
    const c = Math.cos(this.ry), s = Math.sin(this.ry), L = 2.2, W = 1.0;
    for (const [lx, lz] of [[W, L], [-W, L], [W, -L], [-W, -L]]) {
      const px = x + lx * c + lz * s, pz = z - lx * s + lz * c;
      if (!onRoad(px, pz)) return false;
    }
    return true;
  }

  update(dt, input) {
    // input: {throttle -1..1, steer -1..1}
    const maxV = 18, acc = 14;
    const th = input.throttle;
    if (th > 0.05) this.v += acc * th * dt;
    else if (th < -0.05) this.v += (this.v > 0.3 ? -acc * 1.6 : -acc * 0.55) * -th * dt * (this.v > 0.3 ? 1 : 1);
    else this.v *= Math.pow(0.45, dt);
    if (th < -0.05 && this.v > 0.3) this.v += th * acc * 1.6 * dt * 0 ; // frenada ya aplicada arriba
    this.v = THREE.MathUtils.clamp(this.v, -6, maxV);
    this.steer += (input.steer - this.steer) * Math.min(1, dt * 7);
    const turn = this.steer * 1.7 * THREE.MathUtils.clamp(this.v / 6, -1, 1) * (this.v < 0 ? 1 : 1);
    const nry = this.ry - turn * dt;
    const ox = this.ry;
    this.ry = nry;
    const nx = this.x + Math.sin(this.ry) * this.v * dt, nz = this.z + Math.cos(this.ry) * this.v * dt;
    if (this._ok(nx, nz)) { this.x = nx; this.z = nz; }
    else { this.ry = ox; this.v *= -0.25; } // choque suave contra el borde
    for (const w of this.wheels) w.children[0].rotation.x += this.v * dt * 2.4;
    this.group.rotation.z = -this.steer * 0.02 * Math.min(1, Math.abs(this.v) / 10);
    this._place();
  }
}
