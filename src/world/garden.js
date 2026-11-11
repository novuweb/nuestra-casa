import * as THREE from 'three';
import { Batch, grassTexture, rand } from './builder.js';

const poopGeo = new THREE.SphereGeometry(0.12, 8, 6);
const poopMat = new THREE.MeshStandardMaterial({ color: 0x6b4a2b, roughness: 1 });
const leafGeo = new THREE.ConeGeometry(0.45, 0.25, 7);
const leafMats = [0xE8873A, 0xD9A441, 0xB5522B].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 1 }));
const tuftGeo = new THREE.ConeGeometry(0.1, 0.5, 5);
const tuftMat = new THREE.MeshStandardMaterial({ color: 0x3f8f2e, roughness: 1 });

export class Garden {
  constructor() {
    this.group = new THREE.Group();
    this.dyn = new THREE.Group();
    this.group.add(this.dyn);
    this.trees = [];
    this.beds = [
      { x: -12.5, z: 9.5 }, { x: -2.0, z: 10.0 }, { x: 11.5, z: 14.5 }, { x: -11.5, z: 28.5 },
    ];
    this._ground();
    this._fence();
    this._props();
    this._plants();
  }

  _ground() {
    const tex = grassTexture(); tex.repeat.set(90, 90);
    const g = new THREE.Mesh(new THREE.PlaneGeometry(700, 700), new THREE.MeshStandardMaterial({ map: tex, roughness: 1 }));
    g.rotation.x = -Math.PI / 2; g.position.y = -0.02; g.receiveShadow = true;
    this.ground = g;
    this.group.add(g);
    // parche del jardín con tono algo distinto
    const t2 = grassTexture(); t2.repeat.set(6, 3);
    const p = new THREE.Mesh(new THREE.PlaneGeometry(32, 28), new THREE.MeshStandardMaterial({ map: t2, roughness: 1, color: 0xf2fff0 }));
    p.rotation.x = -Math.PI / 2; p.position.set(0, -0.01, 20); p.receiveShadow = true;
    this.group.add(p);
    const t3 = grassTexture(); t3.repeat.set(5, 2);
    const p2 = new THREE.Mesh(new THREE.PlaneGeometry(26, 10), new THREE.MeshStandardMaterial({ map: t3, roughness: 1, color: 0xf2fff0 }));
    p2.rotation.x = -Math.PI / 2; p2.position.set(0, -0.01, -11); p2.receiveShadow = true;
    this.group.add(p2);
    // nieve (Navidad)
    const snowMat = new THREE.MeshStandardMaterial({ color: 0xf6fbff, roughness: 1 });
    this.snow = new THREE.Group(); this.snow.visible = false;
    for (const [w, d, x, z] of [[32, 28, 0, 20], [26, 10, 0, -11]]) {
      const s = new THREE.Mesh(new THREE.PlaneGeometry(w, d), snowMat);
      s.rotation.x = -Math.PI / 2; s.position.set(x, 0.0, z); s.receiveShadow = true; this.snow.add(s);
    }
    this.group.add(this.snow);
  }

  _fence() {
    const b = new Batch();
    const post = (x, z, ry = 0) => b.box([x, 0.5, z], [0.12, 1.0, 0.12], 0xffffff);
    const run = (x1, z1, x2, z2) => {
      const len = Math.hypot(x2 - x1, z2 - z1), n = Math.floor(len / 0.55);
      const dx = (x2 - x1) / n, dz = (z2 - z1) / n;
      for (let i = 0; i <= n; i++) b.box([x1 + dx * i, 0.45, z1 + dz * i], [0.1, 0.9, 0.05], 0xffffff, [0, Math.atan2(dx, dz) + Math.PI / 2, 0]);
      const cx = (x1 + x2) / 2, cz = (z1 + z2) / 2, ang = Math.atan2(x2 - x1, z2 - z1);
      b.box([cx, 0.3, cz], [0.06, 0.08, len], 0xeeeeee, [0, ang, 0]); b.box([cx, 0.7, cz], [0.06, 0.08, len], 0xeeeeee, [0, ang, 0]);
    };
    run(-16, 6.2, -16, 34); run(16, 6.2, 16, 34); run(-16, 34, 16, 34);
    run(-16, 6.2, -9.5, 6.2); run(-2.5, 6.2, 16, 6.2);
    // valla delantera
    run(-14, -16.2, 14, -16.2); // junto a la acera
    this.fence = b.build();
    this.group.add(this.fence);
  }

