import { ROOMS } from '../world/layout.js';
import { ROAD, DRIVE, PAD } from '../world/terrain.js';
import { CONFIG } from '../config.js';

const SHORT = { salon: 'Salón', recibidor: 'Entrada', garaje: 'Garaje', cocina: 'Cocina', gatos: 'Gatos', bano: 'Baño', lavadero: 'Lavad.', dorm: 'Dorm.', lego: 'Lego', pasillo: '', hijo: 'Niño', hija: 'Niña', bano2: 'Baño' };

// Minimapa circular + mapa grande. Dibujo 2D en canvas.
export class Minimap {
  constructor(root, game) {
    this.g = game;
    const wrap = this.wrap = document.createElement('div'); wrap.className = 'minimap-wrap';
    wrap.innerHTML = `<canvas class="mm" width="280" height="280"></canvas><div class="mm-label">${CONFIG.townName} · Italia 🇮🇹</div>`;
    root.appendChild(wrap);
    this.cv = wrap.querySelector('canvas'); this.ctx = this.cv.getContext('2d');
    this.big = document.createElement('div'); this.big.className = 'mg-overlay bigmap'; this.big.style.display = 'none';
    this.big.innerHTML = '<div class="mg-card" style="width:min(92vw,92vh,720px)"><h2 class="fred">🗺️ ' + CONFIG.townName + '</h2><canvas width="900" height="900" style="width:100%;border-radius:14px"></canvas><div class="mg-row"><span>Tú: flecha · Coral: destino</span><button class="btn coral">Cerrar</button></div></div>';
    root.appendChild(this.big); this.bcv = this.big.querySelector('canvas'); this.bctx = this.bcv.getContext('2d');
    this.big.querySelector('button').onclick = () => { this.big.style.display = 'none'; };
    wrap.querySelector('canvas').addEventListener('click', () => { this.big.style.display = 'grid'; });
    wrap.querySelector('canvas').addEventListener('pointerdown', (e) => e.stopPropagation());
    this.t = 0; this.lab = wrap.querySelector('.mm-label'); this.place = '';
  }
  setPlace(n) { if (n === this.place) return; this.place = n; this.lab.textContent = n ? n + ' · ' + CONFIG.townName : CONFIG.townName + ' · Italia 🇮🇹'; }

  _w2m(x, z, c, scale, cx, cz) { return [c / 2 + (x - cx) * scale, c / 2 - (z - cz) * scale]; }

