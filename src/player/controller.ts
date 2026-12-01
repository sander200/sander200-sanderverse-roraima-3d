import * as THREE from 'three';
import { heightAt, rampInfo } from '../world/terrain';
import { WATER_Y } from '../world/layout';
import { Input } from '../game/input';

export interface MoveStats { staminaMax: number; regen: number; rain: number; speed: number; }

/** Recargas do cluster de ações (segundos). */
export const CD = { attack: 0.72, dash: 1.15, kai: 8, item: 0.75, ability: 6 };

export interface OvalBlocker { x: number; z: number; yaw: number; rx: number; rz: number; }

/** Controlador en tercera persona sobre el campo de alturas (sin motor de física externo). */
export class PlayerController {
  pos = new THREE.Vector3();
  vel = new THREE.Vector3();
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
  /** peso extra (p. ej. el cristal de luz): 0 = nada */
  load = 0;
  /** obstáculos circulares (rocas de la cima, tocón del Wazacá) */
  blockers: { x: number; z: number; r: number }[] = [];
  /** casco da curiara e outros volumes ovais */
  ovals: OvalBlocker[] = [];
  /** impulso externo (correnteza) consumido no próximo passo */
  push = new THREE.Vector3();
  /** 1 = normal; < 1 dentro da neblina */
  fogMul = 1;
  forceClimb = false;
  canClimb = false;
  /** sentado por escolha do jogador; andar ou pular levanta */
  sitting = false;
  /** aceno curto, não trava o movimento */
  emote = 0;
  /** segundos fora do chão do terreno (copa de árvore, beiral) */
  perch = 0;
  iFrame = 0;
  defending = false;
  attackTimer = 0;
  attackWindow = 0;
  attackCd = 0;
  dashCd = 0;
  rolling = 0;
  private dashLock = 0;
  /** zonas de caída (grietas con nubes) */
  hazard: (x: number, z: number) => boolean = () => false;
  private exhausted = false;

  constructor(x: number, z: number) { this.pos.set(x, heightAt(x, z), z); }

