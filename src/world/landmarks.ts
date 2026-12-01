import * as THREE from 'three';
import { heightAt } from './terrain';
import { buildWaterfall } from './waterfall';
import { toon } from '../player/toon';
import type { Quality } from '../game/quality';
import type { PlayerController } from '../player/controller';
import { tx } from '../i18n';
import { speak } from '../game/voices';

export interface Attraction {
  id: string;
  name: string;
  x: number;
  z: number;
  r: number;
  goal: { x: number; z: number };
  toast: string;
  challenge: string;
  reward: string;
  danger: 'rapids' | 'rocks' | 'fog' | 'slip' | 'upstream' | 'current' | 'mist' | 'none';
}

/** Atrações reais de Canaima, em escala de jogo (não em metros reais). */
export const ATTRACTIONS: Attraction[] = [
  { id: 'angel', name: 'Salto Ángel', x: 62, z: -200, r: 46, goal: { x: 62, z: -214 },
    toast: 'Salto Ángel · Kerepakupai Vená — queda livre de 979 m, no fim do rio Churún. / Caída libre de 979 m.',
    challenge: 'Se quiser: suba o Churún de curiara até a poza.',
    reward: 'Você chegou à poza do Salto Ángel.', danger: 'rapids' },
  { id: 'auyan', name: 'Auyantepui', x: 70, z: -300, r: 90, goal: { x: 90, z: -250 },
    toast: 'Auyantepui, o tepui de topo plano que emoldura o salto. / El tepuy de cima plana.',
    challenge: 'Se quiser: a parede do Auyantepui sobe por La Rampa.',
    reward: 'Você está na saia do Auyantepui.', danger: 'rocks' },
  { id: 'roraima', name: 'Monte Roraima', x: 280, z: 400, r: 55, goal: { x: 286, z: 396 },
    toast: 'Monte Roraima — cume na neblina, pedra preta, poças e cristais. / Cima entre niebla.',
    challenge: 'Se quiser: a poça do cume fica entre a neblina e as pedras pretas.',
    reward: 'Poça do Roraima. A neblina abre um pouco.', danger: 'fog' },
  { id: 'sabana', name: 'La Gran Sabana', x: 120, z: 400, r: 78, goal: { x: 200, z: 408 },
    toast: 'La Gran Sabana — campo aberto e tepuis espalhados. / Sabana abierta.',
    challenge: 'Se quiser: a trilha de terra segue até o Roraima.',
    reward: 'A trilha da savana segue firme.', danger: 'none' },
  { id: 'laguna', name: 'Laguna de Canaima', x: 0, z: 330, r: 96, goal: { x: 70, z: 305 },
    toast: 'Laguna de Canaima — água de tanino, areia rosa e as quedas Hacha, Golondrina, Wadaima e Ucaima. Atrás: Kusari, Nonoy e Kuravaina.',
    challenge: 'Se quiser: a curiara cruza a lagoa até o Salto El Sapo.',
    reward: 'Travessia da lagoa feita.', danger: 'current' },
  { id: 'sapo', name: 'Salto El Sapo', x: 78, z: 294, r: 20, goal: { x: 88, z: 284 },
    toast: 'Salto El Sapo — a cortina que se atravessa por trás. / La cortina que se cruza por detrás.',
    challenge: 'Se quiser: dá para passar atrás da cortina e subir ao mirante.',
    reward: 'Mirante do Sapo. A cortina ficou para trás.', danger: 'slip' },
  { id: 'kavak', name: 'Cueva Kavak', x: -78, z: 150, r: 22, goal: { x: -96, z: 156 },
    toast: 'Cueva Kavak — canyon estreito. Nade contra a corrente até a queda. / Nada contra la corriente.',
    challenge: 'Se quiser: nade o canyon contra a corrente até a queda.',
    reward: 'Fundo do Kavak. A queda fecha o canyon.', danger: 'upstream' },
  { id: 'aponguao', name: 'Salto Aponguao', x: 250, z: 96, r: 30, goal: { x: 250, z: 108 },
    toast: 'Salto Aponguao — queda de cerca de 100 m na savana. / Caída de unos 100 m.',
    challenge: 'Se quiser: a base do salto fica debaixo da queda.',
    reward: 'Base do Aponguao.', danger: 'rocks' },
  { id: 'jaspe', name: 'Quebrada de Jaspe', x: 22, z: 165, r: 26, goal: { x: 34, z: 188 },
    toast: 'Quebrada de Jaspe — leito de jaspe vermelho. / Lecho de jaspe rojo.',
    challenge: 'Se quiser: o leito de jaspe dá para atravessar a pé.',
    reward: 'Você cruzou o jaspe.', danger: 'current' },
  { id: 'kama', name: 'Salto Kama-Merú', x: -220, z: 74, r: 28, goal: { x: -208, z: 90 },
    toast: 'Salto Kama-Merú — véu largo na borda da savana. / Velo ancho en la sabana.',
    challenge: 'Se quiser: o véu se alcança pela trilha da savana.',
    reward: 'Véu do Kama-Merú à sua frente.', danger: 'mist' },
];

