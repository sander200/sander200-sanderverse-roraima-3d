import * as THREE from 'three';
import { WORLD_SIZE, WATER_Y } from './layout';

/**
 * Shader PBR de Água (Laguna de Canaima esmeralda-turquesa & Rios Carrao/Churún):
 * Estende MeshPhysicalMaterial (PBR completo com IOR 1.333, clearcoat, IBL/PMREM e especular GGX)
 * com:
 *  - Ondas Gerstner suaves no vértice + normais analíticas de 4 oitavas (incluindo micro-ondulações capilares);
 *  - Distorção refrativa por profundidade + cáusticas solares nítidas no leito arenoso/jaspe;
 *  - Absorção óptica de Beer-Lambert (esmeralda-turquesa cristalina na laguna, âmbar-jaspe nos rios rasos);
 *  - Reflexos Fresnel ricos combinando céu dourado, silhueta de selva esmeralda refletida e brilho solar GGX;
 *  - Espuma celular rendada nas margens, corredeiras e poza da cachoeira.
 */
export function buildWater(quality: 'alta' | 'baja' = 'alta') {
  const uniforms = {
    uTime: { value: 0 },
    uSunDir: { value: new THREE.Vector3(0.58, 0.46, 0.36).normalize() },
    uSunColor: { value: new THREE.Color(0xffdfa6) },
    uDeep: { value: new THREE.Color(0x052e31) },
    uShallow: { value: new THREE.Color(0x1ea689) },
    uAmber: { value: new THREE.Color(0x9a6434) },
    uH: { value: null as THREE.Texture | null },
    uWorld: { value: WORLD_SIZE },
    uSky: { value: new THREE.Color(0x8ec8c6) },
    fogColor: { value: new THREE.Color() },
    fogNear: { value: 1 },
    fogFar: { value: 1000 },
  };

  const mat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.08,
    metalness: 0.02,
    ior: 1.333,
    reflectivity: 0.96,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    envMapIntensity: 1.75,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniforms.uTime;
    shader.uniforms.uSunDir = uniforms.uSunDir;
    shader.uniforms.uSunColor = uniforms.uSunColor;
    shader.uniforms.uDeep = uniforms.uDeep;
    shader.uniforms.uShallow = uniforms.uShallow;
    shader.uniforms.uAmber = uniforms.uAmber;
    shader.uniforms.uH = uniforms.uH;
    shader.uniforms.uWorld = uniforms.uWorld;
    shader.uniforms.uSky = uniforms.uSky;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
uniform float uTime;
varying vec3 vWaterWorld;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vec4 wp0 = modelMatrix * vec4(transformed, 1.0);
        float gWave =
          sin(wp0.x * 0.24 + uTime * 1.2) * 0.042 +
          cos(wp0.z * 0.20 - uTime * 1.0) * 0.038 +
          sin((wp0.x - wp0.z) * 0.46 + uTime * 1.85) * 0.020;
        transformed.y += gWave;
        vWaterWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;`,
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
uniform float uTime;
uniform vec3 uSunDir;
uniform vec3 uSunColor;
uniform vec3 uDeep;
uniform vec3 uShallow;
uniform vec3 uAmber;
uniform sampler2D uH;
uniform float uWorld;
uniform vec3 uSky;
varying vec3 vWaterWorld;

float wHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
float wNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(wHash(i), wHash(i + vec2(1.0, 0.0)), f.x),
    mix(wHash(i + vec2(0.0, 1.0)), wHash(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}
float wHeight(vec2 xz, float t) {
  vec2 p = xz * 0.17;
  // 4 oitavas de ondulação: correnteza principal + ondas cruzadas + micro-ripples capilares de vento
  float h1 = wNoise(p + vec2(t * 0.34, -t * 0.96));
  float h2 = wNoise(p * 2.45 - vec2(t * 0.74, t * 0.56));
  float h3 = wNoise(p * 5.6 + vec2(-t * 1.25, -t * 1.45));
  float h4 = wNoise(p * 12.5 + vec2(t * 1.9, -t * 1.6));
  return h1 * 0.48 + h2 * 0.28 + h3 * 0.16 + h4 * 0.08;
}
vec3 wWaveNormal(vec2 xz, float t) {
  float e = 0.15;
  float hL = wHeight(xz - vec2(e, 0.0), t);
  float hR = wHeight(xz + vec2(e, 0.0), t);
  float hD = wHeight(xz - vec2(0.0, e), t);
  float hU = wHeight(xz + vec2(0.0, e), t);
  return normalize(vec3((hL - hR) * 2.25, 1.0, (hD - hU) * 2.25));
}
float wTerrainH(vec2 xz) {
  vec2 uv = clamp(xz / uWorld + 0.5, 0.002, 0.998);
  return texture2D(uH, uv).r * 200.0 - 10.0;
}`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float wT = uTime * 0.68;
        vec3 wN = wWaveNormal(vWaterWorld.xz, wT);
        vec3 wV = normalize(cameraPosition - vWaterWorld);
        float wNdotV = max(dot(wN, wV), 0.001);

        // Profundidade real a partir do heightmap
        float rawGround = wTerrainH(vWaterWorld.xz);
        float rawDepth = max(0.0, ${WATER_Y.toFixed(2)} - rawGround);

        // Distorção refrativa física
        float refractStrength = clamp(rawDepth * 0.54, 0.05, 1.85) * (1.0 + 0.5 * (1.0 - wNdotV));
        vec2 refractXZ = vWaterWorld.xz + wN.xz * refractStrength;
        float refractedGround = wTerrainH(refractXZ);
        float depth = max(0.0, ${WATER_Y.toFixed(2)} - mix(rawGround, refractedGround, 0.70));

        // Leito submerso (areia clara/seixos de Canaima + pedras com musgo + veios de jaspe vermelho no Carrao)
        float bedGrain = wNoise(refractXZ * 1.75) * 0.62 + wNoise(refractXZ * 5.2) * 0.38;
        vec3 bedSand = mix(vec3(0.46, 0.37, 0.25), vec3(0.74, 0.58, 0.40), bedGrain);
        float jasperZone = smoothstep(75.0, 120.0, vWaterWorld.z) * (1.0 - smoothstep(215.0, 260.0, vWaterWorld.z));
        vec3 bedCol = mix(bedSand, vec3(0.58, 0.18, 0.12) * (0.78 + 0.44 * bedGrain), jasperZone * 0.66);

        // Cáusticas nítidas dançando sobre o fundo cristalino (Ref. Foto 1)
        vec2 cUv1 = refractXZ * 0.62 + vec2(wT * 0.65, -wT * 0.88);
        vec2 cUv2 = refractXZ * 0.94 - vec2(wT * 0.58, wT * 0.72);
        float cR = pow(wNoise(cUv1 + vec2(0.035, 0.0)) * wNoise(cUv2), 1.85);
        float cG = pow(wNoise(cUv1) * wNoise(cUv2), 1.85);
        float cB = pow(wNoise(cUv1 - vec2(0.035, 0.02)) * wNoise(cUv2), 1.85);
        float caustMask = exp(-depth * 0.42) * smoothstep(0.03, 0.30, depth);
        bedCol += vec3(cR * 0.96, cG * 1.12, cB * 0.94) * uSunColor * caustMask * 1.65;

        // Absorção óptica de Beer-Lambert: verde-esmeralda/turquesa cristalina na laguna & poza, toque âmbar no rio
        vec3 extinction = vec3(0.76, 0.38, 0.46);
        vec3 transmittance = exp(-depth * extinction);
        vec3 volumeCol = mix(uDeep, uShallow, exp(-depth * 0.26));
        volumeCol = mix(volumeCol, uAmber, jasperZone * 0.45 * exp(-depth * 0.35));
        vec3 refractedCol = mix(volumeCol, bedCol * mix(vec3(0.86, 1.0, 0.94), uAmber * 1.2, jasperZone * 0.45), transmittance);

        // Espuma celular rendada nas margens, corredeiras da boca do rio e poza da cachoeira
        float foamN1 = wNoise(vWaterWorld.xz * 1.35 + vec2(wT * 0.95, -wT * 1.15));
        float foamN2 = wNoise(vWaterWorld.xz * 3.6 - vec2(wT * 1.3, wT * 0.85));
        float foamLace = foamN1 * 0.62 + foamN2 * 0.38;
        float shoreWave = 0.55 + 0.45 * sin(uTime * 2.5 - depth * 13.0 + vWaterWorld.x * 0.55);
        float shoreFoam = smoothstep(0.52, 0.03, depth) * smoothstep(0.32, 0.72, foamLace + shoreWave * 0.30);

        float plungeDist = length(vWaterWorld.xz - vec2(62.0, -206.0));
        float plungeFoam = (1.0 - smoothstep(6.0, 34.0, plungeDist)) * smoothstep(0.20, 0.64, foamLace);

        // Espuma das corredeiras na entrada do Carrao na Laguna de Canaima
        float rapidDist = length(vWaterWorld.xz - vec2(-4.0, 250.0));
        float rapidFoam = (1.0 - smoothstep(4.0, 22.0, rapidDist)) * smoothstep(0.34, 0.74, foamLace);

        float wFoam = clamp(max(shoreFoam * 0.82, max(plungeFoam * 0.95, rapidFoam * 0.72)), 0.0, 1.0);

        // Fresnel de Schlick (água IOR 1.333 -> F0 = 0.02)
        float wFresnel = clamp(0.02 + 0.98 * pow(1.0 - wNdotV, 4.4), 0.03, 0.94);

        // Reflexo rico combinando silhueta de selva/falésias nas bordas + céu dourado-turquesa no espelho d'água (Ref. Foto 1)
        vec3 wReflDir = reflect(-wV, wN);
        float reflGrad = smoothstep(0.02, 0.48, wReflDir.y);
        float canopyBands = wNoise(vec2(atan(wReflDir.z, wReflDir.x) * 6.0, wReflDir.y * 8.0 + wT * 0.15));
        vec3 jungleRefl = mix(vec3(0.06, 0.24, 0.16), vec3(0.16, 0.42, 0.28), canopyBands);
        vec3 skyRefl = mix(uSky * vec3(1.10, 1.08, 1.02), uSky * vec3(0.68, 0.86, 1.04), reflGrad);
        vec3 envRefl = mix(jungleRefl, skyRefl, smoothstep(0.04, 0.32, wReflDir.y + canopyBands * 0.12));

        vec3 waterCol = mix(refractedCol, envRefl, wFresnel * 0.84 * (1.0 - wFoam));
        waterCol = mix(waterCol, vec3(0.95, 0.99, 1.0), wFoam * 0.88);

        // Transparência física baseada em Beer-Lambert + Fresnel + espuma
        float opticalAlpha = 1.0 - exp(-depth * 0.92);
        float wAlpha = clamp(mix(0.24, 0.96, opticalAlpha) + wFresnel * 0.36 + wFoam * 0.52, 0.22, 0.99);
        wAlpha *= smoothstep(0.0, 0.06, rawDepth + 0.04);

        diffuseColor = vec4(waterCol, wAlpha);`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        // Superfície espelhada de alta nitidez (0.05..0.11) vs espuma fosca
        roughnessFactor = clamp(mix(0.06 + (1.0 - wNdotV) * 0.05, 0.66, wFoam), 0.04, 0.82);`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
        vec3 wNView = normalize((viewMatrix * vec4(wN, 0.0)).xyz);
        normal = normalize(mix(normal, wNView, 0.92 * (1.0 - wFoam * 0.65)));`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        // Cintilação solar GGX nítida na água + reflexos cintilantes das ondas
        vec3 sunHalf = normalize(normalize(uSunDir) + wV);
        float ndh = max(dot(wN, sunHalf), 0.0);
        float sunSparkle = pow(ndh, 380.0) * 3.0 + pow(ndh, 54.0) * 0.28;
        float glint = smoothstep(0.92, 0.992, wNoise(vWaterWorld.xz * 4.4 + vec2(wT * 2.0, -wT * 1.6))) * 1.15;
        totalEmissiveRadiance += uSunColor * (sunSparkle + glint * (0.30 + wFresnel)) * (1.0 - wFoam * 0.7);`,
      );
  };
  mat.customProgramCacheKey = () => 'sv-pbr-water-emerald-v2';

  const segs = quality === 'alta' ? 112 : 60;
  const geo = new THREE.PlaneGeometry(WORLD_SIZE, WORLD_SIZE, segs, segs);
  geo.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = WATER_Y;
  mesh.renderOrder = 1;
  mesh.receiveShadow = true;
  mesh.name = 'agua';
  return { mesh, uniforms };
}
