import * as THREE from 'three';
import { heightAt } from '../world/terrain';
import { toon } from '../player/toon';
import type { Quality } from './quality';
import type { PlayerController } from '../player/controller';
import type { HazardDirector } from './hazards';
import type { DynamicWeather } from '../world/weather';

const HINT_KEY = 'sanderverse:dicas';

export function hintsOn(): boolean {
  const q = new URLSearchParams(location.search).get('dicas');
  if (q === 'no' || q === '0') return false;
  if (q === 'si' || q === '1') return true;
  try { return localStorage.getItem(HINT_KEY) !== 'no'; } catch { return true; }
}

export function setHints(on: boolean) {
  try { localStorage.setItem(HINT_KEY, on ? 'si' : 'no'); } catch { /* */ }
}

export function hintOnce(seen: string[], key: string, text: string, toast: (html: string, ms?: number) => void) {
  if (!hintsOn()) return;
  const id = 'hint:' + key;
  if (seen.includes(id)) return;
  seen.push(id);
  toast(text, 6500);
}

export interface Pouch { crystal: number; fruit: number; flower: number; feather: number; fish: number; }

type Kind = 'crystal' | 'fruit' | 'flower' | 'feather';

interface Loose {
  mesh: THREE.Object3D;
  vel: THREE.Vector3;
  held: boolean;
  stick: boolean;
  grounded: boolean;
}

interface Wanderer {
  mesh: THREE.Object3D;
  x: number;
  z: number;
  yaw: number;
  phase: number;
  speed: number;
}

/**
 * Verbos de parque aberto: pegar e jogar, coletar, pescar, fogueira,
 * sentar, bichos e eventos que acontecem enquanto se anda.
 */
