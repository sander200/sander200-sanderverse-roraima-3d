import * as THREE from 'three';
import * as BufferGeometryUtils from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { soft } from './sky';

/**
 * Kerepakupai Vená / Cachoeira Tropical Multi-Fios (inspirada na Ref. Foto 1 — Far Cry 3):
 * - Cortina principal de água PBR com filetes acelerados, espuma e espalhamento subsuperficial solar;
 * - 6 véus secundários delicados de água prateada escorrendo pelas fendas musgosas laterais do paredão;
 * - Terraços escalonados de rocha úmida coberta de musgo com corredeiras espumantes na poza esmeralda;
 * - Névoa volumétrica e respingos iluminados na base + arco-íris do enigma.
 */
export function buildWaterfall(x: number, zWall: number, yTop: number, yBottom: number, mistCount = 340) {
  const group = new THREE.Group();
  group.name = 'salto-angel';
  const height = yTop - yBottom;
  const uniforms = {
    uTime: { value: 0 },
    uSunDir: { value: new THREE.Vector3(0.58, 0.46, 0.36).normalize() },
    uSunColor: { value: new THREE.Color(0xffdfa6) },
    uSky: { value: new THREE.Color(0x8ec8c6) },
  };

  const mkMat = (alpha: number, speed: number, wide: number, key: string) => {
    const mat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.14,
      metalness: 0.0,
      ior: 1.333,
      reflectivity: 0.88,
      clearcoat: 0.8,
      clearcoatRoughness: 0.1,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = uniforms.uTime;
      shader.uniforms.uSunDir = uniforms.uSunDir;
      shader.uniforms.uSunColor = uniforms.uSunColor;
      shader.uniforms.uSky = uniforms.uSky;
      shader.uniforms.uAlpha = { value: alpha };
      shader.uniforms.uSpeed = { value: speed };
      shader.uniforms.uWide = { value: wide };

      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
uniform float uTime;
varying vec2 vFallUv;
varying vec3 vFallWorld;`,
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          vFallUv = uv;
          float fallSpread = 1.0 - uv.y;
          float ripple = sin(uv.y * 19.0 + uTime * 4.8 + uv.x * 12.0) * 0.40 * fallSpread;
          transformed.z += ripple;
          vFallWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;`,
        );

      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
uniform float uTime;
uniform vec3 uSunDir;
uniform vec3 uSunColor;
uniform vec3 uSky;
uniform float uAlpha;
uniform float uSpeed;
uniform float uWide;
varying vec2 vFallUv;
varying vec3 vFallWorld;

float wfHash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float wfNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(wfHash(i), wfHash(i + vec2(1.0, 0.0)), f.x),
    mix(wfHash(i + vec2(0.0, 1.0)), wfHash(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}`,
        )
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          float drop = 1.0 - vFallUv.y;
          float accel = drop * drop * 0.56 + drop * 0.44;
          float tFall = uTime * uSpeed;

          float edgeFade = smoothstep(0.0, 0.22, vFallUv.x) * smoothstep(1.0, 0.78, vFallUv.x);
          float sheetDepth = edgeFade * mix(1.0, 0.44, drop);
          vec2 distort = vec2(
            wfNoise(vec2(vFallUv.x * 9.5, accel * 14.0 - tFall * 1.5)) - 0.5,
            wfNoise(vec2(vFallUv.x * 14.0 + 4.1, accel * 19.0 - tFall * 2.0)) - 0.5
          ) * (0.14 + sheetDepth * 0.22);

          vec2 p = vec2((vFallUv.x + distort.x) * 15.0 * uWide, (accel * 19.0 + distort.y) - tFall * 2.2);
          float s1 = wfNoise(p);
          float s2 = wfNoise(p * 2.45 + vec2(2.1, -tFall * 1.4));
          float s3 = wfNoise(p * 5.6 - vec2(1.4, tFall * 2.4));
          float streak = smoothstep(0.28, 0.84, s1 * 0.44 + s2 * 0.34 + s3 * 0.22);
          float foamHeads = smoothstep(0.54, 0.84, wfNoise(vec2(vFallUv.x * 12.0, accel * 13.0 - tFall * 2.6)));

          vec3 tanninCore = mix(vec3(0.36, 0.19, 0.10), vec3(0.74, 0.58, 0.42), 0.44);
          vec3 champagneFoam = mix(vec3(0.94, 0.88, 0.74), vec3(0.99, 0.98, 0.94), smoothstep(0.25, 0.85, streak + foamHeads * 0.4));
          vec3 sprayMist = mix(uSky * 0.92, vec3(0.98, 0.96, 0.92), 0.68);
          vec3 wfCol = mix(tanninCore, champagneFoam, clamp(streak * 0.86 + foamHeads * 0.64 + drop * 0.42, 0.0, 1.0));

          vec3 wfV = normalize(cameraPosition - vFallWorld);
          float wfFres = clamp(0.02 + 0.98 * pow(1.0 - abs(wfV.z), 4.0), 0.02, 0.92);
          wfCol = mix(wfCol, sprayMist, wfFres * 0.44);

          float bottomSoft = smoothstep(0.0, 0.14, vFallUv.y);
          float topSoft = smoothstep(1.0, 0.96, vFallUv.y);
          float wfAlpha = clamp((0.30 + streak * 0.60 + foamHeads * 0.32 + wfFres * 0.20) * edgeFade * uAlpha * mix(0.66, 1.0, bottomSoft) * topSoft, 0.0, 0.97);
          diffuseColor = vec4(wfCol, wfAlpha);`,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `#include <roughnessmap_fragment>
          roughnessFactor = clamp(mix(0.08, 0.58, clamp(streak + foamHeads * 0.5, 0.0, 1.0)), 0.05, 0.75);`,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `#include <normal_fragment_maps>
          float nDx = wfNoise(p + vec2(0.15, 0.0)) - wfNoise(p - vec2(0.15, 0.0));
          float nDy = wfNoise(p + vec2(0.0, 0.15)) - wfNoise(p - vec2(0.0, 0.15));
          normal = normalize(normal + vec3(nDx * 0.55, nDy * 0.35, 0.0));`,
        )
        .replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>
          float sunBack = pow(max(dot(-wfV, normalize(uSunDir)), 0.0), 3.0) * 0.55 + 0.24;
          totalEmissiveRadiance += diffuseColor.rgb * uSunColor * sunBack * (0.36 + streak * 0.48);`,
        );
    };
    mat.customProgramCacheKey = () => `sv-pbr-waterfall-canaima-${key}-v3`;
    return mat;
  };

  // 1) Cortina principal e véu externo (Salto Ángel)
  const buildSheetGeo = (topW: number, botSpread: number, hSpan: number, y0: number, zThrow: number) => {
    const g = new THREE.PlaneGeometry(1, 1, 8, 28);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const v = p.getY(i) + 0.5;
      p.setX(i, p.getX(i) * (topW + (1 - v) * botSpread));
      p.setY(i, y0 + v * hSpan);
      p.setZ(i, (1 - v) * (1 - v) * zThrow);
    }
    g.computeVertexNormals();
    return g;
  };

  const mainGeo = buildSheetGeo(13.5, 28, height, yBottom, 14);
  const main = new THREE.Mesh(mainGeo, mkMat(0.96, 1.65, 1.0, 'main'));
  const veil = new THREE.Mesh(mainGeo.clone(), mkMat(0.45, 1.0, 0.58, 'veil'));
  veil.scale.set(1.75, 1, 1);
  main.position.set(x, 0, zWall + 3);
  veil.position.set(x, 0, zWall + 5.6);
  main.renderOrder = 2;
  veil.renderOrder = 2;
  group.add(main, veil);

  // 2) Véus laterais delicados multi-fios (silhueta Far Cry 3 descendo pelas fendas musgosas da falésia)
  const sideMat = mkMat(0.76, 1.35, 1.65, 'side-strand');
  const sideStrands: [number, number, number, number, number][] = [
    // [offsetX, topWidth, spread, heightScale, zOff]
    [-19.5, 2.2, 4.8, 0.86, 2.8],
    [-13.0, 1.6, 3.6, 0.92, 3.4],
    [-8.5, 2.8, 5.2, 0.96, 4.0],
    [10.0, 2.4, 4.6, 0.94, 3.8],
    [15.8, 1.7, 3.8, 0.88, 3.2],
    [22.0, 2.1, 4.4, 0.78, 2.6],
  ];
  for (const [ox, tw, sp, hs, zo] of sideStrands) {
    const sg = buildSheetGeo(tw, sp, height * hs, yBottom, 11.5 * hs);
    const sm = new THREE.Mesh(sg, sideMat);
    sm.position.set(x + ox, 0, zWall + zo);
    sm.renderOrder = 2;
    group.add(sm);
  }

  // 3) Terraços escalonados de pedra úmida com musgo e corredeiras espumantes na poza (Ref. Foto 1)
  const wetMossRockMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.24,
    metalness: 0.04,
    vertexColors: true,
  });
  const terraceParts: THREE.BufferGeometry[] = [];
  const terraceSpecs: [number, number, number, number, number, number][] = [
    // [xOff, yBase, zOff, rx, ry, rz]
    [-2.0, yBottom + 1.0, 18.0, 9.5, 1.25, 4.8],
    [6.5, yBottom + 1.2, 16.5, 7.2, 1.45, 4.2],
    [-11.0, yBottom + 1.4, 15.0, 6.8, 1.65, 4.6],
    [1.5, yBottom + 0.55, 24.5, 8.4, 0.85, 3.8],
    [-7.5, yBottom + 0.65, 23.0, 6.0, 0.95, 3.6],
    [10.5, yBottom + 0.80, 22.0, 5.8, 1.05, 4.0],
    // Rochas grandes musgosas emoldurando as margens esquerda e direita da poza
    [-21.0, yBottom + 2.4, 19.0, 7.5, 3.2, 6.2],
    [21.5, yBottom + 2.2, 18.5, 7.2, 2.9, 6.0],
  ];
  const rDark = new THREE.Color(0x1b191a);
  const rJasper = new THREE.Color(0x5c2e22);
  const rMoss = new THREE.Color(0x214a1a);
  const rLichen = new THREE.Color(0x88946e);
  const tmpC = new THREE.Color();

  for (const [ox, yb, oz, rx, ry, rz] of terraceSpecs) {
    const g = new THREE.DodecahedronGeometry(1, 2);
    const p = g.attributes.position as THREE.BufferAttribute;
    const cols = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      let vx = p.getX(i), vy = p.getY(i), vz = p.getZ(i);
      // Achata o topo em degrau geológico natural
      if (vy > 0.35) vy = 0.35 + (vy - 0.35) * 0.35;
      const crag = 1 + Math.sin(vx * 4.5 + vz * 3.8 + ox) * 0.14 + Math.cos(vy * 8.0) * 0.08;
      vx *= rx * crag;
      vy *= ry;
      vz *= rz * crag;
      p.setXYZ(i, vx + ox, vy + yb, vz + oz);
      tmpC.copy(rDark).lerp(rJasper, Math.max(0, Math.min(1, 0.35 + Math.sin(vx * 0.6 + vz * 0.5) * 0.3)));
      if (vy > ry * 0.16) tmpC.lerp(rMoss, Math.min(0.84, (vy / ry - 0.14) * 1.8));
      const lichenPatch = Math.sin(vx * 1.9 + oz) * Math.cos(vz * 2.1 - ox);
      if (lichenPatch > 0.62 && vy > 0) tmpC.lerp(rLichen, 0.34);
      cols[i * 3] = tmpC.r;
      cols[i * 3 + 1] = tmpC.g;
      cols[i * 3 + 2] = tmpC.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    g.computeVertexNormals();
    terraceParts.push(g.toNonIndexed());
  }
  const terraceMesh = new THREE.Mesh(BufferGeometryUtils.mergeGeometries(terraceParts)!, wetMossRockMat);
  terraceMesh.position.set(x, 0, zWall);
  terraceMesh.castShadow = true;
  terraceMesh.receiveShadow = true;
  group.add(terraceMesh);

  // Cascatas espumantes baixas transbordando pelos degraus musgosos até a laguna
  const stepCascadeMat = mkMat(0.88, 2.25, 1.35, 'step-cascade');
  const spillSpecs: [number, number, number, number, number][] = [
    [-2.0, yBottom + 0.05, 22.0, 5.5, 1.65],
    [5.8, yBottom + 0.05, 20.5, 4.4, 1.85],
    [1.4, yBottom - 0.05, 28.0, 6.2, 1.15],
    [-7.2, yBottom - 0.05, 26.2, 3.8, 1.25],
  ];
  for (const [ox, yb, oz, w, h] of spillSpecs) {
    const cg = buildSheetGeo(w, w * 0.45, h, yb, 1.6);
    const cm = new THREE.Mesh(cg, stepCascadeMat);
    cm.position.set(x + ox, 0, zWall + oz);
    cm.renderOrder = 2;
    group.add(cm);
  }

  // 4) Névoa úmida densa subindo continuamente da base do Salto Ángel + spray cintilante
  const N = mistCount;
  const pos = new Float32Array(N * 3);
  const seeds = new Float32Array(N);
  for (let i = 0; i < N; i++) seeds[i] = Math.random();
  const mistGeo = new THREE.BufferGeometry();
  mistGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mistMat = new THREE.PointsMaterial({
    map: soft(),
    size: 22,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
    color: 0xf4fafc,
    sizeAttenuation: true,
  });
  const mist = new THREE.Points(mistGeo, mistMat);
  group.add(mist);

  // Camada extra de gotículas finas de aerossol / espuma subindo com a corrente ascendente
  const SN = Math.round(mistCount * 0.55);
  const sPos = new Float32Array(SN * 3);
  const sSeeds = new Float32Array(SN);
  for (let i = 0; i < SN; i++) sSeeds[i] = Math.random();
  const sprayGeo = new THREE.BufferGeometry();
  sprayGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
  const sprayMat = new THREE.PointsMaterial({
    map: soft(),
    size: 5.5,
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    color: 0xe6fbff,
    sizeAttenuation: true,
  });
  const spray = new THREE.Points(sprayGeo, sprayMat);
  group.add(spray);

  const base = new THREE.Vector3(x, yBottom, zWall + 14);
  const foamMat = new THREE.MeshBasicMaterial({ color: 0xf7efe0, transparent: true, opacity: 0.52, depthWrite: false });
  const foams: THREE.Mesh[] = [];
  for (let i = 0; i < 5; i++) {
    const f = new THREE.Mesh(new THREE.RingGeometry(0.76, 1, 40), foamMat.clone());
    f.rotation.x = -Math.PI / 2;
    f.position.set(x, 0.09, zWall + 12 + (i % 2) * 8);
    group.add(f);
    foams.push(f);
  }
  const veilMist = new THREE.Sprite(new THREE.SpriteMaterial({
    map: soft(),
    color: 0xf5f1e8,
    transparent: true,
    opacity: 0.48,
    depthWrite: false,
  }));
  veilMist.scale.set(118, 56, 1);
  veilMist.position.set(x, yBottom + 20, zWall + 19);
  group.add(veilMist);

  const _mistTint = new THREE.Color();
  const _dayMist = new THREE.Color(0xf5f2ea);
  const _moonMist = new THREE.Color(0x96acc4);
  const update = (t: number, sunDir?: THREE.Vector3, sunColor?: THREE.Color, skyColor?: THREE.Color, nightFactor = 0) => {
    uniforms.uTime.value = t;
    if (sunDir) uniforms.uSunDir.value.copy(sunDir);
    if (sunColor) uniforms.uSunColor.value.copy(sunColor);
    if (skyColor) uniforms.uSky.value.copy(skyColor);

    if (sunColor) {
      _mistTint.copy(sunColor).lerp(_dayMist, 0.56);
      if (nightFactor > 0.05) _mistTint.lerp(_moonMist, nightFactor * 0.65);
      mistMat.color.copy(_mistTint);
      (veilMist.material as THREE.SpriteMaterial).color.copy(_mistTint);
      sprayMat.color.copy(_mistTint);
    }

    for (let i = 0; i < N; i++) {
      const s = seeds[i];
      const life = (t * (0.085 + s * 0.085) + s) % 1;
      const ang = s * 40.0 + life * 0.8;
      const r = 4 + life * (24 + s * 30);
      pos[i * 3] = base.x + Math.cos(ang) * r;
      pos[i * 3 + 1] = base.y + 1 + life * (18 + s * 38);
      pos[i * 3 + 2] = base.z + Math.sin(ang) * r * 0.74 + 7;
    }
    mistGeo.attributes.position.needsUpdate = true;

    for (let i = 0; i < SN; i++) {
      const s = sSeeds[i];
      const life = (t * (0.24 + s * 0.22) + s) % 1;
      const ang = s * 62.8;
      const r = 2.5 + life * (14 + s * 16);
      sPos[i * 3] = base.x + Math.cos(ang) * r;
      sPos[i * 3 + 1] = base.y + 0.8 + Math.sin(life * Math.PI) * (9 + s * 16) + life * 6;
      sPos[i * 3 + 2] = base.z + Math.sin(ang) * r * 0.72 + 4;
    }
    sprayGeo.attributes.position.needsUpdate = true;

    foams.forEach((f, i) => {
      const k = (t * 0.28 + i / 5) % 1;
      f.scale.setScalar(4.8 + k * 27);
      (f.material as THREE.MeshBasicMaterial).opacity = 0.48 * (1 - k);
    });
    (veilMist.material as THREE.SpriteMaterial).opacity = 0.40 + Math.sin(t * 0.42) * 0.11;
  };
  update(0);

  // 5) Arco-íris (aparece ao resolver o enigma)
  const rainbowMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uA: { value: 0 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);} `,
    fragmentShader: `uniform float uA; varying vec2 vUv;
      vec3 hsv(float h){ vec3 k=vec3(1.0,2.0/3.0,1.0/3.0); vec3 p=abs(fract(vec3(h)+k)*6.0-3.0); return clamp(p-1.0,0.0,1.0);} 
      void main(){ float t=vUv.y; vec3 c=hsv(t*0.8); float a=sin(t*3.1416)*0.55*uA; gl_FragColor=vec4(c,a);} `,
  });
  const rainbow = new THREE.Mesh(new THREE.RingGeometry(38, 46, 64, 1, 0, Math.PI), rainbowMat);
  const rg = rainbow.geometry.attributes;
  for (let i = 0; i < rg.position.count; i++) {
    const r = Math.hypot(rg.position.getX(i), rg.position.getY(i));
    rg.uv.setXY(i, 0, (r - 38) / 8);
  }
  rainbow.position.set(x, yBottom + 4, zWall + 40);
  rainbow.visible = false;
  group.add(rainbow);

  return { group, update, rainbow, rainbowMat, base, uniforms };
}
