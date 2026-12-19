import { CONFIG } from '../config.js';
import { ITEMS } from '../systems/tasks.js';
import { EVENT_OPTIONS } from '../systems/events.js';
import { ROOMS } from '../world/layout.js';

const hex = (n) => '#' + n.toString(16).padStart(6, '0');

const FACES = {
  olmo: `<svg viewBox="0 0 60 60"><circle cx="30" cy="34" r="18" fill="#D9A47E"/><g fill="#2B1A12"><circle cx="16" cy="22" r="8"/><circle cx="26" cy="14" r="9"/><circle cx="38" cy="14" r="9"/><circle cx="46" cy="23" r="8"/><circle cx="30" cy="20" r="8"/><circle cx="20" cy="29" r="5"/><circle cx="41" cy="29" r="5"/></g><rect x="19" y="29" width="9" height="2.6" rx="1.3" fill="#1b0f0a"/><rect x="32" y="29" width="9" height="2.6" rx="1.3" fill="#1b0f0a"/><circle cx="23.5" cy="35" r="2" fill="#4A2E1C"/><circle cx="36.5" cy="35" r="2" fill="#4A2E1C"/><path d="M25 43q5 4 10 0" stroke="#8a4b3b" stroke-width="2" fill="none" stroke-linecap="round"/></svg>`,
  agarfa: `<svg viewBox="0 0 60 60"><path d="M10 60V28Q10 6 30 6Q50 6 50 28V60Z" fill="#2E1D15"/><ellipse cx="30" cy="33" rx="15" ry="17" fill="#C99272"/><path d="M30 8Q16 10 15 30Q22 20 30 16Q38 20 45 30Q44 10 30 8Z" fill="#2E1D15"/><circle cx="24" cy="34" r="2" fill="#4A2E1C"/><circle cx="36" cy="34" r="2" fill="#4A2E1C"/><path d="M26 43q4 3.5 8 0" stroke="#8a4b3b" stroke-width="2" fill="none" stroke-linecap="round"/><circle cx="20" cy="39" r="3" fill="#e99a8a" opacity=".5"/><circle cx="40" cy="39" r="3" fill="#e99a8a" opacity=".5"/></svg>`,
};

