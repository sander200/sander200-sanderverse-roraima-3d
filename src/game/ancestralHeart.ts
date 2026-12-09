import * as THREE from 'three';
import type { SaveData } from './state';
import { i18n } from './i18n';

export interface AncestralHeartHudState {
  resonance: number; // 0..100
  cooldown: number;
  cooldownMax: number;
  onSummit: boolean;
  awakened: boolean;
}

const SUMMIT_WHISPERS = [
  {
    'es-VE': '💠 El Roraima responde a tu latido: «Camina con el corazón abierto, hijo de Ernesto.»',
    'pt-BR': '💠 O Roraima responde ao seu batimento: «Caminhe de coração aberto, filho de Ernesto.»',
    'en-US': '💠 Mount Roraima answers your heartbeat: "Walk with an open heart, son of Ernesto."',
  },
  {
    'es-VE': '💠 Un canto ancestral de los abuelos pemón recorre tus venas y despeja el cansancio.',
    'pt-BR': '💠 Um canto ancestral dos avôs pemón percorre suas veias e dissipa o cansaço.',
    'en-US': '💠 An ancestral Pemón chant flows through your veins and lifts your weariness.',
  },
  {
    'es-VE': '💠 La luz del Wazacá late al mismo compás que tu pecho: lo sagrado despierta contigo.',
    'pt-BR': '💠 A luz do Wazacá pulsa no mesmo compasso do seu peito: o sagrado desperta com você.',
    'en-US': '💠 The light of Wazacá beats in rhythm with your chest: the sacred awakens with you.',
  },
];

const VALLEY_WHISPERS = [
  {
    'es-VE': '💠 Sientes el latido dorado del tepuy llamándote desde las nubes del norte.',
    'pt-BR': '💠 Você sente o batimento dourado do tepui chamando das nuvens ao norte.',
    'en-US': '💠 You feel the golden heartbeat of the tepui calling from the northern clouds.',
  },
  {
    'es-VE': '💠 La energía ancestral envuelve tu corazón: tu respiración se serena y tu fuerza renace.',
    'pt-BR': '💠 A energia ancestral envolve seu coração: sua respiração acalma e sua força renasce.',
    'en-US': '💠 Ancestral energy wraps your heart: your breath steadies and your strength returns.',
  },
  {
    'es-VE': '💠 Un eco de Doña Bárbara y del abuelo Ramón resuena: «Sigue la verdad hasta la cima sagrada.»',
    'pt-BR': '💠 Um eco de Doña Bárbara e do avô Ramón ressoa: «Siga a verdade até o cume sagrado.»',
    'en-US': '💠 An echo of Doña Bárbara and Elder Ramón resounds: "Follow the truth to the sacred summit."',
  },
];

