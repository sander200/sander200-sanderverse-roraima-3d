import * as THREE from 'three';
import * as BufferGeometryUtils from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { heightAt, slopeAt, mesaInfo } from './terrain';
import { mulberry32 } from './noise';
import { MESAS, WATER_Y, RIVER } from './layout';
import { SUMMIT } from './summit';
import type { LODController } from './lod';

export interface LandmarkBlocker {
  x: number;
  z: number;
  r: number;
}

export interface ScenicViewpoint {
  id: string;
  x: number;
  z: number;
  lookAt: [number, number, number];
  /** Hora ideal do dia (0-24) para destacar o cenário */
  idealHour: number;
  icon: string;
  name: { 'pt-BR': string; 'es-VE': string; 'en-US': string };
  subtitle: { 'pt-BR': string; 'es-VE': string; 'en-US': string };
}

/** Trilha icônica de faixa dupla da Gran Sabana levando o olhar diretamente ao paredão do Monte Roraima (Ref. Fotos 4 e 6) */
export const GRAN_SABANA_TRACK: [number, number][] = [
  [-22, 206],
  [-15, 182],
  [-7, 158],
  [2, 134],
  [12, 108],
  [18, 82],
  [23, 56],
  [29, 28],
  [36, 0],
  [44, -30],
  [52, -60],
];

/** Passo rochoso raso do Rio Tek / Kukenán com seixos brilhantes e corredeiras rumo ao Roraima (Ref. Foto 9) */
export const RIO_TEK_FORD = { x: 15, z: 120 };

/**
 * Calcula dinamicamente um promontório dramático na borda sul-sudeste do topo do Roraima ("La Ventana" — Ref. Fotos 5 e 7)
 * exatamente sobre o precipício com vista aberta para o Mar de Nuvens.
 */
export function computeLaVentanaPoint(): { x: number; z: number; outX: number; outZ: number } {
  const m = MESAS[0];
  const base = SUMMIT.entry;
  // Caminha em direção ao sul-sudeste (fora do platô) até encostar na borda do precipício (s ≈ 0.90)
  const dirX = 0.22;
  const dirZ = 0.975;
  let bestX = base.x;
  let bestZ = base.z;
  for (let step = 0; step < 120; step++) {
    const tx = base.x + dirX * step * 1.4;
    const tz = base.z + dirZ * step * 1.4;
    const mi = mesaInfo(tx, tz);
    if (mi.s < 0.92 && heightAt(tx, tz) > m.h - 8) {
      bestX = tx;
      bestZ = tz;
    } else if (mi.s >= 0.92) {
      break;
    }
  }
  return { x: bestX, z: bestZ, outX: dirX, outZ: dirZ };
}

