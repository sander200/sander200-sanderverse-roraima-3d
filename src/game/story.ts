import type { DayPhase } from '../world/weather';
import type { SaveData } from './state';
import arcs from '../data/arcs.json';
import { tx } from '../i18n';

function A(id: string, path: string, fallback: string) {
  return tx(`arc.${id}.${path}`, fallback);
}

export type Mood = 'happy' | 'worried' | 'angry' | 'tired' | 'sad';

interface OptionDef {
  id: string;
  label: string;
  mood?: Mood;
  bond?: number;
  nature?: number;
  pemon?: number;
  kai?: number;
  flag?: string;
  refuse?: Mood[];
  refuseLine?: string;
  needFlag?: string;
}

interface StepDef {
  kind: 'talk' | 'choice' | 'place' | 'flag' | 'clues' | 'kai';
  text: string;
  line?: string;
  prompt?: string;
  place?: string;
  flag?: string;
  need?: number;
  mood?: Mood;
  bond?: number;
  nature?: number;
  pemon?: number;
  kai?: number;
  flagSet?: string;
  secret?: boolean;
  clueHint?: string;
  options?: OptionDef[];
}

interface CastDef {
  id: string;
  name: string;
  startMood: Mood;
  bond: number;
  worry: string;
  secret: string;
  lines: Record<Mood, string>;
  steps: StepDef[];
}

const CAST = arcs.cast as CastDef[];
const BY_ID = new Map(CAST.map(c => [c.id, c]));

const ROUTINE: Record<DayPhase, { act: string; dx: number; dz: number }> = {
  amanecer: { act: 'cozinha', dx: 1.6, dz: 1.1 },
  manana: { act: 'trabalha', dx: 0, dz: 0 },
  mediodia: { act: 'conversa', dx: 2.1, dz: 1.3 },
  tarde: { act: 'pesca', dx: -2.4, dz: -3.2 },
  atardecer: { act: 'descansa', dx: 0.8, dz: 0.4 },
  crepusculo: { act: 'descansa', dx: 0.2, dz: 0.2 },
};

const TINT: Record<Mood, number> = {
  happy: 0xfff4e4,
  worried: 0xd5e4f6,
  angry: 0xf0c2b8,
  tired: 0xc9c9d4,
  sad: 0xc5d0e4,
};

const ICON: Record<Mood, string> = {
  happy: '🙂',
  worried: '😟',
  angry: '😠',
  tired: '😴',
  sad: '😢',
};

export interface Meters { nature: number; pemon: number; kai: number }

export interface StorySave {
  moods: Record<string, Mood>;
  bonds: Record<string, number>;
  arcAt: Record<string, number>;
  meters: Meters;
  boysClues: string[];
  boysEnd: string;
  chapterEnd: string;
  secrets: string[];
}

function bag(save: SaveData): StorySave {
  const s = save as SaveData & { story?: StorySave };
  if (!s.story) {
    const moods: Record<string, Mood> = {};
    const bonds: Record<string, number> = {};
    const arcAt: Record<string, number> = {};
    for (const c of CAST) {
      moods[c.id] = c.startMood;
      bonds[c.id] = c.bond;
      arcAt[c.id] = 0;
    }
    s.story = {
      moods, bonds, arcAt,
      meters: { nature: 62, pemon: 50, kai: 42 },
      boysClues: [],
      boysEnd: '',
      chapterEnd: '',
      secrets: [],
    };
  }
  s.story.meters ??= { nature: 62, pemon: 50, kai: 42 };
  s.story.boysClues ??= [];
  s.story.secrets ??= [];
  return s.story;
}

const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));

export function ensureStory(save: SaveData) { bag(save); }

export function moodOf(save: SaveData, id: string): Mood {
  return bag(save).moods[id] ?? 'worried';
}

export function iconFor(m: Mood) { return ICON[m]; }
export function tintFor(m: Mood) { return TINT[m]; }

