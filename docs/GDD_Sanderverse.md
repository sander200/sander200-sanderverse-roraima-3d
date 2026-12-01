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

---

## 5. Cámaras

| Cámara | Uso | Parámetros (producción / prototipo) |
|---|---|---|
| **Sobre el hombro** (por defecto) | Exploración a pie | Desplazada 0,65 m a la derecha, a 1,65 m de altura y 4,2 m de distancia. FOV de 60°. Colisión con el terreno. Cambio de hombro con la tecla C (producción) |
| **Apuntado y foto** | Cámara de Luna y prismáticos | FOV de 30–45°, sensibilidad reducida y profundidad de campo |
| **Escalada** | Paredes y cornisas | Se aleja a 6–8 m y se abre lateralmente para leer la ruta. Se inclina hacia arriba al buscar el siguiente agarre |
| **Curiara** | Navegación | A 9 m detrás y 2,6 m de altura. Sigue la proa con retraso y añade bamboleo según la corriente |
| **Rieles cinemáticos** | Revelaciones (el salto, las simas) | Splines Catmull-Rom con *ease in/out*, barras de cine (letterbox) y *skip* con Espacio |
| **Rapel** | Simas | Vista cenital-lateral con el vacío visible y ligero vértigo (FOV dinámico) |
| **Cuevas** | Chimantá | Más cercana (3 m) con viñeta y luz de linterna |
| **Modo foto** | En cualquier momento | Cámara libre a 60 m del jugador. En producción: filtros, hora del día, poses de Sander y Luna, logo y marca de agua opcional |

---

## 6. Sistemas de juego

### 6.1 Movimiento

- **A pie:** caminar, correr (con resistencia), saltar, agacharse y vadear agua poco profunda. El agua profunda requiere curiara o nadar (producción).
- **Escalada:**
  - Agarres marcados de forma natural (vetas de cuarcita más claras).
  - Pitones y cuerda.
  - Péndulos.
  - Saltos de agarre con resistencia.
- **Curiara:** remo o motor. La corriente depende de la estación. Hay rápidos, troncos y bancos de arena.
- **Rapel y tirolesa:** en las simas y los cañones.
- **4x4:** solo en el prólogo y el Acto I, por caminos de tierra.

### 6.2 Supervivencia

| Variable | Qué la afecta | Consecuencia | Cómo se maneja |
|---|---|---|---|
| **Resistencia** | Correr, escalar, cargar peso o la lluvia | Se baja el ritmo y aumenta el riesgo de caída | Beber agua, comer casabe, descansar y llevar la ropa adecuada |
| **Temperatura** | La altura (cimas de 2.500–2.800 m), el viento, estar mojado o la noche | **Hipotermia:** temblor, visión borrosa y menor precisión | Fogata, ropa térmica, refugio bajo roca y té caliente |
| **Humedad** | La lluvia o los ríos | Ropa más pesada, cerillas mojadas | Poncho, bolsa estanca y secado en el campamento |
| **Hidratación** | El calor de la sabana | Fatiga | Cantimplora y pastillas potabilizadoras |
| **Lesiones** | Caídas o mordeduras | Cojera y sangrado | Botiquín y vendajes. Sander puede «inspeccionar» y prevenir caídas |
| **Nivel del río** | La lluvia en la cima | Cruces imposibles o rutas nuevas | Esperar, leer las nubes sobre el tepuy y planificar |

### 6.3 Ciclo día/noche y estaciones

- El ciclo dura unos 40 minutos reales. De noche aparecen otras especies (guácharos, ranas), las cuevas se vuelven más peligrosas y hay estrellas sobre la sabana.
- **Estación seca:** permite cruzar ríos a pie y hacer trekking, pero no navegar hasta el Salto Ángel.
- **Estación de lluvias:** permite navegar el Carrao y el Churún, pero trae riesgo de crecidas y saltos espectaculares.

### 6.4 Recursos y fabricación

