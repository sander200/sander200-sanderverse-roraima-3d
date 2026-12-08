import '@fontsource/cinzel/600.css';
import '@fontsource/cinzel/700.css';
import '@fontsource/montserrat/400.css';
import '@fontsource/montserrat/600.css';
import '@fontsource/montserrat/700.css';
import './style.css';
import * as THREE from 'three';
import { buildTerrain, buildRockCliffs, buildMapImage, heightAt, distToRiver, nearestRiverPoint, mesaInfo, RAMP, rampInfo } from './world/terrain';
import { buildSummit, SUMMIT, inChasm } from './world/summit';
import { buildSabana } from './world/sabana';
import { buildCanaimaLandmarks, getScenicViewpoints, type ScenicViewpoint } from './world/landmarks';
import { buildWater } from './world/water';
import { makeSplash } from './world/splash';
import { buildSky, buildClouds, buildWallMist, animateClouds, buildGroundFog, makeHeightTexture, buildGodRays } from './world/sky';
import { createCanaimaEnvironment } from './world/proceduralTextures';
import { buildBirds } from './world/birds';
import { getQuality, setQuality, qualitySettings, isTouch, getControlMode, setControlMode, type ControlMode } from './game/quality';
import { TouchControls } from './ui/touch';
import { initPWA } from './ui/pwa';
import { buildWaterfall } from './world/waterfall';
import { buildVegetation } from './world/vegetation';
import { buildVolumetricFog } from './world/volumetricFog';
import { buildRiverFireflies } from './world/fireflies';
import { LODController } from './world/lod';
import { buildExpedition } from './world/expedition';
import { Rain } from './world/rain';
import { MESAS, POI, LAGUNA, WATER_Y , WORLD_SIZE } from './world/layout';
import { buildCuriara } from './player/sander';
import { loadSpriteCast, spriteEngine, type SpriteActor } from './player/billboard';
import { PlayerController } from './player/controller';
import { CameraRig } from './player/camera';
import { Input } from './game/input';
import { CrystalPuzzle } from './game/puzzle';
import { Ambience } from './game/audio';
import { loadSave, newSave, writeSave, clearSave, objectiveId, exportForNextChapter, type SaveData } from './game/state';
import { GALLERY, OUTFITS, MAIN_MISSION, DIALOGUES, CONTROLS, TOUCH_HELP, JOURNAL_ENTRIES, MYSTERY_CLUES } from './data/content';
import { HUD, type MinimapMarker } from './ui/hud';
import { createSaltoAngelZones, checkSaltoAngelCinematic } from './world/cinematics';
import { DynamicWeather } from './world/weather';
import { DiscoveryTracker } from './world/discovery';
import { buildInteractiveFlora } from './world/flora';
import { buildTepuyFauna } from './world/fauna';
import { buildClimateZones } from './world/climateZones';
import { PhotoModeController } from './game/photomode';
import { AchievementSystem } from './game/achievements';
import { SituationalCommentSystem } from './game/situational';
import { ContextualHintSystem } from './game/hints';
import { WeatherParticleManager } from './world/weatherParticles';
import { i18n, type LangCode } from './game/i18n';
import { ActionMobaDirector, BARBARA_POS } from './game/actionMoba';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { SSAOPass } from 'three/examples/jsm/postprocessing/SSAOPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector(s) as T;
const params = new URLSearchParams(location.search);

// Detecta renderizador WebGL por software para ajustar custo de pós-processamento sem alterar o conteúdo da cena
const isSoftwareGl = (() => {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    if (!gl) return false;
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const ren = String(dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER) || '');
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(ren);
  } catch {
    return false;
  }
})();
const afterDraw = (fn: () => void) => requestAnimationFrame(() => setTimeout(fn, 0));

// ---------- Render ----------
const canvas = $<HTMLCanvasElement>('#game');
const QUALITY = getQuality();
const Q = qualitySettings(QUALITY);
let touchActive = isTouch();
const renderer = new THREE.WebGLRenderer({ canvas, antialias: Q.antialias && !isSoftwareGl, preserveDrawingBuffer: params.has('shot'), powerPreference: 'high-performance' });
renderer.setPixelRatio(isSoftwareGl ? 1 : Q.pixelRatio);
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = QUALITY === 'alta' ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
const sunDir = new THREE.Vector3(0.58, 0.42, 0.38).normalize(); // sol inclinado dourado de fim de tarde
scene.environment = createCanaimaEnvironment(renderer, sunDir);
scene.environmentIntensity = 0.78;

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 4000);
spriteEngine(QUALITY).bindCamera(camera);
const FOG = new THREE.Color(0xc9cedc);
// Névoa atmosférica exponencial de profundidade (Exponential Height Fog ajustada por altitude em weather.ts)
scene.fog = new THREE.FogExp2(FOG, 0.0021);

const sun = new THREE.DirectionalLight(0xffd699, 2.45);
sun.castShadow = true;
sun.shadow.mapSize.set(Q.shadows, Q.shadows);
Object.assign(sun.shadow.camera, { left: -48, right: 48, top: 48, bottom: -48, near: 1, far: 420 });
sun.shadow.bias = -0.00025;
sun.shadow.normalBias = 0.02;
scene.add(sun, sun.target);
const hemi = new THREE.HemisphereLight(0xb8ccef, 0x3a422b, 1.18);
scene.add(hemi);

const lod = new LODController(QUALITY);
const sky = buildSky(sunDir); scene.add(sky.mesh);
const terrain = buildTerrain(Q.terrainSeg); scene.add(terrain);
const rockCliffs = buildRockCliffs(QUALITY, lod); scene.add(rockCliffs);
const water = buildWater(QUALITY); scene.add(water.mesh);
water.uniforms.uSunDir.value.copy(sunDir);
water.uniforms.uH.value = makeHeightTexture(heightAt, WORLD_SIZE);
const vegetation = buildVegetation(7, Q.vegetation, lod); scene.add(vegetation.group);
const fireflies = buildRiverFireflies(QUALITY); scene.add(fireflies.group);
const clouds = buildClouds(MESAS.map(m => ({ x: m.x, z: m.z, y: m.h - 10, r: Math.max(m.rx, m.rz) * 1.05 })));
scene.add(clouds);
const wallMist = buildWallMist(MESAS, QUALITY === 'alta' ? 20 : 10); scene.add(wallMist.group);
const groundFog = buildGroundFog(scene, QUALITY === 'alta' ? 4 : 2, new THREE.Color(0xdbe6f2), heightAt, WORLD_SIZE);
const volumetricFog = buildVolumetricFog(MESAS, heightAt, WORLD_SIZE, QUALITY); scene.add(volumetricFog.group);
const birds = buildBirds(QUALITY === 'alta' ? 14 : 8); scene.add(birds.mesh);
const rain = new Rain(Q.rain); scene.add(rain.mesh);
const weatherParticles = new WeatherParticleManager(QUALITY); scene.add(weatherParticles.group);

// Salto Ángel: localizar la pared sur del Auyantepuy en x = waterfallX
const fx = POI.waterfallX;
let wallZ = -300;
for (let z = -330; z < -150; z += 0.5) { if (heightAt(fx, z) < MESAS[0].h - 25) { wallZ = z - 1; break; } }
const fallTop = heightAt(fx, wallZ - 6);
const fall = buildWaterfall(fx, wallZ, fallTop, WATER_Y - 1, Q.mist);
scene.add(fall.group);
// God Rays de documentário natural atravessando a névoa do Salto Ángel, fendas dos tepuyes e copas da mata
const godRays = buildGodRays([
  { x: fx, y: Math.min(fallTop * 0.74, 118), z: wallZ + 22, scale: 98, spread: 26, kind: 'waterfall' },
  { x: POI.start.x + 2, y: heightAt(POI.start.x, POI.start.z) + 25, z: POI.start.z - 16, scale: 36, spread: 15, kind: 'canopy' },
  { x: POI.start.x - 24, y: heightAt(POI.start.x - 24, POI.start.z - 28) + 28, z: POI.start.z - 28, scale: 38, spread: 16, kind: 'canopy' },
  { x: POI.islaLand.x - 4, y: heightAt(POI.islaLand.x, POI.islaLand.z) + 27, z: POI.islaLand.z - 8, scale: 38, spread: 15, kind: 'canopy' },
  { x: 102, y: heightAt(102, -148) + 32, z: -148, scale: 42, spread: 17, kind: 'canopy' },
  { x: MESAS[0].x - 75, y: MESAS[0].h * 0.68, z: MESAS[0].z + MESAS[0].rz * 0.92, scale: 86, spread: 28, kind: 'crevice' },
  { x: MESAS[0].x + 82, y: MESAS[0].h * 0.70, z: MESAS[0].z + MESAS[0].rz * 0.88, scale: 84, spread: 26, kind: 'crevice' },
  { x: MESAS[1].x, y: MESAS[1].h * 0.66, z: MESAS[1].z + MESAS[1].rz * 0.90, scale: 78, spread: 24, kind: 'crevice' },
], QUALITY);
scene.add(godRays.group);
const summit = buildSummit(Q.vegetation, lod); scene.add(summit.group);
const sabana = buildSabana(QUALITY, lod); scene.add(sabana.group);
const landmarks = buildCanaimaLandmarks(fx, wallZ, QUALITY, lod); scene.add(landmarks.group);
const scenicViewpoints = getScenicViewpoints(fx, wallZ);
const flora = buildInteractiveFlora(QUALITY); scene.add(flora.group);
const fauna = buildTepuyFauna(QUALITY); scene.add(fauna.group);
const climateZones = buildClimateZones(QUALITY); scene.add(climateZones.group);

