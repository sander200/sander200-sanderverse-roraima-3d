# Sistema «Aceitação, Morada e Desafios» — proposta de design

> **Status:** proposta, **só documento** (nada no código, nenhum APK).
> Ideia do Sander: *«Ali tem os perigos de ser aceito pela comunidade nativa, de construir sua própria morada e
> conquistar os desafios.»*
> Onde entra: final do **Cap. I** (Paraitepuy), base durante o **Cap. II** (Roraima) e continuação no **Cap. III**
> (Canaima/Kamarata, comunidade da família da Nayara). Ver [`CAPITULO_1.md`](CAPITULO_1.md),
> [`CAPITULO_2.md`](CAPITULO_2.md) e [`LINHA_DO_TEMPO.md`](LINHA_DO_TEMPO.md).

---

## 0. Princípios de representação (obrigatórios)

- O **«perigo» não é a comunidade**: é o risco de o Sander **errar** — chegar como turista apressado, ofender, ser
  irresponsável na natureza — e perder a confiança. A tensão é social e ambiental, nunca «nativos hostis».
- Os pemón são **pessoas contemporâneas** (celular, rádio, escola, turismo, conuco, motor de popa), com opiniões
  diferentes entre si. Ninguém é «guia místico» nem «selvagem nobre».
- Os desafios **não são rituais de iniciação inventados**: são **tarefas reais da vida da comunidade** (pescar, ajudar
  no conuco, guiar, vigiar o rio, construir) em que o Sander mostra respeito e utilidade.
- A comunidade decide sobre o próprio território: pedir permissão é regra, não minigame opcional.
- Nada de cantos, palavras ou cerimônias pemón sem **consultoria e consentimento** (ver `GDD_01.md` §3.4).
  Nomes de NPCs abaixo são **provisórios**.

## 1. Aceitação (confiança da comunidade)

### 1.1 Medidor
`aceitacao.confianca` (int 0–100), mostrado como um **colar de sementes** no HUD (sem número): 5 sementes que
acendem. Começa em **15** (desconfiança: um forasteiro de fora com crianças, procurando a rota de um piloto ligado ao
garimpo — o nome **Feliciano** pesa, porque o Ernesto guiou o Caimán anos atrás).

| Nível | Confiança | O que muda |
|---|---|---|
| Forasteiro | 0–24 | Respostas curtas; não pode usar a canoa nem a trilha comunitária; crianças pemón não brincam com Krim e Lucha |
| Visitante | 25–49 | Pode montar a morada no local indicado; recebe tarefas simples |
| Conhecido | 50–74 | A família da Nayara empresta ferramentas e a curiara; anciãos contam histórias (com permissão) |
| Amigo da comunidade | 75–100 | Permissão para o Roraima com bênção; aliados no Arco M/Arco G (avisam patrulhas, escondem as crianças, guiam) |

### 1.2 Como sobe / desce
| Ação | Efeito |
|---|---|
| Pedir permissão antes de entrar em conuco, casa, trilha ou lugar sagrado | + |
| Cumprir tarefas/desafios (§3) | ++ |
| Ajudar sem pedir nada em troca (eventos espontâneos: carregar água, consertar motor, cuidar de criança machucada como engenheiro de segurança) | + |
| Fotografar pessoas sem pedir | − |
| Tirar cristal, pedra, planta ou pena da natureza | −− (e Nayara comenta) |
| Entrar em lugar sagrado/tabu (Kukenán) ou insistir depois do «não» | −−− |
| Falar como turista («que exótico», regatear o trabalho dos outros) | − |
| Mentir sobre o diário/Caimán quando perguntam diretamente | − (descoberto depois: −−) |

### 1.3 Consequências do desrespeito
Sem violência: a comunidade **retira ajuda**. Ex.: a canoa não é emprestada; o ancião não conta a pista; no Arco M
ninguém avisa que viu a lancha do Caimán (pista perdida → caminho mais longo); a morada precisa ser montada fora da
aldeia, mais exposta à tormenta. Sempre é possível **reparar**: pedir desculpas, devolver o que tirou, fazer um
trabalho comunitário (`aceitacao.reparacoes`).

