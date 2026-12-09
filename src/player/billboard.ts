import * as THREE from 'three';
import { getQuality, type Quality } from '../game/quality';

/**
 * Motor de sprites 2.5D (billboard) com as folhas oficiais ilustradas (4×3):
 * linhas = frente (0) / costas (1) / perfil esquerdo (2, espelhado para a direita);
 * colunas 0–3 = parado + ciclo de caminhada; folhas dedicadas `-swim.png` e `-actions.png`.
 */
export interface SpriteSpec {
  id: string;
  height: number;
  drawn: number;
  foot: number;
  cell: [number, number];
  quadruped?: boolean;
}

export interface SpriteUpdateOpts {
  sitting?: boolean;
  swimming?: boolean;
  emote?: boolean;
  jumping?: boolean;
  falling?: boolean;
  landing?: boolean;
  interacting?: number;
  crouching?: boolean;
  running?: boolean;
  talking?: boolean;
  armsCrossed?: boolean;
  pointing?: boolean;
  explaining?: boolean;
}

export const SPRITES: Record<string, SpriteSpec> = {
  sander: { id: 'sander', height: 1.76, drawn: 348, foot: 22, cell: [256, 384] },
  nayara: { id: 'nayara', height: 1.65, drawn: 348, foot: 22, cell: [256, 384] },
  ramon: { id: 'ramon', height: 1.64, drawn: 348, foot: 22, cell: [256, 384] },
  abuelo: { id: 'ramon', height: 1.64, drawn: 348, foot: 22, cell: [256, 384] },
  luna: { id: 'luna', height: 1.63, drawn: 348, foot: 22, cell: [256, 384] },
  montiel: { id: 'montiel', height: 1.72, drawn: 348, foot: 22, cell: [256, 384] },
  ernesto: { id: 'ernesto', height: 1.75, drawn: 348, foot: 22, cell: [256, 384] },
  caiman: { id: 'caiman', height: 1.80, drawn: 348, foot: 22, cell: [256, 384] },
  krim: { id: 'krim', height: 1.36, drawn: 262, foot: 20, cell: [256, 384] },
  lucha: { id: 'lucha', height: 1.56, drawn: 348, foot: 22, cell: [256, 384] },
  dona_barbara: { id: 'dona_barbara', height: 1.70, drawn: 348, foot: 22, cell: [256, 384] },
  gringo: { id: 'gringo', height: 1.58, drawn: 348, foot: 22, cell: [256, 384] },
  sabio: { id: 'sabio', height: 1.28, drawn: 262, foot: 20, cell: [256, 384] },
  kai: { id: 'kai', height: 0.72, drawn: 200, foot: 15, cell: [384, 256], quadruped: true },
};

const ALIAS: Record<string, string> = { abuelo: 'ramon' };
const HAS_SWIM = new Set(['sander', 'ramon', 'luna', 'montiel', 'ernesto', 'caiman']);
const HAS_ACTIONS = new Set(['sander', 'nayara', 'ramon', 'luna', 'montiel', 'ernesto', 'caiman', 'dona_barbara']);
const HAS_RUN_SHEET = new Set(['sander', 'luna', 'ernesto']);
const HAS_TALK_SHEET = new Set(['nayara', 'ramon', 'luna', 'montiel', 'ernesto', 'caiman', 'dona_barbara']);

export function canonicalId(id: string) {
  return ALIAS[id] ?? id;
}

let cachedShadowTex: THREE.Texture | null = null;
function softShadowTexture(): THREE.Texture {
  if (cachedShadowTex) return cachedShadowTex;
  const cv = document.createElement('canvas');
  cv.width = cv.height = 128;
  const ctx = cv.getContext('2d')!;
  const grd = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  grd.addColorStop(0, 'rgba(10, 14, 18, 0.58)');
  grd.addColorStop(0.4, 'rgba(12, 16, 20, 0.34)');
  grd.addColorStop(0.75, 'rgba(14, 18, 22, 0.12)');
  grd.addColorStop(1, 'rgba(14, 18, 22, 0)');
  ctx.fillStyle = grd;
  ctx.fillRect(0, 0, 128, 128);
  cachedShadowTex = new THREE.CanvasTexture(cv);
  cachedShadowTex.colorSpace = THREE.SRGBColorSpace;
  return cachedShadowTex;
}

