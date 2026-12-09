// Sistema de internacionalización (escritura + audio/narración)
// Idiomas soportados: Español (Venezuela) [es-VE], Português [pt-BR], English [en-US]

export type LangCode = 'es-VE' | 'pt-BR' | 'en-US';

export const LANG_OPTIONS: { code: LangCode; label: string; short: string; speechPrefixes: string[] }[] = [
  { code: 'es-VE', label: 'Español (Venezuela)', short: 'ES-VE', speechPrefixes: ['es-VE', 'es-419', 'es-CO', 'es-MX', 'es-ES', 'es'] },
  { code: 'pt-BR', label: 'Português', short: 'PT', speechPrefixes: ['pt-BR', 'pt-PT', 'pt'] },
  { code: 'en-US', label: 'English', short: 'EN', speechPrefixes: ['en-US', 'en-GB', 'en'] },
];

const TEXT_LANG_KEY = 'sanderverse:lang:text';
const AUDIO_LANG_KEY = 'sanderverse:lang:audio';
const VOICE_ON_KEY = 'sanderverse:lang:voice';

export interface LocalizedStrings {
  tagline: string;
  chapter: string;
  startBtn: string;
  continueBtn: string;
  diaryBtn: string;
  postcardsBtn: string;
  downloadGodotBtn: string;
  controlsBtn: string;
  creditsBtn: string;
  installBtn: string;
  pauseTitle: string;
  resumeBtn: string;
  galleryBagBtn: string;
  sensitivity: string;
  volume: string;
  musicOn: string;
  musicOff: string;
  graphicsHigh: string;
  graphicsLow: string;
  resetBtn: string;
  mainMenuBtn: string;
  settingsLangTitle: string;
  textLangLabel: string;
  audioLangLabel: string;
  voiceLabel: string;
  voiceOn: string;
  voiceOff: string;
  voiceTestBtn: string;
  voiceSample: string;
  tabGaleria: string;
  tabDiario: string;
  tabLogros: string;
  tabMochila: string;
  tabVestimentas: string;
  tabMapa: string;
  tabControles: string;
  achUnlockedKicker: string;
  achSectionTitle: string;
  achUnlockedCount: string;
  achStoredLocally: string;
  achSecretHint: string;
  achCompleted: string;
  bagTitle: string;
  bagSubtitle: string;
  bagFilterAll: string;
  bagFilterFlora: string;
  bagFilterFauna: string;
  bagFilterGear: string;
  bagFilterRelics: string;
  bagSpecimensHeading: string;
  bagGearHeading: string;
  bagRelicsHeading: string;
  bagFound: string;
  bagUndiscovered: string;
  bagHabitat: string;
  bagAltitude: string;
  bagEcology: string;
  bagPemonNote: string;
  bagListenBtn: string;
  bagInspectHint: string;
  bagCloseDetail: string;
  weatherClear: string;
  weatherTropicalRain: string;
  weatherMountainRain: string;
  weatherSummitFog: string;
  weatherDenseFog: string;
  weatherStormCrystal: string;
  weatherMistClearing: string;
  weatherEventBadgeRain: string;
  weatherEventBadgeFog: string;
  weatherEventBadgeClear: string;
  dialogueHintTouch: string;
  dialogueHintPc: string;
  keysMove: string;
  keysRun: string;
  keysJump: string;
  keysAct: string;
  keysPulse: string;
  keysWater: string;
  keysDiary: string;
  keysPhoto: string;
  keysSky: string;
  keysPanel: string;
  keysScenes: string;
  scenesBtn: string;
  scenesTitle: string;
  photoCollapseHide: string;
  photoCollapseShow: string;
  photoCapture: string;
  photoExit: string;
  photoAperture: string;
  photoFocus: string;
  photoLens: string;
  photoHour: string;
  photoSharpness: string;
  photoContrast: string;
  photoAf: string;
  photoGrid: string;
  photoHint: string;
  creditsHtml: string;
  ctrlModeAuto: string;
  ctrlModeTouch: string;
  ctrlModeKeyboard: string;
  ctrlModePrefix: string;
  cyclePrefix: string;
  savedPhotoToast: string;
  achToastPrefix: string;
}

