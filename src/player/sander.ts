import * as THREE from 'three';
import { toon } from './toon';
import { spriteEngine, type SpriteActor } from './billboard';

/** Estado del jugador que mueve la animación del sprite oficial. */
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
 * Sander en el mundo: solo el sprite oficial 2.5D (hoja 1024×1152).
 * No carga el GLB ni el rig procedural. La ropa del menú no recolorea la hoja.
 */
export class SanderModel {
  root: THREE.Group;
  body: THREE.Group;
  model: THREE.Object3D | null;
  blob: THREE.Mesh;
  usingGLB = false;
  /** compatibilidad con el capturador de retratos */
  debugClip = '';
  debugTime = 0;
  ready: Promise<boolean>;
  private actor: SpriteActor;
  private visYaw = 0;
  private emoteT = 0;
  private swimOn = false;
  private time = 0;

  constructor() {
    const cast = spriteEngine();
    this.actor = cast.spawn('sander');
    this.actor.setShadow(false);
    this.root = this.actor.root;
    this.body = this.root;
    this.model = this.root;
    this.blob = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), new THREE.MeshBasicMaterial({ map: blobTexture(), transparent: true, depthWrite: false, toneMapped: false }));
    this.blob.rotation.x = -Math.PI / 2; this.blob.renderOrder = 2; this.blob.userData.noOutline = true;
    this.ready = cast.ready.then(() => true);
  }

  /** La hoja oficial es la única apariencia. El id de vestimenta no cambia el dibujo. */
  setOutfit(_colors: { shirt: number; pants: number; hat: number }, _id = 'campo') { /* sprite bloqueado */ }

  /** Gesto corto: el billboard salta un poco (la hoja no tiene cuadro de emote). */
  playEmote(_name: 'wave' | 'thumbs_up', secs = 2.4) { this.emoteT = secs; }

  /** Llamar cada fotograma después de mover al jugador. */
  drive(dt: number, s: SanderDrive) {
    let d = s.yaw - this.visYaw;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    this.visYaw += d * Math.min(1, dt * 9);
    this.actor.facing = this.visYaw;
    this.time += dt;
    this.emoteT = Math.max(0, this.emoteT - dt);
    const swim = s.swimming && !s.sitting;
    if (swim !== this.swimOn) {
      this.swimOn = swim;
      this.actor.useKey(swim ? 'sander:swim' : 'sander');
    }
    const cam = spriteEngine().camera.current;
    if (cam) {
      this.actor.update(dt, this.time, cam, s.speed, {
        sitting: s.sitting,
        swimming: swim,
        emote: this.emoteT > 0,
      });
    }
    const h = this.root.position.y - s.groundY;
    this.blob.visible = !s.swimming && !s.sitting;
    this.blob.position.set(this.root.position.x, s.groundY + 0.04, this.root.position.z);
    const k = THREE.MathUtils.clamp(1 - h / 3, 0.25, 1);
    this.blob.scale.setScalar(0.7 + k * 0.4);
    (this.blob.material as THREE.MeshBasicMaterial).opacity = k;
  }

  /** compatibilidad con llamadas antiguas */
  animate(dt: number, speed: number, sitting: boolean, _t: number, climbing = false) {
    this.drive(dt, { speed, onGround: true, vy: 0, falling: false, climbing, swimming: false, wading: false, sitting, yaw: this.visYaw, groundY: this.root.position.y });
  }
}

/** Personaje del elenco con hoja oficial. `id` es la clave del sprite (abuelo → ramón). */
export function buildNPC(_colors: { shirt: number; pants: number; skin?: number; hair?: number; elder?: boolean; female?: boolean; trim?: number }, id = 'nayara') {
  const actor = spriteEngine().spawn(id);
  return actor.root;
}

/** animación de reposo: el billboard elige fila según la cámara */
export function animateNPC(o: THREE.Object3D, dt: number, t: number) {
  const sp = o.userData.sprite as SpriteActor | undefined;
  const cam = spriteEngine().camera.current;
  if (sp && cam) sp.update(dt, t, cam, 0);
}

/** Curiara: canoa tallada de un tronco, con motor fuera de borda y acabado PBR en madera húmeda. */
export function buildCuriara() {
  const g = new THREE.Group();
  const wood = toon(0x844724, { kind: 'wood', roughness: 0.58, clearcoat: 0.18, clearcoatRoughness: 0.42 });
  const hullGeo = new THREE.SphereGeometry(1, 22, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
  const hull = new THREE.Mesh(
    hullGeo,
    toon(0x94532b, { kind: 'wood', roughness: 0.52, clearcoat: 0.24, clearcoatRoughness: 0.36, side: THREE.DoubleSide }),
  );
  hull.scale.set(0.75, 0.55, 3.8);
  hull.position.y = 0.45;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1, 0.06, 8, 32), wood);
  rim.rotation.x = Math.PI / 2; rim.scale.set(0.75, 3.8, 1); rim.position.y = 0.45;
  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.08, 0.3), wood); seat.position.set(0, 0.35, 1.2);
  const seat2 = seat.clone(); seat2.position.z = -1.5;
  const motor = new THREE.Mesh(
    new THREE.BoxGeometry(0.35, 0.5, 0.35),
    new THREE.MeshStandardMaterial({ color: 0x262a30, metalness: 0.72, roughness: 0.32 }),
  );
  motor.position.set(0, 0.6, -3.5);
  g.add(hull, rim, seat, seat2, motor);
  g.traverse(o => {
    if ((o as THREE.Mesh).isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  return g;
}
