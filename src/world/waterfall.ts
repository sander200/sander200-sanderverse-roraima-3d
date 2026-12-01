import * as THREE from 'three';
import { soft } from './sky';

/** Kerepakupai Vená (Salto Ángel): cortina de agua con shader + niebla en la base. */
export function buildWaterfall(x: number, zWall: number, yTop: number, yBottom: number, mistCount = 300) {
  const group = new THREE.Group();
  group.name = 'salto-angel';
  const height = yTop - yBottom;
  const uniforms = { uTime: { value: 0 } };
  const mkMat = (alpha: number, speed: number, wide: number) => new THREE.ShaderMaterial({
    uniforms: { uTime: uniforms.uTime, uAlpha: { value: alpha }, uSpeed: { value: speed }, uWide: { value: wide } },
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: /* glsl */`varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);} `,
    fragmentShader: /* glsl */`
      uniform float uTime; uniform float uAlpha; uniform float uSpeed; uniform float uWide; varying vec2 vUv;
      float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
      float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
        return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
      void main(){
        vec2 p = vec2(vUv.x*14.0*uWide, vUv.y*18.0 + uTime*uSpeed);
        float s = n(p) * 0.6 + n(p*2.3) * 0.4;
        float streak = smoothstep(0.35, 0.9, s);
        float side = smoothstep(0.0, 0.25, vUv.x) * smoothstep(1.0, 0.75, vUv.x);
        float bottom = smoothstep(0.0, 0.18, vUv.y);
        float spread = mix(1.0, 0.6, 1.0 - vUv.y);
        float a = (0.35 + streak * 0.65) * side * uAlpha * spread * mix(0.55, 1.0, bottom);
        vec3 col = mix(vec3(0.86, 0.90, 0.93), vec3(1.0, 0.98, 0.95), streak);
        gl_FragColor = vec4(col, a);
      }`,
  });
  // cortina principal (se ensancha hacia abajo, como el salto que se deshace en niebla)
  const geo = new THREE.PlaneGeometry(1, 1, 1, 24);
  const p = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const v = p.getY(i) + 0.5; // 0 abajo, 1 arriba
    p.setX(i, p.getX(i) * (13 + (1 - v) * 30));
    p.setY(i, yBottom + v * height);
    p.setZ(i, (1 - v) * (1 - v) * 14); // se separa de la pared al caer
  }
  const main = new THREE.Mesh(geo, mkMat(0.95, 1.6, 1));
  const veil = new THREE.Mesh(geo.clone(), mkMat(0.35, 0.9, 0.5));
  veil.scale.set(1.7, 1, 1);
  veil.position.z = 2;
  main.position.set(x, 0, zWall + 3);
  veil.position.x = x; veil.position.z = zWall + 5;
  group.add(main, veil);

  // niebla / spray
  const N = mistCount;
  const pos = new Float32Array(N * 3);
  const seeds = new Float32Array(N);
  for (let i = 0; i < N; i++) { seeds[i] = Math.random(); }
  const mistGeo = new THREE.BufferGeometry();
  mistGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mist = new THREE.Points(mistGeo, new THREE.PointsMaterial({
    map: soft(), size: 18, transparent: true, opacity: 0.48, depthWrite: false, color: 0xf7f4ee, sizeAttenuation: true,
  }));
  group.add(mist);

  const base = new THREE.Vector3(x, yBottom, zWall + 14);
  // espuma en la poza: anillos que se expanden
  const foamMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, depthWrite: false });
  const foams: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const f = new THREE.Mesh(new THREE.RingGeometry(0.8, 1, 40), foamMat.clone());
    f.rotation.x = -Math.PI / 2; f.position.set(x, 0.08, zWall + 10);
    group.add(f); foams.push(f);
  }
  // velo de niebla grande y lento al pie del salto
  const veilMist = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft(), color: 0xf2f6fa, transparent: true, opacity: 0.45, depthWrite: false }));
  veilMist.scale.set(90, 45, 1); veilMist.position.set(x, yBottom + 16, zWall + 18);
  group.add(veilMist);
  const update = (t: number) => {
    uniforms.uTime.value = t;
    for (let i = 0; i < N; i++) {
      const s = seeds[i];
      const life = (t * (0.08 + s * 0.08) + s) % 1;
      const ang = s * 40.0;
      const r = 4 + life * (18 + s * 22);
      pos[i * 3] = base.x + Math.cos(ang) * r;
      pos[i * 3 + 1] = base.y + 1 + life * (10 + s * 25);
      pos[i * 3 + 2] = base.z + Math.sin(ang) * r * 0.7 + 6;
    }
    mistGeo.attributes.position.needsUpdate = true;
    foams.forEach((f, i) => {
      const k = (t * 0.25 + i / 3) % 1;
      f.scale.setScalar(4 + k * 22);
      (f.material as THREE.MeshBasicMaterial).opacity = 0.45 * (1 - k);
    });
    (veilMist.material as THREE.SpriteMaterial).opacity = 0.35 + Math.sin(t * 0.4) * 0.1;
  };
  update(0);

  // arcoíris (aparece al resolver el enigma)
  const rainbowMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uA: { value: 0 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);} `,
    fragmentShader: `uniform float uA; varying vec2 vUv;
      vec3 hsv(float h){ vec3 k=vec3(1.0,2.0/3.0,1.0/3.0); vec3 p=abs(fract(vec3(h)+k)*6.0-3.0); return clamp(p-1.0,0.0,1.0);} 
      void main(){ float t=vUv.y; vec3 c=hsv(t*0.8); float a=sin(t*3.1416)*0.55*uA; gl_FragColor=vec4(c,a);} `,
  });
  const rainbow = new THREE.Mesh(new THREE.RingGeometry(38, 46, 64, 1, 0, Math.PI), rainbowMat);
  // RingGeometry uv.y no va radial; remapear uv radial
  const rg = rainbow.geometry.attributes;
  for (let i = 0; i < rg.position.count; i++) {
    const r = Math.hypot(rg.position.getX(i), rg.position.getY(i));
    rg.uv.setXY(i, 0, (r - 38) / 8);
  }
  rainbow.position.set(x, yBottom + 4, zWall + 40);
  rainbow.visible = false;
  group.add(rainbow);

  return { group, update, rainbow, rainbowMat, base };
}
