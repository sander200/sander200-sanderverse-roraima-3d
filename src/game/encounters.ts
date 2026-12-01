import * as THREE from 'three';
import { heightAt } from '../world/terrain';
import { getLang } from '../i18n';
import enc from '../i18n/enc.json';
import type { PlayerController } from '../player/controller';
import type { DayPhase, WeatherState } from '../world/weather';

type Lang = 'pt' | 'es' | 'en';
type Look = 'visitor' | 'visitorf' | 'guide' | 'worker' | 'boss' | 'irregular' | 'local';
type Zone = 'lagoon' | 'river' | 'savanna' | 'summit' | 'canyon' | 'camp';

interface Line { label: string; line: string }
interface Pack {
  who: string;
  open: string;
  a: Line;
  b: Line;
  c?: Line;
}

interface Def {
  id: string;
  look: Look;
  extras?: Look[];
  zones: Zone[];
  strict?: boolean;
  day?: boolean;
  night?: boolean;
  rain?: 'prefer' | 'avoid';
  weight: number;
  prop?: 'litter' | 'tarp';
}

const DEFS: Def[] = [
  { id: 'lost', look: 'visitor', zones: ['savanna', 'summit', 'canyon'], day: true, weight: 1.1 },
  { id: 'photo', look: 'visitorf', zones: ['river', 'lagoon'], day: true, rain: 'avoid', weight: 1 },
  { id: 'pack', look: 'visitor', zones: ['savanna', 'lagoon', 'canyon'], day: true, weight: 1 },
  { id: 'tour', look: 'guide', extras: ['visitor', 'visitorf'], zones: ['lagoon'], day: true, rain: 'avoid', weight: 0.9 },
  { id: 'litter', look: 'visitor', zones: ['lagoon', 'camp'], day: true, weight: 0.85, prop: 'litter' },
  { id: 'worker', look: 'worker', zones: ['river', 'canyon'], strict: true, rain: 'prefer', weight: 0.8, prop: 'tarp' },
  { id: 'boss', look: 'boss', zones: ['river'], strict: true, rain: 'avoid', weight: 0.35 },
  { id: 'check', look: 'irregular', extras: ['irregular'], zones: ['savanna', 'canyon'], strict: true, night: true, weight: 0.7 },
  { id: 'extort', look: 'irregular', extras: ['visitor'], zones: ['savanna', 'lagoon'], strict: true, night: true, weight: 0.55 },
  { id: 'recruit', look: 'irregular', zones: ['canyon', 'savanna'], strict: true, night: true, weight: 0.45 },
  { id: 'weather', look: 'local', zones: ['camp', 'lagoon', 'canyon'], rain: 'prefer', weight: 0.7 },
  { id: 'money', look: 'local', zones: ['camp', 'lagoon'], weight: 0.65 },
  { id: 'family', look: 'local', zones: ['camp', 'lagoon'], weight: 0.65 },
  { id: 'football', look: 'local', zones: ['camp', 'lagoon', 'savanna'], day: true, weight: 0.55 },
  { id: 'food', look: 'local', zones: ['camp', 'lagoon'], weight: 0.6 },
  { id: 'rumor', look: 'local', zones: ['camp', 'lagoon', 'savanna'], weight: 0.85 },
  { id: 'tourism', look: 'local', zones: ['lagoon', 'savanna'], day: true, weight: 0.6 },
  { id: 'pemon', look: 'local', zones: ['camp', 'lagoon', 'savanna'], weight: 0.7 },
];

const DAY: DayPhase[] = ['manana', 'mediodia', 'tarde'];
const NIGHT: DayPhase[] = ['atardecer', 'crepusculo', 'amanecer'];

const SHIRT: Record<Look, string> = {
  visitor: '#3d6e8a',
  visitorf: '#c45b6a',
  guide: '#3f6b45',
  worker: '#6e6a62',
  boss: '#2a2420',
  irregular: '#3e4a32',
  local: '#d9c7a2',
};

