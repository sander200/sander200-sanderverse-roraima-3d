import * as THREE from 'three';

export type WeatherState = 'sol' | 'nublado' | 'niebla' | 'lluvia';
export type DayPhase = 'medianoche' | 'madrugada' | 'amanecer' | 'manana' | 'mediodia' | 'tarde' | 'atardecer' | 'crepusculo';

interface WeatherPreset {
  fogColor: THREE.Color;
  groundFogColor: THREE.Color;
  groundFogDensity: number;
  wallMistDensity: number;
  volumetricDensity: number;
  volumetricScatter: number;
  volumetricHeightBias: number;
  exposureScale: number;
  sunColor: THREE.Color;
  sunScale: number;
  hemiSky: THREE.Color;
  hemiGround: THREE.Color;
  hemiScale: number;
  skyTop: THREE.Color;
  skyHorizon: THREE.Color;
  weatherBlend: number;
  windStrength: number;
  rainTarget: number;
}

interface TimeKeyframe {
  hour: number; // 0..24 ciclo completo de 24 horas
  phase: DayPhase;
  sunColor: THREE.Color;
  sunIntensity: number;
  hemiSky: THREE.Color;
  hemiGround: THREE.Color;
  hemiIntensity: number;
  skyTop: THREE.Color;
  skyHorizon: THREE.Color;
  horizonGlow: THREE.Color;
  glowStrength: number;
  crimsonBand: number; // intensidad de banda rojiza típica de los tepuyes
  nightFactor: number; // 0 día, 1 noche estrellada
  fogColor: THREE.Color;
  mistTint: THREE.Color;
  cloudTint: THREE.Color;
  rainTint: THREE.Color;
  waterSky: THREE.Color;
  fogBias: number;
}

const WEATHER_PRESETS: Record<WeatherState, WeatherPreset> = {
  sol: {
    fogColor: new THREE.Color(0xc5d0d8),
    groundFogColor: new THREE.Color(0xe2eaef),
    groundFogDensity: 0.62,
    wallMistDensity: 0.78,
    volumetricDensity: 0.72,
    volumetricScatter: 0.60,
    volumetricHeightBias: 0.0,
    exposureScale: 1.04,
    sunColor: new THREE.Color(0xfff5e4),
    sunScale: 1.05,
    hemiSky: new THREE.Color(0xcbdaf0),
    hemiGround: new THREE.Color(0x4d4232),
    hemiScale: 1.02,
    skyTop: new THREE.Color(0x2878e0),
    skyHorizon: new THREE.Color(0xcce8f6),
    weatherBlend: 0.0,
    windStrength: 0.24,
    rainTarget: 0,
  },
  nublado: {
    fogColor: new THREE.Color(0xa6b2bc),
    groundFogColor: new THREE.Color(0xc5d0d8),
    groundFogDensity: 1.0,
    wallMistDensity: 1.25,
    volumetricDensity: 1.15,
    volumetricScatter: 0.42,
    volumetricHeightBias: 0.14,
    exposureScale: 0.96,
    sunColor: new THREE.Color(0xdce6f0),
    sunScale: 0.56,
    hemiSky: new THREE.Color(0xa6b7c7),
    hemiGround: new THREE.Color(0x3a372e),
    hemiScale: 0.88,
    skyTop: new THREE.Color(0x526b85),
    skyHorizon: new THREE.Color(0xb4c2cc),
    weatherBlend: 0.42,
    windStrength: 0.55,
    rainTarget: 0,
  },
  niebla: {
    fogColor: new THREE.Color(0xc9d4dc),
    groundFogColor: new THREE.Color(0xdde6ec),
    groundFogDensity: 1.85,
    wallMistDensity: 2.05,
    volumetricDensity: 2.20,
    volumetricScatter: 0.24,
    volumetricHeightBias: 0.44,
    exposureScale: 0.94,
    sunColor: new THREE.Color(0xd8e2ea),
    sunScale: 0.30,
    hemiSky: new THREE.Color(0xc4d2dc),
    hemiGround: new THREE.Color(0x4b5150),
    hemiScale: 0.98,
    skyTop: new THREE.Color(0x8396a4),
    skyHorizon: new THREE.Color(0xcdd7de),
    weatherBlend: 0.68,
    windStrength: 0.42,
    rainTarget: 0.10,
  },
  lluvia: {
    fogColor: new THREE.Color(0x8295a6),
    groundFogColor: new THREE.Color(0x9cb0c0),
    groundFogDensity: 1.32,
    wallMistDensity: 1.48,
    volumetricDensity: 1.42,
    volumetricScatter: 0.36,
    volumetricHeightBias: 0.22,
    exposureScale: 0.88,
    sunColor: new THREE.Color(0xb4c9de),
    sunScale: 0.42,
    hemiSky: new THREE.Color(0x849bb3),
    hemiGround: new THREE.Color(0x2f3635),
    hemiScale: 0.80,
    skyTop: new THREE.Color(0x3a5168),
    skyHorizon: new THREE.Color(0x889cab),
    weatherBlend: 0.58,
    windStrength: 0.95,
    rainTarget: 0.58,
  },
};

