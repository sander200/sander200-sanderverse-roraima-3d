# Sanderverse: Aventuras Monte Roraima

**Documento de Diseño de Juego (GDD), versión 0.1, noviembre de 2026**

> **Resumo em português.** *Sanderverse: Aventuras Monte Roraima* é um jogo de aventura em terceira pessoa, focado em história, ambientado nos tepuis da Venezuela: Canaima, Salto Ángel, Gran Sabana, Roraima, Kukenán, Chimantá e Sarisariñama. O protagonista é o Sander, um engenheiro de segurança do trabalho venezuelano que mora no Brasil e volta pra casa depois da morte do pai. A jornada mistura sobrevivência, escalada, canoa (curiara), enigmas com luz, cristais, rios e petróglifos, uma galeria de achados ("leve só fotos") e roupas com atributos. Os pemón aparecem como personagens respeitados, com consultoria cultural prevista. Os vilões humanos são mineiros ilegais. Este documento traz a história em atos, os personagens, a fauna e a flora reais, o mapa, as cenas 3D, as câmeras, os recursos, as habilidades, as missões, os enigmas, a dificuldade, as roupas, a galeria, a interface, o áudio, a arte e as referências. O protótipo jogável (Three.js) cobre o Capítulo III: da Laguna de Canaima até o Salto Ángel.

---

## 1. Visión general

| Campo | Definición |
|---|---|
| **Título** | Sanderverse: Aventuras Monte Roraima |
| **Género** | Aventura narrativa en tercera persona con exploración, supervivencia ligera, escalada, navegación y acertijos ambientales |
| **Plataformas** | Prototipo web (navegador, Google AI Studio). Producción: PC (Steam), PlayStation 5, Xbox Series y, más adelante, una versión reducida para móviles |
| **Público** | Mayores de 13 años (PEGI 12/16 según la violencia final). Jugadores de aventuras cinematográficas, amantes de la naturaleza y la diáspora venezolana |
| **Duración** | 14–18 h en la historia principal y 25–30 h al 100 % |
| **Idiomas** | Español venezolano (voces originales), portugués de Brasil, inglés. Frases y cantos en lengua pemón con subtítulos |
| **Motor** | Prototipo en Three.js; producción en Unreal Engine 5 (ver «Motores») |
| **Logo** | La silueta del Monte Roraima: meseta plana, paredes verticales con estratos, nubes en la base y un hilo de cascada. Es un diseño original e inspirado, no una copia de ninguna marca |

### Logline

> Un ingeniero venezolano vuelve a la tierra de los tepuyes para cumplir la última ruta de su padre, y descubre que el mapa que todos persiguen no lleva a un tesoro: lleva a la última selva intacta del planeta, la que él tendrá que decidir si revela o protege.

### Pilares de diseño

1. **La travesía es la historia.** Cada región cambia cómo te mueves: a pie en la sabana, en curiara por los ríos, con cuerda en las paredes, con linterna en las cuevas y con helicóptero y rapel en las simas.
2. **Asombro y respeto.** La naturaleza es la protagonista. El jugador aprende datos reales, pero no saquea: *llévate solo fotos*.
3. **Vínculos humanos.** Hay relaciones con peso emocional: Sander y su sobrina Luna, Sander y la memoria de su padre, Sander y la comunidad pemón.
4. **Misterio sin certezas.** Lo místico (los mawari, Kanaima, la voz del tepuy) nunca se explica del todo. El juego deja la duda al jugador.
5. **Supervivencia honesta.** Hay lluvia, frío en las cimas, ríos crecidos y cansancio. Nada es injusto, pero todo exige planificación.

### Referencias de juegos (solo como inspiración)

| Juego | Qué tomamos como referencia (sin copiar nombres, personajes ni assets) |
|---|---|
| The Last of Us (Partes I y II) | Vínculo adulto–adolescente, narrativa íntima, decisiones morales grises y silencios que cuentan |
| Uncharted 4 | Ritmo cinematográfico, escalada fluida, escenarios verticales y banter entre personajes |
| Rise / Shadow of the Tomb Raider | Supervivencia, campamentos, tumbas opcionales con acertijos y cuerdas |
| Horizon Zero Dawn / Forbidden West | Mundo natural espectacular, escáner (aquí, la cámara de fotos) y modo foto |
| Journey | Lo místico sin palabras, los ascensos como ritual y la música que guía |
| A Plague Tale | Hermandad protectora y amenaza ambiental que se mueve como una marea |
| Firewatch | Diálogos por radio y soledad en la naturaleza |
| Raft / Subnautica | Gestión de recursos ligera y respeto por un ecosistema que no es tuyo |
| Death Stranding | Planificación de rutas, peso de la carga y terreno como enemigo |
| Ghost of Tsushima | Viento guía y estética pictórica |

