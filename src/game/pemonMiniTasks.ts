import { i18n, type LocalizedTriple } from './i18n';
import type { SaveData } from './state';

export type PemonTaskType = 'zaranda' | 'string_seal' | 'blowgun' | 'tipiti' | 'riddle';

export interface MiniTaskResult {
  success: boolean;
  /** 0..1 quality score (mirrors Godot signal task_completed(success, quality)) */
  quality: number;
  taskType: PemonTaskType;
  contextId: string;
  isCurse: boolean;
}

export interface MiniTaskCallbacks {
  onComplete: (res: MiniTaskResult) => void;
  onNoiseAlert: (radius: number) => void;
  onZarandaHum: (speedNorm: number) => void;
  onTick: (urgent: boolean) => void;
  onBlowgunShot: () => void;
}

interface RiddleEntry {
  id: string;
  question: LocalizedTriple;
  options: LocalizedTriple[];
  answerIndex: number;
}

const PEMON_RIDDLES: RiddleEntry[] = [
  {
    id: 'riddle_tepuy_tree',
    question: {
      'es-VE': '«Antes de ser montaña de piedra, fui el árbol de todos los frutos del mundo. ¿Qué nombre me dieron los ancestros Pemón?»',
      'pt-BR': '«Antes de ser montanha de pedra, fui a árvore de todos os frutos do mundo. Que nome os ancestrais Pemón me deram?»',
      'en-US': '"Before becoming a stone mountain, I was the tree of all fruits in the world. What name did the Pemón ancestors give me?"',
    },
    options: [
      { 'es-VE': 'Wazacá, el Árbol de la Vida', 'pt-BR': 'Wazacá, a Árvore da Vida', 'en-US': 'Wazacá, the Tree of Life' },
      { 'es-VE': 'Caroní de Fuego', 'pt-BR': 'Caroní de Fogo', 'en-US': 'Caroní of Fire' },
      { 'es-VE': 'Mawari de Arena', 'pt-BR': 'Mawari de Areia', 'en-US': 'Mawari of Sand' },
    ],
    answerIndex: 0,
  },
  {
    id: 'riddle_barbara_root',
    question: {
      'es-VE': '«El conjuro de Doña Bárbara ata el agua y ciega al viajero. ¿Qué planta endémica del tepuy corta su hechizo sin dañar la selva?»',
      'pt-BR': '«O feitiço de Doña Bárbara prende a água e cega o viajante. Qual planta endêmica do tepui corta seu conjuro sem ferir a selva?»',
      'en-US': '"Doña Bárbara’s hex binds the water and blinds travelers. Which endemic tepui plant breaks her curse without harming the forest?"',
    },
    options: [
      { 'es-VE': 'Espina de oro minero', 'pt-BR': 'Espinho de ouro garimpeiro', 'en-US': 'Miner’s gold thorn' },
      { 'es-VE': 'Raíz Roja de Heliamphora', 'pt-BR': 'Raiz Vermelha de Heliamphora', 'en-US': 'Red Root of Heliamphora' },
      { 'es-VE': 'Ceniza de motor', 'pt-BR': 'Cinza de motor', 'en-US': 'Engine ash' },
    ],
    answerIndex: 1,
  },
  {
    id: 'riddle_kerepakupai',
    question: {
      'es-VE': '«Mi trueno se oye a kilómetros antes de verme caer desde el Auyantepuy. ¿Cuál es mi nombre verdadero en lengua Pemón?»',
      'pt-BR': '«Meu trovão ecoa a quilômetros antes de me ver cair do Auyantepuy. Qual é meu nome verdadeiro na língua Pemón?»',
      'en-US': '"My thunder echoes for miles before you see me plunge from Auyantepuy. What is my true Pemón name?"',
    },
    options: [
      { 'es-VE': 'Kerepakupai Vená', 'pt-BR': 'Kerepakupai Vená', 'en-US': 'Kerepakupai Vená' },
      { 'es-VE': 'Orinoco Bravo', 'pt-BR': 'Orinoco Bravo', 'en-US': 'Orinoco Bravo' },
      { 'es-VE': 'Aponwao Seco', 'pt-BR': 'Aponwao Seco', 'en-US': 'Dry Aponwao' },
    ],
    answerIndex: 0,
  },
  {
    id: 'riddle_snake_antidote',
    question: {
      'es-VE': '«Tres víboras guardan las trochas: Mapanare, Cascabel y Cuaima Piña. ¿Qué regla salva al caminante antes de pisar la maleza?»',
      'pt-BR': '«Três víboras guardam as trilhas: Mapanare, Cascavel e Cuaima Piña. Qual regra salva o viajante antes de pisar no mato?»',
      'en-US': '"Three vipers guard the trails: Mapanare, Rattlesnake, and Bushmaster. What rule saves a traveler before stepping into brush?"',
    },
    options: [
      { 'es-VE': 'Correr a ciegas gritando', 'pt-BR': 'Correr às cegas gritando', 'en-US': 'Sprint blindly while shouting' },
      { 'es-VE': 'Escuchar el silbido y usar cerbatana o rodeo sigiloso', 'pt-BR': 'Ouvir o sibilo e usar zarabatana ou desvio furtivo', 'en-US': 'Listen for the hiss and use blowgun or stealth detour' },
      { 'es-VE': 'Encender gasolina en el río', 'pt-BR': 'Acender gasolina no rio', 'en-US': 'Pour fuel in the river' },
    ],
    answerIndex: 1,
  },
  {
    id: 'riddle_tipiti',
    question: {
      'es-VE': '«Tejido de fibra vegetal que se estira para exprimir el veneno de la yuca amarga y volverla alimento. ¿Qué herramienta Pemón soy?»',
      'pt-BR': '«Trançado de fibra vegetal que se estica para espremer o veneno da mandioca brava e torná-la alimento. Qual ferramenta Pemón sou?»',
      'en-US': '"Woven from palm fiber, I stretch to squeeze venom from bitter cassava so it becomes food. Which Pemón tool am I?"',
    },
    options: [
      { 'es-VE': 'La Zaranda', 'pt-BR': 'A Zaranda', 'en-US': 'The Zaranda' },
      { 'es-VE': 'La Curiara', 'pt-BR': 'A Curiara', 'en-US': 'The Curiara' },
      { 'es-VE': 'El Tipití (Sebucán)', 'pt-BR': 'O Tipiti (Sebucán)', 'en-US': 'The Tipiti (Sebucán)' },
    ],
    answerIndex: 2,
  },
  {
    id: 'riddle_barbara_shadow',
    question: {
      'es-VE': '«Cuando Doña Bárbara siembra un sello morado en la sabana, el cronómetro corre. ¿Qué debilita su amarre al instante?»',
      'pt-BR': '«Quando Doña Bárbara planta um selo roxo na savana, o cronômetro corre. O que enfraquece seu amarre na hora?»',
      'en-US': '"When Doña Bárbara plants a violet hex seal on the savanna, the timer ticks. What breaks her binding immediately?"',
    },
    options: [
      { 'es-VE': 'Sellar el patrón espiritual Pemón sin ruido', 'pt-BR': 'Traçar o selo espiritual Pemón sem fazer ruído', 'en-US': 'Trace the Pemón spirit seal silently' },
      { 'es-VE': 'Disparar al aire', 'pt-BR': 'Atirar para o alto', 'en-US': 'Fire shots in the air' },
      { 'es-VE': 'Dormir junto al sello', 'pt-BR': 'Dormir ao lado do selo', 'en-US': 'Sleep next to the seal' },
    ],
    answerIndex: 0,
  },
];

