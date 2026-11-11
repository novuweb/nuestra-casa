import * as THREE from 'three';
import { LMat } from '../world/builder.js';

// Brazos y manos en primera persona (hijos de la cámara, muy pocos polígonos)
const BASE = 0.38;

export class FPArms {
  constructor(camera, kind, col) {
    this.group = new THREE.Group(); this.group.visible = false; camera.add(this.group);
    this.kind = kind; this.phase = 0; this.gest = null; this.item = null;
    const skin = new LMat({ color: col.skin, depthTest: false }), top = new LMat({ color: col.top, depthTest: false });
    const armGeo = new THREE.CylinderGeometry(0.042, 0.036, 0.5, 7).rotateX(Math.PI / 2).translate(0, 0, -0.25);
    const sleeveGeo = new THREE.CylinderGeometry(0.056, 0.052, 0.2, 7).rotateX(Math.PI / 2).translate(0, 0, -0.1);
    const handGeo = new THREE.SphereGeometry(0.05, 8, 6).scale(1, 0.8, 1.25);
    this.arms = [];
    for (const side of [-1, 1]) {
      const g = new THREE.Group(); g.position.set(side * 0.2, -0.36, -0.12);
      const arm = new THREE.Mesh(armGeo, skin), hand = new THREE.Mesh(handGeo, skin); hand.position.set(0, 0, -0.52);
      arm.renderOrder = hand.renderOrder = 999; g.add(arm, hand);
      if (kind === 'olmo') { const s = new THREE.Mesh(sleeveGeo, top); s.renderOrder = 999; g.add(s); }
      else { const strap = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.02, 0.1), new LMat({ color: 0x151515, depthTest: false })); strap.position.set(-side * 0.02, 0.04, -0.02); strap.renderOrder = 999; g.add(strap); }
      this.group.add(g); this.arms.push(g);
    }
    this.hold = new THREE.Group(); this.hold.position.set(0.02, 0.06, -0.58); this.arms[1].add(this.hold);
  }
  setItem(mesh) {
    if (this.item) this.hold.remove(this.item);
    this.item = mesh || null;
    if (mesh) { mesh.traverse((o) => { if (o.material) { o.material = o.material.clone(); o.material.depthTest = false; o.renderOrder = 1000; } }); mesh.scale.multiplyScalar(1.3); this.hold.add(mesh); }
  }
  gesture(name, dur) { this.gest = { name, t: 0, dur: Math.max(0.3, dur) }; }
  update(dt, moving, running) {
    const [L, R] = this.arms;
    if (moving) this.phase += dt * (running ? 13 : 8.5);
    const amp = moving ? (running ? 0.07 : 0.03) : 0.004, s = Math.sin(this.phase), t = performance.now() * 0.002;
    let lx = BASE + (moving ? s * (running ? 0.18 : 0.09) : Math.sin(t) * 0.015), rx = BASE + (moving ? -s * (running ? 0.18 : 0.09) : Math.sin(t + 1) * 0.015);
    let ly = -0.36 + Math.abs(s) * amp, ry = ly, rz = -0.12, lz = -0.12, rzr = 0;
    const g = this.gest;
    if (g) {
      g.t += dt; const u = Math.min(1, g.t / g.dur), p = Math.sin(Math.PI * u);
      switch (g.name) {
        case 'grab': rx -= 0.7 * p; ry -= 0.12 * p; lx -= 0.15 * p; break;
        case 'drop': rz -= 0.22 * p; rx += 0.05 * p; ry += 0.04 * p; break;
        case 'pet': case 'crouch': rx = BASE - 0.55 + Math.sin(g.t * 16) * 0.22; lx = BASE - 0.4 + Math.sin(g.t * 16 + 1) * 0.15; ry -= 0.08; break;
        case 'wave': rx = BASE + 0.9; rzr = Math.sin(g.t * 10) * 0.5; break;
        default: rx = BASE - 0.35 + Math.sin(g.t * 11) * 0.3; lx = BASE - 0.35 - Math.sin(g.t * 11) * 0.3; // work
      }
      if (u >= 1) this.gest = null;
    }
    L.rotation.x += (lx - L.rotation.x) * Math.min(1, dt * 18); R.rotation.x += (rx - R.rotation.x) * Math.min(1, dt * 18);
    L.position.y = ly; R.position.y = ry; L.position.z = lz; R.position.z = rz; R.rotation.z = rzr;
  }
}
