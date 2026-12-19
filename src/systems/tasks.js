import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { ROOMS, ROOM_LIST } from '../world/layout.js';
import { pick, shuffle, rand, LMat } from '../world/builder.js';

export const ITEMS = {
  pienso: ['Pienso', '🥣'], bolsa: ['Bolsa', '🛍️'], toalla: ['Toalla', '🧖'], ingredientes: ['Ingredientes', '🥕'], desayuno: ['Desayuno', '🍳'],
  platos: ['Platos', '🍽️'], ropa: ['Ropa sucia', '🧺'], ropaLimpia: ['Ropa limpia', '👕'], aspiradora: ['Aspiradora', '🧹'], rastrillo: ['Rastrillo', '🍂'],
  cortacesped: ['Cortacésped', '🚜'], regadera: ['Regadera', '🚿'], manguera: ['Manguera', '🚰'], escalera: ['Escalera', '🪜'], bombilla: ['Bombilla', '💡'],
  llave: ['Llave inglesa', '🔧'], cepillo: ['Cepillo', '🪮'], premios: ['Premios', '🐟'], agua: ['Agua', '💧'], correa: ['Correa', '🦮'],
  tirita: ['Tirita', '🩹'], basura: ['Bolsa de basura', '🗑️'], compra: ['Compra', '🛒'], taburete: ['Taburete', '🪑'],
};
const ITEM_COLORS = { pienso: 0xC9A06A, bolsa: 0x6BCB77, toalla: 0x5AA9E6, ingredientes: 0xE8873A, desayuno: 0xF5CD2F, platos: 0xffffff, ropa: 0xA77BE0, ropaLimpia: 0xF28DB2, aspiradora: 0xD01012, rastrillo: 0x8a5a2b, cortacesped: 0xD9422b, regadera: 0x3f9e4a, manguera: 0x2da44e, escalera: 0xC9A06A, bombilla: 0xFFE9B0, llave: 0x999999, cepillo: 0xF28DB2, premios: 0x5AA9E6, agua: 0x7fd0ff, correa: 0xD93A3A, tirita: 0xF3C9A0, basura: 0x444444, compra: 0xC9A06A, taburete: 0xB5835A };
export function itemMesh(id) {
  const g = new THREE.Group();
  const add = (geo, color, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) => { const m = new THREE.Mesh(geo, new LMat({ color })); m.position.set(x, y, z); m.scale.set(sx, sy, sz); g.add(m); return m; };
  const B = new THREE.BoxGeometry(1, 1, 1), S = new THREE.SphereGeometry(1, 8, 6), C = new THREE.CylinderGeometry(1, 1, 1, 10);
  switch (id) {
    case 'toalla': add(B, 0xffffff, 0, 0, 0, 0.3, 0.09, 0.22); add(B, 0xA9D2F5, 0, 0.05, 0, 0.3, 0.015, 0.06); break;
    case 'pienso': add(B, 0xA0703C, 0, 0.02, 0, 0.22, 0.3, 0.13); add(B, 0x6e4a24, 0, 0.19, 0, 0.22, 0.05, 0.13); add(S, 0xE8D3B0, 0, 0.02, 0.07, 0.05, 0.05, 0.01); for (const x of [-0.045, 0.045]) add(S, 0xE8D3B0, x, 0.07, 0.07, 0.02, 0.02, 0.01); break;
    case 'desayuno': case 'platos': add(C, 0xffffff, 0, 0, 0, 0.15, 0.02, 0.15); add(S, 0xF5CD2F, 0, 0.03, 0, 0.07, 0.03, 0.07); add(S, 0xD9422b, 0.07, 0.03, 0.03, 0.04, 0.02, 0.04); break;
    case 'bolsa': add(S, 0x6BCB77, 0, 0, 0, 0.13, 0.15, 0.13); add(C, 0x3f9e4a, 0, 0.16, 0, 0.03, 0.04, 0.03); break;
    case 'basura': add(S, 0x333333, 0, 0, 0, 0.14, 0.16, 0.14); add(C, 0x111111, 0, 0.17, 0, 0.03, 0.04, 0.03); break;
    case 'ingredientes': add(S, 0xE8873A, 0, 0, 0, 0.09, 0.09, 0.09); add(S, 0x6BCB77, 0.1, 0, 0, 0.07, 0.07, 0.07); break;
    case 'cepillo': add(B, 0xF28DB2, 0, 0, 0, 0.14, 0.03, 0.08); add(B, 0x8b5a2b, 0, 0, 0.1, 0.03, 0.03, 0.14); break;
    case 'regadera': add(C, 0x3f9e4a, 0, 0, 0, 0.1, 0.12, 0.1); add(C, 0x3f9e4a, 0.1, 0.07, 0, 0.015, 0.1, 0.015).rotation.z = -0.8; break;
    case 'tirita': add(B, 0xF3C9A0, 0, 0, 0, 0.16, 0.02, 0.05); break;
    case 'premios': add(B, 0x5AA9E6, 0, 0, 0, 0.14, 0.18, 0.08); add(S, 0xF5CD2F, 0, 0.02, 0.05, 0.03, 0.03, 0.01); break;
    case 'compra': add(B, 0xC9A06A, 0, 0, 0, 0.24, 0.2, 0.18); add(S, 0x6BCB77, 0, 0.14, 0, 0.07, 0.07, 0.07); break;
    default: add(B, ITEM_COLORS[id] || 0xcccccc, 0, 0, 0, 0.22, 0.18, 0.2);
  }
  return g;
}

