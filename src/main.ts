import '@fontsource/cinzel/600.css';
import '@fontsource/cinzel/700.css';
import '@fontsource/montserrat/400.css';
import '@fontsource/montserrat/600.css';
import '@fontsource/montserrat/700.css';
import './style.css';
import * as THREE from 'three';
import { buildTerrain, buildMapImage, heightAt, distToRiver, mesaInfo, rampInfo } from './world/terrain';
import { buildSummit, SUMMIT, inChasm } from './world/summit';
import { buildSabana } from './world/sabana';
import { buildWater } from './world/water';
import { HazardDirector } from './game/hazards';
import { CD } from './player/controller';
import { makeSplash } from './world/splash';
import { buildSky, buildClouds, buildWallMist, animateClouds , buildGroundFog, makeHeightTexture } from './world/sky';
import { buildBirds } from './world/birds';
import { getQuality, setQuality, qualitySettings, isTouch, getControlMode, setControlMode, type ControlMode } from './game/quality';
import { TouchControls } from './ui/touch';
import { initPWA } from './ui/pwa';
import { buildWaterfall } from './world/waterfall';
import { buildVegetation } from './world/vegetation';
import { buildExpedition } from './world/expedition';
import { Rain } from './world/rain';
import { MESAS, POI, LAGUNA, WATER_Y , WORLD_SIZE } from './world/layout';
import { buildAttractions, tickAttractions, attractionHere, ATTRACTIONS } from './world/landmarks';
import { buildFreeRoam, hintsOn, setHints, hintOnce } from './game/freeroam';
import { bootLang, getLang, introLines, langChosen, tx } from './i18n';
import { loadVoicePrefs, setVoiceVolume, speak } from './game/voices';
import { mountShell, openLangPick, openRights, openSettings } from './ui/settings';
import { ensureStory, tracker, tickStory, currentFocus, onTalk, choose, onPlace, onClue, onKaiPlay, onTrash, onHarm, onTraveler, onEncounter, scareMul, aggroOf, kaiHelps, groupSlow, tintFor, iconFor, routineFor, moodOf, debugSetMood, debugAdvance, openBoysChoice } from './game/story';
import { buildEncounters } from './game/encounters';
import { buildVillage } from './world/village';
import { createSwimKit } from './game/swim';
import { buildCuriara } from './player/sander';
import { loadSpriteCast, type SpriteActor } from './player/billboard';
import { PlayerController } from './player/controller';
import { CameraRig } from './player/camera';
import { Input } from './game/input';
import { CrystalPuzzle } from './game/puzzle';
import { Ambience } from './game/audio';
import { loadSave, newSave, writeSave, clearSave, objectiveId, exportForNextChapter, type SaveData } from './game/state';
import { GALLERY, OUTFITS, MAIN_MISSION, DIALOGUES, CONTROLS, TOUCH_HELP, JOURNAL_ENTRIES } from './data/content';
import { HUD } from './ui/hud';
import { createSaltoAngelZones } from './world/cinematics';
import { DynamicWeather } from './world/weather';
import { buildInteractiveFlora } from './world/flora';
import { buildTepuyFauna } from './world/fauna';
import { buildClimateZones } from './world/climateZones';
import { PhotoModeController } from './game/photomode';
import { AchievementSystem } from './game/achievements';
import { SituationalCommentSystem } from './game/situational';
import { ContextualHintSystem } from './game/hints';
import { toonifyScene } from './player/toon';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector(s) as T;
const params = new URLSearchParams(location.search);

// ---------- Render ----------
const canvas = $<HTMLCanvasElement>('#game');
const QUALITY = getQuality();
const Q = qualitySettings(QUALITY);
let touchActive = isTouch();
const renderer = new THREE.WebGLRenderer({ canvas, antialias: Q.antialias, preserveDrawingBuffer: params.has('shot'), powerPreference: 'high-performance' });
renderer.setPixelRatio(Q.pixelRatio);
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = QUALITY === 'alta' ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 1.0;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 4000);
// paleta inspirada en fotos reales de la Gran Sabana: sabana verde, tepuyes azul-grisáceos en la bruma, cielo plateado
const FOG = new THREE.Color(0xd8d0c4);
scene.fog = new THREE.Fog(FOG, 120, Q.far);

const sunDir = new THREE.Vector3(0.5, 0.62, 0.3).normalize(); // tarde con nubes altas
const sun = new THREE.DirectionalLight(0xffe2b4, 2.65);
sun.castShadow = true;
sun.shadow.mapSize.set(Q.shadows, Q.shadows);
Object.assign(sun.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, near: 1, far: 400 });
sun.shadow.bias = -0.0005;
scene.add(sun, sun.target);
const hemi = new THREE.HemisphereLight(0xf0dcc4, 0x4e6840, 1.15);
scene.add(hemi);

const sky = buildSky(sunDir); scene.add(sky.mesh);
const terrain = buildTerrain(Q.terrainSeg); scene.add(terrain);
const water = buildWater(QUALITY === 'alta' ? 72 : 40); scene.add(water.mesh);
water.uniforms.uSunDir.value.copy(sunDir);
water.uniforms.uH.value = makeHeightTexture(heightAt, WORLD_SIZE);
const vegetation = buildVegetation(7, Q.vegetation); scene.add(vegetation.group);
const clouds = buildClouds(MESAS.map(m => ({ x: m.x, z: m.z, y: m.h - 10, r: Math.max(m.rx, m.rz) * 1.05 })));
scene.add(clouds);
const wallMist = buildWallMist(MESAS, QUALITY === 'alta' ? 20 : 10); scene.add(wallMist.group);
const groundFog = buildGroundFog(scene, QUALITY === 'alta' ? 4 : 2, new THREE.Color(0xdfe6ea), heightAt, WORLD_SIZE);
const birds = buildBirds(QUALITY === 'alta' ? 14 : 8); scene.add(birds.mesh);
const rain = new Rain(Q.rain); scene.add(rain.mesh);

// Salto Ángel: localizar la pared sur del Auyantepuy en x = waterfallX
const fx = POI.waterfallX;
let wallZ = -300;
for (let z = -330; z < -150; z += 0.5) { if (heightAt(fx, z) < MESAS[0].h - 25) { wallZ = z - 1; break; } }
const fallTop = heightAt(fx, wallZ - 6);
const fall = buildWaterfall(fx, wallZ, fallTop, WATER_Y - 1, Q.mist);
scene.add(fall.group);
const summit = buildSummit(Q.vegetation); scene.add(summit.group);
toonifyScene(scene, QUALITY === 'alta');
const sabana = buildSabana(QUALITY); scene.add(sabana.group);
const flora = buildInteractiveFlora(QUALITY); scene.add(flora.group);
const fauna = buildTepuyFauna(QUALITY); scene.add(fauna.group);
const climateZones = buildClimateZones(QUALITY); scene.add(climateZones.group);

// postproceso: brillo suave (bloom) solo en calidad alta
let composer: EffectComposer | null = null;
if (QUALITY === 'alta') {
  composer = new EffectComposer(renderer);
  composer.setPixelRatio(Q.pixelRatio);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(window.innerWidth / 2, window.innerHeight / 2), 0.35, 0.6, 0.86));
  composer.addPass(new OutputPass());
}

// ---------- Actores ----------
const input = new Input(canvas);
const hud = new HUD();
const audio = new Ambience();
const touch = new TouchControls(input);
touch.show(false);
touch.onFirstTouch = () => { audio.start(); audio.resume(); };
initPWA((msg, ms) => hud.toast(msg, ms));
$('#dialogue .hint').textContent = 'Toque para pular · fecha sozinho';
const syncControlUI = () => {
  $('#dialogue .hint').textContent = 'Toque para pular · fecha sozinho';
  $('#pc-keys-bar').hidden = touchActive || mode !== 'play';
  touch.show(touchActive && mode === 'play');
};
let save: SaveData = loadSave() ?? newSave();
save.flags ??= {}; save.choices ??= []; save.journal ??= []; save.photos ??= []; save.achievements ??= []; save.relics ??= []; save.trials ??= [];
ensureStory(save);
const expedition = buildExpedition();
scene.add(expedition.group);
expedition.syncFound(save.relics, save.trials);
const saltoAngelZones = createSaltoAngelZones(fx, wallZ, fallTop);
const weather = new DynamicWeather();
const situational = new SituationalCommentSystem((line) => { hud.kaComment(line); });
const hints = new ContextualHintSystem();
hud.onDismissHint = () => { hints.dismiss(45); hud.contextHint(null); };
hud.onHintPulse = () => { triggerExplorerPulse(); };
const _camFwd = new THREE.Vector3();

const attractions = buildAttractions(QUALITY);
scene.add(attractions.group);
const roam = buildFreeRoam(QUALITY);
scene.add(roam.group);
const encounters = buildEncounters();
scene.add(encounters.group);
const village = buildVillage();
scene.add(village.group);
const swim = createSwimKit();
scene.add(swim.pile);
const moodIcons = new Map<string, THREE.Sprite>();
let swimSheet: THREE.Texture | null = null;
let poloSheet: THREE.Texture | null = null;
function moodBadge(emoji: string) {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 64;
  const g = c.getContext('2d')!;
  g.font = '48px sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(emoji, 32, 34);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
  sp.scale.set(0.55, 0.55, 1);
  sp.position.y = 2.15;
  return sp;
}
function paintMood(id: string, actor?: { tint: THREE.Color; root: THREE.Object3D }) {
  const mood = moodOf(save, id);
  if (actor) actor.tint.setHex(tintFor(mood));
  const icon = moodIcons.get(id);
  if (!icon) return;
  const next = iconFor(mood);
  if (icon.userData.emoji !== next) {
    icon.userData.emoji = next;
    const map = (icon.material as THREE.SpriteMaterial).map as THREE.CanvasTexture;
    const ctx = (map.image as HTMLCanvasElement).getContext('2d')!;
    ctx.clearRect(0, 0, 64, 64);
    ctx.font = '48px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(next, 32, 34);
    map.needsUpdate = true;
  }
}
const player = new PlayerController(POI.start.x, POI.start.z);
player.blockers = [...summit.blockers, ...sabana.blockers, ...attractions.blockers]; player.hazard = inChasm;
const hero = new THREE.Group();
hero.name = 'sander-sprite';
scene.add(hero);
const splash = makeSplash(scene);
const kaiPrev = new THREE.Vector2(-30, 430);
const sprites: {
  sander?: SpriteActor;
  nayara?: SpriteActor;
  ramon?: SpriteActor;
  kai?: SpriteActor;
  camp: SpriteActor[];
} = { camp: [] };
let lastHealth = 100;

const rig = new CameraRig(camera);
rig.yaw = Math.atan2(LAGUNA.x - POI.start.x, LAGUNA.z - 60 - POI.start.z);

const placeAt = (o: THREE.Object3D, x: number, z: number, faceX?: number, faceZ?: number) => {
  o.position.set(x, heightAt(x, z), z);
  if (faceX !== undefined && faceZ !== undefined) o.rotation.y = Math.atan2(faceX - x, faceZ - z);
};
const campCast: { id: string; name: string; line: string; x: number; z: number; faceX: number; faceZ: number }[] = [
  { id: 'luna', name: 'Luna', line: 'Eu anoto tudo, Sander. Se a neblina fechar, o diário lembra o caminho.', x: -48, z: 450, faceX: POI.start.x, faceZ: POI.start.z },
  { id: 'montiel', name: 'Montiel', line: 'Dra. Montiel na escuta. O rádio pega melhor longe da parede do tepui.', x: -40, z: 450, faceX: POI.start.x, faceZ: POI.start.z },
  { id: 'ernesto', name: 'Ernesto', line: 'Ernesto aqui. O pulso aponta o que ainda não fotografamos.', x: -32, z: 450, faceX: POI.start.x, faceZ: POI.start.z },
  { id: 'caiman', name: 'Caimán', line: 'Caimán não corre, mas também não deixa ninguém para trás.', x: -48, z: 457, faceX: POI.start.x, faceZ: POI.start.z },
  { id: 'krim', name: 'Krim', line: 'Krim quer ver a cachoeira de perto. Sem correr na borda!', x: -40, z: 457, faceX: POI.start.x, faceZ: POI.start.z },
  { id: 'lucha', name: 'Lucha', line: 'Lucha diz que o tepui escuta. Pede licença antes de subir.', x: -32, z: 457, faceX: POI.start.x, faceZ: POI.start.z },
];
const nayaraPos = new THREE.Vector3(POI.nayara.x, heightAt(POI.nayara.x, POI.nayara.z), POI.nayara.z);
const ramonPos = new THREE.Vector3(POI.abuelo.x, heightAt(POI.abuelo.x, POI.abuelo.z), POI.abuelo.z);
const campActors = new Map<string, SpriteActor>();

