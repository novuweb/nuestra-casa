import * as THREE from 'three';
import { Batch, vcMat, vcMatEmissive, carpetTexture, clapboardTexture } from './builder.js';
import { ROOMS, DOORS, STAIRS, FLOOR_H } from './layout.js';
import { CONFIG } from '../config.js';
import { canvasTex } from './builder.js';

const WT = 0.2; // grosor de pared
const WH = 3;   // altura de pared

export class House {
  constructor() {
    this.group = new THREE.Group();
    this.floorGroups = [new THREE.Group(), new THREE.Group()];
    this.floorGroups[1].position.y = FLOOR_H;
    this.group.add(this.floorGroups[0], this.floorGroups[1]);
    this.roofGroup = new THREE.Group();
    this.group.add(this.roofGroup);

    this.walls = [];       // {group, x1,z1,x2,z2, f, target}
    this.carpetMats = {};  // roomId -> material
    this.wallMats = {};    // roomId -> material
    this.spots = {};       // key -> {x,z,f,y}
    this.lamps = [];       // materiales emisivos de lámparas
    this.windowMats = [];
    this.lightMeshes = [];
    this.catchables = {};  // sitios para gatos/niños
    this.dyn = new THREE.Group(); // objetos dinámicos (cuencos, juguetes...)
    this.group.add(this.dyn);

    const carTex = carpetTexture();
    for (const id in ROOMS) {
      const R = ROOMS[id];
      const t = carTex.clone(); t.needsUpdate = true;
      t.repeat.set((R.x1 - R.x0) * 1.2, (R.z1 - R.z0) * 1.2);
      this.carpetMats[id] = new THREE.MeshStandardMaterial({ color: R.carpet, map: t, roughness: 1 });
      this.wallMats[id] = new THREE.MeshStandardMaterial({ color: R.wall, roughness: 0.95 });
    }
    const cb = clapboardTexture();
    this.extMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: cb, roughness: 0.9 });
    this.topMat = new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.9 });
    this.frameMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7 });
    this.glassMat = new THREE.MeshStandardMaterial({ color: 0xbfe6ff, transparent: true, opacity: 0.35, roughness: 0.1, metalness: 0.2, emissive: 0x000000 });

    this._floors();
    this._walls();
    this._doors();
    this._stairs();
    this._roof();
    this._porch();
    this._furnitureGround();
    this._furnitureUpper();
    this._spots();
  }

  // ---------- suelos (moqueta) ----------
  _floors() {
    for (const id in ROOMS) {
      const R = ROOMS[id];
      if (R.void) continue;
      const w = R.x1 - R.x0, d = R.z1 - R.z0;
      const g = new THREE.BoxGeometry(w, 0.15, d);
      const m = new THREE.Mesh(g, this.carpetMats[id]);
      m.position.set((R.x0 + R.x1) / 2, -0.075, (R.z0 + R.z1) / 2);
      m.receiveShadow = true;
      m.userData.room = id;
      this.floorGroups[R.f].add(m);
      (this.floorMeshes ||= []).push(m);
    }
    // forjado inferior (visible desde abajo en el hueco)
    const slab = new THREE.Mesh(new THREE.BoxGeometry(16.4, 0.3, 12.4), new THREE.MeshStandardMaterial({ color: 0xcfc7b8 }));
    slab.position.set(0, -0.2, 0); slab.receiveShadow = true;
    this.group.add(slab);
  }

  // ---------- paredes ----------
  _walls() {
    const W = (f, x1, z1, x2, z2, neg, pos) => this._wall(f, x1, z1, x2, z2, neg, pos);
    // Planta baja · exteriores
    const ext = 'ext';
    // frente z=-6
    W(0, -8, -6, -2, -6, ext, 'salon'); W(0, -2, -6, 2, -6, ext, 'recibidor'); W(0, 2, -6, 8, -6, ext, 'garaje');
    // fondo z=6
    W(0, -8, 6, -1, 6, 'cocina', ext); W(0, -1, 6, 3, 6, 'gatos', ext); W(0, 3, 6, 5.5, 6, 'bano', ext); W(0, 5.5, 6, 8, 6, 'lavadero', ext);
    // laterales
    W(0, -8, -6, -8, 0, ext, 'salon'); W(0, -8, 0, -8, 6, ext, 'cocina');
    W(0, 8, -6, 8, 0, 'garaje', ext); W(0, 8, 0, 8, 6, 'lavadero', ext);
    // interiores z=0
    W(0, -8, 0, -2, 0, 'salon', 'cocina'); W(0, -2, 0, -1, 0, 'recibidor', 'cocina'); W(0, -1, 0, 2, 0, 'recibidor', 'gatos');
    W(0, 2, 0, 3, 0, 'garaje', 'gatos'); W(0, 3, 0, 5.5, 0, 'garaje', 'bano'); W(0, 5.5, 0, 8, 0, 'garaje', 'lavadero');
    // interiores en z
    W(0, -2, -6, -2, 0, 'salon', 'recibidor'); W(0, 2, -6, 2, 0, 'recibidor', 'garaje');
    W(0, -1, 0, -1, 6, 'cocina', 'gatos'); W(0, 3, 0, 3, 6, 'gatos', 'bano'); W(0, 5.5, 0, 5.5, 6, 'bano', 'lavadero');
    // Planta alta · exteriores
    W(1, -8, -6, -2, -6, ext, 'dorm'); W(1, -2, -6, 2, -6, ext, 'landing'); W(1, 2, -6, 8, -6, ext, 'lego');
    W(1, -8, 6, -3, 6, 'hijo', ext); W(1, -3, 6, 2, 6, 'hija', ext); W(1, 2, 6, 8, 6, 'bano2', ext);
    W(1, -8, -6, -8, -1, ext, 'dorm'); W(1, -8, -1, -8, 1, ext, 'pasillo'); W(1, -8, 1, -8, 6, ext, 'hijo');
    W(1, 8, -6, 8, -1, 'lego', ext); W(1, 8, -1, 8, 1, 'pasillo', ext); W(1, 8, 1, 8, 6, 'bano2', ext);
    // interiores
    W(1, -8, -1, -2, -1, 'dorm', 'pasillo'); W(1, 2, -1, 8, -1, 'lego', 'pasillo');
    W(1, -8, 1, -3, 1, 'pasillo', 'hijo'); W(1, -3, 1, 2, 1, 'pasillo', 'hija'); W(1, 2, 1, 8, 1, 'pasillo', 'bano2');
    W(1, -2, -6, -2, -1, 'dorm', 'landing'); W(1, 2, -6, 2, -1, 'landing', 'lego');
    W(1, -3, 1, -3, 6, 'hijo', 'hija'); W(1, 2, 1, 2, 6, 'hija', 'bano2');
    // barandilla del hueco de la escalera
    const rail = new Batch();
    rail.box([0, 0.5, -1.0], [4, 0.08, 0.08], 0xffffff); rail.box([-2, 0.45, -3.5], [0.08, 0.08, 5], 0xffffff);
    rail.box([2, 0.45, -3.5], [0.08, 0.08, 5], 0xffffff);
    for (let i = 0; i < 8; i++) rail.box([-1.8 + i * 0.5, 0.25, -1.0], [0.05, 0.5, 0.05], 0xffffff);
    const rm = rail.build(); rm.position.y = 0; this.floorGroups[1].add(rm);
  }

  _matFor(room) { return room === 'ext' ? this.extMat : this.wallMats[room]; }

  _wall(f, x1, z1, x2, z2, neg, pos) {
    const alongX = z1 === z2;
    const len = alongX ? Math.abs(x2 - x1) : Math.abs(z2 - z1);
    const fixed = alongX ? z1 : x1;
    const start = alongX ? Math.min(x1, x2) : Math.min(z1, z2);
    const end = start + len;
    // aperturas dentro de este tramo
    const ops = DOORS.filter((d) => d.f === f && ((alongX && d.axis === 'x') || (!alongX && d.axis === 'z'))
      && d.w === fixed && d.t0 >= start - 1e-6 && d.t1 <= end + 1e-6).sort((a, b) => a.t0 - b.t0);
    const wins = this._windowsFor(f, alongX, fixed, start, end, neg === 'ext' || pos === 'ext');
    const holes = [...ops.map((o) => ({ t0: o.t0, t1: o.t1, y0: 0, y1: o.h, kind: o.kind })), ...wins].sort((a, b) => a.t0 - b.t0);

    const g = new THREE.Group();
    const mats = (mNeg, mPos) => (alongX
      ? [this.topMat, this.topMat, this.topMat, this.topMat, mPos, mNeg]
      : [mPos, mNeg, this.topMat, this.topMat, this.topMat, this.topMat]);
    const mN = this._matFor(neg), mP = this._matFor(pos);
    const piece = (t0, t1, y0, y1) => {
      const l = t1 - t0, h = y1 - y0;
      if (l < 0.01 || h < 0.01) return;
      const geo = alongX ? new THREE.BoxGeometry(l, h, WT) : new THREE.BoxGeometry(WT, h, l);
      // UV para listones: v en metros
      const uv = geo.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * l, uv.getY(i) * h + y0);
      const m = new THREE.Mesh(geo, mats(mN, mP));
      const c = (t0 + t1) / 2;
      m.position.set(alongX ? c : fixed, (y0 + y1) / 2, alongX ? fixed : c);
      m.castShadow = true; m.receiveShadow = true;
      g.add(m);
    };
    let cur = start;
    for (const h of holes) {
      piece(cur, h.t0, 0, WH);
      if (h.y0 > 0) piece(h.t0, h.t1, 0, h.y0);
      piece(h.t0, h.t1, h.y1, WH);
      cur = h.t1;
      if (h.glass) this._windowFrame(g, alongX, fixed, h);
      if (h.kind === 'garage') this._garageDoor(g, alongX, fixed, h);
    }
    piece(cur, end, 0, WH);
    g.position.y = 0;
    this.floorGroups[f].add(g);
    const cx = alongX ? (x1 + x2) / 2 : x1, cz = alongX ? z1 : (z1 + z2) / 2;
    this.walls.push({ group: g, x1, z1, x2, z2, f, scale: 1, target: 1, cx, cz, ext: neg === 'ext' || pos === 'ext' });
  }

  // ventanas automáticas en paredes exteriores
  _windowsFor(f, alongX, fixed, start, end, isExt) {
    if (!isExt) return [];
    const out = [];
    const W = (a, b) => { if (a >= start && b <= end) out.push({ t0: a, t1: b, y0: 0.9, y1: 2.2, glass: true }); };
    if (f === 0) {
      if (alongX && fixed === -6) { W(-7, -5.4); W(-4.6, -3); if (start === 2) { /* garaje: puerta grande */ } }
      if (alongX && fixed === 6) { W(-3, -1.6); W(-0.2, 1.8); W(3.6, 4.8); W(6.2, 7.2); W(-8 + 0.8, -6.6); }
      if (!alongX && fixed === -8) { W(-4.6, -2.8); W(1.6, 3.4); W(4.4, 5.6); }
      if (!alongX && fixed === 8) { W(3, 4.4); }
    } else {
      if (alongX && fixed === -6) { W(-7, -3.4); W(-0.8, 0.8); W(3, 4.4); W(5.6, 7); }
      if (alongX && fixed === 6) { W(-6.4, -4.6); W(-2, 0); W(3, 4.4); W(5.6, 7); }
      if (!alongX && fixed === -8) { W(-4.6, -2.4); W(2, 4); }
      if (!alongX && fixed === 8) { W(-4.6, -2.4); W(2.4, 4.4); }
    }
    return out;
  }

  _windowFrame(g, alongX, fixed, h) {
    const l = h.t1 - h.t0, c = (h.t0 + h.t1) / 2, hh = h.y1 - h.y0, cy = (h.y0 + h.y1) / 2;
    const glass = new THREE.Mesh(alongX ? new THREE.BoxGeometry(l, hh, 0.04) : new THREE.BoxGeometry(0.04, hh, l), this.glassMat);
    glass.position.set(alongX ? c : fixed, cy, alongX ? fixed : c);
    g.add(glass);
    const bat = new Batch();
    const sz = (a, b) => alongX ? [a, b, 0.32] : [0.32, b, a];
    const P = (t, y) => alongX ? [t, y, fixed] : [fixed, y, t];
    bat.box(P(c, h.y0), sz(l + 0.16, 0.08), 0xffffff); bat.box(P(c, h.y1), sz(l + 0.16, 0.08), 0xffffff);
    bat.box(P(h.t0, cy), sz(0.08, hh + 0.08), 0xffffff); bat.box(P(h.t1, cy), sz(0.08, hh + 0.08), 0xffffff);
    bat.box(P(c, cy), sz(0.04, hh), 0xffffff); bat.box(P(c, cy), sz(l, 0.04), 0xffffff);
    // contraventanas azul grisáceo
    const sh = 0.4;
    bat.box(P(h.t0 - sh / 2 - 0.1, cy), sz(sh, hh + 0.1), 0x6F8CA6); bat.box(P(h.t1 + sh / 2 + 0.1, cy), sz(sh, hh + 0.1), 0x6F8CA6);
    g.add(bat.build());
  }

  _frontDoor(g, alongX, fixed, h) {
    const bat = new Batch();
    bat.box([0, 1.1, fixed + 0.0], [1.5, 2.2, 0.1], 0xB33A3A);
    bat.box([0, 1.1, fixed - 0.06], [1.2, 1.9, 0.04], 0xA03030);
    bat.sph([0.5, 1.1, fixed - 0.12], 0.06, 0xe6c75a);
    bat.box([0, 2.3, fixed], [1.8, 0.12, 0.3], 0xffffff);
    bat.box([-0.85, 1.15, fixed], [0.1, 2.3, 0.3], 0xffffff); bat.box([0.85, 1.15, fixed], [0.1, 2.3, 0.3], 0xffffff);
    g.add(bat.build());
  }

  _garageDoor() {}

  // ---------- escalera ----------
  _stairs() {
    const b = new Batch();
    const n = 14, x = (STAIRS.x0 + STAIRS.x1) / 2, w = STAIRS.x1 - STAIRS.x0;
    const run = (STAIRS.z1 - STAIRS.z0) / n;
    for (let i = 0; i < n; i++) {
      const h = ((i + 1) * FLOOR_H) / n;
      b.box([x, h / 2, STAIRS.z0 + run * (i + 0.5)], [w, h, run], i % 2 ? 0xC8A77A : 0xD6B88C);
    }
    b.box([STAIRS.x1 + 0.04, 1.2, (STAIRS.z0 + STAIRS.z1) / 2], [0.06, 0.06, 4.4], 0xffffff, [0.55 * 0 - 0, 0, 0]);
    this.stairsMesh = b.build();
    this.group.add(this.stairsMesh);
  }

  // ---------- tejado ----------
  _roof() {
    const b = new Batch();
    const roofY = FLOOR_H * 2;
    const rise = 3.0, hw = 7.3;
    // tejado a dos aguas con cumbrera a lo largo de X (planos inclinados)
    const slope = Math.atan2(rise, hw);
    const L = Math.hypot(hw, rise) + 0.2;
    const col = 0x5A5F66;
    b.box([0, roofY + rise / 2 + 0.06, -hw / 2], [17.6, 0.22, L], col, [-slope, 0, 0]);
    b.box([0, roofY + rise / 2 + 0.06, hw / 2], [17.6, 0.22, L], 0x555a61, [slope, 0, 0]);
    // hastiales (triángulos de pared exterior)
    b.prism([-8, roofY, 0], 12.4, rise, 0.2, 0xF4F1EA, [0, Math.PI / 2, 0]);
    b.prism([8, roofY, 0], 12.4, rise, 0.2, 0xF4F1EA, [0, Math.PI / 2, 0]);
    // chimenea
    b.box([-3, roofY + 3.6, 1.2], [0.9, 2.4, 0.9], 0x9c5b45);
    b.box([-3, roofY + 4.85, 1.2], [1.1, 0.14, 1.1], 0x7a4636);
    // tejadillo garaje (marquesina)
    this.roofMesh = b.build();
    this.roofGroup.add(this.roofMesh);
    // luces de Navidad / nieve se añaden en events.js
    // "techo" de la planta alta (visible solo desde fuera): se oculta junto con el tejado
    const ceil = new THREE.Mesh(new THREE.BoxGeometry(16.4, 0.15, 12.4), new THREE.MeshStandardMaterial({ color: 0xf0ebe0 }));
    ceil.position.set(0, FLOOR_H * 2 + 0.05, 0); ceil.receiveShadow = true;
    this.roofGroup.add(ceil);
    // techo de planta baja con hueco para la escalera
    this.ceil0 = new THREE.Group();
    const addC = (x0, x1, z0, z1) => { const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 0.2, z1 - z0), new THREE.MeshStandardMaterial({ color: 0xf0ebe0 })); m.position.set((x0 + x1) / 2, FLOOR_H - 0.1, (z0 + z1) / 2); m.receiveShadow = true; m.castShadow = true; this.ceil0.add(m); };
    addC(-8.1, -2, -6.1, 6.1); addC(2, 8.1, -6.1, 6.1); addC(-2, 2, -1, 6.1);
    this.floorGroups[0].add(this.ceil0);
  }

  _porch() {
    const b = new Batch();
    // porche delantero con columnas
    b.box([0, 0.1, -7.3], [6.4, 0.2, 2.6], 0xE9E3D6);
    for (const x of [-2.8, 2.8]) b.cyl([x, 1.55, -8.3], 0.14, 0.14, 3.0, 0xffffff, 12);
    b.box([0, 3.05, -7.4], [6.8, 0.2, 2.8], 0xF4F1EA);
    b.prism([0, 3.15, -7.4], 6.8, 1.2, 2.8, 0x5A5F66, [0, Math.PI / 2, 0]);
    // escalones
    b.box([0, 0.05, -8.9], [2.4, 0.1, 0.5], 0xD9D2C3);
    // garaje: puerta enrollable
    b.box([5.1, 1.2, -6.06], [4.2, 2.4, 0.08], 0xEFEFEA);
    for (let i = 0; i < 5; i++) b.box([5.1, 0.35 + i * 0.5, -6.12], [4.1, 0.04, 0.04], 0xC9C9C4);
    b.box([5.1, 2.5, -6.0], [4.5, 0.2, 0.3], 0xffffff);
    // buzón y camino
    b.box([-3.5, 0.5, -12], [0.1, 1.0, 0.1], 0x7a5c3e); b.box([-3.5, 1.08, -12], [0.5, 0.3, 0.3], 0x3f7ac9);
    b.box([0, 0.02, -11.5], [1.6, 0.04, 5], 0xCFC8BA);
    this.porchMesh = b.build();
    this.group.add(this.porchMesh);
    // alféizar en tejado de planta baja (tejadillo)
    const lights = new THREE.Group(); lights.visible = false; this.xmasLights = lights;
    this.group.add(lights);
  }

  // ====== MUEBLES ======
  _furnitureGround() {
    const b = new Batch();
    const sofaC = 0x8A8F98, cush = [0xE8A0A0, 0xF4D58D, 0xA9D2F5];
    // ---- SALÓN ----
    b.box([-4.3, 0.28, -3.2], [1.0, 0.5, 2.8], sofaC); b.box([-3.75, 0.7, -3.2], [0.3, 1.0, 2.8], sofaC);
    b.box([-4.3, 0.28, -3.2], [0.9, 0.2, 2.7], 0x9a9fa8);
    b.box([-5.3, 0.28, -4.95], [2.4, 0.5, 1.0], sofaC); b.box([-5.3, 0.7, -5.55], [2.4, 1.0, 0.3], sofaC);
    b.box([-4.3, 0.1, -3.2], [1.1, 0.1, 2.9], 0x6d7179);
    b.box([-3.75, 0.55, -3.2], [0.4, 0.8, 0.14], 0x7c818a); // reposabrazos decoración
    b.box([-3.95, 0.9, -2.6], [0.3, 0.3, 0.3], cush[0], [0, 0.3, 0.2]); b.box([-3.95, 0.9, -3.4], [0.3, 0.3, 0.3], cush[1], [0, -0.3, 0.1]); b.box([-3.95, 0.9, -4.1], [0.3, 0.3, 0.3], cush[2]);
    b.cyl([-6.1, 0.03, -3.0], 1.6, 1.6, 0.04, 0xC98B7B, 24);
    b.cyl([-6.1, 0.05, -3.0], 1.2, 1.2, 0.04, 0xE5B8A8, 24);
    b.box([-6.1, 0.22, -3.0], [1.1, 0.06, 0.7], 0x8b6b4a); b.box([-6.1, 0.1, -3.0], [0.9, 0.2, 0.5], 0x6e5238);
    // TV + mueble
    b.box([-7.55, 0.3, -3.0], [0.5, 0.6, 2.2], 0x7a5c3e); b.box([-7.85, 1.15, -3.0], [0.08, 0.8, 1.5], 0x14161a); b.box([-7.8, 1.15, -3.0], [0.02, 0.7, 1.4], 0x1f3350);
    // chimenea de ladrillo
    b.box([-3.2, 0.9, -0.45], [1.8, 1.8, 0.5], 0xA4553C); b.box([-3.2, 0.45, -0.18], [1.0, 0.8, 0.1], 0x1c1412);
    b.box([-3.2, 1.85, -0.35], [2.1, 0.12, 0.7], 0x6b4a36); b.box([-3.2, 2.4, -0.45], [1.0, 1.2, 0.5], 0xA4553C);
    this.lampsDecor = [];
    // estantería
    b.box([-7.0, 1.0, -5.78], [1.6, 2.0, 0.4], 0x7a5c3e);
    const bc = [0xD01012, 0xF5CD2F, 0x0055BF, 0x237841, 0xF4F4F4, 0xE8873A];
    for (let r = 0; r < 4; r++) { b.box([-7.0, 0.5 * r + 0.25, -5.6], [1.5, 0.04, 0.35], 0x5e4630); for (let i = 0; i < 6; i++) b.box([-7.65 + i * 0.26, 0.5 * r + 0.42, -5.62], [0.16, 0.3, 0.22], bc[(i + r) % 6]); }
    // mesa auxiliar / planta
    b.cyl([-2.6, 0.2, -5.5], 0.18, 0.15, 0.4, 0xC76A22, 10); b.sph([-2.6, 0.7, -5.5], 0.35, 0x3f9e4a); b.sph([-2.5, 0.95, -5.45], 0.22, 0x4dbb5a);

    // ---- RECIBIDOR ----
    b.box([-1.5, 0.3, -5.6], [0.9, 0.6, 0.4], 0x7a5c3e); b.box([-1.5, 1.5, -5.85], [0.8, 0.9, 0.05], 0xa9d2f5);
    b.box([-0.4, 0.04, -5.2], [1.2, 0.04, 0.8], 0xB33A3A); // felpudo

    // ---- GARAJE ----
    b.box([7.7, 1.0, -2.6], [0.5, 2.0, 2.2], 0x6e7681); for (let r = 0; r < 4; r++) b.box([7.5, 0.4 + r * 0.5, -2.6], [0.4, 0.05, 2.1], 0x4a5058);
    for (let i = 0; i < 4; i++) b.box([7.5, 0.55 + (i % 2) * 0.5, -3.3 + i * 0.5], [0.3, 0.3, 0.3], [0xD01012, 0xF5CD2F, 0x0055BF, 0x237841][i]);
    b.box([7.3, 0.9, -5.4], [0.6, 1.8, 1.0], 0x9a9a9a); // armario
    // escalera de mano
    b.box([7.9, 1.0, -4.3], [0.06, 2.0, 0.06], 0xC9A06A, [0, 0, 0.18]); b.box([7.9, 1.0, -4.9], [0.06, 2.0, 0.06], 0xC9A06A, [0, 0, 0.18]);
    for (let i = 0; i < 6; i++) b.box([7.8 - i * 0.02, 0.3 + i * 0.3, -4.6], [0.05, 0.05, 0.6], 0xC9A06A);
    // bicicleta (decoración)
    b.torus([3.0, 0.4, -5.4], 0.35, 0.04, 0x222222, [0, Math.PI / 2, 0]); b.torus([3.0, 0.4, -4.6], 0.35, 0.04, 0x222222, [0, Math.PI / 2, 0]);
    b.box([3.0, 0.7, -5.0], [0.05, 0.05, 0.8], 0xD01012);
    // cortacésped y rastrillo
    b.box([5.0, 0.35, -0.8], [0.7, 0.4, 0.9], 0xD9422b); b.box([5.0, 0.8, -0.4], [0.5, 0.05, 0.05], 0x222222);

    // ---- COCINA ----
    const cw = 0xF2EEE6, ct = 0x6b6f76;
    b.box([-7.5, 0.95, 1.2], [0.8, 1.9, 0.8], 0xDADDE2); b.box([-7.08, 1.35, 1.2], [0.04, 0.5, 0.04], 0x888888);
    b.box([-7.5, 0.45, 3.5], [0.7, 0.9, 4.2], cw); b.box([-7.5, 0.92, 3.5], [0.8, 0.06, 4.3], ct);
    b.box([-7.5, 0.93, 2.7], [0.5, 0.02, 0.5], 0x222222); for (const dz of [-0.12, 0.12]) for (const dx of [-0.12, 0.12]) b.cyl([-7.5 + dx, 0.95, 2.7 + dz], 0.08, 0.08, 0.02, 0x555555, 8); // fogones
    b.box([-7.5, 0.94, 4.0], [0.5, 0.04, 0.7], 0x9aa0a8); b.cyl([-7.2, 1.1, 4.0], 0.03, 0.03, 0.3, 0x888888, 6); // fregadero
    b.box([-7.6, 1.8, 3.6], [0.4, 0.7, 3.0], 0xF7F2E8); // armarios altos
    b.box([-7.08, 0.4, 5.1], [0.04, 0.5, 0.6], 0x9aa0a8); // lavavajillas
    // isla
    b.box([-4.6, 0.5, 2.6], [2.2, 1.0, 1.0], 0xA9D2F5); b.box([-4.6, 1.03, 2.6], [2.4, 0.08, 1.2], 0xF4F1EA);
    for (const x of [-5.2, -4.6, -4.0]) { b.cyl([x, 0.35, 1.7], 0.18, 0.18, 0.06, 0xB33A3A, 10); b.cyl([x, 0.18, 1.7], 0.03, 0.03, 0.36, 0x333333, 6); }
    // mesa comedor para 4
    b.box([-2.9, 0.72, 4.4], [1.7, 0.06, 1.0], 0x9a6f45); for (const dx of [-0.75, 0.75]) for (const dz of [-0.4, 0.4]) b.box([-2.9 + dx, 0.36, 4.4 + dz], [0.07, 0.72, 0.07], 0x7a5230);
    for (const [dx, dz, ry] of [[-0.4, -0.85, 0], [0.4, -0.85, 0], [-0.4, 0.85, 0], [0.4, 0.85, 0]]) { b.box([-2.9 + dx, 0.42, 4.4 + dz], [0.42, 0.06, 0.42], 0xE8A0A0); b.box([-2.9 + dx, 0.7, 4.4 + dz + (dz > 0 ? 0.2 : -0.2)], [0.42, 0.5, 0.05], 0xE8A0A0); for (const a of [-0.17, 0.17]) for (const c of [-0.17, 0.17]) b.box([-2.9 + dx + a, 0.2, 4.4 + dz + c], [0.04, 0.4, 0.04], 0x7a5230); }
    b.cyl([-5.0, 0.3, 5.5], 0.25, 0.22, 0.6, 0x9aa0a8, 10); // cubo basura cocina
    b.cyl([-1.6, 0.03, 0.5], 0.6, 0.6, 0.04, 0xE8C8A0, 16);

    // ---- GATOS ----
    const wood = 0xC9A06A, sis = 0xD8C8A8;
    const scratcher = (x, z, h) => {
      b.box([x, 0.05, z], [0.7, 0.1, 0.7], 0xE6D3B0); b.cyl([x, h / 2, z], 0.1, 0.1, h, sis, 8);
      for (let l = 1; l <= 3; l++) { const y = (h * l) / 3.4; b.box([x + (l % 2 ? 0.3 : -0.3), y, z + (l === 2 ? 0.2 : 0)], [0.55, 0.08, 0.55], 0xE6D3B0); }
      b.box([x, h + 0.04, z], [0.6, 0.1, 0.6], 0xE6D3B0); b.box([x + 0.01, h + 0.14, z], [0.4, 0.14, 0.4], 0xF2B27A);
    };
    scratcher(-0.2, 1.0, 2.0); scratcher(2.4, 3.3, 1.7); scratcher(0.3, 5.3, 1.4);
    // túneles
    b.cyl([1.0, 0.25, 3.6], 0.27, 0.27, 1.2, 0x7C5CA6, 12, [0, 0, Math.PI / 2]); b.cyl([1.0, 0.25, 3.6], 0.2, 0.2, 1.22, 0x2a1d3a, 12, [0, 0, Math.PI / 2]);
    b.cyl([2.2, 0.22, 1.2], 0.24, 0.24, 1.0, 0xE88A4A, 12, [Math.PI / 2, 0, 0]);
    // camas redondas
    for (const [x, z, c] of [[0.2, 2.8, 0xF4A6B8], [1.6, 4.9, 0x9CC9E8], [-0.1, 4.0, 0xF4D58D]]) { b.cyl([x, 0.1, z], 0.45, 0.45, 0.2, c, 14); b.cyl([x, 0.15, z], 0.32, 0.32, 0.16, 0xffffff, 14); }
    // cuencos, arenero
    b.box([2.5, 0.025, 5.5], [0.7, 0.05, 0.3], 0xD9D9D9);
    b.box([-0.3, 0.17, 5.3], [0.9, 0.34, 0.65], 0x6EC1E4); b.box([-0.3, 0.3, 5.3], [0.75, 0.05, 0.5], 0xe7d8b8);
    // pelotas y ratones decorativos (fijos)
    for (const [x, z, c] of [[0.8, 1.6, 0xD01012], [1.8, 2.4, 0xF5CD2F], [0.5, 4.6, 0x0055BF], [2.0, 4.2, 0x237841]]) b.sph([x, 0.1, z], 0.1, c);
    // estante con cepillos y juguetes
    b.box([2.6, 0.9, 1.0], [0.6, 1.8, 0.4], wood); for (let r = 0; r < 4; r++) b.box([2.6, 0.2 + r * 0.45, 1.0], [0.6, 0.04, 0.45], 0x8b6b4a);
    for (let i = 0; i < 3; i++) b.box([2.6, 0.55 + 0.45 * (i % 2), 0.8 + i * 0.15], [0.12, 0.2, 0.12], [0xD01012, 0x0055BF, 0xF5CD2F][i]);
    // caña de plumas
    b.cyl([1.5, 0.35, 1.2], 0.01, 0.01, 0.7, 0x8b6b4a, 5, [0.5, 0, 0.3]); b.sph([1.35, 0.6, 1.1], 0.07, 0xE8A0A0);

    // ---- BAÑO ----
    b.box([4.7, 0.2, 5.6], [0.45, 0.4, 0.6], 0xffffff); b.box([4.7, 0.6, 5.85], [0.45, 0.5, 0.2], 0xffffff);
    b.box([3.5, 0.45, 5.6], [0.45, 0.9, 0.7], 0xF2EEE6); b.box([3.5, 0.92, 5.6], [0.5, 0.06, 0.74], 0xffffff);
    b.box([3.3, 1.6, 5.85], [0.8, 0.8, 0.04], 0xdff1f7);

    // ---- LAVADERO ----
    b.box([7.5, 0.45, 3.5], [0.8, 0.9, 0.8], 0xF5F5F5); b.cyl([7.09, 0.5, 3.5], 0.3, 0.3, 0.04, 0x445566, 16, [0, 0, Math.PI / 2]);
    b.box([7.5, 0.45, 4.5], [0.8, 0.9, 0.8], 0xF5F5F5); b.cyl([7.09, 0.5, 4.5], 0.3, 0.3, 0.04, 0x445566, 16, [0, 0, Math.PI / 2]);
    b.box([7.55, 1.6, 1.5], [0.6, 0.06, 2.6], 0xC9A06A); b.box([7.6, 1.3, 1.5], [0.4, 0.25, 2.4], 0xE8E0F0);
    b.box([6.4, 0.2, 5.3], [0.6, 0.4, 0.6], 0xE9A0B0);
    this.groundFurn = b.build();
    this.floorGroups[0].add(this.groundFurn);

  }

  _furnitureUpper() {
    const b = new Batch();
    // ---- DORMITORIO PRINCIPAL ----
    b.box([-6.4, 0.25, -3.5], [2.4, 0.5, 2.0], 0x8b6b4a);
    b.box([-6.3, 0.62, -3.5], [2.3, 0.25, 1.9], 0xFFFFFF); b.box([-6.1, 0.8, -3.5], [1.7, 0.18, 1.95], 0xF8F8F8);
    b.box([-7.75, 1.0, -3.5], [0.2, 1.1, 2.1], 0x8b6b4a);
    b.box([-7.3, 0.85, -4.1], [0.5, 0.2, 0.7], 0xA9D2F5); b.box([-7.3, 0.85, -2.9], [0.5, 0.2, 0.7], 0xF7C6D9);
    b.box([-5.6, 0.95, -3.5], [0.4, 0.15, 1.9], 0xE8A0A0);
    for (const z of [-5.1, -1.9]) b.box([-7.6, 0.28, z], [0.5, 0.56, 0.5], 0xA67C52);
    b.box([-4.0, 1.1, -5.65], [2.2, 2.2, 0.6], 0xE9E1D2); b.box([-4.0, 1.1, -5.34], [0.04, 2.1, 0.02], 0xB5AA95);
    b.cyl([-4.5, 0.03, -2.8], 1.3, 1.3, 0.04, 0xD9B8A0, 20);
    // ---- HIJO (azul) ----
    b.box([-6.7, 0.25, 4.8], [2.1, 0.5, 1.1], 0xDDE9F5); b.box([-6.6, 0.62, 4.8], [2.0, 0.25, 1.0], 0x1F3A6E); b.box([-7.55, 0.85, 4.8], [0.4, 0.15, 0.6], 0xffffff);
    b.box([-7.9, 1.0, 4.8], [0.15, 1.1, 1.2], 0x8a5a2b);
    b.box([-4.8, 1.0, 5.78], [1.4, 2.0, 0.4], 0xE9E1D2); for (let r = 0; r < 4; r++) for (let i = 0; i < 3; i++) b.box([-5.2 + i * 0.4, 0.45 + r * 0.5, 5.55], [0.25, 0.3, 0.25], [0xD01012, 0xF5CD2F, 0x237841, 0xE8873A][(r + i) % 4]);
    b.box([-7.9, 1.8, 2.6], [0.04, 1.0, 0.7], 0xF5CD2F); b.box([-7.88, 1.8, 2.6], [0.02, 0.9, 0.6], 0x0055BF); // póster
    b.box([-3.4, 1.0, 3.0], [0.7, 2.0, 1.4], 0xDDE9F5);
    for (const [x, z, c, s] of [[-5.5, 2.3, 0xD01012, 0.4], [-4.9, 2.9, 0xF5CD2F, 0.35], [-6.1, 3.0, 0x237841, 0.3], [-4.4, 2.2, 0xE8873A, 0.3]]) b.box([x, s / 2, z], [s, s, s], c, [0, x, 0]);
    b.sph([-5.8, 0.15, 2.4], 0.15, 0xffffff); b.cyl([-5.0, 0.03, 3.8], 0.9, 0.9, 0.04, 0x1F3A6E, 18);
    // ---- HIJA (rosa) ----
    b.box([0.9, 0.25, 5.0], [2.1, 0.5, 1.1], 0xffffff); b.box([0.8, 0.62, 5.0], [2.0, 0.25, 1.0], 0xFBD5E5); b.box([-0.05, 0.85, 5.0], [0.4, 0.15, 0.6], 0xffffff);
    for (const [x, z] of [[-0.1, 4.4], [-0.1, 5.6], [1.9, 4.4], [1.9, 5.6]]) b.box([x, 1.1, z], [0.06, 2.2, 0.06], 0xffffff);
    b.box([0.9, 2.2, 5.0], [2.1, 0.06, 1.3], 0xF9A8C9);
    b.box([0.9, 2.0, 5.0], [2.1, 0.6, 0.06], 0xFBD5E5, [0, 0, 0], [1, 1, 1]);
    b.box([-2.55, 0.4, 2.0], [0.6, 0.8, 1.4], 0xffffff); b.box([-2.9, 1.5, 2.0], [0.05, 1.0, 0.9], 0xffe7f0);
    for (const [x, z, c] of [[1.2, 4.6, 0xC49A6C], [0.5, 4.5, 0xF5CD2F], [-0.5, 3.0, 0xE8A0A0], [0.2, 2.8, 0xA9D2F5]]) { b.sph([x, 0.9, z], 0.18, c); b.sph([x, 1.12, z], 0.12, c); }
    b.box([-1.5, 1.0, 5.75], [1.4, 2.0, 0.4], 0xffffff); b.cyl([-1.0, 0.03, 3.6], 1.0, 1.0, 0.04, 0xF09CBF, 18);
    for (const [x, z, c] of [[-1.0, 3.2, 0xA9D2F5], [-2.0, 4.5, 0xF5CD2F]]) b.sph([x, 0.25, z], 0.25, c);
    // ---- BAÑO COMPLETO ----
    b.box([6.8, 0.3, 5.3], [2.0, 0.6, 0.95], 0xffffff); b.box([6.8, 0.48, 5.3], [1.8, 0.2, 0.75], 0x8fd3f2);
    b.cyl([5.7, 0.7, 5.5], 0.04, 0.04, 0.5, 0xc0c0c0, 6);
    b.box([7.6, 0.45, 2.3], [0.6, 0.9, 1.6], 0xF2EEE6); b.box([7.6, 0.92, 2.3], [0.64, 0.06, 1.65], 0xffffff); b.box([7.9, 1.7, 2.3], [0.04, 0.9, 1.0], 0xdff1f7);
    b.box([2.5, 0.2, 1.7], [0.5, 0.4, 0.6], 0xffffff); b.box([2.5, 0.6, 1.5], [0.45, 0.5, 0.2], 0xffffff);
    b.box([2.5, 0.2, 5.5], [0.5, 0.4, 0.5], 0xE9A0B0); // cesto
    b.box([4.2, 0.03, 3.4], [1.6, 0.04, 1.0], 0xA9D2F5);
    // ---- PASILLO ----
    b.box([0, 0.5, 0.6], [1.2, 1.0, 0.35], 0xF4F1EA); b.cyl([-6, 0.03, 0], 0.5, 0.5, 0.03, 0xB33A3A, 12);
    b.box([-4.6, 0.04, 0], [0.04, 0.04, 0.04], 0xffffff);
    this.upperFurn = b.build();
    this.floorGroups[1].add(this.upperFurn);

    // peluches y bloques de ropa de cama extra: nada
  }

  // ---------- puntos de interacción ----------
  _spots() {
    const S = (k, x, z, f = 0, y = 0) => { this.spots[k] = { x, z, f, y }; };
    // planta baja
    S('salon.sofa', -4.9, -3.2); S('salon.sofaSit', -4.3, -3.2, 0, 0.5); S('salon.mesa', -6.1, -3.0); S('salon.estante_alto', -6.3, -5.0);
    S('salon.alfombra', -6.1, -3.0); S('salon.chimenea', -3.2, -1.2); S('salon.lampara', -7.0, -1.0);
    S('recibidor.puerta', 0, -4.6); S('puerta.compra', 0, -9.0); S('puerta.bus', -4.0, -15.2);
    S('garaje.herramientas', 7.0, -2.6); S('garaje.escalera', 7.1, -4.6); S('garaje.cortacesped', 5.0, -1.4);
    S('cocina.nevera', -6.7, 1.3); S('cocina.fogones', -6.7, 2.7); S('cocina.fregadero', -6.7, 4.0); S('cocina.lavavajillas', -6.7, 5.1);
    S('cocina.armario', -6.7, 3.4); S('cocina.mesa', -2.9, 3.4); S('cocina.mesa_deberes', -2.9, 3.4);
    S('cocina.isla', -4.6, 3.6); S('cocina.basura', -4.9, 5.2); S('cocina.encimera', -7.2, 3.4, 0, 0.95);
    S('gatos.cuencos', 2.3, 4.7); S('gatos.arenero', 0.0, 4.4); S('gatos.estante', 1.9, 1.3); S('gatos.cana', 1.5, 1.7);
    S('bano.wc', 4.2, 4.5);
    S('lavadero.lavadora', 6.7, 4.0); S('lavadero.armario', 6.8, 1.6);
    // planta alta
    S('dorm.cama', -5.0, -3.5, 1); S('dorm.camaSurf', -6.3, -3.5, 1, 0.75); S('dorm.camaSurf2', -6.3, -4.2, 1, 0.75); S('dorm.camaSurf1', -6.3, -2.8, 1, 0.75);
    S('lego.mesa', 3.1, -1.9, 1); S('lego.cajas', 7.0, -2.6, 1);
    S('hijo.cama', -6.5, 3.8, 1); S('hijo.camaSurf', -6.6, 4.8, 1, 0.85); S('hijo.juguetes', -5.2, 2.6, 1); S('hijo.armario', -4.2, 3.0, 1);
    S('hija.cama', 0.8, 4.0, 1); S('hija.camaSurf', 0.8, 5.0, 1, 0.85); S('hija.juguetes', -1.0, 3.3, 1); S('hija.armario', -1.5, 5.0, 1);
    S('bano2.banera', 6.0, 4.2, 1); S('bano2.lavabo', 6.8, 2.3, 1); S('bano2.toalla', 3.4, 2.0, 1); S('bano2.cesto', 3.0, 5.0, 1); S('bano2.botiquin', 6.8, 3.2, 1);
    S('pasillo.ropero', 0, -0.2, 1); S('pasillo.bombilla', -5.5, 0, 1); S('pasillo.estante', 4.0, 0, 1);
    // jardín
    S('jardin.caseta', -9.0, 15.3); S('jardin.cubo', -9.6, 9.0); S('jardin.grifo', -6.2, 7.6); S('jardin.tendedero', 10.0, 18.5);
    S('jardin.arbol', 6.0, 24.0); S('jardin.mesa', 4.0, 13.0); S('jardin.p1', -11, 22); S('jardin.p2', 9, 28); S('jardin.p3', 0, 12);
    S('jardin.bbq', 8.0, 10.5);
    // Sitios para gatos (nombre, x,z,f,y, tipo)
    this.catSpots = [
      { k: 'sofa', x: -4.3, z: -3.2, f: 0, y: 0.55, kind: 'sit' }, { k: 'sofa2', x: -5.3, z: -4.9, f: 0, y: 0.55, kind: 'sleep' },
      { k: 'cama', x: -6.3, z: -3.5, f: 1, y: 0.8, kind: 'sleep' }, { k: 'cama2', x: -6.3, z: -2.9, f: 1, y: 0.8, kind: 'sleep' },
      { k: 'camaHijo', x: -6.6, z: 4.8, f: 1, y: 0.8, kind: 'sleep' }, { k: 'camaHija', x: 0.8, z: 5.0, f: 1, y: 0.8, kind: 'sleep' },
      { k: 'rasc1', x: -0.2, z: 1.3, f: 0, y: 0, kind: 'scratch' }, { k: 'rasc2', x: 2.4, z: 3.6, f: 0, y: 0, kind: 'scratch' }, { k: 'rasc3', x: 0.3, z: 5.0, f: 0, y: 0, kind: 'scratch' },
      { k: 'cestaA', x: 0.2, z: 2.8, f: 0, y: 0.2, kind: 'sleep' }, { k: 'cestaB', x: 1.6, z: 4.9, f: 0, y: 0.2, kind: 'sleep' }, { k: 'cestaC', x: -0.1, z: 4.0, f: 0, y: 0.2, kind: 'sleep' },
      { k: 'juego1', x: 0.8, z: 1.6, f: 0, y: 0, kind: 'play' }, { k: 'juego2', x: 1.8, z: 2.4, f: 0, y: 0, kind: 'play' }, { k: 'juego3', x: 1.0, z: 3.6, f: 0, y: 0, kind: 'play' },
      { k: 'sol1', x: -4, z: 12, f: 0, y: 0, kind: 'sun' }, { k: 'sol2', x: 7, z: 19, f: 0, y: 0, kind: 'sun' }, { k: 'sol3', x: -10, z: 24, f: 0, y: 0, kind: 'sun' },
      { k: 'alfombra', x: -6.1, z: -3.0, f: 0, y: 0.05, kind: 'sleep' }, { k: 'legoR', x: 4.5, z: -3.5, f: 1, y: 0, kind: 'play' },
      { k: 'cocina', x: -3, z: 2.2, f: 0, y: 0, kind: 'walk' }, { k: 'pasillo', x: 3, z: 0, f: 1, y: 0, kind: 'walk' }, { k: 'salon', x: -5, z: -2, f: 0, y: 0, kind: 'walk' },
      { k: 'hijoR', x: -5.2, z: 3.8, f: 1, y: 0, kind: 'play' }, { k: 'hijaR', x: -1.0, z: 3.4, f: 1, y: 0, kind: 'walk' },
    ];
    // Sitios para esconderse (niños y gatos)
    this.hideSpots = [
      { x: -7.3, z: -5.2, f: 0, room: 'el salón' }, { x: -7.2, z: 5.2, f: 0, room: 'la cocina' }, { x: 7.2, z: 5.3, f: 0, room: 'el lavadero' },
      { x: 2.4, z: 5.4, f: 0, room: 'la habitación de los gatos' }, { x: -7.2, z: -5.3, f: 1, room: 'el dormitorio' }, { x: 7.2, z: -5.3, f: 1, room: 'la habitación Lego' },
      { x: 3.0, z: 5.3, f: 1, room: 'el baño de arriba' }, { x: -7.3, z: 2.0, f: 1, room: 'la habitación azul' }, { x: -2.4, z: 5.4, f: 1, room: 'la habitación rosa' },
    ];
  }


  // ---------- puertas que se abren solas + carteles ----------
  _doors() {
    this.doorObjs = [];
    const SIGN = {
      dorm: { t: 'Habitación de ' + CONFIG.names.olmo + ' y ' + CONFIG.names.agarfa, bg: '#F6EEE0', fg: '#2D2A32' },
      hijo: { t: 'Habitación del niño', bg: '#A9D2F5', fg: '#2D2A32' }, hija: { t: 'Habitación de la niña', bg: '#F7C6D9', fg: '#2D2A32' },
      lego: { t: 'Habitación Lego', bg: '#F5CD2F', fg: '#D01012' }, gatos: { t: 'Habitación de los gatos', bg: '#BFE3D0', fg: '#2D2A32', paw: true },
      salon: { t: 'Salón', bg: '#F1E8D8', fg: '#2D2A32' }, cocina: { t: 'Cocina', bg: '#FBF1D4', fg: '#2D2A32' }, bano: { t: 'Baño', bg: '#DDEFF5', fg: '#2D2A32' }, bano2: { t: 'Baño', bg: '#DDEFF5', fg: '#2D2A32' },
      lavadero: { t: 'Lavadero', bg: '#EEEAF6', fg: '#2D2A32' }, garaje: { t: 'Garaje', bg: '#E4E4E0', fg: '#2D2A32' }, garden: { t: 'Jardín', bg: '#CDEBC0', fg: '#2D2A32' },
    };
    const plaque = (s) => {
      const tex = canvasTex(512, 128, (c, w, h) => {
        c.fillStyle = s.bg; c.beginPath(); c.roundRect(3, 3, w - 6, h - 6, 30); c.fill(); c.strokeStyle = 'rgba(45,42,50,.35)'; c.lineWidth = 5; c.stroke();
        c.fillStyle = s.fg; c.textAlign = 'center'; c.textBaseline = 'middle';
        let fs = 54; c.font = '600 ' + fs + 'px Fredoka, Nunito, sans-serif'; const maxW = s.paw ? w - 150 : w - 50;
        while (c.measureText(s.t).width > maxW && fs > 22) { fs -= 2; c.font = '600 ' + fs + 'px Fredoka, Nunito, sans-serif'; }
        c.fillText(s.t, s.paw ? w / 2 + 40 : w / 2, h / 2 + 3);
        if (s.paw) { c.font = '56px serif'; c.fillText('🐾', 62, h / 2 + 5); }
      });
      return new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.375), new THREE.MeshBasicMaterial({ map: tex, transparent: true }));
    };
    for (const d of DOORS) {
      const fg = this.floorGroups[d.f]; const m = (d.t0 + d.t1) / 2; const along = d.axis === 'x';
      const wd = d.t1 - d.t0;
      // marco blanco (arcos sin hoja)
      const fb = new Batch();
      const P = (t, y) => along ? [t, y, d.w] : [d.w, y, t];
      const S2 = (a, b2) => along ? [a, b2, 0.3] : [0.3, b2, a];
      fb.box(P(d.t0, d.h / 2), S2(0.09, d.h), 0xffffff); fb.box(P(d.t1, d.h / 2), S2(0.09, d.h), 0xffffff); fb.box(P(m, d.h), S2(wd + 0.09, 0.09), 0xffffff);
      fg.add(fb.build({ cast: false }));
      // hoja
      if (d.kind !== 'arch') {
        const piv = new THREE.Group(); piv.position.set(...(along ? [d.t0 + 0.05, 0, d.w] : [d.w, 0, d.t0 + 0.05]));
        const lw = wd - 0.1;
        const leaf = new THREE.Mesh(new THREE.BoxGeometry(along ? lw : 0.05, d.h - 0.05, along ? 0.05 : lw), new THREE.MeshStandardMaterial({ color: d.kind === 'front' ? 0xB33A3A : 0xC8A27A, roughness: 0.7 }));
        leaf.position.set(along ? lw / 2 : 0, (d.h - 0.05) / 2, along ? 0 : lw / 2); leaf.castShadow = true; piv.add(leaf);
        const knob = new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 6), new THREE.MeshStandardMaterial({ color: 0xE6C75A })); knob.position.set(along ? lw - 0.12 : 0.05, 1.05, along ? 0.05 : lw - 0.12); piv.add(knob);
        fg.add(piv); this.doorObjs.push({ d, piv, ang: 0, cx: along ? m : d.w, cz: along ? d.w : m, along });
      }
      // carteles: en cada lado, el nombre de la habitación a la que lleva
      const sides = [[d.a, d.b, -1], [d.b, d.a, 1]];
      for (const [from, to, sgn] of sides) {
        const key = to === 'frontyard' || to === 'recibidor' || to === 'pasillo' || to === 'landing' ? null : to;
        if (!key || !SIGN[key]) continue;
        const p = plaque(SIGN[key]);
        if (along) { p.position.set(m, d.h + 0.32, d.w + sgn * 0.12); p.rotation.y = sgn < 0 ? Math.PI : 0; }
        else { p.position.set(d.w + sgn * 0.12, d.h + 0.32, m); p.rotation.y = sgn < 0 ? -Math.PI / 2 : Math.PI / 2; }
        fg.add(p);
      }
    }
  }
  updateDoors(dt, ents) {
    for (const o of this.doorObjs) {
      let near = false;
      for (const e of ents) { if (e.f === o.d.f && Math.abs(e.x - o.cx) < 1.7 && Math.abs(e.z - o.cz) < 1.7) { near = true; break; } }
      o.ang += ((near ? 1.75 : 0) - o.ang) * Math.min(1, dt * 7);
      o.piv.rotation.y = o.along ? -o.ang : o.ang;
    }
  }

  // ---------- API ----------
  setCarpet(id, color) { this.carpetMats[id].color.setHex(color); }
  setWall(id, color) { this.wallMats[id].color.setHex(color); }
  resetColors() { for (const id in ROOMS) { this.setCarpet(id, ROOMS[id].carpet); this.setWall(id, ROOMS[id].wall); } }

  setNight(n) { // n 0..1
    for (const m of this.lightMeshes) m.material.emissiveIntensity = n * 1.2;
    this.glassMat.color.setHex(n > 0.5 ? 0xffe0a0 : 0xbfe6ff);
    this.glassMat.opacity = 0.35 + n * 0.3;
  }

  // Altura de pared por cutaway: eval por frame
  updateCutaway(camPos, focus, dt, mode) {
    // mode: 'cut' (por defecto) | 'up' (todas altas)
    for (const w of this.walls) {
      let target = 1;
      if (mode === 'cut') {
        // ¿la pared está entre cámara y foco?
        const hit = segInter(camPos.x, camPos.z, focus.x, focus.z, w.x1, w.z1, w.x2, w.z2);
        if (hit) target = 0.16;
        else if (w.ext) {
          // paredes exteriores que dan a la cámara: bajar si cámara dentro del ángulo y foco dentro de la casa
          const nx = w.x1 === w.x2 ? Math.sign(w.x1) : 0, nz = w.z1 === w.z2 ? Math.sign(w.z1) : 0;
          const facing = (camPos.x - w.cx) * nx + (camPos.z - w.cz) * nz > 0;
          if (facing && focus.inside) target = 0.16;
        }
      }
      w.target = target;
      w.scale += (w.target - w.scale) * Math.min(1, dt * 8);
      w.group.scale.y = Math.max(0.02, w.scale);
    }
  }

  setViewFloor(vf, playerOutside) {
    // vf 0: solo planta baja · 1: ambas · roof: solo si fuera
    this.floorGroups[1].visible = vf >= 1;
    this.roofGroup.visible = vf >= 1 && playerOutside;
    this.ceil0.visible = vf >= 1 && playerOutside;
  }
}

function segInter(ax, az, bx, bz, cx, cz, dx, dz) {
  const d1x = bx - ax, d1z = bz - az, d2x = dx - cx, d2z = dz - cz;
  const den = d1x * d2z - d1z * d2x;
  if (Math.abs(den) < 1e-9) return false;
  const t = ((cx - ax) * d2z - (cz - az) * d2x) / den;
  const u = ((cx - ax) * d1z - (cz - az) * d1x) / den;
  return t > 0.02 && t < 0.98 && u > 0 && u < 1;
}
