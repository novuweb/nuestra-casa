// Datos puros del plano de la casa (sin three). 1 unidad = 1 metro.
// Planta baja y = 0 · planta alta y = 3 · la casa va de x -8..8, z -6..6
// El frente (porche) está en z = -6 y el jardín trasero en z > 6.
export const FLOOR_H = 3;

export const ROOMS = {
  // ---- Planta baja ----
  salon:     { f: 0, x0: -8,   x1: -2,  z0: -6, z1: 0,  name: 'Salón',            carpet: 0xD8C8A8, wall: 0xF1E8D8 },
  recibidor: { f: 0, x0: -2,   x1: 2,   z0: -6, z1: 0,  name: 'Recibidor',        carpet: 0xCFC3B0, wall: 0xF4EFE6 },
  garaje:    { f: 0, x0: 2,    x1: 8,   z0: -6, z1: 0,  name: 'Garaje',           carpet: 0xA9A9A9, wall: 0xE4E4E0 },
  cocina:    { f: 0, x0: -8,   x1: -1,  z0: 0,  z1: 6,  name: 'Cocina',           carpet: 0xC9C9C4, wall: 0xFBF1D4 },
  gatos:     { f: 0, x0: -1,   x1: 3,   z0: 0,  z1: 6,  name: 'Habitación de los gatos', carpet: 0xBFE3D0, wall: 0xDDF2E6 },
  bano:      { f: 0, x0: 3,    x1: 5.5, z0: 0,  z1: 6,  name: 'Baño pequeño',     carpet: 0xCFE4EC, wall: 0xE6F3F7 },
  lavadero:  { f: 0, x0: 5.5,  x1: 8,   z0: 0,  z1: 6,  name: 'Lavadero',         carpet: 0xD9D4E6, wall: 0xEEEAF6 },
  // ---- Planta alta ----
  dorm:      { f: 1, x0: -8,   x1: -2,  z0: -6, z1: -1, name: 'Dormitorio principal', carpet: 0xEDE3D1, wall: 0xF6EEE0 },
  lego:      { f: 1, x0: 2,    x1: 8,   z0: -6, z1: -1, name: 'Habitación Lego',  carpet: 0xB5B5B5, wall: 0xFBE9A8 },
  pasillo:   { f: 1, x0: -8,   x1: 8,   z0: -1, z1: 1,  name: 'Pasillo',          carpet: 0xE2D6C2, wall: 0xF4EFE6 },
  hijo:      { f: 1, x0: -8,   x1: -3,  z0: 1,  z1: 6,  name: 'Habitación del hijo', carpet: 0x6FA8DC, wall: 0xA9D2F5 },
  hija:      { f: 1, x0: -3,   x1: 2,   z0: 1,  z1: 6,  name: 'Habitación de la hija', carpet: 0xF09CBF, wall: 0xF7C6D9 },
  bano2:     { f: 1, x0: 2,    x1: 8,   z0: 1,  z1: 6,  name: 'Baño completo',    carpet: 0xCFE4EC, wall: 0xDDEFF5 },
  landing:   { f: 1, x0: -2,   x1: 2,   z0: -6, z1: -1, name: 'Escalera',         carpet: 0xE2D6C2, wall: 0xF4EFE6, void: true },
};

// Zonas exteriores (solo para navegación)
export const OUTDOOR = {
  frontyard: { f: 0, x0: -12, x1: 12, z0: -16, z1: -6.3, name: 'Jardín delantero' },
  garden:    { f: 0, x0: -15.4, x1: 15.4, z0: 6.3, z1: 33.4, name: 'Jardín' },
};

export const ALL_ZONES = { ...ROOMS, ...OUTDOOR };
export const ROOM_LIST = Object.keys(ROOMS).filter((k) => !ROOMS[k].void);

// Puertas / aperturas. a = lado negativo de la pared, b = lado positivo.
// axis 'x': la pared corre a lo largo de X en z = w; axis 'z': corre a lo largo de Z en x = w
export const DOORS = [];
function door(a, b, axis, w, t0, t1, opts = {}) {
  DOORS.push({ a, b, axis, w, t0, t1, f: ROOMS[a]?.f ?? ROOMS[b]?.f ?? 0, h: opts.h ?? 2.3, kind: opts.kind || 'door' });
}
// planta baja
door('frontyard', 'recibidor', 'x', -6, -0.8, 0.8, { kind: 'front' });
door('cocina', 'garden', 'x', 6, -5.6, -4.2, { kind: 'back' });
door('salon', 'cocina', 'x', 0, -6, -4, { kind: 'arch' });
door('recibidor', 'gatos', 'x', 0, 0, 1.2);
door('garaje', 'bano', 'x', 0, 3.8, 4.8);
door('garaje', 'lavadero', 'x', 0, 6.4, 7.4);
door('salon', 'recibidor', 'z', -2, -4.6, -2.6, { kind: 'arch' });
door('recibidor', 'garaje', 'z', 2, -3.5, -2.5);
door('cocina', 'gatos', 'z', -1, 2, 4, { kind: 'arch' });
door('gatos', 'bano', 'z', 3, 2.5, 3.5);
// planta alta
door('dorm', 'pasillo', 'x', -1, -4, -3);
door('lego', 'pasillo', 'x', -1, 4.5, 5.5);
door('pasillo', 'hijo', 'x', 1, -5.5, -4.5);
door('pasillo', 'hija', 'x', 1, -1.5, -0.5);
door('pasillo', 'bano2', 'x', 1, 4, 5);

