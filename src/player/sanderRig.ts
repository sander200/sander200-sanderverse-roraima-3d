import * as THREE from 'three';
import * as BufferGeometryUtils from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

/**
 * Sander 3D (estilo Pixar estilizado) con jerarquía de huesos nombrados (rig rígido por segmentos).
 * Referencia oficial: game/public/ref/sander/polo.png
 * Huesos: Root > Hips > (UpperLeg.L/R > LowerLeg.L/R > Foot.L/R), Spine > Chest > (Neck > Head), (UpperArm.L/R > LowerArm.L/R > Hand.L/R > Thumb.L/R)
 * Mira hacia +Z, pies en y = 0, altura ≈ 1.8 m.
 */
export const BONES = ['Hips', 'Spine', 'Chest', 'Neck', 'Head', 'UpperArm_L', 'LowerArm_L', 'Hand_L', 'Thumb_L', 'UpperArm_R', 'LowerArm_R', 'Hand_R', 'Thumb_R', 'UpperLeg_L', 'LowerLeg_L', 'Foot_L', 'UpperLeg_R', 'LowerLeg_R', 'Foot_R'] as const;

export const SANDER_COLORS = {
  skin: 0xdca47c, hair: 0x120d0b, shirt: 0xf4f5f7, navy: 0x1c2550, shorts: 0xcdb48f, slide: 0x161616, eyeWhite: 0xffffff, iris: 0x5a3416, mouth: 0x5a1f1a, teeth: 0xfafafa, beard: 0x1e1612, watch: 0x111111,
};
export const HIPS_Y = 0.8;

const std = (name: string, color: number, rough = 0.62, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) => {
  const m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0, ...extra }); m.name = name; return m;
};
function mesh(geo: THREE.BufferGeometry, mat: THREE.Material, name: string, p?: [number, number, number], s?: [number, number, number], r?: [number, number, number]) {
  const m = new THREE.Mesh(geo, mat); m.name = name;
  if (p) m.position.set(...p); if (s) m.scale.set(...s); if (r) m.rotation.set(...r);
  m.castShadow = true; m.receiveShadow = true; return m;
}
const bone = (name: string, p: [number, number, number], parent: THREE.Object3D) => { const g = new THREE.Group(); g.name = name; g.position.set(...p); parent.add(g); return g; };
const S = (r: number, seg = 32) => new THREE.SphereGeometry(r, seg, Math.round(seg * 0.72));
const C = (r: number, len: number) => new THREE.CapsuleGeometry(r, len, 10, 24);

function canvasTex(draw: (g: CanvasRenderingContext2D, w: number, h: number) => void, w = 256, h = 256) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d')!, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
/** pele quente com blush e barba rala — para o mapa da cabeça esculpida (frente em u≈0.25) */
function faceTexture() {
  return canvasTex((g, w, h) => {
    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#f0c4a2');
    bg.addColorStop(0.45, '#e7b08a');
    bg.addColorStop(1, '#d39674');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    // blush suave só na frente (u≈0.25)
    g.fillStyle = 'rgba(214, 96, 82, 0.22)';
    g.beginPath(); g.ellipse(w * 0.18, h * 0.52, w * 0.028, h * 0.022, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(w * 0.32, h * 0.52, w * 0.028, h * 0.022, 0, 0, Math.PI * 2); g.fill();
  }, 512, 512);
}
function irisTexture() {
  return canvasTex((g, w, h) => {
    const cx = w / 2, cy = h / 2;
    const grd = g.createRadialGradient(cx, cy, w * 0.08, cx, cy, w * 0.48);
    grd.addColorStop(0, '#140806');
    grd.addColorStop(0.2, '#140806');
    grd.addColorStop(0.28, '#5a3218');
    grd.addColorStop(0.72, '#7a4630');
    grd.addColorStop(1, '#3a2014');
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(90, 50, 30, 0.35)';
    for (let i = 0; i < 18; i++) {
      g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(i) * w * 0.45, cy + Math.sin(i * 1.7) * h * 0.45); g.stroke();
    }
    g.fillStyle = 'rgba(255,255,255,0.95)';
    g.beginPath(); g.arc(cx - w * 0.12, cy - h * 0.14, w * 0.07, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(cx + w * 0.16, cy + h * 0.12, w * 0.035, 0, Math.PI * 2); g.fill();
  }, 128, 128);
}
function bodyHairTexture() {
  return canvasTex((g, w, h) => {
    g.fillStyle = '#e4aa84';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(42, 26, 18, 0.7)';
    g.lineWidth = 1;
    for (let i = 0; i < 160; i++) {
      const x = Math.random() * w, y = Math.random() * h;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + 0.8, y + 5 + Math.random() * 3); g.stroke();
    }
  }, 128, 128);
}
function riderTexture() {
  return canvasTex((g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.fillStyle = '#f7f7f7';
    g.font = '700 54px Montserrat, Arial, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('rider', w / 2, h * 0.56);
    g.strokeStyle = '#f7f7f7'; g.lineWidth = 6;
    g.beginPath(); g.moveTo(w * 0.18, h * 0.28); g.lineTo(w * 0.34, h * 0.28); g.lineTo(w * 0.28, h * 0.12); g.closePath(); g.stroke();
  }, 256, 96);
}
function sailTexture() {
  return canvasTex((g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.fillStyle = '#1c2550';
    g.beginPath(); g.moveTo(w * 0.48, h * 0.08); g.lineTo(w * 0.78, h * 0.62); g.lineTo(w * 0.48, h * 0.5); g.fill();
    g.beginPath(); g.moveTo(w * 0.46, h * 0.16); g.lineTo(w * 0.18, h * 0.58); g.lineTo(w * 0.46, h * 0.5); g.fill();
    g.fillRect(w * 0.44, h * 0.08, w * 0.045, h * 0.7);
    g.beginPath(); g.moveTo(w * 0.18, h * 0.74); g.lineTo(w * 0.82, h * 0.74); g.lineTo(w * 0.7, h * 0.88); g.lineTo(w * 0.3, h * 0.88); g.fill();
  }, 128, 128);
}