export const STRINGS: Record<LangCode, LocalizedStrings> = {
  'es-VE': {
    tagline: 'Una travesía por los tepuyes de Venezuela — la morada de los dioses.',
    chapter: 'Capítulo III — Kerepakupai Vená (Salto Ángel) · 100% 3D',
    startBtn: 'Comenzar travesía',
    continueBtn: 'Continuar',
    diaryBtn: 'Diario de Viaje',
    postcardsBtn: 'Postales Anime',
    downloadGodotBtn: '📦 Descargar Godot 4.5 (.zip)',
    controlsBtn: 'Controles',
    creditsBtn: 'Créditos',
    installBtn: '📲 Instalar App',
    pauseTitle: 'Pausa y Configuración',
    resumeBtn: 'Continuar',
    galleryBagBtn: 'Galería y Mochila',
    sensitivity: 'Sensibilidad',
    volume: 'Volumen',
    musicOn: 'Música: Sí',
    musicOff: 'Música: No',
    graphicsHigh: 'Gráficos: Alta',
    graphicsLow: 'Gráficos: Baja (rápido)',
    resetBtn: 'Reiniciar progreso',
    mainMenuBtn: 'Menú principal',
    settingsLangTitle: 'Idioma de Escritura y Audio',
    textLangLabel: 'Escritura (UI)',
    audioLangLabel: 'Audio / Voz',
    voiceLabel: 'Narración de voz',
    voiceOn: 'Voz: Sí',
    voiceOff: 'Voz: No',
    voiceTestBtn: '🔊 Probar voz',
    voiceSample: '¡Épale! Bienvenido al Parque Nacional Canaima y al majestuoso Monte Roraima.',
    tabGaleria: 'Galería',
    tabDiario: 'Diario de Viaje',
    tabLogros: 'Logros',
    tabMochila: 'Mochila',
    tabVestimentas: 'Vestimentas',
    tabMapa: 'Mapa',
    tabControles: 'Controles',
    achUnlockedKicker: '🏆 Logro desbloqueado',
    achSectionTitle: 'Logros de expedición',
    achUnlockedCount: 'desbloqueados',
    achStoredLocally: 'Guardados automáticamente en tu navegador (localStorage).',
    achSecretHint: 'Hito secreto por descubrir explorando Canaima y los tepuyes.',
    achCompleted: 'completado',
    bagTitle: 'Mochila de Expedición · Guía de Flora y Fauna',
    bagSubtitle: 'Inspecciona tus hallazgos botánicos, fauna endémica de los tepuyes, equipo y reliquias.',
    bagFilterAll: 'Todo',
    bagFilterFlora: '🌿 Flora',
    bagFilterFauna: '🦜 Fauna',
    bagFilterGear: '🎒 Equipo',
    bagFilterRelics: '🧭 Reliquias',
    bagSpecimensHeading: 'Coleccionables · Flora y Fauna de los Tepuyes',
    bagGearHeading: 'Equipo de Campo',
    bagRelicsHeading: 'Reliquias y Pistas de los Arcos',
    bagFound: 'Registrado en mochila',
    bagUndiscovered: 'Aún sin encontrar · Explora los tepuyes para registrarlo.',
    bagHabitat: 'Hábitat',
    bagAltitude: 'Altitud',
    bagEcology: 'Descripción científica',
    bagPemonNote: 'Sabiduría Pemón y conservación',
    bagListenBtn: '🔊 Escuchar ficha',
    bagInspectHint: 'Haz clic en cualquier hallazgo para abrir su ficha completa.',
    bagCloseDetail: 'Cerrar ficha',
    weatherClear: '☀️ Cielo despejado sobre el Monte Roraima y la Gran Sabana.',
    weatherTropicalRain: '🌧️ ¡Aguacero tropical repentino! La visibilidad baja y la selva retumba.',
    weatherMountainRain: '🌦️ Llovizna de montaña descendiendo por las paredes del tepuy.',
    weatherSummitFog: '🌫️ Neblina densa envuelve las cumbres del Roraima: visibilidad reducida.',
    weatherDenseFog: '🌫️ Banco de niebla espesa cruza el valle del Carrao.',
    weatherStormCrystal: '⛈️ ¡Tormenta eléctrica! El cristal atrae los relámpagos.',
    weatherMistClearing: '🌤️ La bruma se disipa dejando ver los acantilados de arenisca.',
    weatherEventBadgeRain: '🌧️ Lluvia tropical',
    weatherEventBadgeFog: '🌫️ Neblina densa',
    weatherEventBadgeClear: '☀️ Cielo limpio',
    dialogueHintTouch: 'Toca aquí o ✋ para continuar',
    dialogueHintPc: 'E / Espacio / clic para continuar',
    keysMove: 'Mover',
    keysRun: 'Correr',
    keysJump: 'Saltar',
    keysAct: 'Acción',
    keysPulse: 'Pulso',
    keysWater: 'Agua',
    keysDiary: 'Diario',
    keysPhoto: 'Foto',
    keysSky: 'Cielo',
    keysPanel: 'Mochila',
    keysScenes: 'Escenarios',
    scenesBtn: '📍 Escenarios',
    scenesTitle: 'Escenarios de Canaima y Roraima',
    photoCollapseHide: '▾ Ocultar cámara cinematográfica',
    photoCollapseShow: '▴ Mostrar cámara cinematográfica',
    photoCapture: '📷 Capturar',
    photoExit: 'Salir (P)',
    photoAperture: 'Apertura',
    photoFocus: 'Enfoque',
    photoLens: 'Lente',
    photoHour: 'Hora 24h',
    photoSharpness: 'Nitidez',
    photoContrast: 'Contraste',
    photoAf: 'AF Sujeto',
    photoGrid: 'Tercios',
    photoHint: 'WASD/QE mover cámara · Arrastrar para encuadrar · C capturar · P salir',
    creditsHtml: 'Concepto y protagonista: <b>Sander</b>.<br>Versión 100% 3D optimizada para Web, móvil e iPhone (PWA) con Three.js + Vite + TypeScript.<br>Inspirado en la geografía real del Parque Nacional Canaima, el Monte Roraima y la cultura pemón de Venezuela.',
    ctrlModeAuto: 'Automático',
    ctrlModeTouch: 'Táctil (móvil)',
    ctrlModeKeyboard: 'Teclado (PC)',
    ctrlModePrefix: 'Controles',
    cyclePrefix: 'Ciclo 24h',
    savedPhotoToast: '📷 Foto guardada en la Galería',
    achToastPrefix: 'Logro desbloqueado:',
  },
  'pt-BR': {
    tagline: 'Uma travessia pelos tepuis da Venezuela — a morada dos deuses.',
    chapter: 'Capítulo III — Kerepakupai Vená (Salto Ángel) · 100% 3D',
    startBtn: 'Começar travessia',
    continueBtn: 'Continuar',
    diaryBtn: 'Diário de Viagem',
    postcardsBtn: 'Postais Anime',
    downloadGodotBtn: '📦 Baixar Godot 4.5 (.zip)',
    controlsBtn: 'Controles',
    creditsBtn: 'Créditos',
    installBtn: '📲 Instalar App',
    pauseTitle: 'Pausa e Configurações',
    resumeBtn: 'Continuar',
    galleryBagBtn: 'Galeria e Mochila',
    sensitivity: 'Sensibilidade',
    volume: 'Volume',
    musicOn: 'Música: Sim',
    musicOff: 'Música: Não',
    graphicsHigh: 'Gráficos: Alta',
    graphicsLow: 'Gráficos: Baixa (rápido)',
    resetBtn: 'Reiniciar progresso',
    mainMenuBtn: 'Menu principal',
    settingsLangTitle: 'Idioma de Escrita e Áudio',
    textLangLabel: 'Escrita (UI)',
    audioLangLabel: 'Áudio / Voz',
    voiceLabel: 'Narração por voz',
    voiceOn: 'Voz: Sim',
    voiceOff: 'Voz: Não',
    voiceTestBtn: '🔊 Testar voz',
    voiceSample: 'Bem-vindo ao Parque Nacional Canaima e ao majestoso Monte Roraima.',
    tabGaleria: 'Galeria',
    tabDiario: 'Diário de Viagem',
    tabLogros: 'Conquistas',
    tabMochila: 'Mochila',
    tabVestimentas: 'Vestimentas',
    tabMapa: 'Mapa',
    tabControles: 'Controles',
    achUnlockedKicker: '🏆 Conquista desbloqueada',
    achSectionTitle: 'Conquistas da expedição',
    achUnlockedCount: 'desbloqueadas',
    achStoredLocally: 'Salvas automaticamente no seu navegador (localStorage).',
    achSecretHint: 'Marco secreto para descobrir explorando Canaima e os tepuis.',
    achCompleted: 'concluída',
    bagTitle: 'Mochila de Expedição · Guia de Flora e Fauna',
    bagSubtitle: 'Inspecione seus achados botânicos, fauna endêmica dos tepuis, equipamento e relíquias.',
    bagFilterAll: 'Tudo',
    bagFilterFlora: '🌿 Flora',
    bagFilterFauna: '🦜 Fauna',
    bagFilterGear: '🎒 Equipamento',
    bagFilterRelics: '🧭 Relíquias',
    bagSpecimensHeading: 'Colecionáveis · Flora e Fauna dos Tepuis',
    bagGearHeading: 'Equipamento de Campo',
    bagRelicsHeading: 'Relíquias e Pistas dos Arcos',
    bagFound: 'Registrado na mochila',
    bagUndiscovered: 'Ainda não encontrado · Explore os tepuis para registrá-lo.',
    bagHabitat: 'Habitat',
    bagAltitude: 'Altitude',
    bagEcology: 'Descrição científica',
    bagPemonNote: 'Sabedoria Pemón e conservação',
    bagListenBtn: '🔊 Ouvir ficha',
    bagInspectHint: 'Clique em qualquer achado para abrir a ficha completa.',
    bagCloseDetail: 'Fechar ficha',
    weatherClear: '☀️ Céu limpo sobre o Monte Roraima e a Gran Sabana.',
    weatherTropicalRain: '🌧️ Chuva tropical repentina! A visibilidade cai e a selva ecoa.',
    weatherMountainRain: '🌦️ Chuva leve de montanha descendo pelas paredes do tepui.',
    weatherSummitFog: '🌫️ Neblina densa envolve os cumes do Roraima: visibilidade reduzida.',
    weatherDenseFog: '🌫️ Banco de neblina espessa atravessa o vale do Carrao.',
    weatherStormCrystal: '⛈️ Tempestade! O cristal atrai os raios.',
    weatherMistClearing: '🌤️ A bruma se dissipa revelando os paredões de arenito.',
    weatherEventBadgeRain: '🌧️ Chuva tropical',
    weatherEventBadgeFog: '🌫️ Neblina densa',
    weatherEventBadgeClear: '☀️ Céu limpo',
    dialogueHintTouch: 'Toque aqui ou ✋ para continuar',
    dialogueHintPc: 'E / Espaço / clique para continuar',
    keysMove: 'Mover',
    keysRun: 'Correr',
    keysJump: 'Pular',
    keysAct: 'Ação',
    keysPulse: 'Pulso',
    keysWater: 'Água',
    keysDiary: 'Diário',
    keysPhoto: 'Foto',
    keysSky: 'Céu',
    keysPanel: 'Mochila',
    keysScenes: 'Cenários',
    scenesBtn: '📍 Cenários',
    scenesTitle: 'Cenários de Canaima e Roraima',
    photoCollapseHide: '▾ Ocultar câmera cinematográfica',
    photoCollapseShow: '▴ Mostrar câmera cinematográfica',
    photoCapture: '📷 Capturar',
    photoExit: 'Sair (P)',
    photoAperture: 'Abertura',
    photoFocus: 'Foco',
    photoLens: 'Lente',
    photoHour: 'Hora 24h',
    photoSharpness: 'Nitidez',
    photoContrast: 'Contraste',
    photoAf: 'AF Sujeito',
    photoGrid: 'Terços',
    photoHint: 'WASD/QE mover câmera · Arrastar para enquadrar · C capturar · P sair',
    creditsHtml: 'Conceito e protagonista: <b>Sander</b>.<br>Versão 100% 3D otimizada para Web, celular e iPhone (PWA) com Three.js + Vite + TypeScript.<br>Inspirado na geografia real do Parque Nacional Canaima, Monte Roraima e cultura pemón.',
    ctrlModeAuto: 'Automático',
    ctrlModeTouch: 'Tátil (celular)',
    ctrlModeKeyboard: 'Teclado (PC)',
    ctrlModePrefix: 'Controles',
    cyclePrefix: 'Ciclo 24h',
    savedPhotoToast: '📷 Foto salva na Galeria',
    achToastPrefix: 'Conquista desbloqueada:',
  },
  'en-US': {
    tagline: 'A journey across the tepuis of Venezuela — the dwelling of the gods.',
    chapter: 'Chapter III — Kerepakupai Vená (Angel Falls) · 100% 3D',
    startBtn: 'Start Journey',
    continueBtn: 'Continue',
    diaryBtn: 'Travel Diary',
    postcardsBtn: 'Anime Postcards',
    downloadGodotBtn: '📦 Download Godot 4.5 (.zip)',
    controlsBtn: 'Controls',
    creditsBtn: 'Credits',
    installBtn: '📲 Install App',
    pauseTitle: 'Pause & Settings',
    resumeBtn: 'Resume',
    galleryBagBtn: 'Gallery & Backpack',
    sensitivity: 'Sensitivity',
    volume: 'Volume',
    musicOn: 'Music: On',
    musicOff: 'Music: Off',
    graphicsHigh: 'Graphics: High',
    graphicsLow: 'Graphics: Low (fast)',
    resetBtn: 'Reset Progress',
    mainMenuBtn: 'Main Menu',
    settingsLangTitle: 'Text & Audio Language',
    textLangLabel: 'Text (UI)',
    audioLangLabel: 'Audio / Voice',
    voiceLabel: 'Voice Narration',
    voiceOn: 'Voice: On',
    voiceOff: 'Voice: Off',
    voiceTestBtn: '🔊 Test Voice',
    voiceSample: 'Welcome to Canaima National Park and the ancient cliffs of Mount Roraima.',
    tabGaleria: 'Gallery',
    tabDiario: 'Travel Diary',
    tabLogros: 'Achievements',
    tabMochila: 'Backpack',
    tabVestimentas: 'Outfits',
    tabMapa: 'Map',
    tabControles: 'Controls',
    achUnlockedKicker: '🏆 Achievement Unlocked',
    achSectionTitle: 'Expedition Achievements',
    achUnlockedCount: 'unlocked',
    achStoredLocally: 'Saved automatically in your browser (localStorage).',
    achSecretHint: 'Secret milestone to uncover while exploring Canaima and the tepuis.',
    achCompleted: 'completed',
    bagTitle: 'Expedition Backpack · Tepui Flora & Fauna Guide',
    bagSubtitle: 'Inspect your botanical finds, endemic tepui wildlife, field gear, and narrative relics.',
    bagFilterAll: 'All',
    bagFilterFlora: '🌿 Flora',
    bagFilterFauna: '🦜 Fauna',
    bagFilterGear: '🎒 Field Gear',
    bagFilterRelics: '🧭 Relics',
    bagSpecimensHeading: 'Collectibles · Tepui Flora & Fauna',
    bagGearHeading: 'Field Equipment',
    bagRelicsHeading: 'Story Relics & Clues',
    bagFound: 'Logged in backpack',
    bagUndiscovered: 'Not yet discovered · Explore the tepuis to record it.',
    bagHabitat: 'Habitat',
    bagAltitude: 'Elevation',
    bagEcology: 'Field Notes',
    bagPemonNote: 'Pemón Heritage & Conservation',
    bagListenBtn: '🔊 Listen to Entry',
    bagInspectHint: 'Click any discovered item to open its full field sheet.',
    bagCloseDetail: 'Close Entry',
    weatherClear: '☀️ Clear skies over Mount Roraima and the Gran Sabana.',
    weatherTropicalRain: '🌧️ Sudden tropical downpour! Visibility drops and the jungle roars.',
    weatherMountainRain: '🌦️ Light mountain drizzle sweeping down the tepui walls.',
    weatherSummitFog: '🌫️ Dense summit fog wraps Mount Roraima: visibility sharply reduced.',
    weatherDenseFog: '🌫️ Thick mist rolls across the Carrao valley.',
    weatherStormCrystal: '⛈️ Lightning storm! The light crystal draws thunderbolts.',
    weatherMistClearing: '🌤️ The mist lifts, revealing the sandstone cliffs.',
    weatherEventBadgeRain: '🌧️ Tropical Rain',
    weatherEventBadgeFog: '🌫️ Dense Fog',
    weatherEventBadgeClear: '☀️ Clear Sky',
    dialogueHintTouch: 'Tap here or ✋ to continue',
    dialogueHintPc: 'E / Space / click to continue',
    keysMove: 'Move',
    keysRun: 'Run',
    keysJump: 'Jump',
    keysAct: 'Interact',
    keysPulse: 'Pulse',
    keysWater: 'Water',
    keysDiary: 'Diary',
    keysPhoto: 'Photo',
    keysSky: 'Sky',
    keysPanel: 'Bag',
    keysScenes: 'Scenes',
    scenesBtn: '📍 Scenes',
    scenesTitle: 'Canaima & Roraima Landmarks',
    photoCollapseHide: '▾ Hide cinematic camera',
    photoCollapseShow: '▴ Show cinematic camera',
    photoCapture: '📷 Capture',
    photoExit: 'Exit (P)',
    photoAperture: 'Aperture',
    photoFocus: 'Focus',
    photoLens: 'Lens',
    photoHour: '24h Time',
    photoSharpness: 'Sharpness',
    photoContrast: 'Contrast',
    photoAf: 'AF Subject',
    photoGrid: 'Thirds',
    photoHint: 'WASD/QE move camera · Drag to frame · C capture · P exit',
    creditsHtml: 'Concept & protagonist: <b>Sander</b>.<br>100% 3D version optimized for Web, mobile & iPhone (PWA) with Three.js + Vite + TypeScript.<br>Inspired by the real geography of Canaima National Park, Mount Roraima, and Pemón culture.',
    ctrlModeAuto: 'Automatic',
    ctrlModeTouch: 'Touch (mobile)',
    ctrlModeKeyboard: 'Keyboard (PC)',
    ctrlModePrefix: 'Controls',
    cyclePrefix: '24h Cycle',
    savedPhotoToast: '📷 Photo saved to Gallery',
    achToastPrefix: 'Achievement unlocked:',
  },
};

