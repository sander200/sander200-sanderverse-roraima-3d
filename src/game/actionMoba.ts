import * as THREE from 'three';
import { heightAt } from '../world/terrain';
import { WATER_Y } from '../world/layout';
import { MYSTERY_CLUES, type MysteryClueDef } from '../data/content';
import { PlayerController } from '../player/controller';
import { Input } from './input';
import { spriteEngine, type SpriteActor } from '../player/billboard';
import { toon } from '../player/toon';
import { i18n } from './i18n';

export type TerrainElement = 'selva' | 'agua' | 'roca';

export interface TacticalHudState {
  hp: number;
  maxHp: number;
  inStealth: boolean;
  stealthTimer: number;
  terrain: TerrainElement;
  terrainSkillName: string;
  cooldowns: {
    strike: number;
    strikeMax: number;
    terrain: number;
    terrainMax: number;
    dash: number;
    dashMax: number;
    kai: number;
    kaiMax: number;
  };
  boss: {
    name: string;
    subtitle: string;
    hp: number;
    maxHp: number;
  } | null;
  alertLevel: 'calma' | 'alerta' | 'persecucion';
  hurtFlash: boolean;
  barbaraBlessing: boolean;
  comboStealthTerrain: boolean;
}

export interface ActionCallbacks {
  toast: (html: string, ms?: number) => void;
  onStartEncounter: (id: 'barbara_ritual' | 'caiman_playa' | 'caiman_rio' | 'caiman_isla') => void;
  onEncounterCleared: (id: 'barbara_ritual' | 'caiman_playa' | 'caiman_isla') => void;
  onStealthCombo: () => void;
  onPlayerDefeated: () => void;
  onHitAudio: (heavy: boolean) => void;
  onThunderAudio: () => void;
  onGunshotAudio: (dist: number) => void;
  onBlowgunAudio: () => void;
  onSmokeAudio: () => void;
}

interface StealthBush {
  x: number;
  z: number;
  r: number;
  mesh: THREE.Group;
  ring: THREE.Mesh;
}

interface HostileUnit {
  id: string;
  encounter: 'barbara_ritual' | 'caiman_playa' | 'caiman_isla';
  kind: 'sicario' | 'caiman_boss' | 'totem';
  name: string;
  mesh: THREE.Group;
  home: THREE.Vector3;
  pos: THREE.Vector3;
  yaw: number;
  hp: number;
  maxHp: number;
  alive: boolean;
  active: boolean;
  state: 'patrol' | 'alert' | 'chase' | 'windup' | 'stun' | 'root';
  stateTimer: number;
  attackCd: number;
  gunshotCd?: number;
  speed: number;
  detectRange: number;
  visionRing: THREE.Mesh;
  aoeRing?: THREE.Mesh;
  aoePos?: THREE.Vector3;
  aoeTimer?: number;
  aoeRadius?: number;
}

interface RiverBarrel {
  mesh: THREE.Group;
  ring: THREE.Mesh;
  pos: THREE.Vector3;
  active: boolean;
  life: number;
}

interface FxBurst {
  mesh: THREE.Mesh;
  age: number;
  dur: number;
  maxScale: number;
}

export const BARBARA_POS = { x: -68, z: 386 };
export const CAIMAN_CAMP_POS = { x: 8, z: 394 };
export const CAIMAN_ISLA_POS = { x: 76, z: -128 };

const _v1 = new THREE.Vector3();

function buildBarbaraAuraRing(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'barbara-mystic-aura';
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.95, 1.32, 32),
    new THREE.MeshBasicMaterial({
      color: 0xe69448,
      transparent: true,
      opacity: 0.32,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.05;
  ring.name = 'auraRing';
  const inner = new THREE.Mesh(
    new THREE.RingGeometry(0.55, 0.72, 24),
    new THREE.MeshBasicMaterial({
      color: 0xc83e54,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  inner.rotation.x = -Math.PI / 2;
  inner.position.y = 0.06;
  inner.name = 'auraInner';
  g.add(ring, inner);
  return g;
}

function buildMarshAltar(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'barbara-altar';

  // Mesa de madera oscura y piedra del pantanal
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(1.15, 1.35, 0.72, 9),
    new THREE.MeshStandardMaterial({ color: 0x2e231c, roughness: 0.92 }),
  );
  base.position.y = 0.36;
  base.castShadow = true;
  base.receiveShadow = true;
  g.add(base);

  // Caldero de barro con jugo de mando humeante
  const pot = new THREE.Mesh(
    new THREE.SphereGeometry(0.42, 12, 10),
    new THREE.MeshStandardMaterial({ color: 0x261d19, roughness: 0.85 }),
  );
  pot.scale.set(1.1, 0.75, 1.1);
  pot.position.y = 0.92;
  const brew = new THREE.Mesh(
    new THREE.CircleGeometry(0.36, 14),
    new THREE.MeshStandardMaterial({ color: 0x6b1822, emissive: 0x4e0d12, emissiveIntensity: 0.85, roughness: 0.25 }),
  );
  brew.rotation.x = -Math.PI / 2;
  brew.position.y = 1.12;
  g.add(pot, brew);

  // Velas rojas y blancas alrededor del altar
  const candleMatRed = new THREE.MeshStandardMaterial({ color: 0xaa1d24, roughness: 0.65 });
  const candleMatCream = new THREE.MeshStandardMaterial({ color: 0xe6dcc8, roughness: 0.65 });
  const flameMat = new THREE.MeshBasicMaterial({ color: 0xffb84d });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3;
    const h = 0.22 + (i % 2) * 0.12;
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, h, 7), i % 2 === 0 ? candleMatRed : candleMatCream);
    c.position.set(Math.cos(a) * 0.82, 0.72 + h * 0.5, Math.sin(a) * 0.82);
    const fl = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.12, 6), flameMat);
    fl.position.set(c.position.x, 0.72 + h + 0.06, c.position.z);
    fl.name = 'flame';
    g.add(c, fl);
  }

  // Arco de raíces retorcidas con cintas rojas de amarre
  const arch = new THREE.Mesh(
    new THREE.TorusGeometry(2.1, 0.14, 7, 18, Math.PI),
    new THREE.MeshStandardMaterial({ color: 0x3b2a1e, roughness: 0.94 }),
  );
  arch.position.set(0, 0.2, -1.2);
  g.add(arch);

  const ribbonMat = new THREE.MeshStandardMaterial({ color: 0xa61924, roughness: 0.6, side: THREE.DoubleSide });
  for (let i = 0; i < 5; i++) {
    const t = 0.2 + (i / 4) * 0.6;
    const ang = t * Math.PI;
    const rib = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.72), ribbonMat);
    rib.position.set(Math.cos(ang) * 2.05, 0.2 + Math.sin(ang) * 2.05 - 0.38, -1.2);
    g.add(rib);
  }

  const warmLight = new THREE.PointLight(0xff7733, 4.2, 16, 1.7);
  warmLight.position.set(0, 1.65, 0);
  g.add(warmLight);

  return g;
}

