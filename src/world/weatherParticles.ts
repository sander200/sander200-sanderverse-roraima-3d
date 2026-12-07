import * as THREE from 'three';

export type WeatherParticleEvent = 'calma' | 'lluvia_tropical' | 'neblina_cumbre' | 'brisa_humeda';

export interface WeatherLightingSync {
  /** Hora actual del ciclo de 24h (0..24) */
  hour: number;
  /** Dirección normalizada del sol/luna activa */
  sunDir: THREE.Vector3;
  /** Color actual de la luz direccional (cálido al amanecer, blanco al mediodía, plateado de noche) */
  sunColor: THREE.Color;
  /** Color del resplandor del horizonte del cielo procedural */
  horizonGlow: THREE.Color;
  /** 0 = día, 1 = noche cerrada */
  nightFactor: number;
}

export interface WeatherParticleState {
  event: WeatherParticleEvent;
  /** 0 = visibilidad completa, 1 = visibilidad severamente reducida por neblina/tormenta */
  visibilityReduction: number;
  /** Intensidad extra de lluvia tropical (0..1) que refuerza el ambiente sonoro */
  tropicalRainBoost: number;
  /** Densidad extra de neblina densa de cumbre (0..1) */
  summitFogBoost: number;
  /** Densidad de neblina matinal difusa iluminada por el amanecer (0..1) */
  dawnMistLevel: number;
  /** Factor de viento adicional (0..1) */
  windBoost: number;
}

const _camPos = new THREE.Vector3();
const _tmpFogCol = new THREE.Color();
const _tmpRainCol = new THREE.Color();
const _tmpSprayCol = new THREE.Color();
const _brightFogCol = new THREE.Color(0xeef5fc);
const _rainTintCol = new THREE.Color(0xdaf0ff);
const _sprayTintCol = new THREE.Color(0xe6f2fa);
const _dawnWarmTint = new THREE.Color(0xf8cfb0);
const _sunDirFallback = new THREE.Vector3(0.75, 0.25, 0.6).normalize();
const _sunColFallback = new THREE.Color(0xfff1dc);
const _horGlowFallback = new THREE.Color(0xf5b98e);

function makeSoftMistTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  g.addColorStop(0, 'rgba(255,255,255,0.68)');
  g.addColorStop(0.42, 'rgba(242,248,255,0.34)');
  g.addColorStop(0.75, 'rgba(226,238,248,0.09)');
  g.addColorStop(1, 'rgba(220,235,248,0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeDropletTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(32, 32, 1, 32, 32, 28);
  g.addColorStop(0, 'rgba(240,248,255,0.92)');
  g.addColorStop(0.5, 'rgba(205,230,250,0.42)');
  g.addColorStop(1, 'rgba(190,220,245,0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = THREE.MathUtils.clamp((x - edge0) / Math.max(1e-5, edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/**
 * Curva natural de neblina matinal de Canaima y los tepuyes:
 * se condensa antes del alba (04:40), alcanza su máximo difuso entre 05:45 y 07:05,
 * y se disipa gradualmente con el calor solar hacia media mañana (08:50 en valle, 09:30 en cumbre).
 */
function computeDawnMistCurve(hour: number, onSummit: boolean): number {
  const rise = smoothstep(4.45, 5.75, hour);
  const burnOff = 1.0 - smoothstep(onSummit ? 7.35 : 6.95, onSummit ? 9.45 : 8.85, hour);
  return THREE.MathUtils.clamp(rise * burnOff, 0, 1);
}

const DAWN_MIST_VERT = /* glsl */ `
  attribute float aSize;
  attribute float aPhase;
  attribute float aLayer;

  uniform float uPixelRatio;
  uniform float uTime;

  varying float vPhase;
  varying float vLayer;
  varying vec3 vWorldPos;
  varying float vCamDist;

  void main() {
    vPhase = aPhase;
    vLayer = aLayer;

    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldPos = worldPos.xyz;

    vec4 mvPos = viewMatrix * worldPos;
    vCamDist = -mvPos.z;

    float breathe = 1.0 + 0.08 * sin(uTime * 0.35 + aPhase * 6.2831);
    float ptSize = (aSize * breathe * uPixelRatio * 290.0) / max(8.0, vCamDist);
    gl_PointSize = clamp(ptSize, 16.0, 290.0);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const DAWN_MIST_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uOpacity;
  uniform float uDawnFactor;
  uniform float uNightFactor;
  uniform vec3 uSunDir;
  uniform vec3 uSunColor;
  uniform vec3 uHorizonGlow;
  uniform vec3 uFogColor;

  varying float vPhase;
  varying float vLayer;
  varying vec3 vWorldPos;
  varying float vCamDist;

  void main() {
    vec2 p = gl_PointCoord * 2.0 - 1.0;
    float r2 = dot(p, p);
    if (r2 > 1.0) discard;

    // Forma orgánica de jirón de neblina (sin bordes duros circulares)
    float ang = vPhase * 6.28318 + uTime * 0.045 * (vLayer > 0.5 ? 1.0 : -0.75);
    float ca = cos(ang);
    float sa = sin(ang);
    vec2 rp = vec2(p.x * ca - p.y * sa, p.x * sa + p.y * ca);
    float wisp =
      0.55 +
      0.25 * sin(rp.x * 2.6 + vPhase * 11.0) * cos(rp.y * 2.2 - vPhase * 7.0) +
      0.20 * cos((rp.x + rp.y) * 3.1 + uTime * 0.14);

    float radial = exp(-r2 * 2.75) * smoothstep(1.0, 0.18, r2);
    float shape = radial * clamp(wisp, 0.25, 1.0);

    // Dispersión difusa Mie hacia adelante con la luz solar del amanecer
    vec3 viewDir = normalize(vWorldPos - cameraPosition);
    vec3 sunDir = normalize(uSunDir);
    float sunAlign = max(dot(viewDir, sunDir), 0.0);
    float mieForward = pow(sunAlign, 3.0);
    float wideDiffuse = 0.42 + 0.58 * (0.5 + 0.5 * dot(viewDir, sunDir));

    // Paleta 100% natural: niebla fresca en sombra + difusión cálida dorado-durazno al alba
    vec3 coolMist = mix(uFogColor, vec3(0.84, 0.89, 0.94), 0.34);
    vec3 warmDawn = mix(uHorizonGlow, uSunColor, 0.48);
    vec3 dawnLit = mix(coolMist, warmDawn, clamp(uDawnFactor * (0.38 + 0.62 * wideDiffuse), 0.0, 0.92));

    // Halo de luz difusa solar atravesando los bancos de neblina matinal
    vec3 forwardHalo = warmDawn * mieForward * (0.28 + 0.52 * uDawnFactor) * (1.0 - uNightFactor * 0.85);
    vec3 finalCol = dawnLit + forwardHalo;

    // De noche: neblina lunar plateada realista, sin neón artificial
    vec3 lunarMist = mix(uFogColor, vec3(0.56, 0.64, 0.74), 0.42);
    finalCol = mix(finalCol, lunarMist, uNightFactor * 0.78);

    // Suavizado al acercarse a la lente y al fundirse con el horizonte
    float nearFade = smoothstep(5.5, 17.5, vCamDist);
    float farFade = 1.0 - smoothstep(56.0, 102.0, vCamDist);
    float alpha = shape * uOpacity * nearFade * farFade;
    if (alpha < 0.004) discard;

    gl_FragColor = vec4(finalCol, alpha);
  }
`;

/**
 * Gestor de partículas meteorológicas para el Monte Roraima y la selva de Canaima:
 *  - Neblina matinal difusa integrada con el ciclo solar de 24h (dispersión cálida al amanecer)
 *  - Neblina densa orográfica en las cumbres de los tepuyes
 *  - Chubascos de lluvia tropical intensa en la meseta y selva con viento y salpicaduras
 *  - Rocío húmedo suspendido iluminado por el sol tras las lluvias o al alba
 *
 * Afecta dinámicamente tanto la visibilidad (niebla de escena) como el ambiente sonoro 3D.
 */
export class WeatherParticleManager {
  group = new THREE.Group();
  private fogPoints: THREE.Points;
  private fogPos: Float32Array;
  private fogVel: Float32Array;
  private fogMat: THREE.PointsMaterial;
  private fogCount: number;

  private dawnMistPoints: THREE.Points;
  private dawnMistPos: Float32Array;
  private dawnMistVel: Float32Array;
  private dawnMistMat: THREE.ShaderMaterial;
  private dawnMistCount: number;

  private rainSheets: THREE.LineSegments;
  private rainPos: Float32Array;
  private rainMat: THREE.LineBasicMaterial;
  private rainCount: number;

  private mistSpray: THREE.Points;
  private sprayPos: Float32Array;
  private sprayMat: THREE.PointsMaterial;
  private sprayCount: number;

  private event: WeatherParticleEvent = 'calma';
  private eventTimer = 26;
  private rainLevel = 0;
  private fogLevel = 0;
  private dawnMistLevel = 0;
  private sprayLevel = 0;

  readonly state: WeatherParticleState = {
    event: 'calma',
    visibilityReduction: 0,
    tropicalRainBoost: 0,
    summitFogBoost: 0,
    dawnMistLevel: 0,
    windBoost: 0,
  };

  constructor(quality: 'alta' | 'baja') {
    this.group.name = 'weather-particle-manager';
    this.fogCount = quality === 'alta' ? 220 : 100;
    this.dawnMistCount = quality === 'alta' ? 185 : 88;
    this.rainCount = quality === 'alta' ? 1480 : 650;
    this.sprayCount = quality === 'alta' ? 180 : 80;

    const mistTex = makeSoftMistTexture();
    const dropTex = makeDropletTexture();

    // 1. Partículas volumétricas de neblina densa en las cumbres del Roraima
    this.fogPos = new Float32Array(this.fogCount * 3);
    this.fogVel = new Float32Array(this.fogCount * 3);
    for (let i = 0; i < this.fogCount; i++) {
      this.resetFogPuff(i, _camPos, true);
    }
    const fogGeo = new THREE.BufferGeometry();
    fogGeo.setAttribute('position', new THREE.BufferAttribute(this.fogPos, 3));
    this.fogMat = new THREE.PointsMaterial({
      map: mistTex,
      color: 0xe3ecf6,
      size: quality === 'alta' ? 19 : 22,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      sizeAttenuation: true,
    });
    this.fogPoints = new THREE.Points(fogGeo, this.fogMat);
    this.fogPoints.frustumCulled = false;
    this.group.add(this.fogPoints);

    // 2. Neblina matinal difusa con dispersión solar Mie integrada al ciclo de 24h
    this.dawnMistPos = new Float32Array(this.dawnMistCount * 3);
    this.dawnMistVel = new Float32Array(this.dawnMistCount * 3);
    const dawnSizes = new Float32Array(this.dawnMistCount);
    const dawnPhases = new Float32Array(this.dawnMistCount);
    const dawnLayers = new Float32Array(this.dawnMistCount);
    for (let i = 0; i < this.dawnMistCount; i++) {
      this.resetDawnMist(i, _camPos, true);
      dawnSizes[i] = (quality === 'alta' ? 15 : 19) + Math.random() * 14;
      dawnPhases[i] = Math.random();
      dawnLayers[i] = i % 2 === 0 ? 1.0 : 0.0;
    }
    const dawnGeo = new THREE.BufferGeometry();
    dawnGeo.setAttribute('position', new THREE.BufferAttribute(this.dawnMistPos, 3));
    dawnGeo.setAttribute('aSize', new THREE.BufferAttribute(dawnSizes, 1));
    dawnGeo.setAttribute('aPhase', new THREE.BufferAttribute(dawnPhases, 1));
    dawnGeo.setAttribute('aLayer', new THREE.BufferAttribute(dawnLayers, 1));

    this.dawnMistMat = new THREE.ShaderMaterial({
      vertexShader: DAWN_MIST_VERT,
      fragmentShader: DAWN_MIST_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
      uniforms: {
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
        uTime: { value: 0 },
        uOpacity: { value: 0 },
        uDawnFactor: { value: 0 },
        uNightFactor: { value: 0 },
        uSunDir: { value: _sunDirFallback.clone() },
        uSunColor: { value: _sunColFallback.clone() },
        uHorizonGlow: { value: _horGlowFallback.clone() },
        uFogColor: { value: new THREE.Color(0xdbe6ef) },
      },
    });
    this.dawnMistPoints = new THREE.Points(dawnGeo, this.dawnMistMat);
    this.dawnMistPoints.frustumCulled = false;
    this.dawnMistPoints.renderOrder = 3;
    this.group.add(this.dawnMistPoints);

    // 3. Chubasco de lluvia tropical densa en los tepuyes y la selva con ráfagas diagonales
    this.rainPos = new Float32Array(this.rainCount * 6);
    for (let i = 0; i < this.rainCount; i++) {
      this.resetRainDrop(i, _camPos, true, 0.25, 0.15, false);
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(this.rainPos, 3));
    this.rainMat = new THREE.LineBasicMaterial({
      color: 0xd4e6f8,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    this.rainSheets = new THREE.LineSegments(rainGeo, this.rainMat);
    this.rainSheets.frustumCulled = false;
    this.group.add(this.rainSheets);

    // 4. Rocío tropical / gotículas húmedas suspendidas en la meseta y tras los chubascos
    this.sprayPos = new Float32Array(this.sprayCount * 3);
    for (let i = 0; i < this.sprayCount; i++) {
      this.resetSpray(i, _camPos);
    }
    const sprayGeo = new THREE.BufferGeometry();
    sprayGeo.setAttribute('position', new THREE.BufferAttribute(this.sprayPos, 3));
    this.sprayMat = new THREE.PointsMaterial({
      map: dropTex,
      color: 0xdff2ff,
      size: 0.72,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      sizeAttenuation: true,
    });
    this.mistSpray = new THREE.Points(sprayGeo, this.sprayMat);
    this.mistSpray.frustumCulled = false;
    this.group.add(this.mistSpray);
  }

  private resetFogPuff(i: number, c: THREE.Vector3, spreadY = false) {
    const k = i * 3;
    const rad = 6 + Math.random() * 58;
    const ang = Math.random() * Math.PI * 2;
    this.fogPos[k] = c.x + Math.cos(ang) * rad;
    this.fogPos[k + 1] = c.y + (spreadY ? (Math.random() - 0.35) * 26 : (Math.random() - 0.4) * 18);
    this.fogPos[k + 2] = c.z + Math.sin(ang) * rad;
    this.fogVel[k] = 0.6 + Math.random() * 1.4;
    this.fogVel[k + 1] = (Math.random() - 0.5) * 0.45;
    this.fogVel[k + 2] = 0.4 + Math.random() * 1.1;
  }

  private resetDawnMist(i: number, c: THREE.Vector3, spreadWide = false) {
    const k = i * 3;
    const rad = (spreadWide ? 10 : 18) + Math.random() * 72;
    const ang = Math.random() * Math.PI * 2;
    // Bancos rasantes que abrazan los valles húmedos y la meseta del tepuy
    this.dawnMistPos[k] = c.x + Math.cos(ang) * rad;
    this.dawnMistPos[k + 1] = c.y - 4.5 + Math.random() * 17.5;
    this.dawnMistPos[k + 2] = c.z + Math.sin(ang) * rad;
    this.dawnMistVel[k] = 0.38 + Math.random() * 0.85;
    this.dawnMistVel[k + 1] = 0.08 + Math.random() * 0.24; // ligero ascenso térmico matinal
    this.dawnMistVel[k + 2] = 0.28 + Math.random() * 0.72;
  }

  private resetRainDrop(i: number, c: THREE.Vector3, anyY: boolean, wx: number, wz: number, onSummit: boolean) {
    const spread = onSummit ? 42 : 48;
    const x = c.x + (Math.random() - 0.5) * spread;
    const z = c.z + (Math.random() - 0.5) * spread;
    const y = c.y + (anyY ? Math.random() * 34 - 8 : 22 + Math.random() * 9);
    const len = (onSummit ? 1.35 : 1.15) + Math.random() * 0.8;
    const slant = onSummit ? 2.15 : 1.5;
    this.rainPos.set([x, y, z, x + wx * len * slant, y - len, z + wz * len * slant], i * 6);
  }

  private resetSpray(i: number, c: THREE.Vector3) {
    const k = i * 3;
    this.sprayPos[k] = c.x + (Math.random() - 0.5) * 32;
    this.sprayPos[k + 1] = c.y + (Math.random() - 0.4) * 14;
    this.sprayPos[k + 2] = c.z + (Math.random() - 0.5) * 32;
  }

  forceEvent(next: WeatherParticleEvent, durationSec = 28) {
    this.event = next;
    this.eventTimer = durationSec;
  }

  update(
    dt: number,
    t: number,
    cameraPos: THREE.Vector3,
    playerAltitude: number,
    baseWeatherState: 'sol' | 'nublado' | 'lluvia' | 'niebla',
    windX: number,
    windZ: number,
    fogTint: THREE.Color,
    isPlaying: boolean,
    onEventChange?: (ev: WeatherParticleEvent, onSummit: boolean) => void,
    lighting?: WeatherLightingSync,
  ): WeatherParticleState {
    const onSummit = playerAltitude > 118;
    const hour = lighting ? lighting.hour : 10.0;
    const nightFactor = lighting ? lighting.nightFactor : 0.0;
    const sunDir = lighting ? lighting.sunDir : _sunDirFallback;
    const sunColor = lighting ? lighting.sunColor : _sunColFallback;
    const horizonGlow = lighting ? lighting.horizonGlow : _horGlowFallback;

    // 1. Selección aleatoria de micro-eventos meteorológicos sensibles a la altitud de los tepuyes
    if (isPlaying) {
      this.eventTimer -= dt;
      if (this.eventTimer <= 0) {
        const prev = this.event;
        const weights: [WeatherParticleEvent, number][] = onSummit
          ? [
              ['neblina_cumbre', 3.4],
              ['lluvia_tropical', 2.8], // chubascos frecuentes en la cima de los tepuyes
              ['brisa_humeda', 1.6],
              ['calma', 1.0],
            ]
          : [
              ['lluvia_tropical', 2.4],
              ['neblina_cumbre', 1.5],
              ['brisa_humeda', 2.0],
              ['calma', 2.2],
            ];
        const filtered = weights.filter(([ev]) => ev !== prev);
        let roll = filtered.reduce((acc, w) => acc + w[1], 0) * Math.random();
        this.event = filtered.find(w => (roll -= w[1]) < 0)?.[0] ?? 'calma';
        this.eventTimer = onSummit ? 20 + Math.random() * 18 : 26 + Math.random() * 24;
        if (this.event !== prev && onEventChange) {
          onEventChange(this.event, onSummit);
        }
      }
    }

    // 2. Combinar clima base, micro-evento y neblina matinal sincronizada con el ciclo solar de 24h
    const dawnCurve = computeDawnMistCurve(hour, onSummit);
    const targetDawnMist = THREE.MathUtils.clamp(
      dawnCurve * (onSummit ? 1.0 : 0.86) +
        (baseWeatherState === 'niebla' ? 0.34 : 0) +
        (onSummit && this.event === 'neblina_cumbre' ? 0.32 : 0),
      0,
      1,
    );

    const targetRain =
      this.event === 'lluvia_tropical'
        ? onSummit ? 1.0 : 0.92
        : baseWeatherState === 'lluvia'
          ? onSummit ? 0.82 : 0.58
          : onSummit && this.event === 'brisa_humeda'
            ? 0.24
            : 0.0;

    const targetFog =
      this.event === 'neblina_cumbre'
        ? onSummit ? 1.0 : 0.78
        : baseWeatherState === 'niebla'
          ? 0.72
          : onSummit
            ? 0.38 + dawnCurve * 0.22
            : dawnCurve * 0.16;

    const targetSpray =
      this.event === 'lluvia_tropical'
        ? onSummit ? 0.96 : 0.85
        : this.event === 'brisa_humeda' || this.event === 'neblina_cumbre'
          ? onSummit ? 0.68 : 0.52
          : 0.12 + dawnCurve * 0.28 + (onSummit ? 0.14 : 0);

    const damp = 1 - Math.exp(-dt * 1.15);
    this.rainLevel += (targetRain - this.rainLevel) * damp;
    this.fogLevel += (targetFog - this.fogLevel) * damp;
    this.dawnMistLevel += (targetDawnMist - this.dawnMistLevel) * damp;
    this.sprayLevel += (targetSpray - this.sprayLevel) * damp;

    // 3. Actualizar neblina densa envolvente (Points) sin crear objetos por frame
    _tmpFogCol.copy(fogTint).lerp(_brightFogCol, 0.34);
    if (dawnCurve > 0.02) {
      _tmpFogCol.lerp(horizonGlow, dawnCurve * 0.36);
    }
    this.fogMat.color.copy(_tmpFogCol);
    this.fogMat.opacity = this.fogLevel * (onSummit ? 0.52 : 0.38);
    this.fogPoints.visible = this.fogMat.opacity > 0.015;
    if (this.fogPoints.visible) {
      const windMul = 1.6 + this.fogLevel * 2.4 + (onSummit ? 1.8 : 0);
      for (let i = 0; i < this.fogCount; i++) {
        const k = i * 3;
        this.fogPos[k] += (windX * windMul + this.fogVel[k] * 0.65) * dt;
        this.fogPos[k + 1] += (Math.sin(t * 0.45 + i) * 0.35 + this.fogVel[k + 1]) * dt;
        this.fogPos[k + 2] += (windZ * windMul + this.fogVel[k + 2] * 0.65) * dt;
        if (
          Math.abs(this.fogPos[k] - cameraPos.x) > 64 ||
          Math.abs(this.fogPos[k + 2] - cameraPos.z) > 64 ||
          Math.abs(this.fogPos[k + 1] - cameraPos.y) > 28
        ) {
          this.resetFogPuff(i, cameraPos, false);
        }
      }
      this.fogPoints.geometry.attributes.position.needsUpdate = true;
    }

    // 4. Actualizar neblina matinal difusa con dispersión solar al amanecer (ShaderMaterial)
    const dawnMistOpacity = this.dawnMistLevel * (onSummit ? 0.46 : 0.38);
    this.dawnMistMat.uniforms.uTime.value = t;
    this.dawnMistMat.uniforms.uOpacity.value = dawnMistOpacity;
    this.dawnMistMat.uniforms.uDawnFactor.value = dawnCurve;
    this.dawnMistMat.uniforms.uNightFactor.value = nightFactor;
    this.dawnMistMat.uniforms.uSunDir.value.copy(sunDir);
    this.dawnMistMat.uniforms.uSunColor.value.copy(sunColor);
    this.dawnMistMat.uniforms.uHorizonGlow.value.copy(horizonGlow);
    this.dawnMistMat.uniforms.uFogColor.value.copy(fogTint);
    this.dawnMistPoints.visible = dawnMistOpacity > 0.012;
    if (this.dawnMistPoints.visible) {
      const driftMul = onSummit ? 2.1 : 1.15;
      for (let i = 0; i < this.dawnMistCount; i++) {
        const k = i * 3;
        this.dawnMistPos[k] += (windX * driftMul + this.dawnMistVel[k] * 0.55) * dt;
        this.dawnMistPos[k + 1] += (this.dawnMistVel[k + 1] + Math.sin(t * 0.32 + i * 0.7) * 0.16) * dt;
        this.dawnMistPos[k + 2] += (windZ * driftMul + this.dawnMistVel[k + 2] * 0.55) * dt;
        if (
          Math.abs(this.dawnMistPos[k] - cameraPos.x) > 84 ||
          Math.abs(this.dawnMistPos[k + 2] - cameraPos.z) > 84 ||
          this.dawnMistPos[k + 1] > cameraPos.y + 22 ||
          this.dawnMistPos[k + 1] < cameraPos.y - 16
        ) {
          this.resetDawnMist(i, cameraPos, false);
        }
      }
      this.dawnMistPoints.geometry.attributes.position.needsUpdate = true;
    }

    // 5. Actualizar lluvia tropical densa (LineSegments) con ráfagas reforzadas en la cima del tepuy
    _tmpRainCol.copy(fogTint).lerp(_rainTintCol, 0.52).lerp(sunColor, 0.18 * (1 - nightFactor));
    this.rainMat.color.copy(_tmpRainCol);
    this.rainMat.opacity = this.rainLevel * (onSummit ? 0.68 : 0.60);
    this.rainSheets.visible = this.rainMat.opacity > 0.02;
    if (this.rainSheets.visible) {
      const fall = ((onSummit ? 38 : 34) + 15 * this.rainLevel) * dt;
      const windPush = onSummit ? 10.4 : 7.2;
      const dx = windX * windPush * dt;
      const dz = windZ * windPush * dt;
      for (let i = 0; i < this.rainCount; i++) {
        const k = i * 6;
        this.rainPos[k] += dx;
        this.rainPos[k + 1] -= fall;
        this.rainPos[k + 2] += dz;
        this.rainPos[k + 3] += dx;
        this.rainPos[k + 4] -= fall;
        this.rainPos[k + 5] += dz;
        if (
          this.rainPos[k + 1] < cameraPos.y - 10 ||
          Math.abs(this.rainPos[k] - cameraPos.x) > 26 ||
          Math.abs(this.rainPos[k + 2] - cameraPos.z) > 26
        ) {
          this.resetRainDrop(i, cameraPos, false, windX, windZ, onSummit);
        }
      }
      this.rainSheets.geometry.attributes.position.needsUpdate = true;
    }

    // 6. Actualizar rocío / gotículas de humedad suspendidas iluminadas al amanecer o bajo lluvia
    _tmpSprayCol.copy(_sprayTintCol).lerp(_dawnWarmTint, dawnCurve * 0.48);
    this.sprayMat.color.copy(_tmpSprayCol);
    this.sprayMat.opacity = this.sprayLevel * (onSummit ? 0.50 : 0.44);
    this.mistSpray.visible = this.sprayMat.opacity > 0.015;
    if (this.mistSpray.visible) {
      const sprayWind = onSummit ? 3.2 : 2.2;
      for (let i = 0; i < this.sprayCount; i++) {
        const k = i * 3;
        this.sprayPos[k] += (windX * sprayWind + Math.cos(t * 0.9 + i) * 0.45) * dt;
        this.sprayPos[k + 1] += (Math.sin(t * 1.2 + i * 0.7) * 0.35 - this.rainLevel * 1.15 + dawnCurve * 0.22) * dt;
        this.sprayPos[k + 2] += (windZ * sprayWind + Math.sin(t * 0.8 + i) * 0.45) * dt;
        if (
          Math.abs(this.sprayPos[k] - cameraPos.x) > 18 ||
          Math.abs(this.sprayPos[k + 2] - cameraPos.z) > 18 ||
          Math.abs(this.sprayPos[k + 1] - cameraPos.y) > 10
        ) {
          this.resetSpray(i, cameraPos);
        }
      }
      this.mistSpray.geometry.attributes.position.needsUpdate = true;
    }

    // 7. Calcular efectos sobre la visibilidad y el ambiente sonoro
    this.state.event = this.event;
    this.state.tropicalRainBoost = this.rainLevel;
    this.state.summitFogBoost = Math.max(this.fogLevel, this.dawnMistLevel * 0.42);
    this.state.dawnMistLevel = this.dawnMistLevel;
    this.state.windBoost = Math.max(this.rainLevel * (onSummit ? 0.72 : 0.55), this.fogLevel * (onSummit ? 0.85 : 0.4));
    this.state.visibilityReduction = THREE.MathUtils.clamp(
      this.fogLevel * 0.65 + this.rainLevel * 0.34 + this.dawnMistLevel * 0.22,
      0,
      0.86,
    );
    return this.state;
  }
}
