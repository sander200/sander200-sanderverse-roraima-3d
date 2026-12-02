import * as THREE from 'three';
import { getQuality, type Quality } from '../game/quality';

/**
 * Motor de sprites 2.5D.
 * Folhas oficiais 4×3 (coluna = passo, linha = frente / costas / perfil esquerdo).
 * Humanos 256×384 (folha 1024×1152). Kai 384×256 (folha 1536×768).
 * O perfil direito é o esquerdo espelhado. Nunca cai para o modelo 3D procedural.
 */
export interface SpriteSpec {
  id: string;
  /** altura do desenho no mundo, em metros (não estica a célula) */
  height: number;
  /** px úteis do personagem dentro da célula */
  drawn: number;
  /** margem dos pés até a borda de baixo da célula */
  foot: number;
  cell: [number, number];
}

export const SPRITES: Record<string, SpriteSpec> = {
  sander: { id: 'sander', height: 1.75, drawn: 348, foot: 16, cell: [256, 384] },
  nayara: { id: 'nayara', height: 1.64, drawn: 348, foot: 16, cell: [256, 384] },
  ramon: { id: 'ramon', height: 1.6, drawn: 348, foot: 16, cell: [256, 384] },
  abuelo: { id: 'ramon', height: 1.6, drawn: 348, foot: 16, cell: [256, 384] },
  luna: { id: 'luna', height: 1.62, drawn: 348, foot: 16, cell: [256, 384] },
  montiel: { id: 'montiel', height: 1.68, drawn: 348, foot: 16, cell: [256, 384] },
  ernesto: { id: 'ernesto', height: 1.74, drawn: 348, foot: 16, cell: [256, 384] },
  caiman: { id: 'caiman', height: 1.76, drawn: 348, foot: 16, cell: [256, 384] },
  krim: { id: 'krim', height: 1.28, drawn: 262, foot: 16, cell: [256, 384] },
  lucha: { id: 'lucha', height: 1.5, drawn: 348, foot: 16, cell: [256, 384] },
  kai: { id: 'kai', height: 0.7, drawn: 200, foot: 12, cell: [384, 256] },
};

const COLS = 4;
const ROWS = 3;
const ALIAS: Record<string, string> = { abuelo: 'ramon' };

export function canonicalId(id: string) {
  return ALIAS[id] ?? id;
}

interface Slot {
  tex: THREE.Texture;
  layout: 'sheet' | 'still';
}

function prep(tex: THREE.Texture, quality: Quality) {
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = quality === 'alta' ? 8 : 4;
  tex.needsUpdate = true;
}

function sheetSize(spec: SpriteSpec) {
  return { w: spec.cell[0] * COLS, h: spec.cell[1] * ROWS };
}

function makeStillTexture(id: string): THREE.Texture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 384;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 384);
  ctx.fillStyle = 'rgba(18, 12, 8, 0.92)';
  ctx.fillRect(48, 36, 160, 312);
  ctx.fillStyle = '#f0c84a';
  ctx.font = 'bold 22px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(id.toUpperCase(), 128, 190);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function candidateUrls(path: string) {
  const rel = path.replace(/^\.\//, '');
  const base = import.meta.env.BASE_URL || './';
  const prefixed = `${base.endsWith('/') ? base : `${base}/`}${rel}`;
  return [...new Set([prefixed, `./${rel}`, `/${rel}`])];
}

function loadImage(url: string, tries = 3): Promise<HTMLImageElement | null> {
  return new Promise(resolve => {
    const img = new Image();
    img.decoding = 'async';
    let n = 0;
    const attempt = () => {
      img.onload = () => resolve(img.naturalWidth > 0 ? img : null);
      img.onerror = () => {
        n += 1;
        if (n < tries) setTimeout(attempt, 220 * n);
        else resolve(null);
      };
      const bust = n ? `${url}${url.includes('?') ? '&' : '?'}r=${n}` : url;
      img.src = bust;
    };
    attempt();
  });
}

async function fetchImage(path: string): Promise<HTMLImageElement | null> {
  for (const url of candidateUrls(path)) {
    const img = await loadImage(url);
    if (img) return img;
  }
  return null;
}

function textureFrom(img: CanvasImageSource & { width: number; height: number }, quality: Quality) {
  const tex = new THREE.Texture(img);
  tex.flipY = true;
  prep(tex, quality);
  return tex;
}

export class SpriteActor {
  readonly root = new THREE.Group();
  facing = 0;
  flash = 0;
  /** tom leve do humor; 0xffffff é o sprite cru */
  tint = new THREE.Color(1, 1, 1);
  readonly spec: SpriteSpec;
  private plane: THREE.Mesh;
  private mat: THREE.MeshBasicMaterial;
  private tex: THREE.Texture | null = null;
  private shadow: THREE.Mesh;
  private centerY: number;
  private walkT = 0;
  private layout: 'sheet' | 'still' = 'sheet';
  private contactShadow = true;
  private key = '';

