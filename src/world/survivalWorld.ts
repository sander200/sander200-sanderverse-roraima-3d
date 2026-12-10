import * as THREE from 'three';
import { heightAt } from './terrain';
import { toon } from '../player/toon';
import { i18n, type LocalizedTriple } from '../game/i18n';
import type { SaveData, SnakeInjuryId } from '../game/state';
import type { MinimapMarker } from '../ui/hud';

export interface GameLevelDef {
  id: number;
  name: LocalizedTriple;
  subtitle: LocalizedTriple;
  /** Ponto médio do nível usado como checkpoint de renascimento ao morrer no nível seguinte */
  midpoint: { x: number; z: number; yaw: number };
}

export const GAME_LEVELS: GameLevelDef[] = [
  {
    id: 1,
    name: {
      'es-VE': 'Nivel 1 · Laguna de Canaima',
      'pt-BR': 'Nível 1 · Lagoa de Canaima',
      'en-US': 'Level 1 · Canaima Lagoon',
    },
    subtitle: {
      'es-VE': 'El Despertar y la Sabana',
      'pt-BR': 'O Despertar e a Savana',
      'en-US': 'The Awakening & Savanna',
    },
    midpoint: { x: -24, z: 416, yaw: 0.25 },
  },
  {
    id: 2,
    name: {
      'es-VE': 'Nivel 2 · Río Carrao y Pantanal',
      'pt-BR': 'Nível 2 · Rio Carrao e Pantanal',
      'en-US': 'Level 2 · Carrao River & Marsh',
    },
    subtitle: {
      'es-VE': 'Conjuros de Doña Bárbara y Travesía en Curiara',
      'pt-BR': 'Feitiços de Doña Bárbara e Travessia de Curiara',
      'en-US': 'Doña Bárbara’s Curses & Curiara Run',
    },
    midpoint: { x: -42, z: 372, yaw: -0.35 },
  },
  {
    id: 3,
    name: {
      'es-VE': 'Nivel 3 · Isla Ratón y Salto Ángel',
      'pt-BR': 'Nível 3 · Ilha Ratón e Salto Ángel',
      'en-US': 'Level 3 · Isla Ratón & Angel Falls',
    },
    subtitle: {
      'es-VE': 'Persecución Garimpeira y Kerepakupai Vená',
      'pt-BR': 'Perseguição Garimpeira e Kerepakupai Vená',
      'en-US': 'Garimpeiro Pursuit & Kerepakupai Vená',
    },
    midpoint: { x: 68, z: -118, yaw: 2.4 },
  },
  {
    id: 4,
    name: {
      'es-VE': 'Nivel 4 · Monte Roraima',
      'pt-BR': 'Nível 4 · Monte Roraima',
      'en-US': 'Level 4 · Mount Roraima',
    },
    subtitle: {
      'es-VE': 'La Rampa y Morada de los Dioses',
      'pt-BR': 'A Rampa e a Morada dos Deuses',
      'en-US': 'The Ramp & Dwelling of the Gods',
    },
    midpoint: { x: 102, z: -152, yaw: 2.8 },
  },
];

export function computeLevelForObjective(objective: number): number {
  if (objective <= 1) return 1;
  if (objective <= 4) return 2;
  if (objective <= 6) return 3;
  return 4;
}

/** Ao morrer, o jogador volta à metade do nível anterior (ou metade do Nível 1 se estiver no Nível 1). */
export function getRespawnCheckpointOnDeath(currentLevel: number): GameLevelDef {
  const targetIdx = Math.max(0, Math.min(GAME_LEVELS.length - 1, currentLevel - 2));
  return GAME_LEVELS[targetIdx];
}

export const SNAKE_INJURY_INFO: Record<
  SnakeInjuryId,
  {
    icon: string;
    name: LocalizedTriple;
    effect: LocalizedTriple;
    biteAlert: LocalizedTriple;
  }