// Pós-processamento cinematográfico de documentário 4K (ACES Filmic + SSAO + Bloom natural muito sutil)
let composer: EffectComposer | null = null;
let ssaoPass: SSAOPass | null = null;
let bloomPass: UnrealBloomPass | null = null;
if (QUALITY === 'alta' && !isSoftwareGl) {
  composer = new EffectComposer(renderer);
  composer.setPixelRatio(Q.pixelRatio);
  composer.addPass(new RenderPass(scene, camera));
  ssaoPass = new SSAOPass(scene, camera, window.innerWidth, window.innerHeight);
  ssaoPass.kernelRadius = 11;
  ssaoPass.minDistance = 0.002;
  ssaoPass.maxDistance = 0.085;
  ssaoPass.output = SSAOPass.OUTPUT.Default;
  composer.addPass(ssaoPass);
  bloomPass = new UnrealBloomPass(new THREE.Vector2(window.innerWidth / 2, window.innerHeight / 2), 0.16, 0.42, 1.12);
  composer.addPass(bloomPass);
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
$('#dialogue .hint').textContent = touchActive ? 'Toca aquí o ✋ para continuar' : 'E / Espacio / clic para continuar';
const syncControlUI = () => {
  $('#dialogue .hint').textContent = touchActive ? 'Toca aquí o ✋ para continuar' : 'E / Espacio / clic para continuar';
  $('#pc-keys-bar').hidden = touchActive || mode !== 'play';
  touch.show(touchActive && mode === 'play');
};
let save: SaveData = loadSave() ?? newSave();
save.flags ??= {}; save.choices ??= []; save.journal ??= []; save.photos ??= []; save.achievements ??= []; save.relics ??= []; save.trials ??= []; save.mysteryClues ??= []; save.ambushesCleared ??= [];
const expedition = buildExpedition();
scene.add(expedition.group);
expedition.syncFound(save.relics, save.trials);
const actionMoba = new ActionMobaDirector({
  toast: (html, ms) => hud.toast(html, ms),
  onStartEncounter: (id) => {
    if (id === 'caiman_playa') {
      recordJournal('caiman_atentado');
      beat('caiman_emboscada_playa');
    } else if (id === 'caiman_rio') {
      recordJournal('caiman_atentado');
      beat('caiman_persecucion_rio');
    } else if (id === 'caiman_isla') {
      recordJournal('caiman_atentado');
      beat('caiman_duelo_isla');
    }
  },
  onEncounterCleared: (id) => {
    if (!save.ambushesCleared.includes(id)) save.ambushesCleared.push(id);
    achievements.unlock(save, 'cazador_emboscadas');
    persist();
    hud.objectives(save);
    audio.chime(true);
    if (id === 'barbara_ritual') {
      save.flags.barbara = 'vencida';
      persist();
      talk('barbara_vencida');
    } else if (id === 'caiman_isla') {
      save.flags.caiman_derrotado = true;
      syncStoryCast();
      persist();
      talk('caiman_retirada');
    } else {
      hud.toast('⚔️ ¡Emboscada de los sicarios de Caimán neutralizada!', 4200);
    }
  },
  onStealthCombo: () => {
    achievements.unlock(save, 'maestro_sigilo');
    persist();
  },
  onPlayerDefeated: () => {
    canoeState.inside = false;
    canoeState.speed = 0;
    touch.setCanoe(false);
    rig.mode = 'hombro';
    if (safePos.lengthSq() > 1) player.pos.copy(safePos);
    else player.pos.set(POI.start.x, heightAt(POI.start.x, POI.start.z), POI.start.z);
    player.vel.set(0, 0, 0);
    hud.toast('🩹 Sander retrocede a cubierto y recupera el aliento. Usa la maleza (<b>C</b>) y esquiva (<b>X</b>).', 4800);
  },
  onHitAudio: (heavy) => audio.chime(heavy),
  onThunderAudio: () => audio.thunder(false),
});
scene.add(actionMoba.group);
actionMoba.syncState(save.mysteryClues, save.ambushesCleared, save.flags.barbara === 'aliada');

hud.onCastSkill = (skill) => {
  if (mode !== 'play') return;
  if (skill === 'strike') actionMoba.castStrike(player, canoeState.inside);
  else if (skill === 'terrain') actionMoba.castTerrainSkill(player, canoeState.inside);
  else if (skill === 'dash') actionMoba.castDash(player, canoeState.inside);
  else if (skill === 'kai') actionMoba.castKai(player, canoeState.inside);
};

hud.onSolveMystery = (verdict) => {
  save.mysteryVerdict = verdict;
  save.flags.misterio = verdict;
  const labelMap: Record<typeof verdict, string> = {
    caiman_traidor: 'Veredicto: Caimán asesinó a los expedicionarios por el oro del Carrao',
    barbara_macumba: 'Veredicto: Doña Bárbara ejecutó los amarres mortales del pantanal',
    pacto_sombra: 'Veredicto: Pacto oculto entre Caimán y Doña Bárbara sobre los tepuyes',
  };
  if (!save.choices.some(c => c.id === 'misterio_veredicto')) {
    save.choices.push({ id: 'misterio_veredicto', label: labelMap[verdict] });
  }
  recordJournal('misterio_resuelto');
  achievements.unlock(save, 'detective_carrao');
  persist();
  hud.objectives(save);
  if (hud.panelOpen) closePanel();
  const dlgMap: Record<typeof verdict, string> = {
    caiman_traidor: 'misterio_caiman_traidor',
    barbara_macumba: 'misterio_barbara',
    pacto_sombra: 'misterio_pacto',
  };
  talk(dlgMap[verdict]);
};

hud.onDialogueClose = () => {
  if (mode === 'dialogue') {
    mode = 'play';
    syncControlUI();
  }
};

const saltoAngelZones = createSaltoAngelZones(fx, wallZ, fallTop);
const weather = new DynamicWeather();
const situational = new SituationalCommentSystem((line) => { hud.kaComment(line); });
const hints = new ContextualHintSystem();
hud.onDismissHint = () => { hints.dismiss(45); hud.contextHint(null); };
hud.onHintPulse = () => { triggerExplorerPulse(); };
const _camFwd = new THREE.Vector3();

const player = new PlayerController(POI.start.x, POI.start.z);
player.blockers = [...summit.blockers, ...sabana.blockers, ...landmarks.blockers]; player.hazard = inChasm;
const splash = makeSplash(scene);
const hero = new THREE.Group();
hero.name = 'sander-sprite';
scene.add(hero);
let sanderSprite: SpriteActor | null = null;
let nayaraSprite: SpriteActor | null = null;
let ramonSprite: SpriteActor | null = null;
let lunaSprite: SpriteActor | null = null;
let montielSprite: SpriteActor | null = null;
let caimanSprite: SpriteActor | null = null;
let krimSprite: SpriteActor | null = null;

// Ubicaciones narrativas distribuidas por todo Canaima (aparecen conforme avanza la trama, no amontonados al inicio)
const NPC_HOMES = {
  luna: { x: 18, z: 132 },          // Paso del Río Tek / Gran Sabana (desde objetivo 2)
  montiel: { x: 82, z: -134 },      // Estación de campo en Isla Ratón (desde objetivo 3)
  caiman: { x: 10, z: 394 },        // Campamento de Caimán en la costa este (desde objetivo 1)
  krim: { x: 102, z: -146 },        // Mirador Laime rumbo al Salto Ángel (desde objetivo 3)
};

function syncStoryCast() {
  const obj = save.objective ?? 0;
  if (nayaraSprite) nayaraSprite.root.visible = true;
  if (caimanSprite) caimanSprite.root.visible = obj >= 1 && !save.flags?.caiman_derrotado;
  if (lunaSprite) lunaSprite.root.visible = obj >= 2;
  if (montielSprite) montielSprite.root.visible = obj >= 3;
  if (ramonSprite) ramonSprite.root.visible = obj >= 3;
  if (krimSprite) krimSprite.root.visible = obj >= 3;
  actionMoba.setStoryStage(obj);
}

loadSpriteCast(QUALITY).then(cast => {
  sanderSprite = cast.make('sander');
  hero.add(sanderSprite.root);
  const put = (id: string, x: number, z: number, faceX: number, faceZ: number) => {
    const actor = cast.make(id);
    actor.root.position.set(x, heightAt(x, z), z);
    actor.facing = Math.atan2(faceX - x, faceZ - z);
    scene.add(actor.root);
    return actor;
  };
  nayaraSprite = put('nayara', POI.nayara.x, POI.nayara.z, POI.start.x, POI.start.z);
  nayaraSprite.attachHeadMarker();
  ramonSprite = put('ramon', POI.abuelo.x, POI.abuelo.z, fx, wallZ);
  ramonSprite.attachHeadMarker();
  lunaSprite = put('luna', NPC_HOMES.luna.x, NPC_HOMES.luna.z, 12, 120);
  lunaSprite.attachHeadMarker();
  montielSprite = put('montiel', NPC_HOMES.montiel.x, NPC_HOMES.montiel.z, POI.islaLand.x, POI.islaLand.z);
  montielSprite.attachHeadMarker();
  caimanSprite = put('caiman', NPC_HOMES.caiman.x, NPC_HOMES.caiman.z, POI.canoeStart.x, POI.canoeStart.z);
  caimanSprite.attachHeadMarker();
  krimSprite = put('krim', NPC_HOMES.krim.x, NPC_HOMES.krim.z, fx, wallZ);
  krimSprite.attachHeadMarker();
  syncStoryCast();
});

const rig = new CameraRig(camera);
rig.yaw = Math.atan2(LAGUNA.x - POI.start.x, LAGUNA.z - 60 - POI.start.z);

const placeAt = (o: THREE.Object3D, x: number, z: number, faceX?: number, faceZ?: number) => {
  o.position.set(x, heightAt(x, z), z);
  if (faceX !== undefined && faceZ !== undefined) o.rotation.y = Math.atan2(faceX - x, faceZ - z);
};

const canoe = buildCuriara(); scene.add(canoe);
const canoeState = { x: POI.canoeStart.x, z: POI.canoeStart.z, yaw: Math.atan2(LAGUNA.x - POI.canoeStart.x, LAGUNA.z - POI.canoeStart.z), speed: 0, inside: false };
const dockMarks = [
  { name: 'Embarcadero — Laguna de Canaima', x: POI.canoeStart.x, z: POI.canoeStart.z + 10, land: { x: POI.start.x + 12, z: POI.start.z - 8 } },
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

// baliza de objetivo compacto para locais (nunca se sobrepõe aos NPCs, que usam HeadMarker discreto)
const beacon = new THREE.Group();
const beaconBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.16, 24, 10, 1, true),
  new THREE.MeshBasicMaterial({ color: 0xffe6a8, transparent: true, opacity: 0.08, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
beaconBeam.position.y = 12;
const beaconGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0),
  new THREE.MeshBasicMaterial({ color: 0xffe399, transparent: true, opacity: 0.78, depthWrite: false }));
beaconGem.position.y = 1.95;
beacon.add(beaconBeam, beaconGem); scene.add(beacon);

// ---------- Estado de juego ----------
type Mode = 'intro' | 'menu' | 'cine' | 'play' | 'pause' | 'panel' | 'dialogue' | 'foto' | 'fin';
let mode: Mode = 'intro';
let panelReturnMode: Mode = 'play';
let elapsed = 0;
let safePos = new THREE.Vector3(); let safeTimer = 0; let creatureTimer = 45; let creatureOff = 0;
let sens = 0.0025;
let lastLoc = '';
let saveTimer = 0;
let puzzleTime = 0;
let blockedToastAt = 0;
let sanderWasAirborne = false;
let sanderLandTimer = 0;
let sanderInteractTimer = 0;
const SANDER_INTERACT_DUR = 1.15;
const triggerSanderPickup = (dur = SANDER_INTERACT_DUR) => { sanderInteractTimer = dur; };
let ramonInteractTimer = 0;
const RAMON_INTERACT_DUR = 2.4;
const triggerRamonBlessing = (dur = RAMON_INTERACT_DUR) => { ramonInteractTimer = dur; };
let lunaInteractTimer = 0;
const LUNA_INTERACT_DUR = 2.2;
const triggerLunaPickup = (dur = LUNA_INTERACT_DUR) => { lunaInteractTimer = dur; };
let nayaraInteractTimer = 0;
const NAYARA_INTERACT_DUR = 2.2;
const triggerNayaraRadio = (dur = NAYARA_INTERACT_DUR) => { nayaraInteractTimer = dur; };
let montielInteractTimer = 0;
const MONTIEL_INTERACT_DUR = 2.4;
const triggerMontielPickup = (dur = MONTIEL_INTERACT_DUR) => { montielInteractTimer = dur; };
let caimanInteractTimer = 0;
const CAIMAN_INTERACT_DUR = 2.4;
const triggerCaimanPickup = (dur = CAIMAN_INTERACT_DUR) => { caimanInteractTimer = dur; };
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

function applyOutfit() { /* sprites use official sheets */ }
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
achievements.syncFromLocalStorage(save);
const discovery = new DiscoveryTracker();
discovery.sync(save.discoveredPois ?? []);

const photoMode = new PhotoModeController(renderer, scene, camera, Q.pixelRatio);
photoMode.getLocationName = () => zoneName(player.pos.x, player.pos.z) || 'Parque Nacional Canaima';
photoMode.getAutoFocusDistance = () => Math.max(1.5, Math.min(200, camera.position.distanceTo(hero.position)));
photoMode.getHour = () => weather.getHour();
photoMode.onSetHour = (h) => {
  weather.setHour(h);
  syncTimeBtn();
};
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
let photoPrevCyclePaused = false;
function enterPhotoMode() {
  rig.enterPhoto();
  mode = 'foto';
  photoPrevCyclePaused = weather.cyclePaused;
  weather.cyclePaused = true;
  input.unlock();
  photoMode.show(true);
  hud.show(false);
  touch.show(false);
  $('#pc-keys-bar').hidden = true;
}
function exitPhotoMode() {
  photoMode.show(false);
  weather.cyclePaused = photoPrevCyclePaused;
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
  syncStoryCast();
  persist();
  hud.objectives(save);
  audio.chime(true);
  if (save.objective < MAIN_MISSION.objectives.length) hud.toast(`Nuevo objetivo: <b>${MAIN_MISSION.objectives[save.objective].text}</b>`);
}

/** escena de historia que ocurre una sola vez por partida */
function beat(key: string, done?: () => void) {
  if (save.seen.includes(key)) return false;
  save.seen.push(key); persist();
  talk(key, done);
  return true;
}
function talk(key: string, done?: () => void) {
  mode = 'dialogue'; input.unlock(); syncControlUI();
  hud.dialogue(DIALOGUES[key], () => { mode = 'play'; syncControlUI(); done?.(); });
}

/** decisión que cambia la historia (se guarda para el próximo capítulo) */
function decide(id: string, who: string, prompt: string, opts: { label: string; set: () => void; then?: string }[], done?: () => void) {
  if (save.flags[id] !== undefined) { done?.(); return; }
  mode = 'dialogue'; input.unlock(); syncControlUI();
  hud.choice(who, prompt, opts.map(o => o.label), i => {
    const o = opts[i]; save.flags[id] = i; save.choices.push({ id, label: o.label }); o.set(); persist(); audio.chime();
    hud.toast('⚖️ Tu decisión cambiará lo que viene…', 3500);
    if (o.then) talk(o.then, done); else { mode = 'play'; syncControlUI(); done?.(); }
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
  mode = 'cine'; $('#cine-bars').hidden = false; syncControlUI();
}
function showCliffhanger(variant: string) {
  exportForNextChapter(save);
  mode = 'fin'; input.unlock(); $('#cine-bars').hidden = true; syncControlUI();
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
  $('#btn-keep').onclick = () => { tc.hidden = true; mode = 'play'; syncControlUI(); summit.showCreature(false); };
}

function collect(id: string) {
  if (save.gallery.includes(id)) return;
  triggerSanderPickup();
  save.gallery.push(id);
  const g = GALLERY.find(x => x.id === id)!;
  const displayName = g.localizedName?.[i18n.textLang] ?? g.name;
  hud.toast(`🎒 ${displayName} (${i18n.t.bagFound})`);
  audio.chime();
  flashPhoto();
  if (save.gallery.length === 1) setTimeout(() => { if (mode === 'play') beat('primer_hallazgo'); }, 900);
  if (save.gallery.length === 4) {
    hud.toast('🏅 Meta de galería cumplida. Desbloqueada: <b>Franela Vinotinto</b>', 6000);
  }
  achievements.checkCollectionMilestones(save);
  hud.objectives(save);
  persist();
}

puzzle.onSolved = () => {
  save.puzzleSolved = true; persist();
  fall.rainbow.visible = true;
  advanceObjective('enigma');
  setTimeout(() => {
    rig.playRail(
      [camera.position.clone(), new THREE.Vector3(fx + 40, 62, wallZ + 120), new THREE.Vector3(fx + 10, 48, wallZ + 75)],
      [new THREE.Vector3(fx, fallTop * 0.5, wallZ), new THREE.Vector3(fx, fallTop * 0.6, wallZ), new THREE.Vector3(fx, fallTop * 0.4, wallZ)],
      7, () => { rig.mode = 'hombro'; talk('enigma_ok', () => { advanceObjective('fin'); talk('post_enigma'); }); });
    mode = 'cine'; $('#cine-bars').hidden = false; syncControlUI();
  }, 900);
};
if (save.puzzleSolved) { fall.rainbow.visible = true; (fall.rainbowMat.uniforms.uA.value = 1); puzzle.restoreSolved(); }

function flashPhoto() {
  const f = document.createElement('div'); f.className = 'photo-flash'; document.body.appendChild(f);
  setTimeout(() => f.remove(), 450);
}

// ---------- Interacciones ----------
const canteenMax = () => (save.flags.cantimplora_plus ? 5 : 3);
interface Interactable { label: () => string; shortLabel?: () => string; pos: () => THREE.Vector3; r: number; ok: () => boolean; act: () => void; }
const interactables: Interactable[] = [
  { label: () => 'Hablar con <b>Nayara</b>', shortLabel: () => 'Nayara', pos: () => nayaraSprite?.root.position ?? new THREE.Vector3(), r: 3, ok: () => !canoeState.inside,
    act: () => {
      triggerNayaraRadio(2.2);
      if (objectiveId(save) === 'hablar_nayara') {
        talk('nayara_intro', () => decide('nayara', 'Nayara', '¿Le cuentas a Nayara lo del diario de tu papá?', [
          { label: 'Mostrarle la página del diario', set: () => { save.flags.nayaraTrust = 'confia'; triggerNayaraRadio(2.4); }, then: 'nayara_confia' },
          { label: 'Guardar el secreto: es algo personal', set: () => { save.flags.nayaraTrust = 'recela'; }, then: 'nayara_recela' },
        ], () => advanceObjective('hablar_nayara')));
      } else {
        talk(F('nayaraTrust') === 'recela' ? 'nayara_again_recela' : F('nayaraTrust') === 'confia' ? 'nayara_again_confia' : 'nayara_again');
      }
    } },
  { label: () => 'Hablar con el <b>abuelo Ramón</b>', shortLabel: () => 'Abuelo', pos: () => ramonSprite?.root.position ?? new THREE.Vector3(), r: 3.4, ok: () => !canoeState.inside && !!ramonSprite?.root.visible,
    act: () => {
      triggerRamonBlessing(1.8);
      talk('abuelo', () => decide('permiso_d', 'Abuelo Ramón', 'El abuelo te ofrece tabaco para pedir permiso a los mawari antes de subir al tepuy.', [
        { label: 'Pedir permiso al tepuy', set: () => { save.flags.permiso = true; triggerRamonBlessing(2.6); triggerSanderPickup(1.3); achievements.unlock(save, 'respeto_tepuy'); }, then: 'abuelo_permiso' },
        { label: 'No hay tiempo: seguir adelante', set: () => { save.flags.permiso = false; }, then: 'abuelo_sinpermiso' },
      ], () => advanceObjective('abuelo')));
    } },
  { label: () => 'Hablar con <b>Luna</b>', shortLabel: () => 'Luna', pos: () => lunaSprite?.root.position ?? new THREE.Vector3(), r: 3.2, ok: () => !canoeState.inside && !!lunaSprite?.root.visible,
    act: () => {
      triggerLunaPickup(2.2);
      talk('luna_playa');
    } },
  { label: () => 'Hablar con la <b>Dra. Montiel</b>', shortLabel: () => 'Montiel', pos: () => montielSprite?.root.position ?? new THREE.Vector3(), r: 3.2, ok: () => !canoeState.inside && !!montielSprite?.root.visible,
    act: () => {
      triggerMontielPickup(2.4);
      talk('montiel_campo');
    } },
  { label: () => 'Hablar con <b>Caimán</b>', shortLabel: () => 'Caimán', pos: () => caimanSprite?.root.position ?? new THREE.Vector3(), r: 3.4, ok: () => !canoeState.inside && !!caimanSprite?.root.visible,
    act: () => {
      triggerCaimanPickup(2.4);
      talk('caiman_playa', () => {
        if (!save.ambushesCleared.includes('caiman_playa')) actionMoba.triggerPlayaAmbushNow();
      });
    } },
  { label: () => 'Hablar con <b>Doña Bárbara</b> (Dueña de los Pantanales)', shortLabel: () => 'Bárbara', pos: () => actionMoba.barbaraGroup.position, r: 3.8, ok: () => !canoeState.inside,
    act: () => {
      if (!F('barbara')) {
        talk('barbara_intro', () => decide('barbara_d', 'Doña Bárbara · Dueña de los Pantanales', 'Su brebaje humea entre velas rojas. «El que entra al pantanal pacta conmigo… o la selva lo amarra.»', [
          {
            label: 'Pactar con Doña Bárbara (aceptar la Contra de raíz roja)',
            set: () => {
              save.flags.barbara = 'aliada';
              actionMoba.barbaraBlessing = true;
              achievements.unlock(save, 'duena_pantanales');
              recordJournal('barbara_pantanal');
            },
            then: 'barbara_pacto',
          },
          {
            label: 'Rechazar su macumba y romper el amarre del pantanal',
            set: () => {
              save.flags.barbara = 'rival';
              achievements.unlock(save, 'duena_pantanales');
              recordJournal('barbara_pantanal');
            },
            then: 'barbara_romper',
          },
        ], () => {
          if (F('barbara') === 'rival') actionMoba.startBarbaraRitual();
        }));
      } else if (F('barbara') === 'aliada') {
        talk('barbara_again_aliada');
      } else {
        talk('barbara_again_rival');
      }
    } },
  { label: () => 'Hablar con <b>Krim</b>', shortLabel: () => 'Krim', pos: () => krimSprite?.root.position ?? new THREE.Vector3(), r: 3.0, ok: () => !canoeState.inside && !!krimSprite?.root.visible,
    act: () => {
      talk('krim_playa');
    } },
  { label: () => 'Tomar o dejar el <b>cristal de luz</b>', shortLabel: () => 'Cristal', pos: () => summit.lightCrystal.position, r: 3, ok: () => summit.lightCrystal.visible && F('cristal') === undefined && save.objective >= 8,
    act: () => {
      triggerSanderPickup(1.4);
      decide('cristal_d', 'Valle de los Cristales', 'El cristal late como un corazón. Es cálido. Cargarlo te hará más lento… y dicen que atrae tormentas.', [
        { label: 'Tomar el cristal de luz', set: () => { save.flags.cristal = 'tomado'; carryCrystal(true); triggerSanderPickup(1.4); }, then: 'cristal_tomado' },
        { label: 'Solo fotografiarlo y dejarlo', set: () => { save.flags.cristal = 'respetado'; flashPhoto(); }, then: 'cristal_respetado' },
      ], () => { if (objectiveId(save) === 'cima') advanceObjective('cima'); advanceObjective('cristales'); });
    } },
  { label: () => 'Activar el <b>altar del Wazacá</b>', shortLabel: () => 'Altar', pos: () => summit.altar.position, r: 3.5, ok: () => objectiveId(save) === 'despertar' && !F('despertar'),
    act: () => {
      if (F('cristal') === 'tomado') decide('altar_d', 'Altar del Wazacá', 'El cristal vibra en tu mochila. El altar tiene su forma exacta.', [
        { label: 'Colocar el cristal en el altar', set: () => {} }, { label: 'Quedártelo y tocar el altar con la mano', set: () => {} },
      ], () => awaken(F('altar_d') === 0 ? 'colocar' : 'quedar'));
      else if (weather.state !== 'sol') { talk('altar_espera'); weather.forceNext('sol', 6 + Math.random() * 10); }
      else decide('altar_d', 'Altar del Wazacá', 'El sol cae sobre los glifos. Puedes esperar a que la luz haga su trabajo… o tocar el corazón del Wazacá.', [
        { label: 'Dejar que el sol despierte el altar', set: () => {} }, { label: 'Tocar el corazón del Wazacá', set: () => {} },
      ], () => awaken(F('altar_d') === 0 ? 'sol' : 'tocar'));
    } },
  { label: () => 'Usar la <b>escalera de cuerda</b> (atajo)', shortLabel: () => 'Subir', pos: () => new THREE.Vector3(summit.ladderBottom.x, heightAt(summit.ladderBottom.x, summit.ladderBottom.z), summit.ladderBottom.z), r: 4, ok: () => !!F('escalera'),
    act: () => { const p = SUMMIT.rampTop; player.pos.set(p.x, heightAt(p.x, p.z), p.z); player.vel.set(0, 0, 0); hud.toast('Subes por la escalera de cuerda hasta la cima.'); } },
  { label: () => 'Bajar por la <b>escalera de cuerda</b>', shortLabel: () => 'Bajar', pos: () => new THREE.Vector3(SUMMIT.ladderTop.x, heightAt(SUMMIT.ladderTop.x, SUMMIT.ladderTop.z), SUMMIT.ladderTop.z), r: 3, ok: () => !!F('escalera'),
    act: () => { const p = summit.ladderBottom; player.pos.set(p.x, heightAt(p.x, p.z), p.z); player.vel.set(0, 0, 0); hud.toast('Bajas por la escalera de cuerda.'); } },
  { label: () => 'Subir a la <b>curiara</b>', shortLabel: () => 'Curiara', pos: () => canoe.position, r: 18, ok: () => !canoeState.inside && save.objective >= 1,
    act: () => enterCanoe() },
  { label: () => 'Recoger <b>cantimplora</b>', shortLabel: () => 'Agua', pos: () => canteen.position, r: 2.2, ok: () => !save.inventory.cantimplora,
    act: () => { triggerSanderPickup(); save.inventory.cantimplora = 1; save.inventory.agua = canteenMax(); canteen.visible = false; persist(); hud.toast(touchActive ? 'Cantimplora en la mochila. Pulsa <b>💧</b> para beber.' : 'Cantimplora en la mochila. Tecla <b>1</b> para beber.'); } },
  ...puzzle.crystals.map((c, i) => ({
    label: () => `Girar <b>Piedra de Mawari ${i + 1}</b>`, shortLabel: () => 'Girar', pos: () => c.pos, r: 2.4,
    ok: () => !puzzle.solved && save.objective >= 5, act: () => { triggerSanderPickup(0.75); puzzle.rotate(i); },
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
      triggerSanderPickup(1.25);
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
        hud.objectives(save);
        persist();
        audio.chime(true);
      }
      mode = 'dialogue'; input.unlock(); syncControlUI();
      hud.dialogue(r.def.dialogue, () => { mode = 'play'; syncControlUI(); });
    },
  })),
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
  ...actionMoba.clueNodes.map(cl => ({
    label: () => `Inspeccionar evidencia: <b>${cl.def.title}</b>`,
    shortLabel: () => 'Evidencia',
    pos: () => cl.mesh.position,
    r: 3.2,
    ok: () => !canoeState.inside && !save.mysteryClues.includes(cl.def.id),
    act: () => {
      triggerSanderPickup(1.25);
      save.mysteryClues.push(cl.def.id);
      cl.mesh.visible = false;
      recordJournal(cl.def.journalId);
      hud.objectives(save);
      persist();
      audio.chime(true);
      const total = MYSTERY_CLUES.length;
      const found = save.mysteryClues.length;
      hud.toast(
        found >= 3
          ? `🔍 Evidencia ${found}/${total}: <b>${cl.def.title}</b>. ¡Abre <b>Tab → Misterio</b> para emitir tu veredicto!`
          : `🔍 Evidencia forense ${found}/${total}: <b>${cl.def.title}</b>`,
        5200,
      );
      mode = 'dialogue'; input.unlock();
      hud.dialogue(cl.def.dialogue, () => { mode = 'play'; syncControlUI(); });
    },
  })),
];

function triggerExplorerPulse() {
  expedition.triggerPulse(player.pos);
  audio.chime();
  // Buscar el punto de interés sin descubrir más cercano (evidencia, reliquia, prueba o hallazgo)
  const candidates: { name: string; x: number; z: number }[] = [];
  for (const cl of actionMoba.clueNodes) {
    if (!save.mysteryClues.includes(cl.def.id)) candidates.push({ name: `Evidencia · ${cl.def.title}`, x: cl.def.x, z: cl.def.z });
  }
  if (!F('barbara')) {
    candidates.push({ name: 'Santuario · Doña Bárbara (Pantanal)', x: BARBARA_POS.x, z: BARBARA_POS.z });
  }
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
    hud.toast('🧭 Pulso de Ernesto: ¡has descubierto todas las pistas, evidencias, pruebas y hallazgos de esta zona!', 4200);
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

function enterCanoe() {
  // Asegurar que la curiara esté flotando en agua libre al subir (evita atasco en la orilla)
  if (heightAt(canoeState.x, canoeState.z) > -0.35) {
    const dx = LAGUNA.x - canoeState.x;
    const dz = LAGUNA.z - canoeState.z;
    const len = Math.hypot(dx, dz) || 1;
    canoeState.x += (dx / len) * 6;
    canoeState.z += (dz / len) * 6;
  }
  canoeState.inside = true;
  canoeState.speed = 0;
  rig.mode = 'curiara';
  rig.yaw = canoeState.yaw;
  advanceObjective('subir_curiara');
  touch.setCanoe(true);
  syncControlUI();
  hud.toast(touchActive ? 'En la curiara: <b>joystick</b> para remar y girar, <b>✋</b> para bajar en un embarcadero.' : 'En la curiara: <b>W</b> avanza, <b>A/D</b> gira, <b>E</b> baja cerca de un embarcadero.');
}
function exitCanoe() {
  const near = dockMarks.find(d => Math.hypot(d.x - canoeState.x, d.z - canoeState.z) < 28);
  if (!near) { hud.toast('Acércate a un embarcadero (bandera amarilla) para bajar.'); return; }
  canoeState.inside = false; canoeState.speed = 0; rig.mode = 'hombro'; touch.setCanoe(false);
  player.pos.set(near.land.x, heightAt(near.land.x, near.land.z), near.land.z);
  player.vel.set(0, 0, 0);
  syncControlUI();
  if (near.name.includes('Isla')) { hud.location('Isla Ratón'); recordJournal('poi_isla'); advanceObjective('navegar'); talk('isla'); }
}

// ---------- Menús ----------
const showScreen = (id: string, v: boolean) => { $(id).hidden = !v; };
function startGame(fresh: boolean) {
  if (fresh) {
    clearSave(); save = newSave(); achievements.syncFromLocalStorage(save); updateDiaryButtons(); collectibles.forEach(c => (c.grp.visible = true)); canteen.visible = true;
    expedition.cancelTrial(); expedition.syncFound(save.relics, save.trials);
    actionMoba.hp = actionMoba.maxHp;
    actionMoba.syncState(save.mysteryClues, save.ambushesCleared, false);
    puzzle.reset(); fall.rainbow.visible = false; fall.rainbowMat.uniforms.uA.value = 0;
    player.pos.set(POI.start.x, heightAt(POI.start.x, POI.start.z), POI.start.z);
    Object.assign(canoeState, { x: POI.canoeStart.x, z: POI.canoeStart.z, yaw: Math.atan2(LAGUNA.x - POI.canoeStart.x, LAGUNA.z - POI.canoeStart.z), speed: 0, inside: false });
  } else restorePosition();
  hints.reset();
  hud.contextHint(null);
  expedition.syncFound(save.relics, save.trials);
  actionMoba.syncState(save.mysteryClues, save.ambushesCleared, F('barbara') === 'aliada');
  syncStoryCast();
  applyOutfit();
  summit.ladder.visible = !!F('escalera');
  summit.lightCrystal.visible = F('cristal') !== 'tomado';
  carryCrystal(F('cristal') === 'tomado' && !F('despertar'));
  summit.heli.visible = false; summit.showCreature(false);
  summit.beamMat.uniforms.uPower.value = F('despertar') ? 3 : 1;
  showScreen('#menu', false);
  audio.start(); audio.setVolume(Number(($('#vol') as HTMLInputElement).value));
  hud.objectives(save);
  save.discoveredPois ??= [];
  discovery.sync(save.discoveredPois);
  if (fresh || save.objective === 0) {
    mode = 'cine'; $('#cine-bars').hidden = false; syncControlUI();
    const L = LAGUNA;
    rig.playRail(
      [new THREE.Vector3(L.x + 120, 90, L.z + 140), new THREE.Vector3(L.x + 30, 60, L.z - 40), new THREE.Vector3(fx - 40, 70, wallZ + 260), new THREE.Vector3(POI.start.x - 6, 6, POI.start.z + 10)],
      [new THREE.Vector3(L.x, 0, L.z), new THREE.Vector3(fx, 80, wallZ), new THREE.Vector3(fx, fallTop * 0.7, wallZ), new THREE.Vector3(POI.start.x + 4, 2, POI.start.z - 10)],
      params.has('fast') ? 0.1 : 11, () => beginPlay());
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
  if (mode === 'menu' || mode === 'intro') return;
  save.pos = { x: player.pos.x, z: player.pos.z, yaw: player.yaw, canoe: { x: canoeState.x, z: canoeState.z, yaw: canoeState.yaw, inside: canoeState.inside } };
  persist();
}
function beginPlay() {
  $('#cine-bars').hidden = true; rig.mode = canoeState.inside ? 'curiara' : 'hombro';
  mode = 'play'; hud.show(true); hud.objectives(save); syncControlUI();
  lastLoc = zoneName(player.pos.x, player.pos.z);
  hud.location(lastLoc || 'Parque Nacional Canaima');
  recordJournal('inicio', true);
  if (save.objective === 0 && !save.seen.includes('tutorial')) {
    save.seen.push('tutorial');
    setTimeout(() => hud.toast(touchActive ? 'Izquierda: caminar/remar · Derecha: mirar · <b>✋</b> acción · <b>🧭</b> Pulso de Ernesto.' : '<b>WASD</b> caminar · <b>Ratón</b> mirar · <b>E</b> acción · <b>Q</b> Pulso de Ernesto.', 7000), 1200);
    setTimeout(() => hud.toast('Sigue la <b>columna dorada</b> o busca <b>pistas y Pruebas de Luz</b> por la sabana.', 6000), 4200);
  } else if (save.objective > 0) setTimeout(() => talk('bienvenida_vuelta'), 600);
}

// ---------- Intro cinematográfico (antes do menu) ----------
const introScreen = $('#intro-screen');
const introVideo = $<HTMLVideoElement>('#intro-video');
const introSkipBtn = $<HTMLButtonElement>('#intro-skip');
const introUnmuteBtn = $<HTMLButtonElement>('#intro-unmute');
const introHintEl = $('#intro-hint');
const replayIntroBtn = $<HTMLButtonElement>('#btn-replay-intro');
let introActive = false;
let introFinishing = false;
let introStartedAt = 0;

function finishIntroVideo(immediate = false) {
  if (!introActive && !immediate) return;
  if (introFinishing && !immediate) return;
  introFinishing = true;
  introActive = false;
  const revealMenu = () => {
    try { introVideo.pause(); introVideo.currentTime = 0; } catch {}
    introScreen.hidden = true;
    introScreen.classList.remove('fading');
    introUnmuteBtn.hidden = true;
    introFinishing = false;
    if (mode === 'intro') {
      mode = 'menu';
      showScreen('#menu', true);
    }
  };
  if (immediate) {
    revealMenu();
  } else {
    introScreen.classList.add('fading');
    setTimeout(revealMenu, 420);
  }
}

async function playIntroVideo(userGesture = false) {
  introFinishing = false;
  introActive = true;
  introStartedAt = performance.now();
  mode = 'intro';
  showScreen('#menu', false);
  audio.suspend();
  introScreen.classList.remove('fading');
  introScreen.hidden = false;
  introUnmuteBtn.hidden = true;
  try {
    introVideo.currentTime = 0;
  } catch {}
  introVideo.muted = false;
  try {
    await introVideo.play();
  } catch {
    if (userGesture) {
      finishIntroVideo(true);
      return;
    }
    // Navegador bloqueou autoplay com áudio: inicia sem som e mostra botão de ativar áudio
    introVideo.muted = true;
    try {
      await introVideo.play();
      if (introActive) introUnmuteBtn.hidden = false;
    } catch {
      finishIntroVideo(true);
    }
  }
}

introVideo.addEventListener('ended', () => finishIntroVideo(false));
introVideo.addEventListener('error', () => finishIntroVideo(true));
introUnmuteBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  introVideo.muted = false;
  introUnmuteBtn.hidden = true;
  introVideo.play().catch(() => {});
});
introSkipBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  finishIntroVideo(false);
});
window.addEventListener('keydown', (e) => {
  if (!introActive || introFinishing) return;
  if (e.repeat) return;
  if (performance.now() - introStartedAt < 450) return;
  e.preventDefault();
  finishIntroVideo(false);
});
replayIntroBtn.onclick = () => { playIntroVideo(true); };

