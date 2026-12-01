import * as THREE from 'three';
import { toon, addOutlines } from './toon';

// Personajes estilizados y redondeados (sin cubos): cabeza algo grande, ojos expresivos, cel-shading y contorno.
export interface CharSpec {
  skin: number; hair: number; shirt: number; trim: number; lower: number; shoes: number;
  hairStyle: 'rizado' | 'trenza' | 'canoso' | 'corto' | 'largo' | 'moño';
  shorts?: boolean; beard?: boolean; belly?: number; height?: number; female?: boolean; staff?: boolean; watch?: boolean; logo?: boolean;
  /** cuello y vivo de polo (Sander). O resto do elenco usa camisa lisa. */
  polo?: boolean;
  bald?: boolean;
  backpack?: boolean;
  vest?: number;
  jacket?: boolean;
  sunglasses?: boolean;
  hawaiian?: boolean;
  headdress?: boolean;
  radio?: boolean;
  hood?: boolean;
  dress?: boolean;
  child?: boolean;
}

const cap = (r: number, len: number, mat: THREE.Material) => new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 6, 14), mat);
const sph = (r: number, mat: THREE.Material, seg = 20) => new THREE.Mesh(new THREE.SphereGeometry(r, seg, Math.round(seg * 0.75)), mat);

export class ToonCharacter {
  root = new THREE.Group();
  body = new THREE.Group();
  hips = new THREE.Group();
  torso = new THREE.Group();
  head = new THREE.Group();
  legL = new THREE.Group(); legR = new THREE.Group();
  armL = new THREE.Group(); armR = new THREE.Group();
  kneeL = new THREE.Group(); kneeR = new THREE.Group();
  elbowL = new THREE.Group(); elbowR = new THREE.Group();
  mats: Record<'skin' | 'hair' | 'shirt' | 'trim' | 'lower' | 'shoes', THREE.MeshToonMaterial>;
  private blinkT = 2;
  private eyes: THREE.Object3D[] = [];
  private phase = 0;

