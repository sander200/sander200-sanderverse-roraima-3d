import { MAIN_MISSION } from '../data/content';

export interface JournalRecord {
  id: string;
  location: string;
  title: string;
  reflection: string;
  objectiveId: string;
  category?: 'mision' | 'poi';
  recordedAt: string;
}

export interface PhotoRecord {
  id: string;
  location: string;
  filterName: string;
  bokeh: number;
  dataUrl: string;
  takenAt: string;
}

export interface AchievementRecord {
  id: string;
  unlockedAt: string;
}

export type SnakeInjuryId = 'mapanare' | 'cascabel' | 'cuaima';

export interface SaveData {
  objective: number;
  gallery: string[];
  outfit: string;
  inventory: Record<string, number>;
  puzzleSolved: boolean;
  seen: string[];
  /** entradas del Diario de Ka registradas al completar objetivos y visitar lugares */
  journal: JournalRecord[];
  /** fotografías capturadas por el jugador en el Modo Foto */
  photos: PhotoRecord[];
  /** logros desbloqueados por narrativa, exploración y zonas secretas */
  achievements: AchievementRecord[];
  /** reliquias e pistas de arcos narrativos encontradas */
  relics: string[];
  /** pruebas de luz Mawari completadas */
  trials: string[];
  /** pontos de interesse (flora rara e formações rochosas) descobertos por proximidade no minimapa */
  discoveredPois: string[];
  /** pistas forenses del misterio de las muertes del Carrao */
  mysteryClues: string[];
  /** resolución del misterio de las muertes elegida por Sander */
  mysteryVerdict?: string;
  /** emboscadas de Caimán y desafíos tácticos superados */
  ambushesCleared: string[];
  /** decisiones del jugador: cambian eventos, actitudes, clima y rutas; se guardan para el Capítulo IV */
  flags: Record<string, string | number | boolean>;
  choices: { id: string; label: string }[];
  seed: number;
  /** 3 vidas valiosas — al morir regresa a la mitad del nivel anterior */
  lives: number;
  /** nivel actual de la aventura (1..4) */
  level: number;
  /** experiencia y nivel de habilidad RPG Pemón (aumenta margen y tiempo en minitarefas) */
  rpgXp: number;
  rpgSkillLevel: number;
  /** medidor de saciedad/hambre (0..100 — llegar a 0 causa muerte por hambre) */
  hunger: number;
  /** hasta 3 lesiones activas causadas por cobras (mapanare, cascabel, cuaima) */
  injuries: SnakeInjuryId[];
  /** conjuros de Doña Bárbara disipados */
  clearedCurses: string[];
  /** historial IA no repetitiva de minitarefas Pemón y acertijos */
  usedTasks: string[];
  usedRiddles: string[];
  /** frutas recogidas en el mundo (ancladas por semilla) */
  collectedFruits: string[];
  pos?: { x: number; z: number; yaw: number; canoe: { x: number; z: number; yaw: number; inside: boolean } };
}

const KEY = 'sanderverse-aventuras-monte-roraima:v1';

const DEFAULT_INVENTORY: Record<string, number> = {
  cantimplora: 0,
  agua: 0,
  machete: 1,
  linterna: 1,
  mapa: 1,
  cerbatana: 1,
  dardos: 3,
  humo: 2,
  antiveneno: 1,
  banana: 1,
  manga: 1,
  abacate: 1,
};

export function newSave(): SaveData {
  return {
    objective: 0,
    gallery: [],
    outfit: 'campo',
    inventory: { ...DEFAULT_INVENTORY },
    puzzleSolved: false,
    seen: [],
    journal: [],
    photos: [],
    achievements: [],
    relics: [],
    trials: [],
    discoveredPois: [],
    mysteryClues: [],
    ambushesCleared: [],
    flags: {},
    choices: [],
    seed: Math.floor(Math.random() * 1e9),
    lives: 3,
    level: 1,
    rpgXp: 0,
    rpgSkillLevel: 1,
    hunger: 100,
    injuries: [],
    clearedCurses: [],
    usedTasks: [],
    usedRiddles: [],
    collectedFruits: [],
  };
}
export function loadSave(): SaveData | null {
  try {
    const s = localStorage.getItem(KEY);
    if (!s) return null;
    const parsed = JSON.parse(s) as Partial<SaveData>;
    const base = newSave();
    return {
      ...base,
      ...parsed,
      inventory: { ...DEFAULT_INVENTORY, ...(parsed.inventory ?? {}) },
      injuries: Array.isArray(parsed.injuries) ? parsed.injuries : [],
      clearedCurses: Array.isArray(parsed.clearedCurses) ? parsed.clearedCurses : [],
      usedTasks: Array.isArray(parsed.usedTasks) ? parsed.usedTasks : [],
      usedRiddles: Array.isArray(parsed.usedRiddles) ? parsed.usedRiddles : [],
      collectedFruits: Array.isArray(parsed.collectedFruits) ? parsed.collectedFruits : [],
    };
  } catch {
    return null;
  }
}
export function writeSave(d: SaveData) { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch { /* sin almacenamiento */ } }
export function clearSave() { try { localStorage.removeItem(KEY); } catch { /* */ } }
export const objectiveId = (d: SaveData) => MAIN_MISSION.objectives[Math.min(d.objective, MAIN_MISSION.objectives.length - 1)].id;

const NEXT_KEY = 'sanderverse:capitulo4';
/** exporta las decisiones, el diario y los logros para la siguiente entrega */
export function exportForNextChapter(d: SaveData) {
  try {
    localStorage.setItem(
      NEXT_KEY,
      JSON.stringify({
        flags: d.flags,
        choices: d.choices,
        gallery: d.gallery,
        journal: d.journal,
        achievements: d.achievements,
        relics: d.relics,
        trials: d.trials,
        discoveredPois: d.discoveredPois,
        mysteryClues: d.mysteryClues,
        mysteryVerdict: d.mysteryVerdict,
        ambushesCleared: d.ambushesCleared,
        outfit: d.outfit,
        savedAt: new Date().toISOString(),
      }),
    );
  } catch { /* */ }
}
