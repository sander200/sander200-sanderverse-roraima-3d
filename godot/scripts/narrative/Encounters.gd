extends Node
## Encontros aleatórios do jogo web: turistas, garimpo, grupo armado e conversa do dia.
## As pessoas são silhuetas genéricas — não usam o rosto de nenhum personagem oficial.

const DEFS := [
	{"id": "lost", "look": "visitor", "zones": ["savanna", "summit", "canyon"], "day": true, "weight": 1.1},
	{"id": "photo", "look": "visitorf", "zones": ["river", "lagoon"], "day": true, "rain": "avoid", "weight": 1.0},
	{"id": "pack", "look": "visitor", "zones": ["savanna", "lagoon", "canyon"], "day": true, "weight": 1.0},
	{"id": "tour", "look": "guide", "zones": ["lagoon"], "day": true, "rain": "avoid", "weight": 0.9},
	{"id": "litter", "look": "visitor", "zones": ["lagoon", "camp"], "day": true, "weight": 0.85},
	{"id": "worker", "look": "worker", "zones": ["river", "canyon"], "strict": true, "rain": "prefer", "weight": 0.8},
	{"id": "boss", "look": "boss", "zones": ["river"], "strict": true, "rain": "avoid", "weight": 0.35},
	{"id": "check", "look": "irregular", "zones": ["savanna", "canyon"], "strict": true, "night": true, "weight": 0.7},
	{"id": "extort", "look": "irregular", "zones": ["savanna", "lagoon"], "strict": true, "night": true, "weight": 0.55},
	{"id": "recruit", "look": "irregular", "zones": ["canyon", "savanna"], "strict": true, "night": true, "weight": 0.45},
	{"id": "weather", "look": "local", "zones": ["camp", "lagoon", "canyon"], "rain": "prefer", "weight": 0.7},
	{"id": "money", "look": "local", "zones": ["camp", "lagoon"], "weight": 0.65},
	{"id": "family", "look": "local", "zones": ["camp", "lagoon"], "weight": 0.65},
	{"id": "football", "look": "local", "zones": ["camp", "lagoon", "savanna"], "day": true, "weight": 0.55},
	{"id": "food", "look": "local", "zones": ["camp", "lagoon"], "weight": 0.6},
	{"id": "rumor", "look": "local", "zones": ["camp", "lagoon", "savanna"], "weight": 0.85},
	{"id": "tourism", "look": "local", "zones": ["lagoon", "savanna"], "day": true, "weight": 0.6},
	{"id": "pemon", "look": "local", "zones": ["camp", "lagoon", "savanna"], "weight": 0.7},
]

