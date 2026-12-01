import * as THREE from 'three';
import { heightAt, distToRiver, mesaInfo } from './terrain';
import { POI } from './layout';

export type ClimateZoneId = 'selva' | 'sabana' | 'tepuy_alto';

export interface ClimateSample {
  zone: ClimateZoneId;
  label: string;
  badge: string;
  /** Humedad ambiental 0..1 (máxima en selva densa y valle del Salto Ángel) */
  humidity: number;
  /** Multiplicador de viento (más fuerte en zonas altas de los tepuyes) */
  windMultiplier: number;
  /** Vector de viento efectivo en el microclima actual */
  windX: number;
  windZ: number;
  windSpeed: number;
}

export interface ClimateZonesSystem {
  group: THREE.Group;
  current: ClimateSample;
  setAtmosphereTint: (color: THREE.Color) => void;
  sample: (x: number, y: number, z: number, baseWindX: number, baseWindZ: number) => ClimateSample;
  update: (
    dt: number,
    t: number,
    playerPos: THREE.Vector3,
    baseWindX: number,
    baseWindZ: number,
    raining: boolean,
  ) => ClimateSample;
}

/**
 * Evalúa el microclima local según altitud, proximidad a la selva de galería/ríos y la pared del tepuy.
 */
export function evaluateClimateZone(
  x: number,
  y: number,
  z: number,
  baseWindX: number,
  baseWindZ: number,
): ClimateSample {
  const dr = distToRiver(x, z);
  const mi = mesaInfo(x, z);
  const fallDist = Math.hypot(x - POI.waterfallX, z + 210);

  // Peso de zona alta del tepuy (La Rampa + cima del Auyantepuy)
  const summitWeight = THREE.MathUtils.clamp((y - 52) / 95, 0, 1);
  // Peso de selva densa húmeda (bosques de galería junto a Carrao/Churún, Isla Ratón, Mirador y base del Salto)
  const riverForest = THREE.MathUtils.clamp(1 - (dr - 8) / 36, 0, 1);
  const fallMist = THREE.MathUtils.clamp(1 - fallDist / 105, 0, 1);
  const jungleWeight = (1 - summitWeight) * Math.max(riverForest, fallMist * 0.95);

  const humidity = THREE.MathUtils.clamp(0.18 + jungleWeight * 0.82 + (mi.s < 1.15 ? 0.12 : 0), 0.15, 1.0);
  // Vientos más intensos y constantes en zonas altas de los tepuyes; selva densa atenúa el viento
  const windMultiplier =
    summitWeight > 0.25
      ? THREE.MathUtils.lerp(1.15, 2.75, summitWeight)
      : THREE.MathUtils.lerp(1.0, 0.62, jungleWeight);

  // En los tepuyes altos siempre existe una brisa mínima marcada aunque el clima general esté despejado
  const altitudeBoost = summitWeight * 1.15;
  const windX = baseWindX * windMultiplier + altitudeBoost * 0.85;
  const windZ = baseWindZ * windMultiplier + altitudeBoost * 0.45;
  const windSpeed = Math.hypot(windX, windZ);

  let zone: ClimateZoneId = 'sabana';
  let label = 'Gran Sabana';
  let badge = '🌾 Sabana';
  if (summitWeight >= 0.42) {
    zone = 'tepuy_alto';
    label = 'Zona alta del tepuy';
    badge = '💨 Viento de tepuy';
  } else if (jungleWeight >= 0.46) {
    zone = 'selva';
    label = 'Selva densa húmeda';
    badge = '🌿 Selva húmeda';
  }

  return { zone, label, badge, humidity, windMultiplier, windX, windZ, windSpeed };
}

/**
 * Sistema visual de zonas climáticas:
 * 1) Partículas de vapor ascendente (humedad visible) en áreas de selva densa y valle del Salto Ángel.
 * 2) Partículas de hierba y briznas arrastradas por el viento, cuya trayectoria y velocidad responden a las ráfagas de los tepuyes altos.
 */