$('#btn-start').onclick = () => startGame(true);
$('#btn-continue').hidden = !loadSave();
$('#btn-continue').onclick = () => startGame(false);
$('#btn-travel-diary').onclick = () => { showScreen('#menu', false); openPanel('diario', 'menu'); };
$('#btn-anime-gallery').onclick = () => { showScreen('#menu', false); openPanel('galeria', 'menu'); };
$('#btn-controls').onclick = () => alertBox(i18n.t.controlsBtn, (touchActive ? TOUCH_HELP : CONTROLS).map(([k, d]) => `<b>${k}</b> — ${d}`).join('<br>'));
$('#btn-credits').onclick = () => alertBox(i18n.t.creditsBtn, i18n.t.creditsHtml);
$('#btn-resume').onclick = () => resume();
$('#pause-close-x').onclick = () => resume();
$('#btn-pause-diary').onclick = () => { showScreen('#pause', false); openPanel('diario', 'pause'); };
$('#btn-panel').onclick = () => { showScreen('#pause', false); openPanel(); };
const tBtn = $('#btn-time-cycle');
const syncTimeBtn = () => { tBtn.textContent = `${i18n.t.cyclePrefix}: ${weather.getTimeBadge()} ↻`; };
syncTimeBtn();
tBtn.onclick = () => {
  const next = weather.advancePhase();
  syncTimeBtn();
  hud.toast(`${next.icon} ${i18n.t.cyclePrefix}: <b>${next.label}</b>`, 3200);
};
const ctrlBtn = $('#btn-ctrl-mode');
const syncCtrlBtn = () => {
  const m = getControlMode();
  const lbl = m === 'auto' ? i18n.t.ctrlModeAuto : m === 'touch' ? i18n.t.ctrlModeTouch : i18n.t.ctrlModeKeyboard;
  ctrlBtn.textContent = `${i18n.t.ctrlModePrefix}: ${lbl}`;
};
syncCtrlBtn();
ctrlBtn.onclick = () => {
  const order: ControlMode[] = ['auto', 'touch', 'keyboard'];
  const next = order[(order.indexOf(getControlMode()) + 1) % order.length];
  setControlMode(next);
  touchActive = isTouch();
  syncCtrlBtn();
  syncControlUI();
  const lbl = next === 'auto' ? i18n.t.ctrlModeAuto : next === 'touch' ? i18n.t.ctrlModeTouch : i18n.t.ctrlModeKeyboard;
  hud.toast(`🎮 ${i18n.t.ctrlModePrefix}: <b>${lbl}</b>`, 2800);
};
$('#pc-keys-toggle').onclick = () => $('#pc-keys-bar').classList.toggle('collapsed');
$('#btn-portrait-ok').onclick = () => document.body.classList.add('allow-portrait');
$('#btn-menu').onclick = () => { savePosition(); showScreen('#pause', false); hud.show(false); touch.show(false); $('#pc-keys-bar').hidden = true; mode = 'menu'; updateDiaryButtons(); showScreen('#menu', true); $('#btn-continue').hidden = false; };
const qBtn = $('#btn-quality');
const syncQualityBtn = () => { qBtn.textContent = QUALITY === 'alta' ? i18n.t.graphicsHigh : i18n.t.graphicsLow; };
syncQualityBtn();
qBtn.onclick = () => { savePosition(); setQuality(QUALITY === 'alta' ? 'baja' : 'alta'); location.reload(); };
const mBtn = $('#btn-music');
const musicPref = localStorage.getItem('sanderverse:musica') !== 'no';
audio.setMusic(musicPref);
const syncMusicBtn = () => { mBtn.textContent = audio.musicOn ? i18n.t.musicOn : i18n.t.musicOff; };
syncMusicBtn();
mBtn.onclick = () => { const on = !audio.musicOn; audio.setMusic(on); localStorage.setItem('sanderverse:musica', on ? 'si' : 'no'); syncMusicBtn(); };

