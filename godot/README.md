# Sanderverse: Aventuras Monte Roraima — versão Godot 4

Capítulo III — **Kerepakupai Vená** (Salto Ángel, Parque Nacional Canaima, Gran Sabana).
Aventura 3D em terceira pessoa com visual *toon* colorido, feita em **Godot 4.3+ (GDScript)**,
pensada para celular em modo paisagem (renderizador **Mobile**), mas jogável também no PC.

> Esta pasta é independente do protótipo web em `game/` (Three.js). O roteiro, os 12 objetivos,
> as 5 decisões e os finais com peso + azar foram portados de `game/src/main.ts` e
> `game/src/data/content.ts`. A especificação de referência está em `docs/especificacao-mobile.pdf`.

## 1. Instalar o Godot

1. Baixe o **Godot 4.3 (ou mais novo, 4.x) — versão padrão, não a .NET**: <https://godotengine.org/download>
2. Descompacte e abra o executável (não precisa instalar).

## 2. Abrir o projeto

1. No Gerenciador de Projetos do Godot clique em **Importar**.
2. Escolha o arquivo `godot/project.godot` deste repositório → **Importar e Editar**.
3. Na primeira abertura o Godot importa os assets (leva alguns segundos e cria a pasta `.godot/`, que não vai para o Git).

## 3. Rodar

- Aperte **F5** (ou o botão ▶ no canto superior direito). A cena principal é `scenes/Main.tscn`.
- **Teclado/mouse:** WASD/setas mover · mouse câmera (clique para capturar) · roda zoom · Shift correr ·
  Espaço pular · E ação (falar, fotografar, subir/descer da curiara, girar pedras) · F lanterna ·
  M mapa · Tab/I galeria e decisões · Esc pausa.
- **Gamepad:** analógico esquerdo mover, direito câmera, A pular, X ação, Y lanterna, Start pausa.
- **Toque (celular):** metade esquerda = joystick virtual (zona morta configurável), arrastar à direita = câmera,
  botões ✋ Ação (contextual), ⤒ Pular, » Correr, ☀ Lanterna, M Mapa, II Pausa.
  Para testar os controles de toque no PC: *Projeto → Configurações → Input Devices → Pointing → Emulate Touch From Mouse*.

### Renderizador / qualidade
- Perfil principal: **Mobile** (Vulkan). Perfil baixo: **Compatibility** (OpenGL ES 3 / WebGL 2) —
  para testar: `godot --path godot --rendering-method gl_compatibility`. A exportação Web usa Compatibility automaticamente.
- Em *Pausa → Configurações* há qualidade **baixo/medio/alto** (escala 3D, MSAA, sombras, grama, SSAO só no alto;
  aplicada por completo ao reiniciar), sensibilidade e inversão da câmera, zona morta, tamanho do texto, vibração,
  reduzir movimento, volumes (Música / Ambiente / SFX / Voz) e idioma (Español / Português).

## 4. Exportar o APK (Android) — *quando for a hora*

> Ainda **não** geramos APK. Os passos abaixo ficam documentados para depois.

1. No Godot: **Editor → Gerenciar Modelos de Exportação → Baixar e Instalar** (mesma versão do editor).
2. Instale o **JDK 17** e o **Android SDK** (command-line tools, platform-tools, build-tools 34, platform 34).
   Em **Editor → Configurações do Editor → Export → Android** informe o caminho do SDK e do `java`.
3. Crie uma keystore de debug (o Godot gera uma automaticamente) ou configure a de release em
   *Projeto → Exportar → Android → Keystore*. **Nunca** coloque a senha da keystore no Git.
4. **Projeto → Exportar…** → preset **Android** (pacote `com.sander.sanderverse.godot`, arm64-v8a, paisagem,
   tela imersiva, permissão de vibração) → **Exportar Projeto** → `sanderverse.apk`.
5. Teste num **celular físico** (desempenho, área segura/notch, toque, áudio) antes de considerar a versão final.

O preset **Web** exporta para `build-web/index.html` (precisa ser servido com os cabeçalhos COOP/COEP; o próprio
Godot oferece *Executar no navegador* para testar).

## 5. Organização

```
godot/
├── project.godot            configuração (paisagem, Mobile, autoloads, sombras)
├── export_presets.cfg       presets Android + Web (nenhum build gerado)
├── icon.svg
├── scenes/
│   ├── Main.tscn            cena raiz (monta tudo por código em scripts/systems/Main.gd)
│   ├── Player.tscn          CharacterBody3D + cápsula + braço de mola + câmera
│   └── tools/Showcase.tscn  vitrine do personagem (ferramenta, não vai no export)
├── scripts/
│   ├── systems/   Main.gd (estados, entrada, cinemáticas) · GameState.gd (save versionado) · AudioManager.gd (barramentos + sons)
│   ├── narrative/ Content.gd (textos es/pt, objetivos, decisões, finais) · Story.gd (gatilhos, enigma, curiara, finais)
│   ├── player/    Player.gd (andar, correr com energia, pulo tolerante, nadar, escalar, curiara, lanterna)
│   ├── characters/CharacterVisual.gd (carrega .glb, aplica toon + contorno, AnimationTree)
│   ├── world/     Terrain.gd (relevo procedural) · World.gd (terreno, água, La Rampa, cachoeiras, tepuis)
│   │              Vegetation.gd (capim MultiMesh, buritis, árvores) · Props.gd (curiara, pedras, altar, Wazacá…)
│   │              Atmosphere.gd (sol, céu, névoa, chuva/tempestade)
│   ├── ui/        HUD.gd (objetivo, bússola, minimapa, diálogo, escolhas, menus) · TouchControls.gd · Portrait.gd
│   └── tools/     ShotDirector.gd (capturas automáticas para documentação)
├── shaders/       toon, outline, eye, terrain, water, waterfall, grass, foliage, sky, beam
├── assets/
│   ├── characters/ sander_hd.glb (novo, gerado) · sander.glb (versão anterior do repositório)
│   ├── audio/      (vazio: sons são sintetizados; um .ogg com o mesmo nome aqui substitui o sintetizado)
│   └── ui/         concept_ref.jpg (arte conceitual da especificação)
└── tools/character_gen/  gerador Python do Sander (SDF → malha com esqueleto e 12 animações → .glb)
```