const canoe = buildCuriara(); scene.add(canoe);
/** Empurra a curiara para água funda o bastante para flutuar, perto da margem. */
function floatCanoeNear(x: number, z: number) {
  const dirx = LAGUNA.x - x, dirz = LAGUNA.z - z;
  const len = Math.hypot(dirx, dirz) || 1;
  let best = { x, z };
  // recua da água funda até a curiara ficar logo depois da margem
  for (let s = 0; s <= 24; s += 0.7) {
    const px = x - (dirx / len) * s, pz = z - (dirz / len) * s;
    const h = heightAt(px, pz);
    if (h < -1.05 && h > -1.7) best = { x: px, z: pz };
    if (h > -0.4) break;
  }
  return best;
}
function nearCanoe(x: number, z: number) {
  return hullEllipse(x, z) < 3.4 || Math.hypot(x - canoeState.x, z - canoeState.z) < 9.5;
}
const canoeSpawn = floatCanoeNear(POI.canoeStart.x, POI.canoeStart.z);
const canoeState = { x: canoeSpawn.x, z: canoeSpawn.z, yaw: Math.atan2(LAGUNA.x - canoeSpawn.x, LAGUNA.z - canoeSpawn.z), speed: 0, inside: false };
{
  const pier = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: 0x8a5a32, roughness: 0.8 });
  const len = Math.max(4, Math.hypot(POI.canoeStart.x - canoeState.x, POI.canoeStart.z - canoeState.z));
  const deck = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.1, len), wood);
  deck.position.set((POI.canoeStart.x + canoeState.x) / 2, 0.28, (POI.canoeStart.z + canoeState.z) / 2);
  deck.rotation.y = Math.atan2(canoeState.x - POI.canoeStart.x, canoeState.z - POI.canoeStart.z);
  pier.add(deck);
  scene.add(pier);
}
const dockMarks = [
  { name: 'Embarcadero — Laguna de Canaima', x: POI.canoeStart.x, z: POI.canoeStart.z + 8, land: { x: POI.start.x + 10, z: POI.start.z - 4 } },
  { name: 'Embarcadero — Isla Ratón', x: POI.isla.x, z: POI.isla.z, land: POI.islaLand },
];
// postes de embarcadero
for (const d of dockMarks) {
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 3, 6), new THREE.MeshStandardMaterial({ color: 0x4a3020 }));
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.5), new THREE.MeshStandardMaterial({ color: 0xc9a227, side: THREE.DoubleSide }));
  flag.position.set(0.4, 1.2, 0); post.add(flag);
  post.position.set(d.land.x, heightAt(d.land.x, d.land.z) + 1.2, d.land.z); scene.add(post);
}

const puzzle = new CrystalPuzzle(104, -150);
scene.add(puzzle.group);

// coleccionables: un brillo suave + figura
const collectibles = GALLERY.map(g => {
  const grp = new THREE.Group();
  const glow = new THREE.Mesh(new THREE.SphereGeometry(0.35, 12, 8), new THREE.MeshBasicMaterial({ color: g.color, transparent: true, opacity: 0.9 }));
  const halo = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.62, 24), new THREE.MeshBasicMaterial({ color: 0xffe9b0, side: THREE.DoubleSide, transparent: true, opacity: 0.7 }));
  halo.rotation.x = -Math.PI / 2; halo.position.y = -0.7;
  grp.add(glow, halo);
  placeAt(grp, g.pos.x, g.pos.z); grp.position.y += 0.9;
  grp.visible = !save.gallery.includes(g.id);
  scene.add(grp);
  return { g, grp };
});
// cantimplora en el campamento
const canteen = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.4, 10), new THREE.MeshStandardMaterial({ color: 0x3f6e8a, metalness: 0.4 }));
placeAt(canteen, POI.start.x + 3, POI.start.z + 2); canteen.position.y += 0.25; canteen.visible = !save.inventory.cantimplora; scene.add(canteen);

// baliza del objetivo: columna de luz + rombo flotante (visible de lejos)
const beacon = new THREE.Group();
const beaconBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 60, 10, 1, true),
  new THREE.MeshBasicMaterial({ color: 0xffe2a0, transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
beaconBeam.position.y = 30;
const beaconGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.6, 0), new THREE.MeshBasicMaterial({ color: 0xf3d79a }));
beaconGem.position.y = 3.2;
beacon.add(beaconBeam, beaconGem); scene.add(beacon);
const hazards = new HazardDirector(QUALITY, (msg, ms) => hud.toast(msg, ms ?? 3200));
scene.add(hazards.group);
loadSpriteCast(QUALITY).then(cast => {
  const put = (id: string, x: number, z: number, faceX: number, faceZ: number) => {
    const actor = cast.make(id);
    actor.root.position.set(x, heightAt(x, z), z);
    actor.facing = Math.atan2(faceX - x, faceZ - z);
    scene.add(actor.root);
    return actor;
  };
  sprites.sander = cast.make('sander');
  hero.add(sprites.sander.root);
  new THREE.TextureLoader().load('./sprites/sander-sheet.png', tex => {
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.generateMipmaps = true;
    poloSheet = tex;
  });
  new THREE.TextureLoader().load('./sprites/sander-swim.png', tex => {
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.generateMipmaps = true;
    tex.anisotropy = 4;
    swimSheet = tex;
  });
  sprites.nayara = put('nayara', nayaraPos.x, nayaraPos.z, POI.start.x, POI.start.z);
  sprites.ramon = put('ramon', ramonPos.x, ramonPos.z, fx, wallZ);
  const badge = (id: string, root: THREE.Object3D) => {
    const sp = moodBadge(iconFor(moodOf(save, id)));
    sp.userData.emoji = iconFor(moodOf(save, id));
    root.add(sp);
    moodIcons.set(id, sp);
  };
  badge('nayara', sprites.nayara.root);
  badge('ramon', sprites.ramon.root);
  badge('sander', sprites.sander.root);
  for (const c of campCast) {
    const actor = put(c.id, c.x, c.z, c.faceX, c.faceZ);
    campActors.set(c.id, actor);
    badge(c.id, actor.root);
  }
  sprites.kai = cast.make('kai');
  hazards.kaiAnchor.add(sprites.kai.root);
  badge('kai', sprites.kai.root);
}).catch(err => console.error('sprites', err));
let itemCd = 0;
let abilityCd = 0;

function hullEllipse(x: number, z: number) {
  const dx = x - canoeState.x, dz = z - canoeState.z;
  const fx = Math.sin(canoeState.yaw), fz = Math.cos(canoeState.yaw);
  const rx = Math.cos(canoeState.yaw), rz = -Math.sin(canoeState.yaw);
  const localF = dx * fx + dz * fz;
  const localR = dx * rx + dz * rz;
  return (localR * localR) / (1.45 * 1.45) + (localF * localF) / (4.15 * 4.15);
}
function nearestShore(x: number, z: number) {
  let best: { x: number; z: number } | null = null;
  let bd = 18;
  for (let a = 0; a < 16; a++) {
    const ang = (a / 16) * Math.PI * 2;
    for (const r of [4, 7, 11, 15]) {
      const lx = x + Math.sin(ang) * r, lz = z + Math.cos(ang) * r;
      const h = heightAt(lx, lz);
      if (h > 0.35 && h < 5 && r < bd) { best = { x: lx, z: lz }; bd = r; }
    }
  }
  for (const d of dockMarks) {
    const dd = Math.hypot(d.x - x, d.z - z);
    if (dd < bd + 4) { best = d.land; bd = dd; }
  }
  return best;
}

// ---------- Estado de juego ----------
type Mode = 'menu' | 'cine' | 'play' | 'pause' | 'panel' | 'dialogue' | 'foto' | 'fin';
let mode: Mode = 'menu';
let panelReturnMode: Mode = 'play';
let elapsed = 0;
let safePos = new THREE.Vector3(POI.start.x, heightAt(POI.start.x, POI.start.z), POI.start.z); let safeTimer = 0; let creatureTimer = 45; let creatureOff = 0;
let sens = 0.0025;
let lastLoc = '';
let saveTimer = 0;
const outfit = () => OUTFITS.find(o => o.id === save.outfit) ?? OUTFITS[0];
const persist = () => writeSave(save);

function updateDiaryButtons() {
  const count = (save.journal ?? []).length;
  const label = count > 0 ? `Diario de Viaje (${count})` : 'Diario de Viaje';
  $('#btn-travel-diary').textContent = label;
  $('#btn-pause-diary').textContent = label;
}

function recordJournal(id: string, silent = false) {
  const def = JOURNAL_ENTRIES[id];
  if (!def) return;
  save.journal ??= [];
  if (save.journal.some(e => e.id === def.id)) return;
  save.journal.push({
    id: def.id,
    location: def.location,
    title: def.title,
    reflection: def.reflection,
    objectiveId: def.objectiveId,
    category: def.category,
    recordedAt: new Date().toISOString(),
  });
  persist();
  updateDiaryButtons();
  if (hud.panelOpen) hud.renderPanelTab(save);
  if (!silent) {
    const tag = def.category === 'poi' ? '🧭 Diario de Viaje' : '📖 Diario de Viaje';
    hud.toast(`${tag}: <b>${def.title}</b> (${def.location})`, 4600);
  }
}

const ZONE_TO_JOURNAL: Record<string, string> = {
  'Laguna de Canaima': 'inicio',
  'Río Carrao': 'poi_carrao',
  'Río Churún': 'poi_churun',
  'Mirador Laime': 'poi_mirador',
  'La Rampa': 'poi_rampa',
  'Cima del Auyantepuy': 'poi_cima',
  'Valle de los Cristales': 'poi_cristales',
  'Ruinas del Wazacá': 'poi_wazaca',
};

function applyOutfit() { /* o Sander do jogo é o sprite oficial da polo */ }
applyOutfit();
updateDiaryButtons();
hud.onOutfit = id => { save.outfit = id; applyOutfit(); persist(); hud.toast(`Vestimenta: <b>${outfit().name}</b>`); };
hud.onDeletePhoto = id => { save.photos = (save.photos ?? []).filter(p => p.id !== id); persist(); };
hud.setMapImage(buildMapImage(256));

const achievements = new AchievementSystem(
  (ach) => {
    hud.achievement(ach);
    audio.chime(true);
    persist();
  },
  (zName) => {
    hud.location(zName);
    hud.toast(`🧭 Descubriste: <b>${zName}</b>`, 4600);
    if (zName.includes('Aldea')) recordJournal('poi_aldea');
    else if (zName.includes('Poza')) recordJournal('poi_poza');
    else if (zName.includes('Orquídeas')) recordJournal('poi_orquideas');
  },
);