function personTexture(look: Look) {
  const c = document.createElement('canvas');
  c.width = 160;
  c.height = 320;
  const g = c.getContext('2d')!;
  g.clearRect(0, 0, 160, 320);
  g.fillStyle = look === 'boss' ? '#1c1a18' : '#4a4038';
  g.fillRect(58, 200, 16, 96);
  g.fillRect(86, 200, 16, 96);
  g.fillStyle = SHIRT[look];
  g.fillRect(46, 112, 68, 96);
  g.fillStyle = '#c48a62';
  g.beginPath();
  g.ellipse(80, 88, 22, 26, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#241c18';
  g.beginPath();
  g.ellipse(80, 74, 23, 14, 0, Math.PI, 0);
  g.fill();
  if (look === 'visitor' || look === 'guide') {
    g.fillStyle = look === 'guide' ? '#e2d08a' : '#1d4e89';
    g.fillRect(52, 54, 56, 12);
    g.fillRect(46, 64, 68, 6);
  }
  if (look === 'irregular') {
    g.fillStyle = '#6a1f2a';
    g.fillRect(58, 98, 44, 14);
  }
  if (look === 'boss') {
    g.fillStyle = '#111';
    g.fillRect(60, 86, 40, 8);
  }
  if (look === 'visitorf') {
    g.fillStyle = '#222';
    g.fillRect(112, 146, 20, 12);
  }
  if (look === 'local') {
    g.fillStyle = '#f4edd4';
    g.beginPath();
    g.arc(80, 156, 5, 0, Math.PI * 2);
    g.fill();
  }
  if (look === 'worker') {
    g.fillStyle = '#2c2824';
    g.fillRect(52, 286, 26, 10);
    g.fillRect(82, 286, 26, 10);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makePerson(look: Look, tex: THREE.Texture) {
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.2, side: THREE.DoubleSide, toneMapped: false });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 1.55), mat);
  mesh.position.y = 0.78;
  mesh.userData.look = look;
  return mesh;
}

function packOf(id: string): Pack | null {
  const lang = (getLang() in enc ? getLang() : 'pt') as Lang;
  const bag = (enc as Record<Lang, Record<string, Pack>>)[lang];
  return bag[id] ?? (enc.pt as Record<string, Pack>)[id] ?? null;
}

export function zoneAt(x: number, z: number): Zone {
  if (z < -40 || (z < 40 && x < 140 && x > -20)) return 'river';
  if (Math.hypot(x - 280, z - 400) < 70) return 'summit';
  if (Math.hypot(x + 78, z - 150) < 48) return 'canyon';
  if (z > 420 && x > -80 && x < 40) return 'camp';
  if (Math.hypot(x, z - 330) < 110 || Math.hypot(x - 78, z - 294) < 36) return 'lagoon';
  return 'savanna';
}

function dry(x: number, z: number) {
  const h = heightAt(x, z);
  if (h > 0.65 && h < 12) return { x, z, y: h };
  for (let r = 2; r <= 16; r += 2) {
    for (let a = 0; a < 8; a++) {
      const ang = (a / 8) * Math.PI * 2;
      const nx = x + Math.sin(ang) * r;
      const nz = z + Math.cos(ang) * r;
      const nh = heightAt(nx, nz);
      if (nh > 0.65 && nh < 12) return { x: nx, z: nz, y: nh };
    }
  }
  return { x, z, y: Math.max(0.8, h) };
}

