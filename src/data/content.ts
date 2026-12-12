// Contenido del vertical slice "Capítulo III — Kerepakupai Vená" (todo en español).

export interface LocalizedText {
  'es-VE': string;
  'pt-BR': string;
  'en-US': string;
}

export interface GalleryItem {
  id: string; name: string; kind: 'flora' | 'fauna' | 'cultura' | 'geología' | 'historia';
  pos: { x: number; z: number }; desc: string; dato: string; color: number; image: string;
  scientificName?: string;
  habitat?: LocalizedText;
  altitude?: string;
  localizedName?: LocalizedText;
  ecology?: LocalizedText;
  pemonNote?: LocalizedText;
}

export interface AnimeArtwork {
  id: string;
  title: string;
  location: string;
  caption: string;
  image: string;
}

export const ANIME_ARTWORKS: AnimeArtwork[] = [
  {
    id: 'salto_angel',
    title: 'Kerepakupai Vená — Salto Ángel',
    location: 'Auyantepuy · 979 m',
    caption: 'La caída de agua más alta del mundo precipitándose entre nubes doradas y arcoíris sobre la selva de Canaima.',
    image: '/src/assets/images/menu_salto_angel_semireal_1796774594053.jpg',
  },
  {
    id: 'gran_sabana',
    title: 'Horizonte de la Gran Sabana',
    location: 'Gran Sabana · Tepuyes',
    caption: 'Sabanas doradas, palmas moriche y murallas milenarias de arenisca bañadas por el atardecer.',
    image: '/src/assets/images/postal_gran_sabana_semireal_1796774595223.jpg',
  },
  {
    id: 'laguna_canaima',
    title: 'Laguna de Canaima y Curiara',
    location: 'Sector Occidental · Río Carrao',
    caption: 'Arena rosada, aguas color té que reflejan las nubes y la curiara lista para remontar el río.',
    image: '/src/assets/images/postal_laguna_canaima_semireal_1796774596469.jpg',
  },
  {
    id: 'flora_tepuy',
    title: 'Jardín de los Tepuyes',
    location: 'Orquídeas y Heliamphora',
    caption: 'Orquídeas silvestres y plantas jarra del sol cubiertas de rocío en la humedad de la selva.',
    image: '/src/assets/images/postal_flora_tepuy_semireal_1796774598968.jpg',
  },
  {
    id: 'gallito_rocas',
    title: 'Gallito de las Rocas',
    location: 'Isla Ratón · Selva de Galería',
    caption: 'Un destello naranja entre helechos y vapor de río anunciando la cercanía del salto.',
    image: '/src/assets/images/postal_gallito_rocas_semireal_1796774597605.jpg',
  },
  {
    id: 'petroglifo_tepuy',
    title: 'Petroglifos de Makunaima',
    location: 'Orilla del Carrao',
    caption: 'Espirales ancestrales talladas en arenisca roja mirando hacia el tepuy en el crepúsculo.',
    image: '/src/assets/images/petroglifo_tepuy_anime_1795920465781.jpg',
  },
];

