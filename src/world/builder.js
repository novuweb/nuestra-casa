import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// Material compartido para todo lo estático con colores por vértice
export class LMat extends THREE.MeshLambertMaterial { constructor(p = {}) { const { roughness, metalness, ...r } = p; super(r); } }
export const vcMat = new LMat({ vertexColors: true });
export const vcMatEmissive = new LMat({ vertexColors: true, emissive: 0xffd9a0, emissiveIntensity: 0 });

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _p = new THREE.Vector3();
const _s = new THREE.Vector3(1, 1, 1);
const _c = new THREE.Color();

/**
 * Batch: acumula formas primitivas con color por vértice y las fusiona
 * en UNA sola malla (muy barato para el móvil).
 */
export class Batch {
  constructor() { this.parts = []; }

  _add(geo, pos, color, rot = [0, 0, 0], scale = [1, 1, 1]) {
    _e.set(rot[0] || 0, rot[1] || 0, rot[2] || 0, 'YXZ');
    _q.setFromEuler(_e);
    _p.set(pos[0], pos[1], pos[2]);
    _s.set(scale[0], scale[1], scale[2]);
    _m.compose(_p, _q, _s);
    geo.applyMatrix4(_m);
    _c.set(color);
    const n = geo.attributes.position.count;
    const arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { arr[i * 3] = _c.r; arr[i * 3 + 1] = _c.g; arr[i * 3 + 2] = _c.b; }
    geo.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    geo.deleteAttribute('uv');
    this.parts.push(geo);
    return this;
  }
  // centro [x,y,z], tamaño [w,h,d]
  box(pos, size, color, rot, scale) { return this._add(new THREE.BoxGeometry(size[0], size[1], size[2]), pos, color, rot, scale); }
  // cilindro vertical centrado en pos
  cyl(pos, rTop, rBot, h, color, seg = 12, rot) { return this._add(new THREE.CylinderGeometry(rTop, rBot, h, seg), pos, color, rot); }
  sph(pos, r, color, scale, seg = 10) { return this._add(new THREE.SphereGeometry(r, seg, Math.max(6, seg - 2)), pos, color, [0, 0, 0], scale); }
  cone(pos, r, h, color, seg = 10, rot) { return this._add(new THREE.ConeGeometry(r, h, seg), pos, color, rot); }
  // prisma triangular (tejados): sección en X-Y, extruido en Z (centrado)
  prism(pos, w, h, d, color, rot) {
    const shape = new THREE.Shape();
    shape.moveTo(-w / 2, 0); shape.lineTo(w / 2, 0); shape.lineTo(0, h); shape.closePath();
    const g = new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false });
    g.translate(0, 0, -d / 2);
    g.computeVertexNormals();
    return this._add(g, pos, color, rot);
  }
  torus(pos, r, tube, color, rot, seg = 16) { return this._add(new THREE.TorusGeometry(r, tube, 8, seg), pos, color, rot); }

  build({ cast = false, receive = true, material = vcMat } = {}) {
    if (!this.parts.length) return new THREE.Group();
    // ExtrudeGeometry no tiene el mismo formato que los demás: convertir a indexada común
    const geos = this.parts.map((g) => (g.index ? g : g.clone()));
    const nonIndexed = geos.filter((g) => !g.index);
    let merged;
    if (nonIndexed.length) {
      const all = geos.map((g) => (g.index ? g.toNonIndexed() : g));
      merged = mergeGeometries(all, false);
    } else merged = mergeGeometries(geos, false);
    const mesh = new THREE.Mesh(merged, material);
    mesh.castShadow = cast;
    mesh.receiveShadow = receive;
    return mesh;
  }
}

// ---------- Texturas procedurales ----------
export function canvasTex(w, h, draw, repeat = [1, 1]) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat[0], repeat[1]);
  t.anisotropy = 4;
  return t;
}

let _carpet;
export function carpetTexture() {
  if (_carpet) return _carpet;
  _carpet = canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#ececec'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 1800; i++) {
      const v = 200 + Math.random() * 55;
      g.fillStyle = `rgba(${v},${v},${v},0.55)`;
      g.fillRect(Math.random() * w, Math.random() * h, 2, 2);
    }
  });
  return _carpet;
}

export function grassTexture() {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#6DBE45'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) {
      const x = Math.random() * w, y = Math.random() * h, r = 15 + Math.random() * 35;
      const grd = g.createRadialGradient(x, y, 0, x, y, r);
      const light = Math.random() > 0.5;
      grd.addColorStop(0, light ? 'rgba(150,215,90,0.35)' : 'rgba(70,150,50,0.3)');
      grd.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = grd; g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    for (let i = 0; i < 700; i++) {
      g.fillStyle = Math.random() > 0.5 ? 'rgba(120,200,70,0.5)' : 'rgba(60,140,40,0.4)';
      g.fillRect(Math.random() * w, Math.random() * h, 1.5, 4);
    }
  }, [1, 1]);
}

export function clapboardTexture() {
  return canvasTex(64, 128, (g, w, h) => {
    g.fillStyle = '#F4F1EA'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 5; i++) {
      const y = i * (h / 5);
      g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(0, y, w, 3);
      g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect(0, y + 3, w, 2);
    }
  });
}

// util
export function rand(a, b) { return a + Math.random() * (b - a); }
export function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
export function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