// Configuración de idioma de Escritura (UI) y Audio/Voz (ES-VE / PT-BR / EN-US)
const selTextLang = $<HTMLSelectElement>('#sel-text-lang');
const selAudioLang = $<HTMLSelectElement>('#sel-audio-lang');
const menuTextLang = $<HTMLSelectElement>('#menu-text-lang');
const menuAudioLang = $<HTMLSelectElement>('#menu-audio-lang');
const voiceBtn = $<HTMLButtonElement>('#btn-voice');
const voiceTestBtn = $<HTMLButtonElement>('#btn-voice-test');

const applyTranslations = () => {
  const s = i18n.t;
  document.documentElement.lang = i18n.textLang;
  $('.tagline').textContent = s.tagline;
  $('.chapter').textContent = s.chapter;
  $('#btn-start').textContent = s.startBtn;
  $('#btn-continue').textContent = s.continueBtn;
  replayIntroBtn.textContent = i18n.textLang === 'pt-BR' ? '🎬 Rever Intro' : i18n.textLang === 'en-US' ? '🎬 Watch Intro' : '🎬 Ver Intro';
  introSkipBtn.textContent = i18n.textLang === 'pt-BR' ? 'Pular intro ⏭' : i18n.textLang === 'en-US' ? 'Skip intro ⏭' : 'Omitir intro ⏭';
  introUnmuteBtn.textContent = i18n.textLang === 'pt-BR' ? '🔊 Ativar som' : i18n.textLang === 'en-US' ? '🔊 Unmute' : '🔊 Activar sonido';
  introHintEl.textContent = i18n.textLang === 'pt-BR' ? 'Pressione qualquer tecla ou o botão para pular' : i18n.textLang === 'en-US' ? 'Press any key or button to skip' : 'Pulsa cualquier tecla o el botón para omitir';
  $('#btn-anime-gallery').textContent = s.postcardsBtn;
  $('#btn-download-godot').textContent = s.downloadGodotBtn;
  $('#btn-controls').textContent = s.controlsBtn;
  $('#btn-credits').textContent = s.creditsBtn;
  $('#btn-install-app').textContent = s.installBtn;
  $('#btn-pause-install').textContent = s.installBtn;
  $('#pause-title').textContent = s.pauseTitle;
  $('#btn-resume').textContent = s.resumeBtn;
  $('#btn-panel').textContent = s.galleryBagBtn;
  $('#lbl-sens').textContent = s.sensitivity;
  $('#lbl-vol').textContent = s.volume;
  $('#lbl-lang-title').textContent = s.settingsLangTitle;
  $('#lbl-text-lang').textContent = s.textLangLabel;
  $('#lbl-audio-lang').textContent = s.audioLangLabel;
  $('#lbl-menu-text-lang').textContent = s.textLangLabel;
  $('#lbl-menu-audio-lang').textContent = s.audioLangLabel;
  voiceBtn.textContent = i18n.voiceEnabled ? s.voiceOn : s.voiceOff;
  voiceTestBtn.textContent = s.voiceTestBtn;
  $('#btn-reset').textContent = s.resetBtn;
  $('#btn-menu').textContent = s.mainMenuBtn;

  selTextLang.value = i18n.textLang;
  menuTextLang.value = i18n.textLang;
  selAudioLang.value = i18n.audioLang;
  menuAudioLang.value = i18n.audioLang;

  const tabMap: Record<string, string> = {
    galeria: s.tabGaleria, diario: s.tabDiario, misterio: i18n.textLang === 'en-US' ? 'Mystery' : i18n.textLang === 'pt-BR' ? 'Mistério' : 'Misterio',
    logros: s.tabLogros, mochila: s.tabMochila, vestimentas: s.tabVestimentas, mapa: s.tabMapa, controles: s.tabControles,
  };
  document.querySelectorAll<HTMLButtonElement>('.tabs button[data-tab]').forEach(b => {
    const k = b.dataset.tab!;
    if (tabMap[k]) b.textContent = tabMap[k];
  });

  const count = (save.journal ?? []).length;
  const dLabel = count > 0 ? `${s.diaryBtn} (${count})` : s.diaryBtn;
  $('#btn-travel-diary').textContent = dLabel;
  $('#btn-pause-diary').textContent = dLabel;
  $('#dialogue .hint').textContent = touchActive ? s.dialogueHintTouch : s.dialogueHintPc;

  const pcKeys = [
    ['WASD', s.keysMove], ['Shift', s.keysRun], ['C', 'Sigilo'], ['F', 'Machete'], ['R', 'Terreno'], ['X', 'Esquiva'], ['K', 'Kai'],
    ['E', s.keysAct], ['Q', s.keysPulse], ['1', s.keysWater], ['V', s.keysScenes], ['P', s.keysPhoto], ['Tab', s.keysPanel],
  ];
  const pcList = $('.pc-keys-list');
  if (pcList) pcList.innerHTML = pcKeys.map(([k, v]) => `<span><b>${k}</b> ${v}</span>`).join('');
  renderScenicDrawer();

  syncTimeBtn();
  syncCtrlBtn();
  syncQualityBtn();
  syncMusicBtn();
  photoMode.refreshLanguage();
  if (hud.panelOpen) hud.renderPanelTab(save);
};

