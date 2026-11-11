import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { Batch, canvasTex, rand } from '../world/builder.js';

export const EVENT_OPTIONS = [
  ['auto', 'Automático (según la fecha)'],
  ['none', 'Ninguno'],
  ['birthday_olmo', 'Cumpleaños de Olmo'],
  ['birthday_agarfa', 'Cumpleaños de Agarfa'],
  ['birthday_boy', 'Cumpleaños del hijo'],
  ['birthday_girl', 'Cumpleaños de la hija'],
  ['christmas', 'Navidad'],
  ['halloween', 'Halloween'],
];

export function detectEvent(date = new Date()) {
  const m = date.getMonth() + 1, d = date.getDate();
  const md = `${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  for (const who of ['olmo', 'agarfa', 'boy', 'girl']) if (CONFIG.birthdays[who] === md) return { type: 'birthday', who };
  if ((m === 12) || (m === 1 && d <= 6)) return { type: 'christmas' };
  if (m === 10 && d >= 25 && d <= 31) return { type: 'halloween' };
  return null;
}
export function parseEvent(sel) {
  if (sel === 'none') return null;
  if (sel === 'auto' || !sel) return detectEvent();
  if (sel.startsWith('birthday_')) return { type: 'birthday', who: sel.split('_')[1] };
  return { type: sel };
}

function hat(type) {
  const g = new THREE.Group();
  const mat = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8 });
  if (type === 'party') {
    const c = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.2, 10), mat([0xF28DB2, 0x5AA9E6, 0xF5CD2F, 0x6BCB77][Math.floor(Math.random() * 4)])); c.position.y = 0.09; g.add(c);
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), mat(0xffffff)); p.position.y = 0.2; g.add(p);
  } else if (type === 'santa') {
    const c = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.26, 10), mat(0xD01012)); c.position.set(0, 0.1, -0.02); c.rotation.x = -0.35; g.add(c);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.025, 6, 14), mat(0xffffff)); band.rotation.x = Math.PI / 2; band.position.y = -0.01; g.add(band);
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), mat(0xffffff)); p.position.set(0, 0.2, -0.1); g.add(p);
  } else if (type === 'witch') {
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.015, 14), mat(0x2b1a3a)); brim.position.y = 0.0; g.add(brim);
    const c = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.34, 10), mat(0x2b1a3a)); c.position.y = 0.17; g.add(c);
    const b = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.015, 6, 14), mat(0xF5A623)); b.rotation.x = Math.PI / 2; b.position.y = 0.03; g.add(b);
  }
  return g;
}

function ghost() {
  const g = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 });
  const s = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.4, 0.95, 14, 1, true), m); s.position.y = 0.62; s.material.side = THREE.DoubleSide; g.add(s);
  const top = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), m); top.position.y = 1.1; g.add(top);
  for (const x of [-0.07, 0.07]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 6), new THREE.MeshBasicMaterial({ color: 0x111111 })); e.position.set(x, 1.02, 0.17); e.scale.set(1, 1.5, 0.5); g.add(e); }
  return g;
}

export class Events {
  constructor(scene, w) {
    this.scene = scene; this.w = w; // {house, garden, town, humans:{olmo,agarfa,boy,girl}, cats, dog}
    this.active = null; this.hatObjs = [];
    this.g = { birthday: new THREE.Group(), christmas: new THREE.Group(), halloween: new THREE.Group() };
    for (const k in this.g) { this.g[k].visible = false; scene.add(this.g[k]); }
    this._birthday(); this._christmas(); this._halloween();
    // nieve cayendo
    const n = 700, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { pos[i * 3] = rand(-35, 35); pos[i * 3 + 1] = rand(0, 28); pos[i * 3 + 2] = rand(-35, 35); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.snowfall = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.22, transparent: true, opacity: 0.9, depthWrite: false }));
    this.snowfall.visible = false; this.snowfall.frustumCulled = false; scene.add(this.snowfall);
    // luces de ambiente de Halloween
    this.hLight1 = new THREE.PointLight(0xff7a18, 0, 14); this.hLight1.position.set(-2.5, 2.2, -9);
    this.hLight2 = new THREE.PointLight(0x9b4dff, 0, 14); this.hLight2.position.set(2.5, 2.2, -9);
    scene.add(this.hLight1, this.hLight2);
  }

  _birthday() {
    const g = this.g.birthday, house = this.w.house;
    // globos
    const cols = [0xF28DB2, 0x5AA9E6, 0xF5CD2F, 0x6BCB77, 0xA77BE0, 0xFF7A6B];
    const bm = cols.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.4 }));
    for (let i = 0; i < 14; i++) {
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), bm[i % 6]); b.scale.y = 1.2;
      const x = -7.3 + (i % 7) * 0.2 + (i > 6 ? 5.2 : 0), z = -5.2 + Math.floor(i / 7) * 0.3, y = 2.0 + Math.sin(i) * 0.3;
      b.position.set(x, y, z + (i > 6 ? 4.5 : 0)); g.add(b);
      const s = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, y, 3), new THREE.MeshBasicMaterial({ color: 0xffffff })); s.position.set(x, y / 2 - 0.1, b.position.z); g.add(s);
    }
    // cartel
    this.signCanvas = document.createElement('canvas'); this.signCanvas.width = 1024; this.signCanvas.height = 160;
    this.signTex = new THREE.CanvasTexture(this.signCanvas); this.signTex.colorSpace = THREE.SRGBColorSpace;
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.56), new THREE.MeshBasicMaterial({ map: this.signTex, transparent: true }));
    sign.position.set(-5.7, 2.55, -0.12); sign.rotation.y = Math.PI; g.add(sign);
    // banderines
    const fb = new Batch(); for (let i = 0; i < 18; i++) fb.box([-7.5 + i * 0.22, 2.82 - Math.sin((i / 17) * Math.PI) * -0.0 - 0.08 * Math.sin((i / 17) * Math.PI), -0.15], [0.14, 0.18, 0.02], cols[i % 6], [0, 0, 0.1]);
    g.add(fb.build({ cast: false }));
    // tarta en la mesa de la cocina
    const cake = new THREE.Group(); cake.position.set(-2.9, 0.75, 4.4);
    const l1 = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.3, 0.14, 16), new THREE.MeshStandardMaterial({ color: 0xF7C6D9 })); l1.position.y = 0.07;
    const l2 = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.12, 16), new THREE.MeshStandardMaterial({ color: 0xFFF1D0 })); l2.position.y = 0.2;
    cake.add(l1, l2);
    for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.28; const c = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.08, 5), new THREE.MeshStandardMaterial({ color: 0x5AA9E6 })); c.position.set(Math.cos(a) * 0.1, 0.30, Math.sin(a) * 0.1); const f = new THREE.Mesh(new THREE.SphereGeometry(0.014, 6, 6), new THREE.MeshBasicMaterial({ color: 0xFFC040 })); f.position.set(c.position.x, 0.36, c.position.z); cake.add(c, f); }
    g.add(cake); this.cake = cake;
  }

  _signText(name) {
    const c = this.signCanvas.getContext('2d'); c.clearRect(0, 0, 1024, 160);
    c.fillStyle = '#FFF6E5'; c.beginPath(); c.roundRect(4, 10, 1016, 140, 40); c.fill();
    c.strokeStyle = '#FF7A6B'; c.lineWidth = 8; c.stroke();
    c.font = '600 72px Fredoka, Nunito, sans-serif'; c.fillStyle = '#FF7A6B'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(`¡Feliz cumpleaños, ${name}!`, 512, 84);
    this.signTex.needsUpdate = true;
  }

  _christmas() {
    const g = this.g.christmas;
    const tree = new THREE.Group(); tree.position.set(-3.3, 0, -4.9);
    const gm = new THREE.MeshStandardMaterial({ color: 0x1f7a3a, roughness: 0.9 });
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 0.4, 8), new THREE.MeshStandardMaterial({ color: 0x6b4a2b })); trunk.position.y = 0.2; tree.add(trunk);
    for (let i = 0; i < 4; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.85 - i * 0.18, 0.9, 12), gm); c.position.y = 0.8 + i * 0.58; c.castShadow = true; tree.add(c); }
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.15), new THREE.MeshBasicMaterial({ color: 0xFFD84A })); star.position.y = 3.2; tree.add(star);
    const oc = [0xD01012, 0xF5CD2F, 0x5AA9E6, 0xF28DB2];
    for (let i = 0; i < 26; i++) { const lvl = i % 4, a = i * 2.4; const r = 0.75 - lvl * 0.18; const o = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshStandardMaterial({ color: oc[i % 4], roughness: 0.3, emissive: oc[i % 4], emissiveIntensity: 0.25 })); o.position.set(Math.cos(a) * r * 0.9, 0.6 + lvl * 0.58, Math.sin(a) * r * 0.9); tree.add(o); }
    g.add(tree);
    this.tree = tree;
    // regalos
    const gb = new Batch(); const gc = [0xD01012, 0x5AA9E6, 0xF5CD2F, 0x6BCB77];
    for (let i = 0; i < 6; i++) { const x = -3.3 + Math.cos(i * 1.2) * 1.1, z = -4.9 + Math.sin(i * 1.2) * 1.0, s = 0.3 + (i % 3) * 0.1; gb.box([x, s / 2, z], [s, s, s], gc[i % 4], [0, i, 0]); gb.box([x, s / 2, z], [s + 0.02, s + 0.02, 0.05], 0xffffff, [0, i, 0]); gb.box([x, s / 2, z], [0.05, s + 0.02, s + 0.02], 0xffffff, [0, i, 0]); }
    g.add(gb.build());
    // luces en la fachada (tira de bombillas)
    const lights = new THREE.Group(); const lc = [0xFF4D4D, 0xFFD84A, 0x5AA9E6, 0x6BCB77];
    for (let i = 0; i < 40; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 6), new THREE.MeshBasicMaterial({ color: lc[i % 4] })); const t = i / 39; m.position.set(-8.4 + t * 16.8, 6.1 - Math.sin(t * Math.PI * 6) * 0.08, -7.4); lights.add(m); }
    for (let i = 0; i < 20; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 6), new THREE.MeshBasicMaterial({ color: lc[(i + 1) % 4] })); m.position.set(-3.4 + (i / 19) * 6.8, 3.2 - Math.sin((i / 19) * Math.PI * 3) * 0.1, -8.9); lights.add(m); }
    g.add(lights); this.xlights = lights;
    // nieve en el tejado
    const sb = new Batch();
    sb.box([0, 9.05 - 1.5, -3.55], [17.8, 0.1, 7.6], 0xf6fbff, [-0.4, 0, 0]);
    sb.box([0, 9.05 - 1.5, 3.55], [17.8, 0.1, 7.6], 0xf6fbff, [0.4, 0, 0]);
    sb.box([0, 9.0, 0], [17.8, 0.14, 0.4], 0xf6fbff);
    const roofSnow = sb.build({ cast: false }); roofSnow.position.y = 0; this.w.house.roofGroup.add(roofSnow); roofSnow.visible = false; this.roofSnow = roofSnow;
    // muñeco de nieve (se activa con la tarea)
    const sm = new THREE.Group(); sm.position.set(-6, 0, 20); sm.visible = false;
    const wm = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 });
    [[0.6, 0.55], [0.45, 1.35], [0.32, 2.0]].forEach(([r, y]) => { const s = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), wm); s.position.y = y; s.castShadow = true; sm.add(s); });
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.3, 6), new THREE.MeshStandardMaterial({ color: 0xFF8C1A })); nose.position.set(0, 2.0, 0.34); nose.rotation.x = Math.PI / 2; sm.add(nose);
    for (const x of [-0.1, 0.1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 6), new THREE.MeshBasicMaterial({ color: 0x111111 })); e.position.set(x, 2.1, 0.29); sm.add(e); }
    const hatS = hat('santa'); hatS.position.y = 2.28; hatS.scale.setScalar(1.8); sm.add(hatS);
    this.w.garden.group.add(sm); this.snowman = sm;
  }

  _halloween() {
    const g = this.g.halloween;
    const pm = new THREE.MeshStandardMaterial({ color: 0xFF8C1A, roughness: 0.6, emissive: 0xaa4400, emissiveIntensity: 0.3 });
    const dark = new THREE.MeshBasicMaterial({ color: 0x2a1500 });
    const mk = (x, z, s) => {
      const p = new THREE.Group(); p.position.set(x, 0.2 + 0.25 * s, z);
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.3 * s, 12, 10), pm); b.scale.y = 0.85; b.castShadow = true; p.add(b);
      for (const sx of [-1, 1]) { const e = new THREE.Mesh(new THREE.ConeGeometry(0.06 * s, 0.1 * s, 3), dark); e.position.set(sx * 0.1 * s, 0.07 * s, 0.28 * s); e.rotation.z = Math.PI; p.add(e); }
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.3 * s, 0.06 * s, 0.05), dark); m.position.set(0, -0.1 * s, 0.28 * s); p.add(m);
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.12, 5), new THREE.MeshStandardMaterial({ color: 0x3f7a2a })); st.position.y = 0.25 * s; p.add(st);
      g.add(p);
    };
    mk(-2.2, -8.6, 1.1); mk(2.3, -8.5, 0.9); mk(-1.2, -8.9, 0.6); mk(3.4, -9.2, 0.7);
    // telarañas
    const webT = canvasTex(128, 128, (c, w, h) => {
      c.clearRect(0, 0, w, h); c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = 1.5;
      for (let i = 0; i <= 6; i++) { const a = (i / 6) * Math.PI / 2; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * w, Math.sin(a) * h); c.stroke(); }
      for (let r = 1; r < 6; r++) { c.beginPath(); c.arc(0, 0, r * 22, 0, Math.PI / 2); c.stroke(); }
    });
    const wm = new THREE.MeshBasicMaterial({ map: webT, transparent: true, side: THREE.DoubleSide, depthWrite: false });
    const web = (x, y, z, ry, fx = 1, fy = 1) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.0), wm); m.position.set(x, y, z); m.rotation.y = ry; m.scale.set(fx, fy, 1); g.add(m); };
    web(-7.4, 2.5, -5.9, 0); web(-2.5, 2.5, -5.9, 0, -1, 1); web(-7.9, 2.5, -3, Math.PI / 2); web(-7.3, 2.5, 0.1, 0, 1, 1);
    web(1.6, 2.5, -5.9, 0, -1, 1); web(-0.5, 2.5, -4, Math.PI / 2, 1, 1);
    // guirnalda de luces naranjas / moradas en la fachada
    const lights = new THREE.Group();
    for (let i = 0; i < 44; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 6), new THREE.MeshBasicMaterial({ color: i % 2 ? 0xFF8C1A : 0xA855F7 })); const t = i / 43; m.position.set(-8.4 + t * 16.8, 6.1 - Math.sin(t * Math.PI * 7) * 0.08, -7.4); lights.add(m); }
    g.add(lights);
    // murciélagos
    const bats = new THREE.Group(); const bm = new THREE.MeshBasicMaterial({ color: 0x1a1020, side: THREE.DoubleSide });
    for (let i = 0; i < 5; i++) { const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(0.25, 0.12); s.lineTo(0.15, -0.03); s.lineTo(0, -0.1); s.lineTo(-0.15, -0.03); s.lineTo(-0.25, 0.12); s.closePath(); const b = new THREE.Mesh(new THREE.ShapeGeometry(s), bm); b.position.set(-6 + i * 1.5, 2.6 + (i % 2) * 0.3, -5.88); g.add(b); }
    // disfraces
    this.ghostMesh = ghost(); this.ghostMesh.visible = false;
  }

  apply(ev) {
    this.active = ev;
    for (const k in this.g) this.g[k].visible = false;
    const h = this.w.humans;
    // limpiar sombreros
    for (const o of this.hatObjs) o.parent && o.parent.remove(o);
    this.hatObjs.length = 0;
    this.w.garden.snow.visible = false; this.w.town.snow.visible = false; this.w.garden.treeSnow.visible = false;
    if (this.roofSnow) this.roofSnow.visible = false;
    this.snowfall.visible = false; this.hLight1.intensity = 0; this.hLight2.intensity = 0; this.snowman.visible = false;
    this.w.house.xmasLights.visible = false;
    if (this.ghostMesh.parent) this.ghostMesh.parent.remove(this.ghostMesh);
    const addHat = (anchor, type, s = 1) => { const m = hat(type); m.scale.setScalar(s); anchor.add(m); this.hatObjs.push(m); };
    const people = [h.olmo, h.agarfa, h.boy, h.girl];
    if (!ev) return;
    if (ev.type === 'birthday') {
      this.g.birthday.visible = true;
      this._signText(CONFIG.names[ev.who] || 'cumpleañero/a');
      people.forEach((p) => addHat(p.headTop, 'party', p.kid ? 0.9 : 1));
      this.w.cats.forEach((c) => addHat(c.hatAnchor, 'party', 0.6));
      addHat(this.w.dog.hatAnchor, 'party', 1.1);
    } else if (ev.type === 'christmas') {
      this.g.christmas.visible = true;
      this.w.garden.snow.visible = true; this.w.town.snow.visible = true; this.w.garden.treeSnow.visible = true; this.roofSnow.visible = true;
      this.snowfall.visible = true; this.w.house.xmasLights.visible = false;
      people.forEach((p) => addHat(p.headTop, 'santa', p.kid ? 0.95 : 1));
      addHat(this.w.dog.hatAnchor, 'santa', 1.2);
      this.w.cats.forEach((c, i) => { if (i % 2 === 0) addHat(c.hatAnchor, 'santa', 0.65); });
    } else if (ev.type === 'halloween') {
      this.g.halloween.visible = true;
      this.hLight1.intensity = 25; this.hLight2.intensity = 25;
      addHat(h.girl.headTop, 'witch', 1.0);
      h.boy.rig.add(this.ghostMesh); this.ghostMesh.visible = true; this.ghostMesh.position.y = 0; this.ghostMesh.scale.setScalar(1.8);
      this.hatObjs.push(this.ghostMesh);
      this.w.cats.forEach((c, i) => { const cape = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.3), new THREE.MeshStandardMaterial({ color: i % 2 ? 0x6a2da8 : 0xe8671a, side: THREE.DoubleSide })); cape.position.set(0, 0.0, -0.03); cape.rotation.x = 1.2; c.body.add(cape); this.hatObjs.push(cape); });
    }
  }

  update(dt, focus, night) {
    if (!this.active) return;
    if (this.active.type === 'christmas') {
      const p = this.snowfall.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) {
        let y = p.getY(i) - dt * (1.5 + (i % 5) * 0.3); if (y < 0) y = 28;
        p.setY(i, y); p.setX(i, p.getX(i) + Math.sin(i + performance.now() * 0.001) * dt * 0.3);
      }
      p.needsUpdate = true;
      this.snowfall.position.set(focus.x, 0, focus.z);
      this.xlights.visible = true;
    }
    if (this.tree) this.tree.children[5] && (this.tree.children[5].rotation.y += dt);
  }
  get eventName() { return this.active ? this.active.type : null; }
}