export function routineFor(phase: DayPhase, id: string) {
  const r = ROUTINE[phase] ?? ROUTINE.manana;
  const far = id === 'ramon' || id === 'meninos' || id === 'sander';
  return { act: r.act, dx: far ? r.dx * 0.25 : r.dx, dz: far ? r.dz * 0.25 : r.dz };
}

export function scareMul(save: SaveData) {
  return bag(save).meters.nature < 42 ? 1.85 : 1;
}

export function aggroOf(save: SaveData) {
  const m = bag(save).meters.nature;
  return m < 35 ? 1.7 : m < 50 ? 1.25 : 1;
}

export function kaiHelps(save: SaveData) {
  const st = bag(save);
  const mood = st.moods.kai;
  if (mood === 'tired' || mood === 'sad') return false;
  return (st.meters.kai >= 35) && (st.bonds.kai ?? 0) >= 30;
}

export function groupSlow(save: SaveData) {
  return !!save.flags.grupoLento || moodOf(save, 'nayara') === 'tired' && !!save.flags.guia;
}

function shift(save: SaveData, part: Partial<Meters>, id?: string, mood?: Mood, bond?: number) {
  const st = bag(save);
  if (part.nature) st.meters.nature = clamp(st.meters.nature + part.nature);
  if (part.pemon) st.meters.pemon = clamp(st.meters.pemon + part.pemon);
  if (part.kai) st.meters.kai = clamp(st.meters.kai + part.kai);
  if (id && mood) st.moods[id] = mood;
  if (id && bond) st.bonds[id] = clamp((st.bonds[id] ?? 40) + bond);
  if (st.meters.nature < 40 && st.moods.ramon !== 'angry') st.moods.ramon = 'angry';
}

function step(save: SaveData, id: string): StepDef | null {
  const def = BY_ID.get(id);
  if (!def) return null;
  const at = bag(save).arcAt[id] ?? 0;
  return def.steps[at] ?? null;
}

export function tickStory(save: SaveData) {
  for (let n = 0; n < 8; n++) {
    let moved = false;
    for (const c of CAST) {
      const cur = step(save, c.id);
      if (cur?.kind === 'flag' && cur.flag && save.flags[cur.flag]) {
        advance(save, c.id);
        moved = true;
      }
    }
    if (!moved) break;
  }
}

function advance(save: SaveData, id: string) {
  const def = BY_ID.get(id);
  if (!def) return;
  const st = bag(save);
  st.arcAt[id] = Math.min(def.steps.length, (st.arcAt[id] ?? 0) + 1);
  closeIfReady(save);
}

function applyStepMood(save: SaveData, id: string, s: StepDef) {
  shift(save, { nature: s.nature, pemon: s.pemon, kai: s.kai }, id, s.mood, s.bond);
  if (s.flag) save.flags[s.flag] = true;
  if (s.secret) {
    const st = bag(save);
    if (!st.secrets.includes(id)) st.secrets.push(id);
  }
}

export function onTalk(save: SaveData, id: string): { who: string; text: string; choice: boolean; options: { id: string; label: string }[]; voiceId: string } {
  const def = BY_ID.get(id);
  if (!def) return { who: id, text: '', choice: false, options: [], voiceId: id };
  const st = bag(save);
  const cur = step(save, id);
  const mood = st.moods[id] ?? def.startMood;
  const at = st.arcAt[id] ?? 0;
  if (cur?.kind === 'choice' && cur.options) {
    return {
      who: def.name,
      text: A(id, `prompt.${at}`, cur.prompt ?? cur.text),
      choice: true,
      voiceId: `${id}.c${at}`,
      options: cur.options.map(o => ({ id: o.id, label: A(id, `opt.${at}.${o.id}`, o.label) })),
    };
  }
  if (cur?.kind === 'talk') {
    applyStepMood(save, id, cur);
    advance(save, id);
    const secret = st.secrets.includes(id) ? ` ${A(id, 'secret', def.secret)}` : '';
    const said = A(id, `say.${at}`, cur.line ?? def.lines[mood]);
    return { who: def.name, text: `${said}${secret}`, choice: false, options: [], voiceId: `${id}.s${at}` };
  }
  if (cur?.kind === 'kai') {
    return { who: def.name, text: A(id, `lines.${mood}`, def.lines[mood]), choice: false, options: [], voiceId: `${id}.m.${mood}` };
  }
  return { who: def.name, text: A(id, `lines.${mood}`, def.lines[mood]), choice: false, options: [], voiceId: `${id}.m.${mood}` };
}

