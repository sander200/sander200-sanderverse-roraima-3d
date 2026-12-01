export interface HintSpec {
  objectiveId: string;
  tier1: { pc: string; touch: string };
  tier2: { pc: string; touch: string };
}

export interface ActiveContextHint {
  objectiveId: string;
  tier: 1 | 2;
  title: string;
  text: string;
  distance: number | null;
  direction: string;
}

const HINTS: Record<string, HintSpec> = {
  hablar_nayara: {
    objectiveId: 'hablar_nayara',
    tier1: {
      pc: 'Sigue la columna dorada en el campamento para hablar con Nayara (pulsa E cerca de ella). También puedes recoger la cantimplora en el suelo.',
      touch: 'Sigue la columna dorada en el campamento para hablar con Nayara y toca ✋ cuando estés cerca.',
    },
    tier2: {
      pc: 'Nayara está a pocos pasos del inicio junto a la orilla de Canaima. Pulsa Q para lanzar el Pulso de Ernesto o mira el punto dorado en el minimapa.',
      touch: 'Nayara te espera a pocos pasos junto a la laguna. Toca 🧭 (Pulso) o sigue el punto dorado en el minimapa superior derecho.',
    },
  },
  subir_curiara: {
    objectiveId: 'subir_curiara',
    tier1: {
      pc: 'Acércate al embarcadero con bandera amarilla en la Laguna de Canaima y pulsa E junto a la curiara para subir.',
      touch: 'Camina hacia el embarcadero con bandera amarilla junto al agua y toca ✋ cuando aparezca «Curiara».',
    },
    tier2: {
      pc: 'La curiara flota en la orilla frente al poste con bandera amarilla. Si te perdiste, sigue la columna de luz dorada en el agua.',
      touch: 'Busca el poste con bandera amarilla al borde del agua y acércate a la canoa para embarcar con ✋.',
    },
  },
  navegar: {
    objectiveId: 'navegar',
    tier1: {
      pc: 'Rema hacia el norte remontando el Río Carrao y el Cañón del Churún (W avanza, A/D gira). Busca el embarcadero amarillo de Isla Ratón.',
      touch: 'Empuja el joystick izquierdo hacia adelante para remontar el río hacia el norte hasta ver la bandera amarilla de Isla Ratón.',
    },
    tier2: {
      pc: 'Sigue el punto dorado en el minimapa por el centro del río profundo; al llegar cerca de la bandera amarilla de Isla Ratón, pulsa E para desembarcar.',
      touch: 'Navega siguiendo el punto dorado del minimapa por el centro del río y toca ✋ («Bajar») cuando llegues a la bandera amarilla de Isla Ratón.',
    },
  },
  mirador: {
    objectiveId: 'mirador',
    tier1: {
      pc: 'Desde Isla Ratón, sigue el sendero verde tierra adentro hacia la columna dorada del Mirador Laime. Puedes correr con Shift.',
      touch: 'Desde Isla Ratón, sigue el sendero hacia la columna dorada del Mirador Laime. Activa 🏃 si quieres correr.',
    },
    tier2: {
      pc: 'Sube por el claro de helechos rumbo al enorme salto de agua; el Fogón Pemón del camino recarga tu resistencia y cantimplora.',
      touch: 'Avanza hacia el estruendo del Salto Ángel siguiendo el marcador dorado; descansa en el Fogón Pemón del camino si necesitas energía.',
    },
  },
  abuelo: {
    objectiveId: 'abuelo',
    tier1: {
      pc: 'El abuelo Ramón espera junto al Mirador Laime contemplando Kerepakupai Vená. Acércate y pulsa E para escucharlo.',
      touch: 'Busca al abuelo Ramón con su sombrero y bastón en el Mirador Laime y toca ✋ para hablar con él.',
    },
    tier2: {
      pc: 'Pide o rechaza el permiso a los mawari hablando con el abuelo Ramón (punto dorado en el minimapa). Tu decisión influirá en el clima de la cima.',
      touch: 'Camina directo hacia el punto dorado en el Mirador Laime y toca ✋ para hablar con el abuelo Ramón.',
    },
  },
  enigma: {
    objectiveId: 'enigma',
    tier1: {
      pc: 'Acércate a cada una de las 3 Piedras de Mawari en el mirador y pulsa E para girarlas hasta encadenar el haz de luz hacia el altar.',
      touch: 'Toca ✋ junto a cada Piedra de Mawari para rotarla hasta conectar el rayo dorado entre las tres piedras.',
    },
    tier2: {
      pc: 'Empieza alineando la Piedra 1 para que su rayo apunte a la Piedra 2, luego gira la 2 hacia la 3 y finalmente la 3 hacia el altar.',
      touch: 'Gira primero la Piedra 1 hacia la 2, después la 2 hacia la 3 y por último la 3 hacia el altar central para despertar el arcoíris.',
    },
  },
  fin: {
    objectiveId: 'fin',
    tier1: {
      pc: 'Contempla el arcoíris sobre Kerepakupai Vená acercándote al borde del mirador frente a la cascada.',
      touch: 'Acércate al borde del mirador mirando hacia la caída de agua para completar la visión del arcoíris.',
    },
    tier2: {
      pc: 'Camina hacia el punto dorado frente al Salto Ángel para activar la escena y descubrir la ruta de subida al tepuy.',
      touch: 'Sigue el punto dorado frente a la cascada para abrir el siguiente paso hacia La Rampa.',
    },
  },
  rampa: {
    objectiveId: 'rampa',
    tier1: {
      pc: 'Busca la base de La Rampa (columna dorada al pie de la pared del Auyantepuy). Recoge el Maletín de Inparques cercano para ampliar tu cantimplora.',
      touch: 'Dirígete a la columna dorada al pie de la pared rocosa (La Rampa). Examina el Maletín de Inparques cercano para llevar 5 tragos de agua.',
    },
    tier2: {
      pc: 'Sube en diagonal por la pared siguiendo los resaltes húmedos. Si te falta resistencia, detente a descansar o bebe agua con la tecla 1.',
      touch: 'Asciende siguiendo el corredor inclinado de La Rampa; si baja tu resistencia, pausa un segundo o toca 💧 para beber agua.',
    },
  },
  cima: {
    objectiveId: 'cima',
    tier1: {
      pc: 'Ya estás en la cima del Auyantepuy. Avanza por la meseta de roca negra hacia el Valle de los Cristales siguiendo la columna dorada.',
      touch: 'Explora la meseta superior rumbo a la columna dorada del Valle de los Cristales. Cuidado con las grietas de nubes.',
    },
    tier2: {
      pc: 'Para cruzar grietas de nubes corre y salta (Shift + Espacio). Si la niebla cierra el camino, usa Q para el Pulso de Ernesto o guía tu rumbo por el minimapa.',
      touch: 'Activa 🏃 y toca ⤒ para saltar grietas. Si hay niebla densa, usa 🧭 (Pulso) y el punto dorado del minimapa.',
    },
  },
  cristales: {
    objectiveId: 'cristales',
    tier1: {
      pc: 'En el centro del Valle de los Cristales late un cristal luminoso. Acércate y pulsa E para decidir si lo llevas o solo lo fotografías.',
      touch: 'Busca el cristal brillante en el Valle de los Cristales y toca ✋ para tomar tu decisión.',
    },
    tier2: {
      pc: 'El cristal está exactamente bajo la baliza dorada del valle. Llevarlo atrae tormentas y pesa en la mochila; dejarlo mantiene el camino más sereno.',
      touch: 'Acércate justo a la columna de luz del valle y toca ✋ para examinar el cristal de luz.',
    },
  },
  wazaca: {
    objectiveId: 'wazaca',
    tier1: {
      pc: 'Sigue el enorme haz de luz vertical sobre la meseta hasta llegar a las Ruinas del árbol Wazacá.',
      touch: 'Camina hacia el gran haz luminoso que se eleva en la cima para alcanzar las Ruinas del Wazacá.',
    },
    tier2: {
      pc: 'En el camino entre los cristales y las ruinas encontrarás la Estela sellada de los Mawari; sigue luego directo hacia el punto dorado del minimapa.',
      touch: 'Sigue el marcador dorado en el minimapa cruzando la meseta negra hasta entrar en el círculo de piedra del Wazacá.',
    },
  },
  despertar: {
    objectiveId: 'despertar',
    tier1: {
      pc: 'Acércate al altar central de las Ruinas del Wazacá y pulsa E para despertarlo y vivir el desenlace del Capítulo III.',
      touch: 'Camina al centro de las Ruinas del Wazacá y toca ✋ frente al altar luminoso para activarlo.',
    },
    tier2: {
      pc: 'Si el cielo está nublado y no llevas el cristal, pulsa T para avanzar el ciclo atmosférico o espera unos segundos a que salga el sol sobre los glifos.',
      touch: 'Si el altar pide luz solar, toca 🌅 en la barra superior o espera unos segundos hasta que se despejen las nubes, luego toca ✋.',
    },
  },
};

