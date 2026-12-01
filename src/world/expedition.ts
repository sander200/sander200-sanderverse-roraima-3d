import * as THREE from 'three';
import { heightAt } from './terrain';
import { POI, WATER_Y } from './layout';
import { SUMMIT } from './summit';
import { toon } from '../player/toon';

export interface StoryRelicDef {
  id: string;
  title: string;
  arc: string;
  location: string;
  x: number;
  z: number;
  journalId: string;
  repeatableRest?: boolean;
  upgradeCanteen?: boolean;
  dialogue: { who: string; text: string }[];
}

export interface MawariTrialDef {
  id: string;
  name: string;
  location: string;
  start: { x: number; z: number };
  timeLimit: number;
  rings: { x: number; z: number; yOff: number }[];
}

/** 6 objetos interactivos 3D ligados a los arcos narrativos del Sanderverse */
export const STORY_RELICS: StoryRelicDef[] = [
  {
    id: 'brujula_ernesto',
    title: 'Brújula de vuelo de Ernesto',
    arc: 'Arco Principal · El Diario de Ernesto',
    location: 'Campamento de Canaima',
    x: POI.start.x - 11,
    z: POI.start.z - 8,
    journalId: 'rel_brujula',
    dialogue: [
      { who: 'Sander', text: 'Es la brújula de latón de mi papá… la aguja no apunta al norte, sino directo hacia la cima del Auyantepuy.' },
      { who: 'Ka', text: '«En la tapa grabó tres palabras: “Sigue la luz, no el oro”. Estuvo aquí antes de desaparecer.»' },
    ],
  },
  {
    id: 'cocar_krim',
    title: 'Pluma de guacamaya de Krim y Lucha',
    arc: 'Arco M · Los Niños Desaparecidos',
    location: 'Orilla de la Aldea Pemón',
    x: 68,
    z: 204,
    journalId: 'rel_cocar',
    dialogue: [
      { who: 'Sander', text: 'Un trenzado rojo con tres plumas de guacamaya recién atadas. Tiene las marcas de juego de Krim y Lucha.' },
      { who: 'Ka', text: '«Dicen que los niños de la aldea siguen a las luces del río cuando cae la neblina… habrá que cuidarlos en los próximos capítulos.»' },
    ],
  },
  {
    id: 'radio_mineros',
    title: 'Bitácora minera en el Churún',
    arc: 'Arco G · Los Mineros del Tepuy',
    location: 'Playa Sur de Isla Ratón',
    x: POI.islaLand.x - 12,
    z: POI.islaLand.z + 10,
    journalId: 'rel_mineros',
    dialogue: [
      { who: 'Sander', text: 'Una radio de onda corta abandonada junto a bidones vacíos… aún chisporrotea una frecuencia cifrada.' },
      { who: 'Radio (estática)', text: '«…balsa cuatro en el Churún. El patrón quiere las lecturas del cristal en la cima antes de que llegue Montiel…»' },
      { who: 'Ka', text: '«No solo buscan oro: saben del brillo en el Auyantepuy. Esta prueba le servirá a la Dra. Montiel.»' },
    ],
  },
  {
    id: 'fogon_pemon',
    title: 'Fogón y tambor Pemón',
    arc: 'Sabiduría Pemón · Bei y Doña Bárbara',
    location: 'Sendero hacia el Mirador Laime',
    x: 92,
    z: -134,
    journalId: 'rel_fogon',
    repeatableRest: true,
    dialogue: [
      { who: 'Sander', text: 'Las brasas aún guardan calor y el tambor huele a resina de moriche. Un lugar seguro para recobrar el aliento.' },
      { who: 'Ka', text: '«Aquí los viajeros antiguos tocaban tres golpes suaves para anunciar su paso a los mawari. Resistencia y cantimplora al máximo.»' },
    ],
  },
  {
    id: 'caja_guardaparques',
    title: 'Maletín de Inparques',
    arc: 'Equipo de Expedición',
    location: 'Base de La Rampa',
    x: 118,
    z: -162,
    journalId: 'rel_guardaparques',
    upgradeCanteen: true,
    dialogue: [
      { who: 'Sander', text: 'Un maletín sellado de los guardaparques con filtro de agua y una funda térmica para la cantimplora.' },
      { who: 'Ka', text: '«¡Mejora conseguida! Ahora la cantimplora guarda hasta 5 tragos para resistir la escalada por La Rampa.»' },
    ],
  },
  {
    id: 'sello_wazaca',
    title: 'Estela sellada de los Mawari',
    arc: 'Rumbo al Capítulo IV · Sarisariñama',
    location: 'Meseta del Auyantepuy',
    x: (SUMMIT.crystals.x + SUMMIT.wazaca.x) * 0.5 + 8,
    z: (SUMMIT.crystals.z + SUMMIT.wazaca.z) * 0.5 + 6,
    journalId: 'rel_sello',
    dialogue: [
      { who: 'Sander', text: 'Esta piedra negra tiene un mapa tallado en espiral: el Auyantepuy conectado con dos simas gigantes bajo la selva.' },
      { who: 'Ka', text: '«Sarisariñama… y más al este, el Monte Roraima. El misterio del Wazacá apenas comienza.»' },
    ],
  },
];