---

## 2. Historia

### 2.1 Premisa

**Sander Feliciano** (38 años) es ingeniero en Seguridad y Salud en el Trabajo. Nació en Venezuela y vive en Brasil, donde revalidó su título y trabaja con normas de seguridad en máquinas. Una madrugada recibe la noticia: su padre, **Ernesto Feliciano**, piloto de avioneta y antiguo baqueano de geólogos en la Guayana, murió en un accidente «extraño» cerca de Canaima. Entre sus cosas aparece un **diario de campo** con rutas, croquis de tepuyes, frases en pemón y un **colgante de cuarzo rosado**.

En Santa Elena de Uairén vive **Luna** (15), la hija de la hermana fallecida de Sander. Él casi no la conoce. Ernesto la crió en sus últimos años. Ella se niega a quedarse atrás.

Una red de **minería ilegal** que contamina el Caroní con mercurio también busca el diario. Lo dirige **Dámaso «El Caimán» Rojas**, un exsocio de Ernesto. Creen que el diario conduce a una «veta madre» de oro y diamantes bajo el Sarisariñama.

### 2.2 Estructura en actos

**Prólogo: «La frontera»** (Boa Vista → Santa Elena de Uairén, Troncal 10)

- Sander cruza de Brasil a Venezuela por Pacaraima–Santa Elena. Es un tutorial de movimiento en la ciudad fronteriza: mercado, gasolinera, cambio de moneda.
- Conoce a Luna en la casa del abuelo. Hay tensión: «Tú nunca viniste».
- **Ritmo emocional:** culpa, extrañeza y una tierra que reconoce pero que ya no es la misma.

**Acto I: «La Gran Sabana»** (Sector Oriental)

- **Cap. I, «Kako Parú»:** la Quebrada de Jaspe enseña a cruzar ríos sobre el lecho de jaspe rojo. Es el primer acertijo, de piedras pasaderas.
- **Saltos Kama y Yuruaní:** escalada básica, campamento y primera noche de tormenta. Luna cuenta cómo el abuelo les hablaba de Makunaima.
- **Paraitepuy:** la comunidad pemón. Sander pide permiso para subir al Roraima y conoce a **Nayara**, guía y piloto de curiara de Kamarata, que está de visita con su familia.
- **Ritmo emocional:** el viaje empieza como trámite y se vuelve un duelo compartido.

**Acto II: «La morada de los dioses»** (Monte Roraima y Kukenán)

- **Cap. II, «Valle de los Cristales»:** un trekking de varios días. Hay hipotermia, neblina y los jardines de piedra. En la cima, el acertijo de refracción de luz en el Valle de los Cristales abre el compartimento secreto del diario.
- **Momento clave, el tabú del Kukenán:** Luna quiere seguir la ruta del diario hacia el Kukenán. Nayara se niega: es un lugar sagrado y tabú. El jugador **no puede** subirlo. Si lo intenta, la niebla y la voz del tepuy lo devuelven. Respetarlo da la habilidad **«Bendición del tepuy»**.
- Los mineros aparecen: un helicóptero ilegal sobrevuela la cima. Hay que huir por la «Rampa» con lluvia torrencial.
- **Ritmo emocional:** Sander se descubre protegiendo a Luna como lo hacía su padre.

**Acto III: «Kerepakupai Vená»** (Sector Occidental, Canaima). *Este es el capítulo del prototipo.*