// "Llévate solo fotos": la galería y la mochila registran hallazgos; nada natural se extrae.
export const GALLERY: GalleryItem[] = [
  {
    id: 'diario',
    name: 'Página del diario de Ernesto',
    kind: 'historia',
    pos: { x: -8, z: 446 },
    color: 0xf2e6c8,
    image: '/src/assets/images/postal_laguna_canaima_semireal_1796774596469.jpg',
    scientificName: 'Manuscrito · Archivo Familiar',
    altitude: '420 m · Laguna de Canaima',
    localizedName: {
      'es-VE': 'Página del diario de Ernesto',
      'pt-BR': 'Página do diário de Ernesto',
      'en-US': "Ernesto's Field Journal Page",
    },
    habitat: {
      'es-VE': 'Embarcadero occidental de la Laguna de Canaima',
      'pt-BR': 'Cais ocidental da Laguna de Canaima',
      'en-US': 'Western pier of Canaima Lagoon',
    },
    desc: '«Si alguna vez lees esto, Sander: el río sabe el camino. Sube por el Carrao, entra al Churún. Donde cae el agua, la luz abre la puerta.»',
    dato: 'Tu padre volaba avionetas entre Ciudad Bolívar y Canaima. Esta página estaba escondida bajo el embarcadero.',
    ecology: {
      'es-VE': 'Anotaciones de vuelo de tu papá trazando la ruta aérea entre la Laguna de Canaima, el Cañón del Diablo y las nubes del Auyantepuy.',
      'pt-BR': 'Anotações de voo do seu pai traçando a rota entre a Laguna de Canaima, o Cânion do Diabo e as nuvens do Auyantepuy.',
      'en-US': "Your father's flight notes charting the route from Canaima Lagoon through Devil's Canyon up to Auyantepui's cloud wall.",
    },
    pemonNote: {
      'es-VE': 'Las bitácoras de los pilotos pioneros de Canaima nacieron de los mapas orales de los navegantes pemón.',
      'pt-BR': 'Os diários dos pilotos pioneiros de Canaima nasceram dos mapas orais dos navegadores pemón.',
      'en-US': 'Pioneer bush pilots in Canaima relied on oral river charts passed down by Pemón navigators.',
    },
  },
  {
    id: 'orquidea',
    name: 'Orquídea de sabana (Epidendrum)',
    kind: 'flora',
    pos: { x: -62, z: 452 },
    color: 0xd96bc4,
    image: '/src/assets/images/postal_flora_tepuy_semireal_1796774598968.jpg',
    scientificName: 'Epidendrum secundum',
    altitude: '450 – 1.800 m · Gran Sabana',
    localizedName: {
      'es-VE': 'Orquídea de Sabana (Epidendrum)',
      'pt-BR': 'Orquídea da Sabana (Epidendrum)',
      'en-US': 'Savanna Orchid (Epidendrum)',
    },
    habitat: {
      'es-VE': 'Afloramientos de arenisca húmeda y bordes de morichales',
      'pt-BR': 'Afloramentos de arenito úmido e bordas de buritizais',
      'en-US': 'Damp sandstone outcrops and moriche palm groves',
    },
    desc: 'Flores pequeñas, intensas, que crecen sobre rocas y troncos en la Gran Sabana y Canaima.',
    dato: 'Venezuela tiene más de 1.500 especies de orquídeas. La flor nacional es la Cattleya mossiae.',
    ecology: {
      'es-VE': 'Orquídea litófita y epífita capaz de absorber humedad directamente de la neblina matinal mediante sus raíces aéreas con velamen.',
      'pt-BR': 'Orquídea litófita e epífita capaz de absorver umidade diretamente da neblina matinal através de suas raízes aéreas.',
      'en-US': 'Lithophytic and epiphytic orchid that captures moisture directly from morning mist using spongy aerial velamen roots.',
    },
    pemonNote: {
      'es-VE': 'Su floración anuncia el pico de lluvias en la Gran Sabana; jamás debe arrancarse de la roca.',
      'pt-BR': 'Sua floração anuncia o auge das chuvas na Gran Sabana; nunca deve ser arrancada da rocha.',
      'en-US': 'Its bloom heralds peak rainy season across the Gran Sabana; wild orchids are strictly protected.',
    },
  },
  {
    id: 'petroglifo',
    name: 'Petroglifo de Makunaima',
    kind: 'cultura',
    pos: { x: -52, z: 66 },
    color: 0xb88a5a,
    image: '/src/assets/images/petroglifo_tepuy_anime_1795920465781.jpg',
    scientificName: 'Arte Rupestre · Escudo Guayanés',
    altitude: '430 m · Orilla del Río Carrao',
    localizedName: {
      'es-VE': 'Petroglifo de Makunaima',
      'pt-BR': 'Petróglifo de Makunaima',
      'en-US': 'Makunaima Petroglyph',
    },
    habitat: {
      'es-VE': 'Lajas de arenisca roja pulidas por la corriente del Carrao',
      'pt-BR': 'Lajes de arenito vermelho polidas pela correnteza do Carrao',
      'en-US': 'Red sandstone slabs polished by the Carrao River',
    },
    desc: 'Espirales grabadas en arenisca en la orilla del Carrao (puedes fotografiarlas desde la curiara). Para los pemón, Makunaima y sus hermanos, hijos del Sol, dieron forma a la tierra.',
    dato: 'Respeta los sitios sagrados: no se tocan, no se marcan, no se mueven.',
    ecology: {
      'es-VE': 'Grabados prehispánicos tallados sobre cuarcita y arenisca de la Formación Roraima, una de las rocas más antiguas del planeta (~1.800 millones de años).',
      'pt-BR': 'Gravuras pré-hispânicas esculpidas em quartzito e arenito da Formação Roraima, uma das rochas mais antigas da Terra.',
      'en-US': 'Pre-Hispanic spirals carved into Roraima Formation sandstone, among the oldest exposed geological strata on Earth (~1.8 billion years).',
    },
    pemonNote: {
      'es-VE': 'En la cosmovisión pemón, las espirales representan el flujo del agua y la memoria del árbol sagrado Wazacá.',
      'pt-BR': 'Na cosmovisão pemón, as espirais representam o fluxo das águas e a memória da árvore sagrada Wazacá.',
      'en-US': 'In Pemón cosmology, spirals evoke flowing water and the sacred memory of the Wazacá tree of life.',
    },
  },
  {
    id: 'gallito',
    name: 'Gallito de las rocas',
    kind: 'fauna',
    pos: { x: 74, z: -100 },
    color: 0xff6a00,
    image: '/src/assets/images/postal_gallito_rocas_semireal_1796774597605.jpg',
    scientificName: 'Rupicola rupicola',
    altitude: '450 – 1.400 m · Selvas de Galería',
    localizedName: {
      'es-VE': 'Gallito de las Rocas Guayanés',
      'pt-BR': 'Galo-da-serra-do-pará',
      'en-US': 'Guianan Cock-of-the-Rock',
    },
    habitat: {
      'es-VE': 'Quebradas boscosas y paredes rocosas sombreadas de Isla Ratón',
      'pt-BR': 'Grotas florestais e paredões rochosos sombreados da Ilha Ratón',
      'en-US': 'Shaded forest ravines and rocky ledges around Isla Ratón',
    },
    desc: 'Un destello naranja entre los árboles de Isla Ratón: el macho exhibe su cresta en forma de abanico.',
    dato: 'Rupicola rupicola anida en paredes rocosas y cuevas del Escudo Guayanés.',
    ecology: {
      'es-VE': 'Ave frugívora clave para dispersar semillas de palmas y árboles de selva. Los machos realizan danzas nupciales en claros llamados leks.',
      'pt-BR': 'Ave frugívora essencial na dispersão de sementes da floresta. Os machos realizam danças nupciais em clareiras chamadas leks.',
      'en-US': 'Key frugivorous seed disperser of Guiana Shield rainforests. Males gather in sunlit forest arenas called leks for vibrant courtship dances.',
    },
    pemonNote: {
      'es-VE': 'Para los viajeros del Churún, ver su plumaje encendido entre la bruma es señal de buena ruta.',
      'pt-BR': 'Para os viajantes do Churún, avistar sua plumagem vibrante na bruma é sinal de bom caminho.',
      'en-US': 'River guides along the Churún consider a flash of its bright orange crest in the mist a sign of safe passage.',
    },
  },
  {
    id: 'heliamphora',
    name: 'Heliamphora (planta jarra del sol)',
    kind: 'flora',
    pos: { x: 118, z: -158 },
    color: 0xc0392b,
    image: '/src/assets/images/postal_flora_tepuy_semireal_1796774598968.jpg',
    scientificName: 'Heliamphora nutans',
    altitude: '1.900 – 2.800 m · Cumbres de Tepuyes',
    localizedName: {
      'es-VE': 'Heliamphora (Planta Jarra del Sol)',
      'pt-BR': 'Heliamphora (Planta Jarro-do-Sol)',
      'en-US': 'Heliamphora (Sun Pitcher Plant)',
    },
    habitat: {
      'es-VE': 'Turberas húmedas y grietas expuestas a la lluvia en Roraima y Auyantepuy',
      'pt-BR': 'Turfeiras úmidas e fendas expostas à chuva no Roraima e Auyantepuy',
      'en-US': 'Rain-soaked peat bogs and sandstone fissures atop Roraima and Auyantepui',
    },
    desc: 'Planta carnívora en forma de jarra, con "cucharita" de néctar. Atrapa insectos en el agua de lluvia que acumula.',
    dato: 'Casi todas las especies de Heliamphora son endémicas de los tepuyes.',
    ecology: {
      'es-VE': 'Al crecer en suelos de arenisca lavados por lluvias constantes y pobres en nitrógeno, evolucionó hojas tubulares con pelos hacia abajo y un drenaje natural para no rebosarse.',
      'pt-BR': 'Por crescer em solos de arenito pobres em nitrogênio, evoluiu folhas tubulares com pelos voltados para baixo e uma fenda de drenagem contra chuvas intensas.',
      'en-US': 'Thriving on nutrient-poor quartz soils washed by relentless rain, its tubular leaves feature downward hairs and a built-in overflow slit to trap insects.',
    },
    pemonNote: {
      'es-VE': 'Joya botánica única en el planeta: solo existe en las cimas aisladas del Escudo Guayanés.',
      'pt-BR': 'Joia botânica única no planeta: existe apenas nos cumes isolados do Escudo das Guianas.',
      'en-US': 'A botanical treasure found nowhere else on Earth outside the sky-islands of the Guiana Shield.',
    },
  },
  {
    id: 'rana',
    name: 'Ranita negra del tepuy (Oreophrynella)',
    kind: 'fauna',
    pos: { x: 90, z: -180 },
    color: 0x3b4252,
    image: '/src/assets/images/menu_salto_angel_semireal_1796774594053.jpg',
    scientificName: 'Oreophrynella quelchii',
    altitude: '2.300 – 2.810 m · Cumbre del Monte Roraima',
    localizedName: {
      'es-VE': 'Ranita Negra del Roraima (Oreophrynella)',
      'pt-BR': 'Sapinho-Negro do Roraima (Oreophrynella)',
      'en-US': 'Roraima Bush Toad (Oreophrynella)',
    },
    habitat: {
      'es-VE': 'Rocas oscuras cubiertas de algas y musgo en la meseta superior',
      'pt-BR': 'Rochas escuras cobertas de algas e musgo no platô superior',
      'en-US': 'Dark algae-covered sandstone slabs on the summit plateau',
    },
    desc: 'Diminuta y negra, no salta bien: camina sobre la roca. Si se asusta, se hace bolita y rueda.',
    dato: 'Las Oreophrynella viven aisladas en cimas de tepuyes: islas en el cielo.',
    ecology: {
      'es-VE': 'Anfibio prehistórico de apenas 2,5 cm con desarrollo directo (sin fase de renacuajo libre en agua), adaptado al frío nocturno y los fuertes vientos de la cumbre.',
      'pt-BR': 'Anfíbio pré-histórico de apenas 2,5 cm com desenvolvimento direto, adaptado ao frio noturno e aos ventos fortes do cume.',
      'en-US': 'An ancient 2.5 cm toad that crawls instead of hopping, curls into a pebble to roll away from predators, and hatches directly from eggs without a tadpole stage.',
    },
    pemonNote: {
      'es-VE': 'Al caminar por las rocas del tepuy hay que mirar siempre dónde se pisa para protegerlas.',
      'pt-BR': 'Ao caminhar pelas rochas do tepui, observe sempre onde pisa para protegê-las.',
      'en-US': 'Hikers on Roraima watch every footstep carefully, as these tiny endemic toads blend completely into dark summit rock.',
    },
  },
  {
    id: 'drosera',
    name: 'Rocío del sol del Roraima (Drosera)',
    kind: 'flora',
    pos: { x: 42, z: 320 },
    color: 0xe84a5f,
    image: '/src/assets/images/postal_flora_tepuy_semireal_1796774598968.jpg',
    scientificName: 'Drosera roraimae',
    altitude: '1.100 – 2.750 m · Sabana Alta y Tepuyes',
    localizedName: {
      'es-VE': 'Rocío del Sol del Roraima (Drosera)',
      'pt-BR': 'Orvalhinha do Roraima (Drosera)',
      'en-US': 'Roraima Sundew (Drosera)',
    },
    habitat: {
      'es-VE': 'Bordes arenosos húmedos y quebradas de jaspe bañadas por sol y neblina',
      'pt-BR': 'Margens arenosas úmidas e lajes de jaspe banhadas por sol e neblina',
      'en-US': 'Moist sandy ledges and jasper creek banks kissed by sun and mist',
    },
    desc: 'Rosetas carmesí cubiertas de gotitas brillantes que parecen rocío pero son mucílago pegajoso para capturar mosquitos.',
    dato: 'Sus tentáculos glandulares se curvan lentamente alrededor de la presa para digerir nutrientes.',
    ecology: {
      'es-VE': 'Pequeña planta carnívora rubí que brilla bajo la hora dorada; complementa la escasez de minerales del suelo cuarcítico capturando diminutos dípteros.',
      'pt-BR': 'Pequena planta carnívora rubi que brilha na hora dourada; compensa a pobreza mineral do solo quartzítico capturando insetos diminutos.',
      'en-US': 'A ruby-red carnivorous rosette sparkling in golden-hour light; sticky dew-like tentacles supply vital nitrogen on acidic sandstone soils.',
    },
    pemonNote: {
      'es-VE': 'Forma alfombras rojizas junto a los arroyos claros de la Gran Sabana.',
      'pt-BR': 'Forma tapetes avermelhados junto aos riachos cristalinos da Gran Sabana.',
      'en-US': 'Forms shimmering crimson carpets along clear streams of the Gran Sabana.',
    },
  },
  {
    id: 'campanero',
    name: 'Pájaro Campanero (Procnias albus)',
    kind: 'fauna',
    pos: { x: 18, z: 220 },
    color: 0xf4f6f8,
    image: '/src/assets/images/postal_gran_sabana_semireal_1796774595223.jpg',
    scientificName: 'Procnias albus',
    altitude: '500 – 1.700 m · Bosques del Escudo Guayanés',
    localizedName: {
      'es-VE': 'Pájaro Campanero Blanco',
      'pt-BR': 'Araponga-da-Amazônia',
      'en-US': 'White Bellbird',
    },
    habitat: {
      'es-VE': 'Copas altas de la selva nublada rodeando los pies de los tepuyes',
      'pt-BR': 'Copas altas da mata nublada que cerca a base dos tepuis',
      'en-US': 'High cloud-forest canopy ringing the bases of the tepuis',
    },
    desc: 'Blanco como la espuma de la cascada, su canto metálico resuena como una campana a más de un kilómetro.',
    dato: 'Posee el canto más potente registrado en un ave (hasta 125 decibelios).',
    ecology: {
      'es-VE': 'El macho luce una carúncula negra colgante sobre el pico y emite un tañido cristalino que atraviesa la neblina densa de los valles guayaneses.',
      'pt-BR': 'O macho exibe uma carúncula negra sobre o bico e emite um toque metálico cristalino que atravessa a neblina dos vales guianenses.',
      'en-US': 'Named for its resonant metallic chime—the loudest bird call ever measured—carrying effortlessly through dense tepui mist.',
    },
    pemonNote: {
      'es-VE': 'Su eco en el monte avisa a los caminantes que la selva sigue intacta y viva.',
      'pt-BR': 'Seu eco na mata avisa aos viajantes que a floresta permanece intacta e viva.',
      'en-US': 'Hearing its bell-like call echoing off cliff walls tells travelers the surrounding forest remains healthy and wild.',
    },
  },
];

export interface Outfit {
  id: string; name: string; desc: string; colors: { shirt: number; pants: number; hat: number };
  stats: { staminaMax: number; regen: number; rain: number; speed: number }; unlock?: string;
}

export const OUTFITS: Outfit[] = [
  { id: 'campo', name: 'Polo de Sander', desc: 'La de siempre: polo blanca de cuello azul marino, bermuda beige y cholas.',
    colors: { shirt: 0xf6f6f2, pants: 0xcdb58c, hat: 0x1f2d55 }, stats: { staminaMax: 100, regen: 1, rain: 0, speed: 1 } },
  { id: 'impermeable', name: 'Chaqueta impermeable Churún', desc: 'Resiste la lluvia de selva. Un poco más pesada.',
    colors: { shirt: 0x1f6f8b, pants: 0x3a3a3a, hat: 0x1f4f5f }, stats: { staminaMax: 100, regen: 0.95, rain: 0.8, speed: 0.97 } },
  { id: 'trekking', name: 'Equipo de trekking Roraima', desc: 'Capas técnicas para el frío de las cimas. Más resistencia.',
    colors: { shirt: 0xb5462e, pants: 0x2d3540, hat: 0x2d3540 }, stats: { staminaMax: 130, regen: 1.1, rain: 0.4, speed: 1 } },
  { id: 'vinotinto', name: 'Franela Vinotinto', desc: 'Orgullo venezolano. Se desbloquea con 4 hallazgos en la galería.',
    colors: { shirt: 0x6d0f1f, pants: 0x1c1c1c, hat: 0x6d0f1f }, stats: { staminaMax: 110, regen: 1.2, rain: 0, speed: 1.06 }, unlock: 'gallery4' },
];

export interface Objective { id: string; text: string; }
export const MAIN_MISSION = {
  title: 'Kerepakupai Vená',
  subtitle: 'Capítulo III — Sector Occidental, Parque Nacional Canaima',
  objectives: [
    { id: 'hablar_nayara', text: 'Habla con Nayara en la playa de la Laguna de Canaima' },
    { id: 'subir_curiara', text: 'Sube a la curiara (embarcadero de la laguna)' },
    { id: 'navegar', text: 'Remonta el río Carrao y el Churún hasta Isla Ratón' },
    { id: 'mirador', text: 'Camina por la selva hasta el mirador Laime' },
    { id: 'abuelo', text: 'Habla con el abuelo Ramón en el mirador' },
    { id: 'enigma', text: 'Enigma: alinea las Piedras de Mawari para guiar la luz hasta el altar' },
    { id: 'fin', text: 'Contempla Kerepakupai Vená' },
    { id: 'rampa', text: 'Sube por La Rampa a la cima (en los resaltes escalas gastando resistencia)' },
    { id: 'cima', text: 'Salta la grieta de nubes y cruza el laberinto de roca (sigue el haz de luz)' },
    { id: 'cristales', text: 'Valle de los Cristales: decide qué hacer con el cristal de luz' },
    { id: 'wazaca', text: 'Llega a las ruinas del árbol Wazacá, de donde sale el haz de luz' },
    { id: 'despertar', text: 'Despierta el mecanismo del altar' },
  ] as Objective[],
  side: { id: 'galeria', text: 'Galería: fotografía hallazgos (meta: 4 de 6)', goal: 4 },
};

