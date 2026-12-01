# Sanderverse: Aventuras Monte Roraima — Motores y herramientas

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
