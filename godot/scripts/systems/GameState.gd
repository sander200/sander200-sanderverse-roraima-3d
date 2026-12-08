extends Node
## Estado do jogo + save versionado (user://) + configurações.
## IDs estáveis: objetivos, decisões e flags nunca usam texto traduzido.

signal objective_changed(index: int)
signal flags_changed
signal settings_changed

const SAVE_VERSION := 2
const SAVE_PATH := "user://sanderverse_progress.save"
const CHAPTER4_PATH := "user://sanderverse_capitulo4.save"
const SETTINGS_PATH := "user://sanderverse_settings.cfg"

var lang := "pt"
var data: Dictionary = {}
var settings := {
	"sensitivity": 1.0, "invert_y": false, "deadzone": 0.15, "text_scale": 1.0,
	"vibration": true, "reduce_motion": false, "quality": "medio", "subtitles": true,
	"volume_master": 0.9, "volume_music": 0.7, "volume_ambience": 0.9, "volume_sfx": 0.9, "volume_voice": 1.0,
	"controls": "auto", "voice_mode": "recorded", "subtitle_scale": 1.0,
}

func _ready() -> void:
	load_settings()
	new_game_data()

func new_game_data() -> void:
	data = {
		"version": SAVE_VERSION,
		"objective": 0,
		"gallery": [],
		"outfit": "polo",
		"inventory": {"cantimplora": 1, "machete": 1, "linterna": 1, "mapa": 1, "radio": 0},
		"puzzle": {"solved": false, "stones": [1, 2, 3]},
		"seen": [],
		"discovered_pois": [],
		"flags": {},
		"choices": [],
		"seed": randi() % 1000000000,
		"pos": {},
		"checkpoint": "playa",
		"playtime": 0.0,
	}

# ---------- objetivos ----------
func objective_index() -> int:
	return int(data.get("objective", 0))

func objective_id() -> String:
	var i: int = clampi(objective_index(), 0, Content.OBJECTIVES.size() - 1)
	return str(Content.OBJECTIVES[i]["id"])

func is_objective(id: String) -> bool:
	return objective_id() == id and not chapter_done()

func chapter_done() -> bool:
	return objective_index() >= Content.OBJECTIVES.size()

func advance(id: String) -> bool:
	if objective_id() != id or chapter_done():
		return false
	data["objective"] = objective_index() + 1
	save_game()
	objective_changed.emit(objective_index())
	return true

# ---------- flags / decisões ----------
func flag(k: String, default: Variant = null) -> Variant:
	return data["flags"].get(k, default)

func set_flag(k: String, v: Variant) -> void:
	data["flags"][k] = v
	flags_changed.emit()

func seen(k: String) -> bool:
	return data["seen"].has(k)

func mark_seen(k: String) -> void:
	if not data["seen"].has(k):
		data["seen"].append(k)

func record_choice(decision_id: String, option_index: int, label_es: String) -> void:
	data["flags"][decision_id] = option_index
	data["choices"].append({"id": decision_id, "option": option_index, "label": label_es})
	save_game()

func add_gallery(id: String) -> bool:
	if data["gallery"].has(id):
		return false
	data["gallery"].append(id)
	save_game()
	return true

func discover_poi(id: String) -> bool:
	var list: Array = data.get("discovered_pois", [])
	if list.has(id):
		return false
	list.append(id)
	data["discovered_pois"] = list
	save_game()
	return true

# ---------- save/load ----------
func has_save() -> bool:
	return FileAccess.file_exists(SAVE_PATH)

func save_game() -> void:
	_write_json_atomic(SAVE_PATH, data)

func load_game() -> bool:
	if not has_save():
		return false
	var f := FileAccess.open(SAVE_PATH, FileAccess.READ)
	if f == null:
		return false
	var parsed: Variant = JSON.parse_string(f.get_as_text())
	if typeof(parsed) != TYPE_DICTIONARY:
		push_warning("Save corrompido; começando do zero.")
		return false
	var d: Dictionary = parsed
	new_game_data()
	data.merge(_migrate(d), true)
	return true

func clear_save() -> void:
	if has_save():
		DirAccess.remove_absolute(ProjectSettings.globalize_path(SAVE_PATH))
	new_game_data()

func wipe_all_local() -> void:
	var dir := DirAccess.open("user://")
	if dir:
		dir.list_dir_begin()
		var name := dir.get_next()
		while name != "":
			if name.begins_with("sanderverse"):
				dir.remove(name)
			name = dir.get_next()
		dir.list_dir_end()
	new_game_data()
	lang = "pt"
	settings = {
		"sensitivity": 1.0, "invert_y": false, "deadzone": 0.15, "text_scale": 1.0,
		"vibration": true, "reduce_motion": false, "quality": "medio", "subtitles": true,
		"volume_master": 0.9, "volume_music": 0.7, "volume_ambience": 0.9, "volume_sfx": 0.9, "volume_voice": 1.0,
		"controls": "auto", "voice_mode": "recorded", "subtitle_scale": 1.0,
	}
	save_settings()

func cycle_lang() -> void:
	var order := ["pt", "es", "en"]
	var i := order.find(lang)
	lang = order[(i + 1) % order.size()] if i >= 0 else "pt"
	save_settings()

## Converte saves antigos (v1 = formato do protótipo Three.js/localStorage).
func _migrate(d: Dictionary) -> Dictionary:
	var v: int = int(d.get("version", 1))
	if v < 2:
		if d.has("puzzleSolved"):
			d["puzzle"] = {"solved": bool(d["puzzleSolved"]), "stones": [0, 0, 0]}
			d.erase("puzzleSolved")
		if d.get("outfit", "") == "campo":
			d["outfit"] = "polo"
		d["version"] = 2
	return d

func export_for_next_chapter() -> void:
	var out := {
		"version": SAVE_VERSION, "chapter": 3,
		"flags": data["flags"], "choices": data["choices"], "gallery": data["gallery"],
		"outfit": data["outfit"], "inventory": data["inventory"], "seed": data["seed"],
		"savedAt": Time.get_datetime_string_from_system(true),
	}
	_write_json_atomic(CHAPTER4_PATH, out)

func _write_json_atomic(path: String, d: Dictionary) -> void:
	var tmp := path + ".tmp"
	var f := FileAccess.open(tmp, FileAccess.WRITE)
	if f == null:
		push_warning("Não foi possível gravar " + path)
		return
	f.store_string(JSON.stringify(d, "\t"))
	f.close()
	var abs_tmp := ProjectSettings.globalize_path(tmp)
	var abs_path := ProjectSettings.globalize_path(path)
	if FileAccess.file_exists(path):
		DirAccess.remove_absolute(abs_path)
	DirAccess.rename_absolute(abs_tmp, abs_path)

# ---------- configurações ----------
func load_settings() -> void:
	var cfg := ConfigFile.new()
	if cfg.load(SETTINGS_PATH) == OK:
		lang = str(cfg.get_value("general", "lang", lang))
		for k in settings.keys():
			settings[k] = cfg.get_value("settings", k, settings[k])
	else:
		var loc := OS.get_locale_language()
		if loc == "es":
			lang = "es"
		elif loc == "en":
			lang = "en"
		else:
			lang = "pt"
	if lang not in ["pt", "es", "en"]:
		lang = "pt"

func save_settings() -> void:
	var cfg := ConfigFile.new()
	cfg.set_value("general", "lang", lang)
	for k in settings.keys():
		cfg.set_value("settings", k, settings[k])
	cfg.save(SETTINGS_PATH)
	settings_changed.emit()

func set_setting(k: String, v: Variant) -> void:
	settings[k] = v
	save_settings()