  constructor(spec: SpriteSpec) {
    this.spec = spec;
    const [cw, ch] = spec.cell;
    const worldH = spec.height * (ch / spec.drawn);
    const worldW = worldH * (cw / ch);
    const foot = (spec.foot / ch) * worldH;
    this.centerY = worldH / 2 - foot;
    this.mat = new THREE.MeshBasicMaterial({
      transparent: true,
      alphaTest: 0.12,
      depthWrite: true,
      side: THREE.DoubleSide,
      toneMapped: false,
    });
    this.plane = new THREE.Mesh(new THREE.PlaneGeometry(worldW, worldH), this.mat);
    this.plane.position.y = this.centerY;
    this.plane.rotation.order = 'YXZ';
    this.plane.visible = false;
    this.plane.frustumCulled = false;
    const shadowMat = new THREE.MeshBasicMaterial({
      color: 0x000000, transparent: true, opacity: 0.32, depthWrite: false, toneMapped: false,
    });
    this.shadow = new THREE.Mesh(new THREE.CircleGeometry(Math.min(worldW, worldH) * 0.28, 20), shadowMat);
    this.shadow.rotation.x = -Math.PI / 2;
    this.shadow.position.y = 0.03;
    this.shadow.visible = false;
    this.root.add(this.shadow, this.plane);
    this.root.name = `sprite-${spec.id}`;
    this.root.userData.sprite = this;
  }

  setShadow(on: boolean) {
    this.contactShadow = on;
    if (!on) this.shadow.visible = false;
  }

  /** Troca a folha (ex.: nado) sem recriar o ator. */
  useKey(key: string) {
    if (this.key === key) return;
    spriteEngine().retarget(this, key);
  }

  /** Usado só pelo motor ao registrar o ator numa folha. */
  attachKey(key: string) { this.key = key; }
  get slotKey() { return this.key; }

  apply(slot: Slot) {
    const prev = this.tex;
    this.layout = slot.layout;
    const tex = slot.tex.clone();
    tex.colorSpace = slot.tex.colorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.magFilter = slot.tex.magFilter;
    tex.minFilter = slot.tex.minFilter;
    tex.generateMipmaps = true;
    tex.anisotropy = slot.tex.anisotropy;
    tex.flipY = slot.tex.flipY;
    tex.needsUpdate = true;
    this.tex = tex;
    this.mat.map = tex;
    this.mat.needsUpdate = true;
    this.plane.visible = true;
    prev?.dispose();
  }

  /**
   * Frente / costas / perfil conforme o ângulo entre a cara e a câmera.
   * O quad só gira em Y — o desenho não deita com a câmera.
   */
  update(dt: number, t: number, camera: THREE.Camera, speed: number, opts?: { sitting?: boolean; swimming?: boolean; emote?: boolean }) {
    if (Math.abs(this.root.rotation.y) > 1e-4) {
      this.facing = this.root.rotation.y;
      this.root.rotation.y = 0;
    }
    const sitting = !!opts?.sitting;
    const swimming = !!opts?.swimming;
    const emote = !!opts?.emote;
    if (!this.tex) return;
    this.root.getWorldPosition(_pos);
    const fwd = _fwd.set(Math.sin(this.facing), 0, Math.cos(this.facing));
    const toCam = _to.set(camera.position.x - _pos.x, 0, camera.position.z - _pos.z);
    let row = 0;
    let flip = false;
    if (this.layout === 'sheet' && toCam.lengthSq() > 1e-6 && fwd.lengthSq() > 1e-6) {
      toCam.normalize();
      const ang = Math.acos(THREE.MathUtils.clamp(fwd.dot(toCam), -1, 1));
      if (ang < Math.PI * 0.3) row = 0;
      else if (ang > Math.PI * 0.7) row = 1;
      else {
        row = 2;
        const right = _right.setFromMatrixColumn(camera.matrixWorld, 0);
        right.y = 0;
        flip = fwd.dot(right) > 0;
      }
    }
    let col = 0;
    if (this.layout === 'sheet' && !sitting && !swimming && speed > 0.35) {
      this.walkT += dt * THREE.MathUtils.clamp(speed * 1.7, 4, 12);
      col = Math.floor(this.walkT) % COLS;
    } else this.walkT = 0;
    if (this.layout === 'sheet') {
      this.tex.repeat.set(flip ? -1 / COLS : 1 / COLS, 1 / ROWS);
      this.tex.offset.set(flip ? (col + 1) / COLS : col / COLS, 1 - (row + 1) / ROWS);
    } else {
      this.tex.repeat.set(1, 1);
      this.tex.offset.set(0, 0);
    }

    const yaw = Math.atan2(camera.position.x - _pos.x, camera.position.z - _pos.z);
    const parentYaw = this.root.parent?.rotation.y ?? 0;
    const lean = sitting ? 0 : THREE.MathUtils.clamp(speed / 8, 0, 1) * 0.08;
    this.plane.rotation.set(0, yaw - parentYaw, -lean);

    const moving = speed > 0.35 && !sitting;
    const bob = (moving ? Math.abs(Math.sin(this.walkT * Math.PI)) * 0.045 : Math.sin(t * 1.6) * 0.012) + (emote ? Math.sin(t * 9) * 0.07 : 0);
    const breath = 1 + Math.sin(t * 1.7) * (moving ? 0.012 : 0.008);
    const sink = sitting ? 0.42 : swimming ? 0.28 : 0;
    this.plane.position.y = this.centerY - sink + bob;
    this.plane.scale.set(breath, breath, 1);
    this.shadow.visible = this.contactShadow && !swimming && !sitting;
    this.shadow.scale.setScalar(0.85 + (moving ? 0.08 : 0));

    if (this.flash > 0) {
      this.flash = Math.max(0, this.flash - dt);
      const k = this.flash / 0.22;
      this.mat.color.setRGB(1, 1 - k * 0.45, 1 - k * 0.45);
    } else this.mat.color.copy(this.tint);
  }
}

