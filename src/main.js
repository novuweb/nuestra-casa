import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/examples/jsm/renderers/CSS2DRenderer.js';
import './ui/style.css';
import { CONFIG } from './config.js';
import { House } from './world/house.js';
import { Garden } from './world/garden.js';
import { Town, PARK } from './world/town.js';
import { ROOMS, insideHouse, walkable, zoneAt, ALL_ZONES } from './world/layout.js';
import { Human } from './characters/human.js';
import { Kid, Partner, sitAt } from './characters/people.js';
import { Cat } from './animals/cat.js';
import { Dog } from './animals/dog.js';
import { DayCycle } from './systems/daycycle.js';
import { AudioSys } from './systems/audio.js';
import { TaskSystem, ITEMS, itemMesh } from './systems/tasks.js';
import { Events, parseEvent } from './systems/events.js';
import { Car } from './systems/vehicle.js';
import { Lego, playLego } from './minigames/lego.js';
import { playCats } from './minigames/cats.js';
import { BallGame } from './minigames/ball.js';
import { UI } from './ui/hud.js';
import { Input } from './ui/controls.js';
import { rand, pick } from './world/builder.js';

const SAVE_KEY = 'nuestra_casa_v1';
const SEATS = {
  'salon.sofa': { seats: [[-4.3, -3.75, -Math.PI / 2, 0.55], [-4.3, -2.65, -Math.PI / 2, 0.55]], stand: [-5.2, -3.2] },
  'cocina.mesa': { seats: [[-3.3, 3.55, 0, 0.45], [-2.5, 3.55, 0, 0.45]], stand: [-2.9, 2.9] },
  'jardin.mesa': { seats: [[3.4, 11.8, 0, 0.45], [4.6, 14.2, Math.PI, 0.45]], stand: [2.2, 13] },
};

class Game {
  constructor() {
    this.mobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || matchMedia('(pointer:coarse)').matches;
    this.root = document.getElementById('app');
    this.quality = 'auto';
    this._initRenderer();
    this._initWorld();
    this._initPeople();
    this._initSystems();
    this._initInput();
    this.holding = null; this.act = null; this.driving = false; this.paused = true; this.started = false; this.curActions = []; this.vf = 1;
    this.viewFloor = null; this.decorMode = false; this.decorRoom = null; this.sleeping = false;
    this.toys = []; this.pendingAction = [];
    this.setQuality('auto');
    this.load();
    this.tasks.renderPanel = () => this.ui.renderTasks(this.tasks.list);
    this.ui.renderTasks(this.tasks.list);
    this.ui.setMute(this.audio.muted);
    this._titleScene();
    this.ui.showTitle(() => this.start());
    this.clock = { t0: performance.now(), last: performance.now(), getDelta() { const n = performance.now(), d = (n - this.last) / 1000; this.last = n; return d; }, get elapsedTime() { return (performance.now() - this.t0) / 1000; } };
    renderer_loop(this);
  }