export function buildFreeRoam(quality: Quality) {
  const group = new THREE.Group();
  group.name = 'livre';
  const rich = quality === 'alta';
  const pouch: Pouch = { crystal: 0, fruit: 0, flower: 0, feather: 0, fish: 0 };
  const looses: Loose[] = [];
  const pickups: { mesh: THREE.Object3D; kind: Kind; taken: boolean }[] = [];
  const critters: Wanderer[] = [];
  const butterflies: { mesh: THREE.Mesh; origin: THREE.Vector3; phase: number }[] = [];
  let fishing = 0;
  let fishCast = false;
  let eventIn = 36 + Math.random() * 24;
  let fetchPhase: 'none' | 'chase' | 'back' = 'none';
  let helped = false;
  let diveFrom = 0;
  let wasWet = false;
  const promptBox = { text: null as string | null };

  const dryNear = (x: number, z: number) => {
    const ok = (px: number, pz: number) => {
      const h = heightAt(px, pz);
      return h > 0.7 && h < 8 ? h : 0;
    };
    const here = ok(x, z);
    if (here) return { x, z, y: here };
    for (let r = 1.5; r <= 30; r += 1.5) {
      for (let a = 0; a < 10; a++) {
        const ang = (a / 10) * Math.PI * 2 + r;
        const nx = x + Math.sin(ang) * r;
        const nz = z + Math.cos(ang) * r;
        const h = ok(nx, nz);
        if (h) return { x: nx, z: nz, y: h };
      }
    }
    return { x, z, y: heightAt(x, z) };
  };
  const stoneMat = toon(0x8d8680);
  const stickMat = toon(0xc48a45);
  const places: [number, number, boolean][] = [
    [-24, 448, true], [-36, 452, false], [-18, 456, false], [-48, 440, false], [150, 390, false], [40, 200, false],
  ];
  for (const [x, z, stick] of places) {
    const mesh = stick
      ? new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.85, 5), stickMat)
      : new THREE.Mesh(new THREE.DodecahedronGeometry(0.22, 0), stoneMat);
    mesh.castShadow = true;
    const spot = dryNear(x, z);
    mesh.position.set(spot.x, spot.y + (stick ? 0.42 : 0.22), spot.z);
    if (stick) mesh.rotation.z = 0.4;
    group.add(mesh);
    looses.push({ mesh, vel: new THREE.Vector3(), held: false, stick, grounded: true });
  }

  const kinds: { kind: Kind; color: number; spots: [number, number][] }[] = [
    { kind: 'crystal', color: 0xbff6ff, spots: [[270, 388], [96, -148], [-40, 210], [210, 250]] },
    { kind: 'fruit', color: 0xe07a32, spots: [[-8, 408], [30, 390], [-100, 300], [140, 360]] },
    { kind: 'flower', color: 0xe07aa8, spots: [[-20, 400], [60, 340], [180, 390], [-160, 160]] },
    { kind: 'feather', color: 0xf4f0e6, spots: [[12, 420], [-70, 360], [100, 200], [240, 120]] },
  ];
  for (const k of kinds) {
    for (const [x, z] of k.spots) {
      const mesh = new THREE.Mesh(
        k.kind === 'flower' ? new THREE.SphereGeometry(0.16, 8, 6) : new THREE.OctahedronGeometry(k.kind === 'feather' ? 0.16 : 0.2),
        new THREE.MeshBasicMaterial({ color: k.color }),
      );
      const spot = dryNear(x, z);
      mesh.position.set(spot.x, spot.y + 0.55, spot.z);
      group.add(mesh);
      pickups.push({ mesh, kind: k.kind, taken: false });
    }
  }

  const fire = new THREE.Group();
  const logs = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 1.1, 6), toon(0x5a3828));
  logs.rotation.z = Math.PI / 2;
  const logs2 = logs.clone();
  logs2.rotation.y = 1.2;
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.7, 6), new THREE.MeshBasicMaterial({ color: 0xffb15a, transparent: true, opacity: 0.9 }));
  flame.position.y = 0.45;
  flame.name = 'chama';
  fire.add(logs, logs2, flame);
  const fireSpot = dryNear(-30, 450);
  const firePos = new THREE.Vector3(fireSpot.x, fireSpot.y, fireSpot.z);
  fire.position.copy(firePos);
  group.add(fire);
  let fireLight: THREE.PointLight | null = null;
  if (rich) {
    fireLight = new THREE.PointLight(0xff9944, 1.4, 8, 2);
    fireLight.position.y = 0.8;
    fire.add(fireLight);
  }

  const trees: THREE.Vector3[] = [];
  for (const [x, z] of [[-18, 458], [-46, 446], [130, 400], [-180, 160]] as [number, number][]) {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.38, 4.2, 6), toon(0x6a4632));
    const crown = new THREE.Mesh(new THREE.SphereGeometry(1.5, 8, 6), toon(0x2f7a32));
    crown.position.y = 2.6;
    const g = new THREE.Group();
    g.add(trunk, crown);
    const spot = dryNear(x, z);
    g.position.set(spot.x, spot.y + 2.1, spot.z);
    group.add(g);
    trees.push(new THREE.Vector3(spot.x, spot.y, spot.z));
  }

  const nCapy = rich ? 3 : 2;
  const capyHomes: [number, number][] = [[-22, 446], [150, 400], [-120, 200]];
  for (let i = 0; i < nCapy; i++) {
    const [x, z] = capyHomes[i];
    const spot = dryNear(x, z);
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.7, 4, 8), toon(0x8d6a45));
    body.rotation.z = Math.PI / 2;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), toon(0x9a7650));
    head.position.set(0.55, 0.12, 0);
    const g = new THREE.Group();
    g.add(body, head);
    g.position.set(spot.x, spot.y + 0.38, spot.z);
    group.add(g);
    critters.push({ mesh: g, x: spot.x, z: spot.z, yaw: Math.random() * 6, phase: Math.random() * 6, speed: 0.35 + Math.random() * 0.25 });
  }

  const nButter = rich ? 10 : 5;
  for (let i = 0; i < nButter; i++) {
    const home = dryNear(-40 + (i % 5) * 8, 454 + Math.floor(i / 5) * 6);
    const x = home.x;
    const z = home.z;
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(0.28, 0.18),
      new THREE.MeshBasicMaterial({ color: i % 2 ? 0xf2d26b : 0x7ec8e3, side: THREE.DoubleSide, transparent: true, opacity: 0.9 }),
    );
    mesh.position.set(x, home.y + 1.3, z);
    group.add(mesh);
    butterflies.push({ mesh, origin: mesh.position.clone(), phase: Math.random() * 6 });
  }

  const traveler = new THREE.Group();
  const coat = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.7, 4, 8), toon(0x3d6e8a));
  coat.position.y = 0.95;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), toon(0xd7a07a));
  head.position.y = 1.55;
  traveler.add(coat, head);
  traveler.visible = false;
  group.add(traveler);
  let travelerLeft = 0;

  const bobber = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), new THREE.MeshBasicMaterial({ color: 0xf2e2b0 }));
  bobber.visible = false;
  group.add(bobber);

  const labels: Record<Kind, string> = { crystal: 'Cristal', fruit: 'Fruta', flower: 'Flor', feather: 'Pena' };

  function holding() { return looses.some(l => l.held); }

  function handPos(player: PlayerController, target: THREE.Vector3) {
    target.set(
      player.pos.x + Math.sin(player.yaw) * 0.55,
      player.pos.y + 1.05,
      player.pos.z + Math.cos(player.yaw) * 0.55,
    );
  }

  function nearestLoose(player: PlayerController) {
    let best: Loose | null = null;
    let bd = 1.7;
    for (const l of looses) {
      if (l.held) continue;
      const d = Math.hypot(l.mesh.position.x - player.pos.x, l.mesh.position.z - player.pos.z);
      if (d < bd && Math.abs(l.mesh.position.y - player.pos.y) < 2.2) { best = l; bd = d; }
    }
    return best;
  }

  function tryUse(player: PlayerController, toast: (html: string, ms?: number) => void, heal: () => void): boolean {
    if (holding()) {
      const item = looses.find(l => l.held)!;
      item.held = false;
      item.grounded = true;
      item.vel.set(0, 0, 0);
      item.mesh.position.set(player.pos.x + Math.sin(player.yaw) * 0.7, player.pos.y + 0.3, player.pos.z + Math.cos(player.yaw) * 0.7);
      return true;
    }
    const loose = nearestLoose(player);
    if (loose) {
      loose.held = true;
      loose.grounded = false;
      loose.vel.set(0, 0, 0);
      return true;
    }
    if (traveler.visible && Math.hypot(traveler.position.x - player.pos.x, traveler.position.z - player.pos.z) < 2.4) {
      toast('<b>Viajante</b> — Me perdi na savana. Obrigado por parar. / Me perdí en la sabana.', 4800);
      player.stamina = Math.min(1000, player.stamina + 20);
      helped = true;
      traveler.visible = false;
      travelerLeft = 0;
      return true;
    }
    if (Math.hypot(firePos.x - player.pos.x, firePos.z - player.pos.z) < 2.6 && !player.swimming) {
      heal();
      toast('A fogueira aquece. Vida e fôlego voltam.', 3200);
      return true;
    }
    if ((player.wading || player.swimming) && !player.sitting) {
      fishing = 2.1;
      fishCast = true;
      return true;
    }
    player.sitting = !player.sitting;
    return true;
  }

  function throwHeld(player: PlayerController, hazards: HazardDirector) {
    const item = looses.find(l => l.held);
    if (!item) return false;
    item.held = false;
    item.grounded = false;
    item.vel.set(Math.sin(player.yaw) * 9, 5.5, Math.cos(player.yaw) * 9);
    if (item.stick) {
      fetchPhase = 'chase';
      hazards.summon();
      hazards.fetchAt = item.mesh.position;
    }
    return true;
  }

  function pose(kind: 'hold' | 'fish' | 'traveler' | 'sit', player: PlayerController) {
    if (kind !== 'fish') { fishing = 0; fishCast = false; bobber.visible = false; }
    if (kind === 'hold') {
      const item = looses.find(l => l.stick) ?? looses[0];
      item.held = true;
      handPos(player, item.mesh.position);
    } else if (kind === 'fish') {
      for (const l of looses) l.held = false;
      fishing = 30;
      fishCast = true;
    } else if (kind === 'traveler') {
      traveler.visible = true;
      travelerLeft = 30;
      traveler.position.set(player.pos.x + 2.2, heightAt(player.pos.x + 2.2, player.pos.z), player.pos.z);
    } else if (kind === 'sit') player.sitting = true;
  }

  function trigger(
    kind: 'storm' | 'rock' | 'flood' | 'jaguar' | 'traveler',
    player: PlayerController,
    hazards: HazardDirector,
    weather: DynamicWeather,
    toast: (html: string, ms?: number) => void,
  ) {
    if (kind === 'storm') {
      weather.setImmediate('lluvia');
      toast('O céu fecha. Uma chuva atravessa a savana.', 3200);
    } else if (kind === 'rock') {
      const x = player.pos.x + Math.sin(player.yaw) * 4;
      const z = player.pos.z + Math.cos(player.yaw) * 4;
      hazards.dropRock(x, z);
      toast('Pedras se soltam na encosta.', 2800);
    } else if (kind === 'flood') {
      hazards.startFlood(16);
      toast('O rio sobe e a correnteza fica mais forte.', 3200);
    } else if (kind === 'jaguar') {
      hazards.sightJaguar(player.pos.x, player.pos.z);
      toast('Uma onça cruza a savana ao longe.', 3200);
    } else {
      traveler.visible = true;
      travelerLeft = 50;
      const ang = Math.random() * Math.PI * 2;
      const tx = player.pos.x + Math.cos(ang) * 14;
      const tz = player.pos.z + Math.sin(ang) * 14;
      traveler.position.set(tx, heightAt(tx, tz), tz);
      toast('Alguém caminha perdido na grama.', 3200);
    }
  }

  function update(dt: number, t: number, ctx: {
    player: PlayerController;
    inCanoe: boolean;
    playing: boolean;
    hazards: HazardDirector;
    weather: DynamicWeather;
    toast: (html: string, ms?: number) => void;
    splash: (x: number, y: number, z: number) => void;
    onPickup?: (kind: Kind) => void;
  }) {
    const { player } = ctx;
    promptBox.text = null;
    for (const l of looses) {
      if (l.held) {
        handPos(player, l.mesh.position);
        l.mesh.rotation.z = l.stick ? 0.9 : t * 2;
        continue;
      }
      if (!l.grounded) {
        l.vel.y -= 16 * dt;
        l.mesh.position.addScaledVector(l.vel, dt);
        const g = heightAt(l.mesh.position.x, l.mesh.position.z) + (l.stick ? 0.2 : 0.18);
        if (l.mesh.position.y <= g) {
          l.mesh.position.y = g;
          l.vel.set(0, 0, 0);
          l.grounded = true;
        }
      }
    }
    if (holding() && !ctx.inCanoe) promptBox.text = 'F joga · E solta';

    for (const p of pickups) {
      if (p.taken) continue;
      p.mesh.position.y = heightAt(p.mesh.position.x, p.mesh.position.z) + 0.55 + Math.sin(t * 2 + p.mesh.position.x) * 0.08;
      p.mesh.rotation.y = t;
      if (!ctx.playing || ctx.inCanoe) continue;
      if (Math.hypot(p.mesh.position.x - player.pos.x, p.mesh.position.z - player.pos.z) < 1.35) {
        p.taken = true;
        p.mesh.visible = false;
        pouch[p.kind]++;
        ctx.toast(labels[p.kind], 1600);
        ctx.onPickup?.(p.kind);
      }
    }

    const flame = fire.getObjectByName('chama') as THREE.Mesh;
    flame.scale.setScalar(0.85 + Math.sin(t * 9) * 0.12);
    if (fireLight) fireLight.intensity = 1.2 + Math.sin(t * 11) * 0.35;
    if (!holding() && !ctx.inCanoe && Math.hypot(firePos.x - player.pos.x, firePos.z - player.pos.z) < 2.6) {
      promptBox.text = 'E descansar na fogueira';
      player.stamina = Math.min(1000, player.stamina + dt * 8);
    }

    for (const c of critters) {
      c.phase += dt;
      if (c.phase > 4) { c.phase = 0; c.yaw += (Math.random() - 0.5) * 1.4; }
      const nx = c.x + Math.sin(c.yaw) * c.speed * dt;
      const nz = c.z + Math.cos(c.yaw) * c.speed * dt;
      const h = heightAt(nx, nz);
      if (h > 0.3 && h < 4) { c.x = nx; c.z = nz; }
      else c.yaw += 1.2;
      c.mesh.position.set(c.x, h + 0.38, c.z);
      c.mesh.rotation.y = c.yaw;
    }
    for (const b of butterflies) {
      b.phase += dt;
      b.mesh.position.set(
        b.origin.x + Math.sin(b.phase * 1.3) * 1.4,
        b.origin.y + Math.sin(b.phase * 3) * 0.35,
        b.origin.z + Math.cos(b.phase * 1.1) * 1.4,
      );
      b.mesh.rotation.y = b.phase;
    }

    if (ctx.playing && !ctx.inCanoe) {
      for (const tree of trees) {
        if (Math.hypot(tree.x - player.pos.x, tree.z - player.pos.z) > 1.55) continue;
        player.canClimb = true;
        if (player.justJumped || player.forceClimb) {
          player.pos.y = Math.max(player.pos.y, tree.y + 3.1);
          if (player.vel.y < 0) player.vel.y = 0;
          player.perch = 0.28;
        }
      }
    }

    const wet = player.swimming || player.wading;
    if (!wet && !player.onGround) diveFrom = Math.max(diveFrom, player.pos.y);
    if (wet && !wasWet && diveFrom - player.pos.y > 6) {
      ctx.splash(player.pos.x, player.pos.y, player.pos.z);
      player.stamina = Math.min(1000, player.stamina + 12);
      ctx.toast('O salto acaba na poça.', 2200);
      diveFrom = player.pos.y;
    }
    if (wet || player.onGround) {
      if (player.onGround && !wet) diveFrom = player.pos.y;
    }
    wasWet = wet;

    if (fishing > 0) {
      fishing -= dt;
      bobber.visible = true;
      bobber.position.set(
        player.pos.x + Math.sin(player.yaw) * 1.6,
        player.pos.y + 0.15 + Math.sin(t * 5) * 0.05,
        player.pos.z + Math.cos(player.yaw) * 1.6,
      );
      promptBox.text = 'Pescando…';
      if (!wet) { fishing = 0; bobber.visible = false; }
      else if (fishing <= 0 && fishCast) {
        fishCast = false;
        bobber.visible = false;
        pouch.fish++;
        player.stamina = Math.min(1000, player.stamina + 8);
        ctx.toast('Um peixe. A fogueira faz o resto.', 2400);
      }
    } else bobber.visible = false;

    if (travelerLeft > 0) {
      travelerLeft -= dt;
      traveler.visible = true;
      const dx = player.pos.x - traveler.position.x;
      const dz = player.pos.z - traveler.position.z;
      const d = Math.hypot(dx, dz) || 1;
      if (d > 3) {
        traveler.position.x += (dx / d) * 1.3 * dt;
        traveler.position.z += (dz / d) * 1.3 * dt;
        traveler.rotation.y = Math.atan2(dx, dz);
      }
      traveler.position.y = heightAt(traveler.position.x, traveler.position.z);
      if (!holding() && d < 2.4) promptBox.text = 'E falar com o viajante';
      if (travelerLeft <= 0) traveler.visible = false;
    }

    const kai = ctx.hazards.kaiAnchor.position;
    const stick = looses.find(l => l.stick);
    if (fetchPhase === 'chase' && stick) {
      ctx.hazards.fetchAt = stick.mesh.position;
      if (!stick.held && stick.grounded && Math.hypot(kai.x - stick.mesh.position.x, kai.z - stick.mesh.position.z) < 1.25) {
        fetchPhase = 'back';
      }
    } else if (fetchPhase === 'back' && stick) {
      stick.mesh.position.lerp(new THREE.Vector3(kai.x, kai.y + 0.35, kai.z), 0.4);
      ctx.hazards.fetchAt = player.pos;
      if (Math.hypot(kai.x - player.pos.x, kai.z - player.pos.z) < 1.8) {
        fetchPhase = 'none';
        ctx.hazards.fetchAt = null;
        stick.held = true;
        ctx.toast('Kai devolve o graveto.', 2200);
      }
    }

    if (!ctx.playing || ctx.inCanoe) return;
    eventIn -= dt;
    if (eventIn > 0) return;
    eventIn = 48 + Math.random() * 55;
    const roll = Math.random();
    const kind = roll < 0.22 ? 'storm' : roll < 0.42 ? 'rock' : roll < 0.6 ? 'flood' : roll < 0.8 ? 'jaguar' : 'traveler';
    trigger(kind, player, ctx.hazards, ctx.weather, ctx.toast);
  }

  return {
    group,
    pouch,
    firePos,
    get prompt() { return promptBox.text; },
    get holding() { return holding(); },
    tryUse,
    throwHeld,
    takeHelp() { const v = helped; helped = false; return v; },
    pose,
    trigger,
    update,
  };
}

export type FreeRoam = ReturnType<typeof buildFreeRoam>;
