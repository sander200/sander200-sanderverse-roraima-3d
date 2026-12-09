import * as THREE from 'three';

/**
 * Direção de arte Anime Semi-Realista 3D (inspirada em Final Fantasy VII Remake e Tales of Arise):
 * - Substitui cel-shading 2D e contornos pretos por materiais físicos PBR (MeshPhysicalMaterial / MeshStandardMaterial).
 * - Gera mapas procedurais em cache de rugosidade (roughnessMap) e relevo (bumpMap) por tipo de superfície.
 * - Mantém a assinatura pública (`toon`, `addRim`, `addOutlines`, `toonifyScene`) para compatibilidade total.
 */

export type SurfaceKind =
  | 'skin'
  | 'hair'
  | 'cloth'
  | 'leather'
  | 'wood'
  | 'stone'
  | 'foliage'
  | 'feather'
  | 'scale';

export interface SemiRealMatOptions {
  kind?: SurfaceKind;
  rim?: number;
  rimColor?: number;
  sss?: number;
  emissive?: number;
  emissiveIntensity?: number;
  roughness?: number;
  metalness?: number;
  clearcoat?: number;
  clearcoatRoughness?: number;
  sheen?: number;
  sheenRoughness?: number;
  sheenColor?: number;
  bumpScale?: number;
  side?: THREE.Side;
  transparent?: boolean;
  opacity?: number;
}

interface ProceduralMaps {
  bump: THREE.CanvasTexture;
  roughness: THREE.CanvasTexture;
}

const mapCache = new Map<SurfaceKind, ProceduralMaps>();

