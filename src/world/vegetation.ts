import * as THREE from 'three';
import * as BufferGeometryUtils from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { heightAt, slopeAt, mesaInfo, distToRiver, distToTrail } from './terrain';
import { mulberry32, noise2 } from './noise';
import { WORLD_SIZE, LAGUNA, MIRADOR, POI } from './layout';
import { createInstancedLOD, type InstancedLODLayer, type LODController } from './lod';
import { getPalmFrondTexture, getBarkTexture } from './proceduralTextures';

/** Perturba vértices de uma copa foliar para quebrar qualquer aspecto esférico repetitivo. */
function sculptFoliageCluster(g: THREE.BufferGeometry, seedOff: number, amp = 0.18) {
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const vx = p.getX(i), vy = p.getY(i), vz = p.getZ(i);
    const wave =
      Math.sin(vx * 2.7 + seedOff) * Math.cos(vz * 2.5 - seedOff * 0.7) * amp +
      Math.sin(vy * 3.4 + vx * 1.9) * (amp * 0.55);
    const flatBottom = vy < 0 ? 0.74 : 1.0;
    p.setXYZ(i, vx * (1 + wave), vy * flatBottom * (1 + wave * 0.6), vz * (1 - wave * 0.8));
  }
}

/** 1) Espécie 1 — Moriche / Palmeira Tropical (Ref. Foto 1): tronco anelado curvo e 14 frondes plumosas arqueadas com alpha-cutout. */
function moricheGeometry() {
  const trunkParts: THREE.BufferGeometry[] = [];
  const segs = 6;
  const segH = 1.75;
  for (let s = 0; s < segs; s++) {
    const t0 = s / segs;
    const t1 = (s + 1) / segs;
    const rBot = 0.34 - t0 * 0.14 + (s === 0 ? 0.08 : 0);
    const rTop = 0.34 - t1 * 0.14;
    const g = new THREE.CylinderGeometry(rTop, rBot, segH + 0.08, 7);
    const leanX = Math.sin(t0 * Math.PI * 0.75) * 0.52;
    g.translate(leanX, s * segH + segH * 0.5, 0);
    trunkParts.push(g.toNonIndexed());
  }
  const fruit = new THREE.DodecahedronGeometry(0.42, 0);
  fruit.scale(1.0, 0.75, 1.0);
  fruit.translate(0.42, 10.1, 0);
  trunkParts.push(fruit.toNonIndexed());
  const trunk = BufferGeometryUtils.mergeGeometries(trunkParts)!;

  // Frondes tropicais arqueadas em plano subdividido com UVs preservados para a textura de folíolos
  const leaves: THREE.BufferGeometry[] = [];
  const makeArchedFrond = (angle: number, pitch: number, len: number, width: number, yOff: number, archAmt: number) => {
    const fg = new THREE.PlaneGeometry(width, len, 2, 5);
    fg.translate(0, len * 0.5, 0); // base em y=0, ponta em y=len (UV v=0 na base, v=1 na ponta)
    const p = fg.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const vx = p.getX(i);
      const vy = p.getY(i);
      const t = vy / len; // 0..1
      // Curva natural para fora (Z) e arqueamento suave para baixo (Y) na ponta
      const outZ = t * len * Math.cos(pitch);
      const upY = t * len * Math.sin(pitch) - t * t * archAmt * len;
      // Leve dobra em V ao longo da ráquis central para dar volume real 3D à folha
      const vFold = -Math.abs(vx) * 0.24 * (0.4 + 0.6 * t);
      p.setXYZ(i, vx, upY + vFold, outZ);
    }
    fg.rotateY(angle);
    fg.translate(0.42, yOff, 0);
    leaves.push(fg.toNonIndexed());
  };

  // Coroa inferior arqueada (9 frondes longas)
  for (let i = 0; i < 9; i++) {
    makeArchedFrond((i / 9) * Math.PI * 2, 0.36 + (i % 2) * 0.14, 4.9, 2.25, 10.35, 0.56);
  }
  // Coroa superior erguida (5 frondes jovens pegando luz solar)
  for (let i = 0; i < 5; i++) {
    makeArchedFrond((i / 5) * Math.PI * 2 + 0.35, 0.88 + (i % 2) * 0.10, 3.85, 1.85, 10.65, 0.42);
  }
  const crown = BufferGeometryUtils.mergeGeometries(leaves)!;
  crown.computeVertexNormals();

  // LOD1 (média distância): tronco 5 lados + 6 frondes arqueadas simples
  const trunkL1 = new THREE.CylinderGeometry(0.20, 0.38, 10.4, 5, 1);
  trunkL1.translate(0.24, 5.2, 0);
  const frondsL1: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 6; i++) {
    const fg = new THREE.PlaneGeometry(2.3, 4.6, 1, 3);
    fg.translate(0, 2.3, 0);
    const p = fg.attributes.position as THREE.BufferAttribute;
    for (let j = 0; j < p.count; j++) {
      const t = p.getY(j) / 4.6;
      p.setXYZ(j, p.getX(j), t * 1.4 - t * t * 2.4, t * 4.2);
    }
    fg.rotateY((i / 6) * Math.PI * 2);
    fg.translate(0.36, 10.4, 0);
    frondsL1.push(fg.toNonIndexed());
  }
  const crownL1 = BufferGeometryUtils.mergeGeometries(frondsL1)!;
  crownL1.computeVertexNormals();

  // LOD2 (longa distância): silhueta ultra-leve (~12 triângulos)
  const trunkL2 = new THREE.CylinderGeometry(0.20, 0.36, 10.2, 4, 1);
  trunkL2.translate(0.18, 5.1, 0);
  const crownL2 = new THREE.OctahedronGeometry(3.4, 0);
  crownL2.scale(1.2, 0.50, 1.2);
  crownL2.translate(0.32, 10.3, 0);
  crownL2.computeVertexNormals();

  return { trunk, crown, trunkL1, crownL1, trunkL2, crownL2 };
}

/** 7) Cipós / Lianas pendentes de selva tropical (Ref. Foto 1) para emoldurar copas próximas à água e cachoeira. */
function lianaGeometry() {
  const parts: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 3; i++) {
    const ox = (i - 1) * 0.58;
    const oz = (i % 2 === 0 ? 1 : -1) * 0.32;
    const len = 4.2 + (i % 2) * 1.5;
    const vine = new THREE.PlaneGeometry(0.26, len, 1, 6);
    const p = vine.attributes.position as THREE.BufferAttribute;
    for (let j = 0; j < p.count; j++) {
      const vy = p.getY(j);
      const t = 0.5 - vy / len; // 0 topo, 1 ponta pendente
      p.setX(j, p.getX(j) + Math.sin(t * 6.0 + i * 2.1) * 0.16);
      p.setZ(j, Math.cos(t * 5.0 + i * 1.4) * 0.14);
    }
    vine.translate(ox, -len * 0.5, oz);
    parts.push(vine.toNonIndexed());
  }
  const merged = BufferGeometryUtils.mergeGeometries(parts)!;
  merged.computeVertexNormals();
  return merged;
}