| Recurso | Dónde se obtiene | Para qué sirve |
|---|---|---|
| Fibra de moriche | Palmas moriche en la sabana | Cuerda básica y cestas |
| Resina | Árboles de selva | Antorchas y sellar la curiara |
| Leña seca | Bajo rocas, en la estación seca | Fogatas |
| Casabe | Comercio en comunidades | Comida que da mucha resistencia |
| Agua | Ríos (potabilizada) | Hidratación |
| Pilas | Comercio o campamentos de mineros | Linterna |
| Piezas de metal | Dragas desactivadas | Mejoras de equipo |
| Medicinas | Botiquines | Curar lesiones |

> **Regla ética:** nunca se recolectan cristales, orquídeas, Heliamphora ni animales. Esos elementos solo se **fotografían** para la galería. La artesanía usa materiales comprados o permitidos.

**Recetas de ejemplo:**

| Receta | Ingredientes | Efecto |
|---|---|---|
| Cuerda trenzada | 3 fibras de moriche | Rapel corto |
| Antorcha | Leña y resina | Luz y ahuyenta murciélagos |
| Poncho improvisado | Lona y resina | Protección parcial contra la lluvia |
| Parche de curiara | Resina y tela | Repara daños |
| Té de hierbas | Agua y hojas compradas | Calor corporal |

### 6.5 Árbol de habilidades

Hay tres ramas y se gana un punto por capítulo, por cada meta de galería y por cada misión secundaria.

| Rama **Baqueano** (exploración) | Rama **Ingeniero** (seguridad y técnica) | Rama **Mawari** (conexión y misterio) |
|---|---|---|
| Paso firme: −20 % de resistencia en pendientes | Inspección: revela agarres y anclajes peligrosos | Escuchar el tepuy: pulso que indica coleccionables cercanos |
| Lector del río: ves corrientes y rápidos | Nudos seguros: rapel más rápido y sin fallo | Bendición del tepuy: se gana al respetar el Kukenán; más calor y menos niebla |
| Pulmones de sabana: +25 % de resistencia | Bloqueo y etiquetado: desactivar dragas sin ruido | Paso silencioso: los animales no huyen; mejores fotos |
| Baqueano nocturno: mejor visión de noche | Reparador: arreglar curiara, linterna y radio con menos piezas | Memoria de Makunaima: lee petroglifos más rápido; pistas extra |
| Corredor de cornisas: salto de agarre extendido | Plan de rescate: Luna se recupera más rápido | Equilibrio: menos hipotermia y más resistencia al miedo en las cuevas |

### 6.6 Combate y sigilo (bajo y opcional)

- Se prioriza **evitar, distraer y desactivar**. Sander no es un soldado: tiene machete (herramienta), honda y bengalas.
- Hay **sigilo** en la vegetación alta, distracción con piedras y desactivación de motores de dragas, que da recompensa ambiental.
- Los enfrentamientos son inevitables solo en dos momentos de la historia y se resuelven con el entorno: cortar una cuerda, derrumbar una draga.

---

## 7. Misiones

### 7.1 Principales (por capítulo)

| Capítulo | Misión | Objetivos |
|---|---|---|
| Prólogo | «La frontera» | Cruzar la aduana, encontrar la casa, hablar con Luna y recuperar el diario |
| I | «Kako Parú» | Cruzar la Quebrada de Jaspe, llegar al Kama, acampar en la tormenta y pedir permiso en Paraitepuy |
| II | «La morada de los dioses» | Subir la Rampa, sobrevivir a la noche en la cima, resolver el Valle de los Cristales, respetar el Kukenán y escapar del helicóptero |
| III | «Kerepakupai Vená» *(prototipo)* | Hablar con Nayara, subir a la curiara, remontar el Carrao y el Churún hasta Isla Ratón, caminar al mirador Laime, hablar con el abuelo Ramón, resolver las Piedras de Mawari y contemplar el salto |
| III-b | «Río abajo» | Perseguir la lancha de El Caimán por los rápidos del Carrao |
| IV | «Corazón de Cuarcita» | Entrar al Chimantá, restablecer la luz, seguir a los guácharos y encontrar el campamento de Ernesto |
| V | «Sima Humboldt» | Robar e inspeccionar el helicóptero, descender en rapel, documentar la especie y orientarse en el fondo |
| VI | «Sima Martel» | Rescatar a Luna, impedir la voladura y tomar la decisión final |

