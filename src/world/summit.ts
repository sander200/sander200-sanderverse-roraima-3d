import * as THREE from 'three';
import * as BufferGeometryUtils from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { heightAt, mesaInfo, RAMP } from './terrain';
import { mulberry32 } from './noise';
import { MESAS } from './layout';
import { createInstancedLOD, type LODController } from './lod';

// Cima del Auyantepuy (estilo Roraima): laberinto de roca negra, grietas con nubes,
// Valle de los Cristales, flora endémica y las ruinas del árbol Wazacá.

const V2 = (x: number, z: number) => new THREE.Vector2(x, z);
const end = RAMP[RAMP.length - 1];
const center = MESAS[0];
const dir = V2(center.x - end.x, center.z - end.z).normalize();
const side = V2(-dir.y, dir.x);
const at = (fwd: number, sd = 0) => ({ x: end.x + dir.x * fwd + side.x * sd, z: end.z + dir.y * fwd + side.y * sd });

export const SUMMIT = {
  rampTop: at(6),
  entry: at(16),
  chasm: at(32),
  mushroom: at(42, -24),
  mazeIn: at(48, 6),
  crystals: at(100, 22),
  wazaca: at(150, -6),
  ladderTop: at(3, 9),
  dir, side,
};
/** camino serpenteante del laberinto (las piedras lo respetan) */
export const MAZE_PATH = [at(16), at(40, 4), at(52, -10), at(64, 6), at(76, -8), at(88, 10), at(100, 22), at(112, 8), at(126, -12), at(140, -2), at(150, -6)];

export const CHASM = (() => {
  const c = SUMMIT.chasm;
  const half = 38;
  return { a: { x: c.x - side.x * half, z: c.z - side.y * half }, b: { x: c.x + side.x * half, z: c.z + side.y * half }, w: 3.4 };
})();
export function inChasm(x: number, z: number) {
  const { a, b, w } = CHASM;
  const dx = b.x - a.x, dz = b.z - a.z;
  const t = ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz);
  if (t < 0 || t > 1) return false;
  return Math.hypot(x - (a.x + dx * t), z - (a.z + dz * t)) < w / 2;
}
function distToPath(x: number, z: number) {
  let d = Infinity;
  for (let i = 0; i < MAZE_PATH.length - 1; i++) {
    const a = MAZE_PATH[i], b = MAZE_PATH[i + 1];
    const dx = b.x - a.x, dz = b.z - a.z;
    const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz)));
    d = Math.min(d, Math.hypot(x - (a.x + dx * t), z - (a.z + dz * t)));
  }
  return d;
}

export interface Blocker { x: number; z: number; r: number; }

