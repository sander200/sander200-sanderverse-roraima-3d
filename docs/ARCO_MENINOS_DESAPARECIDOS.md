# Arco «Os Meninos Desaparecidos» — proposta de design

> **Status:** proposta para aprovação do Sander. **Só documento**: nada disso está implementado no código
> (Three.js em `game/` nem Godot em `godot/`). Nenhum APK foi gerado.
>
> **Definido pelo Sander:** **Lucha** é a **sobrinha** do Sander (a menina do cocar) e **Krim** é o **filho**
> do Sander.
>
> **Padrões atuais (ainda não confirmados pelo Sander, podem mudar):** a guerrilha usa o nome fictício
> **FLS**; a **Luna vira investigadora** e **não** é sequestrada neste arco.
>
> Arco paralelo ligado a este: **«A Sombra da Guerrilha»** → [`docs/ARCO_GUERRILHA.md`](ARCO_GUERRILHA.md).
>
> Antes deste arco: [`CAPITULO_1.md`](CAPITULO_1.md), [`CAPITULO_2.md`](CAPITULO_2.md) · Visão geral: [`LINHA_DO_TEMPO.md`](LINHA_DO_TEMPO.md).
>
> Ideia original (palavras do Sander): *«Os dois meninos vão sumir e ali é onde começa o mistério, assim como a
> busca além da beleza do Parque Nacional Canaima, onde estão o Salto Ángel, os tepuis, o Monte Roraima.
> O Caimán foi quem raptou, só que tem que encontrar pistas para chegar até onde eles estão.»*

---

## 1. Premissa

No fim do Capítulo III, enquanto Sander desperta o altar do Wazacá, **Krim** (o **filho** dele) e **Lucha**
(a **sobrinha**) — que tinham ficado em segurança na Laguna de Canaima com a família da Nayara — **desaparecem**. Na areia da praia
ficam pegadas, uma sandália preta e um colar de conchas brancas arrebentado.

Foi **Dámaso «El Caimán» Rojas**. Ele não quer machucar ninguém: quer **o diário do Ernesto** e as
coordenadas que o altar revelou. Os meninos são a moeda de troca. Mas o Caimán é desconfiado: em vez de
marcar um encontro, ele **move os meninos de um acampamento para outro**, sempre um passo à frente.
Os meninos, espertos, **deixam pistas** pelo caminho. Sander precisa lê-las — com a ajuda da Nayara, do
Abuelo Ramón, da Luna, do Kai e da Dra. Montiel — para atravessar o Parque Nacional Canaima, da Laguna até o
cume do Monte Roraima, onde fica o último esconderijo.

A busca é também uma viagem pela beleza do parque: cada pista leva a um lugar real, e cada lugar ensina algo
(água, rocha, vida, cultura) — sempre com a regra «leve só fotos, deixe só pegadas».

### 1.1 O que está em jogo para o Sander

- **Krim é o filho dele.** Sander passou anos longe (Brasil, trabalho, a distância do próprio pai). Agora vive
  o medo que o Ernesto talvez sentiu: o de não chegar a tempo. O arco espelha a relação Ernesto → Sander em
  Sander → Krim: o diário do avô vira a ponte entre as três gerações.
- **Lucha é a sobrinha.** Ela é corajosa e protege o primo; a culpa de Sander dobra («eu trouxe os dois»).
- Momentos emocionais: o rádio com a voz do filho pedindo ajuda (curto, sem desespero gráfico); o Krim
  deixando a pista com a mesma letra que o pai lhe ensinou; o abraço final no amanhecer.
- Mecânica de «coragem»: ao encontrar uma pista do filho, o Sander recupera energia (feedback visual do vínculo).

## 2. Como encaixa na história atual (sem quebrar o cânone)

