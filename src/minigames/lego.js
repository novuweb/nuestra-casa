import * as THREE from 'three';
import { Batch, pick } from '../world/builder.js';

const COL = { R: 0xD01012, Y: 0xF5CD2F, B: 0x0055BF, G: 0x237841, W: 0xF4F4F4, K: 0x1B2A34 };
const NAMES = { R: 'Rojo', Y: 'Amarillo', B: 'Azul', G: 'Verde', W: 'Blanco', K: 'Negro' };
export const PATTERNS = {
  casa: ['...RR...', '..RRRR..', '.RRRRRR.', 'RRRRRRRR', '.WWWWWW.', '.WYWWKW.', '.WYWWKW.', '.WWWWWW.'],
  coche: ['........', '........', '..BBBB..', '.BWWWWB.', 'BBBBBBBB', 'BBBBBBBB', '.KK..KK.', '.KK..KK.'],
  arbol: ['...GG...', '..GGGG..', '.GGGGGG.', 'GGGGGGGG', '.GGGGGG.', '...RR...', '...RR...', '...RR...'],
  torre: ['.R.R.R..', '.RRRRR..', '..BBB...', '..BWB...', '..BBB...', '..BWB...', '..BBB...', '.GGGGG..'],
};
const TITLES = { casa: 'una casita', coche: 'un cochecito', arbol: 'un árbol', torre: 'una torre' };

const SLOT = (i) => ({ x: 3.55 + (i % 4) * 1.0, z: -5.15 + Math.floor(i / 4) * 1.1 });

export class Lego {
  constructor(house) {
    this.house = house; this.group = new THREE.Group(); house.floorGroups[1].add(this.group);
    this.builds = []; // {type, slot, broken}
    this._static();
    this.cityMesh = null;
    this.setBuilds([{ type: 'casa', slot: 0 }, { type: 'torre', slot: 2 }, { type: 'coche', slot: 5 }, { type: 'arbol', slot: 7 }, { type: 'casa', slot: 10 }]);
  }

  _static() {
    const b = new Batch();
    // placa base verde + calles grises
    b.box([5.05, 0.05, -3.9], [4.3, 0.1, 3.7], 0x3b8f4a);
    b.box([5.05, 0.11, -4.65], [4.3, 0.02, 0.3], 0x8a8f94); b.box([5.05, 0.11, -3.55], [4.3, 0.02, 0.3], 0x8a8f94);
    for (const x of [4.05, 5.05, 6.05]) b.box([x, 0.11, -3.9], [0.28, 0.02, 3.7], 0x8a8f94);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { b.cyl([3.2 + c * 0.35 + 0.02, 0.12, -5.6 + r * 0.01], 0.02, 0.02, 0.02, 0x3b8f4a, 5); }
    // castillo
    const cx = 7.35, cz = -4.7;
    b.box([cx, 0.3, cz], [1.2, 0.5, 1.2], 0x9a9a9a);
    for (const [dx, dz] of [[-0.55, -0.55], [0.55, -0.55], [-0.55, 0.55], [0.55, 0.55]]) { b.box([cx + dx, 0.6, cz + dz], [0.3, 1.1, 0.3], 0xD9D9D9); b.cone([cx + dx, 1.3, cz + dz], 0.25, 0.4, 0xD01012, 4); }
    b.box([cx, 0.7, cz], [0.6, 1.1, 0.6], 0xE0E0E0); b.cone([cx, 1.5, cz], 0.4, 0.5, 0x0055BF, 4); b.box([cx, 0.2, cz + 0.62], [0.3, 0.4, 0.04], 0x6b4a2b);
    // nave espacial
    const sx = 7.3, sz = -2.3;
    b.cyl([sx, 0.45, sz], 0.15, 0.25, 0.9, 0xF4F4F4, 10); b.cone([sx, 1.15, sz], 0.15, 0.5, 0xD01012, 10);
    for (const a of [0, 2.1, 4.2]) b.box([sx + Math.cos(a) * 0.28, 0.2, sz + Math.sin(a) * 0.28], [0.1, 0.4, 0.22], 0x0055BF, [0, -a, 0]);
    b.sph([sx, 0.7, sz + 0.17], 0.08, 0x9fd0ee); b.box([sx, 0.04, sz], [0.9, 0.08, 0.9], 0x8a8f94);
    // torre alta de ladrillos
    for (let i = 0; i < 16; i++) b.box([2.6, 0.1 + i * 0.13, -5.4], [0.34, 0.13, 0.34], [COL.R, COL.Y, COL.B, COL.G][i % 4], [0, i * 0.15, 0]);
    // estanterías con cajas de piezas
    for (let r = 0; r < 3; r++) {
      b.box([7.75, 0.55 + r * 0.7, -1.95], [0.3, 0.05, 1.6], 0xC9A06A);
      for (let i = 0; i < 4; i++) b.box([7.7, 0.7 + r * 0.7, -2.55 + i * 0.4], [0.24, 0.28, 0.3], [COL.R, COL.Y, COL.B, COL.G, COL.W][(i + r) % 5]);
    }
    b.box([7.9, 1.0, -1.95], [0.08, 2.0, 1.7], 0xB08850);
    // mesa de construcción
    b.box([3.0, 0.5, -1.9], [1.2, 0.08, 0.7], 0xC9A06A); for (const [x, z] of [[-0.5, -0.28], [0.5, -0.28], [-0.5, 0.28], [0.5, 0.28]]) b.box([3.0 + x, 0.25, -1.9 + z], [0.06, 0.5, 0.06], 0x8b6b4a);
    b.box([3.0, 0.57, -1.9], [0.6, 0.06, 0.5], 0x3b8f4a);
    // cajas de piezas en el suelo
    b.box([6.4, 0.18, -1.5], [0.6, 0.36, 0.45], 0xD01012); b.box([6.9, 0.18, -1.45], [0.5, 0.36, 0.4], 0x0055BF);
    // minifiguras
    for (const [x, z, c] of [[4.3, -4.1, COL.R], [5.6, -3.2, COL.Y], [3.8, -2.9, COL.B]]) { b.box([x, 0.22, z], [0.08, 0.14, 0.06], c); b.sph([x, 0.33, z], 0.04, COL.Y); }
    this.mesh = b.build(); this.group.add(this.mesh);
  }

