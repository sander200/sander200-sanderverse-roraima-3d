import * as THREE from 'three';
import { WORLD_SIZE, WATER_Y } from './layout';

// Aguas "color té negro": ácidos húmicos y taninos (ríos Carrao, Churún, Caroní).
export function buildWater() {
  const uniforms = {
    uTime: { value: 0 },
    uSunDir: { value: new THREE.Vector3(0.4, 0.6, 0.3).normalize() },
    uDeep: { value: new THREE.Color(0x07345a) },
    uShallow: { value: new THREE.Color(0x1590b8) },
    uAmber: { value: new THREE.Color(0xb8682e) },
    uH: { value: null as THREE.Texture | null },
    uWorld: { value: WORLD_SIZE },
    uSky: { value: new THREE.Color(0x9fdcff) },
    fogColor: { value: new THREE.Color() },
    fogNear: { value: 1 },
    fogFar: { value: 1000 },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    fog: true,
    vertexShader: /* glsl */`
      varying vec3 vWorld;
      #include <fog_pars_vertex>
      void main(){
        vec4 wp = modelMatrix * vec4(position,1.0);
        vWorld = wp.xyz;
        vec4 mvPosition = viewMatrix * wp;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: /* glsl */`
      uniform float uTime; uniform vec3 uSunDir; uniform vec3 uDeep; uniform vec3 uShallow; uniform vec3 uSky; uniform vec3 uAmber; uniform sampler2D uH; uniform float uWorld;
      varying vec3 vWorld;
      #include <fog_pars_fragment>
      float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
        return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
      void main(){
        vec2 p = vWorld.xz * 0.14;
        float t = uTime * 0.32;
        float e = 0.045;
        float a = n(p + vec2(t, t * 0.62)) + 0.5 * n(p * 2.2 - vec2(t * 0.85, -t)) + 0.22 * n(p * 5.4 + vec2(-t * 1.2, t * 0.9));
        float bx = n(p + vec2(e, 0.0) + vec2(t, t * 0.62)) + 0.5 * n((p + vec2(e, 0.0)) * 2.2 - vec2(t * 0.85, -t)) + 0.22 * n((p + vec2(e, 0.0)) * 5.4 + vec2(-t * 1.2, t * 0.9));
        float bz = n(p + vec2(0.0, e) + vec2(t, t * 0.62)) + 0.5 * n((p + vec2(0.0, e)) * 2.2 - vec2(t * 0.85, -t)) + 0.22 * n((p + vec2(0.0, e)) * 5.4 + vec2(-t * 1.2, t * 0.9));
        vec3 nrm = normalize(vec3((a - bx) * 2.1, 1.0, (a - bz) * 2.1));
        vec3 V = normalize(cameraPosition - vWorld);
        float fres = pow(1.0 - max(dot(nrm, V), 0.0), 3.6);
        vec3 R = reflect(-uSunDir, nrm);
        float spec = pow(max(dot(R, V), 0.0), 140.0) * 2.2 + pow(max(dot(R, V), 0.0), 22.0) * 0.25;
        vec3 col = mix(uDeep, uShallow, 0.28 + 0.25 * a);
        // Água cristalina de Canaima: âmbar-dourado translúcido na margem rasa e reflexo límpido no fundo
        float ground = texture2D(uH, vWorld.xz / uWorld + 0.5).r * 200.0 - 10.0;
        float depth = max(0.0, -ground);
        col = mix(uAmber, col, smoothstep(0.08, 1.8, depth));
        float caust = pow(n(vWorld.xz * 0.65 + vec2(t * 1.2, -t)) * n(vWorld.xz * 0.95 - vec2(t, t * 0.75)), 2.2);
        col += vec3(0.45, 0.78, 0.82) * caust * (1.0 - smoothstep(0.4, 5.5, depth)) * 0.95;
        float foam = smoothstep(0.38, 0.0, depth) * (0.55 + 0.45 * sin(uTime * 2.2 + vWorld.x * 0.85 + vWorld.z * 0.65));
        col = mix(col, uSky * vec3(1.04, 1.05, 1.08), 0.16 + fres * 0.78) + vec3(1.0, 0.96, 0.88) * spec;
        float glint = smoothstep(0.955, 0.995, n(vWorld.xz * 3.4 + vec2(t * 1.9, t * 1.1))) * 1.1;
        col += vec3(1.0, 0.97, 0.9) * glint * (0.35 + fres);
        col = mix(col, vec3(0.96, 0.98, 1.0), foam * 0.58);
        gl_FragColor = vec4(col, mix(0.76, 0.95, smoothstep(0.12, 1.8, depth)));
        #include <fog_fragment>
      }`,
  });
  const geo = new THREE.PlaneGeometry(WORLD_SIZE, WORLD_SIZE, 1, 1);
  geo.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = WATER_Y;
  mesh.renderOrder = 1;
  mesh.name = 'agua';
  return { mesh, uniforms };
}
