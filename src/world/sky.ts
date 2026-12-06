import * as THREE from 'three';
import { getWispyCloudTexture } from './proceduralTextures';

export function buildSky(sunDir: THREE.Vector3) {
  const uniforms = {
    uTime: { value: 0 },
    uSun: { value: sunDir.clone() },
    uMoon: { value: sunDir.clone().negate() },
    uTop: { value: new THREE.Color(0x2864b8) },
    uHorizon: { value: new THREE.Color(0xe6dccb) },
    uHorizonGlow: { value: new THREE.Color(0xffc98b) },
    uSunColor: { value: new THREE.Color(0xffe1a8) },
    uGlowStrength: { value: 0.52 },
    uNight: { value: 0.0 },
    uCrimsonBand: { value: 0.0 },
    uRain: { value: 0 },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    depthWrite: false,
    vertexShader: /* glsl */`
      varying vec3 vDir;
      void main(){ vDir = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
    fragmentShader: /* glsl */`
      uniform float uTime;
      uniform vec3 uSun;
      uniform vec3 uMoon;
      uniform vec3 uTop;
      uniform vec3 uHorizon;
      uniform vec3 uHorizonGlow;
      uniform vec3 uSunColor;
      uniform float uGlowStrength;
      uniform float uNight;
      uniform float uCrimsonBand;
      uniform float uRain;
      varying vec3 vDir;

      float hash21(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }
      float hash31(vec3 p) {
        return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453123);
      }
      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
          mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }
      float fbmCloud(vec2 p) {
        float v = 0.0;
        float a = 0.52;
        mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
        for (int i = 0; i < 5; i++) {
          v += a * vnoise(p);
          p = rot * p * 2.02 + vec2(3.1, 1.7);
          a *= 0.48;
        }
        return v;
      }

      void main(){
        vec3 d = normalize(vDir);
        vec3 sun = normalize(uSun);
        vec3 moon = normalize(uMoon);
        float y = max(d.y, 0.0);

        // Gradiente físico de Rayleigh + banda cálida / rojiza en el horizonte típica de los tepuyes
        vec3 col = mix(uHorizon, uTop, pow(y, 0.50));
        vec3 dHor = normalize(vec3(d.x, 0.0, d.z) + vec3(1e-5, 0.0, 0.0));
        vec3 sHor = normalize(vec3(sun.x, 0.0, sun.z) + vec3(1e-5, 0.0, 0.0));
        float sunAzGlow = pow(max(dot(dHor, sHor), 0.0), 2.2);
        col = mix(col, uHorizonGlow, (1.0 - smoothstep(0.0, 0.34, y)) * uGlowStrength * (0.56 + 0.44 * sunAzGlow));

        // Banda rojiza-carmesí intensa al amanecer y atardecer sobre la Gran Sabana
        if (uCrimsonBand > 0.005) {
          float lowBelt = exp(-y * 9.5);
          float midBelt = exp(-pow((y - 0.14) * 5.2, 2.0));
          vec3 crimson = vec3(0.95, 0.24, 0.16);
          vec3 magenta = vec3(0.68, 0.22, 0.42);
          col += crimson * lowBelt * (0.45 + 0.65 * sunAzGlow) * uCrimsonBand * (1.0 - uRain * 0.6);
          col = mix(col, magenta, midBelt * 0.34 * uCrimsonBand * (1.0 - uRain * 0.5));
        }

        // Disco solar intenso + dispersión de Mie (se apaga limpiamente bajo el horizonte)
        float sunVis = smoothstep(-0.08, 0.06, sun.y);
        float s = max(dot(d, sun), 0.0);
        col += uSunColor * pow(s, 620.0) * 3.6 * sunVis;
        col += uHorizonGlow * pow(s, 5.5) * (0.34 + uGlowStrength * 0.48) * smoothstep(-0.16, 0.08, sun.y);

        // Cielo nocturno: estrellas titilantes, Vía Láctea tenue y disco lunar plateado
        if (uNight > 0.01 && d.y > 0.0) {
          float clearSky = (1.0 - uRain * 0.85) * smoothstep(0.02, 0.26, d.y) * uNight;
          // Estrellas en celda esférica 3D
          vec3 starCell = floor(d * 210.0);
          float rnd = hash31(starCell);
          if (rnd > 0.992) {
            vec3 cellCenter = normalize(starCell + 0.5);
            float distStar = length(d - cellCenter) * 210.0;
            float star = smoothstep(0.32, 0.04, distStar);
            float twinkle = 0.68 + 0.32 * sin(uTime * (2.2 + rnd * 4.5) + rnd * 62.0);
            vec3 starCol = mix(vec3(0.82, 0.90, 1.0), vec3(1.0, 0.92, 0.78), fract(rnd * 37.0));
            col += starCol * star * twinkle * clearSky * 1.45;
          }
          // Arco suave de la Vía Láctea cruzando los tepuyes
          float mwBand = exp(-pow(dot(d, normalize(vec3(0.42, 0.36, -0.83))) * 4.2, 2.0));
          float mwNoise = fbmCloud(d.xz / (d.y + 0.45) * 2.2);
          col += vec3(0.16, 0.21, 0.34) * mwBand * smoothstep(0.32, 0.82, mwNoise) * clearSky * 0.48;

          // Luna plateada y halo lunar atmosférico
          float moonVis = smoothstep(-0.04, 0.08, moon.y) * uNight;
          float mDot = max(dot(d, moon), 0.0);
          col += vec3(0.92, 0.95, 1.0) * pow(mDot, 950.0) * 2.8 * moonVis * (1.0 - uRain * 0.75);
          col += vec3(0.35, 0.48, 0.74) * pow(mDot, 14.0) * 0.36 * moonVis * (1.0 - uRain * 0.55);
        }

        // Nubes estratocúmulos realistas en dos camadas (iluminadas por sol rojizo/dorado o luz lunar)
        if (d.y > 0.015) {
          vec2 uv = d.xz / (d.y + 0.22) * 1.10 + vec2(uTime * 0.0038, uTime * 0.0018);
          float baseN = fbmCloud(uv);
          float detailN = fbmCloud(uv * 2.45 - vec2(uTime * 0.006, 0.0));
          float cirrusN = fbmCloud(uv * vec2(0.75, 2.2) + vec2(5.2, uTime * 0.002));
          float density = smoothstep(0.44 - uRain * 0.14, 0.78 - uRain * 0.08, baseN * 0.68 + detailN * 0.22 + cirrusN * 0.10);
          float horizonFade = smoothstep(0.015, 0.16, d.y) * (1.0 - smoothstep(0.84, 1.0, d.y) * 0.35);
          density *= horizonFade;

          vec3 keyDir = mix(sun, moon, uNight);
          vec2 sunOff = keyDir.xz / max(keyDir.y + 0.28, 0.24) * 0.16;
          float litSample = fbmCloud(uv + sunOff);
          float lightK = clamp((baseN - litSample) * 3.1 + 0.56, 0.0, 1.0);
          vec3 dayBright = mix(vec3(1.0, 0.98, 0.94), uSunColor * 1.12, 0.38 + uGlowStrength * 0.35);
          vec3 nightBright = vec3(0.22, 0.28, 0.42);
          vec3 cloudBright = mix(dayBright, nightBright, uNight);
          vec3 dayShadow = mix(uTop * 0.52 + vec3(0.24, 0.27, 0.38), uHorizon * 0.76, 0.42);
          vec3 nightShadow = vec3(0.04, 0.06, 0.12);
          vec3 cloudShadow = mix(dayShadow, nightShadow, uNight);
          vec3 cloudCol = mix(cloudShadow, cloudBright, smoothstep(0.16, 0.88, lightK));
          // Silver/crimson lining en las nubes cercanas al sol o a la luna
          cloudCol += uSunColor * pow(s, 9.0) * (1.0 - density * 0.42) * (0.85 + uCrimsonBand * 0.65) * sunVis;
          cloudCol += vec3(0.32, 0.42, 0.62) * pow(max(dot(d, moon), 0.0), 12.0) * 0.45 * uNight;
          cloudCol = mix(cloudCol, mix(vec3(0.45, 0.50, 0.58), vec3(0.09, 0.11, 0.16), uNight), uRain * 0.65);

          col = mix(col, cloudCol, density * (0.88 + uRain * 0.10));
        }

        col = mix(col, mix(uHorizon, mix(vec3(0.44, 0.49, 0.56), vec3(0.07, 0.09, 0.14), uNight), 0.65), uRain * 0.68);
        if (d.y < 0.0) col = mix(uHorizon, uHorizon * 0.42, min(-d.y * 4.0, 1.0));
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1800, 32, 16), mat);
  mesh.name = 'cielo';
  return { mesh, uniforms };
}