> = {
  mapanare: {
    icon: '🐍',
    name: { 'es-VE': 'Mordedura de Mapanare', 'pt-BR': 'Picada de Mapanare', 'en-US': 'Mapanare Bite' },
    effect: { 'es-VE': 'Veneno hemorrágico (-vida gradual)', 'pt-BR': 'Veneno hemorrágico (-vida gradual)', 'en-US': 'Hemorrhagic venom (gradual HP drain)' },
    biteAlert: {
      'es-VE': '🐍 ¡Una Mapanare te mordió! Usa Antiveneno (3) antes de desangrarte.',
      'pt-BR': '🐍 Uma Mapanare te picou! Use Antiveneno (3) antes de perder mais vida.',
      'en-US': '🐍 A Mapanare viper bit you! Use Antivenom (3) before bleeding out.',
    },
  },
  cascabel: {
    icon: '⚡',
    name: { 'es-VE': 'Veneno de Cascabel', 'pt-BR': 'Veneno de Cascavel', 'en-US': 'Rattlesnake Venom' },
    effect: { 'es-VE': 'Calambre neurotóxico (movimiento lento)', 'pt-BR': 'Cãibra neurotóxica (movimento lento)', 'en-US': 'Neurotoxic cramp (slowed movement)' },
    biteAlert: {
      'es-VE': '🐍 ¡Mordedura de Cascabel! Tus piernas pesan — cúrate con Antiveneno (3).',
      'pt-BR': '🐍 Picada de Cascavel! Suas pernas pesam — cure-se com Antiveneno (3).',
      'en-US': '🐍 Rattlesnake bite! Your legs stiffen — heal with Antivenom (3).',
    },
  },
  cuaima: {
    icon: '☠️',
    name: { 'es-VE': 'Toxina de Cuaima Piña', 'pt-BR': 'Toxina de Cuaima Piña', 'en-US': 'Bushmaster Toxin' },
    effect: { 'es-VE': 'Mareo tóxico (energía y resistencia reducidas)', 'pt-BR': 'Tontura tóxica (energia e vigor reduzidos)', 'en-US': 'Toxic dizziness (reduced stamina recovery)' },
    biteAlert: {
      'es-VE': '☠️ ¡La temida Cuaima Piña te hirió! Tu visión nubla — usa Antiveneno (3).',
      'pt-BR': '☠️ A temida Cuaima Piña te feriu! Sua visão turva — use Antiveneno (3).',
      'en-US': '☠️ The deadly Bushmaster struck you! Vision blurs — use Antivenom (3).',
    },
  },
};

export type FruitKind = 'banana' | 'manga' | 'abacate';

export const FRUIT_INFO: Record<FruitKind, { icon: string; name: LocalizedTriple; hunger: number; stamina: number; hp: number }> = {
  banana: {
    icon: '🍌',
    name: { 'es-VE': 'Cambur / Banana', 'pt-BR': 'Banana', 'en-US': 'Wild Banana' },
    hunger: 26,
    stamina: 35,
    hp: 8,
  },
  manga: {
    icon: '🥭',
    name: { 'es-VE': 'Mango Silvestre', 'pt-BR': 'Manga Silvestre', 'en-US': 'Wild Mango' },
    hunger: 32,
    stamina: 40,
    hp: 12,
  },
  abacate: {
    icon: '🥑',
    name: { 'es-VE': 'Aguacate / Abacate', 'pt-BR': 'Abacate', 'en-US': 'Avocado' },
    hunger: 44,
    stamina: 48,
    hp: 16,
  },
};

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface FruitNode {
  id: string;
  kind: FruitKind;
  x: number;
  z: number;
  collected: boolean;
  mesh: THREE.Group;
}

interface SnakeNode {
  id: string;
  species: SnakeInjuryId;
  homeX: number;
  homeZ: number;
  pos: THREE.Vector3;
  alive: boolean;
  hissCd: number;
  strikeCd: number;
  phase: number;
  mesh: THREE.Group;
}

interface CurseNode {
  id: string;
  title: LocalizedTriple;
  x: number;
  z: number;
  cleared: boolean;
  countdown: number;
  active: boolean;
  whisperCd: number;
  mesh: THREE.Group;
}

interface PemonShrineNode {
  id: string;
  guideName: string;
  x: number;
  z: number;
  cooldown: number;
  mesh: THREE.Group;
}

export interface SurvivalInteractable {
  kind: 'fruit' | 'curse' | 'shrine';
  id: string;
  label: string;
  dist: number;
}