function buildStealthBushMesh(radius: number): { mesh: THREE.Group; ring: THREE.Mesh } {
  const g = new THREE.Group();
  const leafMat1 = new THREE.MeshStandardMaterial({ color: 0x244f28, roughness: 0.78, side: THREE.DoubleSide });
  const leafMat2 = new THREE.MeshStandardMaterial({ color: 0x326b31, roughness: 0.72, side: THREE.DoubleSide });

  const frondCount = 18;
  for (let i = 0; i < frondCount; i++) {
    const a = (i / frondCount) * Math.PI * 2 + (i % 3) * 0.17;
    const dist = radius * (0.2 + (i % 4) * 0.19);
    const frond = new THREE.Mesh(new THREE.ConeGeometry(0.46, 1.55 + (i % 3) * 0.28, 5), i % 2 ? leafMat1 : leafMat2);
    frond.position.set(Math.cos(a) * dist, 0.72, Math.sin(a) * dist);
    frond.rotation.z = (Math.random() - 0.5) * 0.42;
    frond.rotation.x = (Math.random() - 0.5) * 0.42;
    frond.castShadow = true;
    g.add(frond);
  }

  // Anillo táctico sutil en el suelo que brilla suavemente al ocultarse dentro
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(radius - 0.14, radius, 28),
    new THREE.MeshBasicMaterial({ color: 0x4cd97b, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.08;
  g.add(ring);

  return { mesh: g, ring };
}

function buildEnemyMesh(kind: 'sicario' | 'caiman_boss' | 'totem'): THREE.Group {
  const g = new THREE.Group();
  if (kind === 'totem') {
    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.30, 1.9, 7),
      new THREE.MeshStandardMaterial({ color: 0x3b261b, roughness: 0.9 }),
    );
    post.position.y = 0.95;
    const skull = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.32, 0),
      new THREE.MeshStandardMaterial({ color: 0x8f1e26, emissive: 0x5c0c12, emissiveIntensity: 0.75, roughness: 0.5 }),
    );
    skull.position.y = 2.05;
    skull.name = 'head';
    const band = new THREE.Mesh(
      new THREE.TorusGeometry(0.38, 0.05, 6, 14),
      new THREE.MeshBasicMaterial({ color: 0xe84a3c }),
    );
    band.rotation.x = Math.PI / 2;
    band.position.y = 1.45;
    g.add(post, skull, band);
    return g;
  }

  const isBoss = kind === 'caiman_boss';
  const scale = isBoss ? 1.16 : 0.98;
  const shirtCol = isBoss ? 0x993524 : 0x3b4438;
  const pantsCol = isBoss ? 0x262422 : 0x2b2d26;

  const legL = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.46, 4, 6), toon(pantsCol));
  legL.position.set(-0.14, 0.42, 0);
  const legR = legL.clone();
  legR.position.x = 0.14;
  legL.name = 'legL';
  legR.name = 'legR';

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.46, 5, 8), toon(shirtCol));
  torso.position.y = 1.08;
  torso.castShadow = true;

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), toon(0xb5835a));
  head.position.y = 1.56;

  // Bandana o sombrero oscuro de los mineros del mercurio
  const hat = new THREE.Mesh(
    isBoss ? new THREE.CylinderGeometry(0.34, 0.36, 0.06, 12) : new THREE.SphereGeometry(0.18, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.55),
    toon(isBoss ? 0x1e1815 : 0x6e1e1e),
  );
  hat.position.y = isBoss ? 1.68 : 1.58;

  // Arma / machete de asalto en la mano derecha
  const weapon = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.08, isBoss ? 0.82 : 0.64),
    new THREE.MeshStandardMaterial({ color: 0x2b3036, metalness: 0.72, roughness: 0.32 }),
  );
  weapon.position.set(0.32, 1.06, 0.36);

  // Indicador de amenaza sobre la cabeza
  const marker = new THREE.Mesh(
    new THREE.OctahedronGeometry(isBoss ? 0.18 : 0.12, 0),
    new THREE.MeshBasicMaterial({ color: isBoss ? 0xff4b3e : 0xf59e0b }),
  );
  marker.position.y = 2.08;
  marker.name = 'marker';

  g.add(legL, legR, torso, head, hat, weapon, marker);
  g.scale.setScalar(scale);
  return g;
}

function buildMinerBargeMesh(): THREE.Group {
  const g = new THREE.Group();
  const hull = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 0.85, 8.6),
    new THREE.MeshStandardMaterial({ color: 0x3b352f, roughness: 0.86 }),
  );
  hull.position.y = 0.35;
  hull.castShadow = true;

  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(3.8, 0.16, 4.6),
    new THREE.MeshStandardMaterial({ color: 0x5c3624, roughness: 0.78 }),
  );
  roof.position.set(0, 2.3, -0.4);

  for (const [px, pz] of [[-1.7, -2.3], [1.7, -2.3], [-1.7, 1.5], [1.7, 1.5]]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.9, 6), toon(0x28231e));
    post.position.set(px, 1.35, pz);
    g.add(post);
  }

  // Reflector de búsqueda nocturna/fluvial
  const lamp = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 10, 8),
    new THREE.MeshBasicMaterial({ color: 0xffd27d }),
  );
  lamp.position.set(0, 2.15, 2.2);
  const beam = new THREE.Mesh(
    new THREE.ConeGeometry(2.6, 12, 12, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xffd782, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false }),
  );
  beam.rotation.x = Math.PI * 0.42;
  beam.position.set(0, 1.4, 7.6);
  g.add(hull, roof, lamp, beam);
  return g;
}

function buildClueMesh(clue: MysteryClueDef): THREE.Group {
  const g = new THREE.Group();
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.45, 0.65, 22),
    new THREE.MeshBasicMaterial({ color: 0xe84a3c, transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.08;

  const core = new THREE.Group();
  core.name = 'float';
  if (clue.id === 'clue_brebaje') {
    const bottle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.14, 0.34, 8),
      new THREE.MeshStandardMaterial({ color: 0x8f1a26, roughness: 0.25, emissive: 0x450910, emissiveIntensity: 0.55 }),
    );
    const ribbon = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.025, 6, 12), toon(0xd9383a));
    ribbon.rotation.x = Math.PI / 2;
    ribbon.position.y = 0.08;
    core.add(bottle, ribbon);
  } else if (clue.id === 'clue_mercurio') {
    const shell = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.05, 0.24, 8),
      new THREE.MeshStandardMaterial({ color: 0xd9a84e, metalness: 0.85, roughness: 0.22 }),
    );
    shell.rotation.z = 0.5;
    const drop = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 10, 8),
      new THREE.MeshStandardMaterial({ color: 0x9aa4ad, metalness: 0.9, roughness: 0.12 }),
    );
    drop.scale.set(1.2, 0.4, 1.2);
    drop.position.set(0.14, -0.1, 0);
    core.add(shell, drop);
  } else if (clue.id === 'clue_amarre') {
    const knot = new THREE.Mesh(
      new THREE.TorusKnotGeometry(0.16, 0.045, 28, 6),
      new THREE.MeshStandardMaterial({ color: 0xa62632, roughness: 0.6, emissive: 0x3d090f, emissiveIntensity: 0.5 }),
    );
    core.add(knot);
  } else {
    const book = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.08, 0.42),
      new THREE.MeshStandardMaterial({ color: 0x425641, roughness: 0.72 }),
    );
    book.rotation.x = 0.3;
    const stain = new THREE.Mesh(
      new THREE.CircleGeometry(0.1, 10),
      new THREE.MeshBasicMaterial({ color: 0x8f1d1d }),
    );
    stain.rotation.x = -Math.PI / 2 + 0.3;
    stain.position.y = 0.05;
    core.add(book, stain);
  }
  core.position.y = 0.72;
  g.add(ring, core);
  return g;
}

/**
 * Motor unificado de Ação Tática MOBA, Sigilo em Terreno, Arco de Doña Bárbara,
 * Atentados/Perseguições de Caimán e Mistério Forense das Mortes do Carrao.
 */
export class ActionMobaDirector {
  readonly group = new THREE.Group();
  readonly barbaraGroup: THREE.Group;
  readonly barbaraSprite: SpriteActor;
  readonly barbaraAltar: THREE.Group;
  readonly clueNodes: { def: MysteryClueDef; mesh: THREE.Group }[] = [];
  private barbaraAura: THREE.Group;
  private barbaraPose: 'idle' | 'arms_crossed' | 'pointing' | 'talking' = 'arms_crossed';
  private barbaraPoseTimer = 0;

  private bushes: StealthBush[] = [];
  private enemies: HostileUnit[] = [];
  private barges: THREE.Group[] = [];
  private chaseSkiff: THREE.Group;
  private chaseSkiffActive = false;
  private chaseSkiffTimer = 0;
  private barrels: RiverBarrel[] = [];
  private barrelSpawnTimer = 0;
  private fxList: FxBurst[] = [];

  private kaiMesh: THREE.Group;
  private kaiSprite: SpriteActor;
  private kaiPos = new THREE.Vector3(-30, 0, 430);
  private kaiAttackTimer = 0;
  private kaiTarget: HostileUnit | null = null;

  hp = 100;
  readonly maxHp = 100;
  barbaraBlessing = false;
  inStealth = false;
  stealthCloakTimer = 0;
  private terrainSpeedBoost = 0;
  private hurtFlashTimer = 0;
  private outOfCombat = 0;
  private recentTerrainCast = 0;
  private stealthComboAwarded = false;

