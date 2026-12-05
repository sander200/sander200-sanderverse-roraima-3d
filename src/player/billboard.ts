import * as THREE from 'three';
import { getQuality, type Quality } from '../game/quality';

/**
 * Motor de sprites 2.5D articulados con iluminación realista-anime.
 * Folhas oficiais 4×3 (coluna = passo, linha = frente / costas / perfil esquerdo).
 * Humanos 256×384 (folha 1024×1152). Kai 384×256 (folha 1536×768).
 * Corrige automaticamente células recortadas no perfil e anima pernas, braços, tronco
 * e cabeça de forma orgânica em 60fps no shader de vértices (sem efeito de "recorte rígido").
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
  quadruped?: boolean;
}

export const SPRITES: Record<string, SpriteSpec> = {
  sander: { id: 'sander', height: 1.75, drawn: 348, foot: 22, cell: [256, 384] },
  nayara: { id: 'nayara', height: 1.64, drawn: 348, foot: 22, cell: [256, 384] },
  ramon: { id: 'ramon', height: 1.6, drawn: 348, foot: 22, cell: [256, 384] },
  abuelo: { id: 'ramon', height: 1.6, drawn: 348, foot: 22, cell: [256, 384] },
  luna: { id: 'luna', height: 1.62, drawn: 348, foot: 22, cell: [256, 384] },
  montiel: { id: 'montiel', height: 1.68, drawn: 348, foot: 22, cell: [256, 384] },
  ernesto: { id: 'ernesto', height: 1.74, drawn: 348, foot: 22, cell: [256, 384] },
  caiman: { id: 'caiman', height: 1.76, drawn: 348, foot: 22, cell: [256, 384] },
  krim: { id: 'krim', height: 1.28, drawn: 262, foot: 20, cell: [256, 384] },
  lucha: { id: 'lucha', height: 1.5, drawn: 348, foot: 22, cell: [256, 384] },
  kai: { id: 'kai', height: 0.7, drawn: 200, foot: 15, cell: [384, 256], quadruped: true },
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

let cachedShadowTex: THREE.Texture | null = null;
function softShadowTexture(): THREE.Texture {
  if (cachedShadowTex) return cachedShadowTex;
  const cv = document.createElement('canvas');
  cv.width = cv.height = 128;
  const ctx = cv.getContext('2d')!;
  // Sombra de contato de dupla zona: núcleo firme sob os calçados + penumbra suave no solo
  const grd = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  grd.addColorStop(0, 'rgba(10, 14, 9, 0.78)');
  grd.addColorStop(0.28, 'rgba(12, 16, 11, 0.56)');
  grd.addColorStop(0.62, 'rgba(14, 18, 12, 0.22)');
  grd.addColorStop(1, 'rgba(14, 18, 12, 0)');
  ctx.fillStyle = grd;
  ctx.fillRect(0, 0, 128, 128);
  cachedShadowTex = new THREE.CanvasTexture(cv);
  cachedShadowTex.colorSpace = THREE.SRGBColorSpace;
  return cachedShadowTex;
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

/**
 * Higieniza a folha 4×3 em canvas offscreen:
 * 1) Substitui quadros de perfil recortados na borda esquerda/direita pelo quadro limpo da coluna 0.
 * 2) Limpa resíduos pretos presos em reentrâncias de recorte na faixa do tronco (sem afetar cabelo/sandálias).
 */
