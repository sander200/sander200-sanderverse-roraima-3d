import * as THREE from 'three';
import { heightAt, slopeAt } from '../world/terrain';
import { RIVER, WATER_Y } from '../world/layout';
import { toon } from '../player/toon';
import { Input } from './input';
import { PlayerController, CD } from '../player/controller';
import type { Quality } from './quality';

export interface HazardHud {
  challenge: string | null;
  hurt: boolean;
  dead: boolean;
  kaiCd: number;
}

interface Snake {
  mesh: THREE.Group;
  home: THREE.Vector3;
  alive: boolean;
  respawn: number;
  strike: number;
}

interface RockDrop {
  zone: THREE.Vector3;
  mesh: THREE.Mesh;
  shadow: THREE.Mesh;
  timer: number;
  falling: boolean;
  cooldown: number;
}

/**
 * Perigos e eventos do tepui: onça, cobras, correnteza, pedras, tempestade e neblina.
 * Em qualidade baixa usa menos malhas e um evento de cada vez.
 */
export class HazardDirector {
  readonly group = new THREE.Group();
  health = 100;
  readonly maxHealth = 100;
  kaiCd = 0;
  challenge: string | null = null;
  /** enchente do rio, em segundos */
  floodLeft = 0;
  /** o Kai corre até este ponto (graveto) em vez de seguir o dono */
  fetchAt: THREE.Vector3 | null = null;
  /** correnteza aplicada à curiara neste quadro */
  readonly flow = new THREE.Vector3();
  /** 1 = calmo; sobe quando a natureza foi apertada */
  aggro = 1;
  /** se falso, o Kai não atende o chamado */
  kaiWilling = true;
  private hurtPulse = 0;
  private jaguarHp = 3;
  private jaguarState: 'patrol' | 'stalk' | 'pounce' | 'stun' | 'flee' = 'patrol';
  private jaguarTimer = 0;
  private jaguarHome: THREE.Vector3;
  private jaguarYaw = 0;
  private jaguarMesh: THREE.Group;
  private kaiMesh: THREE.Group;
  /** âncora do Kai (o sprite oficial é filho deste grupo) */
  get kaiAnchor() { return this.kaiMesh; }
  private kaiCalled = false;
  private kaiStunLeft = 0;
  private snakes: Snake[] = [];
  private rocks: RockDrop[] = [];
  private arrows: THREE.Mesh[] = [];
  private lightning: THREE.Mesh;
  private lightningT = 0;
  private lightningAt = new THREE.Vector3();
  private nextBolt = 9;
  private currentTime = 0;
  private currentReward = false;
  private rockReward = false;
  private jaguarReward = false;
  private outOfCombat = 0;
  private rich: boolean;