const COMPASS_DIRS = ['Norte', 'Noreste', 'Este', 'Sureste', 'Sur', 'Suroeste', 'Oeste', 'Noroeste'];

function directionLabel(dx: number, dz: number): string {
  const ang = Math.atan2(dx, -dz);
  const idx = ((Math.round(ang / (Math.PI / 4)) % 8) + 8) % 8;
  return COMPASS_DIRS[idx];
}

/**
 * Monitora estagnação no objetivo atual de exploração.
 * Após 30 segundos sem progresso significativo no objetivo, exibe uma dica contextual
 * adaptada ao dispositivo (PC ou móvel/iPhone) com direção e distância em tempo real.
 */
export class ContextualHintSystem {
  private lastObjectiveId = '';
  private stagnantSec = 0;
  private bestDist = Infinity;
  private dismissedUntil = 0;
  private activeTier: 0 | 1 | 2 = 0;

  readonly THRESHOLD_TIER1 = 30;
  readonly THRESHOLD_TIER2 = 65;

  reset() {
    this.stagnantSec = 0;
    this.bestDist = Infinity;
    this.dismissedUntil = 0;
    this.activeTier = 0;
  }

  dismiss(cooldownSec = 45) {
    this.activeTier = 0;
    this.dismissedUntil = this.stagnantSec + cooldownSec;
  }