### 7.2 Secundarias

| Misión | Región | Descripción | Recompensa |
|---|---|---|---|
| **El último vuelo** | Canaima | Reunir las piezas de la avioneta de Ernesto en el campamento | Vestimenta «Chaqueta de piloto» |
| **Aguas limpias** | Carrao | Desactivar tres dragas ilegales y medir el mercurio con la Dra. Montiel | Habilidad y punto de Ingeniero |
| **Cuaderno de Luna** | Todo el mapa | Ayudar a Luna a dibujar 12 vistas | Página final del diario y escena especial |
| **Las voces del río** | Kamarata | Grabar historias de ancianos, con su permiso | Pistas extra de Mawari |
| **Moriches y guacamayas** | Gran Sabana | Fotografiar las guacamayas en los moriches al amanecer | Mejora de la cámara |
| **Guácharos** | Chimantá | Seguir el canto de los guácharos para salir de la cueva | Atajo |
| **Ranas negras** | Roraima | Fotografiar cinco *Oreophrynella* sin molestarlas | Habilidad «Paso silencioso» |
| **Rescate en el Yuruaní** | Gran Sabana | Ayudar a turistas atrapados por una crecida, como ingeniero de seguridad | Equipo «Arnés certificado» |

### 7.3 Metas y logros

- **Galería completa:** 120 hallazgos (60 de flora y fauna, 25 culturales, 20 geológicos y 15 de historia familiar).
- **Llévate solo fotos:** terminar el juego sin dañar ni extraer nada (se rastrea de forma oculta).
- **Respeto:** no intentar escalar el Kukenán.
- **Guardián o Testigo:** los dos finales.
- **Sin rastro:** desactivar todas las dragas sin ser visto.
- **Ingeniero prevenido:** inspeccionar el 100 % de los anclajes.

---

## 8. Acertijos

1. **Piedras pasaderas de jaspe (Kako Parú).** Las losas rojas del lecho brillan distinto según su textura. Solo las vetas continuas son firmes. Sander las inspecciona con agua, porque el jaspe húmedo revela las grietas. El patrón sigue la forma de una constelación que Luna recuerda del abuelo. Si te equivocas, resbalas a una poza: no hay muerte, solo vuelves al inicio.
2. **Refracción en el Valle de los Cristales (Roraima).** A mediodía, un rayo entra por una grieta. Hay que orientar espejos naturales de cuarzo **sin arrancarlos**: se gira la cámara o una lámina de mica del equipo para redirigir la luz, o se desplazan piedras móviles que proyectan sombras. La luz, descompuesta en colores, debe tocar tres petroglifos en el orden del canto de Makunaima. La versión del prototipo son las «Piedras de Mawari».
3. **Las Piedras de Mawari (Canaima, prototipo).** Tres prismas tallados en pivotes giran en pasos de 45°. El sol sale de la Piedra del Sol y hay que encadenar Sol → Prisma 1 → Prisma 2 → Prisma 3 → Altar. Cada prisma alineado se ilumina. Al completarlo, nace un arcoíris en la niebla del salto y aparecen las coordenadas grabadas en el altar.
4. **El reloj del río (Carrao y Churún).** El nivel del agua sube después de cada aguacero en la cima del Auyantepuy, con un retraso de unos minutos. Para pasar el Cañón del Diablo hay que leer las nubes y elegir cuándo entrar: con agua alta se cruzan las rocas, con agua baja se descubre la entrada a una cueva.
5. **Petroglifos de Makunaima (varias regiones).** Hay espirales, figuras humanas y animales. Luna los calca en su cuaderno. Juntando tres, se forma una frase visual (sol, agua y montaña) que abre rutas. Se usa el **orden** de un relato, no símbolos inventados que se presenten como reales.
6. **Descenso a la Sima Humboldt.** Es un acertijo de rutas: se eligen los puntos de anclaje en la pared, inspeccionando la roca (tiene un sistema de riesgo), con cuerda limitada (314 m más la reserva). Hay que gestionar el peso, el viento y la lluvia, y además el péndulo para alcanzar cornisas con vegetación.
7. **Laberinto de cuarcita (Chimantá).** Las corrientes de aire y el canto de los guácharos indican la salida. La linterna tiene batería limitada: hay que apagarla para ver los hongos y las biopelículas que brillan levemente (estilizado).
8. **Las luces del helicóptero.** Es una lista de chequeo antes del vuelo: un minijuego de seguridad donde se ordenan las inspecciones. Un error causa turbulencia, pero no muerte.

