# Arco paralelo «A Sombra da Guerrilha» — proposta de design

> **Status:** proposta, **só documento** (nada no código, nenhum APK).
> Liga-se ao arco principal [«Os Meninos Desaparecidos»](ARCO_MENINOS_DESAPARECIDOS.md).
>
> **Padrão atual (não confirmado):** nome fictício FLS; a Luna é investigadora, não sequestrada.
>
> **Nome do grupo:** no jogo usamos o nome **fictício «Frente Libertador del Sur (FLS)»**, inspirado em grupos
> armados reais que atuam no sul da Venezuela, como o **ELN**. Se o Sander quiser, dá para trocar pelo nome real —
> mas recomendamos manter o fictício (evita problemas legais/de loja e não transforma o jogo em propaganda ou
> acusação contra pessoas reais).
>
> Ideia original (palavras do Sander): *«Outro arco na busca, a influência da guerrilha do ELN atrapalhando e pondo
> em riscos, e a adrenalina sobe com eles atacando, disparando em pontos da terra sagrada Auyantepui.»*

---

## 1. Premissa

A FLS controla rotas de garimpo e cobra «pedágio» das balsas do Caimán. Quando descobre que o Caimán está tirando
**as caixas de diamantes** (ver §4.1 do arco principal) do território dela, a FLS entra na história: quer as caixas,
quer o diário do Ernesto (acha que leva a mais diamantes) e quer o Caimán fora do caminho.

Resultado: Sander fica **entre dois fogos**. A guerrilha patrulha o Auyantepui com lanchas, drones e um helicóptero
velho, e **dispara contra pontos sagrados** da montanha para intimidar as comunidades pemón e marcar território.
Sander nunca luta: ele **se esconde, foge, protege os outros e usa o terreno**.

## 2. Tom e limites (classificação ~12 anos / T)

- **O jogador nunca mata nem fere ninguém.** Não há arma para o Sander. Ferramentas: lanterna, apito, corda,
  binóculos da Luna, o faro do Kai, o conhecimento do rio da Nayara.
- **Sem gore, sem sangue, sem execuções, sem crianças sob a mira de armas.** Os tiros são sons distantes,
  faíscas na pedra, rajadas contra árvores e paredões; quando o perigo chega perto, a câmera foca no Sander correndo.
- Ser pego = **«capturado e solto mais atrás»** (checkpoint), nunca morte mostrada.
- Os guerrilheiros são estilizados, sem rosto detalhado (lenço), sem símbolos reais. Alguns são jovens recrutados
  à força: um deles («o rapaz do rádio», nome a definir) pode ajudar o Sander em segredo.
- Respeito pemón: os ataques a lugares sagrados são mostrados como **agressão errada**; Ramón e a comunidade
  reagem com dignidade, nunca como vítimas passivas. Consultoria cultural antes de produzir.

## 3. Rivalidade FLS × Caimán

| | Caimán | FLS («Comandante Tizón», nome provisório) |
|---|---|---|
| Quer | Diário + caixas + fugir pela fronteira | Caixas + controle do território + o Caimán longe |
| Método | Esperteza, suborno, avioneta | Patrulhas, intimidação, tiros de advertência |
| Uso para o jogador | O Caimán às vezes **avisa** o Sander de uma patrulha (precisa dele vivo para ler o diário) | A FLS persegue o Caimán; seguir os rastros da briga revela pistas |
| Clímax | Tenta fugir com a caixa C3 | Chega ao Punto Triple atrás das caixas; o choque entre os dois abre a brecha do resgate |

Uma decisão-chave: **entregar uma caixa à FLS para ganhar passagem** (rápido, mas fortalece o grupo, `arco_g.fls_fortalecida`)
ou **despistar** (mais difícil, mais íntegro).

## 4. Etapas no Auyantepui (entre M3 e M5 do arco principal)

