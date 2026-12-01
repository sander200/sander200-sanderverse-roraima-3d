# Vozes gravadas — Sanderverse

O jogo mostra a legenda sempre. No modo **Gravadas**, toca o MP3 desta pasta. Se o arquivo não existe, usa a voz do aparelho.

## Onde estão os arquivos

```
public/audio/voices/<idioma>/<id>.mp3
```

Idiomas: `pt` (pt-BR), `es` (espanhol; venezuelano quando a voz existe), `en` (en-US).

Formato: MP3, mono, 22.05 kHz, cerca de 64 kbps. Uma frase por arquivo, sem música.

O manifesto com id, personagem, idioma e texto está em `scripts/voices/manifest.json`. Para gerar de novo:

```
python3 scripts/generate-voices.py
```

Usa edge-tts e ffmpeg. Sem rede, o mesmo manifesto serve no Google AI Studio, em Generate speech: uma linha, a voz da tabela, e o arquivo com o nome do id.

## Nome do arquivo

| Fala | Id |
| --- | --- |
| Introdução | `intro.0` … `intro.4` |
| Fala de um arco | `<personagem>.s<índice>` |
| Escolha | `<personagem>.c<índice>` |
| Humor, quando a conversa se repete | `<personagem>.m.<humor>` |
| Recusa | `<personagem>.r.<opção>` |
| Diálogo da missão (content.ts) | `dlg.<cena>.<índice>` |
| Lugar descoberto | `lm.<id>` |
| Pista dos meninos | `clue.<id>` |
| Desfecho da busca | `end.com-guia`, `end.radio`, `end.tarde`, `end.sozinho`, `end.hold` |
| Encontro aleatório | `enc.<id>.open` e `enc.<id>.a` / `.b` / `.c` |

Os encontros estão em `src/i18n/enc.json`. O arquivo `docs/VOICES_MANIFEST.json` é do dono, para o AI Studio, e este gerador não mexe nele.

O texto falado é o da legenda naquele idioma (`src/i18n/pt.json`, `es.json`, `en.json`), sem a segunda frase em itálico da introdução.

## Voz de cada personagem

A mesma pessoa usa o mesmo gênero e a mesma idade nos três idiomas. O tom (ritmo e altura) é fixo. pt-BR só oferece Antonio para homem e Francisca ou Thalita para mulher. es-VE só oferece Sebastian e Paola. Quem precisa de outra idade ou de outra voz usa o tom, ou a voz mais próxima em es-MX, es-CO ou es-ES. Isso está anotado na coluna espanhol.

| Personagem | Jeito | pt-BR | es | en-US |
| --- | --- | --- | --- | --- |
| Narrador | homem adulto, calmo | Antonio, mais lento | Sebastian (es-VE), mais lento | Guy |
| Sander | homem jovem | Antonio, mais agudo | Sebastian (es-VE), mais agudo | Andrew |
| Nayara | mulher jovem | Thalita | Paola (es-VE) | Jenny |
| Abuelo Ramón | homem idoso | Antonio, grave e lento | Sebastian (es-VE), grave e lento | Christopher |
| Luna | mulher jovem, mais clara | Francisca, mais aguda | Salome (es-CO) | Aria |
| Montiel | mulher adulta | Francisca, mais grave | Dalia (es-MX) | Michelle |
| Ernesto | homem de meia-idade | Antonio, médio | Jorge (es-MX) | Eric |
| Caimán | homem adulto | Antonio, grave | Gonzalo (es-CO) | Brian |
| Krim | menino | Antonio, agudo e rápido | Sebastian (es-VE), agudo e rápido | Andrew, agudo e rápido |
| Lucha | mulher adulta, calma | Francisca, lenta | Elvira (es-ES) | Emma |
| Garimpeiro | homem ríspido | Antonio, grave e rápido | Gonzalo (es-CO) | Steffan |
| Voz da nuvem | homem lento, grave | Antonio, bem lento | Sebastian (es-VE), bem lento | Christopher, lento |
| Kai | não late; a narração descreve | a voz do narrador | a voz do narrador | a voz do narrador |
| Os meninos (busca) | a narração fala da busca | a voz do narrador | a voz do narrador | a voz do narrador |
| Caminhante, mochileiro | homem visitante | Antonio, agudo | Sebastian (es-VE), agudo | Guy, agudo |
| Fotógrafa, turista | mulher visitante | Thalita, mais aguda | Paola (es-VE), mais aguda | Emma, mais aguda |
| Guia de grupo | mulher adulta | Francisca | Dalia (es-MX), mais clara | Michelle, mais clara |
| Trabalhador da beira | homem cansado | Antonio, médio | Jorge (es-MX), mais claro | Brian, mais claro |
| Homem da beira (chefe) | homem grave | Antonio, grave | Gonzalo (es-CO), grave | Steffan, grave |
| Homem de lenço | homem adulto, lento | Antonio, lento | Sebastian (es-VE), lento | Christopher |
| Vizinho da trilha | mulher ou homem da aldeia, voz calma | Francisca | Elvira (es-ES) | Aria |

## O que ficou sem arquivo

- Rótulos dos botões de escolha e os passos do diário de missão (não são falas).
- Segredos dos personagens, menos o de Ernesto, que entra na fala `ernesto.s0`.
- Cenas curtas de controle ou de caminho: `nayara_again`, `isla`, `pared`, `rampa_base`, `cima_llega`, `radio_nayara_cima`, `radio_montiel_cima`, `altar_espera`, `criatura_vista`, `bienvenida_vuelta`.
- Teresa e Marcos, na aldeia.
- O fechamento do capítulo no rastreador (as quatro frases de tom).