  /** Retorna segundos acumulados de estagnação no objetivo atual (para diagnóstico). */
  get stagnationSeconds(): number {
    return this.stagnantSec;
  }

  /** Retorna o nível atual da dica ativa (0 = oculta, 1 = 30s+, 2 = 65s+). */
  get tier(): 0 | 1 | 2 {
    return this.activeTier;
  }

  update(params: {
    dt: number;
    isPlaying: boolean;
    chapterDone: boolean;
    objectiveId: string;
    objectiveTitle: string;
    playerX: number;
    playerZ: number;
    targetX?: number;
    targetZ?: number;
    touchActive: boolean;
  }): ActiveContextHint | null {
    if (params.chapterDone) {
      this.reset();
      return null;
    }

    if (params.objectiveId !== this.lastObjectiveId) {
      this.lastObjectiveId = params.objectiveId;
      this.reset();
    }

    if (!params.isPlaying) return null;

    const hasTarget = params.targetX !== undefined && params.targetZ !== undefined;
    const dist = hasTarget ? Math.hypot(params.targetX! - params.playerX, params.targetZ! - params.playerZ) : null;

    // Se o jogador se aproximou significativamente do objetivo (> 18 m de progresso real), reinicia a contagem
    if (dist !== null) {
      if (this.bestDist === Infinity) {
        this.bestDist = dist;
      } else if (dist < this.bestDist - 18) {
        this.bestDist = dist;
        this.stagnantSec = 0;
        this.activeTier = 0;
        this.dismissedUntil = 0;
        return null;
      }
    }

    this.stagnantSec += params.dt;

    if (this.stagnantSec < this.THRESHOLD_TIER1 || this.stagnantSec < this.dismissedUntil) {
      return null;
    }

    const spec = HINTS[params.objectiveId];
    const tier: 1 | 2 = this.stagnantSec >= this.THRESHOLD_TIER2 ? 2 : 1;
    this.activeTier = tier;
    const text = spec
      ? (params.touchActive ? (tier === 2 ? spec.tier2.touch : spec.tier1.touch) : (tier === 2 ? spec.tier2.pc : spec.tier1.pc))
      : params.objectiveTitle;
    if (!text) return null;
    const dir = hasTarget ? directionLabel(params.targetX! - params.playerX, params.targetZ! - params.playerZ) : '';

    return {
      objectiveId: params.objectiveId,
      tier,
      title: tier === 2 ? `Guia de Ka · ${params.objectiveTitle}` : `Dica de Ka · ${params.objectiveTitle}`,
      text,
      distance: dist,
      direction: dir,
    };
  }
}
