import * as THREE from 'three';
import { Mover } from '../characters/mover.js';
import { makeLabel } from '../ui/labels.js';
import { pick, rand } from '../world/builder.js';
import { CSS2DObject } from 'three/examples/jsm/renderers/CSS2DRenderer.js';

const matCache = {};
const M = (c) => matCache[c] || (matCache[c] = new THREE.MeshStandardMaterial({ color: c, roughness: 0.9 }));
const sphG = new THREE.SphereGeometry(1, 10, 8);
const cylG = new THREE.CylinderGeometry(1, 1, 1, 8);
const coneG = new THREE.ConeGeometry(1, 1, 4);

function S(p, r, c, x, y, z, sx = 1, sy = 1, sz = 1) { const m = new THREE.Mesh(sphG, M(c)); m.scale.set(r * sx, r * sy, r * sz); m.position.set(x, y, z); m.castShadow = true; p.add(m); return m; }
function C(p, r, h, c, x, y, z) { const m = new THREE.Mesh(cylG, M(c)); m.scale.set(r, h, r); m.position.set(x, y, z); m.castShadow = true; p.add(m); return m; }

const COL = {
  orange: { body: 0xE8873A, stripe: 0xC76A22, chest: 0xF2B27A, eyes: 0x6fbf4a },
  siamese: { body: 0xF2E3C6, dark: 0x4A3A30, eyes: 0x5BA8E0 },
  gray: { body: 0xA3A3A3, spot: 0x5E5E5E, eyes: 0xe0c040 },
};

export class Cat {
  constructor(name, type, seed, house) {
    this.name = name; this.type = type; this.house = house;
    this.obj = new THREE.Group();
    this.rig = new THREE.Group(); this.obj.add(this.rig);
    const sc = 0.88 + (seed % 7) * 0.04; this.rig.scale.setScalar(sc); this.sc = sc;
    const c = COL[type];
    const bodyG = this.body = new THREE.Group(); bodyG.position.y = 0.2; this.rig.add(bodyG);
    // cuerpo
    S(bodyG, 0.15, c.body, 0, 0, 0, 0.9, 0.85, 1.8);
    // cabeza
    this.head = new THREE.Group(); this.head.position.set(0, 0.1, 0.27); bodyG.add(this.head);
    const headC = type === 'siamese' ? c.body : c.body;
    S(this.head, 0.11, headC, 0, 0.02, 0, 1.05, 0.95, 0.95);
    for (const sx of [-1, 1]) {
      const ear = new THREE.Mesh(coneG, M(type === 'siamese' ? c.dark : c.body)); ear.scale.set(0.05, 0.09, 0.03); ear.position.set(sx * 0.07, 0.12, -0.01); ear.castShadow = true; this.head.add(ear);
      S(this.head, 0.02, c.eyes, sx * 0.045, 0.05, 0.095, 1, 1.3, 0.5);
      S(this.head, 0.009, 0x111111, sx * 0.045, 0.05, 0.105, 0.6, 1.4, 0.4);
    }
    S(this.head, 0.015, 0xE8A0A0, 0, -0.005, 0.105);
    if (type === 'siamese') S(this.head, 0.075, c.dark, 0, -0.015, 0.045, 1, 0.85, 0.8);
    if (type === 'orange') { for (let i = -1; i <= 1; i++) S(this.head, 0.01, c.stripe, i * 0.03, 0.1, 0.06, 0.6, 2.2, 0.5); S(bodyG, 0.08, c.chest, 0, -0.04, 0.15, 1, 0.9, 1.1); }
    // patas
    this.legs = [];
    for (const [x, z] of [[-0.07, 0.17], [0.07, 0.17], [-0.07, -0.17], [0.07, -0.17]]) {
      const g = new THREE.Group(); g.position.set(x, -0.04, z); bodyG.add(g);
      C(g, 0.032, 0.18, type === 'siamese' ? c.dark : c.body, 0, -0.09, 0);
      S(g, 0.04, type === 'siamese' ? c.dark : (type === 'orange' ? c.chest : c.body), 0, -0.18, 0.012, 1, 0.7, 1.3);
      this.legs.push(g);
    }
    // cola
    this.tail = new THREE.Group(); this.tail.position.set(0, 0.02, -0.27); bodyG.add(this.tail);
    const tc = type === 'siamese' ? c.dark : c.body;
    const t1 = C(this.tail, 0.025, 0.2, tc, 0, 0.07, -0.05); t1.rotation.x = -0.7;
    const t2 = C(this.tail, 0.022, 0.2, tc, 0, 0.2, -0.13); t2.rotation.x = -0.15;
    S(this.tail, 0.027, type === 'orange' ? c.stripe : tc, 0, 0.31, -0.14);
    // marcas
    if (type === 'orange') for (let i = 0; i < 4; i++) S(bodyG, 0.04, c.stripe, 0, 0.115, -0.15 + i * 0.1, 3, 0.25, 0.7);
    if (type === 'gray') {
      let s = seed * 9301 + 49297; const r = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
      for (let i = 0; i < 8; i++) { const a = r() * Math.PI * 2, z = (r() - 0.5) * 0.4; S(bodyG, 0.04 + r() * 0.04, c.spot, Math.sin(a) * 0.12, Math.cos(a) * 0.12, z, 1, 1, 1).scale.multiplyScalar(1); }
      S(this.head, 0.04, c.spot, 0.04, 0.09, 0.03, 1, 0.5, 1);
    }
    this.hatAnchor = new THREE.Group(); this.hatAnchor.position.set(0, 0.13, 0); this.head.add(this.hatAnchor);
    // etiqueta + Zzz
    this.label = makeLabel(name); this.label.position.set(0, 0.62 * sc, 0); this.obj.add(this.label);
    const z = document.createElement('div'); z.className = 'zzz'; z.textContent = 'Zzz';
    this.zzz = new CSS2DObject(z); this.zzz.position.set(0.1, 0.38 * sc, 0.1); this.zzz.visible = false; this.obj.add(this.zzz);

    this.mover = new Mover(this.obj, 1.0);
    this.state = 'idle'; this.timer = rand(1, 6); this.anim = 'sit'; this.time = Math.random() * 10; this.phase = 0;
    this.pinned = null; this.spot = null; this.follow = null; this.fleeing = 0; this.hidden = false; this.vis = true;
    this.cur = { tilt: 0, hy: 0, bodyY: 0.2, curl: 0 };
    this.meowTimer = rand(10, 40);
  }