const _fwd = new THREE.Vector3();
const _to = new THREE.Vector3();
const _right = new THREE.Vector3();
const _pos = new THREE.Vector3();

/**
 * Carrega e guarda as folhas oficiais. O jogo pede um ator por id;
 * a textura chega assim que o arquivo valida o tamanho da célula.
 */
export class SpriteEngine {
  readonly camera: { current: THREE.Camera | null } = { current: null };
  readonly ready: Promise<void>;
  private quality: Quality;
  private slots = new Map<string, Slot>();
  private actors = new Map<string, Set<SpriteActor>>();

  constructor(quality: Quality) {
    this.quality = quality;
    const jobs = Object.keys(SPRITES)
      .filter(id => id !== 'abuelo')
      .map(id => this.loadOfficial(id));
    jobs.push(this.loadNamed('sander:swim', 'sprites/sander-swim.png', SPRITES.sander, true));
    this.ready = Promise.all(jobs).then(() => undefined);
  }

  bindCamera(camera: THREE.Camera) {
    this.camera.current = camera;
  }

  spawn(id: string) {
    const key = canonicalId(id);
    const spec = SPRITES[id] ?? SPRITES[key] ?? SPRITES.sander;
    const actor = new SpriteActor(spec);
    this.retarget(actor, key);
    return actor;
  }

  retarget(actor: SpriteActor, key: string) {
    const prev = actor.slotKey;
    if (prev && prev !== key) this.actors.get(prev)?.delete(actor);
    actor.attachKey(key);
    let set = this.actors.get(key);
    if (!set) { set = new Set(); this.actors.set(key, set); }
    set.add(actor);
    const slot = this.slots.get(key);
    if (slot) actor.apply(slot);
  }

  private publish(key: string, tex: THREE.Texture, layout: Slot['layout']) {
    const slot: Slot = { tex, layout };
    this.slots.set(key, slot);
    this.actors.get(key)?.forEach(actor => actor.apply(slot));
  }

  private async loadOfficial(id: string) {
    const spec = SPRITES[id];
    const expect = sheetSize(spec);
    const sheet = await fetchImage(`sprites/${id}-sheet.png`);
    if (sheet && sheet.naturalWidth === expect.w && sheet.naturalHeight === expect.h) {
      this.publish(id, textureFrom(sheet, this.quality), 'sheet');
      return;
    }
    if (sheet) console.warn(`[sprites] ${id}-sheet.png tem ${sheet.naturalWidth}×${sheet.naturalHeight}, esperado ${expect.w}×${expect.h}`);
    const portrait = await fetchImage(`portraits/${id}.png`);
    if (portrait) {
      console.warn(`[sprites] ${id}: usando retrato, sem folha oficial`);
      this.publish(id, textureFrom(portrait, this.quality), 'still');
      return;
    }
    console.warn(`[sprites] ${id}: folha oficial ausente — cartaz reserva, sem modelo 3D`);
    this.publish(id, makeStillTexture(id), 'still');
  }

  private async loadNamed(key: string, path: string, spec: SpriteSpec, requiredSize: boolean) {
    const img = await fetchImage(path);
    const expect = sheetSize(spec);
    if (!img) return;
    if (requiredSize && (img.naturalWidth !== expect.w || img.naturalHeight !== expect.h)) {
      console.warn(`[sprites] ${path} ignorado (${img.naturalWidth}×${img.naturalHeight})`);
      return;
    }
    this.publish(key, textureFrom(img, this.quality), 'sheet');
  }
}

let engine: SpriteEngine | null = null;

export function spriteEngine(quality?: Quality) {
  if (!engine) engine = new SpriteEngine(quality ?? getQuality());
  return engine;
}

/** Compat: quem esperava a fábrica antiga continua recebendo atores oficiais. */
export function loadSpriteCast(quality: Quality) {
  const eng = spriteEngine(quality);
  return eng.ready.then(() => ({
    make(id: string) { return eng.spawn(id); },
  }));
}