export const DIALOGUES: Record<string, { who: string; text: string }[]> = {
  
  garimpo_alerta: [
    { who: 'Nayara', text: 'Olha as marcas na margem. O garimpo ilegal está subindo o rio. Estão destruindo o leito e envenenando a água.' },
    { who: 'Sander', text: 'Precisamos documentar isso. O espírito do Roraima não vai deixar isso passar.' },
  ],
  dona_barbara_misticismo: [
    { who: 'Doña Bárbara', text: 'O monte guarda os que se perderam. Os meninos ainda estão vivos, mas o tempo corre. O coração ancestral responde a quem respeita a terra.' },
    { who: 'Sander', text: 'Me diga onde procurar. Eu trago eles de volta.' },
  ],
  pecas_pemon: [
    { who: 'Abuelo', text: 'Essas peças de barro e pedra são da nossa gente. Monte elas direito e o caminho para o topo se abre. Cada peça conta uma história.' },
  ],

  nayara_intro: [
    { who: 'Nayara', text: '¿Sander? Tu papá hablaba de ti cada vez que aterrizaba aquí. Soy Nayara, de Kamarata. Yo llevo la curiara.' },
    { who: 'Sander', text: 'Vine por lo que dejó. Su diario dice que el río sabe el camino.' },
    { who: 'Nayara', text: 'El río sí sabe. Pero es temporada de lluvias: el Carrao viene crecido y el Churún se angosta en el Cañón del Diablo.' },
    { who: 'Nayara', text: 'Rema con calma. El agua es oscura como el té por las hojas que se deshacen; no es sucia. Respétala.' },
    { who: 'Nayara', text: 'La curiara está en el embarcadero. Cuando llegues a Isla Ratón, sigue el sendero al mirador. Mi abuelo te espera.' },
  ],
  nayara_again: [{ who: 'Nayara', text: 'La curiara te espera en el agua. W para avanzar, A/D para girar, E para bajar en Isla Ratón.' }],
  isla: [{ who: 'Sander', text: 'Isla Ratón. Desde aquí se escucha el salto… como un trueno que no termina.' }],
  abuelo: [
    { who: 'Abuelo Ramón', text: 'Así que tú eres el hijo de Ernesto. Tienes sus ojos… y su terquedad.' },
    { who: 'Abuelo Ramón', text: 'Para nosotros el tepuy es la casa de los mawari. No se sube sin permiso, no se toma nada sin pedir.' },
    { who: 'Abuelo Ramón', text: 'Tu padre dejó tres piedras que guardan la luz. Gíralas para que el sol viaje de una a otra hasta el altar.' },
    { who: 'Abuelo Ramón', text: 'Cuando la luz llegue, Kerepakupai Vená te mostrará lo que él vio. Lo que hagas con eso… es tu decisión.' },
  ],
  enigma_ok: [
    { who: 'Sander', text: 'La luz… cruza la niebla. Un arcoíris sobre el salto.' },
    { who: 'Abuelo Ramón', text: 'El agua cae casi mil metros y nunca toca el suelo entera: se vuelve nube. Así también el dolor, hijo.' },
    { who: 'Sander', text: 'En el altar hay coordenadas grabadas… Sarisariñama. La montaña con el agujero.' },
    { who: 'Abuelo Ramón', text: 'Entonces los hombres del mercurio también la buscarán. Ve con cuidado. Y llévate solo fotos.' },
  ],
  pared: [{ who: 'Sander', text: 'Pared vertical de arenisca. Sin cuerda y sin permiso, mejor no.' }],
  curiara_sale: [
    { who: 'Sander', text: 'El agua es tan oscura que parece café colado… y aun así refleja el cielo entero.' },
    { who: 'Radio · Dra. Montiel', text: 'Sander, ¿me copias? Soy Clara, de la estación. Nayara me dijo que ibas río arriba.' },
    { who: 'Radio · Dra. Montiel', text: 'Ese color es de taninos y ácidos húmicos: hojas que se deshacen. Si ves el agua gris o lechosa, es mercurio de las balsas. Avísame.' },
  ],
  canon: [
    { who: 'Radio · Dra. Montiel', text: 'Estás entrando al Churún. Las paredes se cierran: lo llaman el Cañón del Diablo. Rema por el centro.' },
    { who: 'Sander', text: 'Papá voló sobre esto mil veces… y nunca me trajo. Ahora entiendo por qué no podía explicarlo.' },
  ],
  mirador_llega: [
    { who: 'Sander', text: 'Kerepakupai Vená… casi mil metros. El agua no llega entera al suelo: se vuelve nube.' },
    { who: 'Sander', text: 'Ahí está el abuelo Ramón, junto a las piedras.' },
  ],
  primer_hallazgo: [{ who: 'Sander', text: 'Luna diría: «Foto, tío, no lo toques». Llévate solo fotos, deja solo huellas.' }],
  luna_playa: [
    { who: 'Luna', text: '¡Tío Sander! Anoté en mi libreta las orquídeas y las ranitas negras de arenisca que vimos junto a la laguna.' },
    { who: 'Luna', text: 'Recuerda nuestra regla de exploradores: «Foto, tío, no lo toques». ¡Si encuentras una reliquia brillante, tómale foto para el diario!' },
  ],
  montiel_campo: [
    { who: 'Dra. Montiel', text: 'Sander, qué bueno verte antes de que subas por el Carrao. Estoy midiendo los sedimentos y cristales de cuarzo en la orilla.' },
    { who: 'Dra. Montiel', text: 'Mi radio está en el canal de Guardaparques. Si ves balsas ilegales o agua turbia por mercurio en el Cañón del Diablo, avísame de inmediato.' },
  ],
  krim_playa: [
    { who: 'Krim', text: '¡Ey, Sander! ¿Vas a subir en la curiara hasta el salto? El abuelo Ramón dice que hoy las nubes del Auyantepuy guardan un brillo raro.' },
    { who: 'Krim', text: 'Ojo con ese señor de camisa de flores cerca del embarcadero… anda preguntando por oro y por los mapas de tu papá.' },
  ],
  caiman_playa: [
    { who: 'Caimán', text: 'Así que tú eres el muchacho de Ernesto… Qué pequeño es Canaima, ¿eh? Todos buscando piedras brillantes en el mismo río.' },
    { who: 'Caimán', text: 'Un consejo gratis, chamo: el tepuy es demasiado grande para andar metiendo las narices donde ya hay dueños. Sigue con tus foticos y no te cruces con mis balsas.' },
  ],
  pista_enigma: [{ who: 'Abuelo Ramón', text: 'Mira la cara blanca tallada en cada piedra: por ahí sale la luz. Haz que mire a la siguiente piedra, y la última, al altar.' }],
  luz_cima: [
    { who: 'Sander', text: '¿Qué es esa columna de luz sobre el Auyantepuy? Papá la dibujó en la última página del diario…' },
    { who: 'Sander', text: 'Debajo escribió una sola palabra: «Wazacá».' },
  ],
  criatura_vista: [{ who: 'Sander', text: '¿Qué… fue eso? Algo enorme se movió entre las nubes del tepuy.' }],
  nayara_confia: [{ who: 'Nayara', text: 'Tu papá me habló de esa luz en la cima. Llévate mi radio: si el tiempo cambia allá arriba, te aviso.' }],
  nayara_recela: [{ who: 'Nayara', text: 'Como quieras. Aquí todos guardan secretos… hasta tu papá. Ten cuidado con quién hablas por radio.' }],
  nayara_again_confia: [{ who: 'Nayara', text: 'Estoy en la radio, Sander. La curiara te espera; rema por el centro del río.' }],
  nayara_again_recela: [{ who: 'Nayara', text: '…La curiara está en el agua. No pierdas tiempo.' }],
  montiel_aliada: [{ who: 'Radio · Dra. Montiel', text: 'Gracias. Lo paso a Guardaparques… pero ojo: los mineros también escuchan esta frecuencia.' }],
  montiel_duda: [{ who: 'Radio · Dra. Montiel', text: '…Entendido. Si cambias de idea, aquí estoy. (estática)' }],
  abuelo_permiso: [{ who: 'Abuelo Ramón', text: 'Bien. Los mawari te verán como huésped. Si la niebla te pierde arriba, busca sus luces azules.' }],
  abuelo_sinpermiso: [{ who: 'Abuelo Ramón', text: 'La montaña no tiene prisa, hijo. Tú sí. Que la niebla te sea leve… y no mires mucho a las nubes.' }],
  post_enigma: [
    { who: 'Sander', text: 'La luz del altar apunta hacia arriba… al mismo haz que sale de la cima.' },
    { who: 'Abuelo Ramón', text: 'Sale de las ruinas del Wazacá, el árbol de todos los frutos que Makunaima taló. La Rampa sube por la pared, al este del salto.' },
  ],
  rampa_base: [{ who: 'Sander', text: 'La Rampa. En los resaltes tendré que escalar: si me quedo sin fuerzas, resbalo. Agua y paciencia.' }],
  cima_llega: [
    { who: 'Sander', text: 'La cima… roca negra, algas, jarras de Heliamphora. Y la niebla llega en segundos.' },
    { who: 'Sander', text: 'Dejo bajada la escalera de cuerda de papá: si vuelvo, será por aquí.' },
  ],
  radio_nayara_cima: [{ who: 'Radio · Nayara', text: 'Sander, el viento cambia rápido allá arriba. Si la niebla baja, mira la brújula y busca el haz.' }],
  radio_montiel_cima: [{ who: 'Radio · Dra. Montiel', text: 'Clara aquí: un helicóptero sin matrícula salió de las balsas del Churún… va hacia el tepuy.' }],
  cristal_tomado: [{ who: 'Sander', text: 'Pesa más de lo que parece… y late. El cielo se oscurece de golpe.' }],
  cristal_respetado: [{ who: 'Sander', text: 'Llévate solo fotos. Tendré que despertar el altar con la luz del sol, cuando la niebla se abra.' }],
  wazaca_llega: [{ who: 'Sander', text: 'El tocón del Wazacá… del tamaño de una casa, convertido en piedra. El haz sale de su corazón.' }],
  altar_espera: [{ who: 'Sander', text: 'La niebla tapa el sol. Sin luz, el altar no despierta. Tendré que esperar a que abra…' }],
  final_mineros: [
    { who: '???', text: '¡Ahí está el hijo de Ernesto! ¡Agárrenlo antes de que apague esa luz!' },
    { who: 'Sander', text: '¿Cómo sabían que estaba aquí…?' },
  ],
  final_criatura: [
    { who: 'Sander', text: 'Papá… ¿esto fue lo que viste?' },
    { who: 'Voz entre las nubes', text: '¿Quién despierta al guardián del Wazacá?' },
  ],
  final_voz: [
    { who: 'Radio · ???', text: '(estática) …Sander… si escuchas esto… no estoy muerto.' },
    { who: 'Radio · Ernesto', text: 'No confíes en— (la señal se corta)' },
  ],
  // ---------- Arco de Doña Bárbara: La Dueña de los Pantanales ----------
  barbara_intro: [
    { who: 'Doña Bárbara', text: 'Así que el muchacho de Ernesto se atreve a pisar mis pantanales… Pocos entran sin perder el rumbo entre el humo y la raíz.' },
    { who: 'Sander', text: 'Usted es Doña Bárbara. En la aldea hablan de su macumba, de sus brebajes de mando… y de los cuerpos que aparecieron en el Carrao.' },
    { who: 'Doña Bárbara', text: 'La selva le teme a lo que no puede comprar, mijo. Cuando yo me apasiono, amarro mi amor con raíz, rezos y jugo de mando para que la selva nunca me lo arrebate…' },
    { who: 'Doña Bárbara', text: 'Pero yo no mato con plomo ni ensucio el agua con mercurio. Los hombres de Caimán robaron mis frascos para culparme de las muertes del río. Si quieres saber a quién escondí en el pantanal… elige cómo tratas conmigo.' },
  ],
  barbara_pacto: [
    { who: 'Doña Bárbara', text: 'Inteligente como tu padre. Toma esta contra de raíz roja: te protegerá en las emboscadas de Caimán y agudizará tu paso entre la maleza.' },
    { who: 'Doña Bárbara', text: 'Y escucha bien: Ernesto estuvo aquí herido antes de subir al tepuy. Le di refugio… pero alguien del campamento vendió su ruta a Caimán. Descubre quién fue.' },
  ],
  barbara_romper: [
    { who: 'Doña Bárbara', text: '¡Atrevido! Nadie rechaza el brebaje de la dueña de los pantanales y sale caminando sin pagar tributo… ¡Que la maleza y mis sombras te prueben!' },
    { who: 'Sander', text: '¡Trampa en el pantanal! Tengo que ocultarme entre los helechos, esquivar y romper sus tótems de amarre.' },
  ],
  barbara_vencida: [
    { who: 'Doña Bárbara', text: 'Rompiste el amarre sin caer… tienes la misma sangre terca de Ernesto. El sobreviviente que escondía es libre, y el amuleto del suelo dice la verdad: Caimán robó mis brebajes para encubrir sus crímenes.' },
    { who: 'Sander', text: 'Con esto podré resolver las muertes del Carrao… y ajustar cuentas con Caimán.' },
  ],
  barbara_again_aliada: [
    { who: 'Doña Bárbara', text: 'Mi contra sigue contigo, Sander. Si encuentras más pistas del río, tráemelas al caldero: el humo no miente cuando se le pregunta con verdad.' },
  ],
  barbara_again_rival: [
    { who: 'Doña Bárbara', text: 'Ya probaste tu temple en mis pantanos. Aun así, si quieres descifrar quién usó mi nombre para matar en el Carrao, trae las evidencias ante mi caldero.' },
  ],
  barbara_misterio_falta_pistas: [
    { who: 'Doña Bárbara', text: 'Aún faltan piezas para leer el humo completo, Sander. Tráeme al menos dos evidencias del Pantanal Occidental o del campamento de Caimán.' },
    { who: 'Doña Bárbara', text: 'Escucha tu pecho cuando camines cerca del río: el Monte Roraima ya está llamando a tu corazón… no dejes que la mentira de Caimán nuble ese llamado.' },
  ],
  barbara_misterio_consulta: [
    { who: 'Doña Bárbara', text: 'Acércate al caldero y suelta esas pruebas sobre el humo de raíz roja… Míralo bien, Sander: el sello de mi frasco fue cortado con la misma hoja militar del campamento de Caimán.' },
    { who: 'Doña Bárbara', text: '¡Ahí está la verdad del misterio! Caimán compró a un infiltrado para robar mis brebajes y disfrazar sus asesinatos de brujería… porque tenía pavor de que descubrieran lo que Ernesto halló en el Monte Roraima.' },
    { who: 'Sander', text: '¿Qué fue lo que encontró mi papá allá arriba, Doña Bárbara?' },
    { who: 'Doña Bárbara', text: 'Algo más antiguo que el oro y más fuerte que cualquier amarre mío: la energía sagrada del tepuy. Pon tu mano sobre el pecho… ¿sientes ese latido lento y tibio?' },
    { who: 'Doña Bárbara', text: 'Toma esta bendición de humo y cuarzo. Desde hoy tu corazón responde al llamado ancestral de Roraima: pulsa la resonancia sagrada (tecla H o botón 💠) y la montaña misma te guiará entre la niebla.' },
    { who: 'Sander', text: 'Gracias, Doña Bárbara… sin usted nunca habría atado el misterio del Carrao con el secreto sagrado de la cima. Ahora puedo dictar mi veredicto y despertar el corazón del tepuy.' },
  ],
  corazon_ancestral_despertar: [
    { who: 'Voz Ancestral de Roraima', text: 'Hijo del agua y de la piedra… tu corazón ya late al compás de Makunaima y del árbol Wazacá.' },
    { who: 'Sander', text: 'Siento cada cristal de la meseta vibrando en mi pecho… Papá, abuelo Ramón, Doña Bárbara… todo lo sagrado del Roraima vive dentro de este latido.' },
  ],
  // ---------- Escalada de Caimán: Atentados, Persecución y Duelo Táctico ----------
  caiman_emboscada_playa: [
    { who: 'Caimán', text: '¡Te advertí que no metieras las narices en mis asuntos, chamo! ¡Muchachos, ciérrenle el paso y no lo dejen llegar al río!' },
    { who: 'Sander', text: '¡Emboscada! Si me agacho en la maleza alta (C) pierden mi rastro y puedo atacar por sorpresa (F) o usar el terreno (R).' },
  ],
  caiman_persecucion_rio: [
    { who: 'Radio · Caimán', text: '¿Creías que la curiara te salvaría en el Carrao? ¡Mis balsas ya tienen el cañón cerrado! ¡Lancen los barriles y no dejen que cruce vivo!' },
    { who: 'Radio · Nayara', text: '¡Sander, Caimán te está persiguiendo con sus lanchas! Esquiva los barriles incendiarios y acelera por el centro del río.' },
  ],
  caiman_duelo_isla: [
    { who: 'Caimán', text: 'Hasta aquí llegaste, hijo de Ernesto. Primero los guardaparques, luego los boteros… y hoy el salto se traga a uno más.' },
    { who: 'Sander', text: '¡Así que tú ordenaste las muertes en el Carrao! ¡Vamos a terminar esto aquí mismo!' },
  ],
  caiman_retirada: [
    { who: 'Caimán', text: '¡Maldita sea, este chamo pelea como un demonio de la selva! ¡Retirada al helicóptero! ¡Nos vemos en la cima del tepuy, Sander!' },
    { who: 'Sander', text: 'Caimán escapó herido… dejó caer pistas sobre su cómplice en el campamento. Tengo que seguir subiendo y cerrar este misterio.' },
  ],
  // ---------- Resolución del Misterio de las Muertes ----------
  misterio_caiman_traidor: [
    { who: 'Sander', text: 'Todo encaja: Caimán asesinó al botero y al guardaparques con plomo en el Churún, y un informante del campamento robó los frascos de Doña Bárbara para incriminarla con falsos amarres.' },
    { who: 'Radio · Dra. Montiel', text: '¡Evidencia irrefutable, Sander! Ya envié tu informe a Inparques y la fiscalía ambiental. Las muertes del Carrao no quedarán impunes.' },
  ],
  misterio_barbara: [
    { who: 'Sander', text: 'Los restos del jugo de mando no mienten: la macumba de Doña Bárbara desorientó a las víctimas en el pantanal y las dejó a merced de la selva y del río.' },
    { who: 'Doña Bárbara', text: 'Me acusas sin ver quién jala el gatillo en la sombra… Cuando llegues a Sarisariñama entenderás tu error.' },
  ],
  misterio_pacto: [
    { who: 'Sander', text: 'No actuaron solos: Caimán compró silencio con oro y aprovechó el miedo a los rezos de Doña Bárbara mientras ambos ocultaban lo que Ernesto descubrió en el tepuy.' },
    { who: 'Radio · Nayara', text: 'Ahora todo tiene sentido en Canaima… con ambos vigilándote, tendrás que confiar solo en tu instinto y en Kai.' },
  ],
  bienvenida_vuelta: [{ who: 'Sander', text: 'Sigamos. El río no espera.' }],
};