const photoMode = new PhotoModeController(renderer, scene, camera, Q.pixelRatio);
photoMode.getLocationName = () => zoneName(player.pos.x, player.pos.z) || 'Parque Nacional Canaima';
photoMode.onDragLook = (dx, dy) => {
  rig.yaw -= dx * sens;
  rig.pitch = THREE.MathUtils.clamp(rig.pitch + dy * sens, -0.6, 1.2);
};
photoMode.onCapture = (photo) => {
  save.photos ??= [];
  save.photos.push(photo);
  if (save.photos.length > 18) save.photos.shift();
  persist();
  flashPhoto();
  audio.chime();
  hud.toast(`📷 Foto guardada en la Galería (<b>${photo.filterName}</b>)`, 4200);
  achievements.unlock(save, 'fotografo_tepuy');
};
function enterPhotoMode() {
  rig.enterPhoto();
  mode = 'foto';
  input.unlock();
  photoMode.show(true);
  hud.show(false);
  touch.show(false);
  $('#pc-keys-bar').hidden = true;
}
function exitPhotoMode() {
  photoMode.show(false);
  rig.mode = canoeState.inside ? 'curiara' : 'hombro';
  mode = 'play';
  hud.show(true);
  syncControlUI();
}
photoMode.onExit = exitPhotoMode;

function advanceObjective(id: string) {
  if (objectiveId(save) !== id || save.objective >= MAIN_MISSION.objectives.length) return;
  save.objective++;
  recordJournal(id);
  const achMap: Record<string, string> = {
    hablar_nayara: 'primer_paso',
    navegar: 'navegante',
    enigma: 'luz_mawari',
    rampa: 'techo_mundo',
    despertar: 'umbral_cap4',
  };
  if (achMap[id]) achievements.unlock(save, achMap[id]);
  persist();
  refreshQuest();
  audio.chime(true);
}

/** escena de historia que ocurre una sola vez por partida */
function beat(key: string, done?: () => void) {
  if (save.seen.includes(key)) return false;
  save.seen.push(key); persist();
  talk(key, done);
  return true;
}
function talk(key: string, done?: () => void) {
  mode = 'dialogue'; input.unlock();
  const lines = (DIALOGUES[key] ?? []).map((line, i) => ({
    who: line.who,
    text: tx(`dlg.${key}.${i}`, line.text),
    voiceId: `dlg.${key}.${i}`,
  }));
  hud.dialogue(lines, () => { mode = 'play'; done?.(); });
}

/** decisión que cambia la historia (se guarda para el próximo capítulo) */
function decide(id: string, who: string, prompt: string, opts: { label: string; set: () => void; then?: string }[], done?: () => void) {
  if (save.flags[id] !== undefined) { done?.(); return; }
  mode = 'dialogue'; input.unlock();
  hud.choice(who, prompt, opts.map(o => o.label), i => {
    const o = opts[i]; save.flags[id] = i; save.choices.push({ id, label: o.label }); o.set(); persist(); audio.chime();
    hud.toast('⚖️ Tu decisión cambiará lo que viene…', 3500);
    if (o.then) talk(o.then, done); else { mode = 'play'; done?.(); }
  });
}
const F = (k: string) => save.flags[k];
function carryCrystal(on: boolean) {
  player.load = on ? 1 : 0;
  crystalLight.visible = on;
  if (on) summit.lightCrystal.visible = false;
}
const crystalLight = new THREE.PointLight(0xffd9a0, 6, 22, 1.6); crystalLight.visible = false; scene.add(crystalLight);

function awaken(kind: string) {
  save.flags.despertar = kind; persist();
  advanceObjective('despertar');
  if (kind === 'colocar') carryCrystal(false);
  audio.chime(true); audio.thunder(true);
  const W = SUMMIT.wazaca;
  const wy = heightAt(W.x, W.z);
  summit.beamMat.uniforms.uPower.value = 3;
  ((summit.glyphMat as any).__toon ?? summit.glyphMat).emissiveIntensity = 1.4;
  // desenlace imprevisible: pesos según tus decisiones + azar
  const w = {
    mineros: 1 + (F('mineros_alerta') ? 2 : 0) + (F('nayaraTrust') === 'recela' ? 1.5 : 0),
    criatura: 1 + (F('cristal') === 'tomado' ? 2 : 0) + (F('permiso') === false ? 1.5 : 0) + (kind === 'quedar' || kind === 'tocar' ? 1 : 0),
    voz: 1 + (F('permiso') === true ? 1.5 : 0) + (F('nayaraTrust') === 'confia' ? 1 : 0) + (F('montiel') === 'aliada' ? 0.5 : 0),
  };
  const tot = w.mineros + w.criatura + w.voz; let rr = Math.random() * tot;
  const variant = (rr -= w.mineros) < 0 ? 'mineros' : (rr -= w.criatura) < 0 ? 'criatura' : 'voz';
  save.flags.final = variant; persist();
  if (variant === 'mineros') { summit.heli.visible = true; summit.heli.position.set(W.x - SUMMIT.dir.x * 40, wy + 30, W.z - SUMMIT.dir.y * 40); summit.heli.lookAt(player.pos); }
  if (variant === 'criatura') summit.showCreature(true, 'rise');
  if (variant === 'voz') audio.radioStatic(2);
  rig.playRail(
    [camera.position.clone(), new THREE.Vector3(player.pos.x - SUMMIT.dir.x * 18, player.pos.y + 10, player.pos.z - SUMMIT.dir.y * 18)],
    [new THREE.Vector3(W.x, wy + 20, W.z), new THREE.Vector3(W.x, wy + (variant === 'criatura' ? 45 : 25), W.z)],
    5, () => { rig.mode = 'hombro'; talk('final_' + variant, () => showCliffhanger(variant)); });
  mode = 'cine'; $('#cine-bars').hidden = false;
}
function showCliffhanger(variant: string) {
  exportForNextChapter(save);
  mode = 'fin'; input.unlock(); $('#cine-bars').hidden = true;
  const extra = Math.random() < 0.4 ? (variant !== 'criatura' ? '<p><i>Y entre las nubes, algo enorme abre un ojo dorado…</i></p>' : '<p><i>A lo lejos, un rotor corta la niebla.</i></p>') : '';
  const txt: Record<string, string> = {
    mineros: 'Un helicóptero de los mineros sale de la niebla y su reflector te encuentra junto al Wazacá.',
    criatura: 'El guardián de las nubes se alza sobre el abismo. Te ha visto.',
    voz: 'La radio de tu papá cobra vida. Su voz… viva. Y una advertencia cortada a la mitad.',
  };
  const tc = $('#title-card'); tc.hidden = false;
  tc.innerHTML = `<img src="./logo.svg" style="width:200px"/><h1>Capítulo III — Kerepakupai Vená</h1>
    <p>${txt[variant]}</p>${extra}
    <div class="tbc">Continuará en el próximo capítulo…</div>
    <div class="choices-log"><b>Tus decisiones</b> (cambiarán el Capítulo IV):<br>${save.choices.map(c => '• ' + c.label).join('<br>')}</div>
    <button id="btn-keep" class="primary">Seguir explorando</button>`;
  $('#btn-keep').onclick = () => { tc.hidden = true; mode = 'play'; summit.showCreature(false); };
}

function collect(id: string) {
  if (save.gallery.includes(id)) return;
  save.gallery.push(id);
  const g = GALLERY.find(x => x.id === id)!;
  hud.toast(`📷 Hallazgo fotografiado: <b>${g.name}</b>`);
  audio.chime();
  flashPhoto();
  if (save.gallery.length === 1) hud.toast('A primeira foto fica na galeria.', 2800);
  if (save.gallery.length >= 4) {
    if (save.gallery.length === 4) hud.toast('🏅 Meta de galería cumplida. Desbloqueada: <b>Franela Vinotinto</b>', 6000);
    achievements.unlock(save, 'solo_fotos');
  }
  refreshQuest();
  persist();
}

puzzle.onSolved = () => {
  save.puzzleSolved = true; persist();
  fall.rainbow.visible = true;
  hud.toast('As pedras acendem e um arco abre na queda.', 4200);
};
if (save.puzzleSolved) { fall.rainbow.visible = true; (fall.rainbowMat.uniforms.uA.value = 1); puzzle.restoreSolved(); }

function flashPhoto() {
  const f = document.createElement('div'); f.className = 'photo-flash'; document.body.appendChild(f);
  setTimeout(() => f.remove(), 450);
}

