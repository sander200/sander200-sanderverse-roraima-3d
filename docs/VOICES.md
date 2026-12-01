# Vozes gravadas — Sanderverse

O jogo fala com legenda sempre. O áudio é opcional.

## Onde colocar os arquivos

```
public/audio/voices/<idioma>/<id>.mp3
```

Idiomas: `pt`, `es`, `en`.

Exemplo: `public/audio/voices/pt/nayara.s0.mp3`

## Nome do arquivo

O id é o da fala, em minúsculas, com pontos.

| Fala | Id |
| --- | --- |
| Introdução, linha 1 a 5 | `intro.0` … `intro.4` |
| Fala de um arco | `<personagem>.s<índice>` |
| Escolha | `<personagem>.c<índice>` |
| Lugar descoberto | `lm.<id>` |
| Pista dos meninos | `clue.<id>` |

Personagens: `sander`, `nayara`, `ramon`, `luna`, `montiel`, `ernesto`, `caiman`, `krim`, `lucha`, `kai`, `meninos`.

Pistas: `bone`, `pulseira`, `pegadas`, `leite`.

## Formato

- MP3, mono ou estéreo, 64–128 kbps, 44.1 kHz ou 22.05 kHz.
- Uma frase por arquivo. Sem música por baixo.
- O mesmo texto da legenda naquele idioma (`src/i18n/pt.json`, `es.json`, `en.json`).
- Sem grito, sem conteúdo gráfico, sem imitar sotaque como piada.

## O que o jogo faz se o arquivo não existe

Em **Gravadas**, tenta o MP3 e, se não achar, usa a voz do aparelho (Web Speech API) no idioma escolhido. Em **Sintéticas**, usa só a voz do aparelho. Em **Apagadas**, fica só a legenda.

O volume das vozes é o controle **Vozes** em Configurações.