function readLang(key: string, fallback: LangCode): LangCode {
  try {
    const v = localStorage.getItem(key);
    if (v === 'es-VE' || v === 'pt-BR' || v === 'en-US') return v;
  } catch { /* ignore */ }
  return fallback;
}

class I18nManager {
  private _textLang: LangCode = readLang(TEXT_LANG_KEY, 'es-VE');
  private _audioLang: LangCode = readLang(AUDIO_LANG_KEY, 'es-VE');
  private _voiceEnabled: boolean = (() => {
    try { return localStorage.getItem(VOICE_ON_KEY) !== 'no'; } catch { return true; }
  })();
  private _volume = 0.65;
  private listeners = new Set<() => void>();

  get textLang(): LangCode { return this._textLang; }
  get audioLang(): LangCode { return this._audioLang; }
  get voiceEnabled(): boolean { return this._voiceEnabled; }

  get t(): LocalizedStrings {
    return STRINGS[this._textLang];
  }

  get audioStrings(): LocalizedStrings {
    return STRINGS[this._audioLang];
  }

  setVolume(v: number) {
    this._volume = Math.max(0, Math.min(1, v));
  }

  setTextLang(lang: LangCode) {
    this._textLang = lang;
    try { localStorage.setItem(TEXT_LANG_KEY, lang); } catch { /* ignore */ }
    document.documentElement.lang = lang;
    this.notify();
  }