/** Gera a lista dos 7 cenários icônicos inspirados nas fotografias de referência de Canaima & Roraima */
export function getScenicViewpoints(fx: number, wallZ: number): ScenicViewpoint[] {
  const bridgeX = fx - 1.5;
  const bridgeZ = wallZ + 44;
  const mushroom = SUMMIT.mushroom;
  const ventana = computeLaVentanaPoint();
  const crystals = SUMMIT.crystals;

  return [
    {
      id: 'ponte_ruinas',
      x: bridgeX - 0.8,
      z: bridgeZ + 17.5,
      lookAt: [bridgeX + 1.2, 11.5, wallZ + 8],
      idealHour: 10.6,
      icon: '🏛️',
      name: {
        'pt-BR': 'Ponte das Ruínas & Garganta',
        'es-VE': 'Puente de las Ruinas y Garganta',
        'en-US': 'Ruined Bridge & Waterfall Gorge',
      },
      subtitle: {
        'pt-BR': 'Arco de pedra quebrado, relevos antigos e rio de seixos',
        'es-VE': 'Arco de piedra roto, relieves antiguos y río de guijarros',
        'en-US': 'Collapsed mossy arch, carved cliff ruins & cobble stream',
      },
    },
    {
      id: 'cachoeira_terracos',
      x: fx - 11.5,
      z: wallZ + 33.5,
      lookAt: [fx + 1.5, 17.5, wallZ + 6],
      idealHour: 11.2,
      icon: '💦',
      name: {
        'pt-BR': 'Cachoeira & Terraços de Musgo',
        'es-VE': 'Cascada y Terrazas de Musgo',
        'en-US': 'Moss Terrace Waterfall',
      },
      subtitle: {
        'pt-BR': 'Véus múltiplos, degraus musgosos e poza tropical',
        'es-VE': 'Múltiples velos, terrazas musgosas y poza tropical',
        'en-US': 'Multi-veil cascade, wet moss steps & jungle plunge pool',
      },
    },
    {
      id: 'rio_tek',
      x: RIO_TEK_FORD.x + 5.5,
      z: RIO_TEK_FORD.z + 18.5,
      lookAt: [MESAS[0].x - 10, 74, MESAS[0].z + MESAS[0].rz],
      idealHour: 15.8,
      icon: '🏞️',
      name: {
        'pt-BR': 'Passo do Rio Tek (Vista Roraima)',
        'es-VE': 'Paso del Río Tek (Vista Roraima)',
        'en-US': 'Río Tek Rocky Ford',
      },
      subtitle: {
        'pt-BR': 'Seixos molhados, corredeiras claras e tepuy ao fundo',
        'es-VE': 'Guijarros húmedos, rápidos claros y el tepuy al fondo',
        'en-US': 'Glistening river cobbles, riffles & Roraima silhouette',
      },
    },
    {
      id: 'trilha_sabana',
      x: -14.5,
      z: 180.0,
      lookAt: [MESAS[0].x - 6, 68, MESAS[0].z + MESAS[0].rz],
      idealHour: 16.9,
      icon: '🛤️',
      name: {
        'pt-BR': 'Trilha da Gran Sabana & Roraima',
        'es-VE': 'Sendero de la Gran Sabana y Roraima',
        'en-US': 'Gran Sabana Twin-Track Trail',
      },
      subtitle: {
        'pt-BR': 'Estrada arenosa dupla rumo à proa iluminada do tepuy',
        'es-VE': 'Camino arenoso doble hacia la proa iluminada del tepuy',
        'en-US': 'Winding ochre twin-rut road toward sunlit Roraima cliffs',
      },
    },
    {
      id: 'pedra_cogumelo',
      x: mushroom.x - 11.0,
      z: mushroom.z + 11.5,
      lookAt: [mushroom.x, heightAt(mushroom.x, mushroom.z) + 4.4, mushroom.z],
      idealHour: 11.8,
      icon: '🍄',
      name: {
        'pt-BR': 'Pedra Cogumelo (Cume)',
        'es-VE': 'Roca Hongo (Cumbre)',
        'en-US': 'Mushroom Rock (Summit)',
      },
      subtitle: {
        'pt-BR': 'Monólito estratificado, poças-espelho e bromélias',
        'es-VE': 'Monolito estratificado, charcos espejo y bromelias',
        'en-US': 'Eroded sandstone monolith, mirror puddles & bromeliads',
      },
    },
    {
      id: 'la_ventana',
      x: ventana.x - ventana.outX * 8.5,
      z: ventana.z - ventana.outZ * 8.5,
      lookAt: [ventana.x + ventana.outX * 65, heightAt(ventana.x, ventana.z) - 24, ventana.z + ventana.outZ * 65],
      idealHour: 9.2,
      icon: '☁️',
      name: {
        'pt-BR': 'La Ventana — Mar de Nuvens',
        'es-VE': 'La Ventana — Mar de Nubes',
        'en-US': 'La Ventana — Sea of Clouds',
      },
      subtitle: {
        'pt-BR': 'Abismo vertical ocre sobre o tapete de nuvens',
        'es-VE': 'Abismo vertical ocre sobre el manto de nubes',
        'en-US': 'Jagged summit precipice overlooking billowing cloud sea',
      },
    },
    {
      id: 'jacuzzis_cristais',
      x: crystals.x - 14.5,
      z: crystals.z + 13.5,
      lookAt: [crystals.x + 2.0, heightAt(crystals.x, crystals.z) + 1.2, crystals.z - 2.0],
      idealHour: 13.5,
      icon: '💎',
      name: {
        'pt-BR': 'Jacuzzis & Cristais Rosados',
        'es-VE': 'Jacuzzis y Cristales Rosados',
        'en-US': 'Pink Quartz Jacuzzis',
      },
      subtitle: {
        'pt-BR': 'Areia de quartzo rosa, cascatas ferruginosas e flores',
        'es-VE': 'Arena de cuarzo rosado, cascadas ocres y flores',
        'en-US': 'Rose-quartz sand pools, rust-orange ledges & orange flora',
      },
    },
    {
      id: 'pantanal_barbara',
      x: -57.5,
      z: 392.5,
      lookAt: [-68.0, heightAt(-68.0, 386.0) + 1.6, 386.0],
      idealHour: 17.6,
      icon: '🕯️',
      name: {
        'pt-BR': 'Pantanal de Doña Bárbara',
        'es-VE': 'Pantanal de Doña Bárbara',
        'en-US': "Doña Bárbara's Marsh Sanctuary",
      },
      subtitle: {
        'pt-BR': 'Altar de velas, brebajes de mando e selva de sigilo',
        'es-VE': 'Altar de velas, brebajes de mando y maleza de sigilo',
        'en-US': 'Candlelit marsh altar, herbal brews & stealth thickets',
      },
    },
    {
      id: 'arena_caiman',
      x: 64.0,
      z: -120.0,
      lookAt: [76.0, heightAt(76.0, -128.0) + 1.8, -128.0],
      idealHour: 16.4,
      icon: '⚔️',
      name: {
        'pt-BR': 'Emboscada de Caimán (Isla Ratón)',
        'es-VE': 'Emboscada de Caimán (Isla Ratón)',
        'en-US': "Caimán's Ambush (Isla Ratón)",
      },
      subtitle: {
        'pt-BR': 'Duelo tático MOBA com sigilo, habilidades de terreno e chefe',
        'es-VE': 'Duelo táctico MOBA con sigilo, poderes de terreno y jefe',
        'en-US': 'Tactical MOBA duel with stealth bushes, terrain skills & boss',
      },
    },
  ];
}

/**
 * Constrói os grandes cenários físicos de referência integrados ao mundo aberto de Canaima:
 * 1) Ponte de Pedra Antiga Quebrada + Muralha Esculpida + Vinhas + Leito de Seixos na Garganta da Cachoeira (Img 1 & 2)
 * 2) Passo Rochoso Raso do Rio Tek / Kukenán com seixos molhados e corredeiras (Img 9)
 * 3) Detalhes de superfície da Trilha de Faixa Dupla da Gran Sabana e bordas de capim dourado (Img 4 & 6)
 */
