extends Node3D
## Raiz do jogo: monta mundo, clima, jogador, NPCs, objetos e conduz a
## história do Capítulo III (12 objetivos, 5 decisões, finais com peso + azar).

const PlayerScene := preload("res://scenes/Player.tscn")
const WorldScript := preload("res://scripts/world/World.gd")
const AtmosphereScript := preload("res://scripts/world/Atmosphere.gd")
const HUDScript := preload("res://scripts/ui/HUD.gd")
const StoryScript := preload("res://scripts/narrative/Story.gd")
const SpatialAudioScript := preload("res://scripts/systems/SpatialAudioManager.gd")
const DayNightScript := preload("res://scripts/systems/DayNightCycle24h.gd")

var world
var atmo
var hud
var player
var story
var spatial_audio
var daynight
var cine_cam: Camera3D
var state := "intro"        # intro | menu | play | talk | choice | cine | pause | end
var t := 0.0
var menu_orbit := 0.0
var poi_pulses: Dictionary = {}
var intro_video: VideoStreamPlayer
var intro_playing := false
var intro_skip_label: Label

const DISCOVERY_POIS := [
	{"id": "flora_playa", "name": "Bosque de Dormideras", "kind": "flora", "pos": Vector2(-24, 165), "r": 18.0, "color": Color(0.36, 0.95, 0.48)},
	{"id": "flora_mirador", "name": "Orquídeas do Mirante Laime", "kind": "flora", "pos": Vector2(62, -72), "r": 22.0, "color": Color(0.36, 0.95, 0.48)},
	{"id": "rocha_rampa", "name": "Paredão de La Rampa", "kind": "rocha", "pos": Vector2(44, -105), "r": 24.0, "color": Color(0.90, 0.59, 0.32)},
	{"id": "cachoeira_poza", "name": "Poça de Kerepakupai Vená", "kind": "cachoeira", "pos": Vector2(26, -103), "r": 28.0, "color": Color(0.36, 0.89, 1.0)},
	{"id": "cristal_valle", "name": "Vale dos Cristais", "kind": "cristal", "pos": Vector2(64, -172), "r": 24.0, "color": Color(0.79, 0.55, 1.0)},
	{"id": "rocha_wazaca", "name": "Ruínas da Árvore Wazacá", "kind": "rocha", "pos": Vector2(8, -206), "r": 26.0, "color": Color(0.96, 0.75, 0.42)},
]

func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	_ensure_actions()
	var q: String = GameState.settings["quality"]
	_apply_quality(q)
	world = WorldScript.new(); world.name = "World"; add_child(world)
	world.build(q)
	atmo = AtmosphereScript.new(); atmo.name = "Atmosphere"; add_child(atmo)
	atmo.build(q)
	atmo.weather_changed.connect(func(w: String):
		if state != "play": return
		var msgs := {
			"sol": "☀️ Céu limpo sobre o Monte Roraima.",
			"lluvia": "🌦️ Chuva leve de montanha sobre os tepuys.",
			"niebla": "🌫️ Neblina densa envolve o topo e as encostas.",
		}
		if msgs.has(w): hud.toast(msgs[w], 3.4))

	# Áudio espacial 3D + ciclo dia/noite
	spatial_audio = SpatialAudioScript.new()
	spatial_audio.name = "SpatialAudio"
	add_child(spatial_audio)

	daynight = DayNightScript.new()
	daynight.name = "DayNightCycle"
	add_child(daynight)
	daynight.hour_changed.connect(func(_h, _label, nf):
		spatial_audio.set_night_factor(nf)
	)

	player = PlayerScene.instantiate()
	player.world = world; player.main = self
	add_child(player)
	_place_player(Vector3(Terrain.POI["start"].x, 0, Terrain.POI["start"].y))
	atmo.follow = player
	hud = HUDScript.new(); hud.name = "HUD"; add_child(hud)
	hud.player = player
	hud.set_map_image(_make_map_image())
	player.stamina_changed.connect(hud.set_stamina)
	hud.touch.player = player
	hud.touch.action_pressed.connect(_on_action)
	hud.touch.run_toggled.connect(func(on): player.running = on)
	hud.touch.tool_pressed.connect(player.toggle_flashlight)
	hud.touch.map_pressed.connect(func(): hud.big_map.visible = not hud.big_map.visible)
	hud.touch.pause_pressed.connect(func(): _pause(true))
	hud.new_game.connect(_on_new_game)
	hud.continue_game.connect(_on_continue)
	hud.resume.connect(func(): _pause(false))
	hud.to_menu.connect(_to_menu)
	hud.settings_changed.connect(func(): story.refresh_objective())
	story = StoryScript.new(); story.name = "Story"; add_child(story)
	story.setup(self)
	cine_cam = Camera3D.new(); cine_cam.fov = 55.0; cine_cam.far = 2500.0; add_child(cine_cam)
	for n in [world, atmo, player, story, spatial_audio, daynight]:
		n.process_mode = Node.PROCESS_MODE_PAUSABLE
	AudioManager.start_ambience()
	_play_intro()
	if OS.get_cmdline_user_args().size() > 0:
		var sd: Node = load("res://scripts/tools/ShotDirector.gd").new()
		add_child(sd)