export interface MysteryClueDef {
  id: string;
  title: string;
  location: string;
  suspect: 'Doña Bárbara' | 'Caimán' | 'Conspiración';
  x: number;
  z: number;
  summary: string;
  dialogue: { who: string; text: string }[];
  journalId: string;
}

export const MYSTERY_CLUES: MysteryClueDef[] = [
  {
    id: 'clue_brebaje',
    title: 'Frasco de Jugo de Mando y Cinta Roja',
    location: 'Orilla del Pantanal Occidental',
    suspect: 'Doña Bárbara',
    x: -54,
    z: 404,
    summary: 'Hallado junto al lugar de la primera muerte: huele a raíces de amarre y brebaje de Doña Bárbara, pero el sello del frasco fue forzado.',
    journalId: 'clue_brebaje',
    dialogue: [
      { who: 'Sander', text: 'Un frasco roto con cinta roja y olor dulce y amargo… es el famoso jugo de mando de Doña Bárbara. Todos juran que su macumba mató al botero.' },
      { who: 'Sander', text: 'Espera… el tapón tiene marcas de navaja militar, no el nudo ritual del pantanal. Alguien quiso que lo encontráramos.' },
    ],
  },
  {
    id: 'clue_mercurio',
    title: 'Casquillo Calibre 9mm y Frasco de Mercurio',
    location: 'Campamento de Emboscada de Caimán',
    suspect: 'Caimán',
    x: 6,
    z: 386,
    summary: 'Un casquillo oculto entre cenizas y rastros de mercurio gris prueban que la segunda víctima murió por disparos de los mineros de Caimán.',
    journalId: 'clue_mercurio',
    dialogue: [
      { who: 'Sander', text: 'Aquí no hubo brujería: hay un casquillo percutido y espuma gris de mercurio en la arena.' },
      { who: 'Sander', text: 'El guardaparques descubrió las balsas ilegales de Caimán y lo silenciaron antes de que avisara por radio.' },
    ],
  },
  {
    id: 'clue_amarre',
    title: 'Amuleto Roto del Amarre de Selva',
    location: 'Santuario del Pantanal de Doña Bárbara',
    suspect: 'Conspiración',
    x: -74,
    z: 378,
    summary: 'Un amuleto con iniciales «E.V.» (Ernesto) demuestra que Doña Bárbara usó su amarre para esconder a un testigo herido lejos de los sicarios.',
    journalId: 'clue_amarre',
    dialogue: [
      { who: 'Sander', text: 'Un amuleto de cuerda tejida con las iniciales de mi papá… y una nota húmeda: «Bárbara me amarró en el pantanal para que Caimán no me remate».' },
      { who: 'Sander', text: 'Doña Bárbara es peligrosa y posesiva cuando se enamora… pero las ejecuciones en el río llevan otra firma.' },
    ],
  },
  {
    id: 'clue_diario_guarda',
    title: 'Libreta Ensangrentada del Guardaparques',
    location: 'Desembarco de Isla Ratón',
    suspect: 'Caimán',
    x: 78,
    z: -124,
    summary: 'Confirma que Caimán pagó a un soplón para robar brebajes del pantanal, culpar a Doña Bárbara y despejar la ruta al Auyantepuy.',
    journalId: 'clue_diario_guarda',
    dialogue: [
      { who: 'Sander', text: 'La libreta del guardaparques desaparecido… última entrada: «Caimán robó los brebajes del pantanal para sembrar pánico y culpar a Doña Bárbara».' },
      { who: 'Sander', text: 'Ya tengo las piezas del rompecabezas. Puedo consultar a Doña Bárbara en el pantanal o abrir el panel de Misterio (Tab) para dictar mi veredicto.' },
    ],
  },
  {
    id: 'clue_vision_barbara',
    title: 'Visión del Caldero de Doña Bárbara',
    location: 'Santuario del Pantanal (Consulta con Doña Bárbara)',
    suspect: 'Caimán',
    x: -68,
    z: 386,
    summary: 'Doña Bárbara leyó las evidencias en el humo de raíz roja: desenmascaró el montaje de Caimán y despertó en el pecho de Sander la conexión ancestral con el Monte Roraima.',
    journalId: 'clue_vision_barbara',
    dialogue: [
      { who: 'Doña Bárbara', text: 'El humo del caldero despejó la mentira: el asesino del Carrao jamás fue mi macumba, sino la ambición armada de Caimán.' },
    ],
  },
];

