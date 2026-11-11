import * as THREE from 'three';
import { Batch, vcMatEmissive, canvasTex, rand, pick, LMat } from './builder.js';
import { CONFIG } from '../config.js';
import { ROAD, DRIVE, PAD, PARK, groundY, surfaceY, onRoad, offRoadDist, buildTerrain, buildMountains } from './terrain.js';

export { PARK, onRoad };

// Pueblito alpino italiano de decoración (no se puede entrar en los edificios)
export class Town {
  constructor() {
    this.group = new THREE.Group();
    this.lightMeshes = [];
    this.mapData = { buildings: [], signs: [] };
    this.far = [];
    this.terrain = buildTerrain(); this.group.add(this.terrain);
    this.snow = { set visible(v) { this._v = v; this._t.userData.snow(v); }, get visible() { return !!this._v; }, _t: this.terrain };
    this.mountains = buildMountains(); this.group.add(this.mountains);
    this._roads();
    this._village();
    this._nature();
    this._signs();
    this.bus = this._bus(); this.group.add(this.bus.group);
  }

  _ribbon(pts, half, color, lift) {
    const pos = [], idx = [], col = [];
    const c = new THREE.Color(color);
    for (let i = 0; i < pts.length; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      let tx = b.x - a.x, tz = b.z - a.z; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
      const nx = -tz, nz = tx, p = pts[i];
      pos.push(p.x + nx * half, p.h + lift, p.z + nz * half, p.x - nx * half, p.h + lift, p.z - nz * half);
      col.push(c.r, c.g, c.b, c.r, c.g, c.b);
      if (i < pts.length - 1) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    return g;
  }

  _roads() {
    const mat = new LMat({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide });
    // normal hacia arriba siempre: recalcular con signo
    const main = new THREE.Mesh(this._ribbon(ROAD, 4, 0x55575B, 0.0), mat); main.receiveShadow = true; this.group.add(main); this.far.push(main);
    const drv = new THREE.Mesh(this._ribbon([{ x: 5.3, z: -15.8, h: 0 }, ...DRIVE.filter((d) => d.x === 5.3), { x: 5.3, z: -24, h: 0 }], 2.5, 0x6c6e72, 0.01), mat); this.group.add(drv);
    const pad = new THREE.Mesh(new THREE.CircleGeometry(PAD.r, 24), new LMat({ color: 0x55575B, roughness: 1 }));
    pad.rotation.x = -Math.PI / 2; pad.position.set(PAD.x, PAD.h + 0.01, PAD.z); pad.receiveShadow = true; this.group.add(pad);
    this.mapData.pad = PAD;
    // línea central discontinua + quitamiedos
    const b = new Batch();
    for (let i = 1; i < ROAD.length - 1; i += 2) {
      const p = ROAD[i], q = ROAD[i + 1] || p; if (Math.abs(p.x) < 14 && p.z > -23) continue;
      const ang = Math.atan2(q.x - p.x, q.z - p.z);
      b.box([p.x, p.h + 0.04, p.z], [0.2, 0.03, 1.8], 0xffffff, [0, ang, 0]);
    }
    for (let i = 8; i < ROAD.length - 2; i += 2) {
      const p = ROAD[i], q = ROAD[i + 1]; if (p.x < 130 && p.z < -10) continue;
      const tx = q.x - p.x, tz = q.z - p.z, l = Math.hypot(tx, tz) || 1, nx = -tz / l, nz = tx / l, ang = Math.atan2(tx, tz);
      for (const s of [1, -1]) {
        const ex = p.x + nx * 4.6 * s, ez = p.z + nz * 4.6 * s;
        if (p.h - groundY(p.x + nx * 8 * s, p.z + nz * 8 * s) < 1.8) continue;
        b.box([ex, p.h + 0.55, ez], [0.08, 0.28, 3.1], 0xBFC4CA, [0, ang, 0]);
        b.box([ex, p.h + 0.3, ez], [0.1, 0.6, 0.1], 0x8f959c);
      }
    }
    this.roadDeco = b.build({ cast: false }); this.group.add(this.roadDeco); this.far.push(this.roadDeco);
    // mirador: valla y bancos
    const m = new Batch();
    for (let a = 0.4; a < 6.0; a += 0.28) { const x = PAD.x + Math.cos(a) * 9.6, z = PAD.z + Math.sin(a) * 9.6; m.box([x, PAD.h + 0.55, z], [0.15, 1.1, 0.15], 0x7a5230); }
    for (let a = 0.4; a < 6.0; a += 0.28) { const x = PAD.x + Math.cos(a + 0.14) * 9.6, z = PAD.z + Math.sin(a + 0.14) * 9.6; m.box([x, PAD.h + 0.9, z], [0.1, 0.1, 2.7], 0x8a5a2b, [0, -(a + 0.14), 0]); }
    this.group.add(m.build({ cast: false }));
  }

  _alpine(b, x, z, w, d, ry, kind, h0) {
    const wood = 0x6B4A33, stone = 0xA89F91;
    const plasters = [0xEFE2C8, 0xD9A55B, 0xC8735A, 0xEFE2C8];
    const up = kind === 0 ? wood : plasters[kind];
    const cs = Math.cos(ry), sn = Math.sin(ry);
    const P = (lx, ly, lz) => [x + lx * cs + lz * sn, h0 + ly, z - lx * sn + lz * cs];
    const box = (lx, ly, lz, sx, sy, sz, c) => b.box(P(lx, ly, lz), [sx, sy, sz], c, [0, ry, 0]);
    box(0, 1.5, 0, w, 3, d, stone);
    box(0, 4.5, 0, w + 0.2, 3, d + 0.2, up);
    if (kind === 0) for (let i = 0; i < 4; i++) box(0, 3.4 + i * 0.7, d / 2 + 0.12, w + 0.3, 0.06, 0.05, 0x4d3524);
    // tejado a dos aguas muy inclinado (cumbrera hacia el frente)
    const rh = Math.max(w, d) * 0.6;
    b.prism(P(0, 6, 0), w + 1.6, rh, d + 1.6, kind % 2 ? 0x4A4A4A : 0x5a4030, [0, ry, 0]);
    // puerta y ventanas con contraventanas verdes
    box(0, 1.0, d / 2 + 0.04, 1.1, 2.0, 0.1, 0x5b3d26);
    for (const sx of [-1, 1]) {
      for (const [ly, fl] of [[1.8, 0], [4.7, 1]]) {
        const wx = sx * w * 0.3;
        if (fl === 0 && Math.abs(wx) < 0.9) continue;
        box(wx, ly, d / 2 + 0.06, 0.9, 1.1, 0.08, 0x2b3a4a); box(wx - 0.65, ly, d / 2 + 0.08, 0.4, 1.15, 0.06, 0x3E6B48); box(wx + 0.65, ly, d / 2 + 0.08, 0.4, 1.15, 0.06, 0x3E6B48);
      }
    }
    // balcón de madera con geranios rojos
    box(0, 3.45, d / 2 + 0.6, w * 0.75, 0.12, 1.2, 0x8a5a2b); box(0, 4.0, d / 2 + 1.18, w * 0.75, 0.08, 0.06, 0x8a5a2b);
    for (let i = -3; i <= 3; i++) box(i * w * 0.11, 3.75, d / 2 + 1.18, 0.05, 0.6, 0.05, 0x6B4A33);
    for (let i = -3; i <= 3; i++) { box(i * w * 0.115, 3.95, d / 2 + 1.25, 0.28, 0.2, 0.2, 0xD63A3A); box(i * w * 0.115, 3.85, d / 2 + 1.25, 0.3, 0.14, 0.24, 0x2f7d32); }
    this.mapData.buildings.push({ x, z, w: Math.max(w, d) + 1, d: Math.max(w, d) + 1 });
  }

  _village() {
    const b = new Batch();
    const south = [[64, -49], [75, -51], [105, -50], [115, -49]], north = [[62, -19], [74, -20], [87, -18], [100, -20], [112, -19]];
    north.forEach(([x, z], i) => this._alpine(b, x, z, 8 + (i % 3), 7, Math.PI, i % 4, 0));
    south.forEach(([x, z], i) => this._alpine(b, x, z, 7.5 + (i % 2), 7, 0, (i + 1) % 4, 0));
    // iglesia con campanario
    const cx = 94, cz = -58;
    b.box([cx, 3.5, cz], [7, 7, 10], 0xE8DCC3); b.prism([cx, 7, cz], 8, 3.6, 10.8, 0x4A4A4A, [0, 0, 0]);
    b.box([cx + 5, 7.5, cz - 1.5], [4, 15, 4], 0xB5A992); b.box([cx + 5, 15.3, cz - 1.5], [4.3, 0.5, 4.3], 0x8f8672);
    b.cone([cx + 5, 18.8, cz - 1.5], 3.3, 6.5, 0x3d4a44, 4, [0, Math.PI / 4, 0]);
    for (const s of [-1, 1]) { b.box([cx + 5 + s * 2.02, 13, cz - 1.5], [0.06, 2.2, 1.0], 0x1d1d22); b.box([cx + 5, 13, cz - 1.5 + s * 2.02], [1.0, 2.2, 0.06], 0x1d1d22); }
    b.cyl([cx + 5, 10, cz + 0.55], 0.8, 0.8, 0.06, 0xF4F1EA, 16, [Math.PI / 2, 0, 0]);
    b.box([cx, 2, cz + 5.05], [2, 3.4, 0.1], 0x5b3d26);
    this.mapData.buildings.push({ x: cx, z: cz, w: 9, d: 11, church: true });
    // plaza y fuente
    const pz = -45, px = 88;
    b.cyl([px, 0.03, pz], 8, 8, 0.06, 0xB9B2A5, 24);
    b.cyl([px, 0.35, pz], 2.4, 2.5, 0.7, 0x9a958c, 20); b.cyl([px, 0.62, pz], 2.0, 2.0, 0.1, 0x7fc1e8, 20);
    b.cyl([px, 1.3, pz], 0.3, 0.4, 1.4, 0xB7B2A8, 10); b.cyl([px, 2.05, pz], 1.1, 0.6, 0.3, 0xB7B2A8, 14); b.cyl([px, 2.3, pz], 0.1, 0.1, 0.5, 0x7fc1e8, 8);
    for (let a = 0; a < 6.28; a += 1.05) { b.box([px + Math.cos(a) * 5.5, 0.35, pz + Math.sin(a) * 5.5], [1.5, 0.4, 0.5], 0x8a5a2b, [0, -a, 0]); }
    this.mapData.plaza = { x: px, z: pz };
    // farolas
    const lm = new Batch();
    for (const [x, z] of [[55, -29], [75, -29], [100, -29], [120, -29], [70, -39], [105, -39]]) { b.cyl([x, 2, z], 0.07, 0.09, 4, 0x2b2b30, 6); lm.sph([x, 4.1, z], 0.28, 0xFFE9B0, [1, 1, 1], 6); }
    this.buildings = b.build(); this.group.add(this.buildings); this.far.push(this.buildings);
    const lampMesh = lm.build({ cast: false, material: vcMatEmissive }); this.group.add(lampMesh); this.lightMeshes.push(lampMesh);
  }

  _nature() {
    const b = new Batch();
    const pineC = [0x2F5D3A, 0x2a5334, 0x376b43];
    const pine = (x, z, s) => {
      const y = groundY(x, z);
      b.cyl([x, y + 0.9 * s, z], 0.16 * s, 0.22 * s, 1.8 * s, 0x5a3d27, 5);
      for (let i = 0; i < 3; i++) b.cone([x, y + (2.0 + i * 1.5) * s, z], (1.7 - i * 0.4) * s, 2.6 * s, pick(pineC), 6);
    };
    const free = (x, z) => offRoadDist(x, z) > 9 && !(x > -26 && x < 26 && z > -34 && z < 44) && !(x > 40 && x < 126 && z > -66 && z < -10) && Math.hypot(x - PAD.x, z - PAD.z) > 14;
    let n = 0;
    for (let i = 0; i < 1800 && n < 240; i++) {
      const x = rand(-330, 400), z = rand(-300, 300);
      const cl = Math.sin(x * 0.03) * Math.sin(z * 0.027 + 1) + Math.sin(x * 0.011 + z * 0.02); // zonas de bosque
      if (cl < 0.2 || !free(x, z)) continue;
      pine(x, z, rand(0.9, 1.7)); n++;
    }
    for (let i = 0; i < 18; i++) { const x = rand(-24, 24), z = rand(-32, -28); if (free(x, z + 6) && Math.abs(x) > 4) pine(x, rand(-33, -30), 1.1); }
    // rocas
    for (let i = 0; i < 70; i++) { const x = rand(-250, 320), z = rand(-250, 250); if (!free(x, z)) continue; const s = rand(0.6, 2.2); b.sph([x, groundY(x, z) + s * 0.3, z], s, pick([0x9a968e, 0xB8B2A7, 0xA29d95]), [1.2, 0.7, 1], 5); }
    // flores silvestres en prados
    const fc = [0xF5CD2F, 0xffffff, 0xD63A3A, 0xA77BE0, 0xF28DB2];
    for (let i = 0; i < 110; i++) { const x = rand(26, 220), z = rand(-90, 60); if (!free(x, z)) continue; b.cyl([x, groundY(x, z) + 0.1, z], 0.01, 0.01, 0.2, 0x2f7d32, 3); b.sph([x, groundY(x, z) + 0.22, z], 0.07, fc[i % 5], [1, 0.7, 1], 5); }
    // vallas rústicas de madera
    for (let i = 0; i < 12; i++) {
      const p = ROAD[10 + i * 3]; if (!p || p.x < 30) continue; const q = ROAD[11 + i * 3]; const ang = Math.atan2(q.x - p.x, q.z - p.z); const nx = Math.cos(ang), nz = -Math.sin(ang);
      const x = p.x + nx * 8, z = p.z + nz * 8; if (!free(x, z)) continue;
      const y = groundY(x, z);
      b.box([x, y + 0.45, z], [0.1, 0.9, 0.1], 0x6b4a33); b.box([x, y + 0.45, z], [0.06, 0.1, 3], 0x8a5a2b, [0, ang, 0]); b.box([x, y + 0.75, z], [0.06, 0.1, 3], 0x8a5a2b, [0, ang, 0]);
    }
    this.nature = b.build(); this.group.add(this.nature); this.far.push(this.nature);
  }

  _sign(text, sub, x, z, ry, bg = '#2F6B4F') {
    const tex = canvasTex(512, 160, (c, w, h) => {
      c.fillStyle = bg; c.beginPath(); c.roundRect(2, 2, w - 4, h - 4, 18); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 6; c.stroke();
      c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = '600 54px Fredoka, sans-serif'; c.fillText(text, w / 2, sub ? 70 : 96);
      if (sub) { c.font = '500 36px Nunito, sans-serif'; c.fillText(sub, w / 2, 120); }
    });
    const g = new THREE.Group(); const y = surfaceY(x, z);
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.8, 0.12), new LMat({ color: 0x6b4a33 })); post.position.y = 1.4; g.add(post);
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.8), new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide })); pl.position.set(0, 2.5, 0.08); g.add(pl);
    g.position.set(x, y, z); g.rotation.y = ry; this.group.add(g);
    this.mapData.signs.push({ text, x, z });
  }
  _signs() {
    this._sign('Benvenuti', CONFIG.townName, 38, -29.5, Math.PI / 2 * 0 + 0, '#2F6B4F');
    this._sign(CONFIG.townName, 'Centro · Piazza', 62, -30, 0, '#7a3e2a');
    this._sign('Belvedere →', 'Mirador · 2 km', 130, -28, 0, '#2F6B4F');
    this._sign('Belvedere', 'Vista sulle montagne', PAD.x + 3, PAD.z - 7, Math.PI, '#2F6B4F');
  }

  _bus() {
    const g = new THREE.Group(); const b = new Batch();
    b.box([0, 1.5, 0], [2.6, 2.6, 8], 0xF5C400); b.box([0, 1.3, 0], [2.64, 0.35, 8.04], 0x222222);
    for (let i = -3; i <= 3; i++) { b.box([1.32, 1.9, i], [0.04, 0.8, 0.8], 0x9fd0ee); b.box([-1.32, 1.9, i], [0.04, 0.8, 0.8], 0x9fd0ee); }
    b.box([0, 1.9, 4.02], [2.2, 1.0, 0.04], 0x9fd0ee);
    for (const [x, z] of [[1.2, 2.6], [-1.2, 2.6], [1.2, -2.6], [-1.2, -2.6]]) b.cyl([x, 0.45, z], 0.45, 0.45, 0.3, 0x222222, 12, [0, 0, Math.PI / 2]);
    b.box([0, 2.85, 0], [2.4, 0.1, 7.6], 0xE5B800);
    g.add(b.build()); g.visible = false;
    return { group: g, state: 'away', t: 0 };
  }
  updateBus(dt) {
    const bs = this.bus, g = bs.group, stopX = -4.5, roadZ = -21.3;
    if (bs.state === 'arrive') { g.visible = true; g.position.z = roadZ; g.position.y = 0; g.rotation.y = Math.PI / 2; g.position.x += 30 * dt * Math.max(0.15, Math.min(1, (stopX - g.position.x) / 20)); if (stopX - g.position.x < 0.15) { bs.state = 'wait'; bs.t = 0; bs.onArrive && bs.onArrive(); } }
    else if (bs.state === 'wait') { bs.t += dt; if (bs.t > 3.2) { bs.state = 'leave'; bs.onBoard && bs.onBoard(); } }
    else if (bs.state === 'leave') { g.position.x += (6 + (g.position.x - stopX) * 1.2) * dt; if (g.position.x > 40) { g.visible = false; bs.state = 'away'; } }
  }
  callBus() { const bs = this.bus; bs.state = 'arrive'; bs.group.position.set(-55, 0, -21.3); bs.group.visible = true; }
  setSky(sky, hour, night) { this.mountains.userData.setSky(sky, hour, night); }
}
