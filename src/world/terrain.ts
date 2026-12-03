import * as THREE from 'three';
import * as BufferGeometryUtils from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { fbm, noise2, smoothstep, lerp, mulberry32 } from './noise';
import { MESAS, RIVER, LAGUNA, POZA, MIRADOR, POI, WORLD_SIZE, TRAILS } from './layout';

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
  // sabana / selva ondulada con valles legibles, lomadas y micro-relieve natural (Sección 5)
  const ridge = Math.abs(noise2(x * 0.0085 - 4, z * 0.0085 + 9) - 0.5) * 4.2;
  let h = 3.2 + fbm(x * 0.0055 + 11, z * 0.0055 - 7, 4) * 9.5 + ridge + fbm(x * 0.028, z * 0.028, 3) * 1.55;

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
    if (s > 1.45) continue;
    const top = m.h + fbm(x * 0.04, z * 0.04, 3) * 5 + Math.max(0, noise2(x * 0.2, z * 0.2)) * 2.5;
    const apronTop = m.h * (m.apron ?? 0.32);
    let hm: number;
    if (s < 1) hm = top;
    else if (s < 1.035) hm = lerp(top, apronTop, smoothstep(1, 1.035, s));
    else {
      hm = lerp(apronTop, h, Math.pow(smoothstep(1.035, 1.45, s), 0.72));
      // talud escalonado con costillas de erosión (estratos más duros forman cornisas)
      const step = 5.5;
      const rib = (noise2(ang * 12 + i * 5, s * 10) - 0.5) * 2.4 * (1 - smoothstep(1.04, 1.42, s));
      hm = lerp(hm, Math.floor(hm / step) * step + step * smoothstep(0.62, 1, (hm % step) / step), 0.58) + rib;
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

  // borde del mundo: anillo de colinas naturales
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
  // aBiome: x = jungle/wet, y = beach/sand, z = summit, w = trail/jasper
  const biome = new Float32Array(pos.count * 4);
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
    let bJungle = 0, bSand = 0, bSummit = 0, bJasper = 0;

    if (slope > 1.1) {
      // paredes de arenisca rosada con estratos
      const band = 0.5 + 0.5 * Math.sin(y * 0.55 + n * 1.5);
      tmp.copy(COL.sandstone).lerp(COL.sandstoneDark, band * 0.65);
      if (n > 0.55) tmp.lerp(COL.quartz, 0.35);
    } else if (mi.s < 1.0) {
      bSummit = 1;
      tmp.copy(COL.topRock).lerp(COL.topGreen, smoothstep(-0.2, 0.6, n) * 0.7);
      // arenisca oscura cubierta de algas negras
      tmp.lerp(COL.algae, smoothstep(0.0, 0.6, noise2(x * 0.16, z * 0.16)) * 0.65);
    } else if (y < 0.6) {
      bSand = smoothstep(-0.5, 0.6, y) * (dl < 120 ? 1 : 0.45);
      tmp.copy(COL.riverbed).lerp(COL.beach, smoothstep(-0.5, 0.6, y) * (dl < 120 ? 1 : 0.3));
      // lecho de jaspe rojo (como la Quebrada de Jaspe) en el Carrao alto
      if (z > 90 && z < 240 && dr < 16) {
        bJasper = 0.85;
        tmp.lerp(COL.jasper, 0.75 * (0.6 + 0.4 * Math.sin(x * 0.9 + z * 0.4 + n * 3)));
      }
    } else if (dl < 112 && y < 3.2) {
      bSand = 1 - smoothstep(1.5, 3.2, y);
      tmp.copy(COL.beach).lerp(COL.savanna, smoothstep(1.5, 3.2, y));
    } else {
      const wet = 1 - smoothstep(10, 55, Math.min(dr, dl - 85));
      const apron = mi.s < 1.4 ? 1 - smoothstep(1.0, 1.4, mi.s) : 0;
      bJungle = Math.min(1, wet * 0.85 + apron * 0.95);
      tmp.copy(COL.savanna).lerp(COL.savanna2, 0.5 + 0.5 * n);
      tmp.lerp(n > 0 ? COL.jungle : COL.jungle2, Math.min(1, wet + apron));
      if (slope > 0.6) tmp.lerp(COL.sandstoneDark, smoothstep(0.6, 1.1, slope) * 0.6);
      const dtr = distToTrail(x, z) + noise2(x * 0.3, z * 0.3) * 0.4;
      if (dtr < 2.6) {
        const trK = 1 - smoothstep(1.0, 2.6, dtr);
        bSand = Math.max(bSand, trK * 0.55);
        tmp.lerp(COL.trail, trK);
      }
    }
    colors[i * 3] = tmp.r; colors[i * 3 + 1] = tmp.g; colors[i * 3 + 2] = tmp.b;
    biome[i * 4] = bJungle; biome[i * 4 + 1] = bSand; biome[i * 4 + 2] = bSummit; biome[i * 4 + 3] = bJasper;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('aBiome', new THREE.BufferAttribute(biome, 4));
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.88,
    metalness: 0.02,
    flatShading: false,
  });

  // Seções 2.1 e 5 — Shader Procedural PBR de Terreno com variação de rugosidade, detalhes de erosão
  // e compatibilidade total com WebGL mobile e desktop (zero samplers extras).
  mat.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