function sanitizeSheet(img: HTMLImageElement, spec: SpriteSpec): HTMLCanvasElement {
  const [cw, ch] = spec.cell;
  const w = cw * COLS;
  const h = ch * ROWS;
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const ctx = cv.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(img, 0, 0, w, h);

  // Detecta se uma célula encosta pixels opacos na borda vertical (sinal de rosto/corpo cortado)
  const touchesVerticalEdge = (col: number, row: number) => {
    const x0 = col * cw;
    const y0 = row * ch;
    const left = ctx.getImageData(x0, y0 + Math.floor(ch * 0.08), 3, Math.floor(ch * 0.72)).data;
    const right = ctx.getImageData(x0 + cw - 3, y0 + Math.floor(ch * 0.08), 3, Math.floor(ch * 0.72)).data;
    let lHits = 0;
    let rHits = 0;
    for (let i = 3; i < left.length; i += 4) if (left[i] > 180) lHits++;
    for (let i = 3; i < right.length; i += 4) if (right[i] > 180) rHits++;
    return lHits > 14 || rHits > 14;
  };

  for (let row = 0; row < ROWS; row++) {
    const baseClipped = touchesVerticalEdge(0, row);
    if (!baseClipped) {
      const splitY = Math.floor(ch * 0.54);
      const legH = ch - splitY;
      for (let col = 1; col < COLS; col++) {
        if (touchesVerticalEdge(col, row)) {
          // Reconstrói quadro de passo limpo e sem corte a partir da coluna 0
          const strideDx = col === 1 ? -4 : col === 2 ? 0 : 4;
          const bobDy = col === 2 ? 0 : -2;
          ctx.clearRect(col * cw, row * ch, cw, ch);
          // Tronco e cabeça 100% íntegros sem corte na borda
          ctx.drawImage(cv, 0, row * ch, cw, splitY, col * cw, row * ch + bobDy, cw, splitY);
          // Passada inferior limpa dentro da célula
          ctx.drawImage(cv, 0, row * ch + splitY, cw, legH, col * cw + strideDx, row * ch + splitY + bobDy, cw, legH);
        }
      }
    }
  }

  // Limpa resíduos pretos presos entre os braços e o tronco e bordas semitransparentes escuras (halo de recorte)
  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;
  if (!spec.quadruped) {
    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < COLS; col++) {
        for (let y = 138; y <= 242; y++) {
          const maxLum = y <= 218 ? 44 : 24;
          for (let x = 62; x <= 195; x++) {
            if ((x >= 62 && x <= 93) || (x >= 163 && x <= 195)) {
              const idx = (((row * ch) + y) * w + (col * cw + x)) * 4;
              if (d[idx + 3] > 0 && d[idx] < maxLum && d[idx + 1] < maxLum && d[idx + 2] < maxLum) {
                d[idx + 3] = 0;
              }
            }
          }
        }
      }
    }
  }
  for (let i = 0; i < d.length; i += 4) {
    const a = d[i + 3];
    if (a > 0 && a < 210) {
      const lum = d[i] + d[i + 1] + d[i + 2];
      if (lum < 72) {
        d[i + 3] = Math.floor(a * 0.25);
      }
    }
  }
  ctx.putImageData(imgData, 0, 0);
  return cv;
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

interface SpriteUniforms {
  uPhase: { value: number };
  uMove: { value: number };
  uTime: { value: number };
  uRow: { value: number };
  uFlip: { value: number };
  uQuad: { value: THREE.Vector2 };
  uQuadruped: { value: number };
  uSit: { value: number };
  uSwim: { value: number };
}

export interface SpriteUpdateOpts {
  sitting?: boolean;
  swimming?: boolean;
  emote?: boolean;
  jumping?: boolean;
  falling?: boolean;
  landing?: boolean;
  /** progresso normalizado 0..1 da animação de pegar/examinar item (0 = inativo) */
  interacting?: number;
  crouching?: boolean;
  running?: boolean;
  /** animação de conversa / gestos narrativos */
  talking?: boolean;
}

const WALK_FRAMES = [0, 1, 2, 3];
const IDLE_FRAME = 0;
const WALK_FPS = 8.0;

export class SpriteActor {
  readonly root = new THREE.Group();
  facing = 0;
  flash = 0;
  /** tom leve do humor; 0xffffff é o sprite cru */
  tint = new THREE.Color(1, 1, 1);
  readonly spec: SpriteSpec;
  private plane: THREE.Mesh;
  private mat: THREE.MeshStandardMaterial;
  private depthMat: THREE.MeshDepthMaterial;
  private tex: THREE.Texture | null = null;
  private shadow: THREE.Mesh;
  private headMarker: THREE.Group | null = null;
  private headMarkerBaseY = 1.85;
  private headMarkerTime = 0;
  private centerY: number;
  private walkPhase = 0;
  private smoothMove = 0;
  private animTimer = 0;
  private frameIdx = 0;
  private lastRow = 0;
  private layout: 'sheet' | 'still' = 'sheet';
  private contactShadow = true;
  private key = '';
  private uniforms: SpriteUniforms;