const TASK_META: Record<PemonTaskType, { icon: string; title: LocalizedTriple; desc: LocalizedTriple }> = {
  zaranda: {
    icon: '🌀',
    title: {
      'es-VE': 'Zaranda Pemón (Giro Armónico)',
      'pt-BR': 'Zaranda Pemón (Giro Harmônico)',
      'en-US': 'Pemón Zaranda (Harmonic Spin)',
    },
    desc: {
      'es-VE': 'Toca rápido o desliza (o Espacio) para mantener el zumbido en la franja verde sin alertar enemigos.',
      'pt-BR': 'Toque rápido ou deslize (ou Espaço) para manter o zumbido na faixa verde sem alertar inimigos.',
      'en-US': 'Tap rapidly, swipe, or press Space to keep the gourd hum inside the green band without alerting enemies.',
    },
  },
  string_seal: {
    icon: '🧵',
    title: {
      'es-VE': 'Sello de Hilo Espiritual',
      'pt-BR': 'Selo de Fio Espiritual',
      'en-US': 'Spirit String Seal',
    },
    desc: {
      'es-VE': 'Arrastra sin soltar el dedo/ratón conectando los nodos 1 → 2 → 3 → 4 → 5 en orden.',
      'pt-BR': 'Arraste sem soltar o dedo/mouse conectando os nós 1 → 2 → 3 → 4 → 5 em ordem.',
      'en-US': 'Drag continuously without lifting pointer to connect nodes 1 → 2 → 3 → 4 → 5 in order.',
    },
  },
  blowgun: {
    icon: '🎯',
    title: {
      'es-VE': 'Cerbatana de Curare (Respiración)',
      'pt-BR': 'Zarabatana de Curare (Respiração)',
      'en-US': 'Curare Blowgun (Breath Aim)',
    },
    desc: {
      'es-VE': 'Suelta el dardo (clic o Espacio) justo cuando el cursor cruce la zona dorada de respiración (2 aciertos).',
      'pt-BR': 'Solte o dardo (clique ou Espaço) exatamente quando o cursor cruzar a zona dourada de respiração (2 acertos).',
      'en-US': 'Release the dart (click or Space) right as the reticle crosses the golden breath zone (2 clean shots).',
    },
  },
  tipiti: {
    icon: '🪢',
    title: {
      'es-VE': 'Extracción en Tipití (Tensión)',
      'pt-BR': 'Extração no Tipiti (Tensão)',
      'en-US': 'Tipiti Extraction (Tension)',
    },
    desc: {
      'es-VE': 'Mantén pulsado para llenar tensión hasta la zona dorada menguante y suelta antes de llegar a 100% (rompe la fibra).',
      'pt-BR': 'Segure para encher a tensão até a zona dourada que encolhe e solte antes de 100% (rompe a fibra).',
      'en-US': 'Hold to build tension inside the shrinking golden zone and release before 100% (snaps the fiber).',
    },
  },
  riddle: {
    icon: '🔮',
    title: {
      'es-VE': 'Acertijo Ancestral / Contra-Conjuro',
      'pt-BR': 'Enigma Ancestral / Contra-Feitiço',
      'en-US': 'Ancestral Riddle / Counter-Hex',
    },
    desc: {
      'es-VE': 'Responde antes de que acabe el tiempo. ¡Los enemigos siguen moviéndose en tiempo real!',
      'pt-BR': 'Responda antes que o tempo acabe. Os inimigos continuam se movendo em tempo real!',
      'en-US': 'Answer before time runs out. Enemies remain active in real time!',
    },
  },
};