export interface TimedMissionHud {
  label: string;
  remaining: number;
  urgent: boolean;
  kind: 'curiara' | 'curse' | 'expedition';
}

export interface SurvivalCallbacks {
  onSnakeHiss: (rattler: boolean) => void;
  onSnakeBite: (species: SnakeInjuryId, dmg: number) => void;
  onCurseWhisper: () => void;
  onCurseShock: (dmg: number, curseTitle: string) => void;
  onTimerTick: (urgent: boolean) => void;
  onCuriaraTimeExpired: () => void;
  onCuriaraTimeSuccess: () => void;
  onToast: (html: string, ms?: number) => void;
}

export class SurvivalWorld {
  readonly group = new THREE.Group();
  private fruits: FruitNode[] = [];
  private snakes: SnakeNode[] = [];
  private curses: CurseNode[] = [];
  private shrines: PemonShrineNode[] = [];
  private cb: SurvivalCallbacks;

  // Cronômetro da Curiara (travesía fluvial com tempo de execução)
  curiaraTimerActive = false;
  curiaraTimeLeft = 0;
  curiaraCompleted = false;
  private lastCuriaraWhole = -1;

  // Ping acústico temporário no minimapa quando uma minitarefa falha
  noisePing: { x: number; z: number; timer: number } | null = null;

  constructor(scene: THREE.Scene, save: SaveData, cb: SurvivalCallbacks) {
    this.cb = cb;
    this.group.name = 'survival-world-layer';
    scene.add(this.group);

    // Semente determinística: mesmo após morrer e reiniciar na metade do nível anterior,
    // todos os objetos, frutas, cobras, nativos Pemón e conjuros permanecem no mesmo lugar!
    const rng = mulberry32(save.seed || 20260417);
    this.spawnAnchoredFruits(save, rng);
    this.spawnAnchoredSnakes(rng);
    this.spawnAnchoredCurses(save);
    this.spawnAnchoredPemonShrines();
  }

  private spawnAnchoredFruits(save: SaveData, rng: () => number) {
    const anchors: { id: string; kind: FruitKind; x: number; z: number }[] = [
      // Início / Canaima
      { id: 'fr_canaima_ban', kind: 'banana', x: -39, z: 422 },
      { id: 'fr_canaima_man', kind: 'manga', x: -12, z: 428 },
      { id: 'fr_pantanal_aba', kind: 'abacate', x: -55, z: 394 },
      { id: 'fr_playa_ban', kind: 'banana', x: 18, z: 382 },
      { id: 'fr_start_man', kind: 'manga', x: -28, z: 175 },
      // Senda / Rio
      { id: 'fr_senda_man', kind: 'manga', x: -8, z: 162 },
      { id: 'fr_senda_ban', kind: 'banana', x: 12, z: 140 },
      { id: 'fr_carrao_aba', kind: 'abacate', x: 18, z: 74 },
      { id: 'fr_carrao_ban', kind: 'banana', x: -6, z: 40 },
      { id: 'fr_rio_man', kind: 'manga', x: 22, z: -10 },
      // Isla Ratón
      { id: 'fr_isla_ban', kind: 'banana', x: 61, z: -122 },
      { id: 'fr_isla_man', kind: 'manga', x: 85, z: -131 },
      { id: 'fr_isla_aba', kind: 'abacate', x: 48, z: -108 },
      // Mirador / Rampa
      { id: 'fr_mirador_aba', kind: 'abacate', x: 108, z: -158 },
      { id: 'fr_mirador_ban', kind: 'banana', x: 72, z: -145 },
      { id: 'fr_rampa_man', kind: 'manga', x: 40, z: -110 },
      // Topo / Cristais
      { id: 'fr_summit_aba', kind: 'abacate', x: 55, z: -170 },
      { id: 'fr_summit_ban', kind: 'banana', x: 20, z: -185 },
    ];
    const pickedSet = new Set(save.collectedFruits ?? []);
    for (const a of anchors) {
      const ox = (rng() - 0.5) * 2.2;
      const oz = (rng() - 0.5) * 2.2;
      const fx = a.x + ox;
      const fz = a.z + oz;
      const fy = heightAt(fx, fz);
      const mesh = this.buildFruitMesh(a.kind);
      mesh.position.set(fx, fy, fz);
      const collected = pickedSet.has(a.id);
      mesh.visible = !collected;
      this.group.add(mesh);
      this.fruits.push({ id: a.id, kind: a.kind, x: fx, z: fz, collected, mesh });
    }
  }