const SUMMARY = {
  desayuno: 'preparado el desayuno de los niños', gatos_comida: 'dado de comer a los 10 gatos', fingis_comida: 'dado de comer a Fingis',
  cena: 'puesto la cena', banar_ninos: 'bañado a los niños', acostar_ninos: 'acostado a los niños', despertar: 'despertado y vestido a los peques',
  autobus: 'despedido a los niños en el autobús', deberes: 'ayudado con los deberes', cuento: 'leído un cuento antes de dormir', dientes: 'cepillado unos dientes pequeñitos',
  tirita: 'curado una rodilla raspada', consolar: 'consolado una lagrimita', pelea: 'hecho las paces entre hermanos', escondite: 'jugado al escondite', ordenar_hab: 'ordenado las habitaciones',
  arenero: 'limpiado el arenero', cepillar: 'cepillado a un gato', unas: 'cortado las uñas a un gato valiente', premios: 'repartido premios', rescatar: 'rescatado a un gato del árbol',
  bajar: 'bajado a un gato de la encimera', encontrar: 'encontrado a un gato escondido', juguetes_gato: 'recogido los juguetes de los gatos', jugar_gatos: 'jugado con los gatos',
  agua: 'rellenado el agua de Fingis', banar_perro: 'bañado a Fingis', pelota: 'jugado a la pelota con Fingis', pasear: 'paseado a Fingis', cama: 'hecho la cama',
  lavadora: 'puesto, tendido y doblado la colada', platos: 'fregado los platos', basura: 'sacado la basura', compra: 'guardado la compra', aspirar: 'aspirado la moqueta',
  pelos: 'quitado los pelos del sofá', bombilla: 'cambiado una bombilla', grifo: 'arreglado un grifo', estante: 'bajado una caja del estante alto', cacas: 'recogido las cacas del jardín',
  cesped: 'cortado el césped', regar: 'regado las flores', hojas: 'recogido las hojas', lego_build: 'construido un edificio Lego', lego_repair: 'reparado una construcción Lego',
  lego_sort: 'ordenado las piezas Lego por colores', lego_kid: 'construido con uno de los niños', desayuno_juntos: 'desayunado juntos', peli: 'visto una peli abrazados', cena_romantica: 'tenido una cena romántica a la luz de las velas',
  b_tarta: 'horneado una tarta enorme', b_regalo: 'envuelto un regalo con cariño', b_velas: 'soplado las velas todos juntos', x_arbol: 'decorado el árbol de Navidad', x_muneco: 'hecho un muñeco de nieve', x_regalos: 'abierto los regalos',
  h_calabazas: 'tallado calabazas', h_decorar: 'decorado la casa de miedo', h_caramelos: 'repartido caramelos en la puerta',
};

const center = (r) => ({ x: (ROOMS[r].x0 + ROOMS[r].x1) / 2, z: (ROOMS[r].z0 + ROOMS[r].z1) / 2, f: ROOMS[r].f });

export class TaskSystem {
  constructor(g) {
    this.g = g; this.list = []; this.completed = []; this.markers = new Map();
    Object.assign(g.house.spots, {
      'salon.arbol': { x: -3.3, z: -3.7, f: 0, y: 0 }, 'jardin.muneco': { x: -6, z: 18.2, f: 0, y: 0 }, 'porche.calabazas': { x: 0.5, z: -8.0, f: 0, y: 0 },
      'cocina.taburete': { x: -4.6, z: 1.9, f: 0, y: 0 },
    });
    this.bank = this._bank();
    this.flash = null;
  }