// Escalera
export const STAIRS = { x0: 0.6, x1: 1.9, z0: -5.4, z1: -0.75 };
export function stairH(z) { return Math.min(1, Math.max(0, (z - STAIRS.z0) / (STAIRS.z1 - STAIRS.z0))) * FLOOR_H; }

// Conexiones para el pathfinding: {a, b, pts:[[x,z,f],[x,z,f]]}
export const CONNS = [];
for (const d of DOORS) {
  const m = (d.t0 + d.t1) / 2;
  const off = 0.85;
  let pa, pb;
  if (d.axis === 'x') { pa = [m, d.w - off, d.f]; pb = [m, d.w + off, d.f]; }
  else { pa = [d.w - off, m, d.f]; pb = [d.w + off, m, d.f]; }
  d.rect = d.axis === 'x'
    ? { x0: d.t0 + 0.1, x1: d.t1 - 0.1, z0: d.w - 0.45, z1: d.w + 0.45, f: d.f }
    : { x0: d.w - 0.45, x1: d.w + 0.45, z0: d.t0 + 0.1, z1: d.t1 - 0.1, f: d.f };
  CONNS.push({ a: d.a, b: d.b, pts: [pa, pb] });
}
CONNS.push({ a: 'recibidor', b: 'pasillo', pts: [[0.1, -5.65, 0], [1.25, -5.65, 0], [1.25, -5.0, 0], [1.25, -1.3, 1], [1.25, -0.5, 1]], stairs: true });

export function inRect(r, x, z, pad = 0) { return x >= r.x0 + pad && x <= r.x1 - pad && z >= r.z0 + pad && z <= r.z1 - pad; }

export function inStairs(x, z) { return x >= STAIRS.x0 && x <= STAIRS.x1 && z >= STAIRS.z0 && z <= STAIRS.z1; }

// ¿Se puede estar en (x,z) en la planta f?  (radio r)
export function walkable(x, z, f, r = 0.22) {
  for (const k in ALL_ZONES) {
    const R = ALL_ZONES[k];
    if (R.f !== f || R.void) continue;
    const pad = (k === 'frontyard' || k === 'garden') ? 0 : r;
    if (inRect(R, x, z, pad)) return true;
  }
  for (const d of DOORS) {
    if (d.rect.f === f && inRect(d.rect, x, z, 0)) return true;
  }
  return false;
}

// Devuelve la zona que contiene (x,z,f) o la más cercana
export function zoneAt(x, z, f) {
  let best = null, bd = 1e9;
  for (const k in ALL_ZONES) {
    const R = ALL_ZONES[k];
    if (R.f !== f || R.void) continue;
    const dx = Math.max(R.x0 - x, 0, x - R.x1), dz = Math.max(R.z0 - z, 0, z - R.z1);
    const d = Math.hypot(dx, dz);
    if (d < bd) { bd = d; best = k; }
  }
  return best;
}

export function insideHouse(x, z) { return x > -8.1 && x < 8.1 && z > -6.1 && z < 6.1; }

// BFS entre zonas → lista de waypoints [x,z,f]
const adj = {};
for (const c of CONNS) { (adj[c.a] ||= []).push({ to: c.b, pts: c.pts }); (adj[c.b] ||= []).push({ to: c.a, pts: c.pts.slice().reverse() }); }

export function findPath(from, to) {
  // from/to: {x,z,f}
  const za = zoneAt(from.x, from.z, from.f), zb = zoneAt(to.x, to.z, to.f);
  const out = [];
  if (za !== zb) {
    const prev = { [za]: null }; const q = [za];
    while (q.length) {
      const c = q.shift();
      if (c === zb) break;
      for (const e of adj[c] || []) if (!(e.to in prev)) { prev[e.to] = { from: c, pts: e.pts }; q.push(e.to); }
    }
    if (!(zb in prev)) return null;
    const segs = [];
    let c = zb;
    while (prev[c]) { segs.unshift(prev[c].pts); c = prev[c].from; }
    for (const s of segs) for (const p of s) out.push({ x: p[0], z: p[1], f: p[2] });
  }
  out.push({ x: to.x, z: to.z, f: to.f });
  return out;
}
