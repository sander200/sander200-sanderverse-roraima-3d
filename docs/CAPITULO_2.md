# Capítulo II — «La morada de los dioses» (Monte Roraima) — proposta de design

> **Status:** proposta, **só documento** (nada implementado no código, nenhum APK).
> **Cânone mantido do GDD:** título «La morada de los dioses» (missão «Valle de los Cristales»), trekking de vários
> dias, hipotermia, neblina, jardins de pedra, **enigma de refração no Valle de los Cristales que abre o
> compartimento secreto do diário**, **tabu do Kukenán** (o jogador não pode subir; respeitar dá «Bendición del
> tepuy»), **helicóptero ilegal** sobre o cume e **fuga pela Rampa** sob chuva torrencial. Sander descobre que
> protege a Luna como o pai fazia.
> **Novo aqui:** papel de Krim e Lucha (ficam no acampamento base e usam a regra de segurança), primeiro contato
> direto com as **caixas de diamantes**, segundo sinal da **FLS** (nome fictício — padrão atual), ponte para o Cap. III.
> Anterior: [`CAPITULO_1.md`](CAPITULO_1.md) · Linha do tempo: [`LINHA_DO_TEMPO.md`](LINHA_DO_TEMPO.md).

---

## 1. Premissa

Com a permissão de Paraitepuy, a família segue a última rota do Ernesto até o **Monte Roraima**. As crianças são
pequenas demais para a Rampa: **Krim e Lucha ficam no acampamento base**, sob a parede, com **Tomás** (primo da
Nayara, carregador; nome provisório) e com o **Kai**. Sander, Luna e Nayara sobem.

No cume, o **colgante de cuarzo rosado** e a luz do Valle de los Cristales abrem o compartimento secreto do diário:
uma página com o desenho do **Kerepakupai Vená**, a palavra **«Wazacá»** e uma frase do Ernesto: *«O que eu escondi
não é ouro.»* Ao mesmo tempo, o **helicóptero do Caimán** pousa perto do acampamento base — onde estão as crianças.
A descida pela Rampa vira uma corrida contra a chuva para chegar até elas.

## 2. Personagens

| Personagem | Papel no capítulo |
|---|---|
| **Sander** | Decide o ritmo, gerencia o frio e o risco do grupo; aprende a confiar na Luna. |
| **Luna** | Quer seguir a rota do diário até o Kukenán (canônico). Lê o mapa do cume melhor que o tio. |
| **Nayara** | Guia profissional; recusa o Kukenán por ser sagrado e tabu. Ensina a ler a neblina. |
| **Krim** | No acampamento base: conta os voos dos pássaros, grava sons «para o pai» e **reconhece o rotor** do helicóptero. |
| **Lucha** | No acampamento base: anima o Krim, deixa conchas no caminho até o abrigo de pedra. |
| **Kai** | Fica com as crianças e late ao ver os homens do helicóptero. |
| **Dra. Clara Montiel** | Primeira aparição por rádio (estilo Firewatch): espécies do cume, frio, alerta sobre o mercúrio. |
| **El Caimán** | Ainda não aparece em pessoa: só a voz no rádio do piloto e os homens do helicóptero. |

## 3. Locais

| # | Local | Uso |
|---|---|---|
| 1 | **Rio Kukenán / acampamento base** sob a parede | Hub das crianças; cena paralela jogável curta |
| 2 | **La Rampa** | Subida com resistência (escalar nos degraus) e cascatas efêmeras |
| 3 | **Cume: jardins de pedra e «jacuzzis»** | Neblina densa (20 m de visibilidade), hipotermia, ranas negras (galeria) |
| 4 | **Valle de los Cristales** | Enigma de refração com o colgante (canônico) |
| 5 | **El Foso** (só avistado) | Plantado para o Arco M (M8) |
| 6 | **Punto Triple** (avistado de longe, marco Venezuela–Brasil–Guiana) | Plantado para o clímax do Arco M (M9) |
| 7 | **Mirante do Kukenán (tabu)** | Momento-chave: respeitar |

## 4. Momentos (beats)

1. **«A pé até a parede»** — Trekking pela sabana até o acampamento base (travessia dos rios Tek e Kukenán já com água
   mais alta depois da tormenta do Cap. I). Lucha deixa uma concha em cada vau «para não esquecer o caminho».
2. **«Quem fica»** — Despedida no acampamento base. O Sander repete a regra; Krim recebe o **apito** e a lanterna.
   Lucha promete cuidar do primo. Momento emocional curto entre pai e filho.
3. **«La Rampa»** — Subida (canônica) com resistência e chuvisco; Nayara corrige o Sander («isso não é trilha de
   turista»). Luna e Sander discutem e depois se ajudam num trecho estreito.
