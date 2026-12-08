import * as THREE from 'three';
import * as BufferGeometryUtils from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { fbm, noise2, smoothstep, lerp, mulberry32 } from './noise';
import { MESAS, RIVER, LAGUNA, POZA, MIRADOR, POI, WORLD_SIZE, TRAILS, TEK } from './layout';
import { createInstancedLOD, type LODController } from './lod';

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

/** Ponto mais próximo no eixo do rio Carrao/Churún para posicionar o áudio 3D da água corrente */
export function nearestRiverPoint(x: number, z: number): { x: number; z: number; dist: number } {
  let bestD = Infinity;
  let bestX = RIVER[0][0];
  let bestZ = RIVER[0][1];
  for (let i = 0; i < RIVER.length - 1; i++) {
    const [ax, az] = RIVER[i];
    const [bx, bz] = RIVER[i + 1];
    const dx = bx - ax;
    const dz = bz - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    const cx = ax + dx * t;
    const cz = az + dz * t;
    const d = Math.hypot(x - cx, z - cz);
    if (d < bestD) {
      bestD = d;
      bestX = cx;
      bestZ = cz;
    }
  }
  return { x: bestX, z: bestZ, dist: bestD };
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

  // Rio Tek / Kukenán, entre o Kukenán-tepui e o Roraima
  let dtek = Infinity;
  for (let i = 0; i < TEK.length - 1; i++) {
    dtek = Math.min(dtek, distToSegment(x, z, TEK[i][0], TEK[i][1], TEK[i + 1][0], TEK[i + 1][1]));
  }
  if (dtek < 22) h = Math.min(h, lerp(-1.4, h, smoothstep(3.2, 22, dtek)));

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
  sandstone: C(0xb46d54), sandstoneDark: C(0x352d36), quartz: C(0xdcb99c),
  topRock: C(0x393c42), topGreen: C(0x476634), jungle: C(0x215e24), jungle2: C(0x34752b),
  savanna: C(0xbda63f), savanna2: C(0x7ca236), beach: C(0xe8be92), riverbed: C(0x362215),
  trailSand: C(0xdcc7a1), jasper: C(0xc24326), algae: C(0x16161a),
};