/** 2) Espécie 2 — Árvore de Selva de Galeria (Ceiba / Copaíba): raízes tabulares, galhos e copa orgânica assimétrica. */
function jungleTreeGeometry() {
  const trunkParts: THREE.BufferGeometry[] = [];
  const main = new THREE.CylinderGeometry(0.30, 0.60, 7.4, 7);
  main.translate(0, 3.7, 0);
  trunkParts.push(main.toNonIndexed());

  for (let r = 0; r < 3; r++) {
    const root = new THREE.ConeGeometry(0.46, 2.3, 4);
    root.rotateZ(0.40);
    root.translate(0.56, 0.95, 0);
    root.rotateY((r / 3) * Math.PI * 2 + 0.3);
    trunkParts.push(root.toNonIndexed());
  }
  for (const [ang, lean, len] of [[0.4, 0.48, 3.3], [2.5, 0.44, 3.0], [4.4, 0.42, 2.8]] as const) {
    const br = new THREE.CylinderGeometry(0.15, 0.26, len, 5);
    br.rotateZ(lean);
    br.translate(0.68, 6.7, 0);
    br.rotateY(ang);
    trunkParts.push(br.toNonIndexed());
  }
  const trunk = BufferGeometryUtils.mergeGeometries(trunkParts)!;

  // Copa 3D esculpida em 7 massas foliares irregulares (sem aspecto de esfera)
  const puffs: [number, number, number, number, number, number][] = [
    [0.0, 8.7, 0.0, 3.1, 0.72, 1.1],
    [2.2, 7.7, 0.95, 2.4, 0.68, 2.3],
    [-2.1, 7.9, -0.85, 2.5, 0.70, 3.7],
    [0.7, 7.3, -2.1, 2.15, 0.66, 5.1],
    [-0.8, 9.7, 0.85, 2.05, 0.74, 6.4],
    [1.4, 9.1, -0.9, 1.85, 0.70, 7.8],
    [-1.5, 7.2, 1.5, 1.95, 0.65, 9.2],
  ];
  const crownParts = puffs.map(([x, y, z, r, sy, seed]) => {
    const g = new THREE.IcosahedronGeometry(r, 2);
    sculptFoliageCluster(g, seed, 0.20);
    g.scale(1.12, sy, 1.05);
    g.translate(x, y, z);
    return g.toNonIndexed();
  });
  const crown = BufferGeometryUtils.mergeGeometries(crownParts)!;
  crown.computeVertexNormals();

  // LOD1 (média distância): tronco simples + 3 massas low-poly
  const trunkL1 = new THREE.CylinderGeometry(0.28, 0.56, 7.6, 5, 1);
  trunkL1.translate(0, 3.8, 0);
  const c1a = new THREE.IcosahedronGeometry(3.4, 0);
  c1a.scale(1.22, 0.72, 1.12);
  c1a.translate(0, 8.6, 0);
  const c1b = new THREE.IcosahedronGeometry(2.3, 0);
  c1b.scale(1.15, 0.68, 1.1);
  c1b.translate(2.0, 7.7, 0.7);
  const c1c = new THREE.IcosahedronGeometry(2.4, 0);
  c1c.scale(1.15, 0.68, 1.1);
  c1c.translate(-1.9, 7.9, -0.8);
  const crownL1 = BufferGeometryUtils.mergeGeometries([c1a.toNonIndexed(), c1b.toNonIndexed(), c1c.toNonIndexed()])!;
  crownL1.computeVertexNormals();

  // LOD2 (longa distância): silhueta prismática única (~10 triângulos)
  const trunkL2 = new THREE.CylinderGeometry(0.26, 0.52, 7.4, 4, 1);
  trunkL2.translate(0, 3.7, 0);
  const crownL2 = new THREE.OctahedronGeometry(4.2, 0);
  crownL2.scale(1.18, 0.65, 1.12);
  crownL2.translate(0, 8.4, 0);
  crownL2.computeVertexNormals();

  return { trunk, crown, trunkL1, crownL1, trunkL2, crownL2 };
}

/** 3) Espécie 3 — Bonnetia roraimae (árvore retorcida das encostas e platôs de Monte Roraima). */
function bonnetiaTreeGeometry() {
  const trunkParts: THREE.BufferGeometry[] = [];
  const seg1 = new THREE.CylinderGeometry(0.28, 0.44, 2.4, 6);
  seg1.rotateZ(0.12);
  seg1.translate(-0.12, 1.15, 0);
  trunkParts.push(seg1.toNonIndexed());

  const seg2 = new THREE.CylinderGeometry(0.22, 0.30, 2.3, 6);
  seg2.rotateZ(-0.18);
  seg2.translate(0.05, 3.25, 0.08);
  trunkParts.push(seg2.toNonIndexed());

  for (const [ang, tilt, ox, oz, h] of [
    [0.3, 0.55, 0.65, 0.15, 4.7],
    [2.4, 0.52, -0.55, 0.48, 4.5],
    [4.5, 0.48, -0.15, -0.62, 4.9],
  ] as const) {
    const br = new THREE.CylinderGeometry(0.11, 0.19, 2.1, 5);
    br.rotateZ(tilt);
    br.rotateY(ang);
    br.translate(ox, h, oz);
    trunkParts.push(br.toNonIndexed());
  }
  const trunk = BufferGeometryUtils.mergeGeometries(trunkParts)!;

  const domes: [number, number, number, number, number, number][] = [
    [0.0, 5.8, 0.0, 2.1, 0.52, 11.1],
    [1.35, 5.3, 0.45, 1.65, 0.48, 14.3],
    [-1.25, 5.1, 0.85, 1.55, 0.48, 17.7],
    [-0.35, 5.5, -1.25, 1.6, 0.50, 21.4],
  ];
  const crownParts = domes.map(([x, y, z, r, sy, seed]) => {
    const g = new THREE.IcosahedronGeometry(r, 1);
    sculptFoliageCluster(g, seed, 0.17);
    g.scale(1.18, sy, 1.12);
    g.translate(x, y, z);
    return g.toNonIndexed();
  });
  const crown = BufferGeometryUtils.mergeGeometries(crownParts)!;
  crown.computeVertexNormals();

  // LOD1 / LOD2 Bonnetia
  const trunkL1 = new THREE.CylinderGeometry(0.20, 0.42, 4.8, 5, 1);
  trunkL1.translate(0, 2.4, 0);
  const b1 = new THREE.IcosahedronGeometry(2.6, 0);
  b1.scale(1.25, 0.48, 1.18);
  b1.translate(0, 5.5, 0);
  b1.computeVertexNormals();

  const trunkL2 = new THREE.CylinderGeometry(0.18, 0.38, 4.7, 4, 1);
  trunkL2.translate(0, 2.35, 0);
  const b2 = new THREE.OctahedronGeometry(2.8, 0);
  b2.scale(1.2, 0.46, 1.15);
  b2.translate(0, 5.4, 0);
  b2.computeVertexNormals();

  return { trunk, crown, trunkL1, crownL1: b1, trunkL2, crownL2: b2 };
}

/** 4) Arbusto Composto de Savana (5 tufos orgânicos + LOD1 simplificado). */
function savannaShrubGeometry() {
  const parts: THREE.BufferGeometry[] = [];
  const mounds: [number, number, number, number, number, number][] = [
    [0.0, 0.55, 0.0, 0.72, 0.68, 1.5],
    [0.48, 0.42, 0.26, 0.54, 0.64, 3.2],
    [-0.46, 0.44, 0.22, 0.52, 0.62, 4.9],
    [0.12, 0.40, -0.48, 0.50, 0.60, 6.7],
    [-0.18, 0.74, -0.08, 0.46, 0.66, 8.4],
  ];
  for (const [x, y, z, r, sy, seed] of mounds) {
    const g = new THREE.IcosahedronGeometry(r, 1);
    sculptFoliageCluster(g, seed, 0.22);
    g.scale(1.1, sy, 1.06);
    g.translate(x, y, z);
    parts.push(g.toNonIndexed());
  }
  const merged = BufferGeometryUtils.mergeGeometries(parts)!;
  merged.computeVertexNormals();

  const lod1 = new THREE.IcosahedronGeometry(0.95, 0);
  lod1.scale(1.25, 0.68, 1.18);
  lod1.translate(0, 0.48, 0);
  lod1.computeVertexNormals();

  return { lod0: merged, lod1 };
}