export function buildSummit(density = 1, lod?: LODController) {
  const group = new THREE.Group(); group.name = 'cima';
  const rnd = mulberry32(42);
  const d = new THREE.Object3D();
  const blockers: Blocker[] = [];
  const onTop = (x: number, z: number) => mesaInfo(x, z).s < 0.96 && Math.hypot(x - CHASM.a.x, z - CHASM.a.z) > 0 && !inChasm(x, z);

  // --- rocas negras erosionadas (arenisca con algas negras) ---
  const rockGeo = (() => {
    const parts: THREE.BufferGeometry[] = [];
    let y = 0;
    for (let k = 0; k < 4; k++) {
      const h = 1.6 + k * 0.3, r = 1.25 - k * 0.12 + (k === 2 ? 0.35 : 0); // capas con "cintura" erosionada
      const g = new THREE.CylinderGeometry(r * 0.9, r, h, 7, 1); g.translate(0, y + h / 2, 0); y += h; parts.push(g.toNonIndexed());
    }
    const cap = new THREE.CylinderGeometry(1.5, 1.0, 0.9, 7); cap.translate(0, y + 0.45, 0); parts.push(cap.toNonIndexed());
    const g = BufferGeometryUtils.mergeGeometries(parts)!;
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) { const n = Math.sin(p.getX(i) * 3.1 + p.getY(i) * 1.7) * 0.12; p.setX(i, p.getX(i) * (1 + n)); p.setZ(i, p.getZ(i) * (1 - n)); }
    g.computeVertexNormals(); return g;
  })();
  const rockL1 = (() => {
    const g = new THREE.CylinderGeometry(1.3, 1.15, 8.8, 5, 1);
    g.translate(0, 4.4, 0);
    g.computeVertexNormals();
    return g;
  })();
  const rockL2 = (() => {
    const g = new THREE.BoxGeometry(2.2, 8.6, 2.2);
    g.translate(0, 4.3, 0);
    g.computeVertexNormals();
    return g;
  })();
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x2a2930, roughness: 0.72, metalness: 0.06, flatShading: false });
  rockMat.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n\n#ifdef USE_INSTANCING\nvW = (modelMatrix * instanceMatrix * vec4(transformed,1.0)).xyz;\n#else\nvW = (modelMatrix * vec4(transformed,1.0)).xyz;\n#endif\n');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <color_fragment>', `#include <color_fragment>
      float streak = smoothstep(0.55, 1.0, sin(vW.x * 2.3 + vW.z * 1.9 + sin(vW.y * 0.7) * 1.5));
      float band = 0.5 + 0.5 * sin(vW.y * 3.0);
      float mossPatch = smoothstep(0.66, 0.92, sin(vW.x * 1.4 - vW.z * 1.2 + vW.y * 0.8));
      vec3 baseRock = mix(vec3(0.42, 0.30, 0.24), vec3(0.08, 0.085, 0.11), 0.52 + 0.38 * streak) * (0.86 + 0.26 * band);
      diffuseColor.rgb = mix(baseRock, vec3(0.64, 0.54, 0.18), mossPatch * 0.34);`);
  };
  const rockFarMat = new THREE.MeshLambertMaterial({ color: 0x1d1b1a });
  const nRocks = Math.round(140 * Math.max(0.6, density));
  const rocksLOD = createInstancedLOD(nRocks, {
    lod0Geo: rockGeo, lod0Mat: rockMat,
    lod1Geo: rockL1, lod1Mat: rockMat,
    lod2Geo: rockL2, lod2Mat: rockFarMat,
    distances: [85, 195, 360],
    castShadow: true, receiveShadow: true, name: 'LOD_SummitRocks',
  });
  group.add(rocksLOD.group);
  lod?.register(rocksLOD);

  let placed = 0, tries = 0;
  const mc = at(85, 0);
  while (placed < nRocks && tries < 6000) {
    tries++;
    const a = rnd() * Math.PI * 2, r = 10 + rnd() * 95;
    const x = mc.x + Math.cos(a) * r, z = mc.z + Math.sin(a) * r;
    if (
      !onTop(x, z) ||
      distToPath(x, z) < 4.2 ||
      Math.hypot(x - SUMMIT.wazaca.x, z - SUMMIT.wazaca.z) < 26 ||
      Math.hypot(x - SUMMIT.crystals.x, z - SUMMIT.crystals.z) < 18 ||
      Math.hypot(x - SUMMIT.mushroom.x, z - SUMMIT.mushroom.z) < 16
    ) continue;
    const sc = 1.6 + rnd() * 2.2, sy = 1.2 + rnd() * 1.8;
    d.position.set(x, heightAt(x, z) - 0.5, z); d.rotation.set(0, rnd() * 6.28, 0); d.scale.set(sc, sy, sc * (0.8 + rnd() * 0.4)); d.updateMatrix();
    rocksLOD.setInstance(placed++, d.matrix);
    blockers.push({ x, z, r: sc * 1.15 });
  }
  rocksLOD.finalize(placed);

  // --- grieta con nubes (abismo) ---
  {
    const { a, b, w } = CHASM;
    const N = 40, pos: number[] = [], uv: number[] = [], idx: number[] = [];
    for (let i = 0; i <= N; i++) {
      const t = i / N; const x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t;
      for (const sgn of [-1, 1]) {
        const px = x + dir.x * sgn * w / 2, pz = z + dir.y * sgn * w / 2;
        pos.push(px, heightAt(px, pz) + 0.06, pz); uv.push(t * 12, sgn < 0 ? 0 : 1);
      }
      if (i < N) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    const mat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 } }, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2,
      vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `uniform float uTime; varying vec2 vUv;
        float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
        float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
        void main(){ float e = abs(vUv.y-0.5)*2.; float depth = 1.-e*e;
          float c = n(vec2(vUv.x*1.5 + uTime*0.15, vUv.y*3. - uTime*0.05)) * 0.6 + n(vec2(vUv.x*4. - uTime*0.3, vUv.y*6.))*0.4;
          vec3 abyss = mix(vec3(0.05,0.05,0.06), vec3(0.85,0.88,0.9), smoothstep(0.45,0.8,c)*depth*0.9);
          vec3 edge = vec3(0.12,0.1,0.09);
          gl_FragColor = vec4(mix(edge, abyss, smoothstep(0.05,0.35,depth)), 1.); }`,
    });
    const chasm = new THREE.Mesh(g, mat); chasm.renderOrder = 1; group.add(chasm);
    (group.userData as any).chasmMat = mat;
  }

  // --- Valle de los Cristales: cuarzo blanco y rosado, translúcido y con brillo sutil ---
  const crystalGeo = (() => { const g = new THREE.CylinderGeometry(0.22, 0.26, 1.6, 6); g.translate(0, 0.8, 0); const tip = new THREE.ConeGeometry(0.22, 0.5, 6); tip.translate(0, 1.85, 0); return BufferGeometryUtils.mergeGeometries([g.toNonIndexed(), tip.toNonIndexed()])!; })();
  const mkCryMat = (col: number, em: number) => new THREE.MeshStandardMaterial({ color: col, emissive: em, emissiveIntensity: 0.45, roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.78, flatShading: true });
  const white = mkCryMat(0xf4f4ff, 0xbfd8ff), pink = mkCryMat(0xf2b8d0, 0xff8fc0);
  const nCl = Math.round(34 * Math.max(0.6, density));
  const cw = new THREE.InstancedMesh(crystalGeo, white, nCl * 5), cp = new THREE.InstancedMesh(crystalGeo, pink, nCl * 4);
  let iw = 0, ip = 0;
  for (let c = 0; c < nCl; c++) {
    const a = rnd() * 6.28, r = rnd() * 16;
    const x = SUMMIT.crystals.x + Math.cos(a) * r, z = SUMMIT.crystals.z + Math.sin(a) * r;
    if (distToPath(x, z) < 2) continue;
    const y = heightAt(x, z);
    const k = 3 + Math.floor(rnd() * 6);
    for (let j = 0; j < k; j++) {
      d.position.set(x + (rnd() - 0.5) * 0.9, y - 0.2, z + (rnd() - 0.5) * 0.9);
      d.rotation.set((rnd() - 0.5) * 1.1, rnd() * 6.28, (rnd() - 0.5) * 1.1);
      const s = 0.5 + rnd() * 1.3; d.scale.set(s, s * (0.8 + rnd() * 0.8), s); d.updateMatrix();
      if (rnd() < 0.55 && iw < cw.count) cw.setMatrixAt(iw++, d.matrix); else if (ip < cp.count) cp.setMatrixAt(ip++, d.matrix);
    }
  }
  cw.count = iw; cp.count = ip; group.add(cw, cp);

  // cristal de luz (el que se puede tomar)
  const lightCrystal = new THREE.Group();
  {
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), new THREE.MeshBasicMaterial({ color: 0xfff2d0 }));
    core.scale.y = 1.8;
    const glow = new THREE.Mesh(new THREE.SphereGeometry(1.1, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffd9a0, transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, depthWrite: false }));
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.8, 1, 7), rockMat); ped.position.y = -1.0;
    lightCrystal.add(core, glow, ped);
    const p = SUMMIT.crystals; lightCrystal.position.set(p.x, heightAt(p.x, p.z) + 1.5, p.z);
    group.add(lightCrystal);
  }

  // =========================================================================
  // CENÁRIOS ICÔNICOS DO CUME DO MONTE RORAIMA (Ref. Fotos 3, 5, 7 e 8)
  // =========================================================================

  // Material PBR de rocha escura estratificada do platô com crostas ocre-ferruginosas e líquens
  const stratifiedSummitMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.84,
    metalness: 0.04,
    vertexColors: true,
    flatShading: false,
  });

  // Material espelho natural para poças de chuva rasas no arenito preto (Ref. Fotos 3 e 7)
  const mirrorPuddleMat = new THREE.MeshPhysicalMaterial({
    color: 0x3b5870,
    roughness: 0.03,
    metalness: 0.14,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    reflectivity: 0.96,
    transparent: true,
    opacity: 0.86,
  });

  // 1) PEDRA COGUMELO ("La Roca Hongo" — Ref. Foto 3)
  {
    const mp = SUMMIT.mushroom;
    const my = heightAt(mp.x, mp.z);
    const mushParts: THREE.BufferGeometry[] = [];
    // Pedestal estreito erodido + 5 discos horizontais salientes de arenito estratificado escuro
    const strataSpecs: [number, number, number, number, number][] = [
      // [radiusTop, radiusBottom, height, yCenter, xShift]
      [0.92, 1.85, 1.15, 0.55, 0.0],
      [0.86, 0.98, 2.35, 2.15, -0.04],
      [2.15, 1.15, 1.15, 3.65, 0.08],
      [2.48, 1.92, 0.88, 4.55, -0.06],
      [2.28, 2.52, 0.82, 5.32, 0.05],
      [2.56, 2.02, 0.78, 6.02, -0.04],
      [1.82, 2.32, 0.68, 6.68, 0.02],
    ];
    const cBlack = new THREE.Color(0x181617);
    const cRedSand = new THREE.Color(0x47332a);
    const cOchre = new THREE.Color(0x6b4b32);
    const cLichen = new THREE.Color(0x525c39);
    const tc = new THREE.Color();

    for (const [rt, rb, h, yc, xs] of strataSpecs) {
      const cyl = new THREE.CylinderGeometry(rt, rb, h, 14, 3);
      const p = cyl.attributes.position as THREE.BufferAttribute;
      const cols = new Float32Array(p.count * 3);
      for (let i = 0; i < p.count; i++) {
        const vx = p.getX(i), vy = p.getY(i), vz = p.getZ(i);
        const ang = Math.atan2(vz, vx);
        const crag = 1 + Math.sin(ang * 5 + yc * 1.9) * 0.14 + Math.cos(ang * 9 - vy * 4.5) * 0.09 + Math.sin(vy * 14.0) * 0.06;
        const wx = vx * crag + xs;
        const wy = vy + yc;
        const wz = vz * crag * 0.92;
        p.setXYZ(i, wx, wy, wz);
        const layer = 0.5 + 0.5 * Math.sin(wy * 7.8 + ang * 2.0);
        tc.copy(cBlack).lerp(cRedSand, layer * 0.58).lerp(cOchre, Math.max(0, layer - 0.55) * 0.45);
        if (wy > 6.45 && Math.sin(wx * 2.4 + wz * 2.1) > 0.15) tc.lerp(cLichen, 0.42);
        cols[i * 3] = tc.r; cols[i * 3 + 1] = tc.g; cols[i * 3 + 2] = tc.b;
      }
      cyl.setAttribute('color', new THREE.BufferAttribute(cols, 3));
      cyl.computeVertexNormals();
      mushParts.push(cyl.toNonIndexed());
    }

    // Lajes planas fraturadas de arenito escuro ao redor da base (Ref. Foto 3)
    const slabRing: [number, number, number, number][] = [
      [-4.2, 3.8, 3.6, 0.35],
      [4.5, 2.4, 3.2, 0.32],
      [-2.8, -4.6, 3.8, 0.38],
      [3.4, -3.9, 3.1, 0.34],
      [-6.8, -1.2, 4.0, 0.42],
      [7.2, 0.8, 3.8, 0.44],
    ];
    for (const [sx, sz, sr, sh] of slabRing) {
      const sg = new THREE.CylinderGeometry(sr * 0.95, sr, sh, 9, 1);
      const sp = sg.attributes.position as THREE.BufferAttribute;
      const sc = new Float32Array(sp.count * 3);
      for (let i = 0; i < sp.count; i++) {
        const vx = sp.getX(i), vy = sp.getY(i), vz = sp.getZ(i);
        const w = 1 + Math.sin(vx * 1.4 + vz * 1.6) * 0.12;
        sp.setXYZ(i, vx * w + sx, vy + sh * 0.35, vz * w + sz);
        tc.copy(cBlack).lerp(cRedSand, 0.25 + 0.2 * Math.sin(vx + vz));
        sc[i * 3] = tc.r; sc[i * 3 + 1] = tc.g; sc[i * 3 + 2] = tc.b;
      }
      sg.setAttribute('color', new THREE.BufferAttribute(sc, 3));
      sg.computeVertexNormals();
      mushParts.push(sg.toNonIndexed());
    }

    const mushroomMesh = new THREE.Mesh(BufferGeometryUtils.mergeGeometries(mushParts)!, stratifiedSummitMat);
    mushroomMesh.position.set(mp.x, my - 0.15, mp.z);
    mushroomMesh.castShadow = true;
    mushroomMesh.receiveShadow = true;
    group.add(mushroomMesh);
    blockers.push({ x: mp.x, z: mp.z, r: 2.1 });

    // Poças de água da chuva refletindo o céu azul ao lado da Pedra Cogumelo (Ref. Foto 3)
    const mushPuddles: [number, number, number, number][] = [
      [2.6, 2.9, 2.5, 1.5],
      [-3.5, 5.6, 2.2, 1.3],
      [5.4, -1.8, 1.9, 1.2],
    ];
    for (const [px, pz, rx, rz] of mushPuddles) {
      const pg = new THREE.CircleGeometry(1, 20);
      pg.scale(rx, rz, 1);
      pg.rotateX(-Math.PI / 2);
      const pm = new THREE.Mesh(pg, mirrorPuddleMat);
      pm.position.set(mp.x + px, heightAt(mp.x + px, mp.z + pz) + 0.08, mp.z + pz);
      group.add(pm);
    }

    // Bromélias terrestres pontiagudas com pontas bronze-avermelhadas em primeiro plano (Ref. Foto 3)
    const bromeliadGeo = (() => {
      const parts: THREE.BufferGeometry[] = [];
      for (let k = 0; k < 11; k++) {
        const ring = k < 5 ? 0 : 1;
        const g = new THREE.ConeGeometry(0.11, ring === 0 ? 1.15 : 0.85, 3);
        const gp = g.attributes.position as THREE.BufferAttribute;
        const gc = new Float32Array(gp.count * 3);
        const cBase = new THREE.Color(0x4b6e24);
        const cTip = new THREE.Color(0x9a4822);
        const tmp = new THREE.Color();
        for (let i = 0; i < gp.count; i++) {
          const tTip = Math.max(0, Math.min(1, (gp.getY(i) + 0.55) / 1.1));
          tmp.copy(cBase).lerp(cTip, Math.pow(tTip, 2.2) * 0.85);
          gc[i * 3] = tmp.r; gc[i * 3 + 1] = tmp.g; gc[i * 3 + 2] = tmp.b;
        }
        g.setAttribute('color', new THREE.BufferAttribute(gc, 3));
        g.translate(0, ring === 0 ? 0.56 : 0.42, 0);
        g.rotateX(ring === 0 ? 0.52 : 0.92);
        g.rotateY((k / (ring === 0 ? 5 : 6)) * Math.PI * 2 + ring * 0.4);
        parts.push(g.toNonIndexed());
      }
      return BufferGeometryUtils.mergeGeometries(parts)!;
    })();
    const bromeliadMat = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.65, flatShading: true });
    const nMushBrom = Math.round(48 * Math.max(0.6, density));
    const mushBrom = new THREE.InstancedMesh(bromeliadGeo, bromeliadMat, nMushBrom);
    for (let i = 0; i < nMushBrom; i++) {
      const ang = rnd() * Math.PI * 2;
      const rad = 3.2 + rnd() * 12.5;
      const bx = mp.x + Math.cos(ang) * rad;
      const bz = mp.z + Math.sin(ang) * rad;
      d.position.set(bx, heightAt(bx, bz) - 0.04, bz);
      d.rotation.set(0, rnd() * Math.PI * 2, 0);
      d.scale.setScalar(0.75 + rnd() * 0.85);
      d.updateMatrix();
      mushBrom.setMatrixAt(i, d.matrix);
    }
    mushBrom.instanceMatrix.needsUpdate = true;
    group.add(mushBrom);
  }

  // 2) JACUZZIS DE QUARTZO ROSADO, CASCATAS FERRUGINOSAS E FLORES LARANJA STEGOLEPIS (Ref. Foto 8 & Foto 7)
  const cascadeTrickleUniforms = {
    uTime: { value: 0 },
    uSunColor: { value: new THREE.Color(0xffe5b8) },
  };
  {
    const cp = SUMMIT.crystals;
    const poolOffsets: [number, number, number, number][] = [
      // [xOff, zOff, rx, rz]
      [-4.2, 3.6, 4.4, 2.8],
      [4.8, 5.2, 3.6, 2.5],
      [1.2, -4.8, 4.0, 2.6],
    ];

    const pinkSandMat = new THREE.MeshStandardMaterial({
      color: 0xf1cfd6,
      roughness: 0.72,
      metalness: 0.06,
    });
    const jacuzziWaterMat = new THREE.MeshPhysicalMaterial({
      color: 0xd9a77a,
      roughness: 0.04,
      metalness: 0.05,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      transparent: true,
      opacity: 0.54,
    });
    const rustParts: THREE.BufferGeometry[] = [];
    const cDarkSlate = new THREE.Color(0x1f1d1f);
    const cRust = new THREE.Color(0xb84c18);
    const cRustBright = new THREE.Color(0xd96e26);
    const tc = new THREE.Color();

    for (const [ox, oz, rx, rz] of poolOffsets) {
      const px = cp.x + ox;
      const pz = cp.z + oz;
      const py = heightAt(px, pz);

      // Fundo de areia de quartzo rosado-branco (Ref. Foto 8)
      const sandGeo = new THREE.CircleGeometry(1, 24);
      sandGeo.scale(rx, rz, 1);
      sandGeo.rotateX(-Math.PI / 2);
      const sandMesh = new THREE.Mesh(sandGeo, pinkSandMat);
      sandMesh.position.set(px, py + 0.09, pz);
      sandMesh.receiveShadow = true;
      group.add(sandMesh);

      // Espelho d'água cristalino levemente âmbar sobre a areia rosada
      const wGeo = new THREE.CircleGeometry(1, 24);
      wGeo.scale(rx * 0.96, rz * 0.96, 1);
      wGeo.rotateX(-Math.PI / 2);
      const wMesh = new THREE.Mesh(wGeo, jacuzziWaterMat);
      wMesh.position.set(px, py + 0.24, pz);
      group.add(wMesh);

      // Degraus de rocha ferruginosa alaranjada + borda de arenito escuro estratificado (Ref. Foto 8)
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2 + 0.35;
        const bx = ox + Math.cos(a) * (rx + 0.55);
        const bz = oz + Math.sin(a) * (rz + 0.55);
        const isRustLedge = k === 0 || k === 3;
        const g = new THREE.BoxGeometry(isRustLedge ? 3.2 : 2.5, isRustLedge ? 1.15 : 0.72, isRustLedge ? 1.8 : 1.5, 4, 3, 3);
        const p = g.attributes.position as THREE.BufferAttribute;
        const cols = new Float32Array(p.count * 3);
        for (let i = 0; i < p.count; i++) {
          const vx = p.getX(i), vy = p.getY(i), vz = p.getZ(i);
          const n = Math.sin(vx * 3.1 + vz * 2.8) * 0.14;
          p.setXYZ(i, vx + n, vy + Math.cos(vx * 2.4) * 0.08, vz - n);
          if (isRustLedge) {
            tc.copy(cRust).lerp(cRustBright, Math.max(0, (vy + 0.6) * 0.8));
          } else {
            tc.copy(cDarkSlate).lerp(cRust, Math.max(0, (vy + 0.3) * 0.35));
          }
          cols[i * 3] = tc.r; cols[i * 3 + 1] = tc.g; cols[i * 3 + 2] = tc.b;
        }
        g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
        g.rotateY(-a);
        g.translate(cp.x + bx, heightAt(cp.x + bx, cp.z + bz) + (isRustLedge ? 0.52 : 0.28), cp.z + bz);
        g.computeVertexNormals();
        rustParts.push(g.toNonIndexed());
      }
    }

    // Paredes estratificadas escuras emoldurando o pequeno cânion dos Jacuzzis (Ref. Foto 8)
    const canyonFlanks: [number, number, number, number, number][] = [
      [-11.5, -5.5, 6.5, 6.2, 5.2],
      [11.8, -3.5, 6.2, 5.8, 5.0],
      [-10.2, 8.8, 5.6, 4.4, 4.6],
      [10.5, 9.4, 5.8, 4.8, 4.8],
      [0.4, -12.2, 9.2, 5.6, 4.4],
    ];
    for (const [fx0, fz0, fw, fh, fd] of canyonFlanks) {
      const g = new THREE.BoxGeometry(fw, fh, fd, 5, 5, 4);
      const p = g.attributes.position as THREE.BufferAttribute;
      const cols = new Float32Array(p.count * 3);
      for (let i = 0; i < p.count; i++) {
        const vx = p.getX(i), vy = p.getY(i), vz = p.getZ(i);
        const strata = Math.sin(vy * 4.5 + vx * 0.8) * 0.28;
        p.setXYZ(i, vx + strata, vy, vz + strata * 0.7);
        const band = 0.5 + 0.5 * Math.sin(vy * 5.2);
        tc.copy(cDarkSlate).lerp(cRust, band * 0.22);
        cols[i * 3] = tc.r; cols[i * 3 + 1] = tc.g; cols[i * 3 + 2] = tc.b;
      }
      g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
      g.translate(cp.x + fx0, heightAt(cp.x + fx0, cp.z + fz0) + fh * 0.42, cp.z + fz0);
      g.computeVertexNormals();
      rustParts.push(g.toNonIndexed());
    }

    const jacuzziRocks = new THREE.Mesh(BufferGeometryUtils.mergeGeometries(rustParts)!, stratifiedSummitMat);
    jacuzziRocks.castShadow = true;
    jacuzziRocks.receiveShadow = true;
    group.add(jacuzziRocks);

    // Pequenas cascatas espumantes escorrendo pelos degraus ferruginosos para dentro das piscinas rosadas (Ref. Foto 8)
    const trickleMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: cascadeTrickleUniforms,
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uSunColor;
        varying vec2 vUv;
        float th(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float tn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
          return mix(mix(th(i), th(i+vec2(1,0)), f.x), mix(th(i+vec2(0,1)), th(i+1.0), f.x), f.y); }
        void main() {
          float edge = smoothstep(0.0, 0.24, vUv.x) * smoothstep(1.0, 0.76, vUv.x);
          float flow = tn(vec2(vUv.x * 12.0, vUv.y * 10.0 + uTime * 3.8));
          float foam = smoothstep(0.32, 0.78, flow);
          vec3 col = mix(vec3(0.86, 0.90, 0.92), uSunColor, 0.22);
          gl_FragColor = vec4(col, (0.35 + foam * 0.55) * edge);
        }
      `,
    });
    const tricklePos: [number, number, number][] = [
      [-1.1, 3.6, 0.3],
      [2.1, 5.2, -0.4],
      [1.2, -2.0, 0.0],
    ];
    for (const [tx, tz, rotY] of tricklePos) {
      const tm = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.45), trickleMat);
      const wx = cp.x + tx, wz = cp.z + tz;
      tm.position.set(wx, heightAt(wx, wz) + 0.65, wz);
      tm.rotation.set(-0.38, rotY, 0);
      group.add(tm);
    }

    // Flores endêmicas Stegolepis (tufos altos de folhas verdes com flores laranja-ouro vibrantes — Ref. Foto 8)
    const stegGeo = (() => {
      const parts: THREE.BufferGeometry[] = [];
      const cLeaf = new THREE.Color(0x2e6e1f);
      const cStem = new THREE.Color(0x568028);
      const cFlower = new THREE.Color(0xff9d16);
      const cFlowerTip = new THREE.Color(0xffd236);
      const paint = (g: THREE.BufferGeometry, a: THREE.Color, b: THREE.Color) => {
        const p = g.attributes.position as THREE.BufferAttribute;
        const c = new Float32Array(p.count * 3);
        const tmp = new THREE.Color();
        for (let i = 0; i < p.count; i++) {
          const u = Math.max(0, Math.min(1, p.getY(i) * 0.9 + 0.5));
          tmp.copy(a).lerp(b, u);
          c[i * 3] = tmp.r; c[i * 3 + 1] = tmp.g; c[i * 3 + 2] = tmp.b;
        }
        g.setAttribute('color', new THREE.BufferAttribute(c, 3));
        return g.toNonIndexed();
      };
      // Folhas longas em leque
      for (let k = 0; k < 7; k++) {
        const leaf = new THREE.ConeGeometry(0.08, 1.15, 3);
        leaf.translate(0, 0.55, 0);
        leaf.rotateX(0.46 + (k % 2) * 0.16);
        leaf.rotateY((k / 7) * Math.PI * 2);
        parts.push(paint(leaf, cLeaf, cStem));
      }
      // 3 hastes florais finas com cabeças laranja-amarelas marcantes
      for (let k = 0; k < 3; k++) {
        const ang = k * 2.1 + 0.4;
        const ox = Math.cos(ang) * 0.18, oz = Math.sin(ang) * 0.18;
        const stem = new THREE.CylinderGeometry(0.02, 0.028, 1.35, 4);
        stem.translate(ox, 0.68, oz);
        parts.push(paint(stem, cLeaf, cStem));
        const head = new THREE.DodecahedronGeometry(0.14, 0);
        head.scale(1.1, 0.85, 1.1);
        head.translate(ox, 1.36, oz);
        parts.push(paint(head, cFlower, cFlowerTip));
      }
      return BufferGeometryUtils.mergeGeometries(parts)!;
    })();
    const stegMat = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.62, flatShading: true });
    const nSteg = Math.round(75 * Math.max(0.6, density));
    const stegMesh = new THREE.InstancedMesh(stegGeo, stegMat, nSteg);
    for (let i = 0; i < nSteg; i++) {
      const a = rnd() * Math.PI * 2;
      const r = 3.6 + rnd() * 14.5;
      const sx = cp.x + Math.cos(a) * r;
      const sz = cp.z + Math.sin(a) * r;
      d.position.set(sx, heightAt(sx, sz) - 0.04, sz);
      d.rotation.set(0, rnd() * Math.PI * 2, 0);
      d.scale.setScalar(0.82 + rnd() * 0.72);
      d.updateMatrix();
      stegMesh.setMatrixAt(i, d.matrix);
    }
    stegMesh.instanceMatrix.needsUpdate = true;
    group.add(stegMesh);

    // Almofadas de musgo dourado-amarelo endêmico sobre as lajes escuras do platô (Ref. Foto 7)
    const cushionGeo = new THREE.SphereGeometry(0.75, 10, 7);
    cushionGeo.scale(1.25, 0.34, 1.05);
    const cushionMat = new THREE.MeshStandardMaterial({ color: 0xc29e28, roughness: 0.92, flatShading: false });
    const nCush = Math.round(90 * Math.max(0.6, density));
    const cushions = new THREE.InstancedMesh(cushionGeo, cushionMat, nCush);
    let ck = 0, ctr = 0;
    while (ck < nCush && ctr < nCush * 15) {
      ctr++;
      const a = rnd() * Math.PI * 2;
      const r = 6 + rnd() * 82;
      const x = mc.x + Math.cos(a) * r;
      const z = mc.z + Math.sin(a) * r;
      if (!onTop(x, z)) continue;
      const sc = 0.65 + rnd() * 1.45;
      d.position.set(x, heightAt(x, z) + 0.02, z);
      d.rotation.set(0, rnd() * Math.PI * 2, 0);
      d.scale.set(sc, sc * (0.7 + rnd() * 0.5), sc * (0.85 + rnd() * 0.35));
      d.updateMatrix();
      cushions.setMatrixAt(ck++, d.matrix);
    }
    cushions.count = ck;
    cushions.instanceMatrix.needsUpdate = true;
    group.add(cushions);
  }

  // 3) LA VENTANA & MAR DE NUVENS ("Sea of Clouds" sob o precipício do Roraima — Ref. Fotos 5 e 7)
  const cloudSeaMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uSunColor: { value: new THREE.Color(0xfff5e4) },
      uNight: { value: 0 },
    },
    vertexShader: `
      uniform float uTime;
      varying vec2 vUv;
      varying float vBillow;
      float ch(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float cn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
        return mix(mix(ch(i), ch(i+vec2(1,0)), f.x), mix(ch(i+vec2(0,1)), ch(i+1.0), f.x), f.y); }
      float cfbm(vec2 p){
        float v = 0.0, a = 0.5;
        for(int i = 0; i < 4; i++){ v += a * cn(p); p = p * 2.02 + vec2(7.3, 11.1); a *= 0.5; }
        return v;
      }
      void main() {
        vUv = uv;
        vec3 pos = position;
        float b = cfbm(uv * 7.5 + vec2(uTime * 0.018, -uTime * 0.012));
        pos.y += (b - 0.5) * 26.0;
        vBillow = b;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uSunColor;
      uniform float uNight;
      varying vec2 vUv;
      varying float vBillow;
      float ch(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float cn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
        return mix(mix(ch(i), ch(i+vec2(1,0)), f.x), mix(ch(i+vec2(0,1)), ch(i+1.0), f.x), f.y); }
      void main() {
        vec2 c = vUv * 2.0 - 1.0;
        float radial = 1.0 - smoothstep(0.45, 1.0, length(c));
        float detail = cn(vUv * 18.0 + vec2(uTime * 0.03, uTime * 0.015));
        float crest = smoothstep(0.28, 0.82, vBillow * 0.72 + detail * 0.36);
        vec3 shadowCol = mix(vec3(0.58, 0.65, 0.75), vec3(0.10, 0.13, 0.20), uNight);
        vec3 sunlitCol = mix(vec3(0.96, 0.97, 0.99), uSunColor, 0.25) * mix(1.0, 0.28, uNight);
        vec3 col = mix(shadowCol, sunlitCol, crest);
        float alpha = radial * smoothstep(0.18, 0.62, vBillow + detail * 0.25) * 0.88;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
  {
    // Localiza a borda sul-sudeste do platô para o mirante La Ventana / La Proa
    let vx = SUMMIT.entry.x, vz = SUMMIT.entry.z;
    const outX = 0.22, outZ = 0.975;
    for (let step = 0; step < 120; step++) {
      const tx = SUMMIT.entry.x + outX * step * 1.4;
      const tz = SUMMIT.entry.z + outZ * step * 1.4;
      const mi = mesaInfo(tx, tz);
      if (mi.s < 0.92 && heightAt(tx, tz) > center.h - 8) { vx = tx; vz = tz; }
      else if (mi.s >= 0.92) break;
    }
    const vy = heightAt(vx, vz);

    // Promontórios rochosos salientes ocre/escuros emoldurando o abismo de La Ventana (Ref. Fotos 5 e 7)
    const cliffParts: THREE.BufferGeometry[] = [];
    const cBlack = new THREE.Color(0x1b1a1c);
    const cOchre = new THREE.Color(0xb86636);
    const tc = new THREE.Color();
    const spires: [number, number, number, number, number, number][] = [
      [-5.8, 3.2, 4.8, 12.5, 4.4, -0.15],
      [6.4, 2.8, 5.2, 13.8, 4.6, 0.18],
      [-0.4, 5.2, 6.2, 9.5, 3.8, 0.04],
    ];
    for (const [sx, sz, w, h, dep, rot] of spires) {
      const g = new THREE.BoxGeometry(w, h, dep, 5, 6, 4);
      const p = g.attributes.position as THREE.BufferAttribute;
      const cols = new Float32Array(p.count * 3);
      for (let i = 0; i < p.count; i++) {
        const px = p.getX(i), py = p.getY(i), pz = p.getZ(i);
        const jag = Math.sin(py * 1.4 + px * 1.1) * 0.38;
        p.setXYZ(i, px + jag, py, pz + Math.cos(py * 1.8) * 0.26);
        // Topo enegrecido + faces verticais ocre-alaranjadas iluminadas pelo sol (Ref. Foto 7)
        const sunFace = Math.max(0, Math.min(1, (pz / dep + 0.5) * (1.0 - Math.max(0, py / h))));
        tc.copy(cBlack).lerp(cOchre, sunFace * 0.78);
        cols[i * 3] = tc.r; cols[i * 3 + 1] = tc.g; cols[i * 3 + 2] = tc.b;
      }
      g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
      g.rotateY(rot);
      g.translate(vx + sx, vy - h * 0.45, vz + sz);
      g.computeVertexNormals();
      cliffParts.push(g.toNonIndexed());
    }
    const ventanaCliff = new THREE.Mesh(BufferGeometryUtils.mergeGeometries(cliffParts)!, stratifiedSummitMat);
    ventanaCliff.castShadow = true;
    ventanaCliff.receiveShadow = true;
    group.add(ventanaCliff);

    // Poça-espelho no piso preto de La Ventana refletindo o céu (Ref. Foto 7)
    const vp = new THREE.Mesh(new THREE.CircleGeometry(2.6, 20), mirrorPuddleMat);
    vp.rotation.x = -Math.PI / 2;
    vp.position.set(vx - 1.2, vy + 0.09, vz - 3.2);
    group.add(vp);

    // Tapete de Mar de Nuvens em 2 camadas flutuando no abismo logo abaixo da falésia de La Ventana (Ref. Foto 5)
    for (const [layerY, size] of [[126, 420], [110, 520]] as [number, number][]) {
      const seaGeo = new THREE.PlaneGeometry(size, size, 48, 48);
      seaGeo.rotateX(-Math.PI / 2);
      const seaMesh = new THREE.Mesh(seaGeo, cloudSeaMat);
      seaMesh.position.set(vx + outX * 135, layerY, vz + outZ * 135);
      seaMesh.renderOrder = 2;
      group.add(seaMesh);
    }
  }

  // --- flora endémica: Heliamphora, bromelias y arbustos retorcidos ---
  const helGeo = (() => {
    const parts: THREE.BufferGeometry[] = [];
    for (let k = 0; k < 5; k++) {
      const g = new THREE.CylinderGeometry(0.16, 0.06, 0.75, 6, 1, true); g.translate(0, 0.37, 0); g.rotateZ(0.25); g.rotateY(k * 1.26); parts.push(g.toNonIndexed());
    }
    return BufferGeometryUtils.mergeGeometries(parts)!;
  })();
  const helMat = new THREE.MeshStandardMaterial({ color: 0x9c3b2c, emissive: 0x2a0800, roughness: 0.7, side: THREE.DoubleSide, flatShading: true });
  const broGeo = (() => {
    const parts: THREE.BufferGeometry[] = [];
    for (let k = 0; k < 8; k++) { const g = new THREE.ConeGeometry(0.12, 0.9, 3); g.translate(0, 0.45, 0); g.rotateX(0.75); g.rotateY(k * 0.785); parts.push(g.toNonIndexed()); }
    return BufferGeometryUtils.mergeGeometries(parts)!;
  })();
  const broMat = new THREE.MeshStandardMaterial({ color: 0x6f8a3a, roughness: 0.8, flatShading: true });
  const shrubGeo = (() => {
    const trunk = new THREE.CylinderGeometry(0.05, 0.09, 1.1, 5); trunk.translate(0, 0.55, 0); trunk.rotateZ(0.35);
    const b1 = new THREE.DodecahedronGeometry(0.45, 0); b1.translate(0.35, 1.05, 0);
    const b2 = new THREE.DodecahedronGeometry(0.32, 0); b2.translate(-0.15, 0.8, 0.25);
    return BufferGeometryUtils.mergeGeometries([trunk.toNonIndexed(), b1.toNonIndexed(), b2.toNonIndexed()])!;
  })();
  const shrubMat = new THREE.MeshStandardMaterial({ color: 0x3d4a2a, roughness: 1, flatShading: true });
  const flora = [
    { geo: helGeo, mat: helMat, n: 160, s: [0.8, 1.6] },
    { geo: broGeo, mat: broMat, n: 200, s: [0.7, 1.4] },
    { geo: shrubGeo, mat: shrubMat, n: 140, s: [0.8, 1.7] },
  ];
  for (const f of flora) {
    const n = Math.round(f.n * density);
    const inst = new THREE.InstancedMesh(f.geo, f.mat, n);
    let k = 0, tr = 0;
    while (k < n && tr < n * 30) {
      tr++;
      const a = rnd() * 6.28, r = rnd() * 120;
      const x = mc.x + Math.cos(a) * r, z = mc.z + Math.sin(a) * r;
      if (!onTop(x, z)) continue;
      const s = f.s[0] + rnd() * (f.s[1] - f.s[0]);
      d.position.set(x, heightAt(x, z) - 0.05, z); d.rotation.set(0, rnd() * 6.28, 0); d.scale.setScalar(s); d.updateMatrix();
      inst.setMatrixAt(k++, d.matrix);
    }
    inst.count = k; group.add(inst);
  }

  // --- ruinas del árbol Wazacá (el árbol de todos los frutos, talado por Makunaima) ---
  const W = SUMMIT.wazaca, wy = heightAt(W.x, W.z);
  const petrified = new THREE.MeshStandardMaterial({ color: 0x4a3c33, roughness: 1, flatShading: true });
  {
    const g = new THREE.CylinderGeometry(7, 10, 13, 14, 5);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i); const a = Math.atan2(p.getZ(i), p.getX(i));
      const k = 1 + Math.sin(a * 5) * 0.12 + Math.sin(a * 13 + y) * 0.05;
      p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k);
      if (y > 6) p.setY(i, y + Math.sin(a * 7) * 1.6); // borde roto
    }
    g.computeVertexNormals();
    const stump = new THREE.Mesh(g, petrified); stump.position.set(W.x, wy + 5.5, W.z); stump.castShadow = true; group.add(stump);
    for (let k = 0; k < 7; k++) {
      const a = k / 7 * 6.28 + 0.3;
      const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(Math.cos(a) * 8, 4, Math.sin(a) * 8), new THREE.Vector3(Math.cos(a) * 12, 1.5, Math.sin(a) * 12), new THREE.Vector3(Math.cos(a) * 17, -0.5, Math.sin(a) * 17)]);
      const root = new THREE.Mesh(new THREE.TubeGeometry(curve, 8, 1.1, 6), petrified); root.position.set(W.x, wy, W.z); group.add(root);
    }
    // tronco caído, partido en dos
    for (const [o, ang] of [[30, 0.4], [44, 0.55]] as [number, number][]) {
      const log = new THREE.Mesh(new THREE.CylinderGeometry(5, 5.5, 12, 12), petrified);
      const lx = W.x + dir.x * -o + side.x * 12, lz = W.z + dir.y * -o + side.y * 12;
      log.position.set(lx, heightAt(lx, lz) + 3, lz); log.rotation.set(Math.PI / 2, 0, ang); log.castShadow = true; group.add(log);
      blockers.push({ x: lx, z: lz, r: 6 });
    }
    blockers.push({ x: W.x, z: W.z, r: 10.5 });
  }
  // tres pilares del mecanismo antiguo
  const plinths: THREE.Mesh[] = [];
  const glyphMat = new THREE.MeshStandardMaterial({ color: 0x5a524a, emissive: 0xffc070, emissiveIntensity: 0, roughness: 0.9 });
  for (let k = 0; k < 3; k++) {
    const a = k / 3 * 6.28 + 1.0; const x = W.x + Math.cos(a) * 16, z = W.z + Math.sin(a) * 16;
    const pl = new THREE.Mesh(new THREE.BoxGeometry(1.6, 3.2, 1.6), glyphMat); pl.position.set(x, heightAt(x, z) + 1.4, z); pl.rotation.y = a; pl.castShadow = true;
    group.add(pl); plinths.push(pl); blockers.push({ x, z, r: 1.3 });
  }
  // altar (donde se coloca la luz) frente al tocón
  const altarPos = { x: W.x - dir.x * 13, z: W.z - dir.y * 13 };
  const altar = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.7, 1.1, 8), glyphMat);
  altar.position.set(altarPos.x, heightAt(altarPos.x, altarPos.z) + 0.5, altarPos.z); group.add(altar);

  // haz de luz sagrada ancestral que emerge del tocón del Wazacá (visible desde toda la región)
  const beamMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    uniforms: { uTime: { value: 0 }, uPower: { value: 1.15 }, uHeart: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform float uTime, uPower, uHeart; varying vec2 vUv;
      void main(){
        float fade = (1.0 - vUv.y);
        fade = fade * fade;
        float helix = 0.5 + 0.5 * sin(vUv.x * 12.566 + vUv.y * 42.0 - uTime * 2.4);
        float pulse = 0.68 + 0.32 * sin(uTime * 1.9 + vUv.y * 26.0);
        vec3 gold = vec3(1.0, 0.86, 0.54);
        vec3 sacredTeal = vec3(0.36, 0.96, 0.88);
        vec3 col = mix(gold, sacredTeal, helix * (0.28 + uHeart * 0.32)) * pulse;
        float alpha = (0.34 + 0.14 * helix) * fade * (uPower + uHeart * 0.65);
        gl_FragColor = vec4(col, alpha);
      }`,
  });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 4.8, 900, 14, 1, true), beamMat);
  beam.geometry.translate(0, 450, 0); beam.position.set(W.x, wy + 6, W.z); beam.renderOrder = 3; beam.frustumCulled = false;
  const haloMat = beamMat.clone();
  haloMat.uniforms.uPower.value = 0.38;
  const halo = new THREE.Mesh(new THREE.CylinderGeometry(11.5, 17, 900, 14, 1, true), haloMat);
  halo.geometry.translate(0, 450, 0); halo.renderOrder = 3; halo.frustumCulled = false; beam.add(halo);
  group.add(beam);

  // --- Auras y anillos de energía sagrada ancestral en el Wazacá y el Valle de los Cristales ---
  const sacredHaloUniforms = { uTime: { value: 0 }, uHeart: { value: 0 } };
  const sacredHaloMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: sacredHaloUniforms,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `
      uniform float uTime, uHeart;
      varying vec2 vUv;
      void main() {
        vec2 c = vUv * 2.0 - 1.0;
        float r = length(c);
        float ang = atan(c.y, c.x);
        float outerRing = smoothstep(0.05, 0.0, abs(r - 0.88));
        float innerRing = smoothstep(0.04, 0.0, abs(r - 0.62));
        float glyphSeg = step(0.18, sin(ang * 12.0 + uTime * 0.7)) * smoothstep(0.06, 0.0, abs(r - 0.75));
        float heartbeat = 0.68 + 0.32 * pow(0.5 + 0.5 * sin(uTime * 2.6), 3.0);
        vec3 col = mix(vec3(1.0, 0.84, 0.44), vec3(0.32, 0.98, 0.88), 0.5 + 0.5 * sin(ang * 3.0 - uTime));
        float alpha = (outerRing * 0.72 + innerRing * 0.52 + glyphSeg * 0.65) * heartbeat * (0.48 + uHeart * 0.48);
        if (alpha < 0.01) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
  const wazacaSacredRing = new THREE.Mesh(new THREE.PlaneGeometry(34, 34), sacredHaloMat);
  wazacaSacredRing.rotation.x = -Math.PI / 2;
  wazacaSacredRing.position.set(W.x, wy + 0.38, W.z);
  wazacaSacredRing.renderOrder = 3;
  group.add(wazacaSacredRing);

  const wazacaCrownRing = new THREE.Mesh(
    new THREE.TorusGeometry(10.5, 0.14, 8, 48),
    new THREE.MeshBasicMaterial({ color: 0xffe49c, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }),
  );
  wazacaCrownRing.rotation.x = Math.PI / 2;
  wazacaCrownRing.position.set(W.x, wy + 12.6, W.z);
  group.add(wazacaCrownRing);

  const crystalSacredRing = new THREE.Mesh(new THREE.PlaneGeometry(18, 18), sacredHaloMat);
  crystalSacredRing.rotation.x = -Math.PI / 2;
  crystalSacredRing.position.set(SUMMIT.crystals.x, heightAt(SUMMIT.crystals.x, SUMMIT.crystals.z) + 0.34, SUMMIT.crystals.z);
  crystalSacredRing.renderOrder = 3;
  group.add(crystalSacredRing);

  // --- 220 Motas de Energía Sagrada Ancestral flotando sobre el Monte Roraima ---
  const spiritMoteCount = Math.round(220 * Math.max(0.65, density));
  const motePositions = new Float32Array(spiritMoteCount * 3);
  const moteSeeds = new Float32Array(spiritMoteCount * 3);
  for (let i = 0; i < spiritMoteCount; i++) {
    const cluster = i % 3;
    const anchor = cluster === 0 ? SUMMIT.wazaca : cluster === 1 ? SUMMIT.crystals : at(65, 2);
    const rad = cluster === 0 ? 3 + rnd() * 34 : cluster === 1 ? 2 + rnd() * 24 : 6 + rnd() * 72;
    const ang = rnd() * Math.PI * 2;
    const mx = anchor.x + Math.cos(ang) * rad;
    const mz = anchor.z + Math.sin(ang) * rad;
    const my = heightAt(mx, mz) + 0.8 + rnd() * 14.5;
    motePositions[i * 3] = mx;
    motePositions[i * 3 + 1] = my;
    motePositions[i * 3 + 2] = mz;
    moteSeeds[i * 3] = rnd() * 6.283;
    moteSeeds[i * 3 + 1] = 0.4 + rnd() * 1.1;
    moteSeeds[i * 3 + 2] = rnd(); // color mix: gold vs turquoise-emerald
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePositions, 3));
  moteGeo.setAttribute('aSeed', new THREE.BufferAttribute(moteSeeds, 3));
  const moteMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uHeart: { value: 0 } },
    vertexShader: `
      attribute vec3 aSeed;
      uniform float uTime, uHeart;
      varying float vMix;
      varying float vAlpha;
      void main() {
        vec3 p = position;
        float drift = mod(uTime * (0.45 + aSeed.y * 0.45) + aSeed.x * 2.0, 14.0);
        p.y += drift;
        p.x += sin(uTime * 0.7 + aSeed.x) * 1.4;
        p.z += cos(uTime * 0.65 + aSeed.x * 1.3) * 1.4;
        vMix = aSeed.z;
        float env = sin((drift / 14.0) * 3.14159);
        vAlpha = env * (0.55 + uHeart * 0.45);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = clamp((16.0 + uHeart * 10.0) * (120.0 / max(8.0, -mv.z)), 2.5, 16.0);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      varying float vMix;
      varying float vAlpha;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        if (d > 0.5) discard;
        float glow = smoothstep(0.5, 0.0, d);
        glow = glow * glow;
        vec3 gold = vec3(1.0, 0.87, 0.48);
        vec3 teal = vec3(0.35, 0.98, 0.88);
        vec3 col = mix(gold, teal, vMix);
        gl_FragColor = vec4(col, glow * vAlpha);
      }
    `,
  });
  const spiritMotes = new THREE.Points(moteGeo, moteMat);
  spiritMotes.frustumCulled = false;
  spiritMotes.renderOrder = 4;
  group.add(spiritMotes);

  // --- 3 Piedras del Latido Ancestral (monolitos interactivos en la cima de Roraima) ---
  interface AncestralStoneNode {
    id: string;
    title: string;
    whisper: string;
    pos: THREE.Vector3;
    group: THREE.Group;
    crystal: THREE.Mesh;
    ring: THREE.Mesh;
    harmonized: boolean;
  }
  const stoneSpecs: { id: string; title: string; whisper: string; x: number; z: number }[] = [
    {
      id: 'heart_stone_0',
      title: 'Piedra del Umbral de las Nubes',
      whisper: '«El corazón que sube con respeto escucha el primer latido del Roraima…»',
      x: SUMMIT.entry.x + side.x * 6.5,
      z: SUMMIT.entry.z + side.y * 6.5,
    },
    {
      id: 'heart_stone_1',
      title: 'Piedra del Corazón de Cuarzo',
      whisper: '«Cada cristal guarda la memoria del agua y del canto de los abuelos pemón…»',
      x: SUMMIT.crystals.x - side.x * 7.5,
      z: SUMMIT.crystals.z - side.y * 7.5,
    },
    {
      id: 'heart_stone_2',
      title: 'Piedra de la Raíz del Wazacá',
      whisper: '«Tu sangre y el tepuy laten al mismo compás, Sander. Lo ancestral camina contigo.»',
      x: SUMMIT.wazaca.x - dir.x * 19 + side.x * 6.0,
      z: SUMMIT.wazaca.z - dir.y * 19 + side.y * 6.0,
    },
  ];
  const ancestralStones: AncestralStoneNode[] = stoneSpecs.map((spec) => {
    const sg = new THREE.Group();
    const sy = heightAt(spec.x, spec.z);
    sg.position.set(spec.x, sy, spec.z);
    const mono = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.68, 2.25, 6),
      new THREE.MeshStandardMaterial({ color: 0x242126, roughness: 0.78, metalness: 0.08 }),
    );
    mono.position.y = 1.1;
    mono.castShadow = true;
    mono.receiveShadow = true;
    const cryMat = new THREE.MeshStandardMaterial({
      color: 0x9ef7ea,
      emissive: 0x4de6d0,
      emissiveIntensity: 0.75,
      roughness: 0.16,
      metalness: 0.2,
    });
    const cry = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), cryMat);
    cry.scale.set(0.85, 1.55, 0.85);
    cry.position.y = 2.85;
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x5df2de,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.15, 1.48, 28), ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.14;
    sg.add(mono, cry, ring);
    group.add(sg);
    blockers.push({ x: spec.x, z: spec.z, r: 0.9 });
    return {
      id: spec.id,
      title: spec.title,
      whisper: spec.whisper,
      pos: new THREE.Vector3(spec.x, sy, spec.z),
      group: sg,
      crystal: cry,
      ring,
      harmonized: false,
    };
  });
  const setStoneHarmonized = (id: string, on: boolean) => {
    const st = ancestralStones.find(s => s.id === id);
    if (!st) return;
    st.harmonized = on;
    const cm = st.crystal.material as THREE.MeshStandardMaterial;
    const rm = st.ring.material as THREE.MeshBasicMaterial;
    if (on) {
      cm.color.setHex(0xffe799);
      cm.emissive.setHex(0xffc94a);
      cm.emissiveIntensity = 1.65;
      rm.color.setHex(0xffd66e);
      rm.opacity = 0.85;
    } else {
      cm.color.setHex(0x9ef7ea);
      cm.emissive.setHex(0x4de6d0);
      cm.emissiveIntensity = 0.75;
      rm.color.setHex(0x5df2de);
      rm.opacity = 0.55;
    }
  };

  // fuegos fatuos mawari (guían si pediste permiso)
  const wispMat = new THREE.SpriteMaterial({ color: 0x9fe8ff, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const wisps: THREE.Sprite[] = [];
  for (let i = 1; i < MAZE_PATH.length - 1; i++) {
    const p = MAZE_PATH[i]; const s = new THREE.Sprite(wispMat); s.scale.setScalar(0.9);
    s.position.set(p.x, heightAt(p.x, p.z) + 2.2, p.z); s.visible = false; group.add(s); wisps.push(s);
  }

  // escalera de cuerda (atajo): de la cima a la base, al lado del final de la rampa
  const ladder = new THREE.Group();
  const LT = SUMMIT.ladderTop;
  let lb = { x: LT.x, z: LT.z };
  for (let k = 0; k < 120; k++) { lb = { x: LT.x - dir.x * k, z: LT.z - dir.y * k }; if (heightAt(lb.x, lb.z) < 60) break; }
  const ladderBottom = { x: lb.x - dir.x * 4, z: lb.z - dir.y * 4 };
  {
    const ty = heightAt(LT.x, LT.z), by = heightAt(ladderBottom.x, ladderBottom.z);
    const len = Math.hypot(LT.x - ladderBottom.x, ty - by, LT.z - ladderBottom.z);
    const rope = new THREE.MeshStandardMaterial({ color: 0xb08a55, roughness: 1 });
    const geoParts: THREE.BufferGeometry[] = [];
    for (const sx of [-0.45, 0.45]) { const g = new THREE.CylinderGeometry(0.05, 0.05, len, 4); g.translate(sx, -len / 2, 0); geoParts.push(g.toNonIndexed()); }
    for (let y = 0.4; y < len; y += 0.8) { const g = new THREE.CylinderGeometry(0.04, 0.04, 0.9, 4); g.rotateZ(Math.PI / 2); g.translate(0, -y, 0); geoParts.push(g.toNonIndexed()); }
    const lm = new THREE.Mesh(BufferGeometryUtils.mergeGeometries(geoParts)!, rope);
    ladder.add(lm);
    ladder.position.set(LT.x, ty + 0.3, LT.z);
    const tilt = Math.atan2(Math.hypot(LT.x - ladderBottom.x, LT.z - ladderBottom.z), ty - by);
    ladder.rotation.set(0, Math.atan2(-dir.x, -dir.y), 0);
    lm.rotation.x = tilt;
    ladder.visible = false; group.add(ladder);
  }

  // criatura colosal entre las nubes (silueta de serpiente de nubes)
  const SEG = 30;
  const creatureMat = new THREE.MeshBasicMaterial({ color: 0x3a3f48, transparent: true, opacity: 0, depthWrite: false, fog: false });
  const creature = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), creatureMat, SEG);
  creature.frustumCulled = false; creature.renderOrder = 4; group.add(creature);
  const eye = new THREE.Mesh(new THREE.SphereGeometry(1.6, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffd36a, transparent: true, opacity: 0, fog: false, depthWrite: false }));
  eye.renderOrder = 5; group.add(eye);
  let creatureVis = 0, creatureTarget = 0, creatureMode: 'circle' | 'rise' = 'circle', riseT = 0;

  // helicóptero de los mineros (solo para el desenlace)
  const heli = new THREE.Group();
  {
    const m = new THREE.MeshStandardMaterial({ color: 0x2f3a2c, roughness: 0.6, metalness: 0.3 });
    const body = new THREE.Mesh(new THREE.SphereGeometry(1.6, 12, 8), m); body.scale.set(1.4, 1, 1);
    const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.35, 6, 6), m); tail.rotation.z = Math.PI / 2; tail.position.x = -4.5;
    const rotor = new THREE.Mesh(new THREE.BoxGeometry(9, 0.05, 0.3), new THREE.MeshBasicMaterial({ color: 0x111111 })); rotor.position.y = 1.6; rotor.name = 'rotor';
    const spot = new THREE.Mesh(new THREE.ConeGeometry(6, 30, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff6d0, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    spot.position.set(2, -15, 0); spot.rotation.z = -0.25;
    heli.add(body, tail, rotor, spot); heli.visible = false; group.add(heli);
  }

  const update = (t: number, dt: number, sunColor?: THREE.Color, nightFactor = 0, heartLevel = 0) => {
    const hNorm = Math.max(0, Math.min(1, heartLevel));
    beamMat.uniforms.uTime.value = t;
    beamMat.uniforms.uHeart.value = hNorm;
    haloMat.uniforms.uTime.value = t;
    haloMat.uniforms.uHeart.value = hNorm;
    sacredHaloUniforms.uTime.value = t;
    sacredHaloUniforms.uHeart.value = hNorm;
    moteMat.uniforms.uTime.value = t;
    moteMat.uniforms.uHeart.value = hNorm;
    wazacaCrownRing.rotation.z = t * 0.28;
    wazacaCrownRing.position.y = wy + 12.6 + Math.sin(t * 1.4) * 0.45;
    ((group.userData as any).chasmMat as THREE.ShaderMaterial).uniforms.uTime.value = t;
    cloudSeaMat.uniforms.uTime.value = t;
    cloudSeaMat.uniforms.uNight.value = nightFactor;
    cascadeTrickleUniforms.uTime.value = t;
    if (sunColor) {
      cloudSeaMat.uniforms.uSunColor.value.copy(sunColor);
      cascadeTrickleUniforms.uSunColor.value.copy(sunColor);
    }
    const pulse = 0.42 + 0.28 * Math.sin(t * 1.45) + hNorm * 0.28;
    ((white as any).__toon ?? white).emissiveIntensity = pulse; ((pink as any).__toon ?? pink).emissiveIntensity = pulse * 1.15;
    lightCrystal.rotation.y = t * 0.85; lightCrystal.children[0].position.y = Math.sin(t * 1.6) * 0.16;
    ancestralStones.forEach((st, idx) => {
      st.crystal.rotation.y = t * (st.harmonized ? 1.8 : 0.9) + idx;
      st.crystal.position.y = 2.85 + Math.sin(t * 2.1 + idx * 1.7) * 0.16;
      const sc = st.harmonized ? 1.08 + Math.sin(t * 3.2 + idx) * 0.08 : 1.0 + Math.sin(t * 1.8 + idx) * 0.05;
      st.ring.scale.setScalar(sc);
    });
    wisps.forEach((w, i) => { w.position.y += Math.sin(t * 2 + i) * 0.004; (w.material as THREE.SpriteMaterial).opacity = 0.6 + 0.3 * Math.sin(t * 3 + i); });
    // criatura
    creatureVis += (creatureTarget - creatureVis) * Math.min(1, dt * 0.6);
    creatureMat.opacity = creatureVis * 0.55;
    (eye.material as THREE.MeshBasicMaterial).opacity = creatureMode === 'rise' ? creatureVis : 0;
    creature.visible = creatureVis > 0.01; eye.visible = creature.visible && creatureMode === 'rise';
    if (creature.visible) {
      for (let i = 0; i < SEG; i++) {
        const k = i / SEG;
        let x: number, y: number, z: number;
        if (creatureMode === 'circle') {
          const a = t * 0.05 - k * 0.9;
          x = center.x + Math.cos(a) * 230; z = center.z + Math.sin(a) * 150; y = 255 + Math.sin(a * 3 + t * 0.4) * 14;
        } else {
          riseT += dt / SEG;
          const a = -k * 2.4 + t * 0.3;
          const base = at(150 + 10, -60);
          x = base.x + Math.cos(a) * 30 * (1 - k * 0.3); z = base.z + Math.sin(a) * 30 * (1 - k * 0.3);
          y = 170 + Math.min(1, riseT * 0.25) * 60 - k * 40 + Math.sin(a * 2) * 6;
        }
        const r = (creatureMode === 'circle' ? 10 : 7) * (1 - k * 0.75);
        d.position.set(x, y, z); d.rotation.set(0, 0, 0); d.scale.set(r * 1.3, r, r); d.updateMatrix(); creature.setMatrixAt(i, d.matrix);
        if (i === 0) eye.position.set(x, y + r * 0.3, z);
      }
      creature.instanceMatrix.needsUpdate = true;
    }
    if (heli.visible) { const rot = heli.getObjectByName('rotor'); if (rot) rot.rotation.y = t * 30; }
  };

  return {
    group, blockers, update, lightCrystal, plinths, glyphMat, altar, altarPos, beam, beamMat, wisps, ladder, ladderBottom, heli,
    ancestralStones, setStoneHarmonized,
    showCreature(on: boolean, mode: 'circle' | 'rise' = 'circle') { creatureTarget = on ? 1 : 0; if (on) { creatureMode = mode; riseT = 0; } },
    get creatureVisible() { return creatureVis > 0.3; },
  };
}
