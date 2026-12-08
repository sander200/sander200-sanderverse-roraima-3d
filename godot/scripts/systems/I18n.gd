extends Node
## Textos pt / es / en do jogo web (src/i18n), sem copiar a redação para o GDScript.
## Os JSON são links para a fonte única em src/i18n.

var packs := {"pt": {}, "es": {}, "en": {}}

func _ready() -> void:
	for lang in ["pt", "es", "en"]:
		packs[lang] = _load_dict("res://assets/i18n/%s.json" % lang)
	var enc: Dictionary = _load_dict("res://assets/i18n/enc.json")
	for lang in ["pt", "es", "en"]:
		if typeof(packs[lang]) != TYPE_DICTIONARY:
			packs[lang] = {}
		packs[lang]["enc"] = enc.get(lang, {})

func _load_dict(path: String) -> Dictionary:
	if ResourceLoader.exists(path):
		var res = load(path)
		if res is JSON:
			var data = (res as JSON).data
			if typeof(data) == TYPE_DICTIONARY:
				return data
	if FileAccess.file_exists(path):
		var parsed: Variant = JSON.parse_string(FileAccess.get_file_as_string(path))
		if typeof(parsed) == TYPE_DICTIONARY:
			return parsed
	push_warning("I18n: não achei %s" % path)
	return {}

func _dig(root: Dictionary, key: String) -> String:
	var cur: Variant = root
	for part in key.split("."):
		if typeof(cur) != TYPE_DICTIONARY or not (cur as Dictionary).has(part):
			return ""
		cur = (cur as Dictionary)[part]
	return str(cur) if typeof(cur) == TYPE_STRING else ""

func tx(key: String, fallback := "") -> String:
	var lang := GameState.lang if GameState.lang in ["pt", "es", "en"] else "pt"
	var v := _dig(packs.get(lang, {}), key)
	if v == "":
		v = _dig(packs.get("pt", {}), key)
	if v == "" and (key.begins_with("arc.") or key.begins_with("dlg.")):
		var prefix := "arc" if key.begins_with("arc.") else "dlg"
		var flat := key.substr(prefix.length() + 1)
		for bag_lang in [lang, "pt"]:
			var bag: Dictionary = packs.get(bag_lang, {}).get(prefix, {})
			if bag.has(flat) and typeof(bag[flat]) == TYPE_STRING:
				v = str(bag[flat])
				break
	if v == "":
		return fallback if fallback != "" else key
	return v

func intro_lines() -> PackedStringArray:
	var lang := GameState.lang if GameState.lang in packs else "pt"
	var arr: Variant = packs[lang].get("intro", packs["pt"].get("intro", []))
	var out := PackedStringArray()
	if typeof(arr) != TYPE_ARRAY:
		return out
	for line in arr:
		out.append(plain(str(line)))
	return out

static func plain(s: String) -> String:
	var out := ""
	var skip := false
	for i in s.length():
		var ch := s[i]
		if ch == "<":
			skip = true
		elif ch == ">":
			skip = false
		elif not skip:
			out += ch
	return out.strip_edges()