---

## 9. Dificultad

| Modo | Para quién | Ajustes |
|---|---|---|
| **Historia («Turista»)** | Para disfrutar la narrativa | Supervivencia desactivada, acertijos con pistas automáticas y combate saltable |
| **Normal («Baqueano»)** | Equilibrado | Supervivencia ligera, pistas a demanda y checkpoints frecuentes |
| **Difícil («Expedición»)** | Veteranos | Hipotermia real, recursos escasos, sin marcadores en el HUD y menos checkpoints |
| **Realista («Tepuy»)** | Desafío | Muerte permanente por capítulo, sin mapa (solo el diario), clima severo y la cámara solo en el modo foto |

**Accesibilidad:**
- Subtítulos grandes con nombre y color.
- Modos para daltonismo (los rayos del acertijo con patrones además de colores).
- Remapeo completo de controles y control con una sola mano.
- Saltar los acertijos tras tres intentos.
- Desactivar el balanceo de la cámara (para evitar mareos).
- Narración de menús.

---

## 10. Vestimentas (con atributos)

| Vestimenta | Estilo | Resistencia | Recuperación | Lluvia | Frío | Velocidad | Cómo se obtiene |
|---|---|---|---|---|---|---|---|
| Camisa de campo *(prototipo)* | Algodón, sombrero de ala ancha | 100 | ×1,0 | 0 % | 0 % | ×1,0 | Inicio |
| Chaqueta impermeable Churún *(prototipo)* | Azul petróleo | 100 | ×0,95 | 80 % | 20 % | ×0,97 | Inicio (prototipo) / tienda de Canaima |
| Equipo de trekking Roraima *(prototipo)* | Capas técnicas | 130 | ×1,1 | 40 % | 70 % | ×1,0 | Inicio (prototipo) / Paraitepuy |
| Franela Vinotinto *(prototipo)* | Camiseta de la selección | 110 | ×1,2 | 0 % | 0 % | ×1,06 | 4 hallazgos en la galería |
| Chaqueta de piloto de Ernesto | Cuero gastado | 110 | ×1,0 | 30 % | 50 % | ×1,0 | Misión «El último vuelo» |
| Poncho de lluvia | Lona amarilla | 100 | ×1,0 | 95 % | 10 % | ×0,95 | Comercio |
| Traje de espeleología | Overol y casco con luz | 100 | ×1,0 | 50 % | 40 % | ×0,9 | Chimantá; linterna extra |
| Arnés certificado | Equipo de altura | — | — | — | — | — | Misión «Rescate en el Yuruaní»; cuerda +20 % |
| Ropa de Brasil | Camiseta verde y amarilla, guiño a su vida en Brasil | 105 | ×1,1 | 0 % | 0 % | ×1,03 | Prólogo |

