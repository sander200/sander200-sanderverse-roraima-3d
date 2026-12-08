extends Node
## Conteúdo do Capítulo III — Kerepakupai Vená (espanhol + português).
## Mesmo roteiro do jogo Three.js (game/src/data/content.ts).

const TITLE := "Sanderverse: Aventuras Monte Roraima"
const SUBTITLE := {"es": "Capítulo III — Kerepakupai Vená", "pt": "Capítulo III — Kerepakupai Vená"}

## Objetivos principais (mesma ordem do jogo original)
const OBJECTIVES := [
	{"id": "hablar_nayara", "es": "Habla con Nayara en la playa de la Laguna de Canaima", "pt": "Fale com a Nayara na praia da Lagoa de Canaima"},
	{"id": "subir_curiara", "es": "Sube a la curiara (embarcadero de la laguna)", "pt": "Suba na curiara (cais da lagoa)"},
	{"id": "navegar", "es": "Remonta el río Carrao y el Churún hasta Isla Ratón", "pt": "Suba o rio Carrao e o Churún até a Ilha Ratón"},
	{"id": "mirador", "es": "Camina por la selva hasta el mirador Laime", "pt": "Caminhe pela selva até o mirante Laime"},
	{"id": "abuelo", "es": "Habla con el abuelo Ramón en el mirador", "pt": "Fale com o avô Ramón no mirante"},
	{"id": "enigma", "es": "Enigma: alinea las Piedras de Mawari para guiar la luz hasta el altar", "pt": "Enigma: alinhe as Pedras de Mawari para guiar a luz até o altar"},
	{"id": "fin", "es": "Contempla Kerepakupai Vená", "pt": "Contemple o Kerepakupai Vená"},
	{"id": "rampa", "es": "Sube por La Rampa a la cima (en los resaltes escalas gastando resistencia)", "pt": "Suba pela Rampa até o topo (nos degraus você escala gastando energia)"},
	{"id": "cima", "es": "Cruza la cima siguiendo el haz de luz", "pt": "Atravesse o topo seguindo o feixe de luz"},
	{"id": "cristales", "es": "Valle de los Cristales: decide qué hacer con el cristal de luz", "pt": "Vale dos Cristais: decida o que fazer com o cristal de luz"},
	{"id": "wazaca", "es": "Llega a las ruinas del árbol Wazacá, de donde sale el haz de luz", "pt": "Chegue às ruínas da árvore Wazacá, de onde sai o feixe de luz"},
	{"id": "despertar", "es": "Despierta el mecanismo del altar", "pt": "Desperte o mecanismo do altar"},
]

## Galeria: "leve só fotos". id, nome, tipo, posição (x,z no mundo Godot), cor
const GALLERY := [
	{"id": "diario", "es": "Página del diario de Ernesto", "pt": "Página do diário do Ernesto", "pos": Vector2(-36, 177), "color": Color(0.95, 0.9, 0.78)},
	{"id": "orquidea", "es": "Orquídea de sabana (Epidendrum)", "pt": "Orquídea da savana (Epidendrum)", "pos": Vector2(-52, 160), "color": Color(0.85, 0.42, 0.77)},
	{"id": "petroglifo", "es": "Petroglifo de Makunaima", "pt": "Petróglifo de Makunaima", "pos": Vector2(-30, 22), "color": Color(0.72, 0.54, 0.35)},
	{"id": "gallito", "es": "Gallito de las rocas", "pt": "Galo-da-serra", "pos": Vector2(74, -86), "color": Color(1.0, 0.42, 0.0)},
	{"id": "heliamphora", "es": "Heliamphora (planta jarra del sol)", "pt": "Heliamphora (planta-jarro do sol)", "pos": Vector2(52, -150), "color": Color(0.75, 0.22, 0.17)},
	{"id": "rana", "es": "Ranita negra del tepuy (Oreophrynella)", "pt": "Perereca-preta do tepui (Oreophrynella)", "pos": Vector2(-12, -186), "color": Color(0.12, 0.12, 0.12)},
]