function hash2(x: number, y: number, seed: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

function createProceduralSurfaceMaps(kind: SurfaceKind): ProceduralMaps {
  const cached = mapCache.get(kind);
  if (cached) return cached;

  const size = 128;
  const bumpCanvas = document.createElement('canvas');
  const roughCanvas = document.createElement('canvas');
  bumpCanvas.width = bumpCanvas.height = size;
  roughCanvas.width = roughCanvas.height = size;

  const bCtx = bumpCanvas.getContext('2d')!;
  const rCtx = roughCanvas.getContext('2d')!;
  const bImg = bCtx.createImageData(size, size);
  const rImg = rCtx.createImageData(size, size);

  const seedMap: Record<SurfaceKind, number> = {
    skin: 11,
    hair: 23,
    cloth: 37,
    leather: 53,
    wood: 71,
    stone: 89,
    foliage: 103,
    feather: 127,
    scale: 149,
  };
  const seed = seedMap[kind];

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      const u = x / size;
      const v = y / size;
      const n1 = hash2(x, y, seed);
      const n2 = hash2(Math.floor(x / 2), Math.floor(y / 2), seed + 5);
      const n4 = hash2(Math.floor(x / 4), Math.floor(y / 4), seed + 13);

      let h = 0.5;
      let r = 0.6;

      switch (kind) {
        case 'skin': {
          // Micro-poros suaves e leve variação oleosa natural (estilo pele anime semi-realista)
          const pore = n1 * 0.25 + n2 * 0.45 + n4 * 0.3;
          h = 0.45 + pore * 0.22;
          r = 0.44 + pore * 0.16;
          break;
        }
        case 'hair': {
          // Fios direcionais finos para brilho sedoso contínuo
          const strand = Math.sin(u * Math.PI * 44 + n4 * 1.4) * 0.5 + 0.5;
          const fine = Math.sin(u * Math.PI * 96 + v * 6.0) * 0.5 + 0.5;
          h = 0.28 + strand * 0.48 + fine * 0.24;
          r = 0.26 + (1.0 - strand) * 0.22;
          break;
        }
        case 'cloth': {
          // Trama de algodão/linho visível de perto
          const warp = Math.sin(x * 1.57) * 0.5 + 0.5;
          const weft = Math.sin(y * 1.57) * 0.5 + 0.5;
          const weave = ((x + y) & 1) ? warp * 0.7 + weft * 0.3 : weft * 0.7 + warp * 0.3;
          h = 0.25 + weave * 0.55 + n2 * 0.2;
          r = 0.72 + (1.0 - weave) * 0.18 + n2 * 0.08;
          break;
        }
        case 'leather': {
          // Grão orgânico de couro tratado
          const cell = Math.sin(u * 38 + n4 * 3.0) * Math.cos(v * 38 + n2 * 2.5) * 0.5 + 0.5;
          h = 0.28 + cell * 0.52 + n1 * 0.2;
          r = 0.36 + (1.0 - cell) * 0.26 + n2 * 0.1;
          break;
        }
        case 'wood': {
          // Veios alongados de madeira tropical talhada
          const grain = Math.sin(u * Math.PI * 16 + Math.sin(v * Math.PI * 4) * 1.8 + n4 * 2.0) * 0.5 + 0.5;
          h = 0.2 + grain * 0.62 + n2 * 0.18;
          r = 0.56 + (1.0 - grain) * 0.26;
          break;
        }
        case 'stone': {
          // Arenito estratificado do Escudo Guayanês
          const strata = Math.sin(v * Math.PI * 18 + n4 * 2.5) * 0.5 + 0.5;
          h = 0.18 + strata * 0.42 + n2 * 0.25 + n1 * 0.15;
          r = 0.74 + n2 * 0.18 + (1.0 - strata) * 0.08;
          break;
        }
        case 'foliage': {
          // Nervura central e micro-veias botânicas com leve brilho ceroso
          const midrib = Math.exp(-Math.pow((u - 0.5) * 14, 2));
          const veins = Math.sin((v * 26 + Math.abs(u - 0.5) * 18) * Math.PI) * 0.5 + 0.5;
          h = 0.32 + midrib * 0.45 + veins * 0.18 + n2 * 0.05;
          r = 0.38 + (1.0 - veins) * 0.24 - midrib * 0.08;
          break;
        }
        case 'feather': {
          // Barbas diagonais de plumagem
          const barbs = Math.sin((u * 28 + Math.abs(v - 0.5) * 16) * Math.PI) * 0.5 + 0.5;
          h = 0.26 + barbs * 0.56 + n1 * 0.18;
          r = 0.48 + (1.0 - barbs) * 0.22;
          break;
        }
        case 'scale': {
          // Escamas sutis e brilhantes de réptil de tepuy
          const gx = (u * 14) % 1;
          const gy = (v * 14 + (Math.floor(u * 14) % 2) * 0.5) % 1;
          const d = Math.hypot(gx - 0.5, gy - 0.5);
          const sc = Math.max(0, 1.0 - d * 1.9);
          h = 0.22 + sc * 0.68 + n1 * 0.1;
          r = 0.22 + (1.0 - sc) * 0.34;
          break;
        }
      }

      const bv = Math.max(0, Math.min(255, Math.round(h * 255)));
      const rv = Math.max(0, Math.min(255, Math.round(r * 255)));
      bImg.data[i] = bImg.data[i + 1] = bImg.data[i + 2] = bv;
      bImg.data[i + 3] = 255;
      rImg.data[i] = rImg.data[i + 1] = rImg.data[i + 2] = rv;
      rImg.data[i + 3] = 255;
    }
  }

  bCtx.putImageData(bImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);

  const setup = (canvas: HTMLCanvasElement, repeat = 2) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat, repeat);
    tex.colorSpace = THREE.NoColorSpace;
    tex.needsUpdate = true;
    return tex;
  };

  const rep = kind === 'cloth' || kind === 'skin' ? 3 : kind === 'hair' ? 2 : 2;
  const maps: ProceduralMaps = {
    bump: setup(bumpCanvas, rep),
    roughness: setup(roughCanvas, rep),
  };
  mapCache.set(kind, maps);
  return maps;
}

export function getSurfaceMaps(kind: SurfaceKind): ProceduralMaps {
  return createProceduralSurfaceMaps(kind);
}

// Mantido por compatibilidade com imports existentes (não é mais usado para cel-shading em degraus).
let grad: THREE.DataTexture | null = null;
export function gradientMap() {
  if (grad) return grad;
  const d = new Uint8Array([120, 120, 120, 255, 195, 195, 195, 255, 255, 255, 255, 255]);
  grad = new THREE.DataTexture(d, 3, 1, THREE.RGBAFormat);
  grad.minFilter = grad.magFilter = THREE.LinearFilter;
  grad.generateMipmaps = false;
  grad.needsUpdate = true;
  return grad;
}

/**
 * Adiciona luz de contorno atmosférica suave (Fresnel rim) e leve envolvimento quente
 * de subsuperfície (pseudo-SSS) a materiais físicos PBR, sem quantização 2D.
 */