- **Cap. III:** vuelo en avioneta a Canaima, que es un homenaje al oficio de Ernesto. Laguna de Canaima, curiara por el río Carrao, Cañón del Diablo por el Churún, Isla Ratón y mirador Laime.
- **Acertijo de las Piedras de Mawari:** la luz cruza la niebla del salto, nace un arcoíris y aparecen las coordenadas del Sarisariñama.
- **Emboscada:** El Caimán captura a Luna y obliga a Sander a entregarle la página clave. Persecución en curiara río abajo con los rápidos crecidos.
- **Cap. IV, «Corazón de Cuarcita»** (Macizo Chimantá): Sander y Nayara entran en las cuevas de cuarcita (inspiradas en la Cueva Charles Brewer) para llegar antes que los mineros. Hay oscuridad, ríos subterráneos, guácharos y los hongos y biopelículas de la cueva.
- **Giro (*twist*):** en la cueva, Sander encuentra el campamento abandonado de su padre y unas grabaciones. Ernesto fue quien guió a El Caimán a la región años atrás, por dinero, y descubrió demasiado tarde el daño del mercurio. Pasó sus últimos años escondiendo pistas falsas para desviarlos. **Su muerte no fue un accidente.**
- **Ritmo emocional:** la imagen idealizada del padre se rompe. Sander duda si seguir.

**Acto IV: «La montaña con el agujero»** (Parque Nacional Jaua-Sarisariñama)

- **Cap. V, «Sima Humboldt»:** robar el helicóptero de los mineros (un desafío técnico para un ingeniero de seguridad: inspección de la aeronave antes de volar) y descender en rapel 314 m a la sima, una selva aislada con especies únicas como la rana *Stefania riae*.
- **Cap. VI, «Sima Martel»:** rescate de Luna. El clímax es un enfrentamiento en el borde de las simas durante una tormenta eléctrica. El Caimán quiere dinamitar la pared.
- **La verdad:** no hay veta madre. Lo que Ernesto protegía era el **ecosistema intacto** y un manantial que alimenta la cuenca. El «tesoro» es la vida misma.
- **Decisión final (dos finales):**
  - **«Guardián»:** destruir el diario. El lugar queda secreto. Luna se queda con Nayara a aprender, y Sander vuelve a Brasil con un vacío en paz.
  - **«Testigo»:** entregar el diario a científicos y a la comunidad pemón para pedir protección legal. Hay más visibilidad y más riesgo. Sander se queda en Venezuela.
  - En los dos, El Caimán cae, sin violencia gratuita: lo arrastra la propia sima, de forma ambigua y mística.

**Epílogo:** Sander y Luna en la cima del Roraima, al amanecer, sobre un mar de nubes. Ella le pregunta: «¿Volverás?». El logo de Roraima se forma con las nubes.

### 2.3 Temas

- Duelo y reconciliación con un padre imperfecto.
- Pertenencia: ser venezolano en la diáspora.
- Extractivismo frente a protección: el costo humano y ambiental de la minería ilegal.
- Respeto por los saberes indígenas sin apropiarse de ellos.

---

## 3. Personajes

### 3.1 Protagonista: Sander Feliciano (avatar del jugador)

- **Edad:** 38. **Origen:** Venezuela; vive en Brasil.
- **Profesión:** ingeniero en Seguridad y Salud en el Trabajo. Su lado técnico es una mecánica: **inspecciona** anclajes, cuerdas, puentes colgantes y equipos antes de usarlos (minijuego de chequeo, normas y bloqueos), lo que reduce el riesgo de caída. Trata cada travesía como un análisis de riesgo.
- **Personalidad:** metódico, irónico y protector. Habla portuñol cuando se estresa, en un guiño humorístico a la diáspora.
- **Arco:** de la culpa y la distancia a hacerse responsable de Luna y aceptar la imperfección del padre.
- **Apariencia:** barba corta, sombrero de ala ancha y mochila de expedición. **Avatar:** se crea desde una foto del usuario (ver la cadena de assets).

### 3.2 Compañeros

| Personaje | Rol | Descripción |
|---|---|---|
| **Luna Feliciano** (15) | Compañera principal | Sobrina de Sander. Rebelde, brillante con los mapas y dibujante. Lleva una cámara analógica del abuelo y es la «fotógrafa» de la galería. Siente que todos se van. Mecánica: llega a lugares estrechos, lee petroglifos dibujándolos y distrae a la fauna |
| **Nayara Pérez** (29) | Guía y piloto de curiara | Pemón de la región de Kamarata. Pragmática, con humor seco y conocimiento profundo del río. Corrige los errores turísticos de Sander. Tiene sus propias metas: que su comunidad decida sobre su tierra. Nunca es la «guía mística»: es una profesional |
| **Abuelo Ramón** (70+) | Mentor | Anciano pemón, abuelo de Nayara. Cuenta las historias de Makunaima y de los mawari. Habla en pemón y en español |
| **Dra. Clara Montiel** (45) | Aliada por radio | Bióloga de una estación científica. Habla con Sander por radio, al estilo de Firewatch. Aporta los datos de especies y alerta sobre el mercurio |
| **Kai** | Perro mestizo | Perro callejero de Santa Elena que adopta a Luna. Encuentra rastros y avisa de peligros |

