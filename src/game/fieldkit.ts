import * as THREE from 'three';
import { heightAt } from '../world/terrain';
import { PLACES } from '../world/layout';
import { tx } from '../i18n';
import type { Input } from './input';
import type { PlayerController } from '../player/controller';
import type { SaveData } from './state';

export type WeaponId = 'nunchaku' | 'sling' | 'pepper';

export interface HitHost {
  applyExternalHit(x: number, z: number, radius: number, dmg: number, knock: number, stun: number): number;
  hp: number;
  maxHp: number;
}

interface Pursuer {
  mesh: THREE.Group;
  x: number;
  z: number;
  yaw: number;
  hp: number;
  kind: 'man' | 'truck';
  state: 'patrol' | 'chase' | 'search' | 'stun' | 'down';
  timer: number;
  lastX: number;
  lastZ: number;
  homeX: number;
  homeZ: number;
  hits: number;
}

interface Pickup {
  mesh: THREE.Group;
  x: number;
  z: number;
  kind: 'pepper' | 'stone';
  alive: boolean;
}

interface Shot {
  mesh: THREE.Mesh;
  x: number;
  z: number;
  vx: number;
  vz: number;
  life: number;
}

const PLACE_ORDER = ['camp', 'village', 'laguna', 'kavak', 'aponguao', 'kama', 'tek', 'paraitepuy', 'kukenan', 'roraima', 'auyan'] as const;

export class FieldKit {
  weapon: WeaponId = 'nunchaku';
  peppers = 3;
  stones = 12;
  combo = 0;
  comboT = 0;
  swing = 0;
  aimYaw = 0;
  respawn = 0;
  fade = 0;
  checkpoint = 'camp';
  discovered = new Set<string>(['camp', 'laguna']);
  waypoint: { id: string; x: number; z: number } | null = null;
  mapOpen = false;
  mapZoom = 1;
  mapCx = 80;
  mapCz = 80;
  private root = new THREE.Group();
  private prop = new THREE.Group();
  private pursuers: Pursuer[] = [];
  private pickups: Pickup[] = [];
  private shots: Shot[] = [];
  private bar: HTMLElement;
  private compass: HTMLElement;
  private distEl: HTMLElement;
  private arrow: HTMLElement;
  private counts: HTMLElement;
  private reticle: HTMLElement;
  private atlas: HTMLElement;
  private canvas: HTMLCanvasElement;
  private card: HTMLElement;
  private fadeEl: HTMLElement;
  private drag: { x: number; y: number; cx: number; cz: number } | null = null;
  private objective: { x: number; z: number; name: string } | null = null;
  private demo: string;