export function buildTerrain(segments = 380): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(WORLD_SIZE, WORLD_SIZE, segments, segments);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(pos.count * 3);
  // aBiome: x = jungle/wet, y = sandy beach/twin-track trail, z = summit, w = jasper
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

    if (slope > 1.05) {
      // Paredões de arenito rosado/terracota com estratos marcados
      const band = 0.5 + 0.5 * Math.sin(y * 0.55 + n * 1.5);
      tmp.copy(COL.sandstone).lerp(COL.sandstoneDark, band * 0.62);
      if (n > 0.45) tmp.lerp(COL.quartz, 0.40);
    } else if (mi.s < 1.0) {
      bSummit = 1;
      tmp.copy(COL.topRock).lerp(COL.topGreen, smoothstep(-0.2, 0.6, n) * 0.72);
      tmp.lerp(COL.algae, smoothstep(0.0, 0.6, noise2(x * 0.16, z * 0.16)) * 0.65);
    } else if (y < 0.7) {
      bSand = smoothstep(-0.5, 0.7, y) * (dl < 125 ? 1 : 0.48);
      tmp.copy(COL.riverbed).lerp(COL.beach, smoothstep(-0.5, 0.7, y) * (dl < 125 ? 1 : 0.34));
      // Lecho de jaspe vermelho (Quebrada de Jaspe) no Carrao alto e bordas rochosas da cachoeira
      if ((z > 85 && z < 245 && dr < 18) || (Math.hypot(x - POI.waterfallX, z + 216) < 34)) {
        bJasper = 0.92;
        tmp.lerp(COL.jasper, 0.78 * (0.6 + 0.4 * Math.sin(x * 0.9 + z * 0.4 + n * 3)));
      }
    } else if (dl < 114 && y < 3.4) {
      bSand = 1 - smoothstep(1.5, 3.4, y);
      tmp.copy(COL.beach).lerp(COL.savanna, smoothstep(1.5, 3.4, y));
    } else {
      const wet = 1 - smoothstep(10, 56, Math.min(dr, dl - 85));
      const apron = mi.s < 1.42 ? 1 - smoothstep(1.0, 1.42, mi.s) : 0;
      bJungle = Math.min(1, wet * 0.88 + apron * 0.95);
      tmp.copy(COL.savanna).lerp(COL.savanna2, 0.5 + 0.5 * n);
      tmp.lerp(n > 0 ? COL.jungle : COL.jungle2, Math.min(1, wet + apron));
      if (slope > 0.58) tmp.lerp(COL.sandstoneDark, smoothstep(0.58, 1.05, slope) * 0.62);

      // Trilha realista de faixa dupla da Gran Sabana (duas trilhas arenosas ocre com faixa verde central — Ref. Foto 2)
      const dtr = distToTrail(x, z) + noise2(x * 0.28, z * 0.28) * 0.32;
      if (dtr < 3.4) {
        const outerTrack = (1 - smoothstep(1.75, 2.95, dtr)) * smoothstep(0.42, 1.15, dtr);
        const centerGrass = 1 - smoothstep(0.32, 0.95, dtr);
        bSand = Math.max(bSand, outerTrack * 0.92);
        tmp.lerp(COL.trailSand, outerTrack * 0.92);
        tmp.lerp(COL.savanna2, centerGrass * 0.55);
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
    roughness: 0.86,
    metalness: 0.03,
    flatShading: false,
  });

  // Shader PBR Procedural Avançado (Monte Roraima estriado + Quebrada de Jaspe úmida + Gran Sabana + Normais em View-Space)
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
}
float ridged2(vec2 p) {
  float n = fbm2(p);
  return 1.0 - abs(n * 2.0 - 1.0);
}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 wn = normalize(vWNormal);
        float detail_scale = 0.45;
        vec2 uv_world = vWPos.xz * detail_scale;
        float n_macro = fbm2(uv_world * 0.16);
        float n_micro = fbm2(uv_world * 1.45);
        float n_fine = noise2(uv_world.x * 6.4, uv_world.y * 6.4);
        float n_cracks = ridged2(uv_world * 3.8);

        // 1. Gran Sabana dourada + Selva de galeria verde-esmeralda (Ref. Foto 2)
        vec3 sand_color = vec3(0.76, 0.64, 0.45);
        vec3 cracked_earth = vec3(0.56, 0.43, 0.28);
        vec3 grass_color = vec3(0.24, 0.37, 0.11);
        vec3 lush_slope_color = vec3(0.14, 0.34, 0.12);
        vec3 dry_grass_color = vec3(0.56, 0.44, 0.15);
        vec3 ochre_hill = vec3(0.58, 0.34, 0.14);
        vec3 soil_color = vec3(0.35, 0.23, 0.15);

        float slope = clamp(wn.y, 0.0, 1.0);
        vec3 lavrado = mix(grass_color, dry_grass_color, smoothstep(0.24, 0.74, n_macro));
        // Colinas ocre-douradas nas cristas expostas da Gran Sabana
        lavrado = mix(lavrado, ochre_hill, smoothstep(6.0, 26.0, vWPos.y) * smoothstep(0.48, 0.84, n_macro) * 0.48);
        float erosion_vein = smoothstep(0.62, 0.88, fbm2(uv_world * 0.55 + vec2(n_macro * 1.8)));
        lavrado = mix(lavrado, soil_color, erosion_vein * (1.0 - slope) * 0.55);
        lavrado = mix(lavrado, lush_slope_color, smoothstep(10.0, 52.0, vWPos.y) * smoothstep(0.52, 0.86, slope) * 0.62);
        lavrado *= 0.80 + 0.36 * (n_micro * 0.62 + n_fine * 0.38);

        // 2. Solo arenoso de trilha / praia de quartzo rosado de Canaima com micro-fissuras e seixos
        float height_mask = smoothstep(0.45, 1.85, vWPos.y + (n_macro - 0.5) * 0.65);
        vec3 pinkQuartzSand = mix(sand_color, vec3(0.84, 0.67, 0.56), 0.45);
        vec3 sandBase = mix(cracked_earth, pinkQuartzSand, smoothstep(0.22, 0.76, n_cracks)) * (0.86 + 0.26 * n_micro + 0.10 * n_fine);
        // Escurecimento úmido tanínico na faixa imediata da linha d'água
        float wetShore = 1.0 - smoothstep(-0.2, 1.25, vWPos.y);
        sandBase *= mix(vec3(1.0), vec3(0.56, 0.46, 0.38), wetShore);
        vec3 ground_col = mix(sandBase, lavrado, height_mask);

        // Bioma úmido de selva, trilhas arenosas, jaspe vermelho molhado e topo enegrecido do tepuy
        vec3 junCol = mix(vec3(0.10, 0.25, 0.09), vec3(0.20, 0.37, 0.13), n_micro) * (0.82 + 0.34 * n_fine);
        ground_col = mix(ground_col, junCol, clamp(vBiome.x * height_mask * 0.84, 0.0, 1.0));
        ground_col = mix(ground_col, sandBase, clamp(vBiome.y * 0.86, 0.0, 1.0));

        // Quebrada de Jaspe: pedra lisa molhada vermelha-alaranjada com veios fluidos de quartzo
        float jasperVein = sin(vWPos.x * 1.35 + vWPos.z * 0.85 + fbm2(uv_world * 1.2) * 5.2) * 0.5 + 0.5;
        vec3 jasperCol = mix(vec3(0.46, 0.13, 0.08), vec3(0.84, 0.32, 0.16), smoothstep(0.25, 0.82, jasperVein));
        jasperCol = mix(jasperCol, vec3(0.94, 0.66, 0.45), smoothstep(0.84, 0.96, jasperVein) * 0.52);
        ground_col = mix(ground_col, jasperCol, clamp(vBiome.w, 0.0, 1.0));

        // Topo do Monte Roraima: arenito pré-cambriano enegrecido por cianobactérias + quartzo rosado + líquens
        float summitLichen = smoothstep(0.62, 0.86, fbm2(uv_world * 2.2));
        vec3 summitCol = mix(vec3(0.10, 0.095, 0.11), vec3(0.26, 0.20, 0.18), smoothstep(0.35, 0.72, n_micro)) * (0.78 + 0.38 * n_fine);
        summitCol = mix(summitCol, vec3(0.44, 0.48, 0.34), summitLichen * 0.40);
        ground_col = mix(ground_col, summitCol, clamp(vBiome.z, 0.0, 1.0));
        ground_col = mix(ground_col, diffuseColor.rgb, 0.14);

        // 3. Paredões Verticais Pré-Cambrianos do Monte Roraima & Auyán-tepui:
        // Arenito antigo avermelhado/rosado + crosta negra de cianobactérias + erosão milenar + musgos e líquens reais
        float horizCoord = vWPos.x * 0.72 + vWPos.z * 0.69;
        float rockGrain = fbm2(vec2(horizCoord * 0.58, vWPos.y * 0.30));
        float strata_wave = sin(vWPos.y * 2.55 + n_macro * 4.6 + rockGrain * 1.9) * 0.5 + 0.5;
        float sharpLedge = smoothstep(0.56, 0.91, strata_wave);

        // Colunas verticais estriadas, sulcos de erosão milenar e fendas profundas
        float fluteCols = ridged2(vec2(horizCoord * 0.16, vWPos.y * 0.012));
        float fineFlute = ridged2(vec2(horizCoord * 0.52, vWPos.y * 0.026));
        float erosionRill = smoothstep(0.58, 0.88, ridged2(vec2(horizCoord * 0.38, vWPos.y * 0.018)));
        float deepCrack = smoothstep(0.64, 0.89, fbm2(vec2(horizCoord * 0.32, vWPos.y * 0.022)));

        vec3 rockCharcoal = vec3(0.085, 0.08, 0.092);
        vec3 rockAncientRed = vec3(0.49, 0.25, 0.19);
        vec3 sandstonePink = vec3(0.76, 0.44, 0.31);
        vec3 sunlitQuartzite = vec3(0.88, 0.60, 0.42);
        vec3 coolValleyHaze = vec3(0.36, 0.41, 0.52);

        vec3 cliff_col = mix(rockCharcoal, rockAncientRed, smoothstep(0.20, 0.80, strata_wave) * 0.74 + fineFlute * 0.26);
        // Faixa superior do Roraima/Auyán-tepui expondo arenito rosado-avermelhado em luz lateral
        float upperSun = smoothstep(50.0, 150.0, vWPos.y) * smoothstep(0.26, 0.78, fluteCols);
        cliff_col = mix(cliff_col, sandstonePink, upperSun * 0.70);
        cliff_col = mix(cliff_col, sunlitQuartzite, upperSun * sharpLedge * 0.42);
        cliff_col *= 0.70 + 0.54 * rockGrain;

        // Oclusão ambiental (AO) em fendas milenares e escorrimentos negros verticais (chorreras)
        cliff_col *= 1.0 - deepCrack * 0.66 - erosionRill * 0.24;
        float drip = smoothstep(0.52, 0.86, fbm2(vec2(horizCoord * 0.24, vWPos.y * 0.011))) * smoothstep(32.0, 148.0, vWPos.y);
        cliff_col = mix(cliff_col, vec3(0.055, 0.055, 0.068), drip * 0.64);

        // Perspectiva aérea atmosférica natural no talude inferior das paredes monumentais
        float lowerApronHaze = smoothstep(14.0, 48.0, vWPos.y) * (1.0 - smoothstep(58.0, 118.0, vWPos.y));
        cliff_col = mix(cliff_col, coolValleyHaze, lowerApronHaze * 0.28 * (1.0 - upperSun * 0.6));

        // Musgo úmido verde-oliva e líquens crustosos reais (verde-sálvia e ocre-dourado) nas fendas e prateleiras
        float ledgeMoss = smoothstep(0.34, 0.72, slope) * smoothstep(0.40, 0.76, n_micro);
        cliff_col = mix(cliff_col, vec3(0.14, 0.30, 0.11), ledgeMoss * 0.64);
        float lichenNoise = fbm2(vec2(horizCoord * 1.15, vWPos.y * 0.75));
        float lichenMask = smoothstep(0.58, 0.82, lichenNoise) * smoothstep(0.18, 0.68, deepCrack + (1.0 - slope) * 0.35);
        vec3 lichenCol = mix(vec3(0.48, 0.54, 0.38), vec3(0.68, 0.56, 0.30), smoothstep(0.35, 0.75, n_fine));
        cliff_col = mix(cliff_col, lichenCol, lichenMask * 0.44);

        float rock_mask = smoothstep(0.46, 0.70, slope);
        diffuseColor.rgb = mix(cliff_col, ground_col, rock_mask);`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        // Rugosidade PBR física: jaspe, fendas úmidas e margens molhadas brilhantes (0.14-0.28) vs arenito/grama fosca
        vec3 rWn = normalize(vWNormal);
        float rSlope = clamp(rWn.y, 0.0, 1.0);
        float rMask = smoothstep(0.46, 0.70, rSlope);
        float rMicro = fbm2(vWPos.xz * 0.55);
        float wetMask = clamp(1.0 - smoothstep(-0.3, 1.35, vWPos.y), 0.0, 1.0);
        float jasperWet = clamp(vBiome.w, 0.0, 1.0);
        float dripWet = smoothstep(0.60, 0.88, fbm2(vec2((vWPos.x * 0.72 + vWPos.z * 0.69) * 0.24, vWPos.y * 0.011))) * (1.0 - rMask);
        float rockRough = mix(0.64, 0.92, rMicro) - wetMask * 0.38 - dripWet * 0.26;
        float groundRough = mix(0.82, 0.95, rMicro) - wetMask * 0.56 - jasperWet * 0.62;
        roughnessFactor = clamp(mix(rockRough, groundRough, rMask), 0.14, 0.96);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        // Perturbação de Normal de alto relevo corretamente transformada para View Space
        vec2 uv_n = vWPos.xz * 0.52;
        float eps = 0.035;
        float h_dx = fbm2((uv_n + vec2(eps, 0.0)) * 1.35) - fbm2((uv_n - vec2(eps, 0.0)) * 1.35);
        float h_dz = fbm2((uv_n + vec2(0.0, eps)) * 1.35) - fbm2((uv_n - vec2(0.0, eps)) * 1.35);

        float cliffFreq = vWPos.x * 0.72 + vWPos.z * 0.69;
        // Estrias verticais profundas + marcas de erosão + estratos horizontais nas falésias do Roraima
        float c_flute = (ridged2(vec2(cliffFreq * 0.44 + 0.04, vWPos.y * 0.035)) - ridged2(vec2(cliffFreq * 0.44 - 0.04, vWPos.y * 0.035))) * 1.48;
        float c_dx = (noise2(cliffFreq * 1.18 + 0.04, vWPos.y * 0.58) - noise2(cliffFreq * 1.18 - 0.04, vWPos.y * 0.58)) + c_flute;
        float c_strata = cos(vWPos.y * 2.55 + fbm2(uv_n * 0.16) * 4.6) * 0.36;
        float c_dy = (noise2(cliffFreq * 1.18, vWPos.y * 0.58 + 0.04) - noise2(cliffFreq * 1.18, vWPos.y * 0.58 - 0.04)) + c_strata;

        float cliffW = 1.0 - smoothstep(0.42, 0.72, clamp(normalize(vWNormal).y, 0.0, 1.0));
        vec3 worldBump = vec3(
          h_dx * 0.58 + c_dx * 0.90 * cliffW,
          c_dy * 0.82 * cliffW,
          h_dz * 0.58 + c_dx * 0.68 * cliffW
        );
        vec3 viewBump = (viewMatrix * vec4(worldBump, 0.0)).xyz;
        normal = normalize(normal + viewBump);`);
  };
  mat.customProgramCacheKey = () => 'sv-terrain-roraima-canaima-doc-v6';

  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.name = 'terreno';
  return mesh;
}