4. **«Noite no cume»** — Hipotermia (medidor de calor: abrigo de pedra, roupa seca, fogareiro). Montiel no rádio.
   Luna mostra o desenho que fez do avô. Primeira conversa de verdade entre os dois.
5. **«Jardins de pedra»** — Navegação na neblina: Nayara ensina a seguir marcas e a esperar a neblina abrir.
   Galeria: ranas *Oreophrynella* (fotografar sem tocar). Avistam **El Foso** e o **marco do Punto Triple**; Luna anota
   os dois no mapa (vão importar no Arco M).
6. **«Valle de los Cristales»** — Enigma de refração com o **colgante de quartzo rosado** (canônico): a luz abre o
   compartimento do diário. Página: Kerepakupai Vená + «Wazacá» + «O que eu escondi não é ouro». Decisão **`c2_pagina`**.
7. **«O Kukenán»** — Luna quer seguir a rota até o Kukenán; Nayara se recusa. O jogador **não pode** subir; se tentar,
   a neblina e a voz do tepui o devolvem (canônico). Respeitar → «Bendición del tepuy».
8. **«Cena paralela: o acampamento base»** (jogável com o Krim, 2–3 min, sem perigo direto) — O helicóptero pousa.
   Homens descarregam e recarregam **caixas metálicas com o carimbo do peixe-jacaré** (o mesmo que o Krim desenhou no
   Cap. I). Krim e Lucha seguem a regra: escondem-se com o Tomás e o Kai no abrigo de pedra; o Krim **deixa um «X»
   e uma seta** para o pai e a Lucha **uma concha**. O piloto fala no rádio: «O pessoal do Sul quer a parte deles das
   caixas» — primeira menção à **FLS** ligada aos diamantes.
9. **«Fuga pela Rampa»** — Helicóptero sobre o cume (canônico), chuva torrencial: descida cronometrada com cascatas
   que surgem, pedras soltas, resistência. Decisão **`c2_descida`**.
10. **«Os sinais»** — Lá embaixo, o acampamento está vazio. O jogador **segue o «X», a seta e as conchas** até o abrigo
    de pedra e encontra Krim, Lucha, Tomás e Kai a salvo. *(Ensaio geral do Arco M: desta vez as crianças estão logo ali.)*
    Abraço. Krim: «Eu fiz a regra, pai.»
11. **Gancho final** — No chão do acampamento, uma **tampa de caixa** com o carimbo e um papel com coordenadas que
    apontam para o oeste. Nayara: «Canaima». Em Paraitepuy, um velho amigo piloto do Ernesto oferece a **avioneta**:
    «Seu pai voava essa rota.» → **Cap. III** começa com o voo a Canaima. No rádio, entre estática, uma voz desconhecida:
    «Feliciano… o diário é meu.» (primeira vez que ouvimos o Caimán).

## 5. Objetivos (formato `Content.gd`)

```gdscript
const OBJECTIVES_CAP2 := [
	{"id": "c2_trekking", "es": "Camina por la sabana hasta el campamento base del Roraima", "pt": "Caminhe pela sabana até o acampamento base do Roraima"},
	{"id": "c2_despedida", "es": "Deja a Krim y Lucha seguros en el campamento base", "pt": "Deixe Krim e Lucha seguros no acampamento base"},
	{"id": "c2_rampa", "es": "Sube por La Rampa con Luna y Nayara", "pt": "Suba pela Rampa com a Luna e a Nayara"},
	{"id": "c2_noche", "es": "Sobrevive a la noche fría en la cima", "pt": "Sobreviva à noite fria no topo"},
	{"id": "c2_jardines", "es": "Cruza los jardines de piedra entre la neblina", "pt": "Atravesse os jardins de pedra na neblina"},
	{"id": "c2_cristales", "es": "Usa el colgante de cuarzo para guiar la luz en el Valle de los Cristales", "pt": "Use o pingente de quartzo para guiar a luz no Vale dos Cristais"},
	{"id": "c2_kukenan", "es": "Escucha a Nayara frente al Kukenán", "pt": "Escute a Nayara diante do Kukenán"},
	{"id": "c2_base", "es": "Krim: escóndete con Lucha y deja señales para papá", "pt": "Krim: esconda-se com a Lucha e deixe sinais para o papai"},
	{"id": "c2_huida", "es": "Baja por La Rampa bajo la tormenta", "pt": "Desça pela Rampa sob a tempestade"},
	{"id": "c2_senales", "es": "Sigue las señales hasta encontrar a los niños", "pt": "Siga os sinais até encontrar as crianças"},
	{"id": "c2_avioneta", "es": "Acepta el vuelo en avioneta hacia Canaima", "pt": "Aceite o voo de avioneta para Canaima"},
]
```

## 6. Decisões e flags