  constructor(spec: SpriteSpec) {
    this.spec = spec;
    const [cw, ch] = spec.cell;
    const worldH = spec.height * (ch / spec.drawn);
    const worldW = worldH * (cw / ch);
    const foot = (spec.foot / ch) * worldH;
    this.centerY = worldH / 2 - foot;

    this.uniforms = {
      uPhase: { value: 0 },
      uMove: { value: 0 },
      uTime: { value: 0 },
      uRow: { value: 0 },
      uFlip: { value: 1 },
      uQuad: { value: new THREE.Vector2(worldW, worldH) },
      uQuadruped: { value: spec.quadruped ? 1 : 0 },
      uSit: { value: 0 },
      uSwim: { value: 0 },
    };

    // Material PBR iluminado pelo sol e céu do mundo com alpha_cut = 0.45 (Seções 3.2 e 6)
    this.mat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.78,
      metalness: 0.0,
      transparent: true,
      alphaTest: 0.45,
      depthWrite: true,
      side: THREE.DoubleSide,
    });
    this.depthMat = new THREE.MeshDepthMaterial({
      depthPacking: THREE.RGBADepthPacking,
      alphaTest: 0.45,
      side: THREE.DoubleSide,
    });
    const u = this.uniforms;
    this.mat.onBeforeCompile = sh => {
      sh.uniforms.uPhase = u.uPhase;
      sh.uniforms.uMove = u.uMove;
      sh.uniforms.uTime = u.uTime;
      sh.uniforms.uRow = u.uRow;
      sh.uniforms.uFlip = u.uFlip;
      sh.uniforms.uQuad = u.uQuad;
      sh.uniforms.uQuadruped = u.uQuadruped;
      sh.uniforms.uSit = u.uSit;
      sh.uniforms.uSwim = u.uSwim;

      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', `#include <common>
uniform float uPhase;
uniform float uMove;
uniform float uTime;
uniform float uRow;
uniform float uFlip;
uniform vec2 uQuad;
uniform float uQuadruped;
uniform float uSit;
uniform float uSwim;
varying float vBodyY;
varying float vBodyX;`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          float by = clamp(position.y / max(uQuad.y, 0.001) + 0.5, 0.0, 1.0);
          float bx = position.x / max(uQuad.x, 0.001);
          vBodyY = by;
          vBodyX = bx;

          if (uQuadruped > 0.5) {
            // Quadrúpede (Kai): passo alternado de patas dianteiras e traseiras + balanço alegre
            float pawW = 1.0 - smoothstep(0.05, 0.42, by);
            float legSide = smoothstep(-0.08, 0.08, bx) * 2.0 - 1.0;
            float trot = sin(uPhase) * legSide;
            transformed.x += trot * 0.11 * pawW * uMove;
            transformed.y += max(0.0, cos(uPhase) * legSide) * 0.06 * pawW * uMove;
            transformed.y += abs(sin(uPhase)) * 0.032 * smoothstep(0.32, 0.55, by) * uMove;
            float idleWag = sin(uTime * 5.5) * 0.025 * smoothstep(0.18, 0.45, -bx * uFlip) * smoothstep(0.35, 0.72, by);
            transformed.y += idleWag;
          } else {
            // Humano articulado 2.5D: pernas alternadas, balanço de braços, quadril, respiração e cabeça
            float activeWalk = uMove * (1.0 - uSit) * (1.0 - uSwim);
            float footW = 1.0 - smoothstep(0.03, 0.39, by);
            float kneeBend = smoothstep(0.02, 0.22, by) * (1.0 - smoothstep(0.22, 0.42, by));
            float torsoW = smoothstep(0.34, 0.50, by) * (1.0 - smoothstep(0.75, 0.86, by));
            float armW = smoothstep(0.15, 0.27, abs(bx)) * smoothstep(0.40, 0.54, by) * (1.0 - smoothstep(0.72, 0.80, by));
            float headW = smoothstep(0.76, 0.86, by);

            if (uRow < 1.5) {
              // Frente ou Costas: perna esquerda e direita alternam passo real (elevação + profundidade + leve balanço)
              float sideSign = smoothstep(-0.045, 0.045, bx) * 2.0 - 1.0;
              float stride = sin(uPhase) * sideSign;
              float lift = max(0.0, stride);
              transformed.y += lift * 0.145 * footW * activeWalk;
              transformed.z += stride * 0.15 * footW * activeWalk;
              transformed.x -= sideSign * lift * 0.022 * footW * activeWalk;
              transformed.z += lift * 0.045 * kneeBend * activeWalk;

              // Contra-balanço dos braços e transferência de peso nos quadris
              float armSwing = -sin(uPhase) * sign(bx);
              transformed.y += armSwing * 0.048 * armW * activeWalk;
              transformed.z += armSwing * 0.12 * armW * activeWalk;
              transformed.x += sin(uPhase) * 0.032 * torsoW * activeWalk;
            } else {
              // Perfil lateral: os quadros extraídos do vídeo já possuem passada completa; aplica apenas micro-impulso fluido
              float legSplit = smoothstep(-0.07, 0.07, bx) * 2.0 - 1.0;
              float swing = sin(uPhase) * legSplit;
              float arc = max(0.0, cos(uPhase) * legSplit);
              transformed.x += swing * 0.08 * footW * activeWalk;
              transformed.y += arc * 0.045 * footW * activeWalk;
              transformed.z += swing * 0.035 * footW * activeWalk;
              transformed.x += uFlip * max(0.0, by - 0.36) * 0.045 * activeWalk;
            }

            // Impulso vertical rítmico da passada (pico duplo por ciclo) + cabeça com atraso suave
            transformed.y += abs(cos(uPhase)) * 0.042 * smoothstep(0.26, 0.44, by) * activeWalk;
            transformed.y += sin(uPhase * 2.0 - 0.55) * 0.012 * headW * activeWalk;
            transformed.x += sin(uPhase - 0.35) * 0.011 * headW * activeWalk;

            // Natação: ondulação hidrodinâmica suave acompanhando os quadros reais de nado
            if (uSwim > 0.5) {
              transformed.y += sin(uTime * 4.2 + bx * 2.4) * 0.025;
            }

            // Respiração orgânica contínua em repouso e movimento
            float breath = sin(uTime * 2.15) * 0.011 * smoothstep(0.44, 0.70, by) * (1.0 - smoothstep(0.76, 0.92, by));
            transformed.x *= 1.0 + breath * 1.25;
            transformed.y += breath * 0.32;
          }`);

      // Seção 6 — Personagens e Integração:
      // Melhora texturas de tecido (polo/calça), pele, cabelo e calçado com rugosidade e micro-relevo PBR por zona,
      // preservando 100% da identidade oficial, rosto, roupas e proporções.
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying float vBodyY;\nvarying float vBodyX;')
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
          float shoeZone = 1.0 - smoothstep(0.11, 0.17, vBodyY);
          float pantsZone = smoothstep(0.12, 0.18, vBodyY) * (1.0 - smoothstep(0.42, 0.48, vBodyY));
          float shirtZone = smoothstep(0.43, 0.49, vBodyY) * (1.0 - smoothstep(0.72, 0.77, vBodyY));
          float headZone = smoothstep(0.73, 0.79, vBodyY);
          // Micro-trama de tecido no polo e calça
          float weave = sin(vBodyX * 190.0) * sin(vBodyY * 240.0) * 0.035;
          roughnessFactor = 0.78;
          roughnessFactor = mix(roughnessFactor, 0.66, shoeZone);
          roughnessFactor = mix(roughnessFactor, 0.88 + weave, pantsZone);
          roughnessFactor = mix(roughnessFactor, 0.80 + weave * 0.8, shirtZone);
          roughnessFactor = mix(roughnessFactor, 0.56, headZone);
          roughnessFactor = clamp(roughnessFactor, 0.42, 0.95);`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          // Curvatura volumétrica suave 2.5D + dobras sutis de roupa para receber a luz solar inclinada
          float fold = sin(vBodyX * 26.0 + vBodyY * 14.0) * 0.07 * smoothstep(0.15, 0.74, vBodyY) * (1.0 - smoothstep(0.72, 0.80, vBodyY));
          vec3 pseudoVol = normalize(vec3(vBodyX * 0.72 + fold, (vBodyY - 0.52) * 0.34, 1.0));
          normal = normalize(normal + pseudoVol * 0.38);`)
        .replace('#include <dithering_fragment>', `
          vec3 albedoClean = diffuseColor.rgb;
          float fabricGrain = 1.0 + sin(vBodyX * 185.0) * sin(vBodyY * 230.0) * 0.022 * smoothstep(0.14, 0.74, vBodyY) * (1.0 - smoothstep(0.72, 0.78, vBodyY));
          float groundAO = mix(0.76, 1.03, smoothstep(0.0, 0.28, vBodyY));
          vec3 warmSunRim = vec3(1.0, 0.92, 0.80) * smoothstep(0.50, 0.98, vBodyY) * (0.065 + 0.04 * smoothstep(0.12, 0.36, abs(vBodyX)));
          gl_FragColor.rgb = mix(albedoClean * fabricGrain * groundAO, gl_FragColor.rgb * 1.14, 0.56) + warmSunRim;
          #include <dithering_fragment>`);
    };
    this.mat.customProgramCacheKey = () => `sv-sprite-25d-pbr-${spec.quadruped ? 'q' : 'h'}`;

    // Malha subdividida para permitir articulação suave das pernas, braços e tronco + sombra 3D real no chão
    this.plane = new THREE.Mesh(new THREE.PlaneGeometry(worldW, worldH, 16, 28), this.mat);
    this.plane.position.y = this.centerY;
    this.plane.rotation.order = 'YXZ';
    this.plane.visible = false;
    this.plane.frustumCulled = false;
    this.plane.castShadow = true;
    this.plane.receiveShadow = true;
    this.plane.customDepthMaterial = this.depthMat;

    const shadowMat = new THREE.MeshBasicMaterial({
      map: softShadowTexture(),
      transparent: true,
      opacity: 0.84,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const shadowSize = Math.max(worldW, worldH * 0.48) * 1.08;
    this.shadow = new THREE.Mesh(new THREE.PlaneGeometry(shadowSize, shadowSize * 0.78), shadowMat);
    this.shadow.rotation.x = -Math.PI / 2;
    this.shadow.position.y = 0.018;
    this.shadow.visible = false;

    this.root.add(this.shadow, this.plane);
    this.root.name = `sprite-${spec.id}`;
    this.root.userData.sprite = this;
  }

  setShadow(on: boolean) {
    this.contactShadow = on;
    if (!on) this.shadow.visible = false;
  }

  /**
   * Anexa o marcador discreto de NPC (Seção 3.3 — npc_marker.gd) logo acima da cabeça,
   * visível apenas por proximidade (show_radius = 3.5m) e oculto durante diálogos.
   */
  attachHeadMarker() {
    if (this.headMarker) return this.headMarker;
    const g = new THREE.Group();
    g.name = 'HeadMarker';
    this.headMarkerBaseY = this.spec.height + 0.18;
    g.position.set(0, this.headMarkerBaseY, 0);

    // Pequeno ícone compacto dourado suave (discreto, ancorado perto da cabeça)
    const gem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.085, 0),
      new THREE.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0.92 }),
    );
    gem.scale.set(0.85, 1.15, 0.85);
    const halo = new THREE.Mesh(
      new THREE.RingGeometry(0.10, 0.135, 16),
      new THREE.MeshBasicMaterial({ color: 0xfff3b8, transparent: true, opacity: 0.55, side: THREE.DoubleSide }),
    );
    g.add(gem, halo);
    g.visible = false;
    this.root.add(g);
    this.headMarker = g;
    return g;
  }

  /**
   * Atualiza o HeadMarker conforme a Seção 3.3 (npc_marker.gd):
   * show_radius = 3.5, bob_height = 0.05, bob_speed = 2.8, oculto se isDialogueOpen.
   */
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
      const yaw = Math.atan2(camera.position.x - _pos.x, camera.position.z - _pos.z);
      const parentYaw = this.root.parent?.rotation.y ?? 0;
      this.headMarker.rotation.set(0, yaw - parentYaw, 0);
    }
  }

  /** Troca a folha (ex.: nado ou ações especiais) sem recriar o ator. */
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
    this.depthMat.map = tex;
    this.depthMat.needsUpdate = true;
    this.plane.visible = true;
    prev?.dispose();
  }

  /**
   * Frente / costas / perfil conforme o ângulo entre a direção e a câmera,
   * com suporte às folhas de ação extraídas dos vídeos oficiais do Sander
   * (caminhada, corrida, pulo/queda/pouso, nado horizontal, agachar e pegar relíquia/item).
   */
  update(dt: number, t: number, camera: THREE.Camera, speed: number, opts?: SpriteUpdateOpts) {
    if (Math.abs(this.root.rotation.y) > 1e-4) {
      this.facing = this.root.rotation.y;
      this.root.rotation.y = 0;
    }
    const sitting = !!opts?.sitting;
    const swimming = !!opts?.swimming;
    const emote = !!opts?.emote;
    const jumping = !!opts?.jumping;
    const falling = !!opts?.falling;
    const landing = !!opts?.landing;
    const interacting = opts?.interacting ?? 0;
    const crouching = !!opts?.crouching;
    const running = !!opts?.running;
    const talking = !!opts?.talking;

    // Seleciona automaticamente a folha oficial de ação ou nado para Sander, Abuelo Ramón, Luna, Nayara, Dra. Montiel, Ernesto e Caimán
    if (
      this.spec.id === 'sander' ||
      this.spec.id === 'ramon' ||
      this.spec.id === 'luna' ||
      this.spec.id === 'nayara' ||
      this.spec.id === 'montiel' ||
      this.spec.id === 'ernesto' ||
      this.spec.id === 'caiman'
    ) {
      const id = this.spec.id;
      const wantActions =
        !sitting &&
        !swimming &&
        (jumping ||
          falling ||
          landing ||
          interacting > 0 ||
          crouching ||
          ((id === 'ramon' || id === 'luna' || id === 'nayara' || id === 'montiel' || id === 'ernesto' || id === 'caiman') &&
            talking));
      const targetKey = swimming && id !== 'nayara' ? `${id}:swim` : wantActions ? `${id}:actions` : id;
      if (this.key !== targetKey) this.useKey(targetKey);
    }

    if (!this.tex) return;

    this.root.getWorldPosition(_pos);
    const fwd = _fwd.set(Math.sin(this.facing), 0, Math.cos(this.facing));
    const toCam = _to.set(camera.position.x - _pos.x, 0, camera.position.z - _pos.z);
    const right = _right.setFromMatrixColumn(camera.matrixWorld, 0);
    right.y = 0;
    const facingRightOnScreen = fwd.dot(right) > 0;

    let row = this.lastRow;
    let flip = false;
    const inActionSheet = this.key.endsWith(':actions');
    const inSwimSheet = this.key.endsWith(':swim');

    if (inActionSheet) {
      // Folha <id>-actions.png:
      // Linha 0: Pulo / Queda / Pouso (col 0..3)
      // Linha 1: Pegar / Examinar relíquia, rádio ou bênção (col 0..3)
      // Linha 2: Corrida / Gestos de conversa (cols 0..2) / Agachar (col 3)
      flip =
        talking &&
        (this.spec.id === 'ramon' ||
          this.spec.id === 'luna' ||
          this.spec.id === 'nayara' ||
          this.spec.id === 'montiel' ||
          this.spec.id === 'ernesto' ||
          this.spec.id === 'caiman')
          ? false
          : facingRightOnScreen;
      if (jumping || falling || landing) {
        row = 0;
      } else if (interacting > 0) {
        row = 1;
      } else {
        row = 2;
      }
    } else if (inSwimSheet) {
      row = 2;
      flip = facingRightOnScreen;
    } else if (this.layout === 'sheet' && toCam.lengthSq() > 1e-6 && fwd.lengthSq() > 1e-6) {
      toCam.normalize();
      const ang = Math.acos(THREE.MathUtils.clamp(fwd.dot(toCam), -1, 1));
      const frontLim = row === 0 ? Math.PI * 0.34 : Math.PI * 0.28;
      const backLim = row === 1 ? Math.PI * 0.66 : Math.PI * 0.72;
      if (ang < frontLim) row = 0;
      else if (ang > backLim) row = 1;
      else row = 2;
      this.lastRow = row;

      if (row === 2) {
        flip = facingRightOnScreen;
      }
    }

    // Seleção determinística de coluna por estado de animação
    const isMoving = speed > 0.15 && !sitting;
    let col = IDLE_FRAME;
    if (this.layout === 'sheet') {
      if (inActionSheet) {
        if (jumping) {
          col = 1;
        } else if (falling) {
          col = 2;
        } else if (landing) {
          col = 3;
        } else if (interacting > 0) {
          // Progride pelos 4 quadros de abaixar -> pegar item brilhante -> levantar -> admirar/abençoar
          col = THREE.MathUtils.clamp(Math.floor((1.0 - interacting) * 4), 0, 3);
        } else if (crouching) {
          col = 3;
        } else if (talking) {
          col = this.spec.id === 'luna' ? 2 : Math.floor(t * 1.8) % 3;
        }
      } else if (inSwimSheet) {
        const swimFps = isMoving ? 6.5 : 3.2;
        this.animTimer += dt;
        const step = 1.0 / swimFps;
        while (this.animTimer >= step) {
          this.animTimer -= step;
          this.frameIdx = (this.frameIdx + 1) % WALK_FRAMES.length;
        }
        col = WALK_FRAMES[this.frameIdx];
      } else if (isMoving && WALK_FRAMES.length > 0) {
        const fps = running ? WALK_FPS * 1.35 : WALK_FPS;
        this.animTimer += dt;
        const step = 1.0 / Math.max(fps, 1.0);
        while (this.animTimer >= step) {
          this.animTimer -= step;
          this.frameIdx = (this.frameIdx + 1) % WALK_FRAMES.length;
        }
        col = WALK_FRAMES[this.frameIdx];
      } else {
        this.animTimer = 0.0;
        this.frameIdx = 0;
        col = IDLE_FRAME;
      }
    }

    const targetMove = isMoving && !swimming && !inActionSheet ? THREE.MathUtils.clamp(speed / 5.2, 0.22, 0.65) : 0;
    const dampK = 1 - Math.exp(-10 * Math.min(dt, 0.08));
    this.smoothMove += (targetMove - this.smoothMove) * dampK;

    if (this.smoothMove > 0.02) {
      const freq = THREE.MathUtils.clamp(speed * 2.0, 5.0, 11.0);
      this.walkPhase += dt * freq;
    } else {
      const rem = this.walkPhase % (Math.PI * 2);
      this.walkPhase -= rem * Math.min(1, dt * 8);
    }

    if (this.layout === 'sheet') {
      this.tex.repeat.set(flip ? -1 / COLS : 1 / COLS, 1 / ROWS);
      this.tex.offset.set(flip ? (col + 1) / COLS : col / COLS, 1 - (row + 1) / ROWS);
    } else {
      this.tex.repeat.set(1, 1);
      this.tex.offset.set(0, 0);
    }

    // Articulação complementar suave (preservando os quadros reais extraídos dos vídeos)
    const moveFactor =
      row === 2 &&
      (this.spec.id === 'sander' ||
        this.spec.id === 'ramon' ||
        this.spec.id === 'luna' ||
        this.spec.id === 'nayara' ||
        this.spec.id === 'montiel' ||
        this.spec.id === 'ernesto' ||
        this.spec.id === 'caiman')
        ? 0.14
        : 0.36;
    this.uniforms.uPhase.value = this.walkPhase;
    this.uniforms.uMove.value = inActionSheet ? 0 : this.smoothMove * moveFactor;
    this.uniforms.uTime.value = t;
    this.uniforms.uRow.value = row;
    this.uniforms.uFlip.value = flip ? 1 : -1;
    this.uniforms.uSit.value = sitting || inActionSheet ? 1 : 0;
    this.uniforms.uSwim.value = swimming ? 1 : 0;

    // Orientação horizontal suave voltada para a câmera (sem inclinar para trás — Seção 3.2)
    const yaw = Math.atan2(camera.position.x - _pos.x, camera.position.z - _pos.z);
    const parentYaw = this.root.parent?.rotation.y ?? 0;
    this.plane.rotation.set(0, yaw - parentYaw, 0);

    const emoteHop = emote ? Math.abs(Math.sin(t * 7)) * 0.09 : 0;
    const sink = sitting ? 0.42 : swimming ? 0.18 : 0;
    this.plane.position.y = this.centerY - sink + emoteHop;

    this.shadow.visible = this.contactShadow && !swimming && !sitting;
    const airScale = jumping || falling ? 0.72 : 1.0 - Math.abs(Math.cos(this.walkPhase)) * 0.05 * this.smoothMove;
    this.shadow.scale.set(airScale, airScale, 1);

    if (this.flash > 0) {
      this.flash = Math.max(0, this.flash - dt);
      const k = this.flash / 0.22;
      this.mat.color.setRGB(1, 1 - k * 0.45, 1 - k * 0.45);
    } else {
      this.mat.color.copy(this.tint);
    }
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
    jobs.push(this.loadNamed('sander:actions', 'sprites/sander-actions.png', SPRITES.sander, true));
    jobs.push(this.loadNamed('ramon:swim', 'sprites/ramon-swim.png', SPRITES.ramon, true));
    jobs.push(this.loadNamed('ramon:actions', 'sprites/ramon-actions.png', SPRITES.ramon, true));
    jobs.push(this.loadNamed('luna:swim', 'sprites/luna-swim.png', SPRITES.luna, true));
    jobs.push(this.loadNamed('luna:actions', 'sprites/luna-actions.png', SPRITES.luna, true));
    jobs.push(this.loadNamed('nayara:actions', 'sprites/nayara-actions.png', SPRITES.nayara, true));
    jobs.push(this.loadNamed('montiel:swim', 'sprites/montiel-swim.png', SPRITES.montiel, true));
    jobs.push(this.loadNamed('montiel:actions', 'sprites/montiel-actions.png', SPRITES.montiel, true));
    jobs.push(this.loadNamed('ernesto:swim', 'sprites/ernesto-swim.png', SPRITES.ernesto, true));
    jobs.push(this.loadNamed('ernesto:actions', 'sprites/ernesto-actions.png', SPRITES.ernesto, true));
    jobs.push(this.loadNamed('caiman:swim', 'sprites/caiman-swim.png', SPRITES.caiman, true));
    jobs.push(this.loadNamed('caiman:actions', 'sprites/caiman-actions.png', SPRITES.caiman, true));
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
    const sheet =
      (await fetchImage(`sprites/${id}-sheet.png`)) ??
      (await fetchImage(`painted/${id}-sheet.png`));
    if (sheet && sheet.naturalWidth >= 512 && sheet.naturalHeight >= 512) {
      const cleaned = sanitizeSheet(sheet, spec);
      this.publish(id, textureFrom(cleaned, this.quality), 'sheet');
      return;
    }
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
    const img =
      (await fetchImage(path)) ??
      (key.startsWith('sander:')
        ? (await fetchImage('sprites/sander-sheet.png')) ?? (await fetchImage('painted/sander-sheet.png'))
        : null);
    if (!img) return;
    if (requiredSize && (img.naturalWidth < 512 || img.naturalHeight < 512)) {
      console.warn(`[sprites] ${path} ignorado (${img.naturalWidth}×${img.naturalHeight})`);
      return;
    }
    const cleaned = sanitizeSheet(img, spec);
    this.publish(key, textureFrom(cleaned, this.quality), 'sheet');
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
