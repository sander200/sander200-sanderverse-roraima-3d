import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { ToonCharacter } from './character';
import { toon, addOutlines } from './toon';
import { buildSanderRig, buildSanderClips, applySanderOutfit, type SanderOutfit } from './sanderRig';

/** Estado del jugador que mueve la máquina de animaciones. */
export interface SanderDrive {
  speed: number; onGround: boolean; vy: number; falling: boolean; climbing: boolean;
  swimming: boolean; wading: boolean; sitting: boolean; yaw: number; groundY: number;
}

function blobTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d')!; const gr = g.createRadialGradient(32, 32, 2, 32, 32, 31);
  gr.addColorStop(0, 'rgba(0,0,0,0.55)'); gr.addColorStop(0.6, 'rgba(0,0,0,0.25)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

/**
 * Sander 3D con rig por huesos nombrados y clips: idle, walk, run, jump, fall, land, swim, climb, wave, thumbs_up.
 * Carga /models/sander.glb (generado por tools/export-sander.mjs); si falla, construye el mismo modelo en código.
 */
export class SanderModel {
  root = new THREE.Group();      // posición/rotación de juego
  body = new THREE.Group();      // inclinación visual (lean)
  model: THREE.Object3D | null = null;
  blob: THREE.Mesh;
  private mixer: THREE.AnimationMixer | null = null;
  private actions: Record<string, THREE.AnimationAction> = {};
  private current = '';
  private visYaw = 0;
  private lean = 0;
  private wasAir = false;
  private landT = 0;
  private jumpT = 0;
  private emote = '';
  private emoteT = 0;
  private outfit: SanderOutfit = 'polo';
  usingGLB = false;
  /** sólo para capturas/pruebas: fuerza un clip y un instante */
  debugClip = ''; debugTime = 0;
  ready: Promise<boolean>;

  constructor() {
    this.root.add(this.body);
    this.blob = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), new THREE.MeshBasicMaterial({ map: blobTexture(), transparent: true, depthWrite: false, toneMapped: false }));
    this.blob.rotation.x = -Math.PI / 2; this.blob.renderOrder = 2; this.blob.userData.noOutline = true;
    this.ready = this.tryLoadGLB().then(ok => { if (!ok) this.attach(buildSanderRig(), buildSanderClips()); return ok; });
  }

  private attach(model: THREE.Object3D, clips: THREE.AnimationClip[]) {
    model.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
    addOutlines(model, 0.012);
    this.model = model; this.body.add(model);
    this.mixer = new THREE.AnimationMixer(model);
    for (const clip of clips) {
      const a = this.mixer.clipAction(clip);
      if (['jump', 'land'].includes(clip.name)) { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; }
      this.actions[clip.name.toLowerCase()] = a;
    }
    applySanderOutfit(model, this.outfit);
    this.play('idle', 0);
  }

  async tryLoadGLB(url = './models/sander.glb') {
    try {
      const gltf = await new GLTFLoader().loadAsync(url);
      this.attach(gltf.scene, gltf.animations);
      this.usingGLB = true;
      return true;
    } catch { return false; }
  }

  setOutfit(colors: { shirt: number; pants: number; hat: number }, id = 'campo') {
    this.outfit = id === 'montanha' ? 'montanha' : id === 'campo' ? 'polo' : 'sport';
    if (!this.model) return;
    applySanderOutfit(this.model, this.outfit);
    if (this.outfit === 'sport' && id !== 'underarmour') {
      this.model.traverse(o => { const m = o as THREE.Mesh; if (!m.isMesh) return; const mat = m.material as THREE.MeshStandardMaterial;
        if (mat.name === 'shirt' || mat.name === 'sleeveLong') mat.color.setHex(colors.shirt); if (mat.name === 'shorts') mat.color.setHex(colors.pants); });
    }
  }

  /** Gesto (wave / thumbs_up) durante unos segundos. */
  playEmote(name: 'wave' | 'thumbs_up', secs = 2.4) { this.emote = name; this.emoteT = secs; }

  private play(name: string, fade = 0.22) {
    if (this.current === name) return;
    const next = this.actions[name]; if (!next) return;
    const prev = this.actions[this.current];
    next.reset(); next.enabled = true; next.setEffectiveWeight(1); next.play();
    if (prev) prev.crossFadeTo(next, fade, false);
    this.current = name;
  }

  /** Llamar cada fotograma después de mover al jugador. */
  drive(dt: number, s: SanderDrive) {
    // giro suave hacia la dirección de movimiento (sin saltos)
    let d = s.yaw - this.visYaw; d = Math.atan2(Math.sin(d), Math.cos(d));
    const turnRate = d * Math.min(1, dt * 9);
    this.visYaw += turnRate;
    this.root.rotation.y = this.visYaw;
    // inclinación al correr y en las curvas
    const targetLean = s.onGround && !s.swimming ? Math.min(0.18, s.speed * 0.022) : 0;
    this.lean += (targetLean - this.lean) * Math.min(1, dt * 6);
    this.body.rotation.x = this.lean * 0.5;
    this.body.rotation.z += (-(turnRate / Math.max(dt, 1e-3)) * 0.02 * Math.min(1, s.speed / 6) - this.body.rotation.z) * Math.min(1, dt * 6);
    this.body.rotation.z = THREE.MathUtils.clamp(this.body.rotation.z, -0.2, 0.2);

    // máquina de estados
    const air = !s.onGround && !s.swimming && !s.climbing && !s.sitting;
    if (this.wasAir && !air && !s.swimming) this.landT = 0.32;
    if (!this.wasAir && air && s.vy > 2) this.jumpT = 0.42;
    this.wasAir = air;
    this.landT -= dt; this.jumpT -= dt; this.emoteT -= dt;
    let clip = 'idle';
    if (s.sitting) clip = 'idle';
    else if (s.swimming) clip = 'swim';
    else if (s.climbing) clip = 'climb';
    else if (s.falling || (air && this.jumpT <= 0)) clip = 'fall';
    else if (air) clip = 'jump';
    else if (this.landT > 0 && s.speed < 2) clip = 'land';
    else if (s.speed > 4.6) clip = 'run';
    else if (s.speed > 0.3) clip = 'walk';
    else if (this.emoteT > 0) clip = this.emote;
    if (s.wading && clip === 'run') clip = 'walk';
    if (this.debugClip) { this.play(this.debugClip, 0); const da = this.actions[this.debugClip]; if (da) { da.time = this.debugTime; da.timeScale = 0; } this.mixer?.update(0); this.blob.visible = !s.swimming; this.blob.position.set(this.root.position.x, s.groundY + 0.04, this.root.position.z); return; }
    this.play(clip, clip === 'land' || clip === 'jump' ? 0.1 : 0.25);
    const a = this.actions[this.current];
    if (a) a.timeScale = clip === 'walk' ? THREE.MathUtils.clamp(s.speed / 2.6, 0.6, 1.6) : clip === 'run' ? THREE.MathUtils.clamp(s.speed / 7, 0.8, 1.3) : clip === 'climb' ? (s.speed > 0.1 ? 1 : 0.15) : 1;
    this.mixer?.update(dt);

    // sombra de contacto bajo los pies
    const h = this.root.position.y - s.groundY;
    this.blob.visible = !s.swimming && !s.sitting;
    this.blob.position.set(this.root.position.x, s.groundY + 0.04, this.root.position.z);
    const k = THREE.MathUtils.clamp(1 - h / 3, 0.25, 1);
    this.blob.scale.setScalar(0.7 + k * 0.4); (this.blob.material as THREE.MeshBasicMaterial).opacity = k;
  }

  /** compatibilidad con llamadas antiguas */
  animate(dt: number, speed: number, sitting: boolean, _t: number, climbing = false) {
    this.drive(dt, { speed, onGround: true, vy: 0, falling: false, climbing, swimming: false, wading: false, sitting, yaw: this.root.rotation.y, groundY: this.root.position.y });
  }
}

