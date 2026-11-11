import * as THREE from 'three';
import { grassTexture } from './builder.js';

const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const PARK = { x: 5.3, z: -10.0, ry: Math.PI };

// ---------- terreno natural ----------
function plotDist(x, z) { return Math.hypot(Math.max(-24 - x, 0, x - 24), Math.max(-30 - z, 0, z - 40)); }
function villageDist(x, z) { return Math.hypot(Math.max(40 - x, 0, x - 125), Math.max(-62 - z, 0, z + 8)); }
function natural(x, z) {
  const n = Math.sin(x * 0.021 + 1.3) * Math.cos(z * 0.017 + 0.4) * 2.5 + Math.sin(x * 0.047 + z * 0.031 + 2) * 1.5 + Math.sin(x * 0.09 - z * 0.07) * 1.0;
  const bump = 38 * Math.exp(-((x - 150) ** 2 + (z - 20) ** 2) / (2 * 55 * 55));
  const flat = sm(0, 45, Math.min(plotDist(x, z), villageDist(x, z)));
  const r = Math.hypot(x - 40, z);
  return (n + bump) * flat + sm(230, 450, r) * 75;
}

// ---------- carreteras (polilíneas con altura) ----------
const MAIN = [[-60, -24], [-20, -24], [5.3, -24], [30, -28], [60, -34], [90, -34], [120, -34], [160, -40], [195, -22], [200, 15], [180, 50], [145, 62], [115, 45], [112, 15], [135, -5], [160, 0], [165, 22]];
function dense(pts, step) {
  const c = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal');
  const n = Math.ceil(c.getLength() / step);
  return c.getSpacedPoints(n).map((v) => ({ x: v.x, z: v.z, h: 0 }));
}
export const ROAD = dense(MAIN, 3);
{ // alturas suavizadas siguiendo el terreno
  const raw = ROAD.map((p) => natural(p.x, p.z));
  for (let pass = 0; pass < 6; pass++) for (let i = 0; i < raw.length; i++) { let s = 0, c = 0; for (let k = -6; k <= 6; k++) { const j = i + k; if (j >= 0 && j < raw.length) { s += raw[j]; c++; } } raw[i] = s / c; }
  ROAD.forEach((p, i) => { p.h = Math.abs(p.x) < 26 ? 0 : raw[i]; });
  // tramo de transición suave hacia 0 cerca de la casa
  ROAD.forEach((p) => { if (p.x >= 26 && p.x < 40) p.h *= sm(26, 40, p.x); });
}
const last = ROAD[ROAD.length - 1], prev = ROAD[ROAD.length - 6];
const dir = new THREE.Vector2(last.x - prev.x, last.z - prev.z).normalize();
export const PAD = { x: last.x + dir.x * 7, z: last.z + dir.y * 7, h: last.h, r: 9 };
export const DRIVE = [];
for (let z = -16.5; z >= -24; z -= 1.5) DRIVE.push({ x: 5.3, z, h: 0 });
for (let x = 3.2; x <= 7.4; x += 2.1) DRIVE.push({ x, z: -11, h: 0 });
const SAMPLES = [...ROAD, ...DRIVE];
for (let a = 0; a < 6.28; a += 0.7) for (const rr of [0, 5]) SAMPLES.push({ x: PAD.x + Math.cos(a) * rr, z: PAD.z + Math.sin(a) * rr, h: PAD.h });

function nearest(x, z) {
  let bd = 1e9, bh = 0;
  for (let i = 0; i < SAMPLES.length; i++) { const s = SAMPLES[i]; const d = (s.x - x) ** 2 + (s.z - z) ** 2; if (d < bd) { bd = d; bh = s.h; } }
  return { d: Math.sqrt(bd), h: bh };
}
export function groundY(x, z) {
  const B = natural(x, z) - 0.02;
  const n = nearest(x, z);
  if (n.d < 5.5) return n.h - 0.17;
  if (n.d < 18) return (n.h - 0.17) + (B - (n.h - 0.17)) * sm(5.5, 18, n.d);
  return B;
}
export function surfaceY(x, z) { const n = nearest(x, z); return n.d < 5 ? n.h : groundY(x, z); }
export function onRoad(x, z) {
  const n = nearest(x, z);
  if (n.d < 4.7) return true;
  return Math.hypot(x - PAD.x, z - PAD.z) < PAD.r;
}
export function offRoadDist(x, z) { return nearest(x, z).d; }
export { natural };