| id | Opções | Efeito |
|---|---|---|
| `c2_pagina` | ler a página secreta sozinho / ler junto com a Luna | Junto: Luna ganha confiança (`cap2.confianca_luna` +), vira a investigadora no Arco M com bônus de pistas. Sozinho: Luna descobre depois e fica magoada (diálogo extra no Cap. III). |
| `c2_descida` | descer já, na chuva (rápido, arriscado) / abrigar-se 10 min sob a rocha e descer com a janela de tempo (seguro) | Rápido: chega antes do helicóptero partir e **vê o rosto do piloto** (`cap2.viu_piloto`, ajuda a identificar o Caimán no Arco M), mas mais quedas/checkpoints. Seguro: «engenheiro de segurança» + 1 ponto; perde a cena do piloto. |

O tabu do Kukenán não é decisão: é regra do mundo (canônico); só registra se o jogador **tentou** (`cap2.tentou_kukenan`).

| Chave | Tipo | Significado |
|---|---|---|
| `cap2.objetivo` | int | Índice em `OBJECTIVES_CAP2`. |
| `cap2.pagina` | String | `"sozinho"` ou `"luna"`. |
| `cap2.descida` | String | `"rapida"` ou `"segura"`. |
| `cap2.confianca_luna` | int | Relação Sander–Luna. |
| `cap2.viu_piloto` | bool | Reconhece o piloto do Caimán depois. |
| `cap2.tentou_kukenan` | bool | Tentou subir o Kukenán (perde «Respeito»). |
| `cap2.bencao_tepuy` | bool | Ganhou «Bendición del tepuy». |
| `cap2.tampa_caixa` | bool | Guardou a tampa com o carimbo (prova das caixas no Arco M). |
| `cap2.fls_mencionada` | bool | Ouviu a primeira menção à FLS ligada às caixas. |

## 7. Mecânicas e tutoriais

- **Escalada com resistência** na Rampa (já existe no protótipo) e descida cronometrada sob chuva.
- **Calor/hipotermia**: medidor simples (abrigo, roupa seca, fogareiro); sem morte, só desmaio → checkpoint.
- **Navegação na neblina**: marcas, bússola, esperar a janela.
- **Enigma de refração** com o colgante.
- **Cena paralela jogável com uma criança** (Krim): esconder, deixar sinais — introduz o ponto de vista dos meninos.
- **Seguir sinais** para reencontrar as crianças (repete o tutorial do Cap. I com mais distância e chuva).

## 8. Notas de continuidade

- O protótipo atual do Cap. III no código (`Content.gd`) também tem «Rampa / cima / cristales / Wazacá / altar». Para
  não repetir o Roraima, tratamos esses objetivos do Cap. III como o **cume do Auyantepui** com um «cristal de luz»
  diferente; o **Valle de los Cristales** de verdade é o do Cap. II (Roraima). Ajustar nomes no código quando houver
  implementação.
- No Cap. III, Krim e Lucha ficam na Laguna de Canaima com a família da Nayara — de onde somem no início do Arco M.
- A Luna **não** é sequestrada (padrão atual): vira investigadora no Arco M.

## 9. Tom e cultura

Família, sem violência mostrada: os homens do helicóptero nunca ameaçam as crianças na tela; o medo vem do som e do
esconderijo. O tabu do Kukenán e as falas sobre os tepuis precisam de revisão com consultoria pemón.

## 10. Aceitação e morada durante o Roraima

Antes da subida: morada etapas 3–4 (fogão e baú) e desafios **D4 plantas** e **D6 pedra do mirante** (preparo para a
Rampa). Respeitar o Kukenán e **não tirar cristais** sobe a confiança; desrespeitar registra ofensa em
`aceitacao.ofensas`. A **tormenta** do cume também passa por Paraitepuy e testa a churuata (`morada.estado`). A vigia
noturna (**D5**) pode acontecer na noite do helicóptero. Ver [`ACEITACAO_E_MORADA.md`](ACEITACAO_E_MORADA.md).

## 11. Novos personagens no Cap. II

- **Bei**, o menino sábio, é o sistema de **pitacos** do cume: noite gelada, jardins de pedra, Valle de los Cristales
  (3 níveis de dica) e o tabu do Kukenán («Tem lugar que a gente só olha.»). Pode revelar que conheceu o Ernesto se
  `aceitacao.confianca` for alta.
- **Mr. Whitaker** aparece no acampamento base com um drone «turístico»; o drone filma o helicóptero do Caimán e
  descarrega as caixas. Krim reconhece o logotipo «Tepui Horizons» (prova `comprador.provas += logo_drone`).
- Objetivo extra: `{"id": "c2_bei", "es": "Sigue el consejo de Bei", "pt": "Siga o conselho do Bei"}` (opcional).
- Ver [`PERSONAGENS_COMPRADOR_E_SABIO.md`](PERSONAGENS_COMPRADOR_E_SABIO.md).