const COLS = 4;
const ROWS = 3;
const _pos = new THREE.Vector3();
const _camPos = new THREE.Vector3();
const _camRight = new THREE.Vector3();
const _fwd = new THREE.Vector3();
const _toCam = new THREE.Vector3();
const _white = new THREE.Color(1, 1, 1);

interface SheetBundle {
  main: THREE.Texture;
  swim?: THREE.Texture;
  actions?: THREE.Texture;
}

export class SpriteActor {
  readonly root = new THREE.Group();
  facing = 0;
  flash = 0;
  tint = new THREE.Color(1, 1, 1);
  readonly spec: SpriteSpec;

  private holder = new THREE.Group();
  private mesh: THREE.Mesh;
  private mat: THREE.MeshBasicMaterial;
  private texMain: THREE.Texture | null = null;
  private texSwim: THREE.Texture | null = null;
  private texActions: THREE.Texture | null = null;
  private activeTex: THREE.Texture | null = null;
  private shadow: THREE.Mesh;
  private headMarker: THREE.Group | null = null;
  private headMarkerBaseY = 1.92;
  private headMarkerTime = 0;
  private contactShadow = true;
  private key = '';
  private baseMeshY = 0;
  private animT = 0;
  private baseColor = new THREE.Color(0xfffaf2);

  constructor(spec: SpriteSpec, bundle?: SheetBundle) {
    this.spec = spec;
    const [cellW, cellH] = spec.cell;
    const pxToWorld = spec.height / spec.drawn;
    const planeW = cellW * pxToWorld;
    const planeH = cellH * pxToWorld;
    // Ancora os pés exatamente em y = 0 descontando a margem inferior da célula
    this.baseMeshY = planeH * 0.5 - spec.foot * pxToWorld;

    this.mat = new THREE.MeshBasicMaterial({
      color: this.baseColor.clone(),
      transparent: false,
      alphaTest: 0.42,
      side: THREE.DoubleSide,
      fog: true,
    });

    const geo = new THREE.PlaneGeometry(planeW, planeH);
    this.mesh = new THREE.Mesh(geo, this.mat);
    this.mesh.position.y = this.baseMeshY;
    this.mesh.visible = false;
    this.mesh.castShadow = false;
    this.mesh.receiveShadow = false;
    this.holder.add(this.mesh);

    const shadowMat = new THREE.MeshBasicMaterial({
      map: softShadowTexture(),
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const shadowSize = spec.quadruped ? 1.05 : 1.12;
    this.shadow = new THREE.Mesh(new THREE.PlaneGeometry(shadowSize, shadowSize * 0.88), shadowMat);
    this.shadow.rotation.x = -Math.PI / 2;
    this.shadow.position.y = 0.022;

    this.root.add(this.shadow, this.holder);
    this.root.name = `sprite-${spec.id}`;
    this.root.userData.sprite = this;

    if (bundle) this.applyBundle(bundle);
  }

  applyBundle(bundle: SheetBundle) {
    this.texMain = this.cloneSheet(bundle.main);
    this.texSwim = bundle.swim ? this.cloneSheet(bundle.swim) : null;
    this.texActions = bundle.actions ? this.cloneSheet(bundle.actions) : null;
    this.setSheetFrame(this.texMain, 0, 0, false);
  }

  private cloneSheet(src: THREE.Texture): THREE.Texture {
    const tex = src.clone();
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.generateMipmaps = true;
    tex.repeat.set(1 / COLS, 1 / ROWS);
    tex.offset.set(0, (ROWS - 1) / ROWS);
    tex.needsUpdate = true;
    return tex;
  }

  private setSheetFrame(tex: THREE.Texture | null, row: number, col: number, flipX: boolean) {
    if (!tex) return;
    if (this.activeTex !== tex) {
      this.activeTex = tex;
      this.mat.map = tex;
      this.mat.needsUpdate = true;
      this.mesh.visible = true;
    }
    const r = Math.max(0, Math.min(ROWS - 1, row));
    const c = ((col % COLS) + COLS) % COLS;
    const invRow = ROWS - 1 - r;
    if (flipX) {
      tex.repeat.set(-1 / COLS, 1 / ROWS);
      tex.offset.set((c + 1) / COLS, invRow / ROWS);
    } else {
      tex.repeat.set(1 / COLS, 1 / ROWS);
      tex.offset.set(c / COLS, invRow / ROWS);
    }
  }

  setShadow(on: boolean) {
    this.contactShadow = on;
    if (!on) this.shadow.visible = false;
  }

  attachHeadMarker() {
    if (this.headMarker) return this.headMarker;
    const g = new THREE.Group();
    g.name = 'HeadMarker';
    this.headMarkerBaseY = this.spec.height + 0.24;
    g.position.set(0, this.headMarkerBaseY, 0);

    const gem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.085, 0),
      new THREE.MeshBasicMaterial({ color: 0xffe066 }),
    );
    gem.scale.set(0.85, 1.18, 0.85);
    const halo = new THREE.Mesh(
      new THREE.RingGeometry(0.10, 0.135, 18),
      new THREE.MeshBasicMaterial({ color: 0xfff3b8, transparent: true, opacity: 0.65, side: THREE.DoubleSide }),
    );
    g.add(gem, halo);
    g.visible = false;
    this.root.add(g);
    this.headMarker = g;
    return g;
  }

