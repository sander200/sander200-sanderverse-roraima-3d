// Geografía estilizada del Sector Occidental de Canaima (escala de juego, NO real).
// 1 unidad ≈ 1 m de juego. El Salto Ángel real mide 979 m; aquí la pared mide ~175 u.
export interface Mesa { name: string; x: number; z: number; rx: number; rz: number; h: number; rot: number; apron?: number; }

export const WORLD_SIZE = 1000;
export const WATER_Y = 0;

export const MESAS: Mesa[] = [
  { name: 'Auyantepuy (Montaña del Diablo)', x: 60, z: -400, rx: 260, rz: 170, h: 175, rot: 0.08, apron: 0.16 },
  { name: 'Kurún-tepui', x: -300, z: -120, rx: 90, rz: 70, h: 115, rot: 0.5 },
  { name: 'Kusarí-tepui', x: -330, z: 230, rx: 70, rz: 110, h: 95, rot: -0.3 },
  { name: 'Nonoy-tepui', x: 320, z: 170, rx: 85, rz: 75, h: 105, rot: 0.8 },
  { name: 'Kuravaina-tepui', x: 190, z: 250, rx: 52, rz: 44, h: 72, rot: -0.35 },
  { name: 'Monte Roraima', x: 280, z: 400, rx: 76, rz: 58, h: 92, rot: 0.15, apron: 0.2 },
];

// Río Carrao → Churún (desde la Laguna de Canaima hasta la poza del Salto Ángel)
export const RIVER: [number, number][] = [
  [-5, 255], [28, 190], [14, 122], [-34, 62], [-24, -8], [24, -66], [44, -112], [54, -165], [62, -214],
];

export const LAGUNA = { x: 0, z: 330, r: 88 };
export const POZA = { x: 62, z: -216, r: 17 }; // poza al pie del salto
export const MIRADOR = { x: 108, z: -150, r: 50, h: 34 }; // mirador Laime (colina)

// Puntos de interés (se ajustan al terreno en tiempo de ejecución)
export const POI = {
  start: { x: -34, z: 436 },
  nayara: { x: -22, z: 440 },
  canoeStart: { x: -21, z: 418 },
  isla: { x: 48, z: -112 },        // embarcadero de Isla Ratón (orilla este)
  islaLand: { x: 66, z: -116 },
  abuelo: { x: 96, z: -140 },
  waterfallX: 62,
};

// Senderos de tierra (como el camino de la Gran Sabana hacia el Roraima)
export const TRAILS: [number, number][][] = [
  [[-34, 436], [-30, 431], [-24, 428]],
  [[66, -116], [72, -121], [80, -127], [88, -134], [95, -141], [101, -147], [104, -152]],
  [[104, -152], [98, -165], [92, -178]],
  [[104, -152], [116, -172], [126, -192], [134, -206], [137, -214]], // hacia La Rampa
  // Laguna → Salto El Sapo (curiara) e trilha do mirante
  [[-20, 400], [8, 360], [40, 330], [70, 305]],
  [[70, 305], [78, 296], [86, 286]],
  // Gran Sabana → Monte Roraima
  [[-10, 420], [80, 418], [160, 412], [230, 404], [268, 400]],
  // Sabana → Salto Aponguao
  [[160, 412], [200, 280], [236, 160], [250, 100]],
  // Campamento → Salto Kama-Merú
  [[-34, 420], [-90, 340], [-150, 200], [-210, 90]],
  // Río → Cueva Kavak
  [[14, 130], [-20, 140], [-55, 148], [-90, 154]],
];