## Cada fala: [quem, espanhol, português]
const DIALOGUES := {
	"nayara_intro": [
		["Nayara", "¿Sander? Tu papá hablaba de ti cada vez que aterrizaba aquí. Soy Nayara, de Kamarata. Yo llevo la curiara.", "Sander? Seu pai falava de você toda vez que pousava aqui. Sou a Nayara, de Kamarata. Eu piloto a curiara."],
		["Sander", "Vine por lo que dejó. Su diario dice que el río sabe el camino.", "Vim pelo que ele deixou. O diário dele diz que o rio sabe o caminho."],
		["Nayara", "El río sí sabe. Pero es temporada de lluvias: el Carrao viene crecido y el Churún se angosta en el Cañón del Diablo.", "O rio sabe sim. Mas é época de chuva: o Carrao está cheio e o Churún se estreita no Cânion do Diabo."],
		["Nayara", "Rema con calma. El agua es oscura como el té por las hojas que se deshacen; no es sucia. Respétala.", "Reme com calma. A água é escura como chá por causa das folhas que se desfazem; não é suja. Respeite."],
		["Nayara", "La curiara está en el embarcadero. Cuando llegues a Isla Ratón, sigue el sendero al mirador. Mi abuelo te espera.", "A curiara está no cais. Quando chegar à Ilha Ratón, siga a trilha até o mirante. Meu avô te espera."],
	],
	"nayara_again": [["Nayara", "La curiara te espera en el agua. Avanza y gira para remar; Acción para bajar en Isla Ratón.", "A curiara te espera na água. Avance e vire para remar; Ação para descer na Ilha Ratón."]],
	"isla": [["Sander", "Isla Ratón. Desde aquí se escucha el salto… como un trueno que no termina.", "Ilha Ratón. Daqui dá pra ouvir o salto… como um trovão que não acaba."]],
	"abuelo": [
		["Abuelo Ramón", "Así que tú eres el hijo de Ernesto. Tienes sus ojos… y su terquedad.", "Então você é o filho do Ernesto. Tem os olhos dele… e a teimosia também."],
		["Abuelo Ramón", "Para nosotros el tepuy es la casa de los mawari. No se sube sin permiso, no se toma nada sin pedir.", "Para nós o tepui é a casa dos mawari. Não se sobe sem permissão, não se pega nada sem pedir."],
		["Abuelo Ramón", "Tu padre dejó tres piedras que guardan la luz. Gíralas para que el sol viaje de una a otra hasta el altar.", "Seu pai deixou três pedras que guardam a luz. Gire-as para que o sol viaje de uma a outra até o altar."],
		["Abuelo Ramón", "Cuando la luz llegue, Kerepakupai Vená te mostrará lo que él vio. Lo que hagas con eso… es tu decisión.", "Quando a luz chegar, o Kerepakupai Vená vai te mostrar o que ele viu. O que você fizer com isso… é decisão sua."],
	],
	"enigma_ok": [
		["Sander", "La luz… cruza la niebla. Un arcoíris sobre el salto.", "A luz… atravessa a neblina. Um arco-íris sobre o salto."],
		["Abuelo Ramón", "El agua cae casi mil metros y nunca toca el suelo entera: se vuelve nube. Así también el dolor, hijo.", "A água cai quase mil metros e nunca toca o chão inteira: vira nuvem. Assim também a dor, filho."],
		["Sander", "En el altar hay coordenadas grabadas… Sarisariñama. La montaña con el agujero.", "No altar há coordenadas gravadas… Sarisariñama. A montanha com o buraco."],
		["Abuelo Ramón", "Entonces los hombres del mercurio también la buscarán. Ve con cuidado. Y llévate solo fotos.", "Então os homens do mercúrio também vão procurá-la. Vá com cuidado. E leve só fotos."],
	],
	"pared": [["Sander", "Pared vertical de arenisca. Sin cuerda y sin permiso, mejor no.", "Parede vertical de arenito. Sem corda e sem permissão, melhor não."]],
	"curiara_sale": [
		["Sander", "El agua es tan oscura que parece café colado… y aun así refleja el cielo entero.", "A água é tão escura que parece café coado… e mesmo assim reflete o céu inteiro."],
		["Radio · Dra. Montiel", "Sander, ¿me copias? Soy Clara, de la estación. Nayara me dijo que ibas río arriba.", "Sander, está me ouvindo? Sou a Clara, da estação. A Nayara me disse que você ia rio acima."],
		["Radio · Dra. Montiel", "Ese color es de taninos y ácidos húmicos: hojas que se deshacen. Si ves el agua gris o lechosa, es mercurio de las balsas. Avísame.", "Essa cor é de taninos e ácidos húmicos: folhas que se desfazem. Se vir a água cinza ou leitosa, é mercúrio das balsas. Me avise."],
	],
	"canon": [
		["Radio · Dra. Montiel", "Estás entrando al Churún. Las paredes se cierran: lo llaman el Cañón del Diablo. Rema por el centro.", "Você está entrando no Churún. As paredes se fecham: chamam de Cânion do Diabo. Reme pelo centro."],
		["Sander", "Papá voló sobre esto mil veces… y nunca me trajo. Ahora entiendo por qué no podía explicarlo.", "Papai voou sobre isso mil vezes… e nunca me trouxe. Agora entendo por que ele não conseguia explicar."],
	],
	"mirador_llega": [
		["Sander", "Kerepakupai Vená… casi mil metros. El agua no llega entera al suelo: se vuelve nube.", "Kerepakupai Vená… quase mil metros. A água não chega inteira ao chão: vira nuvem."],
		["Sander", "Ahí está el abuelo Ramón, junto a las piedras.", "Ali está o avô Ramón, junto às pedras."],
	],
	"primer_hallazgo": [["Sander", "Luna diría: «Foto, tío, no lo toques». Llévate solo fotos, deja solo huellas.", "A Luna diria: «Foto, tio, não toca». Leve só fotos, deixe só pegadas."]],
	"pista_enigma": [["Abuelo Ramón", "Mira la cara blanca tallada en cada piedra: por ahí sale la luz. Haz que mire a la siguiente piedra, y la última, al altar.", "Olhe a face branca entalhada em cada pedra: é por ali que sai a luz. Faça-a olhar para a próxima pedra, e a última, para o altar."]],
	"luz_cima": [
		["Sander", "¿Qué es esa columna de luz sobre el Auyantepuy? Papá la dibujó en la última página del diario…", "O que é essa coluna de luz sobre o Auyantepui? Papai desenhou isso na última página do diário…"],
		["Sander", "Debajo escribió una sola palabra: «Wazacá».", "Embaixo ele escreveu uma única palavra: «Wazacá»."],
	],
	"criatura_vista": [["Sander", "¿Qué… fue eso? Algo enorme se movió entre las nubes del tepuy.", "O que… foi isso? Algo enorme se mexeu entre as nuvens do tepui."]],
	"nayara_confia": [["Nayara", "Tu papá me habló de esa luz en la cima. Llévate mi radio: si el tiempo cambia allá arriba, te aviso.", "Seu pai me falou dessa luz no topo. Leve meu rádio: se o tempo mudar lá em cima, eu te aviso."]],
	"nayara_recela": [["Nayara", "Como quieras. Aquí todos guardan secretos… hasta tu papá. Ten cuidado con quién hablas por radio.", "Como quiser. Aqui todo mundo guarda segredos… até seu pai. Cuidado com quem você fala no rádio."]],
	"nayara_again_confia": [["Nayara", "Estoy en la radio, Sander. La curiara te espera; rema por el centro del río.", "Estou no rádio, Sander. A curiara te espera; reme pelo meio do rio."]],
	"nayara_again_recela": [["Nayara", "…La curiara está en el agua. No pierdas tiempo.", "…A curiara está na água. Não perca tempo."]],
	"montiel_aliada": [["Radio · Dra. Montiel", "Gracias. Lo paso a Guardaparques… pero ojo: los mineros también escuchan esta frecuencia.", "Obrigada. Vou passar aos guarda-parques… mas cuidado: os garimpeiros também escutam esta frequência."]],
	"montiel_duda": [["Radio · Dra. Montiel", "…Entendido. Si cambias de idea, aquí estoy. (estática)", "…Entendido. Se mudar de ideia, estou aqui. (estática)"]],
	"abuelo_permiso": [["Abuelo Ramón", "Bien. Los mawari te verán como huésped. Si la niebla te pierde arriba, busca sus luces azules.", "Bem. Os mawari vão te ver como hóspede. Se a neblina te perder lá em cima, procure as luzes azuis deles."]],
	"abuelo_sinpermiso": [["Abuelo Ramón", "La montaña no tiene prisa, hijo. Tú sí. Que la niebla te sea leve… y no mires mucho a las nubes.", "A montanha não tem pressa, filho. Você tem. Que a neblina te seja leve… e não olhe muito para as nuvens."]],
	"post_enigma": [
		["Sander", "La luz del altar apunta hacia arriba… al mismo haz que sale de la cima.", "A luz do altar aponta para cima… para o mesmo feixe que sai do topo."],
		["Abuelo Ramón", "Sale de las ruinas del Wazacá, el árbol de todos los frutos que Makunaima taló. La Rampa sube por la pared, al este del salto.", "Sai das ruínas do Wazacá, a árvore de todos os frutos que Makunaima derrubou. A Rampa sobe pela parede, a leste do salto."],
	],
	"rampa_base": [["Sander", "La Rampa. En los resaltes tendré que escalar: si me quedo sin fuerzas, resbalo. Agua y paciencia.", "A Rampa. Nos degraus vou ter que escalar: se ficar sem forças, escorrego. Água e paciência."]],
	"cima_llega": [
		["Sander", "La cima… roca negra, algas, jarras de Heliamphora. Y la niebla llega en segundos.", "O topo… rocha negra, algas, jarros de Heliamphora. E a neblina chega em segundos."],
		["Sander", "Dejo bajada la escalera de cuerda de papá: si vuelvo, será por aquí.", "Deixo descida a escada de corda do papai: se eu voltar, será por aqui."],
	],
	"radio_nayara_cima": [["Radio · Nayara", "Sander, el viento cambia rápido allá arriba. Si la niebla baja, mira la brújula y busca el haz.", "Sander, o vento muda rápido lá em cima. Se a neblina descer, olhe a bússola e procure o feixe."]],
	"radio_montiel_cima": [["Radio · Dra. Montiel", "Clara aquí: un helicóptero sin matrícula salió de las balsas del Churún… va hacia el tepuy.", "Clara aqui: um helicóptero sem matrícula saiu das balsas do Churún… está indo para o tepui."]],
	"cristal_tomado": [["Sander", "Pesa más de lo que parece… y late. El cielo se oscurece de golpe.", "Pesa mais do que parece… e pulsa. O céu escurece de repente."]],
	"cristal_respetado": [["Sander", "Llévate solo fotos. Tendré que despertar el altar con la luz del sol, cuando la niebla se abra.", "Leve só fotos. Vou ter que despertar o altar com a luz do sol, quando a neblina abrir."]],
	"wazaca_llega": [["Sander", "El tocón del Wazacá… del tamaño de una casa, convertido en piedra. El haz sale de su corazón.", "O toco do Wazacá… do tamanho de uma casa, transformado em pedra. O feixe sai do coração dele."]],
	"altar_espera": [["Sander", "La niebla tapa el sol. Sin luz, el altar no despierta. Tendré que esperar a que abra…", "A neblina cobre o sol. Sem luz, o altar não desperta. Vou ter que esperar abrir…"]],
	"final_mineros": [
		["???", "¡Ahí está el hijo de Ernesto! ¡Agárrenlo antes de que apague esa luz!", "Ali está o filho do Ernesto! Peguem ele antes que apague essa luz!"],
		["Sander", "¿Cómo sabían que estaba aquí…?", "Como sabiam que eu estava aqui…?"],
	],
	"final_criatura": [
		["Sander", "Papá… ¿esto fue lo que viste?", "Pai… foi isso que você viu?"],
		["Voz entre las nubes", "¿Quién despierta al guardián del Wazacá?", "Quem desperta o guardião do Wazacá?"],
	],
	"final_voz": [
		["Radio · ???", "(estática) …Sander… si escuchas esto… no estoy muerto.", "(estática) …Sander… se você ouvir isto… eu não estou morto."],
		["Radio · Ernesto", "No confíes en— (la señal se corta)", "Não confie em— (o sinal cai)"],
	],
	"bienvenida_vuelta": [["Sander", "Sigamos. El río no espera.", "Vamos. O rio não espera."]],
	"corriente": [["Sander", "¡La corriente me arrastra! Mejor salir del agua o volver a la curiara.", "A correnteza está me arrastando! Melhor sair da água ou voltar para a curiara."]],
}