// ---------- Interacciones ----------
const canteenMax = () => (save.flags.cantimplora_plus ? 5 : 3);
interface Interactable { label: () => string; shortLabel?: () => string; pos: () => THREE.Vector3; r: number; ok: () => boolean; act: () => void; }
function refreshQuest() { tickStory(save); hud.quest(tracker(save)); }
function arcMark(id: string): { x: number; z: number } | undefined {
  const camp = campCast.find(c => c.id === id);
  if (camp) return camp;
  if (id === 'nayara') return POI.nayara;
  if (id === 'ramon') return POI.abuelo;
  if (id === 'kai') return { x: -30, z: 430 };
  if (id === 'meninos' || id === 'sander') return { x: village.boys.x, z: village.boys.z };
  const place = ATTRACTIONS.find(a => a.id === id);
  return place ? { x: place.x, z: place.z } : undefined;
}
function sayPerson(id: string) {
  const r = onTalk(save, id);
  if (r.text) void speak(r.voiceId, r.text.replace(/<[^>]+>/g, ' '));
  if (r.choice) hud.offer(r.who, r.text, r.options, opt => {
    const res = choose(save, id, opt);
    hud.toast(`<b>${r.who}</b> — ${res.text}`, 4600);
    if (res.voiceId) void speak(res.voiceId, res.text.replace(/<[^>]+>/g, ' '));
    persist(); refreshQuest();
  });
  else if (r.text) { hud.toast(`<b>${r.who}</b> — ${r.text}`, 4600); persist(); refreshQuest(); }
}
const interactables: Interactable[] = [
  { label: () => 'Falar com <b>Nayara</b>', shortLabel: () => 'Nayara', pos: () => nayaraPos, r: 3, ok: () => !canoeState.inside,
    act: () => sayPerson('nayara') },
  { label: () => 'Falar com <b>Ramón</b>', shortLabel: () => 'Ramón', pos: () => ramonPos, r: 3, ok: () => !canoeState.inside,
    act: () => sayPerson('ramon') },
  { label: () => 'Pegar o <b>cristal de luz</b>', shortLabel: () => 'Cristal', pos: () => summit.lightCrystal.position, r: 3, ok: () => summit.lightCrystal.visible && player.load <= 0,
    act: () => { save.flags.cristal = 'tomado'; carryCrystal(true); persist(); hud.toast(onHarm(save, 'crystal'), 4200); refreshQuest(); } },
  { label: () => 'Olhar o <b>altar do Wazacá</b>', shortLabel: () => 'Altar', pos: () => summit.altar.position, r: 3.5, ok: () => !F('despertar'),
    act: () => hud.toast('O altar pulsa na luz. O parque continua aberto ao redor.', 3600) },
  { label: () => 'Usar la <b>escalera de cuerda</b> (atajo)', shortLabel: () => 'Subir', pos: () => new THREE.Vector3(summit.ladderBottom.x, heightAt(summit.ladderBottom.x, summit.ladderBottom.z), summit.ladderBottom.z), r: 4, ok: () => !!F('escalera'),
    act: () => { const p = SUMMIT.rampTop; player.pos.set(p.x, heightAt(p.x, p.z), p.z); player.vel.set(0, 0, 0); hud.toast('Subes por la escalera de cuerda hasta la cima.'); } },
  { label: () => 'Bajar por la <b>escalera de cuerda</b>', shortLabel: () => 'Bajar', pos: () => new THREE.Vector3(SUMMIT.ladderTop.x, heightAt(SUMMIT.ladderTop.x, SUMMIT.ladderTop.z), SUMMIT.ladderTop.z), r: 3, ok: () => !!F('escalera'),
    act: () => { const p = summit.ladderBottom; player.pos.set(p.x, heightAt(p.x, p.z), p.z); player.vel.set(0, 0, 0); hud.toast('Bajas por la escalera de cuerda.'); } },
  { label: () => 'Subir a la <b>curiara</b>', shortLabel: () => 'Embarcar', pos: () => canoe.position, r: 11, ok: () => !canoeState.inside && nearCanoe(player.pos.x, player.pos.z),
    act: () => enterCanoe() },
  ...campCast.map(c => ({
    label: () => `Hablar con <b>${c.name}</b>`, shortLabel: () => c.name,
    pos: () => campActors.get(c.id)?.root.position ?? new THREE.Vector3(c.x, heightAt(c.x, c.z), c.z),
    r: 2.6, ok: () => !canoeState.inside,
    act: () => sayPerson(c.id),
  })),
  { label: () => 'Recoger <b>cantimplora</b>', shortLabel: () => 'Agua', pos: () => canteen.position, r: 2.2, ok: () => !save.inventory.cantimplora,
    act: () => { save.inventory.cantimplora = 1; save.inventory.agua = canteenMax(); canteen.visible = false; persist(); hud.toast(touchActive ? 'Cantimplora en la mochila. Pulsa <b>💧</b> para beber.' : 'Cantimplora en la mochila. Tecla <b>1</b> para beber.'); } },
  ...puzzle.crystals.map((c, i) => ({
    label: () => `Girar <b>Piedra de Mawari ${i + 1}</b>`, shortLabel: () => 'Girar', pos: () => c.pos, r: 2.4,
    ok: () => !puzzle.solved, act: () => puzzle.rotate(i),
  })),
  ...collectibles.map(c => ({
    label: () => `Fotografiar: <b>${c.g.name}</b>`, shortLabel: () => 'Foto', pos: () => c.grp.position, r: 2.6,
    ok: () => !save.gallery.includes(c.g.id), act: () => { c.grp.visible = false; collect(c.g.id); },
  })),
  ...expedition.relicNodes.map(r => ({
    label: () => r.def.repeatableRest && save.relics.includes(r.def.id) ? `Descansar en <b>${r.def.title}</b>` : `Examinar pista: <b>${r.def.title}</b>`,
    shortLabel: () => (r.def.repeatableRest && save.relics.includes(r.def.id) ? 'Fogón' : 'Pista'),
    pos: () => r.mesh.position,
    r: 3.1,
    ok: () => !canoeState.inside && (r.def.repeatableRest ? true : !save.relics.includes(r.def.id)),
    act: () => {
      const firstTime = !save.relics.includes(r.def.id);
      if (r.def.repeatableRest) {
        player.stamina = outfit().stats.staminaMax;
        if (save.inventory.cantimplora) save.inventory.agua = canteenMax();
        audio.chime();
        if (!firstTime) { persist(); hud.toast('🔥 Descansas junto al fogón pemón: resistencia y cantimplora al máximo.'); return; }
      }
      if (firstTime) {
        save.relics.push(r.def.id);
        if (r.def.upgradeCanteen) {
          save.flags.cantimplora_plus = true;
          save.inventory.cantimplora = 1;
          save.inventory.agua = 5;
          canteen.visible = false;
        }
        expedition.syncFound(save.relics, save.trials);
        recordJournal(r.def.journalId);
        if (save.relics.length >= 3) achievements.unlock(save, 'buscador_pistas');
        persist();
        audio.chime(true);
      }
      const line = r.def.dialogue[0];
      if (line) hud.toast(`<b>${line.who}</b> — ${line.text}`, 4200);
    },
  })),
  { label: () => 'Falar com <b>Teresa</b>', shortLabel: () => 'Teresa', pos: () => new THREE.Vector3(village.elder.x, heightAt(village.elder.x, village.elder.z), village.elder.z), r: 2.4, ok: () => !canoeState.inside,
    act: () => hud.toast(save.flags.naturezaFerida ? '<b>Teresa</b> — A pedra foi apertada. Hoje eu não te ajudo.' : '<b>Teresa</b> — A água é a fonte da vida. Kerepakupai Vená é o nome do salto. A terra se escuta.', 5200) },
  { label: () => 'Falar com <b>Marcos</b>', shortLabel: () => 'Marcos', pos: () => new THREE.Vector3(village.guide.x, heightAt(village.guide.x, village.guide.z), village.guide.z), r: 2.4, ok: () => !canoeState.inside,
    act: () => hud.offer('Marcos', 'A curiara da aldeia é uma só. Eu conheço o meio do rio se a Nayara não puder.', [
      { id: 'guia', label: 'Pedir que ele guie, devagar' },
      { id: 'nao', label: 'Seguir sem ele' },
    ], id => {
      if (id === 'guia') { save.flags.guia = true; save.flags.grupoLento = true; hud.toast('Marcos vem. O grupo anda menos. A família fica com a outra beira.', 4200); }
      else hud.toast('Marcos fica. A canoa da casa não pode sumir também.', 3600);
      persist();
    }) },
  { label: () => 'Chamar <b>os meninos</b>', shortLabel: () => 'Meninos', pos: () => new THREE.Vector3(village.boys.x, heightAt(village.boys.x, village.boys.z), village.boys.z), r: 3.2, ok: () => !canoeState.inside && !save.flags.boysEnd,
    act: () => {
      const note = onPlace(save, 'kavak');
      const said = note ?? tx('end.hold', 'Dois meninos sentados na pedra. Estão inteiros, com medo e fome.');
      hud.toast(said, 5200);
      const endId = typeof save.flags.boysEnd === 'string' ? `end.${save.flags.boysEnd}` : 'end.hold';
      void speak(endId, said.replace(/<[^>]+>/g, ' '));
      if (openBoysChoice(save)) sayPerson('meninos');
      persist(); refreshQuest();
    } },
  ...village.clues.map(cl => ({
    label: () => 'Olhar a <b>pista</b>', shortLabel: () => 'Pista',
    pos: () => cl.mesh.position, r: 2.2,
    ok: () => !cl.taken,
    act: () => { cl.taken = true; cl.mesh.visible = false; const note = onClue(save, cl.id); if (note) { hud.toast(note, 5200); void speak(`clue.${cl.id}`, note.replace(/<[^>]+>/g, ' ')); } persist(); refreshQuest(); },
  })),
  ...village.trash.map(can => ({
    label: () => 'Recolher <b>lixo</b>', shortLabel: () => 'Lixo',
    pos: () => can.position, r: 1.8,
    ok: () => can.visible,
    act: () => { can.visible = false; hud.toast(onTrash(save), 3200); persist(); refreshQuest(); },
  })),
  { label: () => 'A pedra da aldeia', shortLabel: () => 'Pedra', pos: () => new THREE.Vector3(village.rock.x, heightAt(village.rock.x, village.rock.z), village.rock.z), r: 2, ok: () => !save.flags.pedraFeita,
    act: () => hud.offer('Pedra', 'A pedra está lisa.', [
      { id: 'deixar', label: 'Deixar como está' },
      { id: 'marcar', label: 'Riscar as iniciais' },
    ], id => {
      save.flags.pedraFeita = true;
      hud.toast(id === 'marcar' ? onHarm(save, 'rock') : 'A pedra continua lisa.', 4200);
      persist(); refreshQuest();
    }) },
  { label: () => 'A planta da beira', shortLabel: () => 'Planta', pos: () => new THREE.Vector3(village.plant.x, heightAt(village.plant.x, village.plant.z), village.plant.z), r: 1.8, ok: () => !save.flags.plantaFeita,
    act: () => hud.offer('Planta', 'Ela está viva, com raiz.', [
      { id: 'deixar', label: 'Deixar a planta' },
      { id: 'arrancar', label: 'Arrancar' },
    ], id => {
      save.flags.plantaFeita = true;
      hud.toast(id === 'arrancar' ? onHarm(save, 'plant') : 'A planta fica.', 3600);
      persist(); refreshQuest();
    }) },
  { label: () => 'Atalho do viajante', shortLabel: () => 'Atalho', pos: () => new THREE.Vector3(village.shortcutFrom.x, heightAt(village.shortcutFrom.x, village.shortcutFrom.z), village.shortcutFrom.z), r: 2.2, ok: () => !!save.flags.atalho,
    act: () => { player.pos.set(village.shortcutTo.x, heightAt(village.shortcutTo.x, village.shortcutTo.z), village.shortcutTo.z); hud.toast('O atalho devolve você à beira do acampamento.', 2800); } },
  ...expedition.trialStarts.map(ts => ({
    label: () => `${save.trials.includes(ts.def.id) ? 'Repetir' : 'Iniciar'} Prueba de Luz: <b>${ts.def.name}</b>`,
    shortLabel: () => 'Prueba',
    pos: () => ts.mesh.position,
    r: 3.3,
    ok: () => !canoeState.inside && !expedition.activeTrial,
    act: () => {
      player.stamina = outfit().stats.staminaMax;
      expedition.startTrial(ts.def);
      audio.chime(true);
      hud.toast(`⚡ <b>${ts.def.name}</b>: ¡cruza los ${ts.def.rings.length} aros dorados en ${ts.def.timeLimit}s!`, 4600);
    },
  })),
];

function triggerExplorerPulse() {
  expedition.triggerPulse(player.pos);
  audio.chime();
  // Buscar el punto de interés sin descubrir más cercano (reliquia, prueba, hallazgo o misión)
  const candidates: { name: string; x: number; z: number }[] = [];
  for (const r of expedition.relicNodes) {
    if (!save.relics.includes(r.def.id)) candidates.push({ name: `Pista · ${r.def.title}`, x: r.def.x, z: r.def.z });
  }
  for (const tr of expedition.trialStarts) {
    if (!save.trials.includes(tr.def.id)) candidates.push({ name: `Prueba de Luz · ${tr.def.name}`, x: tr.def.start.x, z: tr.def.start.z });
  }
  for (const c of collectibles) {
    if (!save.gallery.includes(c.g.id)) candidates.push({ name: `Hallazgo · ${c.g.name}`, x: c.g.pos.x, z: c.g.pos.z });
  }
  if (!candidates.length) {
    hud.toast('🧭 Pulso de Ernesto: ¡has descubierto todas las pistas, pruebas y hallazgos de esta zona!', 4200);
    return;
  }
  let best = candidates[0], bestD = Infinity;
  for (const it of candidates) {
    const d = Math.hypot(it.x - player.pos.x, it.z - player.pos.z);
    if (d < bestD) { best = it; bestD = d; }
  }
  const ang = Math.atan2(best.x - player.pos.x, -(best.z - player.pos.z));
  const dirs = ['Norte', 'Noreste', 'Este', 'Sureste', 'Sur', 'Suroeste', 'Oeste', 'Noroeste'];
  const idx = ((Math.round(ang / (Math.PI / 4)) % 8) + 8) % 8;
  hud.toast(`🧭 Pulso de Ernesto: <b>${best.name}</b> a <b>${Math.round(bestD)} m</b> (${dirs[idx]})`, 4800);
}

function toggleClothes() {
  if (swim.trunks) {
    if (!swim.near(player.pos.x, player.pos.z) && (player.swimming || player.wading)) {
      hud.toast('A polo ficou na areia. Volte até a pilha para vestir.', 2800);
      return;
    }
    if (swim.near(player.pos.x, player.pos.z) || !player.swimming) {
      swim.wear();
      if (poloSheet) sprites.sander?.setSheet(poloSheet);
      hud.toast('Polo e bermuda de volta. O calção continua por baixo.', 2800);
    }
    return;
  }
  if (!(player.swimming || player.wading)) {
    hud.toast('Entre na água para deixar a roupa na beira.', 2600);
    return;
  }
  swim.drop(player.pos.x, player.pos.z);
  if (swimSheet) sprites.sander?.setSheet(swimSheet);
  hud.toast('A polo e a bermuda ficam na areia. O calção fica.', 3200);
}
function enterCanoe() {
  if (canoeState.inside) return;
  if (!nearCanoe(player.pos.x, player.pos.z)) {
    hud.toast('Chegue mais perto da curiara para embarcar.');
    return;
  }
  canoeState.inside = true; rig.mode = 'curiara'; rig.yaw = canoeState.yaw;
  player.vel.set(0, 0, 0);
  player.sitting = false;
  touch.setCanoe(true);
  hintOnce(save.seen, 'curiara', 'O remo segue o movimento. Desce em qualquer margem.', hud.toast.bind(hud));
}
function exitCanoe() {
  const land = nearestShore(canoeState.x, canoeState.z);
  if (!land) { hud.toast('Aproxima a curiara da margem para descer.'); return; }
  const isla = Math.hypot(canoeState.x - POI.isla.x, canoeState.z - POI.isla.z) < 22;
  canoeState.inside = false; canoeState.speed = 0; rig.mode = 'hombro'; touch.setCanoe(false);
  player.pos.set(land.x, heightAt(land.x, land.z), land.z);
  player.vel.set(0, 0, 0);
  if (isla) { hud.location('Isla Ratón'); recordJournal('poi_isla'); }
}
touch.onContext = (kind, down) => {
  if (kind === 'board' && down) enterCanoe();
  else if (kind === 'disembark' && down) exitCanoe();
  else if (kind === 'climb') player.forceClimb = down;
  else if (kind === 'swim') input.hold('ShiftLeft', down);
};