### 3.3 Antagonistas

| Personaje | Descripción |
|---|---|
| **Dámaso «El Caimán» Rojas** | Exsocio de Ernesto y jefe de una red de minería ilegal. Carismático y paternalista: «yo le doy trabajo a esta gente». Es un espejo oscuro de lo que Ernesto fue |
| **Los «Balseros»** | Mineros armados y operadores de balsas de dragado. Muchos son pobres y fueron reclutados por necesidad. El juego permite evitar el combate y desactivar dragas en sigilo |
| **Presencia mística** | Una sombra en la niebla que algunos llaman **Kanaima**. En la tradición pemón es un ser o una fuerza ligada a la venganza y la muerte. El juego **nunca** lo muestra como monstruo de terror genérico: es ambiguo, aparece cuando se rompe el equilibrio y castiga la codicia |

### 3.4 Representación pemón y consultoría cultural

- Los **pemón** (subgrupos arekuna, kamarakoto y taurepán) son los habitantes originarios de la Gran Sabana y Canaima. En el juego son guías, pilotos, maestros, comerciantes y jóvenes con celular: **personas contemporáneas**, no decorado exótico.
- **Elementos culturales con respeto:**
  - El tepuy como morada de espíritus (**mawari**).
  - **Makunaima** y sus hermanos, hijos del Sol, en el origen del paisaje y del Roraima.
  - El **tabú del Kukenán**.
  - El **pedir permiso** antes de entrar en un lugar.
  - La **curiara** y la pesca.
  - Los cantos tradicionales, solo con permiso y con crédito.
- **Lo que se evita:**
  - Estereotipos de «salvaje noble».
  - Rituales inventados presentados como reales.
  - Lenguaje inventado que se haga pasar por pemón.
  - Usar a Kanaima como monstruo comercial.
- **Proceso obligatorio en producción:**
  1. Contratar a consultores pemón con remuneración y crédito en pantalla.
  2. Revisar el guion, los nombres, la vestimenta y la música.
  3. Grabar las voces pemón con actores pemón.
  4. Pedir el consentimiento libre, previo e informado para usar relatos tradicionales.
  5. Destinar parte de los ingresos a proyectos educativos o de guardería ambiental elegidos por las comunidades.
- **Nota:** los nombres de personajes del prototipo son provisionales y se validarán con los consultores.

---

## 4. Mundo

### 4.1 Mapa general (regiones y capítulos)

| Región | Capítulo | Paisaje | Movilidad dominante | Época del año en el juego |
|---|---|---|---|---|
| Boa Vista → Santa Elena de Uairén (Troncal 10) | Prólogo | Ciudad fronteriza, carretera, moriches | A pie y en camioneta 4x4 | Seca |
| Gran Sabana: Kako Parú (Quebrada de Jaspe), saltos Kama y Yuruaní, Paraitepuy | I | Sabana dorada, ríos color té y lecho de jaspe rojo | A pie, 4x4 y vadeo | Seca (diciembre–abril) |
| Monte Roraima (2.810 m) y vista del Kukenán (2.680 m, Salto Kukenán de 674 m) e Ilú–Tramen | II | Pared, «Rampa», jardines de piedra, Valle de los Cristales, punto triple Venezuela–Brasil–Guyana | Trekking y escalada | Seca con niebla |
| Canaima: laguna, río Carrao, río Churún, Cañón del Diablo, Isla Ratón, mirador Laime, Auyantepuy (2.535 m) y Salto Ángel (979 m) | III | Selva de galería, aguas negras y el salto más alto del mundo | Curiara y a pie | Lluvias (junio–noviembre) |
| Macizo Chimantá (11 tepuyes, unos 2.550 m) y cuevas de cuarcita (Cueva Charles Brewer) | IV | Cuevas, ríos subterráneos, guácharos y biopelículas | Linterna, cuerda y natación | Lluvias |
| Jaua-Sarisariñama: Sima Humboldt (352 m de boca, 502 m de fondo, 314 m de profundidad) y Sima Martel | V–VI | Selva aislada en la cima y dentro de la sima | Helicóptero y rapel | Tormentas |

