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
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x2b2826, roughness: 0.95, flatShading: true });
  rockMat.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n\n#ifdef USE_INSTANCING\nvW = (modelMatrix * instanceMatrix * vec4(transformed,1.0)).xyz;\n#else\nvW = (modelMatrix * vec4(transformed,1.0)).xyz;\n#endif\n');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <color_fragment>', `#include <color_fragment>
      float streak = smoothstep(0.6, 1.0, sin(vW.x * 2.3 + vW.z * 1.9 + sin(vW.y * 0.7) * 1.5));
      float band = 0.5 + 0.5 * sin(vW.y * 3.0);
      diffuseColor.rgb = mix(vec3(0.33, 0.25, 0.22), vec3(0.06, 0.06, 0.06), 0.55 + 0.35 * streak) * (0.85 + 0.25 * band);`);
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
    if (!onTop(x, z) || distToPath(x, z) < 4.2 || Math.hypot(x - SUMMIT.wazaca.x, z - SUMMIT.wazaca.z) < 26 || Math.hypot(x - SUMMIT.crystals.x, z - SUMMIT.crystals.z) < 14) continue;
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

  // haz de luz inexplicable que sale del tocón (visible desde toda la región: el gancho)
  const beamMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    uniforms: { uTime: { value: 0 }, uPower: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform float uTime, uPower; varying vec2 vUv;
      void main(){ float fade = (1.-vUv.y); fade = fade*fade;
        float pulse = 0.65 + 0.35*sin(uTime*1.7 + vUv.y*30.);
        float edge = 1. - abs(vUv.x*2.-1.); 
        gl_FragColor = vec4(vec3(1.,0.86,0.6) * pulse, 0.35 * fade * uPower); }`,
  });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(3, 4.5, 900, 12, 1, true), beamMat);
  beam.geometry.translate(0, 450, 0); beam.position.set(W.x, wy + 6, W.z); beam.renderOrder = 3; beam.frustumCulled = false;
  const halo = new THREE.Mesh(new THREE.CylinderGeometry(11, 16, 900, 12, 1, true), beamMat.clone());
  (halo.material as THREE.ShaderMaterial).uniforms.uPower.value = 0.3; halo.geometry.translate(0, 450, 0); halo.renderOrder = 3; halo.frustumCulled = false; beam.add(halo);
  group.add(beam);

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

  const update = (t: number, dt: number) => {
    beamMat.uniforms.uTime.value = t;
    ((group.userData as any).chasmMat as THREE.ShaderMaterial).uniforms.uTime.value = t;
    const pulse = 0.35 + 0.25 * Math.sin(t * 1.3);
    ((white as any).__toon ?? white).emissiveIntensity = pulse; ((pink as any).__toon ?? pink).emissiveIntensity = pulse * 1.1;
    lightCrystal.rotation.y = t * 0.8; lightCrystal.children[0].position.y = Math.sin(t * 1.6) * 0.15;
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
    showCreature(on: boolean, mode: 'circle' | 'rise' = 'circle') { creatureTarget = on ? 1 : 0; if (on) { creatureMode = mode; riseT = 0; } },
    get creatureVisible() { return creatureVis > 0.3; },
  };
}