export class UI {
  constructor(root, game) {
    this.g = game; this.root = root; this.timers = {};
    const hud = this.hud = document.createElement('div'); hud.className = 'hud';
    hud.innerHTML = `
      <div class="clock panel"><span class="ico">☀️</span><span class="day fred">Día 1</span><span class="time">07:00</span></div>
      <button class="inv panel" title="Toca para soltar"><span class="ic"></span><span class="nm"></span><span class="dest"></span></button>
      <div class="topbtns">
        <button class="ibtn" data-b="tasks" title="Tareas">📋<span class="badge">0</span></button>
        <button class="ibtn" data-b="decor" title="Decorar">🖌️</button>
        <button class="ibtn" data-b="floor" title="Cambiar planta">🏠</button>
        <button class="ibtn" data-b="camera" title="Cámara (V)">📷<small>V</small></button>
        <button class="ibtn" data-b="center" title="Centrar cámara (C)">🎯</button>
        <button class="ibtn" data-b="mute" title="Sonido">🔊</button>
        <button class="ibtn" data-b="settings" title="Ajustes">⚙️</button>
      </div>
      <div class="side panel" data-p="tasks"><h3 class="fred">📋 Tareas de hoy</h3><div class="tlist"></div></div>
      <div class="side panel" data-p="settings"><h3 class="fred">⚙️ Ajustes</h3>
        <div class="set-row"><span>Evento especial</span><select id="evsel"></select></div>
        <div class="set-row"><span>Sensibilidad al mirar</span><input type="range" id="sens" min="0.3" max="2.5" step="0.1" value="1" style="width:120px"></div>
        <div class="set-row"><span>Mostrar FPS</span><input type="checkbox" id="fpsck"></div>
        <div class="set-row"><span>Música de fondo</span><input type="checkbox" id="musck"></div>
        <div class="set-row"><span>Calidad gráfica</span><select id="qsel"><option value="auto">Auto</option><option value="low">Ligera</option><option value="high">Alta</option></select></div>
        <div class="set-row"><span>Música y sonidos</span><button class="btn ghost" id="mutebtn">Silenciar</button></div>
        <div class="set-row"><span>Hora del día</span><select id="hsel"><option value="">—</option><option value="7">Mañana</option><option value="13">Mediodía</option><option value="19">Atardecer</option><option value="22">Noche</option></select></div>
        <div class="set-row"><span>Partida</span><button class="btn ghost" id="resetbtn">Empezar de cero</button></div>
        <p class="help-touch">Mover: joystick o toca el suelo · Girar la cámara: arrastra con el dedo · Zoom: pellizca · Cambiar de personaje: botón de las caras</p>
        <p class="help-keys" style="font-size:12px;opacity:.6;margin:8px 0 0">Mover: WASD / flechas o toca el suelo · E: acción · TAB: cambiar de personaje · Rueda: zoom · Arrastra: girar cámara</p>
      </div>
      <div class="decor panel"><h3 class="fred">🖌️ Decorar <small id="dname">Toca una habitación</small></h3>
        <div id="dbody" style="display:none"><label>Paredes</label><div class="swatches" id="wsw"></div><label>Moqueta</label><div class="swatches" id="csw"></div></div>
        <div style="display:flex;gap:8px;margin-top:6px"><button class="btn ghost" id="drestore">Restaurar colores originales</button><button class="btn coral" id="dclose">Listo</button></div>
      </div>
      <button class="switch panel" data-b="switch" title="Cambiar personaje (TAB)"><div class="face" data-k="olmo">${FACES.olmo}</div><div class="face" data-k="agarfa">${FACES.agarfa}</div><span class="tab">TAB</span></button>
      <div class="actionwrap"><button class="actionbtn second" id="act2"></button><button class="actionbtn" id="act1"></button></div>
      <div class="ring"><svg viewBox="0 0 74 74" width="74" height="74"><circle cx="37" cy="37" r="30" fill="#fffd" stroke="#0001" stroke-width="7"/><circle id="ringc" cx="37" cy="37" r="30" fill="none" stroke="#FF7A6B" stroke-width="7" stroke-linecap="round" stroke-dasharray="188.5" stroke-dashoffset="188.5"/></svg><div class="lbl"></div></div>
      <div class="toast panel"></div><div class="stepbanner"></div><div class="dirarrow">➤<span></span></div><div class="fps"></div><div class="banner"></div><div class="cross"></div><div class="gedge">➤</div><div class="guidemsg panel"></div>
      <div class="joy"><div class="knob"></div></div>
      <div class="carbtns"><button class="cbtn stop" data-c="brake">Frenar</button><button class="cbtn go" data-c="gas">Acelerar</button></div>
      <div class="ballhud"><button class="btn coral" id="ballx">Salir del juego</button></div>
    `;
    root.appendChild(hud);
    this.q = (s) => hud.querySelector(s);
    this.clockEl = this.q('.clock'); this.toastEl = this.q('.toast');
    const evsel = this.q('#evsel');
    evsel.innerHTML = EVENT_OPTIONS.map(([v, t]) => `<option value="${v}">${t}</option>`).join('');
    evsel.onchange = () => game.setEvent(evsel.value);
    this.q('#sens').value = localStorage.getItem('nc_sens') || '1'; this.q('#sens').oninput = (e) => { try { localStorage.setItem('nc_sens', e.target.value); } catch (x) { /* */ } game.sens = +e.target.value; };
    this.q('#fpsck').onchange = (e) => { game.showFps = e.target.checked; this.q('.fps').style.display = e.target.checked ? 'block' : 'none'; };
    this.q('#musck').checked = game.audio.music; this.q('#musck').onchange = (e) => { game.audio.init(); game.audio.setMusic(e.target.checked); };
    this.q('#qsel').onchange = (e) => game.setQuality(e.target.value);
    this.q('#hsel').onchange = (e) => { if (e.target.value) { game.day.setHour(+e.target.value); e.target.value = ''; } };
    this.q('#mutebtn').onclick = () => { game.toggleMute(); };
    this.q('#resetbtn').onclick = () => { if (confirm('¿Empezar la partida de cero? Se borrarán tareas, colores y Lego.')) game.resetAll(); };
    hud.querySelectorAll('[data-b]').forEach((b) => b.addEventListener('click', () => { game.audio.init(); game.audio.click(); game.onButton(b.dataset.b); }));
    this.q('#act1').addEventListener('click', () => game.doAction(0));
    this.q('#act2').addEventListener('click', () => game.doAction(1));
    this.q('#dclose').onclick = () => game.setDecorate(false);
    this.q('#drestore').onclick = () => game.restoreColors();
    this.q('#ballx').onclick = () => this._ballCb && this._ballCb();
    // paletas
    const mk = (id, fn) => { const c = this.q(id); CONFIG.palette.forEach((col) => { const s = document.createElement('div'); s.className = 'sw'; s.style.background = hex(col); s.onclick = () => fn(col); c.appendChild(s); }); };
    mk('#wsw', (c) => game.paintRoom('wall', c)); mk('#csw', (c) => game.paintRoom('carpet', c));
    // confetti
    this.cv = document.createElement('canvas'); this.cv.className = 'confetti'; root.appendChild(this.cv); this.parts = [];
    this.setActive('olmo');
  }

