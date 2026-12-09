import * as THREE from 'three';
import * as BufferGeometryUtils from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { heightAt, slopeAt, distToRiver, mesaInfo } from './terrain';
import { mulberry32 } from './noise';
import { MESAS } from './layout';
import { createInstancedLOD, type LODController } from './lod';
import { getFernFrondTexture } from './proceduralTextures';

// Detalle de la Gran Sabana: pasto dorado que se mece, helechos, rocas, churuatas pemón, mariposas y tepuyes lejanos.

const hash = (x: number, z: number) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };

export function buildSabana(quality: 'alta' | 'baja', lod?: LODController) {
  const group = new THREE.Group(); group.name = 'sabana';
  const rnd = mulberry32(99);
  const uTime = { value: 0 };
  const uWind = { value: new THREE.Vector2(0.25, 0.12) };
  const uSunDir = { value: new THREE.Vector3(0.58, 0.42, 0.38).normalize() };
  const uSunColor = { value: new THREE.Color(0xffd699) };
  const uNight = { value: 0.0 };
  // Posición actual de Ka, dirección/velocidad suavizada y estela elástica para rebote natural
  const uPlayerPos = { value: new THREE.Vector3(0, -999, 0) };
  const uPlayerMove = { value: new THREE.Vector3(0, 0, 0) }; // x,z = dir movimiento, y = rapidez 0..1
  const uWake = { value: new THREE.Vector4(0, -999, 0, 0) }; // x,y,z = estela rezagada, w = intensidad 0..1

  // ---------- pasto dorado realista-anime (tufts densos e exuberantes com translucidez solar) ----------
  const blades: THREE.BufferGeometry[] = [];
  for (let k = 0; k < 11; k++) {
    const hBlade = 0.52 + (k % 3) * 0.14;
    const g = new THREE.PlaneGeometry(0.068, hBlade, 1, 3); g.translate(0, hBlade * 0.5, 0);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const y = Math.max(0, p.getY(i));
      const yn = y / hBlade;
      p.setX(i, p.getX(i) * (1 - yn * 0.92));
      p.setZ(i, yn * yn * 0.28);
    }
    g.rotateY(k * 0.58 + Math.sin(k * 1.7) * 0.35);
    g.translate(Math.cos(k * 2.35) * 0.34, 0, Math.sin(k * 2.35) * 0.34);
    blades.push(g);
  }
  const grassGeo = BufferGeometryUtils.mergeGeometries(blades)!;
  const grassMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78, metalness: 0.0, side: THREE.DoubleSide });
  grassMat.onBeforeCompile = sh => {
    sh.uniforms.uTime = uTime;
    sh.uniforms.uWind = uWind;
    sh.uniforms.uSunDir = uSunDir;
    sh.uniforms.uSunColor = uSunColor;
    sh.uniforms.uNight = uNight;
    sh.uniforms.uPlayerPos = uPlayerPos;
    sh.uniforms.uPlayerMove = uPlayerMove;
    sh.uniforms.uWake = uWake;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
uniform float uTime;
uniform vec2 uWind;
uniform vec3 uPlayerPos;
uniform vec3 uPlayerMove;
uniform vec4 uWake;
varying float vH;
varying vec3 vGrassWPos;
float gHash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float gNoise(vec2 p){
  vec2 i = floor(p); vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(gHash(i), gHash(i + vec2(1.0, 0.0)), f.x), mix(gHash(i + vec2(0.0, 1.0)), gHash(i + vec2(1.0, 1.0)), f.x), f.y);
}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vH = position.y;
        vec3 ip = instanceMatrix[3].xyz;
        float hNorm = clamp(position.y / 0.6, 0.0, 1.0);
        float bend = hNorm * hNorm;
        float wMag = max(length(uWind), 0.12);
        vec2 wDir = uWind / wMag;
        float gustN = gNoise(ip.xz * 0.055 - wDir * uTime * (0.55 + wMag * 0.55)) * 2.0 - 1.0;
        float sway = gustN * (0.45 + wMag * 0.55) + sin(uTime * 3.1 + ip.x * 0.35 + ip.z * 0.28) * 0.22;
        vec3 worldDisp = vec3(wDir.x * (sway * 0.24 + wMag * 0.18), 0.0, wDir.y * (sway * 0.24 + wMag * 0.18));

        // Reacción física al paso de Sander (empuje radial real en espacio mundo + estela de retorno)
        vec2 toPlant = ip.xz - uPlayerPos.xz;
        float distP = length(toPlant);
        float yMaskP = 1.0 - smoothstep(1.2, 3.0, abs(ip.y - uPlayerPos.y));
        float pushP = (1.0 - smoothstep(0.18, 2.15, distP)) * yMaskP;
        vec2 dirP = distP > 0.001 ? toPlant / distP : vec2(1.0, 0.0);

        vec2 toWake = ip.xz - uWake.xz;
        float distW = length(toWake);
        float yMaskW = 1.0 - smoothstep(1.2, 3.0, abs(ip.y - uWake.y));
        float pushW = (1.0 - smoothstep(0.15, 1.75, distW)) * yMaskW * uWake.w * 0.65;
        vec2 dirW = distW > 0.001 ? toWake / distW : dirP;

        float totalPush = clamp(pushP + pushW, 0.0, 1.25);
        float rustle = sin(uTime * 11.5 + ip.x * 3.1 + ip.z * 2.7) * 0.09 * totalPush * (0.35 + uPlayerMove.y * 0.9);
        vec2 kaWorldPush = dirP * (pushP * (0.58 + uPlayerMove.y * 0.22))
          + dirW * (pushW * 0.42)
          + uPlayerMove.xz * (pushP * 0.24)
          + vec2(-dirP.y, dirP.x) * rustle;

        worldDisp.x += kaWorldPush.x;
        worldDisp.z += kaWorldPush.y;

        // Proyectar desplazamiento mundo a los ejes locales de la instancia rotada
        vec3 ax = normalize(instanceMatrix[0].xyz + vec3(1e-5, 0.0, 0.0));
        vec3 az = normalize(instanceMatrix[2].xyz + vec3(0.0, 0.0, 1e-5));
        transformed.x += dot(worldDisp, ax) * bend;
        transformed.z += dot(worldDisp, az) * bend;
        transformed.y *= 1.0 - clamp(totalPush, 0.0, 1.0) * 0.44 * bend;
        vGrassWPos = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uSunDir;\nuniform vec3 uSunColor;\nuniform float uNight;\nvarying float vH;\nvarying vec3 vGrassWPos;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        float tip = clamp(vH / 0.72, 0.0, 1.0);
        diffuseColor.rgb *= mix(vec3(0.32, 0.52, 0.22), vec3(1.34, 1.32, 0.76), smoothstep(0.0, 0.90, tip));`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        vec3 gView = normalize(cameraPosition - vGrassWPos);
        float gBack = pow(clamp(dot(gView, -normalize(uSunDir)), 0.0, 1.0), 2.8);
        float dayG = 1.0 - smoothstep(0.25, 0.82, uNight);
        totalEmissiveRadiance += diffuseColor.rgb * uSunColor * (0.18 + gBack * 0.92) * tip * 0.64 * dayG;`);
  };
  grassMat.customProgramCacheKey = () => 'sabana-grass-pbr-sss-v4';
  const CELLS = quality === 'alta' ? 50 : 32, SP = quality === 'alta' ? 1.65 : 2.15;
  const grass = new THREE.InstancedMesh(grassGeo, grassMat, CELLS * CELLS);
  grass.frustumCulled = false; grass.receiveShadow = true;
  const gold = new THREE.Color(0xcab648), green = new THREE.Color(0x5d9434), tmpC = new THREE.Color();
  for (let i = 0; i < CELLS * CELLS; i++) grass.setColorAt(i, gold);
  group.add(grass);
  let lastCx = 1e9, lastCz = 1e9;
  const d = new THREE.Object3D();
  const refreshGrass = (px: number, pz: number) => {
    const cx = Math.round(px / SP), cz = Math.round(pz / SP);
    if (cx === lastCx && cz === lastCz) return;
    lastCx = cx; lastCz = cz;
    let k = 0;
    for (let j = 0; j < CELLS; j++) for (let i = 0; i < CELLS; i++) {
      const gx = cx + i - CELLS / 2, gz = cz + j - CELLS / 2;
      const hr = hash(gx, gz);
      const x = gx * SP + (hr - 0.5) * SP, z = gz * SP + (hash(gz, gx) - 0.5) * SP;
      const y = heightAt(x, z);
      const ok = y > 1.6 && mesaInfo(x, z).s > 1.03 && slopeAt(x, z, 1) < 0.7;
      const dr = distToRiver(x, z);
      d.position.set(x, y - 0.05, z); d.rotation.set(0, hr * 6.28, 0);
      const s = ok ? 0.6 + hr * 0.6 : 0;
      d.scale.set(s, s * (0.8 + hash(gx + 7, gz) * 0.7), s); d.updateMatrix();
      grass.setMatrixAt(k, d.matrix);
      tmpC.copy(gold).lerp(green, Math.min(1, Math.max(0, 1 - dr / 40) + (hash(gx * 3, gz) - 0.5) * 0.4));
      grass.setColorAt(k, tmpC);
      k++;
    }
    grass.instanceMatrix.needsUpdate = true; if (grass.instanceColor) grass.instanceColor.needsUpdate = true;
  };

  // ---------- helechos tropicales plumosos (alpha-cutout procedural + reação física ao jogador, Ref. Foto 1) ----------
  const fernTex = getFernFrondTexture();
  const fernGeo = (() => {
    const parts: THREE.BufferGeometry[] = [];
    for (let k = 0; k < 9; k++) {
      const ang = (k / 9) * Math.PI * 2 + (k % 2) * 0.22;
      const len = 1.25 + (k % 3) * 0.24;
      const g = new THREE.PlaneGeometry(0.76, len, 1, 4);
      g.translate(0, len * 0.5, 0);
      const p = g.attributes.position as THREE.BufferAttribute;
      const pitch = 0.56 + (k % 3) * 0.14;
      for (let i = 0; i < p.count; i++) {
        const vx = p.getX(i);
        const t = p.getY(i) / len;
        const outZ = t * len * Math.cos(pitch);
        const upY = t * len * Math.sin(pitch) - t * t * 0.42 * len;
        p.setXYZ(i, vx, upY, outZ);
      }
      g.rotateY(ang);
      parts.push(g.toNonIndexed());
    }
    const merged = BufferGeometryUtils.mergeGeometries(parts)!;
    merged.computeVertexNormals();
    return merged;
  })();
  const fernMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: fernTex,
    alphaTest: 0.34,
    roughness: 0.58,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });
  fernMat.onBeforeCompile = sh => {
    sh.uniforms.uTime = uTime;
    sh.uniforms.uWind = uWind;
    sh.uniforms.uSunDir = uSunDir;
    sh.uniforms.uSunColor = uSunColor;
    sh.uniforms.uNight = uNight;
    sh.uniforms.uPlayerPos = uPlayerPos;
    sh.uniforms.uPlayerMove = uPlayerMove;
    sh.uniforms.uWake = uWake;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
uniform float uTime;
uniform vec2 uWind;
uniform vec3 uPlayerPos;
uniform vec3 uPlayerMove;
uniform vec4 uWake;
varying vec3 vFernWPos;
varying float vFernTip;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec3 ip = instanceMatrix[3].xyz;
        float frondReach = clamp(length(position.xz) * 0.85 + max(position.y, 0.0) * 0.65, 0.0, 1.25);
        vFernTip = clamp(frondReach, 0.0, 1.0);
        float tipFlex = frondReach * frondReach;

        float wMag = length(uWind);
        float fSway = sin(uTime * (1.6 + wMag * 1.1) + ip.x * 0.22 + ip.z * 0.17) * (0.07 + wMag * 0.07);
        vec3 worldDisp = vec3(fSway + uWind.x * 0.12, 0.0, fSway * 0.65 + uWind.y * 0.12);

        vec2 toFern = ip.xz - uPlayerPos.xz;
        float distP = length(toFern);
        float yMaskP = 1.0 - smoothstep(1.4, 3.4, abs(ip.y - uPlayerPos.y));
        float pushP = (1.0 - smoothstep(0.25, 2.55, distP)) * yMaskP;
        vec2 dirP = distP > 0.001 ? toFern / distP : vec2(0.0, 1.0);

        vec2 toWake = ip.xz - uWake.xz;
        float distW = length(toWake);
        float yMaskW = 1.0 - smoothstep(1.4, 3.4, abs(ip.y - uWake.y));
        float pushW = (1.0 - smoothstep(0.2, 2.1, distW)) * yMaskW * uWake.w * 0.72;
        vec2 dirW = distW > 0.001 ? toWake / distW : dirP;

        float totalPush = clamp(pushP + pushW, 0.0, 1.3);
        float flutter = sin(uTime * 13.0 + ip.x * 4.2 + ip.z * 3.7 + position.x * 5.0) * 0.11 * totalPush * (0.4 + uPlayerMove.y * 0.9);
        vec2 kaWorldPush = dirP * (pushP * (0.64 + uPlayerMove.y * 0.25))
          + dirW * (pushW * 0.45)
          + uPlayerMove.xz * (pushP * 0.28)
          + vec2(-dirP.y, dirP.x) * flutter;

        worldDisp.x += kaWorldPush.x;
        worldDisp.z += kaWorldPush.y;

        vec3 ax = normalize(instanceMatrix[0].xyz + vec3(1e-5, 0.0, 0.0));
        vec3 az = normalize(instanceMatrix[2].xyz + vec3(0.0, 0.0, 1e-5));
        transformed.x += dot(worldDisp, ax) * tipFlex;
        transformed.z += dot(worldDisp, az) * tipFlex;
        transformed.y -= clamp(totalPush, 0.0, 1.1) * 0.34 * tipFlex;
        vFernWPos = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uSunDir;\nuniform vec3 uSunColor;\nuniform float uNight;\nvarying vec3 vFernWPos;\nvarying float vFernTip;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        // Subsurface Scattering verde-esmeralda vibrante nas frondes úmidas de samambaia
        vec3 fView = normalize(cameraPosition - vFernWPos);
        float fBack = pow(clamp(dot(fView, -normalize(uSunDir)), 0.0, 1.0), 2.6);
        float dayF = 1.0 - smoothstep(0.25, 0.82, uNight);
        vec3 sssCol = mix(diffuseColor.rgb * vec3(0.42, 1.48, 0.36), vec3(0.18, 0.92, 0.36), 0.32);
        totalEmissiveRadiance += sssCol * uSunColor * (0.16 + fBack * 0.88) * (0.35 + 0.65 * vFernTip) * 0.72 * dayF;`);
  };
  fernMat.customProgramCacheKey = () => 'sabana-fern-sss-v5';

  const nF = quality === 'alta' ? 1120 : 480;
  const ferns = new THREE.InstancedMesh(fernGeo, fernMat, nF);
  ferns.frustumCulled = false;
  let f = 0, tr = 0;
  const fernTint = new THREE.Color();
  const fernHotspots = [
    { x: -30, z: 428, r: 24, n: quality === 'alta' ? 54 : 24 },
    { x: 64, z: -112, r: 26, n: quality === 'alta' ? 52 : 24 },
    { x: 102, z: -146, r: 24, n: quality === 'alta' ? 48 : 22 },
    { x: 62, z: -194, r: 30, n: quality === 'alta' ? 76 : 32 }, // Margens da poza da cachoeira!
  ];
  for (const spot of fernHotspots) {
    let placed = 0, tries = 0;
    while (placed < spot.n && f < nF && tries < spot.n * 18) {
      tries++;
      const a = rnd() * Math.PI * 2;
      const rr = 3.5 + rnd() * spot.r;
      const x = spot.x + Math.cos(a) * rr;
      const z = spot.z + Math.sin(a) * rr;
      const y = heightAt(x, z);
      if (y < 0.8 || mesaInfo(x, z).s < 1.04 || slopeAt(x, z) > 0.65) continue;
      d.position.set(x, y - 0.1, z); d.rotation.set(0, rnd() * 6.28, 0); d.scale.setScalar(0.85 + rnd() * 0.95); d.updateMatrix();
      ferns.setMatrixAt(f, d.matrix);
      fernTint.setHSL(0.30 + (rnd() - 0.5) * 0.05, 0.45, 0.68 + rnd() * 0.24);
      ferns.setColorAt(f, fernTint);
      f++; placed++;
    }
  }
  while (f < nF && tr < nF * 40) {
    tr++;
    const x = (rnd() - 0.5) * 900, z = (rnd() - 0.5) * 900, y = heightAt(x, z);
    if (y < 0.8 || distToRiver(x, z) > 32 || mesaInfo(x, z).s < 1.05 || slopeAt(x, z) > 0.62) continue;
    d.position.set(x, y - 0.1, z); d.rotation.set(0, rnd() * 6.28, 0); d.scale.setScalar(0.85 + rnd() * 1.0); d.updateMatrix();
    ferns.setMatrixAt(f, d.matrix);
    fernTint.setHSL(0.30 + (rnd() - 0.5) * 0.06, 0.44, 0.66 + rnd() * 0.24);
    ferns.setColorAt(f, fernTint);
    f++;
  }
  ferns.count = f;
  if (ferns.instanceColor) ferns.instanceColor.needsUpdate = true;
  group.add(ferns);

  // ---------- Orquídeas de Roraima em clusters orgânicos (Seções 2.2 e 3.1 da Especificação) ----------
  const orchidGeo = (() => {
    const parts: THREE.BufferGeometry[] = [];
    for (let k = 0; k < 4; k++) {
      const leaf = new THREE.PlaneGeometry(0.045, 0.16, 1, 2);
      leaf.translate(0, 0.08, 0);
      leaf.rotateX(0.55);
      leaf.rotateY((k / 4) * Math.PI * 2 + 0.3);
      const pos = leaf.attributes.position as THREE.BufferAttribute;
      const cols = new Float32Array(pos.count * 3);
      for (let i = 0; i < pos.count; i++) {
        cols[i * 3] = 0.24; cols[i * 3 + 1] = 0.46; cols[i * 3 + 2] = 0.18;
      }
      leaf.setAttribute('color', new THREE.BufferAttribute(cols, 3));
      parts.push(leaf.toNonIndexed());
    }
    for (let pIdx = 0; pIdx < 5; pIdx++) {
      const petal = new THREE.PlaneGeometry(0.055, 0.085, 1, 2);
      petal.translate(0, 0.042, 0);
      petal.rotateX(0.68);
      petal.rotateY((pIdx / 5) * Math.PI * 2);
      petal.translate(0, 0.15, 0);
      const pos = petal.attributes.position as THREE.BufferAttribute;
      const cols = new Float32Array(pos.count * 3);
      for (let i = 0; i < pos.count; i++) {
        const isLip = pIdx === 0;
        cols[i * 3] = isLip ? 0.94 : 0.98;
        cols[i * 3 + 1] = isLip ? 0.56 : 0.88;
        cols[i * 3 + 2] = isLip ? 0.88 : 1.0;
      }
      petal.setAttribute('color', new THREE.BufferAttribute(cols, 3));
      parts.push(petal.toNonIndexed());
    }
    return BufferGeometryUtils.mergeGeometries(parts)!;
  })();

  const orchidMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.65,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });
  orchidMat.onBeforeCompile = sh => {
    sh.uniforms.uTime = uTime;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec3 wp = instanceMatrix[3].xyz;
        float sway_mask = clamp(position.y / 0.25, 0.0, 1.0);
        float phase = wp.x * 1.37 + wp.z * 1.73;
        float wind_strength = 0.025;
        float wind_speed = 1.5;
        transformed.x += sin(uTime * wind_speed + phase) * wind_strength * sway_mask;
        transformed.z += cos(uTime * wind_speed * 0.8 + phase) * wind_strength * 0.6 * sway_mask;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <dithering_fragment>', `#include <dithering_fragment>
        gl_FragColor.rgb += diffuseColor.rgb * vec3(0.12, 0.14, 0.08);`);
  };
  orchidMat.customProgramCacheKey = () => 'roraima-orchid-wind-v2';

  const nOrchids = quality === 'alta' ? 1200 : 600;
  const orchids = new THREE.InstancedMesh(orchidGeo, orchidMat, nOrchids);
  orchids.frustumCulled = false;
  orchids.castShadow = false;
  orchids.receiveShadow = true;

  const orchidRng = mulberry32(42109);
  const clusterCenters: { x: number; z: number }[] = [
    { x: -25, z: 426 }, { x: -18, z: 422 }, { x: -39, z: 420 }, { x: -19, z: 414 },
    { x: -29, z: 405 }, { x: -14, z: 392 }, { x: 58, z: -108 }, { x: 66, z: -115 },
    { x: 96, z: -142 }, { x: 105, z: -150 }, { x: 88, z: -135 }, { x: 72, z: 188 },
  ];
  while (clusterCenters.length < 28) {
    clusterCenters.push({
      x: (orchidRng() - 0.5) * 180,
      z: 360 + (orchidRng() - 0.5) * 160,
    });
  }
  const orchidPalette = [
    new THREE.Color(1.0, 1.0, 1.0),
    new THREE.Color(0.92, 0.85, 1.0),
    new THREE.Color(1.0, 0.95, 0.98),
  ];
  let validOrchids = 0;
  for (let i = 0; i < nOrchids; i++) {
    const center = clusterCenters[i % clusterCenters.length];
    const radius = orchidRng() * 4.5;
    const angle = orchidRng() * Math.PI * 2;
    const ox = center.x + Math.cos(angle) * radius;
    const oz = center.z + Math.sin(angle) * radius;
    if (Math.hypot(ox - (-34), oz - 436) < 6.5 || Math.hypot(ox - (-22), oz - 440) < 4.5) continue;
    const oy = heightAt(ox, oz);
    if (oy < 1.15 || oy > 24.0 || slopeAt(ox, oz, 1) > 0.65) continue;
    const scaleVal = 0.75 + orchidRng() * 0.60;
    d.position.set(ox, oy - 0.02, oz);
    d.rotation.set(0, orchidRng() * Math.PI * 2, 0);
    d.scale.setScalar(scaleVal);
    d.updateMatrix();
    orchids.setMatrixAt(validOrchids, d.matrix);
    const col = orchidPalette[Math.floor(orchidRng() * orchidPalette.length)];
    orchids.setColorAt(validOrchids, col);
    validOrchids++;
  }
  orchids.count = validOrchids;
  if (orchids.instanceColor) orchids.instanceColor.needsUpdate = true;
  group.add(orchids);

  // ---------- Rochas úmidas musgosas com brilho especular PBR (Ref. Foto 1) ----------
  const boulderGeo = new THREE.DodecahedronGeometry(1, 2);
  {
    const p = boulderGeo.attributes.position as THREE.BufferAttribute;
    const cols = new Float32Array(p.count * 3);
    const rockDark = new THREE.Color(0x282626);
    const rockWarm = new THREE.Color(0x5d4436);
    const rockMoss = new THREE.Color(0x23561b);
    const c = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const px = p.getX(i), py = p.getY(i), pz = p.getZ(i);
      const n = 1 + Math.sin(px * 4.4 + pz * 3.5) * 0.14 + Math.cos(py * 5.4 - px * 2.9) * 0.09;
      p.setXYZ(i, px * n, py * 0.68 * n, pz * n);
      c.copy(rockDark).lerp(rockWarm, Math.max(0, Math.min(1, 0.35 + Math.sin(px * 3 + pz * 2) * 0.3)));
      if (py > 0.22) c.lerp(rockMoss, Math.min(0.86, (py - 0.22) * 1.35));
      cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b;
    }
    boulderGeo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    boulderGeo.computeVertexNormals();
  }
  const nB = quality === 'alta' ? 360 : 180;
  const boulderMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.58, metalness: 0.04 });
  boulderMat.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vBldPos;')
      .replace('#include <worldpos_vertex>', `#include <worldpos_vertex>
#ifdef USE_INSTANCING
vBldPos = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
#else
vBldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
#endif`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec3 vBldPos;
float bHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float bNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(bHash(i),bHash(i+vec2(1,0)),f.x),mix(bHash(i+vec2(0,1)),bHash(i+1.),f.x),f.y);}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        float bn = bNoise(vBldPos.xz * 2.4 + vBldPos.y * 1.8);
        // Rochas próximas à água/cachoeira ficam úmidas e espelhadas (roughness 0.18..0.34)
        float wet = 1.0 - smoothstep(0.0, 3.6, vBldPos.y);
        roughnessFactor = clamp(mix(0.76, 0.20, wet) + (bn - 0.5) * 0.18, 0.16, 0.92);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        float bdX = bNoise(vBldPos.xz * 3.8 + vec2(0.08, 0.0)) - bNoise(vBldPos.xz * 3.8 - vec2(0.08, 0.0));
        float bdZ = bNoise(vBldPos.xz * 3.8 + vec2(0.0, 0.08)) - bNoise(vBldPos.xz * 3.8 - vec2(0.0, 0.08));
        vec3 wb = vec3(bdX * 0.65, (bdX + bdZ) * 0.35, bdZ * 0.65);
        normal = normalize(normal + (viewMatrix * vec4(wb, 0.0)).xyz);`);
  };
  boulderMat.customProgramCacheKey = () => 'sv-wet-moss-boulder-v2';

  const boulderL1 = new THREE.DodecahedronGeometry(1, 0);
  boulderL1.scale(1.0, 0.68, 1.0);
  boulderL1.computeVertexNormals();
  const boulderL2 = new THREE.OctahedronGeometry(1, 0);
  boulderL2.scale(1.0, 0.65, 1.0);
  boulderL2.computeVertexNormals();
  const boulderFarMat = new THREE.MeshLambertMaterial({ color: 0x453d34 });
  const boulderLOD = createInstancedLOD(nB, {
    lod0Geo: boulderGeo, lod0Mat: boulderMat,
    lod1Geo: boulderL1, lod1Mat: boulderFarMat,
    lod2Geo: boulderL2, lod2Mat: boulderFarMat,
    distances: [70, 175, 340],
    castShadow: true, receiveShadow: true, name: 'LOD_SavannaBoulders',
  });
  group.add(boulderLOD.group);
  lod?.register(boulderLOD);

  let b = 0; tr = 0;
  const blockers: { x: number; z: number; r: number }[] = [];
  // Rochas úmidas musgosas emoldurando as margens da Laguna e boca do rio
  const shoreBoulderSpots = [
    [-44, 412, 1.8], [-38, 405, 1.3], [-12, 406, 1.6], [12, 396, 2.2], [-58, 372, 2.5],
    [42, -124, 2.1], [54, -182, 2.4], [74, -186, 2.2], [44, -196, 2.8], [82, -198, 2.6],
  ];
  for (const [sx, sz, ss] of shoreBoulderSpots) {
    if (b >= nB) break;
    const sy = heightAt(sx, sz);
    d.position.set(sx, sy + ss * 0.08, sz);
    d.rotation.set(rnd() * 0.25, rnd() * 6, rnd() * 0.2);
    d.scale.set(ss * 1.15, ss * 0.85, ss * 1.1);
    d.updateMatrix();
    boulderLOD.setInstance(b++, d.matrix);
    blockers.push({ x: sx, z: sz, r: ss * 0.9 });
  }
  while (b < nB && tr < nB * 40) {
    tr++;
    const x = (rnd() - 0.5) * 900, z = (rnd() - 0.5) * 900, y = heightAt(x, z);
    if (y < 0.6 || mesaInfo(x, z).s < 1.05 || (Math.hypot(x + 30, z - 436) < 22 || Math.hypot(x - 74, z - 194) < 32) || distToRiver(x, z) < 9) continue;
    const s = 0.55 + rnd() * rnd() * 2.8;
    d.position.set(x, y + s * 0.12, z); d.rotation.set(rnd() * 0.35, rnd() * 6, rnd() * 0.25); d.scale.setScalar(s); d.updateMatrix();
    boulderLOD.setInstance(b++, d.matrix);
    if (s > 1.4) blockers.push({ x, z, r: s * 0.9 });
  }
  boulderLOD.finalize(b);

  // ---------- aldea pemón con churuatas (PBR realista-anime sin contornos negros) ----------
  const village = new THREE.Group();
  const thatch = new THREE.MeshStandardMaterial({ color: 0xb68d46, roughness: 0.95, metalness: 0.0 });
  const wood = new THREE.MeshStandardMaterial({ color: 0x624028, roughness: 0.92, metalness: 0.02 });
  const mud = new THREE.MeshStandardMaterial({ color: 0xc8a47c, roughness: 0.96, metalness: 0.0, side: THREE.DoubleSide });
  const doorMat = new THREE.MeshStandardMaterial({ color: 0x24170f, roughness: 0.95 });
  const VC = { x: 74, z: 194 };
  for (let k = 0; k < 6; k++) {
    const a = k / 6 * 6.28 + 0.4, r = k === 0 ? 0 : 16 + (k % 2) * 6;
    const x = VC.x + Math.cos(a) * r, z = VC.z + Math.sin(a) * r;
    const big = k === 0;
    const h = new THREE.Group();
    const R = big ? 5.5 : 3.2;
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.82, R * 0.85, 1.8, 18, 1, true), mud); wall.position.y = 0.9; wall.castShadow = true; wall.receiveShadow = true;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(R * 1.12, R * 1.25, 20, 3), thatch); roof.position.y = 1.8 + R * 0.6; roof.castShadow = true; roof.receiveShadow = true;
    const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.8), wood); ridge.position.y = 1.8 + R * 1.22;
    const door = new THREE.Mesh(new THREE.PlaneGeometry(1, 1.5), doorMat); door.position.set(0, 0.75, R * 0.85 + 0.02);
    h.add(wall, roof, ridge, door);
    h.position.set(x, heightAt(x, z) - 0.1, z); h.lookAt(VC.x, h.position.y, VC.z); if (big) h.rotation.y = 0;
    village.add(h); blockers.push({ x, z, r: R * 0.9 });
  }
  const fire = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.0, 8), new THREE.MeshBasicMaterial({ color: 0xff9a30 }));
  fire.position.set(VC.x + 9, heightAt(VC.x + 9, VC.z) + 0.5, VC.z); village.add(fire);
  group.add(village);

  // ---------- mariposas (morpho azul y amarillas) ----------
  const nBut = quality === 'alta' ? 40 : 18;
  const wingGeo = new THREE.BufferGeometry();
  wingGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, -0.18, 0, 0.1, -0.15, 0, -0.12, 0, 0, 0, 0.18, 0, 0.1, 0.15, 0, -0.12], 3));
  wingGeo.computeVertexNormals();
  const butMat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });
  const butterflies = new THREE.InstancedMesh(wingGeo, butMat, nBut);
  butterflies.frustumCulled = false;
  const bseed = Array.from({ length: nBut }, (_, i) => ({ a: rnd() * 6.28, r: 4 + rnd() * 22, h: 0.8 + rnd() * 2, sp: 0.3 + rnd() * 0.5, ph: rnd() * 6 }));
  const bcol = new THREE.Color();
  bseed.forEach((_, i) => butterflies.setColorAt(i, bcol.setHex(i % 3 === 0 ? 0x2a7fff : i % 3 === 1 ? 0xffd23a : 0xff7a2a)));
  group.add(butterflies);

  // ---------- Tepuyes monumentais no horizonte com silhueta atmosférica (topo terracota + base violeta-brumosa, Ref. Foto 2) ----------
  const far = new THREE.Group();
  const farTepuyMat = new THREE.ShaderMaterial({
    fog: false,
    vertexShader: `
      varying float vH;
      varying float vAng;
      void main() {
        vH = clamp((position.y + 80.0) / 160.0, 0.0, 1.0);
        vAng = atan(position.z, position.x);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying float vH;
      varying float vAng;
      void main() {
        float flute = 0.5 + 0.5 * sin(vAng * 18.0);
        vec3 baseHaze = vec3(0.56, 0.62, 0.76);
        vec3 midViolet = vec3(0.44, 0.47, 0.62);
        vec3 upperRim = mix(vec3(0.58, 0.48, 0.54), vec3(0.84, 0.62, 0.50), flute * 0.75);
        vec3 col = mix(baseHaze, midViolet, smoothstep(0.08, 0.45, vH));
        col = mix(col, upperRim, smoothstep(0.55, 0.94, vH));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  for (let k = 0; k < 14; k++) {
    const a = k / 14 * 6.28 + rnd() * 0.3, dist = 1500 + rnd() * 700;
    const w = 160 + rnd() * 280, h = 130 + rnd() * 170;
    const g = new THREE.CylinderGeometry(w * 0.48, w * 0.52 + h * 0.16, h, 14, 1);
    const m = new THREE.Mesh(g, farTepuyMat);
    m.position.set(Math.cos(a) * dist, h / 2 - 30, Math.sin(a) * dist); m.scale.z = 0.55; m.rotation.y = rnd() * 3;
    far.add(m);
  }
  group.add(far);

  const prevPlayer = new THREE.Vector3();
  let hasPrev = false;
  const update = (
    t: number,
    player: THREE.Vector3,
    windX = 0.25,
    windZ = 0.12,
    dt = 0.016,
    playerSpeed = 0,
    sunDir?: THREE.Vector3,
    sunColor?: THREE.Color,
    nightFactor = 0,
  ) => {
    uTime.value = t;
    uWind.value.set(windX, windZ);
    if (sunDir) uSunDir.value.copy(sunDir).normalize();
    if (sunColor) uSunColor.value.copy(sunColor);
    uNight.value = nightFactor;
    if (!hasPrev) {
      prevPlayer.copy(player);
      uPlayerPos.value.copy(player);
      uWake.value.set(player.x, player.y, player.z, 0);
      hasPrev = true;
    }
    const safeDt = Math.max(0.001, Math.min(dt, 0.08));
    const dx = player.x - prevPlayer.x;
    const dz = player.z - prevPlayer.z;
    const stepLen = Math.hypot(dx, dz);
    const moveDirX = stepLen > 0.002 ? dx / stepLen : 0;
    const moveDirZ = stepLen > 0.002 ? dz / stepLen : 0;
    const speedNorm = THREE.MathUtils.clamp(Math.max(playerSpeed, stepLen / safeDt) / 7.5, 0, 1);

    // Suavizado exponencial para dirección de barrido y estela elástica de hierba/helechos
    const kMove = 1 - Math.exp(-8 * safeDt);
    uPlayerPos.value.copy(player);
    uPlayerMove.value.x += (moveDirX * speedNorm - uPlayerMove.value.x) * kMove;
    uPlayerMove.value.y += (speedNorm - uPlayerMove.value.y) * kMove;
    uPlayerMove.value.z += (moveDirZ * speedNorm - uPlayerMove.value.z) * kMove;

    const kWake = 1 - Math.exp(-2.8 * safeDt);
    uWake.value.x += (player.x - uWake.value.x) * kWake;
    uWake.value.y += (player.y - uWake.value.y) * kWake;
    uWake.value.z += (player.z - uWake.value.z) * kWake;
    const targetWake = speedNorm > 0.08 ? Math.min(1, 0.45 + speedNorm * 0.7) : 0;
    uWake.value.w += (targetWake - uWake.value.w) * (1 - Math.exp(-3.2 * safeDt));
    prevPlayer.copy(player);

    refreshGrass(player.x, player.z);
    for (let i = 0; i < nBut; i++) {
      const s = bseed[i];
      const a = s.a + t * s.sp;
      d.position.set(player.x + Math.cos(a) * s.r, 0, player.z + Math.sin(a * 1.3) * s.r);
      d.position.y = heightAt(d.position.x, d.position.z) + s.h + Math.sin(t * 2 + s.ph) * 0.4;
      if (d.position.y < 1.2 || mesaInfo(d.position.x, d.position.z).s < 1.0) d.position.y = -999;
      d.rotation.set(0, a + Math.PI / 2, 0);
      const flap = Math.abs(Math.sin(t * 14 + s.ph));
      d.scale.set(0.6 + flap * 0.6, 1, 1); d.updateMatrix(); butterflies.setMatrixAt(i, d.matrix);
    }
    butterflies.instanceMatrix.needsUpdate = true;
    far.position.set(player.x * 0.9, 0, player.z * 0.9);
  };
  return { group, update, blockers, villageCenter: VC, mesasRef: MESAS.length, uPlayerPos, uPlayerMove, uWake };
}
