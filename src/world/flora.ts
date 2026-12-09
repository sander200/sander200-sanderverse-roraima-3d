import * as THREE from 'three';
import { heightAt, slopeAt, mesaInfo } from './terrain';
import { mulberry32 } from './noise';
import { addRim, getSurfaceMaps } from '../player/toon';

interface SensitivePlant {
  x: number;
  z: number;
  fold: number;
  uFold: { value: number };
  triggered: boolean;
}

interface SporeFlower {
  x: number;
  y: number;
  z: number;
  bloom: number;
  uBloom: { value: number };
  cooldown: number;
  color: THREE.Color;
}

export interface InteractiveFloraSystem {
  group: THREE.Group;
  update: (dt: number, t: number, playerPos: THREE.Vector3, onInteract?: (kind: 'mimosa' | 'spores') => void) => void;
}

/**
 * Flora interactiva de la Gran Sabana con materiales físicos PBR semi-realistas (rugosidad, relieve y translucidez foliar):
 * 1) Dormideras (Mimosa sensitiva) cuyas hojas se pliegan suavemente al tacto/cercanía.
 * 2) Flores luminosas de la sabana (Epidendrum / Brocchinia) que abren sus pétalos y liberan partículas de polen.
 */
export function buildInteractiveFlora(quality: 'alta' | 'baja'): InteractiveFloraSystem {
  const group = new THREE.Group();
  group.name = 'flora-interactiva';
  const rnd = mulberry32(417);
  const uTime = { value: 0 };

  const sensitives: SensitivePlant[] = [];
  const flowers: SporeFlower[] = [];

  // Anclas garantizadas cerca de zonas clave + dispersión natural en la Gran Sabana
  const guaranteedMimosa: [number, number][] = [
    [-31, 431], [-27, 439], [-38, 434], [-58, 449], [-65, 454],
    [68, 198], [79, 190], [70, -118], [94, -144], [107, -156],
  ];
  const guaranteedFlowers: [number, number][] = [
    [-29, 436], [-36, 441], [-61, 451], [-67, 456], [72, 188],
    [82, 196], [68, -114], [91, -138], [109, -148], [116, -156],
  ];

  const foliageMaps = getSurfaceMaps('foliage');

  // ---------- 1. Dormideras (Mimosa pudica) con shader de plegado al tacto ----------
  const stemGeo = new THREE.CylinderGeometry(0.025, 0.04, 0.45, 6);
  stemGeo.translate(0, 0.225, 0);
  const stemMat = new THREE.MeshStandardMaterial({
    color: 0x456b32,
    roughness: 0.72,
    metalness: 0.0,
    roughnessMap: foliageMaps.roughness,
    bumpMap: foliageMaps.bump,
    bumpScale: 0.012,
  });
  addRim(stemMat, 0.16, new THREE.Color(0xcff59f), 0.1);

  const frondGeo = new THREE.PlaneGeometry(0.28, 0.62, 2, 4);
  frondGeo.translate(0, 0.31, 0);
  {
    const p = frondGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const y = Math.max(0, p.getY(i));
      const taper = Math.sin((y / 0.62) * Math.PI);
      p.setX(i, p.getX(i) * (0.25 + taper * 0.95));
      p.setZ(i, Math.pow(y, 1.6) * 0.16);
    }
    frondGeo.computeVertexNormals();
  }

  const createMimosa = (x: number, z: number) => {
    const y = heightAt(x, z);
    if (y < 0.7 || slopeAt(x, z, 1) > 0.75) return;
    const uFold = { value: 0 };
    const leafMat = new THREE.MeshPhysicalMaterial({
      color: 0x4fa346,
      roughness: 0.48,
      metalness: 0.0,
      roughnessMap: foliageMaps.roughness,
      bumpMap: foliageMaps.bump,
      bumpScale: 0.014,
      sheen: 0.3,
      sheenRoughness: 0.6,
      sheenColor: new THREE.Color(0xc8f09c),
      clearcoat: 0.14,
      clearcoatRoughness: 0.42,
      side: THREE.DoubleSide,
    });
    leafMat.onBeforeCompile = sh => {
      sh.uniforms.uTime = uTime;
      sh.uniforms.uFold = uFold;
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float uTime;\nuniform float uFold;')
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
           float h = clamp(position.y / 0.62, 0.0, 1.0);
           // Plegado radial hacia el tallo y caída suave cuando se toca
           transformed.x *= mix(1.0, 0.22, uFold * h);
           float bend = mix(0.35, 1.38, uFold) * h;
           float cy = cos(bend); float sy = sin(bend);
           float ny = transformed.y * cy - transformed.z * sy;
           float nz = transformed.y * sy + transformed.z * cy;
           transformed.y = ny;
           transformed.z = nz;
           transformed.x += sin(uTime * 2.2 + float(${x.toFixed(1)})) * 0.035 * h * (1.0 - uFold * 0.7);`,
        );
    };
    addRim(leafMat, 0.22, new THREE.Color(0xcff59f), 0.22);

    const plant = new THREE.Group();
    plant.position.set(x, y - 0.03, z);
    const stem = new THREE.Mesh(stemGeo, stemMat);
    plant.add(stem);

    for (let k = 0; k < 6; k++) {
      const frond = new THREE.Mesh(frondGeo, leafMat);
      frond.position.y = 0.22 + (k % 2) * 0.1;
      frond.rotation.y = (k / 6) * Math.PI * 2;
      frond.rotation.x = 0.42;
      plant.add(frond);
    }
    const bud = new THREE.Mesh(
      new THREE.SphereGeometry(0.08, 10, 8),
      new THREE.MeshPhysicalMaterial({
        color: 0xf49ac1,
        roughness: 0.45,
        sheen: 0.5,
        sheenColor: new THREE.Color(0xffd9eb),
      }),
    );
    bud.position.y = 0.48;
    plant.add(bud);

    plant.scale.setScalar(0.95 + rnd() * 0.45);
    group.add(plant);
    sensitives.push({ x, z, fold: 0, uFold, triggered: false });
  };

  for (const [x, z] of guaranteedMimosa) createMimosa(x, z);
  const extraMimosa = quality === 'alta' ? 28 : 14;
  for (let tries = 0; tries < 400 && sensitives.length < guaranteedMimosa.length + extraMimosa; tries++) {
    const x = (rnd() - 0.5) * 320;
    const z = -190 + rnd() * 650;
    if (mesaInfo(x, z).s < 1.06) continue;
    createMimosa(x, z);
  }

  // ---------- 2. Flores luminosas de la Gran Sabana que liberan partículas ----------
  const petalGeo = new THREE.ConeGeometry(0.14, 0.42, 4, 1, true);
  petalGeo.scale(1, 1, 0.35);
  petalGeo.translate(0, 0.21, 0);
  const rosetteGeo = new THREE.ConeGeometry(0.32, 0.22, 6, 1, true);
  rosetteGeo.rotateX(Math.PI);
  rosetteGeo.translate(0, 0.16, 0);
  const rosetteMat = new THREE.MeshPhysicalMaterial({
    color: 0x2c6831,
    roughness: 0.5,
    roughnessMap: foliageMaps.roughness,
    bumpMap: foliageMaps.bump,
    bumpScale: 0.012,
    clearcoat: 0.12,
    side: THREE.DoubleSide,
  });
  addRim(rosetteMat, 0.16, new THREE.Color(0xcff59f), 0.16);

  const flowerPalette = [0xf7a440, 0xe468c8, 0xff6b57, 0xffe066];

  const createSporeFlower = (x: number, z: number, idx: number) => {
    const y = heightAt(x, z);
    if (y < 0.7 || slopeAt(x, z, 1) > 0.75) return;
    const hex = flowerPalette[idx % flowerPalette.length];
    const uBloom = { value: 0 };
    const petalMat = new THREE.MeshPhysicalMaterial({
      color: hex,
      emissive: new THREE.Color(hex),
      emissiveIntensity: 0.28,
      roughness: 0.38,
      metalness: 0.0,
      roughnessMap: foliageMaps.roughness,
      bumpMap: foliageMaps.bump,
      bumpScale: 0.01,
      sheen: 0.45,
      sheenRoughness: 0.5,
      clearcoat: 0.24,
      clearcoatRoughness: 0.3,
      side: THREE.DoubleSide,
    });
    petalMat.onBeforeCompile = sh => {
      sh.uniforms.uTime = uTime;
      sh.uniforms.uBloom = uBloom;
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float uTime;\nuniform float uBloom;')
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
           float h = clamp(position.y / 0.42, 0.0, 1.0);
           // Apertura de pétalos cuando el jugador se acerca + pulsación suave
           transformed.z += h * (0.14 + uBloom * 0.22);
           transformed.x *= 1.0 + uBloom * 0.25 * h;
           transformed.y *= 1.0 + sin(uTime * 3.0) * 0.03;`,
        );
    };
    addRim(petalMat, 0.42, new THREE.Color(0xfff1c4));

    const flower = new THREE.Group();
    flower.position.set(x, y - 0.02, z);

    const base = new THREE.Mesh(rosetteGeo, rosetteMat);
    const stalk = new THREE.Mesh(stemGeo, stemMat);
    stalk.scale.set(0.85, 1.25, 0.85);
    flower.add(base, stalk);

    for (let k = 0; k < 5; k++) {
      const p = new THREE.Mesh(petalGeo, petalMat);
      p.position.y = 0.52;
      p.rotation.y = (k / 5) * Math.PI * 2;
      p.rotation.x = 0.72;
      flower.add(p);
    }
    const core = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 10, 8),
      new THREE.MeshStandardMaterial({
        color: 0xfff0a6,
        emissive: new THREE.Color(0xffe17a),
        emissiveIntensity: 0.85,
        roughness: 0.35,
      }),
    );
    core.position.y = 0.58;
    flower.add(core);

    flower.scale.setScalar(0.9 + rnd() * 0.45);
    group.add(flower);
    flowers.push({ x, y: y + 0.65, z, bloom: 0, uBloom, cooldown: 0, color: new THREE.Color(hex) });
  };

  guaranteedFlowers.forEach(([x, z], i) => createSporeFlower(x, z, i));
  const extraFlowers = quality === 'alta' ? 24 : 12;
  for (let tries = 0; tries < 400 && flowers.length < guaranteedFlowers.length + extraFlowers; tries++) {
    const x = (rnd() - 0.5) * 320;
    const z = -190 + rnd() * 650;
    if (mesaInfo(x, z).s < 1.06) continue;
    createSporeFlower(x, z, flowers.length);
  }

  // ---------- Sistema de partículas de polen / esporas (zero-GC) ----------
  const MAX_P = quality === 'alta' ? 260 : 120;
  const pPos = new Float32Array(MAX_P * 3);
  const pCol = new Float32Array(MAX_P * 3);
  const pLife = new Float32Array(MAX_P);
  const pVel = new Float32Array(MAX_P * 3);
  const pSize = new Float32Array(MAX_P);
  for (let i = 0; i < MAX_P; i++) {
    pPos[i * 3 + 1] = -9999;
    pLife[i] = 0;
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
  pGeo.setAttribute('aSize', new THREE.BufferAttribute(pSize, 1));

  const pMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexColors: true,
    vertexShader: /* glsl */ `
      attribute float aSize;
      varying vec3 vColor;
      void main() {
        vColor = color;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = clamp(aSize * (220.0 / max(-mv.z, 1.0)), 2.0, 26.0);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vColor;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float a = smoothstep(0.5, 0.06, d);
        if (a < 0.02) discard;
        gl_FragColor = vec4(vColor, a * 0.85);
      }
    `,
  });
  const particles = new THREE.Points(pGeo, pMat);
  particles.frustumCulled = false;
  group.add(particles);

  let pCursor = 0;
  const emitBurst = (fx: number, fy: number, fz: number, col: THREE.Color, count: number) => {
    for (let k = 0; k < count; k++) {
      const i = pCursor;
      pCursor = (pCursor + 1) % MAX_P;
      const a = Math.random() * Math.PI * 2;
      const r = 0.1 + Math.random() * 0.35;
      pPos[i * 3] = fx + Math.cos(a) * r;
      pPos[i * 3 + 1] = fy + Math.random() * 0.25;
      pPos[i * 3 + 2] = fz + Math.sin(a) * r;
      pVel[i * 3] = Math.cos(a) * (0.45 + Math.random() * 0.65);
      pVel[i * 3 + 1] = 0.9 + Math.random() * 1.1;
      pVel[i * 3 + 2] = Math.sin(a) * (0.45 + Math.random() * 0.65);
      pCol[i * 3] = Math.min(1, col.r + 0.18);
      pCol[i * 3 + 1] = Math.min(1, col.g + 0.18);
      pCol[i * 3 + 2] = Math.min(1, col.b + 0.1);
      pLife[i] = 1.6 + Math.random() * 1.4;
      pSize[i] = 0.9 + Math.random() * 0.9;
    }
  };

  const update = (dt: number, t: number, playerPos: THREE.Vector3, onInteract?: (kind: 'mimosa' | 'spores') => void) => {
    uTime.value = t;

    // 1. Dormideras sensibles al tacto/cercanía
    for (let i = 0; i < sensitives.length; i++) {
      const s = sensitives[i];
      const dist = Math.hypot(playerPos.x - s.x, playerPos.z - s.z);
      const touched = dist < 3.4;
      if (touched && !s.triggered) {
        s.triggered = true;
        onInteract?.('mimosa');
      } else if (dist > 6.5) {
        s.triggered = false;
      }
      const target = touched ? 1.0 : 0.0;
      const rate = touched ? 7.5 : 0.95;
      s.fold = THREE.MathUtils.damp(s.fold, target, rate, dt);
      s.uFold.value = s.fold;
    }

    // 2. Flores emisoras de esporas/polen
    let emittedAny = false;
    for (let i = 0; i < flowers.length; i++) {
      const fl = flowers[i];
      fl.cooldown = Math.max(0, fl.cooldown - dt);
      const dist = Math.hypot(playerPos.x - fl.x, playerPos.z - fl.z);
      const near = dist < 4.8;
      fl.bloom = THREE.MathUtils.damp(fl.bloom, near ? 1.0 : 0.0, near ? 5.5 : 1.5, dt);
      fl.uBloom.value = fl.bloom;
      if (near && fl.cooldown <= 0) {
        fl.cooldown = 1.4;
        emitBurst(fl.x, fl.y, fl.z, fl.color, quality === 'alta' ? 14 : 8);
        emittedAny = true;
        onInteract?.('spores');
      }
    }

    // 3. Simulación de partículas vivas
    let dirty = emittedAny;
    for (let i = 0; i < MAX_P; i++) {
      if (pLife[i] <= 0) continue;
      dirty = true;
      pLife[i] -= dt;
      if (pLife[i] <= 0) {
        pPos[i * 3 + 1] = -9999;
        pSize[i] = 0;
        continue;
      }
      const swirl = Math.sin(t * 2.5 + i) * 0.35;
      pPos[i * 3] += (pVel[i * 3] + swirl) * dt;
      pPos[i * 3 + 1] += pVel[i * 3 + 1] * dt;
      pPos[i * 3 + 2] += (pVel[i * 3 + 2] + Math.cos(t * 2.1 + i) * 0.35) * dt;
      pVel[i * 3 + 1] *= Math.max(0.85, 1 - dt * 0.45);
      pSize[i] = Math.max(0.1, Math.min(1.8, pLife[i] * 0.85));
    }
    if (dirty) {
      pGeo.attributes.position.needsUpdate = true;
      pGeo.attributes.color.needsUpdate = true;
      pGeo.attributes.aSize.needsUpdate = true;
    }
  };

  return { group, update };
}