  // ===== banco de tareas =====
  _bank() {
    const g = this.g, N = CONFIG.names;
    const cat = (n) => g.cats.find((c) => c.name === n);
    const kid = (id) => g.kids[id];
    const kn = (id) => N[id];
    const rk = () => pick(['boy', 'girl']);
    const rc = () => pick(CONFIG.cats).name;
    const bedOf = (id) => (id === 'boy' ? 'hijo.cama' : 'hija.cama');
    const S = (label, at, o = {}) => ({ label, at, dur: 2, ...o });
    const ladderAlt = (p) => ({ at: 'garaje.escalera', label: 'Coger la escalera (Agarfa no llega)', when: () => g.player.kind === 'agarfa' && !p.ladder, dur: 2, fx: () => { p.ladder = true; g.toast('Escalera lista junto al sitio 🪜'); } });
    const stoolAlt = (p) => ({ at: 'cocina.taburete', label: 'Coger un taburete (Agarfa no llega)', when: () => g.player.kind === 'agarfa' && !p.ladder, dur: 2, fx: () => { p.ladder = true; g.toast('Taburete listo 🪑'); } });
    const T = [];
    const add = (o) => T.push(o);

    // ---------- diarias ----------
    add({ id: 'desayuno', icon: '🥞', room: 'Cocina', daily: true, title: () => 'Preparar el desayuno de los niños', steps: () => [
      S('Sacar los ingredientes', 'cocina.nevera', { give: 'ingredientes' }),
      S('Cocinar el desayuno', 'cocina.fogones', { need: 'ingredientes', dur: 4, give: 'desayuno', anim: 'work' }),
      S('Dejar el desayuno en la mesa', 'cocina.mesa', { need: 'desayuno', use: true }),
      S('Llamar a los niños a desayunar', 'cocina.mesa', { dur: 1.5 })] });
    add({ id: 'gatos_comida', icon: '🐱', room: 'Habitación de los gatos', daily: true, title: () => 'Dar de comer a los gatos', steps: () => [
      S('Coger el pienso', 'cocina.armario', { give: 'pienso' }),
      S('Rellenar los cuencos', 'gatos.cuencos', { need: 'pienso', use: true, dur: 3, anim: 'crouch', fx: () => g.fillBowls() })] });
    add({ id: 'fingis_comida', icon: '🐶', room: 'Jardín', daily: true, title: () => `Dar de comer a ${N.dog}`, steps: () => [
      S('Coger el pienso', 'cocina.armario', { give: 'pienso' }),
      S(`Dar de comer a ${N.dog}`, 'jardin.caseta', { need: 'pienso', use: true, dur: 3, anim: 'crouch' })] });
    add({ id: 'cena', icon: '🍽️', room: 'Cocina', daily: true, title: () => 'Poner la cena', steps: () => [
      S('Coger los platos', 'cocina.armario', { give: 'platos' }),
      S('Poner la mesa', 'cocina.mesa', { need: 'platos', use: true, dur: 3 }),
      S('Preparar y servir la cena', 'cocina.fogones', { dur: 4, anim: 'work' })] });
    add({ id: 'banar_ninos', icon: '🛁', room: 'Baño completo', daily: true, title: () => 'Bañar a los niños', steps: () => [
      S('Coger la toalla', 'bano2.toalla', { give: 'toalla' }),
      S(`Bañar a ${kn('boy')}`, 'bano2.banera', { kid: 'boy', need: 'toalla', dur: 4, anim: 'crouch', release: true }),
      S(`Bañar a ${kn('girl')}`, 'bano2.banera', { kid: 'girl', need: 'toalla', use: true, dur: 4, anim: 'crouch', release: true })] });
    add({ id: 'acostar_ninos', icon: '🛏️', room: 'Habitaciones de los niños', daily: true, title: () => 'Acostar a los niños', steps: () => [
      S(`Acostar a ${kn('boy')} (habitación azul)`, 'hijo.cama', { kid: 'boy', dur: 3, fx: () => kid('boy').tuck() }),
      S(`Acostar a ${kn('girl')} (habitación rosa)`, 'hija.cama', { kid: 'girl', dur: 3, fx: () => kid('girl').tuck() })] });

    // ---------- niños ----------
    add({ id: 'despertar', icon: '⏰', room: 'Habitaciones de los niños', title: () => 'Despertarlos y vestirlos', steps: () => [
      S(`Despertar a ${kn('boy')}`, 'hijo.cama', { fx: () => kid('boy').wake() }), S(`Despertar a ${kn('girl')}`, 'hija.cama', { fx: () => kid('girl').wake() }),
      S('Vestirlos', 'pasillo.ropero', { dur: 3 })] });
    add({ id: 'autobus', icon: '🚌', room: 'Puerta de casa', title: () => 'Despedirlos en el autobús escolar', steps: () => [
      S(`Llevar a ${kn('boy')} a la parada`, 'puerta.bus', { kid: 'boy', dur: 2, fx: () => kid('boy').waitBus() }),
      S(`Llevar a ${kn('girl')} a la parada`, 'puerta.bus', { kid: 'girl', dur: 2, fx: () => { kid('girl').waitBus(); g.sendBus(); } })] });
    add({ id: 'deberes', icon: '📚', room: 'Cocina', make: () => ({ k: rk() }), title: (p) => `Ayudar a ${kn(p.k)} con los deberes`, steps: (p) => [
      S('Ayudar con los deberes en la mesa', 'cocina.mesa_deberes', { kid: p.k, dur: 6, anim: 'work', release: true })] });
    add({ id: 'cuento', icon: '📖', room: 'Habitaciones de los niños', make: () => ({ k: rk() }), title: (p) => `Leerle un cuento a ${kn(p.k)}`, steps: (p) => [
      S('Leer un cuento', bedOf(p.k), { kid: p.k, dur: 5, anim: 'crouch', release: true })] });
    add({ id: 'dientes', icon: '🪥', room: 'Baño completo', make: () => ({ k: rk() }), title: (p) => `Cepillarle los dientes a ${kn(p.k)}`, steps: (p) => [
      S('Cepillar los dientes', 'bano2.lavabo', { kid: p.k, dur: 4, anim: 'crouch', release: true })] });
    add({ id: 'tirita', icon: '🩹', room: 'Salón', make: () => ({ k: rk() }), title: (p) => `Curar la rodilla raspada de ${kn(p.k)}`, steps: (p) => [
      S('Coger una tirita', 'bano2.botiquin', { give: 'tirita' }),
      S('Poner la tirita en el sofá', 'salon.sofa', { kid: p.k, need: 'tirita', use: true, dur: 3, anim: 'crouch', release: true })] });
    add({ id: 'consolar', icon: '😢', room: 'Por la casa', make: () => ({ k: rk(), h: Math.floor(Math.random() * 9) }), title: (p) => `Consolar a ${kn(p.k)}, que llora`,
      start: (p) => { const h = g.house.hideSpots[p.h]; kid(p.k).hold({ x: h.x, z: h.z, f: h.f, anim: 'cry' }); }, where: (p) => g.house.hideSpots[p.h].room,
      steps: (p) => [S(`Consolar a ${kn(p.k)}`, null, { ent: () => kid(p.k), dur: 4, anim: 'crouch', noMarker: true, fx: () => kid(p.k).release() })] });
    add({ id: 'pelea', icon: '⚔️', room: 'Salón', title: () => 'Separarlos: se pelean por un juguete',
      start: () => { kid('boy').hold({ x: -6.7, z: -3.0, f: 0, anim: 'argue', face: [-5.6, -3.0] }); kid('girl').hold({ x: -5.6, z: -3.0, f: 0, anim: 'argue', face: [-6.7, -3.0] }); },
      steps: () => [S('Separarlos y hacer las paces', 'salon.alfombra', { dur: 3, fx: () => { kid('boy').release(); kid('girl').release(); } })] });
    add({ id: 'escondite', icon: '🙈', room: 'Por la casa', make: () => { const a = Math.floor(Math.random() * 9); let b = Math.floor(Math.random() * 9); if (b === a) b = (a + 4) % 9; return { a, b }; }, title: () => 'Jugar al escondite: encontrarlos',
      start: (p) => { const a = g.house.hideSpots[p.a], b = g.house.hideSpots[p.b]; kid('boy').hold({ x: a.x, z: a.z, f: a.f, anim: 'hide', hidden: true }); kid('girl').hold({ x: b.x, z: b.z, f: b.f, anim: 'hide', hidden: true }); },
      steps: () => [S(`¡Encontrar a ${kn('boy')}!`, null, { ent: () => kid('boy'), dur: 1, noMarker: true, fx: () => kid('boy').release() }), S(`¡Encontrar a ${kn('girl')}!`, null, { ent: () => kid('girl'), dur: 1, noMarker: true, fx: () => kid('girl').release() })] });
    add({ id: 'ordenar_hab', icon: '🧸', room: 'Habitaciones de los niños', title: () => 'Ordenar las habitaciones de los niños', steps: () => [
      S('Recoger los juguetes (azul)', 'hijo.juguetes', { dur: 3, anim: 'crouch' }), S('Recoger los juguetes (rosa)', 'hija.juguetes', { dur: 3, anim: 'crouch' })] });

    // ---------- gatos ----------
    add({ id: 'arenero', icon: '🧹', room: 'Habitación de los gatos', title: () => 'Limpiar el arenero', steps: () => [
      S('Coger una bolsa', 'cocina.armario', { give: 'bolsa' }), S('Limpiar el arenero', 'gatos.arenero', { need: 'bolsa', dur: 4, anim: 'crouch' }),
      S('Tirar la bolsa al cubo', 'jardin.cubo', { need: 'bolsa', use: true })] });
    add({ id: 'cepillar', icon: '🪮', room: 'Por la casa', make: () => ({ c: rc() }), title: (p) => `Cepillar a ${p.c}`, steps: (p) => [
      S('Coger el cepillo', 'gatos.estante', { give: 'cepillo' }), S(`Cepillar a ${p.c}`, null, { ent: () => cat(p.c), need: 'cepillo', use: true, dur: 4, anim: 'pet' })] });
    add({ id: 'unas', icon: '✂️', room: 'Por la casa', make: () => ({ c: rc() }), title: (p) => `Cortarle las uñas a ${p.c}`, steps: (p) => [
      S(`Cortar las uñas a ${p.c}`, null, { ent: () => cat(p.c), dur: 3, anim: 'pet', flee: true })] });
    add({ id: 'premios', icon: '🐟', room: 'Habitación de los gatos', title: () => 'Darles premios a los gatos', steps: () => [
      S('Coger los premios', 'cocina.armario', { give: 'premios' }), S('Dar premios a los gatos', 'gatos.cuencos', { need: 'premios', use: true, dur: 3, anim: 'crouch' })] });
    add({ id: 'rescatar', icon: '🌳', room: 'Jardín', make: () => ({ c: rc() }), title: (p) => `Rescatar a ${p.c}, subido al árbol`,
      start: (p) => cat(p.c).pin({ x: 7.2, z: 24.5, f: 0, y: 2.7, anim: 'sit' }),
      steps: (p) => [S('Coger la escalera', 'garaje.escalera', { give: 'escalera' }), S(`Rescatar a ${p.c}`, 'jardin.arbol', { need: 'escalera', use: true, dur: 4, fx: () => { const c = cat(p.c); c.unpin(); c.mover.place(6.2, 23.6, 0, 0); } })] });
    add({ id: 'bajar', icon: '🍳', room: 'Cocina', make: () => ({ c: rc() }), title: (p) => `Bajar a ${p.c} de la encimera`,
      start: (p) => cat(p.c).pin({ x: -7.5, z: 4.9, f: 0, y: 0.95, anim: 'sit' }),
      steps: (p) => [S(`Bajar a ${p.c}`, null, { ent: () => cat(p.c), dur: 2, fx: () => { const c = cat(p.c); c.unpin(); c.mover.place(-6.2, 4.6, 0, 0); } })] });
    add({ id: 'encontrar', icon: '🔍', room: 'Por la casa', make: () => ({ c: rc(), h: Math.floor(Math.random() * 9) }), title: (p) => `Encontrar a ${p.c}, que se ha escondido`,
      where: (p) => g.house.hideSpots[p.h].room,
      start: (p) => { const h = g.house.hideSpots[p.h]; const c = cat(p.c); c.pin({ x: h.x, z: h.z, f: h.f, y: 0, anim: 'sleep' }); c.hidden = true; },
      steps: (p) => [S(`¡Encontrar a ${p.c}!`, null, { ent: () => cat(p.c), dur: 1, noMarker: true, fx: () => { const c = cat(p.c); c.hidden = false; c.unpin(); } })] });
    add({ id: 'juguetes_gato', icon: '🐭', room: 'Por la casa', title: () => 'Recoger los juguetes de gato tirados',
      start: () => g.spawnToys(4), steps: () => [S('Recoger juguete', null, { targets: () => g.toys, dur: 1, anim: 'crouch' })] });
    add({ id: 'jugar_gatos', icon: '🪶', room: 'Habitación de los gatos', title: () => 'Jugar con los gatos con la caña de plumas', steps: () => [
      S('Jugar con la caña de plumas', 'gatos.cana', { minigame: 'cats' })] });

    // ---------- Fingis ----------
    add({ id: 'agua', icon: '💧', room: 'Jardín', title: () => `Rellenarle el agua a ${N.dog}`, steps: () => [
      S('Llenar el cuenco de agua', 'cocina.fregadero', { give: 'agua' }), S(`Rellenar el agua de ${N.dog}`, 'jardin.caseta', { need: 'agua', use: true, anim: 'crouch' })] });
    add({ id: 'banar_perro', icon: '🚿', room: 'Jardín', title: () => `Bañar a ${N.dog} con la manguera`, steps: () => [
      S('Coger la manguera', 'jardin.grifo', { give: 'manguera' }), S(`Bañar a ${N.dog}`, null, { ent: () => g.dog, need: 'manguera', use: true, dur: 5, anim: 'work', fx: () => g.audio.pop() })] });
    add({ id: 'pelota', icon: '🎾', room: 'Jardín', title: () => `Lanzarle la pelota a ${N.dog}`, steps: () => [S(`Jugar a la pelota con ${N.dog}`, null, { ent: () => g.dog, minigame: 'ball' })] });
    add({ id: 'pasear', icon: '🦮', room: 'Jardín', title: () => `Pasear a ${N.dog} con la correa`, steps: () => [
      S('Coger la correa', 'jardin.caseta', { give: 'correa' }), S(`Ponerle la correa a ${N.dog}`, null, { ent: () => g.dog, need: 'correa', dur: 2, fx: () => { g.dog.leash = g.player; } }),
      S('Pasear por el jardín (1/3)', 'jardin.p1', { need: 'correa', dur: 1.5 }), S('Pasear por el jardín (2/3)', 'jardin.p2', { need: 'correa', dur: 1.5 }),
      S('Pasear por el jardín (3/3)', 'jardin.p3', { need: 'correa', dur: 1.5 }), S('Quitarle la correa', 'jardin.caseta', { need: 'correa', use: true, fx: () => { g.dog.leash = null; } })] });

    // ---------- casa ----------
    add({ id: 'cama', icon: '🛏️', room: 'Dormitorio principal', title: () => 'Hacer la cama doble', steps: () => [S('Hacer la cama', 'dorm.cama', { dur: 3, anim: 'work' })] });
    add({ id: 'lavadora', icon: '🧺', room: 'Lavadero', title: () => 'Poner la lavadora, tenderla y doblar la ropa', steps: () => [
      S('Coger la ropa sucia', 'bano2.cesto', { give: 'ropa' }), S('Poner la lavadora', 'lavadero.lavadora', { need: 'ropa', use: true, dur: 3 }),
      S('Sacar la ropa limpia', 'lavadero.lavadora', { give: 'ropaLimpia', dur: 2 }), S('Tender la ropa', 'jardin.tendedero', { need: 'ropaLimpia', use: true, dur: 4, anim: 'work' }),
      S('Doblar y guardar la ropa', 'lavadero.armario', { dur: 3, anim: 'work' })] });
    add({ id: 'platos', icon: '🧼', room: 'Cocina', title: () => 'Fregar los platos / poner el lavavajillas', steps: () => [
      S('Recoger los platos de la mesa', 'cocina.mesa', { give: 'platos' }), S('Poner el lavavajillas', 'cocina.lavavajillas', { need: 'platos', use: true, dur: 4, anim: 'work' })] });
    add({ id: 'basura', icon: '🗑️', room: 'Jardín', title: () => 'Sacar la basura al cubo de fuera', steps: () => [
      S('Coger la bolsa de basura', 'cocina.basura', { give: 'basura' }), S('Tirar la basura al cubo', 'jardin.cubo', { need: 'basura', use: true })] });
    add({ id: 'compra', icon: '🛒', room: 'Puerta de casa', title: () => 'Recoger la compra de la puerta y guardarla', start: () => g.spawnGroceries(true),
      steps: () => [S('Recoger la compra', 'puerta.compra', { give: 'compra', fx: () => g.spawnGroceries(false) }), S('Guardar la compra en la nevera', 'cocina.nevera', { need: 'compra', use: true, dur: 3 })] });
    add({ id: 'aspirar', icon: '🌀', room: 'Por la casa', make: () => ({ r: pick(['salon', 'gatos', 'dorm', 'hijo', 'hija', 'lego']) }), title: (p) => `Aspirar la moqueta: ${ROOMS[p.r].name}`, steps: (p) => [
      S('Coger la aspiradora', 'lavadero.armario', { give: 'aspiradora' }), S(`Aspirar ${ROOMS[p.r].name}`, () => center(p.r), { need: 'aspiradora', use: true, dur: 5, anim: 'work' })] });
    add({ id: 'pelos', icon: '🛋️', room: 'Salón', title: () => 'Quitar los pelos de gato del sofá', steps: () => [S('Quitar los pelos del sofá', 'salon.sofa', { dur: 4, anim: 'work' })] });
    add({ id: 'bombilla', icon: '💡', room: 'Pasillo de arriba', make: () => ({}), title: () => 'Cambiar una bombilla fundida', steps: (p) => [
      S('Coger una bombilla nueva', 'garaje.herramientas', { give: 'bombilla' }), S('Cambiar la bombilla', 'pasillo.bombilla', { need: 'bombilla', use: true, dur: 3, tall: true, anim: 'work', alt: ladderAlt(p) })] });
    add({ id: 'grifo', icon: '🔧', room: 'Baño completo', title: () => 'Arreglar el grifo que gotea', steps: () => [
      S('Coger la llave inglesa', 'garaje.herramientas', { give: 'llave' }), S('Arreglar el grifo', 'bano2.lavabo', { need: 'llave', use: true, dur: 4, anim: 'work' })] });
    add({ id: 'estante', icon: '📦', room: 'Salón', make: () => ({}), title: () => 'Coger una caja del estante alto', steps: (p) => [
      S('Coger la caja del estante alto', 'salon.estante_alto', { dur: 3, tall: true, alt: stoolAlt(p) })] });

    // ---------- jardín ----------
    add({ id: 'cacas', icon: '💩', room: 'Jardín', title: () => 'Recoger las cacas de los gatos y de Fingis',
      start: () => g.garden.spawnPoops(3 + Math.floor(Math.random() * 4)), steps: () => [
        S('Coger una bolsa', 'cocina.armario', { give: 'bolsa' }), S('Recoger la caca', null, { targets: () => g.garden.poopList, need: 'bolsa', dur: 1.2, anim: 'crouch' }),
        S('Tirar la bolsa al cubo', 'jardin.cubo', { need: 'bolsa', use: true })] });
    add({ id: 'cesped', icon: '🌱', room: 'Jardín', title: () => 'Cortar el césped con el cortacésped', start: () => g.garden.spawnTufts(5), steps: () => [
      S('Coger el cortacésped', 'garaje.cortacesped', { give: 'cortacesped' }), S('Cortar el césped alto', null, { targets: () => g.garden.tufts, need: 'cortacesped', dur: 1.8, anim: 'work' }),
      S('Guardar el cortacésped', 'garaje.cortacesped', { need: 'cortacesped', use: true })] });
    add({ id: 'regar', icon: '🌸', room: 'Jardín', title: () => 'Regar las flores', start: () => g.garden.resetBeds(), steps: () => [
      S('Llenar la regadera', 'jardin.grifo', { give: 'regadera' }), S('Regar las flores', null, { targets: () => g.garden.bedTargets(), need: 'regadera', use: true, dur: 2.5, anim: 'crouch', stateful: 'beds' })] });
    add({ id: 'hojas', icon: '🍂', room: 'Jardín', title: () => 'Recoger hojas con el rastrillo', start: () => g.garden.spawnLeaves(5), steps: () => [
      S('Coger el rastrillo', 'jardin.grifo', { give: 'rastrillo' }), S('Recoger las hojas', null, { targets: () => g.garden.leaves, need: 'rastrillo', use: true, dur: 1.8, anim: 'work' })] });

    // ---------- Lego ----------
    add({ id: 'lego_build', icon: '🧱', room: 'Habitación Lego', title: () => 'Construir un edificio nuevo para la ciudad Lego', steps: () => [S('Construir un edificio Lego', 'lego.mesa', { minigame: 'lego' })] });
    add({ id: 'lego_repair', icon: '🔨', room: 'Habitación Lego', title: () => 'Reparar una construcción que ha tirado un gato',
      start: () => g.lego.breakOne(), steps: () => [S('Reparar la construcción', () => g.lego.brokenSpot(), { dur: 4, anim: 'crouch', fx: () => g.lego.repair() })] });
    add({ id: 'lego_sort', icon: '🌈', room: 'Habitación Lego', title: () => 'Ordenar las piezas Lego por colores', steps: () => [S('Ordenar piezas por colores', 'lego.cajas', { dur: 5, anim: 'crouch' })] });
    add({ id: 'lego_kid', icon: '👷', room: 'Habitación Lego', make: () => ({ k: rk() }), title: (p) => `Construir algo con ${kn(p.k)}`, steps: (p) => [
      S('Construir juntos', 'lego.mesa', { kid: p.k, minigame: 'lego', release: true })] });

    // ---------- pareja ----------
    add({ id: 'desayuno_juntos', icon: '☕', room: 'Cocina', title: () => 'Desayunar juntos en la cocina', steps: () => [S('Desayunar juntos', 'cocina.mesa', { dur: 5, together: true, sit: true })] });
    add({ id: 'peli', icon: '🎬', room: 'Salón', title: () => 'Ver una peli juntos en el sofá', steps: () => [S('Ver la peli juntos', 'salon.sofa', { dur: 7, together: true, sit: true })] });
    add({ id: 'cena_romantica', icon: '🕯️', room: 'Jardín', title: () => 'Cena romántica en el jardín (cuando los niños duermen)', steps: () => [
      S('Cenar a la luz de las velas', 'jardin.mesa', { dur: 6, together: true, minHour: 20, sit: true })] });

    // ---------- eventos ----------
    add({ id: 'b_tarta', icon: '🎂', room: 'Cocina', ev: 'birthday', title: () => 'Hornear la tarta de cumpleaños', steps: () => [S('Hornear la tarta', 'cocina.fogones', { dur: 5, anim: 'work' })] });
    add({ id: 'b_regalo', icon: '🎁', room: 'Dormitorio principal', ev: 'birthday', title: () => 'Envolver el regalo', steps: () => [S('Envolver el regalo', 'dorm.cama', { dur: 4, anim: 'work' })] });
    add({ id: 'b_velas', icon: '🕯️', room: 'Cocina', ev: 'birthday', title: () => 'Soplar las velas todos alrededor', steps: () => [S('Soplar las velas', 'cocina.mesa', { dur: 4, together: true })] });
    add({ id: 'x_arbol', icon: '🎄', room: 'Salón', ev: 'christmas', title: () => 'Decorar el árbol de Navidad', steps: () => [S('Decorar el árbol', 'salon.arbol', { dur: 5, anim: 'work' })] });
    add({ id: 'x_muneco', icon: '⛄', room: 'Jardín', ev: 'christmas', title: () => 'Hacer un muñeco de nieve en el jardín', steps: () => [S('Hacer el muñeco de nieve', 'jardin.muneco', { dur: 5, anim: 'crouch', fx: () => { g.events.snowman.visible = true; } })] });
    add({ id: 'x_regalos', icon: '🎁', room: 'Salón', ev: 'christmas', title: () => 'Abrir los regalos bajo el árbol', steps: () => [S('Abrir los regalos', 'salon.arbol', { dur: 4, together: true })] });
    add({ id: 'h_calabazas', icon: '🎃', room: 'Porche', ev: 'halloween', title: () => 'Tallar las calabazas', steps: () => [S('Tallar calabazas', 'porche.calabazas', { dur: 5, anim: 'crouch' })] });
    add({ id: 'h_decorar', icon: '🕸️', room: 'Salón', ev: 'halloween', title: () => 'Decorar la casa de miedo', steps: () => [S('Colgar las decoraciones', 'salon.alfombra', { dur: 4, anim: 'work' })] });
    add({ id: 'h_caramelos', icon: '🍬', room: 'Puerta de casa', ev: 'halloween', title: () => 'Repartir caramelos en la puerta', steps: () => [S('Repartir caramelos', 'puerta.compra', { dur: 4 })] });
    return T;
  }

