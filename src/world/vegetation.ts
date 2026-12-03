import * as THREE from 'three';
import * as BufferGeometryUtils from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { heightAt, slopeAt, mesaInfo, distToRiver, distToTrail } from './terrain';
import { mulberry32, noise2 } from './noise';
import { WORLD_SIZE, LAGUNA, MIRADOR } from './layout';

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

/** 1) Espécie 1 — Moriche (Mauritia flexuosa): palma 3D com tronco anelado curvo e 12 frondes em leque. */
function moricheGeometry() {
  const trunkParts: THREE.BufferGeometry[] = [];
  const segs = 5;
  const segH = 2.05;
  for (let s = 0; s < segs; s++) {
    const t0 = s / segs;
    const t1 = (s + 1) / segs;
    const rBot = 0.34 - t0 * 0.13 + (s === 0 ? 0.08 : 0);
    const rTop = 0.34 - t1 * 0.13;
    const g = new THREE.CylinderGeometry(rTop, rBot, segH + 0.08, 7);
    const leanX = Math.sin(t0 * Math.PI * 0.7) * 0.34;
    g.translate(leanX, s * segH + segH * 0.5, 0);
    trunkParts.push(g.toNonIndexed());
  }
  const fruit = new THREE.DodecahedronGeometry(0.42, 0);
  fruit.scale(1.0, 0.75, 1.0);
  fruit.translate(0.32, 9.75, 0);
  trunkParts.push(fruit.toNonIndexed());
  const trunk = BufferGeometryUtils.mergeGeometries(trunkParts)!;

  const leaves: THREE.BufferGeometry[] = [];
  const makeFrond = (angle: number, pitch: number, len: number, width: number, yOff: number) => {
    const inner = new THREE.ConeGeometry(width, len * 0.58, 4, 1, false);
    inner.scale(1.0, 1.0, 0.26);
    inner.rotateX(Math.PI / 2 + pitch);
    inner.translate(0, 0.25, len * 0.34);

    const tip = new THREE.ConeGeometry(width * 0.72, len * 0.52, 4, 1, false);
    tip.scale(1.0, 1.0, 0.20);
    tip.rotateX(Math.PI / 2 + pitch + 0.44);
    tip.translate(0, -0.22, len * 0.78);

    const frond = BufferGeometryUtils.mergeGeometries([inner.toNonIndexed(), tip.toNonIndexed()])!;
    frond.rotateY(angle);
    frond.translate(0.32, yOff, 0);
    leaves.push(frond);
  };
  for (let i = 0; i < 8; i++) {
    makeFrond((i / 8) * Math.PI * 2, 0.42 + (i % 2) * 0.12, 4.35, 0.95, 10.1);
  }
  for (let i = 0; i < 4; i++) {
    makeFrond((i / 4) * Math.PI * 2 + 0.4, 0.08, 3.25, 0.78, 10.55);
  }
  const crown = BufferGeometryUtils.mergeGeometries(leaves)!;
  crown.computeVertexNormals();
  return { trunk, crown };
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
  return { trunk, crown };
}

/** 3) Espécie 3 — Bonnetia roraimae (árvore retorcida das encostas e platôs de Monte Roraima). */
function bonnetiaTreeGeometry() {
  const trunkParts: THREE.BufferGeometry[] = [];
  // Tronco retorcido em 3 segmentos inclinados + 3 galhos abertos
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

  // Copas em almofadas densas horizontais típicas de Bonnetia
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
  return { trunk, crown };
}

/** 4) Arbusto Composto de Savana (5 tufos orgânicos + ramos basais, substituindo esfera única). */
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
  return merged;
}

/** 5) Arbusto Tropical Folhoso de Encosta (roseta de folhas largas + copa). */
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
  return merged;
}

/** 6) Bromélia Rupestre Composta (Brocchinia micrantha / Stegolepis) em roseta de 9 folhas. */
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
  return merged;
}

export interface VegetationSystem {
  group: THREE.Group;
  update: (t: number, windX: number, windZ: number, playerPos?: THREE.Vector3) => void;
}