// Ciclo completo de 24 horas (00:00 -> 24:00) con amaneceres y atardeceres rojizos característicos de los tepuyes
const DAY_KEYS: TimeKeyframe[] = [
  {
    hour: 0.0,
    phase: 'medianoche',
    sunColor: new THREE.Color(0x7fa4e0), // luz lunar plateada-azulada
    sunIntensity: 0.46,
    hemiSky: new THREE.Color(0x223254),
    hemiGround: new THREE.Color(0x0c1118),
    hemiIntensity: 0.44,
    skyTop: new THREE.Color(0x050916),
    skyHorizon: new THREE.Color(0x131d36),
    horizonGlow: new THREE.Color(0x253860),
    glowStrength: 0.16,
    crimsonBand: 0.0,
    nightFactor: 1.0,
    fogColor: new THREE.Color(0x152038),
    mistTint: new THREE.Color(0x2e3f60),
    cloudTint: new THREE.Color(0x3a4a6b),
    rainTint: new THREE.Color(0x364a6c),
    waterSky: new THREE.Color(0x1a2b4d),
    fogBias: 1.20,
  },
  {
    hour: 4.75,
    phase: 'madrugada',
    sunColor: new THREE.Color(0xc95f5a),
    sunIntensity: 0.58,
    hemiSky: new THREE.Color(0x3c3456),
    hemiGround: new THREE.Color(0x1d141b),
    hemiIntensity: 0.56,
    skyTop: new THREE.Color(0x0f1736),
    skyHorizon: new THREE.Color(0x6e3144),
    horizonGlow: new THREE.Color(0xc4453c),
    glowStrength: 0.52,
    crimsonBand: 0.58,
    nightFactor: 0.65,
    fogColor: new THREE.Color(0x4b3347),
    mistTint: new THREE.Color(0x8c5660),
    cloudTint: new THREE.Color(0x9b5d66),
    rainTint: new THREE.Color(0x6c5468),
    waterSky: new THREE.Color(0x5d3d57),
    fogBias: 1.32,
  },
  {
    hour: 6.1,
    phase: 'amanecer',
    sunColor: new THREE.Color(0xff5a36), // amanecer rojizo intenso sobre la pared del tepuy
    sunIntensity: 1.85,
    hemiSky: new THREE.Color(0xc47d8e),
    hemiGround: new THREE.Color(0x4c241d),
    hemiIntensity: 0.98,
    skyTop: new THREE.Color(0x263570),
    skyHorizon: new THREE.Color(0xf26946),
    horizonGlow: new THREE.Color(0xff4726),
    glowStrength: 0.92,
    crimsonBand: 0.94,
    nightFactor: 0.08,
    fogColor: new THREE.Color(0xd97d6c),
    mistTint: new THREE.Color(0xf59d82),
    cloudTint: new THREE.Color(0xff9270),
    rainTint: new THREE.Color(0xdc9a92),
    waterSky: new THREE.Color(0xe37864),
    fogBias: 1.24,
  },
  {
    hour: 8.5,
    phase: 'manana',
    sunColor: new THREE.Color(0xfff0d4),
    sunIntensity: 2.55,
    hemiSky: new THREE.Color(0xc4d8eb),
    hemiGround: new THREE.Color(0x4c4232),
    hemiIntensity: 1.24,
    skyTop: new THREE.Color(0x2d7be0),
    skyHorizon: new THREE.Color(0xcde8f5),
    horizonGlow: new THREE.Color(0xffe0b8),
    glowStrength: 0.34,
    crimsonBand: 0.04,
    nightFactor: 0.0,
    fogColor: new THREE.Color(0xc3ced4),
    mistTint: new THREE.Color(0xf4efe8),
    cloudTint: new THREE.Color(0xffffff),
    rainTint: new THREE.Color(0xc5daf0),
    waterSky: new THREE.Color(0x9bd7f2),
    fogBias: 0.94,
  },
  {
    hour: 12.5,
    phase: 'mediodia',
    sunColor: new THREE.Color(0xfff9ec),
    sunIntensity: 2.88,
    hemiSky: new THREE.Color(0xcbe0f2),
    hemiGround: new THREE.Color(0x4e4634),
    hemiIntensity: 1.32,
    skyTop: new THREE.Color(0x1f6cd6),
    skyHorizon: new THREE.Color(0xc4e2f2),
    horizonGlow: new THREE.Color(0xfcecd4),
    glowStrength: 0.22,
    crimsonBand: 0.0,
    nightFactor: 0.0,
    fogColor: new THREE.Color(0xc2ced6),
    mistTint: new THREE.Color(0xf7f5f0),
    cloudTint: new THREE.Color(0xffffff),
    rainTint: new THREE.Color(0xc2d8ee),
    waterSky: new THREE.Color(0x8ed4eb),
    fogBias: 0.85,
  },
  {
    hour: 16.75,
    phase: 'tarde',
    sunColor: new THREE.Color(0xffd699),
    sunIntensity: 2.55,
    hemiSky: new THREE.Color(0xb8ccef),
    hemiGround: new THREE.Color(0x3a422b),
    hemiIntensity: 1.18,
    skyTop: new THREE.Color(0x285db0),
    skyHorizon: new THREE.Color(0xf0d6ba),
    horizonGlow: new THREE.Color(0xffb470),
    glowStrength: 0.58,
    crimsonBand: 0.16,
    nightFactor: 0.0,
    fogColor: new THREE.Color(0xc9cedc),
    mistTint: new THREE.Color(0xf4e3d4),
    cloudTint: new THREE.Color(0xffe9d4),
    rainTint: new THREE.Color(0xdcc8b8),
    waterSky: new THREE.Color(0x8ec8c6),
    fogBias: 0.90,
  },
  {
    hour: 18.2,
    phase: 'atardecer',
    sunColor: new THREE.Color(0xff4729), // atardecer carmesí/rojizo incendiando los tepuyes
    sunIntensity: 1.88,
    hemiSky: new THREE.Color(0xc86a72),
    hemiGround: new THREE.Color(0x3f1b1d),
    hemiIntensity: 0.96,
    skyTop: new THREE.Color(0x2e1f5e),
    skyHorizon: new THREE.Color(0xec5b3d),
    horizonGlow: new THREE.Color(0xff381f),
    glowStrength: 0.98,
    crimsonBand: 1.0,
    nightFactor: 0.12,
    fogColor: new THREE.Color(0xc26e6b),
    mistTint: new THREE.Color(0xeb8470),
    cloudTint: new THREE.Color(0xff7f63),
    rainTint: new THREE.Color(0xd6857f),
    waterSky: new THREE.Color(0xdc685e),
    fogBias: 1.28,
  },
  {
    hour: 19.6,
    phase: 'crepusculo',
    sunColor: new THREE.Color(0x8c70b8),
    sunIntensity: 0.72,
    hemiSky: new THREE.Color(0x4b4c82),
    hemiGround: new THREE.Color(0x1b1629),
    hemiIntensity: 0.66,
    skyTop: new THREE.Color(0x0d1230),
    skyHorizon: new THREE.Color(0x633b64),
    horizonGlow: new THREE.Color(0xb84c56),
    glowStrength: 0.46,
    crimsonBand: 0.36,
    nightFactor: 0.76,
    fogColor: new THREE.Color(0x3f3759),
    mistTint: new THREE.Color(0x6c597d),
    cloudTint: new THREE.Color(0x7d6180),
    rainTint: new THREE.Color(0x5b5d82),
    waterSky: new THREE.Color(0x474570),
    fogBias: 1.32,
  },
];