export function buildClimateZones(quality: 'alta' | 'baja'): ClimateZonesSystem {
  const group = new THREE.Group();
  group.name = 'zonas-climaticas';

  // ---------- 1. Partículas de vapor húmedo en selva densa ----------
  const MAX_VAPOR = quality === 'alta' ? 160 : 80;
  const vPos = new Float32Array(MAX_VAPOR * 3);
  const vAlpha = new Float32Array(MAX_VAPOR);
  const vSize = new Float32Array(MAX_VAPOR);
  const vAge = new Float32Array(MAX_VAPOR);
  const vMaxAge = new Float32Array(MAX_VAPOR);
  const vDrift = new Float32Array(MAX_VAPOR * 2);

  for (let i = 0; i < MAX_VAPOR; i++) {
    vPos[i * 3 + 1] = -9999;
    vAge[i] = 999;
    vMaxAge[i] = 1;
  }

  const vaporGeo = new THREE.BufferGeometry();
  vaporGeo.setAttribute('position', new THREE.BufferAttribute(vPos, 3));
  vaporGeo.setAttribute('aAlpha', new THREE.BufferAttribute(vAlpha, 1));
  vaporGeo.setAttribute('aSize', new THREE.BufferAttribute(vSize, 1));

  const vaporMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uColor: { value: new THREE.Color(0xe6f2ee) },
    },
    vertexShader: /* glsl */ `
      attribute float aAlpha;
      attribute float aSize;
      varying float vAlpha;
      void main() {
        vAlpha = aAlpha;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = clamp(aSize * (340.0 / max(-mv.z, 2.0)), 6.0, 96.0);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      varying float vAlpha;
      void main() {
        vec2 c = gl_PointCoord - 0.5;
        float r = length(c);
        // Nube suave de vapor con borde difuso
        float wisp = smoothstep(0.5, 0.08, r) * (0.8 + 0.2 * sin(c.x * 12.0 + c.y * 9.0));
        float a = wisp * vAlpha;
        if (a < 0.008) discard;
        gl_FragColor = vec4(uColor, a);
      }
    `,
  });
  const vaporMesh = new THREE.Points(vaporGeo, vaporMat);
  vaporMesh.frustumCulled = false;
  group.add(vaporMesh);

  // ---------- 2. Partículas de hierba / briznas afectadas por la trayectoria del viento ----------
  const MAX_GRASS = quality === 'alta' ? 190 : 95;
  const gPos = new Float32Array(MAX_GRASS * 3);
  const gVel = new Float32Array(MAX_GRASS * 3);
  const gCol = new Float32Array(MAX_GRASS * 3);
  const gAngle = new Float32Array(MAX_GRASS);
  const gLife = new Float32Array(MAX_GRASS);
  const gSize = new Float32Array(MAX_GRASS);

  for (let i = 0; i < MAX_GRASS; i++) {
    gPos[i * 3 + 1] = -9999;
    gLife[i] = 0;
  }

  const grassGeo = new THREE.BufferGeometry();
  grassGeo.setAttribute('position', new THREE.BufferAttribute(gPos, 3));
  grassGeo.setAttribute('color', new THREE.BufferAttribute(gCol, 3));
  grassGeo.setAttribute('aAngle', new THREE.BufferAttribute(gAngle, 1));
  grassGeo.setAttribute('aSize', new THREE.BufferAttribute(gSize, 1));

  const grassMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexColors: true,
    vertexShader: /* glsl */ `
      attribute float aAngle;
      attribute float aSize;
      varying vec3 vColor;
      varying float vAngle;
      void main() {
        vColor = color;
        vAngle = aAngle;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = clamp(aSize * (220.0 / max(-mv.z, 1.5)), 2.5, 22.0);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vColor;
      varying float vAngle;
      void main() {
        vec2 p = gl_PointCoord - 0.5;
        float ca = cos(vAngle);
        float sa = sin(vAngle);
        vec2 q = vec2(p.x * ca - p.y * sa, p.x * sa + p.y * ca);
        // Forma alargada de brizna de hierba / hoja fina
        float blade = smoothstep(0.46, 0.14, abs(q.x)) * smoothstep(0.14, 0.03, abs(q.y + q.x * q.x * 0.35));
        if (blade < 0.05) discard;
        gl_FragColor = vec4(vColor, blade * 0.85);
      }
    `,
  });
  const grassMesh = new THREE.Points(grassGeo, grassMat);
  grassMesh.frustumCulled = false;
  group.add(grassMesh);

  let vaporCursor = 0;
  let grassCursor = 0;
  let vaporAccum = 0;
  let grassAccum = 0;

  let current: ClimateSample = {
    zone: 'sabana',
    label: 'Gran Sabana',
    badge: '🌾 Sabana',
    humidity: 0.2,
    windMultiplier: 1.0,
    windX: 0.2,
    windZ: 0.1,
    windSpeed: 0.22,
  };

  const sample = (x: number, y: number, z: number, baseWindX: number, baseWindZ: number) =>
    evaluateClimateZone(x, y, z, baseWindX, baseWindZ);

  const update = (
    dt: number,
    t: number,
    playerPos: THREE.Vector3,
    baseWindX: number,
    baseWindZ: number,
    raining: boolean,
  ): ClimateSample => {
    current = evaluateClimateZone(playerPos.x, playerPos.y, playerPos.z, baseWindX, baseWindZ);

    // ----- A. Emisión y movimiento de vapor en selva húmeda -----
    const humIntensity = Math.max(0, (current.humidity - 0.35) / 0.65) + (raining ? 0.35 : 0);
    const vaporRate = humIntensity * (quality === 'alta' ? 28 : 14);
    vaporAccum += dt * vaporRate;
    while (vaporAccum >= 1) {
      vaporAccum -= 1;
      const i = vaporCursor;
      vaporCursor = (vaporCursor + 1) % MAX_VAPOR;
      const a = Math.random() * Math.PI * 2;
      const r = 2 + Math.random() * 26;
      const sx = playerPos.x + Math.cos(a) * r;
      const sz = playerPos.z + Math.sin(a) * r;
      const sy = Math.max(0.2, heightAt(sx, sz)) + 0.35 + Math.random() * 1.4;
      vPos[i * 3] = sx;
      vPos[i * 3 + 1] = sy;
      vPos[i * 3 + 2] = sz;
      vAge[i] = 0;
      vMaxAge[i] = 3.6 + Math.random() * 2.8;
      vDrift[i * 2] = (Math.random() - 0.5) * 0.45;
      vDrift[i * 2 + 1] = (Math.random() - 0.5) * 0.45;
      vSize[i] = 1.4 + Math.random() * 1.6;
      vAlpha[i] = 0;
    }

    for (let i = 0; i < MAX_VAPOR; i++) {
      if (vAge[i] >= vMaxAge[i]) continue;
      vAge[i] += dt;
      const u = vAge[i] / vMaxAge[i];
      if (u >= 1) {
        vPos[i * 3 + 1] = -9999;
        vAlpha[i] = 0;
        continue;
      }
      vPos[i * 3] += (vDrift[i * 2] + current.windX * 0.35 + Math.sin(t * 0.8 + i) * 0.25) * dt;
      vPos[i * 3 + 1] += (0.55 + humIntensity * 0.4) * dt;
      vPos[i * 3 + 2] += (vDrift[i * 2 + 1] + current.windZ * 0.35 + Math.cos(t * 0.7 + i) * 0.25) * dt;
      vSize[i] += dt * 0.45;
      // Curva de aparición y disipación suave del vapor
      vAlpha[i] = Math.sin(u * Math.PI) * Math.min(0.24, 0.1 + humIntensity * 0.15);
    }
    vaporGeo.attributes.position.needsUpdate = true;
    vaporGeo.attributes.aAlpha.needsUpdate = true;
    vaporGeo.attributes.aSize.needsUpdate = true;

    // ----- B. Partículas de hierba arrastradas por el viento de cada zona -----
    // Más densas y veloces en zonas altas de tepuyes y durante ráfagas
    const gustWave = 0.75 + 0.45 * Math.sin(t * 1.15) + 0.25 * Math.cos(t * 2.4);
    const wx = current.windX * gustWave * 3.6;
    const wz = current.windZ * gustWave * 3.6;
    const windMag = Math.hypot(wx, wz);

    const grassRate =
      (current.zone === 'tepuy_alto' ? 38 : current.zone === 'sabana' ? 16 : 7) *
      (quality === 'alta' ? 1 : 0.55) *
      Math.min(2.2, 0.65 + windMag * 0.25);

    grassAccum += dt * grassRate;
    while (grassAccum >= 1) {
      grassAccum -= 1;
      const i = grassCursor;
      grassCursor = (grassCursor + 1) % MAX_GRASS;
      const a = Math.random() * Math.PI * 2;
      const r = 1.5 + Math.random() * 24;
      // Se generan ligeramente a barlovento para cruzar frente a la vista de Ka
      const sx = playerPos.x + Math.cos(a) * r - wx * 0.8;
      const sz = playerPos.z + Math.sin(a) * r - wz * 0.8;
      const sy = Math.max(0.2, heightAt(sx, sz)) + 0.15 + Math.random() * (current.zone === 'tepuy_alto' ? 3.5 : 1.6);
      gPos[i * 3] = sx;
      gPos[i * 3 + 1] = sy;
      gPos[i * 3 + 2] = sz;
      gVel[i * 3] = wx * (0.75 + Math.random() * 0.5);
      gVel[i * 3 + 1] = 0.25 + Math.random() * (current.zone === 'tepuy_alto' ? 1.4 : 0.6);
      gVel[i * 3 + 2] = wz * (0.75 + Math.random() * 0.5);
      gLife[i] = 2.0 + Math.random() * 2.2;
      gSize[i] = 0.85 + Math.random() * 0.95;
      gAngle[i] = Math.random() * Math.PI * 2;

      // Paleta de briznas según bioma: verde oscuro/ocre en tepuy, dorado en sabana, verde hoja en selva
      if (current.zone === 'tepuy_alto') {
        gCol[i * 3] = 0.72 + Math.random() * 0.18;
        gCol[i * 3 + 1] = 0.68 + Math.random() * 0.14;
        gCol[i * 3 + 2] = 0.36 + Math.random() * 0.1;
      } else if (current.zone === 'selva') {
        gCol[i * 3] = 0.36 + Math.random() * 0.16;
        gCol[i * 3 + 1] = 0.68 + Math.random() * 0.18;
        gCol[i * 3 + 2] = 0.28 + Math.random() * 0.1;
      } else {
        gCol[i * 3] = 0.86 + Math.random() * 0.12;
        gCol[i * 3 + 1] = 0.74 + Math.random() * 0.14;
        gCol[i * 3 + 2] = 0.30 + Math.random() * 0.1;
      }
    }

    const highTurbulence = current.zone === 'tepuy_alto' ? 2.4 : 0.85;
    for (let i = 0; i < MAX_GRASS; i++) {
      if (gLife[i] <= 0) continue;
      gLife[i] -= dt;
      if (gLife[i] <= 0) {
        gPos[i * 3 + 1] = -9999;
        gSize[i] = 0;
        continue;
      }
      // Aceleración aerodinámica hacia la dirección del viento + turbulencia en remolino
      const eddyX = Math.sin(t * 3.1 + i * 1.7) * highTurbulence;
      const eddyY = Math.cos(t * 2.6 + i * 1.3) * (highTurbulence * 0.45) - 0.32;
      const eddyZ = Math.cos(t * 2.9 + i * 1.9) * highTurbulence;

      gVel[i * 3] += ((wx + eddyX) - gVel[i * 3]) * Math.min(1, dt * 2.6);
      gVel[i * 3 + 1] += (eddyY - gVel[i * 3 + 1]) * Math.min(1, dt * 1.8);
      gVel[i * 3 + 2] += ((wz + eddyZ) - gVel[i * 3 + 2]) * Math.min(1, dt * 2.6);

      gPos[i * 3] += gVel[i * 3] * dt;
      gPos[i * 3 + 1] += gVel[i * 3 + 1] * dt;
      gPos[i * 3 + 2] += gVel[i * 3 + 2] * dt;

      // Mantenerlas rozando por encima del suelo
      const groundY = heightAt(gPos[i * 3], gPos[i * 3 + 2]) + 0.15;
      if (gPos[i * 3 + 1] < groundY) {
        gPos[i * 3 + 1] = groundY;
        gVel[i * 3 + 1] = Math.abs(gVel[i * 3 + 1]) * 0.5 + 0.4;
      }
      gAngle[i] += dt * (2.5 + windMag * 0.9);
    }

    grassGeo.attributes.position.needsUpdate = true;
    grassGeo.attributes.color.needsUpdate = true;
    grassGeo.attributes.aAngle.needsUpdate = true;
    grassGeo.attributes.aSize.needsUpdate = true;

    return current;
  };

  const setAtmosphereTint = (color: THREE.Color) => {
    vaporMat.uniforms.uColor.value.copy(color);
  };

  return {
    group,
    get current() {
      return current;
    },
    setAtmosphereTint,
    sample,
    update,
  };
}
