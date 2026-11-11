import * as THREE from 'three';

// Etiqueta "virtual": un Object3D sin DOM. Se dibuja en un único canvas 2D (LabelLayer).
export function makeLabel(text, dot) {
  const o = new THREE.Object3D();
  o.userData = { text, dot: dot || null };
  return o;
}

const _v = new THREE.Vector3();

export class LabelLayer {
  constructor(root) {
    this.cv = document.createElement('canvas'); this.cv.className = 'labels'; this.cv.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:3';
    root.appendChild(this.cv); this.ctx = this.cv.getContext('2d'); this.items = []; this.dpr = 1;
    this.resize();
    addEventListener('resize', () => this.resize());
  }
  resize() {
    this.dpr = Math.min(devicePixelRatio || 1, 2);
    this.cv.width = innerWidth * this.dpr; this.cv.height = innerHeight * this.dpr;
    this.cv.style.width = innerWidth + 'px'; this.cv.style.height = innerHeight + 'px';
  }
  // rule(dist) -> {show, color?, arrow?, small?, zzz?}
  add(obj, rule) { this.items.push({ obj, rule, a: 0 }); }

  draw(camera, from) {
    const c = this.ctx, d = this.dpr; c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, innerWidth, innerHeight);
    c.textAlign = 'center'; c.textBaseline = 'middle';
    for (const it of this.items) {
      const o = it.obj; o.getWorldPosition(_v);
      const dx = _v.x - from.x, dz = _v.z - from.z, dist = Math.hypot(dx, dz);
      const r = o.visible === false ? { show: false } : it.rule(dist, _v.y, !!(o.parent && o.parent.visible === false));
      it.a += ((r.show ? 1 : 0) - it.a) * 0.18;
      if (it.a < 0.03) continue;
      _v.project(camera); if (_v.z > 1 || Math.abs(_v.x) > 1.1 || Math.abs(_v.y) > 1.1) continue;
      const x = (_v.x * 0.5 + 0.5) * innerWidth, y = (-_v.y * 0.5 + 0.5) * innerHeight;
      const small = r.small; const fs = small ? 10 : 12;
      c.font = `600 ${fs}px Fredoka, Nunito, sans-serif`;
      const txt = (r.arrow ? r.arrow + ' ' : '') + o.userData.text, w = c.measureText(txt).width + (o.userData.dot ? 16 : 12), h = fs + 7;
      c.globalAlpha = it.a;
      c.fillStyle = r.color || 'rgba(0,0,0,0.38)';
      c.beginPath(); c.roundRect(x - w / 2, y - h / 2, w, h, h / 2); c.fill();
      if (o.userData.dot) { c.fillStyle = o.userData.dot; c.beginPath(); c.arc(x - w / 2 + 8, y, 3.2, 0, 6.3); c.fill(); }
      c.fillStyle = '#fff'; c.fillText(txt, x + (o.userData.dot ? 5 : 0), y + 0.5);
      if (r.zzz) { c.font = '600 12px Fredoka, sans-serif'; c.fillText('Zzz', x + w / 2 + 8, y - 8); }
    }
    c.globalAlpha = 1;
  }
}
