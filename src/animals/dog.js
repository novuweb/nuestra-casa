import * as THREE from 'three';
import { Mover } from '../characters/mover.js';
import { makeLabel } from '../ui/labels.js';
import { rand, LMat } from '../world/builder.js';

const matCache = {};
const M = (c) => matCache[c] || (matCache[c] = new LMat({ color: c, roughness: 0.9 }));
const sphG = new THREE.SphereGeometry(1, 12, 10);
const cylG = new THREE.CylinderGeometry(1, 1, 1, 8);
const coneG = new THREE.ConeGeometry(1, 1, 5);
const S = (p, r, c, x, y, z, sx = 1, sy = 1, sz = 1) => { const m = new THREE.Mesh(sphG, M(c)); m.scale.set(r * sx, r * sy, r * sz); m.position.set(x, y, z); m.castShadow = true; p.add(m); return m; };
const C = (p, r, h, c, x, y, z) => { const m = new THREE.Mesh(cylG, M(c)); m.scale.set(r, h, r); m.position.set(x, y, z); m.castShadow = true; p.add(m); return m; };

export class Dog {
  constructor(name, garden) {
    this.name = name; this.garden = garden;
    this.obj = new THREE.Group(); this.rig = new THREE.Group(); this.obj.add(this.rig);
    const fur = 0xC8914F, snout = 0xE6C9A0;
    this.body = new THREE.Group(); this.body.position.y = 0.5; this.rig.add(this.body);
    S(this.body, 0.26, fur, 0, 0, 0, 0.9, 0.85, 1.7);
    S(this.body, 0.17, snout, 0, -0.1, 0.18, 1, 0.8, 1.2);
    this.head = new THREE.Group(); this.head.position.set(0, 0.2, 0.5); this.body.add(this.head);
    S(this.head, 0.17, fur, 0, 0, 0, 1, 0.95, 1);
    S(this.head, 0.11, snout, 0, -0.05, 0.16, 1, 0.8, 1.2);
    S(this.head, 0.045, 0x201410, 0, -0.01, 0.27, 1, 0.8, 0.8);
    for (const sx of [-1, 1]) {
      S(this.head, 0.028, 0x201410, sx * 0.075, 0.06, 0.13, 1, 1.2, 0.6);
      const ear = S(this.head, 0.07, 0x9b6a35, sx * 0.14, 0.1, -0.03, 0.5, 1.6, 1); ear.rotation.z = sx * 0.4;
    }
    // collar rojo
    const col = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.025, 6, 14), M(0xD93A3A)); col.position.set(0, 0.17, 0.32); col.rotation.x = 1.1; this.body.add(col);
    S(this.body, 0.03, 0xE6C84A, 0, 0.0, 0.43);
    this.legs = [];
    for (const [x, z] of [[-0.14, 0.34], [0.14, 0.34], [-0.14, -0.34], [0.14, -0.34]]) {
      const g = new THREE.Group(); g.position.set(x, -0.1, z); this.body.add(g);
      C(g, 0.06, 0.4, fur, 0, -0.2, 0); S(g, 0.07, snout, 0, -0.4, 0.02, 1, 0.7, 1.3);
      this.legs.push(g);
    }
    this.tail = new THREE.Group(); this.tail.position.set(0, 0.1, -0.52); this.body.add(this.tail);
    const t = C(this.tail, 0.05, 0.4, fur, 0, 0.17, -0.08); t.rotation.x = -0.6;
    this.label = makeLabel(name); this.label.position.set(0, 1.05, 0); this.obj.add(this.label);
    this.hatAnchor = new THREE.Group(); this.hatAnchor.position.set(0, 0.17, 0); this.head.add(this.hatAnchor);

    this.mover = new Mover(this.obj, 2.2);
    this.state = 'idle'; this.timer = 2; this.anim = 'sit'; this.time = 0; this.phase = 0; this.barkT = rand(15, 40);
    this.cur = { tilt: 0, y: 0.5, hx: 0 };
    this.vis = true; this.locked = false; this.leash = null;
  }

  pick() { return { x: rand(-13, 13), z: rand(8.5, 31) }; }

  update(dt, ctx, skip) {
    this.time += dt;
    const m = this.mover, pl = ctx.player;
    if (!this.locked) {
      this.timer -= dt;
      const inGarden = pl && pl.mover.f === 0 && pl.mover.z > 6.5;
      const dp = pl ? Math.hypot(pl.mover.x - m.x, pl.mover.z - m.z) : 99;
      if (this.leash) {
        this._ft = (this._ft || 0) - dt;
        if (this._ft <= 0) { this._ft = 0.5; if (dp > 1.6) m.goTo(pl.mover.x - 1, pl.mover.z - 1, 0); }
        this.state = 'leash';
      } else if (this.state === 'leash') { this.state = 'idle'; this.timer = 1; }
      else if (this.state === 'idle' && this.timer <= 0) {
        const r = Math.random();
        if (inGarden && dp < 14 && r < 0.55) { m.goTo(pl.mover.x + rand(-1.5, 1.5), pl.mover.z + rand(-1.5, 1.5), 0, () => { this.state = 'idle'; this.timer = rand(2, 4); this.anim = 'sit'; this.wag = true; }); this.state = 'go'; this.run = true; }
        else if (r < 0.15) { // perseguir a un gato del jardín
          const c = ctx.cats.find((k) => k.mover.f === 0 && k.mover.z > 7 && !k.pinned);
          if (c) { m.goTo(c.mover.x, c.mover.z, 0, () => { c.flee(m.x, m.z); this.state = 'idle'; this.timer = 1; }); this.state = 'go'; this.run = true; }
          else this.timer = 2;
        } else if (r < 0.75) { const p = this.pick(); m.goTo(p.x, p.z, 0, () => { this.state = 'idle'; this.timer = rand(1, 4); }); this.state = 'go'; this.run = Math.random() < 0.5; }
        else { this.state = 'rest'; this.timer = rand(5, 12); }
      } else if (this.state === 'rest') { if (this.timer <= 0) { this.state = 'idle'; this.timer = 1; } }
      else if (this.state === 'go' && !m.busy) { this.state = 'idle'; this.timer = 1.5; }
      m.update(dt, this.run ? 2.4 : 1);
    }
    if (m.moving) { this.anim = this.run ? 'run' : 'walk'; }
    else { this.anim = this.state === 'rest' ? 'lie' : 'sit'; }
    if (!m.moving && this.state !== 'go') this.run = false;
    this.barkT -= dt;
    if (this.barkT <= 0) { this.barkT = rand(18, 50); if (ctx.onBark) ctx.onBark(this); this.barking = 0.5; }
    if (this.barking > 0) this.barking -= dt;
    if (!skip) this._pose(dt);
  }

  _pose(dt) {
    const a = this.anim, T = this.time, c = this.cur;
    let ty = 0.5, tilt = 0, hx = 0, wag = 0.5;
    if (a === 'walk' || a === 'run') {
      this.phase += dt * (a === 'run' ? 14 : 8);
      this.legs.forEach((l, i) => { l.rotation.x = Math.sin(this.phase + (i % 2 ? Math.PI : 0) + (i > 1 ? Math.PI : 0)) * (a === 'run' ? 0.9 : 0.55); });
      ty = 0.5 + Math.abs(Math.sin(this.phase)) * (a === 'run' ? 0.06 : 0.015); wag = 1.5;
    } else {
      this.legs.forEach((l) => { l.rotation.x *= 0.8; });
      if (a === 'sit') { tilt = -0.5; ty = 0.38; this.legs[2].rotation.x = -1.2; this.legs[3].rotation.x = -1.2; wag = 2.5; }
      else if (a === 'lie') { ty = 0.28; this.legs.forEach((l, i) => { l.rotation.x = i < 2 ? -1.2 : 1.0; }); wag = 0.4; }
    }
    if (this.barking > 0) { hx = -0.5; ty += Math.abs(Math.sin(T * 25)) * 0.03; }
    const k = Math.min(1, dt * 8);
    c.tilt += (tilt - c.tilt) * k; c.y += (ty - c.y) * k; c.hx += (hx - c.hx) * k;
    this.body.position.y = c.y; this.body.rotation.x = c.tilt; this.head.rotation.x = c.hx - c.tilt * 0.6;
    this.tail.rotation.z = Math.sin(T * 10 * wag) * 0.5 * Math.min(1, wag);
    this.label.visible = this.vis;
  }
  setVisible(v) { this.vis = v; this.obj.visible = v; }
}
