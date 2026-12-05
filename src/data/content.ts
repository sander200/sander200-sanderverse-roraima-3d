// Contenido del vertical slice "Capítulo III — Kerepakupai Vená" (todo en español).

export interface GalleryItem {
  id: string; name: string; kind: 'flora' | 'fauna' | 'cultura' | 'geología' | 'historia';
  pos: { x: number; z: number }; desc: string; dato: string; color: number; image: string;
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
    image: '/src/assets/images/salto_angel_anime_1795920461389.jpg',
  },
  {
    id: 'gran_sabana',
    title: 'Horizonte de la Gran Sabana',
    location: 'Gran Sabana · Tepuyes',
    caption: 'Sabanas doradas, palmas moriche y murallas milenarias de arenisca bañadas por el atardecer.',
    image: '/src/assets/images/gran_sabana_anime_1795920462159.jpg',
  },
  {
    id: 'laguna_canaima',
    title: 'Laguna de Canaima y Curiara',
    location: 'Sector Occidental · Río Carrao',
    caption: 'Arena rosada, aguas color té que reflejan las nubes y la curiara lista para remontar el río.',
    image: '/src/assets/images/laguna_canaima_anime_1795920463249.jpg',
  },
  {
    id: 'flora_tepuy',
    title: 'Jardín de los Tepuyes',
    location: 'Orquídeas y Heliamphora',
    caption: 'Orquídeas silvestres y plantas jarra del sol cubiertas de rocío en la humedad de la selva.',
    image: '/src/assets/images/flora_tepuy_anime_1795920464641.jpg',
  },
  {
    id: 'gallito_rocas',
    title: 'Gallito de las Rocas',
    location: 'Isla Ratón · Selva de Galería',
    caption: 'Un destello naranja entre helechos y vapor de río anunciando la cercanía del salto.',
    image: '/src/assets/images/gallito_rocas_anime_1795920466037.jpg',
  },
  {
    id: 'petroglifo_tepuy',
    title: 'Petroglifos de Makunaima',
    location: 'Orilla del Carrao',
    caption: 'Espirales ancestrales talladas en arenisca roja mirando hacia el tepuy en el crepúsculo.',
    image: '/src/assets/images/petroglifo_tepuy_anime_1795920465781.jpg',
  },
];

// "Llévate solo fotos": la galería registra hallazgos; nada natural se extrae.
export const GALLERY: GalleryItem[] = [
  { id: 'diario', name: 'Página del diario de Ernesto', kind: 'historia', pos: { x: -8, z: 446 }, color: 0xf2e6c8,
    image: '/src/assets/images/laguna_canaima_anime_1795920463249.jpg',
    desc: '«Si alguna vez lees esto, Sander: el río sabe el camino. Sube por el Carrao, entra al Churún. Donde cae el agua, la luz abre la puerta.»',
    dato: 'Tu padre volaba avionetas entre Ciudad Bolívar y Canaima. Esta página estaba escondida bajo el embarcadero.' },
  { id: 'orquidea', name: 'Orquídea de sabana (Epidendrum)', kind: 'flora', pos: { x: -62, z: 452 }, color: 0xd96bc4,
    image: '/src/assets/images/flora_tepuy_anime_1795920464641.jpg',
    desc: 'Flores pequeñas, intensas, que crecen sobre rocas y troncos en la Gran Sabana y Canaima.',
    dato: 'Venezuela tiene más de 1.500 especies de orquídeas. La flor nacional es la Cattleya mossiae.' },
  { id: 'petroglifo', name: 'Petroglifo de Makunaima', kind: 'cultura', pos: { x: -52, z: 66 }, color: 0xb88a5a,
    image: '/src/assets/images/petroglifo_tepuy_anime_1795920465781.jpg',
    desc: 'Espirales grabadas en arenisca en la orilla del Carrao (puedes fotografiarlas desde la curiara). Para los pemón, Makunaima y sus hermanos, hijos del Sol, dieron forma a la tierra.',
    dato: 'Respeta los sitios sagrados: no se tocan, no se marcan, no se mueven.' },
  { id: 'gallito', name: 'Gallito de las rocas', kind: 'fauna', pos: { x: 74, z: -100 }, color: 0xff6a00,
    image: '/src/assets/images/gallito_rocas_anime_1795920466037.jpg',
    desc: 'Un destello naranja entre los árboles de Isla Ratón: el macho exhibe su cresta en forma de abanico.',
    dato: 'Rupicola rupicola anida en paredes rocosas y cuevas del Escudo Guayanés.' },
  { id: 'heliamphora', name: 'Heliamphora (planta jarra del sol)', kind: 'flora', pos: { x: 118, z: -158 }, color: 0xc0392b,
    image: '/src/assets/images/flora_tepuy_anime_1795920464641.jpg',
    desc: 'Planta carnívora en forma de jarra, con "cucharita" de néctar. Atrapa insectos en el agua de lluvia que acumula.',
    dato: 'Casi todas las especies de Heliamphora son endémicas de los tepuyes.' },
  { id: 'rana', name: 'Ranita negra del tepuy (Oreophrynella)', kind: 'fauna', pos: { x: 90, z: -180 }, color: 0x1d1d1d,
    image: '/src/assets/images/salto_angel_anime_1795920461389.jpg',
    desc: 'Diminuta y negra, no salta bien: camina sobre la roca. Si se asusta, se hace bolita y rueda.',
    dato: 'Las Oreophrynella viven aisladas en cimas de tepuyes: islas en el cielo.' },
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
  bienvenida_vuelta: [{ who: 'Sander', text: 'Sigamos. El río no espera.' }],
};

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
};

