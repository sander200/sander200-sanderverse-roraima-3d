import * as THREE from 'three';

export type WeatherParticleEvent = 'calma' | 'lluvia_tropical' | 'neblina_cumbre' | 'brisa_humeda';

export interface WeatherParticleState {
  event: WeatherParticleEvent;
  /** 0 = visibilidad completa, 1 = visibilidad severamente reducida por neblina/tormenta */
  visibilityReduction: number;
  /** Intensidad extra de lluvia tropical (0..1) que refuerza el ambiente sonoro */
  tropicalRainBoost: number;
  /** Densidad extra de neblina densa de cumbre (0..1) */
  summitFogBoost: number;
  /** Factor de viento adicional (0..1) */
  windBoost: number;
}

const _camPos = new THREE.Vector3();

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

/**
 * Gestor de partículas meteorológicas aleatorias para el Monte Roraima y la selva de Canaima:
 *  - Neblina densa en las cumbres (nubes bajas rasantes que envuelven la cámara y reducen visibilidad)
 *  - Cortinas de lluvia tropical intensa con salpicaduras y rocío impulsado por el viento
 *  - Motas húmedas / brisa de selva tras los chubascos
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
  private sprayLevel = 0;

  readonly state: WeatherParticleState = {
    event: 'calma',
    visibilityReduction: 0,
    tropicalRainBoost: 0,
    summitFogBoost: 0,
    windBoost: 0,
  };

  constructor(quality: 'alta' | 'baja') {
    this.group.name = 'weather-particle-manager';
    this.fogCount = quality === 'alta' ? 220 : 100;
    this.rainCount = quality === 'alta' ? 1400 : 620;
    this.sprayCount = quality === 'alta' ? 160 : 75;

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

    // 2. Chubasco de lluvia tropical densa con ráfagas diagonales
    this.rainPos = new Float32Array(this.rainCount * 6);
    for (let i = 0; i < this.rainCount; i++) {
      this.resetRainDrop(i, _camPos, true, 0.25, 0.15);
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

    // 3. Rocío tropical / gotículas suspendidas tras la lluvia o en neblina húmeda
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

  private resetRainDrop(i: number, c: THREE.Vector3, anyY: boolean, wx: number, wz: number) {
    const x = c.x + (Math.random() - 0.5) * 46;
    const z = c.z + (Math.random() - 0.5) * 46;
    const y = c.y + (anyY ? Math.random() * 34 - 8 : 22 + Math.random() * 8);
    const len = 1.15 + Math.random() * 0.75;
    this.rainPos.set([x, y, z, x + wx * len * 1.5, y - len, z + wz * len * 1.5], i * 6);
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
  ): WeatherParticleState {
    const onSummit = playerAltitude > 125;

    // 1. Selección aleatoria de micro-eventos meteorológicos sensibles a la altitud del Roraima
    if (isPlaying) {
      this.eventTimer -= dt;
      if (this.eventTimer <= 0) {
        const prev = this.event;
        const weights: [WeatherParticleEvent, number][] = onSummit
          ? [
              ['neblina_cumbre', 3.4],
              ['lluvia_tropical', 1.8],
              ['brisa_humeda', 1.5],
              ['calma', 1.1],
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

    // 2. Combinar clima base con el evento meteorológico aleatorio actual
    const targetRain =
      this.event === 'lluvia_tropical'
        ? 1.0
        : baseWeatherState === 'lluvia'
          ? 0.55
          : 0.0;
    const targetFog =
      this.event === 'neblina_cumbre'
        ? onSummit ? 1.0 : 0.78
        : baseWeatherState === 'niebla'
          ? 0.72
          : onSummit
            ? 0.36
            : 0.0;
    const targetSpray =
      this.event === 'lluvia_tropical'
        ? 0.85
        : this.event === 'brisa_humeda' || this.event === 'neblina_cumbre'
          ? 0.52
          : 0.12;

    const damp = 1 - Math.exp(-dt * 1.15);
    this.rainLevel += (targetRain - this.rainLevel) * damp;
    this.fogLevel += (targetFog - this.fogLevel) * damp;
    this.sprayLevel += (targetSpray - this.sprayLevel) * damp;

    // 3. Actualizar neblina densa envolvente (Points)
    this.fogMat.color.copy(fogTint).lerp(new THREE.Color(0xeef5fc), 0.35);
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

    // 4. Actualizar lluvia tropical densa (LineSegments)
    this.rainMat.color.copy(fogTint).lerp(new THREE.Color(0xdaf0ff), 0.55);
    this.rainMat.opacity = this.rainLevel * 0.62;
    this.rainSheets.visible = this.rainMat.opacity > 0.02;
    if (this.rainSheets.visible) {
      const fall = (34 + 14 * this.rainLevel) * dt;
      const dx = windX * 7.2 * dt;
      const dz = windZ * 7.2 * dt;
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
          this.resetRainDrop(i, cameraPos, false, windX, windZ);
        }
      }
      this.rainSheets.geometry.attributes.position.needsUpdate = true;
    }

    // 5. Actualizar rocío / motas de humedad suspendidas
    this.sprayMat.opacity = this.sprayLevel * 0.45;
    this.mistSpray.visible = this.sprayMat.opacity > 0.015;
    if (this.mistSpray.visible) {
      for (let i = 0; i < this.sprayCount; i++) {
        const k = i * 3;
        this.sprayPos[k] += (windX * 2.2 + Math.cos(t * 0.9 + i) * 0.45) * dt;
        this.sprayPos[k + 1] += (Math.sin(t * 1.2 + i * 0.7) * 0.35 - this.rainLevel * 1.2) * dt;
        this.sprayPos[k + 2] += (windZ * 2.2 + Math.sin(t * 0.8 + i) * 0.45) * dt;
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

    // 6. Calcular efectos sobre la visibilidad y el ambiente sonoro
    this.state.event = this.event;
    this.state.tropicalRainBoost = this.rainLevel;
    this.state.summitFogBoost = this.fogLevel;
    this.state.windBoost = Math.max(this.rainLevel * 0.55, this.fogLevel * (onSummit ? 0.85 : 0.4));
    this.state.visibilityReduction = THREE.MathUtils.clamp(
      this.fogLevel * 0.68 + this.rainLevel * 0.34,
      0,
      0.84,
    );
    return this.state;
  }
}