/** 5) Arbusto Tropical Folhoso de Encosta (roseta de folhas largas + LOD1). */
function tropicalShrubGeometry() {
  const parts: THREE.BufferGeometry[] = [];
  for (let k = 0; k < 7; k++) {
    const ang = (k / 7) * Math.PI * 2 + (k % 2) * 0.18;
    const leaf = new THREE.ConeGeometry(0.28, 1.05, 4, 1);
    leaf.scale(1.0, 1.0, 0.28);
    leaf.translate(0, 0.52, 0);
    leaf.rotateX(0.68 + (k % 3) * 0.12);
    leaf.rotateY(ang);
    parts.push(leaf.toNonIndexed());
  }
  const core = new THREE.IcosahedronGeometry(0.48, 1);
  sculptFoliageCluster(core, 12.3, 0.18);
  core.scale(1.1, 0.72, 1.1);
  core.translate(0, 0.42, 0);
  parts.push(core.toNonIndexed());
  const merged = BufferGeometryUtils.mergeGeometries(parts)!;
  merged.computeVertexNormals();

  const lod1 = new THREE.OctahedronGeometry(0.82, 0);
  lod1.scale(1.22, 0.72, 1.22);
  lod1.translate(0, 0.45, 0);
  lod1.computeVertexNormals();

  return { lod0: merged, lod1 };
}

/** 6) Bromélia Rupestre Composta (Brocchinia micrantha / Stegolepis) em roseta de 9 folhas + LOD1. */
function bromeliaGeometry() {
  const parts: THREE.BufferGeometry[] = [];
  for (let ring = 0; ring < 2; ring++) {
    const count = ring === 0 ? 5 : 4;
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + ring * 0.55;
      const blade = new THREE.ConeGeometry(0.18 - ring * 0.03, 0.86 - ring * 0.14, 4, 1);
      blade.scale(1.0, 1.0, 0.32);
      blade.translate(0, 0.42, 0);
      blade.rotateX(0.52 - ring * 0.24);
      blade.rotateY(ang);
      parts.push(blade.toNonIndexed());
    }
  }
  const merged = BufferGeometryUtils.mergeGeometries(parts)!;
  merged.computeVertexNormals();

  const lod1 = new THREE.ConeGeometry(0.58, 0.72, 5, 1);
  lod1.rotateX(Math.PI);
  lod1.translate(0, 0.36, 0);
  lod1.computeVertexNormals();

  return { lod0: merged, lod1 };
}

/** 7b) Árvore Colossal Amazônica (Samaúma / Ceiba Pandora): tronco monumental, raízes aéreas arqueadas, raízes tabulares e copa em 3 andares. */
function colossalTreeGeometry() {
  const trunkParts: THREE.BufferGeometry[] = [];
  // Tronco principal largo e orgânico
  const main = new THREE.CylinderGeometry(0.68, 1.38, 15.2, 8, 2);
  main.translate(0, 7.6, 0);
  trunkParts.push(main.toNonIndexed());

  // 5 raízes tabulares monumentais ancorando no solo
  for (let r = 0; r < 5; r++) {
    const ang = (r / 5) * Math.PI * 2 + 0.25;
    const buttress = new THREE.ConeGeometry(0.95, 5.2, 4);
    buttress.scale(0.55, 1.0, 1.65);
    buttress.rotateZ(0.46);
    buttress.translate(1.45, 2.1, 0);
    buttress.rotateY(ang);
    trunkParts.push(buttress.toNonIndexed());
  }

  // Galhos colossais abertos
  const branchAngles = [0.2, 1.45, 2.75, 4.05, 5.3];
  for (let i = 0; i < branchAngles.length; i++) {
    const ang = branchAngles[i];
    const bLen = 5.4 + (i % 2) * 1.4;
    const br = new THREE.CylinderGeometry(0.24, 0.44, bLen, 5);
    br.rotateZ(0.78 + (i % 2) * 0.12);
    br.translate(2.1, 13.4 + (i % 3) * 0.7, 0);
    br.rotateY(ang);
    trunkParts.push(br.toNonIndexed());

    // Raízes aéreas arqueadas descendo dos galhos altos até o solo (estética Pandora / Samaúma)
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(ang) * 3.1, 12.6 + (i % 2) * 0.6, Math.sin(ang) * 3.1),
      new THREE.Vector3(Math.cos(ang + 0.14) * 3.8, 7.4, Math.sin(ang + 0.14) * 3.8),
      new THREE.Vector3(Math.cos(ang + 0.06) * 3.2, 3.0, Math.sin(ang + 0.06) * 3.2),
      new THREE.Vector3(Math.cos(ang) * 3.6, -0.3, Math.sin(ang) * 3.6),
    ]);
    const aerial = new THREE.TubeGeometry(curve, 8, 0.14, 5, false);
    trunkParts.push(aerial.toNonIndexed());
  }
  const trunk = BufferGeometryUtils.mergeGeometries(trunkParts)!;
  trunk.computeVertexNormals();

  // Copa colossal em múltiplos platôs folhosos
  const puffs: [number, number, number, number, number, number][] = [
    [0.0, 16.8, 0.0, 5.4, 0.52, 1.2],
    [4.4, 15.0, 1.8, 3.8, 0.48, 3.1],
    [-4.2, 15.4, -1.6, 4.0, 0.50, 5.4],
    [1.6, 14.6, -4.4, 3.7, 0.46, 7.3],
    [-2.0, 14.8, 4.2, 3.6, 0.48, 9.5],
    [0.6, 18.8, 0.5, 3.5, 0.56, 11.7],
    [-3.1, 17.3, 2.2, 3.1, 0.50, 13.4],
    [3.2, 17.1, -2.4, 3.2, 0.50, 15.8],
  ];
  const crownParts = puffs.map(([x, y, z, r, sy, seed]) => {
    const g = new THREE.IcosahedronGeometry(r, 2);
    sculptFoliageCluster(g, seed, 0.22);
    g.scale(1.18, sy, 1.14);
    g.translate(x, y, z);
    return g.toNonIndexed();
  });
  const crown = BufferGeometryUtils.mergeGeometries(crownParts)!;
  crown.computeVertexNormals();

  // LOD1 / LOD2
  const trunkL1 = new THREE.CylinderGeometry(0.62, 1.32, 15.2, 5, 1);
  trunkL1.translate(0, 7.6, 0);
  const c1a = new THREE.IcosahedronGeometry(6.8, 0);
  c1a.scale(1.24, 0.48, 1.18);
  c1a.translate(0, 16.4, 0);
  const c1b = new THREE.IcosahedronGeometry(4.2, 0);
  c1b.scale(1.18, 0.52, 1.15);
  c1b.translate(0.5, 18.6, 0.4);
  const crownL1 = BufferGeometryUtils.mergeGeometries([c1a.toNonIndexed(), c1b.toNonIndexed()])!;
  crownL1.computeVertexNormals();

  const trunkL2 = new THREE.CylinderGeometry(0.58, 1.24, 15.0, 4, 1);
  trunkL2.translate(0, 7.5, 0);
  const crownL2 = new THREE.OctahedronGeometry(7.6, 0);
  crownL2.scale(1.22, 0.46, 1.18);
  crownL2.translate(0, 16.5, 0);
  crownL2.computeVertexNormals();

  return { trunk, crown, trunkL1, crownL1, trunkL2, crownL2 };
}

/** 8) Heliamphora nutans — Planta carnívora endêmica dos tepuyes (jarros tubulares com capuz de néctar). */
function heliamphoraGeometry() {
  const parts: THREE.BufferGeometry[] = [];
  const pitcherProfile = [
    new THREE.Vector2(0.03, 0.0),
    new THREE.Vector2(0.11, 0.14),
    new THREE.Vector2(0.09, 0.34),
    new THREE.Vector2(0.15, 0.58),
    new THREE.Vector2(0.19, 0.78),
    new THREE.Vector2(0.13, 0.88),
    new THREE.Vector2(0.05, 0.94),
  ];
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2 + (i % 2) * 0.22;
    const pitcher = new THREE.LatheGeometry(pitcherProfile, 7);
    const sc = 0.78 + (i % 3) * 0.22;
    pitcher.scale(sc, sc * (0.9 + (i % 2) * 0.24), sc);
    pitcher.rotateX(0.32 + (i % 2) * 0.16);
    pitcher.rotateY(ang);
    pitcher.translate(Math.cos(ang) * 0.12, 0, Math.sin(ang) * 0.12);
    parts.push(pitcher.toNonIndexed());
  }
  const merged = BufferGeometryUtils.mergeGeometries(parts)!;
  merged.computeVertexNormals();

  const lod1 = new THREE.ConeGeometry(0.42, 0.75, 5, 1);
  lod1.rotateX(Math.PI);
  lod1.translate(0, 0.38, 0);
  lod1.computeVertexNormals();
  return { lod0: merged, lod1 };
}

