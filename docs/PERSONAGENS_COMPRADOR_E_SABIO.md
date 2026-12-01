# Novos personagens: o comprador estrangeiro e Bei, o menino sábio da montanha — proposta de design

> **Status:** proposta, **só documento** (nada no código, nenhum APK). O sábio se chama **Bei** (nome dado pelo Sander). O nome do comprador continua provisório.
> Ideia do Sander: *«O gringo que quer comprar as terras indígenas; o menino nativo que conhece cada canto de Canaima e do
> Monte Roraima, vive na parte alta do Monte Roraima, aparece de um jeito que ninguém sabe como, dá vários pitacos e
> sabe coisas que não diz, segredos da montanha.»*
> Ligações: [`CAPITULO_1.md`](CAPITULO_1.md), [`CAPITULO_2.md`](CAPITULO_2.md),
> [`ACEITACAO_E_MORADA.md`](ACEITACAO_E_MORADA.md), [`ARCO_MENINOS_DESAPARECIDOS.md`](ARCO_MENINOS_DESAPARECIDOS.md),
> [`LINHA_DO_TEMPO.md`](LINHA_DO_TEMPO.md).

---

## 1. O comprador: **Mr. Grant Whitaker** *(nome provisório)*

### Quem é
Investidor estrangeiro (~50), sorriso de comercial, **celular sempre na mão**. Fala espanhol com sotaque e chama todo
mundo de «amigo». Apresenta-se como dono da **«Tepui Horizons»**, um «eco-resort de luxo com respeito à natureza».
Na verdade, quer **comprar ou arrendar terras da comunidade** perto de Paraitepuy e de Kamarata porque o mapa de
garimpo do **Caimán** indica diamantes no subsolo.

### Visual (confirmado pelo Sander)
A aparência de chapéu panamá e linho foi **substituída** pela imagem que ele confirmou: «o careca de bigode de polo
amarela é o gringo».

- **Estilo:** boneco de vinil / massinha (Funko), distinto do elenco Pixar. Cabeça grande, corpo baixo e gordinho,
  olhos pretos brilhantes ovais, orelhas grandes e redondas, pele clara.
- **Cabelo e rosto:** careca, com ferradura de cabelo castanho nas laterais e na nuca (a coroa careca aparece também
  de costas); sobrancelhas, bigode e cavanhaque castanhos.
- **Roupa:** polo amarela de manga curta, bermuda azul-petróleo, tênis brancos.
- **Detalhes:** celular cinza-escuro na mão direita; tatuagem escura na canela direita (o desenho da tatuagem não é
  legível com clareza).