  constructor(scene: THREE.Scene, private host: HitHost, private onToast: (html: string) => void, demo = '') {
    this.demo = demo;
    scene.add(this.root);
    this.prop.name = 'held-weapon';
    scene.add(this.prop);
    this.buildProp('nunchaku');
    this.spawnWorld();
    this.bar = document.createElement('div');
    this.bar.id = 'kit-bar';
    this.bar.innerHTML = `
      <button type="button" data-w="nunchaku" class="on">${tx('ui.kit.nunchaku', 'Nunchaku')}</button>
      <button type="button" data-w="sling">${tx('ui.kit.sling', 'Estilingue')}</button>
      <button type="button" data-w="pepper">${tx('ui.kit.pepper', 'Pimenta')}</button>
      <span id="kit-counts"></span>`;
    document.body.appendChild(this.bar);
    this.counts = this.bar.querySelector('#kit-counts')!;
    this.bar.querySelectorAll<HTMLButtonElement>('[data-w]').forEach(b => {
      b.addEventListener('pointerdown', e => {
        e.preventDefault();
        e.stopPropagation();
        this.setWeapon(b.dataset.w as WeaponId);
      });
    });
    this.compass = document.createElement('div');
    this.compass.id = 'kit-compass';
    this.compass.innerHTML = `<span id="kit-arrow">▲</span><span id="kit-dist"></span>`;
    document.body.appendChild(this.compass);
    this.arrow = this.compass.querySelector('#kit-arrow')!;
    this.distEl = this.compass.querySelector('#kit-dist')!;
    this.reticle = document.createElement('div');
    this.reticle.id = 'kit-reticle';
    this.reticle.hidden = true;
    document.body.appendChild(this.reticle);
    this.fadeEl = document.createElement('div');
    this.fadeEl.id = 'kit-fade';
    document.body.appendChild(this.fadeEl);
    this.atlas = document.createElement('div');
    this.atlas.id = 'atlas';
    this.atlas.hidden = true;
    this.atlas.innerHTML = `<canvas id="atlas-cv"></canvas><div id="atlas-card" hidden></div><button type="button" id="atlas-close">${tx('ui.close', 'Fechar')}</button>`;
    document.body.appendChild(this.atlas);
    this.canvas = this.atlas.querySelector('#atlas-cv')!;
    this.card = this.atlas.querySelector('#atlas-card')!;
    this.atlas.querySelector('#atlas-close')!.addEventListener('click', () => this.toggleMap(false));
    this.canvas.addEventListener('wheel', e => {
      e.preventDefault();
      this.mapZoom = Math.min(3.2, Math.max(0.55, this.mapZoom * (e.deltaY > 0 ? 0.9 : 1.1)));
    }, { passive: false });
    this.canvas.addEventListener('pointerdown', e => {
      this.drag = { x: e.clientX, y: e.clientY, cx: this.mapCx, cz: this.mapCz };
      (e.target as HTMLElement).setPointerCapture(e.pointerId);
    });
    this.canvas.addEventListener('pointermove', e => {
      if (!this.drag) return;
      const k = 1.15 / this.mapZoom;
      this.mapCx = this.drag.cx - (e.clientX - this.drag.x) * k;
      this.mapCz = this.drag.cz + (e.clientY - this.drag.y) * k;
    });
    this.canvas.addEventListener('pointerup', e => {
      if (this.drag && Math.hypot(e.clientX - this.drag.x, e.clientY - this.drag.y) < 8) this.tapMap(e.clientX, e.clientY);
      this.drag = null;
    });
    window.addEventListener('keydown', e => {
      if (e.code === 'Digit1') this.setWeapon('nunchaku');
      if (e.code === 'Digit2') this.setWeapon('sling');
      if (e.code === 'Digit3') this.setWeapon('pepper');
    });
    this.paintCounts();
  }