const ALL_MECHANICS: PemonTaskType[] = ['zaranda', 'string_seal', 'blowgun', 'tipiti', 'riddle'];

/** IA Diretora Não-Repetitiva: escolhe sempre uma mecânica ainda não repetida neste ciclo. */
export function pickNonRepeatingTask(save: SaveData, preferCurse = false): PemonTaskType {
  const pool: PemonTaskType[] = preferCurse
    ? ['string_seal', 'riddle', 'zaranda', 'tipiti']
    : ALL_MECHANICS;
  const used = new Set(save.usedTasks ?? []);
  let remaining = pool.filter(t => !used.has(t));
  if (remaining.length === 0) {
    save.usedTasks = [];
    remaining = [...pool];
  }
  const idx = Math.floor(Math.random() * remaining.length);
  const chosen = remaining[idx];
  save.usedTasks = [...(save.usedTasks ?? []), chosen];
  return chosen;
}

function pickNonRepeatingRiddle(save: SaveData): RiddleEntry {
  const used = new Set(save.usedRiddles ?? []);
  let remaining = PEMON_RIDDLES.filter(r => !used.has(r.id));
  if (remaining.length === 0) {
    save.usedRiddles = [];
    remaining = [...PEMON_RIDDLES];
  }
  const chosen = remaining[Math.floor(Math.random() * remaining.length)];
  save.usedRiddles = [...(save.usedRiddles ?? []), chosen.id];
  return chosen;
}

/**
 * Overlay interativo em tempo real (SEM pausar o mundo 3D) para as 4 minitarefas Pemón + Acertijos.
 * Emite resultado com qualidade (0..1) e penalidade sonora quando o jogador falha.
 */
export class PemonMiniTaskOverlay {
  private host: HTMLElement;
  private cb: MiniTaskCallbacks;
  active = false;
  private taskType: PemonTaskType = 'zaranda';
  private contextId = '';
  private isCurse = false;
  private skillLevel = 1;
  private timeLeft = 14;
  private maxTime = 14;
  private lastTickWhole = -1;

  // Zaranda state
  private zarandaSpin = 0.25;
  private zarandaFill = 0;
  private zarandaHumCd = 0;
  private lastSwipeX: number | null = null;

  // String seal state
  private stringNodes: { x: number; y: number }[] = [];
  private stringProgress = 0;
  private stringDragging = false;
  private stringTrail: { x: number; y: number }[] = [];
  private stringCanvas: HTMLCanvasElement | null = null;

  // Blowgun state
  private blowgunPhase = 0;
  private blowgunHits = 0;
  private blowgunQualityAcc = 0;
  private blowgunCanvas: HTMLCanvasElement | null = null;

  // Tipiti state
  private tipitiTension = 0;
  private tipitiHolding = false;
  private tipitiZoneCenter = 0.68;
  private tipitiZoneHalf = 0.14;

  // DOM refs
  private timerEl: HTMLElement | null = null;
  private statusEl: HTMLElement | null = null;
  private barPrimaryEl: HTMLElement | null = null;
  private barSecondaryEl: HTMLElement | null = null;
  private zoneEl: HTMLElement | null = null;

  private boundKeyDown: (e: KeyboardEvent) => void;
  private boundKeyUp: (e: KeyboardEvent) => void;

