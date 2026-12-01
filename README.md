# Sanderverse: Aventuras Monte Roraima (100% 3D)

Aventura narrativa **100% em 3D** em terceira pessoa pelos tepuis da Venezuela (Canaima, Salto Ángel / Kerepakupai Vená, Gran Sabana e Monte Roraima). Protagonista: **Sander** (com notas de campo de **Ka**).

## Repositórios (Unificação)
- **Repositório original:** `https://github.com/sander200/sanderverse-roraima` (`sander200/sanderverse-roraima`)
- **Repositório 100% 3D (AI Studio sync):** `https://github.com/sander200/sanderverse-roraima-3d` (`sander200/sanderverse-roraima-3d`)

Para unificar `sanderverse-roraima-3d` dentro do `sanderverse-roraima` (via terminal ou Grok):
```bash
git clone https://github.com/sander200/sanderverse-roraima.git
cd sanderverse-roraima
git remote add roraima3d https://github.com/sander200/sanderverse-roraima-3d.git
git fetch roraima3d
git merge roraima3d/main --allow-unrelated-histories
git push origin main
```

## O que está implementado (Web 3D + Godot 4.3+)
- **100% 3D (sem elementos 2D pintados no mundo):**
  - **Web (`src/`):** palmeiras moriche e árvores de selva em `InstancedMesh` 3D com balanço ao vento, cel-shading, contornos, grama e samambaias físicas reativas ao caminhar de Sander/Ka, flora e fauna dos tepuis e modelo `public/models/sander.glb`.
  - **Godot (`godot/`):** `Player.gd` restaurado para `CharacterVisual` 3D (`sander_hd.glb` com shaders toon, contorno e olhos animados) e `Story.gd` com Nayara, Abuelo Ramón, Krim, Lucha, o cachorro Kai e as aves vigias todos em 3D cel-shaded.
- **PWA + Otimização para PC, Celular e iPhone (Safari iOS):**
  - Service Worker offline, Web App Manifest, ícones PNG (`192x192`, `512x512`, `maskable` e `apple-touch-icon.png` 180×180), botão de instalação no app e guia passo a passo para **«Adicionar à Tela de Início»** no iPhone.
  - Controles otimizados: barra recolhível de atalhos no PC, arco ergonômico de botões táteis no celular/iPhone com botão de ação contextual, `safe-area-inset` e seletor **Automático / Táctil / Teclado** na pausa.
- **História, Arcos, Ação e Exploração:**
  - **Diario de Viaje de Ka** com registro automático de missões, pontos de interesse, pistas e filtros por categoria.
  - **Ciclo atmosférico contínuo** (amanhecer → entardecer) sincronizado com céu, água, chuva e neblina nos tepuis (tecla `T` / botão `🌅`).
  - **6 objetos 3D interativos** ligados aos arcos narrativos (bússola de Ernesto, pluma de Krim e Lucha [Arco M], rádio dos mineros [Arco G], fogón pemón de descanso, maletín Inparques que amplia a cantimplora para 5/5 e estela Mawari).
  - **3 Pruebas de Luz Mawari** cronometradas com aros dourados 3D e **Pulso de Ernesto** (`Q` no PC / `🧭` no celular) para rastrear pistas e desafios próximos.
  - Progresso salvo automaticamente em `localStorage` (com exportação para o Capítulo IV na chave `sanderverse:capitulo4`).

## Estrutura
| Pasta / arquivo | Conteúdo |
|---|---|
| `src/main.ts` | Loop principal 3D, interações, decisões, clima, expedição e HUD |
| `src/world/` | Terreno, tepuis, La Rampa, cume, água, céu, vegetação 3D, sabana reativa, clima, expedição |
| `src/player/` | Controle, câmera, `sander.ts`, shader toon/contorno |
| `src/ui/` | `hud.ts`, `touch.ts` (móvil/iPhone), `pwa.ts` (PWA/iOS) |
| `src/data/content.ts` | Diálogos, objetivos, Diário de Viaje, conquistas e vestimentas |
| `godot/` | Projeto Godot 4.3+ 100% 3D (`godot/project.godot`) |
| `CHARACTERS.md` | Ficha fixa de aparência dos personagens |
| `docs/` | GDD e especificações |

## Como rodar (Web)
```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # build de produção + PWA em dist/
```

## Versão Godot 4.3+
Abra `godot/project.godot` no Godot 4.3+ e pressione **F5**. Veja mais detalhes em `godot/README.md`.
