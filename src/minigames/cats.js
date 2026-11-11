import { CONFIG } from '../config.js';

// Minijuego 2D: caña de plumas. 3-4 gatos saltan para atraparla.
export function playCats(root, onDone, audio) {
  const el = document.createElement('div'); el.className = 'mg-overlay mg-cats';
  el.innerHTML = `<canvas></canvas><div class="mg-top"><div class="mg-chip">🪶 Mueve la caña con el dedo o el ratón</div><div class="mg-chip mg-score">❤️ 0 / 8</div><button class="btn ghost" data-x>Salir</button></div>`;
  root.appendChild(el);
  const cv = el.querySelector('canvas'), ctx = cv.getContext('2d'), score = el.querySelector('.mg-score');
  const resize = () => { cv.width = innerWidth; cv.height = innerHeight; }; resize();
  const names = CONFIG.cats.map((c) => c.name).sort(() => Math.random() - 0.5).slice(0, 4);
  const cats = names.map((n, i) => ({ n, x: cv.width * (0.2 + i * 0.2), y: cv.height * 0.7, vx: 0, vy: 0, jump: 0, cd: Math.random() * 2, e: ['🐱', '🐈', '😺', '🐈‍⬛'][i] }));
  const hearts = []; let px = cv.width / 2, py = cv.height / 2, catches = 0, running = true, last = performance.now();
  const mv = (e) => { const t = e.touches ? e.touches[0] : e; px = t.clientX; py = t.clientY; };
  cv.addEventListener('pointermove', mv); cv.addEventListener('pointerdown', mv); cv.addEventListener('touchmove', mv, { passive: true });
  el.querySelector('[data-x]').onclick = () => { running = false; el.remove(); onDone(false); };
  const loop = (now) => {
    if (!running) return; const dt = Math.min(0.05, (now - last) / 1000); last = now;
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.font = '22px Nunito'; ctx.textAlign = 'center';
    for (const c of cats) {
      const dx = px - c.x, dy = py - c.y, d = Math.hypot(dx, dy);
      c.cd -= dt;
      if (c.jump <= 0) {
        c.vx += (dx / (d + 1)) * 380 * dt * (d > 70 ? 1 : 0.2); c.vy += (dy / (d + 1)) * 380 * dt * (d > 70 ? 1 : 0.2);
        c.vx *= 0.93; c.vy *= 0.93;
        if (d < 130 && c.cd <= 0) { c.jump = 0.55; c.cd = 1 + Math.random() * 1.2; c.jx = dx; c.jy = dy; }
      } else {
        c.jump -= dt; c.vx = c.jx * 2.2 * dt * 60 / 8; c.vy = c.jy * 2.2 * dt * 60 / 8;
        if (c.jump < 0.3 && Math.hypot(px - c.x, py - c.y) < 60 && !c.got) {
          c.got = true; catches++; score.textContent = `❤️ ${catches} / 8`; audio && audio.meow(0.8); audio && audio.pop();
          for (let i = 0; i < 5; i++) hearts.push({ x: c.x + (Math.random() - 0.5) * 40, y: c.y - 30, vy: -40 - Math.random() * 40, t: 1.2 });
          if (catches >= 8) { running = false; setTimeout(() => { el.remove(); onDone(true); }, 600); }
        }
        if (c.jump <= 0) c.got = false;
      }
      c.x = Math.max(30, Math.min(cv.width - 30, c.x + c.vx * dt * 3)); c.y = Math.max(60, Math.min(cv.height - 40, c.y + c.vy * dt * 3));
      const lift = c.jump > 0 ? Math.sin((1 - c.jump / 0.55) * Math.PI) * 38 : 0;
      ctx.font = `${44 + lift * 0.4}px serif`; ctx.fillText(c.e, c.x, c.y - lift);
      ctx.font = '700 13px Nunito'; ctx.fillStyle = 'rgba(0,0,0,0.5)'; const w = ctx.measureText(c.n).width + 14; ctx.beginPath(); ctx.roundRect(c.x - w / 2, c.y + 10, w, 20, 10); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.fillText(c.n, c.x, c.y + 25);
    }
    ctx.font = '48px serif'; ctx.save(); ctx.translate(px, py); ctx.rotate(Math.sin(now * 0.008) * 0.3); ctx.fillText('🪶', 0, 0); ctx.restore();
    for (const h of hearts) { h.t -= dt; h.y += h.vy * dt; ctx.globalAlpha = Math.max(0, h.t); ctx.font = '26px serif'; ctx.fillText('❤️', h.x, h.y); ctx.globalAlpha = 1; }
    while (hearts.length && hearts[0].t <= 0) hearts.shift();
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