attribute vec4 aBiome;
varying vec3 vWPos;
varying vec3 vWNormal;
varying vec4 vBiome;`)
      .replace('#include <worldpos_vertex>', `#include <worldpos_vertex>
vWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
vWNormal = normalize(mat3(modelMatrix) * objectNormal);
vBiome = aBiome;`);

    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec3 vWPos;
varying vec3 vWNormal;
varying vec4 vBiome;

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
}
float fbm2(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * noise2(p.x, p.y);
    p = p * 2.04 + vec2(13.7, 7.1);
    a *= 0.5;
  }
  return v;
}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 wn = normalize(vWNormal);
        float detail_scale = 0.45;
        vec2 uv_world = vWPos.xz * detail_scale;
        float n_macro = fbm2(uv_world * 0.18);
        float n_micro = fbm2(uv_world * 1.4);
        float n_fine = noise2(uv_world.x * 5.2, uv_world.y * 5.2);

        // 1. Mistura de Grama do Lavrado e Encostas Verdes do Monte Roraima (Seções 2 e 5)
        vec3 sand_color = vec3(0.66, 0.55, 0.37);
        vec3 grass_color = vec3(0.22, 0.35, 0.13);
        vec3 lush_slope_color = vec3(0.18, 0.38, 0.14);
        vec3 dry_grass_color = vec3(0.44, 0.39, 0.17);
        vec3 soil_color = vec3(0.36, 0.25, 0.18);
        vec3 rock_color = vec3(0.20, 0.17, 0.16);
        vec3 rock_highlight = vec3(0.56, 0.39, 0.26);
        float grass_start_height = 1.1;
        float rock_slope_threshold = 0.62;

        float slope = clamp(wn.y, 0.0, 1.0);
        vec3 lavrado = mix(grass_color, dry_grass_color, smoothstep(0.28, 0.76, n_macro));
        // Variação natural de solo exposto e vegetação de encosta
        float erosion_vein = smoothstep(0.64, 0.88, fbm2(uv_world * 0.55 + vec2(n_macro * 1.8)));
        lavrado = mix(lavrado, soil_color, erosion_vein * (1.0 - slope) * 0.55);
        lavrado = mix(lavrado, lush_slope_color, smoothstep(8.0, 48.0, vWPos.y) * smoothstep(0.55, 0.88, slope) * 0.65);
        lavrado *= 0.84 + 0.32 * (n_micro * 0.68 + n_fine * 0.32);

        // 2. Transição Areia / Margem de Rio por Altura
        float height_mask = smoothstep(grass_start_height - 0.6, grass_start_height + 0.8, vWPos.y + (n_macro - 0.5) * 0.7);
        vec3 sandBase = sand_color * (0.88 + 0.24 * n_micro + 0.08 * n_fine);
        vec3 ground_col = mix(sandBase, lavrado, height_mask);

        // Integração com bioma úmido de selva, jaspe e topo do tepui
        vec3 junCol = mix(vec3(0.15, 0.33, 0.12), vec3(0.27, 0.44, 0.16), n_micro) * (0.85 + 0.3 * n_fine);
        ground_col = mix(ground_col, junCol, clamp(vBiome.x * height_mask * 0.78, 0.0, 1.0));
        ground_col = mix(ground_col, sandBase, clamp(vBiome.y * 0.65, 0.0, 1.0));
        vec3 jasperCol = mix(vec3(0.62, 0.20, 0.13), vec3(0.86, 0.35, 0.22), n_micro);
        ground_col = mix(ground_col, jasperCol, clamp(vBiome.w, 0.0, 1.0));
        vec3 summitCol = mix(vec3(0.21, 0.22, 0.24), vec3(0.32, 0.42, 0.25), smoothstep(0.40, 0.75, n_micro)) * (0.82 + 0.32 * n_fine);
        ground_col = mix(ground_col, summitCol, clamp(vBiome.z, 0.0, 1.0));
        ground_col = mix(ground_col, diffuseColor.rgb, 0.20);

        // 3. Rocha Estratificada de Tepui nas Encostas Íngremes com Erosão e Musgo
        float horizCoord = vWPos.x * 0.72 + vWPos.z * 0.69;
        float rockGrain = fbm2(vec2(horizCoord * 0.45, vWPos.y * 0.22));
        float strata_wave = sin(vWPos.y * 2.8 + n_macro * 4.0) * 0.5 + 0.5;
        vec3 cliff_col = mix(rock_color, rock_highlight, smoothstep(0.35, 0.85, strata_wave) * 0.72);
        cliff_col *= 0.76 + 0.48 * rockGrain;

        // Colunas verticais de quartzo, fendas profundas, realce solar âmbar e chorreras negras do Roraima
        float flute = fbm2(vec2(horizCoord * 0.12, vWPos.y * 0.008));
        float deepCrack = smoothstep(0.68, 0.90, fbm2(vec2(horizCoord * 0.28, vWPos.y * 0.018)));
        float upperSun = smoothstep(48.0, 150.0, vWPos.y) * smoothstep(0.38, 0.78, flute);
        cliff_col = mix(cliff_col, cliff_col * vec3(1.28, 1.06, 0.84) + vec3(0.24, 0.15, 0.08), upperSun * 0.64);
        cliff_col *= 1.0 - deepCrack * 0.62;
        float drip = smoothstep(0.56, 0.88, fbm2(vec2(horizCoord * 0.22, vWPos.y * 0.01))) * smoothstep(40.0, 145.0, vWPos.y);
        cliff_col = mix(cliff_col, vec3(0.06, 0.06, 0.07), drip * 0.62);
        // Musgo esmeralda nas prateleiras rochosas intermediárias
        float ledgeMoss = smoothstep(0.45, 0.72, slope) * smoothstep(0.52, 0.82, n_micro);
        cliff_col = mix(cliff_col, vec3(0.20, 0.36, 0.15), ledgeMoss * 0.48);

        float rock_mask = smoothstep(rock_slope_threshold - 0.14, rock_slope_threshold + 0.08, slope);
        diffuseColor.rgb = mix(cliff_col, ground_col, rock_mask);`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        // Variação PBR de rugosidade entre pedra estratificada, solo úmido, jaspe e vegetação (Seção 5)
        vec3 rWn = normalize(vWNormal);
        float rSlope = clamp(rWn.y, 0.0, 1.0);
        float rMask = smoothstep(0.48, 0.70, rSlope);
        float rMicro = fbm2(vWPos.xz * 0.55);
        float rockRough = mix(0.68, 0.92, rMicro);
        float groundRough = mix(0.84, 0.96, rMicro) - vBiome.w * 0.22 - clamp(1.0 - smoothstep(-0.5, 1.2, vWPos.y), 0.0, 1.0) * 0.18;
        roughnessFactor = clamp(mix(rockRough, groundRough, rMask), 0.45, 0.98);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        // 4. Perturbação de Normal para relevo visual FBM e erosão rochosa
        vec2 uv_n = vWPos.xz * 0.45;
        float h_dx = fbm2((uv_n + vec2(0.03, 0.0)) * 1.2) - fbm2((uv_n - vec2(0.03, 0.0)) * 1.2);
        float h_dz = fbm2((uv_n + vec2(0.0, 0.03)) * 1.2) - fbm2((uv_n - vec2(0.0, 0.03)) * 1.2);
        float cliffFreq = vWPos.x * 0.72 + vWPos.z * 0.69;
        float c_dx = noise2(cliffFreq * 0.9 + 0.04, vWPos.y * 0.45) - noise2(cliffFreq * 0.9 - 0.04, vWPos.y * 0.45);
        float c_dy = noise2(cliffFreq * 0.9, vWPos.y * 0.45 + 0.04) - noise2(cliffFreq * 0.9, vWPos.y * 0.45 - 0.04);
        float cliffW = 1.0 - smoothstep(0.45, 0.72, clamp(normalize(vWNormal).y, 0.0, 1.0));
        normal = normalize(normal + vec3(h_dx * 0.38 + c_dx * 0.48 * cliffW, c_dy * 0.48 * cliffW, h_dz * 0.38));`);
  };
  mat.customProgramCacheKey = () => 'sv-terrain-roraima-procedural-fbm-v4';

  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.name = 'terreno';
  return mesh;
}

/**
 * Seções 3 e 5 do Guia de Realismo 2.5D:
 * Paredões rochosos (RockCliffs) como malhas 3D separadas ao longo das faces verticais dos tepuis
 * e afloramentos rochosos nas encostas/vales, com materiais PBR de arenito estratificado,
 * variação de rugosidade, fendas de erosão e musgo nas cornisas.
 */
export function buildRockCliffs(quality: 'alta' | 'baja'): THREE.Group {
  const group = new THREE.Group();
  group.name = 'RockCliffs';
  const rnd = mulberry32(202605);

  // 1) Geometria 3D composta de contraforte / paredão rochoso (5 blocos estratificados + cornisa superior)
  const buttressGeo = (() => {
    const parts: THREE.BufferGeometry[] = [];
    const tiers: [number, number, number, number, number, number][] = [
      // [rxTop, rxBot, h, yCenter, offX, offZ]
      [1.05, 1.32, 0.28, 0.14, 0.0, 0.04],
      [0.96, 1.08, 0.30, 0.41, -0.06, 0.02],
      [1.04, 0.94, 0.26, 0.67, 0.05, 0.06],
      [0.92, 1.02, 0.22, 0.89, -0.03, 0.0],
      // Coluna lateral de quartzo acoplada para quebrar repetição
      [0.58, 0.72, 0.82, 0.41, 0.56, 0.16],
    ];
    for (const [rt, rb, h, yc, ox, oz] of tiers) {
      const cyl = new THREE.CylinderGeometry(rt, rb, h, 7, 2);
      cyl.scale(1.15, 1.0, 0.78);
      cyl.translate(ox, yc, oz);
      parts.push(cyl.toNonIndexed());
    }
    const merged = BufferGeometryUtils.mergeGeometries(parts)!;
    const p = merged.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const vx = p.getX(i), vy = p.getY(i), vz = p.getZ(i);
      const ledge = Math.sin(vy * 22.0) * 0.065;
      const crag = Math.sin(vx * 4.7 + vy * 8.3) * Math.cos(vz * 5.1 - vy * 6.2) * 0.085;
      p.setXYZ(i, vx * (1 + ledge + crag), vy, vz * (1 + ledge * 0.8 - crag));
    }
    merged.computeVertexNormals();
    return merged;
  })();

  // 2) Geometria 3D composta de afloramento rochoso de encosta/vale (4 blocos escalonados)
  const outcropGeo = (() => {
    const parts: THREE.BufferGeometry[] = [];
    const blocks: [number, number, number, number, number, number][] = [
      [1.2, 0.75, 0.0, 0.32, 0.0, 1.0],
      [0.82, 0.92, 0.55, 0.42, 0.28, 0.85],
      [0.74, 0.62, -0.52, 0.26, -0.24, 0.95],
      [0.95, 0.36, 0.08, 0.72, -0.05, 1.15],
    ];
    for (const [r, sy, ox, oy, oz, sx] of blocks) {
      const g = new THREE.DodecahedronGeometry(r, 1);
      g.scale(sx, sy, 0.88);
      g.translate(ox, oy, oz);
      parts.push(g.toNonIndexed());
    }
    const merged = BufferGeometryUtils.mergeGeometries(parts)!;
    const p = merged.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const vx = p.getX(i), vy = p.getY(i), vz = p.getZ(i);
      const strata = 1 + Math.sin(vy * 9.5 + vx * 2.2) * 0.09;
      p.setXYZ(i, vx * strata, vy, vz * strata);
    }
    merged.computeVertexNormals();
    return merged;
  })();

  // Material PBR de rocha Roraima para os paredões 3D e afloramentos
  const cliffMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.84,
    metalness: 0.03,
    flatShading: false,
  });
  cliffMat.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vCliffPos;\nvarying vec3 vCliffNrm;')
      .replace('#include <worldpos_vertex>', `#include <worldpos_vertex>