/** 9) Samambaia Gigante Amazônica (roseta densa de 12 frondes amplas para primeiro plano e sub-bosque). */
function giantFernGeometry() {
  const parts: THREE.BufferGeometry[] = [];
  for (let k = 0; k < 12; k++) {
    const ang = (k / 12) * Math.PI * 2 + (k % 2) * 0.15;
    const len = 2.4 + (k % 3) * 0.45;
    const width = 0.88 + (k % 2) * 0.18;
    const fg = new THREE.PlaneGeometry(width, len, 2, 5);
    fg.translate(0, len * 0.5, 0);
    const p = fg.attributes.position as THREE.BufferAttribute;
    const pitch = 0.44 + (k % 3) * 0.16;
    for (let i = 0; i < p.count; i++) {
      const vx = p.getX(i);
      const t = p.getY(i) / len;
      const taper = Math.sin(Math.min(1, t * 1.08) * Math.PI);
      const outZ = t * len * Math.cos(pitch);
      const upY = t * len * Math.sin(pitch) - t * t * 0.46 * len;
      p.setXYZ(i, vx * (0.25 + 0.85 * taper), upY - Math.abs(vx) * 0.14, outZ);
    }
    fg.rotateY(ang);
    parts.push(fg.toNonIndexed());
  }
  const merged = BufferGeometryUtils.mergeGeometries(parts)!;
  merged.computeVertexNormals();

  const lod1 = new THREE.ConeGeometry(1.9, 1.4, 6, 1);
  lod1.rotateX(Math.PI);
  lod1.translate(0, 0.7, 0);
  lod1.computeVertexNormals();
  return { lod0: merged, lod1 };
}

/** 10) Rocha Úmida de Arenito Pré-Cambriano com Musgo Natural e Líquens (Canaima). */
function mossyRockGeometry() {
  const g = new THREE.DodecahedronGeometry(1.0, 2);
  const p = g.attributes.position as THREE.BufferAttribute;
  const cols = new Float32Array(p.count * 3);
  const charcoalCol = new THREE.Color(0x1f1c1d);
  const sandstoneCol = new THREE.Color(0x5d3225);
  const mossCol = new THREE.Color(0x214e1c);
  const lichenCol = new THREE.Color(0x7c8662);
  const tmp = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    let vx = p.getX(i), vy = p.getY(i), vz = p.getZ(i);
    const crag = 1.0 + Math.sin(vx * 4.2 + vz * 3.5) * 0.16 + Math.cos(vy * 5.8) * 0.10;
    vx *= 1.35 * crag;
    vy *= 0.68 * (vy > 0.2 ? 0.88 : 1.0);
    vz *= 1.15 * crag;
    p.setXYZ(i, vx, vy + 0.42, vz);
    const strataMix = THREE.MathUtils.clamp(0.5 + Math.sin(vy * 9.0 + vx * 1.4) * 0.45, 0, 1);
    const mossMask = THREE.MathUtils.smoothstep(vy, -0.02, 0.36);
    const lichenMask = Math.sin(vx * 3.1 + vz * 2.7) * Math.cos(vz * 3.4 - vx * 2.1);
    tmp.copy(charcoalCol).lerp(sandstoneCol, strataMix * 0.72).lerp(mossCol, mossMask * 0.86);
    if (lichenMask > 0.56 && vy > -0.05) tmp.lerp(lichenCol, 0.42);
    cols[i * 3] = tmp.r;
    cols[i * 3 + 1] = tmp.g;
    cols[i * 3 + 2] = tmp.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  g.computeVertexNormals();

  const lod1 = new THREE.DodecahedronGeometry(1.05, 0);
  lod1.scale(1.3, 0.65, 1.1);
  lod1.translate(0, 0.4, 0);
  lod1.computeVertexNormals();
  return { lod0: g, lod1 };
}

/** 11) Drosera roraimae — Planta carnívora endêmica dos tepuyes (roseta carmesim com gotículas de mucilagem). */
function droseraGeometry() {
  const parts: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 12; i++) {
    const ang = (i / 12) * Math.PI * 2 + (i % 2) * 0.14;
    const outer = i >= 5;
    const len = outer ? 0.36 : 0.24;
    const blade = new THREE.PlaneGeometry(0.11, len, 1, 2);
    blade.translate(0, len * 0.5, 0);
    blade.rotateX(outer ? 1.24 : 0.78);
    blade.rotateY(ang);
    parts.push(blade.toNonIndexed());

    // Ponta glandular avermelhada brilhando sob o sol
    const tip = new THREE.OctahedronGeometry(0.052, 0);
    tip.scale(1.1, 0.45, 1.25);
    const dist = len * (outer ? 0.92 : 0.74);
    const yTip = outer ? 0.11 : 0.17;
    tip.translate(Math.sin(ang) * dist, yTip, Math.cos(ang) * dist);
    parts.push(tip.toNonIndexed());
  }
  const merged = BufferGeometryUtils.mergeGeometries(parts)!;
  merged.computeVertexNormals();

  const lod1 = new THREE.CylinderGeometry(0.32, 0.26, 0.12, 6);
  lod1.translate(0, 0.06, 0);
  lod1.computeVertexNormals();
  return { lod0: merged, lod1 };
}

/** 12) Orquídea Selvagem de Canaima (Cattleya / Sobralia): hastes arqueadas com flores naturais rosadas/lilás. */
function wildOrchidGeometry() {
  const parts: THREE.BufferGeometry[] = [];
  const leafCol = new THREE.Color(0x285a20);
  const petalCol = new THREE.Color(0xc874a6);
  const lipCol = new THREE.Color(0x8e245c);

  const colorize = (geo: THREE.BufferGeometry, col: THREE.Color) => {
    const g = geo.toNonIndexed();
    const n = g.attributes.position.count;
    const arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      arr[i * 3] = col.r;
      arr[i * 3 + 1] = col.g;
      arr[i * 3 + 2] = col.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    return g;
  };

  // Folhas lanceoladas basais
  for (let l = 0; l < 5; l++) {
    const ang = (l / 5) * Math.PI * 2 + 0.2;
    const leaf = new THREE.PlaneGeometry(0.16, 0.62, 1, 2);
    leaf.translate(0, 0.31, 0);
    leaf.rotateX(0.68 + (l % 2) * 0.22);
    leaf.rotateY(ang);
    parts.push(colorize(leaf, leafCol));
  }
  // 2 hastes florais finas com flores de orquídea silvestre
  for (let s = 0; s < 2; s++) {
    const ang = s * 2.5 + 0.4;
    const h = 0.72 + s * 0.18;
    const stem = new THREE.CylinderGeometry(0.015, 0.022, h, 4);
    stem.translate(0, h * 0.5, 0);
    stem.rotateZ(0.24 * (s === 0 ? 1 : -1));
    stem.rotateY(ang);
    parts.push(colorize(stem, leafCol));

    const fx = Math.sin(ang) * 0.16;
    const fz = Math.cos(ang) * 0.16;
    for (let p = 0; p < 5; p++) {
      const pa = (p / 5) * Math.PI * 2;
      const petal = new THREE.PlaneGeometry(0.12, 0.20, 1, 1);
      petal.rotateX(0.45);
      petal.rotateY(pa);
      petal.translate(fx + Math.sin(pa) * 0.08, h + 0.02, fz + Math.cos(pa) * 0.08);
      parts.push(colorize(petal, p === 0 ? lipCol : petalCol));
    }
  }
  const merged = BufferGeometryUtils.mergeGeometries(parts)!;
  merged.computeVertexNormals();

  const lod1 = colorize(new THREE.OctahedronGeometry(0.26, 0), petalCol);
  lod1.translate(0, 0.55, 0);
  lod1.computeVertexNormals();
  return { lod0: merged, lod1 };
}