func _play_intro() -> void:
	state = "intro"
	intro_playing = true
	hud.set_hud_visible(false)
	
	intro_video = VideoStreamPlayer.new()
	intro_video.name = "IntroVideo"
	intro_video.autoplay = true
	intro_video.loop = false
	intro_video.expand = true
	intro_video.anchors_preset = Control.PRESET_FULL_RECT
	intro_video.anchor_right = 1.0
	intro_video.anchor_bottom = 1.0
	intro_video.offset_right = 0
	intro_video.offset_bottom = 0
	
	var path := "res://assets/intro/sanderverse_intro.mp4"
	if ResourceLoader.exists(path):
		intro_video.stream = load(path)
	else:
		push_warning("Intro video not found at " + path + " — skipping to menu")
		_on_intro_finished()
		return
	
	add_child(intro_video)
	intro_video.finished.connect(_on_intro_finished)
	intro_video.play()
	
	intro_skip_label = Label.new()
	intro_skip_label.text = "Pressione qualquer tecla ou toque para pular"
	intro_skip_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	intro_skip_label.vertical_alignment = VERTICAL_ALIGNMENT_BOTTOM
	intro_skip_label.anchors_preset = Control.PRESET_FULL_RECT
	intro_skip_label.anchor_right = 1.0
	intro_skip_label.anchor_bottom = 1.0
	intro_skip_label.offset_bottom = -40
	intro_skip_label.modulate.a = 0.75
	intro_skip_label.add_theme_font_size_override("font_size", 22)
	add_child(intro_skip_label)

func _on_intro_finished() -> void:
	_cleanup_intro()
	_to_menu()

func _cleanup_intro() -> void:
	if intro_video and is_instance_valid(intro_video):
		intro_video.queue_free()
		intro_video = null
	if intro_skip_label and is_instance_valid(intro_skip_label):
		intro_skip_label.queue_free()
		intro_skip_label = null
	intro_playing = false

func _apply_quality(q: String) -> void:
	var vp := get_viewport()
	vp.scaling_3d_mode = Viewport.SCALING_3D_MODE_BILINEAR
	vp.scaling_3d_scale = {"baixo": 0.67, "medio": 0.85, "alto": 1.0}.get(q, 0.85)
	vp.msaa_3d = Viewport.MSAA_DISABLED if q == "baixo" else Viewport.MSAA_2X
	vp.screen_space_aa = Viewport.SCREEN_SPACE_AA_FXAA if q != "baixo" else Viewport.SCREEN_SPACE_AA_DISABLED
	if not OS.has_feature("mobile"):
		vp.scaling_3d_scale = 1.0 if q != "baixo" else 0.75

