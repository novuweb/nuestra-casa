import * as THREE from 'three';
import { LMat } from '../world/builder.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { Mover } from './mover.js';
import { makeLabel } from '../ui/labels.js';
import { CONFIG } from '../config.js';

const matCache = {};
const M = (c, r = 0.8) => matCache[c + ':' + r] || (matCache[c + ':' + r] = new LMat({ color: c, roughness: r }));
const sphGeo = new THREE.SphereGeometry(1, 12, 10);
const cylGeo = new THREE.CylinderGeometry(1, 1, 1, 10);
const boxGeo = new THREE.BoxGeometry(1, 1, 1);

function sph(parent, r, c, x, y, z, sx = 1, sy = 1, sz = 1) {
  const m = new THREE.Mesh(sphGeo, M(c)); m.scale.set(r * sx, r * sy, r * sz); m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m;
}
function cyl(parent, rt, rb, h, c, x, y, z) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, 10), M(c)); m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m;
}
function box(parent, w, h, d, c, x, y, z) {
  const m = new THREE.Mesh(boxGeo, M(c)); m.scale.set(w, h, d); m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m;
}
function rng(seed) { let s = seed; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }

const BASE_H = 1.8; // altura del modelo base (con pelo)

export class Human {
  /** kind: 'olmo' | 'agarfa' | 'boy' | 'girl' */
  constructor(kind, name, height, col, dot) {
    this.kind = kind; this.name = name; this.height = height; this.col = col;
    this.kid = kind === 'boy' || kind === 'girl';
    this.obj = new THREE.Group();
    this.rig = new THREE.Group();
    const s = height / BASE_H; this.rig.scale.setScalar(s); this.s = s;
    this.obj.add(this.rig);
    this.pivot = new THREE.Group(); this.pivot.position.y = 0.88; this.rig.add(this.pivot);
    this.legL = new THREE.Group(); this.legR = new THREE.Group();
    this.legL.position.x = -0.1; this.legR.position.x = 0.1;
    this.armL = new THREE.Group(); this.armR = new THREE.Group();
    this.armL.position.set(-0.25, 0.55, 0); this.armR.position.set(0.25, 0.55, 0);
    this.pivot.add(this.legL, this.legR, this.armL, this.armR);
    this._body(); this._head(); this._legs(); this._arms();

    this.mover = new Mover(this.obj, this.kid ? 1.6 : 2.5);
    this.cur = { lx: 0, rx: 0, ax: 0, bx: 0, az: 0, bz: 0, py: 0.88, pr: 0, hr: 0, pz: 0 };
    this.anim = 'idle'; this.time = Math.random() * 10; this.phase = 0;
    this.ring = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.55, 28), new THREE.MeshBasicMaterial({ color: dot || 0xffffff, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false }));
    this.ring.scale.setScalar(CONFIG.size); this.ring.rotation.x = -Math.PI / 2; this.ring.position.y = 0.04; this.ring.visible = false; this.obj.add(this.ring);

    this.label = makeLabel(name, dot ? '#' + new THREE.Color(dot).getHexString() : null);
    this.label.position.set(0, height + 0.45, 0);
    this.obj.add(this.label);
    this.carry = new THREE.Group(); this.carry.position.set(0, 0.35, 0.34); this.pivot.add(this.carry);
    this.carried = null;
    this.hats = {};
  }

  _body() {
    const c = this.col, k = this.kind, P = this.pivot;
    const torsoC = c.top;
    const torso = new THREE.Mesh(new RoundedBoxGeometry(0.4, 0.55, 0.23, 3, 0.07), M(torsoC)); torso.position.y = 0.3; torso.castShadow = true; P.add(torso);
    this.torso = torso;
    box(P, 0.36, 0.2, 0.22, k === 'girl' ? c.top : c.pants, 0, 0.0, 0);
    cyl(P, 0.05, 0.06, 0.1, c.skin, 0, 0.62, 0);
    if (k === 'olmo') {
      box(P, 0.15, 0.13, 0.01, c.print, 0, 0.36, 0.118);
      box(P, 0.08, 0.05, 0.012, 0xffffff, 0, 0.36, 0.124);
      const chain = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.008, 6, 16), M(c.chain, 0.3)); chain.position.set(0, 0.59, 0.03); chain.rotation.x = 1.3; P.add(chain);
    }
    if (k === 'agarfa') {
      const sh = new THREE.Shape(); sh.moveTo(-0.1, 0.575); sh.lineTo(0.1, 0.575); sh.lineTo(0, 0.38); sh.closePath();
      const v = new THREE.Mesh(new THREE.ShapeGeometry(sh), M(c.skin)); v.position.z = 0.1175; P.add(v);
      // hombros desnudos
      box(P, 0.1, 0.05, 0.2, c.skin, -0.2, 0.585, 0); box(P, 0.1, 0.05, 0.2, c.skin, 0.2, 0.585, 0);
      box(P, 0.03, 0.06, 0.21, c.top, -0.1, 0.59, 0); box(P, 0.03, 0.06, 0.21, c.top, 0.1, 0.59, 0);
    }
    if (k === 'girl') {
      const sk = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.32, 0.32, 14), M(c.top)); sk.position.y = -0.09; sk.castShadow = true; P.add(sk);
      box(P, 0.12, 0.05, 0.12, 0xffffff, 0, 0.5, 0.115).scale.set(0.2, 0.04, 0.01);
    }
  }

  _legs() {
    const c = this.col, k = this.kind;
    for (const L of [this.legL, this.legR]) {
      const side = L.position.x < 0 ? -1 : 1;
      if (k === 'olmo') { cyl(L, 0.085, 0.07, 0.8, c.pants, 0, -0.42, 0); }
      else if (k === 'agarfa') {
        cyl(L, 0.1, 0.13, 0.8, c.pants, 0, -0.42, 0);
        // flecos a los lados
        for (let i = 0; i < 7; i++) box(L, 0.012, 0.13 + (i % 2) * 0.03, 0.035, c.fringe, side * (0.115 + i * 0.002), -0.44 - i * 0.055 + 0.15, 0.01);
        for (let i = 0; i < 6; i++) box(L, 0.025, 0.05, 0.03, 0x1b1b1b, side * 0.02, -0.25 - i * 0.07, 0.115).rotation.z = 0.2; // desgastados
      } else if (k === 'boy') { cyl(L, 0.085, 0.09, 0.4, c.pants, 0, -0.2, 0); cyl(L, 0.058, 0.055, 0.42, c.skin, 0, -0.6, 0); }
      else { cyl(L, 0.06, 0.055, 0.8, c.skin, 0, -0.42, 0); }
      // zapatilla
      box(L, 0.12, 0.08, 0.24, c.shoes, 0, -0.84, 0.05);
      box(L, 0.125, 0.03, 0.25, 0xcfcfcf, 0, -0.875, 0.05);
    }
  }

  _arms() {
    const c = this.col, k = this.kind;
    for (const A of [this.armL, this.armR]) {
      if (k === 'olmo' || k === 'boy') {
        cyl(A, 0.058, 0.055, 0.22, c.top, 0, -0.1, 0);
        cyl(A, 0.045, 0.04, 0.4, c.skin, 0, -0.4, 0);
      } else if (k === 'girl') {
        cyl(A, 0.052, 0.05, 0.15, c.top, 0, -0.07, 0); cyl(A, 0.045, 0.04, 0.46, c.skin, 0, -0.38, 0);
      } else cyl(A, 0.05, 0.04, 0.62, c.skin, 0, -0.31, 0);
      sph(A, 0.046, c.skin, 0, -0.63, 0);
      if (k === 'agarfa') sph(A, 0.02, c.nails, 0, -0.68, 0.025);
    }
  }

  _head() {
    const c = this.col, k = this.kind;
    this.head = new THREE.Group(); this.head.position.y = 0.7; this.pivot.add(this.head);
    const H = this.head;
    if (this.kid) H.scale.setScalar(1.2);
    sph(H, 0.12, c.skin, 0, 0, 0, 1, 1.08, 1);
    sph(H, 0.025, c.skin, -0.12, 0, 0); sph(H, 0.025, c.skin, 0.12, 0, 0);
    sph(H, 0.016, c.eyes, -0.047, 0.015, 0.108, 1, 1.2, 0.6); sph(H, 0.016, c.eyes, 0.047, 0.015, 0.108, 1, 1.2, 0.6);
    sph(H, 0.006, 0xffffff, -0.043, 0.02, 0.117); sph(H, 0.006, 0xffffff, 0.051, 0.02, 0.117);
    sph(H, 0.016, c.skin, 0, -0.02, 0.118, 1, 0.8, 1).material = M(new THREE.Color(c.skin).multiplyScalar(0.93).getHex());
    const browC = k === 'olmo' ? 0x1b0f0a : c.hair;
    const bw = k === 'olmo' ? 0.022 : 0.012;
    const b1 = box(H, 0.055, bw, 0.012, browC, -0.047, 0.065, 0.108); b1.rotation.z = k === 'olmo' ? 0.12 : 0.05;
    const b2 = box(H, 0.055, bw, 0.012, browC, 0.047, 0.065, 0.108); b2.rotation.z = k === 'olmo' ? -0.12 : -0.05;
    box(H, 0.04, 0.008, 0.01, 0xb5675a, 0, -0.058, 0.108);
    // mejillas
    if (k === 'agarfa' || k === 'girl') { sph(H, 0.02, 0xe99a8a, -0.07, -0.03, 0.095, 1, 0.6, 0.4); sph(H, 0.02, 0xe99a8a, 0.07, -0.03, 0.095, 1, 0.6, 0.4); }
    this.headTop = new THREE.Group(); this.headTop.position.set(0, 0.12, 0); H.add(this.headTop);
    this._hair(H);
  }

  _hair(H) {
    const c = this.col, k = this.kind, hc = c.hair;
    if (k === 'olmo' || k === 'boy') {
      const R = rng(k === 'olmo' ? 7 : 11);
      const N = k === 'olmo' ? 40 : 30, rs = k === 'olmo' ? 1 : 0.9;
      sph(H, 0.128, hc, 0, 0.045, -0.01, 1, 0.8, 1.05);
      for (let i = 0; i < N; i++) {
        const th = R() * Math.PI * 2, ph = Math.pow(R(), 0.8) * 1.25;
        const rr = 0.125;
        const x = rr * Math.sin(ph) * Math.cos(th), z = rr * Math.sin(ph) * Math.sin(th), y = rr * Math.cos(ph) * 1.05 + 0.02;
        if (z > 0.05 && y < 0.1) continue; // no tapar la cara
        sph(H, (0.045 + R() * 0.02) * rs, hc, x, y, z);
      }
      for (let i = 0; i < 7; i++) sph(H, (0.05 + R() * 0.012) * rs, hc, -0.095 + i * 0.032, 0.095 + R() * 0.012, 0.085 + R() * 0.02); // flequillo rizado
      for (let i = 0; i < 4; i++) sph(H, 0.04 * rs, hc, -0.075 + i * 0.05, 0.078, 0.112);
      for (let i = 0; i < 7; i++) sph(H, (0.06 + R() * 0.015) * rs, hc, (R() - 0.5) * 0.14, 0.15 + R() * 0.03, (R() - 0.5) * 0.12); // volumen superior
      for (let i = 0; i < 6; i++) sph(H, 0.045 * rs, hc, (i % 2 ? 0.11 : -0.11) + (R() - 0.5) * 0.02, 0.0 + R() * 0.05, -0.04 - R() * 0.06); // patillas / nuca
    } else {
      sph(H, 0.13, hc, 0, 0.035, -0.012, 1, 0.85, 1.05);
      if (k === 'agarfa') {
        box(H, 0.27, 0.54, 0.06, hc, 0, -0.17, -0.105);
        box(H, 0.06, 0.45, 0.1, hc, -0.128, -0.12, -0.02); box(H, 0.06, 0.45, 0.1, hc, 0.128, -0.12, -0.02);
        box(H, 0.05, 0.3, 0.06, hc, -0.12, -0.19, 0.045); box(H, 0.05, 0.3, 0.06, hc, 0.12, -0.19, 0.045);
        box(H, 0.012, 0.012, 0.2, 0x140b07, 0, 0.128, 0.03);
        for (const sx of [-1, 1]) { const f = box(H, 0.1, 0.05, 0.06, hc, sx * 0.06, 0.092, 0.095); f.rotation.z = sx * -0.45; }
        this.torso.userData.hairBack = true;
      } else {
        // coleta
        for (const sx of [-1, 1]) { const f = box(H, 0.1, 0.05, 0.06, hc, sx * 0.06, 0.092, 0.095); f.rotation.z = sx * -0.45; }
        sph(H, 0.045, 0xf28db2, 0, 0.06, -0.14);
        const tail = cyl(H, 0.05, 0.015, 0.34, hc, 0, -0.1, -0.18); tail.rotation.x = -0.25;
        box(H, 0.012, 0.012, 0.2, 0x140b07, 0, 0.12, 0.03);
      }
    }
  }

  // ---- animación ----
  setCarry(mesh) {
    if (this.carried) this.carry.remove(this.carried);
    this.carried = mesh || null;
    if (mesh) { mesh.position.set(0, 0, 0); this.carry.add(mesh); }
  }

  update(dt) {
    this.time += dt;
    const m = this.mover;
    let a = this.anim;
    const moving = m.moving && (a === 'idle' || a === 'walk' || a === 'run' || a === 'carry');
    if (moving) a = this.running ? 'run' : 'walk';
    const t = { lx: 0, rx: 0, ax: 0, bx: 0, az: 0, bz: 0, py: 0.88, pr: 0, hr: 0, pz: 0 };
    const T = this.time;
    const breathe = Math.sin(T * 2.2) * 0.012;
    if (a === 'walk' || a === 'run') {
      this.phase += dt * (a === 'run' ? 12 : 8.5);
      const amp = a === 'run' ? 0.95 : 0.65;
      t.lx = Math.sin(this.phase) * amp; t.rx = -t.lx;
      t.ax = -t.lx * 0.8; t.bx = -t.rx * 0.8;
      t.py = 0.88 + Math.abs(Math.sin(this.phase)) * 0.025;
      if (this.carried) { t.ax = -1.0; t.bx = -1.0; }
    } else {
      t.ax = Math.sin(T * 1.6) * 0.04; t.bx = -t.ax; t.az = 0.04; t.bz = -0.04;
      t.py = 0.88 + breathe;
      if (a === 'carry' || this.carried) { t.ax = -1.0; t.bx = -1.0; }
      if (a === 'sit' || a === 'drive') {
        t.py = 0.88 - 0.44; t.lx = -1.5; t.rx = -1.5; t.ax = -0.4; t.bx = -0.4;
        if (a === 'drive') { t.ax = -1.2; t.bx = -1.2; }
      } else if (a === 'lie' || a === 'sleep') {
        t.py = 0.2; t.pr = -Math.PI / 2; t.ax = 0.05; t.bx = 0.05; t.az = 0.2; t.bz = -0.2; t.py += breathe * 2;
      } else if (a === 'stretch') {
        t.ax = -3.0 + Math.sin(T * 3) * 0.08; t.bx = t.ax; t.az = 0.35; t.bz = -0.35; t.hr = -0.2; t.pr = -0.12;
      } else if (a === 'wave') {
        t.bx = -2.7; t.bz = -0.25 + Math.sin(T * 10) * 0.3;
      } else if (a === 'work') {
        t.ax = -1.15 + Math.sin(T * 9) * 0.35; t.bx = -1.15 - Math.sin(T * 9) * 0.35; t.hr = 0.2; t.pr = 0.12;
      } else if (a === 'crouch' || a === 'pet') {
        t.py = 0.88 - 0.34; t.lx = -1.1; t.rx = -1.1; t.ax = -0.9 + (a === 'pet' ? Math.sin(T * 6) * 0.25 : 0); t.bx = -0.9; t.hr = 0.25; t.pr = 0.25;
      } else if (a === 'cry') {
        t.ax = -2.1; t.bx = -2.1; t.az = 0.4; t.bz = -0.4; t.hr = 0.45; t.pz = Math.sin(T * 25) * 0.025;
      } else if (a === 'argue') {
        t.ax = -1.6 + Math.sin(T * 8) * 0.4; t.bx = -1.6 - Math.sin(T * 8) * 0.4; t.pz = Math.sin(T * 9) * 0.05;
      } else if (a === 'hide') {
        t.py = 0.88 - 0.4; t.lx = -1.3; t.rx = -1.3; t.ax = -2.3; t.bx = -2.3; t.hr = 0.5;
      } else if (a === 'wait') { t.az = 0.1; t.bz = -0.1; }
    }
    const k = Math.min(1, dt * 12), c = this.cur;
    for (const key in t) c[key] += (t[key] - c[key]) * k;
    this.legL.rotation.x = c.lx; this.legR.rotation.x = c.rx;
    this.armL.rotation.x = c.ax; this.armR.rotation.x = c.bx; this.armL.rotation.z = c.az; this.armR.rotation.z = c.bz;
    this.pivot.position.y = c.py; this.pivot.rotation.x = c.pr; this.pivot.rotation.z = c.pz;
    this.head.rotation.x = c.hr;
    this.torso.scale.y = 1 + breathe;
  }

  setActive(on) { this.ring.visible = on; }
  setVisible(v) { this.obj.visible = v; this.label.visible = v; }
}
