import * as THREE from 'three';

export type WeatherState = 'sol' | 'nublado' | 'niebla' | 'lluvia';
export type DayPhase = 'amanecer' | 'manana' | 'mediodia' | 'tarde' | 'atardecer' | 'crepusculo';

interface WeatherPreset {
  fogColor: THREE.Color;
  groundFogColor: THREE.Color;
  groundFogDensity: number;
  wallMistDensity: number;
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
  t: number; // 0..1 ciclo continuo amanecer -> atardecer -> alba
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
  fogColor: THREE.Color;
  mistTint: THREE.Color;
  cloudTint: THREE.Color;
  rainTint: THREE.Color;
  waterSky: THREE.Color;
  fogBias: number; // bruma extra al amanecer y atardecer
  sunAzimuth: number; // radianes (este -> norte/sur -> oeste)
  sunElevation: number; // radianes sobre el horizonte
}

const WEATHER_PRESETS: Record<WeatherState, WeatherPreset> = {
  sol: {
    fogColor: new THREE.Color(0xc3ccd2),
    groundFogColor: new THREE.Color(0xdfe6ea),
    groundFogDensity: 0.72,
    wallMistDensity: 0.9,
    sunColor: new THREE.Color(0xfff4e2),
    sunScale: 1.0,
    hemiSky: new THREE.Color(0xc9d6e2),
    hemiGround: new THREE.Color(0x4a4030),
    hemiScale: 1.0,
    skyTop: new THREE.Color(0x2f7fe0),
    skyHorizon: new THREE.Color(0xcfe9f5),
    weatherBlend: 0.0,
    windStrength: 0.2,
    rainTarget: 0,
  },
  nublado: {
    fogColor: new THREE.Color(0xa6b2bc),
    groundFogColor: new THREE.Color(0xc5d0d8),
    groundFogDensity: 1.0,
    wallMistDensity: 1.25,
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
    fogColor: new THREE.Color(0xc6d0d6),
    groundFogColor: new THREE.Color(0xdce4e8),
    groundFogDensity: 1.55,
    wallMistDensity: 1.75,
    sunColor: new THREE.Color(0xd4dde5),
    sunScale: 0.36,
    hemiSky: new THREE.Color(0xbecbd6),
    hemiGround: new THREE.Color(0x464a48),
    hemiScale: 0.94,
    skyTop: new THREE.Color(0x7c8f9e),
    skyHorizon: new THREE.Color(0xc8d2d8),
    weatherBlend: 0.55,
    windStrength: 0.4,
    rainTarget: 0.14,
  },
  lluvia: {
    fogColor: new THREE.Color(0x748594),
    groundFogColor: new THREE.Color(0x8e9fae),
    groundFogDensity: 1.38,
    wallMistDensity: 1.6,
    sunColor: new THREE.Color(0xa4bad0),
    sunScale: 0.28,
    hemiSky: new THREE.Color(0x778da4),
    hemiGround: new THREE.Color(0x282d2b),
    hemiScale: 0.72,
    skyTop: new THREE.Color(0x2e4154),
    skyHorizon: new THREE.Color(0x7a8d9c),
    weatherBlend: 0.65,
    windStrength: 1.25,
    rainTarget: 1.0,
  },
};

