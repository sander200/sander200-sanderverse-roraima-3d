import * as THREE from 'three';

// Estilo cel-shading (tipo Zelda BotW / Pokémon Escarlata-Púrpura): degradado de 3 tonos, luz de borde y contorno.
let grad: THREE.DataTexture | null = null;
export function gradientMap() {
  if (grad) return grad;
  const d = new Uint8Array([90, 90, 90, 255, 175, 175, 175, 255, 255, 255, 255, 255]);
  grad = new THREE.DataTexture(d, 3, 1, THREE.RGBAFormat);
  grad.minFilter = grad.magFilter = THREE.NearestFilter; grad.generateMipmaps = false; grad.needsUpdate = true;
  return grad;
}
/** añade luz de borde suave (rim light) a un material toon */
export function addRim(m: THREE.Material, strength = 0.35, color = new THREE.Color(0xfff1dc)) {
  const prev = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    prev?.call(m, sh, r);
    sh.uniforms.uRim = { value: color.clone().multiplyScalar(strength) };
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uRim;')
      .replace('#include <opaque_fragment>', 'float rimF = pow(1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0), 3.0);\noutgoingLight += uRim * rimF;\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'rim' + strength;
  return m;
}
export function toon(color: number, opts: { rim?: number; emissive?: number; side?: THREE.Side } = {}) {
  const m = new THREE.MeshToonMaterial({ color, gradientMap: gradientMap(), side: opts.side ?? THREE.FrontSide });
  if (opts.emissive) m.emissive.setHex(opts.emissive);
  return addRim(m, opts.rim ?? 0.35) as THREE.MeshToonMaterial;
}
const outlineMats = new Map<number, THREE.ShaderMaterial>();
export function outlineMaterial(thick = 0.014) {
  let m = outlineMats.get(thick);
  if (!m) {
    m = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      vertexShader: `uniform float uT; void main(){
      #ifdef USE_INSTANCING
      vec4 mv = modelViewMatrix * instanceMatrix * vec4(position,1.);
      vec3 n = normalize(normalMatrix * mat3(instanceMatrix) * normal);
      #else
      vec4 mv = modelViewMatrix * vec4(position,1.);
      vec3 n = normalize(normalMatrix * normal);
      #endif
 mv.xyz += n * uT * clamp(-mv.z * 0.08, 1.0, 4.0); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: 'void main(){ gl_FragColor = vec4(0.09, 0.06, 0.06, 1.0); }',
      uniforms: { uT: { value: thick } },
    });
    outlineMats.set(thick, m);
  }
  return m;
}
/** contorno de casco invertido: añade a cada malla una copia por detrás */
export function addOutlines(root: THREE.Object3D, thick = 0.014, minSize = 0.03) {
  const list: THREE.Mesh[] = [];
  root.traverse(o => { const me = o as THREE.Mesh; if (me.isMesh && !me.userData.noOutline && !me.userData.isOutline) list.push(me); });
  for (const me of list) {
    me.geometry.computeBoundingSphere();
    if ((me.geometry.boundingSphere?.radius ?? 0) * Math.max(me.scale.x, me.scale.y, me.scale.z) < minSize) continue;
    const o = new THREE.Mesh(me.geometry, outlineMaterial(thick));
    o.userData.isOutline = true; o.castShadow = false;
    me.add(o);
  }
}

/** Convierte todo el escenario a cel-shading (conserva colores, vértices de color y shaders añadidos). */
export function toonifyScene(root: THREE.Object3D, outlines: boolean) {
  const cache = new Map<THREE.Material, THREE.Material>();
  const conv = (m: THREE.Material): THREE.Material => {
    if (!(m as THREE.MeshStandardMaterial).isMeshStandardMaterial) return m;
    let t = cache.get(m);
    if (!t) {
      const s = m as THREE.MeshStandardMaterial;
      const n = new THREE.MeshToonMaterial({
        color: s.color, vertexColors: s.vertexColors, gradientMap: gradientMap(), emissive: s.emissive, emissiveIntensity: s.emissiveIntensity,
        transparent: s.transparent, opacity: s.opacity, side: s.side, map: s.map,
      });
      n.onBeforeCompile = s.onBeforeCompile;
      addRim(n, 0.18);
      n.customProgramCacheKey = () => 'toon-' + s.uuid;
      t = n; cache.set(m, t);
      // mantener referencias vivas para quien anime el material original (p. ej. brillo de cristales)
      (s as any).__toon = n;
    }
    return t;
  };
  const outl: [THREE.Object3D, THREE.Object3D][] = [];
  root.traverse(o => {
    const me = o as THREE.Mesh;
    if (!me.isMesh || me.userData.isOutline) return;
    me.material = Array.isArray(me.material) ? me.material.map(conv) : conv(me.material);
    if (outlines && (me as THREE.InstancedMesh).isInstancedMesh && !me.userData.noOutline && !(me.material as THREE.Material).transparent) {
      const im = me as THREE.InstancedMesh;
      const o2 = new THREE.InstancedMesh(im.geometry, outlineMaterial(0.03), im.count);
      o2.instanceMatrix = im.instanceMatrix; o2.count = im.count; o2.userData.isOutline = true; o2.frustumCulled = im.frustumCulled;
      outl.push([im.parent ?? root, o2]);
    }
  });
  for (const [p, o] of outl) p.add(o);
}