function makeHeartGlowTexture(): THREE.CanvasTexture {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
  g.addColorStop(0.0, 'rgba(255, 248, 210, 0.95)');
  g.addColorStop(0.26, 'rgba(255, 212, 118, 0.72)');
  g.addColorStop(0.58, 'rgba(72, 236, 214, 0.34)');
  g.addColorStop(1.0, 'rgba(32, 180, 170, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class AncestralHeartSystem {
  readonly heroAura = new THREE.Group();
  readonly waveGroup = new THREE.Group();

  private chestSprite: THREE.Sprite;
  private groundRing: THREE.Mesh;
  private waveRing: THREE.Mesh;
  private waveInner: THREE.Mesh;
  private waveLife = 0;
  private readonly waveDuration = 1.65;
  private whisperIdx = 0;

  resonance = 10;
  cooldown = 0;
  readonly cooldownMax = 11.0;

  constructor(scene: THREE.Scene, heroGroup: THREE.Group) {
    this.heroAura.name = 'sander-ancestral-heart';

    const glowTex = makeHeartGlowTexture();
    const chestMat = new THREE.SpriteMaterial({
      map: glowTex,
      transparent: true,
      opacity: 0.25,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      depthTest: true,
    });
    this.chestSprite = new THREE.Sprite(chestMat);
    this.chestSprite.position.set(0, 1.12, 0.14);
    this.chestSprite.scale.set(0.62, 0.62, 1);
    this.heroAura.add(this.chestSprite);

    const gRingMat = new THREE.MeshBasicMaterial({
      color: 0x62f2de,
      transparent: true,
      opacity: 0.18,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.groundRing = new THREE.Mesh(new THREE.RingGeometry(0.48, 0.72, 28), gRingMat);
    this.groundRing.rotation.x = -Math.PI / 2;
    this.groundRing.position.y = 0.06;
    this.heroAura.add(this.groundRing);
    heroGroup.add(this.heroAura);

    const waveMat = new THREE.MeshBasicMaterial({
      color: 0xffd978,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.waveRing = new THREE.Mesh(new THREE.RingGeometry(0.75, 1.0, 44), waveMat);
    this.waveRing.rotation.x = -Math.PI / 2;

    const innerMat = new THREE.MeshBasicMaterial({
      color: 0x4ef2df,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.waveInner = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.72, 36), innerMat);
    this.waveInner.rotation.x = -Math.PI / 2;

    this.waveGroup.add(this.waveRing, this.waveInner);
    this.waveGroup.visible = false;
    scene.add(this.waveGroup);
  }

  /** Recalcula a ressonância ancestral (0..100%) a partir dos marcos espirituais e narrativos do jogador. */
  syncFromSave(save: SaveData): number {
    let score = 10;
    if ((save.mysteryClues ?? []).includes('clue_vision_barbara')) score += 25;
    if (save.flags?.permiso === true) score += 15;
    if (save.puzzleSolved) score += 15;
    if (save.flags?.heart_stone_0) score += 10;
    if (save.flags?.heart_stone_1) score += 10;
    if (save.flags?.heart_stone_2) score += 10;
    if (save.flags?.despertar || save.flags?.heart_wazaca) score += 10;
    this.resonance = Math.max(0, Math.min(100, score));
    save.flags.ancestralHeart = this.resonance;
    return this.resonance;
  }

  /** Dispara o Latido del Corazón Ancestral: onda sagrada, cura, vigor e sussurro ancestral. */
  triggerPulse(playerPos: THREE.Vector3, onSummit: boolean): { ok: boolean; hpHeal: number; staminaHeal: number; message: string } {
    if (this.cooldown > 0.05) {
      return {
        ok: false,
        hpHeal: 0,
        staminaHeal: 0,
        message: i18n.pick({
          'es-VE': `💠 El corazón ancestral recobra el aliento (${this.cooldown.toFixed(1)} s)…`,
          'pt-BR': `💠 O coração ancestral recobra o fôlego (${this.cooldown.toFixed(1)} s)…`,
          'en-US': `💠 Ancestral heart recovering (${this.cooldown.toFixed(1)} s)…`,
        }),
      };
    }

    this.cooldown = this.cooldownMax;
    this.waveLife = this.waveDuration;
    this.waveGroup.position.set(playerPos.x, playerPos.y + 0.16, playerPos.z);
    this.waveGroup.visible = true;

    const bonus = Math.round((this.resonance / 100) * 14) + (onSummit ? 8 : 0);
    const hpHeal = 16 + bonus;
    const staminaHeal = 28 + bonus;

    const pool = onSummit ? SUMMIT_WHISPERS : VALLEY_WHISPERS;
    const line = i18n.pick(pool[this.whisperIdx % pool.length]);
    this.whisperIdx++;

    return { ok: true, hpHeal, staminaHeal, message: line };
  }

  /** Efeito visual imediato ao harmonizar uma Piedra Ancestral ou receber a visão de Doña Bárbara. */
  burstAt(pos: THREE.Vector3) {
    this.waveLife = this.waveDuration;
    this.waveGroup.position.set(pos.x, pos.y + 0.22, pos.z);
    this.waveGroup.visible = true;
  }

  update(dt: number, t: number, onSummit: boolean): AncestralHeartHudState {
    if (this.cooldown > 0) this.cooldown = Math.max(0, this.cooldown - dt);

    const norm = this.resonance / 100;
    // Batimento cardíaco duplo ("lub-dub") orgânico e místico
    const beatPhase = (t * (1.05 + norm * 0.35)) % 1;
    const beat1 = Math.exp(-Math.pow((beatPhase - 0.15) * 14, 2));
    const beat2 = Math.exp(-Math.pow((beatPhase - 0.33) * 16, 2)) * 0.72;
    const heartbeat = beat1 + beat2;

    const summitBoost = onSummit ? 0.28 : 0;
    const chestMat = this.chestSprite.material as THREE.SpriteMaterial;
    const baseOpacity = 0.14 + norm * 0.42 + summitBoost * 0.35;
    chestMat.opacity = Math.min(0.92, baseOpacity + heartbeat * (0.24 + norm * 0.28));
    const chestScale = 0.46 + norm * 0.48 + heartbeat * (0.16 + norm * 0.18) + summitBoost * 0.22;
    this.chestSprite.scale.set(chestScale, chestScale, 1);

    const gMat = this.groundRing.material as THREE.MeshBasicMaterial;
    const ringVisible = this.resonance >= 20 || onSummit;
    this.groundRing.visible = ringVisible;
    if (ringVisible) {
      gMat.opacity = Math.min(0.68, (0.1 + norm * 0.3 + summitBoost * 0.25) + heartbeat * 0.18);
      gMat.color.setHex(norm >= 0.85 || onSummit ? 0xffd97a : 0x59f0dc);
      const rs = 0.92 + heartbeat * 0.16 + norm * 0.22;
      this.groundRing.scale.setScalar(rs);
      this.groundRing.rotation.z = t * 0.45;
    }

    if (this.waveLife > 0) {
      this.waveLife = Math.max(0, this.waveLife - dt);
      const p = 1 - this.waveLife / this.waveDuration;
      const radius = 0.8 + p * 22.0;
      const fade = Math.pow(1 - p, 1.45);
      this.waveRing.scale.setScalar(radius);
      this.waveInner.scale.setScalar(radius * 0.76);
      (this.waveRing.material as THREE.MeshBasicMaterial).opacity = fade * 0.82;
      (this.waveInner.material as THREE.MeshBasicMaterial).opacity = fade * 0.65;
      this.waveGroup.visible = this.waveLife > 0.01;
    }

    return {
      resonance: this.resonance,
      cooldown: this.cooldown,
      cooldownMax: this.cooldownMax,
      onSummit,
      awakened: this.resonance >= 100,
    };
  }
}