  _props() {
    const b = new Batch();
    // camino de piedras desde la puerta trasera
    for (let i = 0; i < 12; i++) b.cyl([-4.9 + Math.sin(i * 0.7) * 0.5 + i * 0.7, 0.03, 7.5 + i * 0.95], 0.35, 0.35, 0.06, 0xB9B4A8, 8);
    // mesa de jardín con sombrilla
    b.cyl([4, 0.7, 13], 0.8, 0.8, 0.06, 0xE9E3D6, 14); b.cyl([4, 0.35, 13], 0.08, 0.08, 0.7, 0x777777, 8);
    for (const a of [0, 1.57, 3.14, 4.71]) { b.box([4 + Math.cos(a) * 1.2, 0.25, 13 + Math.sin(a) * 1.2], [0.5, 0.06, 0.5], 0xB5835A); b.box([4 + Math.cos(a) * 1.2, 0.12, 13 + Math.sin(a) * 1.2], [0.06, 0.24, 0.06], 0x6b4a2b); }
    b.cyl([4, 1.6, 13], 0.03, 0.03, 2.1, 0x666666, 6); b.cone([4, 2.45, 13], 1.9, 0.6, 0xE06A6A, 12);
    // barbacoa
    b.cyl([8, 0.55, 10.5], 0.45, 0.45, 0.35, 0x2a2a2a, 12); for (const a of [0.8, 2.4, 4.0]) b.cyl([8 + Math.cos(a) * 0.3, 0.2, 10.5 + Math.sin(a) * 0.3], 0.03, 0.03, 0.4, 0x222222, 5);
    b.box([8, 0.78, 10.5], [0.8, 0.03, 0.6], 0x555555, [0, 0.5, 0]);
    // caseta de Fingis
    b.box([-11, 0.55, 15.5], [1.8, 1.1, 1.6], 0xB5835A); b.prism([-11, 1.1, 15.5], 2.3, 0.9, 1.9, 0xC0392B, [0, Math.PI / 2, 0]);
    b.box([-10.1, 0.4, 15.5], [0.04, 0.8, 0.7], 0x1c130d);
    b.box([-9.3, 0.04, 15.5], [0.5, 0.08, 0.5], 0xE6C9A0); // cuenco
    // cubo basura jardín
    b.cyl([-9.6, 0.5, 9.4], 0.38, 0.32, 1.0, 0x3f9e4a, 10); b.cyl([-9.6, 1.02, 9.4], 0.4, 0.4, 0.06, 0x2d7a38, 10);
    // grifo + manguera
    b.cyl([-6.2, 0.4, 6.4], 0.04, 0.04, 0.8, 0x999999, 6); b.torus([-6.0, 0.1, 7.2], 0.3, 0.04, 0x2da44e, [Math.PI / 2, 0, 0]);
    // tendedero
    b.cyl([8.0, 1.1, 18.5], 0.04, 0.04, 2.2, 0x888888, 6); b.cyl([12.0, 1.1, 18.5], 0.04, 0.04, 2.2, 0x888888, 6);
    b.box([10, 2.15, 18.5], [4, 0.02, 0.02], 0xdddddd);
    // columpio (marco junto al árbol)
    b.cyl([-4, 1.4, 22.5], 0.1, 0.1, 2.8, 0x8a5a2b, 8, [0, 0, 0.3]); b.cyl([-1.2, 1.4, 22.5], 0.1, 0.1, 2.8, 0x8a5a2b, 8, [0, 0, -0.3]);
    b.box([-2.6, 2.75, 22.5], [3.2, 0.14, 0.14], 0x8a5a2b);
    b.box([-3.0, 0.7, 22.5], [0.02, 1.95, 0.02], 0x555555); b.box([-2.2, 0.7, 22.5], [0.02, 1.95, 0.02], 0x555555); b.box([-2.6, 0.45, 22.5], [0.7, 0.06, 0.3], 0xD9422b);
    // rastrillo apoyado
    b.box([-8.6, 0.8, 7.0], [0.04, 1.6, 0.04], 0x8a5a2b, [0, 0, 0.2]);
    this.props = b.build();
    this.group.add(this.props);
  }