export interface JournalEntryDef {
  id: string;
  objectiveId: string;
  category: 'mision' | 'poi';
  location: string;
  title: string;
  reflection: string;
}

export const JOURNAL_ENTRIES: Record<string, JournalEntryDef> = {
  inicio: {
    id: 'inicio',
    objectiveId: 'inicio',
    category: 'poi',
    location: 'Laguna de Canaima',
    title: 'Orilla de arena rosada',
    reflection: 'Ka anota al pisar Canaima: el agua huele a lluvia antigua y hojas de selva. Allá al fondo los tepuyes parecen barcos de piedra anclados en la bruma. Empieza la ruta que dejó Ernesto.',
  },
  hablar_nayara: {
    id: 'hablar_nayara',
    objectiveId: 'hablar_nayara',
    category: 'mision',
    location: 'Playa de Canaima',
    title: 'La guía de Kamarata',
    reflection: 'Nayara conoce cada remolino del Carrao y no romantiza la montaña. Ka apunta su advertencia: el agua color té no está sucia, guarda la memoria de la selva. Hay que ganarse su confianza con hechos.',
  },
  subir_curiara: {
    id: 'subir_curiara',
    objectiveId: 'subir_curiara',
    category: 'mision',
    location: 'Embarcadero del Carrao',
    title: 'A flote en la curiara',
    reflection: 'Al empujar la curiara lejos de la orilla, el motor y el remo marcan el pulso del viaje. Ka observa cómo las palmas moriche se reflejan en un espejo oscuro mientras el Auyantepuy crece delante.',
  },
  navegar: {
    id: 'navegar',
    objectiveId: 'navegar',
    category: 'mision',
    location: 'Río Churún e Isla Ratón',
    title: 'El trueno que no cesa',
    reflection: 'Remontar el Cañón del Diablo encoge el cielo entre murallas verticales. Al desembarcar en Isla Ratón, Ka siente el vapor en la piel: Kerepakupai Vená retumba antes incluso de dejarse ver.',
  },
  mirador: {
    id: 'mirador',
    objectiveId: 'mirador',
    category: 'mision',
    location: 'Mirador Laime',
    title: 'El velo de casi mil metros',
    reflection: 'Entre helechos y raíces húmedas se abre el Mirador Laime. Ka se queda sin aliento frente al Salto Ángel: la columna de agua se deshace en nube antes de tocar las rocas.',
  },
  abuelo: {
    id: 'abuelo',
    objectiveId: 'abuelo',
    category: 'mision',
    location: 'Mirador Laime',
    title: 'Las palabras del abuelo Ramón',
    reflection: 'El abuelo Ramón habla del tepuy como de un anfitrión vivo, morada de los mawari. Ka escribe en el margen: nadie conquista esta montaña; solo se pide permiso para pasar.',
  },
  enigma: {
    id: 'enigma',
    objectiveId: 'enigma',
    category: 'mision',
    location: 'Piedras de Mawari',
    title: 'La luz que une las piedras',
    reflection: 'Cuando los tres prismas se alinearon, el haz rasgó la bruma y dibujó un arcoíris frente a la cascada. Ka copia las coordenadas del altar: Sarisariñama, y una señal vertical sobre la cima.',
  },
  fin: {
    id: 'fin',
    objectiveId: 'fin',
    category: 'mision',
    location: 'Kerepakupai Vená',
    title: 'Hacia el árbol Wazacá',
    reflection: 'El arcoíris sobre Kerepakupai Vená no cierra la ruta, la eleva. Ka mira hacia el haz luminoso en lo alto del Auyantepuy: la respuesta de Ernesto aguarda subiendo por La Rampa.',
  },
  rampa: {
    id: 'rampa',
    objectiveId: 'rampa',
    category: 'mision',
    location: 'La Rampa del Auyantepuy',
    title: 'Escalar entre cascadas y musgo',
    reflection: 'Cada resalte de arenisca exige calma, agua y pies firmes. Al coronar la cima y asegurar la escalera de cuerda, Ka comprueba cuán rápido la niebla puede borrar el horizonte.',
  },
  cima: {
    id: 'cima',
    objectiveId: 'cima',
    category: 'mision',
    location: 'Cima del Auyantepuy',
    title: 'Isla en el cielo',
    reflection: 'Arriba todo cambia: roca negra esculpida por milenios, grietas llenas de nubes y jardines de Heliamphora. Ka registra el viento helado que cambia el clima en cuestión de segundos.',
  },
  cristales: {
    id: 'cristales',
    objectiveId: 'cristales',
    category: 'mision',
    location: 'Valle de los Cristales',
    title: 'El latido del cuarzo',
    reflection: 'El Valle de los Cristales brilla incluso bajo cielo cerrado. Frente al cristal de luz, Ka comprende la regla de oro de esta travesía: toda elección deja una huella en la tormenta que viene.',
  },
  wazaca: {
    id: 'wazaca',
    objectiveId: 'wazaca',
    category: 'mision',
    location: 'Ruinas del Wazacá',
    title: 'El tocón de piedra',
    reflection: 'Las ruinas del mítico árbol Wazacá se alzan como un santuario tallado por el tiempo. Ka escucha el zumbido del haz saliendo de su corazón: aquí converge todo lo que buscaba Ernesto.',
  },
  despertar: {
    id: 'despertar',
    objectiveId: 'despertar',
    category: 'mision',
    location: 'Altar del Wazacá',
    title: 'El umbral del próximo capítulo',
    reflection: 'El altar despertó y el tepuy respondió de una forma que nadie podía prever. Ka cierra esta página con el pulso acelerado: las decisiones tomadas hoy marcarán el camino hacia el Capítulo IV.',
  },
  // ---------- Puntos de interés descubiertos en la exploración ----------
  poi_carrao: {
    id: 'poi_carrao',
    objectiveId: 'poi',
    category: 'poi',
    location: 'Río Carrao',
    title: 'Corriente de agua de té',
    reflection: 'Ka traza en el mapa el curso del Río Carrao. Sus aguas oscuras como café reflejan las nubes con nitidez de espejo; en las orillas, los moriches se inclinan sobre bancos de arenisca rojiza.',
  },
  poi_churun: {
    id: 'poi_churun',
    objectiveId: 'poi',
    category: 'poi',
    location: 'Río Churún · Cañón del Diablo',
    title: 'Entre murallas de piedra',
    reflection: 'Al adentrarse en el Río Churún el aire se enfría de golpe. Ka dibuja las paredes verticales que enmarcan el cielo como una grieta luminosa rumbo al corazón del Auyantepuy.',
  },
  poi_aldea: {
    id: 'poi_aldea',
    objectiveId: 'poi',
    category: 'poi',
    location: 'Aldea Pemón',
    title: 'Churuatas junto a la laguna',
    reflection: 'Ka descubre la comunidad pemón rodeada de sabana dorada. El olor a leña del fogón y los techos tejidos de palma moriche hablan de una convivencia serena con la montaña.',
  },
  poi_isla: {
    id: 'poi_isla',
    objectiveId: 'poi',
    category: 'poi',
    location: 'Isla Ratón',
    title: 'Desembarco bajo el estruendo',
    reflection: 'En Isla Ratón los helechos vibran con la brisa húmeda del salto. Ka anota que aquí termina la navegación y empieza el sendero verde hacia el Mirador Laime.',
  },
  poi_poza: {
    id: 'poi_poza',
    objectiveId: 'poi',
    category: 'poi',
    location: 'Poza de Kerepakupai Vená',
    title: 'Lluvia que sube desde el suelo',
    reflection: 'Al pie del Salto Ángel la caída se convierte en una llovizna perpetua que flota en todas direcciones. Ka resguarda el cuaderno bajo la camisa mientras anota la fuerza sobrecogedora del agua.',
  },
  poi_mirador: {
    id: 'poi_mirador',
    objectiveId: 'poi',
    category: 'poi',
    location: 'Mirador Laime',
    title: 'Balcón natural hacia el abismo',
    reflection: 'Desde las rocas del Mirador Laime se contempla entero el salto de Kerepakupai Vená. Ka marca el punto exacto donde las tres Piedras de Mawari atrapan los rayos del sol.',
  },
  poi_rampa: {
    id: 'poi_rampa',
    objectiveId: 'poi',
    category: 'poi',
    location: 'La Rampa',
    title: 'La única grieta en la muralla',
    reflection: 'La Rampa trepa en diagonal por el costado del tepuy entre cascadas, líquenes y piedra resbaladiza. Ka comprueba la cantimplora antes de encarar los primeros resaltes.',
  },
  poi_cima: {
    id: 'poi_cima',
    objectiveId: 'poi',
    category: 'poi',
    location: 'Cima del Auyantepuy',
    title: 'Un mundo perdido en las alturas',
    reflection: 'La meseta superior parece otro planeta: arenisca negra tallada por millones de años de lluvia, nubes pasando a la altura de las botas y viento que dobla cada brizna.',
  },
  poi_cristales: {
    id: 'poi_cristales',
    objectiveId: 'poi',
    category: 'poi',
    location: 'Valle de los Cristales',
    title: 'Alfombra de cuarzo rosado',
    reflection: 'El suelo del valle destella con puntas de cuarzo translúcido. Ka recuerda las palabras del abuelo Ramón: contemplar sin arrancar nada es la única forma de no romper el equilibrio del tepuy.',
  },
  poi_wazaca: {
    id: 'poi_wazaca',
    objectiveId: 'poi',
    category: 'poi',
    location: 'Ruinas del Wazacá',
    title: 'Raíces petrificadas del origen',
    reflection: 'En el centro de la cima se yerguen los restos de piedra del mítico árbol Wazacá. Ka dibuja los glifos luminosos que laten en armonía con el cielo cambiante.',
  },
  poi_orquideas: {
    id: 'poi_orquideas',
    objectiveId: 'poi',
    category: 'poi',
    location: 'Jardín de Orquídeas',
    title: 'Color escondido en la sabana',
    reflection: 'Ka encuentra un claro oculto en la ribera occidental repleto de orquídeas silvestres y mariposas morpho. Un refugio tranquilo lejos del rugido del río.',
  },
  // ---------- Reliquias de arcos narrativos y Pruebas de Luz ----------
  rel_brujula: {
    id: 'rel_brujula',
    objectiveId: 'relic',
    category: 'poi',
    location: 'Campamento de Canaima',
    title: 'La brújula de Ernesto',
    reflection: 'La aguja no señala al norte, sino hacia la cima del Auyantepuy. Ka transcribe el grabado de la tapa: «Sigue la luz, no el oro».',
  },
  rel_cocar: {
    id: 'rel_cocar',
    objectiveId: 'relic',
    category: 'poi',
    location: 'Aldea Pemón · Arco M',
    title: 'Huella de Krim y Lucha',
    reflection: 'Tres plumas de guacamaya atadas con hilo rojo cerca de la laguna. Ka anota que los pequeños de la aldea siguen luces extrañas cuando baja la neblina.',
  },
  rel_mineros: {
    id: 'rel_mineros',
    objectiveId: 'relic',
    category: 'poi',
    location: 'Isla Ratón · Arco G',
    title: 'Frecuencia de los mineros',
    reflection: 'Una radio abandonada en la playa confirma que los mineros ilegales no solo rastrean oro: están midiendo la señal de los cristales en la cima.',
  },
  rel_fogon: {
    id: 'rel_fogon',
    objectiveId: 'relic',
    category: 'poi',
    location: 'Sendero al Mirador Laime',
    title: 'El fogón y el tambor pemón',
    reflection: 'El calor del fogón devuelve el aliento antes de la subida. Ka recuerda el consejo de los ancianos: tres toques suaves al tambor anuncian respeto a la montaña.',
  },
  rel_guardaparques: {
    id: 'rel_guardaparques',
    objectiveId: 'relic',
    category: 'poi',
    location: 'Base de La Rampa',
    title: 'Suministros de Inparques',
    reflection: 'El maletín de los guardaparques permite reforzar la cantimplora para llevar hasta cinco tragos de agua fresca. Vital para encarar la pared de arenisca.',
  },
  rel_sello: {
    id: 'rel_sello',
    objectiveId: 'relic',
    category: 'poi',
    location: 'Meseta del Auyantepuy',
    title: 'Estela de Sarisariñama y Roraima',
    reflection: 'La espiral tallada en roca negra enlaza este tepuy con simas ocultas en la selva. Ka presiente que el viaje apenas ha abierto su primer capítulo grande.',
  },
  trial_sabana: {
    id: 'trial_sabana',
    objectiveId: 'trial',
    category: 'mision',
    location: 'Laguna de Canaima',
    title: 'Prueba de Luz: Carrera de la Sabana',
    reflection: 'Al atravesar los cuatro aros dorados a toda carrera, el viento de la sabana respondió como si el tepuy pusiera a prueba el paso de Sander.',
  },
  trial_isla: {
    id: 'trial_isla',
    objectiveId: 'trial',
    category: 'mision',
    location: 'Mirador Laime',
    title: 'Prueba de Luz: Senda del Estruendo',
    reflection: 'Saltar entre rocas húmedas bajo el rugido del Salto Ángel fue una descarga de adrenalina pura. Los mawari premiaron la agilidad con un destello claro.',
  },
  trial_cima: {
    id: 'trial_cima',
    objectiveId: 'trial',
    category: 'mision',
    location: 'Cima del Auyantepuy',
    title: 'Prueba de Luz: Salto sobre las Nubes',
    reflection: 'Correr sobre la meseta entre la neblina y cruzar el último anillo dorado dejó a Sander sin aliento y con el corazón latiendo al ritmo del cielo.',
  },
  barbara_pantanal: {
    id: 'barbara_pantanal',
    objectiveId: 'barbara',
    category: 'mision',
    location: 'Pantanal de Doña Bárbara',
    title: 'La Dueña de los Pantanales',
    reflection: 'Entre velas rojas, humo de raíces y aguas oscuras habita Doña Bárbara. Su fama de macumba y jugos de mando hiela la sangre, pero su dominio sobre la selva oculta verdades que nadie más se atreve a pronunciar.',
  },
  emboscada_caiman: {
    id: 'emboscada_caiman',
    objectiveId: 'caiman',
    category: 'mision',
    location: 'Orilla de Canaima y Río Carrao',
    title: 'Atentado de los Hombres del Mercurio',
    reflection: 'Caimán pasó de las amenazas a las balas y emboscadas. Ocultarse entre los helechos y aprovechar la fuerza del terreno fue la única forma de voltear la cacería a favor de Sander.',
  },
  duelo_caiman: {
    id: 'duelo_caiman',
    objectiveId: 'caiman',
    category: 'mision',
    location: 'Isla Ratón · Arena de Emboscada',
    title: 'Duelo táctico contra Caimán',
    reflection: 'Frente al estruendo del Salto Ángel, Caimán acorraló a Sander con sus sicarios y bombas de bengala. Combinar sigilo, esquivas y la ayuda de Kai lo obligó a huir hacia su helicóptero.',
  },
  clue_brebaje: {
    id: 'clue_brebaje',
    objectiveId: 'misterio',
    category: 'poi',
    location: 'Pantanal Occidental',
    title: 'Evidencia #1: Jugo de mando manipulado',
    reflection: 'El frasco de brebaje hallado junto a la primera víctima del Carrao parece obra de Doña Bárbara, pero las marcas de corte indican que alguien lo sembró como señuelo.',
  },
  clue_mercurio: {
    id: 'clue_mercurio',
    objectiveId: 'misterio',
    category: 'poi',
    location: 'Campamento de Caimán',
    title: 'Evidencia #2: Plomo y mercurio negro',
    reflection: 'Casquillos de bala y mercurio en la orilla demuestran que los sicarios de Caimán ejecutaron al guardaparques cuando descubrió sus balsas ilegales.',
  },
  clue_amarre: {
    id: 'clue_amarre',
    objectiveId: 'misterio',
    category: 'poi',
    location: 'Santuario del Pantanal',
    title: 'Evidencia #3: El amarre que salvó una vida',
    reflection: 'Un amuleto con las iniciales de Ernesto confirma que Doña Bárbara usó sus amarres de selva para esconder a los sobrevivientes del acecho de Caimán.',
  },
  clue_diario_guarda: {
    id: 'clue_diario_guarda',
    objectiveId: 'misterio',
    category: 'poi',
    location: 'Isla Ratón',
    title: 'Evidencia #4: La libreta del guardaparques',
    reflection: 'La última anotación confirma el montaje: Caimán robó brebajes de Doña Bárbara para sembrar terror sobrenatural mientras eliminaba testigos en el río.',
  },
  clue_vision_barbara: {
    id: 'clue_vision_barbara',
    objectiveId: 'misterio',
    category: 'mision',
    location: 'Santuario del Pantanal de Doña Bárbara',
    title: 'Evidencia Clave #5: Visión del Caldero y Corazón de Roraima',
    reflection: 'Doña Bárbara leyó las pistas en el humo sagrado, desenmascaró la farsa de Caimán y unió el corazón de Sander con la energía ancestral del Monte Roraima.',
  },
  misterio_resuelto: {
    id: 'misterio_resuelto',
    objectiveId: 'misterio',
    category: 'mision',
    location: 'Parque Nacional Canaima',
    title: 'Veredicto de las Muertes del Carrao',
    reflection: 'Sander reunió las pruebas junto a Doña Bárbara entre el pantanal, el río y la isla para señalar al responsable de las muertes. Esta verdad sacudirá a toda la región en el Capítulo IV.',
  },
};