  constructor(hostSelector: string, cb: MiniTaskCallbacks) {
    const el = document.querySelector<HTMLElement>(hostSelector);
    if (!el) throw new Error(`Missing mini-task host ${hostSelector}`);
    this.host = el;
    this.cb = cb;

    this.boundKeyDown = (e: KeyboardEvent) => this.onKeyDown(e);
    this.boundKeyUp = (e: KeyboardEvent) => this.onKeyUp(e);
    window.addEventListener('keydown', this.boundKeyDown);
    window.addEventListener('keyup', this.boundKeyUp);
  }

  start(save: SaveData, opts: { type?: PemonTaskType; contextId: string; isCurse?: boolean }) {
    if (this.active) return;
    this.active = true;
    this.contextId = opts.contextId;
    this.isCurse = !!opts.isCurse;
    this.skillLevel = Math.max(1, save.rpgSkillLevel ?? 1);
    this.taskType = opts.type ?? pickNonRepeatingTask(save, this.isCurse);

    // Progressão RPG Pemón: cada nível aumenta o tempo limite e a margem de acerto!
    const bonusTime = (this.skillLevel - 1) * 1.6;
    const baseTime = this.taskType === 'riddle' ? 16 : this.taskType === 'string_seal' ? 15 : 13.5;
    this.maxTime = baseTime + bonusTime;
    this.timeLeft = this.maxTime;
    this.lastTickWhole = Math.ceil(this.timeLeft);

    this.zarandaSpin = 0.25;
    this.zarandaFill = 0;
    this.zarandaHumCd = 0;
    this.lastSwipeX = null;

    this.stringProgress = 0;
    this.stringDragging = false;
    this.stringTrail = [];

    this.blowgunPhase = 0;
    this.blowgunHits = 0;
    this.blowgunQualityAcc = 0;

    this.tipitiTension = 0;
    this.tipitiHolding = false;
    this.tipitiZoneCenter = 0.64 + Math.random() * 0.14;
    this.tipitiZoneHalf = Math.min(0.20, 0.125 + (this.skillLevel - 1) * 0.018);

    this.render(save);
    this.host.hidden = false;

    const meta = TASK_META[this.taskType];
    i18n.speakLocalized(meta.title);
  }

  cancelSilent() {
    if (!this.active) return;
    this.active = false;
    this.host.hidden = true;
    this.host.innerHTML = '';
    this.stringCanvas = null;
    this.blowgunCanvas = null;
  }

  private finish(success: boolean, quality: number) {
    if (!this.active) return;
    const res: MiniTaskResult = {
      success,
      quality: Math.max(0, Math.min(1, quality)),
      taskType: this.taskType,
      contextId: this.contextId,
      isCurse: this.isCurse,
    };
    this.active = false;
    this.host.hidden = true;
    this.host.innerHTML = '';
    this.stringCanvas = null;
    this.blowgunCanvas = null;

    if (!success) {
      this.cb.onNoiseAlert(this.isCurse ? 36 : 28);
    }
    this.cb.onComplete(res);
  }

