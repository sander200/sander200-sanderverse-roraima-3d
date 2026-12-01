import * as THREE from 'three';
import { POI } from '../world/layout';
import { SUMMIT } from '../world/summit';
import type { ClimateZoneId } from '../world/climateZones';

export interface SituationalInput {
  dt: number;
  elapsed: number;
  playerPos: THREE.Vector3;
  speed: number;
  staminaRatio: number;
  justJumped: boolean;
  inCanoe: boolean;
  raining: boolean;
  rainProtection: number;
  groundHeight: number;
  climateZone: ClimateZoneId;
  windSpeed: number;
}

interface CommentRule {
  cooldown: number;
  lastFired: number;
  lines: string[];
  cursor: number;
}

const SACRED_SPOTS: { name: string; x: number; z: number; r: number }[] = [
  { name: 'Piedras de Mawari', x: 104, z: -150, r: 34 },
  { name: 'Altar del Wazacá', x: SUMMIT.wazaca.x, z: SUMMIT.wazaca.z, r: 38 },
  { name: 'Valle de los Cristales', x: SUMMIT.crystals.x, z: SUMMIT.crystals.z, r: 28 },
  { name: 'Mirador del Abuelo Ramón', x: POI.abuelo.x, z: POI.abuelo.z, r: 16 },
];

/**
 * Sistema de comentarios situacionales de Ka:
 * observa acciones inusuales o condiciones prolongadas y dispara reacciones verbales en el HUD.
 */
export class SituationalCommentSystem {
  private rainExposure = 0;
  private idleTime = 0;
  private shallowWaterTime = 0;
  private highWindTime = 0;
  private humidJungleTime = 0;
  private sacredJumpTimes: number[] = [];
  private exhaustedTimes: number[] = [];
  private wasExhausted = false;
  private startledTimes: number[] = [];
  private globalCooldownUntil = 8;

  private rules: Record<string, CommentRule> = {
    lluvia_larga: {
      cooldown: 65,
      lastFired: -999,
      cursor: 0,
      lines: [
        'Llevo demasiado tiempo bajo este aguacero… hasta las notas del diario se van a arrugar.',
        'Esta lluvia del tepuy cala hondo. Ernesto decía que aquí el agua siempre tiene la última palabra.',
        'Empapada de pies a cabeza… y ni un techo en kilómetros. ¡Toca seguir adelante!',
      ],
    },
    lluvia_protegida: {
      cooldown: 70,
      lastFired: -999,
      cursor: 0,
      lines: [
        'Menos mal que traigo esta ropa para la lluvia; el aguacero no da tregua.',
        'El agua resbala por la tela mientras la selva huele a tierra mojada.',
      ],
    },
    salto_sagrado: {
      cooldown: 40,
      lastFired: -999,
      cursor: 0,
      lines: [
        'Mejor me detengo… el abuelo Ramón dijo que los mawari sienten cada paso en sus lugares sagrados.',
        'Saltar así en este santuario no parece la mejor forma de pedir permiso al tepuy…',
        'Shh… aquí la piedra resuena distinto. Será mejor caminar con respeto.',
      ],
    },
    quieto_largo: {
      cooldown: 75,
      lastFired: -999,
      cursor: 0,
      lines: [
        'Si me quedo en silencio, casi parece que la montaña respira.',
        'Podría quedarme mirando los tepuyes horas enteras… pero el diario de papá sigue esperando.',
        '¿Habrá visto Ernesto exactamente esta misma luz desde aquí?',
      ],
    },
    agua_orilla: {
      cooldown: 60,
      lastFired: -999,
      cursor: 0,
      lines: [
        'Mis botas ya están completamente empapadas… al menos el agua color té está fresca.',
        'Chapoteando en la orilla del Carrao. Nayara se reiría si me viera perder tiempo así.',
      ],
    },
    agotado_repetido: {
      cooldown: 50,
      lastFired: -999,
      cursor: 0,
      lines: [
        'Uf… necesito tomar aire. Correr sin pausa en esta humedad pasa factura.',
        'Mi corazón va a mil… debería dosificar el paso o beber un trago de la cantimplora.',
      ],
    },
    viento_cima: {
      cooldown: 55,
      lastFired: -999,
      cursor: 0,
      lines: [
        '¡Qué ráfaga! El viento en lo alto del tepuy arranca hasta la hierba de la piedra.',
        'Hay que afirmarse bien… aquí arriba las corrientes soplan como si quisieran empujarnos a las nubes.',
      ],
    },
    humedad_selva: {
      cooldown: 70,
      lastFired: -999,
      cursor: 0,
      lines: [
        'Este vapor denso entre los árboles… se siente como caminar dentro de una nube tibia.',
        'La humedad de la selva de galería lo envuelve todo. Cada hoja brilla de rocío.',
      ],
    },
    fauna_asustada: {
      cooldown: 50,
      lastFired: -999,
      cursor: 0,
      lines: [
        'Ups, los asusté… las aves y lagartijas de los tepuyes no están acostumbradas a visitas.',
        '¡Perdón, pequeños! Solo voy de paso por su territorio.',
      ],
    },
  };

