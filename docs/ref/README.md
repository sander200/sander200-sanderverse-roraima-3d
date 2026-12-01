# Referências visuais oficiais

Pasta de referência para arte, modelos e sprites do **Sanderverse: Aventuras Monte Roraima**. O que está aqui (e for marcado como oficial) manda na aparência: não estilizar, não emagrecer, não trocar roupa nem o rosto.

## Sprites oficiais

- [`sprites/sprites-sheet.png`](sprites/sprites-sheet.png) — folha oficial (2744×1380). Três fileiras (frente, perfil esquerdo, costas) em fundo xadrez.

Personagens, da esquerda para a direita (humanos **256×384**, Kai **384×256**):

1. **Sander** — polo branca, gola/punhos azul-marinho, veleiro, bermuda bege, chinelos pretos
2. **Nayara** — camiseta verde, calça bege, cabelo longo em trança, sapatos fechados
3. **Ramón** — camisa clara, calça escura, cabelo e barba brancos, cajado
4. **Luna** — moletom roxo, calça jeans, mochila bege, cabelo solto
5. **Montiel** — colete azul, camisa clara, calça bege, rádio na mão, cabelo preso
6. **Ernesto** — jaqueta marrom, camisa clara, calça bege, óculos de sol no peito, bigode
7. **Caimán** — camisa floral, regata branca, calça preta, corpo largo, careca
8. **Krim** — menino, camiseta e bermuda cinza, chinelos
9. **Lucha** — menina pemón, vestido/túnica clara com franjas, cocar de penas
10. **Kai** (à direita, formato próprio) — cão caramelo, orelhas caídas

Esta folha é o alvo de fidelidade. As folhas pintadas atuais em `art/sprites/` e `godot/assets/sprites/` (billboard 4×3) são um estilo 2D anterior e ainda não batem com este render 3D tipo Pixar.

## Sander — visual oficial

- [`sander/polo.png`](sander/polo.png) — retrato de estúdio oficial (1254×1254). O arquivo enviado como `sander-estudio.png` é **idêntico** a este (mesmo SHA `d78b3468`); não foi duplicado.
- [`sander/sander-neblina.png`](sander/sander-neblina.png) — segundo retrato oficial, na névoa: camiseta preta com estampa de uma silhueta no caminho, medalhão, bermuda cargo bege, tênis pretos Nike. Mesmo rosto e corpo da polo.
- Já existentes, não oficiais deste lote: `sander/montanha.png`, `sander/underarmour.png` (outras roupas de referência).

Aparência fixa (polo): homem robusto, pele morena, cabelo crespo escuro curto e denso, olhos grandes e expressivos, sorriso, cavanhaque e bigode, polo branca com gola e punhos azul-marinho e logo de veleiro, bermuda cargo bege, chinelos pretos Rider, relógio/pulseira.

O `sander.glb` atual foi gerado a partir da polo. Para chegar à folha oficial e ao visual da neblina ainda falta: revisar proporções/rosto do rig 3D contra a folha e o retrato; acrescentar a variante de roupa «Neblina» (camiseta preta, dog tag, tênis); e, no Godot, trocar ou refazer os sprites 2D pintados pela folha oficial (ou por um modelo 3D fiel a ela).

## Paisagens oficiais

Em [`paisagens/`](paisagens/). Referência de cenário (Monte Roraima, Gran Sabana, Quebrada de Jaspe). Várias imagens são capturas de celular/app e trazem barra de status ou interface — usar só a fotografia, nunca a moldura.

| Arquivo | Motivo |
|---|---|
| `paisagem-1.jpg` | Cume e parede do tepui, rocha em lajes, vale verde e nuvens (horizontal) |
| `paisagem-2.jpg` | Parede do tepui e mar de nuvens no abismo |
| `paisagem-3.jpg` | Trilha na Gran Sabana, capim dourado, tepui ao fundo |
| `paisagem-4.jpg` | Formação rochosa empilhada no cume, céu limpo |
| `paisagem-5.jpg` | Quebrada de Jaspe: cascata em degraus sobre leito vermelho-alaranjado |
| `paisagem-6.jpg` | Travessia do rio raso na savana, Monte Roraima ao fundo no fim da tarde |
| `paisagem-7.jpg` | Platô úmido do cume, poças rosadas, vegetação baixa e pequeno fio d'água |

O terreno PBR, a água e o céu HDRI do jogo já apontam nessa direção (arenito dos tepuis, savana, jaspe, névoa). Ainda dá para chegar mais perto destas fotos no perfil das paredes, na trilha vermelha no capim, no leito de jaspe e na vegetação de cume.