> Los atributos se aplican en el prototipo. Las prendas no son solo cosméticas: cambian cómo planificas cada región.

---

## 11. Galería de hallazgos («Llévate solo fotos»)

Cada hallazgo es una foto con una ficha: nombre, tipo, un texto narrativo y un **dato real**. La galería es la enciclopedia del juego.

**Ejemplos (los seis primeros están en el prototipo):**

| Hallazgo | Tipo | Dato real |
|---|---|---|
| Página del diario de Ernesto | Historia | — (narrativa) |
| Orquídea de sabana (*Epidendrum*) | Flora | Venezuela tiene más de 1.500 especies de orquídeas |
| Petroglifo de Makunaima | Cultura | Los sitios sagrados no se tocan, no se marcan y no se mueven |
| Gallito de las rocas (*Rupicola rupicola*) | Fauna | Anida en paredes rocosas del Escudo Guayanés |
| Heliamphora | Flora | Casi todas las especies son endémicas de los tepuyes |
| Ranita negra (*Oreophrynella*) | Fauna | Camina en lugar de saltar y rueda como bolita si se asusta |
| Cuarzo del Valle de los Cristales | Geología | Su extracción está prohibida por ley |
| Lecho de jaspe de Kako Parú | Geología | El jaspe es una variedad de sílice. No se raspa |
| *Stefania riae* | Fauna | Rana endémica del Sarisariñama |
| Guácharo (*Steatornis caripensis*) | Fauna | Ave nocturna que se orienta por ecolocalización |
| Formación Roraima | Geología | Areniscas y cuarcitas precámbricas de 1.500 a 3.000 millones de años |

---

## 12. Herramientas y piezas que ayudan

| Herramienta | Función | Mejora |
|---|---|---|
| Diario de Ernesto | Mapa, pistas y lore. En el prototipo activa el minimapa | Páginas recuperadas |
| Cámara analógica (Luna) | Fotografiar para la galería | Zoom y estabilizador |
| Machete | Abrir trocha y cortar lianas | Filo |
| Cuerda y arnés | Rapel, péndulo y anclajes | Longitud y certificación |
| Linterna frontal | Cuevas y noche | Batería y haz |
| Cantimplora *(prototipo)* | Recupera resistencia; se rellena en el río | Capacidad y filtro |
| Botiquín | Curar lesiones | Capacidad |
| Radio | Contacto con la Dra. Montiel | Alcance |
| Brújula | Orientarse en la niebla | — |
| Prismáticos | Ver rutas y fauna lejana | Zoom |
| Bengalas | Señales y ahuyentar | — |
| Bolsa estanca | Protege objetos de la lluvia | — |

---

## 13. Amenazas

- **Naturaleza:**
  - Crecidas súbitas, rayos en las cimas e hipotermia.
  - Desprendimientos en las paredes y niebla que desorienta.
  - Rápidos y remolinos.
- **Fauna:** jaguar (encuentros tensos, se evita y nunca se mata), anaconda en caños, serpientes como la mapanare, raya de río y avispas.
- **Mineros ilegales:** dragas, balsas, patrullas y helicóptero. Hay mercurio en el agua (se muestran efectos ambientales).
- **Presencia mística:** sombras en la niebla y susurros. Aparece si el jugador actúa con codicia: intentar extraer algo, profanar un sitio o escalar el Kukenán.

---

## 14. Flora y fauna (especies reales)

**Flora:**
- *Heliamphora* (plantas jarra del sol).
- *Drosera* (rocío del sol).
- *Utricularia* (utricularias, algunas con flores grandes que viven en bromelias).
- *Brocchinia* (bromelia carnívora).
- Bromelias terrestres y epífitas.
- Orquídeas (*Epidendrum*; *Cattleya mossiae*, la flor nacional, como guiño).
- *Stegolepis*.
- Moriche (*Mauritia flexuosa*).
- Helechos arborescentes.
- Selva de galería.
- *Sloanea* en el Sarisariñama.