  setAudioLang(lang: LangCode) {
    this._audioLang = lang;
    try { localStorage.setItem(AUDIO_LANG_KEY, lang); } catch { /* ignore */ }
    this.notify();
  }

  setVoiceEnabled(on: boolean) {
    this._voiceEnabled = on;
    try { localStorage.setItem(VOICE_ON_KEY, on ? 'si' : 'no'); } catch { /* ignore */ }
    if (!on && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try { window.speechSynthesis.cancel(); } catch { /* ignore */ }
    }
    this.notify();
  }

  subscribe(fn: () => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private notify() {
    this.listeners.forEach(fn => fn());
  }

  /** Devuelve el texto en el idioma de escritura (UI) elegido por el jugador. */
  pick(tr: Record<LangCode, string>): string {
    return tr[this._textLang] ?? tr['es-VE'];
  }

  /** Devuelve el texto en el idioma de audio/narración elegido por el jugador. */
  pickAudio(tr: Record<LangCode, string>): string {
    return tr[this._audioLang] ?? tr['es-VE'];
  }

  /** Pronuncia un objeto multilingüe en el idioma de audio activo. */
  speakLocalized(tr: Record<LangCode, string>, force = false) {
    this.speak(this.pickAudio(tr), force);
  }

  /** Pronuncia texto usando Web Speech API en el idioma de audio seleccionado (ES-VE / PT-BR / EN-US). */
  speak(text: string, force = false) {
    if (!text || (!this._voiceEnabled && !force)) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      const synth = window.speechSynthesis;
      synth.cancel();
      const utter = new SpeechSynthesisUtterance(text.replace(/<[^>]+>/g, ''));
      utter.lang = this._audioLang;
      utter.volume = Math.max(0.15, Math.min(1, this._volume));
      utter.rate = this._audioLang === 'es-VE' ? 1.02 : 1.0;

      const voices = synth.getVoices();
      const opt = LANG_OPTIONS.find(o => o.code === this._audioLang);
      if (voices.length && opt) {
        let chosen: SpeechSynthesisVoice | undefined;
        for (const pref of opt.speechPrefixes) {
          chosen = voices.find(v => v.lang.toLowerCase().startsWith(pref.toLowerCase()));
          if (chosen) break;
        }
        if (chosen) utter.voice = chosen;
      }
      synth.speak(utter);
    } catch {
      /* Navegador sin síntesis de voz disponible */
    }
  }
}

export type LocalizedTriple = Record<LangCode, string>;

export const i18n = new I18nManager();