export function choose(save: SaveData, id: string, optionId: string): { text: string; refused: boolean; voiceId?: string } {
  const def = BY_ID.get(id);
  const cur = step(save, id);
  if (!def || cur?.kind !== 'choice' || !cur.options) return { text: '', refused: true, voiceId: undefined };
  const opt = cur.options.find(o => o.id === optionId);
  if (!opt) return { text: '', refused: true };
  const mood = moodOf(save, id);
  if (opt.needFlag && !save.flags[opt.needFlag]) {
    return { text: tx('arc.needRiver', 'Esse caminho pede alguém que conheça o rio. Ainda não.'), refused: true, voiceId: 'narrator.needRiver' };
  }
  if (opt.refuse?.includes(mood)) {
    shift(save, {}, id, mood, -2);
    return { text: A(id, `refuse.${opt.id}`, opt.refuseLine ?? `${def.name} recusa.`), refused: true, voiceId: `${id}.r.${opt.id}` };
  }
  if (id === 'ramon' && bag(save).meters.nature < 38 && opt.id === 'escutar') {
    return { text: tx('arc.ramon.blocked', 'Ramón balança a cabeça. A pedra foi apertada. Hoje ele não ajuda.'), refused: true, voiceId: 'ramon.blocked' };
  }
  shift(save, { nature: opt.nature, pemon: opt.pemon, kai: opt.kai }, id, opt.mood, opt.bond);
  if (opt.flag) save.flags[opt.flag] = true;
  if (id === 'meninos') save.flags.boysChoice = opt.id;
  if (opt.flag === 'pedraMarcada' || opt.flag === 'ganancia') save.flags.naturezaFerida = true;
  const at = bag(save).arcAt[id] ?? 0;
  const label = A(id, `opt.${at}.${opt.id}`, opt.label);
  advance(save, id);
  syncBoysFrom(save, id, opt.id);
  const slow = opt.flag === 'grupoLento' || (opt.mood === 'tired' && opt.flag === 'guia');
  if (slow) save.flags.grupoLento = true;
  return { text: `${def.name}: ${label}.`, refused: false };
}

function syncBoysFrom(save: SaveData, id: string, optionId: string) {
  if (id !== 'meninos') {
    if (optionId === 'junto') save.flags.guia = true;
    return;
  }
  save.flags.boysChoice = optionId === 'guia' ? 'guia' : optionId === 'radio' ? 'radio' : 'solo';
}

export function onKaiPlay(save: SaveData) {
  const cur = step(save, 'kai');
  shift(save, { kai: 6 }, 'kai', 'happy', 6);
  if (cur?.kind === 'kai') advance(save, 'kai');
}

export function onPlace(save: SaveData, place: string): string | null {
  let note: string | null = null;
  for (const c of CAST) {
    const cur = step(save, c.id);
    if (cur?.kind === 'place' && cur.place === place) {
      const at = bag(save).arcAt[c.id] ?? 0;
      advance(save, c.id);
      note = A(c.id, `step.${at}`, cur.text);
    }
  }
  if (place === 'kavak') note = resolveBoys(save) ?? note;
  return note;
}

export function onClue(save: SaveData, clueId: string): string | null {
  const st = bag(save);
  if (st.boysClues.includes(clueId)) return null;
  st.boysClues.push(clueId);
  const cur = step(save, 'meninos');
  if (cur?.kind === 'clues' && st.boysClues.length >= (cur.need ?? 2)) advance(save, 'meninos');
  return tx(`arc.clue.${clueId}`, 'Uma pista dos meninos.');
}

export function onTrash(save: SaveData) {
  shift(save, { nature: 6, pemon: 4 }, 'luna', 'happy', 4);
  return 'Lixo recolhido. A margem fica mais leve.';
}

