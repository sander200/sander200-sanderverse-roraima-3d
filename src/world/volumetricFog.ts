import * as THREE from 'three';
import type { Mesa } from './layout';
import { makeHeightTexture } from './sky';

export interface VolumetricFogSystem {
  group: THREE.Group;
  update: (
    t: number,
    dt: number,
    cameraPos: THREE.Vector3,
    sunDir: THREE.Vector3,
    windX: number,
    windZ: number,
  ) => void;
  setAtmosphere: (
    fogColor: THREE.Color,
    sunColor: THREE.Color,
    densityScale: number,
    summitBoost: number,
    scatterG?: number,
    heightBias?: number,
    ambientLift?: number,
  ) => void;
}

/**
 * Sistema de Fog Volumétrico 3D para o motor WebGL/Three.js:
 * Simula a neblina orográfica constante que coroa o topo do Monte Roraima / Auyantepuy,
 * os cinturões de nuvens aderidos às falésias e a bruma úmida dos vales, com:
 *  - Raymarching 3D leve (adaptado ao perfil Desktop/Android) com ruído FBM animado pelo vento;
 *  - Espalhamento de Mie / Henyey-Greenstein (brilho dourado solar através da névoa);
 *  - Contato suave com o relevo usando o heightmap procedural (sem recortes duros);
 *  - Abertura natural ao redor do jogador quando imerso no platô do cume.
 */