export const SOFT = { tex: null as THREE.Texture | null };
export function soft(): THREE.Texture {
  return (SOFT.tex ??= getWispyCloudTexture());
}

/** Nuvens fibrosas baixas que abraçam exatamente a borda superior do Monte Roraima / tepuyes (Ref. Foto 2). */
export function buildClouds(anchors: { x: number; z: number; y: number; r: number }[], seed = 3) {
  const group = new THREE.Group();
  let s = seed;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const tex = soft();
  anchors.forEach((a, idx) => {
    const isMain = idx === 0;
    const n = isMain ? 22 : 9 + Math.floor(rnd() * 4);
    for (let i = 0; i < n; i++) {
      const m = new THREE.SpriteMaterial({
        map: tex,
        color: 0xfbf8f4,
        transparent: true,
        opacity: isMain ? 0.58 + rnd() * 0.30 : 0.48 + rnd() * 0.28,
        depthWrite: false,
        fog: true,
      });
      const sp = new THREE.Sprite(m);
      const ang = isMain
        ? (i / n) * Math.PI * 2 + (rnd() - 0.5) * 0.25
        : rnd() * Math.PI * 2;
      // Abraça mais de perto a cornisa superior do platô principal (como as nuvens reais no Roraima)
      const rr = a.r * (isMain ? 0.68 + rnd() * 0.36 : 0.45 + rnd() * 0.72);
      sp.position.set(
        a.x + Math.cos(ang) * rr,
        a.y + (isMain ? 2 + rnd() * 18 : rnd() * 24),
        a.z + Math.sin(ang) * rr * (isMain ? 0.72 : 0.92),
      );
      const sc = isMain ? 54 + rnd() * 72 : 55 + rnd() * 78;
      sp.scale.set(sc * 2.35, sc * 0.56, 1);
      sp.userData.drift = (rnd() - 0.5) * 2.2;
      group.add(sp);
    }
  });
  return group;
}