export interface AchievementDef {
  id: string;
  title: string;
  desc: string;
  category: 'narrativa' | 'exploración' | 'secreto';
  icon: string;
  secret?: boolean;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'primer_paso', title: 'Rumbo al Carrao', desc: 'Habla con Nayara e inicia la travesía desde Canaima.', category: 'narrativa', icon: '🛶' },
  { id: 'navegante', title: 'Piloto de Curiara', desc: 'Remonta los ríos Carrao y Churún hasta desembarcar en Isla Ratón.', category: 'narrativa', icon: '🌊' },
  { id: 'luz_mawari', title: 'Portador de la Luz', desc: 'Alinea las Piedras de Mawari y revela el arcoíris sobre Kerepakupai Vená.', category: 'narrativa', icon: '🌈' },
  { id: 'respeto_tepuy', title: 'Huésped de los Mawari', desc: 'Pide permiso al tepuy junto al abuelo Ramón antes de ascender.', category: 'narrativa', icon: '🪶' },
  { id: 'techo_mundo', title: 'Sobre las Nubes', desc: 'Escala La Rampa y conquista la cima del Auyantepuy.', category: 'narrativa', icon: '⛰️' },
  { id: 'umbral_cap4', title: 'Ecos del Wazacá', desc: 'Despierta el altar del Wazacá y alcanza el desenlace del Capítulo III.', category: 'narrativa', icon: '✨' },
  { id: 'solo_fotos', title: 'Llévate solo fotos', desc: 'Fotografía 4 hallazgos de la Galería y desbloquea la Franela Vinotinto.', category: 'exploración', icon: '📷' },
  { id: 'fotografo_tepuy', title: 'Ojo de los Tepuyes', desc: 'Captura y guarda una fotografía en la Galería usando el Modo Foto.', category: 'exploración', icon: '🎞️' },
  { id: 'flora_viva', title: 'Susurro de la Sabana', desc: 'Despierta la flora interactiva de la Gran Sabana (dormideras o flores de esporas).', category: 'exploración', icon: '🌺' },
  { id: 'buscador_pistas', title: 'Hilos del Sanderverse', desc: 'Descubre 3 reliquias o pistas conectadas a los arcos narrativos (Ernesto, Krim y Lucha, mineros).', category: 'exploración', icon: '🧭' },
  { id: 'prueba_luz', title: 'Paso del Relámpago', desc: 'Supera tu primera Prueba de Luz Mawari antes de que se agote el tiempo.', category: 'exploración', icon: '⚡' },
  { id: 'maestro_luz', title: 'Corredor de los Tepuyes', desc: 'Supera las 3 Pruebas de Luz Mawari repartidas entre Canaima y la cima.', category: 'exploración', icon: '🏅' },
  { id: 'secreto_aldea', title: 'Aldea entre Churuatas', desc: 'Descubre la zona secreta de la comunidad pemón junto a la laguna.', category: 'secreto', icon: '🏕️', secret: true },
  { id: 'secreto_poza', title: 'Al pie del Trueno', desc: 'Descubre la zona secreta de la poza brumosa bajo el Salto Ángel.', category: 'secreto', icon: '💧', secret: true },
  { id: 'secreto_orilla', title: 'Jardín de Orquídeas', desc: 'Descubre la orilla occidental oculta de Canaima cubierta de flores silvestres.', category: 'secreto', icon: '🌸', secret: true },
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
  /** Soft romantic highlight halation/diffusion (e.g. Telenovela) */
  dreamGlow?: number;
  /** Subtle 35mm organic film grain (e.g. Cine Documental / Analógica) */
  grain?: number;
  /** Shadow split-toning RGB offset */
  shadowTint?: [number, number, number];
}