// ---------- Seletor Rápido de Cenários Icônicos (V) ----------
const scenicToggleBtn = $<HTMLButtonElement>('#btn-scenic-toggle');
const scenicDrawerEl = $('#scenic-drawer');
const scenicCloseBtn = $<HTMLButtonElement>('#btn-scenic-close');
const scenicTitleEl = $('#scenic-title');
const scenicListEl = $('#scenic-list');

function setScenicDrawerOpen(open: boolean) {
  scenicDrawerEl.hidden = !open;
  scenicToggleBtn.classList.toggle('open', open);
  if (open) input.unlock();
}

function teleportToScenic(vp: ScenicViewpoint) {
  canoeState.inside = false;
  canoeState.speed = 0;
  touch.setCanoe(false);
  rig.mode = 'hombro';
  const y = Math.max(WATER_Y + 0.15, heightAt(vp.x, vp.z));
  player.pos.set(vp.x, y, vp.z);
  player.vel.set(0, 0, 0);
  const dx = vp.lookAt[0] - vp.x;
  const dy = vp.lookAt[1] - (y + 1.52);
  const dz = vp.lookAt[2] - vp.z;
  const horiz = Math.max(0.01, Math.hypot(dx, dz));
  rig.yaw = Math.atan2(dx, dz);
  rig.pitch = THREE.MathUtils.clamp(-Math.atan2(dy, horiz), -0.42, 0.72);
  player.yaw = rig.yaw;
  rig.followYaw = null;
  hero.position.copy(player.pos);
  rig.snap(hero.position);
  weather.setHour(vp.idealHour);
  syncTimeBtn();
  setScenicDrawerOpen(false);
  const lang = i18n.textLang;
  const title = vp.name[lang];
  hud.location(title);
  hud.toast(`${vp.icon} <b>${title}</b>`, 3600);
  audio.chime();
}

function renderScenicDrawer() {
  const lang = i18n.textLang;
  scenicToggleBtn.textContent = i18n.t.scenesBtn;
  scenicTitleEl.textContent = i18n.t.scenesTitle;
  scenicListEl.innerHTML = '';
  for (const vp of scenicViewpoints) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'scenic-item';
    btn.innerHTML = `<span class="sc-ico">${vp.icon}</span><span><div class="sc-name">${vp.name[lang]}</div><div class="sc-sub">${vp.subtitle[lang]}</div></span>`;
    btn.onclick = () => teleportToScenic(vp);
    scenicListEl.appendChild(btn);
  }
}
scenicToggleBtn.onclick = () => setScenicDrawerOpen(Boolean(scenicDrawerEl.hidden));
scenicCloseBtn.onclick = () => setScenicDrawerOpen(false);

const onTextLangPick = (val: string) => { i18n.setTextLang(val as LangCode); };
const onAudioLangPick = (val: string) => {
  i18n.setAudioLang(val as LangCode);
  i18n.speak(i18n.audioStrings.voiceSample, true);
};
selTextLang.onchange = () => onTextLangPick(selTextLang.value);
menuTextLang.onchange = () => onTextLangPick(menuTextLang.value);
selAudioLang.onchange = () => onAudioLangPick(selAudioLang.value);
menuAudioLang.onchange = () => onAudioLangPick(menuAudioLang.value);
voiceBtn.onclick = () => { i18n.setVoiceEnabled(!i18n.voiceEnabled); };
voiceTestBtn.onclick = () => { i18n.speak(i18n.audioStrings.voiceSample, true); };
i18n.subscribe(applyTranslations);
applyTranslations();

$('#prompt').addEventListener('pointerdown', e => { e.preventDefault(); input.tap('KeyE'); });
$('#cine-bars').addEventListener('pointerdown', () => { if (mode === 'cine') rig.skipRail(); });
canvas.addEventListener('pointerdown', () => { if (mode === 'cine' && touchActive) rig.skipRail(); });
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { savePosition(); audio.suspend(); if (mode === 'play') pause(); }
  else if (mode !== 'menu' && mode !== 'intro') audio.resume();
});
window.addEventListener('pagehide', savePosition);
$('#btn-reset').onclick = () => { clearSave(); achievements.clearLocalStore(); location.reload(); };
($('#sens') as HTMLInputElement).oninput = e => { sens = Number((e.target as HTMLInputElement).value); };
($('#vol') as HTMLInputElement).oninput = e => {
  const v = Number((e.target as HTMLInputElement).value);
  audio.setVolume(v);
  i18n.setVolume(v);
};
$('#panel-close').onclick = () => closePanel();
canvas.addEventListener('click', () => { if (mode === 'play' && !touchActive) input.lock(); });

function alertBox(title: string, html: string) {
  const tc = $('#title-card'); tc.hidden = false;
  tc.innerHTML = `<button type="button" class="modal-close-x" id="tc-close-x" aria-label="Cerrar">✕</button><h1>${title}</h1><p>${html}</p><button class="primary" id="tc-ok">Volver</button>`;
  const close = () => { tc.hidden = true; };
  $('#tc-ok').onclick = close;
  $('#tc-close-x').onclick = close;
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
  ssaoPass?.setSize(window.innerWidth, window.innerHeight);
  bloomPass?.setSize(window.innerWidth / 2, window.innerHeight / 2);
  photoMode.resize(window.innerWidth, window.innerHeight);
});