### 1.4 Personagens da comunidade (provisórios)
- **Abuelo Ramón** (já existe): ouve antes de julgar; é quem propõe as tarefas.
- **Doña Elena**, mãe da Nayara: a mais desconfiada no início («já vi muito Feliciano passar»); vira aliada.
- **Tomás**, primo da Nayara (já citado no Cap. II): carregador, ensina a construir.
- **[CRIANÇA PEMÓN 1] e [CRIANÇA PEMÓN 2]** *(nomes a definir com consultoria)*: crianças pemón da idade do Krim e da Lucha; ensinam sinais de
  trilha da comunidade (galhos quebrados num sentido, pedras empilhadas) — **o Krim e a Lucha aprendem e usam no Arco M**.

## 2. A morada (churuata da família)

### 2.1 Conceito
Na área que a comunidade indicar (só com `aceitacao.confianca` ≥ 25), a família constrói uma **churuata** simples
(casa redonda/oval de esteios de madeira e cobertura de palha) — inspirada nas construções da região, com o desenho
final **revisado com consultoria**. Vira a **base** de Paraitepuy: descanso, save, baú e oficina.

### 2.2 Materiais (coleta responsável)
| Material | Onde | Regra |
|---|---|---|
| Folhas de **moriche** (palha) | Morichal indicado pela comunidade | Só folhas maduras, nunca cortar a palmeira; limite por dia |
| **Madeira** (esteios/vigas) | Madeira caída ou indicada por Tomás | Nunca derrubar árvore viva sem permissão |
| **Bejuco/cipó** (amarração) | Mata de galeria | Cortar só parte, deixar a planta viver |
| **Barro** (piso/fogão) | Margem indicada | Recompor o buraco |
| Pedras | Rio | Só soltas, nunca do jaspe |
Coletar fora das regras → confiança −.

### 2.3 Etapas de construção (mecânica leve)
Cada etapa: juntar materiais + minijogo curto (alinhar esteios com prumo, trançar palha em ritmo, amarrar nós).
Sander como **engenheiro de segurança** faz a checagem final (estabilidade, fogo longe da palha).

| Etapa | Desbloqueia | Krim e Lucha |
|---|---|---|
| 1. **Esteios e chão** | Ponto de descanso (dormir = passar o tempo, recuperar resistência) | Krim conta e marca os buracos |
| 2. **Cobertura de moriche** | **Save** seguro e proteção de chuva | Lucha trança folhas pequenas com [CRIANÇA PEMÓN 1] |
| 3. **Fogão de barro** | Cozinhar (comida = resistência extra, calor no Cap. II) | — |
| 4. **Rede e baú** | **Armazenamento** (inventário extra) e rede para as crianças | Krim pendura o «mural de sinais» |
| 5. **Varanda/mirante** *(opcional)* | Modo foto do Roraima ao amanhecer, mural das pistas no Arco M | Lucha pendura suas penas |
Melhorias: amarrações reforçadas, calha de folhas, cobertura dupla (necessária para o «teste da tormenta»).

### 2.4 Teste do clima
Durante o **Cap. II**, enquanto a família está no Roraima, uma **tormenta** passa por Paraitepuy. Ao voltar:
- Construção bem feita (`morada.qualidade` ≥ 3 e cobertura dupla) → intacta; Doña Elena: «Essa casa aguentou» (confiança +).
- Mal feita → parte da cobertura voa; consertar com ajuda da comunidade (sem perder o save; só tempo/material).

## 3. Os desafios (tarefas da comunidade)

Propostos pelo Abuelo Ramón e pela família da Nayara. Cada um dá confiança e um item útil. Nenhum envolve
ferir pessoas; a pesca é de subsistência, com regras.

