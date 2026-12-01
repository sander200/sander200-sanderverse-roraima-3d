import * as THREE from 'three';
import { CameraRig } from '../player/camera';
import { RAMP } from './terrain';

export interface SaltoAngelPOIZone {
  id: string;
  title: string;
  center: { x: number; z: number };
  radius: number;
  duration: number;
  /** Optional condition (e.g., whether inside curiara or on foot) */
  allowInCanoe?: boolean;
  /** Build spline camera path and look-at targets dynamically from current camera position */
  buildTrack: (fromCam: THREE.Vector3) => { points: THREE.Vector3[]; looks: THREE.Vector3[] };
}

/**
 * Crea zonas de disparo automático que enfocan puntos de interés específicos del Salto Ángel
 * (Kerepakupai Vená) cuando el jugador entra en ellas durante la exploración.
 */
export function createSaltoAngelZones(fx: number, wallZ: number, fallTop: number): SaltoAngelPOIZone[] {
  const rampFoot = RAMP[0];
  return [
    {
      id: 'cine_salto_canon',
      title: 'Cañón del Diablo — Primera vista de Kerepakupai Vená',
      center: { x: 36, z: -88 },
      radius: 30,
      duration: 6.5,
      allowInCanoe: true,
      buildTrack: (fromCam) => ({
        points: [
          fromCam.clone(),
          new THREE.Vector3(fx - 18, 28, wallZ + 170),
          new THREE.Vector3(fx + 14, 52, wallZ + 135),
        ],
        looks: [
          new THREE.Vector3(fx, fallTop * 0.45, wallZ),
          new THREE.Vector3(fx, fallTop * 0.72, wallZ),
          new THREE.Vector3(fx, fallTop * 0.55, wallZ),
        ],
      }),
    },
    {
      id: 'cine_salto_poza',
      title: 'Poza del Salto Ángel — Caída libre de 979 m',
      center: { x: fx, z: -198 },
      radius: 28,
      duration: 6.0,
      allowInCanoe: true,
      buildTrack: (fromCam) => ({
        points: [
          fromCam.clone(),
          new THREE.Vector3(fx - 26, 16, wallZ + 58),
          new THREE.Vector3(fx + 22, 46, wallZ + 66),
        ],
        looks: [
          new THREE.Vector3(fx, 12, wallZ + 4),
          new THREE.Vector3(fx, fallTop * 0.55, wallZ),
          new THREE.Vector3(fx, fallTop * 0.92, wallZ - 4),
        ],
      }),
    },
    {
      id: 'cine_salto_mirador',
      title: 'Mirador Laime — Velo de agua y arenisca',
      center: { x: 98, z: -158 },
      radius: 17,
      duration: 6.0,
      allowInCanoe: false,
      buildTrack: (fromCam) => ({
        points: [
          fromCam.clone(),
          new THREE.Vector3(fx + 46, 56, wallZ + 110),
          new THREE.Vector3(fx + 20, 74, wallZ + 85),
        ],
        looks: [
          new THREE.Vector3(fx, fallTop * 0.48, wallZ),
          new THREE.Vector3(fx, fallTop * 0.68, wallZ),
          new THREE.Vector3(fx - 8, fallTop * 0.85, wallZ - 8),
        ],
      }),
    },
    {
      id: 'cine_salto_rampa',
      title: 'Pared del Auyantepuy — Acceso a La Rampa',
      center: { x: rampFoot.x, z: rampFoot.z },
      radius: 15,
      duration: 5.5,
      allowInCanoe: false,
      buildTrack: (fromCam) => ({
        points: [
          fromCam.clone(),
          new THREE.Vector3(rampFoot.x + 18, 42, rampFoot.z + 32),
          new THREE.Vector3(fx + 56, 86, wallZ + 72),
        ],
        looks: [
          new THREE.Vector3(rampFoot.x, 78, rampFoot.z - 25),
          new THREE.Vector3(fx + 18, fallTop * 0.65, wallZ),
          new THREE.Vector3(fx, fallTop * 0.88, wallZ - 10),
        ],
      }),
    },
  ];
}

export interface CinematicTriggerContext {
  zones: SaltoAngelPOIZone[];
  seen: string[];
  playerPos: THREE.Vector3;
  inCanoe: boolean;
  camera: THREE.PerspectiveCamera;
  rig: CameraRig;
  onStart: (zone: SaltoAngelPOIZone) => void;
  onEnd: (zone: SaltoAngelPOIZone) => void;
}

/**
 * Evalúa si el jugador entró en una zona de interés del Salto Ángel no visitada aún
 * y dispara automáticamente la secuencia cinemática enfocando el punto de interés.
 */
export function checkSaltoAngelCinematic(ctx: CinematicTriggerContext): SaltoAngelPOIZone | null {
  for (const zone of ctx.zones) {
    if (ctx.seen.includes(zone.id)) continue;
    if (ctx.inCanoe && !zone.allowInCanoe) continue;
    const dist = Math.hypot(ctx.playerPos.x - zone.center.x, ctx.playerPos.z - zone.center.z);
    if (dist <= zone.radius) {
      ctx.seen.push(zone.id);
      const { points, looks } = zone.buildTrack(ctx.camera.position);
      ctx.onStart(zone);
      ctx.rig.playRail(points, looks, zone.duration, () => ctx.onEnd(zone));
      return zone;
    }
  }
  return null;
}