  private buildProp(id: WeaponId) {
    this.prop.clear();
    const mat = new THREE.MeshStandardMaterial({ color: id === 'pepper' ? 0xc0392b : 0x3a2a1c, roughness: 0.6 });
    if (id === 'nunchaku') {
      const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.42, 6), mat);
      stick.rotation.z = 0.9;
      stick.position.set(0.35, 1.05, 0.2);
      const stick2 = stick.clone();
      stick2.rotation.z = -0.4;
      stick2.position.set(0.55, 0.85, 0.15);
      this.prop.add(stick, stick2);
    } else if (id === 'sling') {
      const y = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.05, 0.05), mat);
      y.position.set(0.4, 1.15, 0.15);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.28, 0.05), mat);
      arm.position.set(0.4, 1.0, 0.15);
      this.prop.add(y, arm);
    } else {
      const pod = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), mat);
      pod.scale.set(0.7, 1.3, 0.7);
      pod.position.set(0.38, 1.05, 0.2);
      this.prop.add(pod);
    }
  }

  setWeapon(id: WeaponId) {
    this.weapon = id;
    this.buildProp(id);
    this.bar.querySelectorAll<HTMLButtonElement>('[data-w]').forEach(b => b.classList.toggle('on', b.dataset.w === id));
    this.reticle.hidden = id !== 'sling';
    this.paintCounts();
  }

  toggleMap(open?: boolean) {
    this.mapOpen = open ?? !this.mapOpen;
    this.atlas.hidden = !this.mapOpen;
    if (this.mapOpen) this.drawMap(0, 0, 0);
  }

  /** Ataque da arma equipada. O nunchaku usa um combo de três tempos. */
  usePrimary(player: PlayerController, input: Input): boolean {
    if (this.respawn > 0) return true;
    if (this.weapon === 'nunchaku') return this.swingNunchaku(player);
    if (this.weapon === 'pepper') return this.throwPepper(player);
    return this.fireSling(player, input);
  }

  private swingNunchaku(player: PlayerController): boolean {
    if (this.swing > 0.05) return true;
    this.combo = this.comboT > 0 ? (this.combo % 3) + 1 : 1;
    this.comboT = 0.7;
    this.swing = 0.28;
    const reach = 2.3 + this.combo * 0.25;
    const knock = 0.8 + this.combo * 0.7;
    const stun = this.combo === 3 ? 1.15 : 0.28;
    const dmg = 8 + this.combo * 6;
    const fx = Math.sin(player.yaw);
    const fz = Math.cos(player.yaw);
    const x = player.pos.x + fx * 1.1;
    const z = player.pos.z + fz * 1.1;
    const n = this.hitAll(x, z, reach, dmg, knock, stun);
    this.onToast(tx('ui.kit.combo', 'Golpe') + ` ${this.combo}` + (n ? ` · ${tx('ui.kit.stun', 'Atordoado')}` : ''));
    return true;
  }

  private throwPepper(player: PlayerController): boolean {
    if (this.peppers <= 0) {
      this.onToast(tx('ui.kit.noPepper', 'Sem pimenta. Os pés de pimenta nativa estão na savana.'));
      return true;
    }
    this.peppers--;
    const fx = Math.sin(player.yaw);
    const fz = Math.cos(player.yaw);
    const x = player.pos.x + fx * 7;
    const z = player.pos.z + fz * 7;
    this.blindAt(x, z, 7.5, 3.6);
    this.host.applyExternalHit(x, z, 7.5, 2, 0.4, 3.6);
    const puff = new THREE.Mesh(
      new THREE.SphereGeometry(1.2, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0xe24b2a, transparent: true, opacity: 0.35 }),
    );
    puff.position.set(x, heightAt(x, z) + 1.2, z);
    this.root.add(puff);
    setTimeout(() => puff.removeFromParent(), 700);
    this.onToast(tx('ui.kit.blind', 'A pimenta cega o grupo por um instante. Dá para atacar ou sair.'));
    this.paintCounts();
    return true;
  }

  private fireSling(player: PlayerController, input: Input): boolean {
    if (this.stones <= 0) {
      this.onToast(tx('ui.kit.noStone', 'Sem pedra. Há seixos no chão.'));
      return true;
    }
    if (input.mouseDX || input.mouseDY) this.aimYaw += input.mouseDX * 0.004;
    this.stones--;
    const yaw = player.yaw + this.aimYaw;
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 5), new THREE.MeshStandardMaterial({ color: 0x8d887c }));
    const x = player.pos.x + Math.sin(yaw) * 0.8;
    const z = player.pos.z + Math.cos(yaw) * 0.8;
    mesh.position.set(x, player.pos.y + 1.3, z);
    this.root.add(mesh);
    this.shots.push({ mesh, x, z, vx: Math.sin(yaw) * 28, vz: Math.cos(yaw) * 28, life: 1.4 });
    this.paintCounts();
    return true;
  }

  private hitAll(x: number, z: number, radius: number, dmg: number, knock: number, stun: number) {
    let n = this.host.applyExternalHit(x, z, radius, dmg, knock, stun);
    for (const p of this.pursuers) {
      if (p.state === 'down') continue;
      const d = Math.hypot(p.x - x, p.z - z);
      if (d > radius) continue;
      n++;
      p.hp -= dmg;
      const len = d || 1;
      p.x += ((p.x - x) / len) * knock;
      p.z += ((p.z - z) / len) * knock;
      p.state = 'stun';
      p.timer = stun;
      if (p.kind === 'truck') {
        p.hits++;
        if (p.hits >= 3 || p.hp <= 0) {
          p.state = 'down';
          this.onToast(tx('ui.kit.truck', 'O veículo para. Sem explosão, sem sangue.'));
        }
      } else if (p.hp <= 0) p.state = 'down';
    }
    return n;
  }

  private blindAt(x: number, z: number, radius: number, sec: number) {
    for (const p of this.pursuers) {
      if (p.state === 'down') continue;
      if (Math.hypot(p.x - x, p.z - z) < radius) {
        p.state = 'stun';
        p.timer = sec;
      }
    }
  }

  private spawnWorld() {
    const fires: Array<[string, number, number]> = [
      ['camp', PLACES.camp.x, PLACES.camp.z],
      ['village', PLACES.village.x, PLACES.village.z],
      ['kavak', PLACES.kavak.x, PLACES.kavak.z],
      ['paraitepuy', PLACES.paraitepuy.x, PLACES.paraitepuy.z],
      ['kama', PLACES.kama.x, PLACES.kama.z],
    ];
    for (const [id, x, z] of fires) this.root.add(this.fireMesh(x, z, id));
    const peppers: Array<[number, number]> = [[120, 160], [210, 90], [250, 40], [70, 250], [160, -40], [340, 150]];
    for (const [x, z] of peppers) this.pickups.push(this.plant(x, z));
    const stones: Array<[number, number]> = [[140, 120], [230, 60], [300, 110], [180, 20], [90, 180], [360, 80]];
    for (const [x, z] of stones) this.pickups.push(this.pebbles(x, z));
    this.addPursuer(260, 130, 'man');
    this.addPursuer(274, 118, 'man');
    this.addPursuer(248, 112, 'truck');
  }

  private fireMesh(x: number, z: number, id: string) {
    const g = new THREE.Group();
    g.name = 'fire-' + id;
    g.position.set(x, heightAt(x, z), z);
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.7, 5), new THREE.MeshStandardMaterial({ color: 0x5a3a22 }));
    log.rotation.z = Math.PI / 2;
    log.position.y = 0.15;
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.35, 5), new THREE.MeshBasicMaterial({ color: 0xff8a2a }));
    flame.position.y = 0.4;
    const light = new THREE.PointLight(0xff7722, 1.2, 8);
    light.position.y = 0.6;
    g.add(log, flame, light);
    const mark = this.marker(0xf3d79a);
    mark.position.y = 2.2;
    g.add(mark);
    return g;
  }

  private marker(color: number) {
    const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.18), new THREE.MeshBasicMaterial({ color }));
    m.name = 'quest-mark';
    return m;
  }

  private plant(x: number, z: number): Pickup {
    const g = new THREE.Group();
    g.position.set(x, heightAt(x, z), z);
    const bush = new THREE.Mesh(new THREE.SphereGeometry(0.35, 7, 5), new THREE.MeshStandardMaterial({ color: 0x2f6b32 }));
    bush.position.y = 0.3;
    const pod = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 4), new THREE.MeshStandardMaterial({ color: 0xd23a24 }));
    pod.position.set(0.1, 0.45, 0.1);
    g.add(bush, pod, this.marker(0xd23a24));
    (g.children[2] as THREE.Mesh).position.y = 1.3;
    this.root.add(g);
    return { mesh: g, x, z, kind: 'pepper', alive: true };
  }

  private pebbles(x: number, z: number): Pickup {
    const g = new THREE.Group();
    g.position.set(x, heightAt(x, z), z);
    for (let i = 0; i < 4; i++) {
      const s = new THREE.Mesh(new THREE.SphereGeometry(0.07, 5, 4), new THREE.MeshStandardMaterial({ color: 0x9a9488 }));
      s.position.set((i - 1.5) * 0.16, 0.06, (i % 2) * 0.1);
      g.add(s);
    }
    g.add(this.marker(0xc8c2b4));
    (g.children[4] as THREE.Mesh).position.y = 1.1;
    this.root.add(g);
    return { mesh: g, x, z, kind: 'stone', alive: true };
  }

  private addPursuer(x: number, z: number, kind: 'man' | 'truck') {
    const g = new THREE.Group();
    if (kind === 'truck') {
      const body = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.1, 4.2), new THREE.MeshStandardMaterial({ color: 0x3e4a32 }));
      body.position.y = 0.9;
      g.add(body);
    } else {
      const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.9, 3, 6), new THREE.MeshStandardMaterial({ color: 0x3e4a32 }));
      body.position.y = 0.9;
      const scarf = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.1, 0.1), new THREE.MeshStandardMaterial({ color: 0x6a1f2a }));
      scarf.position.y = 1.35;
      g.add(body, scarf);
    }
    g.position.set(x, heightAt(x, z), z);
    this.root.add(g);
    this.pursuers.push({
      mesh: g, x, z, yaw: 0, hp: kind === 'truck' ? 40 : 28, kind,
      state: 'patrol', timer: 0, lastX: x, lastZ: z, homeX: x, homeZ: z, hits: 0,
    });
  }

  load(save: SaveData) {
    const f = save.flags;
    if (typeof f.checkpoint === 'string') this.checkpoint = f.checkpoint;
    if (typeof f.peppers === 'number') this.peppers = f.peppers;
    if (typeof f.stones === 'number') this.stones = f.stones;
    if (f.weapon === 'nunchaku' || f.weapon === 'sling' || f.weapon === 'pepper') this.setWeapon(f.weapon);
    for (const id of PLACE_ORDER) if (f['geo_' + id]) this.discovered.add(id);
    this.host.hp = this.host.maxHp;
  }

  saveInto(save: SaveData) {
    save.flags.checkpoint = this.checkpoint;
    save.flags.peppers = this.peppers;
    save.flags.stones = this.stones;
    save.flags.weapon = this.weapon;
    for (const id of this.discovered) save.flags['geo_' + id] = true;
  }

  setObjective(x: number, z: number, name: string) {
    this.objective = { x, z, name };
  }

  respawnAt(player: PlayerController) {
    const id = this.checkpoint;
    const p = PLACES[id as keyof typeof PLACES] ?? PLACES.camp;
    const y = heightAt(p.x, p.z);
    player.pos.set(p.x, y + 0.2, p.z);
    player.vel.set(0, 0, 0);
    this.host.hp = this.host.maxHp;
    this.respawn = 0.9;
    this.fade = 1;
    this.onToast(tx('ui.kit.respawn', 'Você acorda na última fogueira. A busca continua.'));
  }

  update(dt: number, player: PlayerController, input: Input, playing: boolean): boolean {
    this.comboT = Math.max(0, this.comboT - dt);
    this.swing = Math.max(0, this.swing - dt);
    this.fade = Math.max(0, this.fade - dt * 1.4);
    this.fadeEl.style.opacity = String(this.fade);
    if (this.respawn > 0) this.respawn -= dt;
    if (!playing) return false;
    if (this.demo && this.respawn <= 0 && this.swing === 0) this.applyDemo(player);
    const px = player.pos.x;
    const pz = player.pos.z;
    this.prop.position.set(px, player.pos.y, pz);
    this.prop.rotation.y = player.yaw;
    if (this.weapon === 'sling' && (input.down('ShiftRight') || input.mouseDX)) {
      this.aimYaw = THREE.MathUtils.clamp(this.aimYaw + input.mouseDX * 0.002, -0.6, 0.6);
    }
    for (const id of PLACE_ORDER) {
      const p = PLACES[id];
      if (Math.hypot(px - p.x, pz - p.z) < 18) {
        const fresh = !this.discovered.has(id);
        this.discovered.add(id);
        if (id === 'camp' || id === 'village' || id === 'kavak' || id === 'paraitepuy' || id === 'kama') {
          if (this.checkpoint !== id) {
            this.checkpoint = id;
            if (fresh) this.onToast(tx('ui.kit.checkpoint', 'Fogueira segura') + ': ' + tx('geo.' + id, id));
          }
        } else if (fresh) this.onToast(tx('geo.' + id, id));
      }
    }
    for (const item of this.pickups) {
      if (!item.alive) continue;
      item.mesh.rotation.y += dt;
      if (Math.hypot(px - item.x, pz - item.z) < 1.8) {
        item.alive = false;
        item.mesh.visible = false;
        if (item.kind === 'pepper') {
          this.peppers = Math.min(8, this.peppers + 2);
          this.onToast(tx('ui.kit.pickupPepper', 'Pimenta nativa. +2'));
        } else {
          this.stones = Math.min(30, this.stones + 4);
          this.onToast(tx('ui.kit.pickupStone', 'Pedras do chão. +4'));
        }
      }
    }
    for (const p of this.pursuers) this.stepPursuer(p, dt, player, playing);
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const s = this.shots[i];
      s.life -= dt;
      s.x += s.vx * dt;
      s.z += s.vz * dt;
      s.mesh.position.set(s.x, heightAt(s.x, s.z) + 1.1, s.z);
      const hit = this.hitAll(s.x, s.z, 0.8, 11, 0.5, 0.45);
      if (hit || s.life <= 0 || heightAt(s.x, s.z) > player.pos.y + 8) {
        s.mesh.removeFromParent();
        this.shots.splice(i, 1);
      }
    }
    const goal = this.waypoint ?? (this.objective ? { id: 'obj', x: this.objective.x, z: this.objective.z } : null);
    if (goal) {
      const dx = goal.x - px;
      const dz = goal.z - pz;
      const dist = Math.hypot(dx, dz);
      const ang = Math.atan2(dx, dz) - player.yaw;
      this.arrow.style.transform = `rotate(${ang}rad)`;
      this.distEl.textContent = `${Math.round(dist)} m`;
      this.compass.hidden = false;
    } else this.compass.hidden = true;
    this.paintCounts();
    if (this.mapOpen) this.drawMap(px, pz, player.yaw);
    const fired = (input.hit('KeyF') || input.hit('KeyG')) && this.usePrimary(player, input);
    return fired;
  }

  private stepPursuer(p: Pursuer, dt: number, player: PlayerController, playing: boolean) {
    if (p.state === 'down') {
      p.mesh.position.y = heightAt(p.x, p.z);
      return;
    }
    const dist = Math.hypot(player.pos.x - p.x, player.pos.z - p.z);
    if (p.state === 'stun') {
      p.timer -= dt;
      if (p.timer <= 0) p.state = 'search';
    } else if (playing && dist < (p.kind === 'truck' ? 78 : 70)) {
      p.state = 'chase';
      p.lastX = player.pos.x;
      p.lastZ = player.pos.z;
      p.timer = 18;
    } else if (p.state === 'chase') {
      p.state = 'search';
      p.timer = 18;
    }
    let tx = p.homeX;
    let tz = p.homeZ;
    let speed = 2.2;
    if (p.state === 'chase' && dist < 150) {
      tx = player.pos.x; tz = player.pos.z; speed = p.kind === 'truck' ? 7.5 : 5.4;
    } else if (p.state === 'search') {
      tx = p.lastX; tz = p.lastZ; speed = 3.4;
      p.timer -= dt;
      if (p.timer <= 0 || Math.hypot(p.x - p.lastX, p.z - p.lastZ) < 2) p.state = 'patrol';
    }
    if (p.state !== 'stun') {
      const dx = tx - p.x;
      const dz = tz - p.z;
      const len = Math.hypot(dx, dz) || 1;
      if (len > 1.2) {
        p.x += (dx / len) * speed * dt;
        p.z += (dz / len) * speed * dt;
        p.yaw = Math.atan2(dx, dz);
      }
    }
    p.mesh.position.set(p.x, heightAt(p.x, p.z), p.z);
    p.mesh.rotation.y = p.yaw;
    if (p.state === 'chase' && dist < (p.kind === 'truck' ? 3.2 : 1.8) && this.host.hp > 0 && this.respawn <= 0) {
      this.host.hp = Math.max(0, this.host.hp - (p.kind === 'truck' ? 8 : 6) * dt);
      if (this.host.hp <= 0) this.pendingDeath = true;
    }
  }

  pendingDeath = false;

  private paintCounts() {
    this.counts.textContent = `${tx('ui.kit.pepper', 'Pimenta')} ${this.peppers} · ${tx('ui.kit.stones', 'Pedras')} ${this.stones} · ${tx('ui.kit.hp', 'Vida')} ${Math.ceil(this.host.hp)}`;
  }

  private applyDemo(player: PlayerController) {
    const mode = this.demo;
    this.demo = '';
    if (mode === 'map') {
      player.pos.set(PLACES.kama.x, heightAt(PLACES.kama.x, PLACES.kama.z) + 0.4, PLACES.kama.z);
      this.discovered.add('kama');
      this.discovered.add('roraima');
      this.toggleMap(true);
    } else if (mode === 'nunchaku') {
      this.setWeapon('nunchaku');
      player.pos.set(250, heightAt(250, 120) + 0.4, 120);
      this.swingNunchaku(player);
    } else if (mode === 'pepper') {
      this.setWeapon('pepper');
      player.pos.set(255, heightAt(255, 124) + 0.4, 124);
      this.throwPepper(player);
    } else if (mode === 'sling') {
      this.setWeapon('sling');
      player.pos.set(240, heightAt(240, 112) + 0.4, 112);
      this.stones = Math.max(this.stones, 4);
      const fake = { mouseDX: 0, mouseDY: 0 } as Input;
      this.fireSling(player, fake);
    } else if (mode === 'chase') {
      player.pos.set(230, heightAt(230, 100) + 0.4, 100);
    } else if (mode === 'checkpoint') {
      this.checkpoint = 'kama';
      this.fade = 0.85;
      player.pos.set(PLACES.kama.x, heightAt(PLACES.kama.x, PLACES.kama.z) + 0.4, PLACES.kama.z);
    } else if (mode === 'marker') {
      this.waypoint = { id: 'roraima', x: PLACES.roraima.x, z: PLACES.roraima.z };
      player.pos.set(PLACES.kama.x - 30, heightAt(PLACES.kama.x, PLACES.kama.z) + 0.4, PLACES.kama.z);
    }
  }

  private drawMap(px: number, pz: number, yaw: number) {
    const cv = this.canvas;
    const w = cv.width = window.innerWidth;
    const h = cv.height = window.innerHeight;
    const ctx = cv.getContext('2d')!;
    ctx.fillStyle = '#142018';
    ctx.fillRect(0, 0, w, h);
    const scale = 0.85 * this.mapZoom;
    const toX = (x: number) => w / 2 + (x - this.mapCx) * scale;
    const toY = (z: number) => h / 2 - (z - this.mapCz) * scale;
    ctx.fillStyle = '#c2a15a';
    ctx.fillRect(toX(-80), toY(520), 520 * scale, 280 * scale);
    ctx.fillStyle = '#1d4e62';
    ctx.beginPath();
    ctx.arc(toX(PLACES.laguna.x), toY(PLACES.laguna.z), 70 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6a5648';
    for (const [x, z, rw, rh] of [[60, -400, 200, 140], [268, 78, 70, 50], [392, 28, 86, 60]] as const) {
      ctx.fillRect(toX(x) - rw * scale * 0.5, toY(z) - rh * scale * 0.5, rw * scale, rh * scale);
    }
    ctx.strokeStyle = '#d7ecff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(toX(330), toY(8));
    ctx.lineTo(toX(286), toY(210));
    ctx.stroke();
    for (const id of PLACE_ORDER) {
      const p = PLACES[id];
      const sx = toX(p.x);
      const sy = toY(p.z);
      const known = this.discovered.has(id);
      ctx.fillStyle = known ? '#f3d79a' : '#889';
      ctx.beginPath();
      ctx.arc(sx, sy, known ? 7 : 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = '13px sans-serif';
      ctx.fillText(known ? tx('geo.' + id, id) : '?', sx + 8, sy + 4);
    }
    if (this.waypoint) {
      ctx.strokeStyle = '#ffb15a';
      ctx.strokeRect(toX(this.waypoint.x) - 8, toY(this.waypoint.z) - 8, 16, 16);
    }
    ctx.save();
    ctx.translate(toX(px), toY(pz));
    ctx.rotate(-yaw);
    ctx.fillStyle = '#7fb069';
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(6, 8);
    ctx.lineTo(-6, 8);
    ctx.fill();
    ctx.restore();
  }

  private tapMap(cx: number, cy: number) {
    const rect = this.canvas.getBoundingClientRect();
    const scale = 0.85 * this.mapZoom;
    const wx = this.mapCx + (cx - rect.left - rect.width / 2) / scale;
    const wz = this.mapCz - (cy - rect.top - rect.height / 2) / scale;
    let best: string | null = null;
    let bestD = 18;
    for (const id of PLACE_ORDER) {
      const p = PLACES[id];
      const d = Math.hypot(p.x - wx, p.z - wz);
      if (d < bestD) { best = id; bestD = d; }
    }
    if (!best) { this.card.hidden = true; return; }
    const known = this.discovered.has(best);
    const name = known ? tx('geo.' + best, best) : tx('ui.kit.unknown', 'Lugar ainda não visto');
    this.card.hidden = false;
    this.card.textContent = name + ' — ' + tx('ui.kit.waypoint', 'Rota marcada');
    const p = PLACES[best as keyof typeof PLACES];
    this.waypoint = { id: best, x: p.x, z: p.z };
  }
}