  update(dt: number) {
    if (!this.active) return;
    this.timeLeft -= dt;
    const whole = Math.ceil(this.timeLeft);
    if (whole !== this.lastTickWhole && whole > 0 && whole <= 6) {
      this.lastTickWhole = whole;
      this.cb.onTick(whole <= 3);
    }
    if (this.timerEl) {
      this.timerEl.textContent = `⏱ ${Math.max(0, this.timeLeft).toFixed(1)}s`;
      this.timerEl.classList.toggle('urgent', this.timeLeft <= 4.5);
    }
    if (this.timeLeft <= 0) {
      this.finish(false, 0);
      return;
    }

    if (this.taskType === 'zaranda') {
      this.zarandaSpin = Math.max(0, this.zarandaSpin - dt * 0.36);
      const minBand = Math.max(0.32, 0.44 - (this.skillLevel - 1) * 0.03);
      const maxBand = Math.min(0.92, 0.80 + (this.skillLevel - 1) * 0.025);
      const inZone = this.zarandaSpin >= minBand && this.zarandaSpin <= maxBand;
      if (inZone) {
        this.zarandaFill = Math.min(1, this.zarandaFill + dt * 0.31);
      } else if (this.zarandaSpin > maxBand) {
        // Giro excessivo gera zumbido alto e desestabiliza
        this.zarandaFill = Math.max(0, this.zarandaFill - dt * 0.08);
      }
      this.zarandaHumCd -= dt;
      if (this.zarandaSpin > 0.14 && this.zarandaHumCd <= 0) {
        this.cb.onZarandaHum(this.zarandaSpin);
        this.zarandaHumCd = Math.max(0.11, 0.32 - this.zarandaSpin * 0.18);
      }
      if (this.barPrimaryEl) this.barPrimaryEl.style.width = `${Math.round(this.zarandaSpin * 100)}%`;
      if (this.barSecondaryEl) this.barSecondaryEl.style.width = `${Math.round(this.zarandaFill * 100)}%`;
      if (this.statusEl) {
        this.statusEl.textContent = inZone
          ? i18n.pick({ 'es-VE': '✨ Resonancia armónica — ¡mantén el ritmo!', 'pt-BR': '✨ Ressonância harmônica — mantenha o ritmo!', 'en-US': '✨ Harmonic hum — keep the rhythm!' })
          : this.zarandaSpin < minBand
            ? i18n.pick({ 'es-VE': '⚡ Gira más rápido (clic / deslizar / Espacio)', 'pt-BR': '⚡ Gire mais rápido (clique / deslize / Espaço)', 'en-US': '⚡ Spin faster (tap / swipe / Space)' })
            : i18n.pick({ 'es-VE': '⚠️ ¡Demasiado fuerte! Baja el ritmo o harás ruido', 'pt-BR': '⚠️ Forte demais! Diminua ou fará barulho', 'en-US': '⚠️ Too fast! Slow down or it will draw attention' });
      }
      if (this.zarandaFill >= 1) {
        this.finish(true, Math.min(1, 0.65 + (this.timeLeft / this.maxTime) * 0.35));
      }
    } else if (this.taskType === 'blowgun') {
      const speed = Math.max(1.35, 2.05 - (this.skillLevel - 1) * 0.12);
      this.blowgunPhase += dt * speed;
      this.drawBlowgunCanvas();
    } else if (this.taskType === 'tipiti') {
      // Zona doce vai encolhendo levemente em tempo real
      this.tipitiZoneHalf = Math.max(0.06, this.tipitiZoneHalf - dt * 0.0055);
      if (this.tipitiHolding) {
        this.tipitiTension += dt * 0.44;
      } else {
        this.tipitiTension = Math.max(0, this.tipitiTension - dt * 0.18);
      }
      if (this.barPrimaryEl) this.barPrimaryEl.style.width = `${Math.min(100, Math.round(this.tipitiTension * 100))}%`;
      if (this.zoneEl) {
        const leftPct = Math.max(0, (this.tipitiZoneCenter - this.tipitiZoneHalf) * 100);
        const widthPct = Math.min(100 - leftPct, this.tipitiZoneHalf * 200);
        this.zoneEl.style.left = `${leftPct}%`;
        this.zoneEl.style.width = `${widthPct}%`;
      }
      if (this.tipitiTension >= 1.0) {
        // Fibra rompeu com estalo alto!
        this.finish(false, 0);
      }
    }
  }

  private onKeyDown(e: KeyboardEvent) {
    if (!this.active) return;
    if (e.code === 'Escape') {
      e.preventDefault();
      this.finish(false, 0);
      return;
    }
    if (e.code === 'Space') {
      e.preventDefault();
      if (this.taskType === 'zaranda') {
        this.impulseZaranda(0.16);
      } else if (this.taskType === 'blowgun') {
        this.fireBlowgunAttempt();
      } else if (this.taskType === 'tipiti') {
        this.tipitiHolding = true;
      }
    }
  }

  private onKeyUp(e: KeyboardEvent) {
    if (!this.active) return;
    if (e.code === 'Space' && this.taskType === 'tipiti' && this.tipitiHolding) {
      this.tipitiHolding = false;
      this.evaluateTipitiRelease();
    }
  }

  private impulseZaranda(amount: number) {
    this.zarandaSpin = Math.min(1, this.zarandaSpin + amount);
    this.cb.onZarandaHum(this.zarandaSpin);
  }

  private fireBlowgunAttempt() {
    const pos = 0.5 + 0.5 * Math.sin(this.blowgunPhase);
    const halfTol = Math.min(0.20, 0.115 + (this.skillLevel - 1) * 0.018);
    const err = Math.abs(pos - 0.5);
    this.cb.onBlowgunShot();
    if (err <= halfTol) {
      this.blowgunHits += 1;
      this.blowgunQualityAcc += 1 - err / halfTol;
      if (this.statusEl) {
        this.statusEl.textContent = i18n.pick({
          'es-VE': `🎯 ¡Tiro limpio (${this.blowgunHits}/2)!`,
          'pt-BR': `🎯 Disparo limpo (${this.blowgunHits}/2)!`,
          'en-US': `🎯 Clean shot (${this.blowgunHits}/2)!`,
        });
      }
      if (this.blowgunHits >= 2) {
        this.finish(true, Math.max(0.55, this.blowgunQualityAcc / 2));
      }
    } else {
      this.finish(false, 0);
    }
  }

  private evaluateTipitiRelease() {
    if (this.tipitiTension < 0.08) return;
    const err = Math.abs(this.tipitiTension - this.tipitiZoneCenter);
    if (err <= this.tipitiZoneHalf) {
      const qual = 1 - err / Math.max(0.01, this.tipitiZoneHalf);
      this.finish(true, Math.max(0.6, qual));
    } else {
      this.finish(false, 0);
    }
  }