/** 3 Pruebas de Luz Mawari: circuitos cronometrados de carrera y salto que añaden acción y ritmo */
export const MAWARI_TRIALS: MawariTrialDef[] = [
  {
    id: 'trial_sabana',
    name: 'Carrera de la Sabana',
    location: 'Laguna de Canaima',
    start: { x: POI.start.x + 14, z: POI.start.z - 12 },
    timeLimit: 32,
    rings: [
      { x: POI.start.x + 26, z: POI.start.z - 20, yOff: 1.4 },
      { x: POI.start.x + 36, z: POI.start.z - 32, yOff: 1.9 },
      { x: POI.start.x + 24, z: POI.start.z - 46, yOff: 1.5 },
      { x: POI.start.x + 8, z: POI.start.z - 34, yOff: 2.1 },
    ],
  },
  {
    id: 'trial_isla',
    name: 'Senda del Estruendo',
    location: 'Mirador Laime',
    start: { x: 96, z: -138 },
    timeLimit: 34,
    rings: [
      { x: 108, z: -142, yOff: 1.5 },
      { x: 114, z: -156, yOff: 1.8 },
      { x: 96, z: -162, yOff: 1.6 },
      { x: 86, z: -148, yOff: 2.0 },
    ],
  },
  {
    id: 'trial_cima',
    name: 'Salto sobre las Nubes',
    location: 'Cima del Auyantepuy',
    start: { x: SUMMIT.rampTop.x + 6, z: SUMMIT.rampTop.z - 6 },
    timeLimit: 36,
    rings: [
      { x: SUMMIT.rampTop.x + 16, z: SUMMIT.rampTop.z - 14, yOff: 1.6 },
      { x: SUMMIT.rampTop.x + 24, z: SUMMIT.rampTop.z - 26, yOff: 2.0 },
      { x: SUMMIT.rampTop.x + 10, z: SUMMIT.rampTop.z - 34, yOff: 1.8 },
      { x: SUMMIT.rampTop.x - 2, z: SUMMIT.rampTop.z - 22, yOff: 2.1 },
    ],
  },
];