// ---------- malla del terreno ----------
export function buildTerrain() {
  const SIZE = 900, SEG = 150;
  const geo = new THREE.PlaneGeometry(SIZE, SIZE, SEG, SEG); geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position, col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) + 40, z = pos.getZ(i);
    const y = groundY(x, z); pos.setXYZ(i, x, y, z);
    // color: prado -> roca por altura
    const t = sm(28, 70, y); const c = 1 - t * 0.35;
    col[i * 3] = c + t * 0.05; col[i * 3 + 1] = c; col[i * 3 + 2] = c - t * 0.02;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 150, uv.getY(i) * 150);
  geo.computeVertexNormals();
  const tex = grassTexture(); tex.repeat.set(1, 1);
  const mat = new THREE.MeshStandardMaterial({ map: tex, vertexColors: true, roughness: 1 });
  const mesh = new THREE.Mesh(geo, mat); mesh.receiveShadow = true;
  mesh.userData.snow = (v) => { mat.map = v ? null : tex; mat.color.set(v ? 0xeaf3fb : 0xffffff); mat.needsUpdate = true; };
  return mesh;
}

// ---------- montañas del horizonte (estilo Dolomitas) ----------
export function buildMountains() {
  const g = new THREE.Group(); g.userData.layers = [];
  const layers = [
    { R: 340, w: 170, H: 135, haze: 0.08, seed: 1, peaks: 5 },
    { R: 540, w: 230, H: 205, haze: 0.38, seed: 2, peaks: 7 },
    { R: 780, w: 300, H: 260, haze: 0.62, seed: 3, peaks: 9 },
  ];
  const meadow = new THREE.Color(0x7FB069), pine = new THREE.Color(0x2F5D3A), rock = new THREE.Color(0xB8B2A7), rose = new THREE.Color(0xD9A7A0), snow = new THREE.Color(0xF4F6F8);
  const C = new THREE.Color();
  for (const L of layers) {
    const N = 300, rows = [[-1, 0], [-0.62, 0.22], [-0.3, 0.55], [0, 1], [0.3, 0.55], [0.62, 0.22], [1, 0]];
    const pos = [], colr = [], idx = [];
    const ridge = (a) => {
      const s = Math.sin(a * L.peaks + L.seed) * 0.6 + Math.sin(a * L.peaks * 2.3 + L.seed * 3) * 0.3 + Math.sin(a * L.peaks * 5.1) * 0.1;
      return Math.pow(1 - Math.abs(s), 1.6);
    };
    for (let i = 0; i <= N; i++) {
      const a = (i / N) * Math.PI * 2, H = L.H * (0.4 + 0.6 * ridge(a)) * (0.85 + 0.15 * Math.sin(a * 17 + L.seed));
      const rosy = 0.5 + 0.5 * Math.sin(a * 3 + L.seed);
      for (let k = 0; k < rows.length; k++) {
        const [dr, hf] = rows[k]; const jag = 1 + 0.07 * Math.sin(a * 83 + k * 2.1 + L.seed);
        const r = L.R + dr * L.w, y = hf * H * jag - (hf === 0 ? 8 : 0);
        pos.push(Math.cos(a) * r + 40, y, Math.sin(a) * r);
        const f = hf; // 0..1
        if (f < 0.1) C.copy(meadow); else if (f < 0.26) C.copy(meadow).lerp(pine, sm(0.1, 0.26, f)); else if (f < 0.32) C.copy(pine).lerp(rock, sm(0.26, 0.32, f));
        else if (f < 0.72) C.copy(rock).lerp(rose, rosy * 0.55); else C.copy(rock).lerp(snow, sm(0.72, 0.85, f));
        if (f > 0.85) C.copy(snow);
        const shade = 0.82 + 0.18 * Math.sin(a * 41 + k * 1.7) + (dr > 0 ? -0.08 : 0.04);
        C.multiplyScalar(Math.min(1.05, shade));
        colr.push(C.r, C.g, C.b);
      }
    }
    const W = rows.length;
    for (let i = 0; i < N; i++) for (let k = 0; k < W - 1; k++) { const a = i * W + k, b = (i + 1) * W + k; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3)); geo.setIndex(idx);
    const mat = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide });
    const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; g.add(m); g.userData.layers.push({ mat, haze: L.haze });
  }
  // suelo de relleno lejano
  const sk = new THREE.Mesh(new THREE.CircleGeometry(2200, 24), new THREE.MeshBasicMaterial({ color: 0x5f8a58, fog: false })); sk.rotation.x = -Math.PI / 2; sk.position.set(40, -6, 0); g.add(sk); g.userData.floor = sk;
  // tinte según la hora (enrosadira al amanecer/atardecer)
  g.userData.setSky = (sky, hour, night) => {
    const p = Math.exp(-(((hour - 19.2) / 1.0) ** 2)) + 0.8 * Math.exp(-(((hour - 6.7) / 0.8) ** 2));
    for (const l of g.userData.layers) {
      l.mat.color.setRGB(1, 1 - 0.38 * p, 1 - 0.55 * p);
      l.mat.color.lerp(new THREE.Color(0.17, 0.2, 0.36), night * 0.88);
      l.mat.color.lerp(sky, l.haze * (1 - 0.5 * night) * (1 - 0.5 * p));
    }
    sk.material.color.setHex(0x5f8a58).multiplyScalar(1 - night * 0.8);
  };
  return g;
}