  _outdoor(ctx, c, scale, cx, cz, big) {
    const g = this.g, T = g.town;
    ctx.fillStyle = '#7FB069'; ctx.fillRect(0, 0, c, c);
    // montañas/bosques aproximados: manchas más oscuras
    const P = (x, z) => this._w2m(x, z, c, scale, cx, cz);
    ctx.strokeStyle = '#6b6e72'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const road = (pts, w) => { ctx.lineWidth = w * scale; ctx.beginPath(); pts.forEach((p, i) => { const [x, y] = P(p.x, p.z); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); ctx.stroke(); };
    ctx.strokeStyle = '#5b5e63'; road(ROAD, 8.5); ctx.strokeStyle = '#8a8d92'; road(DRIVE.filter((d) => d.x === 5.3), 4);
    ctx.fillStyle = '#5b5e63'; { const [x, y] = P(PAD.x, PAD.z); ctx.beginPath(); ctx.arc(x, y, PAD.r * scale, 0, 7); ctx.fill(); }
    ctx.fillStyle = '#b9b2a5'; if (T.mapData.plaza) { const [x, y] = P(T.mapData.plaza.x, T.mapData.plaza.z); ctx.beginPath(); ctx.arc(x, y, 8 * scale, 0, 7); ctx.fill(); }
    for (const b of T.mapData.buildings) { const [x, y] = P(b.x, b.z); ctx.fillStyle = b.church ? '#9c8f78' : '#a8654a'; ctx.fillRect(x - b.w * scale / 2, y - b.d * scale / 2, b.w * scale, b.d * scale); }
    // casa y jardín
    { const [x0, y0] = P(-8, 6), [x1, y1] = P(8, -6); ctx.fillStyle = '#f4f1ea'; ctx.fillRect(x0, y0, x1 - x0, y1 - y0); ctx.strokeStyle = '#5A5F66'; ctx.lineWidth = Math.max(2, 1.2 * scale); ctx.strokeRect(x0, y0, x1 - x0, y1 - y0);
      const [gx0, gy0] = P(-16, 34), [gx1, gy1] = P(16, 6); ctx.strokeStyle = '#ffffffaa'; ctx.lineWidth = 1.5; ctx.strokeRect(gx0, gy0, gx1 - gx0, gy1 - gy0); }
    if (big) {
      ctx.fillStyle = '#2D2A32'; ctx.font = '600 22px Fredoka, sans-serif'; ctx.textAlign = 'center';
      const lab = (t, x, z, dy = -18) => { const [px, py] = P(x, z); ctx.lineWidth = 5; ctx.strokeStyle = '#fff'; ctx.strokeText(t, px, py + dy); ctx.fillText(t, px, py + dy); };
      lab('🏠 Casa', 0, 0, -30); lab('⛪ Chiesa', 94, -58); lab('⛲ Piazza', 88, -45, -8); lab('Borgo Fiorito', 90, -20, -30); lab('🏔️ Belvedere', PAD.x, PAD.z, -20);
    }
    this._ents(ctx, P, scale, big);
  }

  _indoor(ctx, c, scale, cx, cz, f) {
    ctx.fillStyle = '#e9e3d5'; ctx.fillRect(0, 0, c, c);
    const P = (x, z) => this._w2m(x, z, c, scale, cx, cz);
    ctx.font = `600 ${Math.max(11, scale * 0.6)}px Fredoka, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const id in ROOMS) {
      const R = ROOMS[id]; if (R.f !== f || R.void) continue;
      const [x0, y0] = P(R.x0, R.z1), [x1, y1] = P(R.x1, R.z0);
      ctx.fillStyle = '#' + R.carpet.toString(16).padStart(6, '0'); ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
      ctx.strokeStyle = '#2D2A32aa'; ctx.lineWidth = 2; ctx.strokeRect(x0, y0, x1 - x0, y1 - y0);
      ctx.fillStyle = '#2D2A32'; if (SHORT[id]) ctx.fillText(SHORT[id], (x0 + x1) / 2, (y0 + y1) / 2);
    }
    this._ents(ctx, P, scale, false, f);
  }

  _ents(ctx, P, scale, big, floor) {
    const g = this.g; const dot = (x, z, col, r) => { const [px, py] = P(x, z); ctx.fillStyle = col; ctx.beginPath(); ctx.arc(px, py, r, 0, 7); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.stroke(); };
    const same = (f) => floor === undefined || f === floor;
    const R = big ? 7 : 5;
    // coche
    { const [px, py] = P(g.car.x, g.car.z); ctx.fillStyle = '#2C4A6E'; ctx.fillRect(px - 5, py - 3.5, 10, 7); ctx.fillStyle = '#9fd0ee'; ctx.fillRect(px - 2, py - 2.5, 4, 5); }
    if (floor === undefined) { const d = g.dog.mover; const [px, py] = P(d.x, d.z); ctx.fillStyle = '#8a5a2b'; ctx.font = '13px serif'; ctx.textAlign = 'center'; ctx.fillText('🐾', px, py + 4); }
    for (const id of ['boy', 'girl']) { const k = g.kids[id]; if (k.mode === 'away' || !same(k.mover.f)) continue; dot(k.mover.x, k.mover.z, id === 'boy' ? '#5AA9E6' : '#F28DB2', R * 0.7); }
    const o = g.partner; if (same(o.mover.f) && !(g.driving && g.partnerRides)) dot(o.mover.x, o.mover.z, o.kind === 'olmo' ? '#5AA9E6' : '#F28DB2', R);
    // destino coral parpadeante
    const gt = g.guideTarget;
    if (gt && (floor === undefined ? gt.f === 0 : gt.f === floor) && Math.floor(this.t * 3) % 2 === 0) { const [px, py] = P(gt.x, gt.z); ctx.fillStyle = '#FF7A6B'; ctx.beginPath(); ctx.arc(px, py, R + 2, 0, 7); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke(); }
    // jugador: flecha
    const pl = g.driving ? { x: g.car.x, z: g.car.z, h: g.car.ry } : { x: g.player.mover.x, z: g.player.mover.z, h: g.facing() };
    const [px, py] = P(pl.x, pl.z); ctx.save(); ctx.translate(px, py); ctx.rotate(pl.h); ctx.fillStyle = g.player.kind === 'olmo' ? '#5AA9E6' : '#F28DB2';
    ctx.beginPath(); ctx.moveTo(0, -R * 1.9); ctx.lineTo(R * 1.2, R * 1.2); ctx.lineTo(0, R * 0.5); ctx.lineTo(-R * 1.2, R * 1.2); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke(); ctx.restore();
  }

  update(dt) {
    this.t += dt; const g = this.g; if (!g.started) { this.wrap.style.display = 'none'; return; } this.wrap.style.display = '';
    const c = this.cv.width, ctx = this.ctx; ctx.save();
    ctx.clearRect(0, 0, c, c); ctx.beginPath(); ctx.arc(c / 2, c / 2, c / 2, 0, 7); ctx.clip();
    const pm = g.player.mover, px = g.driving ? g.car.x : pm.x, pz = g.driving ? g.car.z : pm.z;
    const inside = !g.driving && Math.abs(px) < 8.5 && Math.abs(pz) < 6.5;
    if (inside) this._indoor(ctx, c, c / 24, 0, 0, pm.f); else this._outdoor(ctx, c, g.driving ? 2.2 : 3.2, px, pz, false);
    ctx.restore();
    if (this.big.style.display !== 'none') { const bc = this.bcv.width, bx = this.bctx; bx.save(); bx.clearRect(0, 0, bc, bc); this._outdoor(bx, bc, 2.6, 85, -10, true); bx.restore(); }
  }
}