export function addRim(
  m: THREE.Material,
  strength = 0.28,
  color = new THREE.Color(0xffe7c2),
  sssStrength = 0,
) {
  const prev = m.onBeforeCompile;
  const prevKey = m.customProgramCacheKey?.bind(m);
  m.onBeforeCompile = (sh, r) => {
    prev?.call(m, sh, r);
    sh.uniforms.uRim = { value: color.clone().multiplyScalar(strength) };
    sh.uniforms.uSss = { value: new THREE.Color(0xff9a6c).multiplyScalar(sssStrength) };
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uRim;\nuniform vec3 uSss;')
      .replace(
        '#include <opaque_fragment>',
        `vec3 _vDir = normalize(vViewPosition);
         vec3 _nDir = normalize(normal);
         float _ndv = clamp(dot(_nDir, _vDir), 0.0, 1.0);
         float rimF = pow(1.0 - _ndv, 3.2);
         float sssWrap = pow(1.0 - _ndv, 1.8) * 0.45 + 0.12;
         outgoingLight += uRim * rimF + diffuseColor.rgb * uSss * sssWrap;
         #include <opaque_fragment>`,
      );
  };
  m.customProgramCacheKey = () =>
    `${prevKey ? prevKey() + '-' : ''}pbrRim-${strength.toFixed(2)}-${sssStrength.toFixed(2)}`;
  return m;
}

const KIND_DEFAULTS: Record<
  SurfaceKind,
  {
    roughness: number;
    metalness: number;
    bumpScale: number;
    sheen: number;
    sheenRoughness: number;
    sheenColor: number;
    clearcoat: number;
    clearcoatRoughness: number;
    rim: number;
    sss: number;
    envMapIntensity: number;
  }
> = {
  skin: {
    roughness: 0.56,
    metalness: 0.0,
    bumpScale: 0.005,
    sheen: 0.24,
    sheenRoughness: 0.65,
    sheenColor: 0xffc6a6,
    clearcoat: 0.06,
    clearcoatRoughness: 0.55,
    rim: 0.24,
    sss: 0.26,
    envMapIntensity: 0.85,
  },
  hair: {
    roughness: 0.36,
    metalness: 0.04,
    bumpScale: 0.014,
    sheen: 0.42,
    sheenRoughness: 0.42,
    sheenColor: 0xffe4c4,
    clearcoat: 0.22,
    clearcoatRoughness: 0.38,
    rim: 0.32,
    sss: 0.06,
    envMapIntensity: 1.05,
  },
  cloth: {
    roughness: 0.84,
    metalness: 0.0,
    bumpScale: 0.014,
    sheen: 0.48,
    sheenRoughness: 0.78,
    sheenColor: 0xf6ead6,
    clearcoat: 0.0,
    clearcoatRoughness: 1.0,
    rim: 0.16,
    sss: 0.05,
    envMapIntensity: 0.72,
  },
  leather: {
    roughness: 0.44,
    metalness: 0.06,
    bumpScale: 0.012,
    sheen: 0.12,
    sheenRoughness: 0.55,
    sheenColor: 0xd9c2a3,
    clearcoat: 0.18,
    clearcoatRoughness: 0.42,
    rim: 0.2,
    sss: 0.0,
    envMapIntensity: 0.95,
  },
  wood: {
    roughness: 0.68,
    metalness: 0.02,
    bumpScale: 0.02,
    sheen: 0.08,
    sheenRoughness: 0.7,
    sheenColor: 0xe6c79c,
    clearcoat: 0.1,
    clearcoatRoughness: 0.5,
    rim: 0.14,
    sss: 0.0,
    envMapIntensity: 0.82,
  },
  stone: {
    roughness: 0.86,
    metalness: 0.02,
    bumpScale: 0.024,
    sheen: 0.0,
    sheenRoughness: 1.0,
    sheenColor: 0xffffff,
    clearcoat: 0.0,
    clearcoatRoughness: 1.0,
    rim: 0.1,
    sss: 0.0,
    envMapIntensity: 0.7,
  },
  foliage: {
    roughness: 0.52,
    metalness: 0.0,
    bumpScale: 0.012,
    sheen: 0.28,
    sheenRoughness: 0.62,
    sheenColor: 0xd9f5a8,
    clearcoat: 0.12,
    clearcoatRoughness: 0.46,
    rim: 0.22,
    sss: 0.22,
    envMapIntensity: 0.9,
  },
  feather: {
    roughness: 0.58,
    metalness: 0.04,
    bumpScale: 0.012,
    sheen: 0.52,
    sheenRoughness: 0.48,
    sheenColor: 0xffe8c7,
    clearcoat: 0.08,
    clearcoatRoughness: 0.45,
    rim: 0.26,
    sss: 0.1,
    envMapIntensity: 0.92,
  },
  scale: {
    roughness: 0.28,
    metalness: 0.14,
    bumpScale: 0.016,
    sheen: 0.18,
    sheenRoughness: 0.35,
    sheenColor: 0xaef5dc,
    clearcoat: 0.45,
    clearcoatRoughness: 0.22,
    rim: 0.3,
    sss: 0.06,
    envMapIntensity: 1.15,
  },
};

