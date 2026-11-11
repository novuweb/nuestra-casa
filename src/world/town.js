import * as THREE from 'three';
import { Batch, rand, pick } from './builder.js';

// Carreteras (rectángulos conducibles). Solo decoración: no hay interiores.
const RW = 8; // ancho de calzada
export const ROAD_RECTS = [];
const road = (x0, z0, x1, z1) => ROAD_RECTS.push({ x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1) });
// bucle exterior con cruce central
const ZA = -20, ZB = -92, XL = -70, XR = 70;
road(XL - RW / 2, ZA - RW / 2, XR + RW / 2, ZA + RW / 2);          // calle de casa (z=-20)
road(XL - RW / 2, ZB - RW / 2, XR + RW / 2, ZB + RW / 2);          // calle sur
road(XL - RW / 2, ZB, XL + RW / 2, ZA);                              // lado izquierdo
road(XR - RW / 2, ZB, XR + RW / 2, ZA);                              // lado derecho
road(-RW / 2, ZB, RW / 2, ZA);                                       // calle central (cruce)
road(3.2, -16.5, 7.4, -6.2);                                          // entrada/camino del garaje
export const PARK = { x: 5.3, z: -10.0, ry: Math.PI }; // posición del coche aparcado (mira hacia la calle: -z)

export function onRoad(x, z) { for (const r of ROAD_RECTS) if (x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1) return true; return false; }

export class Town {
  constructor() {
    this.group = new THREE.Group();
    this._roads();
    this._buildings();
    this._decor();
    this.bus = this._bus();
    this.group.add(this.bus.group);
    this.snow = new THREE.Group(); this.snow.visible = false; this.group.add(this.snow);
    this.snow.add(this._snowTown());
  }