export interface AchievementDef {
  id: string;
  title: string;
  desc: string;
  category: 'narrativa' | 'exploración' | 'secreto';
  icon: string;
  secret?: boolean;
  localizedTitle?: LocalizedText;
  localizedDesc?: LocalizedText;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'primer_paso', title: 'Rumbo al Carrao', desc: 'Habla con Nayara e inicia la travesía desde Canaima.', category: 'narrativa', icon: '🛶',
    localizedTitle: { 'es-VE': 'Rumbo al Carrao', 'pt-BR': 'Rumo ao Carrao', 'en-US': 'Bound for the Carrao' },
    localizedDesc: { 'es-VE': 'Habla con Nayara e inicia la travesía desde Canaima.', 'pt-BR': 'Fale com Nayara e inicie a travessia desde Canaima.', 'en-US': 'Speak with Nayara and begin your journey from Canaima.' } },
  { id: 'navegante', title: 'Piloto de Curiara', desc: 'Remonta los ríos Carrao y Churún hasta desembarcar en Isla Ratón.', category: 'narrativa', icon: '🌊',
    localizedTitle: { 'es-VE': 'Piloto de Curiara', 'pt-BR': 'Piloto de Curiara', 'en-US': 'Curiara Navigator' },
    localizedDesc: { 'es-VE': 'Remonta los ríos Carrao y Churún hasta desembarcar en Isla Ratón.', 'pt-BR': 'Navegue pelos rios Carrao e Churún até desembarcar na Ilha Ratón.', 'en-US': 'Paddle up the Carrao and Churún rivers to reach Isla Ratón.' } },
  { id: 'luz_mawari', title: 'Portador de la Luz', desc: 'Alinea las Piedras de Mawari y revela el arcoíris sobre Kerepakupai Vená.', category: 'narrativa', icon: '🌈',
    localizedTitle: { 'es-VE': 'Portador de la Luz', 'pt-BR': 'Portador da Luz', 'en-US': 'Light Bearer' },
    localizedDesc: { 'es-VE': 'Alinea las Piedras de Mawari y revela el arcoíris sobre Kerepakupai Vená.', 'pt-BR': 'Alinhe as Pedras de Mawari e revele o arco-íris sobre Kerepakupai Vená.', 'en-US': 'Align the Mawari Stones and awaken the rainbow over Angel Falls.' } },
  { id: 'respeto_tepuy', title: 'Huésped de los Mawari', desc: 'Pide permiso al tepuy junto al abuelo Ramón antes de ascender.', category: 'narrativa', icon: '🪶',
    localizedTitle: { 'es-VE': 'Huésped de los Mawari', 'pt-BR': 'Hóspede dos Mawari', 'en-US': 'Guest of the Mawari' },
    localizedDesc: { 'es-VE': 'Pide permiso al tepuy junto al abuelo Ramón antes de ascender.', 'pt-BR': 'Peça permissão ao tepui junto ao avô Ramón antes de subir.', 'en-US': 'Ask the tepui for permission alongside Grandfather Ramón before climbing.' } },
  { id: 'techo_mundo', title: 'Sobre las Nubes', desc: 'Escala La Rampa y conquista la cima del Auyantepuy.', category: 'narrativa', icon: '⛰️',
    localizedTitle: { 'es-VE': 'Sobre las Nubes', 'pt-BR': 'Acima das Nuvens', 'en-US': 'Above the Clouds' },
    localizedDesc: { 'es-VE': 'Escala La Rampa y conquista la cima del Auyantepuy.', 'pt-BR': 'Escale La Rampa e conquiste o cume do Auyantepuy.', 'en-US': 'Climb La Rampa and reach the summit of Auyantepui.' } },
  { id: 'umbral_cap4', title: 'Ecos del Wazacá', desc: 'Despierta el altar del Wazacá y alcanza el desenlace del Capítulo III.', category: 'narrativa', icon: '✨',
    localizedTitle: { 'es-VE': 'Ecos del Wazacá', 'pt-BR': 'Ecos do Wazacá', 'en-US': 'Echoes of Wazacá' },
    localizedDesc: { 'es-VE': 'Despierta el altar del Wazacá y alcanza el desenlace del Capítulo III.', 'pt-BR': 'Desperte o altar do Wazacá e alcance o desfecho do Capítulo III.', 'en-US': 'Awaken the Wazacá altar and reach the finale of Chapter III.' } },
  { id: 'primer_coleccionable', title: 'Cuaderno de Campo', desc: 'Registra tu primer hallazgo coleccionable en la mochila.', category: 'exploración', icon: '🎒',
    localizedTitle: { 'es-VE': 'Cuaderno de Campo', 'pt-BR': 'Caderno de Campo', 'en-US': 'Field Notebook' },
    localizedDesc: { 'es-VE': 'Registra tu primer hallazgo coleccionable en la mochila.', 'pt-BR': 'Registre seu primeiro achado colecionável na mochila.', 'en-US': 'Log your first collectible specimen in your backpack.' } },
  { id: 'naturalista_tepuy', title: 'Naturalista de los Tepuyes', desc: 'Documenta 3 especies de flora o fauna endémica en tu mochila.', category: 'exploración', icon: '🦋',
    localizedTitle: { 'es-VE': 'Naturalista de los Tepuyes', 'pt-BR': 'Naturalista dos Tepuis', 'en-US': 'Tepui Naturalist' },
    localizedDesc: { 'es-VE': 'Documenta 3 especies de flora o fauna endémica en tu mochila.', 'pt-BR': 'Documente 3 espécies de flora ou fauna endêmica na sua mochila.', 'en-US': 'Document 3 endemic flora or fauna species in your backpack.' } },
  { id: 'solo_fotos', title: 'Llévate solo fotos', desc: 'Fotografía 4 hallazgos de la Galería y desbloquea la Franela Vinotinto.', category: 'exploración', icon: '📷',
    localizedTitle: { 'es-VE': 'Llévate solo fotos', 'pt-BR': 'Leve apenas fotos', 'en-US': 'Take Only Photos' },
    localizedDesc: { 'es-VE': 'Fotografía 4 hallazgos de la Galería y desbloquea la Franela Vinotinto.', 'pt-BR': 'Fotografe 4 achados da Galeria e desbloqueie a Camisa Vinotinto.', 'en-US': 'Photograph 4 Gallery finds and unlock the Vinotinto Jersey.' } },
  { id: 'enciclopedia_roraima', title: 'Enciclopedia del Roraima', desc: 'Completa todos los hallazgos coleccionables de la mochila.', category: 'exploración', icon: '📚',
    localizedTitle: { 'es-VE': 'Enciclopedia del Roraima', 'pt-BR': 'Enciclopédia do Roraima', 'en-US': 'Roraima Encyclopedia' },
    localizedDesc: { 'es-VE': 'Completa todos los hallazgos coleccionables de la mochila.', 'pt-BR': 'Complete todos os achados colecionáveis da mochila.', 'en-US': 'Complete every collectible flora and fauna entry in the backpack.' } },
  { id: 'fotografo_tepuy', title: 'Ojo de los Tepuyes', desc: 'Captura y guarda una fotografía en la Galería usando el Modo Foto.', category: 'exploración', icon: '🎞️',
    localizedTitle: { 'es-VE': 'Ojo de los Tepuyes', 'pt-BR': 'Olho dos Tepuis', 'en-US': 'Eye of the Tepuis' },
    localizedDesc: { 'es-VE': 'Captura y guarda una fotografía en la Galería usando el Modo Foto.', 'pt-BR': 'Capture e salve uma fotografia na Galeria usando o Modo Foto.', 'en-US': 'Capture and save a photograph to the Gallery using Photo Mode.' } },
  { id: 'sobreviviente_tormenta', title: 'Hijo de la Tormenta', desc: 'Explora el parque durante una lluvia tropical o neblina densa de cumbre.', category: 'exploración', icon: '🌧️',
    localizedTitle: { 'es-VE': 'Hijo de la Tormenta', 'pt-BR': 'Filho da Tempestade', 'en-US': 'Storm Walker' },
    localizedDesc: { 'es-VE': 'Explora el parque durante una lluvia tropical o neblina densa de cumbre.', 'pt-BR': 'Explore o parque durante uma chuva tropical ou neblina densa de cume.', 'en-US': 'Explore the park during a tropical downpour or dense summit fog.' } },
  { id: 'caminante_sabana', title: 'Caminante de la Sabana', desc: 'Recorre más de 350 metros explorando Canaima y la Gran Sabana.', category: 'exploración', icon: '🥾',
    localizedTitle: { 'es-VE': 'Caminante de la Sabana', 'pt-BR': 'Caminhante da Sabana', 'en-US': 'Savanna Trekker' },
    localizedDesc: { 'es-VE': 'Recorre más de 350 metros explorando Canaima y la Gran Sabana.', 'pt-BR': 'Percorra mais de 350 metros explorando Canaima e a Gran Sabana.', 'en-US': 'Travel over 350 meters exploring Canaima and the Gran Sabana.' } },
  { id: 'flora_viva', title: 'Susurro de la Sabana', desc: 'Despierta la flora interactiva de la Gran Sabana (dormideras o flores de esporas).', category: 'exploración', icon: '🌺',
    localizedTitle: { 'es-VE': 'Susurro de la Sabana', 'pt-BR': 'Sussurro da Sabana', 'en-US': 'Whisper of the Savanna' },
    localizedDesc: { 'es-VE': 'Despierta la flora interactiva de la Gran Sabana (dormideras o flores de esporas).', 'pt-BR': 'Desperte a flora interativa da Gran Sabana.', 'en-US': 'Awaken the interactive flora of the Gran Sabana.' } },
  { id: 'buscador_pistas', title: 'Hilos del Sanderverse', desc: 'Descubre 3 reliquias o pistas conectadas a los arcos narrativos.', category: 'exploración', icon: '🧭',
    localizedTitle: { 'es-VE': 'Hilos del Sanderverse', 'pt-BR': 'Fios do Sanderverse', 'en-US': 'Threads of the Sanderverse' },
    localizedDesc: { 'es-VE': 'Descubre 3 reliquias o pistas conectadas a los arcos narrativos.', 'pt-BR': 'Descubra 3 relíquias ou pistas conectadas aos arcos narrativos.', 'en-US': 'Discover 3 story relics or clues across Canaima.' } },
  { id: 'prueba_luz', title: 'Paso del Relámpago', desc: 'Supera tu primera Prueba de Luz Mawari antes de que se agote el tiempo.', category: 'exploración', icon: '⚡',
    localizedTitle: { 'es-VE': 'Paso del Relámpago', 'pt-BR': 'Passo do Relâmpago', 'en-US': 'Lightning Stride' },
    localizedDesc: { 'es-VE': 'Supera tu primera Prueba de Luz Mawari antes de que se agote el tiempo.', 'pt-BR': 'Complete sua primeira Prova de Luz Mawari antes do tempo acabar.', 'en-US': 'Complete your first Mawari Light Trial before time runs out.' } },
  { id: 'maestro_luz', title: 'Corredor de los Tepuyes', desc: 'Supera las 3 Pruebas de Luz Mawari repartidas entre Canaima y la cima.', category: 'exploración', icon: '🏅',
    localizedTitle: { 'es-VE': 'Corredor de los Tepuyes', 'pt-BR': 'Corredor dos Tepuis', 'en-US': 'Tepui Runner' },
    localizedDesc: { 'es-VE': 'Supera las 3 Pruebas de Luz Mawari repartidas entre Canaima y la cima.', 'pt-BR': 'Complete as 3 Provas de Luz Mawari entre Canaima e o cume.', 'en-US': 'Complete all 3 Mawari Light Trials from Canaima to the summit.' } },
  { id: 'secreto_aldea', title: 'Aldea entre Churuatas', desc: 'Descubre la zona secreta de la comunidad pemón junto a la laguna.', category: 'secreto', icon: '🏕️', secret: true,
    localizedTitle: { 'es-VE': 'Aldea entre Churuatas', 'pt-BR': 'Aldeia entre Churuatas', 'en-US': 'Village Among Churuatas' },
    localizedDesc: { 'es-VE': 'Descubre la zona secreta de la comunidad pemón junto a la laguna.', 'pt-BR': 'Descubra a zona secreta da comunidade pemón junto à laguna.', 'en-US': 'Discover the hidden Pemón village beside Canaima Lagoon.' } },
  { id: 'secreto_poza', title: 'Al pie del Trueno', desc: 'Descubre la zona secreta de la poza brumosa bajo el Salto Ángel.', category: 'secreto', icon: '💧', secret: true,
    localizedTitle: { 'es-VE': 'Al pie del Trueno', 'pt-BR': 'Aos Pés do Trovão', 'en-US': 'At the Foot of Thunder' },
    localizedDesc: { 'es-VE': 'Descubre la zona secreta de la poza brumosa bajo el Salto Ángel.', 'pt-BR': 'Descubra a zona secreta da poça enevoada sob o Salto Ángel.', 'en-US': 'Discover the misty plunge pool beneath Angel Falls.' } },
  { id: 'secreto_orilla', title: 'Jardín de Orquídeas', desc: 'Descubre la orilla occidental oculta de Canaima cubierta de flores silvestres.', category: 'secreto', icon: '🌸', secret: true,
    localizedTitle: { 'es-VE': 'Jardín de Orquídeas', 'pt-BR': 'Jardim de Orquídeas', 'en-US': 'Orchid Garden' },
    localizedDesc: { 'es-VE': 'Descubre la orilla occidental oculta de Canaima cubierta de flores silvestres.', 'pt-BR': 'Descubra a margem ocidental oculta de Canaima coberta de flores silvestres.', 'en-US': 'Discover Canaima’s hidden western shore covered in wild orchids.' } },
  { id: 'duena_pantanales', title: 'Dueña de los Pantanales', desc: 'Encuentra a Doña Bárbara en el pantanal y decide tu destino ante su jugo de mando.', category: 'narrativa', icon: '🕯️',
    localizedTitle: { 'es-VE': 'Dueña de los Pantanales', 'pt-BR': 'Dona dos Pantanais', 'en-US': 'Mistress of the Marshes' },
    localizedDesc: { 'es-VE': 'Encuentra a Doña Bárbara en el pantanal y decide tu destino ante su jugo de mando.', 'pt-BR': 'Encontre Doña Bárbara no pantanal e decida seu destino diante de seu brebaje.', 'en-US': 'Confront Doña Bárbara in the marshlands and choose your fate before her brew.' } },
  { id: 'cazador_emboscadas', title: 'Contraataque en el Carrao', desc: 'Sobrevive a un atentado de Caimán y derrota a sus sicarios o fuérzalo a retirarse.', category: 'narrativa', icon: '⚔️',
    localizedTitle: { 'es-VE': 'Contraataque en el Carrao', 'pt-BR': 'Contra-ataque no Carrao', 'en-US': 'Carrao Counterstrike' },
    localizedDesc: { 'es-VE': 'Sobrevive a un atentado de Caimán y derrota a sus sicarios o fuérzalo a retirarse.', 'pt-BR': 'Sobreviva a um atentado de Caimán e derrote seus capangas ou force sua retirada.', 'en-US': 'Survive Caimán’s ambush and defeat his raiders or force his retreat.' } },
  { id: 'maestro_sigilo', title: 'Sombra de la Selva', desc: 'Ejecuta un golpe crítico desde ocultación en la maleza combinado con una habilidad de terreno.', category: 'exploración', icon: '🌿',
    localizedTitle: { 'es-VE': 'Sombra de la Selva', 'pt-BR': 'Sombra da Selva', 'en-US': 'Jungle Shadow' },
    localizedDesc: { 'es-VE': 'Ejecuta un golpe crítico desde ocultación en la maleza combinado con una habilidad de terreno.', 'pt-BR': 'Execute um golpe crítico a partir da ocultação na mata combinado com poder do terreno.', 'en-US': 'Land a stealth bush ambush critical strike paired with a terrain ability.' } },
  { id: 'detective_carrao', title: 'Misterio del Carrao Resuelto', desc: 'Reúne las evidencias junto a Doña Bárbara y resuelve el misterio de las muertes en el pantanal y el río.', category: 'narrativa', icon: '🔍',
    localizedTitle: { 'es-VE': 'Misterio del Carrao Resuelto', 'pt-BR': 'Mistério do Carrao Resolvido', 'en-US': 'Carrao Mystery Solved' },
    localizedDesc: { 'es-VE': 'Reúne las evidencias junto a Doña Bárbara y resuelve el misterio de las muertes en el pantanal y el río.', 'pt-BR': 'Reúna as evidências junto a Doña Bárbara e resolva o mistério das mortes no pantanal e no rio.', 'en-US': 'Gather the forensic clues with Doña Bárbara and solve the Carrao river murders.' } },
  { id: 'corazon_ancestral', title: 'Corazón Ancestral de Roraima', desc: 'Alcanza el 100% de conexión entre el corazón de Sander y la energía sagrada del Monte Roraima.', category: 'narrativa', icon: '💠',
    localizedTitle: { 'es-VE': 'Corazón Ancestral de Roraima', 'pt-BR': 'Coração Ancestral de Roraima', 'en-US': 'Ancestral Heart of Roraima' },
    localizedDesc: { 'es-VE': 'Alcanza el 100% de conexión entre el corazón de Sander y la energía sagrada del Monte Roraima.', 'pt-BR': 'Alcance 100% de conexão entre o coração de Sander e a energia sagrada do Monte Roraima.', 'en-US': 'Reach 100% spiritual resonance between Sander’s heart and the sacred energy of Mount Roraima.' } },
];

