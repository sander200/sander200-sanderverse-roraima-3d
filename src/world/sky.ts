import * as THREE from 'three';

export function buildSky(sunDir: THREE.Vector3) {
  const uniforms = {
    uTime: { value: 0 },
    uSun: { value: sunDir.clone() },
    uTop: { value: new THREE.Color(0x286ec8) },
    uHorizon: { value: new THREE.Color(0xd5eaf5) },
    uHorizonGlow: { value: new THREE.Color(0xffd7ad) },
    uSunColor: { value: new THREE.Color(0xffe4b2) },
    uGlowStrength: { value: 0.44 },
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
      uniform float uTime; uniform vec3 uSun; uniform vec3 uTop; uniform vec3 uHorizon; uniform vec3 uHorizonGlow; uniform vec3 uSunColor; uniform float uGlowStrength; uniform float uRain;
      varying vec3 vDir;

      float hash21(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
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
        float y = max(d.y, 0.0);
        vec3 col = mix(uHorizon, uTop, pow(y, 0.52));
        // Banda cálida realista-anime en el horizonte (estilo Makoto Shinkai / Ghibli)
        col = mix(col, uHorizonGlow, (1.0 - smoothstep(0.0, 0.28, y)) * uGlowStrength);
        float s = max(dot(d, sun), 0.0);
        col += uSunColor * pow(s, 520.0) * 3.0 + uHorizonGlow * pow(s, 7.0) * (0.30 + uGlowStrength * 0.35);

        // Nubes cúmulos pintadas volumétricas en la cúpula del cielo
        if (d.y > 0.02) {
          vec2 uv = d.xz / (d.y + 0.24) * 1.15 + vec2(uTime * 0.0045, uTime * 0.002);
          float baseN = fbmCloud(uv);
          float detailN = fbmCloud(uv * 2.35 - vec2(uTime * 0.007, 0.0));
          float density = smoothstep(0.46 - uRain * 0.14, 0.80 - uRain * 0.08, baseN * 0.72 + detailN * 0.28);
          float horizonFade = smoothstep(0.02, 0.18, d.y) * (1.0 - smoothstep(0.84, 1.0, d.y) * 0.4);
          density *= horizonFade;

          // Sombreado de volumen: tope crema iluminado por el sol y base azul-grisácea suave
          vec2 sunOff = sun.xz / max(sun.y + 0.3, 0.25) * 0.14;
          float litSample = fbmCloud(uv + sunOff);
          float lightK = clamp((baseN - litSample) * 2.8 + 0.58, 0.0, 1.0);
          vec3 cloudBright = mix(vec3(1.0, 0.99, 0.96), uSunColor, 0.28 + uGlowStrength * 0.25);
          vec3 cloudShadow = mix(uTop * 0.55 + vec3(0.24, 0.28, 0.35), uHorizon * 0.78, 0.45);
          vec3 cloudCol = mix(cloudShadow, cloudBright, smoothstep(0.18, 0.88, lightK));
          // Borde plateado cerca del sol (silver lining)
          cloudCol += uSunColor * pow(s, 14.0) * (1.0 - density * 0.5) * 0.65;
          cloudCol = mix(cloudCol, vec3(0.46, 0.51, 0.57), uRain * 0.65);

          col = mix(col, cloudCol, density * (0.86 + uRain * 0.1));
        }

        col = mix(col, mix(uHorizon, vec3(0.44, 0.49, 0.55), 0.65), uRain * 0.68);
        if (d.y < 0.0) col = mix(uHorizon, uHorizon * 0.42, min(-d.y * 4.0, 1.0));
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1800, 32, 16), mat);
  mesh.name = 'cielo';
  return { mesh, uniforms };
}