| # | Desafio | Mecânica | Recompensa | Liga com |
|---|---|---|---|---|
| D1 | **Pescar para o jantar** | Linha/anzol no rio; pegar só o necessário, devolver os pequenos | Comida, confiança + | Morada (fogão) |
| D2 | **Rastrear a cabra perdida** de Doña Elena | Ler pegadas, galhos quebrados, o Kai fareja | Apito de alerta | Sinais do Arco M |
| D3 | **Remar a curiara** com a Nayara | Remar em ritmo contra a correnteza leve | Uso da curiara | Cap. III e M3 |
| D4 | **Plantas que curam** | Encontrar 3 plantas indicadas pelo Ramón (sem arrancar a raiz); galeria | Kit de primeiros socorros | Cuidar das crianças |
| D5 | **Vigia noturna** do rio | Ficar acordado, ouvir sons (o Krim ajuda com o jogo dos sons), avisar se o rio subir ou se motores passarem | Lanterna melhor | Arco G (patrulhas) |
| D6 | **Subir a pedra do mirante** | Escalada curta com inspeção de cordas | Luvas de escalada (resistência) | La Rampa no Cap. II |
| D7 | **Ajudar no conuco** | Carregar mudas, cavar, regar (tarefa coletiva) | Sementes/comida, confiança ++ | Mostra a vida cotidiana |
| D8 | **Ensinar o que sabe** | Sander dá uma oficina de segurança (nós, resgate básico) para os jovens guias | Confiança ++; respeito mútuo | Sander não é só aluno |

Mínimo para a **permissão do Roraima com bênção**: confiança ≥ 50 e 4 desafios. Com menos, a permissão vem «seca»
(pode subir, mas sem ajuda extra no Cap. II).

## 4. Integração por capítulo

- **Cap. I (Paraitepuy):** chegada → desconfiança → tarefas D1, D2, D7 → morada etapas 1–2 → permissão (`c1_permiso`).
- **Cap. II:** antes da subida, etapas 3–4 e D4/D6; durante a subida, a tormenta testa a morada; ao voltar, D5
  (vigia) acontece na noite do helicóptero, se a ordem do jogador permitir. As crianças ficam na morada/abrigo com Tomás.
- **Cap. III (Canaima/Kamarata):** a reputação viaja pelo rádio («a família da Nayara fala bem de você»):
  confiança ≥ 50 dá começo «Conhecido» na comunidade da família da Nayara; D3 (curiara) vira o tutorial do rio.
- **Arco M / Arco G:** confiança alta = aliados que escondem e avisam; Krim e Lucha usam os sinais de trilha
  aprendidos com [CRIANÇA PEMÓN 1] e [CRIANÇA PEMÓN 2]; a morada de Paraitepuy é a base no retorno à Gran Sabana (M6–M8).

## 5. Objetivos (formato `Content.gd`)

```gdscript
const OBJECTIVES_ACEITACAO := [
	{"id": "a_llegada", "es": "Preséntate con respeto ante la comunidad de Paraitepuy", "pt": "Apresente-se com respeito à comunidade de Paraitepuy"},
	{"id": "a_lugar", "es": "Pide permiso para montar tu morada donde te indiquen", "pt": "Peça permissão para montar sua morada onde indicarem"},
	{"id": "a_materiales", "es": "Recoge hojas de moriche, madera caída y bejuco sin dañar las plantas", "pt": "Junte folhas de moriche, madeira caída e cipó sem ferir as plantas"},
	{"id": "a_horcones", "es": "Levanta los horcones y el piso de la churuata", "pt": "Levante os esteios e o chão da churuata"},
	{"id": "a_techo", "es": "Teje el techo de moriche con Lucha y una niña de la comunidad", "pt": "Trance o telhado de moriche com a Lucha e uma menina da comunidade"},
	{"id": "a_pescar", "es": "Pesca solo lo necesario para la cena", "pt": "Pesque só o necessário para o jantar"},
	{"id": "a_rastro", "es": "Encuentra la cabra perdida de doña Elena siguiendo el rastro", "pt": "Encontre a cabra perdida da dona Elena seguindo o rastro"},
	{"id": "a_conuco", "es": "Ayuda a la comunidad en el conuco", "pt": "Ajude a comunidade no conuco"},
	{"id": "a_plantas", "es": "Encuentra las tres plantas que te enseñó el abuelo Ramón", "pt": "Encontre as três plantas que o avô Ramón ensinou"},
	{"id": "a_curiara", "es": "Rema la curiara con Nayara contra la corriente", "pt": "Reme a curiara com a Nayara contra a correnteza"},
	{"id": "a_vigilia", "es": "Haz la vigilia nocturna del río con Krim", "pt": "Faça a vigia noturna do rio com o Krim"},
	{"id": "a_escalar", "es": "Sube la piedra del mirador revisando las cuerdas", "pt": "Suba a pedra do mirante verificando as cordas"},
	{"id": "a_taller", "es": "Enseña a los jóvenes guías tu taller de seguridad", "pt": "Ensine aos jovens guias sua oficina de segurança"},
	{"id": "a_tormenta", "es": "Vuelve a tu morada después de la tormenta y repárala si hace falta", "pt": "Volte à sua morada depois da tempestade e conserte se precisar"},
]
```