**Fauna:**
- Ranas *Oreophrynella* y *Stefania riae*.
- Jaguar, puma, danta (tapir), oso hormiguero y chigüire.
- Anaconda y caimán del Orinoco (mención).
- Gallito de las rocas, águila arpía, guacamayas, tucanes, colibríes y guácharos.
- Nutria gigante (perro de agua) y delfín de río en el Caroní (mención).
- Peces de aguas negras y mariposas *Morpho*.

> Comportamientos IA: animales con rutinas (alimentarse, huir, curiosidad). La cámara con «Paso silencioso» permite fotos raras. Nunca se recompensa dañar animales.

---

## 15. Interfaz (UI/HUD)

- **Filosofía:** HUD mínimo y contextual, que se desvanece al explorar.
- **Objetivo actual:** arriba a la izquierda, con el título de la misión y la meta de galería.
- **Resistencia:** abajo a la izquierda, con una barra verde que pasa a naranja cuando baja. Al lado, iconos de estado: lluvia, frío y agua.
- **Minimapa circular** (el diario de Ernesto): arriba a la derecha, con un marcador dorado para el objetivo. Se oculta con M. En el modo Expedición no existe.
- **Indicador de interacción:** «E Fotografiar…» en el centro, abajo.
- **Avisos:** abajo a la derecha (hallazgos, objetivos y clima).
- **Nombre del lugar:** aparece en grande en tipografía Cinzel al entrar en una zona.
- **Menú de mochila** (Tab o I), con pestañas:
  - Galería.
  - Mochila (herramientas).
  - Vestimentas, con atributos.
  - Mapa.
  - Controles.
- **Menú principal:**
  - Logo del Roraima con una órbita de cámara sobre el Auyantepuy de fondo.
  - Comenzar, Continuar, Controles y Créditos.
