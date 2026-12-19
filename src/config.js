// ============================================================
//  NUESTRA CASA · Datos editables
//  Cambia aquí nombres, cumpleaños, alturas, colores y duración.
// ============================================================
export const CONFIG = {
  // Nombres
  names: {
    olmo: 'Olmo',
    agarfa: 'Agarfa',
    boy: 'Hijo',
    girl: 'Hija',
    dog: 'Fingis',
  },

  // Gatos: type = 'orange' | 'siamese' | 'gray'
  cats: [
    { name: 'Wasabi', type: 'gray' },
    { name: 'Petit Suisse', type: 'siamese' },
    { name: 'Sushi', type: 'orange' },
    { name: 'Maki', type: 'orange' },
    { name: 'Nigiri', type: 'siamese' },
    { name: 'Mochi', type: 'gray' },
    { name: 'Ramen', type: 'orange' },
    { name: 'Gyoza', type: 'gray' },
    { name: 'Tempura', type: 'orange' },
    { name: 'Tofu', type: 'siamese' },
  ],

  // Cumpleaños (MM-DD). ¡Cámbialos por los reales!
  birthdays: {
    olmo: '03-15',
    agarfa: '07-22',
    boy: '05-10',
    girl: '09-03',
  },

  // Alturas en metros
  heights: { olmo: 1.9, agarfa: 1.5, boy: 1.15, girl: 1.15 },

  // Colores de personajes
  colors: {
    olmo: {
      skin: 0xd9a47e, hair: 0x2b1a12, eyes: 0x4a2e1c,
      top: 0xf5f5f2, print: 0x8c8c8c, chain: 0xc9c9c9, pants: 0x4f6d8f, shoes: 0xffffff,
    },
    agarfa: {
      skin: 0xc99272, hair: 0x2e1d15, eyes: 0x4a2e1c,
      top: 0x151515, pants: 0x2a2a2a, fringe: 0x3a3a3a, shoes: 0xf2f2f2, nails: 0xf3e6d8,
    },
    boy: { skin: 0xd9a47e, hair: 0x2b1a12, eyes: 0x4a2e1c, top: 0x4a90d9, pants: 0xd9c7a0, shoes: 0xffffff },
    girl: { skin: 0xc99272, hair: 0x2e1d15, eyes: 0x4a2e1c, top: 0xf28db2, pants: 0xf28db2, shoes: 0xffffff },
  },

  // Ciclo del día
  dayMinutes: 15,      // minutos reales que dura un día de juego
  startHour: 7,        // hora a la que empieza cada día
  tasksPerDay: { min: 8, max: 12 },

  // Interfaz
  ui: { coral: '#FF7A6B', blue: '#5AA9E6', green: '#6BCB77' },

  // Paleta de 12 colores para decorar
  palette: [
    0xF7C6D9, 0xF9D9B5, 0xFBEFB0, 0xCDEBC0, 0xBFE3D0, 0xA9D2F5,
    0xD5C8F0, 0xF4F1EA, 0xD8C8A8, 0xB5B5B5, 0x8FA7B8, 0xE8A0A0,
  ],
};

// ---- v2 ----
CONFIG.townName = 'Borgo Fiorito';
CONFIG.eyeHeights = { olmo: 1.78, agarfa: 1.40 };
CONFIG.walkSpeed = 3.0;   // m/s (correr = x2)

// Personas, animales y muebles se dibujan más pequeños que la casa: así las
// habitaciones se sienten amplias y el techo queda alto. 1 = tamaño original.
CONFIG.size = 0.7;
for (const k in CONFIG.heights) CONFIG.heights[k] *= CONFIG.size;
for (const k in CONFIG.eyeHeights) CONFIG.eyeHeights[k] *= CONFIG.size;