  private render(save: SaveData) {
    const meta = TASK_META[this.taskType];
    const title = i18n.pick(meta.title);
    const desc = i18n.pick(meta.desc);
    const tensionTag = i18n.pick({
      'es-VE': 'TIEMPO REAL · ENEMIGOS ACTIVOS',
      'pt-BR': 'TEMPO REAL · INIMIGOS ATIVOS',
      'en-US': 'REAL TIME · ENEMIES ACTIVE',
    });
    const skillTag = i18n.pick({
      'es-VE': `Habilidad Pemón Nv.${this.skillLevel}`,
      'pt-BR': `Habilidade Pemón Nv.${this.skillLevel}`,
      'en-US': `Pemón Skill Lv.${this.skillLevel}`,
    });

    this.host.innerHTML = `
      <div class="pemon-card ${this.isCurse ? 'curse-mode' : ''}">
        <div class="pemon-head">
          <div class="pemon-title-wrap">
            <span class="pemon-ico">${meta.icon}</span>
            <div>
              <div class="pemon-kicker">${tensionTag} · ${skillTag}</div>
              <h3 class="pemon-title">${title}</h3>
            </div>
          </div>
          <div class="pemon-head-right">
            <span class="pemon-timer" id="pm-timer">⏱ ${this.timeLeft.toFixed(1)}s</span>
            <button type="button" class="pemon-abort" id="pm-abort" title="Cancelar (genera ruido)">✕</button>
          </div>
        </div>
        <p class="pemon-desc">${desc}</p>
        <div class="pemon-body" id="pm-body"></div>
        <div class="pemon-status" id="pm-status"></div>
      </div>
    `;

    this.timerEl = this.host.querySelector('#pm-timer');
    this.statusEl = this.host.querySelector('#pm-status');
    this.host.querySelector<HTMLButtonElement>('#pm-abort')?.addEventListener('click', () => this.finish(false, 0));

    const body = this.host.querySelector<HTMLElement>('#pm-body')!;

    if (this.taskType === 'zaranda') {
      const minBand = Math.round(Math.max(0.32, 0.44 - (this.skillLevel - 1) * 0.03) * 100);
      const maxBand = Math.round(Math.min(0.92, 0.80 + (this.skillLevel - 1) * 0.025) * 100);
      const tapLbl = i18n.pick({ 'es-VE': '🌀 GIRAR ZARANDA (Toca / Desliza / Espacio)', 'pt-BR': '🌀 GIRAR ZARANDA (Toque / Deslize / Espaço)', 'en-US': '🌀 SPIN ZARANDA (Tap / Swipe / Space)' });
      body.innerHTML = `
        <div class="pm-meter-label">${i18n.pick({ 'es-VE': 'Velocidad de giro (zona armónica verde)', 'pt-BR': 'Velocidade de giro (faixa harmônica verde)', 'en-US': 'Spin speed (green harmonic band)' })}</div>
        <div class="pm-track">
          <div class="pm-sweet-band" style="left:${minBand}%;width:${maxBand - minBand}%"></div>
          <div class="pm-fill spin" id="pm-bar-1" style="width:25%"></div>
        </div>
        <div class="pm-meter-label">${i18n.pick({ 'es-VE': 'Progreso del ritual', 'pt-BR': 'Progresso do ritual', 'en-US': 'Ritual progress' })}</div>
        <div class="pm-track"><div class="pm-fill progress" id="pm-bar-2" style="width:0%"></div></div>
        <button type="button" class="pm-action-btn" id="pm-zaranda-pad">${tapLbl}</button>
      `;
      this.barPrimaryEl = body.querySelector('#pm-bar-1');
      this.barSecondaryEl = body.querySelector('#pm-bar-2');
      const pad = body.querySelector<HTMLButtonElement>('#pm-zaranda-pad')!;
      pad.addEventListener('pointerdown', e => {
        e.stopPropagation();
        this.lastSwipeX = e.clientX;
        this.impulseZaranda(0.15);
      });
      pad.addEventListener('pointermove', e => {
        if (this.lastSwipeX === null || e.buttons === 0) return;
        const dx = Math.abs(e.clientX - this.lastSwipeX);
        if (dx > 22) {
          this.lastSwipeX = e.clientX;
          this.impulseZaranda(Math.min(0.18, dx * 0.0045));
        }
      });
      pad.addEventListener('pointerup', () => { this.lastSwipeX = null; });
    } else if (this.taskType === 'string_seal') {
      body.innerHTML = `<canvas id="pm-string-canvas" width="320" height="175" class="pm-canvas"></canvas>`;
      this.stringCanvas = body.querySelector<HTMLCanvasElement>('#pm-string-canvas')!;
      // Padrão de 5 nós espirituais Pemón (estrela/tepui) com pequena variação por tentativa
      const flip = Math.random() < 0.5 ? 1 : -1;
      this.stringNodes = [
        { x: 50, y: 138 },
        { x: 112, y: 42 },
        { x: 162 + flip * 10, y: 134 },
        { x: 214, y: 44 },
        { x: 274, y: 132 },
      ];
      this.setupStringCanvasEvents();
      this.drawStringCanvas();
    } else if (this.taskType === 'blowgun') {
      const fireLbl = i18n.pick({ 'es-VE': '🎯 SOPLAR DARDO (Clic / Espacio)', 'pt-BR': '🎯 SOPRAR DARDO (Clique / Espaço)', 'en-US': '🎯 BLOW DART (Click / Space)' });
      body.innerHTML = `
        <canvas id="pm-blowgun-canvas" width="320" height="115" class="pm-canvas"></canvas>
        <button type="button" class="pm-action-btn" id="pm-blowgun-fire">${fireLbl}</button>
      `;
      this.blowgunCanvas = body.querySelector<HTMLCanvasElement>('#pm-blowgun-canvas')!;
      body.querySelector<HTMLButtonElement>('#pm-blowgun-fire')?.addEventListener('pointerdown', e => {
        e.stopPropagation();
        this.fireBlowgunAttempt();
      });
      this.drawBlowgunCanvas();
    } else if (this.taskType === 'tipiti') {
      const holdLbl = i18n.pick({ 'es-VE': '🪢 MANTÉN PULSADO Y SUELTA EN LA ZONA DORADA', 'pt-BR': '🪢 SEGURE E SOLTE NA ZONA DOURADA', 'en-US': '🪢 HOLD & RELEASE INSIDE GOLDEN ZONE' });
      const leftPct = (this.tipitiZoneCenter - this.tipitiZoneHalf) * 100;
      const widthPct = this.tipitiZoneHalf * 200;
      body.innerHTML = `
        <div class="pm-track tipiti-track">
          <div class="pm-sweet-band gold" id="pm-tipiti-zone" style="left:${leftPct}%;width:${widthPct}%"></div>
          <div class="pm-fill tension" id="pm-bar-1" style="width:0%"></div>
        </div>
        <button type="button" class="pm-action-btn" id="pm-tipiti-btn">${holdLbl}</button>
      `;
      this.barPrimaryEl = body.querySelector('#pm-bar-1');
      this.zoneEl = body.querySelector('#pm-tipiti-zone');
      const btn = body.querySelector<HTMLButtonElement>('#pm-tipiti-btn')!;
      btn.addEventListener('pointerdown', e => {
        e.stopPropagation();
        this.tipitiHolding = true;
      });
      const release = () => {
        if (!this.tipitiHolding) return;
        this.tipitiHolding = false;
        this.evaluateTipitiRelease();
      };
      btn.addEventListener('pointerup', release);
      btn.addEventListener('pointerleave', release);
    } else if (this.taskType === 'riddle') {
      const riddle = pickNonRepeatingRiddle(save);
      const qText = i18n.pick(riddle.question);
      i18n.speakLocalized(riddle.question);
      body.innerHTML = `
        <div class="pm-riddle-q">${qText}</div>
        <div class="pm-riddle-opts">
          ${riddle.options.map((opt, idx) => `<button type="button" class="pm-riddle-opt" data-ridx="${idx}"><span>${idx + 1}</span> ${i18n.pick(opt)}</button>`).join('')}
        </div>
      `;
      body.querySelectorAll<HTMLButtonElement>('[data-ridx]').forEach(btn => {
        btn.addEventListener('click', e => {
          e.stopPropagation();
          const idx = Number(btn.dataset.ridx);
          if (idx === riddle.answerIndex) {
            this.finish(true, Math.min(1, 0.7 + (this.timeLeft / this.maxTime) * 0.3));
          } else {
            this.finish(false, 0);
          }
        });
      });
    }
  }