// Ciclo atmosférico continuo (amanecer -> mañana -> mediodía -> tarde dorada -> atardecer -> crepúsculo -> alba)
const DAY_KEYS: TimeKeyframe[] = [
  {
    t: 0.0,
    phase: 'amanecer',
    sunColor: new THREE.Color(0xff9e70),
    sunIntensity: 1.65,
    hemiSky: new THREE.Color(0x9fb0d6),
    hemiGround: new THREE.Color(0x4f3932),
    hemiIntensity: 1.05,
    skyTop: new THREE.Color(0x31508a),
    skyHorizon: new THREE.Color(0xf2bfa4),
    horizonGlow: new THREE.Color(0xffa97a),
    glowStrength: 0.68,
    fogColor: new THREE.Color(0xd9b8ae),
    mistTint: new THREE.Color(0xf2d2c4),
    cloudTint: new THREE.Color(0xffd7c2),
    rainTint: new THREE.Color(0xdcc6c8),
    waterSky: new THREE.Color(0xd6a8b8),
    fogBias: 1.25,
    sunAzimuth: 1.25,
    sunElevation: 0.22,
  },
  {
    t: 0.22,
    phase: 'manana',
    sunColor: new THREE.Color(0xfff0d6),
    sunIntensity: 2.55,
    hemiSky: new THREE.Color(0xc4d8eb),
    hemiGround: new THREE.Color(0x4c4232),
    hemiIntensity: 1.25,
    skyTop: new THREE.Color(0x327ee0),
    skyHorizon: new THREE.Color(0xcde8f5),
    horizonGlow: new THREE.Color(0xffe2be),
    glowStrength: 0.36,
    fogColor: new THREE.Color(0xc3ced4),
    mistTint: new THREE.Color(0xf4efe8),
    cloudTint: new THREE.Color(0xffffff),
    rainTint: new THREE.Color(0xc5daf0),
    waterSky: new THREE.Color(0xa6dcff),
    fogBias: 0.95,
    sunAzimuth: 0.88,
    sunElevation: 0.68,
  },
  {
    t: 0.48,
    phase: 'mediodia',
    sunColor: new THREE.Color(0xfff9ec),
    sunIntensity: 2.85,
    hemiSky: new THREE.Color(0xcbe0f2),
    hemiGround: new THREE.Color(0x4e4634),
    hemiIntensity: 1.32,
    skyTop: new THREE.Color(0x2370d6),
    skyHorizon: new THREE.Color(0xc8e4f2),
    horizonGlow: new THREE.Color(0xfcecd4),
    glowStrength: 0.22,
    fogColor: new THREE.Color(0xc2ced6),
    mistTint: new THREE.Color(0xf7f5f0),
    cloudTint: new THREE.Color(0xffffff),
    rainTint: new THREE.Color(0xc2d8ee),
    waterSky: new THREE.Color(0x9bd7ff),
    fogBias: 0.85,
    sunAzimuth: 0.15,
    sunElevation: 1.08,
  },
  {
    t: 0.72,
    phase: 'tarde',
    sunColor: new THREE.Color(0xffe1ad),
    sunIntensity: 2.15,
    hemiSky: new THREE.Color(0xdce6f2),
    hemiGround: new THREE.Color(0x524835),
    hemiIntensity: 1.28,
    skyTop: new THREE.Color(0x3668b8),
    skyHorizon: new THREE.Color(0xf2d1ad),
    horizonGlow: new THREE.Color(0xffc482),
    glowStrength: 0.48,
    fogColor: new THREE.Color(0xded2c4),
    mistTint: new THREE.Color(0xf5dec6),
    cloudTint: new THREE.Color(0xffe6cc),
    rainTint: new THREE.Color(0xe0ccb6),
    waterSky: new THREE.Color(0xe8c8a6),
    fogBias: 0.92,
    sunAzimuth: -0.78,
    sunElevation: 0.56,
  },
  {
    t: 0.87,
    phase: 'atardecer',
    sunColor: new THREE.Color(0xff7245),
    sunIntensity: 1.75,
    hemiSky: new THREE.Color(0xc9827e),
    hemiGround: new THREE.Color(0x3d2424),
    hemiIntensity: 0.98,
    skyTop: new THREE.Color(0x3a2c6b),
    skyHorizon: new THREE.Color(0xee8960),
    horizonGlow: new THREE.Color(0xff6f47),
    glowStrength: 0.82,
    fogColor: new THREE.Color(0xc48b84),
    mistTint: new THREE.Color(0xe8a48e),
    cloudTint: new THREE.Color(0xffa782),
    rainTint: new THREE.Color(0xdba294),
    waterSky: new THREE.Color(0xdf8c78),
    fogBias: 1.28,
    sunAzimuth: -1.35,
    sunElevation: 0.18,
  },
  {
    t: 0.96,
    phase: 'crepusculo',
    sunColor: new THREE.Color(0xb87ba8),
    sunIntensity: 0.92,
    hemiSky: new THREE.Color(0x6d7aa8),
    hemiGround: new THREE.Color(0x2a2433),
    hemiIntensity: 0.88,
    skyTop: new THREE.Color(0x1f2854),
    skyHorizon: new THREE.Color(0x9a7594),
    horizonGlow: new THREE.Color(0xd68480),
    glowStrength: 0.58,
    fogColor: new THREE.Color(0x8a829e),
    mistTint: new THREE.Color(0xb0a5c2),
    cloudTint: new THREE.Color(0xc4a4ba),
    rainTint: new THREE.Color(0x9ca6c4),
    waterSky: new THREE.Color(0x7c86b5),
    fogBias: 1.35,
    sunAzimuth: -1.52,
    sunElevation: 0.12,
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

const PHASE_PRESETS: { phase: DayPhase; t: number; icon: string; label: string }[] = [
  { phase: 'amanecer', t: 0.03, icon: '🌅', label: 'Amanecer' },
  { phase: 'manana', t: 0.22, icon: '🌤️', label: 'Mañana' },
  { phase: 'mediodia', t: 0.48, icon: '☀️', label: 'Mediodía' },
  { phase: 'tarde', t: 0.72, icon: '🌇', label: 'Tarde dorada' },
  { phase: 'atardecer', t: 0.87, icon: '🌆', label: 'Atardecer' },
  { phase: 'crepusculo', t: 0.96, icon: '🌌', label: 'Crepúsculo' },
];

export interface WeatherTargets {
  fog: THREE.Fog;
  sun: THREE.DirectionalLight;
  sunDir: THREE.Vector3;
  hemi: THREE.HemisphereLight;
  skyUniforms: {
    uSun: { value: THREE.Vector3 };
    uTop: { value: THREE.Color };
    uHorizon: { value: THREE.Color };
    uHorizonGlow: { value: THREE.Color };
    uSunColor: { value: THREE.Color };
    uGlowStrength: { value: number };
    uRain: { value: number };
  };
  waterUniforms?: {
    uSunDir: { value: THREE.Vector3 };
    uSky: { value: THREE.Color };
  };
  groundFog: { setAtmosphere: (color: THREE.Color, densityScale: number) => void };
  wallMist?: { setAtmosphere: (color: THREE.Color, densityScale: number) => void };
  rain: { intensity: number; setTint: (color: THREE.Color) => void };
  vaporTint?: (color: THREE.Color) => void;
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
 * Sistema de clima dinámico y ciclo atmosférico (amanecer a atardecer) para los tepuyes:
 * altera continuamente la luz ambiental, el sol, el cielo y sincroniza las partículas de lluvia,
 * niebla baja, bruma en las paredes del tepuy y vapor de selva.
 */
export class DynamicWeather {
  state: WeatherState = 'sol';
  /** 0 = amanecer, 0.22 = mañana, 0.48 = mediodía, 0.70 = tarde dorada (Seção 4), 0.87 = atardecer, 0.96 = crepúsculo */
  timeOfDay = 0.70;
  /** Duración de un ciclo completo de amanecer a atardecer (segundos) */
  cycleDuration = 240;
  cyclePaused = false;
  phase: DayPhase = 'tarde';

  private timer = 38;
  private queued: WeatherState | null = null;
  private curGroundFogColor = new THREE.Color(0xdfe6ea);
  private curGroundFogDensity = 0.72;
  private curWallMistColor = new THREE.Color(0xf4efe8);
  private curWallMistDensity = 0.9;
  cloudTint = new THREE.Color(0xffffff);
  windX = 0.15;
  windZ = 0.1;

  get raining(): boolean {
    return this.state === 'lluvia';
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
    this.phase = this.computePhase(this.timeOfDay);
  }

  /** Avanza a la siguiente franja del ciclo atmosférico (Amanecer -> Mañana -> Mediodía -> Tarde -> Atardecer -> Crepúsculo) */
  advancePhase(): { phase: DayPhase; icon: string; label: string } {
    const idx = PHASE_PRESETS.findIndex(p => p.phase === this.phase);
    const next = PHASE_PRESETS[(idx + 1) % PHASE_PRESETS.length];
    this.setTimeOfDay(next.t);
    // Sincronizar clima característico con la nueva franja horaria
    if (next.phase === 'amanecer' && this.state === 'lluvia') this.forceNext('niebla', 1.5);
    else if (next.phase === 'atardecer' && Math.random() < 0.4) this.forceNext('lluvia', 3.0);
    return next;
  }

  private computePhase(t: number): DayPhase {
    if (t < 0.13) return 'amanecer';
    if (t < 0.36) return 'manana';
    if (t < 0.62) return 'mediodia';
    if (t < 0.80) return 'tarde';
    if (t < 0.93) return 'atardecer';
    return 'crepusculo';
  }

  getTimeBadge(): string {
    const p = PHASE_PRESETS.find(x => x.phase === this.phase) ?? PHASE_PRESETS[1];
    return `${p.icon} ${p.label}`;
  }

  getBadge(rainProtection: number): string {
    switch (this.state) {
      case 'lluvia':
        return rainProtection > 0.5 ? '🌧️ Lluvia (protegido)' : '🌧️ Lluvia';
      case 'niebla':
        return '🌫️ Niebla';
      case 'nublado':
        return '☁️ Nublado';
      default:
        return '☀️ Despejado';
    }
  }

  private sampleDayCycle(t: number) {
    const n = DAY_KEYS.length;
    let i0 = n - 1;
    for (let i = 0; i < n; i++) {
      if (t >= DAY_KEYS[i].t) i0 = i;
    }
    const i1 = (i0 + 1) % n;
    const k0 = DAY_KEYS[i0];
    const k1 = DAY_KEYS[i1];
    const span = i1 === 0 ? 1 - k0.t + k1.t : k1.t - k0.t;
    const rawU = span > 1e-5 ? (((t - k0.t + 1) % 1) / span) : 0;
    // Curva cúbica suave entre franjas horarias
    const u = rawU * rawU * (3 - 2 * rawU);
    return { k0, k1, u };
  }

  update(targets: WeatherTargets, ctx: WeatherContext) {
    const onSummit = ctx.playerY > 150;

    // 1. Avanzar el ciclo de tiempo atmosférico (amanecer -> atardecer -> alba)
    if (!this.cyclePaused) {
      this.timeOfDay = (this.timeOfDay + ctx.dt / this.cycleDuration) % 1;
    }
    this.phase = this.computePhase(this.timeOfDay);

    // 2. Transición de clima acoplada a la hora del día y altitud de los tepuyes
    this.timer -= ctx.dt;
    if (this.timer <= 0) {
      const prev = this.state;
      if (this.queued) {
        this.state = this.queued;
        this.queued = null;
      } else {
        const isDawnOrDusk = this.phase === 'amanecer' || this.phase === 'crepusculo';
        const isLateAfternoon = this.phase === 'tarde' || this.phase === 'atardecer';
        const stormWeight = ctx.carryingCrystal ? 3.2 : isLateAfternoon ? 1.75 : 0.75;
        const fogWeight = (onSummit ? (ctx.hasPermission ? 1.5 : 3.1) : 0.65) + (isDawnOrDusk ? 1.65 : 0);
        const rainWeight = (onSummit ? stormWeight : isLateAfternoon ? 1.85 : 0.95) * (isDawnOrDusk ? 0.55 : 1);
        const sunWeight = (onSummit ? 1.8 : 2.6) * (isDawnOrDusk ? 0.85 : 1.0);
        const opts: [WeatherState, number][] = [
          ['sol', sunWeight],
          ['nublado', isLateAfternoon ? 1.6 : 1.2],
          ['niebla', fogWeight],
          ['lluvia', rainWeight],
        ];
        let roll = opts.reduce((acc, o) => acc + o[1], 0) * Math.random();
        this.state = opts.find(o => (roll -= o[1]) < 0)?.[0] ?? 'sol';
      }
      this.timer = onSummit ? 16 + Math.random() * 20 : 32 + Math.random() * 48;
      if (ctx.isPlaying && this.state !== prev) {
        ctx.onWeatherChange(this.state, onSummit, ctx.carryingCrystal);
      }
    }

    // 3. Muestrear paleta de hora del día y mezclar con el estado meteorológico
    const { k0, k1, u } = this.sampleDayCycle(this.timeOfDay);
    const p = WEATHER_PRESETS[this.state];
    const k = Math.min(1, ctx.dt * 1.15);

    // Trayectoria solar este -> cenit -> oeste
    const az = THREE.MathUtils.lerp(k0.sunAzimuth, k1.sunAzimuth, u);
    const el = THREE.MathUtils.lerp(k0.sunElevation, k1.sunElevation, u);
    const cosEl = Math.cos(el);
    _sunDirTarget.set(Math.sin(az) * cosEl, Math.sin(el), Math.cos(az) * cosEl).normalize();
    targets.sunDir.lerp(_sunDirTarget, Math.min(1, ctx.dt * 2.2)).normalize();
    targets.skyUniforms.uSun.value.copy(targets.sunDir);
    if (targets.waterUniforms) targets.waterUniforms.uSunDir.value.copy(targets.sunDir);

    // Luz solar y ambiental hemisférica según hora del día + clima
    _sunTarget.copy(k0.sunColor).lerp(k1.sunColor, u).lerp(p.sunColor, p.weatherBlend * 0.65);
    const sunIntTarget = THREE.MathUtils.lerp(k0.sunIntensity, k1.sunIntensity, u) * p.sunScale;

    _hemiSkyTarget.copy(k0.hemiSky).lerp(k1.hemiSky, u).lerp(p.hemiSky, p.weatherBlend * 0.6);
    _hemiGroundTarget.copy(k0.hemiGround).lerp(k1.hemiGround, u).lerp(p.hemiGround, p.weatherBlend * 0.55);
    const hemiIntTarget = THREE.MathUtils.lerp(k0.hemiIntensity, k1.hemiIntensity, u) * p.hemiScale;

    targets.sun.color.lerp(_sunTarget, k);
    targets.sun.intensity += (sunIntTarget - targets.sun.intensity) * k;
    targets.hemi.color.lerp(_hemiSkyTarget, k);
    targets.hemi.groundColor.lerp(_hemiGroundTarget, k);
    targets.hemi.intensity += (hemiIntTarget - targets.hemi.intensity) * k;

    // Cielo procedural sincronizado
    _skyTopTarget.copy(k0.skyTop).lerp(k1.skyTop, u).lerp(p.skyTop, p.weatherBlend * 0.72);
    _skyHorTarget.copy(k0.skyHorizon).lerp(k1.skyHorizon, u).lerp(p.skyHorizon, p.weatherBlend * 0.62);
    _horGlowTarget.copy(k0.horizonGlow).lerp(k1.horizonGlow, u).lerp(p.fogColor, p.weatherBlend * 0.45);
    const glowTarget = THREE.MathUtils.lerp(k0.glowStrength, k1.glowStrength, u) * (1 - p.weatherBlend * 0.55);

    targets.skyUniforms.uTop.value.lerp(_skyTopTarget, k);
    targets.skyUniforms.uHorizon.value.lerp(_skyHorTarget, k);
    targets.skyUniforms.uHorizonGlow.value.lerp(_horGlowTarget, k);
    targets.skyUniforms.uSunColor.value.lerp(_sunTarget, k);
    targets.skyUniforms.uGlowStrength.value += (glowTarget - targets.skyUniforms.uGlowStrength.value) * k;

    // Reflejo del cielo sobre los ríos y la laguna
    if (targets.waterUniforms) {
      _waterSkyTarget.copy(k0.waterSky).lerp(k1.waterSky, u).lerp(p.skyHorizon, p.weatherBlend * 0.65);
      targets.waterUniforms.uSky.value.lerp(_waterSkyTarget, k);
    }

    // Seção 4: Neblina leve para dar profundidade ao horizonte sem esconder o personagem
    const fogBias = THREE.MathUtils.lerp(k0.fogBias, k1.fogBias, u);
    let fogNear = 155 / fogBias;
    let fogFar = (targets.farBase * 1.12) / Math.max(0.85, fogBias * 0.92);
    if (this.state === 'nublado') {
      fogNear = 95 / fogBias;
      fogFar = Math.min(targets.farBase * 1.05, 620 / fogBias);
    } else if (this.state === 'niebla') {
      fogNear = onSummit ? 12 : 34;
      fogFar = onSummit ? (ctx.carryingCrystal ? 85 : 55) : 240;
    } else if (this.state === 'lluvia') {
      fogNear = onSummit ? 24 : 42;
      fogFar = onSummit ? 210 : 340;
    }

    _fogTarget.copy(k0.fogColor).lerp(k1.fogColor, u).lerp(p.fogColor, p.weatherBlend * 0.72);
    targets.fog.near += (fogNear - targets.fog.near) * k;
    targets.fog.far += (fogFar - targets.fog.far) * k;
    targets.fog.color.lerp(_fogTarget, k);

    // Capas de neblina baja + bruma adherida a las paredes de los tepuyes + nubes + vapor de selva
    _groundFogTarget.copy(k0.mistTint).lerp(k1.mistTint, u).lerp(p.groundFogColor, p.weatherBlend * 0.65);
    const groundFogDensityTarget = p.groundFogDensity * fogBias;
    this.curGroundFogColor.lerp(_groundFogTarget, k);
    this.curGroundFogDensity += (groundFogDensityTarget - this.curGroundFogDensity) * k;
    targets.groundFog.setAtmosphere(this.curGroundFogColor, this.curGroundFogDensity);

    _mistTarget.copy(k0.mistTint).lerp(k1.mistTint, u).lerp(p.fogColor, p.weatherBlend * 0.5);
    const wallMistDensityTarget = p.wallMistDensity * fogBias;
    this.curWallMistColor.lerp(_mistTarget, k);
    this.curWallMistDensity += (wallMistDensityTarget - this.curWallMistDensity) * k;
    targets.wallMist?.setAtmosphere(this.curWallMistColor, this.curWallMistDensity);

    _cloudTarget.copy(k0.cloudTint).lerp(k1.cloudTint, u).lerp(p.fogColor, p.weatherBlend * 0.6);
    this.cloudTint.lerp(_cloudTarget, k);

    if (targets.vaporTint) {
      _vaporTarget.copy(this.curGroundFogColor).lerp(_horGlowTarget, 0.18);
      targets.vaporTint(_vaporTarget);
    }

    // Partículas de lluvia sincronizadas con el clima y teñidas por la luz ambiental del ciclo
    const rainRate = Math.min(1, ctx.dt * 0.55);
    targets.rain.intensity += (p.rainTarget - targets.rain.intensity) * rainRate;
    targets.skyUniforms.uRain.value = targets.rain.intensity;
    _rainTarget.copy(k0.rainTint).lerp(k1.rainTint, u).lerp(p.fogColor, p.weatherBlend * 0.4);
    targets.rain.setTint(_rainTarget);

    const gust = 0.75 + 0.35 * Math.sin(ctx.elapsed * 0.65) + 0.2 * Math.cos(ctx.elapsed * 1.4);
    const wind = p.windStrength * (onSummit ? 1.45 : 1.0) * gust;
    this.windX = wind * 0.9;
    this.windZ = wind * 0.55;

    // Relámpagos ocasionales en lluvia (más frecuentes en la cima o con el cristal)
    if (this.state === 'lluvia') {
      const boltChance = onSummit ? (ctx.carryingCrystal ? 0.35 : 0.14) : 0.04;
      if (Math.random() < ctx.dt * boltChance) {
        ctx.onLightning(onSummit && ctx.carryingCrystal);
      }
    }
  }
}