- **Referências:** original enviado por ele em [`ref/gringo/fonte.jpg`](ref/gringo/fonte.jpg) (ignorar o fundo da loja
  e a marca d'água «Conteúdo gerado por IA»); turnaround de estúdio em [`ref/gringo/turnaround.jpg`](ref/gringo/turnaround.jpg).
  Folha de sprites 4×3 (ainda só no computador, fora do Godot): `/workspace/sprites/gringo/gringo-sheet.png`.
- O nome **Grant Whitaker** continua provisório.

### Como ele é antagonista (sem violência)
- **Dinheiro e papéis:** oferece dólares, motor de popa novo, celulares, «escola nova», em troca de assinaturas num
  contrato cheio de letra miúda (cessão de uso por 99 anos, direitos de subsolo).
- **Divide a comunidade:** convence alguns jovens com promessas de emprego; a tensão é real e as pessoas têm razões
  diferentes — ninguém é «ingênuo». A comunidade decide; o Sander pode **ajudar a entender**, não decidir por ela.
- **Ligação com o Caimán e as caixas:** Whitaker é o **comprador final** dos diamantes das caixas (ver arco M §4.1).
  O caderno de remessas tem a sigla «T.H.». No Arco M, o jogador descobre que ele financia a avioneta do Caimán.
- **Ligação com a FLS:** paga «vacuna» à guerrilha para que deixem as máquinas passarem; quando a FLS exige mais, os
  dois brigam — mais uma brecha para o Sander.

### Momentos
| Onde | O que acontece |
|---|---|
| **Cap. I — Paraitepuy** | Chega de caminhonete com presentes na mesma tarde que o Sander. Compara: «Ele também é de fora, amigo. Eu, pelo menos, pago.» A desconfiança da comunidade em relação ao Sander **aumenta** por tabela. |
| **Cap. I — reunião comunitária** | Assembleia com a comunidade. Decisão **`c1_reuniao`**: o Sander fica calado (respeito), **traduz/lê o contrato em voz alta** quando pedem (engenheiro: lê letra miúda), ou interrompe dando opinião sem ser chamado (confiança −). |
| **Cap. II — acampamento base** | Whitaker aparece com um drone «turístico» fotografando o Roraima; o drone filma o pouso do helicóptero do Caimán. Krim percebe que é o mesmo logotipo do caminhão. |
| **Arco M (M6–M9)** | Prova final: o caderno de remessas + o contrato ligam Whitaker às caixas. Resolução **não violenta**: a comunidade rejeita o contrato em assembleia; as provas vão para a Dra. Montiel e as autoridades; Whitaker perde o investimento e vai embora (ou é detido, conforme `arco_m.integridade` e `comprador.provas`). |

### Falas (ES / PT)
```gdscript
const DIALOGUE_COMPRADOR := [
	{"id": "w_saludo", "es": "¡Amigo! Turismo sostenible, empleo, futuro. Solo una firmita aquí.", "pt": "Amigo! Turismo sustentável, emprego, futuro. Só uma assinaturinha aqui."},
	{"id": "w_sander", "es": "Usted también es de afuera, ¿no? La diferencia es que yo pago.", "pt": "Você também é de fora, não é? A diferença é que eu pago."},
	{"id": "w_contrato", "es": "Noventa y nueve años es solo un número, amigo.", "pt": "Noventa e nove anos é só um número, amigo."},
	{"id": "w_presion", "es": "Si ustedes no venden, otros vendrán sin preguntar.", "pt": "Se vocês não venderem, outros virão sem perguntar."},
	{"id": "w_derrota", "es": "Esto no se queda así… Esta montaña tenía precio.", "pt": "Isso não vai ficar assim… Esta montanha tinha preço."},
	{"id": "elena_resp", "es": "La tierra no se firma. La tierra nos tiene a nosotros.", "pt": "A terra não se assina. A terra é que tem a gente."},
]
```
*(A fala da Doña Elena é provisória e deve ser revisada com consultoria pemón.)*

### Chaves de save
| Chave | Tipo | Significado |
|---|---|---|
| `comprador.conhecido` | bool | Whitaker já apareceu. |
| `comprador.reuniao` | String | `calado` / `leu_contrato` / `interrompeu`. |
| `comprador.contrato_lido` | bool | O Sander leu a letra miúda para quem pediu. |
| `comprador.provas` | Array[String] | `logo_drone`, `sigla_TH`, `contrato`, `pagamento_fls`. |
| `comprador.comunidade_decidiu` | String | `rejeitou` / `dividida` / `pendente`. |
| `comprador.destino` | String | `foi_embora` / `detido` / `livre` (final). |

---

## 2. O sábio da montanha — **Bei**, «o Menino Sábio» / «el Niño Sabio»

> **Nome confirmado pelo Sander:** o menino sábio se chama **Bei**. As chaves técnicas continuam `sabio.*`
> e o sprite continua `sabio-sheet.png` (só o nome exibido muda).

> **Correção:** o Sander confirmou que o sábio é **o menino das capivaras**, não um homem velho.
> A proposta visual de poncho, bastão e «Homem da Neblina» como ancião **foi retirada**.

### Quem é
Um **menino nativo** de idade ambígua — parece criança, mas conhece **cada canto de Canaima e do Roraima** e «vive
lá em cima», no alto do monte. Aparece de um jeito que ninguém sabe como, dá vários pitacos e guarda segredos da
montanha. Fala pouco, com humor seco e frases curtas — os **«pitacos»**. Não usa traje de «xamã».

**Visual (confirmado):** estilo boneco de vinil / massinha, igual ao da foto que ele mandou. Cabeça grande, cabelo
preto curto com franja, olhos pretos brilhantes, sorriso calmo, pele morena clara, corpo baixo de brinquedo. Regata
vermelho-coral, bermuda cinza-clara, tênis cinza-escuros. Referências: [`ref/sabio/fonte.jpg`](ref/sabio/fonte.jpg)
(ignorar o parque e a marca d'água) e [`ref/sabio/turnaround.jpg`](ref/sabio/turnaround.jpg). Sprites (fora do Godot):
`/workspace/sprites/sabio/sabio-sheet.png`. O menino é mais baixo que os adultos no jogo (~1,28 m de escala, como o Krim).

**Companheiras:** duas capivaras bege de vinil, da mesma foto. Podem aparecer quando ele aparece, ou à beira d'água.
Sprites: `/workspace/sprites/capibara/` e [`ref/capibara/turnaround.jpg`](ref/capibara/turnaround.jpg).

**Ambíguo de propósito:** ninguém sabe como ele chega nem como some (sempre na neblina, numa curva, atrás de uma
pedra). Pode ser só um menino que conhece atalhos, pode ser algo mais. **O jogo nunca confirma a idade nem a
natureza dele.** Não é um mawari nem Kanaima; não usamos elementos sagrados reais para explicá-lo. Liberdade de
ficção: no Roraima real ninguém mora no cume — revisar com consultoria pemón.

**Segredos que ele não conta:** conheceu o Ernesto («seu pai subia com pressa; você sobe com medo»), sabe onde fica
a página que falta do diário e sabe do caminho que contorna o Kukenán. Ele **nunca** entrega a resposta: aponta.

### Mecânica: sistema de pitacos (dicas)
- Aparece em pontos de neblina quando o jogador está **travado** (tempo parado num enigma, muitas quedas, objetivo
  sem progresso) ou em momentos de história.
- Cada pitaco é **uma frase acionável**, ex.: «A luz não gosta de pressa» → no Valle de los Cristales, a dica é
  esperar o sol subir. O jogador pode ignorar.
- Três níveis por enigma: 1) frase poética; 2) frase mais clara; 3) aponta com o dedo para o lugar. Usar pitacos
  **não penaliza** (acessibilidade), mas o jogo conta (`sabio.pitacos_usados`) para uma conquista «Sem pitacos».