  // ===== generación diaria =====
  generate(evType) {
    // sin tareas: solo vivir en casa
    this.list = []; this.completed = [];
  }

  _generateOld(evType) {
    this._cleanup();
    const fixed = this.bank.filter((d) => d.daily);
    const evs = this.bank.filter((d) => d.ev && d.ev === evType);
    const pool = shuffle(this.bank.filter((d) => !d.daily && !d.ev));
    const { min, max } = CONFIG.tasksPerDay;
    const n = min + Math.floor(Math.random() * (max - min + 1));
    const chosen = [...fixed, ...evs];
    // evitar duplicados incompatibles (autobus necesita niños en casa por la mañana...)
    for (const d of pool) { if (chosen.length >= n) break; chosen.push(d); }
    this.list = chosen.map((d) => this._make(d));
    this.list.forEach((t) => t.def.start && t.def.start(t.p));
    this.completed = [];
    this._syncMarkers();
  }
  _make(def, p, i = 0, done = false) {
    const params = p || (def.make ? def.make() : {});
    return { def, p: params, i, done, steps: def.steps(params), title: def.title(params) };
  }
  _cleanup() {
    this.g.clearDynamic();
    for (const t of this.list) { t.p.fled = false; }
  }

  serialize() { return this.list.map((t) => ({ id: t.def.id, p: t.p, i: t.i, done: t.done })); }
  restore(arr, doneArr) {
    this._cleanup();
    this.list = [];
    for (const s of arr) { const def = this.bank.find((d) => d.id === s.id); if (def) this.list.push(this._make(def, s.p, s.i, s.done)); }
    this.list.forEach((t) => { if (!t.done && t.def.start) t.def.start(t.p); });
    this.completed = doneArr || this.list.filter((t) => t.done).map((t) => t.def.id);
    this._syncMarkers();
  }

