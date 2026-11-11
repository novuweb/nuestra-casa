import * as THREE from 'three';
import { LMat } from '../world/builder.js';

// Minijuego 3D: lanzar la pelota a Fingis (arrastra para apuntar, suelta para lanzar)
export class BallGame {
  constructor(scene) {
    this.scene = scene;
    this.mesh = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), new LMat({ color: 0xE5E34A, roughness: 0.5 }));
    this.mesh.castShadow = true; this.mesh.visible = false; scene.add(this.mesh);
    this.line = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 1), new THREE.MeshBasicMaterial({ color: 0xFF7A6B, transparent: true, opacity: 0.8, depthTest: false }));
    this.line.rotation.x = -Math.PI / 2; this.line.visible = false; this.line.renderOrder = 10; scene.add(this.line);
    this.active = false; this.state = 'idle'; this.fetches = 0;
  }
  start(g, onDone) {
    this.g = g; this.onDone = onDone; this.active = true; this.fetches = 0; this.state = 'ready'; this.dragging = false;
    g.dog.locked = true; g.dog.leash = null; g.dog.mover.stop(); g.dog.state = 'idle';
    g.toast('Arrastra hacia atrás para apuntar y suelta para lanzar 🎾');
    this._holdBall();
    g.ui.showBallHud(true, () => this.stop(false));
  }
  _holdBall() { const p = this.g.player.mover; this.mesh.position.set(p.x, 1.0 * this.g.player.s + 0.2, p.z); this.mesh.visible = true; this.state = 'ready'; }
  stop(ok) {
    this.active = false; this.mesh.visible = false; this.line.visible = false; this.g.dog.locked = false; this.g.dog.state = 'idle'; this.g.dog.timer = 1;
    this.g.ui.showBallHud(false); const cb = this.onDone; this.onDone = null; cb && cb(ok);
  }
  pointerDown(x, y) { if (this.state === 'ready') { this.dragging = true; this.sx = x; this.sy = y; } }
  pointerMove(x, y) { if (this.dragging) { this.cx = x; this.cy = y; this._aim(); } }
  _vec(x, y) { // vector de lanzamiento en el mundo a partir del arrastre (contrario al arrastre)
    const cam = this.g.camera; const f = new THREE.Vector3(); cam.getWorldDirection(f); f.y = 0; f.normalize();
    const r = new THREE.Vector3().crossVectors(f, new THREE.Vector3(0, 1, 0)).normalize();
    const dx = this.sx - x, dy = this.sy - y; // arrastrar hacia abajo => lanzar hacia delante
    const v = new THREE.Vector3().addScaledVector(r, -dx * 0.03).addScaledVector(f, dy * 0.03);
    const len = Math.min(v.length(), 14); if (v.length() > 0) v.setLength(len);
    return v;
  }
  _aim() {
    const v = this._vec(this.cx, this.cy), p = this.g.player.mover;
    const len = v.length(); this.line.visible = len > 0.5;
    this.line.scale.set(1, len, 1); this.line.position.set(p.x + v.x / 2, 0.08, p.z + v.z / 2);
    this.line.rotation.order = 'YXZ';
    this.line.rotation.set(-Math.PI / 2, Math.atan2(-v.x, -v.z), 0);
  }
  pointerUp() {
    if (!this.dragging) return; this.dragging = false; this.line.visible = false;
    const v = this._vec(this.cx ?? this.sx, this.cy ?? this.sy); if (v.length() < 1.2) return;
    const p = this.g.player.mover;
    const tx = Math.max(-14, Math.min(14, p.x + v.x)), tz = Math.max(8, Math.min(32, p.z + v.z));
    this.from = this.mesh.position.clone(); this.to = new THREE.Vector3(tx, 0.11, tz); this.t = 0; this.dur = 0.4 + v.length() * 0.06;
    this.state = 'flying'; this.g.audio.pop();
  }
  update(dt) {
    if (!this.active) return; const g = this.g, dog = g.dog, dm = dog.mover;
    if (this.state === 'ready') { const p = g.player.mover; this.mesh.position.set(p.x, 1.0 * g.player.s + 0.2, p.z); }
    else if (this.state === 'flying') {
      this.t += dt / this.dur; const k = Math.min(1, this.t);
      this.mesh.position.lerpVectors(this.from, this.to, k); this.mesh.position.y = this.from.y + (this.to.y - this.from.y) * k + Math.sin(k * Math.PI) * (1 + this.dur * 1.2);
      if (k >= 1) { this.state = 'fetch'; dm.goTo(this.to.x, this.to.z, 0, () => { this.state = 'carry'; dog.run = false; }); dog.run = true; dog.state = 'go'; }
    } else if (this.state === 'fetch') {
      dm.update(dt, 3.0);
    } else if (this.state === 'carry') {
      const p = g.player.mover; this.mesh.position.set(dm.x + Math.sin(dm.heading) * 0.5, 0.55, dm.z + Math.cos(dm.heading) * 0.5);
      if (!this.back) { this.back = true; dm.goTo(p.x + 0.8, p.z + 0.8, 0, () => { this.state = 'drop'; this.dropT = 0; this.back = false; }); }
      dm.update(dt, 2.6);
    } else if (this.state === 'drop') {
      this.dropT += dt; this.mesh.position.set(dm.x + Math.sin(dm.heading) * 0.5, 0.2, dm.z + Math.cos(dm.heading) * 0.5); dog.wag = true;
      if (this.dropT > 0.9) {
        this.fetches++; g.audio.bark(); g.toast(`¡${g.dog.name} te la ha traído! ${this.fetches} / 3 🎾`);
        if (this.fetches >= 3) { this.stop(true); return; }
        this._holdBall();
      }
    }
  }
}