/** Cabeça redonda com bochechas, queixo e nariz — um volume só, não esferas empilhadas. */
function sculptHead(radius = 0.265) {
  const geo = new THREE.SphereGeometry(radius, 64, 48);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  const smooth = (x: number, a: number, b: number) => Math.min(1, Math.max(0, (x - a) / (b - a)));
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const n = v.clone().normalize();
    const nx = n.x, ny = n.y, nz = n.z;
    let push = 0;
    const cheek = Math.exp(-((Math.abs(nx) - 0.40) ** 2) / 0.045 - ((ny + 0.02) ** 2) / 0.05) * smooth(nz, 0.0, 0.45);
    push += cheek * 0.05;
    const jaw = Math.exp(-(nx * nx) / 0.09 - ((ny + 0.36) ** 2) / 0.028) * smooth(nz, -0.15, 0.4);
    push += jaw * 0.038;
    const chin = Math.exp(-(nx * nx) / 0.015 - ((ny + 0.52) ** 2) / 0.012) * smooth(nz, 0.05, 0.6);
    push += chin * 0.03;
    const nose = Math.exp(-(nx * nx) / 0.02 - ((ny + 0.02) ** 2) / 0.02) * Math.pow(Math.max(nz, 0), 1.5);
    push += nose * 0.032;
    const brow = Math.exp(-(nx * nx) / 0.09 - ((ny - 0.24) ** 2) / 0.01) * smooth(nz, 0.15, 0.75);
    push += brow * 0.02;
    for (const s of [1, -1]) {
      const eye = Math.exp(-((nx - 0.28 * s) ** 2) / 0.014 - ((ny - 0.08) ** 2) / 0.008) * smooth(nz, 0.15, 0.8);
      push -= eye * 0.04;
    }
    const smile = Math.exp(-(nx * nx) / 0.045 - ((ny + 0.26) ** 2) / 0.01) * smooth(nz, 0.25, 0.85);
    push -= smile * 0.01;
    v.addScaledVector(n, push);
    pos.setXYZ(i, v.x * 1.08, v.y * 0.98, v.z * 0.93);
  }
  geo.computeVertexNormals();
  geo.setAttribute('uv', geo.getAttribute('uv'));
  return geo;
}
function curlCloud() {
  const parts: THREE.BufferGeometry[] = [];
  const center = new THREE.Vector3(0, 0.22, -0.01);
  let n = 0;
  for (let i = 0; i < 70; i++) {
    const th = (i * 2.399) % (Math.PI * 2);
    const ph = 0.15 + (i % 9) * 0.08;
    const dir = new THREE.Vector3(Math.sin(ph) * Math.cos(th), Math.cos(ph), Math.sin(ph) * Math.sin(th));
    if (dir.y < 0.28) continue;
    if (dir.z > 0.25 && dir.y < 0.72) continue;
    const g = new THREE.SphereGeometry(0.034 + (i % 3) * 0.006, 10, 8);
    const p = center.clone().addScaledVector(dir, 0.235);
    g.translate(p.x, p.y, p.z);
    parts.push(g);
    n++;
  }
  if (!n) parts.push(new THREE.SphereGeometry(0.04, 8, 6));
  return BufferGeometryUtils.mergeGeometries(parts)!;
}
export function buildSanderRig() {
  const K = SANDER_COLORS;
  const M = {
    skin: new THREE.MeshPhysicalMaterial({ name: 'skin', color: K.skin, roughness: 0.46, metalness: 0, sheen: 0.35, sheenColor: new THREE.Color(0xffc2a4), clearcoat: 0.06, emissive: 0x4a2414, emissiveIntensity: 0.18 }),
    skinHair: new THREE.MeshPhysicalMaterial({ name: 'skinHair', color: 0xffffff, map: bodyHairTexture(), roughness: 0.55, metalness: 0, sheen: 0.2, emissive: 0x3a1c10, emissiveIntensity: 0.12 }),
    feet: new THREE.MeshPhysicalMaterial({ name: 'feet', color: K.skin, roughness: 0.5, metalness: 0, emissive: 0x4a2414, emissiveIntensity: 0.12 }),
    hair: std('hair', K.hair, 0.72),
    shirt: new THREE.MeshPhysicalMaterial({ name: 'shirt', color: K.shirt, roughness: 0.62, metalness: 0, sheen: 0.45, sheenColor: new THREE.Color(0xffffff) }),
    navy: std('navy', K.navy, 0.55),
    shorts: std('shorts', K.shorts, 0.78), slide: std('slide', K.slide, 0.42),
    eyeW: new THREE.MeshPhysicalMaterial({ name: 'eyeWhite', color: 0xfffdfb, roughness: 0.12, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.08 }),
    iris: new THREE.MeshBasicMaterial({ name: 'iris', map: irisTexture() }),
    mouth: std('mouth', 0xa34d48, 0.45),
    teeth: std('teeth', K.teeth, 0.28), beard: std('beard', K.beard, 0.8), watch: std('watch', K.watch, 0.3),
    brow: std('brow', 0x120c0a, 0.7), pocket: std('pocket', 0xc4ae86, 0.82),
    face: new THREE.MeshPhysicalMaterial({ name: 'face', color: 0xffffff, map: faceTexture(), roughness: 0.48, metalness: 0, sheen: 0.25, sheenColor: new THREE.Color(0xffc2a4), emissive: 0x3a1c10, emissiveIntensity: 0.08 }),
  };
  const root = new THREE.Group(); root.name = 'Sander';
  const hips = bone('Hips', [0, HIPS_Y, 0], root);

  // ---------- cadera / bermuda cargo ----------
  hips.add(mesh(S(0.28, 36), M.shorts, 'shorts_pelvis', [0, 0.02, 0], [1.16, 0.78, 0.92]));
  for (const side of [1, -1]) {
    const L = side > 0 ? 'L' : 'R';
    const up = bone(`UpperLeg_${L}`, [0.14 * side, -0.02, 0], hips);
    up.add(mesh(C(0.145, 0.18), M.shorts, `shorts_leg_${L}`, [0, -0.15, 0], [1, 1.05, 0.98]));
    up.add(mesh(new RoundedBoxGeometry(0.09, 0.13, 0.11, 3, 0.02), M.pocket, `cargo_pocket_${L}`, [0.13 * side, -0.18, 0.02]));
    const flap = mesh(new RoundedBoxGeometry(0.09, 0.035, 0.11, 2, 0.012), M.pocket, `cargo_flap_${L}`, [0.13 * side, -0.1, 0.02]);
    up.add(flap);
    const lo = bone(`LowerLeg_${L}`, [0, -0.32, 0], up);
    lo.add(mesh(C(0.09, 0.18), M.skinHair, `shin_${L}`, [0, -0.14, 0]));
    lo.add(mesh(S(0.1, 24), M.skinHair, `calf_${L}`, [0, -0.06, -0.02], [1.05, 1.25, 1.05]));
    const foot = bone(`Foot_${L}`, [0, -0.39, 0], lo);
    foot.add(mesh(S(0.075, 16), M.feet, `foot_${L}`, [0, -0.025, 0.06], [0.85, 0.45, 1.5]));
    const sole = new THREE.CapsuleGeometry(0.06, 0.16, 4, 12); sole.rotateX(Math.PI / 2);
    foot.add(mesh(sole, M.slide, `slide_sole_${L}`, [0, -0.06, 0.06], [1.15, 0.28, 1]));
    const strap = new THREE.CylinderGeometry(0.085, 0.085, 0.09, 18, 1, true, -Math.PI * 0.55, Math.PI * 1.1); strap.rotateX(Math.PI / 2); strap.rotateZ(Math.PI / 2);
    foot.add(mesh(strap, M.slide, `slide_strap_${L}`, [0, -0.04, 0.08], [1, 0.75, 1], [0, 0, 0]));
    const logo = mesh(new THREE.PlaneGeometry(0.12, 0.04), new THREE.MeshBasicMaterial({ map: riderTexture(), transparent: true, depthWrite: false, name: 'slideLogo' }), `slide_logo_${L}`, [0, 0.035, 0.08], [1, 1, 1], [-Math.PI / 2, 0, 0]);
    logo.userData.noOutline = true;
    foot.add(logo);
    const sneakerMat = std('sneaker', 0x141414, 0.55);
    const shoe = mesh(new THREE.BoxGeometry(0.13, 0.07, 0.24), sneakerMat, `sneaker_${L}`, [0, -0.02, 0.07]);
    shoe.visible = false;
    const mark = mesh(new THREE.BoxGeometry(0.1, 0.012, 0.045), std('swoosh', 0xf4f4f4, 0.4), `sneaker_mark_${L}`, [0.0, 0.02, 0.12]);
    mark.visible = false;
    foot.add(shoe, mark);
  }

  // ---------- tronco: polo blanca con barriga ----------
  const spine = bone('Spine', [0, 0.06, 0], hips);
  const prof: THREE.Vector2[] = [];
  for (let i = 0; i <= 20; i++) {
    const t = i / 20, y = t * 0.5;
    const belly = 0.055 * Math.sin(Math.min(1, t * 1.15) * Math.PI);
    let r = 0.23 + belly + 0.012 * t;
    if (t > 0.82) r *= 1 - (t - 0.82) * 2.3;
    prof.push(new THREE.Vector2(Math.max(0.06, r), y));
  }
  prof.unshift(new THREE.Vector2(0.001, -0.02)); prof.push(new THREE.Vector2(0.001, 0.52));
  spine.add(mesh(new THREE.LatheGeometry(prof, 48), M.shirt, 'polo_body', [0, -0.04, 0], [1.14, 1, 0.9]));
  // dobladillo de la polo
  spine.add(mesh(new THREE.TorusGeometry(0.262, 0.018, 8, 32), M.shirt, 'polo_hem', [0, -0.035, 0], [1.1, 1, 0.88], [Math.PI / 2, 0, 0]));
  const chest = bone('Chest', [0, 0.36, 0], spine);
  // cuello de la polo azul marino con raya blanca + tapeta + logo velero
  chest.add(mesh(new THREE.TorusGeometry(0.115, 0.035, 10, 28), M.navy, 'polo_collar', [0, 0.12, 0.01], [1.15, 1, 1], [Math.PI / 2 + 0.3, 0, 0]));
  chest.add(mesh(new THREE.TorusGeometry(0.15, 0.007, 6, 28), M.shirt, 'polo_collar_stripe', [0, 0.105, 0.015], [1.1, 1, 1], [Math.PI / 2 + 0.3, 0, 0]));
  for (const side of [1, -1]) {
    const flap = new THREE.BoxGeometry(0.11, 0.012, 0.075);
    chest.add(mesh(flap, M.navy, `polo_collar_flap_${side > 0 ? 'L' : 'R'}`, [0.07 * side, 0.1, 0.17], [1, 1, 1], [0.9, 0, -0.5 * side]));
  }
  chest.add(mesh(new THREE.BoxGeometry(0.05, 0.14, 0.012), M.navy, 'polo_placket', [0, 0.02, 0.262], [1, 1, 1], [-0.28, 0, 0]));
  for (let i = 0; i < 2; i++) chest.add(mesh(S(0.009, 8), M.shirt, `polo_button_${i}`, [0, 0.05 - i * 0.055, 0.272]));
  // velero (logo) en el pecho izquierdo del personaje (+X)
  const sail = mesh(new THREE.PlaneGeometry(0.07, 0.07), new THREE.MeshBasicMaterial({ map: sailTexture(), transparent: true, depthWrite: false, name: 'logo' }), 'polo_logo_sailboat', [0.12, -0.02, 0.30], [1, 1, 1], [-0.22, 0, 0]);
  sail.userData.noOutline = true;
  chest.add(sail);
  // camiseta da neblina: estampa no peito + dog tag (escondidos na polo)
  const tee = mesh(new THREE.PlaneGeometry(0.22, 0.26), std('teeGraphic', 0x101014, 0.8), 'tee_graphic', [0, 0.18, 0.25], [1, 1, 1], [-0.32, 0, 0]);
  tee.visible = false;
  const art = mesh(new THREE.PlaneGeometry(0.07, 0.15), std('teeArt', 0xf0d78a, 0.45), 'tee_art', [0, 0.19, 0.258], [1, 1, 1], [-0.32, 0, 0]);
  art.visible = false;
  spine.add(tee, art);

  // ---------- brazos ----------
  for (const side of [1, -1]) {
    const L = side > 0 ? 'L' : 'R';
    const ua = bone(`UpperArm_${L}`, [0.34 * side, 0.02, 0], chest);
    ua.rotation.z = 0.18 * side;
    ua.add(mesh(S(0.09, 24), M.shirt, `polo_shoulder_${L}`, [0, -0.02, 0], [1.05, 0.9, 1]));
    ua.add(mesh(C(0.09, 0.1), M.shirt, `polo_sleeve_${L}`, [0, -0.1, 0]));
    ua.add(mesh(new THREE.TorusGeometry(0.098, 0.016, 8, 22), M.navy, `polo_cuff_${L}`, [0, -0.175, 0], [1, 1, 1], [Math.PI / 2, 0, 0]));
    ua.add(mesh(new THREE.TorusGeometry(0.1, 0.006, 6, 22), M.shirt, `polo_cuff_stripe_${L}`, [0, -0.168, 0], [1, 1, 1], [Math.PI / 2, 0, 0]));
    ua.add(mesh(C(0.088, 0.08), M.skin, `upperarm_${L}`, [0, -0.2, 0]));
    const la = bone(`LowerArm_${L}`, [0, -0.28, 0], ua);
    la.add(mesh(C(0.078, 0.16), M.skinHair, `forearm_${L}`, [0, -0.12, 0]));
    const hand = bone(`Hand_${L}`, [0, -0.26, 0], la);
    hand.add(mesh(new THREE.TorusGeometry(0.055, side > 0 ? 0.014 : 0.008, 8, 18), M.watch, side > 0 ? 'watch_L' : 'band_R', [0, 0.02, 0], [1, 1, 1], [Math.PI / 2, 0, 0]));
    if (side > 0) hand.add(mesh(new RoundedBoxGeometry(0.04, 0.032, 0.046, 2, 0.008), std('watchFace', 0x22252c, 0.2), 'watch_face', [0, 0.02, 0.04]));
    hand.add(mesh(S(0.068, 18), M.skin, `palm_${L}`, [0, -0.04, 0.0], [0.9, 1.05, 0.75]));
    hand.add(mesh(S(0.058, 16), M.skin, `fist_${L}`, [0, -0.085, 0.02], [0.95, 0.75, 0.85]));
    const th = bone(`Thumb_${L}`, [-0.045 * side, -0.035, 0.035], hand);
    th.add(mesh(C(0.022, 0.045), M.skin, `thumb_${L}`, [0, -0.03, 0], [1, 1, 1]));
    th.rotation.z = -0.6 * side;
  }

  // ---------- cuello y cabeza (grande, ~1/4 de la altura) ----------
  const neck = bone('Neck', [0, 0.13, 0], chest);
  neck.add(mesh(new THREE.CylinderGeometry(0.085, 0.1, 0.1, 18), M.skin, 'neck', [0, 0.02, 0]));
  const chain = mesh(new THREE.TorusGeometry(0.075, 0.006, 6, 16), std('dogchain', 0xd5dbe2, 0.35, { metalness: 0.65 }), 'dogchain', [0, 0.02, 0.04], [1, 1, 1], [Math.PI / 2.4, 0, 0]);
  chain.visible = false;
  const tag = mesh(new THREE.BoxGeometry(0.045, 0.06, 0.008), std('dogtag', 0xe7edf2, 0.28, { metalness: 0.7 }), 'dogtag', [0, -0.04, 0.1]);
  tag.visible = false;
  neck.add(chain, tag);
  const head = bone('Head', [0, 0.04, 0.01], neck);
  const skull = mesh(sculptHead(0.25), M.face, 'head_skull', [0, 0.22, 0]);
  head.add(skull);
  for (const side of [1, -1]) {
    const L = side > 0 ? 'L' : 'R';
    const ear = new THREE.Group();
    ear.position.set(0.24 * side, 0.2, -0.01);
    ear.add(mesh(S(0.048, 20), M.skin, `ear_${L}`, [0, 0, 0], [0.48, 1.05, 0.7]));
    ear.add(mesh(S(0.022, 12), std('earInner', 0xc98b6a, 0.55), `ear_inner_${L}`, [0.012 * side, -0.004, 0.02], [0.35, 0.65, 0.3]));
    head.add(ear);
    const eye = bone(`Eye_${L}`, [0.07 * side, 0.25, 0.2], head);
    eye.add(mesh(S(0.05, 28), M.eyeW, `eye_white_${L}`, [0, 0, 0], [1.08, 1.22, 0.7]));
    const iris = mesh(new THREE.CircleGeometry(0.04, 28), M.iris, `eye_iris_${L}`, [0, -0.003, 0.05]);
    iris.userData.noOutline = true;
    eye.add(iris);
    const brow = mesh(C(0.01, 0.068), M.brow, `brow_${L}`, [0.07 * side, 0.322, 0.21], [1, 1, 0.65], [0.05, 0, Math.PI / 2 + side * 0.15]);
    brow.userData.noOutline = true;
    head.add(brow);
  }
  head.add(mesh(new RoundedBoxGeometry(0.09, 0.03, 0.012, 2, 0.004), M.teeth, 'teeth', [0, 0.152, 0.242]));
  head.add(mesh(new THREE.TorusGeometry(0.05, 0.009, 6, 12, Math.PI), std('lip', 0xc46a64, 0.4), 'lip_lower', [0, 0.132, 0.23], [1.15, 0.55, 0.45], [-0.2, 0, 0]));
  head.add(mesh(S(0.028, 16), M.beard, 'beard_goatee', [0, 0.095, 0.175], [1.1, 0.9, 0.5]));
  head.add(mesh(C(0.009, 0.06), M.beard, 'beard_moustache', [0, 0.172, 0.215], [1.2, 1, 0.5], [0, 0, Math.PI / 2]));
  head.add(mesh(curlCloud(), M.hair, 'hair_curls'));

  // contorno sólo en las piezas grandes (en la cara los contornos ensucian los rasgos)
  const OUTLINE = /^(polo_body|shorts_pelvis|shorts_leg)/;
  root.traverse(o => { if ((o as THREE.Mesh).isMesh) { (o as THREE.Mesh).geometry.computeBoundingSphere(); if (!OUTLINE.test(o.name)) o.userData.noOutline = true; } });
  return root;
}

