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
        vec2 p = vWorld.xz*0.12;
        float t = uTime*0.35;
        float e = 0.05;
        float a = n(p+vec2(t,t*0.6)) + 0.5*n(p*2.1-vec2(t*0.8,-t));
        float bx = n(p+vec2(e,0)+vec2(t,t*0.6)) + 0.5*n((p+vec2(e,0))*2.1-vec2(t*0.8,-t));
        float bz = n(p+vec2(0,e)+vec2(t,t*0.6)) + 0.5*n((p+vec2(0,e))*2.1-vec2(t*0.8,-t));
        vec3 nrm = normalize(vec3((a-bx)*1.6, 1.0, (a-bz)*1.6));
        vec3 V = normalize(cameraPosition - vWorld);
        float fres = pow(1.0 - max(dot(nrm, V), 0.0), 4.0);
        vec3 R = reflect(-uSunDir, nrm);
        float spec = pow(max(dot(R, V), 0.0), 90.0) * 1.6;
        vec3 col = mix(uDeep, uShallow, 0.35 + 0.3*a);
        // agua de té: en la orilla (poco fondo) se ve ámbar-rojiza por los taninos
        float ground = texture2D(uH, vWorld.xz / uWorld + 0.5).r * 200. - 10.;
        float depth = max(0., -ground);
        // estilo Sanderverse United 3D: agua brillante tipo joya; borde ámbar de taninos sólo en la orilla
        col = mix(uAmber, col, smoothstep(0.1, 1.4, depth));
        float caust = pow(n(vWorld.xz*0.6 + vec2(t*1.3, -t)) * n(vWorld.xz*0.9 - vec2(t, t*0.7)), 2.0);
        col += vec3(0.25,0.6,0.75) * caust * (1.0 - smoothstep(0.5, 6.0, depth)) * 0.8;
        float foam = smoothstep(0.35, 0.0, depth) * (0.6 + 0.4*sin(uTime*2.0 + vWorld.x*0.7 + vWorld.z*0.5));
        col = mix(col, uSky, 0.15 + fres*0.75) + vec3(1.0,0.97,0.9)*spec*1.6;
        float glint = step(0.985, n(vWorld.xz*3.0 + vec2(t*2.0, t))) * 0.8;
        col += glint * (0.3 + fres);
        col = mix(col, vec3(1.0), foam*0.55);
        gl_FragColor = vec4(col, mix(0.82, 0.96, smoothstep(0.2, 2.0, depth)));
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