  constructor(private onComment: (line: string, category: string) => void) {}

  private trigger(key: string, elapsed: number): boolean {
    if (elapsed < this.globalCooldownUntil) return false;
    const rule = this.rules[key];
    if (!rule || elapsed - rule.lastFired < rule.cooldown) return false;
    const line = rule.lines[rule.cursor % rule.lines.length];
    rule.cursor++;
    rule.lastFired = elapsed;
    this.globalCooldownUntil = elapsed + 11;
    this.onComment(line, key);
    return true;
  }

  /** Llamado por la IA de fauna cuando Ka espanta un ave o lagartija. */
  notifyFaunaStartled(elapsed: number) {
    this.startledTimes.push(elapsed);
    while (this.startledTimes.length > 0 && elapsed - this.startledTimes[0] > 18) {
      this.startledTimes.shift();
    }
    if (this.startledTimes.length >= 3) {
      if (this.trigger('fauna_asustada', elapsed)) {
        this.startledTimes.length = 0;
      }
    }
  }

  private inSacredPlace(x: number, z: number): boolean {
    for (let i = 0; i < SACRED_SPOTS.length; i++) {
      const s = SACRED_SPOTS[i];
      if (Math.hypot(x - s.x, z - s.z) <= s.r) return true;
    }
    return false;
  }

  update(input: SituationalInput) {
    const { dt, elapsed, playerPos, speed, staminaRatio, justJumped, inCanoe, raining, rainProtection, groundHeight, climateZone, windSpeed } = input;

    // 1. Saltos repetidos en lugares sagrados
    if (justJumped && !inCanoe && this.inSacredPlace(playerPos.x, playerPos.z)) {
      this.sacredJumpTimes.push(elapsed);
      while (this.sacredJumpTimes.length > 0 && elapsed - this.sacredJumpTimes[0] > 12) {
        this.sacredJumpTimes.shift();
      }
      if (this.sacredJumpTimes.length >= 3) {
        if (this.trigger('salto_sagrado', elapsed)) {
          this.sacredJumpTimes.length = 0;
        }
      }
    }

    // 2. Permanecer mucho tiempo bajo la lluvia
    if (raining) {
      this.rainExposure += dt;
      if (this.rainExposure >= 16) {
        const key = rainProtection > 0.5 ? 'lluvia_protegida' : 'lluvia_larga';
        if (this.trigger(key, elapsed)) {
          this.rainExposure = 0;
        }
      }
    } else {
      this.rainExposure = Math.max(0, this.rainExposure - dt * 2);
    }

    // 3. Agotamiento repetido al correr/escalar
    const isExhausted = staminaRatio < 0.08;
    if (isExhausted && !this.wasExhausted) {
      this.exhaustedTimes.push(elapsed);
      while (this.exhaustedTimes.length > 0 && elapsed - this.exhaustedTimes[0] > 30) {
        this.exhaustedTimes.shift();
      }
      if (this.exhaustedTimes.length >= 2) {
        if (this.trigger('agotado_repetido', elapsed)) {
          this.exhaustedTimes.length = 0;
        }
      }
    }
    this.wasExhausted = isExhausted;

    // 4. Permanecer en agua poco profunda a pie
    if (!inCanoe && groundHeight < 0.25 && groundHeight > -1.0) {
      this.shallowWaterTime += dt;
      if (this.shallowWaterTime >= 11) {
        if (this.trigger('agua_orilla', elapsed)) {
          this.shallowWaterTime = 0;
        }
      }
    } else {
      this.shallowWaterTime = Math.max(0, this.shallowWaterTime - dt * 1.5);
    }

    // 5. Zonas altas con vientos fuertes
    if (climateZone === 'tepuy_alto' && windSpeed > 1.35) {
      this.highWindTime += dt;
      if (this.highWindTime >= 12) {
        if (this.trigger('viento_cima', elapsed)) {
          this.highWindTime = 0;
        }
      }
    } else {
      this.highWindTime = Math.max(0, this.highWindTime - dt);
    }

    // 6. Humedad de selva densa
    if (climateZone === 'selva' && !inCanoe) {
      this.humidJungleTime += dt;
      if (this.humidJungleTime >= 18) {
        if (this.trigger('humedad_selva', elapsed)) {
          this.humidJungleTime = 0;
        }
      }
    } else {
      this.humidJungleTime = Math.max(0, this.humidJungleTime - dt);
    }

    // 7. Quedarse quieto observando durante mucho tiempo
    if (speed < 0.12 && !inCanoe) {
      this.idleTime += dt;
      if (this.idleTime >= 26) {
        if (this.trigger('quieto_largo', elapsed)) {
          this.idleTime = 0;
        }
      }
    } else {
      this.idleTime = 0;
    }
  }
}