| # | Etapa | Local real | Jogabilidade | Adrenalina |
|---|---|---|---|---|
| G1 | «Tiros no vale» | **Base do Kerepakupai Vená** (Salto Ángel) | Rajadas contra o paredão sagrado; correr de rocha em rocha até a mata (cobertura), seguir a Nayara | ▲▲▲ |
| G2 | «A ilha escura» | **Isla Ratoncito** (Río Churún) | Sigilo noturno: lanterna apagada, esconder a curiara sob as raízes, esperar a lancha da FLS passar (cone de visão do holofote) | ▲▲ |
| G3 | «Correnteza de fuga» | Río Churún/Carrao | Fuga cronometrada em curiara pelos rápidos com drone acima: desviar do feixe e de troncos | ▲▲▲▲ |
| G4 | «Uruyén» | **Uruyén** e Cañón del Diablo de Uruyén | Abrigo com a comunidade; nadar pelo cânion para sair sem ser visto; o rapaz do rádio deixa um bilhete | ▲ (respiro) |
| G5 | «Kamarata acorda» | **Kamarata** (comunidade e pista de pouso) | A FLS ameaça a pista; Sander ajuda a evacuar crianças e idosos para a missão (tarefas de proteção, contagem de pessoas, checklist de segurança) | ▲▲▲ |
| G6 | «A parede que treme» | Encosta do Auyantepui | Fuga por **cornisas** cronometrada (tiros contra a rocha soltam pedras), corda e ancoragens; helicóptero passa: ficar imóvel na sombra | ▲▲▲▲▲ (pico) |
| G7 | «O teto do mundo» | **Cume do Auyantepui** | Neblina; a FLS dispara contra um local sagrado do cume; Sander guia todos ao abrigo usando as luzes dos mawari (se `permiso` = true) e a bússola | ▲▲▲▲ |
| G8 | «Silêncio» | Cume → descida | A guerrilha se retira atrás do Caimán; Ramón faz uma cerimônia simples de reparação (texto a revisar com consultoria) | ▼ (calma) |

### Curva de risco / adrenalina

```
intensidade
  5 |                              ●G6
  4 |              ●G3                  ●G7
  3 |  ●G1                   ●G5
  2 |        ●G2
  1 |                  ●G4                    ●G8
    +------------------------------------------------ tempo
```
Regra: depois de cada pico, um **respiro** (comunidade, paisagem, conversa) para o jogador recuperar.

## 5. Mecânicas novas (todas sem combate)

- **Cobertura e visão:** rochas, raízes e cachoeiras escondem; cones de visão de guerrilheiros, holofotes e drones.
- **Ruído:** correr faz barulho; agachar e andar devagar não. O Kai pode latir e denunciar (comando «Kai, quieto»).
- **Fugas cronometradas:** cornisas e rio com tempo; falhar = checkpoint.
- **Proteger os outros:** em Kamarata, levar pessoas até o abrigo (escolta); cada pessoa salva sobe `arco_g.protegidos`.
- **Apito de alerta pemón** (dado pela Nayara/comunidade): avisa os aliados, distrai patrulhas.
- **Drone:** ficar parado na sombra/vegetação quando o drone passa; o «rapaz do rádio» pode desligá-lo se ajudado antes.

## 6. Ligação com a estrutura e o clímax

- O arco G acontece **entre M3 (Rio de chá) e M5 (Kavak)** do arco principal: a FLS é o motivo pelo qual o rastro dos
  meninos sai do rio e vai para o leste.
- Pistas do arco principal aparecem dentro do arco G: em G4 o bilhete do rapaz do rádio confirma que os meninos estão
  bem; em G5 uma criança de Kamarata viu a Lucha na avioneta.
- **Clímax (M9, Punto Triple):** a FLS chega atrás das caixas; enquanto FLS e Caimán se enfrentam à distância (só
  sons e luzes na neblina), Sander resgata o filho e a sobrinha pela trilha que o Kai encontrou.
- **Depois:** se `arco_g.denuncia_feita` = true (provas entregues à Montiel/autoridades), o epílogo mostra o parque
  mais protegido; se a FLS foi fortalecida, fica um gancho sombrio para os capítulos seguintes.