  update(dt: number, input: Input, camYaw: number, stats: MoveStats, raining: boolean) {
    this.blockedMsg = '';
    this.justJumped = false;
    this.climbing = false;
    if (this.attackCd > 0) this.attackCd -= dt;
    if (this.dashCd > 0) this.dashCd -= dt;
    if (this.iFrame > 0) this.iFrame -= dt;
    if (this.attackTimer > 0) this.attackTimer -= dt;
    if (this.attackWindow > 0) this.attackWindow -= dt;
    if (this.rolling > 0) this.rolling -= dt;
    if (this.emote > 0) this.emote -= dt;
    const { f, s, mag } = input.axis();
    if (this.sitting) {
      const wake = mag > 0.18 || input.hit('Space') || input.hit('KeyC') || input.hit('KeyF');
      if (wake) this.sitting = false;
      else {
        this.vel.set(0, 0, 0);
        this.speedNow = 0;
        this.stamina = THREE.MathUtils.clamp(this.stamina + dt * 12 * stats.regen, 0, stats.staminaMax);
        return;
      }
    }
    const stickMag = Math.hypot(input.stick.x, input.stick.y);
    const moving = mag > 0.05;
    const wantSprint = input.down('ShiftLeft') || input.down('ShiftRight') || stickMag > 0.9;

    if (input.hit('KeyF') && this.attackCd <= 0 && !this.swimming && !this.falling && this.rolling <= 0) {
      this.attackTimer = 0.4;
      this.attackWindow = 0.22;
      this.attackCd = CD.attack;
      this.stamina = Math.max(0, this.stamina - 5);
    }
    if (input.hit('KeyC') && this.dashCd <= 0 && this.stamina > 8 && !this.falling) {
      let dx = Math.sin(this.yaw), dz = Math.cos(this.yaw);
      if (mag > 0.15) {
        const fwd = new THREE.Vector3(Math.sin(camYaw), 0, Math.cos(camYaw));
        const right = new THREE.Vector3(-Math.cos(camYaw), 0, Math.sin(camYaw));
        const dir = new THREE.Vector3().addScaledVector(fwd, f).addScaledVector(right, s);
        if (dir.lengthSq() > 0.001) { dir.normalize(); dx = dir.x; dz = dir.z; }
      }
      this.vel.x = dx * 14; this.vel.z = dz * 14;
      this.yaw = Math.atan2(dx, dz);
      this.dashCd = CD.dash;
      this.iFrame = 0.34;
      this.rolling = 0.42;
      this.dashLock = 0.28;
      this.stamina = Math.max(0, this.stamina - 12);
    }
    this.defending = input.down('KeyR') && this.stamina > 1 && !this.swimming && this.rolling <= 0 && this.dashLock <= 0;

    // resistencia
    const rainPenalty = raining ? 1 - stats.rain : 0;
    const sprint = moving && wantSprint && !this.exhausted && this.stamina > 0 && !this.defending && this.dashLock <= 0;
    if (this.falling) { this.vel.y -= 18 * dt; this.pos.y += this.vel.y * dt; this.pos.x += this.vel.x * dt * 0.3; this.pos.z += this.vel.z * dt * 0.3; return; }
    if (this.defending) this.stamina -= dt * 7;
    else if (sprint) this.stamina -= dt * 18 * (1 + rainPenalty * 0.4 + this.load * 0.5);
    else this.stamina += dt * 14 * stats.regen * (moving ? 0.6 : 1) * (1 - rainPenalty * 0.35);
    this.stamina = THREE.MathUtils.clamp(this.stamina, 0, stats.staminaMax);
    if (this.stamina <= 0.5) this.exhausted = true;
    if (this.exhausted && this.stamina > stats.staminaMax * 0.3) this.exhausted = false;

    const depthHere = -heightAt(this.pos.x, this.pos.z);
    this.swimming = depthHere > 1.05;
    this.wading = !this.swimming && depthHere > 0.12;
    const swimFast = this.swimming && wantSprint && this.stamina > 2;
    const waterMul = (this.swimming ? (swimFast ? 0.95 : 0.58) : this.wading ? 0.68 : 1) * this.fogMul * (this.defending ? 0.4 : 1);
    const base = (sprint && !this.swimming ? 7.5 : 3.6) * stats.speed * (this.exhausted ? 0.75 : 1) * (1 - this.load * 0.15) * waterMul;
    if (this.dashLock > 0) {
      this.dashLock -= dt;
      this.vel.x *= 1 - Math.min(1, dt * 1.4);
      this.vel.z *= 1 - Math.min(1, dt * 1.4);
    } else {
      const target = new THREE.Vector3();
      if (moving) {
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
      this.vel.x += this.push.x; this.vel.z += this.push.z;
    }
    this.push.set(0, 0, 0);

    if (swimFast) this.stamina -= dt * 10;
    else if (this.swimming) this.stamina -= dt * (moving ? 5 : 1.2);
    if (this.onGround && !this.swimming && input.hit('Space') && this.stamina > 8 && this.dashLock <= 0) {
      this.vel.y = 5.2; this.onGround = false; this.stamina -= 8; this.justJumped = true;
    }
    this.vel.y -= 18 * dt;

    const hNow = heightAt(this.pos.x, this.pos.z);
    if (this.forceClimb && this.onGround && this.stamina > 1 && !this.exhausted && this.dashLock <= 0) {
      let bestG = 0, bx = this.pos.x, bz = this.pos.z;
      for (let a = 0; a < 8; a++) {
        const ang = (a / 8) * Math.PI * 2;
        const tx = this.pos.x + Math.sin(ang) * 0.85, tz = this.pos.z + Math.cos(ang) * 0.85;
        const g = (heightAt(tx, tz) - hNow) / 0.85;
        if (g > bestG) { bestG = g; bx = tx; bz = tz; }
      }
      if (bestG > 0.45 && bestG < 6.5) {
        this.climbing = true;
        this.pos.x = bx; this.pos.z = bz;
        this.stamina -= dt * 18;
        this.vel.x = 0; this.vel.z = 0;
      }
    }

    if (!this.climbing) {
      const steps = 4;
      const dx = this.vel.x * dt / steps, dz = this.vel.z * dt / steps;
      let cx = this.pos.x, cz = this.pos.z;
      for (let i = 0; i < steps; i++) {
        const nx = cx + dx, nz = cz + dz;
        const h0 = heightAt(cx, cz);
        const h1 = heightAt(nx, nz);
        const horiz = Math.hypot(dx, dz) || 1e-6;
        const grade = (h1 - h0) / horiz;
        let blockedByRock = false;
        for (const b of this.blockers) {
          if (Math.abs(nx - b.x) > b.r + 1 || Math.abs(nz - b.z) > b.r + 1) continue;
          const dd = Math.hypot(nx - b.x, nz - b.z);
          if (dd < b.r + 0.4 && dd < Math.hypot(cx - b.x, cz - b.z)) { blockedByRock = true; break; }
        }
        if (blockedByRock) { this.vel.x *= 0.2; this.vel.z *= 0.2; break; }
        const onRamp = rampInfo(nx, nz).d < 6;
        const climbable = grade > 1.25 && grade < (onRamp ? 7 : 2.6);
        if (climbable && this.onGround && this.stamina > 1 && !this.exhausted) {
          this.climbing = true;
          cx += dx * 0.45; cz += dz * 0.45;
          continue;
        }
        if (climbable && this.onGround) {
          this.pos.x -= this.vel.x * dt * 0.4; this.pos.z -= this.vel.z * dt * 0.4;
          this.vel.x = 0; this.vel.z = 0; this.blockedMsg = 'sinfuerza';
          cx = this.pos.x; cz = this.pos.z; break;
        }
        if (grade > 1.25 && this.onGround) { this.vel.x = 0; this.vel.z = 0; this.blockedMsg = 'pared'; break; }
        // margem íngreme: para na areia em vez de atravessar o barranco
        const drop = h0 - h1;
        // a borda da margem segura o passo; o pulo entra na água
        if (this.onGround && !this.justJumped && drop > 0.85 && drop / horiz > 2.2 && h0 > -0.08 && h1 < -0.2 && !this.swimming) {
          this.blockedMsg = 'orilla';
          this.vel.x *= 0.15; this.vel.z *= 0.15;
          break;
        }
        cx = nx; cz = nz;
      }
      this.pos.x = cx; this.pos.z = cz;
    }
    this.solveOvals();
    this.canClimb = false;
    if (this.onGround && !this.swimming) {
      for (let a = 0; a < 8; a++) {
        const ang = (a / 8) * Math.PI * 2;
        const tx = this.pos.x + Math.sin(ang) * 0.9, tz = this.pos.z + Math.cos(ang) * 0.9;
        const g = (heightAt(tx, tz) - heightAt(this.pos.x, this.pos.z)) / 0.9;
        if (g > 1.3 && g < 6.5) { this.canClimb = true; break; }
      }
    }
    if (this.climbing) this.stamina = Math.max(0, this.stamina - dt * 18 * (1 + this.load * 0.6));

    this.pos.y += this.vel.y * dt;
    if (this.perch > 0 && this.vel.y <= 0) {
      this.perch -= dt;
      this.vel.y = 0;
      this.onGround = true;
      this.speedNow = Math.hypot(this.vel.x, this.vel.z);
      return;
    }
    const ground = heightAt(this.pos.x, this.pos.z);
    if (-ground > 1.05) {
      // flutua na superfície: o clip de nado deita o corpo, a cabeça fica fora
      this.pos.y = Math.max(ground, WATER_Y - 0.05);
      this.vel.y = 0; this.onGround = true;
      this.speedNow = Math.hypot(this.vel.x, this.vel.z); return;
    }
    if (this.pos.y <= ground) { this.pos.y = ground; this.vel.y = 0; this.onGround = true; }
    else if (this.onGround && this.pos.y - ground < 0.5 && this.vel.y <= 0) { this.pos.y = ground; this.vel.y = 0; }
    else this.onGround = false;
    if (this.onGround && this.hazard(this.pos.x, this.pos.z)) { this.falling = true; this.onGround = false; this.vel.y = -2; }
    this.speedNow = Math.hypot(this.vel.x, this.vel.z);
  }

  private solveOvals() {
    for (const o of this.ovals) {
      const dx = this.pos.x - o.x, dz = this.pos.z - o.z;
      const fx = Math.sin(o.yaw), fz = Math.cos(o.yaw);
      const rx = Math.cos(o.yaw), rz = -Math.sin(o.yaw);
      const localF = dx * fx + dz * fz;
      const localR = dx * rx + dz * rz;
      const e = (localR * localR) / (o.rx * o.rx) + (localF * localF) / (o.rz * o.rz);
      if (e < 1 && e > 1e-6) {
        const k = 1 / Math.sqrt(e);
        this.pos.x = o.x + localR * k * rx + localF * k * fx;
        this.pos.z = o.z + localR * k * rz + localF * k * fz;
        this.vel.x *= 0.25; this.vel.z *= 0.25;
      }
    }
  }
}
