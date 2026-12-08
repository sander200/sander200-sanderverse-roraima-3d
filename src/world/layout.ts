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
  // Gran Sabana oriental: Kukenán a oeste do Roraima, como na fronteira tríplice.
  { name: 'Kukenán-tepui', x: 268, z: 78, rx: 78, rz: 58, h: 132, rot: 0.15, apron: 0.2 },
  { name: 'Monte Roraima', x: 392, z: 28, rx: 96, rz: 70, h: 158, rot: -0.08, apron: 0.18 },
];

/** Rio Tek / Kukenán: nasce entre os dois tepuis e corre para o norte. */
export const TEK: [number, number][] = [
  [330, 8], [324, 48], [318, 90], [312, 132], [300, 170], [286, 210],
];

/** Marcos com posição relativa fiel (escala de jogo, não GIS). +Z = norte. */
export const PLACES = {
  camp: { x: -34, z: 436 },
  village: { x: -70, z: 470 },
  laguna: { x: 0, z: 330 },
  auyan: { x: 60, z: -400 },
  kavak: { x: 48, z: 214 },
  aponguao: { x: 96, z: 36 },
  kama: { x: 188, z: -8 },
  tek: { x: 318, z: 96 },
  paraitepuy: { x: 300, z: 196 },
  kukenan: { x: 268, z: 78 },
  roraima: { x: 392, z: 28 },
};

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
  canoeStart: { x: -16, z: 404 },
  isla: { x: 48, z: -112 },        // embarcadero de Isla Ratón (orilla este)
  islaLand: { x: 66, z: -116 },
  abuelo: { x: 96, z: -140 },
  waterfallX: 62,
};

// Senderos de tierra (como el camino de la Gran Sabana hacia el Roraima)
export const TRAILS: [number, number][][] = [
  [[-34, 436], [-30, 431], [-24, 428]],
  [[-22, 206], [-15, 182], [-7, 158], [2, 134], [12, 108], [18, 82], [23, 56], [29, 28], [36, 0], [44, -30], [52, -60]],
  [[66, -116], [72, -121], [80, -127], [88, -134], [95, -141], [101, -147], [104, -152]],
  [[104, -152], [98, -165], [92, -178]],
  [[104, -152], [116, -172], [126, -192], [134, -206], [137, -214]], // hacia La Rampa
];