## 7. Novos objetivos (formato `Content.gd`)

```gdscript
const OBJECTIVES_ARCO_G := [
	{"id": "g_tiros_vale", "es": "¡Disparos en el valle! Corre de roca en roca hasta la selva", "pt": "Tiros no vale! Corra de rocha em rocha até a mata"},
	{"id": "g_isla_oscura", "es": "Esconde la curiara en Isla Ratoncito y espera a que pase la lancha", "pt": "Esconda a curiara na Ilha Ratoncito e espere a lancha passar"},
	{"id": "g_correntada", "es": "Escapa por los rápidos sin que el dron te vea", "pt": "Fuja pelos rápidos sem o drone te ver"},
	{"id": "g_uruyen", "es": "Busca refugio en Uruyén y cruza el cañón a nado", "pt": "Procure abrigo em Uruyén e atravesse o cânion nadando"},
	{"id": "g_kamarata", "es": "Ayuda a llevar a todos al refugio de Kamarata", "pt": "Ajude a levar todos para o abrigo de Kamarata"},
	{"id": "g_cornisa", "es": "Cruza la cornisa del Auyantepuy antes de que caigan las piedras", "pt": "Atravesse a cornija do Auyantepui antes que as pedras caiam"},
	{"id": "g_cima", "es": "Guía a todos al refugio en la cima entre la neblina", "pt": "Guie todos ao abrigo no topo, no meio da neblina"},
	{"id": "g_silencio", "es": "Acompaña al abuelo Ramón en la reparación del lugar sagrado", "pt": "Acompanhe o avô Ramón na reparação do lugar sagrado"},
]
```

## 8. Decisões do arco G

| id | Opções | Efeito |
|---|---|---|
| `g_caixa_passagem` | entregar uma caixa à FLS / despistar | Entregar: passagem rápida, `fls_fortalecida` = true, `arco_m.integridade` −. Despistar: etapa G6 mais difícil, integridade +. |
| `g_rapaz_radio` | ajudar o rapaz / ignorar | Ajudar: ele desliga o drone em G6 e avisa no clímax. |
| `g_kamarata` | ficar e ajudar a evacuar / seguir o rastro | Ficar: atraso, mas aliados fortes e `protegidos` alto; seguir: os meninos ficam mais longe (M6 mais longo). |
| `g_denuncia` | entregar as provas (caderno de remessas + fotos) à Dra. Montiel / guardar | Define o epílogo do parque. |

## 9. Flags e save (`arco_g.*`)

| Chave | Tipo | Significado |
|---|---|---|
| `arco_g.ativo` | bool | O arco G começou. |
| `arco_g.objetivo` | int | Índice em `OBJECTIVES_ARCO_G`. |
| `arco_g.alerta` | int 0–5 | Nível de alerta da FLS (sobe com barulho, ser visto, guardar caixas). |
| `arco_g.capturas` | int | Vezes que o Sander foi pego (só estatística/dificuldade). |
| `arco_g.protegidos` | int | Pessoas levadas ao abrigo em Kamarata. |
| `arco_g.fls_fortalecida` | bool | Entregou caixa à FLS. |
| `arco_g.rapaz_aliado` | bool | Ajudou o rapaz do rádio. |
| `arco_g.drone_desligado` | bool | O drone foi desligado em G6. |
| `arco_g.locais_atacados` | Array[String] | Lugares sagrados atingidos (para a cena de reparação). |
| `arco_g.reparacao_feita` | bool | Cerimônia de reparação com o Ramón. |
| `arco_g.denuncia_feita` | bool | Provas entregues à Montiel/autoridades. |

Tudo no save versionado (`version: 3`), exportado também em `user://sanderverse_capitulo4.save`.

## 10. Fora do escopo agora

Nada implementado. Precisa: sistema de sigilo (visão/ruído), IA de patrulha simples, drone, fugas cronometradas,
cornisas com corda, cenas de Uruyén e Kamarata, modelos estilizados da FLS, e revisão cultural/legal do conteúdo.