| Elemento existente | Como o arco usa |
|---|---|
| **Cap. III (12 objetivos)** | Fica **igual**. O arco começa **depois** do objetivo 12 (`despertar`). Opcional: uma cena curta dos meninos brincando na praia no objetivo 1 (`hablar_nayara`) para o jogador conhecê-los antes. |
| **Final em suspense** (`mineros` / `criatura` / `voz`) | Os três continuam válidos. A abertura do arco muda conforme `flags.final`: **mineros** → o helicóptero levou os meninos; **criatura** → no caos da aparição do guardião os mineiros aproveitam; **voz** → a voz no rádio («Não confie em—») era um aviso sobre o rapto. «Continuará en el próximo capítulo…» permanece. |
| **As 5 decisões** | Viram consequências (ver §8). Ex.: quem confiou na Nayara recebe o rádio e escuta o primeiro pedido de resgate. |
| **Cristal / altar** | Se o cristal foi **tomado**, o Caimán sabe que Sander tem algo valioso e exige o cristal + o diário. Se foi **respeitado**, ele exige só o diário, e os mawari ajudam mais (luzes azuis na neblina). |
| **Mapa e diário do Ernesto** | O diário tem páginas que só fazem sentido junto com as pistas dos meninos (ex.: um croqui do Salto Sapo, um desenho do Foso). A «página-chave» do GDD é o que o Caimán exige. |
| **Mineração ilegal / mercúrio** | Os acampamentos do Caimán ficam perto das balsas; seguir água turva/cinza é uma forma de rastrear. A Dra. Montiel mede o mercúrio por rádio. |
| **GDD: «Emboscada: El Caimán captura a Luna»** | **Conflito a decidir com o Sander.** Proposta A (recomendada): o rapto passa a ser dos dois meninos e a Luna vira a **investigadora** (fotos, desenhos, mapas) — menos sombrio e dá papel ativo para ela. Proposta B: a Luna também é levada no Cap. VI, como no GDD. |
| **GDD Caps. IV–VI** (Chimantá, Sima Humboldt, Sima Martel) | Continuam como espinha dorsal de longo prazo. O arco pode ser lido como um **Ato paralelo «Leste»** (Canaima → Gran Sabana → Roraima) antes ou entre esses capítulos; o esconderijo final no Roraima não impede a viagem posterior ao Sarisariñama. |
| **Tabu do Kukenán** | Respeitado: o jogador **não sobe** o Kukenán. Uma pista leva até a base dele e a resposta certa é **contornar**. |

## 3. Personagens no arco

| Personagem | Papel no arco |
|---|---|
| **Sander** | Protagonista. Engenheiro de segurança: nas cenas de resgate usa checklists (corda, ancoragem, rota de fuga), nunca violência. |
| **Lucha** *(sobrinha do Sander)* | Corajosa, protege o primo, faz trilha de sinais. Deixa **conchas do colar** e **penas do cocar** como marcadores. Desenha no chão. |
| **Krim** *(filho do Sander)* | Observador, confia que o pai vai chegar, gosta de números e bichos. Deixa **marcas com a sandália**, risca setas na pedra, decora sons e conta passos. |
| **Nayara** | Pilota a curiara, lê o rio (correnteza, água turva = balsas), conhece as trilhas. Sente-se responsável: os meninos estavam com a família dela. |
| **Abuelo Ramón** | Interpreta sinais na natureza e conta as histórias de Makunaima que explicam os lugares. Pede para o grupo **pedir permissão** antes de entrar em lugares sagrados. |
| **Luna** | Fotógrafa e desenhista: o «modo foto» dela revela detalhes (pegadas, marcas). Compara pistas com o diário do avô Ernesto. |
| **Kai** | Farejador: segue o cheiro de uma peça de roupa dos meninos; late para perigo (cobra, correnteza, beira de abismo). |
| **Dra. Montiel** | Por rádio: identifica plantas/bichos das pistas, mede mercúrio na água, avisa do clima e rastreia o rádio roubado. |
| **El Caimán** | Vilão estilizado, carismático e vaidoso (óculos escuros, corrente de ouro, chapéu panamá). Fala por rádio e deixa **bilhetes debochados**. Nunca machuca os meninos. |

## 4. Motivo do Caimán

- Acredita que o diário leva a uma **«veta madre»** de ouro e diamantes (GDD).
- Foi sócio do Ernesto e se sente **traído**: Ernesto escondeu o caminho e deixou pistas falsas para ele.
- Não sabe ler o diário (está em pemón, croquis e códigos de piloto) — precisa do Sander **ou** de alguém que
  entenda os sinais. Por isso leva os meninos: são a garantia de que Sander vai obedecer.
- Fraqueza: **ganância e pressa**. Ele sempre escolhe o atalho perigoso; o Sander escolhe o caminho seguro e
  respeitoso — e por isso chega antes.

## 4.1 As caixas de diamantes