export function buildEncounters() {
  const group = new THREE.Group();
  group.name = 'encontros';
  const textures = new Map<Look, THREE.Texture>();
  const tex = (look: Look) => {
    let t = textures.get(look);
    if (!t) { t = personTexture(look); textures.set(look, t); }
    return t;
  };
  let active: { id: string; left: number; anchor: THREE.Vector3; people: THREE.Object3D[]; busy: boolean } | null = null;
  let wait = 28 + Math.random() * 20;
  const cool = new Map<string, number>();
  const promptBox = { text: null as string | null };

  function clear() {
    if (!active) return;
    for (const p of active.people) group.remove(p);
    active = null;
    promptBox.text = null;
  }

  function spawn(id: string, x: number, z: number) {
    const def = DEFS.find(d => d.id === id);
    if (!def) return false;
    clear();
    const spot = dry(x, z);
    const people: THREE.Object3D[] = [];
    const looks = [def.look, ...(def.extras ?? [])];
    looks.forEach((look, i) => {
      const mesh = makePerson(look, tex(look));
      mesh.position.set(spot.x + i * 0.85, spot.y, spot.z + (i % 2) * 0.4);
      group.add(mesh);
      people.push(mesh);
    });
    if (def.prop === 'litter') {
      for (let i = 0; i < 3; i++) {
        const can = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.16, 6), new THREE.MeshBasicMaterial({ color: 0xd8d2c8 }));
        can.position.set(spot.x + 0.4 + i * 0.25, spot.y + 0.08, spot.z + 0.7);
        group.add(can);
        people.push(can);
      }
    }
    if (def.prop === 'tarp') {
      const tarp = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.7, 1.1), new THREE.MeshBasicMaterial({ color: 0x6a5438 }));
      tarp.position.set(spot.x - 1.3, spot.y + 0.35, spot.z + 0.4);
      group.add(tarp);
      people.push(tarp);
    }
    active = { id, left: 52, anchor: new THREE.Vector3(spot.x, spot.y, spot.z), people, busy: false };
    cool.set(id, 240);
    return true;
  }

  function weight(def: Def, zone: Zone, phase: DayPhase, rain: boolean) {
    let w = def.weight;
    if (def.zones.includes(zone)) w *= 1;
    else if (def.strict) return 0;
    else w *= 0.15;
    if (def.day) w *= DAY.includes(phase) ? 1.35 : 0.3;
    if (def.night) w *= NIGHT.includes(phase) ? 1.7 : 0.28;
    if (def.rain === 'prefer') w *= rain ? 1.8 : 0.75;
    if (def.rain === 'avoid') w *= rain ? 0.2 : 1;
    if ((cool.get(def.id) ?? 0) > 0) return 0;
    return w;
  }

  function update(dt: number, player: PlayerController, phase: DayPhase, weather: WeatherState, playing: boolean) {
    for (const [id, t] of cool) cool.set(id, Math.max(0, t - dt));
    if (active) {
      if (active.busy) {
        const away = Math.hypot(player.pos.x - active.anchor.x, player.pos.z - active.anchor.z);
        if (away > 8) clear();
      } else active.left -= dt;
      for (const p of active.people) {
        if (p instanceof THREE.Mesh && p.userData.look) {
          p.rotation.y = Math.atan2(player.pos.x - p.position.x, player.pos.z - p.position.z);
        }
      }
      const d = Math.hypot(player.pos.x - active.anchor.x, player.pos.z - active.anchor.z);
      const data = packOf(active.id);
      promptBox.text = !active.busy && d < 2.7 && data ? data.who : null;
      if (active.left <= 0) clear();
    } else promptBox.text = null;
    if (!playing || active) return;
    wait -= dt;
    if (wait > 0) return;
    wait = 46 + Math.random() * 36;
    const zone = zoneAt(player.pos.x, player.pos.z);
    const rain = weather === 'lluvia';
    let total = 0;
    const rolls: { def: Def; w: number }[] = [];
    for (const def of DEFS) {
      const w = weight(def, zone, phase, rain);
      if (w <= 0) continue;
      rolls.push({ def, w });
      total += w;
    }
    if (total <= 0) return;
    let r = Math.random() * total;
    let pick = rolls[0].def;
    for (const row of rolls) {
      r -= row.w;
      if (r <= 0) { pick = row.def; break; }
    }
    const ahead = 10 + Math.random() * 4;
    spawn(pick.id, player.pos.x + Math.sin(player.yaw) * ahead, player.pos.z + Math.cos(player.yaw) * ahead);
  }

  function talk(): { id: string; who: string; open: string; voiceOpen: string; options: { id: string; label: string }[] } | null {
    if (!active || active.busy) return null;
    const data = packOf(active.id);
    if (!data) return null;
    active.busy = true;
    promptBox.text = null;
    const options = (['a', 'b', 'c'] as const)
      .filter(k => data[k])
      .map(k => ({ id: k, label: data[k]!.label }));
    return { id: active.id, who: data.who, open: data.open, voiceOpen: `enc.${active.id}.open`, options };
  }

  function near(x: number, z: number) {
    if (!active || active.busy) return false;
    return Math.hypot(x - active.anchor.x, z - active.anchor.z) < 2.7;
  }

  function dismiss() { clear(); }

  return {
    group,
    get prompt() { return promptBox.text; },
    update,
    talk,
    near,
    dismiss,
    spawn,
    get id() { return active?.id ?? null; },
  };
}

export type Encounters = ReturnType<typeof buildEncounters>;