export interface SecretZoneDef {
  id: string;
  achievementId: string;
  name: string;
  x: number;
  z: number;
  radius: number;
}

export const SECRET_ZONES: SecretZoneDef[] = [
  { id: 'sec_aldea', achievementId: 'secreto_aldea', name: 'Zona secreta · Aldea Pemón', x: 74, z: 194, radius: 28 },
  { id: 'sec_poza', achievementId: 'secreto_poza', name: 'Zona secreta · Poza de Kerepakupai Vená', x: 62, z: -206, radius: 28 },
  { id: 'sec_orilla', achievementId: 'secreto_orilla', name: 'Zona secreta · Jardín de Orquídeas', x: -64, z: 452, radius: 22 },
];

export interface PhotoFilterDef {
  id: string;
  name: string;
  /** RGB tint multiplier */
  tint: [number, number, number];
  /** Warmth / sunset highlight shift */
  sunset: [number, number, number];
  saturation: number;
  contrast: number;
  vignette: number;
  /** Edge-preserving optical unsharp-mask strength (0..1.5) */
  sharpness?: number;
  /** Wider-radius geological micro-contrast / clarity (0..1.0) */
  clarity?: number;
  /** Circular polarizer CPL sky deepening & glare suppression (0..1.0) */
  polarize?: number;
  /** Red-filtered architectural/landscape monochrome mix (0..1.0) */
  monochrome?: number;
  /** Soft romantic highlight halation/diffusion (e.g. Telenovela) */
  dreamGlow?: number;
  /** Subtle 35mm organic film grain (e.g. Cine Documental / Analógica) */
  grain?: number;
  /** Shadow split-toning RGB offset */
  shadowTint?: [number, number, number];
}

