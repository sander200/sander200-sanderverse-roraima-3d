import * as THREE from 'three';
import type { Quality } from '../game/quality';

/**
 * Folhas oficiais 4×3 (coluna = passo, linha = frente / costas / perfil esquerdo).
 * Humanos 256×384, Kai 384×256. O perfil direito é o esquerdo espelhado.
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

function makeFallbackTexture(id: string): THREE.Texture {
  const canvas = document.createElement('canvas');
  canvas.width = 256; canvas.height = 384;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#4a3020';
  ctx.fillRect(0, 0, 256, 384);
  ctx.fillStyle = '#f0c84a';
  ctx.font = 'bold 32px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(id.toUpperCase(), 128, 180);
  ctx.fillText('SPRITE', 128, 220);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class SpriteActor {
  readonly root = new THREE.Group();
  facing = 0;
  flash = 0;
  /** tom leve do humor; 0xffffff é o sprite cru */
  tint = new THREE.Color(1, 1, 1);
  private plane: THREE.Mesh;
  private mat: THREE.MeshBasicMaterial;
  private tex: THREE.Texture;
  private shadow: THREE.Mesh;
  private centerY: number;
  private walkT = 0;

  constructor(source: THREE.Texture, spec: SpriteSpec) {
    this.tex = source.clone();
    this.tex.repeat.set(1 / COLS, 1 / ROWS);
    this.tex.offset.set(0, 1 - 1 / ROWS);
    const [cw, ch] = spec.cell;
    const worldH = spec.height * (ch / spec.drawn);
    const worldW = worldH * (cw / ch);
    const foot = (spec.foot / ch) * worldH;
    this.centerY = worldH / 2 - foot;
    this.mat = new THREE.MeshBasicMaterial({
      map: this.tex,
      transparent: true,
      alphaTest: 0.45,
      depthWrite: true,
      side: THREE.DoubleSide,
      toneMapped: false,
    });
    this.plane = new THREE.Mesh(new THREE.PlaneGeometry(worldW, worldH), this.mat);
    this.plane.position.y = this.centerY;
    this.plane.rotation.order = 'YXZ';
    this.plane.castShadow = false;
    this.plane.frustumCulled = false;
    const shadowMat = new THREE.MeshBasicMaterial({
      color: 0x000000, transparent: true, opacity: 0.32, depthWrite: false, toneMapped: false,
    });
    this.shadow = new THREE.Mesh(new THREE.CircleGeometry(worldW * 0.28, 20), shadowMat);
    this.shadow.rotation.x = -Math.PI / 2;
    this.shadow.position.y = 0.03;
    this.root.add(this.shadow, this.plane);
    this.root.name = `sprite-${spec.id}`;
  }

  /** Frente / costas / perfil conforme o ângulo entre a cara e a câmera. */
  update(dt: number, t: number, camera: THREE.Camera, speed: number, opts?: { sitting?: boolean; swimming?: boolean; emote?: boolean }) {
    const sitting = !!opts?.sitting;
    const swimming = !!opts?.swimming;
    const emote = !!opts?.emote;
    this.root.getWorldPosition(_pos);
    const fwd = _fwd.set(Math.sin(this.facing), 0, Math.cos(this.facing));
    const toCam = _to.set(camera.position.x - _pos.x, 0, camera.position.z - _pos.z);
    let row = 0;
    let flip = false;
    if (toCam.lengthSq() > 1e-6 && fwd.lengthSq() > 1e-6) {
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
    if (!sitting && !swimming && speed > 0.35) {
      this.walkT += dt * THREE.MathUtils.clamp(speed * 1.7, 4, 12);
      col = Math.floor(this.walkT) % COLS;
    } else this.walkT = 0;
    this.tex.repeat.x = flip ? -1 / COLS : 1 / COLS;
    this.tex.repeat.y = 1 / ROWS;
    this.tex.offset.x = flip ? (col + 1) / COLS : col / COLS;
    this.tex.offset.y = 1 - (row + 1) / ROWS;

    // só gira em Y: o desenho não inclina com a câmera
    const yaw = Math.atan2(camera.position.x - _pos.x, camera.position.z - _pos.z);
    const parentYaw = this.root.parent?.rotation.y ?? 0;
    const lean = sitting ? 0 : THREE.MathUtils.clamp(speed / 8, 0, 1) * 0.08;
    this.plane.rotation.set(0, yaw - parentYaw, -lean);

    const moving = speed > 0.35 && !sitting;
    const bob = (moving ? Math.abs(Math.sin(this.walkT * Math.PI)) * 0.045 : Math.sin(t * 1.6) * 0.012) + (emote ? Math.sin(t * 9) * 0.07 : 0);
    const breath = 1 + Math.sin(t * 1.7) * (moving ? 0.012 : 0.008);
    const sink = sitting ? 0.62 : swimming ? 0.85 : 0;
    this.plane.position.y = this.centerY - sink + bob;
    this.plane.scale.set(flip ? -breath : breath, breath, 1);
    this.shadow.visible = !swimming && !sitting;
    this.shadow.scale.setScalar(0.85 + (moving ? 0.08 : 0));

    if (this.flash > 0) {
      this.flash = Math.max(0, this.flash - dt);
      const k = this.flash / 0.22;
      this.mat.color.setRGB(1, 1 - k * 0.45, 1 - k * 0.45);
    } else this.mat.color.copy(this.tint);
  }

  setSheet(source: THREE.Texture) {
    this.tex = source.clone();
    this.tex.colorSpace = source.colorSpace;
    this.tex.wrapS = THREE.RepeatWrapping;
    this.tex.wrapT = THREE.ClampToEdgeWrapping;
    this.tex.magFilter = THREE.LinearFilter;
    this.tex.minFilter = THREE.LinearMipmapLinearFilter;
    this.tex.generateMipmaps = true;
    this.tex.anisotropy = source.anisotropy;
    this.tex.needsUpdate = true;
    this.mat.map = this.tex;
    this.mat.needsUpdate = true;
  }
}

const _fwd = new THREE.Vector3();
const _to = new THREE.Vector3();
const _right = new THREE.Vector3();
const _pos = new THREE.Vector3();

export function loadSpriteCast(quality: Quality) {
  const loader = new THREE.TextureLoader();
  const ids = Object.keys(SPRITES);
  return Promise.all(ids.map(id => new Promise<void>((resolve) => {
    loader.load(`./sprites/${id}-sheet.png`, tex => {
      prep(tex, quality);
      textures.set(id, tex);
      resolve();
    }, undefined, () => {
      // Fallback: try portrait, else dummy
      loader.load(`./portraits/${id}.png`, ptex => {
        prep(ptex, quality);
        textures.set(id, ptex);
        resolve();
      }, undefined, () => {
        const dummy = makeFallbackTexture(id);
        prep(dummy, quality);
        textures.set(id, dummy);
        resolve();
      });
    });
  }))).then(() => ({
    make(id: string) {
      const spec = SPRITES[id];
      const tex = textures.get(id);
      if (!spec || !tex) {
        const dummy = makeFallbackTexture(id);
        prep(dummy, quality);
        return new SpriteActor(dummy, spec || SPRITES.sander);
      }
      return new SpriteActor(tex, spec);
    },
  }));
}

const textures = new Map<string, THREE.Texture>();