  _plants() {
    const b = new Batch();
    const tree = (x, z, s = 1, c = 0x3f9e4a) => {
      b.cyl([x, 1.3 * s, z], 0.22 * s, 0.32 * s, 2.6 * s, 0x7a5230, 8);
      b.sph([x, 3.4 * s, z], 1.6 * s, c, [1, 0.95, 1], 9); b.sph([x + 0.9 * s, 2.9 * s, z + 0.4 * s], 1.1 * s, c + 0x0a0a0a, [1, 1, 1], 8); b.sph([x - 0.8 * s, 3.0 * s, z - 0.3 * s], 1.2 * s, c - 0x050505, [1, 1, 1], 8);
      this.trees.push({ x, z, s });
    };
    tree(7.5, 24.5, 1.2); tree(-3.5, 22.5, 1.3, 0x4aa34e); tree(-12, 30, 1.0); tree(13, 31, 1.1, 0x56b055); tree(-14, 14, 0.9); tree(14, 8, 0.9, 0x4aa34e);
    tree(-14, -9, 1.0); tree(14, -10, 1.0); tree(-7.5, -13.5, 0.8, 0x56b055); tree(9, -14, 0.8);
    // arbustos
    for (const [x, z] of [[-7, 6.9], [-2, 6.9], [4, 6.9], [8, 6.9], [14.5, 20], [-14.8, 20], [-6, -6.9], [6.5, -6.9], [-9, -7], [9.2, -7]]) b.sph([x, 0.5, z], 0.6, 0x3a8f45, [1.3, 0.9, 1], 8);
    // macizos de flores
    const fc = [0xF28DB2, 0xF5CD2F, 0xffffff, 0xD01012, 0xA77BE0, 0xFF9A3C];
    for (const bd of this.beds) {
      b.box([bd.x, 0.06, bd.z], [3.2, 0.12, 1.2], 0x6b4a2b);
      for (let i = 0; i < 12; i++) { const fx = bd.x - 1.4 + i * 0.25, fz = bd.z + Math.sin(i * 2.1) * 0.35; b.cyl([fx, 0.25, fz], 0.015, 0.015, 0.3, 0x2f7d32, 4); b.sph([fx, 0.45, fz], 0.1, fc[(i + Math.floor(bd.x)) % fc.length], [1, 0.8, 1], 6); }
    }
    // flores sueltas por el césped
    for (let i = 0; i < 70; i++) {
      const x = rand(-14.5, 14.5), z = rand(8, 33);
      if (Math.hypot(x - 4, z - 13) < 2.2) continue;
      b.cyl([x, 0.1, z], 0.01, 0.01, 0.2, 0x2f7d32, 3); b.sph([x, 0.22, z], 0.06, fc[i % fc.length], [1, 0.7, 1], 5);
    }
    this.plants = b.build();
    this.group.add(this.plants);
    // nieve sobre árboles (Navidad)
    const sb = new Batch();
    for (const t of this.trees) sb.sph([t.x, 4.2 * t.s, t.z], 1.2 * t.s, 0xf6fbff, [1, 0.4, 1], 8);
    this.treeSnow = sb.build(); this.treeSnow.visible = false; this.group.add(this.treeSnow);
  }

  // ---- objetivos dinámicos para tareas ----
  _clear(list) { for (const t of list) this.dyn.remove(t.mesh); list.length = 0; }
  _spawn(list, n, geo, mat, area, yoff, scale) {
    this._clear(list);
    for (let i = 0; i < n; i++) {
      let x, z, tries = 0;
      do { x = rand(area.x0, area.x1); z = rand(area.z0, area.z1); tries++; }
      while (tries < 20 && (Math.hypot(x - 4, z - 13) < 2.5 || Math.hypot(x + 11, z - 15.5) < 2 || this.beds.some((bd) => Math.abs(x - bd.x) < 2 && Math.abs(z - bd.z) < 1.2)));
      const m = new THREE.Mesh(geo, Array.isArray(mat) ? mat[i % mat.length] : mat);
      m.position.set(x, yoff, z); if (scale) m.scale.setScalar(scale); m.castShadow = true;
      this.dyn.add(m);
      const t = { x, z, f: 0, mesh: m, remove: () => { this.dyn.remove(m); const k = list.indexOf(t); if (k >= 0) list.splice(k, 1); } };
      list.push(t);
    }
    return list;
  }
  spawnPoops(n, near) { this.poops = this.poops || []; return this._spawn(this.poops, n, poopGeo, poopMat, { x0: -14, x1: 14, z0: 8, z1: 32 }, 0.1); }
  spawnLeaves(n) { this.leaves = this.leaves || []; return this._spawn(this.leaves, n, leafGeo, leafMats, { x0: -14, x1: 14, z0: 8, z1: 32 }, 0.12); }
  spawnTufts(n) { this.tufts = this.tufts || []; return this._spawn(this.tufts, n, tuftGeo, tuftMat, { x0: -13, x1: 13, z0: 9, z1: 31 }, 0.25, 2.6); }
  resetBeds() { this.bedList = this.beds.slice(0, 3).map((bd) => ({ x: bd.x, z: bd.z + 1.1, f: 0, mesh: null, done: false, remove() { this.done = true; } })); }
  bedTargets() { if (!this.bedList) this.resetBeds(); return this.bedList.filter((b) => !b.done); }
  get poopList() { return this.poops || []; }
  addPoop(x, z) {
    this.poops = this.poops || [];
    const m = new THREE.Mesh(poopGeo, poopMat); m.position.set(x, 0.1, z); m.castShadow = true; this.dyn.add(m);
    const t = { x, z, f: 0, mesh: m, remove: () => { this.dyn.remove(m); const k = this.poops.indexOf(t); if (k >= 0) this.poops.splice(k, 1); } };
    this.poops.push(t);
  }
}