## As 5 decisões: id -> {who, prompt[es/pt], options:[{es,pt,then}]}
const DECISIONS := {
	"nayara": {"who": "Nayara",
		"es": "¿Le cuentas a Nayara lo del diario de tu papá?", "pt": "Você conta para a Nayara sobre o diário do seu pai?",
		"options": [
			{"es": "Mostrarle la página del diario", "pt": "Mostrar a página do diário", "then": "nayara_confia"},
			{"es": "Guardar el secreto: es algo personal", "pt": "Guardar segredo: é algo pessoal", "then": "nayara_recela"}]},
	"montiel_d": {"who": "Radio · Dra. Montiel",
		"es": "«Sander, ¿has visto balsas mineras en el río?»", "pt": "«Sander, você viu balsas de garimpo no rio?»",
		"options": [
			{"es": "Reportar las balsas que vi río abajo", "pt": "Reportar as balsas que vi rio abaixo", "then": "montiel_aliada"},
			{"es": "No decir nada todavía", "pt": "Não dizer nada ainda", "then": "montiel_duda"}]},
	"permiso_d": {"who": "Abuelo Ramón",
		"es": "El abuelo te ofrece tabaco para pedir permiso a los mawari antes de subir al tepuy.", "pt": "O avô te oferece tabaco para pedir permissão aos mawari antes de subir o tepui.",
		"options": [
			{"es": "Pedir permiso al tepuy", "pt": "Pedir permissão ao tepui", "then": "abuelo_permiso"},
			{"es": "No hay tiempo: seguir adelante", "pt": "Não há tempo: seguir em frente", "then": "abuelo_sinpermiso"}]},
	"cristal_d": {"who": "Valle de los Cristales",
		"es": "El cristal late como un corazón. Es cálido. Cargarlo te hará más lento… y dicen que atrae tormentas.", "pt": "O cristal pulsa como um coração. É quente. Carregá-lo vai te deixar mais lento… e dizem que atrai tempestades.",
		"options": [
			{"es": "Tomar el cristal de luz", "pt": "Pegar o cristal de luz", "then": "cristal_tomado"},
			{"es": "Solo fotografiarlo y dejarlo", "pt": "Só fotografar e deixar", "then": "cristal_respetado"}]},
	"altar_cristal": {"who": "Altar del Wazacá",
		"es": "El cristal vibra en tu mochila. El altar tiene su forma exacta.", "pt": "O cristal vibra na sua mochila. O altar tem a forma exata dele.",
		"options": [
			{"es": "Colocar el cristal en el altar", "pt": "Colocar o cristal no altar", "then": ""},
			{"es": "Quedártelo y tocar el altar con la mano", "pt": "Ficar com ele e tocar o altar com a mão", "then": ""}]},
	"altar_sol": {"who": "Altar del Wazacá",
		"es": "El sol cae sobre los glifos. Puedes esperar a que la luz haga su trabajo… o tocar el corazón del Wazacá.", "pt": "O sol cai sobre os glifos. Você pode esperar a luz fazer seu trabalho… ou tocar o coração do Wazacá.",
		"options": [
			{"es": "Dejar que el sol despierte el altar", "pt": "Deixar o sol despertar o altar", "then": ""},
			{"es": "Tocar el corazón del Wazacá", "pt": "Tocar o coração do Wazacá", "then": ""}]},
}