func _ensure_actions() -> void:
	var keys := {
		"move_forward": [KEY_W, KEY_UP], "move_back": [KEY_S, KEY_DOWN], "move_left": [KEY_A, KEY_LEFT], "move_right": [KEY_D, KEY_RIGHT],
		"jump": [KEY_SPACE], "run": [KEY_SHIFT], "interact": [KEY_E, KEY_ENTER], "pause": [KEY_ESCAPE, KEY_P],
		"map": [KEY_M], "tool": [KEY_F], "journal": [KEY_TAB, KEY_I],
		"look_left": [], "look_right": [], "look_up": [], "look_down": [],
	}
	var pads := {"jump": JOY_BUTTON_A, "interact": JOY_BUTTON_X, "run": JOY_BUTTON_LEFT_STICK, "pause": JOY_BUTTON_START, "map": JOY_BUTTON_BACK, "tool": JOY_BUTTON_Y, "journal": JOY_BUTTON_RIGHT_SHOULDER}
	var axes := {"move_left": [JOY_AXIS_LEFT_X, -1.0], "move_right": [JOY_AXIS_LEFT_X, 1.0], "move_forward": [JOY_AXIS_LEFT_Y, -1.0], "move_back": [JOY_AXIS_LEFT_Y, 1.0],
		"look_left": [JOY_AXIS_RIGHT_X, -1.0], "look_right": [JOY_AXIS_RIGHT_X, 1.0], "look_up": [JOY_AXIS_RIGHT_Y, -1.0], "look_down": [JOY_AXIS_RIGHT_Y, 1.0]}
	for a in keys:
		if not InputMap.has_action(a):
			InputMap.add_action(a, 0.2)
		for k in keys[a]:
			var e := InputEventKey.new(); e.physical_keycode = k
			InputMap.action_add_event(a, e)
		if pads.has(a):
			var jb := InputEventJoypadButton.new(); jb.button_index = pads[a]
			InputMap.action_add_event(a, jb)
		if axes.has(a):
			var ja := InputEventJoypadMotion.new(); ja.axis = axes[a][0]; ja.axis_value = axes[a][1]
			InputMap.action_add_event(a, ja)

func _place_player(p: Vector3) -> void:
	p.y = world.h_at(p.x, p.z) + 0.2
	player.global_position = p
	player.velocity = Vector3.ZERO
	player.last_safe = p

func _make_map_image() -> Image:
	var n := 256
	var img := Image.create(n, n, false, Image.FORMAT_RGB8)
	for j in n:
		for i in n:
			var x := -Terrain.HALF + (i + 0.5) / n * Terrain.HALF * 2.0
			var z := -Terrain.HALF + (j + 0.5) / n * Terrain.HALF * 2.0
			var h: float = world.h_at(x, z)
			var c: Color
			if h < Terrain.WATER_Y - 0.3:
				c = Color(0.16, 0.36, 0.45).lerp(Color(0.05, 0.16, 0.3), clampf(-h / 6.0, 0.0, 1.0))
			elif h > 50.0:
				c = Color(0.32, 0.30, 0.30).lerp(Color(0.5, 0.48, 0.45), clampf((h - 50.0) / 25.0, 0.0, 1.0))
			else:
				var m := Terrain.moisture(x, z)
				c = Color(0.82, 0.70, 0.38).lerp(Color(0.25, 0.45, 0.2), m)
				c = c.darkened(clampf(h / 120.0, 0.0, 0.3))
			if Terrain.trail(x, z) > 0.5:
				c = c.lerp(Color(0.65, 0.42, 0.28), 0.6)
			img.set_pixel(i, j, c)
	return img

# ------------------------------------------------------------------ estados
func _to_menu() -> void:
	get_tree().paused = false
	hud.toggle_pause(false)
	if hud.end_card: hud.end_card.queue_free(); hud.end_card = null
	state = "menu"
	player.set_state(player.S.LOCKED)
	cine_cam.make_current()
	Input.mouse_mode = Input.MOUSE_MODE_VISIBLE
	hud.show_title()
	AudioManager.set_layer("music", 1.0)

func _on_new_game() -> void:
	GameState.clear_save()
	GameState.save_game()
	_start_play()
	story.begin(true)

func _on_continue() -> void:
	if not GameState.load_game():
		_on_new_game(); return
	_start_play()
	story.begin(false)

