import * as THREE from 'three';
import { Human } from '../characters/human.js';
import { CONFIG } from '../config.js';

// Pantalla "¿Quién eres?" con los personajes 3D girando lentamente
export function showSelect(root, last, onPick) {
  const s = document.createElement('div'); s.className = 'screen select-screen';
  s.innerHTML = '<h2 class="fred">¿Quién eres?</h2><div class="cards"></div><p>Podrás cambiar de personaje durante la partida</p>';
  root.appendChild(s);
  const cards = s.querySelector('.cards'); const items = [];
  for (const kind of ['olmo', 'agarfa']) {
    const color = kind === 'olmo' ? '#5AA9E6' : '#F28DB2';
    const el = document.createElement('button'); el.className = 'pcard' + (kind === last ? ' last' : ''); el.style.setProperty('--c', color);
    el.innerHTML = `<canvas width="300" height="360"></canvas><div class="pname fred">${CONFIG.names[kind]}</div>${kind === last ? '<div class="pbadge">Última vez</div>' : ''}`;
    cards.appendChild(el);
    const cv = el.querySelector('canvas');
    const r = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: true }); r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.setSize(300, 360, false);
    const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight(0xffffff, 0xbba58f, 1.5)); const dl = new THREE.DirectionalLight(0xffffff, 1.6); dl.position.set(2, 4, 3); sc.add(dl);
    const h = new Human(kind, CONFIG.names[kind], CONFIG.heights[kind] / CONFIG.size, CONFIG.colors[kind], kind === 'olmo' ? 0x5AA9E6 : 0xF28DB2);
    h.label.visible = false; h.ring.visible = false; sc.add(h.obj);
    // misma escala para que se note la diferencia de altura
    const cam = new THREE.PerspectiveCamera(30, 300 / 360, 0.1, 50); cam.position.set(0, 1.05, 5.8); cam.lookAt(0, 0.95, 0);
    items.push({ kind, el, r, sc, cam, h });
    el.onclick = () => { done(kind); };
  }
  let alive = true, t = 0, last_t = performance.now();
  const loop = (now) => {
    if (!alive) return; const dt = (now - last_t) / 1000; last_t = now; t += dt;
    for (const it of items) { it.h.obj.rotation.y = t * 0.6 + (it.kind === 'agarfa' ? 1 : 0); it.h.anim = 'idle'; it.h.update(dt); it.r.render(it.sc, it.cam); }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  function done(kind) {
    alive = false; items.forEach((it) => { it.r.dispose(); it.r.forceContextLoss && it.r.forceContextLoss(); });
    s.style.transition = 'opacity .5s'; s.style.opacity = 0; setTimeout(() => s.remove(), 500); onPick(kind);
  }
}