  private buildFruitMesh(kind: FruitKind): THREE.Group {
    const g = new THREE.Group();
    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.72, 7), toon(0x523926, { kind: 'wood' }));
    stalk.position.y = 0.36;
    g.add(stalk);

    // Folhas tropicais PBR
    const leafMat = toon(0x2d6b38, { kind: 'foliage', side: THREE.DoubleSide });
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const leaf = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.24), leafMat);
      leaf.position.set(Math.cos(a) * 0.26, 0.76, Math.sin(a) * 0.26);
      leaf.rotation.set(-0.55, a, 0.2);
      g.add(leaf);
    }

    const cluster = new THREE.Group();
    cluster.name = 'fruit-cluster';
    cluster.position.y = 0.85;
    if (kind === 'banana') {
      const mat = toon(0xf2c94c, { kind: 'foliage' });
      for (let i = 0; i < 5; i++) {
        const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.26, 5, 8), mat);
        b.position.set(Math.cos(i * 1.25) * 0.14, 0, Math.sin(i * 1.25) * 0.14);
        b.rotation.z = 0.35;
        cluster.add(b);
      }
    } else if (kind === 'manga') {
      const mat = toon(0xee6c33, { kind: 'foliage' });
      for (let i = 0; i < 3; i++) {
        const m = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), mat);
        m.scale.set(0.88, 1.22, 0.84);
        m.position.set(Math.cos(i * 2.1) * 0.16, 0, Math.sin(i * 2.1) * 0.16);
        cluster.add(m);
      }
    } else {
      const mat = toon(0x2e6f36, { kind: 'foliage' });
      for (let i = 0; i < 3; i++) {
        const av = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), mat);
        av.scale.set(0.84, 1.32, 0.84);
        av.position.set(Math.cos(i * 2.1) * 0.17, 0, Math.sin(i * 2.1) * 0.17);
        cluster.add(av);
      }
    }
    g.add(cluster);

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.45, 0.62, 18),
      new THREE.MeshBasicMaterial({ color: 0xf4d35e, transparent: true, opacity: 0.45, side: THREE.DoubleSide }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.06;
    g.add(ring);
    return g;
  }

  private spawnAnchoredSnakes(rng: () => number) {
    const anchors: { id: string; species: SnakeInjuryId; x: number; z: number }[] = [
      { id: 'snk_map_1', species: 'mapanare', x: -47, z: 404 },
      { id: 'snk_cas_1', species: 'cascabel', x: -2, z: 406 },
      { id: 'snk_cua_1', species: 'cuaima', x: -58, z: 376 },
      { id: 'snk_map_2', species: 'mapanare', x: 7, z: 120 },
      { id: 'snk_cas_2', species: 'cascabel', x: 74, z: -124 },
      { id: 'snk_cua_2', species: 'cuaima', x: 96, z: -154 },
    ];
    for (const a of anchors) {
      const sx = a.x + (rng() - 0.5) * 1.6;
      const sz = a.z + (rng() - 0.5) * 1.6;
      const sy = heightAt(sx, sz);
      const mesh = this.buildSnakeMesh(a.species);
      mesh.position.set(sx, sy, sz);
      this.group.add(mesh);
      this.snakes.push({
        id: a.id,
        species: a.species,
        homeX: sx,
        homeZ: sz,
        pos: new THREE.Vector3(sx, sy, sz),
        alive: true,
        hissCd: 0,
        strikeCd: 0,
        phase: rng() * Math.PI * 2,
        mesh,
      });
    }
  }

  private buildSnakeMesh(species: SnakeInjuryId): THREE.Group {
    const g = new THREE.Group();
    const color = species === 'mapanare' ? 0x5c4a32 : species === 'cascabel' ? 0x8b6b3e : 0x6f3328;
    const accent = species === 'mapanare' ? 0x292118 : species === 'cascabel' ? 0xd9b977 : 0xb84a27;
    const bodyMat = toon(color, { kind: 'leather' });
    const headMat = toon(accent, { kind: 'leather' });

    // Corpo enrolado em espiral 3D PBR
    const coil1 = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.085, 8, 18), bodyMat);
    coil1.rotation.x = Math.PI / 2;
    coil1.position.y = 0.09;
    const coil2 = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.072, 8, 16), headMat);
    coil2.rotation.x = Math.PI / 2;
    coil2.position.y = 0.20;
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 0.32, 8), bodyMat);
    neck.position.set(0, 0.34, 0.16);
    neck.rotation.x = 0.38;
    const head = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.24, 6), headMat);
    head.name = 'snake-head';
    head.rotation.x = Math.PI / 2;
    head.position.set(0, 0.46, 0.30);
    g.add(coil1, coil2, neck, head);

    const warn = new THREE.Mesh(
      new THREE.RingGeometry(0.65, 0.82, 18),
      new THREE.MeshBasicMaterial({ color: 0xe64935, transparent: true, opacity: 0.32, side: THREE.DoubleSide }),
    );
    warn.rotation.x = -Math.PI / 2;
    warn.position.y = 0.04;
    g.add(warn);
    return g;
  }

  private spawnAnchoredCurses(save: SaveData) {
    const defs: { id: string; title: LocalizedTriple; x: number; z: number }[] = [
      {
        id: 'curse_pantanal',
        title: { 'es-VE': 'Conjuro del Pantanal', 'pt-BR': 'Feitiço do Pantanal', 'en-US': 'Marsh Hex Seal' },
        x: -60,
        z: 382,
      },
      {
        id: 'curse_playa',
        title: { 'es-VE': 'Amarre del Embarcadero', 'pt-BR': 'Amarre do Embarcadouro', 'en-US': 'Pier Binding Curse' },
        x: -4,
        z: 392,
      },
      {
        id: 'curse_isla',
        title: { 'es-VE': 'Sello Sombrío de Isla Ratón', 'pt-BR': 'Selo Sombrio de Ilha Ratón', 'en-US': 'Isla Ratón Shadow Hex' },
        x: 78,
        z: -118,
      },
      {
        id: 'curse_mirador',
        title: { 'es-VE': 'Maldición del Tepuy', 'pt-BR': 'Maldição do Tepui', 'en-US': 'Tepui Curse Seal' },
        x: 112,
        z: -162,
      },
    ];
    const clearedSet = new Set(save.clearedCurses ?? []);
    for (const d of defs) {
      const cy = heightAt(d.x, d.z);
      const mesh = this.buildCurseMesh();
      mesh.position.set(d.x, cy, d.z);
      const cleared = clearedSet.has(d.id);
      mesh.visible = !cleared;
      this.group.add(mesh);
      this.curses.push({
        id: d.id,
        title: d.title,
        x: d.x,
        z: d.z,
        cleared,
        countdown: 26,
        active: false,
        whisperCd: 0,
        mesh,
      });
    }
  }

  private buildCurseMesh(): THREE.Group {
    const g = new THREE.Group();
    const ringOuter = new THREE.Mesh(
      new THREE.RingGeometry(1.4, 1.85, 24),
      new THREE.MeshBasicMaterial({ color: 0xa855f7, transparent: true, opacity: 0.7, side: THREE.DoubleSide }),
    );
    ringOuter.rotation.x = -Math.PI / 2;
    ringOuter.position.y = 0.08;
    const rune = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.45, 0),
      toon(0xc026d3, { kind: 'stone', emissive: 0x7e22ce, emissiveIntensity: 0.7 }),
    );
    rune.name = 'curse-rune';
    rune.position.y = 1.15;
    g.add(ringOuter, rune);
    return g;
  }

  private spawnAnchoredPemonShrines() {
    const defs = [
      { id: 'shrine_canaima', guideName: 'Kamarata (Pemón)', x: -29, z: 426 },
      { id: 'shrine_pantanal', guideName: 'Arawak (Chamán Pemón)', x: -49, z: 392 },
      { id: 'shrine_isla', guideName: 'Tepuyán (Guía Pemón)', x: 64, z: -112 },
      { id: 'shrine_mirador', guideName: 'Makunaima (Sabio Pemón)', x: 99, z: -146 },
    ];
    for (const d of defs) {
      const sy = heightAt(d.x, d.z);
      const mesh = this.buildShrineMesh();
      mesh.position.set(d.x, sy, d.z);
      this.group.add(mesh);
      this.shrines.push({ ...d, cooldown: 0, mesh });
    }
  }

  private buildShrineMesh(): THREE.Group {
    const g = new THREE.Group();
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.72, 0.42, 8), toon(0x7c6f62, { kind: 'stone' }));
    base.position.y = 0.21;
    const totem = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 1.45, 8), toon(0x8a5b3b, { kind: 'wood' }));
    totem.position.y = 0.95;
    const gem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.26, 0),
      toon(0x34d399, { kind: 'stone', emissive: 0x10b981, emissiveIntensity: 0.6 }),
    );
    gem.name = 'shrine-gem';
    gem.position.y = 1.95;
    const halo = new THREE.Mesh(
      new THREE.RingGeometry(0.95, 1.15, 20),
      new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.5, side: THREE.DoubleSide }),
    );
    halo.rotation.x = -Math.PI / 2;
    halo.position.y = 0.06;
    g.add(base, totem, gem, halo);
    return g;
  }

  triggerNoisePing(x: number, z: number) {
    this.noisePing = { x, z, timer: 5.0 };
  }

  /** Elimina cobras ao alcance do machete ou dardo de curare. */
  hitSnakesNear(pos: THREE.Vector3, radius: number): number {
    let killed = 0;
    for (const s of this.snakes) {
      if (!s.alive) continue;
      if (Math.hypot(s.pos.x - pos.x, s.pos.z - pos.z) <= radius) {
        s.alive = false;
        s.mesh.visible = false;
        killed++;
      }
    }
    return killed;
  }

  collectFruit(id: string, save: SaveData): FruitKind | null {
    const node = this.fruits.find(f => f.id === id && !f.collected);
    if (!node) return null;
    node.collected = true;
    node.mesh.visible = false;
    save.inventory[node.kind] = (save.inventory[node.kind] ?? 0) + 1;
    if (!save.collectedFruits.includes(node.id)) save.collectedFruits.push(node.id);
    return node.kind;
  }

  markCurseCleared(id: string, save: SaveData) {
    const c = this.curses.find(x => x.id === id);
    if (!c) return;
    c.cleared = true;
    c.active = false;
    c.mesh.visible = false;
    if (!save.clearedCurses.includes(id)) save.clearedCurses.push(id);
  }

  markShrineUsed(id: string) {
    const s = this.shrines.find(x => x.id === id);
    if (s) s.cooldown = 38;
  }

  nearestInteractable(playerPos: THREE.Vector3, inCanoe: boolean): SurvivalInteractable | null {
    if (inCanoe) return null;
    let best: SurvivalInteractable | null = null;

    for (const c of this.curses) {
      if (c.cleared) continue;
      const d = Math.hypot(playerPos.x - c.x, playerPos.z - c.z);
      if (d < 4.5 && (!best || d < best.dist)) {
        const act = i18n.pick({ 'es-VE': 'Romper', 'pt-BR': 'Quebrar', 'en-US': 'Break' });
        best = { kind: 'curse', id: c.id, label: `<b>[E]</b> 🔮 ${act}: ${i18n.pick(c.title)}`, dist: d };
      }
    }
    for (const s of this.shrines) {
      if (s.cooldown > 0) continue;
      const d = Math.hypot(playerPos.x - s.x, playerPos.z - s.z);
      if (d < 4.2 && (!best || d < best.dist)) {
        const act = i18n.pick({ 'es-VE': 'Minitarea Pemón', 'pt-BR': 'Minitarefa Pemón', 'en-US': 'Pemón Mini-Task' });
        best = { kind: 'shrine', id: s.id, label: `<b>[E]</b> 🪶 ${s.guideName} · ${act}`, dist: d };
      }
    }
    for (const f of this.fruits) {
      if (f.collected) continue;
      const d = Math.hypot(playerPos.x - f.x, playerPos.z - f.z);
      if (d < 3.4 && (!best || d < best.dist)) {
        const info = FRUIT_INFO[f.kind];
        const act = i18n.pick({ 'es-VE': 'Recoger', 'pt-BR': 'Colher', 'en-US': 'Gather' });
        best = { kind: 'fruit', id: f.id, label: `<b>[E]</b> ${info.icon} ${act} ${i18n.pick(info.name)}`, dist: d };
      }
    }
    return best;
  }

  getMinimapMarkers(): MinimapMarker[] {
    const out: MinimapMarker[] = [];
    for (const s of this.snakes) {
      if (!s.alive) continue;
      out.push({ x: s.pos.x, z: s.pos.z, color: '#ef4444', kind: 'trial', clampToEdge: false });
    }
    for (const c of this.curses) {
      if (c.cleared) continue;
      out.push({ x: c.x, z: c.z, color: '#c084fc', kind: 'cristal', pulse: c.active ? 1.0 : 0.4, clampToEdge: false });
    }
    for (const sh of this.shrines) {
      if (sh.cooldown > 0) continue;
      out.push({ x: sh.x, z: sh.z, color: '#34d399', kind: 'relic', pulse: 0.35, clampToEdge: false });
    }
    for (const f of this.fruits) {
      if (f.collected) continue;
      out.push({ x: f.x, z: f.z, color: '#facc15', kind: 'flora', clampToEdge: false });
    }
    if (this.noisePing && this.noisePing.timer > 0) {
      out.push({ x: this.noisePing.x, z: this.noisePing.z, color: '#ff3b30', kind: 'objective', pulse: 1.4, clampToEdge: true });
    }
    return out;
  }

  update(
    dt: number,
    t: number,
    playerPos: THREE.Vector3,
    inCanoe: boolean,
    inStealth: boolean,
    isPlaying: boolean,
    objective: number,
  ): TimedMissionHud | null {
    if (this.noisePing) {
      this.noisePing.timer -= dt;
      if (this.noisePing.timer <= 0) this.noisePing = null;
    }

    // Animar frutas e totens Pemón
    for (let i = 0; i < this.fruits.length; i++) {
      const f = this.fruits[i];
      if (!f.collected) {
        const cl = f.mesh.getObjectByName('fruit-cluster');
        if (cl) cl.rotation.y = t * 0.9 + i;
      }
    }
    for (let i = 0; i < this.shrines.length; i++) {
      const sh = this.shrines[i];
      if (sh.cooldown > 0) sh.cooldown = Math.max(0, sh.cooldown - dt);
      const gem = sh.mesh.getObjectByName('shrine-gem');
      if (gem) {
        gem.rotation.y = t * 1.6 + i;
        gem.position.y = 1.92 + Math.sin(t * 2.5 + i) * 0.08;
      }
    }

    // Cobras 3D (silbido + ataque ocasionando 3 tipos de lesões)
    for (const s of this.snakes) {
      if (!s.alive) continue;
      s.hissCd = Math.max(0, s.hissCd - dt);
      s.strikeCd = Math.max(0, s.strikeCd - dt);
      const head = s.mesh.getObjectByName('snake-head');
      if (head) head.rotation.z = Math.sin(t * 5.2 + s.phase) * 0.24;

      if (!isPlaying || inCanoe) continue;
      const d = Math.hypot(playerPos.x - s.pos.x, playerPos.z - s.pos.z);
      if (d < 6.8 && s.hissCd <= 0) {
        s.hissCd = 5.5;
        this.cb.onSnakeHiss(s.species === 'cascabel');
        const info = SNAKE_INJURY_INFO[s.species];
        this.cb.onToast(
          i18n.pick({
            'es-VE': `⚠️ ¡Escuchas un silbido! <b>${i18n.pick(info.name)}</b> cerca — usa Cerbatana (G) o Machete (F).`,
            'pt-BR': `⚠️ Você ouve um sibilo! <b>${i18n.pick(info.name)}</b> por perto — use Zarabatana (G) ou Machete (F).`,
            'en-US': `⚠️ A viper hisses nearby! <b>${i18n.pick(info.name)}</b> ahead — use Blowgun (G) or Machete (F).`,
          }),
          2800,
        );
      }
      if (d < 2.25 && s.strikeCd <= 0 && !inStealth) {
        s.strikeCd = 6.0;
        this.cb.onSnakeHiss(s.species === 'cascabel');
        this.cb.onSnakeBite(s.species, s.species === 'cuaima' ? 16 : 12);
      }
    }

    // Conjuros espalhados por Doña Bárbara (com cronômetro ao entrar na área)
    let activeTimed: TimedMissionHud | null = null;
    for (const c of this.curses) {
      if (c.cleared) continue;
      const rune = c.mesh.getObjectByName('curse-rune');
      if (rune) {
        rune.rotation.y = t * 2.1;
        rune.position.y = 1.15 + Math.sin(t * 3.1) * 0.14;
      }
      c.whisperCd = Math.max(0, c.whisperCd - dt);
      const d = Math.hypot(playerPos.x - c.x, playerPos.z - c.z);
      if (isPlaying && !inCanoe && d < 10.5) {
        if (!c.active) {
          c.active = true;
          c.countdown = 26;
          this.cb.onCurseWhisper();
          this.cb.onToast(
            i18n.pick({
              'es-VE': `🔮 <b>${i18n.pick(c.title)}</b> de Doña Bárbara activado — ¡desactívalo con [E] antes de que termine el tiempo!`,
              'pt-BR': `🔮 <b>${i18n.pick(c.title)}</b> de Doña Bárbara ativado — desative com [E] antes do tempo zerar!`,
              'en-US': `🔮 Doña Bárbara’s <b>${i18n.pick(c.title)}</b> triggered — press [E] to break it before time expires!`,
            }),
            3600,
          );
        }
        c.countdown -= dt;
        activeTimed = {
          label: `🔮 ${i18n.pick(c.title)}`,
          remaining: Math.max(0, c.countdown),
          urgent: c.countdown <= 8,
          kind: 'curse',
        };
        if (c.countdown <= 0) {
          c.countdown = 20;
          this.cb.onCurseShock(18, i18n.pick(c.title));
        }
      } else if (c.active && d > 16) {
        c.active = false;
        c.countdown = 26;
      }
    }

    // Cronômetro de execução das Curiaras no Rio Carrao / Churún
    if (isPlaying && inCanoe && !this.curiaraCompleted && objective >= 3 && objective <= 5) {
      if (!this.curiaraTimerActive && playerPos.z < 300) {
        this.curiaraTimerActive = true;
        this.curiaraTimeLeft = 115;
        this.lastCuriaraWhole = 115;
        this.cb.onToast(
          i18n.pick({
            'es-VE': '🛶 <b>Travesía Cronometrada en Curiara:</b> ¡llega a Isla Ratón antes de que acabe el tiempo!',
            'pt-BR': '🛶 <b>Travessia Cronometrada de Curiara:</b> chegue à Ilha Ratón antes que o tempo acabe!',
            'en-US': '🛶 <b>Timed Curiara Run:</b> Reach Isla Ratón before the river timer expires!',
          }),
          4200,
        );
      }
    }
    if (this.curiaraTimerActive && isPlaying) {
      this.curiaraTimeLeft -= dt;
      const whole = Math.ceil(this.curiaraTimeLeft);
      if (whole !== this.lastCuriaraWhole && whole > 0 && whole <= 15) {
        this.lastCuriaraWhole = whole;
        this.cb.onTimerTick(whole <= 6);
      }
      if (playerPos.z < -102) {
        this.curiaraTimerActive = false;
        this.curiaraCompleted = true;
        this.cb.onCuriaraTimeSuccess();
      } else if (this.curiaraTimeLeft <= 0) {
        this.curiaraTimerActive = false;
        this.cb.onCuriaraTimeExpired();
      } else if (!activeTimed) {
        activeTimed = {
          label: i18n.pick({
            'es-VE': '🛶 Curiara → Isla Ratón',
            'pt-BR': '🛶 Curiara → Ilha Ratón',
            'en-US': '🛶 Curiara → Isla Ratón',
          }),
          remaining: Math.max(0, this.curiaraTimeLeft),
          urgent: this.curiaraTimeLeft <= 15,
          kind: 'curiara',
        };
      }
    }

    return activeTimed;
  }
}