export function buildVegetation(seed = 7, density = 1): VegetationSystem {
  const group = new THREE.Group();
  group.name = 'vegetacion';
  const rnd = mulberry32(seed);
  const mor = moricheGeometry();
  const jun = jungleTreeGeometry();
  const bon = bonnetiaTreeGeometry();
  const savShrubGeo = savannaShrubGeometry();
  const tropShrubGeo = tropicalShrubGeometry();
  const broGeo = bromeliaGeometry();

  const uTime = { value: 0 };
  const uWind = { value: new THREE.Vector2(0.2, 0.1) };
  const uCamPos = { value: new THREE.Vector3(0, 0, 0) };

  const addCanopyWind = (mat: THREE.MeshStandardMaterial, swayStartY: number, strength: number, topY: number, maxDrawDist = 420) => {
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uTreeTime = uTime;
      sh.uniforms.uTreeWind = uWind;
      sh.uniforms.uCamPos = uCamPos;
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float uTreeTime;\nuniform vec2 uTreeWind;\nuniform vec3 uCamPos;\nvarying float vCanopyH;')
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          float hFactor = clamp((position.y - ${swayStartY.toFixed(1)}) * 0.25, 0.0, 1.0);
          vCanopyH = clamp((position.y - ${(swayStartY - 1.4).toFixed(1)}) / ${Math.max(1.5, topY - swayStartY + 1.4).toFixed(1)}, 0.0, 1.0);
          #ifdef USE_INSTANCING
          vec3 instPos = instanceMatrix[3].xyz;
          float phase = instPos.x * 0.17 + instPos.z * 0.13;
          // LOD de distância suave para economia de fill-rate no Android (Seção 8)
          float camDist = length(instPos.xz - uCamPos.xz);
          float lodScale = 1.0 - smoothstep(${(maxDrawDist * 0.82).toFixed(1)}, ${maxDrawDist.toFixed(1)}, camDist);
          transformed *= lodScale;
          #else
          float phase = 0.0;
          #endif
          float gust = sin(uTreeTime * 1.65 + phase) * 0.65 + sin(uTreeTime * 2.9 + phase * 1.7) * 0.35;
          transformed.x += (uTreeWind.x * 0.55 + gust * 0.45) * hFactor * ${strength.toFixed(3)};
          transformed.z += (uTreeWind.y * 0.55 + cos(uTreeTime * 1.45 + phase) * 0.35) * hFactor * ${strength.toFixed(3)};`,
        );
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying float vCanopyH;')
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          // Gradiente PBR natural na copa: interior sombreado -> topo iluminado pelo sol de fim de tarde
          vec3 shadeTint = mix(vec3(0.44, 0.52, 0.42), vec3(1.22, 1.18, 0.88), smoothstep(0.06, 0.94, vCanopyH));
          diffuseColor.rgb *= shadeTint;`,
        );
    };
    mat.customProgramCacheKey = () => `sv-canopy-pbr-${swayStartY}-${maxDrawDist}`;
  };

  const morBark = new THREE.MeshStandardMaterial({ color: 0x5c4534, roughness: 0.94, metalness: 0.02 });
  const junBark = new THREE.MeshStandardMaterial({ color: 0x453123, roughness: 0.96, metalness: 0.02 });
  const bonBark = new THREE.MeshStandardMaterial({ color: 0x2e231c, roughness: 0.95, metalness: 0.02 });
  const palmMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.72, metalness: 0.02, side: THREE.DoubleSide });
  const leafyMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78, metalness: 0.01 });
  const bonLeafMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.76, metalness: 0.01 });
  const bushMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.84, metalness: 0.01 });
  const tropBushMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.80, metalness: 0.01 });
  const bromeliaMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.72, metalness: 0.02 });

  addCanopyWind(palmMat, 8.2, 0.26, 11.4, 460);
  addCanopyWind(leafyMat, 6.2, 0.14, 11.6, 460);
  addCanopyWind(bonLeafMat, 3.8, 0.12, 7.2, 420);
  addCanopyWind(bushMat, 0.2, 0.05, 1.3, 240);
  addCanopyWind(tropBushMat, 0.2, 0.06, 1.2, 220);

  const nMor = Math.round(480 * density);
  const nJun = Math.round(680 * density);
  const nBon = Math.round(320 * density);
  const nBush = Math.round(920 * density);
  const nTropBush = Math.round(540 * density);
  const nBro = Math.round(320 * density);

  const morT = new THREE.InstancedMesh(mor.trunk, morBark, nMor);
  const morC = new THREE.InstancedMesh(mor.crown, palmMat, nMor);
  const junT = new THREE.InstancedMesh(jun.trunk, junBark, nJun);
  const junC = new THREE.InstancedMesh(jun.crown, leafyMat, nJun);
  const bonT = new THREE.InstancedMesh(bon.trunk, bonBark, nBon);
  const bonC = new THREE.InstancedMesh(bon.crown, bonLeafMat, nBon);
  const bushM = new THREE.InstancedMesh(savShrubGeo, bushMat, nBush);
  const tropBushM = new THREE.InstancedMesh(tropShrubGeo, tropBushMat, nTropBush);
  const bro = new THREE.InstancedMesh(broGeo, bromeliaMat, nBro);

  morC.userData.noOutline = true;
  for (const m of [morT, morC, junT, junC, bonT, bonC]) {
    m.castShadow = true;
    m.receiveShadow = true;
  }
  bushM.receiveShadow = true;
  tropBushM.receiveShadow = true;
  bro.receiveShadow = true;

  const dummy = new THREE.Object3D();
  const color = new THREE.Color();

  // Prioriza densidade na área jogável e reduz nas bordas distantes para otimizar Android (Seção 8)
  const inPlayableCorridor = (x: number, z: number) => {
    if (distToRiver(x, z) < 165) return true;
    if (Math.hypot(x - LAGUNA.x, z - LAGUNA.z) < 190) return true;
    if (Math.hypot(x - MIRADOR.x, z - MIRADOR.z) < 160) return true;
    if (mesaInfo(x, z).s < 1.45) return true;
    return rnd() < 0.35;
  };

  const place = (
    inst: THREE.InstancedMesh,
    count: number,
    accept: (x: number, z: number, y: number) => boolean,
    scale: [number, number],
    crown?: THREE.InstancedMesh,
    tint?: [number, number, number],
  ) => {
    let placed = 0, tries = 0;
    while (placed < count && tries < count * 42) {
      tries++;
      const x = (rnd() - 0.5) * WORLD_SIZE * 0.92, z = (rnd() - 0.5) * WORLD_SIZE * 0.92;
      if (!inPlayableCorridor(x, z)) continue;
      const y = heightAt(x, z);
      if (!accept(x, z, y)) continue;
      // Agrupamento orgânico por ruído para evitar distribuição uniforme artificial (Seção 9)
      const patch = 0.5 + 0.5 * noise2(x * 0.025 + seed, z * 0.025 - seed);
      if (rnd() > 0.35 + patch * 0.65) continue;

      const s = (scale[0] + rnd() * (scale[1] - scale[0])) * (0.88 + patch * 0.24);
      dummy.position.set(x, y - 0.22, z);
      dummy.rotation.set((rnd() - 0.5) * 0.12, rnd() * Math.PI * 2, (rnd() - 0.5) * 0.12);
      dummy.scale.set(s * (0.88 + rnd() * 0.24), s * (0.85 + rnd() * 0.30), s * (0.88 + rnd() * 0.24));
      dummy.updateMatrix();
      inst.setMatrixAt(placed, dummy.matrix);
      if (crown) crown.setMatrixAt(placed, dummy.matrix);
      if (tint) {
        color.setHSL(
          tint[0] + (rnd() - 0.5) * 0.065,
          THREE.MathUtils.clamp(tint[1] + (rnd() - 0.5) * 0.14, 0.22, 0.85),
          THREE.MathUtils.clamp(tint[2] + (rnd() - 0.5) * 0.12, 0.16, 0.55),
        );
        (crown ?? inst).setColorAt(placed, color);
      }
      placed++;
    }
    inst.count = placed;
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    inst.computeBoundingSphere();
    if (crown) {
      crown.count = placed;
      crown.instanceMatrix.needsUpdate = true;
      if (crown.instanceColor) crown.instanceColor.needsUpdate = true;
      crown.computeBoundingSphere();
    }
  };

  const nearStart = (x: number, z: number) => Math.hypot(x + 34, z - 436) < 8 || Math.hypot(x + 22, z - 440) < 6;
  const nearMirador = (x: number, z: number) => {
    if (Math.hypot(x - 100, z + 146) < 26) return true;
    const ax = 104, az = -150, bx = 62, bz = -232;
    const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2)));
    return Math.hypot(x - (ax + (bx - ax) * t), z - (az + (bz - az) * t)) < 14 + t * 30;
  };

  // 1) Moriches 3D: perto da água e veredas úmidas da Gran Sabana
  place(
    morT,
    nMor,
    (x, z, y) => y > 1.2 && y < 30 && slopeAt(x, z) < 0.45 && distToRiver(x, z) < 74 && distToTrail(x, z) > 3.2 && !nearStart(x, z) && !nearMirador(x, z),
    [0.82, 1.36],
    morC,
    [0.26, 0.52, 0.33],
  );
  // 2) Árvores de selva de galeria 3D (Ceiba/Copaíba)
  place(
    junT,
    nJun,
    (x, z, y) => {
      if (y < 1.5 || slopeAt(x, z) > 0.78 || distToTrail(x, z) < 3.5 || nearStart(x, z) || nearMirador(x, z)) return false;
      const mi = mesaInfo(x, z);
      if (mi.s < 1.02) return false;
      return (mi.s < 1.36 && y < 68) || distToRiver(x, z) < 48 || rnd() < 0.07;
    },
    [0.78, 1.52],
    junC,
    [0.30, 0.48, 0.26],
  );
  // 3) Bonnetia roraimae 3D: encostas dos tepuis, taludes altos e bosques de savana
  place(
    bonT,
    nBon,
    (x, z, y) => {
      if (y < 2.2 || slopeAt(x, z) > 0.88 || distToTrail(x, z) < 3.2 || nearStart(x, z) || nearMirador(x, z)) return false;
      const mi = mesaInfo(x, z);
      return (mi.s > 1.03 && mi.s < 1.42) || (mi.s < 0.96 && y > 90 && rnd() < 0.25) || (y > 9.0 && y < 48.0);
    },
    [0.75, 1.42],
    bonC,
    [0.28, 0.44, 0.23],
  );
  // 4) Arbustos compostos de savana 3D
  place(
    bushM,
    nBush,
    (x, z, y) => y > 1.1 && slopeAt(x, z) < 0.85 && distToTrail(x, z) > 2.2 && !nearStart(x, z),
    [0.58, 1.52],
    undefined,
    [0.25, 0.46, 0.28],
  );
  // 5) Arbustos tropicais folhosos de encosta e margem
  place(
    tropBushM,
    nTropBush,
    (x, z, y) => y > 1.0 && slopeAt(x, z) < 0.88 && (distToRiver(x, z) < 65 || mesaInfo(x, z).s < 1.42) && distToTrail(x, z) > 2.2 && !nearStart(x, z),
    [0.65, 1.45],
    undefined,
    [0.29, 0.52, 0.26],
  );
  // 6) Bromélias rupestres avermelhadas/douradas 3D (encostas rochosas, Mirador e cimas)
  place(
    bro,
    nBro,
    (x, z, y) => (y > 42 || (Math.hypot(x - 100, z + 146) < 46 && slopeAt(x, z) < 0.72)) && !nearStart(x, z),
    [0.72, 1.48],
    undefined,
    [0.05, 0.62, 0.36],
  );

  group.add(morT, morC, junT, junC, bonT, bonC, bushM, tropBushM, bro);
  return {
    group,
    update: (t, windX, windZ, playerPos) => {
      uTime.value = t;
      uWind.value.set(windX, windZ);
      if (playerPos) uCamPos.value.copy(playerPos);
    },
  };
}

