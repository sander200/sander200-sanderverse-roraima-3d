extends Node
## Arco «Os meninos» (src/data/arcs.json + src/game/story.ts).
## Quatro finais: com-guia, radio, tarde, sozinho. Flags no mesmo save do capítulo.

const KAVAK := Vector2(128, 148)
const VILLAGE := Vector2(-48, 188)
const CLUES := {
	"bone": Vector2(-18, 158),
	"pulseira": Vector2(22, 96),
	"pegadas": Vector2(8, 14),
	"leite": Vector2(16, -26),
}
const CLUE_LABEL := {
	"bone": "Boné na areia",
	"pulseira": "Pulseira no Sapo",
	"pegadas": "Pegadas no jaspe",
	"leite": "Água leitosa",
}

var story
var cast_defs: Array = []
var by_id := {}
var _kavak_done := false
var _shown_end := ""
var _choice_id := ""
var _choice_who := ""
var _choice_opts: Array = []

func bind(s) -> void:
	story = s
	_load_arcs()
	_spawn_clues()
	ensure()

func _load_arcs() -> void:
	var data: Variant = null
	var path := "res://assets/data/arcs.json"
	if ResourceLoader.exists(path):
		var res = load(path)
		if res is JSON:
			data = (res as JSON).data
	if data == null and FileAccess.file_exists(path):
		data = JSON.parse_string(FileAccess.get_file_as_string(path))
	if typeof(data) != TYPE_DICTIONARY:
		push_warning("ArcStory: arcs.json ausente")
		return
	cast_defs = data.get("cast", [])
	by_id.clear()
	for c in cast_defs:
		by_id[str(c["id"])] = c

func ensure() -> void:
	if by_id.is_empty():
		_load_arcs()
	var d: Dictionary = GameState.data
	if not d.has("story") or typeof(d["story"]) != TYPE_DICTIONARY:
		reset()
		return
	var st: Dictionary = d["story"]
	st["moods"] = st.get("moods", {})
	st["bonds"] = st.get("bonds", {})
	st["arcAt"] = st.get("arcAt", {})
	st["meters"] = st.get("meters", {"nature": 62, "pemon": 50, "kai": 42})
	st["boysClues"] = st.get("boysClues", [])
	st["boysEnd"] = str(st.get("boysEnd", ""))
	st["chapterEnd"] = str(st.get("chapterEnd", ""))
	st["secrets"] = st.get("secrets", [])
	for c in cast_defs:
		var id := str(c["id"])
		if not st["moods"].has(id):
			st["moods"][id] = str(c.get("startMood", "worried"))
		if not st["bonds"].has(id):
			st["bonds"][id] = int(c.get("bond", 40))
		if not st["arcAt"].has(id):
			st["arcAt"][id] = 0

func reset() -> void:
	var moods := {}
	var bonds := {}
	var arc_at := {}
	for c in cast_defs:
		var id := str(c["id"])
		moods[id] = str(c.get("startMood", "worried"))
		bonds[id] = int(c.get("bond", 40))
		arc_at[id] = 0
	GameState.data["story"] = {
		"moods": moods,
		"bonds": bonds,
		"arcAt": arc_at,
		"meters": {"nature": 62, "pemon": 50, "kai": 42},
		"boysClues": [],
		"boysEnd": "",
		"chapterEnd": "",
		"secrets": [],
	}
	_kavak_done = false
	_shown_end = ""
	_show_clues()

func _st() -> Dictionary:
	ensure()
	return GameState.data["story"]

func _flags() -> Dictionary:
	return GameState.data["flags"]

func _set_flag(k: String, v) -> void:
	GameState.set_flag(k, v)

func _clamp_m(n: float) -> int:
	return clampi(int(round(n)), 0, 100)

func shift(part: Dictionary, id := "", mood := "", bond := 0) -> void:
	var st := _st()
	var meters: Dictionary = st["meters"]
	for k in ["nature", "pemon", "kai"]:
		if part.has(k) and part[k] != null:
			meters[k] = _clamp_m(float(meters.get(k, 50)) + float(part[k]))
	if id != "" and mood != "":
		st["moods"][id] = mood
	if id != "" and bond != 0:
		st["bonds"][id] = _clamp_m(float(st["bonds"].get(id, 40)) + bond)
	if int(meters.get("nature", 50)) < 40 and str(st["moods"].get("ramon", "")) != "angry":
		st["moods"]["ramon"] = "angry"