  _roads() {
    const b = new Batch();
    for (const r of ROAD_RECTS) {
      const w = r.x1 - r.x0, d = r.z1 - r.z0;
      const isDrive = r.x0 === 3.2;
      b.box([(r.x0 + r.x1) / 2, 0.02, (r.z0 + r.z1) / 2], [w, 0.04, d], isDrive ? 0x8d8f94 : 0x3b3e45);
    }
    // aceras (anillo alrededor de las calles principales)
    const side = (x0, z0, x1, z1) => b.box([(x0 + x1) / 2, 0.06, (z0 + z1) / 2], [Math.abs(x1 - x0), 0.12, Math.abs(z1 - z0)], 0xC9C5BC);
    side(XL - 6, ZA + 4, XR + 6, ZA + 6.2);        // acera norte de la calle de casa
    side(XL - 6, ZA - 6.2, XR + 6, ZA - 4);        // acera sur
    side(XL - 6, ZB - 6.2, XR + 6, ZB - 4);
    side(XL - 6, ZB + 4, XR + 6, ZB + 6.2);
    // líneas discontinuas
    const dash = (x0, z0, x1, z1) => {
      const len = Math.hypot(x1 - x0, z1 - z0), n = Math.floor(len / 4);
      for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; b.box([x0 + (x1 - x0) * t, 0.05, z0 + (z1 - z0) * t], Math.abs(x1 - x0) > Math.abs(z1 - z0) ? [1.8, 0.02, 0.2] : [0.2, 0.02, 1.8], 0xF5CD2F); }
    };
    dash(XL, ZA, XR, ZA); dash(XL, ZB, XR, ZB); dash(XL, ZB, XL, ZA); dash(XR, ZB, XR, ZA); dash(0, ZB, 0, ZA);
    // pasos de cebra frente a casa
    for (let i = 0; i < 6; i++) b.box([-11 + i * 0.9, 0.05, ZA], [0.5, 0.02, 3.4], 0xffffff);
    this.roads = b.build({ cast: false });
    this.group.add(this.roads);
  }

  _buildings() {
    const b = new Batch();
    const wallC = [0xF4D6C8, 0xF7E2A6, 0xCDE6D0, 0xBFD8EE, 0xE7C9E4, 0xF3B8A8, 0xFAE6C0, 0xD8E3F0];
    const roofC = [0xB5522B, 0x5A5F66, 0x7A3E3E, 0x3C6E8F, 0x6B5B4A];
    const awn = [0xE06A6A, 0x5AA9E6, 0x6BCB77, 0xF5CD2F];
    const build = (x, z, w, d, h, shop, facing) => {
      const wc = pick(wallC), rc = pick(roofC);
      b.box([x, h / 2, z], [w, h, d], wc);
      b.prism([x, h, z], d + 0.8, Math.min(3, w * 0.3), w + 0.8, rc, [0, Math.PI / 2, 0]);
      // ventanas en los 4 lados (pequeñas cajas)
      const floors = Math.max(1, Math.floor(h / 3));
      for (let f = 0; f < floors; f++) {
        const y = 1.6 + f * 3;
        for (let i = -1; i <= 1; i += 2) {
          b.box([x + i * w * 0.25, y, z - d / 2 - 0.03], [1.1, 1.2, 0.06], 0x9fd0ee); b.box([x + i * w * 0.25, y, z + d / 2 + 0.03], [1.1, 1.2, 0.06], 0x9fd0ee);
          b.box([x - w / 2 - 0.03, y, z + i * d * 0.25], [0.06, 1.2, 1.1], 0x9fd0ee); b.box([x + w / 2 + 0.03, y, z + i * d * 0.25], [0.06, 1.2, 1.1], 0x9fd0ee);
        }
      }
      // puerta y toldo mirando a la calle
      const dz = facing === 'n' ? d / 2 + 0.04 : -d / 2 - 0.04;
      b.box([x, 1.0, z + dz], [1.2, 2.0, 0.08], shop ? 0x4a4a55 : 0x8a5a2b);
      if (shop) { const c = pick(awn); b.box([x, 2.6, z + dz + (facing === 'n' ? 0.7 : -0.7)], [w * 0.7, 0.15, 1.6], c, [facing === 'n' ? 0.3 : -0.3, 0, 0]); }
    };
    // bloques entre calles: x en [-66,-6] y [6,66], z en [-88,-24]
    for (const xs of [[-62, -12], [12, 62]]) {
      for (let x = xs[0]; x <= xs[1]; x += 16) for (let z = -82; z <= -30; z += 16) {
        if (Math.random() < 0.12) continue;
        const w = rand(8, 11), d = rand(8, 11), h = pick([4.5, 6, 7.5, 9, 10.5]);
        build(x + rand(-1.5, 1.5), z + rand(-1.5, 1.5), w, d, h, Math.random() < 0.3, z > -58 ? 'n' : 's');
      }
    }
    // casas vecinas junto a nuestra casa (calle de casa, lado norte)
    for (const x of [-52, -38, -26, 28, 42, 56]) {
      if (Math.abs(x) < 20) continue;
      build(x, -10, 9, 9, 6, false, 's');
    }
    // lado norte, más allá del jardín (decoración lejana)
    for (let x = -60; x <= 60; x += 20) build(x, 46, 12, 10, rand(6, 12), false, 's');
    for (let x = -70; x <= 70; x += 22) build(x, -112, 12, 10, rand(6, 12), Math.random() < 0.4, 'n');
    this.buildings = b.build();
    this.group.add(this.buildings);
  }

  _decor() {
    const b = new Batch();
    // farolas y árboles a lo largo de las calles
    const lamp = (x, z) => { b.cyl([x, 2.2, z], 0.07, 0.09, 4.4, 0x4a4a52, 6); b.sph([x, 4.5, z], 0.28, 0xFFE9B0, [1, 1, 1], 6); };
    const tree = (x, z, s = 1) => { b.cyl([x, 1.0 * s, z], 0.18 * s, 0.24 * s, 2.0 * s, 0x7a5230, 6); b.sph([x, 2.7 * s, z], 1.2 * s, pick([0x3f9e4a, 0x4aa34e, 0x56b055]), [1, 1, 1], 7); };
    for (let x = XL + 6; x <= XR - 6; x += 18) { lamp(x, ZA + 6.6); lamp(x + 9, ZA - 6.6); lamp(x, ZB + 6.6); lamp(x + 9, ZB - 6.6); }
    for (let z = ZB + 10; z < ZA - 8; z += 18) { lamp(XL + 6.6, z); lamp(XR - 6.6, z); lamp(6.6, z); lamp(-6.6, z); }
    for (let x = XL + 3; x <= XR - 3; x += 12) { if (Math.abs(x) < 10) continue; tree(x, ZA + 7.8, 0.9); tree(x + 6, ZA - 7.8, 1); tree(x, ZB + 7.8, 1); tree(x + 6, ZB - 7.8, 0.9); }
    for (let i = 0; i < 40; i++) tree(rand(-100, 100), rand(-130, -100) + (i % 2 ? 100 : 0) * (Math.random() < 0.0 ? 1 : 0), rand(0.9, 1.4));
    // árboles de fondo alrededor
    for (let i = 0; i < 60; i++) { const a = Math.random() * Math.PI * 2, r = rand(120, 170); tree(Math.cos(a) * r, -60 + Math.sin(a) * r * 0.9, rand(1.2, 1.8)); }
    this.decor = b.build();
    this.group.add(this.decor);
    // farolas emisivas aparte: un único material emisivo se activa de noche
    this.lampMat = new THREE.MeshBasicMaterial({ color: 0xFFE9B0 });
  }

  _snowTown() {
    const b = new Batch();
    b.box([0, 0.0, -56], [400, 0.02, 300], 0xf6fbff);
    const m = b.build({ cast: false }); m.position.y = -0.005; return m;
  }

  _bus() {
    const g = new THREE.Group();
    const b = new Batch();
    b.box([0, 1.5, 0], [2.6, 2.6, 8], 0xF5C400); b.box([0, 1.3, 0], [2.64, 0.35, 8.04], 0x222222);
    for (let i = -3; i <= 3; i++) b.box([1.32, 1.9, i * 1.0], [0.04, 0.8, 0.8], 0x9fd0ee), b.box([-1.32, 1.9, i * 1.0], [0.04, 0.8, 0.8], 0x9fd0ee);
    b.box([0, 1.9, 4.02], [2.2, 1.0, 0.04], 0x9fd0ee);
    for (const [x, z] of [[1.2, 2.6], [-1.2, 2.6], [1.2, -2.6], [-1.2, -2.6]]) b.cyl([x, 0.45, z], 0.45, 0.45, 0.3, 0x222222, 12, [0, 0, Math.PI / 2]);
    b.box([0, 2.85, 0], [2.4, 0.1, 7.6], 0xE5B800);
    g.add(b.build());
    g.visible = false;
    return { group: g, state: 'away', t: 0 };
  }

  updateBus(dt) {
    const bs = this.bus; const g = bs.group;
    const stopX = -4.5, roadZ = -18.2;
    if (bs.state === 'arrive') { g.visible = true; g.position.set(g.position.x, 0, roadZ); g.rotation.y = Math.PI / 2; g.position.x += Math.min(30, 30) * dt * Math.max(0.15, Math.min(1, (stopX - g.position.x) / 20)) ; if (stopX - g.position.x < 0.15) { bs.state = 'wait'; bs.t = 0; bs.onArrive && bs.onArrive(); } }
    else if (bs.state === 'wait') { bs.t += dt; if (bs.t > 3.2) { bs.state = 'leave'; bs.onBoard && bs.onBoard(); } }
    else if (bs.state === 'leave') { g.position.x += (6 + (g.position.x - stopX) * 1.2) * dt; if (g.position.x > 80) { g.visible = false; bs.state = 'away'; } }
  }
  callBus() { const bs = this.bus; bs.state = 'arrive'; bs.group.position.set(-60, 0, -18.2); bs.group.visible = true; }

  setNight(n) { }
}