  constructor(public spec: CharSpec) {
    const s = spec;
    this.mats = { skin: toon(s.skin, { rim: 0.3 }), hair: toon(s.hair, { rim: 0.25 }), shirt: toon(s.shirt), trim: toon(s.trim), lower: toon(s.lower), shoes: toon(s.shoes, { rim: 0.15 }) };
    const M = this.mats;
    const belly = s.belly ?? 1;
    // --- piernas (pivote en la cadera) ---
    const hipY = 0.78;
    for (const [leg, knee, x] of [[this.legL, this.kneeL, -0.12], [this.legR, this.kneeR, 0.12]] as [THREE.Group, THREE.Group, number][]) {
      leg.position.set(x, hipY, 0);
      const thigh = cap(0.105 * (0.9 + belly * 0.1), 0.22, s.shorts ? M.lower : M.lower); thigh.position.y = -0.17; leg.add(thigh);
      knee.position.y = -0.36; leg.add(knee);
      const shin = cap(0.078, 0.26, s.shorts ? M.skin : M.lower); shin.position.y = -0.17; knee.add(shin);
      const foot = sph(0.1, M.shoes, 14); foot.scale.set(0.85, 0.42, 1.45); foot.position.set(0, -0.37, 0.05); knee.add(foot);
      if (s.shorts) { const cuff = cap(0.112, 0.06, M.lower); cuff.position.y = -0.3; leg.add(cuff); }
      this.hips.add(leg);
    }
    // --- tronco: perfil torneado (barriga redondeada) ---
    const prof: THREE.Vector2[] = [];
    const R = (y: number) => {
      const t = y / 0.66;
      const base = 0.2 + 0.07 * Math.sin(Math.min(1, t * 1.3) * Math.PI) * belly + 0.02 * belly;
      return t > 0.8 ? base * (1 - (t - 0.8) * 2.2) + 0.03 : base;
    };
    for (let i = 0; i <= 16; i++) { const y = (i / 16) * 0.66; prof.push(new THREE.Vector2(Math.max(0.05, R(y)), y)); }
    prof.unshift(new THREE.Vector2(0.001, 0)); prof.push(new THREE.Vector2(0.001, 0.68));
    const torsoGeo = new THREE.LatheGeometry(prof, 22);
    const torsoMesh = new THREE.Mesh(torsoGeo, M.shirt); torsoMesh.scale.set(1.08, 1, 0.86);
    this.torso.position.y = hipY - 0.12; this.torso.add(torsoMesh);
    const pelvis = sph(0.21 * (0.9 + belly * 0.1), M.lower, 18); pelvis.scale.set(1.05, 0.6, 0.85); pelvis.position.y = 0.02; this.torso.add(pelvis);
    if (s.polo) {
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.028, 8, 20), M.trim); collar.rotation.x = Math.PI / 2 + 0.25; collar.position.set(0, 0.64, 0.01); this.torso.add(collar);
    }
    if (s.logo) {
      const sail = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.06, 3), M.trim); sail.position.set(-0.1, 0.48, 0.22); sail.rotation.x = 0.3; sail.userData.noOutline = true;
      const hull = cap(0.012, 0.04, M.trim); hull.rotation.z = Math.PI / 2; hull.position.set(-0.1, 0.445, 0.215); hull.userData.noOutline = true;
      this.torso.add(sail, hull);
    }
    // --- brazos (pivote en el hombro) ---
    for (const [arm, elbow, x, sgn] of [[this.armL, this.elbowL, -0.29, -1], [this.armR, this.elbowR, 0.29, 1]] as [THREE.Group, THREE.Group, number, number][]) {
      arm.position.set(x * (0.95 + belly * 0.05), 0.56, 0); arm.rotation.z = sgn * 0.12;
      const sleeve = cap(0.085, 0.12, M.shirt); sleeve.position.y = -0.09; arm.add(sleeve);
      if (s.polo) {
        const stripe = new THREE.Mesh(new THREE.TorusGeometry(0.083, 0.014, 6, 16), M.trim); stripe.rotation.x = Math.PI / 2; stripe.position.y = -0.17; stripe.userData.noOutline = true; arm.add(stripe);
      }
      elbow.position.y = -0.24; arm.add(elbow);
      const fore = cap(0.062, 0.2, M.skin); fore.position.y = -0.12; elbow.add(fore);
      const hand = sph(0.072, M.skin, 14); hand.scale.set(0.9, 1, 0.8); hand.position.y = -0.3; elbow.add(hand);
      if (s.watch) {
        const band = new THREE.Mesh(new THREE.TorusGeometry(0.066, 0.016, 6, 14), toon(0x111111)); band.rotation.x = Math.PI / 2; band.position.y = -0.22; band.userData.noOutline = true; elbow.add(band);
      }
      this.torso.add(arm);
    }
    // --- cabeza grande y expresiva ---
    this.head.position.y = 0.78;
    const skull = sph(0.25, M.skin, 28); skull.scale.set(1, 1.02, 0.95); this.head.add(skull);
    const jaw = sph(0.2, M.skin, 22); jaw.scale.set(1.08, 0.7, 0.95); jaw.position.set(0, -0.1, 0.03); this.head.add(jaw);
    for (const x of [-0.245, 0.245]) { const ear = sph(0.055, M.skin, 12); ear.scale.set(0.5, 1, 0.8); ear.position.set(x, -0.01, 0); this.head.add(ear); }
    const nose = sph(0.045, M.skin, 12); nose.scale.set(1, 0.8, 0.9); nose.position.set(0, -0.03, 0.235); nose.userData.noOutline = true; this.head.add(nose);
    // ojos grandes: blanco, iris, pupila y brillo
    const white = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const iris = new THREE.MeshBasicMaterial({ color: 0x3b2414 });
    const pupil = new THREE.MeshBasicMaterial({ color: 0x0a0605 });
    for (const x of [-0.088, 0.088]) {
      const eye = new THREE.Group(); eye.position.set(x, 0.035, 0.205);
      const w = sph(0.052, white, 16); w.scale.set(0.85, 1.1, 0.45); w.userData.noOutline = true;
      const ir = sph(0.034, iris, 14); ir.scale.set(1, 1.15, 0.4); ir.position.z = 0.02; ir.userData.noOutline = true;
      const pu = sph(0.018, pupil, 10); pu.scale.set(1, 1.1, 0.4); pu.position.z = 0.032; pu.userData.noOutline = true;
      const hi = sph(0.009, white, 8); hi.position.set(0.012, 0.016, 0.04); hi.userData.noOutline = true;
      eye.add(w, ir, pu, hi); this.head.add(eye); this.eyes.push(eye);
      const brow = cap(0.012, 0.06, M.hair); brow.rotation.z = Math.PI / 2 + (x < 0 ? -0.15 : 0.15); brow.position.set(x, 0.105, 0.225); brow.userData.noOutline = true; this.head.add(brow);
    }
    // sonrisa grande
    const smile = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.014, 6, 18, Math.PI), new THREE.MeshBasicMaterial({ color: 0x5a1e14 }));
    smile.rotation.z = Math.PI; smile.position.set(0, -0.09, 0.225); smile.rotation.x = -0.25; smile.userData.noOutline = true; this.head.add(smile);
    const teeth = new THREE.Mesh(new THREE.CircleGeometry(0.055, 16, Math.PI, Math.PI), new THREE.MeshBasicMaterial({ color: 0xfdf8f0 }));
    teeth.position.set(0, -0.092, 0.222); teeth.rotation.x = -0.25; teeth.userData.noOutline = true; this.head.add(teeth);
    if (s.beard) {
      const beardMat = toon(0x2a1c16, { rim: 0.1 });
      const goatee = sph(0.055, beardMat, 14); goatee.scale.set(1, 0.75, 0.6); goatee.position.set(0, -0.185, 0.17); this.head.add(goatee);
      const stache = cap(0.016, 0.08, beardMat); stache.rotation.z = Math.PI / 2; stache.position.set(0, -0.06, 0.232); stache.userData.noOutline = true; this.head.add(stache);
      const shadow = sph(0.205, new THREE.MeshToonMaterial({ color: 0x2a1c16, transparent: true, opacity: 0.28 }), 22);
      shadow.scale.set(1.1, 0.72, 0.98); shadow.position.set(0, -0.115, 0.035); shadow.userData.noOutline = true; this.head.add(shadow);
    }
    // cabello
    if (s.hairStyle === 'rizado') {
      const cap0 = sph(0.255, M.hair, 22); cap0.scale.set(1.02, 0.62, 1.0); cap0.position.set(0, 0.11, -0.02); this.head.add(cap0);
      for (let i = 0; i < 26; i++) {
        const a = (i / 26) * Math.PI * 2 * 2.3, el = 0.35 + (i % 5) * 0.12;
        const r = 0.24;
        const c = sph(0.06 + (i % 3) * 0.008, M.hair, 10);
        c.position.set(Math.cos(a) * Math.cos(el) * r, 0.1 + Math.sin(el) * r * 0.7, Math.sin(a) * Math.cos(el) * r - 0.02);
        if (c.position.z > 0.15 && c.position.y < 0.2) continue; // deja libre la frente
        c.userData.noOutline = true; this.head.add(c);
      }
    } else if (s.hairStyle === 'trenza') {
      const cap0 = sph(0.262, M.hair, 22); cap0.scale.set(1.03, 0.85, 1.02); cap0.position.set(0, 0.05, -0.03); this.head.add(cap0);
      const fringe = sph(0.2, M.hair, 18); fringe.scale.set(1.15, 0.35, 0.6); fringe.position.set(0, 0.17, 0.12); this.head.add(fringe);
      for (let k = 0; k < 5; k++) { const b = sph(0.06 - k * 0.006, M.hair, 10); b.position.set(0, -0.12 - k * 0.09, -0.24 - k * 0.015); this.head.add(b); }
      const tie = sph(0.03, toon(0xc0392b), 8); tie.position.set(0, -0.53, -0.3); this.head.add(tie);
    } else if (s.hairStyle === 'moño' || s.hairStyle === 'largo' || s.hairStyle === 'corto') {
      const cap0 = sph(s.hairStyle === 'corto' ? 0.24 : 0.26, M.hair, 20);
      cap0.scale.set(1.02, s.hairStyle === 'corto' ? 0.48 : 0.7, 1);
      cap0.position.set(0, s.hairStyle === 'corto' ? 0.14 : 0.08, -0.02);
      this.head.add(cap0);
      if (s.hairStyle === 'moño') {
        const bun = sph(0.09, M.hair, 12); bun.position.set(0, 0.12, -0.22); this.head.add(bun);
      }
      if (s.hairStyle === 'largo') {
        for (let k = 0; k < 4; k++) {
          const lock = sph(0.07 - k * 0.008, M.hair, 10);
          lock.position.set(0, -0.05 - k * 0.1, -0.2); this.head.add(lock);
        }
      }
    } else if (!s.bald) {
      const cap0 = sph(0.258, M.hair, 22); cap0.scale.set(1.02, 0.5, 1.0); cap0.position.set(0, 0.13, -0.05); this.head.add(cap0);
      for (const x of [-0.2, 0.2]) { const side = sph(0.08, M.hair, 10); side.position.set(x, 0.0, -0.06); this.head.add(side); }
    }
    if (s.hood) {
      const hood = sph(0.28, M.shirt, 16); hood.scale.set(1.05, 0.7, 1.05); hood.position.set(0, 0.12, -0.06); this.head.add(hood);
    }
    if (s.sunglasses) {
      for (const x of [-0.09, 0.09]) {
        const lens = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), new THREE.MeshBasicMaterial({ color: 0x1a1c22 }));
        lens.scale.set(1.1, 0.7, 0.35); lens.position.set(x, 0.04, 0.22); lens.userData.noOutline = true; this.head.add(lens);
      }
    }
    if (s.headdress) {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.03, 6, 16), toon(0xc0392b));
      band.rotation.x = Math.PI / 2; band.position.y = 0.16; this.head.add(band);
      const featherColors = [0xf0c84a, 0xe07a32, 0xc0392b];
      for (let i = 0; i < 7; i++) {
        const fth = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.28, 4), toon(featherColors[i % 3]));
        fth.position.set((i - 3) * 0.05, 0.38, -0.04);
        fth.rotation.z = (i - 3) * 0.08;
        this.head.add(fth);
      }
    }
    this.torso.add(this.head);
    if (s.vest) {
      const vestMat = toon(s.vest);
      for (const x of [-0.08, 0.08]) {
        const panel = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.28, 0.06), vestMat);
        panel.position.set(x, 0.42, 0.16); this.torso.add(panel);
      }
    }
    if (s.jacket) {
      const shell = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.32, 0.28), M.shirt);
      shell.position.set(0, 0.4, 0); this.torso.add(shell);
    }
    if (s.backpack) {
      const pack = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.28, 0.12), toon(0x8d6a45));
      pack.position.set(0, 0.42, -0.22); this.torso.add(pack);
    }
    if (s.hawaiian) {
      const flower = [0xe24b4b, 0xf0c84a, 0x3a8c4a];
      for (let i = 0; i < 5; i++) {
        const fl = sph(0.035, toon(flower[i % 3]), 8);
        fl.position.set(-0.12 + (i % 3) * 0.1, 0.48 - Math.floor(i / 3) * 0.1, 0.22);
        fl.userData.noOutline = true; this.torso.add(fl);
      }
    }
    if (s.dress) {
      const skirt = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.45, 14), toon(0xf3e6c8));
      skirt.position.set(0, -0.05, 0); this.torso.add(skirt);
    }
    if (s.radio) {
      const radio = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.1, 0.03), toon(0x22262c));
      radio.position.set(0.05, -0.15, 0.08); this.elbowL.add(radio);
    }
    if (s.staff) {
      const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 1.5, 8), toon(0x6b4a2a)); staff.position.set(0, -0.45, 0.06); this.elbowR.add(staff);
    }
    this.hips.add(this.torso);
    this.body.add(this.hips);
    this.root.add(this.body);
    const h = s.height ?? 1;
    this.body.scale.setScalar(1.12 * h);
    addOutlines(this.root, 0.012);
    this.root.traverse(o => { if ((o as THREE.Mesh).isMesh && !o.userData.isOutline) o.castShadow = true; });
  }

  /** speed m/s; mode: caminar, sentado (remando) o escalando */
  animate(dt: number, speed: number, mode: 'pie' | 'sentado' | 'escalar', t: number) {
    // parpadeo
    this.blinkT -= dt;
    const blink = this.blinkT < 0.12;
    if (this.blinkT < 0) this.blinkT = 2 + Math.random() * 3;
    this.eyes.forEach(e => (e.scale.y = blink ? 0.12 : 1));
    const L = THREE.MathUtils.lerp;
    const k = Math.min(1, dt * 12);
    if (mode === 'sentado') {
      this.body.position.y = L(this.body.position.y, -0.5, k);
      this.legL.rotation.x = L(this.legL.rotation.x, -1.45, k); this.legR.rotation.x = L(this.legR.rotation.x, -1.45, k);
      this.kneeL.rotation.x = this.kneeR.rotation.x = 1.3;
      const r = Math.sin(t * 3) * 0.6;
      this.armL.rotation.x = -1.0 + r; this.armR.rotation.x = -1.0 - r;
      this.elbowL.rotation.x = this.elbowR.rotation.x = -0.6;
      this.torso.rotation.x = 0.1 + Math.sin(t * 3) * 0.05;
      return;
    }
    if (mode === 'escalar') {
      this.phase += dt * 5;
      const s = Math.sin(this.phase);
      this.armL.rotation.x = -2.6 + s * 0.5; this.armR.rotation.x = -2.6 - s * 0.5;
      this.elbowL.rotation.x = this.elbowR.rotation.x = -0.5;
      this.legL.rotation.x = -0.6 + s * 0.5; this.legR.rotation.x = -0.6 - s * 0.5;
      this.kneeL.rotation.x = 0.7 + Math.max(0, s) * 0.4; this.kneeR.rotation.x = 0.7 + Math.max(0, -s) * 0.4;
      this.torso.rotation.x = 0.35; this.body.position.y = Math.abs(s) * 0.05;
      return;
    }
    this.kneeL.rotation.x = this.kneeR.rotation.x = 0;
    const amp = Math.min(1, speed / 6);
    this.phase += dt * (2 + speed * 1.7);
    const s = Math.sin(this.phase);
    if (amp > 0.04) {
      this.legL.rotation.x = s * amp * 0.9; this.legR.rotation.x = -s * amp * 0.9;
      this.kneeL.rotation.x = Math.max(0, -s) * amp * 1.1; this.kneeR.rotation.x = Math.max(0, s) * amp * 1.1;
      this.armL.rotation.x = -s * amp * 0.8; this.armR.rotation.x = s * amp * 0.8;
      this.elbowL.rotation.x = this.elbowR.rotation.x = -0.3 - amp * 0.5;
      this.body.position.y = Math.abs(Math.cos(this.phase)) * 0.06 * amp;
      this.torso.rotation.x = 0.06 + amp * 0.12; this.torso.rotation.y = s * 0.08 * amp;
      this.head.rotation.y = -s * 0.05 * amp;
    } else {
      // reposo: respiración y balanceo suave
      const br = Math.sin(t * 1.8);
      this.legL.rotation.x = L(this.legL.rotation.x, 0, k); this.legR.rotation.x = L(this.legR.rotation.x, 0, k);
      this.armL.rotation.x = L(this.armL.rotation.x, 0.05 + br * 0.03, k); this.armR.rotation.x = L(this.armR.rotation.x, 0.05 - br * 0.03, k);
      this.elbowL.rotation.x = this.elbowR.rotation.x = -0.15;
      this.body.position.y = L(this.body.position.y, br * 0.008, k);
      this.torso.rotation.x = L(this.torso.rotation.x, 0.02, k); this.torso.rotation.y = L(this.torso.rotation.y, 0, k);
      this.torso.scale.set(1 + br * 0.012, 1 + br * 0.008, 1 + br * 0.012);
      this.head.rotation.y = Math.sin(t * 0.4) * 0.15; this.head.rotation.x = Math.sin(t * 0.9) * 0.03;
    }
  }
}

export const SANDER_SPEC: CharSpec = {
  skin: 0xc68a5c, hair: 0x15100d, shirt: 0xf6f6f2, trim: 0x1f2d55, lower: 0xcdb58c, shoes: 0x141414,
  hairStyle: 'rizado', shorts: true, beard: true, belly: 1.25, watch: true, logo: true, polo: true,
};