export const PHOTO_FILTERS: PhotoFilterDef[] = [
  {
    id: 'natural',
    name: 'Natural',
    tint: [1.0, 1.0, 1.0],
    sunset: [0.0, 0.0, 0.0],
    saturation: 1.02,
    contrast: 1.04,
    vignette: 0.14,
    sharpness: 0.25,
    clarity: 0.15,
    polarize: 0.08,
  },
  {
    id: 'polarizador_cpl',
    name: 'Polarizador CPL',
    tint: [0.99, 1.01, 1.03],
    sunset: [0.06, 0.04, 0.0],
    saturation: 1.15,
    contrast: 1.18,
    vignette: 0.24,
    sharpness: 0.62,
    clarity: 0.44,
    polarize: 0.82,
    shadowTint: [-0.015, 0.01, 0.025],
  },
  {
    id: 'zeiss_geologico',
    name: 'Zeiss Geológico',
    tint: [1.03, 1.01, 0.98],
    sunset: [0.08, 0.04, 0.01],
    saturation: 1.08,
    contrast: 1.24,
    vignette: 0.28,
    sharpness: 0.86,
    clarity: 0.64,
    polarize: 0.38,
    grain: 0.012,
    shadowTint: [-0.018, 0.008, 0.024],
  },
  {
    id: 'velvia_tepuy',
    name: 'Velvia 50 Tepuy',
    tint: [1.04, 1.01, 0.99],
    sunset: [0.14, 0.05, 0.03],
    saturation: 1.28,
    contrast: 1.26,
    vignette: 0.30,
    sharpness: 0.66,
    clarity: 0.48,
    polarize: 0.56,
    grain: 0.016,
    shadowTint: [-0.025, 0.01, 0.032],
  },
  {
    id: 'kodachrome_64',
    name: 'Kodachrome 64',
    tint: [1.07, 1.0, 0.91],
    sunset: [0.14, 0.07, 0.01],
    saturation: 1.14,
    contrast: 1.22,
    vignette: 0.34,
    sharpness: 0.56,
    clarity: 0.40,
    polarize: 0.26,
    grain: 0.028,
    shadowTint: [0.02, 0.005, -0.015],
  },
  {
    id: 'leica_monocromo',
    name: 'Leica P&B',
    tint: [1.01, 1.0, 0.98],
    sunset: [0.02, 0.02, 0.01],
    saturation: 0.0,
    contrast: 1.38,
    vignette: 0.38,
    sharpness: 0.92,
    clarity: 0.74,
    polarize: 0.58,
    monochrome: 1.0,
    grain: 0.034,
    shadowTint: [-0.01, -0.008, -0.005],
  },
  {
    id: 'documental',
    name: 'Cine Documental',
    tint: [0.97, 1.02, 1.03],
    sunset: [0.08, 0.04, 0.0],
    saturation: 0.94,
    contrast: 1.20,
    vignette: 0.32,
    sharpness: 0.48,
    clarity: 0.36,
    polarize: 0.24,
    dreamGlow: 0.03,
    grain: 0.038,
    shadowTint: [-0.035, 0.015, 0.05],
  },
  {
    id: 'telenovela',
    name: 'Telenovela',
    tint: [1.14, 1.02, 0.88],
    sunset: [0.24, 0.14, 0.06],
    saturation: 1.24,
    contrast: 0.94,
    vignette: 0.24,
    sharpness: 0.0,
    clarity: 0.0,
    dreamGlow: 0.44,
    grain: 0.012,
    shadowTint: [0.05, 0.02, -0.01],
  },
  {
    id: 'atardecer',
    name: 'Atardecer Roraima',
    tint: [1.16, 0.93, 0.78],
    sunset: [0.26, 0.07, 0.10],
    saturation: 1.22,
    contrast: 1.16,
    vignette: 0.32,
    sharpness: 0.48,
    clarity: 0.34,
    polarize: 0.30,
    dreamGlow: 0.10,
  },
  {
    id: 'kerepakupai',
    name: 'Bruma Kerepakupai',
    tint: [0.90, 1.02, 1.10],
    sunset: [0.02, 0.08, 0.14],
    saturation: 0.96,
    contrast: 1.12,
    vignette: 0.26,
    sharpness: 0.44,
    clarity: 0.32,
    polarize: 0.36,
    shadowTint: [-0.02, 0.02, 0.05],
  },
];

export const CONTROLS: [string, string][] = [
  ['W A S D / flechas', 'Moverse / remar'], ['Ratón / rueda', 'Cámara (clic para capturar) / acercar-alejar'], ['Shift', 'Correr (gasta resistencia)'],
  ['Espacio', 'Saltar'], ['C', 'Agacharse / Ocultarse en la maleza (Sigilo)'],
  ['F', 'Golpe de Machete (×2.2 daño crítico + aturdir desde sigilo)'],
  ['R', 'Poder de Terreno MOBA (Selva: Raíces · Agua: Niebla · Roca: Estallido)'],
  ['X', 'Esquiva / Rodar Sombra (invulnerabilidad contra ataques y bombas)'],
  ['K', 'Llamar a Kai (embiste y aturde al enemigo cercano)'],
  ['E', 'Interactuar / pistas / pruebas / curiara'], ['Q', 'Pulso de Ernesto (detecta pistas, evidencias y objetivos)'],
  ['L', 'Latido del Corazón Ancestral (conexión sagrada con Roraima: energía, guía y alivio)'],
  ['1', 'Beber de la cantimplora (recupera vida y resistencia)'], ['J', 'Abrir Diario de Viaje directamente'],
  ['Tab o I', 'Galería, Diario, Misterio, Logros, Mochila, Vestimentas, Mapa'], ['M', 'Minimapa'], ['P', 'Modo foto cinematográfico'], ['T', 'Avanzar ciclo solar de 24 horas'], ['Esc', 'Pausa'],
];

export const TOUCH_HELP: [string, string][] = [
  ['Izquierda', 'Arrastra para moverte o remar'], ['Derecha', 'Arrastra para mirar'], ['✋', 'Acción contextual: hablar, pistas, evidencias, foto, curiara'],
  ['⚔️ / 🌿 / ⚡ / 🐕', 'Barra táctica MOBA inferior: Machete, Poder de Terreno, Esquiva y Kai'],
  ['⤒', 'Saltar'], ['🏃', 'Correr'], ['🧭', 'Pulso de Ernesto'],
  ['💧', 'Beber de la cantimplora'], ['📖', 'Diario y Misterio'], ['🎒', 'Galería, logros y mochila'], ['📷', 'Modo foto'], ['🌅', 'Ciclo atmosférico'], ['❚❚', 'Pausa'],
];