const ENDINGS := {
	"mineros": {"es": "Un helicóptero de los mineros sale de la niebla y su reflector te encuentra junto al Wazacá.", "pt": "Um helicóptero dos garimpeiros sai da neblina e o holofote te encontra junto ao Wazacá."},
	"criatura": {"es": "El guardián de las nubes se alza sobre el abismo. Te ha visto.", "pt": "O guardião das nuvens se ergue sobre o abismo. Ele te viu."},
	"voz": {"es": "La radio de tu papá cobra vida. Su voz… viva. Y una advertencia cortada a la mitad.", "pt": "O rádio do seu pai ganha vida. A voz dele… viva. E um aviso cortado pela metade."},
}

const UI := {
	"new": {"es": "Nueva partida", "pt": "Novo jogo"},
	"continue": {"es": "Continuar", "pt": "Continuar"},
	"lang": {"es": "Idioma: Español", "pt": "Idioma: Português"},
	"tbc": {"es": "Continuará en el próximo capítulo…", "pt": "Continua no próximo capítulo…"},
	"your_choices": {"es": "Tus decisiones (cambiarán el Capítulo IV):", "pt": "Suas decisões (vão mudar o Capítulo IV):"},
	"keep": {"es": "Seguir explorando", "pt": "Continuar explorando"},
	"decision_toast": {"es": "Tu decisión cambiará lo que viene…", "pt": "Sua decisão vai mudar o que vem…"},
	"talk": {"es": "Hablar con", "pt": "Falar com"},
	"photo": {"es": "Fotografiar", "pt": "Fotografar"},
	"board": {"es": "Subir a la curiara", "pt": "Subir na curiara"},
	"leave": {"es": "Bajar en Isla Ratón", "pt": "Descer na Ilha Ratón"},
	"rotate": {"es": "Girar la Piedra de Mawari", "pt": "Girar a Pedra de Mawari"},
	"crystal": {"es": "Tomar o dejar el cristal de luz", "pt": "Pegar ou deixar o cristal de luz"},
	"altar": {"es": "Activar el altar del Wazacá", "pt": "Ativar o altar do Wazacá"},
	"found": {"es": "Hallazgo fotografiado:", "pt": "Achado fotografado:"},
	"objective": {"es": "Objetivo", "pt": "Objetivo"},
	"jump": {"es": "Saltar", "pt": "Pular"},
	"action": {"es": "Acción", "pt": "Ação"},
	"run": {"es": "Correr", "pt": "Correr"},
	"stamina": {"es": "Resistencia", "pt": "Energia"},
	"pause": {"es": "Pausa", "pt": "Pausa"},
	"resume": {"es": "Volver al juego", "pt": "Voltar ao jogo"},
	"menu": {"es": "Menú principal", "pt": "Menu principal"},
	"controls": {"es": "WASD/flechas: mover · Ratón: cámara · Shift: correr · Espacio: saltar · E: acción · M: mapa · Esc: pausa", "pt": "WASD/setas: mover · Mouse: câmera · Shift: correr · Espaço: pular · E: ação · M: mapa · Esc: pausa"},
	"weather_sol": {"es": "Sol intenso.", "pt": "Sol forte."},
	"weather_nublado": {"es": "Se nubla.", "pt": "O céu fecha."},
	"weather_niebla": {"es": "Baja la neblina: busca el haz de luz.", "pt": "A neblina desce: procure o feixe de luz."},
	"weather_lluvia": {"es": "Llega un chubasco.", "pt": "Chega uma pancada de chuva."},
	"storm": {"es": "¡Tormenta! El cristal atrae los rayos.", "pt": "Tempestade! O cristal atrai os raios."},
	"no_stamina": {"es": "¡Sin fuerzas! Resbalas… Descansa y vuelve a intentarlo.", "pt": "Sem forças! Você escorrega… Descanse e tente de novo."},
	"respawn": {"es": "Cuidado: vuelves al último lugar seguro.", "pt": "Cuidado: você volta ao último lugar seguro."},
	"tool": {"es": "Linterna", "pt": "Lanterna"},
	"map": {"es": "Mapa", "pt": "Mapa"},
	"settings": {"es": "Ajustes", "pt": "Configurações"},
	"sensitivity": {"es": "Sensibilidad de cámara", "pt": "Sensibilidade da câmera"},
	"invert": {"es": "Invertir eje vertical", "pt": "Inverter eixo vertical"},
	"deadzone": {"es": "Zona muerta del joystick", "pt": "Zona morta do joystick"},
	"textsize": {"es": "Tamaño del texto", "pt": "Tamanho do texto"},
	"vibration": {"es": "Vibración", "pt": "Vibração"},
	"reduce_motion": {"es": "Reducir movimiento de cámara", "pt": "Reduzir movimento da câmera"},
	"quality": {"es": "Calidad gráfica", "pt": "Qualidade gráfica"},
	"gallery": {"es": "Galería", "pt": "Galeria"},
	"decisions": {"es": "Decisiones", "pt": "Decisões"},
	"inventory": {"es": "Mochila", "pt": "Mochila"},
	"loading": {"es": "Cargando la Gran Sabana…", "pt": "Carregando a Gran Sabana…"},
	"skip": {"es": "Tocar para saltar", "pt": "Toque para pular"},
	"chapter_complete": {"es": "Capítulo III completado", "pt": "Capítulo III concluído"},
}