export interface VegetationSystem {
  group: THREE.Group;
  update: (
    t: number,
    windX: number,
    windZ: number,
    playerPos?: THREE.Vector3,
    sunDir?: THREE.Vector3,
    sunColor?: THREE.Color,
    nightFactor?: number,
  ) => void;
}

export function buildVegetation(seed = 7, density = 1, lod?: LODController): VegetationSystem {
  const group = new THREE.Group();
  group.name = 'vegetacion';
  const rnd = mulberry32(seed);
  const mor = moricheGeometry();
  const jun = jungleTreeGeometry();
  const bon = bonnetiaTreeGeometry();
  const colTree = colossalTreeGeometry();
  const savShrub = savannaShrubGeometry();
  const tropShrub = tropicalShrubGeometry();
  const broShape = bromeliaGeometry();
  const heliShape = heliamphoraGeometry();
  const droseraShape = droseraGeometry();
  const orchidShape = wildOrchidGeometry();
  const gFernShape = giantFernGeometry();
  const mossRockShape = mossyRockGeometry();

  const uTime = { value: 0 };
  const uWind = { value: new THREE.Vector2(0.2, 0.1) };
  const uCamPos = { value: new THREE.Vector3(0, 0, 0) };
  const uSunDir = { value: new THREE.Vector3(0.58, 0.42, 0.38).normalize() };
  const uSunColor = { value: new THREE.Color(0xffd699) };
  const uNight = { value: 0.0 };

  const addCanopyWind = (
    mat: THREE.MeshStandardMaterial,
    swayStartY: number,
    strength: number,
    topY: number,
    maxDrawDist = 420,
    sssStrength = 0.55,
  ) => {
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uTreeTime = uTime;
      sh.uniforms.uTreeWind = uWind;
      sh.uniforms.uCamPos = uCamPos;
      sh.uniforms.uTreeSunDir = uSunDir;
      sh.uniforms.uTreeSunCol = uSunColor;
      sh.uniforms.uTreeNight = uNight;
      sh.vertexShader = sh.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
uniform float uTreeTime;
uniform vec2 uTreeWind;
uniform vec3 uCamPos;
varying float vCanopyH;
varying vec3 vFolWorldPos;
varying vec3 vFolWorldNorm;
float folHash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float folNoise(vec2 p){
  vec2 i = floor(p); vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(folHash(i), folHash(i + vec2(1.0, 0.0)), f.x), mix(folHash(i + vec2(0.0, 1.0)), folHash(i + vec2(1.0, 1.0)), f.x), f.y);
}`,
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          float hFactor = clamp((position.y - ${swayStartY.toFixed(1)}) * 0.25, 0.0, 1.0);
          vCanopyH = clamp((position.y - ${(swayStartY - 1.4).toFixed(1)}) / ${Math.max(1.5, topY - swayStartY + 1.4).toFixed(1)}, 0.0, 1.0);
          #ifdef USE_INSTANCING
          vec3 instPos = instanceMatrix[3].xyz;
          float camDist = length(instPos.xz - uCamPos.xz);
          float lodScale = 1.0 - smoothstep(${(maxDrawDist * 0.85).toFixed(1)}, ${maxDrawDist.toFixed(1)}, camDist);
          transformed *= lodScale;
          vec4 wpFol = modelMatrix * instanceMatrix * vec4(transformed, 1.0);
          vFolWorldNorm = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * objectNormal);
          #else
          vec3 instPos = vec3(0.0);
          vec4 wpFol = modelMatrix * vec4(transformed, 1.0);
          vFolWorldNorm = normalize(mat3(modelMatrix) * objectNormal);
          #endif
          // Vento orgânico baseado em ruído espacial 2D sincronizado com o clima
          float wMag = max(length(uTreeWind), 0.12);
          vec2 wDir = uTreeWind / wMag;
          float nGust = folNoise(wpFol.xz * 0.045 - wDir * uTreeTime * (0.45 + wMag * 0.40)) * 2.0 - 1.0;
          float nFlutter = sin(uTreeTime * (2.6 + wMag * 1.6) + wpFol.x * 0.32 + wpFol.z * 0.27) * 0.35;
          float swayAmt = (0.48 + nGust * 0.58 + nFlutter * 0.28) * hFactor * ${strength.toFixed(3)} * (0.65 + wMag * 0.85);
          transformed.x += (wDir.x * swayAmt + nFlutter * 0.14 * hFactor * ${strength.toFixed(3)});
          transformed.z += (wDir.y * swayAmt + cos(uTreeTime * 1.9 + instPos.z * 0.2) * 0.14 * hFactor * ${strength.toFixed(3)});
          transformed.y -= abs(swayAmt) * 0.08 * hFactor;
          vFolWorldPos = wpFol.xyz;`,
        );
      sh.fragmentShader = sh.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
