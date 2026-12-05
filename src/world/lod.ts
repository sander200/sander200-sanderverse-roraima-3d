import * as THREE from 'three';

export interface LODTierConfig {
  /** Geometria de alta qualidade (perto do jogador) */
  lod0Geo: THREE.BufferGeometry;
  lod0Mat: THREE.Material;
  /** Geometria simplificada de média distância (~25-35% dos triângulos) */
  lod1Geo: THREE.BufferGeometry;
  lod1Mat?: THREE.Material;
  /** Geometria ultra-leve / silhueta de longa distância (6-18 triângulos) */
  lod2Geo?: THREE.BufferGeometry;
  lod2Mat?: THREE.Material;
  /** Distâncias de transição [d0 (LOD0->LOD1), d1 (LOD1->LOD2), d2 (Cull)] */
  distances: [number, number, number];
  castShadow?: boolean;
  receiveShadow?: boolean;
  useColor?: boolean;
  noOutline?: boolean;
  name?: string;
}

export interface InstancedLODLayer {
  group: THREE.Group;
  capacity: number;
  count: number;
  setInstance: (index: number, matrix: THREE.Matrix4, color?: THREE.Color) => void;
  finalize: (actualCount: number) => void;
  updateCamera: (camX: number, camZ: number, distScale: number) => void;
  readonly stats: { lod0: number; lod1: number; lod2: number; culled: number };
}

/**
 * Cria uma camada instanciada com 3 níveis geométricos de Level of Detail (LOD0 / LOD1 / LOD2)
 * e frustum/distance culling sem alocações (zero-GC) no loop de renderização.
 */
export function createInstancedLOD(capacity: number, cfg: LODTierConfig): InstancedLODLayer {
  const group = new THREE.Group();
  if (cfg.name) group.name = cfg.name;

  const matrices = new Float32Array(capacity * 16);
  const posXZ = new Float32Array(capacity * 2);
  const colors = cfg.useColor ? new Float32Array(capacity * 3) : null;

  const mkMesh = (geo: THREE.BufferGeometry, mat: THREE.Material, castShadow: boolean, receiveShadow: boolean) => {
    const m = new THREE.InstancedMesh(geo, mat, capacity);
    m.count = 0;
    m.castShadow = castShadow;
    m.receiveShadow = receiveShadow;
    m.frustumCulled = false; // LOD já faz distância/culling espacial preciso
    if (cfg.noOutline) m.userData.noOutline = true;
    if (cfg.useColor) {
      m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 3), 3);
      m.instanceColor.setUsage(THREE.DynamicDrawUsage);
    }
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    group.add(m);
    return m;
  };

  const lod0 = mkMesh(cfg.lod0Geo, cfg.lod0Mat, !!cfg.castShadow, !!cfg.receiveShadow);
  const lod1 = mkMesh(cfg.lod1Geo, cfg.lod1Mat ?? cfg.lod0Mat, false, !!cfg.receiveShadow);
  const lod2 = cfg.lod2Geo
    ? mkMesh(cfg.lod2Geo, cfg.lod2Mat ?? cfg.lod1Mat ?? cfg.lod0Mat, false, false)
    : null;

  let actualCount = 0;
  const stats = { lod0: 0, lod1: 0, lod2: 0, culled: 0 };

  const copyInst = (
    srcIdx: number,
    dstMesh: THREE.InstancedMesh,
    dstIdx: number,
  ) => {
    const srcOff = srcIdx * 16;
    const dstOff = dstIdx * 16;
    const dstArr = dstMesh.instanceMatrix.array as Float32Array;
    for (let k = 0; k < 16; k++) dstArr[dstOff + k] = matrices[srcOff + k];
    if (colors && dstMesh.instanceColor) {
      const cSrc = srcIdx * 3;
      const cDst = dstIdx * 3;
      const cArr = dstMesh.instanceColor.array as Float32Array;
      cArr[cDst] = colors[cSrc];
      cArr[cDst + 1] = colors[cSrc + 1];
      cArr[cDst + 2] = colors[cSrc + 2];
    }
  };

  return {
    group,
    capacity,
    get count() { return actualCount; },
    stats,
    setInstance(index, matrix, color) {
      if (index < 0 || index >= capacity) return;
      const e = matrix.elements;
      const mOff = index * 16;
      for (let k = 0; k < 16; k++) matrices[mOff + k] = e[k];
      posXZ[index * 2] = e[12];
      posXZ[index * 2 + 1] = e[14];
      if (colors && color) {
        const cOff = index * 3;
        colors[cOff] = color.r;
        colors[cOff + 1] = color.g;
        colors[cOff + 2] = color.b;
      }
    },
    finalize(count) {
      actualCount = Math.min(count, capacity);
      // Inicializa no estado padrão próximo da origem até o primeiro updateCamera
      this.updateCamera(-34, 436, 1.0);
    },
    updateCamera(camX, camZ, distScale) {
      const d0 = cfg.distances[0] * distScale;
      const d1 = cfg.distances[1] * distScale;
      const d2 = cfg.distances[2] * distScale;
      const d0Sq = d0 * d0;
      const d1Sq = d1 * d1;
      const d2Sq = d2 * d2;

      let c0 = 0;
      let c1 = 0;
      let c2 = 0;
      let culled = 0;

      for (let i = 0; i < actualCount; i++) {
        const dx = posXZ[i * 2] - camX;
        const dz = posXZ[i * 2 + 1] - camZ;
        const dSq = dx * dx + dz * dz;
        if (dSq < d0Sq) {
          copyInst(i, lod0, c0++);
        } else if (dSq < d1Sq) {
          copyInst(i, lod1, c1++);
        } else if (lod2 && dSq < d2Sq) {
          copyInst(i, lod2, c2++);
        } else {
          culled++;
        }
      }

      lod0.count = c0;
      lod0.visible = c0 > 0;
      lod0.instanceMatrix.needsUpdate = true;
      if (lod0.instanceColor) lod0.instanceColor.needsUpdate = true;

      lod1.count = c1;
      lod1.visible = c1 > 0;
      lod1.instanceMatrix.needsUpdate = true;
      if (lod1.instanceColor) lod1.instanceColor.needsUpdate = true;

      if (lod2) {
        lod2.count = c2;
        lod2.visible = c2 > 0;
        lod2.instanceMatrix.needsUpdate = true;
        if (lod2.instanceColor) lod2.instanceColor.needsUpdate = true;
      }

      stats.lod0 = c0;
      stats.lod1 = c1;
      stats.lod2 = c2;
      stats.culled = culled;
    },
  };
}