  get pending() { return this.list.filter((t) => !t.done); }
  get summaryLines() {
    const lines = [...new Set(this.completed)].map((id) => SUMMARY[id]).filter(Boolean);
    return lines;
  }

  // ===== resolución de objetivos =====
  _kidFollowing(id) { const k = this.g.kids[id]; return k && k.mode === 'follow'; }
  targetOf(t) {
    const st = t.steps[t.i]; if (!st) return null;
    const g = this.g;
    if (st.kid && !this._kidFollowing(st.kid)) { const k = g.kids[st.kid]; return { x: k.mover.x, z: k.mover.z, f: k.mover.f, r: 2.0, kidFind: st.kid, ent: k }; }
    if (st.targets) {
      const list = st.targets(); if (!list.length) return null;
      let best = null, bd = 1e9; const pm = g.player.mover;
      for (const o of list) { const d = Math.hypot(o.x - pm.x, o.z - pm.z) + (o.f !== pm.f ? 50 : 0); if (d < bd) { bd = d; best = o; } }
      return { x: best.x, z: best.z, f: best.f || 0, r: 1.5, obj: best };
    }
    if (st.ent) { const e = st.ent(); if (!e) return null; return { x: e.mover.x, z: e.mover.z, f: e.mover.f, r: 2.0, ent: e }; }
    const spot = typeof st.at === 'string' ? g.house.spots[st.at] : st.at();
    if (!spot) return null;
    return { x: spot.x, z: spot.z, f: spot.f || 0, r: st.at === 'puerta.bus' ? 2.2 : 1.55 };
  }

