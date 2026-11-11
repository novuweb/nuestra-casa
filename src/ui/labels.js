import { CSS2DObject } from 'three/examples/jsm/renderers/CSS2DRenderer.js';

// Etiqueta flotante con el nombre (pastilla semitransparente)
export function makeLabel(text, dot) {
  const el = document.createElement('div');
  el.className = 'name-label';
  if (dot) { const d = document.createElement('span'); d.className = 'dot'; d.style.background = dot; el.appendChild(d); }
  const s = document.createElement('span'); s.textContent = text; el.appendChild(s);
  const obj = new CSS2DObject(el);
  obj.center.set(0.5, 1);
  return obj;
}