// ---------------- animaciones ----------------
type Key = [number, number, number, number]; // t, rx, ry, rz
const q = new THREE.Quaternion(), e = new THREE.Euler();
function rotTrack(bone: string, keys: Key[]) {
  const times: number[] = [], vals: number[] = [];
  for (const [t, x, y, z] of keys) { times.push(t); q.setFromEuler(e.set(x, y, z)); vals.push(q.x, q.y, q.z, q.w); }
  return new THREE.QuaternionKeyframeTrack(`${bone}.quaternion`, times, vals);
}
function posTrack(bone: string, keys: [number, number, number, number][]) {
  return new THREE.VectorKeyframeTrack(`${bone}.position`, keys.map(k => k[0]), keys.flatMap(k => [k[1], k[2], k[3]]));
}
/** ciclo: muestrea f(fase) en n pasos para que el bucle sea perfecto */
function cycle(bone: string, dur: number, n: number, f: (p: number) => [number, number, number]): THREE.KeyframeTrack {
  const keys: Key[] = [];
  for (let i = 0; i <= n; i++) { const p = (i / n) * Math.PI * 2; keys.push([(i / n) * dur, ...f(p)]); }
  return rotTrack(bone, keys);
}
function cyclePos(bone: string, dur: number, n: number, f: (p: number) => [number, number, number]) {
  const keys: [number, number, number, number][] = [];
  for (let i = 0; i <= n; i++) { const p = (i / n) * Math.PI * 2; keys.push([(i / n) * dur, ...f(p)]); }
  return posTrack(bone, keys);
}
const AZ = 0.12; // brazos ligeramente abiertos (barriga)