/** Neblina fibrosa que abraza las paredes de los tepuyes a media altura (se anima con update). */
export function buildWallMist(mesas: { x: number; z: number; rx: number; rz: number; h: number; rot: number }[], perMesa = 18) {
  const group = new THREE.Group();
  let s = 11;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const tex = soft();
  for (const m of mesas) {
    for (let i = 0; i < perMesa; i++) {
      const a = (i / perMesa) * Math.PI * 2 + rnd() * 0.2;
      const ca = Math.cos(a), sa = Math.sin(a);
      const k = Math.pow(Math.pow(Math.abs(ca), 4) + Math.pow(Math.abs(sa), 4), -0.25) * 1.08;
      const lx = ca * m.rx * k, lz = sa * m.rz * k;
      const c = Math.cos(-m.rot), sn = Math.sin(-m.rot);
      const x = m.x + lx * c - lz * sn, z = m.z + lx * sn + lz * c;
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({
        map: tex,
        color: 0xeae8f4,
        transparent: true,
        opacity: 0.32,
        depthWrite: false,
        fog: true,
      }));
      sp.position.set(x, m.h * (0.28 + rnd() * 0.42), z);
      const sc = 72 + rnd() * 64;
      sp.scale.set(sc * 2.4, sc * 0.44, 1);
      sp.userData = { base: sp.position.clone(), ph: rnd() * 6.28, op: 0.20 + rnd() * 0.22 };
      group.add(sp);
    }
  }
  let curDensity = 1.0;
  const curTint = new THREE.Color(0xeae8f4);
  const setAtmosphere = (color: THREE.Color, densityScale: number) => {
    curTint.copy(color);
    curDensity = densityScale;
  };
  const update = (t: number) => {
    for (const o of group.children) {
      const u = o.userData as { base: THREE.Vector3; ph: number; op: number };
      o.position.x = u.base.x + Math.sin(t * 0.05 + u.ph) * 8;
      o.position.y = u.base.y + Math.sin(t * 0.08 + u.ph) * 3;
      const sm = (o as THREE.Sprite).material as THREE.SpriteMaterial;
      sm.opacity = Math.min(0.75, u.op * curDensity * (0.7 + 0.3 * Math.sin(t * 0.1 + u.ph)));
      sm.color.copy(curTint);
    }
  };
  return { group, update, setAtmosphere };
}

