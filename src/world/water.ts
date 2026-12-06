import * as THREE from 'three';
import { WORLD_SIZE, WATER_Y } from './layout';

/**
 * Shader PBR de Água Tanínica Realista (Parque Nacional Canaima — Laguna de Canaima & Rios Carrao/Churún):
 * Estende MeshPhysicalMaterial (PBR completo com IOR 1.333, clearcoat, IBL/PMREM e especular GGX)
 * com fidelidade fotográfica de documentário 4K:
 *  - Cor natural de "chá preto" / âmbar-avermelhado rico em taninos vegetais das raízes dos tepuyes;
 *  - Absorção óptica de Beer-Lambert tanínica (absorve azul/verde rapidamente, transmite âmbar-cobre nas rasas);
 *  - Ondas Gerstner suaves + normais analíticas de 4 oitavas + cáusticas douradas sobre areia quartzo-rosada e jaspe;
 *  - Espuma natural branca-dourada / champanhe (típica de águas tanínicas) nas corredeiras e na base do Salto Ángel;
 *  - Reflexo espelhado fiel da selva e do céu (diurno dourado ou luar prateado à noite, sem bioluminescência artificial).
 */
export function buildWater(quality: 'alta' | 'baja' = 'alta') {
  const uniforms = {
    uTime: { value: 0 },
    uSunDir: { value: new THREE.Vector3(0.58, 0.46, 0.36).normalize() },
    uSunColor: { value: new THREE.Color(0xffdfa6) },
    uDeep: { value: new THREE.Color(0x130703) },
    uShallow: { value: new THREE.Color(0x843512) },
    uAmber: { value: new THREE.Color(0xbe5c20) },
    uH: { value: null as THREE.Texture | null },
    uWorld: { value: WORLD_SIZE },
    uSky: { value: new THREE.Color(0x8ec8c6) },
    uNight: { value: 0.0 },
    fogColor: { value: new THREE.Color() },
    fogNear: { value: 1 },
    fogFar: { value: 1000 },
  };

  const mat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.055,
    metalness: 0.02,
    ior: 1.333,
    reflectivity: 0.98,
    clearcoat: 1.0,
    clearcoatRoughness: 0.035,
    envMapIntensity: 2.0,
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
    shader.uniforms.uNight = uniforms.uNight;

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
          sin(wp0.x * 0.24 + uTime * 1.15) * 0.040 +
          cos(wp0.z * 0.20 - uTime * 0.95) * 0.036 +
          sin((wp0.x - wp0.z) * 0.46 + uTime * 1.75) * 0.020;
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
uniform float uNight;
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
  float e = 0.14;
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
        float wT = uTime * 0.66;
        vec3 wN = wWaveNormal(vWaterWorld.xz, wT);
        vec3 wV = normalize(cameraPosition - vWaterWorld);
        float wNdotV = max(dot(wN, wV), 0.001);

        // Profundidade real a partir do heightmap
        float rawGround = wTerrainH(vWaterWorld.xz);
        float rawDepth = max(0.0, ${WATER_Y.toFixed(2)} - rawGround);

        // Distorção refrativa física com dispersão cromática sutil
        float refractStrength = clamp(rawDepth * 0.54, 0.05, 1.85) * (1.0 + 0.48 * (1.0 - wNdotV));
        vec2 refractXZ = vWaterWorld.xz + wN.xz * refractStrength;
        float refractedGround = wTerrainH(refractXZ);
        float depth = max(0.0, ${WATER_Y.toFixed(2)} - mix(rawGround, refractedGround, 0.72));

        // Leito submerso natural de Canaima: areia de quartzo rosado + lajes de jaspe vermelho + seixos escuros
        float bedGrain = wNoise(refractXZ * 1.75) * 0.62 + wNoise(refractXZ * 5.2) * 0.38;
        vec3 bedSand = mix(vec3(0.54, 0.38, 0.27), vec3(0.80, 0.60, 0.44), bedGrain);
        float jasperZone = smoothstep(75.0, 120.0, vWaterWorld.z) * (1.0 - smoothstep(215.0, 260.0, vWaterWorld.z));
        vec3 bedCol = mix(bedSand, vec3(0.60, 0.19, 0.12) * (0.78 + 0.44 * bedGrain), jasperZone * 0.70);

        // Cáusticas dourado-âmbar filtradas pelos taninos naturais sobre o fundo raso
        vec2 cUv1 = refractXZ * 0.64 + vec2(wT * 0.62, -wT * 0.85);
        vec2 cUv2 = refractXZ * 0.96 - vec2(wT * 0.55, wT * 0.70);
        float cR = pow(wNoise(cUv1 + vec2(0.036, 0.0)) * wNoise(cUv2), 1.82);
        float cG = pow(wNoise(cUv1) * wNoise(cUv2), 1.82);
        float cB = pow(wNoise(cUv1 - vec2(0.036, 0.022)) * wNoise(cUv2), 1.82);
        float caustMask = exp(-depth * 0.68) * smoothstep(0.02, 0.22, depth) * (1.0 - uNight * 0.85);
        bedCol += vec3(cR * 1.24, cG * 0.82, cB * 0.38) * uSunColor * caustMask * 1.55;

        // Absorção óptica de Beer-Lambert para águas tanínicas ("chá preto" / âmbar-avermelhado de Canaima):
        // Absorve rapidamente azul e verde, transmitindo âmbar-cobre nas rasas e mogno-espresso nas profundezas
        vec3 extinction = vec3(0.40, 0.96, 1.62);
        vec3 transmittance = exp(-depth * extinction);
        vec3 volumeCol = mix(uDeep, uShallow, exp(-depth * 0.42));
        volumeCol = mix(volumeCol, uAmber, exp(-depth * 1.05) * (0.38 + jasperZone * 0.35));
        vec3 refractedCol = mix(volumeCol, bedCol * mix(vec3(0.98, 0.72, 0.46), uAmber * 1.25, jasperZone * 0.38), transmittance);

        // Espuma natural branca-dourada / champanhe (taninos agitados) nas margens, corredeiras e poza do Salto Ángel
        float foamN1 = wNoise(vWaterWorld.xz * 1.38 + vec2(wT * 0.95, -wT * 1.15));
        float foamN2 = wNoise(vWaterWorld.xz * 3.7 - vec2(wT * 1.3, wT * 0.85));
        float foamLace = foamN1 * 0.62 + foamN2 * 0.38;
        float shoreWave = 0.55 + 0.45 * sin(uTime * 2.4 - depth * 13.0 + vWaterWorld.x * 0.55);
        float shoreFoam = smoothstep(0.58, 0.03, depth) * smoothstep(0.28, 0.70, foamLace + shoreWave * 0.30);

        float plungeDist = length(vWaterWorld.xz - vec2(62.0, -206.0));
        float plungeFoam = (1.0 - smoothstep(6.0, 40.0, plungeDist)) * smoothstep(0.16, 0.62, foamLace);

        // Espuma rica das corredeiras na entrada do Carrao na Laguna de Canaima
        float rapidDist = length(vWaterWorld.xz - vec2(-4.0, 250.0));
        float rapidFoam = (1.0 - smoothstep(4.0, 25.0, rapidDist)) * smoothstep(0.26, 0.70, foamLace);

        float wFoam = clamp(max(shoreFoam * 0.84, max(plungeFoam * 0.98, rapidFoam * 0.82)), 0.0, 1.0);
        // Mistura realista de espuma creme-dourada (taninos) nos bordos e branco puro nas cristas agitadas
        vec3 tanninFoamCol = mix(vec3(0.92, 0.82, 0.62), vec3(0.99, 0.97, 0.92), smoothstep(0.32, 0.82, foamLace + plungeFoam * 0.25));
        tanninFoamCol *= mix(vec3(1.0), vec3(0.55, 0.62, 0.72), uNight);

        // Fresnel de Schlick (água IOR 1.333 -> F0 = 0.02; águas escuras tanínicas funcionam como espelho natural forte)
        float wFresnel = clamp(0.025 + 0.975 * pow(1.0 - wNdotV, 4.1), 0.03, 0.96);

        // Reflexo realista combinando silhueta natural da mata ciliar + céu diurno/luar prateado
        vec3 wReflDir = reflect(-wV, wN);
        float reflGrad = smoothstep(0.02, 0.48, wReflDir.y);
        float canopyBands = wNoise(vec2(atan(wReflDir.z, wReflDir.x) * 6.0, wReflDir.y * 8.0 + wT * 0.14));
        vec3 jungleReflDay = mix(vec3(0.05, 0.17, 0.07), vec3(0.14, 0.30, 0.12), canopyBands);
        vec3 jungleReflNight = mix(vec3(0.015, 0.022, 0.032), vec3(0.03, 0.045, 0.062), canopyBands);
        vec3 jungleRefl = mix(jungleReflDay, jungleReflNight, uNight);
        vec3 skyRefl = mix(uSky * vec3(1.08, 1.04, 0.98), uSky * vec3(0.72, 0.86, 1.02), reflGrad);
        vec3 envRefl = mix(jungleRefl, skyRefl, smoothstep(0.04, 0.34, wReflDir.y + canopyBands * 0.12));

        vec3 waterCol = mix(refractedCol, envRefl, wFresnel * 0.90 * (1.0 - wFoam));
        waterCol = mix(waterCol, tanninFoamCol, wFoam * 0.90);

        // Transparência física: águas tanínicas escurecem mais rápido que água cristalina
        float opticalAlpha = 1.0 - exp(-depth * 1.35);
        float wAlpha = clamp(mix(0.32, 0.98, opticalAlpha) + wFresnel * 0.34 + wFoam * 0.54, 0.28, 0.995);
        wAlpha *= smoothstep(0.0, 0.05, rawDepth + 0.04);

        diffuseColor = vec4(waterCol, wAlpha);`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        // Espelho escuro tanínico de alta nitidez (0.04..0.09) vs espuma fosca
        roughnessFactor = clamp(mix(0.045 + (1.0 - wNdotV) * 0.04, 0.68, wFoam), 0.04, 0.84);`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
        vec3 wNView = normalize((viewMatrix * vec4(wN, 0.0)).xyz);
        normal = normalize(mix(normal, wNView, 0.94 * (1.0 - wFoam * 0.65)));`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        // Cintilação realista solar (dourada) ou lunar (prateada) GGX nas cristas das ondas — zero emissão artificial
        vec3 sunHalf = normalize(normalize(uSunDir) + wV);
        float ndh = max(dot(wN, sunHalf), 0.0);
        float specScale = mix(1.0, 0.42, uNight);
        float sunSparkle = (pow(ndh, 420.0) * 3.0 + pow(ndh, 60.0) * 0.24) * specScale;
        float glint = smoothstep(0.92, 0.994, wNoise(vWaterWorld.xz * 4.5 + vec2(wT * 1.9, -wT * 1.5))) * 0.95 * specScale;
        vec3 sparkleTint = mix(uSunColor, vec3(0.76, 0.84, 0.96), uNight);
        totalEmissiveRadiance += sparkleTint * (sunSparkle + glint * (0.28 + wFresnel)) * (1.0 - wFoam * 0.72);`,
      );
  };
  mat.customProgramCacheKey = () => 'sv-pbr-water-canaima-tannin-v4';

  const segs = quality === 'alta' ? 116 : 64;
  const geo = new THREE.PlaneGeometry(WORLD_SIZE, WORLD_SIZE, segs, segs);
  geo.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = WATER_Y;
  mesh.renderOrder = 1;
  mesh.receiveShadow = true;
  mesh.name = 'agua';
  return { mesh, uniforms };
}