export function attractionHere(x: number, z: number): Attraction | null {
  let best: Attraction | null = null;
  for (const a of ATTRACTIONS) {
    if (Math.hypot(a.x - x, a.z - z) > a.r) continue;
    if (!best || a.r < best.r) best = a;
  }
  return best;
}

function sign(label: string, x: number, z: number) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 128;
  const g = c.getContext('2d')!;
  g.fillStyle = 'rgba(18,10,8,0.88)';
  g.fillRect(0, 0, 512, 128);
  g.strokeStyle = '#f3d79a';
  g.lineWidth = 6;
  g.strokeRect(8, 8, 496, 112);
  g.fillStyle = '#f6e6c4';
  g.font = '600 40px Montserrat, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(label, 256, 64, 480);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
  sp.position.set(x, heightAt(x, z) + 3.4, z);
  sp.scale.set(7.2, 1.8, 1);
  sp.name = 'placa-' + label;
  return sp;
}

function drySign(label: string, x: number, z: number) {
  let sx = x, sz = z;
  const dry = (px: number, pz: number) => {
    const h = heightAt(px, pz);
    return h > 0.7 && h < 14;
  };
  if (!dry(x, z)) {
    for (let r = 2; r <= 36 && !dry(sx, sz); r += 2) {
      for (let a = 0; a < 12; a++) {
        const ang = (a / 12) * Math.PI * 2;
        const nx = x + Math.sin(ang) * r;
        const nz = z + Math.cos(ang) * r;
        if (dry(nx, nz)) { sx = nx; sz = nz; break; }
      }
    }
  }
  return sign(label, sx, sz);
}

export function buildAttractions(quality: Quality) {
  const group = new THREE.Group();
  group.name = 'atracoes';
  const updates: ((t: number) => void)[] = [];
  const blockers: { x: number; z: number; r: number }[] = [];
  const mist = quality === 'alta' ? 70 : 22;
  const tiny = quality === 'alta' ? 28 : 0;
  const addFall = (x: number, z: number, top: number, particles: number) => {
    const f = buildWaterfall(x, z, top, 0, particles);
    group.add(f.group);
    updates.push(f.update);
  };

  for (const a of ATTRACTIONS) group.add(drySign(a.name, a.goal.x, a.goal.z));

  // Muralha da laguna: Hacha, Golondrina, Wadaima, Ucaima
  const wall: [string, number, number][] = [
    ['Hacha', -38, 252], ['Golondrina', -6, 246], ['Wadaima', 24, 248], ['Ucaima', 52, 256],
  ];
  for (const [name, x, z] of wall) {
    addFall(x, z, 12, tiny);
    group.add(drySign(name, x, z + 10));
  }
  addFall(78, 300, 18, mist); // Sapo — cortina, com um vão atrás
  const rock = toon(0x6a5348);
  for (const px of [70, 86]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(2.4, 7.5, 2.4), rock);
    pillar.position.set(px, 3.8, 286);
    group.add(pillar);
    blockers.push({ x: px, z: 286, r: 1.3 });
  }
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(18, 1.3, 2.4), rock);
  lintel.position.set(78, 7.6, 286);
  group.add(lintel);

  addFall(250, 96, 48, mist); // Aponguao ~100 m em escala de jogo
  addFall(-220, 74, 26, mist); // Kama-Merú
  addFall(-98, 156, 11, tiny); // fundo do Kavak
  for (const side of [-1, 1]) {
    const w = new THREE.Mesh(new THREE.BoxGeometry(36, 7, 1.2), toon(0x5a463c));
    w.position.set(-78, 3.5, 150 + side * 5.5);
    group.add(w);
    for (let i = 0; i < 5; i++) blockers.push({ x: -94 + i * 8, z: 150 + side * 5.5, r: 1.5 });
  }

  const top = heightAt(286, 396);
  const pool = new THREE.Mesh(new THREE.CircleGeometry(3.6, 18), new THREE.MeshBasicMaterial({ color: 0x6e4a55, transparent: true, opacity: 0.9 }));
  pool.rotation.x = -Math.PI / 2;
  pool.position.set(286, top + 0.15, 396);
  group.add(pool);
  const nRocks = quality === 'alta' ? 7 : 4;
  for (let i = 0; i < nRocks; i++) {
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(1.1 + (i % 2) * 0.4, 0), toon(0x241f1c));
    rock.position.set(274 + i * 2.4, top + 0.8, 392 + ((i % 3) - 1) * 3.5);
    group.add(rock);
  }
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.55), new THREE.MeshBasicMaterial({ color: 0xd8f4ff }));
  gem.position.set(286, top + 1.1, 396);
  group.add(gem);

  // placas dos tepuis que fecham a laguna
  group.add(drySign('Kusarí', -300, 180));
  group.add(drySign('Nonoy', 300, 140));
  group.add(drySign('Kuravaina', 190, 220));

  return {
    group,
    blockers,
    update(t: number) { for (const u of updates) u(t); },
  };
}

