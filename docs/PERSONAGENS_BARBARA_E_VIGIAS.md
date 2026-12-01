# Doña Bárbara, as calopsitas vigías e as capivaras — proposta de design

> **Status:** proposta, **só documento** (nada no código, nenhum APK).
> Visual das três partes **confirmado** pelo Sander com as imagens que ele mandou.
> O **perfil** da Doña Bárbara foi dado por ele (como a do livro e da novela: imponente, recia, com fama de
> bruxaria). A **trama** dela continua **provisória** até ele completar a ideia.

Ligações: [`PERSONAGENS_COMPRADOR_E_SABIO.md`](PERSONAGENS_COMPRADOR_E_SABIO.md),
[`CAPITULO_1.md`](CAPITULO_1.md), [`ACEITACAO_E_MORADA.md`](ACEITACAO_E_MORADA.md),
[`CHARACTERS.md`](../CHARACTERS.md).

---

## 1. Doña Bárbara *(nome e perfil dados pelo Sander; trama provisória)*

### Visual (confirmado)
Estilo boneco de vinil / massinha, como na foto. Cabelo castanho comprido e cacheado, olhos pretos com cílios,
sorriso calmo, pele morena clara, cabeça grande e corpo baixo de brinquedo. Chapéu de vaqueira bege com remendo
redondo de couro na copa, camisa xadrez vermelha-branca-azul com botões dourados, cinto marrom com fivela dourada,
jeans preta. As botas de couro marrons **completam** o recorte da foto original (que cortava na cintura), no mesmo
estilo. Referências: [`ref/dona_barbara/fonte.jpg`](ref/dona_barbara/fonte.jpg) (ignorar o fundo, «Generateco» e a
marca d'água «Conteúdo gerado por IA») e [`ref/dona_barbara/turnaround.jpg`](ref/dona_barbara/turnaround.jpg).
Sprites (fora do Godot): `/workspace/sprites/dona_barbara/dona_barbara-sheet.png`.

### Perfil (confirmado pelo Sander)
O Sander: *«a mulher é a Doña Bárbara, como a famosa Doña Bárbara do livro e da novela, imponente, recia, e a ligação
dela com a macumba…»* (a mensagem foi cortada em «fará que…»).

- **Inspiração:** a «devoradora de homens» do romance *Doña Bárbara* (Rómulo Gallegos, 1929) e das novelas. Aqui ela
  é uma **personagem nova do jogo**, que vive na Gran Sabana (não nos llanos do Apure) e não repete a trama do livro.
- **Quem é:** dona da maior fazenda entre Santa Elena e o rio Kukenán, com gado, peões e caminhonetes. **Imponente e
  recia**: fala pouco e alto, olha nos olhos, monta a cavalo melhor que qualquer peão. Respeitada e temida.
- **A fama de bruxaria:** corre na região que ela tem um pacto com **«el Socio»** (o «sócio» sobrenatural da lenda da
  Doña Bárbara) e que faz trabalhos de bruxaria para conseguir o que quer. No jogo isso é **folclore llanero
  venezuelano**: velas, um altar fechado na casa da fazenda, um galo preto que canta fora de hora, peões que fazem o
  sinal da cruz quando ela passa. **O jogo nunca confirma** se é verdade ou só uma lenda que ela própria alimenta para
  ser temida.
- **Cuidado de tom (família):** não chamamos a prática dela de «macumba» nem a ligamos a religiões afro-brasileiras ou
  a qualquer religião real; sem rituais reais nem sacrifícios em cena. É mistério e reputação, não terror.

### Papel na trama (provisório, até o Sander completar «fará que…»)
- **Rival do Whitaker:** ninguém compra terra perto da dela sem ela deixar. Ela não quer o eco-resort, mas também não
  defende a comunidade por bondade: defende o próprio poder.
- **Aliada ou antagonista: em aberto.** Ganchos possíveis:
  1. **Aliada dura:** expulsa o Whitaker da fazenda, empresta um cavalo ou uma caminhonete ao Sander e, com a fama de
     bruxa, faz os capangas do Caimán desistirem de uma estrada («ninguém passa na terra da Doña Bárbara de noite»).
  2. **Antagonista:** quer as terras para ela; negocia com o Caimán ou com o Whitaker por trás e usa o medo da
     bruxaria para afastar a comunidade.
  3. **Duas caras:** começa como ameaça e vira aliada quando os meninos somem (ela também perdeu alguém para o garimpo).
- Pode saber da FLS e das caixas de diamantes antes do Sander (os peões dela veem tudo nas estradas).
- Chaves de save reservadas: `barbara.relacao` (`rival` / `neutra` / `aliada`), `barbara.socio_visto` (bool: o jogador
  viu um sinal «sobrenatural» que pode ter explicação comum).

**Perguntar ao Sander:** o que a bruxaria dela «fará» na história (a mensagem foi cortada) e se ela é aliada ou vilã.

---

## 2. As calopsitas vigías (e a paloma)

O Sander: *«as calopsitas que vigiam»*.

### Visual (confirmado)
Três pássaros de vinil da mesma foto ([`ref/calopsitas/fonte.jpg`](ref/calopsitas/fonte.jpg); ignorar «Remini» e o
fundo). Sprites no formato de criatura 384×256 (idle / hop / fly), fora do Godot:

| Ave | Descrição | Turnaround | Sprites |
|---|---|---|---|
| **Calopsita branca** (principal) | Corpo e topete brancos, bochechas cor-de-rosa, bico laranja, pés pêssego, cauda longa. | [`ref/calopsitas/branca_turnaround.jpg`](ref/calopsitas/branca_turnaround.jpg) | `/workspace/sprites/calopsita/` |
| **Calopsita cinza** | Corpo cinza, topete amarelo. O turnaround ganhou umas barras brancas nas asas (um pouco como a terceira ave). | [`ref/calopsitas/cinza_turnaround.jpg`](ref/calopsitas/cinza_turnaround.jpg) | `/workspace/sprites/calopsita_cinza/` |
| **Paloma** (terceira vigía) | Cinza, **sem topete**, manchas brancas nas asas, cauda longa. Parece mais pomba do que calopsita; entra mesmo assim como vigía. | [`ref/calopsitas/paloma_turnaround.jpg`](ref/calopsitas/paloma_turnaround.jpg) | `/workspace/sprites/paloma/` |

Escala: desenhadas com ~170 px para se ler no quadro; uma calopsita real tem ~30 cm. **No motor, escalar para uns 0,30 m de comprimento.**

### Papel provisório
São **vigías**: pousam em mirantes (telhado da churuata, lajes do tepui, árvores) e **alertam** com o canto quando
se aproxima um perigo (FLS, Caimán, o drone do Whitaker) ou quando há um segredo por perto. O jogador ouve / vê o
alerte e pode investigar. Ainda não está dito se elas “pertencem” ao Bei, à Doña Bárbara, à comunidade, ou
se são livres.

---

## 3. As capivaras do Bei

Duas capivaras bege de vinil, da mesma foto do Bei, o menino sábio. Companheiras dele: podem aparecer quando ele aparece,
ou à beira d'água (como na foto). Uma folha de sprite cobre as duas (são iguais). Turnaround:
[`ref/capibara/turnaround.jpg`](ref/capibara/turnaround.jpg). Sprites: `/workspace/sprites/capibara/`.
O turnaround ficou um pouco mais detalhado do que os dois bichinhos da foto original, mas a cor e a forma seguem
o mesmo boneco.