/**
 * Paredões rochosos (RockCliffs) 3D ao longo das faces verticais dos tepuis e afloramentos nas encostas/vales,
 * com estrias verticais de arenito Roraima, brilho terracota na hora dourada, musgo úmido e normais em view-space.
 */
export function buildRockCliffs(quality: 'alta' | 'baja', lod?: LODController): THREE.Group {
  const group = new THREE.Group();
  group.name = 'RockCliffs';
  const rnd = mulberry32(202605);

  // 1) Geometria 3D composta de contraforte / paredão rochoso estriado
  const buttressGeo = (() => {
    const parts: THREE.BufferGeometry[] = [];
    const tiers: [number, number, number, number, number, number][] = [
      [1.06, 1.34, 0.28, 0.14, 0.0, 0.04],
      [0.95, 1.08, 0.30, 0.41, -0.06, 0.02],
      [1.05, 0.93, 0.26, 0.67, 0.05, 0.06],
      [0.92, 1.02, 0.22, 0.89, -0.03, 0.0],
      [0.58, 0.74, 0.86, 0.43, 0.56, 0.16],
      [0.44, 0.58, 0.76, 0.38, -0.52, 0.14],
    ];
    for (const [rt, rb, h, yc, ox, oz] of tiers) {
      const cyl = new THREE.CylinderGeometry(rt, rb, h, 8, 3);
      cyl.scale(1.15, 1.0, 0.78);
      cyl.translate(ox, yc, oz);
      parts.push(cyl.toNonIndexed());
    }
    const merged = BufferGeometryUtils.mergeGeometries(parts)!;
    const p = merged.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const vx = p.getX(i), vy = p.getY(i), vz = p.getZ(i);
      const ang = Math.atan2(vz, vx);
      const fluteRib = Math.cos(ang * 7.0 + vy * 1.4) * 0.075;
      const ledge = Math.sin(vy * 24.0) * 0.065;
      const crag = Math.sin(vx * 5.2 + vy * 8.3) * Math.cos(vz * 5.6 - vy * 6.2) * 0.08;
      p.setXYZ(i, vx * (1 + ledge + crag + fluteRib), vy, vz * (1 + ledge * 0.8 - crag + fluteRib * 0.8));
    }
    merged.computeVertexNormals();
    return merged;
  })();

  // 2) Geometria 3D composta de afloramento rochoso de encosta/vale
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
      const strata = 1 + Math.sin(vy * 10.5 + vx * 2.4) * 0.10;
      p.setXYZ(i, vx * strata, vy, vz * strata);
    }
    merged.computeVertexNormals();
    return merged;
  })();

  // Material PBR de rocha Roraima para os paredões 3D e afloramentos
  const cliffMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.82,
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
        float nGrain = rcFbm(vec2(hCoord * 0.48, vCliffPos.y * 0.30));
        float strata = sin(vCliffPos.y * 2.5 + nMacro * 4.8) * 0.5 + 0.5;

        vec3 baseDark = vec3(0.17, 0.15, 0.21);
        vec3 warmQuartz = vec3(0.66, 0.42, 0.28);
        vec3 terracottaSun = vec3(0.90, 0.57, 0.38);
        vec3 coolBase = vec3(0.36, 0.41, 0.56);

        vec3 col = mix(baseDark, warmQuartz, smoothstep(0.28, 0.84, strata) * 0.80);
        float upperLift = smoothstep(50.0, 155.0, vCliffPos.y) * smoothstep(0.32, 0.80, nMacro);
        col = mix(col, terracottaSun, upperLift * 0.68);
        col *= 0.74 + 0.50 * nGrain;

        // Fendas verticais profundas (AO) e chorreras negras
        float crevice = smoothstep(0.66, 0.90, rcFbm(vec2(hCoord * 0.28, vCliffPos.y * 0.02)));
        col *= 1.0 - crevice * 0.62;
        float streak = smoothstep(0.58, 0.88, rcFbm(vec2(hCoord * 0.20, vCliffPos.y * 0.012))) * smoothstep(35.0, 145.0, vCliffPos.y);
        col = mix(col, vec3(0.06, 0.06, 0.09), streak * 0.58);

        // Bruma azul-violeta suave na base das grandes paredes
        float baseHaze = smoothstep(14.0, 48.0, vCliffPos.y) * (1.0 - smoothstep(56.0, 112.0, vCliffPos.y));
        col = mix(col, coolBase, baseHaze * 0.32 * (1.0 - upperLift * 0.6));

        // Musgo esmeralda denso nos topos, prateleiras e base úmida próxima à água
        float mossMask = smoothstep(0.50, 0.84, cn.y) * smoothstep(0.30, 0.72, nGrain);
        col = mix(col, vec3(0.14, 0.35, 0.12), mossMask * 0.78);
        diffuseColor.rgb *= col;`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        float rG = rcFbm(vec2(vCliffPos.x * 0.38 + vCliffPos.z * 0.38, vCliffPos.y * 0.26));
        float wetLow = 1.0 - smoothstep(0.0, 4.5, vCliffPos.y);
        roughnessFactor = clamp(mix(0.64, 0.92, rG) - wetLow * 0.42, 0.22, 0.95);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        float cf = vCliffPos.x * 0.68 + vCliffPos.z * 0.73;
        float bDx = rcNoise(vec2(cf * 1.15 + 0.04, vCliffPos.y * 0.52)) - rcNoise(vec2(cf * 1.15 - 0.04, vCliffPos.y * 0.52));
        float bDy = rcNoise(vec2(cf * 1.15, vCliffPos.y * 0.52 + 0.04)) - rcNoise(vec2(cf * 1.15, vCliffPos.y * 0.52 - 0.04));
        float strataBump = cos(vCliffPos.y * 2.5) * 0.26;
        vec3 wBump = vec3(bDx * 0.85, bDy * 0.75 + strataBump, bDx * 0.60);
        normal = normalize(normal + (viewMatrix * vec4(wBump, 0.0)).xyz);`);
  };
  cliffMat.customProgramCacheKey = () => 'sv-rock-cliffs-pbr-v2';

  // Geometrias simplificadas LOD1 / LOD2 para paredões e afloramentos distantes (Android FPS)
  const buttressL1 = (() => {
    const g = new THREE.CylinderGeometry(0.96, 1.24, 1.0, 5, 1);
    g.scale(1.18, 1.0, 0.80);
    g.translate(0, 0.5, 0);
    g.computeVertexNormals();
    return g;
  })();
  const buttressL2 = (() => {
    const g = new THREE.BoxGeometry(2.15, 1.0, 1.45);
    g.translate(0, 0.5, 0);
    g.computeVertexNormals();
    return g;
  })();
  const outcropL1 = (() => {
    const g = new THREE.DodecahedronGeometry(1.25, 0);
    g.scale(1.1, 0.72, 0.92);
    g.translate(0, 0.36, 0);
    g.computeVertexNormals();
    return g;
  })();
  const outcropL2 = (() => {
    const g = new THREE.OctahedronGeometry(1.18, 0);
    g.scale(1.1, 0.68, 0.92);
    g.translate(0, 0.34, 0);
    g.computeVertexNormals();
    return g;
  })();
  const farCliffMat = new THREE.MeshLambertMaterial({ color: 0x6a4f3f });

  // Posiciona os contrafortes 3D ao redor do perímetro das paredes dos 4 tepuis com LOD 3 níveis
  const dummy = new THREE.Object3D();
  const tint = new THREE.Color();
  const maxButtresses = quality === 'alta' ? 210 : 120;
  const buttressLOD = createInstancedLOD(maxButtresses, {
    lod0Geo: buttressGeo, lod0Mat: cliffMat,
    lod1Geo: buttressL1, lod1Mat: cliffMat,
    lod2Geo: buttressL2, lod2Mat: farCliffMat,
    distances: [210, 440, 880],
    castShadow: true, receiveShadow: true, useColor: true, name: 'LOD_CliffButtresses',
  });
  group.add(buttressLOD.group);
  lod?.register(buttressLOD);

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
      tint.setHSL(0.06 + (rnd() - 0.5) * 0.03, 0.22 + rnd() * 0.14, 0.88 + rnd() * 0.20);
      buttressLOD.setInstance(bCount, dummy.matrix, tint);
      bCount++;
    }
  }
  buttressLOD.finalize(bCount);

  // Posiciona afloramentos rochosos 3D nos taludes dos tepuis, encostas do Mirador e vales com LOD 3 níveis
  const maxOutcrops = quality === 'alta' ? 180 : 96;
  const outcropLOD = createInstancedLOD(maxOutcrops, {
    lod0Geo: outcropGeo, lod0Mat: cliffMat,
    lod1Geo: outcropL1, lod1Mat: cliffMat,
    lod2Geo: outcropL2, lod2Mat: farCliffMat,
    distances: [95, 220, 440],
    castShadow: true, receiveShadow: true, useColor: true, name: 'LOD_TalusOutcrops',
  });
  group.add(outcropLOD.group);
  lod?.register(outcropLOD);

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
    tint.setHSL(0.06 + (rnd() - 0.5) * 0.04, 0.20 + rnd() * 0.15, 0.84 + rnd() * 0.22);
    outcropLOD.setInstance(oCount, dummy.matrix, tint);
    oCount++;
  }
  outcropLOD.finalize(oCount);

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