export const PHOTO_FILTERS: PhotoFilterDef[] = [
  { id: 'natural', name: 'Natural', tint: [1.0, 1.0, 1.0], sunset: [0.0, 0.0, 0.0], saturation: 1.0, contrast: 1.0, vignette: 0.14 },
  {
    id: 'telenovela',
    name: 'Telenovela',
    tint: [1.14, 1.02, 0.88],
    sunset: [0.24, 0.14, 0.06],
    saturation: 1.24,
    contrast: 0.94,
    vignette: 0.24,
    dreamGlow: 0.44,
    grain: 0.012,
    shadowTint: [0.05, 0.02, -0.01],
  },
  {
    id: 'documental',
    name: 'Cine Documental',
    tint: [0.96, 1.02, 1.03],
    sunset: [0.08, 0.04, 0.0],
    saturation: 0.90,
    contrast: 1.18,
    vignette: 0.34,
    dreamGlow: 0.04,
    grain: 0.042,
    shadowTint: [-0.04, 0.015, 0.055],
  },
  { id: 'atardecer', name: 'Atardecer Roraima', tint: [1.16, 0.92, 0.76], sunset: [0.26, 0.06, 0.10], saturation: 1.22, contrast: 1.12, vignette: 0.34, dreamGlow: 0.12 },
  { id: 'kerepakupai', name: 'Bruma Kerepakupai', tint: [0.88, 1.02, 1.12], sunset: [0.02, 0.08, 0.14], saturation: 0.92, contrast: 1.06, vignette: 0.28, shadowTint: [-0.02, 0.02, 0.05] },
  { id: 'sabana', name: 'Oro de Sabana', tint: [1.16, 1.04, 0.76], sunset: [0.16, 0.10, 0.0], saturation: 1.18, contrast: 1.08, vignette: 0.24 },
  { id: 'cuarzo', name: 'Cuarzo Rosado', tint: [1.12, 0.90, 1.02], sunset: [0.18, 0.05, 0.14], saturation: 1.1, contrast: 1.05, vignette: 0.30, dreamGlow: 0.16 },
  { id: 'ernesto', name: 'Analógica Ernesto', tint: [1.08, 0.96, 0.80], sunset: [0.10, 0.06, 0.02], saturation: 0.52, contrast: 1.16, vignette: 0.48, grain: 0.068, shadowTint: [0.03, 0.01, -0.02] },
];

export const CONTROLS: [string, string][] = [
  ['W A S D / flechas', 'Moverse / remar'], ['Ratón / rueda', 'Cámara (clic para capturar) / acercar-alejar'], ['Shift', 'Correr (gasta resistencia)'],
  ['Espacio', 'Saltar'], ['E', 'Interactuar / pistas / pruebas / curiara'], ['Q', 'Pulso de Ernesto (detecta pistas, pruebas y objetivos)'],
  ['1', 'Beber de la cantimplora'], ['J', 'Abrir Diario de Viaje directamente'],
  ['Tab o I', 'Galería, Diario de Viaje, logros, mochila, vestimentas, mapa'], ['M', 'Minimapa'], ['P', 'Modo foto cinematográfico (DOF, apertura, enfoque, filtros)'], ['T', 'Avanzar ciclo solar de 24 horas'], ['Esc', 'Pausa'],
];

export const TOUCH_HELP: [string, string][] = [
  ['Izquierda', 'Arrastra para moverte o remar'], ['Derecha', 'Arrastra para mirar'], ['✋', 'Acción contextual: hablar, pistas, pruebas, foto, curiara'],
  ['⤒', 'Saltar'], ['🏃', 'Correr (activar/desactivar)'], ['🧭', 'Pulso de Ernesto (rastrea pistas y pruebas)'],
  ['💧', 'Beber de la cantimplora'], ['📖', 'Diario de Viaje'], ['🎒', 'Galería, logros y mochila'], ['📷', 'Modo foto'], ['🌅', 'Ciclo atmosférico'], ['❚❚', 'Pausa'],
];