const FX := {
	"lost": {
		"a": {"pemon": 6, "nature": 2, "flag": "turistaGuiado", "who": "nayara", "mood": "happy", "bond": 2},
		"b": {"pemon": 3, "ouviu": true, "flag": "rumorMeninos", "who": "krim", "mood": "worried", "bond": 2},
		"c": {"pemon": -3},
	},
	"photo": {
		"a": {"nature": 5, "pemon": 3, "flag": "soFotos", "who": "luna", "mood": "happy", "bond": 2},
		"b": {"nature": 3, "pemon": 2, "flag": "semDrone"},
		"c": {"nature": -4, "who": "lucha", "mood": "worried"},
	},
	"pack": {
		"a": {"pemon": 4, "nature": 2, "flag": "aguaAvisada"},
		"b": {"pemon": 2, "ouviu": true, "flag": "rumorMeninos"},
		"c": {"pemon": -1},
	},
	"tour": {
		"a": {"pemon": 6, "nature": 2, "flag": "pagoJusto", "who": "nayara", "mood": "happy", "bond": 2},
		"b": {"pemon": -5, "who": "nayara", "mood": "angry", "bond": -3},
		"c": {"ouviu": true, "flag": "rumorMeninos", "pemon": 2},
	},
	"litter": {
		"a": {"nature": 8, "pemon": 4, "flag": "lixoFalado", "who": "luna", "mood": "happy", "bond": 2},
		"b": {"nature": 6, "pemon": 3, "flag": "lixoRecolhido"},
		"c": {"nature": -6, "pemon": -2, "who": "lucha", "mood": "sad"},
	},
	"worker": {
		"a": {"pemon": 4, "flag": "minerPreso", "who": "montiel", "mood": "worried", "bond": 2},
		"b": {"pemon": 5, "nature": 6, "garimpo": true, "ouviu": true, "flag": "minerPreso"},
		"c": {"pemon": -3, "nature": -2},
	},
	"boss": {
		"a": {"pemon": 6, "nature": 4, "flag": "recusouSuborno", "who": "ramon", "mood": "happy", "bond": 3},
		"b": {"nature": -12, "pemon": -8, "flag": "suborno", "hurt": true, "who": "ramon", "mood": "angry", "bond": -6},
		"c": {"pemon": 4, "nature": 4, "garimpo": true, "flag": "denunciaGarimpo"},
	},
	"check": {
		"a": {"pemon": 4, "flag": "acalmou", "ouviu": true},
		"b": {"flag": "evitouPosto"},
		"c": {"pemon": 6, "flag": "denunciaIrregular", "who": "montiel", "mood": "worried", "bond": 2},
	},
	"extort": {
		"a": {"pemon": 6, "flag": "protegeuTurista", "who": "nayara", "mood": "happy", "bond": 2},
		"b": {"pemon": 4, "flag": "denunciaIrregular"},
		"c": {"pemon": -2, "flag": "cedeu"},
	},
	"recruit": {
		"a": {"pemon": 4, "flag": "recusouGrupo", "ouviu": true},
		"b": {"pemon": 3, "ouviu": true, "flag": "rumorMeninos", "who": "krim", "mood": "worried", "bond": 2},
		"c": {"pemon": -1},
	},
	"weather": {
		"a": {"nature": 4, "esperou": true, "flag": "esperouChuva", "who": "ernesto", "mood": "happy", "bond": 2},
		"b": {"nature": -2, "flag": "apressado"},
	},
	"money": {"a": {"pemon": 4, "flag": "pagoJusto"}, "b": {"pemon": -3}},
	"family": {
		"a": {"pemon": 3, "who": "ernesto", "mood": "happy", "bond": 2},
		"b": {"pemon": 2, "ouviu": true, "flag": "rumorMeninos"},
	},
	"football": {"a": {"pemon": 1}, "b": {"ouviu": true, "flag": "rumorMeninos", "pemon": 2}},
	"food": {"a": {"pemon": 3, "who": "caiman", "mood": "happy", "bond": 1}, "b": {"pemon": 1}},
	"rumor": {
		"a": {"ouviu": true, "flag": "rumorMeninos", "pemon": 3, "who": "luna", "mood": "worried", "bond": 2},
		"b": {"pemon": -2},
	},
	"tourism": {"a": {"pemon": 4, "nature": 3, "flag": "turismoConta"}, "b": {"nature": -3, "pemon": -2}},
	"pemon": {
		"a": {"pemon": 6, "nature": 3, "who": "ramon", "mood": "happy", "bond": 3},
		"b": {"pemon": -2, "who": "ramon", "mood": "worried"},
	},
}

const HOSTILE := ["irregular", "boss", "worker"]

var main
var active: Dictionary = {}
var _pending_opts: Array = []
var _pending_who := ""
var wait := 8.0
var cool := {}
var textures := {}
var root: Node3D
var _rng := RandomNumberGenerator.new()

func setup(m) -> void:
	main = m
	_rng.randomize()
	root = Node3D.new()
	root.name = "Encontros"
	add_child(root)
	wait = _rng.randf_range(18.0, 32.0)

func tick(delta: float) -> void:
	if main == null or main.state != "play" or main.player == null:
		return
	for id in cool.keys():
		cool[id] = maxf(0.0, float(cool[id]) - delta)
	if not active.is_empty():
		active["left"] = float(active["left"]) - delta
		var anchor: Vector3 = active["anchor"]
		var d := Vector2(main.player.global_position.x - anchor.x, main.player.global_position.z - anchor.z).length()
		if d < 2.7 and not bool(active.get("busy", false)):
			_open_active()
		elif float(active["left"]) <= 0.0:
			_clear()
		return
	wait -= delta
	if wait > 0.0:
		return
	_try_spawn()
	wait = _rng.randf_range(46.0, 82.0)

func _try_spawn() -> void:
	var p: Vector3 = main.player.global_position
	var zone := _zone(p.x, p.z)
	var night := false
	if main.daynight:
		night = float(main.daynight.night_factor) > 0.35
	var rain: bool = main.atmo.weather in ["lluvia", "niebla"]
	var bag: Array = []
	var total := 0.0
	for defin in DEFS:
		if float(cool.get(defin["id"], 0.0)) > 0.0:
			continue
		if not (defin["zones"] as Array).has(zone):
			continue
		if bool(defin.get("day", false)) and night:
			continue
		if bool(defin.get("night", false)) and not night:
			continue
		var rain_rule := str(defin.get("rain", ""))
		if rain_rule == "avoid" and rain:
			continue
		if rain_rule == "prefer" and not rain and _rng.randf() < 0.45:
			continue
		bag.append(defin)
		total += float(defin["weight"])
	if bag.is_empty() or total <= 0.0:
		return
	var pick := _rng.randf() * total
	var chosen: Dictionary = bag[0]
	for defin in bag:
		pick -= float(defin["weight"])
		if pick <= 0.0:
			chosen = defin
			break
	var fwd := Vector2(0, -1)
	if main.player.camera:
		var f: Vector3 = -main.player.camera.global_transform.basis.z
		fwd = Vector2(f.x, f.z)
		if fwd.length() > 0.01:
			fwd = fwd.normalized()
	var dist := _rng.randf_range(10.0, 14.0)
	var side := Vector2(-fwd.y, fwd.x) * _rng.randf_range(-3.0, 3.0)
	var spot := Vector2(p.x, p.z) + fwd * dist + side
	var pos := _dry(spot.x, spot.y)
	_spawn(chosen, pos)