const EN := {
	"new": "New game",
	"continue": "Continue",
	"lang": "Language",
	"tbc": "Continued in the next chapter…",
	"your_choices": "Your choices (they change Chapter IV):",
	"keep": "Keep exploring",
	"decision_toast": "Your choice changes what comes next…",
	"talk": "Talk to",
	"photo": "Photograph",
	"board": "Board the curiara",
	"leave": "Land at Isla Ratón",
	"rotate": "Turn the Mawari stone",
	"crystal": "Take or leave the light crystal",
	"altar": "Wake the Wazacá altar",
	"found": "Photo taken:",
	"objective": "Objective",
	"jump": "Jump",
	"action": "Action",
	"run": "Run",
	"stamina": "Stamina",
	"pause": "Pause",
	"resume": "Back to the game",
	"menu": "Main menu",
	"controls": "WASD/arrows: move · Mouse: camera · Shift: run · Space: jump · E: action · G: attack · M: map · Esc: pause",
	"weather_sol": "Hard sun.",
	"weather_nublado": "Clouds move in.",
	"weather_niebla": "Fog drops. Follow the beam of light.",
	"weather_lluvia": "A shower arrives.",
	"storm": "Storm. The crystal draws the lightning.",
	"no_stamina": "No strength left. You slip. Rest and try again.",
	"respawn": "Careful: you return to the last safe place.",
	"tool": "Flashlight",
	"map": "Map",
	"settings": "Settings",
	"sensitivity": "Camera sensitivity",
	"invert": "Invert vertical axis",
	"deadzone": "Joystick dead zone",
	"textsize": "Text size",
	"vibration": "Vibration",
	"reduce_motion": "Reduce camera motion",
	"quality": "Graphics quality",
	"gallery": "Gallery",
	"decisions": "Choices",
	"inventory": "Pack",
	"loading": "Loading the Gran Sabana…",
	"skip": "Tap to skip",
	"chapter_complete": "Chapter III complete",
}