- **Pausa:** sensibilidad, volumen, reiniciar el progreso y volver al menú.
- **Tipografía:** Cinzel para títulos (de inspiración pétrea) y Montserrat para el texto.
- **Paleta:**
  - Dorado (#F3D79A).
  - Arena (#F6E6C4).
  - Té oscuro (#3A1712).
  - Arenisca (#C46A4A).
  - Verde selva (#2F5A2A).

## 16. Audio

- **Música:** orquesta pequeña con cuerdas, cuatro venezolano, maracas, flautas de caña y percusión de agua. Los temas se asocian a lugares: un tema de sabana abierta y otro de cueva grave. Los coros pemón se graban solo con permiso y crédito.
- **Ambiente:** un rumor del salto que cambia con la distancia, río, lluvia en las hojas, guácharos, ranas nocturnas y viento en las cimas.
- **Voces:** español venezolano natural, con regionalismos de Bolívar y portuñol en Sander. Las líneas en pemón las graban hablantes nativos.
- **Prototipo:** audio procedural en WebAudio. Hay ruido filtrado para el salto y el río, y trinos sintéticos. No usa archivos externos.

## 17. Dirección de arte

- **Estilo:** realismo pictórico, con iluminación cinematográfica y saturación controlada. Los tepuyes con estratos de arenisca rosada y negra, y musgo verde intenso.
- **Formas clave:** horizontales (mesetas) contra verticales (saltos y paredes). Los tepuyes siempre tienen nubes que cortan la pared.
- **Agua:** ríos color té con reflejos cobrizos y espuma blanca en los rápidos, en contraste con el agua cristalina sobre jaspe.
- **Iluminación por región:**
  - Sabana: dorada y dura.
  - Cimas: niebla fría y difusa.
  - Canaima: tarde dorada con spray.
  - Cuevas: linterna cálida contra la cuarcita fría.
  - Simas: una columna de luz cenital.
- **Personajes:** ropa funcional y real de expedición. Los pemón visten ropa contemporánea, con detalles tradicionales solo donde los consultores lo validen.
- **Prototipo:** low-poly estilizado, con terreno procedural, shader de estratos en las paredes, agua color té con fresnel, salto con shader, niebla de partículas, nubes en las cimas y lluvia.

---

## 18. Prototipo jugable (vertical slice): «Capítulo III — Kerepakupai Vená»

**Qué incluye** (la carpeta `game/` dentro del zip):

- Un mundo de unos 1 km² con un terreno procedural:
  - La **Laguna de Canaima**, con playa rosada.
  - El **río Carrao → Churún**, navegable.
  - **Isla Ratón**, con su embarcadero.
  - La colina del **mirador Laime**.
  - El **Auyantepuy**, con pared de estratos y el **Salto Ángel** hecho con shader, niebla y arcoíris.
  - Los tepuyes Kurún, Kusarí y Nonoy al fondo.
- **Sander** en tercera persona, con modelo provisional low-poly animado. Carga automáticamente `public/models/sander.glb` si existe.
- **Curiara** jugable, con cámara propia. También permite fotografiar desde la curiara.
- **Misión principal** de 7 objetivos con diálogos de Nayara y del abuelo Ramón.
- **Acertijo** de las Piedras de Mawari, con rayos de luz.
- **Galería** de 6 hallazgos, con meta de 4 que desbloquea la Franela Vinotinto.
- **4 vestimentas** con atributos reales en el juego.
- Cantimplora con rellenado en el río, resistencia y chubascos que afectan la recuperación.
- Minimapa, modo foto, intro cinemática con rieles, menú principal con logo, pausa y guardado en `localStorage`.

**Cómo se juega:** `npm install`, después `npm run dev` y se abre `http://localhost:5173`. El flujo de la misión es este:

1. Hablar con Nayara.
2. Subir a la curiara.
3. Remar río arriba hasta la bandera amarilla de Isla Ratón y bajar con E.
4. Subir al mirador.
5. Hablar con el abuelo.
6. Girar los tres prismas con E hasta que la luz llegue al altar.

---

## 19. Motores y cadena de producción

### 19.1 Ruta recomendada

| Etapa | Motor o herramienta | Por qué |
|---|---|---|
| **1. Prototipo y pitch** (ahora) | **Three.js + Vite + TypeScript** (web) | Corre en el navegador y se puede mostrar y editar en Google AI Studio sin instalar nada. Se itera rápido |
| **2. Producción principal** | **Unreal Engine 5.x** | Nanite para los millones de polígonos de las paredes de los tepuyes y Lumen para la iluminación global en cuevas y simas. Tiene sistema de agua, cielos volumétricos, MetaHuman para el avatar de Sander y Quixel Megascans para rocas y vegetación. Es el estándar de las aventuras cinematográficas |
| Alternativa A | **Unity 6** (HDRP o URP) | C#, muchos tutoriales, buen soporte móvil y consolas. Tiene buen ecosistema de assets (Asset Store) |
| Alternativa B | **Godot 4.x** | Es libre (MIT), ligero y sin regalías. Sirve para un equipo pequeño y un estilo estilizado, aunque es menos potente en iluminación fotorrealista |

**Recomendación:** prototipar en la web (ya está hecho) y producir en **Unreal Engine 5** si el objetivo es una aventura cinematográfica como las de referencia. Unity es la opción si el foco es móvil o un equipo con experiencia en C#.

### 19.2 Cadena de assets

1. **Avatar de Sander desde una foto:**
   - Una foto frontal y otra de perfil con buena luz.
   - Se genera la cabeza con **Mesh to MetaHuman** (UE5), **Character Creator 4 Headshot** o **Avaturn**.
   - Se ajusta en **Blender**: pelo, barba y sombrero.
   - Se le hace rig y animaciones en **Mixamo** (gratis), o con el rig de MetaHuman.
   - Se exporta a **GLB** para la web (`public/models/sander.glb`) o a FBX para UE5 y Unity.
2. **Terreno:** **Gaea** o **World Machine** para tepuyes erosionados, más datos de elevación reales como referencia (SRTM/Copernicus DEM, unos 30 m). Las paredes se esculpen en ZBrush o Blender.
3. **Vegetación:** Quixel Megascans, SpeedTree (moriche, selva) y modelos propios de Heliamphora y bromelias en Blender.
4. **Texturas:** Substance 3D Painter y Designer para las areniscas y cuarcitas con estratos.
5. **Animación facial y captura:** MetaHuman Animator (iPhone) o Rokoko para la captura corporal.
6. **Audio:** Reaper o Audacity, grabaciones de campo en Canaima (con permisos) y FMOD o Wwise en producción.
7. **Control de versiones:** Git + Git LFS (o Perforce en UE5), sin subir nada a un repositorio sin autorización del dueño.
8. **Gestión:** Notion o Trello para el backlog, y Figma para la UI.

### 19.3 Herramientas recomendadas

| Herramienta | Uso |
|---|---|
| Blender | Modelado, rig, UV y exportación GLB y FBX |
| Mixamo | Rig y animaciones gratuitas |
| Quixel Megascans y Fab | Rocas, vegetación y superficies |
| Substance 3D | Texturizado |
| Gaea o World Machine | Terreno |
| Krita o Photoshop | Concept art |
| Figma | UI y HUD |
| FMOD o Wwise | Audio interactivo |
| Google AI Studio (Gemini) | Prototipar código, generar variantes y probar ideas |
| Three.js, Vite y TypeScript | Prototipo web |
| Rapier (opcional) | Física web para ragdolls, curiara y rocas, en una fase 2 |

### 19.4 Hoja de ruta sugerida

| Fase | Duración | Entregable |
|---|---|---|
| 0. Prototipo web | Hecho | Vertical slice del Capítulo III |
| 1. Pre-producción | 3–4 meses | Guion completo, consultoría pemón, *greybox* en UE5 de 2 regiones y pruebas de escalada y curiara |
| 2. Vertical slice en UE5 | 6 meses | Capítulo III con calidad final, para buscar inversión o publisher |
| 3. Producción | 18–24 meses | Todos los capítulos |
| 4. Pulido y lanzamiento | 4–6 meses | QA, localización, accesibilidad y marketing |

**Equipo mínimo para la fase 2:**
- 1 director o diseñador (Sander).
- 2 programadores (gameplay y herramientas).
- 2 artistas 3D (entorno y personajes).
- 1 animador.
- 1 diseñador de audio.
- 1 guionista.
- 2 consultores culturales pemón.
- 1 biólogo asesor (a tiempo parcial).

---

## 20. Riesgos y notas legales

- **Marcas y referencias:** los juegos citados son solo inspiración. No se usan nombres, personajes, música ni assets de terceros.
- **Logo:** es una silueta original del Monte Roraima. No reproduce el arte de perfiles de redes sociales como @monteroraima. Antes de comercializarlo, conviene registrar la marca «Sanderverse».
- **Cultura:** el contenido pemón requiere consultoría y consentimiento (sección 3.4).
- **Datos geográficos:** la escala está comprimida para la jugabilidad. La galería aclara los datos reales.
- **Mensaje ambiental:** el juego no idealiza la extracción. La minería ilegal es un problema real con impacto humano. Se trata con seriedad y sin estigmatizar a los trabajadores pobres.

## 21. Fuentes de referencia geográfica

- Parque Nacional Canaima (UNESCO, Patrimonio de la Humanidad desde 1994).
- Wikipedia en español: «Parque nacional Canaima», «Salto Ángel», «Monte Roraima», «Tepuy Kukenán», «Sarisariñama», «Sima Humboldt» y «Macizo del Chimantá».
- Datos aportados por Sander: tepuyes, altitudes, Formación Roraima, rutas de acceso y estaciones.