  pin(p) { // {x,z,f,y,anim}  (tareas: gato en el árbol, en la encimera, escondido...)
    this.pinned = p; this.mover.stop(); this.mover.place(p.x, p.z, p.f, p.y || 0); this.anim = p.anim || 'sit';
    if (p.treeY) this.obj.position.y += p.treeY;
  }
  unpin() { this.pinned = null; this.state = 'idle'; this.timer = 1; this.mover.surfaceY = 0; this.mover.place(this.mover.x, this.mover.z, this.mover.f, 0); }

  flee(fromX, fromZ) {
    if (this.pinned) return;
    const spots = this.house.catSpots.filter((s) => s.kind === 'walk' || s.kind === 'play');
    const sp = spots.reduce((best, s) => { const d = Math.hypot(s.x - fromX, s.z - fromZ); return !best || (s.f === this.mover.f && d > best.d && d < 12) ? { s, d } : best; }, null);
    if (sp) { this.mover.goTo(sp.s.x, sp.s.z, sp.s.f, () => { this.state = 'idle'; this.timer = 1.5; }); this.state = 'flee'; this.fleeing = 2.5; }
  }

  chooseNext(hour, ctx) {
    const sp = this.house.catSpots;
    const night = hour >= 22 || hour < 6.5;
    let pool;
    if (night) pool = sp.filter((s) => s.kind === 'sleep');
    else {
      const r = Math.random();
      if (r < 0.38) pool = sp.filter((s) => s.f === 0 && s.z > 0 && s.z < 6 && s.x > -1 && s.x < 3);       // habitación de gatos
      else if (r < 0.52) pool = sp.filter((s) => s.kind === 'sleep');
      else if (r < 0.64) pool = sp.filter((s) => s.kind === 'sun');
      else pool = sp;
      if (ctx.weather === 'snow') pool = pool.filter((s) => s.kind !== 'sun');
    }
    const s = pick(pool);
    this.spot = s;
    if (!this.mover.goTo(s.x, s.z, s.f, () => this._arrive(s))) { this.state = 'idle'; this.timer = 3; return; }
    this.state = 'goto';
  }

  _arrive(s) {
    this.mover.surfaceY = s.y || 0;
    this.state = 'act';
    if (s.kind === 'sleep' || s.kind === 'sun') { this.anim = 'sleep'; this.timer = rand(25, 70); }
    else if (s.kind === 'scratch') { this.anim = 'scratch'; this.timer = rand(4, 9); }
    else if (s.kind === 'play') { this.anim = 'play'; this.timer = rand(5, 12); }
    else { this.anim = 'sit'; this.timer = rand(3, 8); }
  }