uniform vec3 uTreeSunDir;
uniform vec3 uTreeSunCol;
uniform float uTreeNight;
varying float vCanopyH;
varying vec3 vFolWorldPos;
varying vec3 vFolWorldNorm;`,
        )
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          vec3 shadeTint = mix(vec3(0.45, 0.54, 0.42), vec3(1.18, 1.16, 0.90), smoothstep(0.06, 0.94, vCanopyH));
          diffuseColor.rgb *= shadeTint;`,
        )
        .replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>
          // Subsurface Scattering realista de clorofila sob luz solar direta (100% natural, zero brilho noturno)
          vec3 sssView = normalize(cameraPosition - vFolWorldPos);
          vec3 sssLight = normalize(uTreeSunDir);
          vec3 sssHalf = normalize(-sssLight + normalize(vFolWorldNorm) * 0.44);
          float sssBack = pow(clamp(dot(sssView, sssHalf), 0.0, 1.0), 3.1);
          float sssWrap = clamp(dot(normalize(vFolWorldNorm), sssLight) * 0.5 + 0.5, 0.0, 1.0);
          float dayGate = 1.0 - smoothstep(0.18, 0.65, uTreeNight);
          vec3 leafSss = mix(diffuseColor.rgb * vec3(0.64, 1.24, 0.34), vec3(0.32, 0.68, 0.20), 0.30);
          totalEmissiveRadiance += leafSss * uTreeSunCol * (sssBack * 0.72 + sssWrap * 0.11) * (0.42 + 0.58 * vCanopyH) * ${sssStrength.toFixed(2)} * dayGate;`,
        );
    };
    mat.customProgramCacheKey = () => `sv-canaima-doc-sss-${swayStartY}-${maxDrawDist}-${sssStrength}`;
  };

  const barkTex = getBarkTexture();
  const palmTex = getPalmFrondTexture();

  const morBark = new THREE.MeshStandardMaterial({ color: 0x8f7764, map: barkTex, roughness: 0.90, metalness: 0.02 });
  const junBark = new THREE.MeshStandardMaterial({ color: 0x705844, map: barkTex, roughness: 0.92, metalness: 0.02 });
  const bonBark = new THREE.MeshStandardMaterial({ color: 0x4f3d32, map: barkTex, roughness: 0.94, metalness: 0.02 });
  const colossalBark = new THREE.MeshStandardMaterial({ color: 0x5c4a3c, map: barkTex, roughness: 0.88, metalness: 0.02 });
  const palmMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: palmTex,
    alphaTest: 0.34,
    roughness: 0.54,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });
  const leafyMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.72, metalness: 0.01 });
  const colossalLeafMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.68, metalness: 0.01 });
  const bonLeafMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.72, metalness: 0.01 });
  const bushMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.80, metalness: 0.01 });
  const tropBushMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.72, metalness: 0.01 });
  const bromeliaMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.58, metalness: 0.02 });
  const heliMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.44, metalness: 0.03, side: THREE.DoubleSide });
  const droseraMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.24,
    metalness: 0.02,
    clearcoat: 0.95,
    clearcoatRoughness: 0.08,
    side: THREE.DoubleSide,
  });
  const orchidMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.52,
    metalness: 0.01,
    side: THREE.DoubleSide,
  });
  const giantFernMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.56, metalness: 0.02, side: THREE.DoubleSide });
  const mossyRockMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.36,
    metalness: 0.03,
    clearcoat: 0.68,
    clearcoatRoughness: 0.18,
  });

  // Materiais mais baratos (sem vento de vértice) para LOD2 distante — economiza GPU em Android
  const farCanopyMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
  const farPalmMat = new THREE.MeshLambertMaterial({ color: 0x3f752b });
  const farBarkMat = new THREE.MeshLambertMaterial({ color: 0x4f3b2c });

  addCanopyWind(palmMat, 8.2, 0.30, 12.2, 480, 0.66);
  addCanopyWind(leafyMat, 6.2, 0.16, 11.6, 460, 0.58);
  addCanopyWind(colossalLeafMat, 12.0, 0.22, 19.5, 560, 0.66);
  addCanopyWind(bonLeafMat, 3.8, 0.14, 7.2, 420, 0.54);
  addCanopyWind(bushMat, 0.2, 0.07, 1.3, 240, 0.48);
  addCanopyWind(tropBushMat, 0.2, 0.08, 1.2, 220, 0.58);
  addCanopyWind(bromeliaMat, 0.1, 0.05, 0.9, 190, 0.56);
  addCanopyWind(heliMat, 0.1, 0.05, 0.95, 190, 0.64);
  addCanopyWind(droseraMat, 0.04, 0.025, 0.35, 130, 0.52);
  addCanopyWind(orchidMat, 0.12, 0.055, 0.95, 165, 0.58);
  addCanopyWind(giantFernMat, 0.15, 0.12, 2.2, 220, 0.72);

  const nMor = Math.round(680 * density);
  const nJun = Math.round(740 * density);
  const nCol = Math.round(92 * density);
  const nBon = Math.round(340 * density);
  const nBush = Math.round(960 * density);
  const nTropBush = Math.round(580 * density);
  const nBro = Math.round(380 * density);
  const nHeli = Math.round(280 * density);
  const nDrosera = Math.round(240 * density);
  const nOrchid = Math.round(210 * density);
  const nGFern = Math.round(340 * density);
  const nMossRock = Math.round(260 * density);

  const reg = (layer: InstancedLODLayer) => {
    group.add(layer.group);
    lod?.register(layer);
    return layer;
  };

  const morT = reg(createInstancedLOD(nMor, {
    lod0Geo: mor.trunk, lod0Mat: morBark,
    lod1Geo: mor.trunkL1, lod1Mat: morBark,
    lod2Geo: mor.trunkL2, lod2Mat: farBarkMat,
    distances: [95, 225, 460], castShadow: true, receiveShadow: true, name: 'LOD_MoricheTrunk',
  }));
  const morC = reg(createInstancedLOD(nMor, {
    lod0Geo: mor.crown, lod0Mat: palmMat,
    lod1Geo: mor.crownL1, lod1Mat: palmMat,
    lod2Geo: mor.crownL2, lod2Mat: farPalmMat,
    distances: [95, 225, 460], castShadow: true, receiveShadow: true, useColor: true, noOutline: true, name: 'LOD_MoricheCrown',
  }));

  const junT = reg(createInstancedLOD(nJun, {
    lod0Geo: jun.trunk, lod0Mat: junBark,
    lod1Geo: jun.trunkL1, lod1Mat: junBark,
    lod2Geo: jun.trunkL2, lod2Mat: farBarkMat,
    distances: [82, 200, 440], castShadow: true, receiveShadow: true, name: 'LOD_JungleTrunk',
  }));
  const junC = reg(createInstancedLOD(nJun, {
    lod0Geo: jun.crown, lod0Mat: leafyMat,
    lod1Geo: jun.crownL1, lod1Mat: leafyMat,
    lod2Geo: jun.crownL2, lod2Mat: farCanopyMat,
    distances: [82, 200, 440], castShadow: true, receiveShadow: true, useColor: true, name: 'LOD_JungleCrown',
  }));

  const colT = reg(createInstancedLOD(nCol, {
    lod0Geo: colTree.trunk, lod0Mat: colossalBark,
    lod1Geo: colTree.trunkL1, lod1Mat: colossalBark,
    lod2Geo: colTree.trunkL2, lod2Mat: farBarkMat,
    distances: [115, 260, 560], castShadow: true, receiveShadow: true, name: 'LOD_ColossalTrunk',
  }));
  const colC = reg(createInstancedLOD(nCol, {
    lod0Geo: colTree.crown, lod0Mat: colossalLeafMat,
    lod1Geo: colTree.crownL1, lod1Mat: colossalLeafMat,
    lod2Geo: colTree.crownL2, lod2Mat: farCanopyMat,
    distances: [115, 260, 560], castShadow: true, receiveShadow: true, useColor: true, name: 'LOD_ColossalCrown',
  }));

  const bonT = reg(createInstancedLOD(nBon, {
    lod0Geo: bon.trunk, lod0Mat: bonBark,
    lod1Geo: bon.trunkL1, lod1Mat: bonBark,
    lod2Geo: bon.trunkL2, lod2Mat: farBarkMat,
    distances: [78, 190, 400], castShadow: true, receiveShadow: true, name: 'LOD_BonnetiaTrunk',
  }));
  const bonC = reg(createInstancedLOD(nBon, {
    lod0Geo: bon.crown, lod0Mat: bonLeafMat,
    lod1Geo: bon.crownL1, lod1Mat: bonLeafMat,
    lod2Geo: bon.crownL2, lod2Mat: farCanopyMat,
    distances: [78, 190, 400], castShadow: true, receiveShadow: true, useColor: true, name: 'LOD_BonnetiaCrown',
  }));

  const bushM = reg(createInstancedLOD(nBush, {
    lod0Geo: savShrub.lod0, lod0Mat: bushMat,
    lod1Geo: savShrub.lod1, lod1Mat: farCanopyMat,
    distances: [52, 165, 220], receiveShadow: true, useColor: true, name: 'LOD_SavannaShrub',
  }));
  const tropBushM = reg(createInstancedLOD(nTropBush, {
    lod0Geo: tropShrub.lod0, lod0Mat: tropBushMat,
    lod1Geo: tropShrub.lod1, lod1Mat: farCanopyMat,
    distances: [48, 155, 210], receiveShadow: true, useColor: true, name: 'LOD_TropicalShrub',
  }));
  const bro = reg(createInstancedLOD(nBro, {
    lod0Geo: broShape.lod0, lod0Mat: bromeliaMat,
    lod1Geo: broShape.lod1, lod1Mat: farCanopyMat,
    distances: [44, 130, 185], receiveShadow: true, useColor: true, name: 'LOD_Bromelia',
  }));
  const heli = reg(createInstancedLOD(nHeli, {
    lod0Geo: heliShape.lod0, lod0Mat: heliMat,
    lod1Geo: heliShape.lod1, lod1Mat: farCanopyMat,
    distances: [42, 125, 185], receiveShadow: true, useColor: true, name: 'LOD_Heliamphora',
  }));
  const drosera = reg(createInstancedLOD(nDrosera, {
    lod0Geo: droseraShape.lod0, lod0Mat: droseraMat,
    lod1Geo: droseraShape.lod1, lod1Mat: farCanopyMat,
    distances: [32, 90, 130], receiveShadow: true, useColor: true, name: 'LOD_DroseraRoraimae',
  }));
  const wildOrchid = reg(createInstancedLOD(nOrchid, {
    lod0Geo: orchidShape.lod0, lod0Mat: orchidMat,
    lod1Geo: orchidShape.lod1, lod1Mat: farCanopyMat,
    distances: [38, 108, 165], receiveShadow: true, name: 'LOD_WildOrchid',
  }));
  const gFern = reg(createInstancedLOD(nGFern, {
    lod0Geo: gFernShape.lod0, lod0Mat: giantFernMat,
    lod1Geo: gFernShape.lod1, lod1Mat: farCanopyMat,
    distances: [56, 145, 220], receiveShadow: true, useColor: true, name: 'LOD_GiantFern',
  }));
  const mossRock = reg(createInstancedLOD(nMossRock, {
    lod0Geo: mossRockShape.lod0, lod0Mat: mossyRockMat,
    lod1Geo: mossRockShape.lod1, lod1Mat: farBarkMat,
    distances: [64, 160, 240], castShadow: true, receiveShadow: true, name: 'LOD_MossyRock',
  }));

  const dummy = new THREE.Object3D();
  const color = new THREE.Color();

  const inPlayableCorridor = (x: number, z: number) => {
    if (distToRiver(x, z) < 165) return true;
    if (Math.hypot(x - LAGUNA.x, z - LAGUNA.z) < 195) return true;
    if (Math.hypot(x - MIRADOR.x, z - MIRADOR.z) < 160) return true;
    if (mesaInfo(x, z).s < 1.45) return true;
    return rnd() < 0.35;
  };

  const place = (
    inst: InstancedLODLayer,
    count: number,
    accept: (x: number, z: number, y: number) => boolean,
    scale: [number, number],
    crown?: InstancedLODLayer,
    tint?: [number, number, number],
    heroSpots?: [number, number, number][],
  ) => {
    let placed = 0, tries = 0;
    if (heroSpots) {
      for (const [hx, hz, hs] of heroSpots) {
        if (placed >= count) break;
        const hy = heightAt(hx, hz);
        dummy.position.set(hx, hy - 0.25, hz);
        dummy.rotation.set((rnd() - 0.5) * 0.14, rnd() * Math.PI * 2, (rnd() - 0.5) * 0.14);
        dummy.scale.set(hs, hs * (0.95 + rnd() * 0.15), hs);
        dummy.updateMatrix();
        if (tint) {
          color.setHSL(tint[0], tint[1], tint[2]);
        }
        if (crown) {
          inst.setInstance(placed, dummy.matrix);
          crown.setInstance(placed, dummy.matrix, tint ? color : undefined);
        } else {
          inst.setInstance(placed, dummy.matrix, tint ? color : undefined);
        }
        placed++;
      }
    }
    while (placed < count && tries < count * 42) {
      tries++;
      const x = (rnd() - 0.5) * WORLD_SIZE * 0.92, z = (rnd() - 0.5) * WORLD_SIZE * 0.92;
      if (!inPlayableCorridor(x, z)) continue;
      const y = heightAt(x, z);
      if (!accept(x, z, y)) continue;
      const patch = 0.5 + 0.5 * noise2(x * 0.025 + seed, z * 0.025 - seed);
      if (rnd() > 0.35 + patch * 0.65) continue;

      const s = (scale[0] + rnd() * (scale[1] - scale[0])) * (0.88 + patch * 0.24);
      dummy.position.set(x, y - 0.22, z);
      dummy.rotation.set((rnd() - 0.5) * 0.14, rnd() * Math.PI * 2, (rnd() - 0.5) * 0.14);
      dummy.scale.set(s * (0.88 + rnd() * 0.24), s * (0.85 + rnd() * 0.30), s * (0.88 + rnd() * 0.24));
      dummy.updateMatrix();
      if (tint) {
        color.setHSL(
          tint[0] + (rnd() - 0.5) * 0.06,
          THREE.MathUtils.clamp(tint[1] + (rnd() - 0.5) * 0.12, 0.18, 0.85),
          THREE.MathUtils.clamp(tint[2] + (rnd() - 0.5) * 0.12, 0.16, 0.92),
        );
      }
      if (crown) {
        inst.setInstance(placed, dummy.matrix);
        crown.setInstance(placed, dummy.matrix, tint ? color : undefined);
      } else {
        inst.setInstance(placed, dummy.matrix, tint ? color : undefined);
      }
      placed++;
    }
    inst.finalize(placed);
    if (crown) crown.finalize(placed);
  };

  const nearStart = (x: number, z: number) => Math.hypot(x + 34, z - 436) < 8 || Math.hypot(x + 22, z - 440) < 6;
  const nearMirador = (x: number, z: number) => {
    if (Math.hypot(x - 100, z + 146) < 26) return true;
    const ax = 104, az = -150, bx = 62, bz = -232;
    const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2)));
    return Math.hypot(x - (ax + (bx - ax) * t), z - (az + (bz - az) * t)) < 14 + t * 30;
  };

  // Palmeiras heróicas emoldurando a poza da cachoeira (Ref. Foto 1) e as margens da Laguna de Canaima
  const heroPalms: [number, number, number][] = [
    [POI.waterfallX - 24, -196, 1.15], [POI.waterfallX - 21, -199, 0.92], [POI.waterfallX - 27, -201, 1.04],
    [POI.waterfallX + 23, -195, 1.12], [POI.waterfallX + 26, -200, 0.96],
    [-46, 424, 1.18], [-44, 421, 0.90], [-10, 422, 1.10], [-8, 426, 0.88],
    [54, -110, 1.08], [76, -122, 1.12],
  ];

  place(
    morT, nMor,
    (x, z, y) => y > 1.0 && y < 32 && slopeAt(x, z) < 0.48 && (distToRiver(x, z) < 76 || Math.hypot(x - LAGUNA.x, z - LAGUNA.z) < 135) && distToTrail(x, z) > 3.2 && !nearStart(x, z) && !nearMirador(x, z),
    [0.85, 1.38], morC, [0.26, 0.24, 0.82], heroPalms,
  );
  place(
    junT, nJun,
    (x, z, y) => {
      if (y < 1.5 || slopeAt(x, z) > 0.78 || distToTrail(x, z) < 3.5 || nearStart(x, z) || nearMirador(x, z)) return false;
      const mi = mesaInfo(x, z);
      if (mi.s < 1.02) return false;
      return (mi.s < 1.36 && y < 68) || distToRiver(x, z) < 48 || rnd() < 0.07;
    },
    [0.78, 1.52], junC, [0.30, 0.48, 0.26],
  );
  place(
    bonT, nBon,
    (x, z, y) => {
      if (y < 2.2 || slopeAt(x, z) > 0.88 || distToTrail(x, z) < 3.2 || nearStart(x, z) || nearMirador(x, z)) return false;
      const mi = mesaInfo(x, z);
      return (mi.s > 1.03 && mi.s < 1.42) || (mi.s < 0.96 && y > 90 && rnd() < 0.25) || (y > 9.0 && y < 48.0);
    },
    [0.75, 1.42], bonC, [0.28, 0.44, 0.23],
  );
  place(
    bushM, nBush,
    (x, z, y) => y > 1.1 && slopeAt(x, z) < 0.85 && distToTrail(x, z) > 2.2 && !nearStart(x, z),
    [0.58, 1.52], undefined, [0.25, 0.46, 0.28],
  );
  place(
    tropBushM, nTropBush,
    (x, z, y) => y > 1.0 && slopeAt(x, z) < 0.88 && (distToRiver(x, z) < 65 || mesaInfo(x, z).s < 1.42) && distToTrail(x, z) > 2.2 && !nearStart(x, z),
    [0.65, 1.45], undefined, [0.29, 0.52, 0.26],
  );
  place(
    bro, nBro,
    (x, z, y) => (y > 42 || (Math.hypot(x - 100, z + 146) < 46 && slopeAt(x, z) < 0.72)) && !nearStart(x, z),
    [0.72, 1.48], undefined, [0.05, 0.62, 0.36],
  );

  // Árvores colossais Samaúma com raízes aéreas emoldurando a selva e o acesso ao Salto Ángel
  const heroGiants: [number, number, number][] = [
    [-54, 412, 1.15], [-2, 418, 1.10], [42, 238, 1.25], [88, 178, 1.18],
    [40, -108, 1.22], [86, -124, 1.16], [POI.waterfallX - 36, -182, 1.28], [POI.waterfallX + 35, -184, 1.24],
  ];
  place(
    colT, nCol,
    (x, z, y) => {
      if (y < 2.0 || y > 58 || slopeAt(x, z) > 0.56 || distToTrail(x, z) < 6.5 || nearStart(x, z) || nearMirador(x, z)) return false;
      const mi = mesaInfo(x, z);
      if (mi.s < 1.08) return false;
      return distToRiver(x, z) < 58 || Math.hypot(x - LAGUNA.x, z - LAGUNA.z) < 130 || mi.s < 1.32;
    },
    [0.88, 1.38], colC, [0.33, 0.54, 0.24], heroGiants,
  );

  // Heliamphora nutans (plantas carnívoras endêmicas dos tepuyes, encostas úmidas e margens musgosas)
  const heroHeli: [number, number, number][] = [
    [-26, 428, 1.15], [-39, 430, 1.05], [70, -118, 1.25], [96, -142, 1.20],
    [POI.waterfallX - 18, -190, 1.30], [POI.waterfallX + 19, -191, 1.22],
  ];
  place(
    heli, nHeli,
    (x, z, y) => {
      if (y < 0.9 || slopeAt(x, z) > 0.72 || distToTrail(x, z) < 1.8 || nearStart(x, z)) return false;
      const mi = mesaInfo(x, z);
      return y > 135 || distToRiver(x, z) < 26 || (mi.s > 1.02 && mi.s < 1.24) || Math.hypot(x - 100, z + 146) < 42;
    },
    [0.75, 1.45], undefined, [0.96, 0.62, 0.34], heroHeli,
  );

  // Drosera roraimae (plantas carnívoras endêmicas em turfeiras úmidas, encostas do tepuy e margens dos rios)
  const heroDrosera: [number, number, number][] = [
    [-28, 431, 1.15], [-36, 429, 1.05], [73, -120, 1.22], [98, -144, 1.18],
    [POI.waterfallX - 16, -193, 1.25], [POI.waterfallX + 17, -192, 1.20],
  ];
  place(
    drosera, nDrosera,
    (x, z, y) => {
      if (y < 0.7 || slopeAt(x, z) > 0.62 || distToTrail(x, z) < 1.6 || nearStart(x, z)) return false;
      const mi = mesaInfo(x, z);
      return y > 130 || distToRiver(x, z) < 20 || (mi.s > 1.02 && mi.s < 1.20) || Math.hypot(x - 100, z + 146) < 38;
    },
    [0.85, 1.55], undefined, [0.98, 0.72, 0.30], heroDrosera,
  );

  // Orquídeas selvagens nativas de Canaima (Cattleya / Sobralia) em rochas úmidas, morichales e base do Salto Ángel
  const heroOrchids: [number, number, number][] = [
    [-32, 426, 1.12], [-18, 428, 1.05], [64, -115, 1.18], [94, -140, 1.15],
    [POI.waterfallX - 21, -187, 1.25], [POI.waterfallX + 20, -189, 1.20],
  ];
  place(
    wildOrchid, nOrchid,
    (x, z, y) => {
      if (y < 1.0 || slopeAt(x, z) > 0.74 || distToTrail(x, z) < 1.8 || nearStart(x, z)) return false;
      const mi = mesaInfo(x, z);
      return distToRiver(x, z) < 34 || Math.hypot(x - LAGUNA.x, z - LAGUNA.z) < 110 || (mi.s > 1.02 && mi.s < 1.30);
    },
    [0.78, 1.38], undefined, undefined, heroOrchids,
  );

  // Samambaias arbóreas e gigantes amazônicas no sub-bosque úmido e ao redor da cachoeira
  const heroGFerns: [number, number, number][] = [
    [-42, 426, 1.20], [-14, 428, 1.15], [POI.waterfallX - 24, -188, 1.35], [POI.waterfallX + 24, -188, 1.30],
    [60, -114, 1.22], [82, -126, 1.18],
  ];
  place(
    gFern, nGFern,
    (x, z, y) => y > 0.8 && y < 56 && slopeAt(x, z) < 0.74 && (distToRiver(x, z) < 46 || Math.hypot(x - LAGUNA.x, z - LAGUNA.z) < 120 || mesaInfo(x, z).s < 1.30) && distToTrail(x, z) > 2.4 && !nearStart(x, z),
    [0.72, 1.36], undefined, [0.31, 0.56, 0.25], heroGFerns,
  );

  // Rochas úmidas de arenito cobertas de musgo e líquens nas margens, selva e base do tepuy
  place(
    mossRock, nMossRock,
    (x, z, y) => y > 0.2 && y < 65 && slopeAt(x, z) < 0.72 && (distToRiver(x, z) < 38 || Math.hypot(x - LAGUNA.x, z - LAGUNA.z) < 125 || mesaInfo(x, z).s < 1.28) && distToTrail(x, z) > 2.5 && !nearStart(x, z),
    [0.65, 2.15], undefined, undefined,
  );

  // Cipós / lianas pendentes naturais emoldurando a mata de galeria e os flancos da cachoeira
  const nLianas = Math.round(180 * density);
  const lianaGeo = lianaGeometry();
  const lianaMat = new THREE.MeshStandardMaterial({
    color: 0x355f22,
    roughness: 0.70,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });
  addCanopyWind(lianaMat, -5.5, 0.26, 0.0, 240, 0.58);
  const lianaMesh = new THREE.InstancedMesh(lianaGeo, lianaMat, nLianas);
  lianaMesh.castShadow = false;
  lianaMesh.receiveShadow = true;
  let lCount = 0, lTries = 0;
  while (lCount < nLianas && lTries < nLianas * 24) {
    lTries++;
    const nearFall = lCount < Math.min(36, nLianas);
    const x = nearFall
      ? POI.waterfallX + (rnd() - 0.5) * 66
      : (rnd() - 0.5) * 460;
    const z = nearFall
      ? -194 + (rnd() - 0.5) * 38
      : (rnd() - 0.5) * 640;
    const y = heightAt(x, z);
    if (y < 1.8 || y > 48 || distToTrail(x, z) < 3.0) continue;
    if (!nearFall && distToRiver(x, z) > 40) continue;
    const hangH = 7.8 + rnd() * 5.2;
    dummy.position.set(x, y + hangH, z);
    dummy.rotation.set(0, rnd() * Math.PI * 2, 0);
    const ls = 0.85 + rnd() * 0.72;
    dummy.scale.set(ls, ls * (0.9 + rnd() * 0.45), ls);
    dummy.updateMatrix();
    lianaMesh.setMatrixAt(lCount++, dummy.matrix);
  }
  lianaMesh.count = lCount;
  lianaMesh.instanceMatrix.needsUpdate = true;
  lianaMesh.computeBoundingSphere();
  group.add(lianaMesh);

  return {
    group,
    update: (t, windX, windZ, playerPos, sunDir, sunColor, nightFactor = 0) => {
      uTime.value = t;
      uWind.value.set(windX, windZ);
      if (playerPos) uCamPos.value.copy(playerPos);
      if (sunDir) uSunDir.value.copy(sunDir).normalize();
      if (sunColor) uSunColor.value.copy(sunColor);
      uNight.value = nightFactor;
    },
  };
}