> **Nota de autenticidad:** en la vida real, la Sima Humboldt está cerrada al turismo y solo se accede en expediciones científicas en helicóptero. El juego lo muestra y lo explica en la galería, sin promover visitas no autorizadas. Parte de la geografía está **comprimida** para la jugabilidad: por ejemplo, el Salto Ángel mide 175 m en el prototipo, frente a los 979 m reales.

### 4.2 Lista de escenas 3D

| # | Escena | Hora del día | Clima | Iluminación y atmósfera |
|---|---|---|---|---|
| 1 | Puesto fronterizo de Pacaraima–Santa Elena | Madrugada | Despejado | Luces de sodio, neblina baja y bruma de camiones |
| 2 | Casa del abuelo en Santa Elena | Mañana | Calor | Interiores con polvo en suspensión y fotos antiguas |
| 3 | Troncal 10 y sabana con moriches | Mediodía | Viento | Sol duro, nubes altas y sombras de nubes sobre la sabana |
| 4 | Quebrada de Jaspe (Kako Parú) | Tarde | Despejado | Agua cristalina sobre jaspe rojo, cáusticas en el lecho |
| 5 | Salto Kama | Atardecer | Brisa | Contraluz dorado y arcoíris en el spray |
| 6 | Campamento en el río Tek / Kukenán | Noche | Tormenta | Relámpagos, linterna y fogata, con niveles del río subiendo |
| 7 | Paraitepuy | Amanecer | Niebla | Humo de cocina, gallos, el Roraima recortado al fondo |
| 8 | La «Rampa» del Roraima | Mañana | Llovizna | Paredes con cascadas efímeras y musgo brillante |
| 9 | Cima del Roraima: jardines de piedra | Mediodía | Niebla densa | Visibilidad de 20 m, siluetas surrealistas y piscinas negras («jacuzzis») |
| 10 | Valle de los Cristales | Cenital | Despejado | Cuarzo transparente y rosado con refracciones, el escenario del acertijo |
| 11 | Mirador del Kukenán (tabú) | Atardecer | Niebla que avanza | Salto Kukenán con bruma, susurros y tono místico |
| 12 | Avioneta a Canaima | Tarde | Cúmulos | Interior de la cabina y vista aérea del Auyantepuy |
| 13 | Laguna de Canaima (prototipo) | Tarde dorada | Variable | Playa rosada, saltos Hacha y Ucaima al fondo, agua color té |
| 14 | Río Carrao y Churún (prototipo) | Tarde | Chubascos | Selva de galería, rápidos y reflejos oscuros |
| 15 | Cañón del Diablo | Tarde | Lluvia | Paredes verticales con hilos de agua y eco |
| 16 | Isla Ratón y mirador Laime (prototipo) | Atardecer | Spray | Salto Ángel monumental, niebla y arcoíris |
| 17 | Persecución en curiara | Crepúsculo | Tormenta | Rápidos, linternas de los mineros y relámpagos |
| 18 | Cuevas del Chimantá | Sin luz | Húmedo | Solo linterna, cuarcita brillante, ríos subterráneos y guácharos |
| 19 | Campamento abandonado de Ernesto | Sin luz | Goteo | Lámpara de queroseno, grabadora y fotos |
| 20 | Vuelo al Sarisariñama | Mañana | Cumulonimbos | Turbulencia, vista de las simas como ojos en la selva |
| 21 | Descenso a la Sima Humboldt | Mediodía | Calor húmedo | Columna de luz vertical y selva en el fondo |
| 22 | Fondo de la sima | Luz difusa | Niebla | Bioluminiscencia, especies endémicas y ruinas de un campamento científico |
| 23 | Borde de la Sima Martel (clímax) | Noche | Tormenta eléctrica | Relámpagos que revelan la sima y la lluvia horizontal |
| 24 | Epílogo en la cima del Roraima | Amanecer | Mar de nubes | Luz rosa y el logo formado por las nubes |
