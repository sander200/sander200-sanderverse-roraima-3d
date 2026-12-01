import * as THREE from 'three';
import { heightAt } from '../world/terrain';
import { Input } from '../game/input';

export type CamMode = 'hombro' | 'curiara' | 'foto' | 'cine';

/** Cámara sobre el hombro (estilo aventura cinematográfica), cámara de curiara, modo foto y rieles cinemáticos. */
export class CameraRig {
  yaw = Math.PI;   // hacia dónde mira la cámara (rad)
  pitch = 0.15;
  dist = 4.2;
  mode: CamMode = 'hombro';
  private photoPos = new THREE.Vector3();
  private rail: { curve: THREE.CatmullRomCurve3; look: THREE.CatmullRomCurve3; t: number; dur: number; done?: () => void } | null = null;
  private smoothed = new THREE.Vector3();
  /** yaw del jugador en movimiento (para el seguimiento automático); null = no seguir */
  followYaw: number | null = null;

  constructor(public cam: THREE.PerspectiveCamera) {}

  playRail(points: THREE.Vector3[], looks: THREE.Vector3[], dur: number, done?: () => void) {
    this.rail = { curve: new THREE.CatmullRomCurve3(points), look: new THREE.CatmullRomCurve3(looks), t: 0, dur, done };
    this.mode = 'cine';
  }
  /** Congela o riel num ponto (0–1) para a introdução e para capturas. */
  holdRail(points: THREE.Vector3[], looks: THREE.Vector3[], u: number) {
    this.playRail(points, looks, 1e9);
    if (this.rail) this.rail.t = Math.min(0.999, Math.max(0, u));
  }
  skipRail() { if (this.rail) { const d = this.rail.done; this.rail = null; d?.(); } }

  enterPhoto() { this.mode = 'foto'; this.photoPos.copy(this.cam.position); }

  update(dt: number, input: Input, target: THREE.Vector3, sens = 0.0025) {
    if (this.mode === 'cine' && this.rail) {
      this.rail.t += dt / this.rail.dur;
      const t = Math.min(1, this.rail.t);
      const e = t * t * (3 - 2 * t);
      this.cam.position.copy(this.rail.curve.getPoint(e));
      this.cam.lookAt(this.rail.look.getPoint(e));
      if (t >= 1) this.skipRail();
      return;
    }
    this.yaw -= input.mouseDX * sens;
    this.pitch = THREE.MathUtils.clamp(this.pitch + input.mouseDY * sens, -0.6, 1.2);
    if (input.wheel) this.dist = THREE.MathUtils.clamp(this.dist + input.wheel * 0.6, 2.4, 9);
    // seguimiento automático suave: si el jugador camina y no toca la cámara, se coloca detrás
    if (this.mode === 'hombro' && this.followYaw !== null && performance.now() - input.lastLookTime > 1600) {
      let d = this.followYaw - this.yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
      this.yaw += d * Math.min(1, dt * 0.9);
    }

    if (this.mode === 'foto') {
      const sp = (input.down('ShiftLeft') ? 30 : 8) * dt;
      const fwd = new THREE.Vector3(Math.sin(this.yaw) * Math.cos(this.pitch), -Math.sin(this.pitch), Math.cos(this.yaw) * Math.cos(this.pitch));
      const right = new THREE.Vector3(-Math.cos(this.yaw), 0, Math.sin(this.yaw));
      const ax = input.axis();
      this.photoPos.addScaledVector(fwd, ax.f * sp).addScaledVector(right, ax.s * sp);
      if (input.down('KeyQ')) this.photoPos.y -= sp;
      if (input.down('KeyE')) this.photoPos.y += sp;
      this.photoPos.y = Math.max(this.photoPos.y, heightAt(this.photoPos.x, this.photoPos.z) + 0.4);
      if (this.photoPos.distanceTo(target) > 60) this.photoPos.sub(target).setLength(60).add(target);
      this.cam.position.copy(this.photoPos);
      this.cam.lookAt(this.photoPos.clone().add(fwd));
      return;
    }

    const canoe = this.mode === 'curiara';
    const dist = canoe ? 9 : this.dist;
    const shoulder = canoe ? 0 : 0.65;
    const height = canoe ? 2.6 : 1.65;
    const pivot = target.clone(); pivot.y += height;
    if (this.smoothed.lengthSq() === 0) this.smoothed.copy(pivot);
    this.smoothed.lerp(pivot, Math.min(1, dt * 12));
    const back = new THREE.Vector3(-Math.sin(this.yaw) * Math.cos(this.pitch), Math.sin(this.pitch), -Math.cos(this.yaw) * Math.cos(this.pitch));
    const right = new THREE.Vector3(-Math.cos(this.yaw), 0, Math.sin(this.yaw));
    const camPos = this.smoothed.clone().addScaledVector(back, dist).addScaledVector(right, shoulder);
    // colisión simple con el terreno (no atravesar laderas)
    for (let i = 1; i <= 6; i++) {
      const p = this.smoothed.clone().lerp(camPos, i / 6);
      const g = heightAt(p.x, p.z) + 0.45;
      if (p.y < g) { camPos.y += g - p.y; }
    }
    this.cam.position.copy(camPos);
    const look = this.smoothed.clone().addScaledVector(right, shoulder * 0.9);
    look.addScaledVector(back, -6);
    this.cam.lookAt(look);
  }
}