  update(dt, ctx) {
    this.time += dt;
    const m = this.mover;
    if (!this.pinned) {
      if (this.follow) {
        // seguir al jugador si lleva comida
        const p = this.follow;
        this._ft = (this._ft || 0) - dt;
        if (this._ft <= 0) { this._ft = 0.6; if (Math.hypot(p.mover.x - m.x, p.mover.z - m.z) > 1.4 || p.mover.f !== m.f) m.goTo(p.mover.x, p.mover.z, p.mover.f); }
        this.state = 'follow'; this.anim = 'sit';
      } else if (this.state === 'follow') { this.state = 'idle'; this.timer = 1; }
      this.fleeing -= dt;
      if (this.state === 'idle') { this.timer -= dt; this.anim = 'sit'; if (this.timer <= 0) this.chooseNext(ctx.hour, ctx); }
      else if (this.state === 'act') { this.timer -= dt; if (this.timer <= 0) { this.state = 'idle'; this.timer = rand(1, 4); m.surfaceY = 0; m._apply(); } }
      else if (this.state === 'goto' && !m.busy) { this.state = 'idle'; this.timer = 1; }
      const run = this.state === 'flee';
      m.update(dt, run ? 3.2 : 1);
    }
    if (m.moving) this.anim = this.state === 'flee' ? 'run' : 'walk';
    else if (this.anim === 'walk' || this.anim === 'run') this.anim = 'sit';
    // maullar
    this.meowTimer -= dt;
    if (this.meowTimer <= 0) { this.meowTimer = rand(20, 60); if (!this.hidden && ctx.onMeow) ctx.onMeow(this); }
    this._pose(dt);
  }

  _pose(dt) {
    const a = this.anim, T = this.time, c = this.cur;
    let tilt = 0, hy = 0.2, curl = 0, ly = 0, legShow = true, headX = 0, tailZ = 0, lift = 0;
    if (a === 'walk' || a === 'run') {
      this.phase += dt * (a === 'run' ? 16 : 9);
      this.legs.forEach((l, i) => { l.rotation.x = Math.sin(this.phase + (i % 2 ? Math.PI : 0) + (i > 1 ? Math.PI / 2 : 0)) * (a === 'run' ? 0.9 : 0.55); });
      tailZ = Math.sin(T * 3) * 0.15; hy = 0.2 + Math.abs(Math.sin(this.phase)) * (a === 'run' ? 0.03 : 0.01);
    } else {
      this.legs.forEach((l) => { l.rotation.x *= 0.8; });
      if (a === 'sit') { tilt = -0.35; hy = 0.15; headX = -0.25; this.legs[2].rotation.x = -1.3; this.legs[3].rotation.x = -1.3; tailZ = Math.sin(T * 1.5) * 0.3; }
      else if (a === 'sleep') { curl = 1; hy = 0.12; headX = 0.5; tailZ = 0; }
      else if (a === 'scratch') { tilt = -1.0; hy = 0.3; this.legs[0].rotation.x = -2.2 + Math.sin(T * 9) * 0.5; this.legs[1].rotation.x = -2.2 - Math.sin(T * 9) * 0.5; }
      else if (a === 'play') { lift = Math.abs(Math.sin(T * 5)) * 0.12; hy = 0.2 + lift; tilt = Math.sin(T * 5) * 0.3; tailZ = Math.sin(T * 8) * 0.4; this.legs[0].rotation.x = Math.sin(T * 10) * 0.8; }
      else if (a === 'sunbathe') { curl = 0.6; hy = 0.12; }
      tailZ += Math.sin(T * 1.2) * 0.08;
    }
    const k = Math.min(1, dt * 8);
    c.tilt += (tilt - c.tilt) * k; c.bodyY += (hy - c.bodyY) * k; c.curl += (curl - c.curl) * k; c.hy += (headX - c.hy) * k;
    this.body.position.y = c.bodyY; this.body.rotation.x = c.tilt;
    this.body.scale.set(1 + c.curl * 0.08, 1 - c.curl * 0.22, 1 - c.curl * 0.25);
    this.head.rotation.x = c.hy; this.head.position.z = 0.27 - c.curl * 0.1; this.head.position.y = 0.1 - c.curl * 0.04;
    this.tail.rotation.z = tailZ; this.tail.rotation.x = c.curl * 1.3;
    this.tail.position.z = -0.27 + c.curl * 0.18;
    for (const l of this.legs) l.visible = c.curl < 0.5;
    this.zzz.visible = a === 'sleep' && !this.hidden && this.vis;
    this.label.visible = !this.hidden && this.vis;
  }

  setVisible(v) { this.vis = v; this.obj.visible = v; }
}
