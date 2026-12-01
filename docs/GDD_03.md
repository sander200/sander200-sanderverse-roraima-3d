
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