function softTexture(): THREE.Texture {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 128;
  const g = cv.getContext('2d')!;
  const grd = g.createRadialGradient(64, 64, 4, 64, 64, 64);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.5, 'rgba(255,255,255,0.45)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
export const SOFT = { tex: null as THREE.Texture | null };
export function soft(): THREE.Texture { return SOFT.tex ??= softTexture(); }

/** Nubes bajas que abrazan las cimas de los tepuyes. */
export function buildClouds(anchors: { x: number; z: number; y: number; r: number }[], seed = 3) {
  const group = new THREE.Group();
  let s = seed;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (const a of anchors) {
    const n = 7 + Math.floor(rnd() * 5);
    for (let i = 0; i < n; i++) {
      const m = new THREE.SpriteMaterial({ map: soft(), color: 0xffffff, transparent: true, opacity: 0.55 + rnd() * 0.3, depthWrite: false, fog: true });
      const sp = new THREE.Sprite(m);
      const ang = rnd() * Math.PI * 2, rr = a.r * (0.4 + rnd() * 0.8);
      sp.position.set(a.x + Math.cos(ang) * rr, a.y + rnd() * 25, a.z + Math.sin(ang) * rr);
      const sc = 60 + rnd() * 90;
      sp.scale.set(sc * 1.8, sc * 0.7, 1);
      sp.userData.drift = (rnd() - 0.5) * 2;
      group.add(sp);
    }
  }
  return group;
}

/** Neblina que abraza las paredes de los tepuyes a media altura (se anima con update). */
export function buildWallMist(mesas: { x: number; z: number; rx: number; rz: number; h: number; rot: number }[], perMesa = 18) {
  const group = new THREE.Group();
  let s = 11;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (const m of mesas) {
    for (let i = 0; i < perMesa; i++) {
      const a = (i / perMesa) * Math.PI * 2 + rnd() * 0.2;
      const ca = Math.cos(a), sa = Math.sin(a);
      // superelipse (p=4) aproximada
      const k = Math.pow(Math.pow(Math.abs(ca), 4) + Math.pow(Math.abs(sa), 4), -0.25) * 1.1;
      const lx = ca * m.rx * k, lz = sa * m.rz * k;
      const c = Math.cos(-m.rot), sn = Math.sin(-m.rot);
      const x = m.x + lx * c - lz * sn, z = m.z + lx * sn + lz * c;
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft(), color: 0xf4efe8, transparent: true, opacity: 0.3, depthWrite: false, fog: true }));
      sp.position.set(x, m.h * (0.35 + rnd() * 0.3), z);
      const sc = 70 + rnd() * 60; sp.scale.set(sc * 2.2, sc * 0.45, 1);
      sp.userData = { base: sp.position.clone(), ph: rnd() * 6.28, op: 0.18 + rnd() * 0.2 };
      group.add(sp);
    }
  }
  let curDensity = 1.0;
  const curTint = new THREE.Color(0xf4efe8);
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

/** Neblina baja "volumétrica": varias capas horizontales con ruido animado que dan paralaje
 *  y profundidad al caminar entre ellas (barato en móvil comparado con raymarching). */
let cachedH: THREE.DataTexture | null = null;
/** mapa de alturas en textura (niebla suave y orillas del agua) */
export function makeHeightTexture(heightAt: (x: number, z: number) => number, worldSize: number) {
  if (cachedH) return cachedH;
  const N = 192, data = new Uint8Array(N * N * 4);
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
  // mapa de alturas para que la niebla se desvanezca suave al tocar el terreno (sin cortes duros)
  const hTex = makeHeightTexture(heightAt, worldSize);
  const geo = new THREE.PlaneGeometry(900, 900, 1, 1); geo.rotateX(-Math.PI / 2);
  const heights = [2.5, 6, 11, 18].slice(0, layers);
  heights.forEach((h, i) => {
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, fog: false,
      uniforms: { uTime: { value: 0 }, uColor: { value: color }, uCam: { value: new THREE.Vector3() }, uSeed: { value: i * 17.3 }, uAlpha: { value: 0.6 - i * 0.1 }, uH: { value: hTex }, uWorld: { value: worldSize }, uY: { value: h } },
      vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `uniform float uTime,uSeed,uAlpha,uWorld,uY; uniform sampler2D uH; uniform vec3 uColor,uCam; varying vec3 vW;
        float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
        float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
        float fbm(vec2 p){float v=0.,a=.5;for(int k=0;k<4;k++){v+=a*n(p);p*=2.03;a*=.5;}return v;}
        void main(){
          vec2 p = vW.xz*0.012 + vec2(uTime*0.012, uTime*0.006) + uSeed;
          float d = fbm(p + fbm(p*1.7 - uTime*0.01));
          float m = smoothstep(0.3, 0.72, d);
          float dist = length(vW.xz - uCam.xz);
          float near = smoothstep(3., 22., dist);            // se abre alrededor del jugador
          float far = 1. - smoothstep(260., 440., dist);      // se funde con la niebla lejana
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
  const baseAlphas = heights.map((_, i) => 0.6 - i * 0.1);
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