func _step(id: String) -> Dictionary:
	var defin: Dictionary = by_id.get(id, {})
	if defin.is_empty():
		return {}
	var steps: Array = defin.get("steps", [])
	var at := int(_st()["arcAt"].get(id, 0))
	if at < 0 or at >= steps.size():
		return {}
	return steps[at]

func wants(id: String) -> bool:
	var cur := _step(id)
	return cur.get("kind", "") in ["talk", "choice", "kai"]

func _advance(id: String) -> void:
	var defin: Dictionary = by_id.get(id, {})
	if defin.is_empty():
		return
	var steps: Array = defin.get("steps", [])
	var st := _st()
	st["arcAt"][id] = mini(steps.size(), int(st["arcAt"].get(id, 0)) + 1)
	_close_if_ready()

func _tx(id: String, path: String, fallback: String) -> String:
	return I18n.tx("arc.%s.%s" % [id, path], fallback)

func tick(delta: float) -> void:
	if by_id.is_empty() or story == null or story.main == null:
		return
	if story.main.state != "play":
		return
	for _n in 8:
		var moved := false
		for c in cast_defs:
			var id := str(c["id"])
			var cur := _step(id)
			if cur.get("kind", "") == "flag" and bool(_flags().get(str(cur.get("flag", "")), false)):
				_advance(id)
				moved = true
		if not moved:
			break
	var p: Vector3 = story.player.global_position
	if not _kavak_done and Vector2(p.x, p.z).distance_to(KAVAK) < 14.0:
		var note := on_place("kavak")
		if note != "":
			_kavak_done = true
			AudioManager.play_theme("epic", 32.0)
			story.main.say_lines([{"who": "Os meninos", "text": note, "voice": "end.%s" % str(_st().get("boysEnd", "")), "portrait": "meninos"}], func():
				var ep := ending_line()
				if ep != "":
					story.main.hud.toast(ep, 6.0)
				story.refresh_objective())

func on_place(place: String) -> String:
	var note := ""
	for c in cast_defs:
		var id := str(c["id"])
		var cur := _step(id)
		if cur.get("kind", "") == "place" and str(cur.get("place", "")) == place:
			var at := int(_st()["arcAt"].get(id, 0))
			_advance(id)
			note = _tx(id, "step.%d" % at, str(cur.get("text", "")))
	if place == "kavak":
		var end_line := resolve_boys()
		if end_line != "":
			note = end_line
	return note

func resolve_boys() -> String:
	var st := _st()
	if str(st.get("boysEnd", "")) != "":
		return I18n.tx("end.%s" % str(st["boysEnd"]), "")
	var choice := str(_flags().get("boysChoice", ""))
	var end_id := "sozinho"
	if choice == "guia" or bool(_flags().get("guia", false)):
		shift({"pemon": 8, "nature": 4})
		st["moods"]["nayara"] = "happy"
		st["moods"]["krim"] = "happy"
		end_id = "com-guia"
	elif choice == "radio" or bool(_flags().get("garimpo", false)):
		shift({"pemon": 4, "nature": 6})
		st["moods"]["montiel"] = "happy"
		st["moods"]["krim"] = "worried"
		end_id = "radio"
	elif bool(_flags().get("apressado", false)) or bool(_flags().get("capotou", false)):
		shift({"pemon": -6})
		st["moods"]["nayara"] = "sad"
		st["moods"]["krim"] = "sad"
		end_id = "tarde"
	else:
		shift({"pemon": 2, "kai": 6 if bool(_flags().get("kaiBusca", false)) else 0})
		st["moods"]["sander"] = "tired"
		end_id = "sozinho"
	var cur := _step("meninos")
	if cur.get("kind", "") == "place":
		_advance("meninos")
	st["boysEnd"] = end_id
	_set_flag("boysEnd", end_id)
	_close_if_ready()
	GameState.save_game()
	return I18n.tx("end.%s" % end_id, end_id)