func _spawn(defin: Dictionary, pos: Vector3) -> void:
	var look := str(defin["look"])
	var person := _person(look)
	person.position = pos
	root.add_child(person)
	active = {
		"id": str(defin["id"]),
		"look": look,
		"left": 52.0,
		"anchor": pos,
		"node": person,
		"busy": false,
	}

func _open_active() -> void:
	if active.is_empty() or main.state != "play":
		return
	active["busy"] = true
	var id := str(active["id"])
	var pack := _pack(id)
	if pack.is_empty():
		_clear()
		return
	var who := str(pack.get("who", "Alguém"))
	var opts: Array = []
	for key in ["a", "b", "c"]:
		if pack.has(key) and typeof(pack[key]) == TYPE_DICTIONARY:
			opts.append({"id": key, "label": str(pack[key].get("label", key))})
	_pending_opts = opts
	_pending_who = who
	main.say_lines([{"who": who, "text": str(pack.get("open", "")), "voice": "enc.%s.open" % id, "portrait": ""}], _after_open)

func _after_open() -> void:
	var id := str(active.get("id", ""))
	if _pending_opts.is_empty():
		_finish(id)
		return
	main.state = "choice"
	if main.player.state != main.player.S.CANOE:
		main.player.set_state(main.player.S.LOCKED)
	main.hud.choose_raw(str(_pack(id).get("open", "")), _pending_opts, _after_choice)

func _after_choice(i: int) -> void:
	main.state = "play"
	if main.player.state == main.player.S.LOCKED:
		main.player.set_state(main.player.S.GROUND)
	var id := str(active.get("id", ""))
	if i < 0 or i >= _pending_opts.size():
		_finish(id)
		return
	var choice := str(_pending_opts[i]["id"])
	var fx: Dictionary = {}
	var bag: Dictionary = FX.get(id, {})
	if bag.has(choice):
		fx = bag[choice]
	var line := ""
	if main.story and main.story.arc:
		line = main.story.arc.apply_encounter(id, choice, fx)
	else:
		var pack := _pack(id)
		var row: Dictionary = pack.get(choice, {})
		line = I18n.tx("enc.%s.%s.line" % [id, choice], str(row.get("line", "")))
	main.say_lines([{"who": _pending_who, "text": line, "voice": "enc.%s.%s" % [id, choice], "portrait": ""}], _after_line.bind(id))

func _after_line(id: String) -> void:
	_finish(id)

func _finish(id: String) -> void:
	cool[id] = 240.0
	_clear()

func _clear() -> void:
	if active.is_empty():
		return
	var n: Node = active.get("node")
	if n and is_instance_valid(n):
		n.queue_free()
	active = {}

func on_attack(origin: Vector3) -> String:
	if active.is_empty():
		return _attack_line(false)
	var anchor: Vector3 = active["anchor"]
	if origin.distance_to(anchor) > 3.6:
		return _attack_line(false)
	var look := str(active.get("look", ""))
	if look in HOSTILE:
		var id := str(active["id"])
		GameState.set_flag("confronto", true)
		GameState.set_flag("afastou_" + id, true)
		cool[id] = 240.0
		_clear()
		GameState.save_game()
		return _attack_line(true)
	return _attack_line(false)

func _attack_line(hit: bool) -> String:
	if hit:
		if GameState.lang == "en":
			return "You show the machete. They step back. Nobody is hurt."
		if GameState.lang == "es":
			return "Muestras el machete. Ellos retroceden. Nadie sale herido."
		return "Você mostra o facão. Eles recuam. Ninguém se fere."
	if GameState.lang == "en":
		return "There is no reason for the machete."
	if GameState.lang == "es":
		return "No hay motivo para el machete."
	return "Não há motivo para o facão."

func prompt_for(origin: Vector3) -> String:
	if active.is_empty() or bool(active.get("busy", false)):
		return ""
	var anchor: Vector3 = active["anchor"]
	if Vector2(origin.x - anchor.x, origin.z - anchor.z).length() > 4.5:
		return ""
	var pack := _pack(str(active["id"]))
	return Content.t("talk") + " " + str(pack.get("who", ""))