const hitCd = new Map<string, number>();

export function tickAttractions(
  player: PlayerController,
  inCanoe: boolean,
  dt: number,
  seen: string[],
  toast: (html: string) => void,
  hints: boolean,
) {
  const here = attractionHere(player.pos.x, player.pos.z);
  for (const [k, v] of hitCd) hitCd.set(k, v - dt);
  if (!here) return;
  const seenId = 'lm:' + here.id;
  if (!seen.includes(seenId)) {
    seen.push(seenId);
    const spoken = tx(`lm.${here.id}.toast`, here.toast);
    const extra = hints ? `<br><span style="opacity:.8">${tx(`lm.${here.id}.challenge`, here.challenge)}</span>` : '';
    toast(`<b>${here.name}</b><br>${spoken}${extra}`);
    void speak(`lm.${here.id}`, spoken);
  }
  const near = Math.hypot(here.goal.x - player.pos.x, here.goal.z - player.pos.z) < 16
    || (here.id === 'laguna' && inCanoe && Math.hypot(player.pos.x - 70, player.pos.z - 305) < 24)
    || (here.id === 'angel' && inCanoe && player.pos.z < -190);
  const doneId = 'lmok:' + here.id;
  if (near && !seen.includes(doneId)) {
    seen.push(doneId);
    player.stamina = Math.min(1000, player.stamina + 25);
    toast(tx(`lm.${here.id}.reward`, here.reward));
  }
  if (!near) return;
  const d = here.danger;
  if (d === 'rapids' && (inCanoe || player.swimming || player.wading)) {
    player.push.z -= 2.2;
    player.stamina = Math.max(0, player.stamina - dt * 3);
  } else if (d === 'current' && (player.swimming || player.wading || inCanoe)) {
    player.push.x += 1.1;
    player.push.z -= 1.4;
  } else if (d === 'upstream' && (player.swimming || player.wading)) {
    player.push.x += 2.4;
    player.stamina = Math.max(0, player.stamina - dt * 6);
  } else if (d === 'slip') {
    player.fogMul = Math.min(player.fogMul, 0.7);
    player.push.x += Math.sin(player.pos.z * 0.7) * 1.2;
  } else if (d === 'fog' && player.pos.y > 55) {
    player.fogMul = Math.min(player.fogMul, 0.62);
    player.stamina = Math.max(0, player.stamina - dt * 3);
  } else if (d === 'mist') {
    player.fogMul = Math.min(player.fogMul, 0.85);
  } else if (d === 'rocks' && (hitCd.get(here.id) ?? 0) <= 0 && !player.iFrame && Math.random() < 0.35) {
    hitCd.set(here.id, 4.5);
    player.stamina = Math.max(0, player.stamina - (player.defending ? 3 : 8));
  }
}
