import * as THREE from 'three';
import { WORLD_SIZE, WATER_Y } from './layout';

/**
 * Água dos rios de tepui: chá escuro no fundo, cobre/tanino na margem
 * (como a poza do Salto Ángel) e reflexo de céu. A malha ondula — não é um plano marrom.
 */
export function buildWater(segments = 48) {
  const uniforms = {
    uTime: { value: 0 },
    uSunDir: { value: new THREE.Vector3(0.4, 0.6, 0.3).normalize() },
    uDeep: { value: new THREE.Color(0x5a3040) },
    uShallow: { value: new THREE.Color(0xc45a58) },
    uAmber: { value: new THREE.Color(0xf0b09a) },
    uH: { value: null as THREE.Texture | null },
    uWorld: { value: WORLD_SIZE },
    uSky: { value: new THREE.Color(0xc5dff0) },
    uSimple: { value: segments < 56 ? 1 : 0 },
    fogColor: { value: new THREE.Color() },
    fogNear: { value: 1 },
    fogFar: { value: 1000 },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    fog: true,
    vertexShader: /* glsl */`
      uniform float uTime;
      varying vec3 vWorld;
      varying float vWave;
      #include <fog_pars_vertex>
      void main(){
        vec3 p = position;
        float w1 = sin(p.x * 0.045 + uTime * 0.65) * 0.16;
        float w2 = sin(p.y * 0.032 - uTime * 0.48) * 0.11;
        float w3 = sin((p.x * 0.7 + p.y) * 0.05 + uTime * 0.9) * 0.07;
        float wave = w1 + w2 + w3;
        p.y += wave;
        vec4 wp = modelMatrix * vec4(p, 1.0);
        vWorld = wp.xyz;
        vWave = wave;
        vec4 mvPosition = viewMatrix * wp;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: /* glsl */`
      uniform float uTime; uniform vec3 uSunDir; uniform vec3 uDeep; uniform vec3 uShallow; uniform vec3 uSky; uniform vec3 uAmber; uniform sampler2D uH; uniform float uWorld; uniform float uSimple;
      varying vec3 vWorld;
      varying float vWave;
      #include <fog_pars_fragment>
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(h(i), h(i + vec2(1.0, 0.0)), f.x), mix(h(i + vec2(0.0, 1.0)), h(i + vec2(1.0, 1.0)), f.x), f.y); }
      void main(){
        vec2 flow = vec2(0.85, 0.35);
        vec2 p = vWorld.xz * 0.09 + flow * uTime * 0.35;
        float t = uTime * 0.32;
        float e = 0.06;
        float a = n(p + vec2(t, t * 0.55));
        if (uSimple < 0.5) a += 0.45 * n(p * 2.1 - vec2(t * 0.7, -t));
        float bx = n(p + vec2(e, 0.0) + vec2(t, t * 0.55));
        float bz = n(p + vec2(0.0, e) + vec2(t, t * 0.55));
        vec3 nrm = normalize(vec3((a - bx) * 2.2, 1.0, (a - bz) * 2.2));
        vec3 V = normalize(cameraPosition - vWorld);
        float fres = pow(1.0 - max(dot(nrm, V), 0.0), 3.2);
        vec3 R = reflect(-uSunDir, nrm);
        float spec = pow(max(dot(R, V), 0.0), 70.0) * 1.35;
        vec3 col = mix(uDeep, uShallow, 0.22 + 0.4 * a + vWave * 0.12);
        float ground = texture2D(uH, vWorld.xz / uWorld + 0.5).r * 200.0 - 10.0;
        float depth = max(0.0, -ground);
        // Laguna de Canaima: rosa-cobre na luz; rios seguem o chá dos taninos
        col = mix(uAmber, col, smoothstep(0.02, 2.4, depth));
        float lag = 1.0 - smoothstep(30.0, 160.0, length(vWorld.xz - vec2(0.0, 330.0)));
        col = mix(col, vec3(0.86, 0.48, 0.46), lag * 0.62);
        col = mix(col, vec3(0.95, 0.72, 0.62), lag * fres * 0.35);
        float streak = smoothstep(0.72, 0.95, n(vWorld.xz * vec2(0.02, 0.08) + flow * uTime * 0.15));
        col += vec3(0.35, 0.55, 0.5) * streak * 0.18;
        float caust = 0.0;
        if (uSimple < 0.5) {
          caust = pow(n(vWorld.xz * 0.55 + vec2(t * 1.2, -t)) * n(vWorld.xz * 0.8 - vec2(t, t * 0.6)), 2.0);
          col += vec3(0.45, 0.75, 0.7) * caust * (1.0 - smoothstep(0.4, 5.0, depth)) * 0.55;
        }
        float foam = smoothstep(0.42, 0.0, depth) * (0.55 + 0.45 * sin(uTime * 1.6 + vWorld.x * 0.35 + vWorld.z * 0.22));
        col = mix(col, uSky, 0.12 + fres * 0.62) + vec3(1.0, 0.97, 0.9) * spec;
        col = mix(col, vec3(0.92, 0.95, 0.93), foam * 0.62);
        gl_FragColor = vec4(col, mix(0.78, 0.94, smoothstep(0.15, 2.2, depth)));
        #include <fog_fragment>
      }`,
  });
  const geo = new THREE.PlaneGeometry(WORLD_SIZE, WORLD_SIZE, segments, segments);
  geo.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = WATER_Y;
  mesh.renderOrder = 1;
  mesh.name = 'agua';
  return { mesh, uniforms };
}
