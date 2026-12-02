import * as THREE from 'three';
import { fbm, noise2, smoothstep, lerp } from './noise';
import { MESAS, RIVER, LAGUNA, POZA, MIRADOR, WORLD_SIZE, TRAILS } from './layout';

function distToSegment(px: number, pz: number, ax: number, az: number, bx: number, bz: number) {
  const dx = bx - ax, dz = bz - az;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz)));
  const cx = ax + dx * t, cz = az + dz * t;
  return Math.hypot(px - cx, pz - cz);
}

// ---------- La Rampa: cornisa natural tallada en la pared sur/este del Auyantepuy ----------
export interface RampPt { x: number; z: number; u: number; }
function buildRamp(): RampPt[] {
  const m = MESAS[0];
  const c = Math.cos(m.rot), sn = Math.sin(m.rot);
  const pts: { x: number; z: number }[] = [];
  const s0 = 0.975;
  const th0 = Math.acos(0.0625), th1 = 0.22; // de lx≈0.25 (sur) hasta la esquina sureste
  for (let i = 0; i <= 36; i++) {
    const th = th0 + (th1 - th0) * (i / 36);
    const cs = Math.cos(th), sv = Math.sin(th);
    const X = Math.sign(cs) * Math.sqrt(Math.abs(cs)) * m.rx * s0, Z = Math.sign(sv) * Math.sqrt(Math.abs(sv)) * m.rz * s0;
    pts.push({ x: m.x + c * X + sn * Z, z: m.z - sn * X + c * Z });
    if (i === 0) { // acceso desde el talud: un tramo que entra en la pared
      const Zo = m.rz * 1.13;
      pts.unshift({ x: m.x + c * X * 0.97 + sn * Zo, z: m.z - sn * X * 0.97 + c * Zo });
    }
  }
  let L = 0; const acc = [0];
  for (let i = 1; i < pts.length; i++) { L += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z); acc.push(L); }
  return pts.map((p, i) => ({ ...p, u: acc[i] / L }));
}
export const RAMP = buildRamp();
export const RAMP_LEN = (() => { let L = 0; for (let i = 1; i < RAMP.length; i++) L += Math.hypot(RAMP[i].x - RAMP[i - 1].x, RAMP[i].z - RAMP[i - 1].z); return L; })();
const RAMP_BOX = RAMP.reduce((b, p) => ({ x0: Math.min(b.x0, p.x), x1: Math.max(b.x1, p.x), z0: Math.min(b.z0, p.z), z1: Math.max(b.z1, p.z) }), { x0: 1e9, x1: -1e9, z0: 1e9, z1: -1e9 });
/** pasos de escalada (resaltes de roca que exigen resistencia) */
export const CLIMB_STEPS = [0.33, 0.62];
const RAMP_H0 = MESAS[0].h * (MESAS[0].apron ?? 0.32), RAMP_H1 = MESAS[0].h + 4;
export function rampHeight(u: number) {
  const stepH = 4.5;
  const lin = RAMP_H0 + (RAMP_H1 - RAMP_H0 - stepH * CLIMB_STEPS.length) * u;
  let st = 0; for (const c of CLIMB_STEPS) st += stepH * smoothstep(c, c + 0.006, u);
  return lin + st;
}
/** distancia a la rampa y parámetro u (0 = base, 1 = cima) */
export function rampInfo(x: number, z: number) {
  if (x < RAMP_BOX.x0 - 14 || x > RAMP_BOX.x1 + 14 || z < RAMP_BOX.z0 - 14 || z > RAMP_BOX.z1 + 14) return { d: 99, u: 0 };
  let d = 99, u = 0;
  for (let i = 0; i < RAMP.length - 1; i++) {
    const a = RAMP[i], b = RAMP[i + 1];
    const dx = b.x - a.x, dz = b.z - a.z;
    const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz)));
    const dd = Math.hypot(x - (a.x + dx * t), z - (a.z + dz * t));
    if (dd < d) { d = dd; u = a.u + (b.u - a.u) * t; }
  }
  return { d, u };
}

export function distToTrail(x: number, z: number): number {
  let d = Infinity;
  for (const t of TRAILS) for (let i = 0; i < t.length - 1; i++) d = Math.min(d, distToSegment(x, z, t[i][0], t[i][1], t[i + 1][0], t[i + 1][1]));
  return d;
}