const OBJ_EN := {
	"hablar_nayara": "Talk to Nayara on the beach of Laguna de Canaima",
	"subir_curiara": "Board the curiara at the lagoon dock",
	"navegar": "Paddle the Carrao and the Churún up to Isla Ratón",
	"mirador": "Walk the forest to Mirador Laime",
	"abuelo": "Talk to grandfather Ramón at the viewpoint",
	"enigma": "Puzzle: turn the Mawari stones so the light reaches the altar",
	"fin": "Look at Kerepakupai Vená",
	"rampa": "Climb La Rampa (the steps spend stamina)",
	"cima": "Cross the summit following the beam of light",
	"cristales": "Crystal valley: decide what to do with the light crystal",
	"wazaca": "Reach the ruins of the Wazacá tree, where the beam begins",
	"despertar": "Wake the altar",
}

func t(key: String) -> String:
	if GameState.lang == "en" and EN.has(key):
		return str(EN[key])
	var e: Dictionary = UI.get(key, {})
	return str(e.get(GameState.lang, e.get("pt", e.get("es", key))))

func tr_dict(d: Dictionary) -> String:
	if GameState.lang == "en":
		return str(d.get("en", d.get("pt", d.get("es", ""))))
	return str(d.get(GameState.lang, d.get("pt", d.get("es", ""))))

func objective_text(index: int) -> String:
	var o: Dictionary = OBJECTIVES[index]
	if GameState.lang == "en":
		return str(OBJ_EN.get(str(o["id"]), o.get("pt", "")))
	return tr_dict(o)