  guideFor(item) {
    for (const t of this.pending) { const st = t.steps[t.i]; if (st && st.need === item) { const tg = this.targetOf(t); if (tg) return { tg, st, t }; } }
    return null;
  }

  // ===== tarea activa y guía paso a paso =====
  get active() {
    let t = this.list.find((x) => x === this._active && !x.done);
    if (!t) { t = this.list.find((x) => !x.done) || null; this._active = t; }
    return t;
  }
  setActive(t) { this._active = t; }
  stepText(st) { return st.label.replace(/\(.*?\)/g, '').replace(/\s+/g, ' ').trim().split(' ').slice(0, 7).join(' '); }
  guide() {
    const g = this.g;
    if (g.dropped) { const d = g.dropped; return { tg: { x: d.x, z: d.z, f: d.f }, text: 'Recoge ' + ITEMS[d.id][0].toLowerCase(), icon: '✋' }; }
    let r = g.holding ? this.guideFor(g.holding) : null;
    let t = r ? r.t : this.active, st = r ? r.st : (t && t.steps[t.i]), tg = r ? r.tg : (t && this.targetOf(t));
    if (!t || !st || !tg) return null;
    const text = tg.kidFind ? 'Busca a ' + CONFIG.names[tg.kidFind] : this.stepText(st);
    return { tg, text, icon: t.def.icon, t, st };
  }
  resetTask(t) {
    const g = this.g; t.i = 0; t.done = false; t.p.fled = false; t.p.ladder = false;
    this.completed = this.completed.filter((id) => id !== t.def.id);
    g.setHolding(null); g.clearDropped(); t.def.start && t.def.start(t.p); this._active = t; g.save();
  }

