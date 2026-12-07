import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { BokehPass } from 'three/examples/jsm/postprocessing/BokehPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { PHOTO_FILTERS, type PhotoFilterDef } from '../data/content';
import type { PhotoRecord } from './state';
import { i18n } from './i18n';

const TepuyGradeShader = {
  uniforms: {
    tDiffuse: { value: null as THREE.Texture | null },
    uResolution: { value: new THREE.Vector2(window.innerWidth, window.innerHeight) },
    uTint: { value: new THREE.Vector3(1, 1, 1) },
    uSunset: { value: new THREE.Vector3(0, 0, 0) },
    uShadowTint: { value: new THREE.Vector3(0, 0, 0) },
    uSat: { value: 1.0 },
    uContrast: { value: 1.0 },
    uSharpness: { value: 0.25 },
    uClarity: { value: 0.15 },
    uPolarize: { value: 0.08 },
    uMonochrome: { value: 0.0 },
    uVignette: { value: 0.14 },
    uDreamGlow: { value: 0.0 },
    uGrain: { value: 0.0 },
    uTime: { value: 0.0 },
    uLetterbox: { value: 0.0 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform vec2 uResolution;
    uniform vec3 uTint;
    uniform vec3 uSunset;
    uniform vec3 uShadowTint;
    uniform float uSat;
    uniform float uContrast;
    uniform float uSharpness;
    uniform float uClarity;
    uniform float uPolarize;
    uniform float uMonochrome;
    uniform float uVignette;
    uniform float uDreamGlow;
    uniform float uGrain;
    uniform float uTime;
    uniform float uLetterbox;
    varying vec2 vUv;

    float hash12(vec2 p) {
      vec3 p3 = fract(vec3(p.xyx) * 0.1031);
      p3 += dot(p3, p3.yzx + 33.33);
      return fract((p3.x + p3.y) * p3.z);
    }

    void main() {
      // Franjas cinematográficas 2.39:1 opcionales (se conservan en la captura JPEG)
      if (uLetterbox > 0.5 && (vUv.y < 0.115 || vUv.y > 0.885)) {
        gl_FragColor = vec4(0.015, 0.012, 0.01, 1.0);
        return;
      }

      vec2 invRes = 1.0 / max(uResolution, vec2(1.0));
      vec4 tex = texture2D(tDiffuse, vUv);
      vec3 col = tex.rgb;

      // 1) Nitidez óptica adaptativa (Unsharp Mask tipo lente Zeiss/Leica para estratos de arenisca)
      if (uSharpness > 0.01) {
        vec3 n = texture2D(tDiffuse, vUv + vec2(0.0, invRes.y)).rgb;
        vec3 s = texture2D(tDiffuse, vUv - vec2(0.0, invRes.y)).rgb;
        vec3 e = texture2D(tDiffuse, vUv + vec2(invRes.x, 0.0)).rgb;
        vec3 w = texture2D(tDiffuse, vUv - vec2(invRes.x, 0.0)).rgb;
        vec3 ne = texture2D(tDiffuse, vUv + vec2(invRes.x, invRes.y)).rgb;
        vec3 sw = texture2D(tDiffuse, vUv - vec2(invRes.x, invRes.y)).rgb;
        vec3 localAvg = (n + s + e + w) * 0.18 + (ne + sw) * 0.14;
        vec3 detail = col - localAvg;
        // Limita halos en bordes extremos de cielo/roca (edge-preserving CAS)
        vec3 minN = min(col, min(min(n, s), min(e, w)));
        vec3 maxN = max(col, max(max(n, s), max(e, w)));
        float localRange = length(maxN - minN);
        float haloGuard = 1.0 - smoothstep(0.32, 0.88, localRange);
        col += clamp(detail, -0.18, 0.18) * uSharpness * (0.95 + 0.55 * haloGuard);
      }

      // 2) Claridad geológica / micro-contraste de medio radio (relieve escultórico en paredones)
      if (uClarity > 0.01) {
        vec2 r = invRes * 3.8;
        vec3 wide =
          texture2D(tDiffuse, vUv + vec2( r.x,  0.0)).rgb +
          texture2D(tDiffuse, vUv + vec2(-r.x,  0.0)).rgb +
          texture2D(tDiffuse, vUv + vec2( 0.0,  r.y)).rgb +
          texture2D(tDiffuse, vUv + vec2( 0.0, -r.y)).rgb +
          texture2D(tDiffuse, vUv + vec2( r.x,  r.y) * 0.75).rgb +
          texture2D(tDiffuse, vUv + vec2(-r.x,  r.y) * 0.75).rgb +
          texture2D(tDiffuse, vUv + vec2( r.x, -r.y) * 0.75).rgb +
          texture2D(tDiffuse, vUv + vec2(-r.x, -r.y) * 0.75).rgb;
        wide *= 0.125;
        float midLuma = dot(col, vec3(0.2126, 0.7152, 0.0722));
        float midMask = smoothstep(0.05, 0.26, midLuma) * (1.0 - smoothstep(0.76, 0.97, midLuma));
        col += clamp(col - wide, -0.22, 0.22) * uClarity * 0.72 * midMask;
      }

      // 3) Polarizador Circular (CPL): corta neblina/reflejo, profundiza cielo azul y arenisca roja
      if (uPolarize > 0.01) {
        float pLuma = dot(col, vec3(0.2126, 0.7152, 0.0722));
        // Profundización de cielo y reflejos especulares en el tercio superior
        float blueDominance = clamp(col.b - max(col.r, col.g) * 0.86, 0.0, 1.0);
        float skyBand = smoothstep(0.32, 0.96, vUv.y);
        col *= 1.0 - blueDominance * skyBand * uPolarize * 0.48;
        col.b += blueDominance * skyBand * uPolarize * 0.09;
        // Supresión de velo atmosférico (dehaze) y realce de arenisca ocre/rojiza y musgo esmeralda
        float hazeLift = smoothstep(0.22, 0.78, pLuma) * (1.0 - abs(col.r - col.b) * 1.4);
        col = mix(col, (col - vec3(0.035)) * 1.07, clamp(hazeLift, 0.0, 1.0) * uPolarize * 0.38);
        float sandstoneWarm = clamp((col.r - col.b) * 1.4, 0.0, 1.0);
        float foliageGreen = clamp((col.g - max(col.r, col.b) * 0.85) * 1.5, 0.0, 1.0);
        col += vec3(0.045, 0.014, -0.018) * sandstoneWarm * uPolarize * 0.45;
        col += vec3(-0.012, 0.042, -0.010) * foliageGreen * uPolarize * 0.45;
      }

      // 4) Difusión / halación suave tipo "Telenovela" en altas luces
      if (uDreamGlow > 0.01) {
        vec2 px = invRes * 4.5;
        vec3 blur =
          texture2D(tDiffuse, vUv + vec2( px.x,  px.y)).rgb +
          texture2D(tDiffuse, vUv + vec2(-px.x,  px.y)).rgb +
          texture2D(tDiffuse, vUv + vec2( px.x, -px.y)).rgb +
          texture2D(tDiffuse, vUv + vec2(-px.x, -px.y)).rgb +
          texture2D(tDiffuse, vUv + vec2( px.x * 1.8, 0.0)).rgb +
          texture2D(tDiffuse, vUv + vec2(-px.x * 1.8, 0.0)).rgb;
        blur /= 6.0;
        float hi = smoothstep(0.42, 0.98, dot(blur, vec3(0.299, 0.587, 0.114)));
        col = mix(col, blur * vec3(1.06, 1.01, 0.94), uDreamGlow * 0.34);
        col += blur * hi * vec3(1.08, 0.94, 0.78) * uDreamGlow * 0.48;
      }

      col = max(col, vec3(0.0));

      // 5) Saturación / Monocromo con filtro rojo óptico (Leica P&B para contraste de roca vs cielo)
      float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      if (uMonochrome > 0.01) {
        float redFilterLuma = dot(col, vec3(0.46, 0.42, 0.12));
        col = mix(mix(vec3(luma), col, uSat), vec3(redFilterLuma), uMonochrome);
      } else {
        col = mix(vec3(luma), col, uSat);
      }

      // 6) Contraste fílmico con curva S suave (conserva detalle en sombras y nubes brillantes)
      vec3 linContrast = (col - 0.5) * uContrast + 0.5;
      vec3 c01 = clamp(col, 0.0, 1.0);
      vec3 sCurve = c01 * c01 * (3.0 - 2.0 * c01);
      float sBlend = clamp((uContrast - 1.0) * 0.85, 0.0, 0.48);
      col = mix(linContrast, mix(col, sCurve, 0.85) * (0.94 + 0.08 * uContrast), sBlend);

      // 7) Split-toning en sombras (Cine Documental / película)
      float postLuma = dot(clamp(col, 0.0, 1.0), vec3(0.2126, 0.7152, 0.0722));
      float shadowWeight = 1.0 - smoothstep(0.05, 0.52, postLuma);
      col += uShadowTint * shadowWeight;

      // 8) Tinte principal y gradiente cálido de atardecer en los tepuyes
      col *= uTint;
      float skyWeight = smoothstep(0.25, 0.95, vUv.y) * 0.55 + smoothstep(0.45, 1.0, postLuma) * 0.45;
      col += uSunset * skyWeight * 0.42;

      // 9) Grano orgánico de película 35mm
      if (uGrain > 0.002) {
        float g = hash12(floor(gl_FragCoord.xy) + fract(uTime * 17.3) * 120.0) - 0.5;
        col += g * uGrain;
      }

      // 10) Viñeta óptica suave
      vec2 centered = vUv - 0.5;
      float vig = 1.0 - dot(centered, centered) * uVignette * 2.2;
      col *= clamp(vig, 0.25, 1.0);

      gl_FragColor = vec4(clamp(col, 0.0, 1.0), tex.a);
    }
  `,
};

export interface PhotoCaptureCallback {
  (photo: PhotoRecord): void;
}

function formatHourClock(hour: number): string {
  const hNorm = ((hour % 24) + 24) % 24;
  const hh = Math.floor(hNorm);
  const mm = Math.floor((hNorm - hh) * 60);
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

/**
 * Modo Foto cinematográfico con profundidad de campo física (DOF + apertura f/1.4–f/16),
 * enfoque manual + autoenfoque (AF), lente focal (24–105mm), control de hora 24h,
 * nitidez óptica adaptativa, claridad geológica, polarizador CPL y lentes profesionales.
 */
export class PhotoModeController {
  private composer: EffectComposer;
  private bokehPass: BokehPass;
  private gradePass: ShaderPass;
  private ui: HTMLElement;
  private gridOverlay: HTMLElement;
  private activeFilter: PhotoFilterDef = PHOTO_FILTERS[0];
  private dofEnabled = true;
  private fStop = 2.8; // f/1.4 (bokeh profundo) .. f/16 (todo nítido)
  private focusDist = 18;
  private focalMm = 35; // 24mm .. 105mm (mapeado a FOV)
  private sharpness = PHOTO_FILTERS[0].sharpness ?? 0.25;
  private contrast = PHOTO_FILTERS[0].contrast;
  private letterbox = false;
  private showGrid = false;
  private savedFov = 60;
  private collapsed = false;
  private captureCanvas: HTMLCanvasElement;
  private captureCtx: CanvasRenderingContext2D;
  private draggingLook = false;
  private lastDragX = 0;
  private lastDragY = 0;
  onDragLook: (dx: number, dy: number) => void = () => {};
  onCapture: PhotoCaptureCallback = () => {};
  onExit: () => void = () => {};
  getLocationName: () => string = () => 'Parque Nacional Canaima';
  getAutoFocusDistance: () => number = () => 18;
  getHour: () => number = () => 16.75;
  onSetHour: (hour: number) => void = () => {};

  constructor(
    private renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    private camera: THREE.PerspectiveCamera,
    pixelRatio: number,
  ) {
    this.savedFov = camera.fov;
    this.composer = new EffectComposer(renderer);
    this.composer.setPixelRatio(pixelRatio);
    this.composer.setSize(window.innerWidth, window.innerHeight);

    this.composer.addPass(new RenderPass(scene, camera));
    this.bokehPass = new BokehPass(scene, camera, {
      focus: this.focusDist,
      aperture: 0.00045,
      maxblur: 0.014,
    });
    this.composer.addPass(this.bokehPass);

    this.gradePass = new ShaderPass(TepuyGradeShader);
    this.gradePass.uniforms.uResolution.value.set(window.innerWidth, window.innerHeight);
    this.composer.addPass(this.gradePass);
    this.composer.addPass(new OutputPass());

    this.captureCanvas = document.createElement('canvas');
    this.captureCanvas.width = 768;
    this.captureCanvas.height = 432;
    this.captureCtx = this.captureCanvas.getContext('2d')!;

    // Rejilla de regla de tercios (solo guía en pantalla; no ensucia el JPEG)
    this.gridOverlay = document.createElement('div');
    this.gridOverlay.className = 'photo-thirds-grid';
    this.gridOverlay.hidden = true;
    this.gridOverlay.innerHTML = '<span></span><span></span><span></span><span></span>';
    document.body.appendChild(this.gridOverlay);

    this.ui = document.querySelector('#photo-ui') as HTMLElement;
    this.buildUI();
    this.applySettings();
    this.bindCanvasDrag();
  }

  private get bokehStrength(): number {
    if (!this.dofEnabled) return 0;
    const norm = THREE.MathUtils.clamp((16 - this.fStop) / (16 - 1.4), 0, 1);
    return Math.pow(norm, 1.55);
  }

  private bindCanvasDrag() {
    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', e => {
      if (this.ui.hidden) return;
      this.draggingLook = true;
      this.lastDragX = e.clientX;
      this.lastDragY = e.clientY;
    });
    window.addEventListener('pointermove', e => {
      if (!this.draggingLook || this.ui.hidden) return;
      const dx = e.clientX - this.lastDragX;
      const dy = e.clientY - this.lastDragY;
      this.lastDragX = e.clientX;
      this.lastDragY = e.clientY;
      this.onDragLook(dx * 1.4, dy * 1.4);
    });
    window.addEventListener('pointerup', () => {
      this.draggingLook = false;
    });
  }

  private buildUI() {
    this.ui.innerHTML = `
      <button type="button" id="photo-close-x" aria-label="Cerrar modo foto">✕</button>
      <button type="button" class="photo-toggle" id="photo-collapse">▾ Ocultar cámara cinematográfica</button>
      <div class="photo-dock" id="photo-dock">
        <div class="photo-row photo-row-top">
          <div class="photo-switches">
            <button type="button" id="photo-dof-btn" class="active">DOF: ON</button>
            <button type="button" id="photo-af-btn">${i18n.t.photoAf}</button>
            <button type="button" id="photo-scope-btn">2.39:1</button>
            <button type="button" id="photo-grid-btn">${i18n.t.photoGrid}</button>
          </div>
          <div class="photo-actions">
            <button type="button" id="photo-snap" class="primary">${i18n.t.photoCapture}</button>
            <button type="button" id="photo-exit">${i18n.t.photoExit}</button>
          </div>
        </div>
        <div class="photo-sliders">
          <label><em id="photo-lbl-aperture">${i18n.t.photoAperture}</em> <span id="photo-aperture-val">f/2.8</span>
            <input id="photo-aperture" type="range" min="1.4" max="16" step="0.2" value="2.8" />
          </label>
          <label><em id="photo-lbl-focus">${i18n.t.photoFocus}</em> <span id="photo-focus-val">18 m</span>
            <input id="photo-focus" type="range" min="1.5" max="200" step="0.5" value="18" />
          </label>
          <label><em id="photo-lbl-lens">${i18n.t.photoLens}</em> <span id="photo-lens-val">35 mm</span>
            <input id="photo-lens" type="range" min="24" max="105" step="1" value="35" />
          </label>
          <label><em id="photo-lbl-sharpness">${i18n.t.photoSharpness}</em> <span id="photo-sharpness-val">${Math.round(this.sharpness * 100)}%</span>
            <input id="photo-sharpness" type="range" min="0" max="1.5" step="0.05" value="${this.sharpness.toFixed(2)}" />
          </label>
          <label><em id="photo-lbl-contrast">${i18n.t.photoContrast}</em> <span id="photo-contrast-val">${Math.round(this.contrast * 100)}%</span>
            <input id="photo-contrast" type="range" min="0.75" max="1.6" step="0.02" value="${this.contrast.toFixed(2)}" />
          </label>
          <label><em id="photo-lbl-hour">${i18n.t.photoHour}</em> <span id="photo-hour-val">16:45</span>
            <input id="photo-hour" type="range" min="0" max="24" step="0.1" value="16.75" />
          </label>
        </div>
        <div class="photo-filters" id="photo-filters">
          ${PHOTO_FILTERS.map(
            (f, i) => `<button type="button" data-filter="${f.id}" class="${i === 0 ? 'active' : ''}">${f.name}</button>`,
          ).join('')}
        </div>
        <div class="photo-hint" id="photo-hint">${i18n.t.photoHint}</div>
      </div>
    `;

    const dofBtn = this.ui.querySelector('#photo-dof-btn') as HTMLButtonElement;
    const afBtn = this.ui.querySelector('#photo-af-btn') as HTMLButtonElement;
    const scopeBtn = this.ui.querySelector('#photo-scope-btn') as HTMLButtonElement;
    const gridBtn = this.ui.querySelector('#photo-grid-btn') as HTMLButtonElement;
    const apertureInput = this.ui.querySelector('#photo-aperture') as HTMLInputElement;
    const apertureVal = this.ui.querySelector('#photo-aperture-val') as HTMLElement;
    const focusInput = this.ui.querySelector('#photo-focus') as HTMLInputElement;
    const focusVal = this.ui.querySelector('#photo-focus-val') as HTMLElement;
    const lensInput = this.ui.querySelector('#photo-lens') as HTMLInputElement;
    const lensVal = this.ui.querySelector('#photo-lens-val') as HTMLElement;
    const sharpnessInput = this.ui.querySelector('#photo-sharpness') as HTMLInputElement;
    const sharpnessVal = this.ui.querySelector('#photo-sharpness-val') as HTMLElement;
    const contrastInput = this.ui.querySelector('#photo-contrast') as HTMLInputElement;
    const contrastVal = this.ui.querySelector('#photo-contrast-val') as HTMLElement;
    const hourInput = this.ui.querySelector('#photo-hour') as HTMLInputElement;
    const hourVal = this.ui.querySelector('#photo-hour-val') as HTMLElement;
    const collapseBtn = this.ui.querySelector('#photo-collapse') as HTMLButtonElement;
    const dock = this.ui.querySelector('#photo-dock') as HTMLElement;

    dofBtn.onclick = () => {
      this.dofEnabled = !this.dofEnabled;
      dofBtn.classList.toggle('active', this.dofEnabled);
      dofBtn.textContent = this.dofEnabled ? 'DOF: ON' : 'DOF: OFF';
      apertureInput.disabled = !this.dofEnabled;
      focusInput.disabled = !this.dofEnabled;
      this.applySettings();
    };

    afBtn.onclick = () => {
      const dist = THREE.MathUtils.clamp(this.getAutoFocusDistance(), 1.5, 200);
      this.focusDist = Math.round(dist * 2) / 2;
      if (!this.dofEnabled) {
        this.dofEnabled = true;
        dofBtn.classList.add('active');
        dofBtn.textContent = 'DOF: ON';
        apertureInput.disabled = false;
        focusInput.disabled = false;
      }
      focusInput.value = String(this.focusDist);
      focusVal.textContent = `${this.focusDist.toFixed(this.focusDist < 10 ? 1 : 0)} m`;
      this.applySettings();
    };

    scopeBtn.onclick = () => {
      this.letterbox = !this.letterbox;
      scopeBtn.classList.toggle('active', this.letterbox);
      this.applySettings();
    };

    gridBtn.onclick = () => {
      this.showGrid = !this.showGrid;
      gridBtn.classList.toggle('active', this.showGrid);
      this.gridOverlay.hidden = !this.showGrid || this.ui.hidden;
    };

    apertureInput.oninput = () => {
      this.fStop = Number(apertureInput.value);
      apertureVal.textContent = `f/${this.fStop.toFixed(1)}`;
      this.applySettings();
    };

    focusInput.oninput = () => {
      this.focusDist = Number(focusInput.value);
      focusVal.textContent = `${this.focusDist.toFixed(this.focusDist < 10 ? 1 : 0)} m`;
      this.applySettings();
    };

    lensInput.oninput = () => {
      this.focalMm = Number(lensInput.value);
      lensVal.textContent = `${this.focalMm} mm`;
      this.applyLensFov();
    };

    sharpnessInput.oninput = () => {
      this.sharpness = Number(sharpnessInput.value);
      sharpnessVal.textContent = `${Math.round(this.sharpness * 100)}%`;
      this.applySettings();
    };

    contrastInput.oninput = () => {
      this.contrast = Number(contrastInput.value);
      contrastVal.textContent = `${Math.round(this.contrast * 100)}%`;
      this.applySettings();
    };

    hourInput.oninput = () => {
      const h = Number(hourInput.value);
      hourVal.textContent = formatHourClock(h);
      this.onSetHour(h);
    };

    this.ui.querySelectorAll<HTMLButtonElement>('[data-filter]').forEach(btn => {
      btn.onclick = () => {
        const found = PHOTO_FILTERS.find(f => f.id === btn.dataset.filter);
        if (!found) return;
        this.selectFilterPreset(found);
      };
    });

    (this.ui.querySelector('#photo-snap') as HTMLButtonElement).onclick = () => this.capture();
    (this.ui.querySelector('#photo-exit') as HTMLButtonElement).onclick = () => this.onExit();
    (this.ui.querySelector('#photo-close-x') as HTMLButtonElement).onclick = () => this.onExit();
    collapseBtn.onclick = () => {
      this.collapsed = !this.collapsed;
      dock.hidden = this.collapsed;
      collapseBtn.textContent = this.collapsed ? i18n.t.photoCollapseShow : i18n.t.photoCollapseHide;
    };
  }

  private selectFilterPreset(found: PhotoFilterDef) {
    this.activeFilter = found;
    this.sharpness = found.sharpness ?? 0.25;
    this.contrast = found.contrast;
    const sharpnessInput = this.ui.querySelector('#photo-sharpness') as HTMLInputElement | null;
    const sharpnessVal = this.ui.querySelector('#photo-sharpness-val') as HTMLElement | null;
    const contrastInput = this.ui.querySelector('#photo-contrast') as HTMLInputElement | null;
    const contrastVal = this.ui.querySelector('#photo-contrast-val') as HTMLElement | null;
    if (sharpnessInput) sharpnessInput.value = this.sharpness.toFixed(2);
    if (sharpnessVal) sharpnessVal.textContent = `${Math.round(this.sharpness * 100)}%`;
    if (contrastInput) contrastInput.value = this.contrast.toFixed(2);
    if (contrastVal) contrastVal.textContent = `${Math.round(this.contrast * 100)}%`;
    this.ui.querySelectorAll<HTMLButtonElement>('[data-filter]').forEach(b => b.classList.toggle('active', b.dataset.filter === found.id));
    this.applySettings();
  }

  refreshLanguage() {
    const t = i18n.t;
    const set = (sel: string, txt: string) => {
      const el = this.ui.querySelector(sel);
      if (el) el.textContent = txt;
    };
    set('#photo-collapse', this.collapsed ? t.photoCollapseShow : t.photoCollapseHide);
    set('#photo-af-btn', t.photoAf);
    set('#photo-grid-btn', t.photoGrid);
    set('#photo-snap', t.photoCapture);
    set('#photo-exit', t.photoExit);
    set('#photo-lbl-aperture', t.photoAperture);
    set('#photo-lbl-focus', t.photoFocus);
    set('#photo-lbl-lens', t.photoLens);
    set('#photo-lbl-sharpness', t.photoSharpness);
    set('#photo-lbl-contrast', t.photoContrast);
    set('#photo-lbl-hour', t.photoHour);
    set('#photo-hint', t.photoHint);
  }

  private applyLensFov() {
    // Fórmula óptica de sensor 35mm full-frame (altura 24mm) acotada para ergonomía en 3D
    const vFovRad = 2 * Math.atan(24 / (2 * this.focalMm));
    const vFovDeg = THREE.MathUtils.clamp(THREE.MathUtils.radToDeg(vFovRad) * 1.48, 22, 76);
    this.camera.fov = vFovDeg;
    this.camera.updateProjectionMatrix();
  }

  private applySettings() {
    const uniforms = this.bokehPass.uniforms as Record<string, { value: number }>;
    const strength = this.bokehStrength;
    this.bokehPass.enabled = this.dofEnabled && strength > 0.015;
    uniforms.focus.value = this.focusDist;
    uniforms.aperture.value = 0.00006 + strength * 0.00105;
    uniforms.maxblur.value = 0.003 + strength * 0.022;

    const f = this.activeFilter;
    this.gradePass.uniforms.uTint.value.set(f.tint[0], f.tint[1], f.tint[2]);
    this.gradePass.uniforms.uSunset.value.set(f.sunset[0], f.sunset[1], f.sunset[2]);
    const st = f.shadowTint ?? [0, 0, 0];
    this.gradePass.uniforms.uShadowTint.value.set(st[0], st[1], st[2]);
    this.gradePass.uniforms.uSat.value = f.saturation;
    this.gradePass.uniforms.uContrast.value = this.contrast;
    this.gradePass.uniforms.uSharpness.value = this.sharpness;
    const clarityBoost = Math.max(0, this.sharpness - (f.sharpness ?? 0.25)) * 0.35;
    this.gradePass.uniforms.uClarity.value = THREE.MathUtils.clamp((f.clarity ?? 0.12) + clarityBoost, 0, 1.0);
    this.gradePass.uniforms.uPolarize.value = f.polarize ?? 0.0;
    this.gradePass.uniforms.uMonochrome.value = f.monochrome ?? 0.0;
    this.gradePass.uniforms.uVignette.value = f.vignette;
    this.gradePass.uniforms.uDreamGlow.value = f.dreamGlow ?? 0;
    this.gradePass.uniforms.uGrain.value = f.grain ?? 0;
    this.gradePass.uniforms.uLetterbox.value = this.letterbox ? 1.0 : 0.0;
  }

  setFilter(filterId: string) {
    const found = PHOTO_FILTERS.find(f => f.id === filterId);
    if (!found) return;
    this.selectFilterPreset(found);
  }

  setAperture(fStop: number) {
    this.fStop = THREE.MathUtils.clamp(fStop, 1.4, 16);
    const input = this.ui.querySelector('#photo-aperture') as HTMLInputElement | null;
    const val = this.ui.querySelector('#photo-aperture-val') as HTMLElement | null;
    if (input) input.value = String(this.fStop);
    if (val) val.textContent = `f/${this.fStop.toFixed(1)}`;
    this.applySettings();
  }

  setBokeh(percent: number, focusMeters?: number) {
    const norm = THREE.MathUtils.clamp(percent / 100, 0, 1);
    this.dofEnabled = norm > 0.01;
    const fStop = 16 - Math.pow(norm, 1 / 1.55) * (16 - 1.4);
    this.setAperture(fStop);
    if (focusMeters !== undefined) {
      this.focusDist = THREE.MathUtils.clamp(focusMeters, 1.5, 200);
      const focusInput = this.ui.querySelector('#photo-focus') as HTMLInputElement | null;
      const focusVal = this.ui.querySelector('#photo-focus-val') as HTMLElement | null;
      if (focusInput) focusInput.value = String(this.focusDist);
      if (focusVal) focusVal.textContent = `${this.focusDist.toFixed(this.focusDist < 10 ? 1 : 0)} m`;
    }
    const dofBtn = this.ui.querySelector('#photo-dof-btn') as HTMLButtonElement | null;
    if (dofBtn) {
      dofBtn.classList.toggle('active', this.dofEnabled);
      dofBtn.textContent = this.dofEnabled ? 'DOF: ON' : 'DOF: OFF';
    }
    this.applySettings();
  }

  syncHour(hour: number) {
    const hourInput = this.ui.querySelector('#photo-hour') as HTMLInputElement | null;
    const hourVal = this.ui.querySelector('#photo-hour-val') as HTMLElement | null;
    const h = ((hour % 24) + 24) % 24;
    if (hourInput) hourInput.value = h.toFixed(2);
    if (hourVal) hourVal.textContent = formatHourClock(h);
  }

  show(visible: boolean) {
    this.ui.hidden = !visible;
    this.gridOverlay.hidden = !visible || !this.showGrid;
    if (visible) {
      this.savedFov = this.camera.fov;
      this.syncHour(this.getHour());
      this.applyLensFov();
      this.applySettings();
    } else {
      this.draggingLook = false;
      this.camera.fov = this.savedFov;
      this.camera.updateProjectionMatrix();
    }
  }

  resize(width: number, height: number) {
    this.composer.setSize(width, height);
    this.gradePass.uniforms.uResolution.value.set(width, height);
  }

  render(time = 0) {
    this.gradePass.uniforms.uTime.value = time;
    this.composer.render();
  }

  capture(): PhotoRecord {
    // Render síncrono justo antes de leer el buffer WebGL para conservar DOF, apertura y filtro exactos
    this.composer.render();
    const src = this.renderer.domElement;
    const cw = this.captureCanvas.width;
    const ch = this.captureCanvas.height;
    const srcAspect = src.width / Math.max(1, src.height);
    const dstAspect = cw / ch;
    let sx = 0, sy = 0, sw = src.width, sh = src.height;
    if (srcAspect > dstAspect) {
      sw = src.height * dstAspect;
      sx = (src.width - sw) * 0.5;
    } else {
      sh = src.width / dstAspect;
      sy = (src.height - sh) * 0.5;
    }
    this.captureCtx.drawImage(src, sx, sy, sw, sh, 0, 0, cw, ch);
    const dataUrl = this.captureCanvas.toDataURL('image/jpeg', 0.84);
    const record: PhotoRecord = {
      id: `foto_${Date.now()}_${Math.floor(Math.random() * 999)}`,
      location: this.getLocationName() || 'Parque Nacional Canaima',
      filterName: `${this.activeFilter.name} · f/${this.fStop.toFixed(1)} · ${this.focalMm}mm`,
      bokeh: Math.round(this.bokehStrength * 100),
      dataUrl,
      takenAt: new Date().toISOString(),
    };
    this.onCapture(record);
    return record;
  }
}