- A **confiança** (`aceitacao.confianca`) muda o tom: com confiança alta, ele conta um pedaço de segredo extra.
- Ao tentar segui-lo, ele some na neblina; o Kai late para o vazio e depois abana o rabo.

### Momentos
| Onde | O que acontece |
|---|---|
| **Cap. I — tormenta no Tek** | Primeira aparição: na margem, no meio da chuva, aponta o terreno mais alto. Só o Krim o vê com clareza. Pitaco: «O rio fala antes de crescer.» (reforça o momento do Krim ouvindo o rio). |
| **Cap. I — Paraitepuy** | Ninguém da comunidade se surpreende quando o Krim fala dele: «Ah… o Bei apareceu para vocês?» — e mudam de assunto. Depois, numa curva da trilha, ele mesmo diz: «Me chamam de Bei.» Confiança +5 discreta. |
| **Cap. II — cume** | Aparece na noite gelada perto do abrigo (pitaco do calor), nos jardins de pedra (navegação na neblina) e no Valle de los Cristales (enigma). No tabu do Kukenán, ele está sentado olhando a montanha: «Tem lugar que a gente só olha.» |
| **Arco M (M7–M9)** | Quando os meninos estão no cume, ele **deixa o Krim e a Lucha verem um caminho seguro** e depois guia o Sander com um único pitaco até o Punto Triple. No final, olha para o Sander e diz o nome do Ernesto — e some. |
| **Epílogo** | No mar de nuvens, ao longe, um menino com duas capivaras. Ninguém comenta. |

### Falas (ES / PT)
```gdscript
const DIALOGUE_SABIO := [  # falas do Bei
	{"id": "s_nome", "es": "Me dicen Bei. Lo demás, la montaña lo sabe.", "pt": "Me chamam de Bei. O resto, a montanha sabe."},
	{"id": "s_rio", "es": "El río habla antes de crecer.", "pt": "O rio fala antes de crescer."},
	{"id": "s_luz", "es": "La luz no tiene apuro. Tú sí.", "pt": "A luz não tem pressa. Você tem."},
	{"id": "s_niebla", "es": "En la neblina, quien camina menos llega antes.", "pt": "Na neblina, quem anda menos chega antes."},
	{"id": "s_kukenan", "es": "Hay lugares que uno solo mira.", "pt": "Tem lugar que a gente só olha."},
	{"id": "s_ernesto", "es": "Tu papá subía con prisa. Tú subes con miedo. Los dos cargan lo mismo.", "pt": "Seu pai subia com pressa. Você sobe com medo. Os dois carregam a mesma coisa."},
	{"id": "s_secreto", "es": "Eso no te lo digo yo. Te lo dice la montaña, si escuchas.", "pt": "Isso não sou eu que digo. A montanha diz, se você escutar."},
	{"id": "s_ninos", "es": "Los pequeños dejan huellas grandes. Míralas.", "pt": "Os pequenos deixam pegadas grandes. Olhe para elas."},
]
```

### Chaves de save
| Chave | Tipo | Significado |
|---|---|---|
| `sabio.encontros` | Array[String] | IDs dos encontros vistos (`tek`, `paraitepuy`, `noite_cume`, `cristais`, `kukenan`, `punto_triple`…). |
| `sabio.pitacos_usados` | int | Total de dicas pedidas/recebidas. |
| `sabio.nivel_dica` | Dictionary | Nível de dica atual por enigma (`{"cristais": 2}`). |
| `sabio.segredos` | Array[String] | Segredos revelados (`ernesto`, `pagina_faltando`, `caminho_kukenan`). |
| `sabio.nome_revelado` | bool | `true` quando o Bei diz o próprio nome (fala `s_nome`, Cap. I em Paraitepuy, depois do Krim falar dele). Antes disso a interface mostra «¿?». |

---

## 3. Imagens de referência recebidas
O Sander mandou 4 imagens. **As quatro já foram atribuídas:**

| Imagem | Status |
|---|---|
| Homem careca de bigode, polo amarela, bermuda azul, tênis brancos | **O gringo** (Whitaker, nome provisório). §1 e [`ref/gringo/fonte.jpg`](ref/gringo/fonte.jpg). |
| Menino de regata vermelha com capivaras | **Bei, o menino sábio.** §2 e [`ref/sabio/fonte.jpg`](ref/sabio/fonte.jpg). |
| Mulher de cabelo cacheado, chapéu de vaqueira e camisa xadrez | **Doña Bárbara.** Ver [`PERSONAGENS_BARBARA_E_VIGIAS.md`](PERSONAGENS_BARBARA_E_VIGIAS.md). |
| Três pássaros (calopsitas e uma paloma) | **Vigías que vigiam e alertam.** Mesmo doc das vigías. |
