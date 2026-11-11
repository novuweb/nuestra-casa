import * as THREE from 'three';
import { CONFIG } from '../config.js';

const SKY = [
  // hora, color cielo, intensidad sol, color sol, ambiental
  [0, 0x0d1230, 0.0, 0x8899ff, 0.25],
  [5, 0x1a1f45, 0.0, 0x8899ff, 0.28],
  [6.5, 0xf6a77a, 0.5, 0xffb27a, 0.45],
  [8, 0xa8d8f5, 1.0, 0xfff1d6, 0.65],
  [13, 0x8ccbf2, 1.15, 0xffffff, 0.7],
  [17, 0xa8d8f0, 1.0, 0xfff0cf, 0.65],
  [19, 0xf49a5c, 0.55, 0xff9a52, 0.5],
  [20.5, 0x2a2850, 0.1, 0x8899ff, 0.32],
  [22, 0x0d1230, 0.0, 0x8899ff, 0.25],
  [24, 0x0d1230, 0.0, 0x8899ff, 0.25],
];

export class DayCycle {
  constructor(scene, renderer) {
    this.scene = scene;
    this.hour = CONFIG.startHour; this.day = 1;
    this.sky = new THREE.Color(); this.scene.background = this.sky; this.scene.fog = new THREE.Fog(0xCFE3F2, 150, 620);
    this.hemi = new THREE.HemisphereLight(0xfff4e0, 0xc9b79a, 0.7); scene.add(this.hemi);
    this.indoor = new THREE.AmbientLight(0xFFE2B8, 0); scene.add(this.indoor);
    this.sun = new THREE.DirectionalLight(0xffffff, 1.0);
    this.sun.castShadow = true;
    this.sun.shadow.camera.near = 1; this.sun.shadow.camera.far = 120;
    const s = 24; Object.assign(this.sun.shadow.camera, { left: -s, right: s, top: s, bottom: -s });
    this.sun.shadow.bias = -0.0004; this.sun.shadow.normalBias = 0.03;
    scene.add(this.sun, this.sun.target);
    this.night = 0; this.speed = 24 / (CONFIG.dayMinutes * 60); // horas de juego por segundo
    this.tmpA = new THREE.Color(); this.tmpB = new THREE.Color();
    this._apply();
  }
  setShadowQuality(size) {
    if (this.sun.shadow.mapSize.x === size) return;
    this.sun.shadow.mapSize.set(size, size);
    if (this.sun.shadow.map) { this.sun.shadow.map.dispose(); this.sun.shadow.map = null; }
  }
  update(dt, focus, paused) {
    if (!paused) { this.hour += dt * this.speed; if (this.hour >= 24) this.hour -= 24; }
    this._apply(focus);
  }
  _apply(focus) {
    const h = this.hour;
    let i = 0; while (i < SKY.length - 2 && h >= SKY[i + 1][0]) i++;
    const a = SKY[i], b = SKY[i + 1]; const k = (h - a[0]) / (b[0] - a[0]);
    this.sky.copy(this.tmpA.setHex(a[1]).lerp(this.tmpB.setHex(b[1]), k));
    this.scene.fog.color.copy(this.sky).lerp(this.tmpA.setHex(0xCFE3F2), Math.min(1, (a[2] + (b[2] - a[2]) * k) * 0.9));
    const sunI = a[2] + (b[2] - a[2]) * k;
    this.sun.intensity = sunI; this.sun.color.copy(this.tmpA.setHex(a[3]).lerp(this.tmpB.setHex(b[3]), k));
    this.hemi.intensity = a[4] + (b[4] - a[4]) * k;
    this.hemi.color.copy(this.tmpA.setHex(a[3]).lerp(this.tmpB.setHex(b[3]), k).lerp(new THREE.Color(0xffffff), 0.4));
    // posición del sol: arco de este(6h) a oeste(18h)
    const ang = ((h - 6) / 12) * Math.PI; // 0..PI de día
    const el = Math.max(0.12, Math.sin(ang));
    const fx = focus ? focus.x : 0, fz = focus ? focus.z : 0;
    this.sun.position.set(fx - Math.cos(ang) * 40, 15 + el * 45, fz - 18);
    this.sun.target.position.set(fx, 0, fz);
    this.night = THREE.MathUtils.clamp(1 - (sunI + 0.2) / 0.7, 0, 1);
    if (h > 5 && h < 20.5) this.night = Math.min(this.night, 0.6 * (1 - sunI));
    this.nightFull = (h >= 20.5 || h < 5.5) ? 1 : (h < 6.5 ? 1 - (h - 5.5) : (h > 19 ? (h - 19) / 1.5 : 0));
  }
  get timeStr() { const h = Math.floor(this.hour), m = Math.floor((this.hour - h) * 60); return `${String(h).padStart(2, '0')}:${String(m - (m % 5)).padStart(2, '0')}`; }
  get isNight() { return this.hour >= 21 || this.hour < 6.5; }
  get isDay() { return this.hour >= 7 && this.hour < 19; }
  setHour(h) { this.hour = h; }
}
