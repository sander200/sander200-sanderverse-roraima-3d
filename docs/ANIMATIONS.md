# Sander 3D — modelo, huesos y animaciones

Archivo: `game/public/models/sander.glb` (≈1,5 MB). Se genera de forma reproducible a partir de `game/src/player/sanderRig.ts`:

```bash
cd game
npx vite --port 5199 &          # servidor dev
node ../tools/export-sander.mjs # escribe public/models/sander.glb con GLTFExporter
```

Referencia visual oficial: `docs/ref/sander/polo.png` (traje principal), `montanha.png` y `underarmour.png` (variantes).

## Rig
Rig **rígido por segmentos**: cada parte del cuerpo es una malla hija de un nodo-hueso (no es un SkinnedMesh con pesos). Las animaciones son pistas de rotación (quaternion) y posición de esos nodos, por lo que funcionan en Three.js, Godot, Blender, etc.

Orientación: mira hacia **+Z**, pies en **y = 0**, altura ≈ **1,8 m**; cadera (`Hips`) en y = 0,8.

```
Sander
└─ Hips                (posición animada: rebote, agacharse)
   ├─ UpperLeg_L ─ LowerLeg_L ─ Foot_L
   ├─ UpperLeg_R ─ LowerLeg_R ─ Foot_R
   └─ Spine ─ Chest
              ├─ Neck ─ Head ─ (Eye_L, Eye_R, pelo, barba, boca…)
              ├─ UpperArm_L ─ LowerArm_L ─ Hand_L ─ Thumb_L   (reloj negro en LowerArm_L)
              └─ UpperArm_R ─ LowerArm_R ─ Hand_R ─ Thumb_R   (pulsera negra en LowerArm_R)
```

Mallas con nombre (para cambiar ropa): `polo_*` (cuello, raya, tapeta, botones, logo velero, puños), `shorts_*`, `cargo_pocket_*`, `slide_*` (cholas «rider»), `hair_*`, `beard_*`, `eye_*`.
Materiales con nombre: `skin`, `feet`, `shirt`, `navy`, `shorts`, `slide`, `hair`, `beard`, `iris`…

## Clips
| Clip | Duración | Bucle | Uso en el juego |
|---|---|---|---|
| `idle` | 2,4 s | sí | parado: respiración, mirada |
| `walk` | 1,0 s | sí | velocidad 0,3–4,6 m/s (timeScale según velocidad) |
| `run` | 0,62 s | sí | > 4,6 m/s (sprint), inclinación hacia delante |
| `jump` | 0,45 s | no | al despegar |
| `fall` | 0,7 s | sí | en el aire / caída en la grieta |
| `land` | 0,4 s | no | al tocar el suelo |
| `swim` | 1,3 s | sí | agua > 0,95 m de profundidad, cabeza fuera |
| `climb` | 1,1 s | sí | resaltes de La Rampa (se congela si no avanza) |
| `wave` | 1,6 s | sí | gesto de saludo (`sander.playEmote('wave')`) |
| `thumbs_up` | 1,6 s | sí | pulgares arriba como en la referencia |

Máquina de estados (Three.js): `game/src/player/sander.ts` → `SanderModel.drive()`. Fundidos de 0,1–0,25 s con `crossFadeTo`, giro suave hacia la dirección de movimiento, inclinación al correr y en curvas, sombra proyectada + sombra de contacto bajo los pies, y estados de agua (vadear = más lento con salpicaduras; nadar = clip `swim`, sin hundirse; > 3,2 m → «usa la curiara»).

Variantes de ropa: `applySanderOutfit(model, 'polo' | 'montanha' | 'sport')` (en el juego: vestimentas «Polo de Sander», «Cumbre (sin camisa)», «Deportiva gris»).

## Usar `sander.glb` en Godot 4
1. Copia `sander.glb` a `res://characters/sander/`. Godot lo importa como escena con `AnimationPlayer` y los 10 clips.
2. En el panel *Import*: marca **Loop** en `idle, walk, run, fall, swim, climb, wave, thumbs_up`; deja `jump` y `land` sin bucle. Reimporta.
3. Instancia la escena dentro de tu `CharacterBody3D` (rota 180° en Y si tu «adelante» es −Z).
4. Añade un `AnimationTree` → *Anim Player*: el AnimationPlayer importado → raíz **AnimationNodeStateMachine**:
   - Estados: `idle`, `walk`, `run`, `jump`, `fall`, `land`, `swim`, `climb`, `wave`, `thumbs_up` (o un `BlendSpace1D` *locomotion* con idle 0 / walk 2,6 / run 7 m/s).
   - Transiciones con *xfade* 0,2 s; `jump → fall` al terminar (*At End*); `fall → land` cuando `is_on_floor()`; `land → locomotion` al terminar.
5. En el script:
   ```gdscript
   @onready var sm = $AnimationTree["parameters/playback"]
   func _physics_process(d):
       var spd = Vector2(velocity.x, velocity.z).length()
       if swimming: sm.travel("swim")
       elif climbing: sm.travel("climb")
       elif not is_on_floor(): sm.travel("fall" if velocity.y < 0 else "jump")
       else: $AnimationTree["parameters/locomotion/blend_position"] = spd; sm.travel("locomotion")
   ```
6. Para el estilo toon en Godot: sustituye los materiales por un `ShaderMaterial` toon (o `StandardMaterial3D` con *Diffuse Mode = Toon*, *Specular = Toon*) y añade un contorno con *Next Pass* (material con *Grow* y *Cull Front*).
7. Si más adelante se hace un modelo con malla deformable (Blender/Mixamo), conserva los mismos nombres de huesos y clips para que el código y el AnimationTree sigan funcionando.