// ---------- Menús ----------
const showScreen = (id: string, v: boolean) => { $(id).hidden = !v; };
const INTRO_AT = [0, 8, 16, 26, 34];
const INTRO_DUR = 40;
let introClock = -1;
let introLineIdx = -1;
function introPaths() {
  const L = LAGUNA;
  return {
    cams: [
      new THREE.Vector3(210, 250, -30),
      new THREE.Vector3(fx + 58, 100, wallZ + 170),
      new THREE.Vector3(L.x + 78, 34, L.z + 55),
      new THREE.Vector3(POI.start.x + 7, 4.4, POI.start.z + 10),
    ],
    looks: [
      new THREE.Vector3(60, 150, -390),
      new THREE.Vector3(fx, Math.max(18, fallTop * 0.42), wallZ),
      new THREE.Vector3(L.x, 2, L.z - 30),
      new THREE.Vector3(POI.start.x, 1.6, POI.start.z),
    ],
  };
}
function showIntroLine(elapsed: number) {
  const lines = introLines();
  const card = $('#intro-card');
  let idx = 0;
  INTRO_AT.forEach((at, i) => { if (elapsed >= at) idx = i; });
  const html = lines[Math.min(idx, lines.length - 1)] ?? lines[0];
  card.hidden = false;
  const kick = card.querySelector('.kicker')!;
  kick.textContent = idx === 0 ? '' : 'Sanderverse';
  card.querySelector('.line')!.innerHTML = html;
  card.querySelector('.skip')!.textContent = tSkip();
  if (idx !== introLineIdx) {
    introLineIdx = idx;
    void speak(`intro.${idx}`, html.replace(/<[^>]+>/g, ' '));
  }
}
function tSkip() {
  return getLang() === 'es' ? 'Toca para saltar' : getLang() === 'en' ? 'Tap to skip' : 'Toque para pular';
}
function showLogoReveal(done: () => void, hold = params.has('fast') ? 180 : 4200) {
  const el = $('#logo-reveal');
  el.hidden = false;
  const img = el.querySelector('img') as HTMLImageElement;
  img.style.animation = 'none';
  void img.offsetWidth;
  img.style.animation = '';
  setTimeout(() => { el.hidden = true; done(); }, hold);
}
function playIntro(done: () => void) {
  const path = introPaths();
  showScreen('#menu', false);
  hud.show(false);
  touch.show(false);
  $('#pc-keys-bar').hidden = true;
  $('#cine-bars').hidden = false;
  introClock = 0;
  showIntroLine(0);
  audio.start();
  audio.cueMoment('intro');
  mode = 'cine';
  rig.playRail(path.cams, path.looks, params.has('fast') ? 0.35 : INTRO_DUR, () => {
    const watched = introClock >= 32;
    introClock = -1;
    introLineIdx = -1;
    $('#intro-card').hidden = true;
    $('#cine-bars').hidden = true;
    if (watched && !params.has('fast')) showLogoReveal(done);
    else done();
  });
}
function startGame(fresh: boolean) {
  if (fresh) {
    clearSave(); save = newSave(); updateDiaryButtons(); collectibles.forEach(c => (c.grp.visible = true)); canteen.visible = true;
    expedition.cancelTrial(); expedition.syncFound(save.relics, save.trials);
    puzzle.reset(); fall.rainbow.visible = false; fall.rainbowMat.uniforms.uA.value = 0;
    player.pos.set(POI.start.x, heightAt(POI.start.x, POI.start.z), POI.start.z);
    const spawned = floatCanoeNear(POI.canoeStart.x, POI.canoeStart.z);
    Object.assign(canoeState, { x: spawned.x, z: spawned.z, yaw: Math.atan2(LAGUNA.x - spawned.x, LAGUNA.z - spawned.z), speed: 0, inside: false });
  } else restorePosition();
  hints.reset();
  hud.contextHint(null);
  expedition.syncFound(save.relics, save.trials);
  applyOutfit();
  summit.ladder.visible = !!F('escalera');
  summit.lightCrystal.visible = F('cristal') !== 'tomado';
  carryCrystal(F('cristal') === 'tomado' && !F('despertar'));
  summit.heli.visible = false; summit.showCreature(false);
  summit.beamMat.uniforms.uPower.value = F('despertar') ? 3 : 1;
  showScreen('#menu', false);
  audio.start(); audio.setVolume(Number(($('#vol') as HTMLInputElement).value));
  refreshQuest();
  const skipIntro = params.has('autostart') || params.has('fast') || params.has('shot');
  const firstIntro = fresh && !skipIntro;
  if (params.has('cine') || firstIntro) {
    playIntro(() => {
      if (!save.seen.includes('intro-vista')) { save.seen.push('intro-vista'); persist(); }
      beginPlay();
    });
  } else beginPlay();
}
function restorePosition() {
  const p = save.pos;
  if (!p) return;
  Object.assign(canoeState, { ...p.canoe, speed: 0 });
  player.pos.set(p.x, heightAt(p.x, p.z), p.z); player.yaw = p.yaw; rig.yaw = p.canoe.inside ? p.canoe.yaw : p.yaw;
  touch.setCanoe(p.canoe.inside);
}
function savePosition() {
  if (mode === 'menu') return;
  save.pos = { x: player.pos.x, z: player.pos.z, yaw: player.yaw, canoe: { x: canoeState.x, z: canoeState.z, yaw: canoeState.yaw, inside: canoeState.inside } };
  persist();
}
function beginPlay() {
  $('#cine-bars').hidden = true; rig.mode = canoeState.inside ? 'curiara' : 'hombro';
  mode = 'play'; hud.show(true); refreshQuest(); syncControlUI();
  lastLoc = zoneName(player.pos.x, player.pos.z);
  hud.location(lastLoc || 'Parque Nacional Canaima');
  recordJournal('inicio', true);
  const before = save.seen.length;
  hintOnce(save.seen, 'open', 'O parque é livre. Ande, nade, suba e reme a curiara. Toque na dica para fechar. Dicas na pausa.', (html, ms) => hud.toast(html, ms));
  if (save.seen.length !== before) persist();
}
$('#btn-start').onclick = () => startGame(true);
$('#btn-intro').onclick = () => {
  audio.start();
  playIntro(() => {
    mode = 'menu';
    hud.show(false);
    touch.show(false);
    showScreen('#menu', true);
  });
};
$('#btn-continue').hidden = !loadSave();
$('#btn-continue').onclick = () => startGame(false);
$('#btn-travel-diary').onclick = () => { showScreen('#menu', false); openPanel('diario', 'menu'); };
$('#btn-anime-gallery').onclick = () => { showScreen('#menu', false); openPanel('galeria', 'menu'); };
$('#btn-controls').onclick = () => alertBox('Controles', (touchActive ? TOUCH_HELP : CONTROLS).map(([k, d]) => `<b>${k}</b> — ${d}`).join('<br>'));
$('#btn-credits').onclick = () => alertBox('Créditos', 'Concepto y protagonista: <b>Sander</b>.<br>Versión 100% 3D optimizada para Web, móvil e iPhone (PWA) con Three.js + Vite + TypeScript.<br>Inspirado en la geografía real del Parque Nacional Canaima y la cultura pemón.');
$('#btn-resume').onclick = () => resume();
$('#btn-pause-diary').onclick = () => { showScreen('#pause', false); openPanel('diario', 'pause'); };
$('#btn-panel').onclick = () => { showScreen('#pause', false); openPanel(); };
const tBtn = $('#btn-time-cycle');
const syncTimeBtn = () => { tBtn.textContent = `Ciclo atmosférico: ${weather.getTimeBadge()} ↻`; };
syncTimeBtn();
tBtn.onclick = () => {
  const next = weather.advancePhase();
  syncTimeBtn();
  hud.toast(`${next.icon} Ciclo atmosférico: <b>${next.label}</b>`, 3200);
};
const ctrlBtn = $('#btn-ctrl-mode');
const ctrlLabels: Record<ControlMode, string> = { auto: 'Automático', touch: 'Táctil (móvil)', keyboard: 'Teclado (PC)' };
const syncCtrlBtn = () => { ctrlBtn.textContent = `Controles: ${ctrlLabels[getControlMode()]}`; };
syncCtrlBtn();
ctrlBtn.onclick = () => {
  const order: ControlMode[] = ['auto', 'touch', 'keyboard'];
  const next = order[(order.indexOf(getControlMode()) + 1) % order.length];
  setControlMode(next);
  touchActive = isTouch();
  syncCtrlBtn();
  syncControlUI();
  hud.toast(`🎮 Modo de controles: <b>${ctrlLabels[next]}</b>`, 2800);
};
$('#pc-keys-toggle').onclick = () => $('#pc-keys-bar').classList.toggle('collapsed');
$('#btn-portrait-ok').onclick = () => document.body.classList.add('allow-portrait');
$('#btn-menu').onclick = () => { savePosition(); showScreen('#pause', false); hud.show(false); touch.show(false); $('#pc-keys-bar').hidden = true; mode = 'menu'; updateDiaryButtons(); showScreen('#menu', true); $('#btn-continue').hidden = false; };
const qBtn = $('#btn-quality');
qBtn.textContent = `Gráficos: ${QUALITY === 'alta' ? 'Alta' : 'Baja (rápido)'}`;
qBtn.onclick = () => { savePosition(); setQuality(QUALITY === 'alta' ? 'baja' : 'alta'); location.reload(); };
const mBtn = $('#btn-music');
const musicPref = localStorage.getItem('sanderverse:musica') !== 'no';
audio.setMusic(musicPref); mBtn.textContent = `Música: ${musicPref ? 'Sí' : 'No'}`;
mBtn.onclick = () => { const on = !audio.musicOn; audio.setMusic(on); localStorage.setItem('sanderverse:musica', on ? 'si' : 'no'); mBtn.textContent = `Música: ${on ? 'Sí' : 'No'}`; };
const musicVol = $('#music-vol') as HTMLInputElement;
try {
  const savedVol = localStorage.getItem('sanderverse:music-bus');
  if (savedVol !== null) musicVol.value = savedVol;
} catch { /* */ }
audio.setMusicVolume(Number(musicVol.value || '1'));
bootLang();
loadVoicePrefs();
mountShell({
  onMusic: v => { musicVol.value = String(v); audio.setMusicVolume(v); },
  onEffects: v => { ($('#vol') as HTMLInputElement).value = String(v); audio.setVolume(v); },
  music: () => audio.musicLevel,
  effects: () => audio.effectsLevel,
  replayIntro: () => {
    audio.start();
    playIntro(() => { mode = 'menu'; hud.show(false); touch.show(false); showScreen('#menu', true); });
  },
});
if (!langChosen() && !params.has('autostart') && !params.has('shot')) openLangPick();
const voiceVol = $('#voice-vol') as HTMLInputElement;
voiceVol.oninput = () => setVoiceVolume(Number(voiceVol.value));
musicVol.oninput = () => audio.setMusicVolume(Number(musicVol.value));
const hBtn = $('#btn-hints');
const syncHints = () => { hBtn.textContent = `Dicas: ${hintsOn() ? 'Sim' : 'Não'}`; };
syncHints();
hBtn.onclick = () => { setHints(!hintsOn()); syncHints(); };
$('#prompt').addEventListener('pointerdown', e => { e.preventDefault(); input.tap('KeyE'); });
$('#cine-bars').addEventListener('pointerdown', () => { if (mode === 'cine') rig.skipRail(); });
canvas.addEventListener('pointerdown', () => { if (mode === 'cine' && touchActive) rig.skipRail(); });
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { savePosition(); audio.suspend(); if (mode === 'play') pause(); }
  else if (mode !== 'menu') audio.resume();
});
window.addEventListener('pagehide', savePosition);
$('#btn-reset').onclick = () => { clearSave(); location.reload(); };
($('#sens') as HTMLInputElement).oninput = e => { sens = Number((e.target as HTMLInputElement).value); };
($('#vol') as HTMLInputElement).oninput = e => audio.setVolume(Number((e.target as HTMLInputElement).value));
$('#panel-close').onclick = () => closePanel();
canvas.addEventListener('click', () => { if (mode === 'play' && !touchActive) input.lock(); });

