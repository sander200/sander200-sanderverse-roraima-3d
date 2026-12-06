import * as THREE from 'three';
import { heightAt, distToRiver } from './terrain';
import { mulberry32 } from './noise';
import { LAGUNA, POI, WORLD_SIZE } from './layout';

export interface RiverFirefliesSystem {
  group: THREE.Group;
  update: (
    dt: number,
    t: number,
    playerPos: THREE.Vector3,
    nightFactor: number,
    windX?: number,
    windZ?: number,
  ) => void;
}

/**
 * Vaga-lumes naturais sutis (Lampyridae amazônicos) sobrevoando as margens dos rios Carrao/Churún,
 * morichales e Laguna de Canaima exclusivamente ao cair da noite.
 * Sem brilho artificial, sem plantas neon — apenas cintilações orgânicas intermitentes em tom amarelo-esverdeado quente.
 */
export function buildRiverFireflies(quality: 'alta' | 'baja'): RiverFirefliesSystem {
  const group = new THREE.Group();
  group.name = 'NaturalRiverFireflies';

  const rng = mulberry32(48219);
  const count = quality === 'alta' ? 160 : 75;

  const basePos = new Float32Array(count * 3);
  const curPos = new Float32Array(count * 3);
  const seeds = new Float32Array(count * 4); // [phase, blinkRate, driftRadius, size]
  const colors = new Float32Array(count * 3);

  const warmPalette = [
    new THREE.Color(0xe6f27e), // amarelo-esverdeado natural de vaga-lume
    new THREE.Color(0xd8e864),
    new THREE.Color(0xf0e27a),
  ];

  // Distribui os vaga-lumes apenas perto de rios, margens da laguna e áreas úmidas da selva de galeria
  let placed = 0;
  let tries = 0;
  const half = WORLD_SIZE * 0.44;

  // Pequenos núcleos naturais nas margens iniciais e ilha
  const riverSpots = [
    { x: POI.start.x - 10, z: POI.start.z - 22, r: 34, n: Math.round(count * 0.28) },
    { x: POI.islaLand.x, z: POI.islaLand.z, r: 32, n: Math.round(count * 0.18) },
    { x: POI.waterfallX, z: -206, r: 38, n: Math.round(count * 0.16) },
    { x: LAGUNA.x + 42, z: LAGUNA.z + 36, r: 36, n: Math.round(count * 0.14) },
  ];

  const putFirefly = (x: number, z: number) => {
    if (placed >= count) return false;
    const y = heightAt(x, z);
    if (y < -0.2 || y > 18.0) return false;
    const h = Math.max(0.5, y) + 0.65 + rng() * 3.2;
    const i3 = placed * 3;
    const i4 = placed * 4;
    basePos[i3] = x;
    basePos[i3 + 1] = h;
    basePos[i3 + 2] = z;
    curPos[i3] = x;
    curPos[i3 + 1] = h;
    curPos[i3 + 2] = z;

    seeds[i4] = rng() * Math.PI * 2;
    seeds[i4 + 1] = 0.55 + rng() * 0.75; // ritmo lento e orgânico de piscada
    seeds[i4 + 2] = 0.8 + rng() * 2.2;
    seeds[i4 + 3] = 0.75 + rng() * 0.65;

    const c = warmPalette[Math.floor(rng() * warmPalette.length)];
    colors[i3] = c.r;
    colors[i3 + 1] = c.g;
    colors[i3 + 2] = c.b;
    placed++;
    return true;
  };

  for (const s of riverSpots) {
    let k = 0;
    let stries = 0;
    while (k < s.n && stries < s.n * 10 && placed < count) {
      stries++;
      const ang = rng() * Math.PI * 2;
      const rad = 2.0 + Math.sqrt(rng()) * s.r;
      if (putFirefly(s.x + Math.cos(ang) * rad, s.z + Math.sin(ang) * rad)) k++;
    }
  }

  while (placed < count && tries < 3600) {
    tries++;
    const x = (rng() - 0.5) * half * 2;
    const z = (rng() - 0.5) * half * 2;
    const nearWater = distToRiver(x, z) < 22 || Math.abs(Math.hypot(x - LAGUNA.x, z - LAGUNA.z) - LAGUNA.r) < 22;
    if (!nearWater) continue;
    putFirefly(x, z);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(curPos, 3));
  geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 4));
  geo.setDrawRange(0, placed);

  const uniforms = {
    uTime: { value: 0 },
    uNight: { value: 0 },
    uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
  };

  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms,
    vertexShader: /* glsl */ `
      attribute vec3 aColor;
      attribute vec4 aSeed;
      uniform float uTime;
      uniform float uNight;
      uniform float uPixelRatio;
      varying vec3 vColor;
      varying float vAlpha;

      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        float dist = -mv.z;
        // Pulso intermitente natural de vaga-lume (apaga quase por completo entre piscadas)
        float cycle = 0.5 + 0.5 * sin(uTime * aSeed.y + aSeed.x);
        float blink = pow(cycle, 5.5);
        float nightVis = smoothstep(0.26, 0.78, uNight);
        float distFade = smoothstep(115.0, 42.0, dist) * smoothstep(1.2, 3.5, dist);
        vColor = aColor;
        vAlpha = nightVis * blink * distFade * 0.88;
        float sz = (10.5 * aSeed.w * (0.75 + 0.45 * blink)) * uPixelRatio;
        gl_PointSize = clamp(sz / max(1.0, dist * 0.14), 1.5, 13.0);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        vec2 uv = gl_PointCoord - 0.5;
        float r2 = dot(uv, uv);
        if (r2 > 0.25) discard;
        float core = exp(-r2 * 42.0);
        float halo = exp(-r2 * 12.0) * 0.35;
        gl_FragColor = vec4(vColor, (core + halo) * vAlpha);
      }
    `,
  });

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  points.visible = false;
  group.add(points);

  const posAttr = geo.attributes.position as THREE.BufferAttribute;

  return {
    group,
    update(_dt, t, _playerPos, nightFactor, windX = 0.12, windZ = 0.08) {
      uniforms.uTime.value = t;
      uniforms.uNight.value = nightFactor;
      const active = nightFactor > 0.24;
      points.visible = active;
      if (!active) return;

      for (let i = 0; i < placed; i++) {
        const i3 = i * 3;
        const i4 = i * 4;
        const ph = seeds[i4];
        const rad = seeds[i4 + 2];
        curPos[i3] = basePos[i3] + Math.sin(t * 0.42 + ph) * rad + Math.sin(t * 0.15) * windX * 0.6;
        curPos[i3 + 1] = basePos[i3 + 1] + Math.sin(t * 0.72 + ph * 1.7) * 0.45;
        curPos[i3 + 2] = basePos[i3 + 2] + Math.cos(t * 0.38 + ph * 1.3) * rad + Math.cos(t * 0.15) * windZ * 0.6;
      }
      posAttr.needsUpdate = true;
    },
  };
}
