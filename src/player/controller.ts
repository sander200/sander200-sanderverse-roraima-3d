import * as THREE from 'three';
import { heightAt, rampInfo } from '../world/terrain';
import { Input } from '../game/input';

export interface MoveStats { staminaMax: number; regen: number; rain: number; speed: number; }
export const CD = { kai: 16 };

/** Controlador en tercera persona sobre el campo de alturas (sin motor de física externo). */
export class PlayerController {
  pos = new THREE.Vector3();
  vel = new THREE.Vector3();
  push = new THREE.Vector3();
  yaw = 0;            // orientación del cuerpo
  onGround = true;
  stamina = 100;
  speedNow = 0;
  blockedMsg = '';
  climbing = false;
  falling = false;
  justJumped = false;
  swimming = false;   // agua profunda: nada con la cabeza fuera
  wading = false;     // agua poco profunda: camina despacio con salpicaduras
  defending = false;
  iFrame = 0;
  attackWindow = 0;
  rolling = 0;
  fogMul = 1;
  /** peso extra (p. ej. el cristal de luz): 0 = nada */
  load = 0;
  /** obstáculos circulares (rocas de la cima, tocón del Wazacá) */
  blockers: { x: number; z: number; r: number }[] = [];
  /** zonas de caída (grietas con nubes) */
  hazard: (x: number, z: number) => boolean = () => false;
  private exhausted = false;

  constructor(x: number, z: number) { this.pos.set(x, heightAt(x, z), z); }