/**
 * Cria um material físico semi-realista (MeshPhysicalMaterial) com mapas procedurais
 * de rugosidade, relevo (bump), brilho especular suave e rim/SSS atmosférico.
 */
export function toon(color: number, opts: SemiRealMatOptions = {}): THREE.MeshPhysicalMaterial {
  const kind: SurfaceKind = opts.kind ?? 'cloth';
  const preset = KIND_DEFAULTS[kind];
  const maps = createProceduralSurfaceMaps(kind);

  const m = new THREE.MeshPhysicalMaterial({
    color,
    roughness: opts.roughness ?? preset.roughness,
    metalness: opts.metalness ?? preset.metalness,
    roughnessMap: maps.roughness,
    bumpMap: maps.bump,
    bumpScale: opts.bumpScale ?? preset.bumpScale,
    sheen: opts.sheen ?? preset.sheen,
    sheenRoughness: opts.sheenRoughness ?? preset.sheenRoughness,
    sheenColor: new THREE.Color(opts.sheenColor ?? preset.sheenColor),
    clearcoat: opts.clearcoat ?? preset.clearcoat,
    clearcoatRoughness: opts.clearcoatRoughness ?? preset.clearcoatRoughness,
    envMapIntensity: preset.envMapIntensity,
    side: opts.side ?? THREE.FrontSide,
    transparent: opts.transparent ?? false,
    opacity: opts.opacity ?? 1,
  });

  if (opts.emissive !== undefined) {
    m.emissive.setHex(opts.emissive);
    m.emissiveIntensity = opts.emissiveIntensity ?? 0.35;
  }

  const rimStrength = opts.rim ?? preset.rim;
  const sssStrength = opts.sss ?? preset.sss;
  if (rimStrength > 0 || sssStrength > 0) {
    addRim(
      m,
      rimStrength,
      new THREE.Color(opts.rimColor ?? 0xffe7c2),
      sssStrength,
    );
  }
  return m;
}

/**
 * Desativado intencionalmente na direção de arte Anime Semi-Realista 3D:
 * sem contornos pretos 2D; a silhueta se destaca por iluminação física, AO e rim light.
 */
export function outlineMaterial(_thick = 0.014) {
  return new THREE.MeshStandardMaterial({ visible: false });
}

export function addOutlines(_root: THREE.Object3D, _thick = 0.014, _minSize = 0.03) {
  // No-op: direção de arte Semi-Realista 3D não usa contornos pretos invertidos.
}

/**
 * Normaliza qualquer material legado MeshToonMaterial na cena para MeshStandardMaterial PBR
 * e remove eventuais malhas de contorno 2D.
 */
export function toonifyScene(root: THREE.Object3D, _outlines = false) {
  const stoneMaps = createProceduralSurfaceMaps('stone');
  const toRemove: THREE.Object3D[] = [];

  root.traverse(o => {
    const me = o as THREE.Mesh;
    if (!me.isMesh) return;
    if (me.userData.isOutline) {
      toRemove.push(me);
      return;
    }
    const upgrade = (mat: THREE.Material): THREE.Material => {
      if ((mat as THREE.MeshToonMaterial).isMeshToonMaterial) {
        const tm = mat as THREE.MeshToonMaterial;
        return new THREE.MeshStandardMaterial({
          color: tm.color,
          map: tm.map,
          vertexColors: tm.vertexColors,
          emissive: tm.emissive,
          emissiveIntensity: tm.emissiveIntensity,
          transparent: tm.transparent,
          opacity: tm.opacity,
          side: tm.side,
          roughness: 0.72,
          metalness: 0.04,
          roughnessMap: stoneMaps.roughness,
          bumpMap: stoneMaps.bump,
          bumpScale: 0.012,
        });
      }
      return mat;
    };
    me.material = Array.isArray(me.material) ? me.material.map(upgrade) : upgrade(me.material);
  });

  for (const obj of toRemove) obj.parent?.remove(obj);
}