export function onHarm(save: SaveData, kind: 'rock' | 'plant' | 'crystal') {
  const hit = kind === 'crystal' ? 14 : kind === 'rock' ? 12 : 10;
  shift(save, { nature: -hit, pemon: -6 }, 'ramon', 'angry', -6);
  shift(save, {}, 'lucha', 'angry', -4);
  save.flags.naturezaFerida = true;
  if (kind === 'crystal') save.flags.cristal = 'tomado';
  const msg = {
    rock: 'A pedra fica marcada. Os bichos se afastam e Ramón fecha a ajuda.',
    plant: 'A planta sai com a raiz. O lugar guarda isso.',
    crystal: 'O cristal sai da pedra. Pesa na mochila e na confiança.',
  }[kind];
  return msg;
}

export function onTraveler(save: SaveData) {
  shift(save, { pemon: 10, nature: 2 }, 'caiman', 'happy', 4);
  save.flags.atalho = true;
  return 'O viajante mostra um atalho de volta à aldeia. A confiança sobe.';
}

type EncounterFx = {
  nature?: number;
  pemon?: number;
  flag?: string;
  garimpo?: boolean;
  ouviu?: boolean;
  hurt?: boolean;
  esperou?: boolean;
  who?: string;
  mood?: Mood;
  bond?: number;
};

/** Efeito de cada escolha de encontro. O texto fica no i18n. */
const ENCOUNTER_FX: Record<string, Record<string, EncounterFx>> = {
  lost: {
    a: { pemon: 6, nature: 2, flag: 'turistaGuiado', who: 'nayara', mood: 'happy', bond: 2 },
    b: { pemon: 3, ouviu: true, flag: 'rumorMeninos', who: 'krim', mood: 'worried', bond: 2 },
    c: { pemon: -3 },
  },
  photo: {
    a: { nature: 5, pemon: 3, flag: 'soFotos', who: 'luna', mood: 'happy', bond: 2 },
    b: { nature: 3, pemon: 2, flag: 'semDrone' },
    c: { nature: -4, who: 'lucha', mood: 'worried' },
  },
  pack: {
    a: { pemon: 4, nature: 2, flag: 'aguaAvisada' },
    b: { pemon: 2, ouviu: true, flag: 'rumorMeninos' },
    c: { pemon: -1 },
  },
  tour: {
    a: { pemon: 6, nature: 2, flag: 'pagoJusto', who: 'nayara', mood: 'happy', bond: 2 },
    b: { pemon: -5, who: 'nayara', mood: 'angry', bond: -3 },
    c: { ouviu: true, flag: 'rumorMeninos', pemon: 2 },
  },
  litter: {
    a: { nature: 8, pemon: 4, flag: 'lixoFalado', who: 'luna', mood: 'happy', bond: 2 },
    b: { nature: 6, pemon: 3, flag: 'lixoRecolhido' },
    c: { nature: -6, pemon: -2, who: 'lucha', mood: 'sad' },
  },
  worker: {
    a: { pemon: 4, flag: 'minerPreso', who: 'montiel', mood: 'worried', bond: 2 },
    b: { pemon: 5, nature: 6, garimpo: true, ouviu: true, flag: 'minerPreso' },
    c: { pemon: -3, nature: -2 },
  },
  boss: {
    a: { pemon: 6, nature: 4, flag: 'recusouSuborno', who: 'ramon', mood: 'happy', bond: 3 },
    b: { nature: -12, pemon: -8, flag: 'suborno', hurt: true, who: 'ramon', mood: 'angry', bond: -6 },
    c: { pemon: 4, nature: 4, garimpo: true, flag: 'denunciaGarimpo' },
  },
  check: {
    a: { pemon: 4, flag: 'acalmou', ouviu: true },
    b: { flag: 'evitouPosto' },
    c: { pemon: 6, flag: 'denunciaIrregular', who: 'montiel', mood: 'worried', bond: 2 },
  },
  extort: {
    a: { pemon: 6, flag: 'protegeuTurista', who: 'nayara', mood: 'happy', bond: 2 },
    b: { pemon: 4, flag: 'denunciaIrregular' },
    c: { pemon: -2, flag: 'cedeu' },
  },
  recruit: {
    a: { pemon: 4, flag: 'recusouGrupo', ouviu: true },
    b: { pemon: 3, ouviu: true, flag: 'rumorMeninos', who: 'krim', mood: 'worried', bond: 2 },
    c: { pemon: -1 },
  },
  weather: {
    a: { nature: 4, esperou: true, flag: 'esperouChuva', who: 'ernesto', mood: 'happy', bond: 2 },
    b: { nature: -2, flag: 'apressado' },
  },
  money: {
    a: { pemon: 4, flag: 'pagoJusto' },
    b: { pemon: -3 },
  },
  family: {
    a: { pemon: 3, who: 'ernesto', mood: 'happy', bond: 2 },
    b: { pemon: 2, ouviu: true, flag: 'rumorMeninos' },
  },
  football: {
    a: { pemon: 1 },
    b: { ouviu: true, flag: 'rumorMeninos', pemon: 2 },
  },
  food: {
    a: { pemon: 3, who: 'caiman', mood: 'happy', bond: 1 },
    b: { pemon: 1 },
  },
  rumor: {
    a: { ouviu: true, flag: 'rumorMeninos', pemon: 3, who: 'luna', mood: 'worried', bond: 2 },
    b: { pemon: -2 },
  },
  tourism: {
    a: { pemon: 4, nature: 3, flag: 'turismoConta' },
    b: { nature: -3, pemon: -2 },
  },
  pemon: {
    a: { pemon: 6, nature: 3, who: 'ramon', mood: 'happy', bond: 3 },
    b: { pemon: -2, who: 'ramon', mood: 'worried' },
  },
};