  _buildMesh() {
    if (this.cityMesh) { this.group.remove(this.cityMesh); this.cityMesh.geometry.dispose(); }
    const b = new Batch(); const c = 0.085;
    for (const bd of this.builds) {
      const p = PATTERNS[bd.type], s = SLOT(bd.slot);
      if (bd.broken) { // escombros
        for (let i = 0; i < 12; i++) b.box([s.x + (Math.sin(i * 3.1) * 0.3), 0.14 + (i % 2) * 0.05, s.z + Math.cos(i * 1.7) * 0.3], [c, c, c], Object.values(COL)[i % 6], [i, i * 2, 0]);
        continue;
      }
      for (let r = 0; r < 8; r++) for (let q = 0; q < 8; q++) {
        const ch = p[r][q]; if (ch === '.') continue;
        const x = s.x + (q - 3.5) * c, y = 0.13 + (7 - r) * c + c / 2;
        for (let d = 0; d < 2; d++) {
          b.box([x, y, s.z + (d - 0.5) * c], [c * 0.98, c * 0.98, c * 0.98], COL[ch]);
        }
        b.cyl([x, y + c * 0.55, s.z - c * 0.5], c * 0.28, c * 0.28, c * 0.18, COL[ch], 6);
      }
    }
    this.cityMesh = b.build(); this.group.add(this.cityMesh);
  }

  setBuilds(arr) { this.builds = arr.map((x) => ({ ...x })); this._buildMesh(); }
  getBuilds() { return this.builds.map(({ type, slot, broken }) => ({ type, slot, broken: !!broken })); }
  addBuilding(type) {
    const used = new Set(this.builds.map((b) => b.slot));
    let slot = [...Array(12).keys()].find((i) => !used.has(i));
    if (slot === undefined) { slot = this.builds[0].slot; this.builds.shift(); }
    this.builds.push({ type, slot }); this._buildMesh();
  }
  breakOne() {
    const ok = this.builds.filter((b) => !b.broken);
    if (this.builds.some((b) => b.broken) || !ok.length) { this._buildMesh(); return; }
    pick(ok).broken = true; this._buildMesh();
  }
  brokenSpot() { const b = this.builds.find((x) => x.broken); if (!b) return { x: 5, z: -2.0, f: 1 }; const s = SLOT(b.slot); return { x: s.x, z: s.z + 0.9, f: 1 }; }
  repair() { this.builds.forEach((b) => { b.broken = false; }); this._buildMesh(); }
}