export function animateClouds(group: THREE.Group, t: number, dt: number, tintColor?: THREE.Color) {
  for (const o of group.children) {
    o.position.x += (o.userData.drift ?? 0) * dt * 0.8 + Math.sin(t * 0.02 + o.id) * 0.01;
    if (tintColor) ((o as THREE.Sprite).material as THREE.SpriteMaterial).color.copy(tintColor);
  }
}

/**
 * Feixes volumétricos crepusculares (God Rays estilo Avatar/Pandora) filtrando entre as copas
 * densas da selva amazônica, fendas dos tepuyes e a névoa úmida do Salto Ángel.
 * Alinham-se dinamicamente com a direção solar/lunar e intensificam-se no amanhecer e entardecer.
 */
export function buildGodRays(
  anchors: { x: number; y: number; z: number; scale: number; spread?: number; kind?: 'canopy' | 'crevice' | 'waterfall' }[],
  quality: 'alta' | 'baja',
) {
  const group = new THREE.Group();
  group.name = 'god-rays';
  const uniforms = {
    uTime: { value: 0 },
    uColor: { value: new THREE.Color(0xffe1a6) },
    uIntensity: { value: 1.0 },
    uNight: { value: 0.0 },
  };

  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    fog: false,
    uniforms,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalV;
      varying vec3 vViewDir;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vec4 mvPos = viewMatrix * wp;
        vNormalV = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uColor;
      uniform float uIntensity;
      uniform float uNight;
      varying vec2 vUv;
      varying vec3 vNormalV;
      varying vec3 vViewDir;
      varying vec3 vWorldPos;

      float grHash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }
      float grNoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(grHash(i), grHash(i + vec2(1.0, 0.0)), f.x),
          mix(grHash(i + vec2(0.0, 1.0)), grHash(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }

      void main() {
        // Suaviza bordas laterais por ângulo de visão + desvanecimento suave no topo e base
        float edge = pow(abs(dot(normalize(vNormalV), normalize(vViewDir))), 1.45);
        float vertical = smoothstep(0.0, 0.30, vUv.y) * smoothstep(1.0, 0.38, vUv.y);
        // Raios volumétricos orgânicos filtrados por copas de árvores e fendas rochosas
        float streak1 = 0.50 + 0.50 * sin(vUv.x * 25.1327 + uTime * 0.22);
        float streak2 = 0.58 + 0.42 * sin(vUv.x * 43.9822 - uTime * 0.16 + vUv.y * 3.1);
        float dustMot = 0.72 + 0.28 * grNoise(vec2(vUv.x * 10.0 + uTime * 0.09, vUv.y * 6.0 - uTime * 0.12));
        float shimmer = streak1 * streak2 * dustMot;
        // Fade de proximidade da câmera para nunca estourar na tela ao atravessar um raio
        float camDist = length(cameraPosition - vWorldPos);
        float nearFade = smoothstep(4.0, 18.0, camDist);
        float farFade = 1.0 - smoothstep(260.0, 560.0, camDist);
        // Luar prateado realista atravessando as copas à noite (sem ciano artificial)
        vec3 col = mix(uColor, vec3(0.76, 0.84, 0.96), uNight * 0.85);
        float alpha = edge * vertical * shimmer * nearFade * farFade * 0.105 * uIntensity;
        if (alpha < 0.002) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });

  const coneGeo = new THREE.CylinderGeometry(0.14, 1.0, 1.0, 14, 1, true);
  coneGeo.translate(0, -0.5, 0);

  const shafts: { mesh: THREE.Mesh; baseYaw: number; spreadTilt: number; phase: number; weight: number }[] = [];
  const _up = new THREE.Vector3(0, 1, 0);
  const _beamDir = new THREE.Vector3();
  const _quat = new THREE.Quaternion();
  const _slight = new THREE.Quaternion();
  const _axis = new THREE.Vector3();

  for (const a of anchors) {
    const spread = a.spread ?? 12;
    const countPerAnchor =
      a.kind === 'waterfall' ? (quality === 'alta' ? 5 : 3) :
      a.kind === 'crevice' ? (quality === 'alta' ? 4 : 2) :
      (quality === 'alta' ? 3 : 2);
    for (let i = 0; i < countPerAnchor; i++) {
      const m = new THREE.Mesh(coneGeo, mat);
      const frac = countPerAnchor > 1 ? i / (countPerAnchor - 1) - 0.5 : 0;
      m.position.set(
        a.x + frac * spread,
        a.y,
        a.z + Math.sin(i * 2.3 + a.x * 0.25) * spread * 0.4,
      );
      const rScale = a.scale * (0.76 + (i % 3) * 0.18);
      const widthMul = a.kind === 'crevice' ? 0.26 : a.kind === 'waterfall' ? 0.36 : 0.28;
      m.scale.set(rScale * widthMul, rScale, rScale * widthMul);
      m.renderOrder = 3;
      group.add(m);
      shafts.push({
        mesh: m,
        baseYaw: i * 0.72 + a.x * 0.05,
        spreadTilt: frac * 0.14,
        phase: i * 1.7 + a.x * 0.1,
        weight: a.kind === 'crevice' ? 1.15 : 1.0,
      });
    }
  }

  const update = (
    t: number,
    sunDir: THREE.Vector3,
    sunColor: THREE.Color,
    rainIntensity: number,
    nightFactor = 0,
    crimsonBand = 0,
  ) => {
    uniforms.uTime.value = t;
    uniforms.uColor.value.copy(sunColor);
    uniforms.uNight.value = nightFactor;

    // Raios solares de documentário atravessando a neblina matinal e o entardecer nos vales
    const sunElev = THREE.MathUtils.clamp(sunDir.y, 0.05, 0.95);
    const crepuscularPeak = Math.exp(-Math.pow((sunElev - 0.22) / 0.24, 2.0)) * 0.88 + crimsonBand * 0.46;
    const baseDay = (0.36 + crepuscularPeak) * (1 - THREE.MathUtils.smoothstep(nightFactor, 0.15, 0.72));
    // Luar prateado sutil atravessando as copas em noites limpas
    const moonBeam = THREE.MathUtils.smoothstep(nightFactor, 0.48, 0.95) * 0.24;
    uniforms.uIntensity.value = Math.max(0.0, (baseDay + moonBeam) * (1 - rainIntensity * 0.72));
    group.visible = uniforms.uIntensity.value > 0.015;
    if (!group.visible) return;

    // Alinhar os feixes à direção real do sol/lua (eixo +Y do cilindro aponta para a fonte de luz)
    _beamDir.copy(sunDir).normalize();
    _beamDir.y = Math.max(0.24, _beamDir.y);
    _beamDir.normalize();
    _quat.setFromUnitVectors(_up, _beamDir);

    for (let i = 0; i < shafts.length; i++) {
      const s = shafts[i];
      const sway = Math.sin(t * 0.22 + s.phase) * 0.035 + s.spreadTilt;
      _axis.set(Math.cos(s.baseYaw), 0, Math.sin(s.baseYaw)).normalize();
      _slight.setFromAxisAngle(_axis, sway);
      s.mesh.quaternion.copy(_quat).multiply(_slight);
    }
  };

  return { group, update };
}