func _start_play() -> void:
	state = "play"
	player.camera.make_current()
	player.set_state(player.S.GROUND)
	hud.set_hud_visible(true)
	AudioManager.set_layer("music", 0.45)
	if not OS.has_feature("mobile") and not hud.touch.visible:
		Input.mouse_mode = Input.MOUSE_MODE_CAPTURED

func _pause(open: bool) -> void:
	if state == "menu" or state == "end" or state == "intro":
		return
	if open:
		state = "pause"
		get_tree().paused = true
		Input.mouse_mode = Input.MOUSE_MODE_VISIBLE
		hud.toggle_pause(true)
	else:
		hud.toggle_pause(false)
		if hud.settings_panel: hud.settings_panel.queue_free(); hud.settings_panel = null
		if hud.journal_panel: hud.journal_panel.queue_free(); hud.journal_panel = null
		get_tree().paused = false
		state = "play"
		if not hud.touch.visible: Input.mouse_mode = Input.MOUSE_MODE_CAPTURED
		GameState.save_game()

# ------------------------------------------------------------------ API para a história
func say(key: String, cb := Callable()) -> void:
	var lines: Array = Content.DIALOGUES.get(key, [])
	if lines.is_empty():
		if cb.is_valid(): cb.call()
		return
	GameState.mark_seen(key)
	var prev := state
	state = "talk"
	if player.state != player.S.CANOE:
		player.set_state(player.S.LOCKED)
	Input.mouse_mode = Input.MOUSE_MODE_VISIBLE
	hud.say(lines, func():
		state = "play" if prev != "cine" else "cine"
		if player.state == player.S.LOCKED and state == "play":
			player.set_state(player.S.GROUND)
		if state == "play" and not hud.touch.visible: Input.mouse_mode = Input.MOUSE_MODE_CAPTURED
		if cb.is_valid(): cb.call())

func decide(id: String, cb: Callable) -> void:
	var dec: Dictionary = Content.DECISIONS[id]
	state = "choice"
	if player.state != player.S.CANOE:
		player.set_state(player.S.LOCKED)
	Input.mouse_mode = Input.MOUSE_MODE_VISIBLE
	hud.choose(dec, func(i: int):
		var opt: Dictionary = dec["options"][i]
		GameState.record_choice(id, i, str(opt["es"]))
		state = "play"
		if player.state == player.S.LOCKED: player.set_state(player.S.GROUND)
		if not hud.touch.visible: Input.mouse_mode = Input.MOUSE_MODE_CAPTURED
		cb.call(i))

func toast(text: String) -> void:
	hud.toast(text)

func toast_line(key: String) -> void:
	var lines: Array = Content.DIALOGUES.get(key, [])
	if lines.size() > 0:
		var l: Array = lines[0]
		hud.toast("%s: %s" % [l[0], l[2] if GameState.lang == "pt" else l[1]], 4.5)

func cinematic(from: Transform3D, to: Transform3D, secs: float) -> void:
	state = "cine"
	hud.set_hud_visible(false)
	cine_cam.global_transform = from
	cine_cam.make_current()
	var tw := create_tween().set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT)
	tw.tween_property(cine_cam, "global_transform", to, secs)
	await tw.finished

func end_cinematic() -> void:
	player.camera.make_current()
	state = "play"
	hud.set_hud_visible(true)

# ------------------------------------------------------------------ entrada
func _unhandled_input(e: InputEvent) -> void:
	if intro_playing:
		if (e is InputEventKey and e.pressed) or (e is InputEventMouseButton and e.pressed) or (e is InputEventScreenTouch and e.pressed):
			_on_intro_finished()
			get_viewport().set_input_as_handled()
			return
	if e.is_action_pressed("pause"):
		if state == "pause": _pause(false)
		else: _pause(true)
		return
	if state == "talk":
		if e.is_action_pressed("interact") or e.is_action_pressed("jump") or e.is_action_pressed("ui_accept"):
			hud.advance_dialogue()
			get_viewport().set_input_as_handled()
		return
	if state != "play":
		return
	if e.is_action_pressed("interact"):
		_on_action()
	elif e.is_action_pressed("map"):
		hud.big_map.visible = not hud.big_map.visible
	elif e.is_action_pressed("tool"):
		player.toggle_flashlight()
	elif e.is_action_pressed("journal"):
		_pause(true); hud.show_journal()
	elif e is InputEventMouseButton and e.pressed and Input.mouse_mode != Input.MOUSE_MODE_CAPTURED and not hud.touch.visible:
		Input.mouse_mode = Input.MOUSE_MODE_CAPTURED