function buildRelicMesh(id: string): THREE.Group {
  const g = new THREE.Group();
  const baseRing = new THREE.Mesh(
    new THREE.RingGeometry(0.55, 0.72, 24),
    new THREE.MeshBasicMaterial({ color: 0xf7d88b, side: THREE.DoubleSide, transparent: true, opacity: 0.72 }),
  );
  baseRing.rotation.x = -Math.PI / 2;
  baseRing.position.y = 0.08;
  g.add(baseRing);

  const floatGroup = new THREE.Group();
  floatGroup.name = 'float';
  g.add(floatGroup);

  if (id === 'brujula_ernesto') {
    const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 0.42, 7), toon(0x7c6654));
    pedestal.position.y = 0.21;
    g.add(pedestal);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.09, 14), toon(0xd4a238));
    body.rotation.x = 0.45;
    const face = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.1, 12), toon(0xf6ecd2));
    face.rotation.x = 0.45;
    const needle = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.34, 4), toon(0xc93b2b, { emissive: 0x551208 }));
    needle.rotation.z = Math.PI * 0.5;
    needle.position.y = 0.06;
    floatGroup.add(body, face, needle);
    floatGroup.position.y = 0.88;
  } else if (id === 'cocar_krim') {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 1.05, 6), toon(0x6e472b));
    post.position.y = 0.52;
    g.add(post);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.055, 6, 14), toon(0xc93b2b));
    band.rotation.x = Math.PI * 0.5;
    floatGroup.add(band);
    for (const [ang, col] of [[-0.45, 0xe8b92a], [0, 0x268bd2], [0.45, 0xd64531]] as const) {
      const f = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.55, 5), toon(col));
      f.position.set(Math.sin(ang) * 0.18, 0.24, 0);
      f.rotation.z = -ang;
      floatGroup.add(f);
    }
    floatGroup.position.y = 1.1;
  } else if (id === 'radio_mineros') {
    const crate = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.48, 0.54), toon(0x6e5136));
    crate.position.y = 0.24;
    g.add(crate);
    const radio = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.3, 0.24), toon(0x3a434a));
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.02, 0.65, 5), toon(0x9ca5ad));
    ant.position.set(0.16, 0.42, 0);
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff9f2e }));
    led.position.set(-0.12, 0.04, 0.13);
    floatGroup.add(radio, ant, led);
    floatGroup.position.y = 0.72;
  } else if (id === 'fogon_pemon') {
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const st = new THREE.Mesh(new THREE.DodecahedronGeometry(0.18, 0), toon(0x6d6864));
      st.position.set(Math.cos(a) * 0.56, 0.12, Math.sin(a) * 0.56);
      g.add(st);
    }
    for (let i = 0; i < 3; i++) {
      const log = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.75, 5), toon(0x4a2f1e));
      log.rotation.z = Math.PI * 0.5;
      log.rotation.y = (i / 3) * Math.PI;
      log.position.y = 0.14;
      g.add(log);
    }
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.19, 0.48, 9), toon(0x9c6538));
    drum.position.set(0.85, 0.24, 0.2);
    g.add(drum);
    const flame1 = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.62, 6), new THREE.MeshBasicMaterial({ color: 0xff8c2b }));
    const flame2 = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.42, 5), new THREE.MeshBasicMaterial({ color: 0xffe066 }));
    flame2.position.y = 0.08;
    floatGroup.add(flame1, flame2);
    floatGroup.position.y = 0.46;
  } else if (id === 'caja_guardaparques') {
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.36, 0.46), toon(0x3f6b47));
    const strap1 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.39, 0.49), toon(0xe0b548));
    strap1.position.x = -0.18;
    const strap2 = strap1.clone();
    strap2.position.x = 0.18;
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.03, 5, 10, Math.PI), toon(0x222624));
    handle.position.y = 0.19;
    floatGroup.add(box, strap1, strap2, handle);
    floatGroup.position.y = 0.52;
  } else {
    // Estela sellada de los Mawari
    const stele = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.85, 0.32), toon(0x2c2b33));
    stele.position.y = 0.92;
    g.add(stele);
    const rune = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), new THREE.MeshBasicMaterial({ color: 0x62f2e8 }));
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.03, 6, 16), new THREE.MeshBasicMaterial({ color: 0xf7d88b }));
    floatGroup.add(rune, halo);
    floatGroup.position.set(0, 1.35, 0.24);
  }
  return g;
}