  // Cooldowns das 4 habilidades táticas estilo MOBA
  private cdStrike = 0;
  private cdTerrain = 0;
  private cdDash = 0;
  private cdKai = 0;
  private readonly maxStrike = 1.1;
  private readonly maxTerrain = 7.0;
  private readonly maxDash = 3.2;
  private readonly maxKai = 14.0;

  private triggeredPlayaAmbush = false;
  private triggeredRiverChase = false;
  private triggeredIslaBoss = false;
  private clearedSet = new Set<string>();

  readonly hudState: TacticalHudState = {
    hp: 100,
    maxHp: 100,
    inStealth: false,
    stealthTimer: 0,
    terrain: 'selva',
    terrainSkillName: 'Cepo de Raíces',
    cooldowns: {
      strike: 0, strikeMax: 1.1,
      terrain: 0, terrainMax: 7.0,
      dash: 0, dashMax: 3.2,
      kai: 0, kaiMax: 14.0,
    },
    boss: null,
    alertLevel: 'calma',
    hurtFlash: false,
    barbaraBlessing: false,
    comboStealthTerrain: false,
  };

  constructor(private cb: ActionCallbacks) {
    this.group.name = 'action-moba-system';

    // 1. Santuario del Pantanal y Doña Bárbara (con sus sprites oficiales animados)
    this.barbaraSprite = spriteEngine().spawn('dona_barbara');
    this.barbaraSprite.attachHeadMarker();
    this.barbaraGroup = this.barbaraSprite.root;
    this.barbaraGroup.name = 'dona-barbara';
    this.barbaraGroup.position.set(BARBARA_POS.x, heightAt(BARBARA_POS.x, BARBARA_POS.z), BARBARA_POS.z);
    this.barbaraSprite.facing = 0.65;
    this.barbaraAura = buildBarbaraAuraRing();
    this.barbaraGroup.add(this.barbaraAura);
    this.group.add(this.barbaraGroup);

    this.barbaraAltar = buildMarshAltar();
    const ax = BARBARA_POS.x - 2.6;
    const az = BARBARA_POS.z - 1.8;
    this.barbaraAltar.position.set(ax, heightAt(ax, az), az);
    this.group.add(this.barbaraAltar);

    // 2. 10 Zonas de Maleza de Ocultación (Stealth Bushes estilo MOBA)
    const bushSpots: [number, number, number][] = [
      // Playa de Canaima y ruta al campamento de Caimán
      [-14, 424, 3.2],
      [-2, 404, 3.4],
      [16, 396, 3.3],
      [4, 378, 3.1],
      // Pantanal de Doña Bárbara (para ocultarse y romper los tótems de amarre)
      [-58, 392, 3.5],
      [-74, 394, 3.4],
      [-64, 374, 3.5],
      // Isla Ratón — Arena de Duelo Táctico contra Caimán
      [68, -124, 3.4],
      [84, -122, 3.5],
      [76, -138, 3.5],
    ];
    for (const [bx, bz, br] of bushSpots) {
      const built = buildStealthBushMesh(br);
      built.mesh.position.set(bx, Math.max(WATER_Y + 0.05, heightAt(bx, bz)), bz);
      this.group.add(built.mesh);
      this.bushes.push({ x: bx, z: bz, r: br, mesh: built.mesh, ring: built.ring });
    }

    // 3. Evidencias Forenses 3D del Misterio de las Muertes (la visión de Doña Bárbara se desbloquea consultando su caldero)
    for (const def of MYSTERY_CLUES) {
      if (def.id === 'clue_vision_barbara') continue;
      const mesh = buildClueMesh(def);
      mesh.position.set(def.x, Math.max(WATER_Y + 0.15, heightAt(def.x, def.z)), def.z);
      this.group.add(mesh);
      this.clueNodes.push({ def, mesh });
    }

    // 4. Enemigos Tácticos (Sicarios de Caimán, Jefe Caimán en Isla Ratón y Tótems de Doña Bárbara)
    this.spawnEnemy('playa_sicario_1', 'caiman_playa', 'sicario', 'Sicario del Mercurio', 6, 398, 55, 4.1, 20);
    this.spawnEnemy('playa_sicario_2', 'caiman_playa', 'sicario', 'Vigía de Caimán', 14, 388, 55, 4.3, 20);

    this.spawnEnemy('totem_amarre_1', 'barbara_ritual', 'totem', 'Tótem de Amarre I', -60, 381, 45, 0, 22);
    this.spawnEnemy('totem_amarre_2', 'barbara_ritual', 'totem', 'Tótem de Amarre II', -75, 389, 45, 0, 22);
    this.spawnEnemy('totem_amarre_3', 'barbara_ritual', 'totem', 'Tótem de Amarre III', -66, 372, 45, 0, 22);

    this.spawnEnemy('isla_caiman_boss', 'caiman_isla', 'caiman_boss', 'Caimán · Patrón del Mercurio', CAIMAN_ISLA_POS.x, CAIMAN_ISLA_POS.z, 175, 4.9, 28);
    this.spawnEnemy('isla_sicario_1', 'caiman_isla', 'sicario', 'Escolta de Caimán', CAIMAN_ISLA_POS.x - 8, CAIMAN_ISLA_POS.z + 5, 65, 4.4, 24);
    this.spawnEnemy('isla_sicario_2', 'caiman_isla', 'sicario', 'Escolta de Caimán', CAIMAN_ISLA_POS.x + 8, CAIMAN_ISLA_POS.z - 5, 65, 4.4, 24);

    // 5. Balsas Mineras en el Río Carrao/Churún + Lancha Perseguidora de Caimán
    const bargeSpots: [number, number, number][] = [
      [18, 162, 0.35],
      [-28, 30, -0.4],
    ];
    for (const [bx, bz, rot] of bargeSpots) {
      const barge = buildMinerBargeMesh();
      barge.position.set(bx, WATER_Y, bz);
      barge.rotation.y = rot;
      this.group.add(barge);
      this.barges.push(barge);
    }

    this.chaseSkiff = buildMinerBargeMesh();
    this.chaseSkiff.scale.set(0.58, 0.62, 0.62);
    this.chaseSkiff.visible = false;
    this.group.add(this.chaseSkiff);

    // Barriles explosivos / bengalas arrojadas durante la persecución fluvial
    for (let i = 0; i < 6; i++) {
      const bg = new THREE.Group();
      const drum = new THREE.Mesh(
        new THREE.CylinderGeometry(0.42, 0.42, 0.95, 10),
        new THREE.MeshStandardMaterial({ color: 0xb52b21, roughness: 0.45, metalness: 0.35, emissive: 0x5c1108, emissiveIntensity: 0.5 }),
      );
      drum.position.y = 0.25;
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(2.6, 3.2, 24),
        new THREE.MeshBasicMaterial({ color: 0xff4030, transparent: true, opacity: 0.68, side: THREE.DoubleSide, depthWrite: false }),
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.14;
      bg.add(drum, ring);
      bg.visible = false;
      this.group.add(bg);
      this.barrels.push({ mesh: bg, ring, pos: new THREE.Vector3(), active: false, life: 0 });
    }

    // 6. Compañero Kai (aliado invocable con K en combate táctico)
    this.kaiMesh = new THREE.Group();
    this.kaiMesh.name = 'kai-ally';
    this.kaiPos.set(-30, heightAt(-30, 430), 430);
    this.kaiMesh.position.copy(this.kaiPos);
    this.kaiSprite = spriteEngine().spawn('kai');
    this.kaiSprite.setShadow(false);
    this.kaiMesh.add(this.kaiSprite.root);
    this.group.add(this.kaiMesh);
  }