/** Personaje no jugable (pemón u otros): estilizado, con ropa propia y sin estereotipos. */
export function buildNPC(colors: { shirt: number; pants: number; skin?: number; hair?: number; elder?: boolean; female?: boolean; trim?: number }) {
  const c = new ToonCharacter({
    skin: colors.skin ?? 0x9a6440, hair: colors.hair ?? 0x111111, shirt: colors.shirt, trim: colors.trim ?? 0x7a2e1e, lower: colors.pants, shoes: 0x3a2a20,
    hairStyle: colors.elder ? 'canoso' : colors.female ? 'trenza' : 'rizado', belly: colors.elder ? 0.9 : 0.6, staff: colors.elder, height: colors.elder ? 0.95 : 0.97,
  });
  c.root.userData.char = c;
  return c.root;
}
/** animación de reposo para NPCs */
export function animateNPC(o: THREE.Object3D, dt: number, t: number) { (o.userData.char as ToonCharacter | undefined)?.animate(dt, 0, 'pie', t + o.id); }

/** Curiara: canoa tallada de un tronco, con motor fuera de borda. */
export function buildCuriara() {
  const g = new THREE.Group();
  const wood = toon(0x8a4a26);
  // casco: semiesfera inferior alargada (tronco ahuecado)
  const hullGeo = new THREE.SphereGeometry(1, 18, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
  const hull = new THREE.Mesh(hullGeo, toon(0x9a5a30, { side: THREE.DoubleSide }));
  hull.scale.set(0.75, 0.55, 3.8);
  hull.position.y = 0.45;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1, 0.06, 6, 28), wood);
  rim.rotation.x = Math.PI / 2; rim.scale.set(0.75, 3.8, 1); rim.position.y = 0.45;
  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.08, 0.3), wood); seat.position.set(0, 0.35, 1.2);
  const seat2 = seat.clone(); seat2.position.z = -1.5;
  const motor = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.5, 0.35), new THREE.MeshStandardMaterial({ color: 0x222222 }));
  motor.position.set(0, 0.6, -3.5);
  g.add(hull, rim, seat, seat2, motor);
  addOutlines(g, 0.02);
  g.traverse(o => { if ((o as THREE.Mesh).isMesh) o.castShadow = true; });
  return g;
}