export function buildSanderClips(): THREE.AnimationClip[] {
  const sin = Math.sin, cos = Math.cos, H = HIPS_Y;
  const clips: THREE.AnimationClip[] = [];
  const armsRest = (amp = 0) => [
    cycle('UpperArm_L', 2, 8, p => [0.04 + amp * sin(p), 0, AZ]), cycle('UpperArm_R', 2, 8, p => [0.04 - amp * sin(p), 0, -AZ]),
  ];
  // idle: respiración, balanceo y mirada
  clips.push(new THREE.AnimationClip('idle', 2.4, [
    cyclePos('Hips', 2.4, 8, p => [0, H + sin(p) * 0.006, 0]),
    cycle('Spine', 2.4, 8, p => [0.02 + sin(p) * 0.015, 0, 0]),
    cycle('Chest', 2.4, 8, p => [sin(p) * 0.02, 0, 0]),
    cycle('Head', 2.4, 8, p => [sin(p * 2) * 0.03, sin(p) * 0.18, 0]),
    cycle('UpperArm_L', 2.4, 8, p => [0.04 + sin(p) * 0.03, 0, AZ + sin(p) * 0.02]),
    cycle('UpperArm_R', 2.4, 8, p => [0.04 - sin(p) * 0.03, 0, -AZ - sin(p) * 0.02]),
    cycle('LowerArm_L', 2.4, 4, () => [-0.15, 0, 0]), cycle('LowerArm_R', 2.4, 4, () => [-0.15, 0, 0]),
  ]));
  // walk / run
  const gait = (name: string, dur: number, legA: number, kneeA: number, armA: number, elbow: number, lean: number, bob: number) => new THREE.AnimationClip(name, dur, [
    cyclePos('Hips', dur, 16, p => [0, H - bob * 0.5 + Math.abs(cos(p)) * bob, 0]),
    cycle('Hips', dur, 16, p => [0, sin(p) * 0.12, sin(p) * 0.04]),
    cycle('Spine', dur, 16, p => [lean, -sin(p) * 0.16, 0]),
    cycle('Head', dur, 16, p => [-lean * 0.6, sin(p) * 0.06, 0]),
    cycle('UpperLeg_L', dur, 16, p => [-sin(p) * legA, 0, 0]),
    cycle('UpperLeg_R', dur, 16, p => [sin(p) * legA, 0, 0]),
    cycle('LowerLeg_L', dur, 16, p => [Math.max(0, sin(p + 1.2)) * kneeA + 0.05, 0, 0]),
    cycle('LowerLeg_R', dur, 16, p => [Math.max(0, -sin(p + 1.2)) * kneeA + 0.05, 0, 0]),
    cycle('Foot_L', dur, 16, p => [-Math.max(0, sin(p + 1.2)) * kneeA * 0.4, 0, 0]),
    cycle('Foot_R', dur, 16, p => [-Math.max(0, -sin(p + 1.2)) * kneeA * 0.4, 0, 0]),
    cycle('UpperArm_L', dur, 16, p => [sin(p) * armA, 0, AZ + 0.06]),
    cycle('UpperArm_R', dur, 16, p => [-sin(p) * armA, 0, -AZ - 0.06]),
    cycle('LowerArm_L', dur, 16, p => [-elbow - Math.max(0, -sin(p)) * 0.3, 0, 0]),
    cycle('LowerArm_R', dur, 16, p => [-elbow - Math.max(0, sin(p)) * 0.3, 0, 0]),
  ]);
  clips.push(gait('walk', 1.0, 0.5, 0.75, 0.45, 0.25, 0.05, 0.035));
  clips.push(gait('run', 0.62, 0.95, 1.5, 0.9, 1.25, 0.28, 0.09));
  // jump (una vez): agacharse e impulsarse
  clips.push(new THREE.AnimationClip('jump', 0.45, [
    posTrack('Hips', [[0, 0, H, 0], [0.12, 0, H - 0.12, 0], [0.3, 0, H + 0.04, 0], [0.45, 0, H + 0.02, 0]]),
    rotTrack('Spine', [[0, 0.05, 0, 0], [0.12, 0.35, 0, 0], [0.3, -0.1, 0, 0], [0.45, 0, 0, 0]]),
    rotTrack('UpperLeg_L', [[0, 0, 0, 0], [0.12, -0.6, 0, 0], [0.3, -0.3, 0, 0], [0.45, -0.5, 0, 0]]),
    rotTrack('UpperLeg_R', [[0, 0, 0, 0], [0.12, -0.6, 0, 0], [0.3, 0.1, 0, 0], [0.45, 0.0, 0, 0]]),
    rotTrack('LowerLeg_L', [[0, 0, 0, 0], [0.12, 1.0, 0, 0], [0.3, 0.6, 0, 0], [0.45, 0.9, 0, 0]]),
    rotTrack('LowerLeg_R', [[0, 0, 0, 0], [0.12, 1.0, 0, 0], [0.3, 0.2, 0, 0], [0.45, 0.4, 0, 0]]),
    rotTrack('UpperArm_L', [[0, 0, 0, AZ], [0.12, 0.6, 0, AZ], [0.3, -2.4, 0, 0.3], [0.45, -2.2, 0, 0.4]]),
    rotTrack('UpperArm_R', [[0, 0, 0, -AZ], [0.12, 0.6, 0, -AZ], [0.3, -2.4, 0, -0.3], [0.45, -2.2, 0, -0.4]]),
  ]));
  // fall (bucle): brazos agitándose
  clips.push(new THREE.AnimationClip('fall', 0.7, [
    cycle('UpperArm_L', 0.7, 8, p => [-2.0 + sin(p) * 0.4, 0, 0.6 + cos(p) * 0.2]),
    cycle('UpperArm_R', 0.7, 8, p => [-2.0 - sin(p) * 0.4, 0, -0.6 - cos(p) * 0.2]),
    cycle('LowerArm_L', 0.7, 4, () => [-0.4, 0, 0]), cycle('LowerArm_R', 0.7, 4, () => [-0.4, 0, 0]),
    cycle('UpperLeg_L', 0.7, 8, p => [-0.3 + sin(p) * 0.3, 0, 0.1]), cycle('UpperLeg_R', 0.7, 8, p => [-0.1 - sin(p) * 0.3, 0, -0.1]),
    cycle('LowerLeg_L', 0.7, 8, p => [0.5 + sin(p) * 0.2, 0, 0]), cycle('LowerLeg_R', 0.7, 8, p => [0.7 - sin(p) * 0.2, 0, 0]),
    cycle('Spine', 0.7, 4, () => [-0.1, 0, 0]), cycle('Head', 0.7, 4, () => [0.2, 0, 0]),
  ]));
  // land (una vez): amortiguar
  clips.push(new THREE.AnimationClip('land', 0.4, [
    posTrack('Hips', [[0, 0, H - 0.02, 0], [0.1, 0, H - 0.16, 0], [0.4, 0, H, 0]]),
    rotTrack('Spine', [[0, 0.1, 0, 0], [0.1, 0.4, 0, 0], [0.4, 0.02, 0, 0]]),
    rotTrack('UpperLeg_L', [[0, -0.2, 0, 0], [0.1, -0.75, 0, 0], [0.4, 0, 0, 0]]),
    rotTrack('UpperLeg_R', [[0, -0.2, 0, 0], [0.1, -0.75, 0, 0], [0.4, 0, 0, 0]]),
    rotTrack('LowerLeg_L', [[0, 0.3, 0, 0], [0.1, 1.3, 0, 0], [0.4, 0, 0, 0]]),
    rotTrack('LowerLeg_R', [[0, 0.3, 0, 0], [0.1, 1.3, 0, 0], [0.4, 0, 0, 0]]),
    rotTrack('Foot_L', [[0, 0, 0, 0], [0.1, -0.55, 0, 0], [0.4, 0, 0, 0]]),
    rotTrack('Foot_R', [[0, 0, 0, 0], [0.1, -0.55, 0, 0], [0.4, 0, 0, 0]]),
    rotTrack('UpperArm_L', [[0, -0.6, 0, 0.5], [0.1, 0.4, 0, 0.5], [0.4, 0.04, 0, AZ]]),
    rotTrack('UpperArm_R', [[0, -0.6, 0, -0.5], [0.1, 0.4, 0, -0.5], [0.4, 0.04, 0, -AZ]]),
  ]));
  // nado: peito na água, braçada contínua (sem giro rígido) e pernada
  clips.push(new THREE.AnimationClip('swim', 1.6, [
    cyclePos('Hips', 1.6, 12, p => [0, H - 0.02 + sin(p * 2) * 0.035, 0]),
    cycle('Hips', 1.6, 12, p => [0.95 + sin(p) * 0.06, 0, sin(p) * 0.1]),
    cycle('Spine', 1.6, 12, p => [-0.1, sin(p) * 0.08, sin(p + 0.6) * 0.05]),
    cycle('Neck', 1.6, 8, () => [-0.72, 0, 0]),
    cycle('Head', 1.6, 12, p => [-0.28 + sin(p * 2) * 0.06, sin(p) * 0.1, 0]),
    cycle('UpperArm_L', 1.6, 16, p => [-1.15 - Math.max(0, sin(p)) * 1.05, 0, 0.45 + sin(p) * 0.28]),
    cycle('UpperArm_R', 1.6, 16, p => [-1.15 - Math.max(0, sin(p + Math.PI)) * 1.05, 0, -0.45 - sin(p + Math.PI) * 0.28]),
    cycle('LowerArm_L', 1.6, 12, p => [-0.25 - Math.max(0, -sin(p)) * 0.85, 0, 0]),
    cycle('LowerArm_R', 1.6, 12, p => [-0.25 - Math.max(0, -sin(p + Math.PI)) * 0.85, 0, 0]),
    cycle('UpperLeg_L', 1.6, 12, p => [0.15 + sin(p * 2) * 0.38, 0, 0.08]),
    cycle('UpperLeg_R', 1.6, 12, p => [0.15 + sin(p * 2 + Math.PI) * 0.38, 0, -0.08]),
    cycle('LowerLeg_L', 1.6, 12, p => [0.25 + Math.max(0, sin(p * 2)) * 0.45, 0, 0]),
    cycle('LowerLeg_R', 1.6, 12, p => [0.25 + Math.max(0, sin(p * 2 + Math.PI)) * 0.45, 0, 0]),
    cycle('Foot_L', 1.6, 8, p => [0.55 + sin(p * 2) * 0.25, 0, 0]),
    cycle('Foot_R', 1.6, 8, p => [0.55 + sin(p * 2 + Math.PI) * 0.25, 0, 0]),
  ]));
  // sentado na curiara, remando
  clips.push(new THREE.AnimationClip('paddle', 1.15, [
    cyclePos('Hips', 1.15, 8, p => [0, H - 0.46 + sin(p) * 0.015, 0.02]),
    cycle('Spine', 1.15, 12, p => [0.22, sin(p) * 0.14, 0]),
    cycle('Head', 1.15, 8, p => [-0.05, sin(p) * 0.08, 0]),
    cycle('UpperLeg_L', 1.15, 4, () => [-1.35, 0.12, 0.08]),
    cycle('UpperLeg_R', 1.15, 4, () => [-1.35, -0.12, -0.08]),
    cycle('LowerLeg_L', 1.15, 4, () => [1.4, 0, 0]),
    cycle('LowerLeg_R', 1.15, 4, () => [1.4, 0, 0]),
    cycle('UpperArm_L', 1.15, 12, p => [-0.85 + sin(p) * 0.75, 0, 0.28]),
    cycle('UpperArm_R', 1.15, 12, p => [-0.85 - sin(p) * 0.75, 0, -0.28]),
    cycle('LowerArm_L', 1.15, 12, p => [-0.45 - Math.max(0, sin(p)) * 0.45, 0, 0]),
    cycle('LowerArm_R', 1.15, 12, p => [-0.45 - Math.max(0, -sin(p)) * 0.45, 0, 0]),
  ]));
  clips.push(new THREE.AnimationClip('strike', 0.4, [
    rotTrack('Spine', [[0, 0.05, 0, 0], [0.12, 0.1, -0.45, 0], [0.28, 0.05, 0.35, 0], [0.4, 0.02, 0, 0]]),
    rotTrack('UpperArm_R', [[0, 0.1, 0, -AZ], [0.12, -0.4, 0, -1.1], [0.28, -1.2, 0, -0.2], [0.4, 0.05, 0, -AZ]]),
    rotTrack('LowerArm_R', [[0, -0.2, 0, 0], [0.12, -1.1, 0, 0], [0.28, -0.3, 0, 0], [0.4, -0.15, 0, 0]]),
    rotTrack('UpperArm_L', [[0, 0.05, 0, AZ], [0.2, 0.4, 0, 0.4], [0.4, 0.05, 0, AZ]]),
    rotTrack('Hips', [[0, 0, 0, 0], [0.16, 0, -0.25, 0], [0.4, 0, 0, 0]]),
  ]));
  clips.push(new THREE.AnimationClip('roll', 0.45, [
    posTrack('Hips', [[0, 0, H, 0], [0.12, 0, H - 0.28, 0], [0.32, 0.15, H - 0.22, 0], [0.45, 0, H, 0]]),
    rotTrack('Spine', [[0, 0.2, 0, 0], [0.15, 0.9, 0, 0.8], [0.32, 0.4, 0, -0.4], [0.45, 0.02, 0, 0]]),
    rotTrack('UpperLeg_L', [[0, 0, 0, 0], [0.15, -1.3, 0, 0], [0.45, 0, 0, 0]]),
    rotTrack('UpperLeg_R', [[0, 0, 0, 0], [0.15, -1.3, 0, 0], [0.45, 0, 0, 0]]),
    rotTrack('LowerLeg_L', [[0, 0.1, 0, 0], [0.15, 1.5, 0, 0], [0.45, 0, 0, 0]]),
    rotTrack('LowerLeg_R', [[0, 0.1, 0, 0], [0.15, 1.5, 0, 0], [0.45, 0, 0, 0]]),
    rotTrack('UpperArm_L', [[0, 0, 0, AZ], [0.15, -0.8, 0, 0.8], [0.45, 0.04, 0, AZ]]),
    rotTrack('UpperArm_R', [[0, 0, 0, -AZ], [0.15, -0.8, 0, -0.8], [0.45, 0.04, 0, -AZ]]),
  ]));
  // climb: brazos alternos hacia arriba, piernas trepando
  clips.push(new THREE.AnimationClip('climb', 1.1, [
    cyclePos('Hips', 1.1, 12, p => [0, H + Math.abs(sin(p)) * 0.05, 0]),
    cycle('Spine', 1.1, 8, () => [0.35, 0, 0]),
    cycle('Head', 1.1, 8, () => [-0.45, 0, 0]),
    cycle('UpperArm_L', 1.1, 12, p => [-2.5 - sin(p) * 0.45, 0, 0.25]),
    cycle('UpperArm_R', 1.1, 12, p => [-2.5 + sin(p) * 0.45, 0, -0.25]),
    cycle('LowerArm_L', 1.1, 12, p => [-0.4 - Math.max(0, sin(p)) * 0.8, 0, 0]),
    cycle('LowerArm_R', 1.1, 12, p => [-0.4 - Math.max(0, -sin(p)) * 0.8, 0, 0]),
    cycle('UpperLeg_L', 1.1, 12, p => [-0.7 + sin(p) * 0.5, 0, 0.05]),
    cycle('UpperLeg_R', 1.1, 12, p => [-0.7 - sin(p) * 0.5, 0, -0.05]),
    cycle('LowerLeg_L', 1.1, 12, p => [0.9 - sin(p) * 0.5, 0, 0]),
    cycle('LowerLeg_R', 1.1, 12, p => [0.9 + sin(p) * 0.5, 0, 0]),
  ]));
  // wave: saludo con la mano derecha
  clips.push(new THREE.AnimationClip('wave', 1.6, [
    ...armsRest(0).slice(0, 1),
    cycle('UpperArm_R', 1.6, 4, () => [0, 0, -2.5]),
    cycle('LowerArm_R', 1.6, 12, p => [0, 0, -0.5 + sin(p * 2) * 0.45]),
    cycle('Head', 1.6, 8, p => [0.05, -0.15, sin(p) * 0.06]),
    cycle('Spine', 1.6, 8, p => [0.02, -0.06, sin(p) * 0.03]),
  ]));
  // thumbs_up: los dos pulgares arriba, como en la referencia
  clips.push(new THREE.AnimationClip('thumbs_up', 1.6, [
    cycle('UpperArm_L', 1.6, 8, p => [-0.35 + sin(p) * 0.04, 0.0, 0.35]),
    cycle('UpperArm_R', 1.6, 8, p => [-0.35 - sin(p) * 0.04, 0.0, -0.35]),
    cycle('LowerArm_L', 1.6, 4, () => [-1.35, 0, 0]), cycle('LowerArm_R', 1.6, 4, () => [-1.35, 0, 0]),
    cycle('Hand_L', 1.6, 4, () => [0, -1.4, 0]), cycle('Hand_R', 1.6, 4, () => [0, 1.4, 0]),
    cycle('Thumb_L', 1.6, 4, () => [0, 0, 2.6]), cycle('Thumb_R', 1.6, 4, () => [0, 0, -2.6]),
    cycle('Head', 1.6, 8, p => [-0.05 + sin(p * 2) * 0.04, 0, sin(p) * 0.05]),
  ]));
  return clips;
}