// Colores scratch reutilizables (cero GC en el bucle de render)
const _fogTarget = new THREE.Color();
const _groundFogTarget = new THREE.Color();
const _sunTarget = new THREE.Color();
const _hemiSkyTarget = new THREE.Color();
const _hemiGroundTarget = new THREE.Color();
const _skyTopTarget = new THREE.Color();
const _skyHorTarget = new THREE.Color();
const _horGlowTarget = new THREE.Color();
const _mistTarget = new THREE.Color();
const _cloudTarget = new THREE.Color();
const _rainTarget = new THREE.Color();
const _waterSkyTarget = new THREE.Color();
const _vaporTarget = new THREE.Color();
const _sunDirTarget = new THREE.Vector3();
const _moonDirTarget = new THREE.Vector3();
const _activeLightDir = new THREE.Vector3();

const PHASE_PRESETS: { phase: DayPhase; hour: number; icon: string; label: string }[] = [
  { phase: 'amanecer', hour: 6.1, icon: '🌅', label: 'Amanecer rojizo' },
  { phase: 'manana', hour: 8.5, icon: '🌤️', label: 'Mañana' },
  { phase: 'mediodia', hour: 12.5, icon: '☀️', label: 'Mediodía' },
  { phase: 'tarde', hour: 16.75, icon: '🌇', label: 'Tarde dorada' },
  { phase: 'atardecer', hour: 18.2, icon: '🌆', label: 'Atardecer rojizo' },
  { phase: 'crepusculo', hour: 19.6, icon: '🌌', label: 'Crepúsculo' },
  { phase: 'medianoche', hour: 0.0, icon: '🌙', label: 'Noche estrellada' },
  { phase: 'madrugada', hour: 4.75, icon: '🌠', label: 'Madrugada' },
];