export function distToRiver(x: number, z: number): number {
  let d = Infinity;
  for (let i = 0; i < RIVER.length - 1; i++) {
    const [ax, az] = RIVER[i];
    const [bx, bz] = RIVER[i + 1];
    d = Math.min(d, distToSegment(x, z, ax, az, bx, bz));
  }
  return d;
}

/** 0 = fuera; 1 = cima; entre medio = pared/talud */
export function mesaInfo(x: number, z: number) {
  let best = { s: 99, top: 0, mesa: -1 };
  for (let i = 0; i < MESAS.length; i++) {
    const m = MESAS[i];
    const c = Math.cos(m.rot), sn = Math.sin(m.rot);
    const dx = x - m.x, dz = z - m.z;
    const lx = (dx * c - dz * sn) / m.rx, lz = (dx * sn + dz * c) / m.rz;
    let s = Math.pow(Math.pow(Math.abs(lx), 4) + Math.pow(Math.abs(lz), 4), 0.25);
    s *= 1 + 0.07 * noise2(x * 0.018, z * 0.018) + 0.03 * noise2(x * 0.07, z * 0.07);
    const ang = Math.atan2(lz, lx), ca = Math.cos(ang), sa = Math.sin(ang);
    s *= 1 + 0.035 * (1 - smoothstep(0, 0.16, Math.abs(noise2(ca * 7 + i * 13, sa * 7 - i * 5)))) + 0.06 * (1 - smoothstep(0, 0.1, Math.abs(noise2(ca * 2.2 + i * 7, sa * 2.2 + 40))));
    if (s < best.s) best = { s, top: m.h, mesa: i };
  }
  return best;
}

export function heightAt(x: number, z: number): number {
  // sabana / selva ondulada
  let h = 3.5 + fbm(x * 0.0055 + 11, z * 0.0055 - 7, 4) * 9 + fbm(x * 0.03, z * 0.03, 2) * 1.2;

  // colina del mirador Laime
  const dm = Math.hypot(x - MIRADOR.x, z - MIRADOR.z);
  h += MIRADOR.h * (1 - smoothstep(0, MIRADOR.r, dm));

  // tepuyes: cima plana con "jardines de piedra", pared vertical y talud de derrubios
  for (let i = 0; i < MESAS.length; i++) {
    const m = MESAS[i];
    const c = Math.cos(m.rot), sn = Math.sin(m.rot);
    const dx = x - m.x, dz = z - m.z;
    const lx = (dx * c - dz * sn) / m.rx, lz = (dx * sn + dz * c) / m.rz;
    let s = Math.pow(Math.pow(Math.abs(lx), 4) + Math.pow(Math.abs(lz), 4), 0.25);
    s *= 1 + 0.07 * noise2(x * 0.018, z * 0.018) + 0.03 * noise2(x * 0.07, z * 0.07);
    // erosión: grietas verticales y cañones que muerden el borde de la meseta
    const ang = Math.atan2(lz, lx), ca = Math.cos(ang), sa = Math.sin(ang);
    const fissure = 1 - smoothstep(0, 0.16, Math.abs(noise2(ca * 7 + i * 13, sa * 7 - i * 5)));
    const canyon = 1 - smoothstep(0, 0.1, Math.abs(noise2(ca * 2.2 + i * 7, sa * 2.2 + 40)));
    s *= 1 + 0.035 * fissure + 0.06 * canyon;
    if (s > 1.4) continue;
    const top = m.h + fbm(x * 0.04, z * 0.04, 3) * 5 + Math.max(0, noise2(x * 0.2, z * 0.2)) * 2.5;
    const apronTop = m.h * (m.apron ?? 0.32);
    let hm: number;
    if (s < 1) hm = top;
    else if (s < 1.035) hm = lerp(top, apronTop, smoothstep(1, 1.035, s));
    else {
      hm = lerp(apronTop, h, Math.pow(smoothstep(1.035, 1.4, s), 0.75));
      // talud escalonado (estratos más duros forman cornisas)
      const step = 5.5;
      hm = lerp(hm, Math.floor(hm / step) * step + step * smoothstep(0.65, 1, (hm % step) / step), 0.55);
    }
    h = Math.max(h, hm);
  }

  // La Rampa (cornisa tallada: corta la roca por dentro y hace repisa por fuera)
  const ri = rampInfo(x, z);
  if (ri.d < 9) {
    const rh = rampHeight(ri.u) + noise2(x * 0.3, z * 0.3) * 0.25;
    const k = 1 - smoothstep(4, 8.5, ri.d);
    h = lerp(h, rh, k);
  }

  // río (cauce de aguas negras)
  const dr = distToRiver(x, z);
  const w = 8 + 3 * noise2(x * 0.02, z * 0.02);
  if (dr < w + 14) h = Math.min(h, lerp(-3.2, h, smoothstep(w * 0.55, w + 14, dr)));

  // laguna de Canaima
  const dl = Math.hypot(x - LAGUNA.x, z - LAGUNA.z) / (LAGUNA.r * (1 + 0.12 * noise2(x * 0.02, z * 0.02)));
  if (dl < 1.25) h = Math.min(h, lerp(-4, h, smoothstep(0.75, 1.25, dl)));

  // poza del salto
  const dp = Math.hypot(x - POZA.x, z - POZA.z) / POZA.r;
  if (dp < 1.4) h = Math.min(h, lerp(-5, h, smoothstep(0.6, 1.4, dp)));

  // borde del mundo: anillo de colinas
  const edge = Math.max(Math.abs(x), Math.abs(z)) / (WORLD_SIZE / 2);
  h += smoothstep(0.86, 1, edge) * 40;
  return h;
}