  // ===== acciones disponibles cerca del jugador =====
  nearestAction() {
    const g = this.g, pm = g.player.mover; let best = null;
    const consider = (a, d) => { if (!best || d < best.d) best = { ...a, d }; };
    for (const t of this.pending) {
      const st = t.steps[t.i]; if (!st) continue;
      // acción alternativa (escalera / taburete)
      if (st.alt && st.alt.when()) {
        const sp = g.house.spots[st.alt.at];
        const d = Math.hypot(sp.x - pm.x, sp.z - pm.z);
        if (sp.f === pm.f && d < 1.6) consider({ label: st.alt.label, icon: '🪜', dur: st.alt.dur, anim: 'work', run: () => { st.alt.fx(); }, prio: 1 }, d);
      }
      const tg = this.targetOf(t); if (!tg) continue;
      if (tg.f !== pm.f) continue;
      const d = Math.hypot(tg.x - pm.x, tg.z - pm.z);
      if (d > tg.r) continue;
      if (tg.kidFind) continue; // para llevar al niño: acción genérica "Ven conmigo"
      consider({ label: (st.need && st.use && ITEMS[st.need]) ? 'Dejar ' + ITEMS[st.need][0].toLowerCase() + ': ' + st.label : st.label, icon: t.def.icon, dur: st.minigame ? 0 : st.dur, anim: st.anim || 'work', task: t, step: st, tg, run: () => this._attempt(t, st, tg), prio: 0 }, d);
    }
    return best;
  }