  setMute(m) { this.q('[data-b=mute]').textContent = m ? '🔇' : '🔊'; this.q('#mutebtn').textContent = m ? 'Activar sonido' : 'Silenciar'; }
  setActive(kind) { this.hud.querySelectorAll('.switch .face').forEach((f) => f.classList.toggle('act', f.dataset.k === kind)); }
  setEventSel(v) { this.q('#evsel').value = v; }

  fps(t) { this.q('.fps').textContent = t; }
  stepBanner(text) { const b = this.q('.stepbanner'); if (text === this._sb) return; this._sb = text; if (!text) { b.classList.remove('show'); return; } b.textContent = text; b.classList.add('show'); }
  dirArrow(show, rot, dist) { const a = this.q('.dirarrow'); a.classList.toggle('show', show); if (show) { a.style.setProperty('--r', rot + 'rad'); a.querySelector('span').textContent = dist; } }
  toast(msg, ms = 2000) {
    const t = this.toastEl; t.textContent = msg; t.classList.add('show'); clearTimeout(this.timers.toast);
    this.timers.toast = setTimeout(() => t.classList.remove('show'), ms);
  }
  setClock(day, time, night) {
    this.clockEl.querySelector('.ico').textContent = night ? '🌙' : '☀️';
    this.clockEl.querySelector('.day').textContent = `Día ${day}`; this.clockEl.querySelector('.time').textContent = time;
  }
  setHolding(id, dest) {
    const inv = this.q('.inv');
    if (!id) { inv.classList.remove('show'); return; }
    inv.classList.add('show'); inv.querySelector('.ic').textContent = ITEMS[id][1]; inv.querySelector('.nm').textContent = ITEMS[id][0];
    inv.querySelector('.dest').textContent = dest ? 'Destino: ' + dest : '';
  }
  setDest(dest) { const d = this.q('.inv .dest'); if (d) d.textContent = dest ? 'Destino: ' + dest : ''; }
  guideMsg(t) { const m = this.q('.guidemsg'); m.textContent = t; m.classList.add('show'); clearTimeout(this.timers.gm); this.timers.gm = setTimeout(() => m.classList.remove('show'), 3000); }
  banner(t) { const b = this.q('.banner'); b.textContent = t; b.classList.add('show'); clearTimeout(this.timers.bn); this.timers.bn = setTimeout(() => b.classList.remove('show'), 2600); }
  crosshair(on) { this.q('.cross').classList.toggle('show', on); }
  edgeArrow(show, x, y, rot, label) { const e = this.q('.gedge'); e.classList.toggle('show', show); if (show) { e.style.left = x + 'px'; e.style.top = y + 'px'; e.style.transform = 'translate(-50%,-50%) rotate(' + rot + 'rad)'; } }
  setActions(list) {
    const a1 = this.q('#act1'), a2 = this.q('#act2');
    const fill = (b, a, key) => { if (!a) { b.classList.remove('show'); return; } b.classList.add('show'); b.innerHTML = `${a.icon || ''} ${a.label}${key ? ' <span class="key">E</span>' : ''}`; };
    fill(a1, list[0], true); fill(a2, list[1], false);
  }
  progress(frac, icon) {
    const r = this.q('.ring');
    if (frac == null) { r.classList.remove('show'); return; }
    r.classList.add('show'); this.q('#ringc').style.strokeDashoffset = String(188.5 * (1 - frac)); r.querySelector('.lbl').textContent = icon || '';
  }
  placeRing(x, y) { const r = this.q('.ring'); r.style.left = x + 'px'; r.style.top = y + 'px'; }
  badge(n) { this.q('[data-b=tasks] .badge').textContent = n; this.q('[data-b=tasks] .badge').style.display = n ? 'grid' : 'none'; }
  togglePanel(name, on) {
    this.hud.querySelectorAll('.side').forEach((p) => p.classList.toggle('show', p.dataset.p === name && (on ?? !p.classList.contains('show'))));
    this.q('[data-b=tasks]').classList.toggle('on', this.q('[data-p=tasks]').classList.contains('show'));
    this.q('[data-b=settings]').classList.toggle('on', this.q('[data-p=settings]').classList.contains('show'));
  }
  renderTasks(tasks) {
    this.badge(tasks.filter((t) => !t.done).length);
    if (!this.q('[data-p=tasks]').classList.contains('show')) return;
    const el = this.q('.tlist'); el.innerHTML = ''; const act = this.g.tasks.active;
    const ordered = tasks.slice().sort((a, b) => (b === act) - (a === act));
    for (const t of ordered) {
      const n = t.steps.length, i = Math.min(t.i, n), pct = t.done ? 100 : Math.round((i / n) * 100);
      const d = document.createElement('div'); d.className = 'trow' + (t.done ? ' done' : '') + (t === act ? ' act' : '');
      d.innerHTML = '<div class="ti">' + t.def.icon + '</div><div class="tn2">' + t.title + '</div><div class="prog" style="--p:' + pct + '"><span>' + (t.done ? '✓' : i + '/' + n) + '</span></div><button class="rst" title="Reiniciar tarea">↺</button>';
      d.onclick = (e) => { if (e.target.closest('.rst')) { this.g.tasks.resetTask(t); } else { this.g.tasks.setActive(t); this.g.audio.click(); } this.renderTasks(this.g.tasks.list); };
      el.appendChild(d);
    }
  }
  showDecor(on, roomId) {
    const p = this.q('.decor'); p.classList.toggle('show', on);
    this.q('[data-b=decor]').classList.toggle('on', on);
    this.q('#dname').textContent = roomId ? ROOMS[roomId].name : 'Toca una habitación';
    this.q('#dbody').style.display = roomId ? 'block' : 'none';
  }
  showJoy(on) { this.q('.joy').classList.toggle('show', on); }
  showCar(on) { this.q('.carbtns').classList.toggle('show', on); this.hud.classList.toggle('driving', on); }
  showBallHud(on, cb) { this.q('.ballhud').classList.toggle('show', on); this._ballCb = cb; }
  setFloorBtn(label) { this.q('[data-b=floor]').innerHTML = label; }