  // ---------- renderer / cámara ----------
  _initRenderer() {
    const r = this.renderer = new THREE.WebGLRenderer({ antialias: !this.mobile, powerPreference: 'high-performance' });
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
    r.domElement.className = 'webgl'; this.root.appendChild(r.domElement);
    this.css = new CSS2DRenderer(); this.css.domElement.className = 'css2d'; this.root.appendChild(this.css.domElement);
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(45, innerWidth / innerHeight, 0.1, 600);
    this.camera.position.set(14, 10, -24);
    const c = this.controls = new OrbitControls(this.camera, r.domElement);
    c.enablePan = false; c.enableDamping = true; c.dampingFactor = 0.09; c.minDistance = 5; c.maxDistance = 42;
    c.minPolarAngle = 0.25; c.maxPolarAngle = 1.38; c.rotateSpeed = 0.7; c.zoomSpeed = 0.9;
    c.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_ROTATE };
    c.mouseButtons = { LEFT: THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.ROTATE };
    c.target.set(0, 2, -6);
    addEventListener('resize', () => this._resize());
    this._resize();
  }
  _resize() {
    const w = innerWidth, h = innerHeight;
    this.renderer.setSize(w, h); this.css.setSize(w, h); this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    document.documentElement.style.setProperty('--ls', w < 700 ? '0.9' : '1');
  }
  setQuality(q) {
    this.quality = q; const low = q === 'low' || (q === 'auto' && this.mobile);
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, low ? (this.mobile ? 1.25 : 1.5) : 2));
    this.day.setShadowQuality(low ? 1024 : 2048);
    this.renderer.shadowMap.type = low ? THREE.PCFShadowMap : THREE.PCFShadowMap;
    this.scene.traverse((o) => { if (o.material) o.material.needsUpdate = true; });
  }

  // ---------- mundo ----------
  _initWorld() {
    const s = this.scene;
    this.day = new DayCycle(s, this.renderer);
    this.garden = new Garden(); s.add(this.garden.group);
    this.house = new House(); s.add(this.house.group);
    this.town = new Town(); s.add(this.town.group);
    this.car = new Car(); s.add(this.car.group);
    this.lego = new Lego(this.house);
    this.ball = new BallGame(s);
    this.puffs = [];
    // cuencos
    this.bowls = new THREE.Group(); this.bowls.visible = false;
    const fm = new THREE.MeshStandardMaterial({ color: 0x8b5a2b });
    for (const x of [2.2, 2.6]) { const m = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.12, 8), fm); m.position.set(x, 0.1, 5.5); this.bowls.add(m); }
    this.house.floorGroups[0].add(this.bowls);
    this.kidSpots = [
      { x: -4.3, z: -2.7, f: 0, sit: 0.55, head: -Math.PI / 2 }, { x: -6, z: -3, f: 0, anim: 'crouch' }, { x: -3, z: 2.5, f: 0 }, { x: 1, z: 3, f: 0, anim: 'crouch' },
      { x: 4.5, z: -3.2, f: 1, anim: 'crouch' }, { x: -5, z: 3, f: 1, anim: 'crouch' }, { x: -1, z: 3.3, f: 1, anim: 'crouch' }, { x: 0, z: 0, f: 1 },
      { x: -4, z: 14, f: 0 }, { x: 4, z: 22, f: 0 }, { x: -8, z: 26, f: 0 }, { x: 3, z: -10, f: 0 }, { x: -6, z: 12, f: 0 }, { x: 5, z: 4, f: 0 },
    ];
    const hat = new THREE.Group(); this.scene.add(hat);
  }

  _initPeople() {
    const N = CONFIG.names, H = CONFIG.heights, C = CONFIG.colors;
    this.humans = {
      olmo: new Human('olmo', N.olmo, H.olmo, C.olmo, 0x5AA9E6),
      agarfa: new Human('agarfa', N.agarfa, H.agarfa, C.agarfa, 0xF28DB2),
      boy: new Human('boy', N.boy, H.boy, C.boy, null),
      girl: new Human('girl', N.girl, H.girl, C.girl, null),
    };
    for (const k in this.humans) this.scene.add(this.humans[k].obj);
    this.kids = { boy: new Kid('boy', this.humans.boy, this), girl: new Kid('girl', this.humans.girl, this) };
    const homeSpots = this.house.catSpots.filter((s) => s.f === 0 && s.z > 0.5 && s.z < 5.5 && s.x > -0.8 && s.x < 2.8);
    this.cats = CONFIG.cats.map((c, i) => {
      const cat = new Cat(c.name, c.type, i + 3, this.house); this.scene.add(cat.obj);
      const s = i < 6 ? pick(homeSpots) : pick(this.house.catSpots.filter((q) => q.f === 0 && q.z < 0 || q.kind === 'sleep' && q.f === 0));
      cat.mover.place(s.x + rand(-0.3, 0.3), s.z + rand(-0.3, 0.3), s.f, 0);
      return cat;
    });
    this.dog = new Dog(N.dog, this.garden); this.scene.add(this.dog.obj);
    this.partnerBrain = new Partner(this);
    this.player = this.humans.olmo; this.partner = this.humans.agarfa;
  }

  _initSystems() {
    this.audio = new AudioSys();
    this.ui = new UI(this.root, this);
    this.input = new Input(this.ui.hud);
    this.ui.showJoy(this.input.touch);
    this.events = new Events(this.scene, { house: this.house, garden: this.garden, town: this.town, humans: this.humans, cats: this.cats, dog: this.dog });
    this.tasks = new TaskSystem(this);
    this.eventSel = 'auto';
  }

  // ---------- entrada ----------
  _initInput() {
    const dom = this.renderer.domElement; let down = null;
    dom.addEventListener('pointerdown', (e) => {
      this.audio.init();
      down = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId };
      if (this.ball.active) this.ball.pointerDown(e.clientX, e.clientY);
    });
    dom.addEventListener('pointermove', (e) => { if (this.ball.active) this.ball.pointerMove(e.clientX, e.clientY); });
    dom.addEventListener('pointerup', (e) => {
      if (this.ball.active) { this.ball.pointerUp(); down = null; return; }
      if (!down || e.pointerId !== down.id) return;
      const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y), dt = performance.now() - down.t; down = null;
      if (moved < 8 && dt < 450) this._tap(e.clientX, e.clientY);
    });
    this.input.onKey = {
      e: () => this.doAction(0), q: () => this.doAction(1), tab: () => this.switchChar(), c: () => this.centerCam(),
      f: () => this.onButton('floor'), t: () => this.onButton('tasks'),
    };
    this.input.onKey[' '] = () => this.doAction(0);
  }

  _ray(cx, cy) {
    const ndc = new THREE.Vector2((cx / innerWidth) * 2 - 1, -(cy / innerHeight) * 2 + 1);
    const rc = new THREE.Raycaster(); rc.setFromCamera(ndc, this.camera); return rc;
  }
  _tap(cx, cy) {
    if (this.paused || this.driving || this.act || this.sleeping) return;
    const rc = this._ray(cx, cy);
    if (this.decorMode) {
      const hits = rc.intersectObjects(this.house.floorMeshes.filter((m) => m.parent.visible), false);
      if (hits.length) { this.decorRoom = hits[0].object.userData.room; this.ui.showDecor(true, this.decorRoom); }
      return;
    }
    // objetivo en el plano de la planta visible
    const f = this._viewF();
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -f * 3);
    const p = new THREE.Vector3(); if (!rc.ray.intersectPlane(plane, p)) return;
    let x = p.x, z = p.z;
    if (!walkable(x, z, f, 0.2)) {
      // buscar punto caminable cercano
      let ok = false;
      for (let r = 0.4; r < 2.2 && !ok; r += 0.4) for (let a = 0; a < 6.28 && !ok; a += 0.7) { const nx = p.x + Math.cos(a) * r, nz = p.z + Math.sin(a) * r; if (walkable(nx, nz, f, 0.2)) { x = nx; z = nz; ok = true; } }
      if (!ok) return;
    }
    this.cancelAct(); this.standUp();
    this.player.mover.goTo(x, z, f);
    this.player.running = false;
    this._marker(x, z, f);
  }
  _marker(x, z, f) {
    if (!this.clickMark) { this.clickMark = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.3, 20), new THREE.MeshBasicMaterial({ color: 0xFF7A6B, transparent: true, side: THREE.DoubleSide, depthTest: false })); this.clickMark.rotation.x = -Math.PI / 2; this.clickMark.renderOrder = 9; this.scene.add(this.clickMark); }
    this.clickMark.position.set(x, f * 3 + 0.06, z); this.clickMark.visible = true; this.clickT = 0.8;
  }

  // ---------- visibilidad por planta ----------
  _viewF() { return this.viewFloor !== null ? (this.viewFloor === 0 ? 0 : (this.player.mover.f)) : this.player.mover.f; }
  floorVisible(f) { return f === 0 || this.vf >= 1; }
  makeCSS2D(el) { return new CSS2DObject(el); }

  // ---------- botones ----------
  onButton(b) {
    if (this.sleeping) return;
    if (b === 'tasks') this.ui.togglePanel('tasks');
    else if (b === 'settings') this.ui.togglePanel('settings');
    else if (b === 'decor') this.setDecorate(!this.decorMode);
    else if (b === 'floor') {
      if (this.viewFloor === null) this.viewFloor = this.vf >= 1 ? 0 : 1; else this.viewFloor = this.viewFloor === 0 ? 1 : 0;
      this.ui.setFloorBtn(this.viewFloor === 0 ? '⬇️' : '⬆️'); this.toast(this.viewFloor === 0 ? 'Viendo la planta baja' : 'Viendo las dos plantas');
    } else if (b === 'mute') this.toggleMute();
    else if (b === 'switch') this.switchChar();
    else if (b === 'center') this.centerCam();
  }
  toggleMute() { this.audio.init(); this.audio.setMuted(!this.audio.muted); this.ui.setMute(this.audio.muted); }
  setDecorate(on) {
    this.decorMode = on; this.decorRoom = null; this.ui.showDecor(on, null);
    if (on) { this.ui.togglePanel(null, false); this.toast('Toca una habitación para cambiar sus colores 🎨'); }
  }
  paintRoom(what, color) {
    if (!this.decorRoom) return;
    if (what === 'wall') this.house.setWall(this.decorRoom, color); else this.house.setCarpet(this.decorRoom, color);
    this.audio.pop(); this.save();
  }
  restoreColors() { this.house.resetColors(); this.save(); this.toast('Colores originales restaurados'); }
  setEvent(sel) { this.eventSel = sel; this.events.apply(parseEvent(sel)); this.tasks.generate(this.events.eventName); this.refreshPanel(); this.save(); this.toast('Evento cambiado: se ha renovado la lista de tareas'); }
  refreshPanel() { this.ui.renderTasks(this.tasks.list); }
  toast(m) { this.ui.toast(m); }
  confetti() { this.ui.confetti(); }

  switchChar() {
    if (this.driving || this.sleeping || this.paused) return;
    this.cancelAct(); this.standUp();
    const oldP = this.player; this.player = this.partner; this.partner = oldP;
    oldP.setActive(false); this.player.setActive(true); this.partnerBrain.interrupt(this.partner); this.partnerBrain.timer = 1; this.partnerBrain.busy = false;
    this.partner.mover.stop(); this.partner.anim = 'idle'; this.player.mover.stop();
    this.ui.setActive(this.player.kind); this.toast(`Ahora juegas con ${this.player.name}`);
    if (this.holding) this.setHolding(this.holding);
    this.centerCam(true);
  }
  centerCam(snap) {
    const p = this.player.mover; const off = this.camera.position.clone().sub(this.controls.target);
    this.controls.target.set(p.x, p.y + 1, p.z);
    if (snap) this.camera.position.copy(this.controls.target).add(off);
  }

  // ---------- inventario ----------
  setHolding(id, fromUI) {
    if (fromUI && this.holding) this.toast(`Sueltas: ${ITEMS[this.holding][0]}`);
    this.holding = id; this.ui.setHolding(id);
    this.humans.olmo.setCarry(null); this.humans.agarfa.setCarry(null);
    if (id) { this.player.setCarry(itemMesh(id)); }
    if (this.holding !== 'correa' && this.dog.leash) this.dog.leash = null;
  }

  // ---------- acciones ----------
  computeActions() {
    const out = []; const pm = this.player.mover;
    if (this.driving) {
      out.push({ label: 'Bajar del coche', icon: '🚪', run: () => this.exitCar() }); return out;
    }
    const ta = this.tasks.nearestAction(); if (ta) out.push(ta);
    // niños
    for (const id of ['boy', 'girl']) {
      const k = this.kids[id]; if (k.mode === 'away' || k.mode === 'hold' || k.mode === 'bus') continue;
      if (k.mover.f !== pm.f) continue;
      if (Math.hypot(k.mover.x - pm.x, k.mover.z - pm.z) < 2.0) {
        out.push(k.mode === 'follow' ? { label: `${k.name}: Ve a jugar`, icon: '🎈', run: () => { k.release(); } } : { label: `${k.name}: Ven conmigo`, icon: '👋', run: () => { k.follow(); this.toast(`${k.name} te sigue 👣`); this.audio.pop(); } });
      }
    }
    // gatos y perro
    let nearC = null, nd = 1.6;
    for (const c of this.cats) { if (c.hidden || c.mover.f !== pm.f) continue; const d = Math.hypot(c.mover.x - pm.x, c.mover.z - pm.z); if (d < nd) { nd = d; nearC = c; } }
    if (nearC) out.push({ label: `Acariciar a ${nearC.name}`, icon: '🐾', dur: 1.6, anim: 'pet', run: () => this.startAction({ dur: 1.6, anim: 'pet', label: 'Acariciar', face: { x: nearC.mover.x, z: nearC.mover.z }, onDone: () => this.petDone(nearC) }) });
    if (pm.f === 0 && Math.hypot(this.dog.mover.x - pm.x, this.dog.mover.z - pm.z) < 2.0) out.push({ label: `Acariciar a ${this.dog.name}`, icon: '🐕', run: () => this.startAction({ dur: 1.6, anim: 'pet', label: 'Acariciar', face: { x: this.dog.mover.x, z: this.dog.mover.z }, onDone: () => { this.audio.bark(); this.heart(this.dog.mover.x, this.dog.mover.z, 0); } }) });
    // cama / sofá / coche
    const sp = this.house.spots;
    if (pm.f === 1 && Math.hypot(sp['dorm.cama'].x - pm.x, sp['dorm.cama'].z - pm.z) < 1.9) out.push({ label: 'Dormir', icon: '🌙', run: () => this.sleepNow() });
    if (pm.f === 0 && Math.hypot(sp['salon.sofa'].x - pm.x, sp['salon.sofa'].z - pm.z) < 1.4 && this.player.anim !== 'sit') out.push({ label: 'Sentarse en el sofá', icon: '🛋️', run: () => { sitAt(this.player, -4.3, -3.2, 0, 0.55, -Math.PI / 2); this._sitX = pm.x; } });
    if (pm.f === 0 && Math.hypot(this.car.x - pm.x, this.car.z - pm.z) < 3.8) out.push({ label: 'Subir al coche', icon: '🚗', run: () => this.enterCar() });
    return out.slice(0, 2);
  }
  doAction(i) {
    this.audio.init();
    if (this.paused || this.sleeping || this.act) return;
    const a = this.curActions[i]; if (!a) return;
    a.run();
  }
  petDone(c) { this.audio.meow(0.8); this.heart(c.mover.x, c.mover.z, c.mover.f, c.mover.surfaceY); }
  heart(x, z, f, y = 0) {
    for (let i = 0; i < 4; i++) {
      const el = document.createElement('div'); el.textContent = '❤️'; el.style.cssText = 'font-size:20px;filter:drop-shadow(0 2px 3px #0004);transition:transform 1.4s ease-out,opacity 1.4s';
      const o = new CSS2DObject(el); o.position.set(x + (Math.random() - 0.5) * 0.5, f * 3 + y + 0.9, z + (Math.random() - 0.5) * 0.5); this.scene.add(o);
      requestAnimationFrame(() => { el.style.transform = `translateY(${-50 - Math.random() * 30}px)`; el.style.opacity = 0; });
      setTimeout(() => this.scene.remove(o), 1500);
    }
  }
  puff(x, z, f) {
    for (let i = 0; i < 6; i++) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.1, 6, 6), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8 }));
      m.position.set(x, f * 3 + 0.3, z); this.scene.add(m); this.puffs.push({ m, t: 0, vx: (Math.random() - 0.5) * 2, vz: (Math.random() - 0.5) * 2 });
    }
  }

  startAction({ dur = 2, anim = 'work', label, face, onDone, together, sit, ent }) {
    const p = this.player, m = p.mover;
    this.standUp();
    m.stop(); if (face && face.x !== undefined) m.face(face.x, face.z);
    this.act = { t: 0, dur, anim, onDone, label, together, sit };
    if (together) this._togetherStart(face, sit);
    if (ent && ent.mover && ent.name && !together && ent.kind !== 'kid') this._entStill = ent;
    p.anim = anim;
  }
  _togetherStart(face, sit) {
    const m = this.player.mover, pm = this.partner.mover;
    this.partnerBrain.busy = true; pm.stop(); this.partnerBrain.interrupt(this.partner);
    const key = Object.keys(SEATS).find((k) => { const s = this.house.spots[k]; return s && Math.abs(s.x - face.x) < 0.1 && Math.abs(s.z - face.z) < 0.1; });
    if (sit && key) {
      const S = SEATS[key]; this._restore = { x: m.x, z: m.z, f: m.f, stand: S.stand };
      sitAt(this.player, S.seats[0][0], S.seats[0][1], m.f, S.seats[0][3], S.seats[0][2]);
      sitAt(this.partner, S.seats[1][0], S.seats[1][1], m.f, S.seats[1][3], S.seats[1][2]);
      this.act.anim = 'sit'; this.act.keepSit = true;
    } else {
      let ox = m.x + 0.9, oz = m.z; if (!walkable(ox, oz, m.f, 0.2)) { ox = m.x - 0.9; if (!walkable(ox, oz, m.f, 0.2)) { ox = m.x; oz = m.z + 0.9; } }
      pm.place(ox, oz, m.f, 0); pm.face(m.x, m.z); this.partner.anim = this.act.anim;
    }
  }
  cancelAct() {
    if (!this.act) return; this._endTogether(); this.act = null; this.ui.progress(null); this.player.anim = 'idle';
  }
  _endTogether() {
    if (!this.act || !this.act.together) return;
    this.partnerBrain.busy = false; this.partnerBrain.timer = 2; this.partner.anim = 'idle';
    if (this._restore) {
      const r = this._restore; this.player.mover.place(r.stand[0], r.stand[1], r.f, 0); this.partner.mover.place(r.stand[0] + 0.9, r.stand[1] + 0.2, r.f, 0); this.player.anim = 'idle'; this._restore = null;
    }
  }
  standUp() { if (this.player.anim === 'sit' && !this.driving) { this.player.mover.surfaceY = 0; this.player.mover._apply(); this.player.anim = 'idle'; } }

  startMinigame(name, done) {
    this.paused = true; this.player.mover.stop(); this.ui.togglePanel(null, false);
    const finish = (ok) => { this.paused = false; if (ok) done(); };
    if (name === 'lego') playLego(this.root, (type) => { this.paused = false; if (type) { this.lego.addBuilding(type); this.audio.ding(); this.save(); done(); } else this.toast('Otro ratito lo terminamos 🧱'); }, this.audio);
    else if (name === 'cats') playCats(this.root, (ok) => finish(ok), this.audio);
    else if (name === 'ball') { this.paused = false; this.ball.start(this, (ok) => { if (ok) done(); }); }
  }

  // ---------- coche ----------
  enterCar() {
    this.driving = true; this.player.setVisible(false); this.player.mover.stop(); this.controls.enabled = false;
    const pm = this.partner.mover, d = Math.hypot(pm.x - this.player.mover.x, pm.z - this.player.mover.z);
    this.partnerRides = d < 9 && pm.f === 0;
    if (this.partnerRides) { this.partner.setVisible(false); this.partnerBrain.busy = true; }
    this.ui.showCar(this.input.touch); this.ui.progress(null); this.audio.honk(); this.toast('¡A conducir! WASD o flechas · móvil: joystick + botones 🚗');
    this.ui.hud.querySelector('.joy').classList.toggle('show', this.input.touch);
  }
  exitCar() {
    if (!this.car.nearHome) { this.toast('Vuelve a la entrada de casa para bajar del coche 🏠'); return; }
    this.car.park(); this.driving = false; this.audio.engineOff(); this.ui.showCar(false);
    const p = this.player.mover;
    p.place(PARK.x + 2.0, PARK.z + 0.5, 0, 0); this.player.setVisible(true); this.player.anim = 'idle'; this.controls.enabled = true;
    if (this.partnerRides) { this.partner.mover.place(PARK.x + 2.3, PARK.z - 1, 0, 0); this.partner.setVisible(true); this.partnerBrain.busy = false; this.partnerRides = false; }
    this.centerCam(true);
  }

  // ---------- tareas: utilidades ----------
  spawnToys(n) {
    this.clearToys();
    const cols = [0xD01012, 0xF5CD2F, 0x0055BF, 0x237841, 0xE8A0A0];
    const areas = [[-0.6, 2.6, 0.5, 5.5], [-7.5, -2.5, -5.5, -0.5], [-7.5, -1.5, 0.8, 5.5], [3.2, 7.5, -5.5, -0.5]];
    for (let i = 0; i < n; i++) {
      const a = areas[i % areas.length]; const x = rand(a[0], a[1]), z = rand(a[2], a[3]);
      const mesh = new THREE.Mesh(i % 2 ? new THREE.SphereGeometry(0.09, 8, 6) : new THREE.CapsuleGeometry(0.04, 0.12, 4, 6), new THREE.MeshStandardMaterial({ color: cols[i % 5] }));
      mesh.position.set(x, 0.1, z); if (i % 2 === 0) mesh.rotation.z = Math.PI / 2; this.house.floorGroups[0].add(mesh);
      const t = { x, z, f: 0, mesh, remove: () => { this.house.floorGroups[0].remove(mesh); const k = this.toys.indexOf(t); if (k >= 0) this.toys.splice(k, 1); } };
      this.toys.push(t);
    }
  }
  clearToys() { for (const t of this.toys.slice()) t.remove(); this.toys = []; }
  spawnGroceries(on) {
    if (this.groc) { this.scene.remove(this.groc); this.groc = null; }
    if (!on) return;
    const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.45, 0.35), new THREE.MeshStandardMaterial({ color: 0xC9A06A })); b.position.y = 0.23; g.add(b);
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), new THREE.MeshStandardMaterial({ color: 0x6BCB77 })); p.position.set(0, 0.52, 0); g.add(p);
    const q = this.house.spots['puerta.compra']; g.position.set(q.x + 0.4, 0, q.z); this.scene.add(g); this.groc = g;
  }
  fillBowls() { this.bowls.visible = true; this.audio.pop(); }
  sendBus() {
    const bs = this.town.bus; this.town.callBus();
    bs.onBoard = () => {
      const ret = Math.min(19, Math.max(this.day.hour + 3.5, 15.5));
      this.kids.boy.goAway(ret); this.kids.girl.goAway(ret); this.toast('¡Adiós, adiós! 👋 El autobús se lleva a los niños');
    };
  }
  clearDynamic() {
    this.clearToys(); this.spawnGroceries(false);
    this.garden._clear(this.garden.poops || []); this.garden._clear(this.garden.leaves || []); this.garden._clear(this.garden.tufts || []);
    this.garden.bedList = null;
    for (const c of this.cats) { if (c.pinned) c.unpin(); c.hidden = false; c.follow = null; }
    for (const k of Object.values(this.kids)) if (k.mode === 'hold') k.release();
    this.bowls.visible = false; this.dog.leash = null; if (this.events.snowman) this.events.snowman.visible = false;
    this.setHolding(null);
  }

  // ---------- día / sueño ----------
  sleepNow() {
    if (this.sleeping) return; this.sleeping = true; this.cancelAct(); this.audio.night();
    const lines = this.tasks.summaryLines;
    this.ui.showSleep(lines, this.day.day, () => this.newDay(), () => { this.sleeping = false; });
  }
  newDay() {
    this.day.day++; this.day.setHour(CONFIG.startHour);
    this.events.apply(parseEvent(this.eventSel));
    this.tasks.generate(this.events.eventName);
    this.refreshPanel();
    this.bowls.visible = false;
    this.wakeUpScene();
    this.save();
  }
  wakeUpScene() {
    const sp = this.house.spots;
    for (const h of [this.humans.olmo, this.humans.agarfa]) h.setVisible(true);
    const o = this.humans.olmo, a = this.humans.agarfa;
    o.mover.place(sp['dorm.camaSurf1'].x, sp['dorm.camaSurf1'].z, 1, sp['dorm.camaSurf1'].y - 0.1); o.mover.heading = Math.PI / 2; o.mover._apply(); o.anim = 'sleep';
    a.mover.place(sp['dorm.camaSurf2'].x, sp['dorm.camaSurf2'].z, 1, sp['dorm.camaSurf2'].y - 0.1); a.mover.heading = Math.PI / 2; a.mover._apply(); a.anim = 'sleep';
    this.wakeT = 2.6; this.paused = true; this.partnerBrain.busy = true;
    this.kids.boy.tuck(true); this.kids.girl.tuck(true);
    for (const c of this.cats) { c.mover.surfaceY = 0; }
    this.centerCam(true);
    this.viewFloor = null;
  }

  // ---------- guardado ----------
  save() {
    if (!this.started) return;
    try {
      const colors = { wall: {}, carpet: {} };
      for (const id in ROOMS) { colors.wall[id] = this.house.wallMats[id].color.getHex(); colors.carpet[id] = this.house.carpetMats[id].color.getHex(); }
      localStorage.setItem(SAVE_KEY, JSON.stringify({ v: 1, day: this.day.day, tasks: this.tasks.serialize(), completed: this.tasks.completed, colors, lego: this.lego.getBuilds(), char: this.player.kind, event: this.eventSel, quality: this.quality }));
    } catch (e) { /* sin almacenamiento */ }
  }
  load() {
    let s = null;
    try { s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); } catch (e) { s = null; }
    this.eventSel = s?.event || 'auto';
    this.events.apply(parseEvent(this.eventSel));
    this.ui.setEventSel(this.eventSel);
    if (!s) { this.tasks.generate(this.events.eventName); return; }
    this.day.day = s.day || 1;
    for (const id in (s.colors?.wall || {})) if (ROOMS[id]) { this.house.setWall(id, s.colors.wall[id]); this.house.setCarpet(id, s.colors.carpet[id]); }
    if (s.lego?.length) this.lego.setBuilds(s.lego);
    if (s.char === 'agarfa') { this.player = this.humans.agarfa; this.partner = this.humans.olmo; }
    if (s.quality) { this.quality = s.quality; }
    try { this.tasks.restore(s.tasks || [], s.completed || []); } catch (e) { this.tasks.generate(this.events.eventName); }
    if (!this.tasks.list.length) this.tasks.generate(this.events.eventName);
  }
  resetAll() { try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* */ } location.reload(); }

  // ---------- escena de título y arranque ----------
  _titleScene() {
    const o = this.humans.olmo, a = this.humans.agarfa;
    o.mover.place(-0.8, -8.0, 0); o.mover.heading = Math.PI + 0.25; o.mover._apply(); o.anim = 'idle';
    a.mover.place(0.7, -8.0, 0); a.mover.heading = Math.PI - 0.25; a.mover._apply(); a.anim = 'wave';
    this.kids.boy.hold({ x: -2.2, z: -10.6, f: 0, anim: 'idle', face: [-2.2, -30] }); this.kids.girl.hold({ x: 2.3, z: -10.2, f: 0, anim: 'wave', face: [2.3, -30] });
    this.dog.locked = true; this.dog.mover.place(3.4, -11.5, 0); this.dog.mover.heading = Math.PI; this.dog.mover._apply(); this.dog.anim = 'sit';
    this.cats.slice(0, 5).forEach((c, i) => c.pin({ x: -3.5 + i * 1.8, z: -9.5 - (i % 2) * 1.2, f: 0, y: 0, anim: i % 2 ? 'sit' : 'sleep' }));
    this.controls.autoRotate = true; this.controls.autoRotateSpeed = 0.6; this.controls.target.set(0, 2.2, -7); this.camera.position.set(11, 7.5, -26);
    this.player.setActive(false);
    this.vf = 1;
  }
  start() {
    this.audio.init(); this.started = true; this.controls.autoRotate = false;
    this.cats.forEach((c) => { if (c.pinned) c.unpin(); });
    this.kids.boy.release(); this.kids.girl.release(); this.dog.locked = false; this.dog.mover.place(-3, 12, 0);
    this.humans.olmo.mover.stop(); this.humans.agarfa.mover.stop();
    this.player.setActive(true); this.ui.setActive(this.player.kind);
    this.controls.minDistance = 5;
    this.wakeUpScene();
    this.camera.position.set(-1, 9, -12); this.controls.target.set(-6, 3.8, -3.5);
    this.paused = true;
    this.day.setHour(CONFIG.startHour);
    this.toast(`Buenos días, ${this.player.name} ☀️`);
    this.save();
  }

  // ---------- bucle ----------
  frame() {
    const dt = Math.min(this.clock.getDelta(), 0.05); const T = this.clock.elapsedTime;
    const player = this.player, pm = player.mover;
    // despertar
    if (this.wakeT > 0) {
      this.wakeT -= dt;
      if (this.wakeT <= 1.2 && !this._stretched) { this._stretched = true; this.humans.olmo.anim = 'stretch'; this.humans.agarfa.anim = 'stretch'; this.audio.pop(); }
      if (this.wakeT <= 0) {
        this._stretched = false; this.wakeT = 0; const sp = this.house.spots['dorm.cama'];
        this.humans.olmo.mover.place(sp.x, sp.z - 0.5, 1, 0); this.humans.agarfa.mover.place(sp.x, sp.z + 0.5, 1, 0);
        this.humans.olmo.anim = 'idle'; this.humans.agarfa.anim = 'idle'; this.paused = false; this.partnerBrain.busy = false; this.partnerBrain.timer = 3;
        this.humans.olmo.mover.heading = 0; this.humans.agarfa.mover.heading = 0;
        this.toast('📋 Tienes tareas nuevas hoy. ¡Con calma, sin prisa!');
        this.centerCam();
      }
    }
    // reloj
    const paused = this.paused && !this.started;
    this.day.update(dt, this.driving ? { x: this.car.x, z: this.car.z } : { x: pm.x, z: pm.z }, paused);
    this.house.setNight(this.day.nightFull);
    this.ui.setClock(this.day.day, this.day.timeStr, this.day.isNight);

    // ---- control del jugador ----
    if (this.started && !this.paused && !this.sleeping) {
      if (this.driving) this._driveUpdate(dt);
      else this._playerUpdate(dt);
    }
    // personaje auxiliar y resto
    if (this.started || true) {
      if (this.started && !this.partnerBrain.busy && !this.sleeping) this.partnerBrain.update(dt, this.partner); else if (this.partnerBrain.busy) this.partner.mover.update(dt);
      this.kids.boy.update(dt); this.kids.girl.update(dt);
      const ctx = { hour: this.day.hour, weather: this.events.eventName === 'christmas' ? 'snow' : 'clear', onMeow: (c) => { if (Math.abs(c.mover.x - pm.x) < 14 && Math.abs(c.mover.z - pm.z) < 14) this.audio.meow(0.45); } };
      const feeding = this.holding === 'premios' || this.holding === 'pienso';
      for (const c of this.cats) {
        c.follow = (feeding && !c.pinned && !this.driving && c.mover.f === pm.f && Math.hypot(c.mover.x - pm.x, c.mover.z - pm.z) < 8) ? player : null;
        if (this.started) c.update(dt, ctx); else c._pose(dt);
      }
      this.dog.update(dt, { player, cats: this.cats, onBark: () => { if (Math.abs(this.dog.mover.x - pm.x) < 25) this.audio.bark(); } });
    }
    this.humans.olmo.update(dt); this.humans.agarfa.update(dt); this.humans.boy.update(dt); this.humans.girl.update(dt);
    this.ball.update(dt);
    this.town.updateBus(dt);
    this.events.update(dt, { x: pm.x, z: pm.z }, this.day.night);
    // estela de clic
    if (this.clickMark && this.clickT > 0) { this.clickT -= dt; this.clickMark.scale.setScalar(1 + Math.sin(T * 10) * 0.12); if (this.clickT <= 0 || !pm.busy) this.clickMark.visible = false; }
    for (const p of this.puffs) { p.t += dt; p.m.position.x += p.vx * dt; p.m.position.z += p.vz * dt; p.m.position.y += dt * 1.2; p.m.material.opacity = Math.max(0, 0.8 - p.t * 1.6); p.m.scale.setScalar(1 + p.t * 2.5); }
    while (this.puffs.length && this.puffs[0].t > 0.55) { const p = this.puffs.shift(); this.scene.remove(p.m); p.m.geometry.dispose(); p.m.material.dispose(); }

    // ---- visibilidad de plantas y paredes ----
    const inside = insideHouse(pm.x, pm.z) && !this.driving && this.started;
    const px = this.driving ? this.car.x : pm.x, pz = this.driving ? this.car.z : pm.z;
    if (this.started) {
      if (this.viewFloor !== null) this.vf = this.viewFloor; else this.vf = (inside && pm.f === 0) ? 0 : 1;
    }
    this.house.setViewFloor(this.vf, !inside || this.viewFloor === 1 && false);
    this.house.roofGroup.visible = this.vf >= 1 && !inside; this.house.ceil0.visible = this.vf >= 1 && !inside && this.viewFloor !== 0;
    if (!this.driving) this.house.updateCutaway(this.camera.position, { x: px, z: pz, inside }, dt, 'cut');
    // entidades según planta visible
    const vis = (f) => f === 0 || this.vf >= 1;
    for (const h of [this.humans.olmo, this.humans.agarfa]) { if (this.driving && (h === this.player || (h === this.partner && this.partnerRides))) continue; h.setVisible(vis(h.mover.f) && !this._hiddenSet?.has(h)); }
    for (const k of Object.values(this.kids)) { k.h.setVisible(vis(k.mover.f) && k.mode !== 'away' && !(k.hidden && Math.hypot(k.mover.x - pm.x, k.mover.z - pm.z) > 3.2 && false)); if (k.hidden) k.h.label.visible = false; }
    for (const c of this.cats) c.setVisible(vis(c.mover.f));
    this.dog.setVisible(true);

    // ---- acciones disponibles ----
    this.curActions = (this.started && !this.paused && !this.act && !this.sleeping) ? this.computeActions() : [];
    this.ui.setActions(this.curActions.map((a) => ({ label: a.label, icon: a.icon })));
    this.tasks.updateMarkers(T);

    // progreso
    if (this.act) {
      this.act.t += dt; const fr = Math.min(1, this.act.t / this.act.dur);
      const v = new THREE.Vector3(pm.x, pm.y + player.height + 0.35, pm.z).project(this.camera);
      this.ui.progress(fr, '⏳'); this.ui.placeRing((v.x * 0.5 + 0.5) * innerWidth, (-v.y * 0.5 + 0.5) * innerHeight + 55);
      if (this._entStill) { this._entStill.mover.stop(); }
      if (fr >= 1) { const a = this.act; this._endTogether(); this.act = null; this._entStill = null; this.ui.progress(null); if (!a.keepSit) player.anim = 'idle'; a.onDone && a.onDone(); this.refreshPanel(); }
    }
    this.pendingRefresh = (this.pendingRefresh || 0) - dt; if (this.pendingRefresh <= 0) { this.pendingRefresh = 1.0; this.refreshPanel(); }

    // ---- cámara ----
    if (this.driving) this._driveCam(dt);
    else if (this.started) {
      const tx = pm.x, ty = pm.y + 1.0, tz = pm.z; const t = this.controls.target;
      const k = 1 - Math.pow(0.0004, dt);
      const dx = (tx - t.x) * k, dy = (ty - t.y) * k, dz = (tz - t.z) * k;
      t.x += dx; t.y += dy; t.z += dz; this.camera.position.x += dx; this.camera.position.y += dy; this.camera.position.z += dz;
    }
    if (!this.driving) this.controls.update();
    this.renderer.render(this.scene, this.camera);
    this.css.render(this.scene, this.camera);
  }

  _playerUpdate(dt) {
    const p = this.player, m = p.mover; const mv = this.input.move();
    const mag = Math.hypot(mv.x, mv.y);
    if (this.ball.active && mag > 0.1) { /* se puede caminar mientras */ }
    if (mag > 0.12) {
      if (this.act) { this.cancelAct(); }
      this.standUp(); m.stop();
      const f = new THREE.Vector3(); this.camera.getWorldDirection(f); f.y = 0; f.normalize();
      const r = new THREE.Vector3(-f.z, 0, f.x);
      const dx = f.x * mv.y + r.x * mv.x, dz = f.z * mv.y + r.z * mv.x;
      p.running = this.input.has('shift');
      m.drive(dx, dz, dt, p.running ? 1.7 : 1);
      this._stepT = (this._stepT || 0) - dt; if (this._stepT <= 0 && m.moving) { this._stepT = p.running ? 0.28 : 0.42; this.audio.step(); }
    } else if (m.busy) {
      m.update(dt, 1);
      this._stepT = (this._stepT || 0) - dt; if (this._stepT <= 0 && m.moving) { this._stepT = 0.42; this.audio.step(); }
    }
    if (!this.act && !m.moving && !m.busy && p.anim !== 'sit' && (p.anim === 'work' || p.anim === 'pet' || p.anim === 'crouch')) p.anim = 'idle';
  }

  _driveUpdate(dt) {
    const i = this.input; let th = 0, st = 0;
    if (i.has('w', 'arrowup')) th += 1; if (i.has('s', 'arrowdown')) th -= 1;
    if (i.has('d', 'arrowright')) st += 1; if (i.has('a', 'arrowleft')) st -= 1;
    th += i.joy.y; st += i.joy.x * 1.2; if (i.gas) th = 1; if (i.brake) th = -1;
    th = Math.max(-1, Math.min(1, th)); st = Math.max(-1, Math.min(1, st));
    this.car.update(dt, { throttle: th, steer: st });
    this.audio.engine(this.car.v);
    if (i.has(' ') && !this._hornT) { this.audio.honk(); this._hornT = 0.5; } this._hornT = Math.max(0, (this._hornT || 0) - dt);
  }
  _driveCam(dt) {
    const c = this.car, s = Math.sin(c.ry), co = Math.cos(c.ry);
    const want = new THREE.Vector3(c.x - s * 9.5, 4.8, c.z - co * 9.5);
    this.camera.position.lerp(want, 1 - Math.pow(0.002, dt));
    this.controls.target.set(c.x + s * 3, 1.0, c.z + co * 3);
    this.camera.lookAt(this.controls.target);
  }
}

function renderer_loop(g) {
  const loop = () => { g.renderer.setAnimationLoop(null); try { g.frame(); } catch (e) { console.error(e); } requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
}

window.game = new Game();