function alertBox(title: string, html: string) {
  const tc = $('#title-card'); tc.hidden = false;
  tc.innerHTML = `<h1>${title}</h1><p>${html}</p><button class="primary" id="tc-ok">Volver</button>`;
  $('#tc-ok').onclick = () => (tc.hidden = true);
}
function pause() { mode = 'pause'; input.unlock(); syncTimeBtn(); syncCtrlBtn(); updateDiaryButtons(); touch.show(false); $('#pc-keys-bar').hidden = true; showScreen('#pause', true); savePosition(); }
function resume() { showScreen('#pause', false); mode = 'play'; audio.resume(); syncControlUI(); }
function openPanel(tab?: string, returnTo: Mode = 'play') { panelReturnMode = returnTo; mode = 'panel'; input.unlock(); touch.show(false); $('#pc-keys-bar').hidden = true; hud.openPanel(save, tab); }
function closePanel() {
  hud.closePanel();
  mode = panelReturnMode;
  if (panelReturnMode === 'menu') { updateDiaryButtons(); showScreen('#menu', true); }
  else if (panelReturnMode === 'pause') showScreen('#pause', true);
  else syncControlUI();
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  composer?.setSize(window.innerWidth, window.innerHeight);
  photoMode.resize(window.innerWidth, window.innerHeight);
});

// ---------- Bucle ----------
const clock = new THREE.Clock();
function zoneName(x: number, z: number) {
  const place = attractionHere(x, z);
  if (place) return place.name;
  if (rampInfo(x, z).d < 7) return 'La Rampa';
  if (Math.hypot(x - SUMMIT.wazaca.x, z - SUMMIT.wazaca.z) < 35) return 'Ruinas del Wazacá';
  if (Math.hypot(x - SUMMIT.crystals.x, z - SUMMIT.crystals.z) < 25) return 'Valle de los Cristales';
  if (heightAt(x, z) > 165) return 'Cima del Auyantepuy';
  if (Math.hypot(x - LAGUNA.x, z - LAGUNA.z) < 130) return 'Laguna de Canaima';
  if (Math.hypot(x - 104, z + 150) < 45) return 'Mirador Laime';
  if (z < 0 && z > -140 && distToRiver(x, z) < 40) return 'Río Churún';
  if (distToRiver(x, z) < 40) return 'Río Carrao';
  return '';
}