  update(dt: number, input: Input, camYaw: number, stats: MoveStats, raining: boolean) {
    this.blockedMsg = '';
    this.justJumped = false;
    this.iFrame = Math.max(0, this.iFrame - dt);
    this.attackWindow = Math.max(0, this.attackWindow - dt);
    this.rolling = Math.max(0, this.rolling - dt);
    const { f, s, mag } = input.axis();
    const moving = mag > 0.05;
    const wantSprint = input.down('ShiftLeft') || input.down('ShiftRight');
    const sprint = moving && wantSprint && !this.exhausted && this.stamina > 0;

    // resistencia
    const rainPenalty = raining ? 1 - stats.rain : 0;
    if (this.falling) { this.vel.y -= 18 * dt; this.pos.y += this.vel.y * dt; this.pos.x += this.vel.x * dt * 0.3; this.pos.z += this.vel.z * dt * 0.3; return; }
    if (this.climbing && moving) this.stamina -= dt * 20 * (1 + this.load * 0.6);
    else if (sprint) this.stamina -= dt * 18 * (1 + rainPenalty * 0.4 + this.load * 0.5);
    else this.stamina += dt * 14 * stats.regen * (moving ? 0.6 : 1) * (1 - rainPenalty * 0.35);
    this.stamina = THREE.MathUtils.clamp(this.stamina, 0, stats.staminaMax);
    if (this.stamina <= 0.5) this.exhausted = true;
    if (this.exhausted && this.stamina > stats.staminaMax * 0.3) this.exhausted = false;

    const depthHere = -heightAt(this.pos.x, this.pos.z);
    this.swimming = depthHere > 0.95;
    this.wading = !this.swimming && depthHere > 0.12;
    const waterMul = this.swimming ? 0.5 : this.wading ? 0.6 : 1;
    const base = (sprint && !this.swimming ? 7.5 : 3.6) * stats.speed * this.fogMul * (this.exhausted ? 0.75 : 1) * (1 - this.load * 0.15) * waterMul;
    const target = new THREE.Vector3();
    if (moving) {
      // relativo a la cámara: adelante = dirección a la que mira la cámara
      const fwd = new THREE.Vector3(Math.sin(camYaw), 0, Math.cos(camYaw));
      const right = new THREE.Vector3(-Math.cos(camYaw), 0, Math.sin(camYaw));
      target.addScaledVector(fwd, f).addScaledVector(right, s).normalize().multiplyScalar(base * (sprint ? 1 : Math.max(0.35, mag)));
      const desiredYaw = Math.atan2(target.x, target.z);
      let d = desiredYaw - this.yaw;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      this.yaw += d * Math.min(1, dt * 10);
    }
    const accel = this.onGround ? 12 : 3;
    this.vel.x += (target.x - this.vel.x) * Math.min(1, dt * accel);
    this.vel.z += (target.z - this.vel.z) * Math.min(1, dt * accel);

    if (this.swimming) this.stamina -= dt * (moving ? 6 : 1.5);
    if (this.onGround && !this.swimming && input.hit('Space') && this.stamina > 8) {
      this.vel.y = 5.2; this.onGround = false; this.stamina -= 8; this.justJumped = true;
    }
    this.vel.y -= 18 * dt;

    // movimiento horizontal con bloqueo por pendiente y agua profunda
    const nx = this.pos.x + (this.vel.x + this.push.x) * dt, nz = this.pos.z + (this.vel.z + this.push.z) * dt;
    this.push.set(0, 0, 0);
    const hNow = heightAt(this.pos.x, this.pos.z);
    const hNext = heightAt(nx, nz);
    const horiz = Math.hypot(nx - this.pos.x, nz - this.pos.z) || 1e-6;
    const grade = (hNext - hNow) / horiz;
    // escalada: resaltes de La Rampa y taludes empinados se suben gastando resistencia
    const onRamp = rampInfo(nx, nz).d < 6;
    const climbable = grade > 1.25 && grade < (onRamp ? 7 : 2.6);
    this.climbing = false;
    let blockedByRock = false;
    for (const b of this.blockers) {
      if (Math.abs(nx - b.x) > b.r + 1 || Math.abs(nz - b.z) > b.r + 1) continue;
      const dd = Math.hypot(nx - b.x, nz - b.z);
      if (dd < b.r + 0.4 && dd < Math.hypot(this.pos.x - b.x, this.pos.z - b.z)) { blockedByRock = true; break; }
    }
    if (blockedByRock) {
      this.vel.x *= 0.2; this.vel.z *= 0.2;
    } else if (climbable && this.onGround && this.stamina > 1 && !this.exhausted) {
      this.climbing = true;
      const k = 0.45;
      this.pos.x += (nx - this.pos.x) * k; this.pos.z += (nz - this.pos.z) * k;
    } else if (climbable && this.onGround) {
      // sin fuerzas: resbala hacia atrás
      this.pos.x -= this.vel.x * dt * 1.5; this.pos.z -= this.vel.z * dt * 1.5;
      this.vel.x = 0; this.vel.z = 0; this.blockedMsg = 'sinfuerza';
    } else if (grade > 1.25 && this.onGround) {
      this.vel.x = 0; this.vel.z = 0; this.blockedMsg = 'pared';
    } else if (hNext < -3.2 || (hNext < -0.95 && this.exhausted)) {
      // demasiado hondo (o sin fuerzas para nadar): usa la curiara
      this.vel.x = 0; this.vel.z = 0; this.blockedMsg = 'agua';
    } else {
      this.pos.x = nx; this.pos.z = nz;
    }

    this.pos.y += this.vel.y * dt;
    if (-heightAt(this.pos.x, this.pos.z) > 0.95) {
      // flotando: el cuerpo se mantiene en la superficie (sin hundirse por el fondo)
      this.pos.y = Math.max(this.pos.y, heightAt(this.pos.x, this.pos.z)); this.vel.y = 0; this.onGround = true;
      this.speedNow = Math.hypot(this.vel.x, this.vel.z); return;
    }
    const ground = heightAt(this.pos.x, this.pos.z);
    if (this.pos.y <= ground) { this.pos.y = ground; this.vel.y = 0; this.onGround = true; }
    else if (this.onGround && this.pos.y - ground < 0.5 && this.vel.y <= 0) { this.pos.y = ground; this.vel.y = 0; }
    else this.onGround = false;
    if (this.onGround && this.hazard(this.pos.x, this.pos.z)) { this.falling = true; this.onGround = false; this.vel.y = -2; }
    this.speedNow = Math.hypot(this.vel.x, this.vel.z);
  }
}