**O que são:** três **caixas metálicas de munição reaproveitadas**, seladas com cera e com o carimbo de um
peixe-jacaré (marca do Caimán). Dentro, **diamantes brutos contrabandeados** das balsas de garimpo ilegal do
Caroní/Churún, prontos para sair do país pela fronteira com o Brasil e a Guiana (por isso o Punto Triple).

**Por que importam:**
- São o **verdadeiro tesouro do Caimán agora**: a «veta madre» é a obsessão, mas as caixas pagam a operação.
- A guerrilha («A Sombra da Guerrilha») também quer as caixas → rivalidade que cria caos e oportunidades.
- São **provas**: cada caixa tem um caderno de remessas (nomes de balsas, datas, rotas) que liga o Caimán ao mercúrio.

| Caixa | Onde é achada | Como vira pista / moeda | Decisão |
|---|---|---|---|
| **C1** | Afundada na lancha encalhada no Río Churún (M3) | O caderno de remessas mostra a próxima parada (Kavak) | Entregar à Dra. Montiel / guarda-parques **ou** esconder para negociar |
| **C2** | Enterrada sob um buriti no acampamento abandonado da Gran Sabana (M6) | Contém uma conchinha do colar da Lucha (os meninos viram onde foi escondida) | Devolver às autoridades **ou** usar como isca para atrair o Caimán |
| **C3** | No esconderijo final perto do Punto Triple (M9) | É o que o Caimán tenta salvar quando foge | Na troca: oferecer a caixa no lugar do diário **ou** deixá-la para os guarda-parques como prova |

**Regras de tom:** os diamantes nunca dão «pontos» ao jogador; ficar com eles **não** traz vantagem de jogo,
só consequências (o Caimán e a guerrilha passam a caçar o Sander com mais força; Ramón e Nayara desaprovam).

**Flags:** `arco_m.caixas_encontradas` (Array: `c1`,`c2`,`c3`), `arco_m.caixas_destino` (Dictionary
`{"c1": "denunciou|guardou|isca", ...}`), `arco_m.caderno_remessas` (bool), `arco_m.integridade` (int, sobe ao
denunciar/devolver, desce ao guardar; influencia o final e a confiança da Nayara e da Montiel).

## 5. Capítulos e momentos (beats)

Numeração provisória «Arco M» para não colidir com os capítulos do GDD.

### M1 — «A praia vazia» (Laguna de Canaima)
- Volta do Wazacá ao entardecer. Praia vazia, a curiara da família da Nayara solta na água.
- **Pistas 1–2.** Rádio: primeira mensagem do Caimán («Traga o diário. Eu aviso onde.»).
- Nayara organiza a busca; Ramón pede calma: «quem corre na selva se perde duas vezes».

### M2 — «Atrás da cortina d’água» (Salto Sapo, Isla Anatoly)
- Caminho por trás da queda do Salto Sapo (chão escorregadio: equilíbrio e lanterna).
- **Pista 3.** Descobre que os meninos foram levados de lancha **rio acima**.

### M3 — «Rio de chá» (Río Carrao → Río Churún)
- Perseguição **segura** em curiara: não é para alcançar a lancha, é para não perder o rastro (água turva das
  balsas, combustível, bilhete). Rápidos com a correnteza já existente.
- **Pistas 4–5.** Decisão: desativar em silêncio uma draga da balsa (mais tempo, ajuda o rio) ou seguir direto.

### M4 — «O véu do Kerepakupai Vená» (Salto Ángel / mirador Laime)
- Os meninos estiveram aqui ontem. Com o arco-íris das Pedras de Mawari (já resolvido no Cap. III), a luz
  mostra uma seta riscada na pedra.
- **Pista 6.** O destino seguinte é o leste: o Caimán voou com eles de avioneta para **Kavak**.

### M5 — «O cânion que canta» (Kavak, vertente sul do Auyantepui)
- Nado no cânion estreito até a cachoeira dentro da fenda (água fria, correnteza leve, eco).
- **Pista 7** gravada no eco (o Krim contou passos e cantou um número).
- Encontro com uma família pemón que viu a avioneta: pedir licença, ouvir, agradecer.

### M6 — «Ouro falso» (Gran Sabana: Kamá, Yuruaní, Quebrada de Jaspe)
- Trecho aberto de savana, buritis e capim dourado. Acampamento abandonado do Caimán.
- **Pistas 8–9.** A Quebrada de Jaspe (leito vermelho) esconde a pista «sol–água–montanha» do petróglifo.
- Montiel confirma: o grupo vai para o **Roraima**.