  constructor(quality: Quality, private toast: (html: string, ms?: number) => void) {
    this.rich = quality === 'alta';
    this.group.name = 'hazards';
    this.jaguarHome = new THREE.Vector3(-58, 0, 408);
    this.jaguarHome.y = heightAt(this.jaguarHome.x, this.jaguarHome.z);
    this.jaguarMesh = buildJaguar(this.rich);
    this.jaguarMesh.position.copy(this.jaguarHome);
    this.group.add(this.jaguarMesh);
    this.kaiMesh = new THREE.Group();
    this.kaiMesh.name = 'kai';
    this.kaiMesh.position.set(-30, heightAt(-30, 430), 430);
    this.group.add(this.kaiMesh);

    const snakeSpots = [[-28, 424], [-46, 400], [8, 360], [36, 210]];
    const nSnakes = this.rich ? 4 : 2;
    for (let i = 0; i < nSnakes; i++) {
      const [x, z] = snakeSpots[i];
      const mesh = buildSnake();
      const home = new THREE.Vector3(x, heightAt(x, z), z);
      mesh.position.copy(home);
      this.group.add(mesh);
      this.snakes.push({ mesh, home, alive: true, respawn: 0, strike: 0 });
    }

    const rockCandidates: [number, number][] = [[-80, 220], [48, 90], [120, -30], [96, -186], [-170, -10]];
    const zones: THREE.Vector3[] = [];
    for (const [x, z] of rockCandidates) {
      if (slopeAt(x, z) > 0.35 && heightAt(x, z) > 1) zones.push(new THREE.Vector3(x, heightAt(x, z), z));
    }
    if (!zones.length) zones.push(new THREE.Vector3(96, heightAt(96, -186), -186));
    const nRocks = this.rich ? Math.min(3, zones.length) : 1;
    for (let i = 0; i < nRocks; i++) {
      const zone = zones[i];
      const mesh = new THREE.Mesh(new THREE.DodecahedronGeometry(0.55, 0), toon(0x6a625c));
      mesh.castShadow = true;
      mesh.visible = false;
      const shadow = new THREE.Mesh(new THREE.CircleGeometry(1.1, 16), new THREE.MeshBasicMaterial({ color: 0x1a100c, transparent: true, opacity: 0.0, depthWrite: false }));
      shadow.rotation.x = -Math.PI / 2;
      shadow.visible = false;
      this.group.add(mesh, shadow);
      this.rocks.push({ zone, mesh, shadow, timer: 3 + i * 2.5, falling: false, cooldown: 0 });
    }

    const nArrows = this.rich ? 7 : 4;
    for (let i = 0; i < nArrows; i++) {
      const m = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.1, 4), new THREE.MeshBasicMaterial({ color: 0xf2e2b0, transparent: true, opacity: 0.0, depthWrite: false }));
      m.visible = false;
      this.group.add(m);
      this.arrows.push(m);
    }
    this.lightning = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.9, 28, 8, 1, true), new THREE.MeshBasicMaterial({ color: 0xf4f7ff, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
    this.lightning.visible = false;
    this.group.add(this.lightning);
  }

  /** Enquadra onça, cobra e pedra perto do herói para captura. */
  poseNear(player: PlayerController) {
    const rx = Math.cos(player.yaw), rz = -Math.sin(player.yaw);
    const jx = player.pos.x + rx * 3.4;
    const jz = player.pos.z + rz * 3.4;
    this.jaguarHome.set(jx, heightAt(jx, jz), jz);
    this.jaguarMesh.position.copy(this.jaguarHome);
    this.jaguarState = 'stalk';
    this.jaguarHp = 3;
    this.jaguarReward = false;
    this.jaguarMesh.visible = true;
    if (this.snakes[0]) {
      const sx = player.pos.x - Math.cos(player.yaw) * 2.4;
      const sz = player.pos.z + Math.sin(player.yaw) * 2.4;
      this.snakes[0].alive = true;
      this.snakes[0].home.set(sx, heightAt(sx, sz), sz);
      this.snakes[0].mesh.position.copy(this.snakes[0].home);
      this.snakes[0].mesh.visible = true;
    }
    if (this.rocks[0]) {
      const r = this.rocks[0];
      r.falling = true;
      r.timer = 0.9;
      r.mesh.visible = true;
      r.shadow.visible = true;
      const fx = Math.sin(player.yaw), fz = Math.cos(player.yaw);
      r.mesh.position.set(player.pos.x + fx * 3.2, player.pos.y + 8, player.pos.z + fz * 3.2);
      r.shadow.position.set(player.pos.x + fx * 3.2, heightAt(player.pos.x + fx * 3.2, player.pos.z + fz * 3.2) + 0.08, player.pos.z + fz * 3.2);
      (r.shadow.material as THREE.MeshBasicMaterial).opacity = 0.45;
    }
    this.health = 68;
    this.kaiCalled = true;
    this.challenge = null;
  }

  summon() { this.kaiCalled = true; }

  /** A onça aparece na savana, longe o bastante para não atacar na hora. */
  sightJaguar(x: number, z: number) {
    const ang = Math.random() * Math.PI * 2;
    const jx = x + Math.cos(ang) * 22;
    const jz = z + Math.sin(ang) * 22;
    this.jaguarHome.set(jx, heightAt(jx, jz), jz);
    this.jaguarMesh.position.set(jx, heightAt(jx, jz), jz);
    this.jaguarState = 'patrol';
    this.jaguarHp = 3;
    this.jaguarMesh.visible = true;
  }

  /** Uma pedra começa a cair perto do ponto. */
  dropRock(x: number, z: number) {
    const r = this.rocks[0];
    if (!r) return;
    r.zone.set(x, heightAt(x, z), z);
    r.cooldown = 0;
    r.falling = false;
    r.timer = 0.35;
    r.shadow.visible = true;
    r.shadow.position.set(x, heightAt(x, z) + 0.08, z);
  }

  startFlood(seconds = 14) { this.floodLeft = seconds; }

  update(dt: number, t: number, player: PlayerController, input: Input, weather: string, inCanoe: boolean): HazardHud {
    this.hurtPulse = Math.max(0, this.hurtPulse - dt);
    if (this.kaiCd > 0) this.kaiCd -= dt;
    if (this.floodLeft > 0) this.floodLeft -= dt;
    let hurt = false;
    let dead = false;
    if (player.iFrame <= 0 && this.health < this.maxHealth) {
      this.outOfCombat += dt;
      if (this.outOfCombat > 6) this.health = Math.min(this.maxHealth, this.health + dt * 3);
    } else this.outOfCombat = 0;

    if (!inCanoe && input.hit('KeyK') && this.kaiCd <= 0) {
      if (!this.kaiWilling) {
        this.toast('Kai está cansado e não vem. Cuidado também é rotina.', 2600);
      } else {
        this.kaiCalled = true;
        this.kaiCd = CD.kai;
        this.kaiStunLeft = 2.4;
        this.toast('🐕 Kai vem até você.', 2200);
      }
    }

    hurt = this.updateJaguar(dt, t, player, inCanoe) || hurt;
    hurt = this.updateSnakes(dt, t, player, inCanoe) || hurt;
    hurt = this.updateRocks(dt, player, inCanoe) || hurt;
    hurt = this.updateCurrent(dt, t, player, inCanoe) || hurt;
    hurt = this.updateStorm(dt, player, weather, inCanoe) || hurt;
    this.updateFog(player, weather);
    this.updateKai(dt, t, player);
    this.challenge = this.pickChallenge(player, weather, inCanoe);

    if (this.health <= 0 && !inCanoe) {
      dead = true;
      this.health = 70;
      this.jaguarState = 'patrol';
      this.toast('Você caiu. De volta ao último ponto seguro — tente de novo.', 4200);
    }
    return { challenge: this.challenge, hurt: hurt || this.hurtPulse > 0, dead, kaiCd: this.kaiCd };
  }

  private damage(player: PlayerController, amount: number) {
    if (player.iFrame > 0) return false;
    const d = player.defending ? amount * 0.22 : amount;
    this.health = Math.max(0, this.health - d);
    this.hurtPulse = 0.35;
    this.outOfCombat = 0;
    player.stamina = Math.max(0, player.stamina - (player.defending ? 4 : 8));
    return true;
  }

  private updateJaguar(dt: number, t: number, player: PlayerController, inCanoe: boolean) {
    const m = this.jaguarMesh;
    if (this.jaguarState === 'flee') {
      this.jaguarTimer -= dt;
      m.position.x += Math.sin(this.jaguarYaw) * 6 * dt;
      m.position.z += Math.cos(this.jaguarYaw) * 6 * dt;
      m.position.y = heightAt(m.position.x, m.position.z);
      if (this.jaguarTimer <= 0) {
        this.jaguarState = 'patrol';
        this.jaguarHp = 3;
        m.position.copy(this.jaguarHome);
        m.visible = true;
      }
      this.animateCat(m, t, 8);
      return false;
    }
    const target = this.jaguarState === 'patrol' ? this.jaguarHome : player.pos;
    const dx = target.x - m.position.x, dz = target.z - m.position.z;
    const distP = Math.hypot(player.pos.x - m.position.x, player.pos.z - m.position.z);
    const distH = Math.hypot(dx, dz);
    if (this.kaiStunLeft > 0 && this.kaiCalled && distP < 14) {
      this.jaguarState = 'stun';
      this.jaguarTimer = Math.max(this.jaguarTimer, 0.4);
    }
    if (this.jaguarState === 'patrol') {
      if (!inCanoe && distP < 11 * this.aggro && distP > 0.5) this.jaguarState = 'stalk';
      else if (distH > 1.2) {
        this.jaguarYaw = Math.atan2(dx, dz);
        m.position.x += Math.sin(this.jaguarYaw) * 1.6 * dt;
        m.position.z += Math.cos(this.jaguarYaw) * 1.6 * dt;
      } else this.jaguarYaw += dt * 0.4;
    } else if (this.jaguarState === 'stalk') {
      this.jaguarYaw = Math.atan2(player.pos.x - m.position.x, player.pos.z - m.position.z);
      if (distP > 16) this.jaguarState = 'patrol';
      else if (distP < 3.3) { this.jaguarState = 'pounce'; this.jaguarTimer = 0.55; }
      else {
        m.position.x += Math.sin(this.jaguarYaw) * 3.2 * dt;
        m.position.z += Math.cos(this.jaguarYaw) * 3.2 * dt;
      }
    } else if (this.jaguarState === 'pounce') {
      this.jaguarTimer -= dt;
      m.position.x += Math.sin(this.jaguarYaw) * 9 * dt;
      m.position.z += Math.cos(this.jaguarYaw) * 9 * dt;
      if (!inCanoe && distP < 1.35 && this.jaguarTimer < 0.35) {
        if (this.damage(player, 16)) this.toast(player.defending ? '🛡️ A defesa segurou a onça.' : '🐆 A onça acertou.', 2200);
        this.jaguarState = 'stun';
        this.jaguarTimer = 0.8;
      }
      if (this.jaguarTimer <= 0 && this.jaguarState === 'pounce') this.jaguarState = 'stalk';
    } else if (this.jaguarState === 'stun') {
      this.jaguarTimer -= dt;
      if (this.jaguarTimer <= 0) this.jaguarState = distP < 12 ? 'stalk' : 'patrol';
    }
    if (!inCanoe && player.attackWindow > 0 && distP < 2.5) {
      const fx = Math.sin(player.yaw), fz = Math.cos(player.yaw);
      const dot = fx * (m.position.x - player.pos.x) + fz * (m.position.z - player.pos.z);
      if (dot > 0.4) {
        player.attackWindow = 0;
        this.jaguarHp -= 1;
        this.jaguarState = 'stun';
        this.jaguarTimer = 0.7;
        this.toast(`⚔️ Golpe na onça (${this.jaguarHp} fôlego).`, 1600);
        if (this.jaguarHp <= 0) {
          this.jaguarState = 'flee';
          this.jaguarTimer = 8;
          this.jaguarYaw = Math.atan2(m.position.x - player.pos.x, m.position.z - player.pos.z);
          if (!this.jaguarReward) {
            this.jaguarReward = true;
            this.health = Math.min(this.maxHealth, this.health + 22);
            player.stamina = Math.min(1000, player.stamina + 30);
            this.toast('🏅 A onça recuou. Vida e fôlego recuperados.', 3600);
          }
        }
      }
    }
    m.position.y = heightAt(m.position.x, m.position.z);
    m.rotation.y = this.jaguarYaw;
    this.animateCat(m, t, this.jaguarState === 'pounce' ? 10 : this.jaguarState === 'stun' ? 0 : 4);
    return false;
  }

  private animateCat(m: THREE.Group, t: number, speed: number) {
    const legs = m.userData.legs as THREE.Object3D[] | undefined;
    legs?.forEach((leg, i) => { leg.rotation.x = Math.sin(t * (2 + speed) + i) * (speed > 0 ? 0.45 : 0.05); });
    const tail = m.userData.tail as THREE.Object3D | undefined;
    if (tail) tail.rotation.z = Math.sin(t * 3) * 0.4;
  }

  private updateSnakes(dt: number, t: number, player: PlayerController, inCanoe: boolean) {
    let hurt = false;
    for (const s of this.snakes) {
      if (!s.alive) {
        s.respawn -= dt;
        if (s.respawn <= 0) { s.alive = true; s.mesh.visible = true; s.mesh.position.copy(s.home); }
        continue;
      }
      const d = Math.hypot(player.pos.x - s.mesh.position.x, player.pos.z - s.mesh.position.z);
      s.strike = Math.max(0, s.strike - dt);
      const head = s.mesh.userData.head as THREE.Object3D;
      if (head) head.position.y = 0.12 + (d < 4 ? Math.sin(t * 8) * 0.08 + 0.16 : Math.sin(t * 2) * 0.03);
      if (!inCanoe && player.attackWindow > 0 && d < 2.1) {
        player.attackWindow = 0;
        s.alive = false;
        s.mesh.visible = false;
        s.respawn = 36;
        this.health = Math.min(this.maxHealth, this.health + 8);
        this.toast('🐍 Cobra afastada. +vida', 2000);
        continue;
      }
      if (!inCanoe && d < 1.25 && s.strike <= 0 && player.rolling <= 0 && Math.abs(player.vel.y) < 1.2) {
        s.strike = 1.6;
        if (this.damage(player, 12)) {
          hurt = true;
          this.toast(player.defending ? '🛡️ A defesa segurou a picada.' : '🐍 Picada.', 2200);
        }
      }
    }
    return hurt;
  }

  private updateRocks(dt: number, player: PlayerController, inCanoe: boolean) {
    let hurt = false;
    for (const r of this.rocks) {
      if (r.cooldown > 0) { r.cooldown -= dt; continue; }
      const near = Math.hypot(player.pos.x - r.zone.x, player.pos.z - r.zone.z) < (this.rich ? 28 : 18);
      if (!r.falling) {
        if (!near) continue;
        r.timer -= dt;
        if (r.timer <= 1.15) {
          r.shadow.visible = true;
          r.shadow.position.set(r.zone.x, heightAt(r.zone.x, r.zone.z) + 0.08, r.zone.z);
          (r.shadow.material as THREE.MeshBasicMaterial).opacity = 0.25 + (1.15 - r.timer) * 0.35;
        }
        if (r.timer <= 0) {
          r.falling = true;
          r.mesh.visible = true;
          r.mesh.position.set(r.zone.x, r.zone.y + 14, r.zone.z);
        }
        continue;
      }
      r.mesh.position.y -= dt * 16;
      r.mesh.rotation.x += dt * 4;
      const ground = heightAt(r.zone.x, r.zone.z) + 0.4;
      if (r.mesh.position.y <= ground) {
        const d = Math.hypot(player.pos.x - r.zone.x, player.pos.z - r.zone.z);
        if (!inCanoe && d < 1.55) {
          if (this.damage(player, 18)) {
            hurt = true;
            this.toast('🪨 Pedra do tepui.', 2200);
          }
        } else if (!inCanoe && d < 4.5 && !this.rockReward) {
          this.rockReward = true;
          player.stamina = Math.min(1000, player.stamina + 18);
          this.toast('🏅 Esquiva limpa. +fôlego', 2000);
        }
        r.falling = false;
        r.mesh.visible = false;
        r.shadow.visible = false;
        r.cooldown = this.rich ? 7 : 11;
        r.timer = 2.4 + Math.random() * 3;
      }
    }
    return hurt;
  }

  private riverDir(x: number, z: number) {
    let best = Infinity, tx = 0, tz = 1;
    for (let i = 0; i < RIVER.length - 1; i++) {
      const ax = RIVER[i][0], az = RIVER[i][1], bx = RIVER[i + 1][0], bz = RIVER[i + 1][1];
      const dx = bx - ax, dz = bz - az;
      const len2 = dx * dx + dz * dz || 1;
      const u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / len2));
      const cx = ax + dx * u, cz = az + dz * u;
      const d = Math.hypot(x - cx, z - cz);
      if (d < best) { best = d; const len = Math.hypot(dx, dz) || 1; tx = dx / len; tz = dz / len; }
    }
    return { d: best, tx, tz };
  }

  private updateCurrent(dt: number, t: number, player: PlayerController, inCanoe: boolean) {
    const info = this.riverDir(player.pos.x, player.pos.z);
    const flood = this.floodLeft > 0 ? 2.1 : 1;
    this.flow.set(0, 0, 0);
    if (inCanoe && info.d < 20) this.flow.set(info.tx * 1.6 * flood, 0, info.tz * 1.6 * flood);
    const inRiver = !inCanoe && info.d < 16 && (player.swimming || player.wading || heightAt(player.pos.x, player.pos.z) < 0.35);
    if (inRiver && (player.swimming || player.wading)) {
      const drag = (player.swimming ? 7.5 : 3.2) * flood;
      player.push.x += info.tx * drag;
      player.push.z += info.tz * drag;
      this.currentTime += dt;
      if (this.currentTime > 4 && !this.currentReward && info.d > 8) {
        this.currentReward = true;
        this.health = Math.min(this.maxHealth, this.health + 6);
        this.toast('🏅 Você cruzou a correnteza. +vida', 2400);
      }
    } else if (!inRiver) this.currentTime = Math.max(0, this.currentTime - dt);
    const show = info.d < 22 || inCanoe;
    this.arrows.forEach((a, i) => {
      if (!show) { a.visible = false; return; }
      const along = (i / this.arrows.length) * 80 - 20;
      let x = player.pos.x, z = player.pos.z;
      // sample a point along the river near the player by stepping the tangent
      x += info.tx * (along - 30);
      z += info.tz * (along - 30);
      const bed = heightAt(x, z);
      a.visible = bed < 0.4;
      a.position.set(x, Math.max(WATER_Y + 0.25, bed + 0.4) + Math.sin(t * 2 + i) * 0.05, z);
      a.rotation.z = Math.PI;
      a.rotation.y = Math.atan2(info.tx, info.tz);
      a.rotation.x = Math.PI / 2;
      (a.material as THREE.MeshBasicMaterial).opacity = bed < 0.2 ? 0.55 : 0.0;
    });
    return false;
  }

  private updateStorm(dt: number, player: PlayerController, weather: string, inCanoe: boolean) {
    if (weather !== 'lluvia') {
      this.lightning.visible = false;
      this.nextBolt = 6;
      return false;
    }
    this.nextBolt -= dt;
    if (this.lightningT > 0) {
      this.lightningT -= dt;
      (this.lightning.material as THREE.MeshBasicMaterial).opacity = Math.max(0, this.lightningT * 1.4);
      if (this.lightningT <= 0) {
        this.lightning.visible = false;
        if (!inCanoe && Math.hypot(player.pos.x - this.lightningAt.x, player.pos.z - this.lightningAt.z) < 2.1) {
          if (this.damage(player, 14)) this.toast(player.defending ? '🛡️ O escudo segurou o raio.' : '⛈️ Raio.', 2000);
          return true;
        }
      }
      return false;
    }
    if (this.nextBolt <= 0) {
      this.nextBolt = this.rich ? 7 : 11;
      const ang = Math.random() * Math.PI * 2;
      const rad = 3 + Math.random() * 7;
      this.lightningAt.set(player.pos.x + Math.cos(ang) * rad, player.pos.y, player.pos.z + Math.sin(ang) * rad);
      this.lightning.position.set(this.lightningAt.x, player.pos.y + 14, this.lightningAt.z);
      this.lightning.visible = true;
      this.lightningT = 0.55;
    }
    return false;
  }

  private updateFog(player: PlayerController, weather: string) {
    player.fogMul = weather === 'niebla' ? 0.72 : 1;
  }

  private updateKai(dt: number, t: number, player: PlayerController) {
    const k = this.kaiMesh;
    const side = Math.cos(player.yaw);
    let tx = this.kaiCalled ? player.pos.x + side * 1.35 : -30;
    let tz = this.kaiCalled ? player.pos.z - Math.sin(player.yaw) * 1.35 : 430;
    if (this.fetchAt) { tx = this.fetchAt.x; tz = this.fetchAt.z; }
    if (this.kaiStunLeft > 0 && this.kaiCalled && !this.fetchAt) {
      this.kaiStunLeft -= dt;
      tx = this.jaguarMesh.position.x - 1.1;
      tz = this.jaguarMesh.position.z - 1.1;
    }
    const dx = tx - k.position.x, dz = tz - k.position.z;
    const d = Math.hypot(dx, dz);
    if (d > 0.3) {
      const sp = this.kaiStunLeft > 0 ? 7 : 4.2;
      k.position.x += (dx / d) * sp * dt;
      k.position.z += (dz / d) * sp * dt;
      k.rotation.y = Math.atan2(dx, dz);
    }
    k.position.y = heightAt(k.position.x, k.position.z);
    const legs = k.userData.legs as THREE.Object3D[];
    legs?.forEach((leg, i) => { leg.rotation.x = Math.sin(t * 8 + i) * (d > 0.4 ? 0.5 : 0.08); });
    const tail = k.userData.tail as THREE.Object3D;
    if (tail) tail.rotation.z = Math.sin(t * 6) * 0.35;
  }

  private pickChallenge(_player: PlayerController, _weather: string, _inCanoe: boolean) {
    return null;
  }
}