function tick() {
  const dt = Math.min(clock.getDelta(), 0.05);
  elapsed += dt;
  const t = elapsed;

  // atajos globales
  if (input.hit('Escape')) {
    if (mode === 'play') pause(); else if (mode === 'pause') resume();
    else if (mode === 'panel') closePanel();
    else if (mode === 'foto') exitPhotoMode();
  }
  if (introClock >= 0) { introClock += dt; showIntroLine(introClock); }
  if (mode === 'cine' && (input.hit('Space') || input.hit('Enter') || input.hit('Escape'))) rig.skipRail();
  audio.duckEpic(hud.dialogueOpen || hud.offerOpen);
  if (mode === 'dialogue' && hud.choiceOpen) { for (let k = 0; k < 3; k++) if (input.hit('Digit' + (k + 1)) || input.hit('Numpad' + (k + 1))) hud.pick(k); }
  else if (mode === 'dialogue' && (input.hit('KeyE') || input.hit('Space') || input.hit('Enter'))) hud.advance();
  if ((mode === 'play' || mode === 'panel') && (input.hit('Tab') || input.hit('KeyI'))) {
    if (mode === 'panel') closePanel(); else openPanel();
  }
  if ((mode === 'play' || mode === 'panel') && input.hit('KeyJ')) {
    if (mode === 'panel') closePanel(); else openPanel('diario');
  }
  if (mode === 'play' && input.hit('KeyQ') && abilityCd <= 0) { abilityCd = CD.ability; triggerExplorerPulse(); }
  if (mode === 'play' && hud.offerOpen) {
    for (let k = 0; k < 3; k++) if (input.hit('Digit' + (k + 1)) || input.hit('Numpad' + (k + 1))) hud.pickOfferIndex(k);
  }
  if (mode === 'play' && input.hit('KeyM')) hud.showMap = !hud.showMap;
  if (mode === 'play' && input.hit('KeyU')) toggleClothes();
  if (mode === 'play' && !canoeState.inside && input.hit('KeyV')) player.sitting = !player.sitting;
  if (mode === 'play' && input.hit('KeyG')) player.emote = 1.15;
  if (mode === 'play' && input.hit('KeyT')) {
    const next = weather.advancePhase();
    syncTimeBtn();
    hud.toast(`${next.icon} Ciclo atmosférico: <b>${next.label}</b>`, 3200);
  }
  if ((mode === 'play' || mode === 'foto') && input.hit('KeyP')) {
    if (mode === 'foto') exitPhotoMode();
    else enterPhotoMode();
  }
  if (mode === 'foto' && (input.hit('KeyC') || input.hit('Space'))) photoMode.capture();

  // ciclo atmosférico (amanecer a atardecer) y clima dinámico sincronizado con lluvia y niebla en los tepuyes
  const onSummit = player.pos.y > 150;
  weather.update(
    {
      fog: scene.fog as THREE.Fog,
      sun,
      sunDir,
      hemi,
      skyUniforms: sky.uniforms,
      waterUniforms: water.uniforms,
      groundFog,
      wallMist,
      rain,
      vaporTint: climateZones.setAtmosphereTint,
      farBase: Q.far,
    },
    {
      dt,
      elapsed: t,
      playerY: player.pos.y,
      carryingCrystal: F('cristal') === 'tomado' && player.load > 0,
      hasPermission: F('permiso') === true,
      isPlaying: mode === 'play',
      onWeatherChange: (next, summitNow, crystalStorm) => {
        const msgs = {
          sol: '☀️ El cielo se abre sobre los tepuyes.',
          nublado: '☁️ Nubes densas cubren el Auyantepuy.',
          niebla: summitNow ? '🌫️ La niebla se traga la cima: busca el haz de luz.' : '🌫️ Baja la neblina entre los tepuyes.',
          lluvia: crystalStorm ? '⛈️ ¡Tormenta! El cristal atrae los rayos.' : '🌧️ Comienza una lluvia sobre la selva.',
        };
        if (next === 'lluvia') audio.cueMoment('storm');
        hud.toast(msgs[next], 3200);
      },
      onLightning: (intense) => {
        const b = document.createElement('div');
        b.className = 'lightning';
        document.body.appendChild(b);
        setTimeout(() => b.remove(), 520);
        audio.thunder(intense);
      },
    },
  );
  const raining = weather.raining;
  const climate = climateZones.update(dt, t, player.pos, weather.windX, weather.windZ, raining);
  summit.wisps.forEach(w => (w.visible = F('permiso') === true && onSummit && weather.state !== 'sol'));

  // jugador / curiara
  const stats = outfit().stats;
  if (mode === 'play') {
    const seenBefore = save.seen.length;
    tickAttractions(player, canoeState.inside, dt, save.seen, html => hud.toast(html, 5200), hintsOn());
    for (const id of ['angel', 'roraima', 'auyan']) {
      if (save.seen.includes('lm:' + id) && !save.seen.includes('music:' + id)) {
        save.seen.push('music:' + id);
        audio.cueMoment('landmark');
      }
    }
    if (save.flags.boysEnd && !save.seen.includes('music:boys')) {
      save.seen.push('music:boys');
      audio.cueMoment('boys');
    }
    if (save.flags.chapterEnd && !save.seen.includes('music:end')) {
      save.seen.push('music:end');
      audio.cueMoment('ending');
    }
    if (save.seen.length !== seenBefore) persist();
    player.ovals = canoeState.inside ? [] : [{ x: canoeState.x, z: canoeState.z, yaw: canoeState.yaw, rx: 1.5, rz: 4.2 }];
    if (canoeState.inside) {
      const ax = input.axis();
      const f = ax.f > 0 ? ax.f : ax.f * 0.6;
      const turn = -ax.s;
      audio.paddleTick(t, f > 0.2);
      const slow = groupSlow(save) ? 0.72 : 1;
      canoeState.speed += (f * 11 * slow - canoeState.speed) * Math.min(1, dt * 1.2);
      canoeState.yaw += turn * dt * 1.1 * Math.min(1, 0.3 + Math.abs(canoeState.speed) / 6);
      const nx = canoeState.x + Math.sin(canoeState.yaw) * canoeState.speed * dt;
      const nz = canoeState.z + Math.cos(canoeState.yaw) * canoeState.speed * dt;
      const bed = heightAt(nx, nz);
      const bow = heightAt(nx + Math.sin(canoeState.yaw) * 2.2, nz + Math.cos(canoeState.yaw) * 2.2);
      if (bed < -0.45 && bow < -0.05) { canoeState.x = nx; canoeState.z = nz; }
      else canoeState.speed *= 0.22;
      canoeState.x += hazards.flow.x * dt;
      canoeState.z += hazards.flow.z * dt;
      player.pos.set(canoeState.x, WATER_Y, canoeState.z);
      player.yaw = canoeState.yaw; player.speedNow = 0;
      const inRapids = player.pos.z < -150 && Math.abs(player.pos.x - 62) < 30;
      if (inRapids && !save.flags.guia && !save.flags.capotou && (save.flags.apressado || canoeState.speed > 6)) {
        save.flags.capotou = true;
        canoeState.inside = false;
        canoeState.speed = 0;
        rig.mode = 'hombro';
        touch.setCanoe(false);
        const land = nearestShore(canoeState.x, canoeState.z);
        if (land) player.pos.set(land.x, heightAt(land.x, land.z), land.z);
        if (save.inventory.cantimplora) save.inventory.agua = 0;
        player.stamina = Math.max(0, player.stamina - 30);
        hud.toast('A curiara virou na corredeira. Sem guia, o cantil foi com a água. Ninguém se feriu.', 5200);
        persist();
      }
      let d = canoeState.yaw - rig.yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
      if (performance.now() - input.lastLookTime > 1200) rig.yaw += d * Math.min(1, dt * 1.5);
    } else {
      if (input.hit('KeyF') && roam.holding) {
        roam.throwHeld(player, hazards);
        input.pressed.delete('KeyF');
      }
      const pace = groupSlow(save) ? { ...stats, speed: stats.speed * 0.8 } : stats;
      player.update(dt, input, rig.yaw, pace, raining);
      rig.followYaw = touchActive && player.speedNow > 1 ? player.yaw : null;
      if (player.blockedMsg === 'sinfuerza') hintOnce(save.seen, 'folego', 'Sem fôlego para continuar a subida.', (html, ms) => hud.toast(html, ms));
      const edge = Math.max(Math.abs(player.pos.x), Math.abs(player.pos.z)) / (WORLD_SIZE / 2);
      if (player.blockedMsg === 'pared' && edge > 0.84) hintOnce(save.seen, 'borda', 'Aqui acaba o parque.', (html, ms) => hud.toast(html, ms));
      safeTimer += dt;
      if (player.onGround && !player.falling && safeTimer > 1.5) { safeTimer = 0; safePos.copy(player.pos); }
      if (player.falling && player.pos.y < heightAt(player.pos.x, player.pos.z) - 14) {
        player.falling = false; player.pos.copy(safePos); player.vel.set(0, 0, 0);
        hud.toast('A fenda devolve você ao último chão firme.', 3600);
      }
      if (player.climbing) hintOnce(save.seen, 'escalar', 'A subida gasta fôlego.', (html, ms) => hud.toast(html, ms));
    }
    // beber
    const maxWater = canteenMax();
    if (itemCd > 0) itemCd -= dt;
    if (abilityCd > 0) abilityCd -= dt;
    if (input.hit('Digit1') && itemCd <= 0) {
      if (!save.inventory.cantimplora) hud.toast('No tienes cantimplora. Está en el campamento.');
      else if ((save.inventory.agua ?? 0) <= 0) hud.toast('Cantimplora vacía. Rellénala en el río o en el Fogón Pemón.');
      else { itemCd = CD.item; save.inventory.agua--; player.stamina = stats.staminaMax; hazards.health = Math.min(hazards.maxHealth, hazards.health + 8); persist(); hud.toast(`Bebes agua fresca (${save.inventory.agua}/${maxWater}). Vida e fôlego sobem.`); }
    }
    const hz = hazards.update(dt, t, player, input, weather.state, canoeState.inside);
    hud.challenge(null);
    roam.update(dt, t, {
      player,
      inCanoe: canoeState.inside,
      playing: true,
      hazards,
      weather,
      toast: (html, ms) => hud.toast(html, ms),
      splash: (x, y, z) => splash.emit(new THREE.Vector3(x, y, z), t),
      onPickup: (kind) => {
        if (kind === 'crystal') hud.toast(onHarm(save, 'crystal'), 4200);
        persist(); refreshQuest();
      },
    });
    if (roam.takeHelp()) { hud.toast(onTraveler(save), 4200); village.shortcut.visible = true; persist(); }
    encounters.update(dt, player, weather.phase, weather.state, mode === 'play' && !canoeState.inside);
    hazards.aggro = aggroOf(save);
    hazards.kaiWilling = kaiHelps(save);
    if (save.flags.kaiBusca && hazards.kaiWilling && input.hit('KeyK')) onKaiPlay(save);
    const here = attractionHere(player.pos.x, player.pos.z);
    if (here) {
      const note = onPlace(save, here.id);
      if (note && !save.seen.includes('arcplace:' + here.id)) {
        save.seen.push('arcplace:' + here.id);
        hud.toast(note, 4200);
        persist();
      }
    }
    if (weather.state === 'lluvia' && !save.flags.esperou && !save.flags.cheia && distToRiver(player.pos.x, player.pos.z) < 18) {
      save.flags.cheia = true;
      hazards.startFlood(18);
      audio.cueMoment('storm');
      hud.toast('A chuva que ninguém esperou enche o rio mais cedo.', 4200);
      persist();
    }
    refreshQuest();
    $('#hurt').classList.toggle('on', hz.hurt);
    if (hz.dead && !canoeState.inside) {
      player.falling = false;
      player.pos.copy(safePos);
      player.vel.set(0, 0, 0);
      player.iFrame = 1.6;
      player.stamina = stats.staminaMax * 0.5;
    }
    // interacción más cercana
    let best: Interactable | null = null, bd = Infinity;
    for (const it of interactables) {
      if (!it.ok()) continue;
      const d = it.pos().distanceTo(player.pos);
      if (d < it.r && d < bd) { best = it; bd = d; }
    }
    const nearWater = !canoeState.inside && save.inventory.cantimplora && (save.inventory.agua ?? 0) < maxWater && heightAt(player.pos.x, player.pos.z) < 0.3;
    // desde la curiara también se puede fotografiar lo que está en la orilla
    const shoreShot = canoeState.inside ? collectibles.find(c => !save.gallery.includes(c.g.id) && c.grp.position.distanceTo(player.pos) < 16) : undefined;
    const K = touchActive ? '✋' : 'E';
    const nearDock = canoeState.inside && !!nearestShore(canoeState.x, canoeState.z);
    if (shoreShot) {
      hud.prompt(`<b>${K}</b> Fotografiar desde la curiara: <b>${shoreShot.g.name}</b>`);
      touch.setActionHint('Foto');
      if (input.hit('KeyE')) { shoreShot.grp.visible = false; collect(shoreShot.g.id); input.pressed.delete('KeyE'); }
    } else if (canoeState.inside) {
      hud.prompt(nearDock ? `<b>${K}</b> Bajar a tierra` : null);
      touch.setActionHint(nearDock ? 'Bajar' : null);
      if (input.hit('KeyE')) { exitCanoe(); input.pressed.delete('KeyE'); }
    } else if (best) {
      hud.prompt(`<b>${K}</b> ${best.label()}`);
      touch.setActionHint(best.shortLabel?.() ?? 'Usar');
    } else if ((player.swimming || player.wading) && !swim.trunks) {
      hud.prompt(`<b>${K}</b> deixar a polo na areia`);
      touch.setActionHint('Roupa');
    } else if (swim.trunks && swim.near(player.pos.x, player.pos.z)) {
      hud.prompt(`<b>${K}</b> vestir a polo`);
      touch.setActionHint('Vestir');
    } else if (encounters.near(player.pos.x, player.pos.z) && encounters.prompt) {
      hud.prompt(`<b>${K}</b> ${encounters.prompt}`);
      touch.setActionHint(encounters.prompt);
    } else if (roam.holding || roam.prompt) {
      hud.prompt(roam.prompt);
      touch.setActionHint(roam.holding ? 'Jogar' : 'Usar');
    } else if (nearWater) {
      hud.prompt(`<b>${K}</b> Rellenar cantimplora`);
      touch.setActionHint('Llenar');
    } else {
      hud.prompt(null);
      touch.setActionHint(null);
    }
    if (!canoeState.inside && input.hit('KeyE')) {
      if (best) best.act();
      else if (encounters.near(player.pos.x, player.pos.z)) {
        const card = encounters.talk();
        if (card) {
          void speak(card.voiceOpen, card.open);
          hud.offer(card.who, card.open, card.options, opt => {
            const line = onEncounter(save, card.id, opt);
            hud.toast(`<b>${card.who}</b> — ${line}`, 4800);
            void speak(`enc.${card.id}.${opt}`, line);
            encounters.dismiss();
            persist();
            refreshQuest();
          });
        }
      }
      else if ((player.swimming || player.wading) && !swim.trunks) toggleClothes();
      else if (swim.trunks && swim.near(player.pos.x, player.pos.z)) toggleClothes();
      else if (roam.prompt || roam.holding) roam.tryUse(player, (html, ms) => hud.toast(html, ms), () => {
        player.stamina = stats.staminaMax;
        hazards.health = hazards.maxHealth;
        if (save.inventory.cantimplora) save.inventory.agua = maxWater;
      });
      else if (nearWater) { save.inventory.agua = maxWater; persist(); hud.toast('Cantimplora cheia.', 2200); }
      else roam.tryUse(player, (html, ms) => hud.toast(html, ms), () => {
        player.stamina = stats.staminaMax;
        hazards.health = hazards.maxHealth;
      });
    }
    creatureTimer -= dt;
    if (creatureTimer <= 0) {
      if (creatureOff > 0) { summit.showCreature(false); creatureOff = 0; creatureTimer = 90 + Math.random() * 150; }
      else if (Math.random() < 0.35) {
        summit.showCreature(true, 'circle'); creatureOff = 1; creatureTimer = 18;
      } else creatureTimer = 70 + Math.random() * 80;
    }
    saveTimer += dt;
    if (saveTimer > 5) { saveTimer = 0; savePosition(); }
    const zn = zoneName(player.pos.x, player.pos.z);
    if (zn && zn !== lastLoc) {
      lastLoc = zn;
      if (zn !== 'Mirador Laime') hud.location(zn);
      const jId = ZONE_TO_JOURNAL[zn];
      if (jId) recordJournal(jId);
    }
    achievements.checkSecretZones(save, player.pos.x, player.pos.z);
    if (hintsOn()) situational.update({
      dt,
      elapsed: t,
      playerPos: player.pos,
      speed: player.speedNow,
      staminaRatio: player.stamina / stats.staminaMax,
      justJumped: player.justJumped,
      inCanoe: canoeState.inside,
      raining,
      rainProtection: stats.rain,
      groundHeight: heightAt(player.pos.x, player.pos.z),
      climateZone: climate.zone,
      windSpeed: climate.windSpeed,
    });
  } else { hud.prompt(null); hud.challenge(null); }

  // visuales
  canoe.position.set(canoeState.x, WATER_Y - 0.32 + Math.sin(t * 1.8) * 0.05, canoeState.z);
  canoe.rotation.set(Math.sin(t * 1.3) * 0.02, canoeState.yaw, Math.sin(t * 1.7) * 0.03);
  const oar = canoe.getObjectByName('oar');
  if (oar) oar.rotation.z = Math.sin(t * (canoeState.inside ? 2.4 + Math.abs(canoeState.speed) : 0.6)) * (canoeState.inside ? 0.55 : 0.08);
  hero.position.copy(player.pos);
  if (canoeState.inside) {
    const seat = 0.15;
    hero.position.set(
      canoeState.x + Math.sin(canoeState.yaw) * seat,
      canoe.position.y,
      canoeState.z + Math.cos(canoeState.yaw) * seat,
    );
  }
  if (sprites.sander) {
    sprites.sander.facing = canoeState.inside ? canoeState.yaw : player.yaw;
    if (hazards.health < lastHealth) sprites.sander.flash = 0.22;
    lastHealth = hazards.health;
    const moving = canoeState.inside ? Math.abs(canoeState.speed) : player.speedNow;
    sprites.sander.update(dt, t, camera, moving, { sitting: canoeState.inside || player.sitting, swimming: player.swimming && !canoeState.inside, emote: player.emote > 0 });
  }
  const tickNpc = (actor: SpriteActor | undefined, facing: number) => {
    if (!actor) return;
    actor.facing = facing;
    actor.update(dt, t, camera, 0);
  };
  const phase = weather.phase;
  const drift = (id: string, actor: SpriteActor | undefined, homeX: number, homeZ: number) => {
    if (!actor) return;
    const off = routineFor(phase, id);
    const tx = homeX + off.dx;
    const tz = homeZ + off.dz;
    actor.root.position.x += (tx - actor.root.position.x) * Math.min(1, dt * 0.35);
    actor.root.position.z += (tz - actor.root.position.z) * Math.min(1, dt * 0.35);
    actor.root.position.y = heightAt(actor.root.position.x, actor.root.position.z);
    paintMood(id, actor);
  };
  drift('nayara', sprites.nayara, nayaraPos.x, nayaraPos.z);
  drift('ramon', sprites.ramon, ramonPos.x, ramonPos.z);
  for (const c of campCast) drift(c.id, campActors.get(c.id), c.x, c.z);
  if (sprites.kai) paintMood('kai', sprites.kai);
  paintMood('sander', sprites.sander);
  tickNpc(sprites.nayara, Math.atan2(POI.start.x - nayaraPos.x, POI.start.z - nayaraPos.z));
  tickNpc(sprites.ramon, Math.atan2(fx - ramonPos.x, wallZ - ramonPos.z));
  for (const c of campCast) {
    const actor = campActors.get(c.id);
    if (actor) tickNpc(actor, Math.atan2(c.faceX - c.x, c.faceZ - c.z));
  }
  if (sprites.kai) {
    const kp = hazards.kaiAnchor.position;
    const kspeed = Math.hypot(kp.x - kaiPrev.x, kp.z - kaiPrev.y) / Math.max(dt, 1e-4);
    kaiPrev.set(kp.x, kp.z);
    sprites.kai.facing = hazards.kaiAnchor.rotation.y;
    sprites.kai.update(dt, t, camera, kspeed);
  }
  if (player.wading && player.speedNow > 0.8 && !canoeState.inside) splash.emit(player.pos, t);
  splash.update(dt);
  attractions.update(t);
  puzzle.update(t);
  fall.update(t);
  wallMist.update(t);
  summit.update(t, dt);
  sabana.update(t, player.pos, climate.windX, climate.windZ, dt, canoeState.inside ? Math.abs(canoeState.speed) : player.speedNow);
  vegetation.update(t, climate.windX, climate.windZ);
  expedition.update(dt, t, player.pos, {
    onRingCollected: (collected, total) => {
      player.stamina = Math.min(stats.staminaMax, player.stamina + stats.staminaMax * 0.35);
      audio.chime();
      hud.toast(`✨ Aro ${collected}/${total} cruzado (+resistencia)`, 1800);
    },
    onTrialComplete: (def) => {
      if (!save.trials.includes(def.id)) {
        save.trials.push(def.id);
        recordJournal(def.id);
        achievements.unlock(save, 'prueba_luz');
        if (save.trials.length >= 3) achievements.unlock(save, 'maestro_luz');
        expedition.syncFound(save.relics, save.trials);
        refreshQuest();
        persist();
      }
      player.stamina = stats.staminaMax;
      audio.chime(true);
      hud.toast(`🏅 ¡Prueba superada: <b>${def.name}</b>!`, 5000);
    },
    onTrialFail: (def) => {
      hud.toast(`⏱ Tiempo agotado en <b>${def.name}</b>. Vuelve al tótem para intentarlo otra vez.`, 4200);
    },
  });
  hud.trialHud(
    mode === 'play' && expedition.activeTrial
      ? {
          name: expedition.activeTrial.def.name,
          remaining: expedition.activeTrial.remaining,
          collected: expedition.activeTrial.collected,
          total: expedition.activeTrial.def.rings.length,
        }
      : null,
  );
  flora.update(dt, t, player.pos, () => { if (mode === 'play') achievements.unlock(save, 'flora_viva'); });
  fauna.update(dt, t, player.pos, player.speedNow, () => { if (mode === 'play') situational.notifyFaunaStartled(t); }, scareMul(save));
  if (crystalLight.visible) crystalLight.position.copy(player.pos).add(new THREE.Vector3(0, 1.6, 0));
  groundFog.update(t, camera.position);
  animateClouds(clouds, t, dt, weather.cloudTint);
  birds.update(t);
  if (fall.rainbow.visible) fall.rainbowMat.uniforms.uA.value = Math.min(1, fall.rainbowMat.uniforms.uA.value + dt * 0.3);
  water.uniforms.uTime.value = t;
  collectibles.forEach((c, i) => { c.grp.children[0].position.y = Math.sin(t * 2 + i) * 0.15; c.grp.children[1].rotation.z = t; });

  if (mode !== 'menu') rig.update(dt, input, hero.position, sens);
  else { // órbita del menú
    const a = t * 0.05;
    camera.position.set(LAGUNA.x + Math.cos(a) * 160, 70, LAGUNA.z - 120 + Math.sin(a) * 160);
    camera.lookAt(fx, 70, wallZ);
  }

  // sol/sombras siguen al jugador con la dirección dinámica del ciclo atmosférico
  sun.position.copy(player.pos).addScaledVector(sunDir, 200);
  sun.target.position.copy(player.pos);
  sky.mesh.position.copy(camera.position);
  rain.update(dt, camera.position, climate.windX, climate.windZ);
  water.uniforms.fogColor.value.copy((scene.fog as THREE.Fog).color);
  water.uniforms.fogNear.value = (scene.fog as THREE.Fog).near;
  water.uniforms.fogFar.value = (scene.fog as THREE.Fog).far;

  if (mode !== 'menu') {
    const maxW = canteenMax();
    const icons = [weather.getTimeBadge(), weather.getBadge(stats.rain), climate.badge, save.inventory.cantimplora ? `💧 ${save.inventory.agua}/${maxW}` : ''].filter(Boolean);
    hud.vitals(player.stamina, stats.staminaMax, icons, hazards.health, hazards.maxHealth);
    touch.setDrink(!!save.inventory.cantimplora, save.inventory.agua ?? 0, maxW);
    touch.setContext({
      board: mode === 'play' && !canoeState.inside && nearCanoe(player.pos.x, player.pos.z),
      disembark: mode === 'play' && canoeState.inside && !!nearestShore(canoeState.x, canoeState.z),
      climb: mode === 'play' && !canoeState.inside && (player.canClimb || player.climbing),
      swim: mode === 'play' && player.swimming && !canoeState.inside,
    });
    touch.setCooldowns({
      attack: player.attackCd / CD.attack,
      dash: player.dashCd / CD.dash,
      item: itemCd / CD.item,
      ability: abilityCd / CD.ability,
      kai: Math.max(0, hazards.kaiCd) / CD.kai,
      defend: player.defending ? 1 : 0,
    });
    const marks = [] as { x: number; z: number; color: string }[];
    for (const a of ATTRACTIONS) {
      marks.push({ x: a.x, z: a.z, color: save.seen.includes('lm:' + a.id) ? '#f3d79a' : '#7ec8e3' });
    }
    marks.push({ x: canoeState.x, z: canoeState.z, color: '#e7d3a1' });
    for (const tr of expedition.trialStarts) {
      if (!save.trials.includes(tr.def.id) && Math.hypot(tr.def.start.x - player.pos.x, tr.def.start.z - player.pos.z) < 110) {
        marks.push({ x: tr.def.start.x, z: tr.def.start.z, color: '#6df2e2' });
      }
    }
    beacon.visible = false;
    hud.distance(null);
    hud.minimap(player.pos.x, player.pos.z, canoeState.inside ? canoeState.yaw : player.yaw, marks);
    const focus = currentFocus(save);
    const focusAt = focus ? arcMark(focus.id) : undefined;
    const activeHint = hints.update({
      dt,
      isPlaying: mode === 'play' && hintsOn(),
      chapterDone: !!save.flags.chapterEnd,
      objectiveId: focus?.id ?? 'cap3',
      objectiveTitle: focus?.text ?? '',
      playerX: player.pos.x,
      playerZ: player.pos.z,
      targetX: focusAt?.x,
      targetZ: focusAt?.z,
      touchActive,
    });
    hud.contextHint(mode === 'play' ? activeHint : null);
  } else {
    hud.contextHint(null);
  }
  {
    const mi = mesaInfo(player.pos.x, player.pos.z);
    const nearWall = mi.s < 1.5 ? 1 - Math.min(1, Math.max(0, (mi.s - 1) / 0.5)) : 0;
    const riverDist = distToRiver(player.pos.x, player.pos.z);
    const gorgeFactor =
      player.pos.z < 20 && player.pos.z > -210 && riverDist < 50
        ? THREE.MathUtils.clamp(1 - riverDist / 50, 0, 1) * 0.9
        : 0;
    const ri = rampInfo(player.pos.x, player.pos.z);
    const rampFactor = ri.d < 16 ? (1 - ri.d / 16) * 0.8 : 0;
    const inCanyon = Math.max(gorgeFactor, rampFactor, nearWall * 0.85);
    camera.getWorldDirection(_camFwd);
    audio.update(
      t,
      Math.hypot(camera.position.x - fx, camera.position.z - wallZ),
      Math.min(riverDist, Math.hypot(player.pos.x - fx, player.pos.z - wallZ - 14) - 10),
      raining,
      {
        listenerPos: { x: camera.position.x, y: camera.position.y, z: camera.position.z },
        listenerForward: { x: _camFwd.x, y: _camFwd.y, z: _camFwd.z },
        listenerUp: { x: camera.up.x, y: camera.up.y, z: camera.up.z },
        waterfallPos: { x: fx, y: fallTop * 0.55, z: wallZ },
        altitude: player.pos.y,
        nearWall,
        inCanyon,
        windSpeed: climate.windSpeed,
      },
    );
  }

  if (mode === 'foto') photoMode.render();
  else if (composer) composer.render();
  else renderer.render(scene, camera);
  input.endFrame();
  requestAnimationFrame(tick);
}