### M7 — «A montanha que não se sobe» (base do Kukenán → Paraitepuy)
- Uma pista falsa do Caimán aponta para subir o Kukenán. Ramón/Nayara explicam o tabu.
  **Resposta certa: não subir**; contornar pela trilha do Roraima. (Se insistir: neblina e a voz do tepui devolvem.)
- **Pista 10.** Permissão na comunidade de Paraitepuy para subir o Roraima.

### M8 — «O jardim de pedra» (cume do Roraima)
- La Rampa do Roraima com chuva; cume com rochas esculpidas, poças «jacuzzi», sapinhos pretos
  (*Oreophrynella*) e Heliamphora.
- **Pistas 11–12** em **El Foso** (o buraco com cachoeira interna) e no **Valle de los Cristales**.

### M9 — «Três países, um abraço» (Punto Triple — clímax)
- Último acampamento perto do **Punto Triple** (Venezuela–Brasil–Guiana), entre neblina e abismos.
- Clímax sem combate: Sander usa o que aprendeu (cordas, checklist de segurança, leitura do clima). O Caimán
  tenta fugir pelo atalho da beira do penhasco; a neblina e o vento o atrapalham (eco do «Kanaima» do GDD,
  ambíguo, nunca monstro).
- Os meninos ajudam: um distrai, o outro solta a corda certa.

### M10 — «Amanhecer sobre as nuvens» (resolução)
- Os meninos são resgatados **sãos e salvos**. Abraço no mar de nuvens; o logo do Roraima nas nuvens.
- Destino do Caimán conforme as decisões (§8): preso pelos guarda-parques, ou foge ferido no orgulho deixando
  uma pista para o Sarisariñama (gancho para os capítulos IV–VI do GDD).
- Gancho: entre os pertences do Caimán há uma **foto do Ernesto vivo e recente**? (liga ao final «voz»; a decidir).

### Novos personagens no arco
- **Mr. Whitaker** é o **comprador final** dos diamantes das caixas: o caderno de remessas tem a sigla «T.H.» (Tepui
  Horizons) e ele financia a avioneta do Caimán. Em M6–M9, as provas + a assembleia da comunidade derrubam o contrato;
  destino em `comprador.destino` (`foi_embora` / `detido` / `livre`), conforme `arco_m.integridade` e `comprador.provas`.
- **Bei** (o menino sábio) mostra um caminho seguro ao Krim e à Lucha no cume (M8) e dá um único pitaco ao Sander para o
  Punto Triple (M9); no fim diz o nome do Ernesto e some.
- Ver [`PERSONAGENS_COMPRADOR_E_SABIO.md`](PERSONAGENS_COMPRADOR_E_SABIO.md).

## 6. Lista de pistas

| # | Pista | Onde | Mecânica | O que revela |
|---|---|---|---|---|
| 1 | Sandália preta + pegadas pequenas | Praia da Laguna de Canaima | Investigar (Ação) + **foto da Luna** realça as pegadas | Foram levados para o lado do cais, não para a selva |
| 2 | Colar de conchas arrebentado, conchas em linha | Cais da Laguna | Seguir as conchas (minijogo de rastro com o **Kai farejando**) | Embarcaram numa lancha; há cheiro de gasolina |
| 3 | Pena vermelha presa nas pedras | Atrás do Salto Sapo | Travessia escorregadia com lanterna; pegar a pena (foto, não leva) | A Lucha passou por aqui; a lancha foi rio acima |
| 4 | Bilhete do Caimán numa garrafa | Margem do Carrao | Ler o bilhete; Montiel analisa a tinta/papel por rádio | Ele quer o diário **e** (se tomado) o cristal |
| 5 | Água cinza-leitosa + mancha de óleo | Río Churún | Seguir a água turva na curiara; opcional: desativar draga | Trilha até o acampamento de balsas; flag de ajudar o rio |
| 6 | Seta riscada na rocha com o arco-íris | Mirador Laime / Kerepakupai Vená | Alinhar a luz (reuso das Pedras de Mawari) | A seta aponta para leste: Kavak |
| 7 | Contagem cantada pelo Krim no eco | Cânion de Kavak | Puzzle de som: repetir a sequência de ecos | O número de uma página do diário do Ernesto |
| 8 | Desenho no chão (sol, água, montanha) | Acampamento abandonado, Gran Sabana | Comparar com o petróglifo/diário (desenho da Luna) | Ordem do relato de Makunaima que abre a rota |
| 9 | Pena amarela no jaspe vermelho | Quebrada de Jaspe | Atravessar pelas pedras do leito (puzzle de pedras pasaderas do GDD) | O grupo seguiu para a Troncal 10, rumo a Paraitepuy |
| 10 | Pista falsa: mapa do Caimán apontando o Kukenán | Base do Kukenán | Decisão: subir (não permitido) ou contornar | Respeitar o tabu dá «Bendición del tepuy»; caminho certo é o Roraima |
| 11 | Marcas de sandália + concha na beira de El Foso | Cume do Roraima | Descida com corda e checklist de segurança | Os meninos dormiram numa caverna perto do Foso |
| 12 | Cristais organizados em forma de seta | Valle de los Cristales | Foto + não mover os cristais (regra «leve só fotos») | Último esconderijo: perto do Punto Triple |