  private setupStringCanvasEvents() {
    const cv = this.stringCanvas;
    if (!cv) return;
    const hitRadius = Math.min(28, 20 + (this.skillLevel - 1) * 2.5);
    const getPt = (e: PointerEvent) => {
      const rect = cv.getBoundingClientRect();
      return {
        x: ((e.clientX - rect.left) / rect.width) * cv.width,
        y: ((e.clientY - rect.top) / rect.height) * cv.height,
      };
    };

    cv.addEventListener('pointerdown', e => {
      e.stopPropagation();
      const pt = getPt(e);
      const first = this.stringNodes[0];
      if (Math.hypot(pt.x - first.x, pt.y - first.y) <= hitRadius + 6) {
        this.stringDragging = true;
        this.stringProgress = 1;
        this.stringTrail = [first, pt];
        cv.setPointerCapture(e.pointerId);
        this.drawStringCanvas();
      } else {
        this.finish(false, 0);
      }
    });

    cv.addEventListener('pointermove', e => {
      if (!this.stringDragging || !this.active) return;
      const pt = getPt(e);
      this.stringTrail.push(pt);
      if (this.stringTrail.length > 140) this.stringTrail.shift();

      // Verifica se tocou o próximo nó correto
      const nextIdx = this.stringProgress;
      if (nextIdx < this.stringNodes.length) {
        const target = this.stringNodes[nextIdx];
        if (Math.hypot(pt.x - target.x, pt.y - target.y) <= hitRadius) {
          this.stringProgress += 1;
          this.cb.onTick(false);
          if (this.stringProgress >= this.stringNodes.length) {
            this.stringDragging = false;
            this.finish(true, Math.min(1, 0.68 + (this.timeLeft / this.maxTime) * 0.32));
            return;
          }
        } else {
          // Tocar um nó futuro fora de ordem quebra o selo espiritual
          for (let j = nextIdx + 1; j < this.stringNodes.length; j++) {
            const wrong = this.stringNodes[j];
            if (Math.hypot(pt.x - wrong.x, pt.y - wrong.y) <= hitRadius * 0.65) {
              this.stringDragging = false;
              this.finish(false, 0);
              return;
            }
          }
        }
      }
      this.drawStringCanvas();
    });

    const liftFail = () => {
      if (!this.stringDragging || !this.active) return;
      this.stringDragging = false;
      if (this.stringProgress < this.stringNodes.length) {
        this.finish(false, 0);
      }
    };
    cv.addEventListener('pointerup', liftFail);
    cv.addEventListener('pointercancel', liftFail);
  }

