# Sanderverse: Aventuras Monte Roraima — como instalar e rodar

## O que tem no zip

- `game/` é o protótipo 3D jogável (Vite + TypeScript + Three.js), com o Capítulo III, "Kerepakupai Vená".
- `docs/GDD_Sanderverse.md` é o documento de design completo, em espanhol. O mesmo documento está em PDF: `Sanderverse_GDD.pdf`.
- `docs/MOTORES.md` traz os motores recomendados e a cadeia de assets.
- `logo/` tem o logo do Monte Roraima em SVG e PNG.
- `PEGAR_EN_AI_STUDIO_JUEGO_PARTE_*.md` são os textos pra colar no Google AI Studio.
- `screenshots/` tem as capturas do protótipo rodando.

## Rodar no computador

Precisa do Node.js 20 ou mais novo.

```bash
cd game
npm install
npm run dev        # abre em http://localhost:5173
npm run build      # gera a versão final em game/dist
npm run preview    # serve a versão final em http://localhost:4173
```

## Controles

- **WASD:** andar ou remar.
- **Mouse:** câmera. Clique na tela pra capturar o mouse.
- **Shift:** correr. **Espaço:** pular.
- **E:** interagir, fotografar, subir ou descer da curiara.
- **1:** beber da cantimplora.
- **Tab ou I:** galeria, mochila, roupas e mapa.
- **M:** minimapa. **P:** modo foto. **Esc:** pausa.

## Colocar no Google AI Studio

1. Abra o AI Studio, entre em **Build** e crie um app novo.
2. Cole primeiro o `PEGAR_EN_AI_STUDIO_JUEGO_PARTE_1.md` e espere ele criar os arquivos.
3. Depois cole a `PARTE_2` e, se existir, a `PARTE_3`, uma de cada vez e em ordem.
4. Se o AI Studio trocar alguma coisa, peça: "usa exactamente el código que te pasé, sin cambiar nada".

## Usar o seu avatar (Sander)

1. Crie o avatar a partir da sua foto. Dá pra usar o Avaturn, o Character Creator Headshot ou o Mesh to MetaHuman.
2. No Mixamo, coloque o rig e as animações `idle`, `walk` e `run`.
3. Exporte em GLB com o nome `sander.glb`.
4. Coloque o arquivo em `game/public/models/sander.glb`. O jogo carrega sozinho.

## Observações

- Nada foi publicado no GitHub nem em servidor nenhum. Tudo está só no zip.
- O protótipo usa fontes do Google Fonts. Sem internet, ele usa fontes parecidas.
- Num computador sem placa de vídeo dedicada, o jogo fica mais lento. Se travar, diminua a janela do navegador.