/** Variantes de ropa (cambio de materiales/visibilidad). */
let sleeveMat: THREE.MeshStandardMaterial | undefined;
export type SanderOutfit = 'polo' | 'montanha' | 'sport';
export function applySanderOutfit(root: THREE.Object3D, outfit: SanderOutfit) {
  let skinMat: THREE.Material | undefined;
  let skinHairMat: THREE.Material | undefined;
  root.traverse(o => {
    const m = o as THREE.Mesh; if (!m.isMesh) return;
    const n = (m.material as THREE.Material).name;
    if (n === 'skin') skinMat = m.material as THREE.Material;
    if (n === 'skinHair') skinHairMat = m.material as THREE.Material;
  });
  root.traverse(o => {
    const m = o as THREE.Mesh; if (!m.isMesh) return;
    const mat = m.material as THREE.MeshStandardMaterial;
    const polo = m.name.startsWith('polo_') && !['polo_body', 'polo_shoulder_L', 'polo_shoulder_R', 'polo_sleeve_L', 'polo_sleeve_R', 'polo_hem'].includes(m.name);
    if (polo) m.visible = outfit === 'polo';
    if (m.name.startsWith('cargo_pocket')) m.visible = outfit !== 'sport';
    if (m.name.startsWith('slide_')) m.visible = outfit === 'polo';
    const neo = outfit === 'montanha';
    if (m.name === 'tee_graphic' || m.name === 'tee_art' || m.name === 'dogtag' || m.name === 'dogchain' || m.name.startsWith('sneaker_')) m.visible = neo;
    if (mat?.name === 'shirt') {
      mat.color.setHex(outfit === 'polo' ? SANDER_COLORS.shirt : outfit === 'sport' ? 0x7d8288 : 0x141416);
    }
    if (outfit === 'sport' && (m.name.startsWith('upperarm_') || m.name.startsWith('forearm_'))) m.material = (sleeveMat ??= new THREE.MeshStandardMaterial({ color: 0x7d8288, roughness: 0.6, name: 'sleeveLong' }));
    else if (m.name.startsWith('forearm_') && skinHairMat) m.material = skinHairMat;
    else if (m.name.startsWith('upperarm_') && skinMat) m.material = skinMat;
    if (mat?.name === 'shorts') mat.color.setHex(outfit === 'sport' ? 0x1b1b1d : outfit === 'montanha' ? 0xb9a27a : SANDER_COLORS.shorts);
  });
  // calzado: botas/zapatillas = pie oscuro
  root.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh && m.name.startsWith('foot_')) (m.material as THREE.MeshStandardMaterial).color.setHex(outfit === 'polo' ? SANDER_COLORS.skin : 0x151515); });
}