  private drawStringCanvas() {
    const cv = this.stringCanvas;
    if (!cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, cv.width, cv.height);

    // Fundo obsidian com guia pontilhada
    ctx.fillStyle = '#0e1419';
    ctx.fillRect(0, 0, cv.width, cv.height);

    ctx.strokeStyle = 'rgba(243, 215, 154, 0.28)';
    ctx.setLineDash([5, 5]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    this.stringNodes.forEach((n, i) => {
      if (i === 0) ctx.moveTo(n.x, n.y);
      else ctx.lineTo(n.x, n.y);
    });
    ctx.stroke();
    ctx.setLineDash([]);

    // Traço ativo do jogador
    if (this.stringTrail.length > 1) {
      ctx.strokeStyle = this.isCurse ? '#d88aff' : '#65f5b0';
      ctx.lineWidth = 3.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      this.stringTrail.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.stroke();
    }

    // Nós espirituais numerados
    this.stringNodes.forEach((n, idx) => {
      const done = idx < this.stringProgress;
      const next = idx === this.stringProgress;
      ctx.beginPath();
      ctx.arc(n.x, n.y, next ? 16 : 13, 0, Math.PI * 2);
      ctx.fillStyle = done ? '#38c97a' : next ? '#f3b74d' : '#26323e';
      ctx.fill();
      ctx.strokeStyle = done ? '#c5ffe0' : next ? '#fff3cc' : '#7b8c9d';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = done || next ? '#0c1014' : '#e6eef5';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(idx + 1), n.x, n.y);
    });
  }

  private drawBlowgunCanvas() {
    const cv = this.blowgunCanvas;
    if (!cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    const w = cv.width;
    const h = cv.height;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#0e1419';
    ctx.fillRect(0, 0, w, h);

    // Curva de respiração (Path2D senoidal)
    ctx.strokeStyle = 'rgba(130, 210, 235, 0.35)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let x = 16; x <= w - 16; x += 4) {
      const u = (x - 16) / (w - 32);
      const y = h * 0.5 + Math.sin(u * Math.PI * 2) * 26;
      if (x === 16) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Zona dourada central de precisão
    const halfTol = Math.min(0.20, 0.115 + (this.skillLevel - 1) * 0.018);
    const zx0 = 16 + (0.5 - halfTol) * (w - 32);
    const zw = halfTol * 2 * (w - 32);
    ctx.fillStyle = 'rgba(243, 195, 76, 0.26)';
    ctx.fillRect(zx0, 12, zw, h - 24);
    ctx.strokeStyle = '#f3c34c';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(zx0, 12, zw, h - 24);

    // Cursor de respiração (PathFollow2D)
    const u = 0.5 + 0.5 * Math.sin(this.blowgunPhase);
    const cx = 16 + u * (w - 32);
    const cy = h * 0.5 + Math.sin(u * Math.PI * 2) * 26;
    const inSweet = Math.abs(u - 0.5) <= halfTol;

    ctx.beginPath();
    ctx.arc(cx, cy, 10, 0, Math.PI * 2);
    ctx.fillStyle = inSweet ? '#66f59e' : '#f26a5b';
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Contador de acertos
    ctx.fillStyle = '#e7edf2';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText(`🎯 ${this.blowgunHits}/2`, 14, 22);
  }
}