export function onEncounter(save: SaveData, id: string, choice: string): string {
  const fx = ENCOUNTER_FX[id]?.[choice];
  if (!fx) return tx(`enc.${id}.${choice}.line`);
  shift(save, { nature: fx.nature, pemon: fx.pemon }, fx.who, fx.mood, fx.bond);
  if (fx.flag) save.flags[fx.flag] = true;
  if (fx.garimpo) save.flags.garimpo = true;
  if (fx.ouviu) save.flags.ouviu = true;
  if (fx.hurt) save.flags.naturezaFerida = true;
  if (fx.esperou) save.flags.esperou = true;
  return tx(`enc.${id}.${choice}.line`);
}

function resolveBoys(save: SaveData): string {
  const st = bag(save);
  if (st.boysEnd) return st.boysEnd;
  const choice = String(save.flags.boysChoice ?? '');
  let end: string;
  if (choice === 'guia' || save.flags.guia) {
    shift(save, { pemon: 8, nature: 4 });
    st.moods.nayara = 'happy';
    st.moods.krim = 'happy';
    end = tx('end.com-guia', 'Os meninos estão sentados no canyon, inteiros, com fome. Nayara os chama pelo nome e vocês voltam juntos.');
    st.boysEnd = 'com-guia';
  } else if (choice === 'radio' || save.flags.garimpo) {
    shift(save, { pemon: 4, nature: 6 });
    st.moods.montiel = 'happy';
    st.moods.krim = 'worried';
    end = tx('end.radio', 'O posto chega primeiro. Os meninos estão bem, assustados. A denúncia das balsas fica, e o rio continua ferido.');
    st.boysEnd = 'radio';
  } else if (save.flags.apressado || save.flags.capotou) {
    shift(save, { pemon: -6 });
    st.moods.nayara = 'sad';
    st.moods.krim = 'sad';
    end = tx('end.tarde', 'Você chega tarde. A aldeia já os achou, inteiros. Ninguém se machucou. A casa demora a abrir a porta.');
    st.boysEnd = 'tarde';
  } else {
    shift(save, { pemon: 2, kai: save.flags.kaiBusca ? 6 : 0 });
    st.moods.sander = 'tired';
    end = tx('end.sozinho', 'Eles estão no fim do canyon, abraçados, sem um arranhão. Você os leva a pé. O Kai fareja o pano da mochila.');
    st.boysEnd = 'sozinho';
  }
  const cur = step(save, 'meninos');
  if (cur?.kind === 'place') advance(save, 'meninos');
  save.flags.boysEnd = st.boysEnd;
  closeIfReady(save);
  return end;
}