func _close_if_ready() -> void:
	var st := _st()
	if str(st.get("chapterEnd", "")) != "":
		return
	if str(st.get("boysEnd", "")) == "":
		return
	for c in cast_defs:
		var id := str(c["id"])
		var steps: Array = c.get("steps", [])
		if int(st["arcAt"].get(id, 0)) < steps.size():
			return
	var nature := int(st["meters"].get("nature", 0))
	var pemon := int(st["meters"].get("pemon", 0))
	var end_id := "misto"
	if nature >= 60 and pemon >= 58:
		end_id = "escuta"
		st["moods"]["sander"] = "happy"
	elif nature < 40 or bool(_flags().get("naturezaFerida", false)):
		end_id = "duro"
		st["moods"]["sander"] = "sad"
	elif bool(_flags().get("apressado", false)) or str(st.get("boysEnd", "")) == "tarde":
		end_id = "pressa"
		st["moods"]["sander"] = "tired"
	st["chapterEnd"] = end_id
	_set_flag("chapterEnd", end_id)

func ending_line() -> String:
	var id := str(_st().get("chapterEnd", ""))
	var map := {
		"escuta": "Capítulo fechado em escuta. Os meninos voltaram e o salto segue com o nome dele.",
		"duro": "Capítulo fechado duro. A aldeia acha os seus, mas a ajuda para por aqui.",
		"pressa": "Capítulo fechado na pressa. Ninguém se feriu. A porta da casa demora.",
		"misto": "Capítulo fechado no meio. A busca acaba, o rio ainda cobra.",
	}
	if GameState.lang == "es":
		map = {
			"escuta": "Capítulo cerrado en escucha. Los niños volvieron y el salto sigue con su nombre.",
			"duro": "Capítulo cerrado duro. La aldea encuentra a los suyos, pero la ayuda se queda aquí.",
			"pressa": "Capítulo cerrado con prisa. Nadie salió herido. La puerta de la casa tarda.",
			"misto": "Capítulo cerrado a medias. La búsqueda acaba y el río todavía cobra.",
		}
	elif GameState.lang == "en":
		map = {
			"escuta": "Chapter closed in listening. The boys are back, and the falls keep their name.",
			"duro": "Chapter closed hard. The village finds its own, and the help stops here.",
			"pressa": "Chapter closed in a hurry. Nobody was hurt. The house door takes its time.",
			"misto": "Chapter closed in between. The search ends. The river still collects.",
		}
	return str(map.get(id, ""))

func focus_line() -> String:
	if by_id.is_empty():
		return ""
	var st := _st()
	if str(st.get("boysEnd", "")) != "":
		var done := ending_line()
		if done != "":
			return done
		return I18n.tx("end.%s" % str(st["boysEnd"]), "")
	for c in cast_defs:
		var id := str(c["id"])
		var steps: Array = c.get("steps", [])
		var at := int(st["arcAt"].get(id, 0))
		if at < steps.size():
			var text := _tx(id, "step.%d" % at, str(steps[at].get("text", "")))
			return "%s: %s" % [str(c.get("name", id)), text]
	return ""

func present(id: String) -> void:
	if story == null:
		return
	var node: Node3D = story.cast.get(id)
	if node:
		story._face(node)
	var defin: Dictionary = by_id.get(id, {})
	if defin.is_empty():
		return
	var cur := _step(id)
	var kind := str(cur.get("kind", ""))
	var at := int(_st()["arcAt"].get(id, 0))
	var who := str(defin.get("name", id))
	if kind == "choice":
		var prompt := _tx(id, "prompt.%d" % at, str(cur.get("prompt", cur.get("text", ""))))
		var opts: Array = []
		for o in cur.get("options", []):
			opts.append({"id": str(o.get("id", "")), "label": _tx(id, "opt.%d.%s" % [at, o.get("id", "")], str(o.get("label", "")))})
		var voice := "%s.c%d" % [id, at]
		_choice_id = id
		_choice_who = who
		_choice_opts = opts
		story.main.say_lines([{"who": who, "text": prompt, "voice": voice, "portrait": id}], _open_choice.bind(prompt))
		return
	if kind == "kai":
		shift({"kai": 6}, "kai", "happy", 6)
		_advance("kai")
	elif kind == "talk":
		_apply_step(id, cur)
		if bool(cur.get("secret", false)):
			var secrets: Array = _st()["secrets"]
			if not secrets.has(id):
				secrets.append(id)
		_advance(id)
	var mood := str(_st()["moods"].get(id, defin.get("startMood", "worried")))
	var text := ""
	var voice := "%s.m.%s" % [id, mood]
	if kind == "talk":
		text = _tx(id, "say.%d" % at, str(cur.get("line", "")))
		voice = "%s.s%d" % [id, at]
		if (_st()["secrets"] as Array).has(id):
			text += " " + _tx(id, "secret", str(defin.get("secret", "")))
	else:
		var lines: Dictionary = defin.get("lines", {})
		text = _tx(id, "lines.%s" % mood, str(lines.get(mood, "")))
	GameState.save_game()
	story.main.say_lines([{"who": who, "text": text, "voice": voice, "portrait": id}], func():
		story.refresh_objective())