func _on_action() -> void:
	if state == "talk":
		hud.advance_dialogue(); return
	if state == "play":
		story.interact()

func _notification(what: int) -> void:
	if what == NOTIFICATION_APPLICATION_PAUSED or what == NOTIFICATION_WM_CLOSE_REQUEST or what == NOTIFICATION_APPLICATION_FOCUS_OUT:
		if story and state != "menu" and state != "intro":
			story.save_position()
		if what == NOTIFICATION_APPLICATION_FOCUS_OUT and state == "play" and OS.has_feature("mobile"):
			_pause(true)

func _process(delta: float) -> void:
	if get_tree().paused:
		return
	t += delta
	if state == "intro":
		return
	if state == "menu":
		menu_orbit += delta * 0.04
		var c := Vector3(-5, 0, 120)
		var pos := c + Vector3(cos(menu_orbit) * 70.0, 26.0, sin(menu_orbit) * 40.0 + 40.0)
		cine_cam.global_position = pos
		cine_cam.look_at(Vector3(24, 45, -112))
		return
	if state == "play":
		GameState.data["playtime"] = float(GameState.data.get("playtime", 0.0)) + delta
		_update_discovery_pois(delta)
	# Áudio 3D posicional dinâmico responsivo à altitude do Monte Roraima e cânions
	if player:
		var ppos := player.global_position
		var dist_river := Terrain.dist_to_river(ppos.x, ppos.z)
		var canyon := clampf(1.0 - dist_river / 38.0, 0.0, 1.0) if ppos.z < 10.0 and ppos.z > -110.0 else 0.0
		if ppos.y > 22.0 and ppos.y < 64.0:
			canyon = maxf(canyon, 0.55)
		AudioManager.update_altitude_ambience(ppos.y, canyon, atmo.get_wind_strength())
	story.tick(delta)
	var reduce: bool = GameState.settings["reduce_motion"]
	player.camera.fov = lerpf(player.camera.fov, 62.0 + (0.0 if reduce else clampf(Vector2(player.velocity.x, player.velocity.z).length() - 4.0, 0.0, 3.0) * 2.0), 0.1)

func _update_discovery_pois(delta: float) -> void:
	if player == null:
		return
	var p2 := Vector2(player.global_position.x, player.global_position.z)
	for id in poi_pulses.keys():
		poi_pulses[id] = maxf(0.0, float(poi_pulses[id]) - delta)
	var discovered: Array = GameState.data.get("discovered_pois", [])
	var marks: Array = []
	for poi in DISCOVERY_POIS:
		var id: String = poi["id"]
		var pos: Vector2 = poi["pos"]
		var rad: float = float(poi["r"])
		var d := p2.distance_to(pos)
		if not discovered.has(id) and d <= rad:
			if GameState.discover_poi(id):
				poi_pulses[id] = 4.5
				AudioManager.play_sfx("chime", -8.0)
				var ico := "🌿" if poi["kind"] == "flora" else ("🪨" if poi["kind"] == "rocha" else ("💧" if poi["kind"] == "cachoeira" else "💎"))
				hud.toast("%s Descoberto: %s" % [ico, poi["name"]], 3.8)
				discovered = GameState.data.get("discovered_pois", [])
		if discovered.has(id):
			var rem := float(poi_pulses.get(id, 0.0))
			var pulse := clampf(rem / 4.5, 0.0, 1.0) if rem > 0.0 else (0.35 if d <= rad * 1.45 else 0.0)
			marks.append({"pos": pos, "kind": poi["kind"], "color": poi["color"], "pulse": pulse})
	hud.discovered_markers = marks