/** Neblina baja "volumétrica": varias capas horizontales con ruido animado que dan paralaje
 *  y profundidad al caminar entre ellas (barato en móvil comparado con raymarching). */
let cachedH: THREE.DataTexture | null = null;
/** mapa de alturas en textura (niebla suave y orillas del agua) */
export function makeHeightTexture(heightAt: (x: number, z: number) => number, worldSize: number) {
  if (cachedH) return cachedH;
  const N = 256, data = new Uint8Array(N * N * 4);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const h = heightAt((i / (N - 1) - 0.5) * worldSize, (j / (N - 1) - 0.5) * worldSize);
    const v = Math.max(0, Math.min(255, Math.round((h + 10) / 200 * 255)));
    data.set([v, v, v, 255], (j * N + i) * 4);
  }
  const t = new THREE.DataTexture(data, N, N); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
  cachedH = t; return t;
}

export function buildGroundFog(scene: THREE.Scene, layers: number, color: THREE.Color, heightAt: (x: number, z: number) => number, worldSize: number) {
  const mats: THREE.ShaderMaterial[] = [];
  const hTex = makeHeightTexture(heightAt, worldSize);
  const geo = new THREE.PlaneGeometry(900, 900, 1, 1); geo.rotateX(-Math.PI / 2);
  const heights = [2.5, 6, 11, 18].slice(0, layers);
  heights.forEach((h, i) => {
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, fog: false,
      uniforms: { uTime: { value: 0 }, uColor: { value: color }, uCam: { value: new THREE.Vector3() }, uSeed: { value: i * 17.3 }, uAlpha: { value: 0.52 - i * 0.09 }, uH: { value: hTex }, uWorld: { value: worldSize }, uY: { value: h } },
      vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `uniform float uTime,uSeed,uAlpha,uWorld,uY; uniform sampler2D uH; uniform vec3 uColor,uCam; varying vec3 vW;
        float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
        float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
        float fbm(vec2 p){float v=0.,a=.5;for(int k=0;k<4;k++){v+=a*n(p);p*=2.03;a*=.5;}return v;}
        void main(){
          vec2 p = vW.xz*0.012 + vec2(uTime*0.012, uTime*0.006) + uSeed;
          float d = fbm(p + fbm(p*1.7 - uTime*0.01));
          float m = smoothstep(0.32, 0.74, d);
          float dist = length(vW.xz - uCam.xz);
          float near = smoothstep(4., 26., dist);
          float far = 1. - smoothstep(260., 440., dist);
          float ground = texture2D(uH, vW.xz / uWorld + 0.5).r * 200. - 10.;
          float soft = smoothstep(0.5, 6., uY - ground);
          float a = m * uAlpha * near * far * soft;
          if (a < 0.004) discard;
          gl_FragColor = vec4(uColor, a);
        }`,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.y = h; mesh.renderOrder = 2; mesh.frustumCulled = false;
    scene.add(mesh); mats.push(mat);
  });
  const baseAlphas = heights.map((_, i) => 0.52 - i * 0.09);
  return {
    update(t: number, cam: THREE.Vector3) {
      for (const m of mats) { m.uniforms.uTime.value = t; m.uniforms.uCam.value.copy(cam); }
    },
    setAtmosphere(nextColor: THREE.Color, densityScale: number) {
      for (let i = 0; i < mats.length; i++) {
        mats[i].uniforms.uColor.value.copy(nextColor);
        mats[i].uniforms.uAlpha.value = baseAlphas[i] * densityScale;
      }
    },
  };
}