func _open_choice(prompt: String) -> void:
	story.main.state = "choice"
	if story.player.state != story.player.S.CANOE:
		story.player.set_state(story.player.S.LOCKED)
	story.main.hud.choose_raw(prompt, _choice_opts, _picked_choice)

func _picked_choice(i: int) -> void:
	story.main.state = "play"
	if story.player.state == story.player.S.LOCKED:
		story.player.set_state(story.player.S.GROUND)
	if i < 0 or i >= _choice_opts.size():
		return
	var r := choose(_choice_id, str(_choice_opts[i]["id"]))
	story.main.say_lines([{
		"who": _choice_who,
		"text": r["text"],
		"voice": str(r.get("voice", "")),
		"portrait": _choice_id,
	}], story.refresh_objective)

func _apply_step(id: String, s: Dictionary) -> void:
	shift({
		"nature": s.get("nature", null),
		"pemon": s.get("pemon", null),
		"kai": s.get("kai", null),
	}, id, str(s.get("mood", "")), int(s.get("bond", 0)))
	if str(s.get("flag", "")) != "":
		_set_flag(str(s["flag"]), true)

func choose(id: String, option_id: String) -> Dictionary:
	var defin: Dictionary = by_id.get(id, {})
	var cur := _step(id)
	var opts: Array = cur.get("options", [])
	var opt: Dictionary = {}
	for o in opts:
		if str(o.get("id", "")) == option_id:
			opt = o
			break
	if opt.is_empty():
		return {"text": "", "voice": "", "refused": true}
	var at := int(_st()["arcAt"].get(id, 0))
	var mood := str(_st()["moods"].get(id, "worried"))
	var need := str(opt.get("needFlag", ""))
	if need != "" and not bool(_flags().get(need, false)):
		return {"text": I18n.tx("arc.needRiver", "Esse caminho pede alguém que conheça o rio. Ainda não."), "voice": "narrator.needRiver", "refused": true}
	var refuse: Array = opt.get("refuse", [])
	if refuse.has(mood):
		shift({}, id, mood, -2)
		return {"text": _tx(id, "refuse.%s" % option_id, str(opt.get("refuseLine", ""))), "voice": "%s.r.%s" % [id, option_id], "refused": true}
	if id == "ramon" and int(_st()["meters"].get("nature", 50)) < 38 and option_id == "escutar":
		return {"text": I18n.tx("arc.ramon.blocked", "Ramón balança a cabeça. A pedra foi apertada. Hoje ele não ajuda."), "voice": "ramon.blocked", "refused": true}
	shift({
		"nature": opt.get("nature", null),
		"pemon": opt.get("pemon", null),
		"kai": opt.get("kai", null),
	}, id, str(opt.get("mood", "")), int(opt.get("bond", 0)))
	var flag := str(opt.get("flag", ""))
	if flag != "":
		_set_flag(flag, true)
	if id == "meninos":
		var mapped := "solo"
		if option_id == "guia":
			mapped = "guia"
		elif option_id == "radio":
			mapped = "radio"
		_set_flag("boysChoice", mapped)
	elif option_id == "junto":
		_set_flag("guia", true)
	if flag in ["pedraMarcada", "ganancia"]:
		_set_flag("naturezaFerida", true)
	if flag == "grupoLento":
		_set_flag("grupoLento", true)
	_advance(id)
	GameState.save_game()
	var label := _tx(id, "opt.%d.%s" % [at, option_id], str(opt.get("label", option_id)))
	return {"text": label, "voice": "%s.r.%s" % [id, option_id], "refused": false}