export function slopeAt(x: number, z: number, e = 0.8): number {
  const hx = heightAt(x + e, z) - heightAt(x - e, z);
  const hz = heightAt(x, z + e) - heightAt(x, z - e);
  return Math.hypot(hx, hz) / (2 * e);
}

const C = (hex: number) => new THREE.Color(hex);
const COL = {
  sandstone: C(0x9a6656), sandstoneDark: C(0x3e3330), quartz: C(0xc9b3a8),
  topRock: C(0x3f4142), topGreen: C(0x4a6638), jungle: C(0x2f7a32), jungle2: C(0x46913a),
  savanna: C(0xc4b04a), savanna2: C(0x7fae3c), beach: C(0xf0c49a), riverbed: C(0x3a2416), trail: C(0xb8613a), jasper: C(0xc0452a), algae: C(0x141414),
};

export function buildTerrain(segments = 380): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(WORLD_SIZE, WORLD_SIZE, segments, segments);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(pos.count * 3);
  const tmp = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const y = heightAt(x, z);
    pos.setY(i, y);
    const slope = slopeAt(x, z, 1.5);
    const mi = mesaInfo(x, z);
    const dr = distToRiver(x, z);
    const dl = Math.hypot(x - 0, z - 330);
    const n = noise2(x * 0.05, z * 0.05);
    if (slope > 1.1) {
      // paredes de arenisca rosada con estratos
      const band = 0.5 + 0.5 * Math.sin(y * 0.55 + n * 1.5);
      tmp.copy(COL.sandstone).lerp(COL.sandstoneDark, band * 0.65);
      if (n > 0.55) tmp.lerp(COL.quartz, 0.35);
    } else if (mi.s < 1.0) {
      tmp.copy(COL.topRock).lerp(COL.topGreen, smoothstep(-0.2, 0.6, n) * 0.7);
      // arenisca oscura cubierta de algas negras
      tmp.lerp(COL.algae, smoothstep(0.0, 0.6, noise2(x * 0.16, z * 0.16)) * 0.65);
    } else if (y < 0.6) {
      tmp.copy(COL.riverbed).lerp(COL.beach, smoothstep(-0.5, 0.6, y) * (dl < 120 ? 1 : 0.3));
      // lecho de jaspe rojo (como la Quebrada de Jaspe) en el Carrao alto
      if (z > 90 && z < 240 && dr < 16) tmp.lerp(COL.jasper, 0.75 * (0.6 + 0.4 * Math.sin(x * 0.9 + z * 0.4 + n * 3)));
    } else if (dl < 112 && y < 3.2) {
      tmp.copy(COL.beach).lerp(COL.savanna, smoothstep(1.5, 3.2, y));
    } else {
      const wet = 1 - smoothstep(10, 55, Math.min(dr, dl - 85));
      const apron = mi.s < 1.4 ? 1 - smoothstep(1.0, 1.4, mi.s) : 0;
      tmp.copy(COL.savanna).lerp(COL.savanna2, 0.5 + 0.5 * n);
      tmp.lerp(n > 0 ? COL.jungle : COL.jungle2, Math.min(1, wet + apron));
      if (slope > 0.6) tmp.lerp(COL.sandstoneDark, smoothstep(0.6, 1.1, slope) * 0.6);
      const dtr = distToTrail(x, z) + noise2(x * 0.3, z * 0.3) * 0.4;
      if (dtr < 2.6) tmp.lerp(COL.trail, 1 - smoothstep(1.0, 2.6, dtr));
    }
    colors[i * 3] = tmp.r; colors[i * 3 + 1] = tmp.g; colors[i * 3 + 2] = tmp.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0, flatShading: false });
  // Estratos de arenisca y grietas verticales en las paredes (Formación Roraima), calculados en el shader.
  mat.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWPos;\nvarying vec3 vWNormal;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvWNormal = normalize(mat3(modelMatrix) * objectNormal);');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec3 vWPos;