export interface WeatherTargets {
  fog: THREE.Fog | THREE.FogExp2;
  sun: THREE.DirectionalLight;
  sunDir: THREE.Vector3;
  hemi: THREE.HemisphereLight;
  skyUniforms: {
    uSun: { value: THREE.Vector3 };
    uMoon?: { value: THREE.Vector3 };
    uTop: { value: THREE.Color };
    uHorizon: { value: THREE.Color };
    uHorizonGlow: { value: THREE.Color };
    uSunColor: { value: THREE.Color };
    uGlowStrength: { value: number };
    uNight?: { value: number };
    uCrimsonBand?: { value: number };
    uRain: { value: number };
  };
  waterUniforms?: {
    uSunDir: { value: THREE.Vector3 };
    uSky: { value: THREE.Color };
    uSunColor?: { value: THREE.Color };
    uNight?: { value: number };
  };
  groundFog: { setAtmosphere: (color: THREE.Color, densityScale: number) => void };
  wallMist?: { setAtmosphere: (color: THREE.Color, densityScale: number) => void };
  volumetricFog?: {
    setAtmosphere: (
      fogColor: THREE.Color,
      sunColor: THREE.Color,
      densityScale: number,
      summitBoost: number,
      scatterG?: number,
      heightBias?: number,
      ambientLift?: number,
    ) => void;
  };
  rain: { intensity: number; setTint: (color: THREE.Color) => void };
  vaporTint?: (color: THREE.Color) => void;
  renderer?: THREE.WebGLRenderer;
  baseExposure?: number;
  farBase: number;
}

export interface WeatherContext {
  dt: number;
  elapsed: number;
  playerY: number;
  carryingCrystal: boolean;
  hasPermission: boolean;
  isPlaying: boolean;
  onWeatherChange: (wx: WeatherState, onSummit: boolean, stormActive: boolean) => void;
  onLightning: (intense: boolean) => void;
}

/**
 * Sistema de clima dinámico y ciclo completo de 24 horas para los tepuyes:
 * controla la rotación orbital dinámica de la luz direccional (sol diurno / luna nocturna),
 * amaneceres y atardeceres rojizos, cielo procedural con estrellas, neblina volumétrica y lluvia.
 */
export class DynamicWeather {
  state: WeatherState = 'sol';
  /** 0..1 representa las 24 horas completas (0.0 = 00:00, 0.25 = 06:00, 0.50 = 12:00, 0.698 = 16:45 tarde dorada, 0.758 = 18:12 atardecer rojizo) */
  timeOfDay = 16.75 / 24;
  /** Duración real de un ciclo completo de 24 horas en segundos (6 minutos por día completo) */
  cycleDuration = 360;
  cyclePaused = false;
  phase: DayPhase = 'tarde';
  nightFactor = 0;
  crimsonBand = 0.16;
  dawnMistFactor = 0;

  private timer = 36;
  private queued: WeatherState | null = null;
  private curGroundFogColor = new THREE.Color(0xdfe6ea);
  private curGroundFogDensity = 0.68;
  private curWallMistColor = new THREE.Color(0xf4efe8);
  private curWallMistDensity = 0.85;
  private curVolDensity = 0.75;
  private curVolScatter = 0.56;
  private curVolHeightBias = 0.0;
  private curExposureScale = 1.02;
  cloudTint = new THREE.Color(0xffffff);
  windX = 0.15;
  windZ = 0.1;
  rainIntensity = 0;
  fogDensityNorm = 0.25;

  get raining(): boolean {
    return this.state === 'lluvia';
  }

  getHour(): number {
    return (((this.timeOfDay % 1) + 1) % 1) * 24;
  }

  setHour(hour: number) {
    this.setTimeOfDay(hour / 24);
  }

  getClockString(): string {
    const totalMin = Math.floor(this.getHour() * 60) % (24 * 60);
    const hh = Math.floor(totalMin / 60);
    const mm = totalMin % 60;
    return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
  }

