# Intro do Sanderverse

Coloque aqui o vídeo do intro no formato **.ogv** (Ogg Theora):

- Nome do arquivo: `sanderverse_intro.ogv`
- Caminho completo no projeto: `godot/assets/intro/sanderverse_intro.ogv`

O jogo toca este vídeo automaticamente antes do menu principal dentro de uma `CanvasLayer` dedicada (`layer = 20`) com fundo preto e transições suaves de fade.

- **Pular o vídeo:** qualquer tecla, clique de mouse, toque na tela ou botão de controle (após um curto intervalo de 0,45 s para evitar pulos acidentais ao abrir o jogo).
- **Áudio isolado:** a música e o áudio espacial 3D de Canaima ficam pausados durante o intro e só iniciam no menu principal.
- **Fallback automático:** se o arquivo não existir ou não puder ser carregado, o jogo vai direto para o menu sem travar.
- **Rever Intro:** quando o arquivo existe, o menu principal exibe o botão **Rever Intro / Ver Intro**.

## Por que .ogv?

No Godot 4.5 o `VideoStreamPlayer` toca nativamente apenas **Ogg Theora** (`.ogv`).
MP4 precisa de addon GDExtension (como GoZen / FFmpeg).

## Como converter MP4 → OGV

Com `ffmpeg`:

```bash
ffmpeg -i seu_intro.mp4 -c:v libtheora -q:v 7 -c:a libvorbis -q:a 5 sanderverse_intro.ogv
```

Depois de colocar o arquivo, abra o projeto no Godot e aguarde a importação automática do recurso.