function buildJaguar(rich: boolean) {
  const g = new THREE.Group();
  const fur = toon(0xd9a15c, { rim: 0.2 });
  const spot = toon(0x1a120e);
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.7, 6, 10), fur);
  body.rotation.x = Math.PI / 2; body.position.y = 0.48; g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 12), fur);
  head.position.set(0, 0.58, 0.52); g.add(head);
  const earL = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.12, 5), fur);
  earL.position.set(0.1, 0.78, 0.48); const earR = earL.clone(); earR.position.x = -0.1; g.add(earL, earR);
  const legs: THREE.Object3D[] = [];
  for (const [x, z] of [[0.16, 0.28], [-0.16, 0.28], [0.16, -0.28], [-0.16, -0.28]] as [number, number][]) {
    const leg = new THREE.Group();
    leg.position.set(x, 0.36, z);
    leg.add(new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.22, 4, 6), fur));
    (leg.children[0] as THREE.Mesh).position.y = -0.16;
    g.add(leg); legs.push(leg);
  }
  const tail = new THREE.Group();
  tail.position.set(0, 0.5, -0.55);
  const tailMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.55, 4, 6), fur);
  tailMesh.rotation.x = Math.PI / 2; tailMesh.position.z = -0.3; tail.add(tailMesh); g.add(tail);
  const spots = rich ? 12 : 6;
  for (let i = 0; i < spots; i++) {
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 5), spot);
    const a = i / spots * Math.PI * 2;
    s.position.set(Math.cos(a) * 0.22, 0.55 + (i % 3) * 0.06, Math.sin(a) * 0.28);
    s.userData.noOutline = true;
    g.add(s);
  }
  g.userData.legs = legs;
  g.userData.tail = tail;
    g.scale.setScalar(1.25);
  g.traverse(o => { if ((o as THREE.Mesh).isMesh) o.castShadow = true; });
  return g;
}