### Personagem (Sander)
`assets/characters/sander_hd.glb` é gerado por `tools/character_gen/gen_sander.py` a partir de formas
suaves (SDF → *marching cubes* → simplificação), com cores por vértice, oclusão "assada", olhos com íris
desenhada por shader e esqueleto Mixamo-like. Os nomes de ossos (`Hips, Spine, Chest, Neck, Head,
UpperArm_L/R, LowerArm_L/R, Hand_L/R, Thumb_L/R, Fingers1_L/R, Fingers2_L/R, UpperLeg_L/R, LowerLeg_L/R, Foot_L/R`)
e de clipes (`idle, walk, run, jump, fall, land, swim, climb, wave, thumbs_up, sit_paddle, talk`) são os mesmos de
`docs/ANIMATIONS.md`, então um modelo melhor (Meshy/Tripo + Mixamo) pode **substituir o arquivo** sem mudar código:
basta manter esses nomes de clipes. Para regenerar:

```bash
cd godot/tools/character_gen
python3 -m venv .venv && . .venv/bin/activate
pip install numpy scipy scikit-image fast-simplification
python gen_sander.py ../../assets/characters/sander_hd.glb     # ~2–3 min
```

### Save
- Progresso: `user://sanderverse_progress.save` (JSON versionado, `version: 2`, gravação atômica tmp→rename,
  migração do formato v1 do protótipo). Guarda objetivo, decisões, flags, galeria, roupa, enigma, inventário,
  semente, posição, checkpoint e tempo.
- Ao terminar o capítulo: `user://sanderverse_capitulo4.save` (decisões e estado para o Capítulo IV).
- Configurações: `user://sanderverse_settings.cfg`.

## 5b. Personagens em sprite 2D pintado
Os personagens agora são **sprites pintados** (billboard no mundo 3D), feitos a partir dos desenhos aprovados:
`assets/sprites/<id>-sheet.png` (folha 4×3: linhas frente / costas / perfil; coluna 0 parado, 0–3 caminhada).
O script é `scripts/characters/SpriteCharacter.gd` (escolhe a linha pela direção da câmera e espelha o perfil).
No Cap. III aparecem Sander (jogador), Nayara, Abuelo Ramón, Krim, Lucha e Kai na praia, e as calopsitas/pomba no mirante.
As outras folhas (Luna, Montiel, Ernesto, Caimán, gringo, Doña Bárbara, Bei — o menino sábio, capivara) já estão prontas para os próximos capítulos.
Os retratos dos diálogos saem das mesmas folhas. Os `.glb` 3D antigos continuam em `assets/characters/`, mas não são usados.
Fontes e manifests: `art/sprites/` (raiz do repo).

## 5c. Cenário realista (PBR + HDRI, sem pintura)

- **Céu:** HDRI real CC0 (`assets/hdri/`), girado para o sol do HDRI coincidir com a luz do jogo; nuvens extras só no nublado/chuva.
- **Terreno:** texturas PBR CC0 (`assets/textures/`, 1k): savana, chão de selva, areia, leito de jaspe vermelho, arenito estratificado nas paredes dos tepuis (projeção triplanar) e rocha escura no topo. Ruído macro esconde a repetição.
- **Água:** correnteza real (mapa de fluxo por vértice ao longo do rio, laguna quase parada), cor de chá dos rios de taninos, reflexo do HDRI com Fresnel, brilho do sol e espuma nas corredeiras.
- **Cachoeiras:** Salto Ángel (parede sul do Auyantepui), Salto Kama (Nonoy-tepui) e a do Kurún — cortina em camadas que acelera na queda + névoa na base.
- **Luz:** tonemap ACES, sol alinhado ao HDRI, névoa de altura leve e perspectiva aérea.
- Créditos e licenças: `assets/textures/CREDITS.md`.

## 6. Arco dos meninos e encontros
O arco jogável «Os meninos» (quatro finais: com guia, rádio, tarde, sozinho) está em `scripts/narrative/ArcStory.gd`, com os textos de `src/i18n` e as vozes em `public/audio/voices`. Os encontros (turistas, garimpo, grupo armado, conversa do dia) ficam em `scripts/narrative/Encounters.gd`. O desenho longo do sequestro continua em `docs/ARCO_MENINOS_DESAPARECIDOS.md`.

## 7. Limitações conhecidas (honestas)
- O Sander é procedural: bem melhor que o modelo segmentado anterior, mas **não** é nível Pixar; o ideal é
  substituir por um modelo esculpido/rigado (Meshy/Tripo + Mixamo) mantendo os nomes de ossos e clipes.
- Nayara e o avô Ramón são bonecos estilizados provisórios. Elementos culturais Pemón devem ser revisados com consultoria.
- A música da intro e dos momentos épicos é `public/audio/musica-epica.mp3` (55% na intro, 25% nos momentos épicos). As falas usam os MP3 de `public/audio/voices/{pt,es,en}`. O ambiente do mundo continua com camadas sintetizadas.
- Não implementado (fora do escopo deste capítulo): cavernas de Chimantá, tirolesa, gancho, escalada livre,
  emboscada/perseguição e finais completos (o capítulo termina em gancho para o IV).
- Não houve teste em celular físico nem build de APK ainda.