## 7. Novos objetivos (mesmo formato do `Content.gd`)

```gdscript
const OBJECTIVES_ARCO_M := [
	{"id": "m_praia_vazia", "es": "Busca a Lucha y Krim en la playa de la Laguna de Canaima", "pt": "Procure Lucha e Krim na praia da Lagoa de Canaima"},
	{"id": "m_rastro_conchas", "es": "Sigue el rastro de conchas con Kai hasta el embarcadero", "pt": "Siga o rastro de conchas com o Kai até o cais"},
	{"id": "m_salto_sapo", "es": "Cruza por detrás del Salto Sapo y busca otra pista", "pt": "Passe por trás do Salto Sapo e procure outra pista"},
	{"id": "m_rio_turvo", "es": "Sigue el agua turbia por el Carrao y el Churún", "pt": "Siga a água turva pelo Carrao e pelo Churún"},
	{"id": "m_seta_luz", "es": "Usa la luz del Kerepakupai Vená para leer la flecha en la roca", "pt": "Use a luz do Kerepakupai Vená para ler a seta na rocha"},
	{"id": "m_kavak", "es": "Nada por el cañón de Kavak y escucha el eco", "pt": "Nade pelo cânion de Kavak e escute o eco"},
	{"id": "m_campamento", "es": "Revisa el campamento abandonado en la Gran Sabana", "pt": "Investigue o acampamento abandonado na Gran Sabana"},
	{"id": "m_jaspe", "es": "Cruza la Quebrada de Jaspe siguiendo la pluma amarilla", "pt": "Atravesse a Quebrada de Jaspe seguindo a pena amarela"},
	{"id": "m_kukenan", "es": "Decide el camino frente al Kukenán", "pt": "Decida o caminho diante do Kukenán"},
	{"id": "m_permiso_roraima", "es": "Pide permiso en Paraitepuy para subir al Roraima", "pt": "Peça permissão em Paraitepuy para subir o Roraima"},
	{"id": "m_foso", "es": "Desciende con seguridad junto a El Foso", "pt": "Desça com segurança junto ao El Foso"},
	{"id": "m_cristales", "es": "Lee la flecha de cristales sin moverlos", "pt": "Leia a seta de cristais sem movê-los"},
	{"id": "m_punto_triple", "es": "Llega al Punto Triple y rescata a Lucha y Krim", "pt": "Chegue ao Ponto Triplo e resgate Lucha e Krim"},
	{"id": "m_amanecer", "es": "Mira el amanecer sobre las nubes con todos a salvo", "pt": "Veja o amanhecer sobre as nuvens com todos a salvo"},
]
```

## 8. Decisões do arco e consequências das decisões antigas