function closeIfReady(save: SaveData) {
  const st = bag(save);
  if (st.chapterEnd) return;
  const done = CAST.every(c => (st.arcAt[c.id] ?? 0) >= c.steps.length);
  if (!done || !st.boysEnd) return;
  if (st.meters.nature >= 60 && st.meters.pemon >= 58) {
    st.chapterEnd = 'escuta';
    st.moods.sander = 'happy';
  } else if (st.meters.nature < 40 || save.flags.naturezaFerida) {
    st.chapterEnd = 'duro';
    st.moods.sander = 'sad';
  } else if (save.flags.apressado || st.boysEnd === 'tarde') {
    st.chapterEnd = 'pressa';
    st.moods.sander = 'tired';
  } else {
    st.chapterEnd = 'misto';
  }
  save.flags.chapterEnd = st.chapterEnd;
}

export function endingLine(save: SaveData): string | null {
  const id = bag(save).chapterEnd;
  if (!id) return null;
  const map: Record<string, string> = {
    escuta: 'Capítulo fechado em escuta. Os meninos voltaram e o salto segue com o nome dele.',
    duro: 'Capítulo fechado duro. A aldeia acha os seus, mas a ajuda para por aqui.',
    pressa: 'Capítulo fechado na pressa. Ninguém se feriu. A porta da casa demora.',
    misto: 'Capítulo fechado no meio. A busca acaba, o rio ainda cobra.',
  };
  return map[id] ?? null;
}

export function currentFocus(save: SaveData): { id: string; text: string } | null {
  const st = bag(save);
  if (st.chapterEnd) return null;
  for (const c of CAST) {
    const at = st.arcAt[c.id] ?? 0;
    if (at < c.steps.length) return { id: c.id, text: A(c.id, `step.${at}`, c.steps[at].text) };
  }
  return null;
}

export function tracker(save: SaveData): { title: string; step: string; detail: string } {
  const st = bag(save);
  const title = tx('arc.chapter.title', arcs.chapter.title);
  if (st.chapterEnd) {
    return { title, step: endingLine(save) ?? 'Capítulo fechado.', detail: meterLine(st) };
  }
  let current: { name: string; text: string } | null = null;
  let done = 0;
  for (const c of CAST) {
    const at = st.arcAt[c.id] ?? 0;
    if (at >= c.steps.length) done++;
    else if (!current) current = { name: c.name, text: A(c.id, `step.${at}`, c.steps[at].text) };
  }
  const step = current ? `${current.name}: ${current.text}` : 'Os arcos desta capítulo estão feitos.';
  return { title, step, detail: `Arcos ${done}/${CAST.length} · ${meterLine(st)}` };
}

function meterLine(st: StorySave) {
  return `🌿 ${st.meters.nature}  🤝 ${st.meters.pemon}  🐕 ${st.meters.kai}`;
}

export function portraitMood(save: SaveData, id: string) {
  return { mood: moodOf(save, id), icon: ICON[moodOf(save, id)], tint: TINT[moodOf(save, id)] };
}

export function debugSetMood(save: SaveData, id: string, mood: Mood) {
  bag(save).moods[id] = mood;
}

export function debugAdvance(save: SaveData, id: string) {
  const cur = step(save, id);
  if (!cur) return;
  if (cur.kind === 'choice' && cur.options?.[0]) choose(save, id, cur.options[0].id);
  else if (cur.kind === 'flag' && cur.flag) { save.flags[cur.flag] = true; advance(save, id); }
  else if (cur.kind === 'clues') { onClue(save, 'bone'); onClue(save, 'pulseira'); }
  else advance(save, id);
}

export function openBoysChoice(save: SaveData) {
  const cur = step(save, 'meninos');
  return cur?.kind === 'choice';
}