varying vec3 vWNormal;
float svHash2(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}
float noise2(float x, float y) {
  vec2 p = vec2(x, y);
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = svHash2(i);
  float b = svHash2(i + vec2(1.0, 0.0));
  float c = svHash2(i + vec2(0.0, 1.0));
  float d = svHash2(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float wallK = 1.0 - smoothstep(0.22, 0.5, vWNormal.y);
        float warp = sin(vWPos.x * 0.045 + vWPos.z * 0.038) * 2.2 + sin(vWPos.x * 0.21 - vWPos.z * 0.17) * 0.5;
        float bands = 0.5 + 0.5 * sin(vWPos.y * 0.8 + warp + sin(vWPos.y * 0.31) * 1.7);
        float fine = 0.5 + 0.5 * sin(vWPos.y * 4.7 + warp * 2.0);
        float crack = smoothstep(0.93, 1.0, sin((vWPos.x * 0.9 + vWPos.z * 0.7) * 0.42 + sin(vWPos.y * 0.02) * 0.6));
        vec3 pink = vec3(0.50, 0.32, 0.27);
        vec3 dark = vec3(0.17, 0.14, 0.13);
        vec3 strata = mix(pink, dark, bands * 0.55 + fine * 0.15);
        strata *= 1.0 - crack * 0.5;
        strata = mix(strata, vec3(0.20, 0.20, 0.19), smoothstep(0.55, 1.0, sin(vWPos.y * 0.13 + warp * 0.3)) * 0.35);
        // chorreras de algas negras que bajan desde el borde
        float drip = smoothstep(0.55, 1.0, sin(vWPos.x * 0.37 + vWPos.z * 0.31 + sin(vWPos.y * 0.05) * 2.0)) * smoothstep(40.0, 150.0, vWPos.y);
        strata = mix(strata, vec3(0.05, 0.05, 0.05), drip * 0.7);
        // more realistic rock: moss patches, weathering, better strata
        float moss = smoothstep(0.4, 0.8, sin(vWPos.x * 0.12 + vWPos.z * 0.09) * 0.5 + 0.5) * wallK * 0.35;
        strata = mix(strata, vec3(0.25, 0.35, 0.18), moss);
        float weather = smoothstep(0.2, 0.7, noise2(vWPos.x * 0.08, vWPos.y * 0.03 + vWPos.z * 0.05));
        strata = mix(strata, strata * 0.75, weather * 0.4);
        diffuseColor.rgb = mix(diffuseColor.rgb, strata, wallK * 0.92);`);
  };
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.name = 'terreno';
  return mesh;
}

/** Imagen para el minimapa (vista cenital). */
export function buildMapImage(px = 256): HTMLCanvasElement {
  const cv = document.createElement('canvas');
  cv.width = cv.height = px;
  const ctx = cv.getContext('2d')!;
  const img = ctx.createImageData(px, px);
  for (let j = 0; j < px; j++) {
    for (let i = 0; i < px; i++) {
      const x = (i / px - 0.5) * WORLD_SIZE, z = (j / px - 0.5) * WORLD_SIZE;
      const h = heightAt(x, z);
      let r: number, g: number, b: number;
      if (h < 0) { r = 70; g = 38; b = 22; }
      else if (h > 80) { const t = Math.min(1, (h - 80) / 100); r = 150 - 60 * t; g = 90 - 30 * t; b = 70 - 20 * t; }
      else { r = 90 + h; g = 120 + h * 0.6; b = 60; }
      const k = (j * px + i) * 4;
      img.data[k] = r; img.data[k + 1] = g; img.data[k + 2] = b; img.data[k + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return cv;
}
