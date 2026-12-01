var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// ../game/src/world/terrain.ts
var THREE = __toESM(require("three"), 1);

// ../game/src/world/noise.ts
function hash(x, y) {
  let h = x * 374761393 + y * 668265263 | 0;
  h = Math.imul(h ^ h >>> 13, 1274126177);
  h = h ^ h >>> 16;
  return (h >>> 0) / 4294967295;
}
var fade = (t) => t * t * (3 - 2 * t);
function noise2(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const xf = x - xi, yf = y - yi;
  const a = hash(xi, yi), b = hash(xi + 1, yi);
  const c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  const u = fade(xf), v = fade(yf);
  return (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v) * 2 - 1;
}
function fbm(x, y, oct = 4) {
  let s = 0, amp = 0.5, f = 1, norm = 0;
  for (let i = 0; i < oct; i++) {
    s += noise2(x * f, y * f) * amp;
    norm += amp;
    amp *= 0.5;
    f *= 2.03;
  }
  return s / norm;
}
var smoothstep = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
var lerp = (a, b, t) => a + (b - a) * t;

// ../game/src/world/layout.ts
var WORLD_SIZE = 1e3;
var MESAS = [
  { name: "Auyantepuy (Monta\xF1a del Diablo)", x: 60, z: -400, rx: 260, rz: 170, h: 175, rot: 0.08 },
  { name: "Kur\xFAn-tepui", x: -300, z: -120, rx: 90, rz: 70, h: 115, rot: 0.5 },
  { name: "Kusar\xED-tepui", x: -330, z: 230, rx: 70, rz: 110, h: 95, rot: -0.3 },
  { name: "Nonoy-tepui", x: 320, z: 170, rx: 85, rz: 75, h: 105, rot: 0.8 }
];
var RIVER = [
  [-5, 255],
  [28, 190],
  [14, 122],
  [-34, 62],
  [-24, -8],
  [24, -66],
  [44, -112],
  [54, -165],
  [62, -214]
];
var LAGUNA = { x: 0, z: 330, r: 88 };
var POZA = { x: 62, z: -216, r: 17 };
var MIRADOR = { x: 108, z: -150, r: 32, h: 20 };
var POI = {
  start: { x: -34, z: 436 },
  nayara: { x: -18, z: 428 },
  canoeStart: { x: -12, z: 400 },
  isla: { x: 48, z: -112 },
  // embarcadero de Isla Ratón (orilla este)
  islaLand: { x: 66, z: -116 },
  abuelo: { x: 96, z: -140 },
  waterfallX: 62
};

// ../game/src/world/terrain.ts
function distToSegment(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz)));
  const cx = ax + dx * t, cz = az + dz * t;
  return Math.hypot(px - cx, pz - cz);
}
function distToRiver(x, z) {
  let d = Infinity;
  for (let i = 0; i < RIVER.length - 1; i++) {
    const [ax, az] = RIVER[i];
    const [bx, bz] = RIVER[i + 1];
    d = Math.min(d, distToSegment(x, z, ax, az, bx, bz));
  }
  return d;
}
function heightAt(x, z) {
  let h = 3.5 + fbm(x * 55e-4 + 11, z * 55e-4 - 7, 4) * 9 + fbm(x * 0.03, z * 0.03, 2) * 1.2;
  const dm = Math.hypot(x - MIRADOR.x, z - MIRADOR.z);
  h += MIRADOR.h * (1 - smoothstep(0, MIRADOR.r, dm));
  for (let i = 0; i < MESAS.length; i++) {
    const m = MESAS[i];
    const c = Math.cos(m.rot), sn = Math.sin(m.rot);
    const dx = x - m.x, dz = z - m.z;
    const lx = (dx * c - dz * sn) / m.rx, lz = (dx * sn + dz * c) / m.rz;
    let s = Math.pow(Math.pow(Math.abs(lx), 4) + Math.pow(Math.abs(lz), 4), 0.25);
    s *= 1 + 0.07 * noise2(x * 0.018, z * 0.018) + 0.03 * noise2(x * 0.07, z * 0.07);
    if (s > 1.4) continue;
    const top = m.h + fbm(x * 0.04, z * 0.04, 3) * 5 + Math.max(0, noise2(x * 0.2, z * 0.2)) * 2.5;
    const apronTop = m.h * 0.32;
    let hm;
    if (s < 1) hm = top;
    else if (s < 1.035) hm = lerp(top, apronTop, smoothstep(1, 1.035, s));
    else hm = lerp(apronTop, h, Math.pow(smoothstep(1.035, 1.4, s), 0.75));
    h = Math.max(h, hm);
  }
  const dr = distToRiver(x, z);
  const w = 8 + 3 * noise2(x * 0.02, z * 0.02);
  if (dr < w + 14) h = Math.min(h, lerp(-3.2, h, smoothstep(w * 0.55, w + 14, dr)));
  const dl = Math.hypot(x - LAGUNA.x, z - LAGUNA.z) / (LAGUNA.r * (1 + 0.12 * noise2(x * 0.02, z * 0.02)));
  if (dl < 1.25) h = Math.min(h, lerp(-4, h, smoothstep(0.75, 1.25, dl)));
  const dp = Math.hypot(x - POZA.x, z - POZA.z) / POZA.r;
  if (dp < 1.4) h = Math.min(h, lerp(-5, h, smoothstep(0.6, 1.4, dp)));
  const edge = Math.max(Math.abs(x), Math.abs(z)) / (WORLD_SIZE / 2);
  h += smoothstep(0.86, 1, edge) * 40;
  return h;
}
function slopeAt(x, z, e = 0.8) {
  const hx = heightAt(x + e, z) - heightAt(x - e, z);
  const hz = heightAt(x, z + e) - heightAt(x, z - e);
  return Math.hypot(hx, hz) / (2 * e);
}
var C = (hex) => new THREE.Color(hex);
var COL = {
  sandstone: C(12872266),
  sandstoneDark: C(8010540),
  quartz: C(14268584),
  topRock: C(4999748),
  topGreen: C(5204794),
  jungle: C(3103274),
  jungle2: C(4091441),
  savanna: C(11901774),
  savanna2: C(9407038),
  beach: C(14854540),
  riverbed: C(3810326)
};

// probe.ts
for (const [k, v] of Object.entries(POI)) if (typeof v === "object") console.log(k, v, heightAt(v.x, v.z).toFixed(2));
for (let z = -260; z < -170; z += 3) console.log("z", z, heightAt(62, z).toFixed(1), slopeAt(62, z).toFixed(2));
console.log(MESAS.length);