  // ---------- pantallas ----------
  showTitle(onStart) {
    const s = document.createElement('div'); s.className = 'screen title-screen';
    s.innerHTML = `<h1 class="fred">Nuestra Casa</h1><p>Olmo, Agarfa, diez gatos y un perro llamado Fingis 🐾</p><button class="btn coral big">Entrar en casa</button>`;
    this.root.appendChild(s);
    s.querySelector('button').onclick = () => {
      // pantalla completa en Android (en iPhone se consigue añadiendo a la pantalla de inicio)
      if (matchMedia('(pointer:coarse)').matches) document.documentElement.requestFullscreen?.({ navigationUI: 'hide' })?.catch(() => {});
      s.style.transition = 'opacity .6s'; s.style.opacity = 0; setTimeout(() => s.remove(), 600); onStart(); };
  }
  showSleep(lines, day, mid, end) {
    const s = document.createElement('div'); s.className = 'screen sleep-screen';
    const shown = lines.slice(0, 3); const items = shown.length ? shown.map((l) => '<li>✔ ' + l + '</li>').join('') + (lines.length > 3 ? '<li>…y ' + (lines.length - 3) + ' cosas más 💛</li>' : '') : '<li>Un día tranquilo, juntos 💛</li>';
    s.innerHTML = `<div><div class="moon">🌙</div><h2 class="fred">Buenas noches</h2><p style="font-weight:800;opacity:.8">Día ${day}</p><ul>${items}</ul><p style="opacity:.6">Dulces sueños… 💤</p></div>`;
    this.root.appendChild(s);
    requestAnimationFrame(() => s.classList.add('show'));
    setTimeout(() => { mid(); }, 900 + 1500);
    setTimeout(() => { s.classList.remove('show'); setTimeout(() => { s.remove(); end && end(); }, 1000); }, 5200 + Math.min(lines.length, 8) * 250);
  }

  // ---------- confeti ----------
  confetti() {
    const cv = this.cv; cv.width = innerWidth; cv.height = innerHeight;
    const cols = ['#FF7A6B', '#5AA9E6', '#6BCB77', '#F5CD2F', '#F28DB2', '#A77BE0'];
    for (let i = 0; i < 8; i++) this.parts.push({ x: innerWidth / 2 + (Math.random() - 0.5) * 120, y: innerHeight * 0.35, vx: (Math.random() - 0.5) * 520, vy: -Math.random() * 520 - 100, r: Math.random() * 6.28, vr: (Math.random() - 0.5) * 12, c: cols[i % 6], w: 6 + Math.random() * 6, t: 1.0 });
    if (!this._cf) { this._cf = true; this._last = performance.now(); requestAnimationFrame((t) => this._cfLoop(t)); }
  }
  _cfLoop(now) {
    const dt = Math.min(0.05, (now - this._last) / 1000); this._last = now;
    const c = this.cv.getContext('2d'); c.clearRect(0, 0, this.cv.width, this.cv.height);
    for (const p of this.parts) { p.t -= dt; p.vy += 900 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt; c.save(); c.translate(p.x, p.y); c.rotate(p.r); c.globalAlpha = Math.max(0, Math.min(1, p.t)); c.fillStyle = p.c; c.fillRect(-p.w / 2, -p.w / 4, p.w, p.w / 2); c.restore(); }
    this.parts = this.parts.filter((p) => p.t > 0);
    if (this.parts.length) requestAnimationFrame((t) => this._cfLoop(t)); else { this._cf = false; c.clearRect(0, 0, this.cv.width, this.cv.height); }
  }
}