function buildSnake() {
  const g = new THREE.Group();
  const mat = toon(0x3e6a32);
  const band = toon(0xc4a15a);
  for (let i = 0; i < 5; i++) {
    const seg = new THREE.Mesh(new THREE.SphereGeometry(0.1 - i * 0.01, 8, 6), i % 2 ? band : mat);
    seg.position.set(Math.sin(i) * 0.12, 0.08, -i * 0.16);
    seg.scale.y = 0.7;
    g.add(seg);
  }
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), mat);
  head.scale.set(0.8, 0.7, 1.3);
  head.position.set(0, 0.14, 0.18);
  g.add(head);
  g.userData.head = head;
  g.traverse(o => { if ((o as THREE.Mesh).isMesh) o.castShadow = true; });
  return g;
}

export function buildKai() {
  const g = new THREE.Group();
  const fur = toon(0xc47a3a, { rim: 0.18 });
  const dark = toon(0x8a4e22);
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.36, 5, 8), fur);
  body.rotation.x = Math.PI / 2; body.position.y = 0.32; g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), fur);
  head.position.set(0, 0.4, 0.28); g.add(head);
  const snout = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), dark);
  snout.scale.set(0.8, 0.7, 1.2); snout.position.set(0, 0.36, 0.4); g.add(snout);
  for (const x of [-0.08, 0.08]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), fur);
    ear.scale.set(0.7, 1.3, 0.45); ear.position.set(x, 0.5, 0.22); g.add(ear);
  }
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.02, 6, 12), toon(0xc0392b));
  collar.rotation.x = Math.PI / 2; collar.position.set(0, 0.34, 0.2); g.add(collar);
  const legs: THREE.Object3D[] = [];
  for (const [x, z] of [[0.1, 0.14], [-0.1, 0.14], [0.1, -0.14], [-0.1, -0.14]] as [number, number][]) {
    const leg = new THREE.Group();
    leg.position.set(x, 0.22, z);
    const mesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.12, 3, 5), fur);
    mesh.position.y = -0.1; leg.add(mesh); g.add(leg); legs.push(leg);
  }
  const tail = new THREE.Group();
  tail.position.set(0, 0.36, -0.28);
  const tailMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.03, 0.28, 3, 5), fur);
  tailMesh.rotation.x = 1.2; tailMesh.position.set(0, 0.1, -0.12); tail.add(tailMesh); g.add(tail);
  g.userData.legs = legs;
  g.userData.tail = tail;
  g.scale.setScalar(1.45);
  g.traverse(o => { if ((o as THREE.Mesh).isMesh) o.castShadow = true; });
  g.name = 'kai';
  return g;
}