// ---------- Ganchos de prueba (headless) ----------
declare global { interface Window { __sv: unknown } }
window.__sv = {
  nayara: () => ({ x: nayaraPos.x, y: nayaraPos.y, z: nayaraPos.z, r: 0 }),
  spritesReady: () => !!sprites.sander,
  get mode() { return mode; }, save: () => save, player, canoeState, puzzle,
  start: () => startGame(true),
  teleport: (x: number, z: number) => { canoeState.inside = false; rig.mode = 'hombro'; player.pos.set(x, heightAt(x, z), z); },
  view: (px: number, py: number, pz: number, lx: number, ly: number, lz: number) => {
    rig.playRail([new THREE.Vector3(px, py, pz), new THREE.Vector3(px, py, pz)], [new THREE.Vector3(lx, ly, lz), new THREE.Vector3(lx, ly, lz)], 9999);
    mode = 'cine';
  },
  solvePuzzle: () => { for (let i = 0; i < 3; i++) for (let n = 0; n < 8 && puzzle.lit <= i + 1; n++) puzzle.rotate(i); return puzzle.solved; },
  wall: { fx, wallZ, fallTop },
  openPanel: (tab?: string) => { hud.closePanel(); $('#dialogue').hidden = true; hud.dialogueOpen = false; openPanel(tab); },
  aim: (yaw: number, pitch: number) => { rig.yaw = yaw; rig.pitch = pitch; },
  forcePlay: () => { hud.closePanel(); $('#dialogue').hidden = true; hud.dialogueOpen = false; document.body.classList.remove('dlg-open'); $('#pause').hidden = true; $('#title-card').hidden = true; $('#cine-bars').hidden = true; rig.mode = canoeState.inside ? 'curiara' : 'hombro'; rig.yaw = canoeState.inside ? canoeState.yaw : rig.yaw; mode = 'play'; hud.show(true); refreshQuest(); syncControlUI(); },
  roam,
  encounters,
  swim,
  village,
  toggleClothes,
  refreshQuest,
  talk: (id: string) => sayPerson(id),
  showLogo: () => { showScreen('#menu', false); hud.show(false); touch.show(false); $('#cine-bars').hidden = false; showLogoReveal(() => {}, 20000); },
  openSettings: () => openSettings(),
  openRights: () => openRights(),
  openLang: () => openLangPick(),
  poseIntro: (u: number) => {
    const path = introPaths();
    showScreen('#menu', false);
    hud.show(false);
    touch.show(false);
    $('#pc-keys-bar').hidden = true;
    $('#cine-bars').hidden = false;
    showIntroLine(u * INTRO_DUR);
    rig.holdRail(path.cams, path.looks, u);
    mode = 'cine';
  },
  setMood: (id: string, mood: 'happy' | 'worried' | 'angry' | 'tired' | 'sad') => { debugSetMood(save, id, mood); refreshQuest(); },
  advanceArc: (id: string) => { debugAdvance(save, id); refreshQuest(); },
  freePose: (kind: 'hold' | 'fish' | 'traveler' | 'sit') => roam.pose(kind, player),
  event: (kind: 'storm' | 'rock' | 'flood' | 'jaguar' | 'traveler') => roam.trigger(kind, player, hazards, weather, (html, ms) => hud.toast(html, ms ?? 3200)),
  story: { beat, talk, decide, awaken, advanceObjective },
  hazards,
  pose: () => { hazards.poseNear(player); hud.dialogue([{ who: 'Nayara', text: 'A onça está na trilha. Ataque, defenda ou chame o Kai — eu seguro a curiara.' }], () => { mode = 'play'; }); mode = 'dialogue'; },
  enterCanoe: () => enterCanoe(),
  health: () => hazards.health,
  weather,
  climateZones,
  fauna,
  situational,
  hints,
  audio,
  saltoAngelZones,
  photoMode,
  achievements,
  enterPhotoMode,
  exitPhotoMode,
  altar: summit.altarPos,
  ready: true,
};

$('#loading').hidden = true;
requestAnimationFrame(tick);
if (params.has('autostart')) startGame(true);