func _pack(id: String) -> Dictionary:
	var lang := GameState.lang if GameState.lang in ["pt", "es", "en"] else "pt"
	var enc: Dictionary = I18n.packs.get(lang, {}).get("enc", {})
	if not enc.has(id):
		enc = I18n.packs.get("pt", {}).get("enc", {})
	var pack = enc.get(id, {})
	return pack if typeof(pack) == TYPE_DICTIONARY else {}

func _zone(x: float, z: float) -> String:
	if Terrain.mesa_d(Terrain.MESAS[0], x, z) < 1.05 and Terrain.height(x, z) > 48.0:
		return "summit"
	for m in Terrain.MESAS:
		if str(m["name"]) == "Monte Roraima" and Terrain.mesa_d(m, x, z) < 1.05 and Terrain.height(x, z) > 55.0:
			return "summit"
	if z < -20.0 or (z < 30.0 and x > -40.0 and x < 90.0):
		return "river"
	if Vector2(x, z).distance_to(Terrain.LAGUNA["c"]) < float(Terrain.LAGUNA["r"]) + 18.0:
		return "lagoon"
	if z > 145.0 and x < 30.0 and x > -90.0:
		return "camp"
	if x > 25.0 and z > 15.0:
		return "savanna"
	return "canyon"

func _dry(x: float, z: float) -> Vector3:
	var world = main.world
	var h: float = world.h_at(x, z)
	if h > 0.7 and h < 16.0:
		return Vector3(x, h, z)
	for r in [4.0, 8.0, 12.0]:
		for i in 8:
			var a := TAU * float(i) / 8.0
			var nx: float = x + cos(a) * r
			var nz: float = z + sin(a) * r
			var nh: float = world.h_at(nx, nz)
			if nh > 0.7 and nh < 16.0:
				return Vector3(nx, nh, nz)
	return Vector3(x, maxf(0.8, h), z)

func _person(look: String) -> Sprite3D:
	var sprite := Sprite3D.new()
	sprite.texture = _texture(look)
	sprite.billboard = BaseMaterial3D.BILLBOARD_FIXED_Y
	sprite.pixel_size = 1.65 / 128.0
	sprite.centered = false
	sprite.shaded = false
	sprite.double_sided = true
	sprite.alpha_cut = SpriteBase3D.ALPHA_CUT_DISCARD
	sprite.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
	sprite.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	return sprite

func _texture(look: String) -> Texture2D:
	if textures.has(look):
		return textures[look]
	var img := Image.create(64, 128, false, Image.FORMAT_RGBA8)
	img.fill(Color(0, 0, 0, 0))
	var shirts := {
		"visitor": Color(0.24, 0.43, 0.54),
		"visitorf": Color(0.77, 0.36, 0.42),
		"guide": Color(0.25, 0.42, 0.27),
		"worker": Color(0.43, 0.42, 0.38),
		"boss": Color(0.16, 0.14, 0.12),
		"irregular": Color(0.24, 0.29, 0.2),
		"local": Color(0.85, 0.78, 0.64),
	}
	var shirt: Color = shirts.get(look, Color(0.4, 0.35, 0.3))
	var pants := Color(0.18, 0.16, 0.14)
	var skin := Color(0.62, 0.45, 0.32)
	_fill(img, Rect2i(22, 78, 8, 40), pants)
	_fill(img, Rect2i(34, 78, 8, 40), pants)
	_fill(img, Rect2i(16, 40, 32, 40), shirt)
	_fill_ellipse(img, Vector2(32, 28), 12, 14, skin)
	if look == "irregular":
		_fill(img, Rect2i(20, 36, 24, 8), Color(0.35, 0.08, 0.1))
	if look == "boss":
		_fill(img, Rect2i(22, 30, 20, 4), Color(0.05, 0.05, 0.05))
	if look == "worker":
		_fill(img, Rect2i(18, 114, 12, 6), Color(0.1, 0.08, 0.06))
		_fill(img, Rect2i(34, 114, 12, 6), Color(0.1, 0.08, 0.06))
	var tex := ImageTexture.create_from_image(img)
	textures[look] = tex
	return tex

func _fill(img: Image, rect: Rect2i, color: Color) -> void:
	for y in range(rect.position.y, rect.position.y + rect.size.y):
		for x in range(rect.position.x, rect.position.x + rect.size.x):
			if x >= 0 and y >= 0 and x < img.get_width() and y < img.get_height():
				img.set_pixel(x, y, color)

func _fill_ellipse(img: Image, c: Vector2, rx: float, ry: float, color: Color) -> void:
	for y in range(int(c.y - ry), int(c.y + ry) + 1):
		for x in range(int(c.x - rx), int(c.x + rx) + 1):
			var nx: float = (float(x) - c.x) / rx
			var ny: float = (float(y) - c.y) / ry
			if nx * nx + ny * ny <= 1.0 and x >= 0 and y >= 0 and x < img.get_width() and y < img.get_height():
				img.set_pixel(x, y, color)
