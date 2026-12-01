import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { BokehPass } from 'three/examples/jsm/postprocessing/BokehPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { PHOTO_FILTERS, type PhotoFilterDef } from '../data/content';
import type { PhotoRecord } from './state';

const TepuyGradeShader = {
  uniforms: {
    tDiffuse: { value: null as THREE.Texture | null },
    uTint: { value: new THREE.Vector3(1, 1, 1) },
    uSunset: { value: new THREE.Vector3(0, 0, 0) },
    uSat: { value: 1.0 },
    uContrast: { value: 1.0 },
    uVignette: { value: 0.14 },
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
    uniform vec3 uTint;
    uniform vec3 uSunset;
    uniform float uSat;
    uniform float uContrast;
    uniform float uVignette;
    varying vec2 vUv;

    void main() {
      vec4 tex = texture2D(tDiffuse, vUv);
      vec3 col = tex.rgb;

      // Saturación
      float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(luma), col, uSat);

      // Contraste
      col = (col - 0.5) * uContrast + 0.5;

      // Tinte y gradiente de atardecer en los tepuyes (luces altas cálidas / cielo superior)
      col *= uTint;
      float skyWeight = smoothstep(0.25, 0.95, vUv.y) * 0.55 + smoothstep(0.45, 1.0, luma) * 0.45;
      col += uSunset * skyWeight * 0.42;

      // Viñeta óptica suave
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

/**
 * Modo Foto mejorado con profundidad de campo (BokehPass), filtros de atardecer de los tepuyes
 * y captura directa a la Galería del panel.
 */
export class PhotoModeController {
  private composer: EffectComposer;
  private bokehPass: BokehPass;
  private gradePass: ShaderPass;
  private ui: HTMLElement;
  private activeFilter: PhotoFilterDef = PHOTO_FILTERS[0];
  private focusDist = 18;
  private bokehStrength = 0.28; // 0..1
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

  constructor(
    private renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.PerspectiveCamera,
    pixelRatio: number,
  ) {
    this.composer = new EffectComposer(renderer);
    this.composer.setPixelRatio(pixelRatio);
    this.composer.setSize(window.innerWidth, window.innerHeight);

    this.composer.addPass(new RenderPass(scene, camera));
    this.bokehPass = new BokehPass(scene, camera, {
      focus: this.focusDist,
      aperture: 0.00025,
      maxblur: 0.012,
    });
    this.composer.addPass(this.bokehPass);

    this.gradePass = new ShaderPass(TepuyGradeShader);
    this.composer.addPass(this.gradePass);
    this.composer.addPass(new OutputPass());

    this.captureCanvas = document.createElement('canvas');
    this.captureCanvas.width = 768;
    this.captureCanvas.height = 432;
    this.captureCtx = this.captureCanvas.getContext('2d')!;

    this.ui = document.querySelector('#photo-ui') as HTMLElement;
    this.buildUI();
    this.applySettings();
    this.bindCanvasDrag();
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
      <button type="button" class="photo-toggle" id="photo-collapse">▾ Ocultar controles</button>
      <div class="photo-dock" id="photo-dock">
        <div class="photo-row">
          <div class="photo-sliders">
            <label>Enfoque <span id="photo-focus-val">18 m</span>
              <input id="photo-focus" type="range" min="2" max="150" step="1" value="18" />
            </label>
            <label>Bokeh <span id="photo-bokeh-val">28%</span>
              <input id="photo-bokeh" type="range" min="0" max="100" step="2" value="28" />
            </label>
          </div>
          <div class="photo-actions">
            <button type="button" id="photo-snap" class="primary">📷 Capturar</button>
            <button type="button" id="photo-exit">Salir (P)</button>
          </div>
        </div>
        <div class="photo-filters" id="photo-filters">
          ${PHOTO_FILTERS.map(
            (f, i) => `<button type="button" data-filter="${f.id}" class="${i === 0 ? 'active' : ''}">${f.name}</button>`,
          ).join('')}
        </div>
        <div class="photo-hint">WASD/QE mover cámara · Arrastrar para mirar · C capturar · P salir</div>
      </div>
    `;

    const focusInput = this.ui.querySelector('#photo-focus') as HTMLInputElement;
    const focusVal = this.ui.querySelector('#photo-focus-val') as HTMLElement;
    const bokehInput = this.ui.querySelector('#photo-bokeh') as HTMLInputElement;
    const bokehVal = this.ui.querySelector('#photo-bokeh-val') as HTMLElement;
    const collapseBtn = this.ui.querySelector('#photo-collapse') as HTMLButtonElement;
    const dock = this.ui.querySelector('#photo-dock') as HTMLElement;

    focusInput.oninput = () => {
      this.focusDist = Number(focusInput.value);
      focusVal.textContent = `${this.focusDist} m`;
      this.applySettings();
    };
    bokehInput.oninput = () => {
      this.bokehStrength = Number(bokehInput.value) / 100;
      bokehVal.textContent = `${Math.round(this.bokehStrength * 100)}%`;
      this.applySettings();
    };
    this.ui.querySelectorAll<HTMLButtonElement>('[data-filter]').forEach(btn => {
      btn.onclick = () => {
        const found = PHOTO_FILTERS.find(f => f.id === btn.dataset.filter);
        if (!found) return;
        this.activeFilter = found;
        this.ui.querySelectorAll<HTMLButtonElement>('[data-filter]').forEach(b => b.classList.toggle('active', b === btn));
        this.applySettings();
      };
    });
    (this.ui.querySelector('#photo-snap') as HTMLButtonElement).onclick = () => this.capture();
    (this.ui.querySelector('#photo-exit') as HTMLButtonElement).onclick = () => this.onExit();
    collapseBtn.onclick = () => {
      this.collapsed = !this.collapsed;
      dock.hidden = this.collapsed;
      collapseBtn.textContent = this.collapsed ? '▴ Mostrar controles' : '▾ Ocultar controles';
    };
  }

  private applySettings() {
    const uniforms = this.bokehPass.uniforms as Record<string, { value: number }>;
    this.bokehPass.enabled = this.bokehStrength > 0.01;
    uniforms.focus.value = this.focusDist;
    uniforms.aperture.value = 0.00008 + this.bokehStrength * 0.00085;
    uniforms.maxblur.value = 0.004 + this.bokehStrength * 0.018;

    const f = this.activeFilter;
    this.gradePass.uniforms.uTint.value.set(f.tint[0], f.tint[1], f.tint[2]);
    this.gradePass.uniforms.uSunset.value.set(f.sunset[0], f.sunset[1], f.sunset[2]);
    this.gradePass.uniforms.uSat.value = f.saturation;
    this.gradePass.uniforms.uContrast.value = f.contrast;
    this.gradePass.uniforms.uVignette.value = f.vignette;
  }

  setFilter(filterId: string) {
    const found = PHOTO_FILTERS.find(f => f.id === filterId);
    if (!found) return;
    this.activeFilter = found;
    this.ui.querySelectorAll<HTMLButtonElement>('[data-filter]').forEach(b => b.classList.toggle('active', b.dataset.filter === filterId));
    this.applySettings();
  }

  setBokeh(percent: number, focusMeters?: number) {
    this.bokehStrength = THREE.MathUtils.clamp(percent / 100, 0, 1);
    if (focusMeters !== undefined) this.focusDist = THREE.MathUtils.clamp(focusMeters, 2, 150);
    const bokehInput = this.ui.querySelector('#photo-bokeh') as HTMLInputElement;
    const bokehVal = this.ui.querySelector('#photo-bokeh-val') as HTMLElement;
    const focusInput = this.ui.querySelector('#photo-focus') as HTMLInputElement;
    const focusVal = this.ui.querySelector('#photo-focus-val') as HTMLElement;
    bokehInput.value = String(Math.round(this.bokehStrength * 100));
    bokehVal.textContent = `${Math.round(this.bokehStrength * 100)}%`;
    focusInput.value = String(Math.round(this.focusDist));
    focusVal.textContent = `${Math.round(this.focusDist)} m`;
    this.applySettings();
  }

  show(visible: boolean) {
    this.ui.hidden = !visible;
    if (!visible) this.draggingLook = false;
  }

  resize(width: number, height: number) {
    this.composer.setSize(width, height);
  }

  render() {
    this.composer.render();
  }

  capture(): PhotoRecord {
    // Render síncrono justo antes de leer el buffer WebGL para conservar bokeh y filtro exactos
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
    const dataUrl = this.captureCanvas.toDataURL('image/jpeg', 0.8);
    const record: PhotoRecord = {
      id: `foto_${Date.now()}_${Math.floor(Math.random() * 999)}`,
      location: this.getLocationName() || 'Parque Nacional Canaima',
      filterName: this.activeFilter.name,
      bokeh: Math.round(this.bokehStrength * 100),
      dataUrl,
      takenAt: new Date().toISOString(),
    };
    this.onCapture(record);
    return record;
  }
}