  updateHeadMarker(dt: number, playerPos: THREE.Vector3, camera: THREE.Camera, isDialogueOpen: boolean, showRadius = 3.5) {
    if (!this.headMarker) return;
    if (isDialogueOpen) {
      this.headMarker.visible = false;
      return;
    }
    this.root.getWorldPosition(_pos);
    const dist = Math.hypot(_pos.x - playerPos.x, _pos.z - playerPos.z);
    const dy = Math.abs(_pos.y - playerPos.y);
    this.headMarker.visible = dist <= showRadius && dy < 4.0;
    if (this.headMarker.visible) {
      this.headMarkerTime += dt * 2.8;
      this.headMarker.position.y = this.headMarkerBaseY + Math.sin(this.headMarkerTime) * 0.05;
      camera.getWorldPosition(_camPos);
      const yaw = Math.atan2(_camPos.x - _pos.x, _camPos.z - _pos.z);
      const parentYaw = this.root.parent?.rotation.y ?? 0;
      this.headMarker.rotation.set(0, yaw - parentYaw, 0);
    }
  }

  useKey(key: string) {
    this.key = key;
  }

  attachKey(key: string) {
    this.key = key;
  }

  get slotKey() {
    return this.key;
  }

  update(dt: number, t: number, camera: THREE.Camera, speed: number, opts?: SpriteUpdateOpts) {
    if (Math.abs(this.root.rotation.y) > 1e-4) {
      this.facing = this.root.rotation.y;
      this.root.rotation.y = 0;
    }

    this.root.getWorldPosition(_pos);
    camera.getWorldPosition(_camPos);

    // Billboard Y fixo voltado para a câmera
    const camYaw = Math.atan2(_camPos.x - _pos.x, _camPos.z - _pos.z);
    const parentYaw = this.root.parent?.rotation.y ?? 0;
    this.holder.rotation.set(0, camYaw - parentYaw, 0);

    // Escolha de linha (frente / costas / perfil) baseada no ângulo entre facing e vetor até a câmera
    _fwd.set(Math.sin(this.facing), 0, Math.cos(this.facing)).normalize();
    _toCam.set(_camPos.x - _pos.x, 0, _camPos.z - _pos.z);
    let row = 0;
    let flip = false;
    if (_toCam.lengthSq() > 1e-6) {
      _toCam.normalize();
      const ang = Math.acos(THREE.MathUtils.clamp(_fwd.dot(_toCam), -1, 1));
      if (ang < Math.PI * 0.3) {
        row = 0;
      } else if (ang > Math.PI * 0.7) {
        row = 1;
      } else {
        row = 2;
        _camRight.set(1, 0, 0).applyQuaternion(camera.quaternion);
        _camRight.y = 0;
        if (_camRight.lengthSq() > 1e-6) _camRight.normalize();
        // Perfil desenhado olhando para a esquerda da tela; espelha quando olha para a direita
        flip = _fwd.dot(_camRight) > 0;
      }
    }

    const id = canonicalId(this.spec.id);
    const sitting = Boolean(opts?.sitting);
    const swimming = Boolean(opts?.swimming) || this.key.endsWith(':swim');
    const jumping = Boolean(opts?.jumping);
    const falling = Boolean(opts?.falling);
    const landing = Boolean(opts?.landing);
    const crouching = Boolean(opts?.crouching);
    const interacting = opts?.interacting ?? 0;
    const talking = Boolean(opts?.talking);
    const explaining = Boolean(opts?.explaining);
    const pointing = Boolean(opts?.pointing);
    const armsCrossed = Boolean(opts?.armsCrossed);
    const running = Boolean(opts?.running) || speed > 5.0;

    let targetTex = this.texMain;
    let col = 0;
    let yOff = 0;

    if (swimming && this.texSwim) {
      targetTex = this.texSwim;
      this.animT += dt * 5.2;
      col = Math.floor(this.animT) % COLS;
    } else if (sitting) {
      col = 0;
      yOff = -0.34;
    } else if (jumping && this.texActions) {
      targetTex = this.texActions;
      row = 0;
      col = 1;
      flip = false;
    } else if (falling && this.texActions) {
      targetTex = this.texActions;
      row = 0;
      col = 2;
      flip = false;
    } else if (landing && this.texActions) {
      targetTex = this.texActions;
      row = 0;
      col = 3;
      flip = false;
      yOff = -0.05;
    } else if (pointing && this.texActions) {
      targetTex = this.texActions;
      this.animT += dt * 2.2;
      row = 1;
      col = Math.floor(this.animT) % COLS;
      flip = false;
    } else if ((explaining || talking) && this.texActions && HAS_TALK_SHEET.has(id)) {
      targetTex = this.texActions;
      this.animT += dt * (id === 'dona_barbara' ? 2.4 : 1.8);
      row = 2;
      col = id === 'luna' ? 2 : id === 'dona_barbara' ? Math.floor(this.animT) % COLS : Math.floor(this.animT) % 3;
      flip = false;
    } else if (interacting > 0 && this.texActions) {
      targetTex = this.texActions;
      row = 1;
      col = Math.min(3, Math.floor((1 - interacting) * 4));
      flip = false;
    } else if (crouching && this.texActions) {
      targetTex = this.texActions;
      row = 2;
      col = 3;
      flip = false;
      yOff = -0.06;
    } else if (speed > 0.15) {
      const rate = running ? 10.5 : 7.8;
      this.animT += dt * rate;
      if (running && row !== 1 && this.texActions && HAS_RUN_SHEET.has(id)) {
        targetTex = this.texActions;
        row = 2;
        col = Math.floor(this.animT) % 2;
      } else {
        col = Math.floor(this.animT) % COLS;
      }
      yOff = Math.abs(Math.sin(this.animT * Math.PI * 0.5)) * 0.025;
    } else if (armsCrossed && row === 0 && this.texActions) {
      targetTex = this.texActions;
      this.animT += dt * 1.1;
      row = 0;
      col = Math.floor(this.animT) % COLS;
      flip = false;
      yOff = Math.sin(t * 2.0) * 0.008;
    } else {
      this.animT = 0;
      col = 0;
      yOff = Math.sin(t * 2.2) * 0.008;
    }

    if (opts?.emote) {
      yOff += Math.abs(Math.sin(t * 9.0)) * 0.11;
    }

    this.mesh.position.y = this.baseMeshY + yOff;
    this.setSheetFrame(targetTex, row, col, flip);

    // Flash de dano / tint
    if (this.flash > 0) {
      this.flash = Math.max(0, this.flash - dt);
      this.mat.color.copy(this.baseColor).multiply(this.tint).lerp(_white, Math.min(1, this.flash * 4.5));
    } else {
      this.mat.color.copy(this.baseColor).multiply(this.tint);
    }

    this.shadow.visible = this.contactShadow && !swimming && !sitting;
    const airScale = jumping || falling ? 0.68 : 1.0;
    this.shadow.scale.set(airScale, airScale, 1);
  }
}