## 6. Chaves de save

| Chave | Tipo | Significado |
|---|---|---|
| `aceitacao.confianca` | int 0–100 | Confiança geral da comunidade de Paraitepuy. |
| `aceitacao.nivel` | String | `forasteiro` / `visitante` / `conhecido` / `amigo`. |
| `aceitacao.desafios` | Array[String] | IDs `d1`…`d8` concluídos. |
| `aceitacao.ofensas` | Array[String] | Ex.: `foto_sem_permissao`, `tirou_cristal`, `kukenan`. |
| `aceitacao.reparacoes` | int | Desculpas/trabalhos feitos para reparar. |
| `aceitacao.bencao_roraima` | bool | Permissão com bênção (≥ 50 e 4 desafios). |
| `aceitacao.kamarata` | int | Confiança herdada na comunidade da família da Nayara (Cap. III). |
| `morada.etapa` | int 0–5 | Etapa construída. |
| `morada.qualidade` | int 0–5 | Qualidade (minijogos + checagem de segurança). |
| `morada.melhorias` | Array[String] | `amarracao`, `calha`, `cobertura_dupla`, `varanda`. |
| `morada.estado` | String | `intacta` / `danificada` / `consertada`. |
| `morada.bau` | Array | Itens guardados. |
| `criancas.sinais_pemon` | bool | Krim e Lucha aprenderam os sinais de trilha com [CRIANÇA PEMÓN 1] e [CRIANÇA PEMÓN 2] (pistas extras no Arco M). |

## 7. Tom

Família, acolhedor e honesto: o jogador sente o peso de ser forasteiro e o orgulho de ser aceito por mérito e
respeito — nunca por «salvar» a comunidade. Revisão com consultores pemón antes de produzir.

## 8. Pressão do comprador e o sábio

- A chegada de **Mr. Whitaker** (comprador estrangeiro) torna a desconfiança inicial mais forte: a comunidade vê dois
  forasteiros chegando no mesmo dia. A confiança é o que diferencia o Sander dele: pedir permissão, ajudar, **ler o
  contrato quando pedirem** e respeitar a decisão da assembleia (`comprador.reuniao`, `comprador.comunidade_decidiu`).
  Pressionar a comunidade a decidir algo, mesmo «para o bem», derruba a confiança.
- Com confiança ≥ 75, a comunidade convida o Sander a apresentar as provas (caderno de remessas, logo do drone) na
  assembleia do Arco M → resolução não violenta contra o comprador.
- **Bei** (o menino sábio): com confiança alta, a comunidade fala dele com mais abertura e ele conta segredos extras
  (`sabio.segredos`). Ver [`PERSONAGENS_COMPRADOR_E_SABIO.md`](PERSONAGENS_COMPRADOR_E_SABIO.md).