export interface ExpeditionSystem {
  group: THREE.Group;
  relicNodes: { def: StoryRelicDef; mesh: THREE.Group }[];
  trialStarts: { def: MawariTrialDef; mesh: THREE.Group }[];
  activeTrial: {
    def: MawariTrialDef;
    remaining: number;
    collected: number;
  } | null;
  startTrial: (def: MawariTrialDef) => void;
  cancelTrial: () => void;
  triggerPulse: (origin: THREE.Vector3) => void;
  syncFound: (foundRelics: string[], completedTrials: string[]) => void;
  update: (
    dt: number,
    t: number,
    playerPos: THREE.Vector3,
    callbacks: {
      onRingCollected: (collected: number, total: number) => void;
      onTrialComplete: (def: MawariTrialDef) => void;
      onTrialFail: (def: MawariTrialDef) => void;
    },
  ) => void;
}

export function buildExpedition(): ExpeditionSystem {
  const group = new THREE.Group();
  group.name = 'expedicion';

  // 1. Reliquias e pistas 3D de la historia
  const relicNodes = STORY_RELICS.map(def => {
    const mesh = buildRelicMesh(def.id);
    mesh.position.set(def.x, heightAt(def.x, def.z), def.z);
    group.add(mesh);
    return { def, mesh };
  });

  // 2. Tótems de inicio de Pruebas de Luz Mawari
  const trialStarts = MAWARI_TRIALS.map(def => {
    const g = new THREE.Group();
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.56, 0.75, 6), toon(0x4b4340));
    base.position.y = 0.37;
    const crystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.42, 0),
      new THREE.MeshBasicMaterial({ color: 0xffe078 }),
    );
    crystal.name = 'gem';
    crystal.position.y = 1.48;
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.68, 0.045, 6, 20),
      new THREE.MeshBasicMaterial({ color: 0x7df5e6, transparent: true, opacity: 0.85 }),
    );
    ring.name = 'ring';
    ring.position.y = 1.48;
    g.add(base, crystal, ring);
    g.position.set(def.start.x, heightAt(def.start.x, def.start.z), def.start.z);
    group.add(g);
    return { def, mesh: g };
  });

  // 3. Anillos activos de la Prueba de Luz
  const activeRingGroup = new THREE.Group();
  group.add(activeRingGroup);
  let activeRings: { pos: THREE.Vector3; mesh: THREE.Group; taken: boolean }[] = [];

  // 4. Pulso de Explorador (onda expansiva 3D en el suelo)
  const pulseMat = new THREE.MeshBasicMaterial({
    color: 0xffe296,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const pulseMesh = new THREE.Mesh(new THREE.RingGeometry(0.75, 1.0, 48), pulseMat);
  pulseMesh.rotation.x = -Math.PI / 2;
  pulseMesh.visible = false;
  group.add(pulseMesh);
  let pulseAge = -1;

  const clearRings = () => {
    while (activeRingGroup.children.length > 0) {
      activeRingGroup.remove(activeRingGroup.children[0]);
    }
    activeRings = [];
  };

  const sys: ExpeditionSystem = {
    group,
    relicNodes,
    trialStarts,
    activeTrial: null,

    startTrial(def) {
      clearRings();
      sys.activeTrial = { def, remaining: def.timeLimit, collected: 0 };
      for (const r of def.rings) {
        const y = Math.max(heightAt(r.x, r.z), WATER_Y + 0.5) + r.yOff;
        const rg = new THREE.Group();
        const torus = new THREE.Mesh(
          new THREE.TorusGeometry(1.15, 0.11, 8, 22),
          new THREE.MeshBasicMaterial({ color: 0xffde75 }),
        );
        const core = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.35, 0),
          new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9 }),
        );
        const beam = new THREE.Mesh(
          new THREE.CylinderGeometry(0.18, 0.18, 18, 8, 1, true),
          new THREE.MeshBasicMaterial({ color: 0xffe49e, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }),
        );
        beam.position.y = 9;
        rg.add(torus, core, beam);
        rg.position.set(r.x, y, r.z);
        activeRingGroup.add(rg);
        activeRings.push({ pos: new THREE.Vector3(r.x, y, r.z), mesh: rg, taken: false });
      }
    },

    cancelTrial() {
      sys.activeTrial = null;
      clearRings();
    },

    triggerPulse(origin) {
      pulseAge = 0;
      pulseMesh.visible = true;
      pulseMesh.position.set(origin.x, origin.y + 0.25, origin.z);
      pulseMesh.scale.setScalar(1);
      pulseMat.opacity = 0.88;
    },

    syncFound(foundRelics, completedTrials) {
      for (const r of relicNodes) {
        const found = foundRelics.includes(r.def.id);
        // El fogón pemón siempre queda visible para poder descansar
        r.mesh.visible = r.def.repeatableRest ? true : !found;
      }
      for (const tr of trialStarts) {
        const done = completedTrials.includes(tr.def.id);
        const gem = tr.mesh.getObjectByName('gem') as THREE.Mesh | undefined;
        if (gem) (gem.material as THREE.MeshBasicMaterial).color.setHex(done ? 0x7fe896 : 0xffe078);
      }
    },

    update(dt, t, playerPos, callbacks) {
      for (let i = 0; i < relicNodes.length; i++) {
        const r = relicNodes[i];
        if (!r.mesh.visible) continue;
        const fl = r.mesh.getObjectByName('float');
        if (fl) {
          if (fl.userData.baseY === undefined) fl.userData.baseY = fl.position.y;
          fl.rotation.y = t * 1.15 + i;
          fl.position.y = (fl.userData.baseY as number) + Math.sin(t * 2.4 + i) * 0.08;
        }
        r.mesh.children[0].rotation.z = t * 0.9;
      }

      for (let i = 0; i < trialStarts.length; i++) {
        const ts = trialStarts[i];
        const gem = ts.mesh.getObjectByName('gem');
        const ring = ts.mesh.getObjectByName('ring');
        if (gem) {
          gem.rotation.y = t * 1.8 + i;
          gem.position.y = 1.48 + Math.sin(t * 2.6 + i) * 0.14;
        }
        if (ring) {
          ring.rotation.x = Math.sin(t * 1.4 + i) * 0.7;
          ring.rotation.y = t * 2.1;
        }
      }

      if (pulseAge >= 0) {
        pulseAge += dt;
        const p = pulseAge / 1.55;
        if (p >= 1) {
          pulseAge = -1;
          pulseMesh.visible = false;
        } else {
          pulseMesh.scale.setScalar(1 + p * 44);
          pulseMat.opacity = (1 - p) * (1 - p) * 0.82;
        }
      }

      if (sys.activeTrial) {
        sys.activeTrial.remaining -= dt;
        for (let i = 0; i < activeRings.length; i++) {
          const ar = activeRings[i];
          if (ar.taken) continue;
          ar.mesh.children[0].rotation.y = t * 2.4 + i;
          ar.mesh.children[1].rotation.y = -t * 3.0;
          const distXZ = Math.hypot(playerPos.x - ar.pos.x, playerPos.z - ar.pos.z);
          const distY = Math.abs(playerPos.y + 1.0 - ar.pos.y);
          if (distXZ < 2.35 && distY < 2.6) {
            ar.taken = true;
            ar.mesh.visible = false;
            sys.activeTrial.collected++;
            callbacks.onRingCollected(sys.activeTrial.collected, activeRings.length);
            if (sys.activeTrial.collected >= activeRings.length) {
              const finished = sys.activeTrial.def;
              sys.activeTrial = null;
              clearRings();
              callbacks.onTrialComplete(finished);
              return;
            }
          }
        }
        if (sys.activeTrial && sys.activeTrial.remaining <= 0) {
          const failed = sys.activeTrial.def;
          sys.activeTrial = null;
          clearRings();
          callbacks.onTrialFail(failed);
        }
      }
    },
  };

  return sys;
}