// ---------- Bucle ----------
const clock = new THREE.Clock();
function zoneName(x: number, z: number) {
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
  if (mode === 'cine' && (input.hit('Space') || input.hit('Enter') || input.hit('Escape'))) rig.skipRail();
  if (mode === 'dialogue' && hud.choiceOpen) { for (let k = 0; k < 3; k++) if (input.hit('Digit' + (k + 1)) || input.hit('Numpad' + (k + 1))) hud.pick(k); }
  else if (mode === 'dialogue' && (input.hit('KeyE') || input.hit('Space') || input.hit('Enter'))) hud.advance();
  if ((mode === 'play' || mode === 'panel') && (input.hit('Tab') || input.hit('KeyI'))) {
    if (mode === 'panel') closePanel(); else openPanel();
  }
  if ((mode === 'play' || mode === 'panel') && input.hit('KeyJ')) {
    if (mode === 'panel') closePanel(); else openPanel('diario');
  }
  if (mode === 'play' && input.hit('KeyQ')) triggerExplorerPulse();
  if (mode === 'play' && input.hit('KeyV')) setScenicDrawerOpen(Boolean(scenicDrawerEl.hidden));
  if (mode === 'play' && input.hit('KeyM')) hud.showMap = !hud.showMap;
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
      fog: scene.fog as THREE.FogExp2,
      sun,
      sunDir,
      hemi,
      skyUniforms: sky.uniforms,
      waterUniforms: water.uniforms,
      groundFog,
      wallMist,
      volumetricFog,
      rain,
      vaporTint: climateZones.setAtmosphereTint,
      renderer,
      baseExposure: 1.05,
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
        const s = i18n.t;
        const msgs = {
          sol: s.weatherClear,
          nublado: s.weatherDenseFog,
          niebla: summitNow ? s.weatherSummitFog : s.weatherDenseFog,
          lluvia: crystalStorm ? s.weatherStormCrystal : s.weatherMountainRain,
        };
        hud.toast(msgs[next], 3600);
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
  const wpState = weatherParticles.update(
    dt,
    t,
    camera.position,
    player.pos.y,
    weather.state,
    climate.windX,
    climate.windZ,
    (scene.fog as THREE.FogExp2).color,
    mode === 'play',
    (ev, onSummitNow) => {
      const s = i18n.t;
      if (ev === 'lluvia_tropical') {
        hud.toast(s.weatherTropicalRain, 4200);
        audio.thunder(false);
      } else if (ev === 'neblina_cumbre') {
        hud.toast(onSummitNow ? s.weatherSummitFog : s.weatherDenseFog, 4200);
      } else if (ev === 'calma') {
        hud.toast(s.weatherMistClearing, 3200);
      }
    },
    {
      hour: weather.getHour(),
      sunDir,
      sunColor: sun.color,
      horizonGlow: sky.uniforms.uHorizonGlow.value,
      nightFactor: weather.nightFactor,
    },
  );
  // Aplicar reducción real de visibilidad cuando hay neblina densa de cumbre o lluvia tropical
  if (wpState.visibilityReduction > 0.02) {
    if (scene.fog instanceof THREE.FogExp2) {
      scene.fog.density = Math.min(0.026, scene.fog.density * (1 + wpState.visibilityReduction * 1.45));
    } else if (scene.fog instanceof THREE.Fog) {
      const visMul = 1 - wpState.visibilityReduction * 0.56;
      scene.fog.near = Math.max(12, scene.fog.near * visMul);
      scene.fog.far = Math.max(95, scene.fog.far * visMul);
    }
  }
  achievements.checkContinuousMilestones(save, {
    dt,
    isPlaying: mode === 'play',
    speed: canoeState.inside ? Math.abs(canoeState.speed) : player.speedNow,
    altitude: player.pos.y,
    stormOrDenseFogActive:
      wpState.event === 'lluvia_tropical' ||
      wpState.event === 'neblina_cumbre' ||
      weather.state === 'lluvia' ||
      weather.state === 'niebla',
  });
  summit.wisps.forEach(w => (w.visible = F('permiso') === true && onSummit && weather.state !== 'sol'));

  // jugador / curiara
  const stats = outfit().stats;
  if (mode === 'play') {
    // secuencia cinemática automática al entrar en zonas de interés del Salto Ángel
    checkSaltoAngelCinematic({
      zones: saltoAngelZones,
      seen: save.seen,
      playerPos: player.pos,
      inCanoe: canoeState.inside,
      camera,
      rig,
      onStart: (zone) => {
        mode = 'cine';
        $('#cine-bars').hidden = false;
        syncControlUI();
        hud.location(zone.title);
        if (zone.id.includes('poza')) recordJournal('poi_poza', true);
        else if (zone.id.includes('mirador')) recordJournal('poi_mirador', true);
        else if (zone.id.includes('canon') || zone.id.includes('churun')) recordJournal('poi_churun', true);
        persist();
      },
      onEnd: () => {
        $('#cine-bars').hidden = true;
        rig.mode = canoeState.inside ? 'curiara' : 'hombro';
        mode = 'play';
        syncControlUI();
      },
    });
    if (canoeState.inside) {
      const ax = input.axis();
      const f = ax.f > 0 ? ax.f : ax.f * 0.65;
      const turn = -ax.s;
      audio.paddleTick(t, Math.abs(f) > 0.2);
      canoeState.speed += (f * 13 - canoeState.speed) * Math.min(1, dt * 2.4);
      canoeState.yaw += turn * dt * 1.45 * Math.min(1, 0.65 + Math.abs(canoeState.speed) / 5);
      const nx = canoeState.x + Math.sin(canoeState.yaw) * canoeState.speed * dt;
      const nz = canoeState.z + Math.cos(canoeState.yaw) * canoeState.speed * dt;
      const curH = heightAt(canoeState.x, canoeState.z);
      const isWater = (x: number, z: number) => heightAt(x, z) < -0.1;
      const canGo = (x: number, z: number) => {
        const h = heightAt(x, z);
        if (h < curH - 0.02) return true; // siempre permite salir hacia agua más profunda
        const bowX = x + Math.sin(canoeState.yaw) * 2.2;
        const bowZ = z + Math.cos(canoeState.yaw) * 2.2;
        return isWater(x, z) && (isWater(bowX, bowZ) || heightAt(bowX, bowZ) < h);
      };
      if (canGo(nx, nz)) {
        canoeState.x = nx; canoeState.z = nz;
      } else if (canGo(nx, canoeState.z)) {
        canoeState.x = nx; canoeState.speed *= 0.85;
      } else if (canGo(canoeState.x, nz)) {
        canoeState.z = nz; canoeState.speed *= 0.85;
      } else {
        canoeState.speed *= 0.35;
      }
      player.pos.set(canoeState.x, WATER_Y, canoeState.z);
      player.yaw = canoeState.yaw; player.speedNow = 0;
      // la cámara sigue suavemente la proa
      let d = canoeState.yaw - rig.yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
      if (performance.now() - input.lastLookTime > 1200) rig.yaw += d * Math.min(1, dt * 1.5);
      // escenas del viaje en curiara
      if (Math.hypot(canoeState.x - POI.canoeStart.x, canoeState.z - POI.canoeStart.z) > 45) beat('curiara_sale');
      if (canoeState.z < 0 && canoeState.z > -100) beat('canon', () => decide('montiel_d', 'Radio · Dra. Montiel', '«Sander, ¿has visto balsas mineras en el río?»', [
        { label: 'Reportar las balsas que vi río abajo', set: () => { save.flags.montiel = 'aliada'; save.flags.mineros_alerta = true; }, then: 'montiel_aliada' },
        { label: 'No decir nada todavía', set: () => { save.flags.montiel = 'duda'; }, then: 'montiel_duda' },
      ]));
    } else {
      player.update(dt, input, rig.yaw, stats, raining);
      rig.followYaw = touchActive && player.speedNow > 1 ? player.yaw : null;
      if (player.blockedMsg && t > blockedToastAt) {
        blockedToastAt = t + 6;
        hud.toast(player.blockedMsg === 'agua' ? 'El agua es profunda: usa la <b>curiara</b>.' : player.blockedMsg === 'sinfuerza' ? 'Sin fuerzas para escalar: resbalas. Descansa o bebe agua (<b>1</b>).' : 'Pared vertical de arenisca: busca <b>La Rampa</b>.');
      }
      safeTimer += dt;
      if (player.onGround && !player.falling && safeTimer > 1.5) { safeTimer = 0; safePos.copy(player.pos); }
      if (player.falling && player.pos.y < heightAt(player.pos.x, player.pos.z) - 14) {
        player.falling = false; player.pos.copy(safePos); player.vel.set(0, 0, 0);
        hud.toast('Caíste en la grieta de nubes… Corre y salta (<b>Shift + Espacio</b>) para cruzarla.', 5000);
      }
      if (player.climbing && !save.seen.includes('tip_escalar')) { save.seen.push('tip_escalar'); hud.toast('🧗 Escalando: gastas resistencia. Si se agota, resbalas.', 5000); }
    }
    // beber
    const maxWater = canteenMax();
    if (input.hit('Digit1')) {
      if (!save.inventory.cantimplora) hud.toast('No tienes cantimplora. Está en el campamento.');
      else if ((save.inventory.agua ?? 0) <= 0) hud.toast('Cantimplora vacía. Rellénala en el río o en el Fogón Pemón.');
      else { save.inventory.agua--; player.stamina = stats.staminaMax; actionMoba.heal(32); persist(); hud.toast(`Bebes agua fresca (${save.inventory.agua}/${maxWater}). Resistencia al máximo y +32 Salud.`); }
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
    const nearDock = canoeState.inside && dockMarks.some(d => Math.hypot(d.x - canoeState.x, d.z - canoeState.z) < 22);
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
    } else if (nearWater) {
      hud.prompt(`<b>${K}</b> Rellenar cantimplora`);
      touch.setActionHint('Llenar');
    } else {
      hud.prompt(null);
      touch.setActionHint(null);
    }
    if (!canoeState.inside && input.hit('KeyE')) {
      if (best) best.act();
      else if (nearWater) { save.inventory.agua = maxWater; persist(); hud.toast('Cantimplora llena (agua de río: en la vida real, potabilízala).'); }
    }
    // llegar al mirador
    if (objectiveId(save) === 'mirador' && Math.hypot(player.pos.x - 104, player.pos.z + 150) < 22) { advanceObjective('mirador'); hud.location('Mirador Laime'); setTimeout(() => beat('mirador_llega'), 1500); }
    // capítulo en la cima
    const oid = objectiveId(save);
    const near = (p: { x: number; z: number }, r: number) => Math.hypot(player.pos.x - p.x, player.pos.z - p.z) < r;
    if (oid === 'rampa' && near(RAMP[0], 14)) beat('rampa_base');
    if (oid === 'rampa' && player.pos.y > 172 && near(SUMMIT.rampTop, 30)) {
      advanceObjective('rampa'); save.flags.escalera = true; summit.ladder.visible = true; hud.location('Cima del Auyantepuy');
      beat('cima_llega', () => {
        if (F('nayaraTrust') === 'confia') setTimeout(() => { audio.radioStatic(0.5); talk('radio_nayara_cima'); }, 6000);
        else if (F('montiel') === 'aliada' || Math.random() < 0.4) setTimeout(() => { audio.radioStatic(0.5); talk('radio_montiel_cima'); }, 9000);
      });
      hud.toast('🪜 Atajo desbloqueado: <b>escalera de cuerda</b> entre la cima y la base.', 6000);
    }
    if (oid === 'cima' && near(SUMMIT.crystals, 22)) { advanceObjective('cima'); hud.location('Valle de los Cristales'); }
    if (oid === 'wazaca' && near(SUMMIT.wazaca, 30)) { advanceObjective('wazaca'); hud.location('Ruinas del Wazacá'); beat('wazaca_llega'); }
    // gancho: algo inexplicable en las nubes desde el primer minuto, y luego al azar
    creatureTimer -= dt;
    if (creatureTimer <= 0) {
      if (creatureOff > 0) { summit.showCreature(false); creatureOff = 0; creatureTimer = 90 + Math.random() * 150; }
      else if (!F('final') && (Math.random() < (F('permiso') === false ? 0.7 : 0.45) || !save.seen.includes('criatura_vista'))) {
        summit.showCreature(true, 'circle'); creatureOff = 1; creatureTimer = 22;
        setTimeout(() => { if (mode === 'play' && summit.creatureVisible) beat('criatura_vista'); }, 6000);
      } else creatureTimer = 60 + Math.random() * 120;
    }
    if (save.objective <= 1 && elapsed > 14) beat('luz_cima');
    // pista del enigma si pasa un rato sin resolverse
    if (objectiveId(save) === 'enigma' && Math.hypot(player.pos.x - 104, player.pos.z + 150) < 25) {
      puzzleTime += dt;
      if (puzzleTime > 50) beat('pista_enigma');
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
    situational.update({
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
  } else hud.prompt(null);

  // visuales
  canoe.position.set(canoeState.x, WATER_Y + Math.sin(t * 1.8) * 0.06 - 0.05, canoeState.z);
  canoe.rotation.set(Math.sin(t * 1.3) * 0.02, canoeState.yaw, Math.sin(t * 1.7) * 0.03);
  hero.position.copy(player.pos);
  if (canoeState.inside) hero.position.y = canoe.position.y + 0.35;
  if (player.swimming && !canoeState.inside) hero.position.y = WATER_Y - 0.56 + Math.sin(t * 2.2) * 0.03;
  const airborneNow = !canoeState.inside && !player.swimming && !player.onGround;
  if (sanderWasAirborne && !airborneNow) sanderLandTimer = 0.24;
  sanderWasAirborne = airborneNow;
  if (sanderLandTimer > 0) sanderLandTimer = Math.max(0, sanderLandTimer - dt);
  if (sanderInteractTimer > 0) sanderInteractTimer = Math.max(0, sanderInteractTimer - dt);
  if (sanderSprite) {
    const swim = player.swimming && !canoeState.inside;
    const jumping = airborneNow && player.vel.y > 0.15;
    const falling = airborneNow && player.vel.y <= 0.15;
    const interacting = sanderInteractTimer > 0 ? sanderInteractTimer / SANDER_INTERACT_DUR : 0;
    const crouching = !canoeState.inside && !swim && !airborneNow && input.down('KeyC');
    sanderSprite.facing = player.yaw;
    sanderSprite.update(dt, t, camera, player.speedNow, {
      sitting: canoeState.inside,
      swimming: swim,
      jumping,
      falling,
      landing: sanderLandTimer > 0,
      interacting,
      crouching,
      running: player.speedNow > 5.1,
    });
  }
  if (player.wading && player.speedNow > 0.8 && !canoeState.inside) splash.emit(player.pos, t);
  splash.update(dt);
  const isDialogueOpen = mode !== 'play';
  if (nayaraInteractTimer > 0) nayaraInteractTimer = Math.max(0, nayaraInteractTimer - dt);
  if (nayaraSprite) {
    const nPos = nayaraSprite.root.position;
    const dxPlayer = player.pos.x - nPos.x;
    const dzPlayer = player.pos.z - nPos.z;
    const distToPlayer = Math.hypot(dxPlayer, dzPlayer);
    const nayaraInteracting = nayaraInteractTimer > 0 ? nayaraInteractTimer / NAYARA_INTERACT_DUR : 0;
    const nayaraTalking = isDialogueOpen && distToPlayer < 6.2 && nayaraInteracting <= 0;
    let nayaraSpeed = 0;
    let nayaraCrouching = false;

    if (!isDialogueOpen && nayaraInteracting <= 0) {
      if (distToPlayer < 5.8) {
        nayaraSprite.facing = Math.atan2(dxPlayer, dzPlayer);
      } else {
        // Ronda viva de guia pemón perto da praia e da curiara
        const cycle = (t + 4.0) % 16.0;
        if (cycle < 7.0) {
          const ang = (cycle / 7.0) * Math.PI * 2.0;
          const tx = POI.nayara.x + Math.cos(ang) * 1.45;
          const tz = POI.nayara.z + Math.sin(ang) * 1.25;
          const vx = tx - nPos.x;
          const vz = tz - nPos.z;
          const stepLen = Math.hypot(vx, vz);
          if (stepLen > 0.02) {
            nayaraSprite.facing = Math.atan2(vx, vz);
            const moveStep = Math.min(stepLen, dt * 1.25);
            nPos.x += (vx / stepLen) * moveStep;
            nPos.z += (vz / stepLen) * moveStep;
            nPos.y = heightAt(nPos.x, nPos.z);
            nayaraSpeed = 1.35;
          }
        } else if (cycle > 11.2 && cycle < 14.0) {
          nayaraCrouching = true;
        }
      }
    } else if (distToPlayer < 8.0) {
      nayaraSprite.facing = Math.atan2(dxPlayer, dzPlayer);
    }

    nayaraSprite.update(dt, t, camera, nayaraSpeed, {
      interacting: nayaraInteracting,
      talking: nayaraTalking,
      crouching: nayaraCrouching,
    });
    nayaraSprite.updateHeadMarker(dt, player.pos, camera, isDialogueOpen, 3.5);
  }
  if (ramonInteractTimer > 0) ramonInteractTimer = Math.max(0, ramonInteractTimer - dt);
  if (ramonSprite && ramonSprite.root.visible) {
    const rPos = ramonSprite.root.position;
    const dxPlayer = player.pos.x - rPos.x;
    const dzPlayer = player.pos.z - rPos.z;
    const distToPlayer = Math.hypot(dxPlayer, dzPlayer);
    const ramonInteracting = ramonInteractTimer > 0 ? ramonInteractTimer / RAMON_INTERACT_DUR : 0;
    const ramonTalking = isDialogueOpen && distToPlayer < 6.5 && ramonInteracting <= 0;
    let ramonSpeed = 0;
    let ramonCrouching = false;

    if (!isDialogueOpen && ramonInteracting <= 0) {
      if (distToPlayer < 6.2) {
        // Olha para o Sander e gesticula suavemente quando o jogador se aproxima
        ramonSprite.facing = Math.atan2(dxPlayer, dzPlayer);
      } else {
        // Ciclo vivo no acampamento: caminha devagar com o cajado, para e descansa
        const cycle = t % 18.0;
        if (cycle < 7.5) {
          const ang = (cycle / 7.5) * Math.PI * 2.0;
          const tx = POI.abuelo.x + Math.cos(ang) * 1.35;
          const tz = POI.abuelo.z + Math.sin(ang) * 1.35;
          const vx = tx - rPos.x;
          const vz = tz - rPos.z;
          const stepLen = Math.hypot(vx, vz);
          if (stepLen > 0.02) {
            ramonSprite.facing = Math.atan2(vx, vz);
            const moveStep = Math.min(stepLen, dt * 1.05);
            rPos.x += (vx / stepLen) * moveStep;
            rPos.z += (vz / stepLen) * moveStep;
            rPos.y = heightAt(rPos.x, rPos.z);
            ramonSpeed = 1.15;
          }
        } else if (cycle > 13.0 && cycle < 16.2) {
          ramonCrouching = true;
        }
      }
    } else if (distToPlayer < 8.0) {
      ramonSprite.facing = Math.atan2(dxPlayer, dzPlayer);
    }

    ramonSprite.update(dt, t, camera, ramonSpeed, {
      interacting: ramonInteracting,
      talking: ramonTalking,
      crouching: ramonCrouching,
    });
    ramonSprite.updateHeadMarker(dt, player.pos, camera, isDialogueOpen, 3.5);
  }
  if (lunaInteractTimer > 0) lunaInteractTimer = Math.max(0, lunaInteractTimer - dt);
  if (lunaSprite && lunaSprite.root.visible) {
    const lPos = lunaSprite.root.position;
    const dxPlayer = player.pos.x - lPos.x;
    const dzPlayer = player.pos.z - lPos.z;
    const distToPlayer = Math.hypot(dxPlayer, dzPlayer);
    const lunaInteracting = lunaInteractTimer > 0 ? lunaInteractTimer / LUNA_INTERACT_DUR : 0;
    const lunaTalking = isDialogueOpen && distToPlayer < 6.0 && lunaInteracting <= 0;
    let lunaSpeed = 0;
    let lunaCrouching = false;
    let lunaJumping = false;

    if (!isDialogueOpen && lunaInteracting <= 0) {
      if (distToPlayer < 5.2) {
        lunaSprite.facing = Math.atan2(dxPlayer, dzPlayer);
      } else {
        const cycle = (t + 2.5) % 15.0;
        if (cycle < 6.5) {
          const ang = (cycle / 6.5) * Math.PI * 2.0;
          const baseX = NPC_HOMES.luna.x;
          const baseZ = NPC_HOMES.luna.z;
          const tx = baseX + Math.cos(ang) * 1.6;
          const tz = baseZ + Math.sin(ang) * 1.3;
          const vx = tx - lPos.x;
          const vz = tz - lPos.z;
          const stepLen = Math.hypot(vx, vz);
          if (stepLen > 0.02) {
            lunaSprite.facing = Math.atan2(vx, vz);
            const moveStep = Math.min(stepLen, dt * 1.45);
            lPos.x += (vx / stepLen) * moveStep;
            lPos.z += (vz / stepLen) * moveStep;
            lPos.y = heightAt(lPos.x, lPos.z);
            lunaSpeed = 1.5;
          }
        } else if (cycle > 9.5 && cycle < 11.8) {
          lunaCrouching = true;
        } else if (cycle >= 11.8 && cycle < 12.35) {
          lunaJumping = true;
        }
      }
    } else if (distToPlayer < 8.0) {
      lunaSprite.facing = Math.atan2(dxPlayer, dzPlayer);
    }

    lunaSprite.update(dt, t, camera, lunaSpeed, {
      interacting: lunaInteracting,
      talking: lunaTalking,
      crouching: lunaCrouching,
      jumping: lunaJumping,
    });
    lunaSprite.updateHeadMarker(dt, player.pos, camera, isDialogueOpen, 3.5);
  }
  if (montielInteractTimer > 0) montielInteractTimer = Math.max(0, montielInteractTimer - dt);
  if (montielSprite && montielSprite.root.visible) {
    const mPos = montielSprite.root.position;
    const dxPlayer = player.pos.x - mPos.x;
    const dzPlayer = player.pos.z - mPos.z;
    const distToPlayer = Math.hypot(dxPlayer, dzPlayer);
    const montielInteracting = montielInteractTimer > 0 ? montielInteractTimer / MONTIEL_INTERACT_DUR : 0;
    const montielTalking = isDialogueOpen && distToPlayer < 6.2 && montielInteracting <= 0;
    let montielSpeed = 0;
    let montielCrouching = false;

    if (!isDialogueOpen && montielInteracting <= 0) {
      if (distToPlayer < 5.6) {
        montielSprite.facing = Math.atan2(dxPlayer, dzPlayer);
      } else {
        // Ronda científica da Dra. Montiel coletando amostras em Isla Ratón
        const cycle = (t + 6.0) % 17.0;
        if (cycle < 7.2) {
          const ang = (cycle / 7.2) * Math.PI * 2.0;
          const baseX = NPC_HOMES.montiel.x;
          const baseZ = NPC_HOMES.montiel.z;
          const tx = baseX + Math.cos(ang) * 1.5;
          const tz = baseZ + Math.sin(ang) * 1.25;
          const vx = tx - mPos.x;
          const vz = tz - mPos.z;
          const stepLen = Math.hypot(vx, vz);
          if (stepLen > 0.02) {
            montielSprite.facing = Math.atan2(vx, vz);
            const moveStep = Math.min(stepLen, dt * 1.2);
            mPos.x += (vx / stepLen) * moveStep;
            mPos.z += (vz / stepLen) * moveStep;
            mPos.y = heightAt(mPos.x, mPos.z);
            montielSpeed = 1.3;
          }
        } else if (cycle > 11.0 && cycle < 14.2) {
          montielCrouching = true;
        }
      }
    } else if (distToPlayer < 8.0) {
      montielSprite.facing = Math.atan2(dxPlayer, dzPlayer);
    }

    montielSprite.update(dt, t, camera, montielSpeed, {
      interacting: montielInteracting,
      talking: montielTalking,
      crouching: montielCrouching,
    });
    montielSprite.updateHeadMarker(dt, player.pos, camera, isDialogueOpen, 3.5);
  }
  if (caimanInteractTimer > 0) caimanInteractTimer = Math.max(0, caimanInteractTimer - dt);
  if (caimanSprite && caimanSprite.root.visible) {
    const cPos = caimanSprite.root.position;
    const dxPlayer = player.pos.x - cPos.x;
    const dzPlayer = player.pos.z - cPos.z;
    const distToPlayer = Math.hypot(dxPlayer, dzPlayer);
    const caimanInteracting = caimanInteractTimer > 0 ? caimanInteractTimer / CAIMAN_INTERACT_DUR : 0;
    const caimanTalking = isDialogueOpen && distToPlayer < 6.4 && caimanInteracting <= 0;
    let caimanSpeed = 0;
    let caimanCrouching = false;

    if (!isDialogueOpen && caimanInteracting <= 0) {
      if (distToPlayer < 5.6) {
        caimanSprite.facing = Math.atan2(dxPlayer, dzPlayer);
      } else {
        // Ronda suspeita de Caimán em seu acampamento na costa leste
        const cycle = (t + 2.5) % 18.0;
        if (cycle < 7.6) {
          const ang = (cycle / 7.6) * Math.PI * 2.0;
          const baseX = NPC_HOMES.caiman.x;
          const baseZ = NPC_HOMES.caiman.z;
          const tx = baseX + Math.cos(ang) * 1.6;
          const tz = baseZ + Math.sin(ang) * 1.25;
          const vx = tx - cPos.x;
          const vz = tz - cPos.z;
          const stepLen = Math.hypot(vx, vz);
          if (stepLen > 0.02) {
            caimanSprite.facing = Math.atan2(vx, vz);
            const moveStep = Math.min(stepLen, dt * 1.15);
            cPos.x += (vx / stepLen) * moveStep;
            cPos.z += (vz / stepLen) * moveStep;
            cPos.y = heightAt(cPos.x, cPos.z);
            caimanSpeed = 1.25;
          }
        } else if (cycle > 11.4 && cycle < 14.6) {
          caimanCrouching = true;
        }
      }
    } else if (distToPlayer < 8.0) {
      caimanSprite.facing = Math.atan2(dxPlayer, dzPlayer);
    }

    caimanSprite.update(dt, t, camera, caimanSpeed, {
      interacting: caimanInteracting,
      talking: caimanTalking,
      crouching: caimanCrouching,
    });
    caimanSprite.updateHeadMarker(dt, player.pos, camera, isDialogueOpen, 3.5);
  }
  if (krimSprite && krimSprite.root.visible) {
    const kPos = krimSprite.root.position;
    const dxPlayer = player.pos.x - kPos.x;
    const dzPlayer = player.pos.z - kPos.z;
    const distToPlayer = Math.hypot(dxPlayer, dzPlayer);
    let krimSpeed = 0;

    if (!isDialogueOpen) {
      if (distToPlayer < 5.0) {
        krimSprite.facing = Math.atan2(dxPlayer, dzPlayer);
      } else {
        const cycle = (t + 4.0) % 14.0;
        if (cycle < 6.5) {
          const ang = (cycle / 6.5) * Math.PI * 2.0;
          const baseX = NPC_HOMES.krim.x;
          const baseZ = NPC_HOMES.krim.z;
          const tx = baseX + Math.cos(ang) * 1.35;
          const tz = baseZ + Math.sin(ang) * 1.1;
          const vx = tx - kPos.x;
          const vz = tz - kPos.z;
          const stepLen = Math.hypot(vx, vz);
          if (stepLen > 0.02) {
            krimSprite.facing = Math.atan2(vx, vz);
            const moveStep = Math.min(stepLen, dt * 1.3);
            kPos.x += (vx / stepLen) * moveStep;
            kPos.z += (vz / stepLen) * moveStep;
            kPos.y = heightAt(kPos.x, kPos.z);
            krimSpeed = 1.4;
          }
        }
      }
    } else if (distToPlayer < 7.5) {
      krimSprite.facing = Math.atan2(dxPlayer, dzPlayer);
    }

    krimSprite.update(dt, t, camera, krimSpeed);
    krimSprite.updateHeadMarker(dt, player.pos, camera, isDialogueOpen, 3.5);
  }
  const tacState = actionMoba.update(dt, t, player, input, canoeState.inside, mode === 'play');
  if (mode === 'play') {
    hud.tacticalHud(tacState);
  } else {
    $('#moba-bar').hidden = true;
    $('#boss-bar').hidden = true;
    $('#stealth-vignette').classList.remove('active');
  }
  puzzle.update(t);
  fall.update(t, sunDir, sun.color, water.uniforms.uSky.value, weather.nightFactor);
  godRays.update(t, sunDir, sun.color, weather.rainIntensity, weather.nightFactor, weather.crimsonBand);
  wallMist.update(t);
  summit.update(t, dt, sun.color, weather.nightFactor);
  landmarks.update(t, sun.color, weather.nightFactor);
  sabana.update(t, player.pos, climate.windX, climate.windZ, dt, canoeState.inside ? Math.abs(canoeState.speed) : player.speedNow, sunDir, sun.color, weather.nightFactor);
  vegetation.update(t, climate.windX, climate.windZ, player.pos, sunDir, sun.color, weather.nightFactor);
  fireflies.update(dt, t, player.pos, weather.nightFactor, climate.windX, climate.windZ);
  // Bloom óptico sutil de lente de documentário 4K (apenas reflexos solares na água e nuvens altas)
  if (bloomPass) {
    bloomPass.strength = 0.15 + weather.crimsonBand * 0.06;
    bloomPass.threshold = 1.12;
  }
  lod.update(dt, camera.position);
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
        hud.objectives(save);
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
  fauna.update(dt, t, player.pos, player.speedNow, () => { if (mode === 'play') situational.notifyFaunaStartled(t); });
  if (crystalLight.visible) crystalLight.position.copy(player.pos).add(new THREE.Vector3(0, 1.6, 0));
  groundFog.update(t, camera.position);
  volumetricFog.update(t, dt, camera.position, sunDir, climate.windX, climate.windZ);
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
  sky.uniforms.uTime.value = t;
  sky.mesh.position.copy(camera.position);
  rain.update(dt, camera.position, climate.windX, climate.windZ);
  if (scene.fog instanceof THREE.FogExp2) {
    water.uniforms.fogColor.value.copy(scene.fog.color);
    water.uniforms.fogNear.value = 30;
    water.uniforms.fogFar.value = Math.min(2000, 3.0 / Math.max(0.0005, scene.fog.density));
  } else if (scene.fog instanceof THREE.Fog) {
    water.uniforms.fogColor.value.copy(scene.fog.color);
    water.uniforms.fogNear.value = scene.fog.near;
    water.uniforms.fogFar.value = scene.fog.far;
  }

  if (mode !== 'menu') {
    const maxW = canteenMax();
    const icons = [weather.getTimeBadge(), weather.getBadge(stats.rain), climate.badge, save.inventory.cantimplora ? `💧 ${save.inventory.agua}/${maxW}` : ''].filter(Boolean);
    hud.vitals(player.stamina, stats.staminaMax, icons);
    touch.setDrink(!!save.inventory.cantimplora, save.inventory.agua ?? 0, maxW);
    const marks: MinimapMarker[] = [];
    const id = objectiveId(save);
    const objPos: Record<string, { x: number; z: number }> = {
      hablar_nayara: POI.nayara, subir_curiara: { x: canoeState.x, z: canoeState.z }, navegar: POI.isla, mirador: { x: 104, z: -150 },
      abuelo: POI.abuelo, enigma: { x: 104, z: -150 }, fin: { x: fx, z: wallZ },
      rampa: RAMP[0], cima: SUMMIT.crystals, cristales: SUMMIT.crystals, wazaca: SUMMIT.wazaca, despertar: summit.altarPos,
    };
    const done = save.objective >= MAIN_MISSION.objectives.length;
    if (!done) marks.push({ ...objPos[id], color: '#f3d79a', kind: 'objective', clampToEdge: true });
    // Indicadores visuais de pontos de interesse (flora rara, rochas icônicas, cachoeira, cristais) revelados por proximidade
    const discoveredMarks = discovery.update(dt, player.pos.x, player.pos.z, mode === 'play', (poi, toastHtml) => {
      save.discoveredPois ??= [];
      if (!save.discoveredPois.includes(poi.id)) {
        save.discoveredPois.push(poi.id);
        persist();
      }
      audio.chime();
      hud.toast(toastHtml, 4200);
    });
    for (const dm of discoveredMarks) {
      marks.push({
        x: dm.x,
        z: dm.z,
        color: dm.color,
        kind: dm.kind,
        pulse: dm.pulse,
        clampToEdge: false,
      });
    }
    // Pistas y pruebas cercanas en el minimapa para incentivar la exploración
    for (const r of expedition.relicNodes) {
      if (!save.relics.includes(r.def.id) && Math.hypot(r.def.x - player.pos.x, r.def.z - player.pos.z) < 110) {
        marks.push({ x: r.def.x, z: r.def.z, color: '#ff9d42', kind: 'relic', clampToEdge: false });
      }
    }
    for (const tr of expedition.trialStarts) {
      if (!save.trials.includes(tr.def.id) && Math.hypot(tr.def.start.x - player.pos.x, tr.def.start.z - player.pos.z) < 110) {
        marks.push({ x: tr.def.start.x, z: tr.def.start.z, color: '#6df2e2', kind: 'trial', clampToEdge: false });
      }
    }
    // Evidencias forenses del misterio y santuario de Doña Bárbara en el minimapa
    for (const cl of actionMoba.clueNodes) {
      if (!save.mysteryClues.includes(cl.def.id) && Math.hypot(cl.def.x - player.pos.x, cl.def.z - player.pos.z) < 120) {
        marks.push({ x: cl.def.x, z: cl.def.z, color: '#e1495b', kind: 'relic', pulse: 0.85, clampToEdge: false });
      }
    }
    if (!F('barbara') && Math.hypot(BARBARA_POS.x - player.pos.x, BARBARA_POS.z - player.pos.z) < 130) {
      marks.push({ x: BARBARA_POS.x, z: BARBARA_POS.z, color: '#c43e4c', kind: 'objective', clampToEdge: false });
    }
    const op = objPos[id];
    const isNpcTarget = id === 'hablar_nayara' || id === 'abuelo';
    beacon.visible = !done && !isNpcTarget && id !== 'fin' && mode === 'play';
    if (op) {
      const by = id === 'subir_curiara' ? WATER_Y : heightAt(op.x, op.z);
      beacon.position.set(op.x, by, op.z);
      beaconGem.rotation.y = t * 1.5; beaconGem.position.y = 1.95 + Math.sin(t * 2.8) * 0.05;
      const dist = Math.hypot(op.x - player.pos.x, op.z - player.pos.z);
      (beaconBeam.material as THREE.MeshBasicMaterial).opacity = THREE.MathUtils.clamp(dist / 160, 0.03, 0.14);
      hud.distance(done ? null : dist);
    }
    hud.minimap(player.pos.x, player.pos.z, player.yaw, marks, t);
    const activeHint = hints.update({
      dt,
      isPlaying: mode === 'play',
      chapterDone: done,
      objectiveId: id,
      objectiveTitle: done ? '' : MAIN_MISSION.objectives[save.objective].text,
      playerX: player.pos.x,
      playerZ: player.pos.z,
      targetX: op?.x,
      targetZ: op?.z,
      touchActive,
    });
    hud.contextHint(mode === 'play' ? activeHint : null);
  } else {
    hud.contextHint(null);
  }
  {
    const mi = mesaInfo(player.pos.x, player.pos.z);
    const nearWall = mi.s < 1.5 ? 1 - Math.min(1, Math.max(0, (mi.s - 1) / 0.5)) : 0;
    const riverPt = nearestRiverPoint(player.pos.x, player.pos.z);
    const riverDist = riverPt.dist;
    const gorgeFactor =
      player.pos.z < 20 && player.pos.z > -210 && riverDist < 50
        ? THREE.MathUtils.clamp(1 - riverDist / 50, 0, 1) * 0.9
        : 0;
    const ri = rampInfo(player.pos.x, player.pos.z);
    const rampFactor = ri.d < 16 ? (1 - ri.d / 16) * 0.8 : 0;
    const inCanyon = Math.max(gorgeFactor, rampFactor, nearWall * 0.85);
    // Densidade real de vegetação densa (mata de galeria nos rios, Ilha Ratón, garganta do Salto Ángel e encosta verde)
    const distFallHoriz = Math.hypot(camera.position.x - fx, camera.position.z - wallZ);
    const galleryJungle = riverDist > 7 && riverDist < 54 ? THREE.MathUtils.clamp(1 - Math.abs(riverDist - 22) / 34, 0, 1) * 0.9 : riverDist <= 7 ? 0.55 : 0;
    const islaJungle = THREE.MathUtils.clamp(1 - Math.hypot(player.pos.x - 76, player.pos.z + 96) / 96, 0, 1) * 0.96;
    const gorgeJungle = THREE.MathUtils.clamp(1 - Math.hypot(player.pos.x - fx, player.pos.z - (wallZ + 38)) / 135, 0, 1) * 0.92;
    const talusForest = mi.s > 1.0 && mi.s < 1.48 ? THREE.MathUtils.clamp(1 - Math.abs(mi.s - 1.2) / 0.28, 0, 1) * 0.88 : 0;
    const summitBareFade = 1 - THREE.MathUtils.clamp((player.pos.y - 98) / 48, 0, 0.94);
    const vegetationDensity = THREE.MathUtils.clamp(
      Math.max(0.14, galleryJungle, islaJungle, gorgeJungle, talusForest) * summitBareFade,
      0.04,
      1.0,
    );
    // Direção da mata fechada mais próxima (beira do rio / copa da Ilha Ratón / encosta) para orientar emissores 3D
    const dirRx = riverPt.x - player.pos.x;
    const dirRz = riverPt.z - player.pos.z;
    const rLen = Math.hypot(dirRx, dirRz) || 1;
    const bankOffset = riverDist < 16 ? -18 : 16;
    const foliagePos = {
      x: riverPt.x + (dirRx / rLen) * bankOffset,
      y: Math.max(WATER_Y + 3.5, player.pos.y + 1.5),
      z: riverPt.z + (dirRz / rLen) * bankOffset,
    };
    const riverProximity = THREE.MathUtils.clamp(
      Math.max(1 - riverDist / 62, 1 - Math.hypot(player.pos.x + 2, player.pos.z - 420) / 95),
      0,
      1,
    );
    camera.getWorldDirection(_camFwd);
    audio.update(
      t,
      distFallHoriz,
      Math.min(riverDist, Math.hypot(player.pos.x - fx, player.pos.z - wallZ - 14) - 10),
      raining || wpState.tropicalRainBoost > 0.35,
      {
        listenerPos: { x: camera.position.x, y: camera.position.y, z: camera.position.z },
        listenerForward: { x: _camFwd.x, y: _camFwd.y, z: _camFwd.z },
        listenerUp: { x: camera.up.x, y: camera.up.y, z: camera.up.z },
        waterfallPos: { x: fx, y: fallTop * 0.55, z: wallZ },
        waterfallBasePos: { x: fx, y: 2.0, z: wallZ + 14 },
        riverPos: { x: riverPt.x, y: WATER_Y + 0.5, z: riverPt.z },
        altitude: player.pos.y,
        nearWall,
        inCanyon,
        windSpeed: climate.windSpeed + wpState.windBoost * 0.9,
        rainIntensity: Math.min(1, weather.rainIntensity + wpState.tropicalRainBoost * 0.78),
        fogDensity: Math.min(1, weather.fogDensityNorm + wpState.summitFogBoost * 0.68),
        nightFactor: weather.nightFactor,
        vegetationDensity,
        riverProximity,
        foliagePos,
      },
    );
  }

  if (mode === 'foto') photoMode.render(t);
  else if (composer) composer.render();
  else renderer.render(scene, camera);
  input.endFrame();
  if (isSoftwareGl) afterDraw(tick);
  else requestAnimationFrame(tick);
}

// ---------- Ganchos de prueba (headless) ----------
declare global { interface Window { __sv: unknown } }
window.__sv = {
  nayara: () => nayaraSprite ? ({ x: nayaraSprite.root.position.x, y: nayaraSprite.root.position.y, z: nayaraSprite.root.position.z, r: nayaraSprite.facing }) : ({ x: 0, y: 0, z: 0, r: 0 }),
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
  forcePlay: () => { hud.closePanel(); $('#pause').hidden = true; $('#title-card').hidden = true; $('#cine-bars').hidden = true; rig.mode = canoeState.inside ? 'curiara' : 'hombro'; rig.yaw = canoeState.inside ? canoeState.yaw : rig.yaw; mode = 'play'; hud.show(true); hud.objectives(save); },
  weather,
  weatherParticles,
  i18n,
  volumetricFog,
  fireflies,
  lod,
  discovery,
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
  scenicViewpoints,
  teleportToScenic,
  altar: summit.altarPos,
  ready: true,
};

$('#loading').hidden = true;
if (isSoftwareGl) afterDraw(tick);
else requestAnimationFrame(tick);
if (params.has('autostart')) {
  finishIntroVideo(true);
  startGame(true);
} else {
  playIntroVideo(false);
}