  private spawnEnemy(
    id: string,
    encounter: HostileUnit['encounter'],
    kind: HostileUnit['kind'],
    name: string,
    x: number,
    z: number,
    maxHp: number,
    speed: number,
    detectRange: number,
  ) {
    const mesh = buildEnemyMesh(kind);
    const y = Math.max(WATER_Y + 0.1, heightAt(x, z));
    mesh.position.set(x, y, z);

    const visionRing = new THREE.Mesh(
      new THREE.RingGeometry(kind === 'totem' ? 4.2 : 1.1, kind === 'totem' ? 4.6 : 1.35, 22),
      new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.32, side: THREE.DoubleSide, depthWrite: false }),
    );
    visionRing.rotation.x = -Math.PI / 2;
    visionRing.position.y = 0.08;
    mesh.add(visionRing);

    const aoeRing = new THREE.Mesh(
      new THREE.RingGeometry(0.2, kind === 'caiman_boss' ? 3.8 : 2.6, 26),
      new THREE.MeshBasicMaterial({ color: 0xff3b30, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false }),
    );
    aoeRing.rotation.x = -Math.PI / 2;
    aoeRing.visible = false;
    this.group.add(aoeRing);

    // Tótems solo aparecen si se activa el ritual de Doña Bárbara; Isla Ratón inicia activo al acercarse
    const active = encounter === 'caiman_playa' || encounter === 'caiman_isla';
    mesh.visible = active;
    this.group.add(mesh);

    this.enemies.push({
      id,
      encounter,
      kind,
      name,
      mesh,
      home: new THREE.Vector3(x, y, z),
      pos: new THREE.Vector3(x, y, z),
      yaw: 0,
      hp: maxHp,
      maxHp,
      alive: true,
      active,
      state: 'patrol',
      stateTimer: 0,
      attackCd: 1.4,
      speed,
      detectRange,
      visionRing,
      aoeRing,
      aoePos: new THREE.Vector3(),
      aoeTimer: 0,
      aoeRadius: kind === 'caiman_boss' ? 3.8 : 2.7,
    });
  }

  syncState(foundClues: string[], clearedAmbushes: string[], barbaraAlly: boolean) {
    this.barbaraBlessing = barbaraAlly;
    this.clearedSet = new Set(clearedAmbushes);
    for (const c of this.clueNodes) {
      c.mesh.visible = !foundClues.includes(c.def.id);
    }
    for (const e of this.enemies) {
      if (this.clearedSet.has(e.encounter)) {
        e.alive = false;
        e.active = false;
        e.mesh.visible = false;
        if (e.aoeRing) e.aoeRing.visible = false;
      }
    }
  }

  setStoryStage(objective: number) {
    // Kai y los sicarios de la costa aparecen tras hablar con Nayara (no amontonados al inicio)
    const afterIntro = objective >= 1;
    this.kaiMesh.visible = afterIntro;
    for (const e of this.enemies) {
      if (e.encounter === 'caiman_playa' && e.alive && !this.clearedSet.has('caiman_playa')) {
        e.active = afterIntro;
        e.mesh.visible = afterIntro;
      }
    }
  }

  setBarbaraPose(pose: 'idle' | 'arms_crossed' | 'pointing' | 'talking', duration = 4.5) {
    this.barbaraPose = pose;
    this.barbaraPoseTimer = duration;
  }

  startBarbaraRitual() {
    if (this.clearedSet.has('barbara_ritual')) return;
    this.setBarbaraPose('pointing', 8.0);
    for (const e of this.enemies) {
      if (e.encounter === 'barbara_ritual') {
        e.alive = true;
        e.active = true;
        e.hp = e.maxHp;
        e.mesh.visible = true;
        e.state = 'chase';
      }
    }
    this.cb.onStartEncounter('barbara_ritual');
  }

  triggerPlayaAmbushNow() {
    if (this.clearedSet.has('caiman_playa') || this.triggeredPlayaAmbush) return;
    this.triggeredPlayaAmbush = true;
    for (const e of this.enemies) {
      if (e.encounter === 'caiman_playa' && e.alive) {
        e.active = true;
        e.mesh.visible = true;
        e.state = 'chase';
      }
    }
    this.cb.onStartEncounter('caiman_playa');
  }

  heal(amount: number) {
    this.hp = Math.min(this.maxHp, this.hp + amount);
  }

  /** Alterna ocultamento tático no mato (tecla C ou botão HUD). */
  manualHide = false;
  private cdBlowgun = 0;
  private cdSmoke = 0;

  toggleHide(): boolean {
    this.manualHide = !this.manualHide;
    return this.manualHide;
  }

  /** Alerta inimigos em um raio acústico (usado quando uma minitarefa Pemón falha ou ocorre disparo). */
  alertFromNoise(pos: THREE.Vector3, radius: number): number {
    let alerted = 0;
    for (const e of this.enemies) {
      if (!e.alive || e.kind === 'totem') continue;
      const d = Math.hypot(e.pos.x - pos.x, e.pos.z - pos.z);
      if (d <= radius) {
        e.active = true;
        e.mesh.visible = true;
        e.state = 'chase';
        e.stateTimer = 4.5;
        alerted++;
      }
    }
    this.spawnFx(pos, 0xf87171, Math.min(14, radius * 0.45), 0.7);
    return alerted;
  }

  /** Disparo silencioso de zarabatana Pemón com dardo de curare (G) — não quebra sigilo! */
  castBlowgun(player: PlayerController, inCanoe: boolean, ammo: number): { fired: boolean; hitPos: THREE.Vector3 } {
    const aimDirX = Math.sin(player.yaw);
    const aimDirZ = Math.cos(player.yaw);
    const defaultHit = new THREE.Vector3(player.pos.x + aimDirX * 14, player.pos.y + 1.0, player.pos.z + aimDirZ * 14);
    if (inCanoe || this.cdBlowgun > 0) return { fired: false, hitPos: defaultHit };
    if (ammo <= 0) {
      this.cb.toast(
        i18n.pick({
          'es-VE': '🎯 Sin dardos de curare — completa una minitarea Pemón para fabricarlos.',
          'pt-BR': '🎯 Sem dardos de curare — complete uma minitarefa Pemón para fabricá-los.',
          'en-US': '🎯 Out of curare darts — complete a Pemón mini-task to craft more.',
        }),
        2400,
      );
      return { fired: false, hitPos: defaultHit };
    }
    this.cdBlowgun = 1.6;
    this.cb.onBlowgunAudio();

    let best: HostileUnit | null = null;
    let bestScore = 999;
    for (const e of this.enemies) {
      if (!e.alive || !e.active) continue;
      const dx = e.pos.x - player.pos.x;
      const dz = e.pos.z - player.pos.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 25 || dist < 1.2) continue;
      const dot = (dx * aimDirX + dz * aimDirZ) / dist;
      if (dot > 0.55 && dist < bestScore) {
        bestScore = dist;
        best = e;
      }
    }

    if (best) {
      this.damageEnemy(best, this.inStealth ? 52 : 34, 3.0, player.pos);
      this.spawnFx(best.pos, 0x34d399, 3.6, 0.4);
      this.cb.toast(
        i18n.pick({
          'es-VE': `🎯 <b>Dardo de Curare</b> impactó en ${best.name} (aturdido y envenenado).`,
          'pt-BR': `🎯 <b>Dardo de Curare</b> atingiu ${best.name} (atordoado e envenenado).`,
          'en-US': `🎯 <b>Curare Dart</b> hit ${best.name} (stunned & poisoned).`,
        }),
        2400,
      );
      return { fired: true, hitPos: best.pos.clone() };
    }
    this.spawnFx(defaultHit, 0x34d399, 2.2, 0.3);
    this.cb.toast(
      i18n.pick({
        'es-VE': '🎯 Dardo de curare lanzado en silencio.',
        'pt-BR': '🎯 Dardo de curare disparado em silêncio.',
        'en-US': '🎯 Curare dart fired silently.',
      }),
      1600,
    );
    return { fired: true, hitPos: defaultHit };
  }

  /** Bomba de fumaça / resina de proteção (H) — oculta Sander e corta perseguição armada. */
  castSmoke(player: PlayerController, inCanoe: boolean, ammo: number): boolean {
    if (inCanoe || this.cdSmoke > 0) return false;
    if (ammo <= 0) {
      this.cb.toast(
        i18n.pick({
          'es-VE': '💨 Sin bombas de humo — escóndete en la maleza (C) o completa tareas Pemón.',
          'pt-BR': '💨 Sem bombas de fumaça — oculte-se no mato (C) ou faça tarefas Pemón.',
          'en-US': '💨 No smoke bombs left — hide in brush (C) or complete Pemón tasks.',
        }),
        2400,
      );
      return false;
    }
    this.cdSmoke = 5.0;
    this.stealthCloakTimer = Math.max(this.stealthCloakTimer, 5.2);
    this.cb.onSmokeAudio();
    this.spawnFx(player.pos, 0xcbd5e1, 8.8, 0.78);
    for (const e of this.enemies) {
      if (e.alive && e.active && Math.hypot(e.pos.x - player.pos.x, e.pos.z - player.pos.z) < 18) {
        e.state = 'alert';
        e.stateTimer = 3.2;
      }
    }
    this.cb.toast(
      i18n.pick({
        'es-VE': '💨 <b>Humo de Resina:</b> ¡oculto por 5s! Escapa entre la maleza.',
        'pt-BR': '💨 <b>Fumaça de Resina:</b> oculto por 5s! Fuja pelo mato.',
        'en-US': '💨 <b>Resin Smoke:</b> Cloaked for 5s! Slip into the brush.',
      }),
      2600,
    );
    return true;
  }

  /** Aplica dano externo vindo de cobras, fome ou conjuros de Doña Bárbara. */
  applyExternalDamage(player: PlayerController, rawDmg: number, reason: string, bypassIFrame = false) {
    if (!bypassIFrame && player.iFrame > 0) return;
    const dmg = Math.max(1, Math.round(rawDmg * (this.barbaraBlessing ? 0.78 : 1.0)));
    this.hp = Math.max(0, this.hp - dmg);
    this.hurtFlashTimer = 0.42;
    this.outOfCombat = 0;
    if (!bypassIFrame) player.iFrame = 0.55;
    this.cb.onHitAudio(dmg >= 12);
    if (reason) this.cb.toast(`💥 ${reason} (-${dmg})`, 2200);
    if (this.hp <= 0) {
      this.hp = this.maxHp;
      this.cb.onPlayerDefeated();
    }
  }

  private spawnGunshotTracer(from: THREE.Vector3, to: THREE.Vector3) {
    const mid = new THREE.Vector3().addVectors(from, to).multiplyScalar(0.5);
    mid.y += 1.1;
    const len = Math.max(0.5, from.distanceTo(to));
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.035, 0.035, len, 6),
      new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.92 }),
    );
    mesh.position.copy(mid);
    const dir = new THREE.Vector3().subVectors(to, from).normalize();
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    this.group.add(mesh);
    this.fxList.push({ mesh, age: 0, dur: 0.16, maxScale: 0.12 });
  }

  detectTerrain(pos: THREE.Vector3): TerrainElement {
    const h = heightAt(pos.x, pos.z);
    if (h < 1.15) return 'agua';
    if (pos.y > 42 || h > 34) return 'roca';
    return 'selva';
  }

  private spawnFx(pos: THREE.Vector3, color: number, maxScale: number, dur = 0.55) {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.45, 0.92, 26),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(pos.x, Math.max(WATER_Y + 0.14, pos.y + 0.18), pos.z);
    this.group.add(ring);
    this.fxList.push({ mesh: ring, age: 0, dur, maxScale });
  }

  /** Ejecuta Golpe de Machete / Emboscada (F) */
  castStrike(player: PlayerController, inCanoe: boolean) {
    if (inCanoe || this.cdStrike > 0) return;
    this.cdStrike = this.maxStrike;
    player.attackWindow = 0.28;

    const fromStealth = this.inStealth;
    const baseDmg = fromStealth ? 56 : 26;
    const dmg = this.barbaraBlessing ? Math.round(baseDmg * 1.18) : baseDmg;
    const range = fromStealth ? 4.4 : 3.2;

    this.spawnFx(player.pos, fromStealth ? 0x4cd97b : 0xf4c468, range * 1.15, 0.36);

    let hits = 0;
    for (const e of this.enemies) {
      if (!e.alive || !e.active) continue;
      const dist = Math.hypot(e.pos.x - player.pos.x, e.pos.z - player.pos.z);
      if (dist <= range) {
        this.damageEnemy(e, dmg, fromStealth ? 1.85 : 0.45, player.pos);
        hits++;
      }
    }

    if (fromStealth) {
      this.stealthCloakTimer = 0;
      if (hits > 0) {
        this.cb.onHitAudio(true);
        this.cb.toast(`🌿 <b>Emboscada Crítica ×2.2</b> (${dmg} daño + aturdido)`, 2200);
        if (this.recentTerrainCast > 0 && !this.stealthComboAwarded) {
          this.stealthComboAwarded = true;
          this.cb.onStealthCombo();
        }
      }
    } else if (hits > 0) {
      this.cb.onHitAudio(false);
    }
  }

  /** Ejecuta Poder de Terreno MOBA adaptativo (R) */
  castTerrainSkill(player: PlayerController, inCanoe: boolean) {
    if (this.cdTerrain > 0) return;
    this.cdTerrain = this.maxTerrain;
    this.recentTerrainCast = 6.5;

    const terrain = inCanoe ? 'agua' : this.detectTerrain(player.pos);
    if (terrain === 'selva') {
      // Cepo de Raíces: enraíza y daña enemigos en área
      this.spawnFx(player.pos, 0x3bd16f, 8.8, 0.72);
      let rooted = 0;
      for (const e of this.enemies) {
        if (!e.alive || !e.active) continue;
        const d = Math.hypot(e.pos.x - player.pos.x, e.pos.z - player.pos.z);
        if (d < 8.5) {
          this.damageEnemy(e, 24, 0, player.pos);
          e.state = 'root';
          e.stateTimer = 3.2;
          rooted++;
        }
      }
      this.cb.onHitAudio(true);
      this.cb.toast(rooted > 0 ? `🌿 <b>Cepo de Raíces:</b> ${rooted} enemigo(s) inmovilizados (3s).` : '🌿 <b>Cepo de Raíces:</b> trampa de selva desplegada.', 2400);
    } else if (terrain === 'agua') {
      // Velo de Vapor y Tanino: ocultación táctica + velocidad
      this.stealthCloakTimer = 3.6;
      this.terrainSpeedBoost = 3.6;
      this.spawnFx(player.pos, 0x6ec9e8, 7.2, 0.8);
      for (const e of this.enemies) {
        if (!e.alive || !e.active) continue;
        if (Math.hypot(e.pos.x - player.pos.x, e.pos.z - player.pos.z) < 10) {
          e.state = 'alert';
          e.stateTimer = 2.5;
        }
      }
      this.cb.toast('💧 <b>Velo de Tanino:</b> oculto entre el vapor y velocidad aumentada.', 2400);
    } else {
      // Estallido de Cuarzo: gran daño rompedefensa en roca/tepuy
      this.spawnFx(player.pos, 0xf2a65a, 9.5, 0.65);
      let smashed = 0;
      for (const e of this.enemies) {
        if (!e.alive || !e.active) continue;
        if (Math.hypot(e.pos.x - player.pos.x, e.pos.z - player.pos.z) < 9.2) {
          this.damageEnemy(e, 46, 1.3, player.pos);
          smashed++;
        }
      }
      this.cb.onThunderAudio();
      this.cb.toast(smashed > 0 ? `🪨 <b>Estallido de Cuarzo:</b> ¡${smashed} objetivo(s) aturdidos!` : '🪨 <b>Estallido de Cuarzo</b> detonado.', 2400);
    }
  }

  /** Esquiva Sombra / Dash invulnerable (X) */
  castDash(player: PlayerController, inCanoe: boolean) {
    if (this.cdDash > 0) return;
    this.cdDash = this.maxDash;
    player.iFrame = 0.62;
    player.rolling = 0.42;
    if (!inCanoe) {
      player.push.x += Math.sin(player.yaw) * 26;
      player.push.z += Math.cos(player.yaw) * 26;
    }
    this.spawnFx(player.pos, 0xdbe8f5, 3.2, 0.35);
    this.cb.toast('⚡ <b>Esquiva Sombra</b> (invulnerable)', 1200);
  }

  /** Llamar a Kai (K): embiste y aturde al enemigo cercano */
  castKai(player: PlayerController, inCanoe: boolean) {
    if (inCanoe || this.cdKai > 0) return;
    this.cdKai = this.maxKai;
    let nearest: HostileUnit | null = null;
    let bestD = 32;
    for (const e of this.enemies) {
      if (!e.alive || !e.active) continue;
      const d = Math.hypot(e.pos.x - player.pos.x, e.pos.z - player.pos.z);
      if (d < bestD) { bestD = d; nearest = e; }
    }
    this.kaiTarget = nearest;
    this.kaiAttackTimer = 3.2;
    if (nearest) {
      this.cb.toast(`🐕 <b>¡Kai al ataque!</b> Embiste a ${nearest.name}.`, 2400);
    } else {
      this.cb.toast('🐕 <b>Kai</b> vigila tu flanco y olfatea pistas cercanas.', 2200);
    }
  }

  private damageEnemy(e: HostileUnit, amount: number, stunSec: number, fromPos: THREE.Vector3) {
    e.hp = Math.max(0, e.hp - amount);
    if (stunSec > 0) {
      e.state = 'stun';
      e.stateTimer = Math.max(e.stateTimer, stunSec);
    }
    if (e.kind !== 'totem') {
      const dx = e.pos.x - fromPos.x;
      const dz = e.pos.z - fromPos.z;
      const len = Math.hypot(dx, dz) || 1;
      e.pos.x += (dx / len) * 1.35;
      e.pos.z += (dz / len) * 1.35;
    }
    this.spawnFx(e.pos, 0xff8c42, 2.6, 0.3);

    if (e.hp <= 0) {
      e.alive = false;
      e.active = false;
      e.mesh.visible = false;
      if (e.aoeRing) e.aoeRing.visible = false;
      this.heal(14);
      this.cb.toast(`🏅 <b>${e.name}</b> neutralizado (+14 vida).`, 2400);
      this.checkEncounterCleared(e.encounter);
    }
  }

  private checkEncounterCleared(enc: HostileUnit['encounter']) {
    if (this.clearedSet.has(enc)) return;
    const stillAlive = this.enemies.some(e => e.encounter === enc && e.alive);
    if (!stillAlive) {
      this.clearedSet.add(enc);
      this.cb.onEncounterCleared(enc);
    }
  }

  private hurtPlayer(player: PlayerController, rawDmg: number, reason: string) {
    if (player.iFrame > 0) return;
    const dmg = Math.round(rawDmg * (this.barbaraBlessing ? 0.72 : 1.0));
    this.hp = Math.max(0, this.hp - dmg);
    this.hurtFlashTimer = 0.42;
    this.outOfCombat = 0;
    player.iFrame = 0.65;
    this.cb.onHitAudio(true);
    this.cb.toast(`💥 ${reason} (-${dmg} vida)`, 2200);
    if (this.hp <= 0) {
      this.hp = 75;
      this.cb.onPlayerDefeated();
    }
  }

  update(
    dt: number,
    t: number,
    player: PlayerController,
    input: Input,
    inCanoe: boolean,
    isPlaying: boolean,
  ): TacticalHudState {
    this.cdStrike = Math.max(0, this.cdStrike - dt);
    this.cdTerrain = Math.max(0, this.cdTerrain - dt);
    this.cdDash = Math.max(0, this.cdDash - dt);
    this.cdKai = Math.max(0, this.cdKai - dt);
    this.cdBlowgun = Math.max(0, this.cdBlowgun - dt);
    this.cdSmoke = Math.max(0, this.cdSmoke - dt);
    this.stealthCloakTimer = Math.max(0, this.stealthCloakTimer - dt);
    this.terrainSpeedBoost = Math.max(0, this.terrainSpeedBoost - dt);
    this.hurtFlashTimer = Math.max(0, this.hurtFlashTimer - dt);
    this.recentTerrainCast = Math.max(0, this.recentTerrainCast - dt);

    // Animar Doña Bárbara (sprites oficiais: brazos cruzados, señalando pistas, explicando, ronda suave) y su altar
    const bPos = this.barbaraGroup.position;
    const dxB = player.pos.x - bPos.x;
    const dzB = player.pos.z - bPos.z;
    const distB = Math.hypot(dxB, dzB);
    let bSpeed = 0;
    if (this.barbaraPoseTimer > 0) {
      this.barbaraPoseTimer = Math.max(0, this.barbaraPoseTimer - dt);
      if (this.barbaraPoseTimer === 0) this.barbaraPose = this.barbaraBlessing ? 'idle' : 'arms_crossed';
    }
    if (!isPlaying && distB < 6.5) {
      this.barbaraSprite.facing = Math.atan2(dxB, dzB);
    } else if (distB < 11.5) {
      this.barbaraSprite.facing = Math.atan2(dxB, dzB);
    } else {
      // Ronda tranquila junto a su caldero místico en el pantanal
      const cyc = (t + 2.5) % 14.0;
      if (cyc < 6.0) {
        const ang = (cyc / 6.0) * Math.PI * 2.0;
        const tx = BARBARA_POS.x + Math.cos(ang) * 1.4;
        const tz = BARBARA_POS.z + Math.sin(ang) * 1.2;
        const vx = tx - bPos.x;
        const vz = tz - bPos.z;
        const step = Math.hypot(vx, vz);
        if (step > 0.03) {
          this.barbaraSprite.facing = Math.atan2(vx, vz);
          const mv = Math.min(step, dt * 1.15);
          bPos.x += (vx / step) * mv;
          bPos.z += (vz / step) * mv;
          bPos.y = heightAt(bPos.x, bPos.z);
          bSpeed = 1.15;
        }
      }
    }
    const camNow = spriteEngine().camera.current;
    if (camNow) {
      const talkingNow = (!isPlaying && distB < 6.5) || (this.barbaraPose === 'talking' && this.barbaraPoseTimer > 0);
      const pointingNow = !talkingNow && this.barbaraPose === 'pointing' && this.barbaraPoseTimer > 0;
      const crossedNow = !talkingNow && !pointingNow && bSpeed < 0.1 && (this.barbaraPose === 'arms_crossed' || (!this.barbaraBlessing && distB < 14));
      this.barbaraSprite.update(dt, t, camNow, bSpeed, {
        talking: talkingNow,
        explaining: talkingNow,
        pointing: pointingNow,
        armsCrossed: crossedNow,
      });
      this.barbaraSprite.updateHeadMarker(dt, player.pos, camNow, !isPlaying, 5.2);
    }
    const auraR = this.barbaraAura.getObjectByName('auraRing');
    const auraI = this.barbaraAura.getObjectByName('auraInner');
    if (auraR) {
      auraR.rotation.z = t * 0.45;
      auraR.scale.setScalar(1 + Math.sin(t * 2.4) * 0.06);
    }
    if (auraI) {
      auraI.rotation.z = -t * 0.7;
      auraI.scale.setScalar(1 + Math.cos(t * 2.4) * 0.08);
    }
    this.barbaraAltar.traverse(o => {
      if (o.name === 'flame') {
        o.scale.y = 0.85 + Math.sin(t * 11 + o.position.x * 7) * 0.25;
      }
    });
    for (let i = 0; i < this.clueNodes.length; i++) {
      const cn = this.clueNodes[i];
      if (!cn.mesh.visible) continue;
      const fl = cn.mesh.getObjectByName('float');
      if (fl) {
        fl.rotation.y = t * 1.4 + i;
        fl.position.y = 0.72 + Math.sin(t * 2.8 + i) * 0.08;
      }
    }

    // Animar FX expansivos
    for (let i = this.fxList.length - 1; i >= 0; i--) {
      const fx = this.fxList[i];
      fx.age += dt;
      const p = fx.age / fx.dur;
      if (p >= 1) {
        this.group.remove(fx.mesh);
        fx.mesh.geometry.dispose();
        (fx.mesh.material as THREE.Material).dispose();
        this.fxList.splice(i, 1);
      } else {
        fx.mesh.scale.setScalar(1 + p * fx.maxScale);
        (fx.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - p) * 0.85;
      }
    }

    // 1. Detectar Terreno y Ocultación en Maleza (Stealth MOBA)
    const terrain = inCanoe ? 'agua' : this.detectTerrain(player.pos);
    let insideBush = false;
    for (const b of this.bushes) {
      const d = Math.hypot(player.pos.x - b.x, player.pos.z - b.z);
      const here = !inCanoe && d < b.r;
      if (here) insideBush = true;
      const ringMat = b.ring.material as THREE.MeshBasicMaterial;
      ringMat.opacity = here ? 0.62 + Math.sin(t * 5) * 0.14 : 0.16;
    }
    if (isPlaying && input.hit('KeyC') && !inCanoe) {
      this.manualHide = !this.manualHide;
    }
    if (inCanoe || player.speedNow > 5.8) this.manualHide = false;
    const crouching = !inCanoe && (input.down('KeyC') || this.manualHide);
    this.inStealth = !inCanoe && (this.stealthCloakTimer > 0 || (insideBush && (crouching || player.speedNow < 4.4)) || (crouching && player.speedNow < 2.2));

    if (this.terrainSpeedBoost > 0 && !inCanoe && player.speedNow > 0.3) {
      player.push.x += Math.sin(player.yaw) * 2.4;
      player.push.z += Math.cos(player.yaw) * 2.4;
    }

    // 2. Controles tácticos activos cuando se está jugando
    if (isPlaying) {
      if (input.hit('KeyF')) this.castStrike(player, inCanoe);
      if (input.hit('KeyR')) this.castTerrainSkill(player, inCanoe);
      if (input.hit('KeyX')) this.castDash(player, inCanoe);
      if (input.hit('KeyK')) this.castKai(player, inCanoe);
    }

    // 3. Disparadores automáticos de emboscadas de Caimán y persecución fluvial
    if (isPlaying) {
      if (!inCanoe && !this.triggeredPlayaAmbush && !this.clearedSet.has('caiman_playa')) {
        if (Math.hypot(player.pos.x - CAIMAN_CAMP_POS.x, player.pos.z - CAIMAN_CAMP_POS.z) < 22) {
          this.triggerPlayaAmbushNow();
        }
      }
      if (!inCanoe && !this.triggeredIslaBoss && !this.clearedSet.has('caiman_isla')) {
        if (Math.hypot(player.pos.x - CAIMAN_ISLA_POS.x, player.pos.z - CAIMAN_ISLA_POS.z) < 25) {
          this.triggeredIslaBoss = true;
          this.cb.onStartEncounter('caiman_isla');
        }
      }
      if (inCanoe && !this.triggeredRiverChase && player.pos.z < 210 && player.pos.z > -90) {
        this.triggeredRiverChase = true;
        this.chaseSkiffActive = true;
        this.chaseSkiffTimer = 26;
        this.chaseSkiff.visible = true;
        this.chaseSkiff.position.set(player.pos.x + 8, WATER_Y, player.pos.z + 26);
        this.cb.onStartEncounter('caiman_rio');
      }
    }

    // 4. Persecución fluvial de Caimán con barriles explosivos en el Carrao/Churún
    for (let i = 0; i < this.barges.length; i++) {
      this.barges[i].position.y = WATER_Y + Math.sin(t * 1.8 + i) * 0.08;
    }
    if (this.chaseSkiffActive && isPlaying) {
      this.chaseSkiffTimer -= dt;
      if (!inCanoe || player.pos.z < -95 || this.chaseSkiffTimer <= 0) {
        this.chaseSkiffActive = false;
        this.chaseSkiff.visible = false;
      } else {
        const tx = player.pos.x + Math.sin(t * 1.4) * 7.5;
        const tz = player.pos.z + 18;
        this.chaseSkiff.position.x += (tx - this.chaseSkiff.position.x) * Math.min(1, dt * 1.8);
        this.chaseSkiff.position.z += (tz - this.chaseSkiff.position.z) * Math.min(1, dt * 2.2);
        this.chaseSkiff.position.y = WATER_Y + Math.sin(t * 4) * 0.1;
        this.chaseSkiff.lookAt(player.pos.x, WATER_Y, player.pos.z);

        this.barrelSpawnTimer -= dt;
        if (this.barrelSpawnTimer <= 0) {
          this.barrelSpawnTimer = 3.1;
          const free = this.barrels.find(b => !b.active);
          if (free) {
            free.active = true;
            free.life = 7.5;
            free.pos.set(player.pos.x + (Math.random() - 0.5) * 14, WATER_Y, player.pos.z - 22 - Math.random() * 14);
            free.mesh.position.copy(free.pos);
            free.mesh.visible = true;
          }
        }
      }
    }
    for (const b of this.barrels) {
      if (!b.active) continue;
      b.life -= dt;
      b.mesh.position.y = WATER_Y + Math.sin(t * 4.5 + b.pos.x) * 0.09;
      const pulse = 0.88 + Math.sin(t * 9) * 0.14;
      b.ring.scale.setScalar(pulse);
      if (isPlaying && Math.hypot(player.pos.x - b.pos.x, player.pos.z - b.pos.z) < 3.1) {
        b.active = false;
        b.mesh.visible = false;
        this.spawnFx(b.pos, 0xff5a2b, 5.2, 0.45);
        this.hurtPlayer(player, 16, '¡Barril explosivo de Caimán!');
      } else if (b.life <= 0) {
        b.active = false;
        b.mesh.visible = false;
      }
    }

    // 5. IA de Enemigos (Persecución, Visión contra Sigilo, Bombas Telegráficas de Caimán)
    let anyChase = false;
    let anyAlert = false;
    let activeBoss: TacticalHudState['boss'] = null;

    for (const e of this.enemies) {
      if (!e.alive || !e.active) continue;

      const distP = Math.hypot(player.pos.x - e.pos.x, player.pos.z - e.pos.z);
      e.attackCd = Math.max(0, e.attackCd - dt);

      // Mostrar barra de jefe cuando Caimán o el Ritual de Doña Bárbara están cerca
      if (e.kind === 'caiman_boss' && distP < 42) {
        activeBoss = { name: e.name, subtitle: 'Emboscada en Isla Ratón · Usa maleza (C) y Poder de Terreno (R)', hp: e.hp, maxHp: e.maxHp };
      }

      // Explosión AoE telegrafiada pendiente
      if (e.aoeTimer && e.aoeTimer > 0 && e.aoeRing && e.aoePos) {
        e.aoeTimer -= dt;
        const prog = 1 - Math.max(0, e.aoeTimer) / 1.15;
        e.aoeRing.scale.setScalar(0.35 + prog * 0.65);
        if (e.aoeTimer <= 0) {
          e.aoeRing.visible = false;
          this.spawnFx(e.aoePos, 0xff4b2b, (e.aoeRadius ?? 3.2) * 1.2, 0.42);
          if (isPlaying && !inCanoe && Math.hypot(player.pos.x - e.aoePos.x, player.pos.z - e.aoePos.z) < (e.aoeRadius ?? 3.2)) {
            this.hurtPlayer(player, e.kind === 'caiman_boss' ? 22 : 16, e.kind === 'totem' ? 'Pulso del amarre de selva' : 'Bomba de bengala de Caimán');
          }
        }
      }

      if (e.state === 'stun' || e.state === 'root') {
        e.stateTimer -= dt;
        (e.visionRing.material as THREE.MeshBasicMaterial).color.setHex(e.state === 'root' ? 0x3bd16f : 0x60a5fa);
        if (e.stateTimer <= 0) e.state = 'alert';
        continue;
      }

      const effectiveDetect = this.inStealth ? 3.8 : e.detectRange;
      if (e.kind === 'totem') {
        // Tótem de Doña Bárbara pulsa ondas de amarre periódicas si estás cerca
        const head = e.mesh.getObjectByName('head');
        if (head) head.rotation.y = t * 2.2;
        if (isPlaying && !inCanoe && distP < 20) {
          anyChase = true;
          if (e.attackCd <= 0 && e.aoeRing && e.aoePos) {
            e.attackCd = 4.2;
            e.aoePos.set(player.pos.x, heightAt(player.pos.x, player.pos.z) + 0.1, player.pos.z);
            e.aoeRing.position.copy(e.aoePos);
            e.aoeRing.visible = true;
            e.aoeTimer = 1.15;
          }
        }
        continue;
      }

      // Unidades móviles: Sicarios y Caimán Jefe
      if (!inCanoe && isPlaying && distP < effectiveDetect) {
        e.state = 'chase';
      } else if (e.state === 'chase' && (this.inStealth || distP > e.detectRange * 1.45 || inCanoe)) {
        e.state = 'alert';
        e.stateTimer = 2.6;
      }

      const ringMat = e.visionRing.material as THREE.MeshBasicMaterial;
      if (e.state === 'chase') {
        anyChase = true;
        ringMat.color.setHex(0xef4444);
        e.yaw = Math.atan2(player.pos.x - e.pos.x, player.pos.z - e.pos.z);
        if (distP > 2.2) {
          e.pos.x += Math.sin(e.yaw) * e.speed * dt;
          e.pos.z += Math.cos(e.yaw) * e.speed * dt;
        }
        e.gunshotCd = Math.max(0, (e.gunshotCd ?? 1.8) - dt);
        if (distP < 2.5 && e.attackCd <= 0) {
          e.attackCd = e.kind === 'caiman_boss' ? 1.55 : 1.95;
          this.hurtPlayer(player, e.kind === 'caiman_boss' ? 18 : 12, `${e.name}`);
        } else if (e.kind === 'sicario' && distP >= 6.2 && distP <= 22 && e.gunshotCd <= 0) {
          // Garimpeiros disparam com som de tiro e traçante; ocultar-se no mato (C) ou esquivar (X) evita o tiro!
          e.gunshotCd = 3.2 + Math.random() * 1.4;
          this.cb.onGunshotAudio(distP);
          this.spawnFx(e.pos, 0xfbbf24, 2.0, 0.18);
          this.spawnGunshotTracer(e.pos, player.pos);
          if (!this.inStealth && player.iFrame <= 0 && Math.random() < 0.62) {
            this.hurtPlayer(
              player,
              11,
              i18n.pick({
                'es-VE': '🔫 ¡Disparo de garimpeiro! Ocúltate en el mato (C) o esquiva (X)',
                'pt-BR': '🔫 Disparo garimpeiro! Oculte-se no mato (C) ou esquive (X)',
                'en-US': '🔫 Garimpeiro gunshot! Hide in brush (C) or dodge (X)',
              }),
            );
          } else {
            this.cb.toast(
              i18n.pick({
                'es-VE': '🔫 ¡Disparos de garimpeiros cerca! Agáchate en la maleza (C) o usa Humo (H).',
                'pt-BR': '🔫 Disparos de garimpeiros por perto! Esconda-se no mato (C) ou use Fumaça (H).',
                'en-US': '🔫 Garimpeiro gunfire nearby! Hide in brush (C) or drop Smoke (H).',
              }),
              2000,
            );
          }
        } else if (e.kind === 'caiman_boss' && distP > 4.5 && distP < 18 && e.attackCd <= 0 && e.aoeRing && e.aoePos) {
          e.attackCd = 3.8;
          e.aoePos.set(player.pos.x, heightAt(player.pos.x, player.pos.z) + 0.1, player.pos.z);
          e.aoeRing.position.copy(e.aoePos);
          e.aoeRing.visible = true;
          e.aoeTimer = 1.15;
          this.cb.toast(
            i18n.pick({
              'es-VE': '💣 ¡Caimán lanzó una bomba de bengala! Esquiva (<b>X</b>)',
              'pt-BR': '💣 Caimán lançou um explosivo! Esquive (<b>X</b>)',
              'en-US': '💣 Caimán threw a flare bomb! Dodge (<b>X</b>)',
            }),
            1600,
          );
        }
      } else if (e.state === 'alert') {
        anyAlert = true;
        ringMat.color.setHex(0xf59e0b);
        e.stateTimer -= dt;
        e.yaw += dt * 1.4;
        if (e.stateTimer <= 0) e.state = 'patrol';
      } else {
        ringMat.color.setHex(0x9ca3af);
        const dx = e.home.x - e.pos.x;
        const dz = e.home.z - e.pos.z;
        if (Math.hypot(dx, dz) > 1.5) {
          e.yaw = Math.atan2(dx, dz);
          e.pos.x += Math.sin(e.yaw) * 1.8 * dt;
          e.pos.z += Math.cos(e.yaw) * 1.8 * dt;
        }
      }

      e.pos.y = Math.max(WATER_Y + 0.08, heightAt(e.pos.x, e.pos.z));
      e.mesh.position.copy(e.pos);
      e.mesh.rotation.y = e.yaw;
      const legL = e.mesh.getObjectByName('legL');
      const legR = e.mesh.getObjectByName('legR');
      const moveSwing = e.state === 'chase' ? Math.sin(t * 10) * 0.45 : 0;
      if (legL) legL.rotation.x = moveSwing;
      if (legR) legR.rotation.x = -moveSwing;
    }

    // Mostrar barra de ritual si los tótems de Doña Bárbara están activos
    if (!activeBoss) {
      const totems = this.enemies.filter(e => e.encounter === 'barbara_ritual' && e.active && e.alive);
      if (totems.length > 0) {
        const sumHp = totems.reduce((a, b) => a + b.hp, 0);
        const sumMax = totems.reduce((a, b) => a + b.maxHp, 0);
        activeBoss = {
          name: 'Ritual de Amarre · Doña Bárbara',
          subtitle: `Rompe los ${totems.length} tótems restantes con sigilo (C) y Machete (F)`,
          hp: sumHp,
          maxHp: sumMax,
        };
      }
    }

    // 6. Regeneración suave fuera de combate
    if (!anyChase && !this.chaseSkiffActive) {
      this.outOfCombat += dt;
      if (this.outOfCombat > 5.5 && this.hp < this.maxHp) {
        this.hp = Math.min(this.maxHp, this.hp + dt * 5.5);
      }
    } else {
      this.outOfCombat = 0;
    }

    // 7. Actualizar compañero Kai (solo activo cuando ya se unió a la expedición)
    if (this.kaiMesh.visible) {
      if (this.kaiAttackTimer > 0 && this.kaiTarget && this.kaiTarget.alive) {
        this.kaiAttackTimer -= dt;
        _v1.copy(this.kaiTarget.pos);
        const d = Math.hypot(_v1.x - this.kaiPos.x, _v1.z - this.kaiPos.z);
        if (d < 1.8) {
          this.damageEnemy(this.kaiTarget, 34, 2.8, this.kaiPos);
          this.cb.onHitAudio(true);
          this.kaiAttackTimer = 0;
        } else {
          this.kaiPos.x += ((_v1.x - this.kaiPos.x) / d) * 10.5 * dt;
          this.kaiPos.z += ((_v1.z - this.kaiPos.z) / d) * 10.5 * dt;
          this.kaiSprite.facing = Math.atan2(_v1.x - this.kaiPos.x, _v1.z - this.kaiPos.z);
        }
      } else {
        const tx = player.pos.x + Math.cos(player.yaw) * 1.8;
        const tz = player.pos.z - Math.sin(player.yaw) * 1.8;
        const d = Math.hypot(tx - this.kaiPos.x, tz - this.kaiPos.z);
        if (d > 26) {
          this.kaiPos.set(tx, heightAt(tx, tz), tz);
        } else if (d > 1.2) {
          const sp = d > 6 ? 7.2 : 4.2;
          this.kaiPos.x += ((tx - this.kaiPos.x) / d) * sp * dt;
          this.kaiPos.z += ((tz - this.kaiPos.z) / d) * sp * dt;
          this.kaiSprite.facing = Math.atan2(tx - this.kaiPos.x, tz - this.kaiPos.z);
        }
      }
      this.kaiPos.y = Math.max(WATER_Y + 0.05, heightAt(this.kaiPos.x, this.kaiPos.z));
      this.kaiMesh.position.copy(this.kaiPos);
      const cam = spriteEngine().camera.current;
      if (cam) this.kaiSprite.update(dt, t, cam, this.kaiAttackTimer > 0 ? 7.5 : Math.min(4.2, player.speedNow));
    }

    // 8. Empaquetar estado para el HUD táctico MOBA
    this.hudState.hp = Math.round(this.hp);
    this.hudState.inStealth = this.inStealth;
    this.hudState.stealthTimer = this.stealthCloakTimer;
    this.hudState.terrain = terrain;
    this.hudState.terrainSkillName = terrain === 'selva' ? 'Cepo Raíces' : terrain === 'agua' ? 'Velo Vapor' : 'Estallido Roca';
    this.hudState.cooldowns.strike = this.cdStrike;
    this.hudState.cooldowns.terrain = this.cdTerrain;
    this.hudState.cooldowns.dash = this.cdDash;
    this.hudState.cooldowns.kai = this.cdKai;
    this.hudState.boss = activeBoss;
    this.hudState.alertLevel = anyChase || this.chaseSkiffActive ? 'persecucion' : anyAlert ? 'alerta' : 'calma';
    this.hudState.hurtFlash = this.hurtFlashTimer > 0;
    this.hudState.barbaraBlessing = this.barbaraBlessing;
    this.hudState.comboStealthTerrain = this.stealthComboAwarded;
    return this.hudState;
  }
}
