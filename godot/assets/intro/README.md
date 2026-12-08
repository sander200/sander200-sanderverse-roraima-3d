# Intro do Sanderverse

Coloque aqui o vídeo do intro no formato **.ogv** (Ogg Theora):

- Nome do arquivo: `sanderverse_intro.ogv`
- Caminho completo no projeto: `godot/assets/intro/sanderverse_intro.ogv`

O jogo toca este vídeo automaticamente antes do menu principal.

- Pode ser pulado com qualquer tecla, clique ou toque.
- Se o arquivo não existir, o jogo vai direto para o menu.

## Por que .ogv?

No Godot 4.5 o `VideoStreamPlayer` toca nativamente apenas **Ogg Theora** (`.ogv`).
MP4 precisa de addon (GoZen / FFmpeg).

## Como converter MP4 → OGV

Com ffmpeg:
```bash
ffmpeg -i seu_intro.mp4 -c:v libtheora -q:v 7 -c:a libvorbis -q:a 5 sanderverse_intro.ogv
```

Depois de colocar o arquivo, abra o projeto no Godot e deixe ele importar o vídeo.
