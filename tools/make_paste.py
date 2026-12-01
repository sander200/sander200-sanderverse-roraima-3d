import os
G='/workspace/sanderverse/game'
LANG={'.ts':'ts','.json':'json','.html':'html','.css':'css','.svg':'xml','.md':'markdown'}
def block(rel):
    s=open(os.path.join(G,rel),encoding='utf-8').read()
    ext=os.path.splitext(rel)[1]
    return f"\n### `{rel}`\n\n```{LANG.get(ext,'')}\n{s.rstrip()}\n```\n"
p1=['package.json','tsconfig.json','vite.config.ts','index.html','src/style.css','public/logo.svg','public/models/README.md',
    'src/world/layout.ts','src/world/noise.ts','src/world/terrain.ts','src/world/water.ts','src/world/sky.ts','src/world/waterfall.ts','src/world/vegetation.ts','src/world/rain.ts']
p2=['src/data/content.ts','src/player/sander.ts','src/player/controller.ts','src/player/camera.ts','src/game/input.ts','src/game/state.ts','src/game/audio.ts','src/game/puzzle.ts','src/ui/hud.ts','src/main.ts']
allfiles=[]
for root,_,fs in os.walk(G):
    if 'node_modules' in root or '/dist' in root: continue
    for f in fs:
        rel=os.path.relpath(os.path.join(root,f),G)
        if rel.endswith(('.ts','.css','.html','.json','.svg','.md')) and rel!='package-lock.json': allfiles.append(rel)
missing=set(allfiles)-set(p1+p2)
assert not missing, missing
tree='\n'.join('  '+f for f in p1+p2)
INTRO1=f"""# Sanderverse: Aventuras Monte Roraima — Prototipo 3D (PARTE 1 de 2)

Eres un ingeniero de videojuegos web. Vamos a crear **exactamente** este proyecto: un juego de aventura 3D en tercera persona hecho con **Vite + TypeScript + Three.js** (versión 0.187). Está ambientado en el Parque Nacional Canaima (Venezuela). El protagonista es **Sander**, y el prototipo es el «Capítulo III — Kerepakupai Vená»: Laguna de Canaima → curiara por el río Carrao y el Churún → Isla Ratón → mirador Laime → enigma de luz → Salto Ángel.

**Reglas:**
1. Crea cada archivo con la ruta y el contenido **idénticos** a los que te paso. No resumas, no cambies nombres y no quites comentarios.
2. Esta es la PARTE 1 (configuración, HTML, estilos, logo y el mundo: terreno, agua, cielo, salto y vegetación). Cuando termines, responde solo «PARTE 1 lista» y espera la PARTE 2, que trae los personajes, la jugabilidad, la interfaz y `src/main.ts`.
3. Toda la interfaz está en español.
4. Si el entorno de AI Studio no instala paquetes npm, añade en `index.html`, antes del script del módulo, este importmap y trata `src/main.ts` como entrada:
   ```html
   <script type="importmap">{{"imports": {{"three": "https://esm.sh/three@0.187.0", "three/examples/jsm/": "https://esm.sh/three@0.187.0/examples/jsm/"}}}}</script>
   ```
   Si el import `./style.css` no se admite, cárgalo con `<link rel="stylesheet" href="/src/style.css">` y elimina esa línea de `main.ts`.
5. No subas nada a GitHub ni a ningún servidor sin que yo lo pida.

**Estructura completa (las dos partes):**
```
{tree}
```

**Para ejecutarlo en local:** `npm install`, después `npm run dev` (http://localhost:5173). Para compilar: `npm run build`.

---
"""
INTRO2="""# Sanderverse: Aventuras Monte Roraima — Prototipo 3D (PARTE 2 de 2)

Esta es la continuación de la PARTE 1. Crea estos archivos **idénticos**, con la misma ruta y el mismo contenido. Son los personajes (Sander, Nayara, el abuelo Ramón y la curiara), el controlador en tercera persona, la cámara sobre el hombro, el modo foto, los rieles cinemáticos, el enigma de las Piedras de Mawari, el audio procedural, el guardado, el HUD con sus menús (galería, mochila, vestimentas, mapa y controles) y `src/main.ts`.

Cuando termines, ejecuta el proyecto y verifica:
- El menú principal muestra el logo del Monte Roraima.
- «Comenzar travesía» reproduce la intro cinemática (se salta con Espacio).
- Se puede hablar con Nayara (E), subir a la curiara, remar hasta la bandera de Isla Ratón, subir al mirador, hablar con el abuelo y girar los prismas hasta que la luz llegue al altar. Al final aparece el arcoíris y la tarjeta «Fin del Capítulo III».

**Avatar personalizado:** si existe `public/models/sander.glb`, el juego lo carga en lugar del modelo provisional (con las animaciones `idle`, `walk` y `run` de Mixamo).

---
"""
OUT1=INTRO1+''.join(block(f) for f in p1)+"\n---\nFIN DE LA PARTE 1. Responde «PARTE 1 lista» y espera la PARTE 2.\n"
OUT2=INTRO2+''.join(block(f) for f in p2)+"\n---\nFIN DE LA PARTE 2. Ahora ejecuta `npm install && npm run dev` (o la vista previa de AI Studio) y prueba el recorrido completo.\n"
for i,o in enumerate([OUT1,OUT2],1):
    path=f'/workspace/sanderverse/PEGAR_EN_AI_STUDIO_JUEGO_PARTE_{i}.md'
    open(path,'w',encoding='utf-8').write(o)
    print(path,len(o))
    assert len(o)<=80000