func on_clue(clue_id: String) -> String:
	var st := _st()
	var got: Array = st["boysClues"]
	if got.has(clue_id):
		return ""
	got.append(clue_id)
	var cur := _step("meninos")
	if cur.get("kind", "") == "clues" and got.size() >= int(cur.get("need", 2)):
		_advance("meninos")
	_set_flag("clue_" + clue_id, true)
	GameState.save_game()
	_hide_clue(clue_id)
	if story:
		story.refresh_objective()
	return I18n.tx("arc.clue.%s" % clue_id, CLUE_LABEL.get(clue_id, clue_id))

func apply_encounter(id: String, choice: String, fx: Dictionary) -> String:
	shift({
		"nature": fx.get("nature", null),
		"pemon": fx.get("pemon", null),
		"kai": fx.get("kai", null),
	}, str(fx.get("who", "")), str(fx.get("mood", "")), int(fx.get("bond", 0)))
	if str(fx.get("flag", "")) != "":
		_set_flag(str(fx["flag"]), true)
	if bool(fx.get("garimpo", false)):
		_set_flag("garimpo", true)
	if bool(fx.get("ouviu", false)):
		_set_flag("ouviu", true)
	if bool(fx.get("hurt", false)):
		_set_flag("naturezaFerida", true)
	if bool(fx.get("esperou", false)):
		_set_flag("esperou", true)
	GameState.save_game()
	if story:
		story.refresh_objective()
	return I18n.tx("enc.%s.%s.line" % [id, choice], "")

func candidates() -> Array:
	var out: Array = []
	if story == null:
		return out
	for id in ["luna", "montiel", "caiman", "krim", "lucha", "kai", "ernesto"]:
		if not wants(id):
			continue
		if id == "ernesto":
			var diary := Vector2(-34, 174)
			out.append({
				"pos": story.at(diary),
				"r": 3.0,
				"label": Content.t("talk") + " Ernesto",
				"act": present.bind("ernesto"),
			})
			continue
		var node: Node3D = story.cast.get(id)
		if node == null:
			continue
		var defin: Dictionary = by_id.get(id, {})
		out.append({
			"pos": node.global_position,
			"r": 3.2,
			"label": Content.t("talk") + " " + str(defin.get("name", id)),
			"act": present.bind(id),
		})
	if _step("meninos").get("kind", "") == "choice":
		out.append({
			"pos": story.at(VILLAGE),
			"r": 6.0,
			"label": Content.t("talk") + " · " + I18n.tx("arc.chapter.title", "Os meninos"),
			"act": present.bind("meninos"),
		})
	for clue_id in CLUES.keys():
		if (_st()["boysClues"] as Array).has(clue_id):
			continue
		var marker: Node3D = get_node_or_null("Clue_" + clue_id)
		if marker == null or not marker.visible:
			continue
		out.append({
			"pos": marker.global_position,
			"r": 2.4,
			"label": CLUE_LABEL.get(clue_id, clue_id),
			"act": _take_clue.bind(clue_id),
		})
	return out

func _take_clue(clue_id: String) -> void:
	var msg := on_clue(clue_id)
	AudioManager.play_voice("clue." + clue_id)
	if msg != "" and story:
		story.main.hud.toast(msg, 4.0)

func _spawn_clues() -> void:
	for clue_id in CLUES.keys():
		var pos: Vector2 = CLUES[clue_id]
		var n := MeshInstance3D.new()
		n.name = "Clue_" + clue_id
		var mesh := SphereMesh.new()
		mesh.radius = 0.18
		mesh.height = 0.36
		n.mesh = mesh
		var mat := StandardMaterial3D.new()
		mat.albedo_color = Color(0.95, 0.86, 0.45)
		mat.emission_enabled = true
		mat.emission = Color(0.9, 0.75, 0.3)
		mat.emission_energy_multiplier = 0.4
		n.material_override = mat
		add_child(n)
		var y := 0.4
		if story and story.world:
			y = story.world.h_at(pos.x, pos.y) + 0.35
		n.position = Vector3(pos.x, y, pos.y)
	_show_clues()

func _show_clues() -> void:
	var got: Array = []
	if GameState.data.has("story"):
		got = GameState.data["story"].get("boysClues", [])
	for clue_id in CLUES.keys():
		var n := get_node_or_null("Clue_" + clue_id)
		if n:
			n.visible = not got.has(clue_id)

func _hide_clue(clue_id: String) -> void:
	var n := get_node_or_null("Clue_" + clue_id)
	if n:
		n.visible = false