  forceNext(next: WeatherState, delaySeconds: number) {
    this.queued = next;
    this.timer = Math.min(this.timer, delaySeconds);
  }

  setImmediate(next: WeatherState) {
    this.state = next;
    this.timer = 45;
  }

  setTimeOfDay(t: number) {
    this.timeOfDay = ((t % 1) + 1) % 1;
    this.phase = this.computePhase(this.getHour());
  }

  /** Avanza a la siguiente franja del ciclo de 24 horas */
  advancePhase(): { phase: DayPhase; hour: number; icon: string; label: string } {
    const idx = PHASE_PRESETS.findIndex(p => p.phase === this.phase);
    const next = PHASE_PRESETS[(idx + 1) % PHASE_PRESETS.length];
    this.setHour(next.hour);
    if (next.phase === 'amanecer' && this.state === 'lluvia') this.forceNext('niebla', 1.5);
    else if (next.phase === 'atardecer' && Math.random() < 0.35) this.forceNext('sol', 1.5);
    return next;
  }

  private computePhase(h: number): DayPhase {
    if (h < 4.0 || h >= 21.0) return 'medianoche';
    if (h < 5.4) return 'madrugada';
    if (h < 7.2) return 'amanecer';
    if (h < 10.8) return 'manana';
    if (h < 15.0) return 'mediodia';
    if (h < 17.5) return 'tarde';
    if (h < 19.0) return 'atardecer';
    return 'crepusculo';
  }

  getTimeBadge(): string {
    const p = PHASE_PRESETS.find(x => x.phase === this.phase) ?? PHASE_PRESETS[3];
    return `${p.icon} ${this.getClockString()} · ${p.label}`;
  }

  getBadge(rainProtection: number): string {
    switch (this.state) {
      case 'lluvia':
        return rainProtection > 0.5 ? '🌦️ Chuva leve (protegido)' : '🌦️ Chuva leve de montanha';
      case 'niebla':
        return '🌫️ Neblina densa';
      case 'nublado':
        return '☁️ Nublado';
      default:
        return this.nightFactor > 0.55 ? '✨ Noche despejada' : '☀️ Céu limpo';
    }
  }

  private sampleDayCycle(hour: number) {
    const n = DAY_KEYS.length;
    let i0 = n - 1;
    for (let i = 0; i < n; i++) {
      if (hour >= DAY_KEYS[i].hour) i0 = i;
    }
    const i1 = (i0 + 1) % n;
    const k0 = DAY_KEYS[i0];
    const k1 = DAY_KEYS[i1];
    const span = i1 === 0 ? 24 - k0.hour + k1.hour : k1.hour - k0.hour;
    const rawU = span > 1e-5 ? (((hour - k0.hour + 24) % 24) / span) : 0;
    const u = rawU * rawU * (3 - 2 * rawU);
    return { k0, k1, u };
  }