  _attempt(t, st, tg) {
    const g = this.g;
    if (st.need && g.holding !== st.need) { g.toast(`Necesitas: ${ITEMS[st.need][1]} ${ITEMS[st.need][0]}`); return false; }
    if (st.minHour && g.day.hour < st.minHour && g.day.hour > 6) { g.toast('Esperad a que los niños duerman... 🌙 (después de las 20:00)'); return false; }
    if (st.tall && g.player.kind === 'agarfa' && !t.p.ladder) { g.toast('Agarfa no llega tan alto… ¡necesita escalera o taburete! 🪜'); return false; }
    if (st.kid && !this._kidFollowing(st.kid)) { g.toast(`Primero busca a ${CONFIG.names[st.kid]} y pulsa "Ven conmigo"`); return false; }
    if (st.minigame) { g.startMinigame(st.minigame, () => this._finishStep(t, st, tg)); return true; }
    if (st.flee && !t.p.fled) {
      t.p.fled = true; g.toast('¡Se ha escapado! Corre tras él 🐾'); const c = st.ent(); c.flee(g.player.mover.x, g.player.mover.z); c.fleeing = 3; return false;
    }
    g.startAction({ dur: st.dur, anim: st.anim || 'work', label: st.label, face: tg, onDone: () => this._finishStep(t, st, tg), together: st.together, sit: st.sit, ent: tg.ent });
    return true;
  }

  _finishStep(t, st, tg) {
    const g = this.g;
    if (st.targets) {
      const o = tg.obj; o.remove && o.remove(); o.done = true; g.audio.pop(); g.puff(o.x, o.z, o.f || 0);
      const left = st.targets().filter((x) => !x.done);
      if (left.length) { g.toast(`Quedan ${left.length}`); return; }
    }
    if (st.fx) st.fx();
    if (st.use) g.setHolding(null);
    if (st.give) { g.itemOrigin[st.give] = { x: tg.x, z: tg.z, f: tg.f || 0 }; g.setHolding(st.give); }
    if (st.release && st.kid) g.kids[st.kid].release();
    if (st.kid && !st.release && st.fx === undefined) { /* el niño sigue */ }
    t.i++;
    g.audio.click();
    if (t.i >= t.steps.length) this._complete(t);
    g.save();
  }

  _complete(t) {
    t.done = true; this.completed.push(t.def.id);
    this.g.audio.ding(); this.g.confetti(); this.g.toast(`¡Hecho! ${t.def.icon} ${t.title}`);
    this._syncMarkers();
    if (!this.pending.length) setTimeout(() => this.g.toast('¡Habéis terminado todo por hoy! Id a la cama a dormir 🌙'), 1800);
  }

  // ===== marcadores flotantes =====
  _syncMarkers() { return;

    for (const [id, m] of this.markers) { this.g.scene.remove(m.obj); }
    this.markers.clear();
    for (const t of this.pending) {
      const el = document.createElement('div'); el.className = 'task-marker'; el.textContent = t.def.icon;
      const obj = this.g.makeCSS2D(el);
      this.g.scene.add(obj);
      this.markers.set(t, { obj, el });
    }
  }
  updateMarkers(t) { return;

    const g = this.g; const tm = performance.now() * 0.003;
    for (const [task, m] of this.markers) {
      if (task.done) { m.obj.visible = false; continue; }
      const st = task.steps[task.i]; const tg = this.targetOf(task);
      if (!tg || st.noMarker) { m.obj.visible = false; continue; }
      let vis = g.floorVisible(tg.f);
      if (tg.ent && tg.ent.hidden) vis = false;
      m.obj.visible = vis;
      const y = (tg.f * 3) + (tg.ent ? (tg.ent.height ? tg.ent.height + 0.9 : 1.5) : 2.1) + Math.sin(tm + task.def.id.length) * 0.08;
      m.obj.position.set(tg.x, y + (tg.ent ? (tg.ent.mover.y - tg.f * 3) : 0), tg.z);
    }
  }
}