export function buildCanaimaLandmarks(
  fx: number,
  wallZ: number,
  quality: 'alta' | 'baja',
  _lod?: LODController,
) {
  const group = new THREE.Group();
  group.name = 'CanaimaLandmarks';
  const blockers: LandmarkBlocker[] = [];
  const rnd = mulberry32(20261205);
  const dummy = new THREE.Object3D();
  const col = new THREE.Color();

  // Materiais PBR compartilhados com contraste claro de rugosidade (rocha molhada vs pedra esculpida vs musgo)
  const ancientStoneMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.78,
    metalness: 0.04,
    vertexColors: true,
    flatShading: false,
  });

  const wetCobbleMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.19,
    metalness: 0.05,
    clearcoat: 0.92,
    clearcoatRoughness: 0.14,
    reflectivity: 0.85,
  });

  const vineLeafMat = new THREE.MeshStandardMaterial({
    color: 0x26591e,
    roughness: 0.62,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });

  const fernMat = new THREE.MeshStandardMaterial({
    color: 0x2c6b20,
    roughness: 0.56,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });

  // Helper para criar blocos megalíticos desgastados com musgo no topo e micro-relevo orgânico
  const makeStoneBlock = (
    w: number,
    h: number,
    d: number,
    ox: number,
    oy: number,
    oz: number,
    rotX = 0,
    rotY = 0,
    rotZ = 0,
    mossBias = 0.5,
    fractureSide = 0, // -1 quebra na esquerda, +1 quebra na direita
  ) => {
    const g = new THREE.BoxGeometry(w, h, d, 5, 4, 4);
    const p = g.attributes.position as THREE.BufferAttribute;
    const cols = new Float32Array(p.count * 3);
    const cBase = new THREE.Color(0x4f4940);
    const cDark = new THREE.Color(0x282623);
    const cMoss = new THREE.Color(0x2d541e);
    const cWarm = new THREE.Color(0x70614f);
    const tmp = new THREE.Color();

    for (let i = 0; i < p.count; i++) {
      let vx = p.getX(i), vy = p.getY(i), vz = p.getZ(i);
      const nx = vx / Math.max(0.01, w * 0.5);
      const ny = vy / Math.max(0.01, h * 0.5);

      // Chanfro e desgaste natural nas arestas
      const edgeWear = Math.sin(vx * 2.1 + oy) * Math.cos(vz * 2.3 - ox) * 0.14 + Math.sin(vy * 3.2 + vx) * 0.08;
      vx += edgeWear * (Math.abs(nx) > 0.6 ? 1.1 : 0.4);
      vy += Math.sin(vx * 1.9 + vz * 2.4) * 0.08;
      vz += Math.cos(vx * 2.2 - vy * 2.7) * 0.10;

      // Borda irregular quebrada no vão central da ponte
      if (fractureSide !== 0 && nx * fractureSide > 0.45) {
        const jag = Math.sin(vy * 3.6 + vz * 2.8) * 0.72 + Math.cos(vz * 4.5 - vy * 2.1) * 0.45;
        vx += fractureSide * jag;
        if (ny < 0.2) vx -= fractureSide * (0.3 - ny) * 0.85; // beiral quebrado saliente no topo
      }

      p.setXYZ(i, vx, vy, vz);

      // Cor de vértice: pedra cinza-castanha úmida, fendas escuras e musgo denso na face superior
      const grain = 0.5 + 0.5 * Math.sin(vx * 2.7 + vy * 3.1 + vz * 2.2);
      tmp.copy(cDark).lerp(cBase, 0.38 + grain * 0.45).lerp(cWarm, Math.max(0, ny) * 0.25);
      const topMoss = Math.max(0, ny - 0.15) * mossBias * (0.55 + 0.45 * Math.sin(vx * 1.6 - vz * 1.8));
      tmp.lerp(cMoss, Math.min(0.86, topMoss));
      cols[i * 3] = tmp.r;
      cols[i * 3 + 1] = tmp.g;
      cols[i * 3 + 2] = tmp.b;
    }

    g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    if (rotX) g.rotateX(rotX);
    if (rotY) g.rotateY(rotY);
    if (rotZ) g.rotateZ(rotZ);
    g.translate(ox, oy, oz);
    g.computeVertexNormals();
    return g.toNonIndexed();
  };

  // =========================================================================
  // 1) PONTE DE PEDRA QUEBRADA, RUÍNAS ESCULPIDAS E GARGANTA DE SEIXOS (IMG 2)
  // =========================================================================
  const bridgeX = fx - 1.5;
  const bridgeZ = wallZ + 44;
  const bridgeGroup = new THREE.Group();
  bridgeGroup.name = 'BrokenStoneBridgeAndRuins';
  bridgeGroup.position.set(bridgeX, 0, bridgeZ);
  group.add(bridgeGroup);

  const bridgeParts: THREE.BufferGeometry[] = [];

  // A) Ala Esquerda da Ponte (arco robusto subindo da parede esquerda e quebrando abruptamente antes do centro)
  bridgeParts.push(
    // Pilar esquerdo na margem
    makeStoneBlock(4.4, 8.2, 5.2, -11.4, 3.2, 0.0, 0, 0.06, -0.04, 0.72),
    // Contraforte rochoso lateral esquerdo
    makeStoneBlock(6.2, 10.5, 7.6, -15.2, 4.2, 1.2, 0, -0.1, 0.05, 0.85),
    // Arco inferior esquerdo inclinado rumo ao centro
    makeStoneBlock(6.6, 2.3, 4.4, -7.2, 6.2, 0.0, 0, 0.02, 0.24, 0.65, 1),
    // Laje superior do tabuleiro esquerdo (cantilever quebrado com aresta saliente)
    makeStoneBlock(9.4, 1.4, 4.7, -8.2, 8.0, 0.0, 0, 0.02, 0.14, 0.92, 1),
    // Parapeito de pedra na borda esquerda
    makeStoneBlock(7.8, 0.85, 0.8, -8.9, 8.95, 1.9, 0, 0.02, 0.14, 0.88, 1),
    makeStoneBlock(7.4, 0.85, 0.8, -9.1, 8.95, -1.9, 0, 0.02, 0.14, 0.88, 1),
  );

  // B) Ala Direita da Ponte (arco maior com abertura sombreada sob o vão e borda quebrada à esquerda)
  bridgeParts.push(
    // Pilar principal direito (borda da água)
    makeStoneBlock(4.2, 8.8, 5.4, 5.6, 3.6, 0.0, 0, -0.05, 0.03, 0.68, -1),
    // Base do arco direito na margem rochosa
    makeStoneBlock(5.8, 9.4, 6.8, 13.6, 3.9, 0.5, 0, 0.08, -0.04, 0.82),
    // Vão superior direito do arco (ponte sobre nicho sombreado com samambaias embaixo)
    makeStoneBlock(8.6, 2.2, 4.6, 9.4, 7.4, 0.0, 0, -0.02, -0.11, 0.82, -1),
    // Tabuleiro superior direito com ponta quebrada voltada para o abismo da cachoeira
    makeStoneBlock(10.4, 1.35, 4.8, 8.2, 8.45, 0.0, 0, -0.02, -0.08, 0.95, -1),
    // Parapeito direito
    makeStoneBlock(8.8, 0.8, 0.78, 9.2, 9.3, 1.95, 0, -0.02, -0.08, 0.92, -1),
    makeStoneBlock(8.4, 0.8, 0.78, 9.4, 9.3, -1.95, 0, -0.02, -0.08, 0.92, -1),
  );

  // C) Muralha Antiga Esculpida em Degraus na Falésia Direita (com relevos circulares e geométricos — Ref. Foto 2)
  const ruinBaseX = 13.8;
  const ruinBaseZ = -5.8;
  bridgeParts.push(
    // Base escalonada da muralha
    makeStoneBlock(9.2, 5.2, 3.6, ruinBaseX + 1.0, 9.2, ruinBaseZ, 0, -0.42, 0, 0.55),
    makeStoneBlock(7.2, 3.6, 3.2, ruinBaseX + 2.4, 13.0, ruinBaseZ - 0.6, 0, -0.42, 0, 0.65),
    makeStoneBlock(4.8, 3.2, 2.9, ruinBaseX + 3.8, 15.8, ruinBaseZ - 1.1, 0, -0.42, 0, 0.75),
    // Pilastra vertical direita da ruína com sulcos
    makeStoneBlock(2.4, 11.4, 3.4, ruinBaseX + 5.2, 12.2, ruinBaseZ - 1.5, 0, -0.42, 0, 0.45),
    // Frisos horizontais em relevo
    makeStoneBlock(8.2, 0.62, 0.55, ruinBaseX + 1.2, 10.6, ruinBaseZ + 1.75, 0, -0.42, 0, 0.30),
    makeStoneBlock(6.4, 0.56, 0.55, ruinBaseX + 2.5, 13.4, ruinBaseZ + 1.1, 0, -0.42, 0, 0.30),
  );

  // Anel megalítico esculpido em relevo na parede direita (exatamente como o motivo circular da Foto 2)
  {
    const ring = new THREE.TorusGeometry(1.15, 0.24, 8, 18);
    ring.scale(1.15, 0.78, 0.7);
    const rp = ring.attributes.position as THREE.BufferAttribute;
    const rc = new Float32Array(rp.count * 3);
    for (let i = 0; i < rp.count; i++) {
      rc[i * 3] = 0.36; rc[i * 3 + 1] = 0.32; rc[i * 3 + 2] = 0.27;
    }
    ring.setAttribute('color', new THREE.BufferAttribute(rc, 3));
    ring.rotateY(-0.42);
    ring.translate(ruinBaseX + 0.4, 10.2, ruinBaseZ + 1.9);
    ring.computeVertexNormals();
    bridgeParts.push(ring.toNonIndexed());
  }

  // D) Boulders musgosos enquadrando as duas paredes laterais da garganta (como na Foto 2)
  const gorgeWalls: [number, number, number, number, number, number][] = [
    [-13.5, 2.2, 8.5, 6.2, 4.6, 5.4],
    [-12.2, 1.5, 14.5, 5.2, 3.4, 4.8],
    [12.8, 2.4, 7.8, 6.4, 4.8, 5.2],
    [13.4, 1.8, 14.2, 5.5, 3.6, 4.6],
    [-14.5, 8.2, -7.2, 6.8, 9.5, 6.5],
    [14.8, 7.6, -9.8, 6.6, 8.8, 6.2],
  ];
  for (const [gx, gy, gz, rx, ry, rz] of gorgeWalls) {
    const g = new THREE.DodecahedronGeometry(1, 2);
    const p = g.attributes.position as THREE.BufferAttribute;
    const cols = new Float32Array(p.count * 3);
    const cDark = new THREE.Color(0x212224);
    const cMoss = new THREE.Color(0x244f1c);
    const tmp = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const vx = p.getX(i), vy = p.getY(i), vz = p.getZ(i);
      const n = 1 + Math.sin(vx * 3.8 + gz) * 0.14 + Math.cos(vy * 4.2 - gx) * 0.10;
      p.setXYZ(i, vx * rx * n + gx, vy * ry * n + gy, vz * rz * n + gz);
      tmp.copy(cDark).lerp(cMoss, Math.max(0, vy) * 0.72);
      cols[i * 3] = tmp.r; cols[i * 3 + 1] = tmp.g; cols[i * 3 + 2] = tmp.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    g.computeVertexNormals();
    bridgeParts.push(g.toNonIndexed());
  }

  const bridgeMesh = new THREE.Mesh(BufferGeometryUtils.mergeGeometries(bridgeParts)!, ancientStoneMat);
  bridgeMesh.castShadow = true;
  bridgeMesh.receiveShadow = true;
  bridgeGroup.add(bridgeMesh);

  // Bloqueadores apenas nas pilastras laterais para o jogador poder caminhar pelo riacho de seixos e cruzar sob a ponte
  blockers.push(
    { x: bridgeX - 11.4, z: bridgeZ, r: 3.4 },
    { x: bridgeX + 5.6, z: bridgeZ, r: 2.6 },
    { x: bridgeX + 13.6, z: bridgeZ + 0.5, r: 3.8 },
  );

  // E) Cortinas de hera e cipós pendentes caindo das bordas da ponte quebrada e das ruínas (Ref. Foto 2)
  const vineLeafGeo = (() => {
    const g = new THREE.PlaneGeometry(0.46, 0.56, 1, 2);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i);
      if (y < -0.15) p.setX(i, p.getX(i) * 0.25); // ponta de folha de hera
    }
    g.computeVertexNormals();
    return g;
  })();
  const maxVineLeaves = quality === 'alta' ? 420 : 210;
  const vineLeaves = new THREE.InstancedMesh(vineLeafGeo, vineLeafMat, maxVineLeaves);
  vineLeaves.castShadow = true;
  vineLeaves.receiveShadow = true;
  let vl = 0;
  const vineAnchors: [number, number, number, number][] = [
    // [x, yTop, z, dropLength]
    [4.4, 8.9, 2.35, 5.4],
    [5.6, 8.95, 2.4, 6.2],
    [7.2, 8.8, 2.35, 4.6],
    [8.8, 8.6, 2.3, 3.8],
    [10.2, 8.5, 2.25, 3.2],
    [-4.3, 8.4, 2.25, 4.8],
    [-5.8, 8.3, 2.3, 3.6],
    [-7.4, 8.2, 2.2, 2.9],
    [13.4, 14.5, -3.9, 5.8],
    [15.2, 16.5, -4.4, 6.4],
    [4.8, 8.9, -2.3, 4.8],
    [-4.6, 8.3, -2.2, 4.1],
  ];
  for (const [ax, ay, az, len] of vineAnchors) {
    const steps = Math.max(8, Math.floor(len * (quality === 'alta' ? 5.2 : 2.8)));
    for (let s = 0; s < steps && vl < maxVineLeaves; s++) {
      const u = s / steps;
      const sway = Math.sin(u * 5.2 + ax) * 0.28;
      dummy.position.set(
        ax + sway + (rnd() - 0.5) * 0.42,
        ay - u * len,
        az + (rnd() - 0.5) * 0.35,
      );
      dummy.rotation.set(
        (rnd() - 0.5) * 0.65,
        rnd() * Math.PI * 2,
        (rnd() - 0.5) * 0.75,
      );
      const sc = (0.75 + rnd() * 0.85) * (1.0 - u * 0.22);
      dummy.scale.setScalar(sc);
      dummy.updateMatrix();
      col.setHSL(0.28 + (rnd() - 0.5) * 0.04, 0.52 + rnd() * 0.14, 0.22 + rnd() * 0.16);
      vineLeaves.setMatrixAt(vl, dummy.matrix);
      vineLeaves.setColorAt(vl, col);
      vl++;
    }
  }
  vineLeaves.count = vl;
  vineLeaves.instanceMatrix.needsUpdate = true;
  if (vineLeaves.instanceColor) vineLeaves.instanceColor.needsUpdate = true;
  bridgeGroup.add(vineLeaves);

  // F) Samambaias tropicais exuberantes sob o arco direito e nas pedras úmidas da garganta (Ref. Foto 2)
  const fernGeo = (() => {
    const parts: THREE.BufferGeometry[] = [];
    for (let k = 0; k < 7; k++) {
      const a = (k / 7) * Math.PI * 2;
      const frond = new THREE.PlaneGeometry(0.42, 1.55, 1, 4);
      const fp = frond.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < fp.count; i++) {
        const v = (fp.getY(i) + 0.775) / 1.55;
        fp.setX(i, fp.getX(i) * Math.sin(v * Math.PI) * 1.1);
        fp.setZ(i, v * v * 0.55); // arqueamento natural da folha
      }
      frond.translate(0, 0.78, 0);
      frond.rotateX(0.55);
      frond.rotateY(a);
      frond.computeVertexNormals();
      parts.push(frond.toNonIndexed());
    }
    return BufferGeometryUtils.mergeGeometries(parts)!;
  })();
  const fernSpots: [number, number, number, number][] = [
    [6.8, 1.4, 3.2, 1.45],
    [8.6, 1.8, 2.2, 1.75],
    [10.2, 1.6, 4.4, 1.35],
    [5.8, 0.9, 6.2, 1.15],
    [-6.4, 0.8, 6.8, 1.25],
    [-8.5, 1.3, 4.2, 1.55],
    [2.8, 0.35, 12.6, 0.92],
    [-4.2, 0.45, 13.8, 0.98],
    [4.6, 0.55, 15.6, 1.05],
    [13.0, 12.2, -3.5, 1.45],
  ];
  const gorgeFerns = new THREE.InstancedMesh(fernGeo, fernMat, fernSpots.length);
  gorgeFerns.castShadow = true;
  gorgeFerns.receiveShadow = true;
  fernSpots.forEach(([fx0, fy0, fz0, sc], i) => {
    dummy.position.set(fx0, fy0, fz0);
    dummy.rotation.set(0, rnd() * Math.PI * 2, 0);
    dummy.scale.setScalar(sc);
    dummy.updateMatrix();
    gorgeFerns.setMatrixAt(i, dummy.matrix);
  });
  gorgeFerns.instanceMatrix.needsUpdate = true;
  bridgeGroup.add(gorgeFerns);

  // G) Árvore de copa exuberante e tronco retorcido emergindo acima das ruínas direitas (silhueta da Foto 2)
  {
    const barkMat = new THREE.MeshStandardMaterial({ color: 0x4a3423, roughness: 0.92 });
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(12.2, 11.2, -5.2),
      new THREE.Vector3(10.8, 15.2, -5.8),
      new THREE.Vector3(11.6, 19.4, -4.9),
      new THREE.Vector3(9.4, 22.8, -3.8),
    ]);
    const trunk = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.52, 7, false), barkMat);
    trunk.castShadow = true;
    bridgeGroup.add(trunk);

    const crownMat = new THREE.MeshStandardMaterial({ color: 0x24561c, roughness: 0.72 });
    const crownSpots: [number, number, number, number][] = [
      [9.4, 23.2, -3.6, 3.8],
      [12.4, 21.6, -5.2, 3.4],
      [7.2, 22.0, -4.4, 3.0],
      [15.6, 18.8, -2.5, 3.2],
    ];
    for (const [cx, cy, cz, cr] of crownSpots) {
      const cMesh = new THREE.Mesh(new THREE.DodecahedronGeometry(cr, 1), crownMat);
      cMesh.scale.set(1.25, 0.78, 1.15);
      cMesh.position.set(cx, cy, cz);
      cMesh.castShadow = true;
      bridgeGroup.add(cMesh);
    }
  }

  // H) Leito Raso de Seixos Molhados e Brilhantes na Garganta + Passo do Rio Tek (Img 2 & Img 9)
  const cobbleGeo = (() => {
    const g = new THREE.IcosahedronGeometry(0.55, 1);
    g.scale(1.18, 0.56, 0.94);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const vx = p.getX(i), vy = p.getY(i), vz = p.getZ(i);
      const jitter = 1 + Math.sin(vx * 5.2 + vz * 4.4) * 0.08;
      p.setXYZ(i, vx * jitter, vy, vz * jitter);
    }
    g.computeVertexNormals();
    return g;
  })();

  const gorgeCobbleCount = quality === 'alta' ? 280 : 140;
  const fordCobbleCount = quality === 'alta' ? 320 : 160;
  const allCobbles = new THREE.InstancedMesh(cobbleGeo, wetCobbleMat, gorgeCobbleCount + fordCobbleCount);
  allCobbles.receiveShadow = true;
  allCobbles.castShadow = false;
  let ci = 0;

  // Seixos no riacho sob e em frente à ponte quebrada (Img 2)
  for (let i = 0; i < gorgeCobbleCount; i++) {
    const zOff = -4 + rnd() * 26;
    const bankBias = (rnd() - 0.5) * 2;
    const xOff = bankBias * (2.2 + rnd() * 7.8);
    const wx = bridgeX + xOff;
    const wz = bridgeZ + zOff;
    const groundY = heightAt(wx, wz);
    const yCobble = Math.max(WATER_Y - 0.14, Math.min(WATER_Y + 0.55, groundY + 0.12));
    const sc = 0.32 + Math.pow(rnd(), 1.6) * 1.45;
    dummy.position.set(wx, yCobble, wz);
    dummy.rotation.set((rnd() - 0.5) * 0.35, rnd() * Math.PI * 2, (rnd() - 0.5) * 0.35);
    dummy.scale.set(sc * (0.85 + rnd() * 0.45), sc * (0.65 + rnd() * 0.45), sc * (0.85 + rnd() * 0.45));
    dummy.updateMatrix();
    // Tons naturais de seixos fluviais úmidos (ardósia, quartzo claro, ocre-cinza e musgo)
    const roll = rnd();
    if (roll < 0.28) col.setHex(0x6e7b79);
    else if (roll < 0.56) col.setHex(0x46514f);
    else if (roll < 0.78) col.setHex(0x8c877c);
    else col.setHex(0x3a5236);
    allCobbles.setMatrixAt(ci, dummy.matrix);
    allCobbles.setColorAt(ci, col);
    ci++;
  }

  // =========================================================================
  // 2) PASSO ROCHOSO DO RIO TEK / KUKENÁN COM CORREDEIRAS CLARAS (IMG 9)
  // =========================================================================
  for (let i = 0; i < fordCobbleCount; i++) {
    const u = (rnd() - 0.5) * 2;
    const v = (rnd() - 0.5) * 2;
    const wx = RIO_TEK_FORD.x + u * 16.5;
    const wz = RIO_TEK_FORD.z + v * 15.0;
    const gy = heightAt(wx, wz);
    if (gy > 1.8) continue;
    const yCobble = Math.max(WATER_Y - 0.12, gy + 0.08);
    const sc = 0.28 + Math.pow(rnd(), 1.45) * 1.38;
    dummy.position.set(wx, yCobble, wz);
    dummy.rotation.set((rnd() - 0.5) * 0.28, rnd() * Math.PI * 2, (rnd() - 0.5) * 0.28);
    dummy.scale.set(sc * (0.9 + rnd() * 0.5), sc * (0.52 + rnd() * 0.38), sc * (0.85 + rnd() * 0.45));
    dummy.updateMatrix();
    const roll = rnd();
    if (roll < 0.35) col.setHex(0x4e4b47);
    else if (roll < 0.65) col.setHex(0x7c7469);
    else if (roll < 0.85) col.setHex(0x9a8c78);
    else col.setHex(0x3e4d2e);
    allCobbles.setMatrixAt(ci, dummy.matrix);
    allCobbles.setColorAt(ci, col);
    ci++;
  }
  allCobbles.count = ci;
  allCobbles.instanceMatrix.needsUpdate = true;
  if (allCobbles.instanceColor) allCobbles.instanceColor.needsUpdate = true;
  group.add(allCobbles);

  // Degraus rasos de rocha escura + espuma animada de corredeiras no Passo do Rio Tek (Img 9)
  const fordParts: THREE.BufferGeometry[] = [];
  const fordLedges: [number, number, number, number, number][] = [
    [RIO_TEK_FORD.x - 4.5, RIO_TEK_FORD.z - 2.5, 9.2, 0.34, 2.4],
    [RIO_TEK_FORD.x + 3.2, RIO_TEK_FORD.z + 1.8, 8.4, 0.32, 2.2],
    [RIO_TEK_FORD.x - 1.2, RIO_TEK_FORD.z + 6.4, 10.6, 0.30, 2.6],
    [RIO_TEK_FORD.x + 5.6, RIO_TEK_FORD.z - 6.8, 7.2, 0.36, 2.0],
  ];
  for (const [lx, lz, lw, lh, ld] of fordLedges) {
    fordParts.push(makeStoneBlock(lw, lh, ld, lx, WATER_Y - 0.05, lz, 0, -0.35 + (rnd() - 0.5) * 0.25, 0, 0.22));
  }
  const fordRockMesh = new THREE.Mesh(BufferGeometryUtils.mergeGeometries(fordParts)!, ancientStoneMat);
  fordRockMesh.receiveShadow = true;
  group.add(fordRockMesh);

  // Espuma animada nas corredeiras rasas do Rio Tek e sob a ponte das ruínas
  const riffleMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uSunColor: { value: new THREE.Color(0xfff1d2) },
    },
    vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uSunColor;
      varying vec2 vUv;
      float rh(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float rn(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(rh(i), rh(i + vec2(1.0, 0.0)), f.x),
                   mix(rh(i + vec2(0.0, 1.0)), rh(i + vec2(1.0, 1.0)), f.x), f.y);
      }
      void main() {
        float flow = rn(vec2(vUv.x * 11.0, vUv.y * 5.0 - uTime * 1.9));
        float fine = rn(vec2(vUv.x * 24.0 + 3.0, vUv.y * 12.0 - uTime * 3.1));
        float edgeX = smoothstep(0.0, 0.22, vUv.x) * smoothstep(1.0, 0.78, vUv.x);
        float edgeY = smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.72, vUv.y);
        float foam = smoothstep(0.40, 0.80, flow * 0.65 + fine * 0.45) * edgeX * edgeY;
        vec3 c = mix(vec3(0.92, 0.95, 0.96), uSunColor, 0.28);
        gl_FragColor = vec4(c, foam * 0.72);
      }
    `,
  });

  const riffleSpots: [number, number, number, number, number][] = [
    [RIO_TEK_FORD.x - 4.0, RIO_TEK_FORD.z - 1.2, 9.5, 3.6, -0.35],
    [RIO_TEK_FORD.x + 3.0, RIO_TEK_FORD.z + 3.0, 8.8, 3.4, -0.28],
    [RIO_TEK_FORD.x - 0.8, RIO_TEK_FORD.z + 7.6, 10.2, 3.8, -0.38],
    // Espuma rasa fluindo sob o arco quebrado da ponte das ruínas
    [bridgeX - 1.2, bridgeZ + 5.5, 6.2, 11.0, 0.04],
  ];
  for (const [rx, rz, rw, rl, rotY] of riffleSpots) {
    const rMesh = new THREE.Mesh(new THREE.PlaneGeometry(rw, rl, 4, 4), riffleMat);
    rMesh.rotation.x = -Math.PI / 2;
    rMesh.rotation.z = rotY;
    rMesh.position.set(rx, WATER_Y + 0.08, rz);
    rMesh.renderOrder = 2;
    group.add(rMesh);
  }

  // =========================================================================
  // 3) TRILHA DUPLA ARENOSA DA GRAN SABANA RUMO AO MONTE RORAIMA (IMG 4 & 6)
  // =========================================================================
  // Duas faixas ocre-douradas paralelas com faixa verde de capim no centro, acompanhando o relevo exato
  const trackCurve = new THREE.CatmullRomCurve3(
    GRAN_SABANA_TRACK.map(([tx, tz]) => new THREE.Vector3(tx, heightAt(tx, tz), tz)),
  );
  const trackSamples = quality === 'alta' ? 120 : 72;
  const trackPts = trackCurve.getPoints(trackSamples);
  const rutGeos: THREE.BufferGeometry[] = [];

  for (const sideOffset of [-1.25, 1.25]) {
    const pos: number[] = [];
    const uv: number[] = [];
    const idx: number[] = [];
    const halfW = 0.68;
    let validVert = 0;

    for (let i = 0; i < trackPts.length; i++) {
      const cur = trackPts[i];
      const prev = trackPts[Math.max(0, i - 1)];
      const next = trackPts[Math.min(trackPts.length - 1, i + 1)];
      const tx = next.x - prev.x;
      const tz = next.z - prev.z;
      const len = Math.max(0.001, Math.hypot(tx, tz));
      const nx = -tz / len;
      const nz = tx / len;

      // Não desenha rasto dentro d'água do rio (onde o Passo do Rio Tek assume!)
      const centerX = cur.x + nx * sideOffset;
      const centerZ = cur.z + nz * sideOffset;
      const hC = heightAt(centerX, centerZ);
      const sink = hC < WATER_Y + 0.45 ? -1.4 : 0.075;

      for (const sgn of [-1, 1]) {
        const px = centerX + nx * sgn * halfW;
        const pz = centerZ + nz * sgn * halfW;
        const py = heightAt(px, pz) + sink;
        pos.push(px, py, pz);
        uv.push(sgn < 0 ? 0 : 1, (i / trackSamples) * 28);
      }
      if (i > 0) {
        const k = (validVert - 1) * 2;
        idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
      }
      validVert++;
    }
    const rg = new THREE.BufferGeometry();
    rg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    rg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    rg.setIndex(idx);
    rg.computeVertexNormals();
    rutGeos.push(rg);
  }

  const rutMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    uniforms: {
      uSunColor: { value: new THREE.Color(0xffe0aa) },
      uNight: { value: 0 },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vW;
      void main() {
        vUv = uv;
        vW = (modelMatrix * vec4(position, 1.0)).xyz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uSunColor;
      uniform float uNight;
      varying vec2 vUv;
      varying vec3 vW;
      float th(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float tn(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(th(i), th(i + vec2(1.0, 0.0)), f.x),
                   mix(th(i + vec2(0.0, 1.0)), th(i + vec2(1.0, 1.0)), f.x), f.y);
      }
      void main() {
        float edge = smoothstep(0.0, 0.24, vUv.x) * smoothstep(1.0, 0.76, vUv.x);
        float grit = tn(vW.xz * 3.2) * 0.55 + tn(vW.xz * 11.0) * 0.45;
        float cracks = smoothstep(0.42, 0.78, tn(vW.xz * 6.5));
        vec3 sandLight = vec3(0.84, 0.73, 0.53);
        vec3 sandOchre = vec3(0.66, 0.52, 0.34);
        vec3 c = mix(sandOchre, sandLight, grit * 0.72 + cracks * 0.28);
        c *= mix(vec3(0.86, 0.84, 0.78), uSunColor, 0.35);
        c *= mix(1.0, 0.24, uNight);
        float waterFade = smoothstep(0.35, 1.15, vW.y);
        gl_FragColor = vec4(c, edge * 0.86 * waterFade);
      }
    `,
  });

  for (const rg of rutGeos) {
    const rm = new THREE.Mesh(rg, rutMat);
    rm.renderOrder = 1;
    group.add(rm);
  }

  // Tufo denso de capim dourado-esmeralda na faixa central e nas bordas da trilha dupla (Ref. Foto 6)
  const tuftGeo = (() => {
    const parts: THREE.BufferGeometry[] = [];
    for (let k = 0; k < 5; k++) {
      const blade = new THREE.ConeGeometry(0.09, 0.85 + (k % 2) * 0.25, 3);
      blade.translate(0, 0.42, 0);
      blade.rotateZ((k - 2) * 0.18);
      blade.rotateY(k * 1.25);
      parts.push(blade.toNonIndexed());
    }
    return BufferGeometryUtils.mergeGeometries(parts)!;
  })();
  const tuftMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.82,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });
  const maxTufts = quality === 'alta' ? 420 : 200;
  const trackTufts = new THREE.InstancedMesh(tuftGeo, tuftMat, maxTufts);
  let ti = 0;
  for (let i = 0; i < maxTufts; i++) {
    const u = rnd();
    const pt = trackCurve.getPoint(u);
    const tangent = trackCurve.getTangent(u);
    const nx = -tangent.z;
    const nz = tangent.x;
    // 45% no canteiro central entre as duas faixas arenosas; 55% nas margens externas da trilha
    const inCenter = rnd() < 0.45;
    const off = inCenter ? (rnd() - 0.5) * 0.72 : (rnd() < 0.5 ? -1 : 1) * (2.25 + rnd() * 3.8);
    const wx = pt.x + nx * off;
    const wz = pt.z + nz * off;
    const wy = heightAt(wx, wz);
    if (wy < WATER_Y + 0.9 || slopeAt(wx, wz) > 0.75) continue;
    const sc = (inCenter ? 0.62 : 0.78) + rnd() * 0.65;
    dummy.position.set(wx, wy - 0.04, wz);
    dummy.rotation.set(0, rnd() * Math.PI * 2, 0);
    dummy.scale.set(sc, sc * (0.85 + rnd() * 0.45), sc);
    dummy.updateMatrix();
    // Paleta autêntica da Gran Sabana: verde-limão fresco misturado com capim dourado-ocre
    col.setHSL(0.18 + rnd() * 0.09, 0.54 + rnd() * 0.16, 0.30 + rnd() * 0.14);
    trackTufts.setMatrixAt(ti, dummy.matrix);
    trackTufts.setColorAt(ti, col);
    ti++;
  }
  trackTufts.count = ti;
  trackTufts.instanceMatrix.needsUpdate = true;
  if (trackTufts.instanceColor) trackTufts.instanceColor.needsUpdate = true;
  group.add(trackTufts);

  // Mantém referência a RIVER apenas para garantir consistência geográfica
  void RIVER;

  const update = (t: number, sunColor?: THREE.Color, nightFactor = 0) => {
    riffleMat.uniforms.uTime.value = t;
    if (sunColor) {
      riffleMat.uniforms.uSunColor.value.copy(sunColor);
      rutMat.uniforms.uSunColor.value.copy(sunColor);
    }
    rutMat.uniforms.uNight.value = nightFactor;
  };

  return { group, blockers, update };
}