| Decisão (id estável) | Opções | Efeito |
|---|---|---|
| Cap. III `nayara` (confia/recela) | — | **confia**: Nayara tem rádio e ouve o 1.º pedido dos meninos (pista extra). **recela**: ela demora a se juntar no M1. |
| Cap. III `montiel_d` (aliada/duda) | — | **aliada**: Montiel rastreia o rádio do Caimán (atalho no M6). **duda**: sem rastreio, mais pistas a pé. |
| Cap. III `permiso_d` | — | **com permissão**: luzes azuis dos mawari guiam na neblina do Roraima. **sem**: neblina mais densa. |
| Cap. III `cristal_d` | — | **tomado**: o Caimán exige o cristal; tempestades no cume. **respetado**: só o diário; o Valle de los Cristales «ajuda» (pista 12 mais clara). |
| Cap. III final (`mineros`/`criatura`/`voz`) | — | Muda a cena de abertura do M1 (§2). |
| `m_draga` | desativar / seguir | Desativar: +tempo de rio limpo, Montiel aliada mais forte, os balseiros pobres **não** são punidos. |
| `m_kukenan` | subir / contornar | Contornar = correto e respeitoso («Bendición del tepuy»). Subir é bloqueado pela neblina (sem castigo cruel). |
| `m_troca` (clímax) | entregar o diário falso / entregar o verdadeiro / oferecer a caixa C3 / chamar os guarda-parques | Define o destino do Caimán e se o diário segue com Sander para o Sarisariñama. |
| `m_caixa_c1` / `m_caixa_c2` | denunciar-devolver / guardar / usar como isca | Ver §4.1: muda `arco_m.integridade`, a pressão da guerrilha e a confiança dos aliados. |

## 9. Novas flags e chaves de save

Tudo dentro do save versionado (`user://sanderverse_progress.save`, migração para `version: 3`).
O estado final também vai para `user://sanderverse_capitulo4.save`.

| Chave | Tipo | Significado |
|---|---|---|
| `arco_m.ativo` | bool | O arco começou (depois do `despertar`). |
| `arco_m.objetivo` | int | Índice em `OBJECTIVES_ARCO_M`. |
| `arco_m.pistas` | Array[String] | IDs das pistas encontradas (`p01_sandalia` … `p12_cristais`). |
| `arco_m.abertura` | String | `mineros` / `criatura` / `voz` (cópia do `flags.final` do Cap. III). |
| `arco_m.draga_desativada` | bool | Decisão `m_draga`. |
| `arco_m.kukenan` | String | `contornou` / `tentou_subir`. |
| `arco_m.bencao_tepui` | bool | Ganhou «Bendición del tepuy». |
| `arco_m.troca` | String | `diario_falso` / `diario_real` / `guardaparques`. |
| `arco_m.caiman_destino` | String | `preso` / `fugiu`. |
| `arco_m.meninos_resgatados` | bool | Resgate concluído. |
| `arco_m.nomes` | Dictionary | `{"menina": "Lucha", "menino": "Krim"}` — definidos pelo Sander. Relação fixa: menina = sobrinha, menino = filho. |
| `arco_m.caixas_encontradas` | Array[String] | `c1`, `c2`, `c3`. |
| `arco_m.caixas_destino` | Dictionary | Destino de cada caixa (`denunciou` / `guardou` / `isca`). |
| `arco_m.caderno_remessas` | bool | Encontrou as provas do contrabando. |
| `arco_m.integridade` | int | Escolhas éticas com as caixas; afeta final e aliados. |
| `arco_m.kai_farejou` | int | Quantas vezes o Kai ajudou (conquista). |

## 10. Tom, cultura e segurança do conteúdo

- **Família:** os meninos nunca são machucados nem ameaçados de forma explícita. Eles têm comida, água e
  coragem; o perigo é o **lugar** (clima, rio, abismo), não violência. Sem armas mostradas apontadas para crianças.
- **Caimán:** vilão estilizado, quase cômico na vaidade; derrota por esperteza e respeito à natureza, não por combate.
- **Pemón:** consultoria cultural antes de produzir (GDD §3.4). Não usar cocar genérico como «roupa pemón»:
  se a Lucha for pemón, revisar a roupa com consultores; se for fantasia de festa, o jogo deve dizer isso.
  Kanaima e mawari tratados com respeito e ambiguidade.
- **Lugares reais:** escala comprimida para o jogo; a galeria explica os dados reais. Mensagem ambiental:
  a mineração ilegal é um problema real, sem estigmatizar trabalhadores pobres.
- **Regra do parque:** «Leve só fotos, deixe só pegadas» — nenhuma pista exige arrancar plantas ou levar cristais.

## 11. Fora do escopo agora

Nada deste arco está implementado. Para virar jogo precisa: modelos 3D da Lucha e do Krim
(referências em `godot/`/turntables do Sander), cenas novas (Salto Sapo, Kavak, Gran Sabana, Roraima), sistema
de pistas, nado em cânion, cordas/checklist e a cena final. Proposta de ordem: M1–M4 reaproveitam o mapa atual
de Canaima (mais barato); M5–M10 exigem regiões novas.