export class SpriteEngine {
  readonly camera: { current: THREE.Camera | null } = { current: null };
  readonly ready: Promise<void>;
  private loader = new THREE.TextureLoader();
  private bundles = new Map<string, SheetBundle>();
  private pending = new Map<string, Promise<SheetBundle>>();
  private actorsByKey = new Map<string, SpriteActor[]>();

  constructor(_quality: Quality) {
    // Pré-carrega o elenco principal para exibição imediata
    const preloadIds = ['sander', 'nayara', 'ramon', 'luna', 'montiel', 'caiman', 'krim', 'kai', 'dona_barbara'];
    this.ready = Promise.all(preloadIds.map(id => this.loadBundle(id).catch(() => null))).then(() => undefined);
  }

  bindCamera(camera: THREE.Camera) {
    this.camera.current = camera;
  }

  private loadTex(url: string): Promise<THREE.Texture> {
    return new Promise((resolve, reject) => {
      this.loader.load(
        url,
        tex => {
          tex.colorSpace = THREE.SRGBColorSpace;
          resolve(tex);
        },
        undefined,
        err => reject(err),
      );
    });
  }

  private loadBundle(rawId: string): Promise<SheetBundle> {
    const id = canonicalId(rawId);
    const cached = this.bundles.get(id);
    if (cached) return Promise.resolve(cached);
    const inflight = this.pending.get(id);
    if (inflight) return inflight;

    const p = (async () => {
      const main = await this.loadTex(`./sprites/${id}-sheet.png`);
      const [swim, actions] = await Promise.all([
        HAS_SWIM.has(id) ? this.loadTex(`./sprites/${id}-swim.png`).catch(() => undefined) : Promise.resolve(undefined),
        HAS_ACTIONS.has(id) ? this.loadTex(`./sprites/${id}-actions.png`).catch(() => undefined) : Promise.resolve(undefined),
      ]);
      const bundle: SheetBundle = { main, swim, actions };
      this.bundles.set(id, bundle);
      const waiting = this.actorsByKey.get(id);
      if (waiting) {
        for (const a of waiting) a.applyBundle(bundle);
      }
      return bundle;
    })();
    this.pending.set(id, p);
    return p;
  }

  spawn(id: string) {
    const key = canonicalId(id);
    const spec = SPRITES[id] ?? SPRITES[key] ?? SPRITES.sander;
    const bundle = this.bundles.get(key);
    const actor = new SpriteActor(spec, bundle);
    actor.attachKey(key);
    let list = this.actorsByKey.get(key);
    if (!list) {
      list = [];
      this.actorsByKey.set(key, list);
    }
    list.push(actor);
    if (!bundle) {
      void this.loadBundle(key).catch(() => undefined);
    }
    return actor;
  }

  retarget(actor: SpriteActor, key: string) {
    const canon = canonicalId(key);
    actor.attachKey(canon);
    const cached = this.bundles.get(canon);
    if (cached) {
      actor.applyBundle(cached);
    } else {
      void this.loadBundle(canon).then(b => actor.applyBundle(b)).catch(() => undefined);
    }
  }
}

let engine: SpriteEngine | null = null;

export function spriteEngine(quality?: Quality) {
  if (!engine) engine = new SpriteEngine(quality ?? getQuality());
  return engine;
}

export function loadSpriteCast(quality: Quality) {
  const eng = spriteEngine(quality);
  return eng.ready.then(() => ({
    make(id: string) {
      return eng.spawn(id);
    },
  }));
}