/**
 * Gerenciador central de LOD para vegetação e rochas distantes.
 * Inclui governador adaptativo de frame-time para manter FPS estável em Android/mobile.
 */
export class LODController {
  private layers: InstancedLODLayer[] = [];
  private lastX = 1e9;
  private lastZ = 1e9;
  private timer = 0;
  private avgDt = 0.016;
  private adaptiveBias = 1.0;
  readonly baseScale: number;

  constructor(quality: 'alta' | 'baja') {
    // Em Android/baixa qualidade, encurta suavemente as distâncias LOD0/LOD1 para preservar taxa de quadros
    this.baseScale = quality === 'alta' ? 1.0 : 0.72;
  }

  register(layer: InstancedLODLayer) {
    this.layers.push(layer);
    return layer;
  }

  update(dt: number, camPos: THREE.Vector3) {
    const safeDt = Math.min(Math.max(dt, 0.004), 0.1);
    this.avgDt += (safeDt - this.avgDt) * 0.08;

    // Governador adaptativo: se FPS cair abaixo de ~42 FPS em mobile, reduz gradualmente o raio de alta malha
    const targetBias =
      this.avgDt > 0.028 ? 0.68 :
      this.avgDt > 0.023 ? 0.82 :
      this.avgDt < 0.018 ? 1.0 : this.adaptiveBias;
    this.adaptiveBias += (targetBias - this.adaptiveBias) * Math.min(1, safeDt * 1.2);

    this.timer += safeDt;
    const moved = Math.hypot(camPos.x - this.lastX, camPos.z - this.lastZ);
    if (moved < 3.5 && this.timer < 0.22) return;

    this.lastX = camPos.x;
    this.lastZ = camPos.z;
    this.timer = 0;

    const scale = this.baseScale * this.adaptiveBias;
    for (let i = 0; i < this.layers.length; i++) {
      this.layers[i].updateCamera(camPos.x, camPos.z, scale);
    }
  }

  getSummary() {
    let lod0 = 0, lod1 = 0, lod2 = 0, culled = 0;
    for (const l of this.layers) {
      lod0 += l.stats.lod0;
      lod1 += l.stats.lod1;
      lod2 += l.stats.lod2;
      culled += l.stats.culled;
    }
    return { lod0, lod1, lod2, culled, scale: +(this.baseScale * this.adaptiveBias).toFixed(2) };
  }
}