  update(targets: WeatherTargets, ctx: WeatherContext) {
    const onSummit = ctx.playerY > 150;

    // 1. Avanzar el ciclo completo de 24 horas
    if (!this.cyclePaused) {
      this.timeOfDay = (this.timeOfDay + ctx.dt / this.cycleDuration) % 1;
    }
    const hour = this.getHour();
    this.phase = this.computePhase(hour);

    // 2. Transición climática dinámica (Céu limpo, Chuva leve de montanha, Neblina densa)
    this.timer -= ctx.dt;
    if (this.timer <= 0) {
      const prev = this.state;
      if (this.queued) {
        this.state = this.queued;
        this.queued = null;
      } else {
        const isDawnOrDusk = this.phase === 'amanecer' || this.phase === 'crepusculo' || this.phase === 'madrugada';
        const isLateAfternoon = this.phase === 'tarde' || this.phase === 'atardecer';
        const stormWeight = ctx.carryingCrystal ? 3.2 : isLateAfternoon ? 1.85 : 1.15;
        const fogWeight = (onSummit ? (ctx.hasPermission ? 1.8 : 3.0) : 1.05) + (isDawnOrDusk ? 1.4 : 0);
        const rainWeight = (onSummit ? stormWeight : isLateAfternoon ? 1.75 : 1.15) * (isDawnOrDusk ? 0.7 : 1.0);
        const clearWeight = (onSummit ? 1.45 : 2.15) * (isDawnOrDusk ? 0.9 : 1.0);
        const allOpts: [WeatherState, number][] = [
          ['sol', clearWeight],
          ['lluvia', rainWeight],
          ['niebla', fogWeight],
        ];
        const candidates = allOpts.filter(([st]) => st !== prev);
        let roll = candidates.reduce((acc, o) => acc + o[1], 0) * Math.random();
        this.state = candidates.find(o => (roll -= o[1]) < 0)?.[0] ?? 'sol';
      }
      this.timer = onSummit ? 22 + Math.random() * 20 : 34 + Math.random() * 32;
      if (ctx.isPlaying && this.state !== prev) {
        ctx.onWeatherChange(this.state, onSummit, ctx.carryingCrystal);
      }
    }

    // 3. Muestrear paleta de 24 horas y calcular órbita solar/lunar real (360°)
    const { k0, k1, u } = this.sampleDayCycle(hour);
    const p = WEATHER_PRESETS[this.state];
    const k = Math.min(1, ctx.dt * 1.45);

    const nightTarget = THREE.MathUtils.lerp(k0.nightFactor, k1.nightFactor, u);
    const crimsonTarget = THREE.MathUtils.lerp(k0.crimsonBand, k1.crimsonBand, u);
    this.nightFactor += (nightTarget - this.nightFactor) * k;
    this.crimsonBand += (crimsonTarget - this.crimsonBand) * k;

    // Curva de neblina matinal difusa al amanecer (04:40 - 09:00, persiste algo más en la cumbre del tepuy)
    const dawnRise = THREE.MathUtils.clamp((hour - 4.45) / 1.35, 0, 1);
    const dawnRiseS = dawnRise * dawnRise * (3 - 2 * dawnRise);
    const dawnBurnEnd = onSummit ? 9.4 : 8.8;
    const dawnBurnStart = onSummit ? 7.2 : 6.8;
    const dawnBurn = 1 - THREE.MathUtils.clamp((hour - dawnBurnStart) / (dawnBurnEnd - dawnBurnStart), 0, 1);
    const dawnBurnS = dawnBurn * dawnBurn * (3 - 2 * dawnBurn);
    const dawnMistTarget = dawnRiseS * dawnBurnS;
    this.dawnMistFactor += (dawnMistTarget - this.dawnMistFactor) * k;

    // Ángulo solar real de 24h: 06:00 sale al Este (0 rad), 12:00 cenit (PI/2), 18:00 se pone al Oeste (PI), 00:00 nadir (-PI/2)
    const sunAngle = ((hour - 6.0) / 24.0) * Math.PI * 2.0;
    const tilt = 0.34; // inclinación tropical (~5° N de la Gran Sabana + sesgo cinematográfico sobre el tepuy)
    _sunDirTarget
      .set(Math.cos(sunAngle), Math.sin(sunAngle) * Math.cos(tilt), Math.sin(sunAngle) * Math.sin(tilt) + 0.28)
      .normalize();
    _moonDirTarget.copy(_sunDirTarget).negate().normalize();

    // La luz direccional sigue al sol de día y transita suavemente a la luna por la noche (nunca dispara desde abajo del terreno)
    if (_sunDirTarget.y >= -0.02) {
      _activeLightDir.copy(_sunDirTarget);
      _activeLightDir.y = Math.max(0.08, _activeLightDir.y);
    } else {
      _activeLightDir.copy(_moonDirTarget);
      _activeLightDir.y = Math.max(0.14, _activeLightDir.y);
    }
    _activeLightDir.normalize();

    targets.sunDir.lerp(_activeLightDir, Math.min(1, ctx.dt * 3.0)).normalize();
    targets.skyUniforms.uSun.value.lerp(_sunDirTarget, Math.min(1, ctx.dt * 3.0)).normalize();
    if (targets.skyUniforms.uMoon) {
      targets.skyUniforms.uMoon.value.lerp(_moonDirTarget, Math.min(1, ctx.dt * 3.0)).normalize();
    }
    if (targets.skyUniforms.uNight) targets.skyUniforms.uNight.value = this.nightFactor;
    if (targets.skyUniforms.uCrimsonBand) targets.skyUniforms.uCrimsonBand.value = this.crimsonBand;
    if (targets.waterUniforms) targets.waterUniforms.uSunDir.value.copy(targets.sunDir);

    // Luz solar/lunar y ambiental hemisférica según hora del día + clima
    const dayWeatherInfluence = p.weatherBlend * (1 - this.nightFactor * 0.65);
    _sunTarget.copy(k0.sunColor).lerp(k1.sunColor, u).lerp(p.sunColor, dayWeatherInfluence * 0.62);
    const sunIntTarget = THREE.MathUtils.lerp(k0.sunIntensity, k1.sunIntensity, u) * THREE.MathUtils.lerp(p.sunScale, 0.72, this.nightFactor);

    _hemiSkyTarget.copy(k0.hemiSky).lerp(k1.hemiSky, u).lerp(p.hemiSky, dayWeatherInfluence * 0.55);
    _hemiGroundTarget.copy(k0.hemiGround).lerp(k1.hemiGround, u).lerp(p.hemiGround, dayWeatherInfluence * 0.50);
    const hemiIntTarget = THREE.MathUtils.lerp(k0.hemiIntensity, k1.hemiIntensity, u) * THREE.MathUtils.lerp(p.hemiScale, 0.85, this.nightFactor);

    targets.sun.color.lerp(_sunTarget, k);
    targets.sun.intensity += (sunIntTarget - targets.sun.intensity) * k;
    targets.hemi.color.lerp(_hemiSkyTarget, k);
    targets.hemi.groundColor.lerp(_hemiGroundTarget, k);
    targets.hemi.intensity += (hemiIntTarget - targets.hemi.intensity) * k;

    // Cielo procedural sincronizado
    _skyTopTarget.copy(k0.skyTop).lerp(k1.skyTop, u).lerp(p.skyTop, dayWeatherInfluence * 0.70);
    _skyHorTarget.copy(k0.skyHorizon).lerp(k1.skyHorizon, u).lerp(p.skyHorizon, dayWeatherInfluence * 0.58);
    _horGlowTarget.copy(k0.horizonGlow).lerp(k1.horizonGlow, u).lerp(p.fogColor, dayWeatherInfluence * 0.42);
    const glowTarget = THREE.MathUtils.lerp(k0.glowStrength, k1.glowStrength, u) * (1 - p.weatherBlend * 0.52);

    targets.skyUniforms.uTop.value.lerp(_skyTopTarget, k);
    targets.skyUniforms.uHorizon.value.lerp(_skyHorTarget, k);
    targets.skyUniforms.uHorizonGlow.value.lerp(_horGlowTarget, k);
    targets.skyUniforms.uSunColor.value.lerp(_sunTarget, k);
    targets.skyUniforms.uGlowStrength.value += (glowTarget - targets.skyUniforms.uGlowStrength.value) * k;

    // Reflejo del cielo sobre los ríos y la laguna
    if (targets.waterUniforms) {
      _waterSkyTarget.copy(k0.waterSky).lerp(k1.waterSky, u).lerp(p.skyHorizon, dayWeatherInfluence * 0.60);
      targets.waterUniforms.uSky.value.lerp(_waterSkyTarget, k);
      if (targets.waterUniforms.uSunColor) {
        targets.waterUniforms.uSunColor.value.copy(targets.sun.color);
      }
      if (targets.waterUniforms.uNight) {
        targets.waterUniforms.uNight.value = this.nightFactor;
      }
    }

    // Neblina atmosférica exponencial por altura (Exponential Height Fog + Ground Fog + Volumetric Fog Shader)
    const fogBias = THREE.MathUtils.lerp(k0.fogBias, k1.fogBias, u);
    const stormHeavy = this.state === 'lluvia' && ctx.carryingCrystal;
    let fogNear = 165 / fogBias;
    let fogFar = (targets.farBase * 1.15) / Math.max(0.85, fogBias * 0.92);
    if (this.state === 'nublado') {
      fogNear = 95 / fogBias;
      fogFar = Math.min(targets.farBase * 1.05, 620 / fogBias);
    } else if (this.state === 'niebla') {
      fogNear = onSummit ? 10 : 26;
      fogFar = onSummit ? (ctx.carryingCrystal ? 82 : 52) : 175;
    } else if (this.state === 'lluvia') {
      fogNear = onSummit ? 26 : 52;
      fogFar = onSummit ? 220 : 365;
    }

    _fogTarget.copy(k0.fogColor).lerp(k1.fogColor, u).lerp(p.fogColor, dayWeatherInfluence * 0.72);
    if (targets.fog instanceof THREE.FogExp2) {
      // Conversión física de visibilidad a densidad exponencial calibrada por altitud (valle húmedo vs meseta)
      const heightFactor = onSummit ? 1.18 : 1.0 + Math.max(0, 1 - ctx.playerY / 45) * 0.16;
      const targetDensity = THREE.MathUtils.clamp((2.25 / Math.max(fogFar, 60)) * heightFactor, 0.0012, 0.022);
      targets.fog.density += (targetDensity - targets.fog.density) * k;
    } else {
      targets.fog.near += (fogNear - targets.fog.near) * k;
      targets.fog.far += (fogFar - targets.fog.far) * k;
    }
    targets.fog.color.lerp(_fogTarget, k);

    const expK = Math.min(1, ctx.dt * 0.95);
    const nightExpBoost = 1 + this.nightFactor * 0.14;
    this.curExposureScale += (p.exposureScale * nightExpBoost - this.curExposureScale) * expK;
    if (targets.renderer) {
      const baseExp = targets.baseExposure ?? 1.0;
      targets.renderer.toneMappingExposure = baseExp * this.curExposureScale;
    }

    _groundFogTarget.copy(k0.mistTint).lerp(k1.mistTint, u).lerp(p.groundFogColor, dayWeatherInfluence * 0.65);
    if (this.dawnMistFactor > 0.01) {
      _groundFogTarget.lerp(_horGlowTarget, this.dawnMistFactor * 0.34);
    }
    const groundFogDensityTarget = p.groundFogDensity * fogBias + this.dawnMistFactor * 0.42;
    this.curGroundFogColor.lerp(_groundFogTarget, k);
    this.curGroundFogDensity += (groundFogDensityTarget - this.curGroundFogDensity) * k;
    targets.groundFog.setAtmosphere(this.curGroundFogColor, this.curGroundFogDensity);

    _mistTarget.copy(k0.mistTint).lerp(k1.mistTint, u).lerp(p.fogColor, dayWeatherInfluence * 0.52);
    if (this.dawnMistFactor > 0.01) {
      _mistTarget.lerp(_horGlowTarget, this.dawnMistFactor * 0.30);
    }
    const wallMistDensityTarget = p.wallMistDensity * fogBias + this.dawnMistFactor * 0.36;
    this.curWallMistColor.lerp(_mistTarget, k);
    this.curWallMistDensity += (wallMistDensityTarget - this.curWallMistDensity) * k;
    targets.wallMist?.setAtmosphere(this.curWallMistColor, this.curWallMistDensity);

    const volDensTarget = p.volumetricDensity * fogBias * (stormHeavy ? 1.25 : 1.0) * (1 + this.dawnMistFactor * 0.28);
    const volScatterTarget = p.volumetricScatter + this.dawnMistFactor * 0.34;
    this.curVolDensity += (volDensTarget - this.curVolDensity) * expK;
    this.curVolScatter += (volScatterTarget - this.curVolScatter) * expK;
    this.curVolHeightBias += (p.volumetricHeightBias - this.curVolHeightBias) * expK;
    this.fogDensityNorm = THREE.MathUtils.clamp((this.curVolDensity - 0.65) / 1.6, 0, 1);

    if (targets.volumetricFog) {
      const summitBoost = onSummit
        ? (this.state === 'niebla' ? 2.15 : this.state === 'lluvia' ? 1.55 : 1.25)
        : (this.state === 'niebla' ? 1.65 : this.state === 'lluvia' ? 1.28 : 1.0);
      const ambientLift = THREE.MathUtils.clamp(targets.hemi.intensity / 1.15, 0.45, 1.18);
      targets.volumetricFog.setAtmosphere(
        this.curWallMistColor,
        targets.sun.color,
        this.curVolDensity,
        summitBoost,
        this.curVolScatter,
        this.curVolHeightBias,
        ambientLift,
      );
    }

    _cloudTarget.copy(k0.cloudTint).lerp(k1.cloudTint, u).lerp(p.fogColor, dayWeatherInfluence * 0.55);
    this.cloudTint.lerp(_cloudTarget, k);

    if (targets.vaporTint) {
      _vaporTarget.copy(this.curGroundFogColor).lerp(_horGlowTarget, 0.18);
      targets.vaporTint(_vaporTarget);
    }

    const rainTarget = stormHeavy ? 1.0 : p.rainTarget;
    const rainRate = Math.min(1, ctx.dt * 0.55);
    targets.rain.intensity += (rainTarget - targets.rain.intensity) * rainRate;
    this.rainIntensity = targets.rain.intensity;
    targets.skyUniforms.uRain.value = targets.rain.intensity;
    _rainTarget.copy(k0.rainTint).lerp(k1.rainTint, u).lerp(p.fogColor, dayWeatherInfluence * 0.4);
    targets.rain.setTint(_rainTarget);

    const gust = 0.75 + 0.35 * Math.sin(ctx.elapsed * 0.65) + 0.2 * Math.cos(ctx.elapsed * 1.4);
    const wind = p.windStrength * (onSummit ? 1.45 : 1.0) * gust;
    this.windX = wind * 0.9;
    this.windZ = wind * 0.55;

    if (this.state === 'lluvia') {
      const boltChance = onSummit ? (ctx.carryingCrystal ? 0.35 : 0.08) : 0.018;
      if (Math.random() < ctx.dt * boltChance) {
        ctx.onLightning(onSummit && ctx.carryingCrystal);
      }
    }
  }
}