export function buildVolumetricFog(
  mesas: Mesa[],
  heightAt: (x: number, z: number) => number,
  worldSize: number,
  quality: 'alta' | 'baja',
): VolumetricFogSystem {
  const group = new THREE.Group();
  group.name = 'volumetric-fog';

  const hTex = makeHeightTexture(heightAt, worldSize);
  const steps = quality === 'alta' ? 10 : 5;

  const sharedUniforms = {
    uTime: { value: 0 },
    uCamPos: { value: new THREE.Vector3() },
    uSunDir: { value: new THREE.Vector3(0.58, 0.46, 0.36).normalize() },
    uFogColor: { value: new THREE.Color(0xdce6ee) },
    uSunColor: { value: new THREE.Color(0xffe7c2) },
    uWind: { value: new THREE.Vector2(0.18, 0.1) },
    uDensity: { value: 1.0 },
    uSummitBoost: { value: 1.0 },
    uScatterG: { value: 0.52 },
    uHeightBias: { value: 0.0 },
    uAmbientLift: { value: 1.0 },
    uH: { value: hTex },
    uWorld: { value: worldSize },
  };

  const makeVolumeMaterial = (
    center: THREE.Vector3,
    radii: THREE.Vector3,
    baseDensity: number,
    noiseScale: number,
    isSummitCap: boolean,
  ) => {
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      depthTest: true,
      side: THREE.BackSide,
      fog: false,
      uniforms: {
        ...sharedUniforms,
        uCenter: { value: center.clone() },
        uRadii: { value: radii.clone() },
        uBaseDensity: { value: baseDensity },
        uNoiseScale: { value: noiseScale },
        uIsSummit: { value: isSummitCap ? 1.0 : 0.0 },
      },
      vertexShader: /* glsl */ `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform vec3 uCamPos;
        uniform vec3 uSunDir;
        uniform vec3 uFogColor;
        uniform vec3 uSunColor;
        uniform vec2 uWind;
        uniform float uDensity;
        uniform float uSummitBoost;
        uniform float uScatterG;
        uniform float uHeightBias;
        uniform float uAmbientLift;
        uniform sampler2D uH;
        uniform float uWorld;
        uniform vec3 uCenter;
        uniform vec3 uRadii;
        uniform float uBaseDensity;
        uniform float uNoiseScale;
        uniform float uIsSummit;

        varying vec3 vWorldPos;

        float hash31(vec3 p) {
          p = fract(p * 0.1031);
          p += dot(p, p.yzx + 33.33);
          return fract((p.x + p.y) * p.z);
        }

        float vnoise3(vec3 p) {
          vec3 i = floor(p);
          vec3 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          float n000 = hash31(i);
          float n100 = hash31(i + vec3(1.0, 0.0, 0.0));
          float n010 = hash31(i + vec3(0.0, 1.0, 0.0));
          float n110 = hash31(i + vec3(1.0, 1.0, 0.0));
          float n001 = hash31(i + vec3(0.0, 0.0, 1.0));
          float n101 = hash31(i + vec3(1.0, 0.0, 1.0));
          float n011 = hash31(i + vec3(0.0, 1.0, 1.0));
          float n111 = hash31(i + vec3(1.0, 1.0, 1.0));
          float nx00 = mix(n000, n100, f.x);
          float nx10 = mix(n010, n110, f.x);
          float nx01 = mix(n001, n101, f.x);
          float nx11 = mix(n011, n111, f.x);
          return mix(mix(nx00, nx10, f.y), mix(nx01, nx11, f.y), f.z);
        }

        float fbm3(vec3 p) {
          float v = 0.0;
          float a = 0.54;
          for (int i = 0; i < 3; i++) {
            v += a * vnoise3(p);
            p = p * 2.03 + vec3(7.1, 3.7, 5.3);
            a *= 0.48;
          }
          return v;
        }

        // Interseção raio-elipsoide em espaço local normalizado
        vec2 rayEllipsoid(vec3 ro, vec3 rd, vec3 center, vec3 rad) {
          vec3 oc = (ro - center) / rad;
          vec3 rdn = rd / rad;
          float a = dot(rdn, rdn);
          float b = dot(oc, rdn);
          float c = dot(oc, oc) - 1.0;
          float h = b * b - a * c;
          if (h < 0.0) return vec2(1.0, -1.0);
          h = sqrt(h);
          return vec2((-b - h) / a, (-b + h) / a);
        }

        // Fase de Henyey-Greenstein para espalhamento frontal da luz solar na neblina
        float hgPhase(float cosTheta, float g) {
          float g2 = g * g;
          return (1.0 - g2) / (4.0 * 3.14159265 * pow(max(0.05, 1.0 + g2 - 2.0 * g * cosTheta), 1.5));
        }

        float sampleDensity(vec3 p) {
          vec3 q = (p - uCenter) / uRadii;
          float r2 = dot(q, q);
          if (r2 >= 1.0) return 0.0;

          // Envelope suave do volume (mais denso no núcleo, dissipando nas bordas)
          float radialFade = pow(1.0 - r2, 1.35);
          // Perfil vertical orográfico: em neblina densa/chuva, uHeightBias expande o manto para baixo
          float hLow = -0.98 - uHeightBias * 0.28;
          float hHigh = 0.98 + uHeightBias * 0.15;
          float heightProfile = smoothstep(hLow, -0.22 - uHeightBias * 0.25, q.y) * (1.0 - smoothstep(0.18 + uHeightBias * 0.2, hHigh, q.y));

          vec3 advect = vec3(uWind.x * uTime * 3.4, uTime * 0.45, uWind.y * uTime * 3.4);
          float n = fbm3((p + advect) * uNoiseScale);
          float billows = smoothstep(max(0.14, 0.30 - uHeightBias * 0.18), 0.78, n);

          // Contato suave com o relevo do tepui / vale via heightmap
          vec2 hUv = clamp(p.xz / uWorld + 0.5, 0.002, 0.998);
          float groundH = texture2D(uH, hUv).r * 200.0 - 10.0;
          float aboveGround = smoothstep(-4.0 - uHeightBias * 4.0, 9.0 - uHeightBias * 3.5, p.y - groundH);

          // Quando o jogador está no cume, abre levemente nos 4..16 m imediatos para visibilidade jogável
          float distCam = length(p - uCamPos);
          float playerClear = mix(1.0, smoothstep(4.5, 18.0, distCam), uIsSummit);

          float boost = mix(1.0, uSummitBoost, uIsSummit);
          return radialFade * heightProfile * billows * aboveGround * playerClear * uBaseDensity * uDensity * boost;
        }

        void main() {
          vec3 rayVec = vWorldPos - uCamPos;
          float maxDist = length(rayVec);
          if (maxDist < 0.01) discard;
          vec3 rd = rayVec / maxDist;

          vec2 hit = rayEllipsoid(uCamPos, rd, uCenter, uRadii);
          float tStart = max(0.0, hit.x);
          float tEnd = min(maxDist, hit.y);
          if (tEnd <= tStart) discard;

          const int STEPS = ${steps};
          float marchLen = tEnd - tStart;
          float stepSize = marchLen / float(STEPS);

          // Dither sutil baseado na tela para eliminar bandas de raymarching
          float dither = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
          float t = tStart + stepSize * dither;

          vec3 sunDir = normalize(uSunDir);
          float cosTheta = dot(rd, sunDir);
          float forwardScatter = hgPhase(cosTheta, uScatterG) * (1.15 + uScatterG * 0.55);

          float transmittance = 1.0;
          vec3 accumLight = vec3(0.0);

          for (int i = 0; i < STEPS; i++) {
            vec3 pos = uCamPos + rd * t;
            float dens = sampleDensity(pos);
            if (dens > 0.001) {
              // Auto-sombreamento barato: 1 amostra em direção ao sol
              float sunDens = sampleDensity(pos + sunDir * 24.0);
              float lightAtten = exp(-sunDens * 2.1);

              // Gradiente vertical de cor sincronizado com a iluminação global do clima
              float hNorm = clamp((pos.y - (uCenter.y - uRadii.y)) / max(1.0, uRadii.y * 2.0), 0.0, 1.0);
              vec3 shadowCol = uFogColor * vec3(0.76, 0.82, 0.90) * uAmbientLift;
              vec3 litCol = mix(uFogColor * uAmbientLift, uSunColor, 0.30 + 0.24 * hNorm);
              vec3 sampleCol = mix(shadowCol, litCol, clamp(lightAtten * 0.72 + hNorm * 0.28, 0.0, 1.0));
              sampleCol += uSunColor * forwardScatter * lightAtten * 0.42;

              float stepAlpha = 1.0 - exp(-dens * stepSize * 0.018);
              accumLight += transmittance * sampleCol * stepAlpha;
              transmittance *= (1.0 - stepAlpha);
              if (transmittance < 0.04) break;
            }
            t += stepSize;
          }

          float alpha = clamp(1.0 - transmittance, 0.0, 0.86);
          if (alpha < 0.004) discard;
          gl_FragColor = vec4(accumLight / max(alpha, 0.001), alpha);
        }
      `,
    });
    return mat;
  };

  // Geometria de baixa contagem poligonal (esfera 16x12) usada como volume delimitador de raymarching
  const unitSphere = new THREE.SphereGeometry(1, 16, 12);
  const volumeMeshes: THREE.Mesh[] = [];

  // 1) Coroa de neblina volumétrica constante sobre o topo de cada tepui (especialmente Auyantepuy / Roraima)
  mesas.forEach((m, idx) => {
    const isMainTepuy = idx === 0;
    const capCenter = new THREE.Vector3(m.x, m.h + (isMainTepuy ? 12 : 8), m.z);
    const capRadii = new THREE.Vector3(
      m.rx * (isMainTepuy ? 1.24 : 1.18),
      isMainTepuy ? 44 : 30,
      m.rz * (isMainTepuy ? 1.24 : 1.18),
    );
    const capMat = makeVolumeMaterial(
      capCenter,
      capRadii,
      isMainTepuy ? 1.05 : 0.78,
      isMainTepuy ? 0.013 : 0.015,
      true,
    );
    const capMesh = new THREE.Mesh(unitSphere, capMat);
    capMesh.position.copy(capCenter);
    capMesh.scale.copy(capRadii);
    capMesh.renderOrder = 3;
    capMesh.frustumCulled = false;
    group.add(capMesh);
    volumeMeshes.push(capMesh);

    // 2) Cinturão orográfico a meia altura nas falésias do tepui principal e vizinhos
    if (isMainTepuy || quality === 'alta') {
      const beltCenter = new THREE.Vector3(m.x, m.h * 0.56, m.z);
      const beltRadii = new THREE.Vector3(m.rx * 1.38, m.h * 0.28, m.rz * 1.38);
      const beltMat = makeVolumeMaterial(
        beltCenter,
        beltRadii,
        isMainTepuy ? 0.52 : 0.36,
        0.011,
        false,
      );
      const beltMesh = new THREE.Mesh(unitSphere, beltMat);
      beltMesh.position.copy(beltCenter);
      beltMesh.scale.copy(beltRadii);
      beltMesh.renderOrder = 2;
      beltMesh.frustumCulled = false;
      group.add(beltMesh);
      volumeMeshes.push(beltMesh);
    }
  });

  // 3) Volume de neblina úmida no cânion do Churún e base do Salto Ángel
  const gorgeCenter = new THREE.Vector3(56, 22, -185);
  const gorgeRadii = new THREE.Vector3(145, 34, 155);
  const gorgeMat = makeVolumeMaterial(gorgeCenter, gorgeRadii, 0.44, 0.016, false);
  const gorgeMesh = new THREE.Mesh(unitSphere, gorgeMat);
  gorgeMesh.position.copy(gorgeCenter);
  gorgeMesh.scale.copy(gorgeRadii);
  gorgeMesh.renderOrder = 2;
  gorgeMesh.frustumCulled = false;
  group.add(gorgeMesh);
  volumeMeshes.push(gorgeMesh);

  let windDriftX = 0.18;
  let windDriftZ = 0.10;

  return {
    group,
    update(t, dt, cameraPos, sunDir, windX, windZ) {
      sharedUniforms.uTime.value = t;
      sharedUniforms.uCamPos.value.copy(cameraPos);
      sharedUniforms.uSunDir.value.copy(sunDir).normalize();
      const k = 1 - Math.exp(-2.0 * Math.min(dt, 0.1));
      windDriftX += (windX - windDriftX) * k;
      windDriftZ += (windZ - windDriftZ) * k;
      sharedUniforms.uWind.value.set(windDriftX, windDriftZ);
    },
    setAtmosphere(fogColor, sunColor, densityScale, summitBoost, scatterG = 0.52, heightBias = 0.0, ambientLift = 1.0) {
      sharedUniforms.uFogColor.value.copy(fogColor);
      sharedUniforms.uSunColor.value.copy(sunColor);
      sharedUniforms.uDensity.value = THREE.MathUtils.clamp(densityScale, 0.35, 2.6);
      sharedUniforms.uSummitBoost.value = THREE.MathUtils.clamp(summitBoost, 0.6, 2.8);
      sharedUniforms.uScatterG.value = THREE.MathUtils.clamp(scatterG, 0.15, 0.72);
      sharedUniforms.uHeightBias.value = THREE.MathUtils.clamp(heightBias, 0.0, 0.65);
      sharedUniforms.uAmbientLift.value = THREE.MathUtils.clamp(ambientLift, 0.65, 1.25);
    },
  };
}