#ifdef USE_INSTANCING
vCliffPos = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
vCliffNrm = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * objectNormal);
#else
vCliffPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
vCliffNrm = normalize(mat3(modelMatrix) * objectNormal);
#endif`);

    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec3 vCliffPos;
varying vec3 vCliffNrm;
float rcHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
float rcNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(rcHash(i), rcHash(i + vec2(1.0, 0.0)), u.x),
             mix(rcHash(i + vec2(0.0, 1.0)), rcHash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float rcFbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) { v += a * rcNoise(p); p = p * 2.03 + vec2(11.3, 5.7); a *= 0.5; }
  return v;
}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 cn = normalize(vCliffNrm);
        float hCoord = vCliffPos.x * 0.68 + vCliffPos.z * 0.73;
        float nMacro = rcFbm(vec2(hCoord * 0.08, vCliffPos.y * 0.04));
        float nGrain = rcFbm(vec2(hCoord * 0.42, vCliffPos.y * 0.26));
        float strata = sin(vCliffPos.y * 2.6 + nMacro * 4.5) * 0.5 + 0.5;

        vec3 baseDark = vec3(0.20, 0.17, 0.16);
        vec3 warmQuartz = vec3(0.62, 0.43, 0.29);
        vec3 sunAmber = vec3(0.78, 0.54, 0.36);
        vec3 col = mix(baseDark, warmQuartz, smoothstep(0.32, 0.84, strata) * 0.78);
        col = mix(col, sunAmber, smoothstep(45.0, 155.0, vCliffPos.y) * smoothstep(0.38, 0.80, nMacro) * 0.52);
        col *= 0.76 + 0.46 * nGrain;

        // Fendas de erosão e chorreras verticais escuras
        float crevice = smoothstep(0.68, 0.90, rcFbm(vec2(hCoord * 0.26, vCliffPos.y * 0.02)));
        col *= 1.0 - crevice * 0.58;
        float streak = smoothstep(0.58, 0.88, rcFbm(vec2(hCoord * 0.20, vCliffPos.y * 0.012))) * smoothstep(35.0, 145.0, vCliffPos.y);
        col = mix(col, vec3(0.06, 0.06, 0.07), streak * 0.60);

        // Musgo e vegetação rupestre nos topos e cornisas horizontais
        float mossMask = smoothstep(0.58, 0.86, cn.y) * smoothstep(0.35, 0.75, nGrain);
        col = mix(col, vec3(0.20, 0.36, 0.14), mossMask * 0.72);
        diffuseColor.rgb *= col;`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        float rG = rcFbm(vec2(vCliffPos.x * 0.35 + vCliffPos.z * 0.35, vCliffPos.y * 0.25));
        roughnessFactor = clamp(mix(0.68, 0.94, rG), 0.55, 0.96);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        float cf = vCliffPos.x * 0.68 + vCliffPos.z * 0.73;
        float bDx = rcNoise(vec2(cf * 0.95 + 0.04, vCliffPos.y * 0.48)) - rcNoise(vec2(cf * 0.95 - 0.04, vCliffPos.y * 0.48));
        float bDy = rcNoise(vec2(cf * 0.95, vCliffPos.y * 0.48 + 0.04)) - rcNoise(vec2(cf * 0.95, vCliffPos.y * 0.48 - 0.04));
        normal = normalize(normal + vec3(bDx * 0.46, bDy * 0.46, bDx * 0.25));`);
  };
  cliffMat.customProgramCacheKey = () => 'sv-rock-cliffs-pbr-v1';

  // Posiciona os contrafortes 3D ao redor do perímetro das paredes dos 4 tepuis
  const dummy = new THREE.Object3D();
  const tint = new THREE.Color();
  const maxButtresses = quality === 'alta' ? 210 : 120;
  const buttresses = new THREE.InstancedMesh(buttressGeo, cliffMat, maxButtresses);
  buttresses.castShadow = true;
  buttresses.receiveShadow = true;
  buttresses.name = 'CliffButtresses';

  let bCount = 0;
  for (let mIdx = 0; mIdx < MESAS.length; mIdx++) {
    const m = MESAS[mIdx];
    const steps = mIdx === 0 ? (quality === 'alta' ? 96 : 56) : (quality === 'alta' ? 36 : 20);
    const c = Math.cos(m.rot), sn = Math.sin(m.rot);
    for (let i = 0; i < steps && bCount < maxButtresses; i++) {
      const th = (i / steps) * Math.PI * 2 + (rnd() - 0.5) * 0.035;
      const cs = Math.cos(th), sv = Math.sin(th);
      const sWall = 1.005 + (rnd() - 0.5) * 0.018;
      const lx = Math.sign(cs) * Math.sqrt(Math.abs(cs)) * m.rx * sWall;
      const lz = Math.sign(sv) * Math.sqrt(Math.abs(sv)) * m.rz * sWall;
      const wx = m.x + c * lx + sn * lz;
      const wz = m.z - sn * lx + c * lz;

      // Respeita abertura limpa para La Rampa e para a queda do Salto Ángel
      if (mIdx === 0) {
        if (rampInfo(wx, wz).d < 12.5) continue;
        if (Math.abs(wx - POI.waterfallX) < 13 && wz > m.z) continue;
      }

      const apronY = Math.max(heightAt(wx, wz) * 0.35, m.h * (m.apron ?? 0.24) * 0.82);
      const cliffH = Math.max(28, m.h - apronY + 1.5);
      const widthSc = (mIdx === 0 ? 11.5 : 8.5) * (0.78 + rnd() * 0.52);
      const depthSc = (mIdx === 0 ? 8.0 : 6.2) * (0.8 + rnd() * 0.45);
      const outYaw = Math.atan2(wx - m.x, wz - m.z) + (rnd() - 0.5) * 0.35;

      dummy.position.set(wx, apronY - 2.0, wz);
      dummy.rotation.set((rnd() - 0.5) * 0.04, outYaw, (rnd() - 0.5) * 0.04);
      dummy.scale.set(widthSc, cliffH, depthSc);
      dummy.updateMatrix();
      buttresses.setMatrixAt(bCount, dummy.matrix);
      tint.setHSL(0.06 + (rnd() - 0.5) * 0.03, 0.22 + rnd() * 0.14, 0.88 + rnd() * 0.20);
      buttresses.setColorAt(bCount, tint);
      bCount++;
    }
  }
  buttresses.count = bCount;
  buttresses.instanceMatrix.needsUpdate = true;
  if (buttresses.instanceColor) buttresses.instanceColor.needsUpdate = true;
  buttresses.computeBoundingSphere();
  group.add(buttresses);

  // Posiciona afloramentos rochosos 3D nos taludes dos tepuis, encostas do Mirador e vales
  const maxOutcrops = quality === 'alta' ? 180 : 96;
  const outcrops = new THREE.InstancedMesh(outcropGeo, cliffMat, maxOutcrops);
  outcrops.castShadow = true;
  outcrops.receiveShadow = true;
  outcrops.name = 'TalusOutcrops';

  let oCount = 0, tries = 0;
  while (oCount < maxOutcrops && tries < maxOutcrops * 25) {
    tries++;
    const x = (rnd() - 0.5) * WORLD_SIZE * 0.88;
    const z = (rnd() - 0.5) * WORLD_SIZE * 0.88;
    const mi = mesaInfo(x, z);
    const inTalus = mi.s > 1.035 && mi.s < 1.38;
    const nearMiradorSlope = Math.hypot(x - MIRADOR.x, z - MIRADOR.z) > 14 && Math.hypot(x - MIRADOR.x, z - MIRADOR.z) < 56;
    const inSavannaRidge = slopeAt(x, z, 1.5) > 0.34 && slopeAt(x, z, 1.5) < 0.95;
    if (!inTalus && !nearMiradorSlope && !inSavannaRidge) continue;
    if (distToTrail(x, z) < 5.0 || rampInfo(x, z).d < 11.0 || distToRiver(x, z) < 11.0) continue;
    if (Math.hypot(x - POI.start.x, z - POI.start.z) < 16 || Math.hypot(x - POI.nayara.x, z - POI.nayara.z) < 12) continue;

    const y = heightAt(x, z);
    if (y < 1.2 || y > 135) continue;
    const sc = inTalus ? 2.6 + rnd() * 4.8 : 1.4 + rnd() * 2.8;
    dummy.position.set(x, y - sc * 0.22, z);
    dummy.rotation.set((rnd() - 0.5) * 0.18, rnd() * Math.PI * 2, (rnd() - 0.5) * 0.18);
    dummy.scale.set(sc * (0.85 + rnd() * 0.35), sc * (0.7 + rnd() * 0.45), sc * (0.85 + rnd() * 0.35));
    dummy.updateMatrix();
    outcrops.setMatrixAt(oCount, dummy.matrix);
    tint.setHSL(0.06 + (rnd() - 0.5) * 0.04, 0.20 + rnd() * 0.15, 0.84 + rnd() * 0.22);
    outcrops.setColorAt(oCount, tint);
    oCount++;
  }
  outcrops.count = oCount;
  outcrops.instanceMatrix.needsUpdate = true;
  if (outcrops.instanceColor) outcrops.instanceColor.needsUpdate = true;
  outcrops.computeBoundingSphere();
  group.add(outcrops);

  return group;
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