// ----- Minijuego 2D: construir siguiendo la silueta -----
export function playLego(root, onDone, audio) {
  const type = pick(Object.keys(PATTERNS)); const pat = PATTERNS[type];
  const el = document.createElement('div'); el.className = 'mg-overlay';
  el.innerHTML = `<div class="mg-card">
    <h2>🧱 Construye ${TITLES[type]}</h2>
    <p>Arrastra las piezas de colores a la silueta (o toca un color y luego la casilla).</p>
    <div class="lego-grid"></div>
    <div class="lego-palette"></div>
    <div class="mg-row"><span class="mg-prog"></span><button class="btn ghost" data-x>Salir</button></div>
  </div>`;
  root.appendChild(el);
  const grid = el.querySelector('.lego-grid'), pal = el.querySelector('.lego-palette'), prog = el.querySelector('.mg-prog');
  let sel = 'R', total = 0, done = 0; const cells = [];
  for (let r = 0; r < 8; r++) for (let q = 0; q < 8; q++) {
    const ch = pat[r][q]; const c = document.createElement('div'); c.className = 'lego-cell';
    if (ch !== '.') { total++; c.dataset.need = ch; c.classList.add('need'); c.style.setProperty('--hint', '#' + COL[ch].toString(16).padStart(6, '0')); }
    c.dataset.r = r; c.dataset.q = q; grid.appendChild(c); cells.push(c);
  }
  const upd = () => { prog.textContent = `${done} / ${total} piezas`; };
  upd();
  const fill = (c) => {
    if (!c || !c.dataset.need || c.classList.contains('filled')) return;
    if (c.dataset.need !== sel) { c.classList.add('shake'); setTimeout(() => c.classList.remove('shake'), 300); audio && audio.click(); return; }
    c.classList.add('filled'); c.style.background = '#' + COL[sel].toString(16).padStart(6, '0'); done++; upd(); audio && audio.pop();
    if (done === total) { setTimeout(() => { el.remove(); onDone(type); }, 700); }
  };
  const used = [...new Set(pat.join('').replace(/\./g, ''))];
  used.forEach((k) => {
    const s = document.createElement('div'); s.className = 'lego-piece' + (k === sel ? ' sel' : ''); s.dataset.k = k;
    s.style.background = '#' + COL[k].toString(16).padStart(6, '0'); s.title = NAMES[k]; pal.appendChild(s);
  });
  sel = used[0]; pal.querySelectorAll('.lego-piece').forEach((p) => p.classList.toggle('sel', p.dataset.k === sel));
  let ghost = null;
  pal.addEventListener('pointerdown', (e) => {
    const p = e.target.closest('.lego-piece'); if (!p) return;
    sel = p.dataset.k; pal.querySelectorAll('.lego-piece').forEach((x) => x.classList.toggle('sel', x === p));
    ghost = document.createElement('div'); ghost.className = 'lego-ghost'; ghost.style.background = p.style.background;
    ghost.style.left = e.clientX + 'px'; ghost.style.top = e.clientY + 'px'; document.body.appendChild(ghost);
    p.setPointerCapture(e.pointerId);
  });
  pal.addEventListener('pointermove', (e) => { if (ghost) { ghost.style.left = e.clientX + 'px'; ghost.style.top = e.clientY + 'px'; } });
  pal.addEventListener('pointerup', (e) => {
    if (ghost) { ghost.remove(); ghost = null; const t = document.elementFromPoint(e.clientX, e.clientY); if (t && t.classList.contains('lego-cell')) fill(t); }
  });
  grid.addEventListener('click', (e) => { const t = e.target.closest('.lego-cell'); if (t) fill(t); });
  el.querySelector('[data-x]').onclick = () => { el.remove(); onDone(null); };
  return el;
}
