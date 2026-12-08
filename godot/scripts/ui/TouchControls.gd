extends Control
## Controles de toque: joystick esquerdo (zona morta configurável), arrasto à
## direita para a câmera, botões Ação / Pular / Correr / Lanterna / Mapa / Pausa.
## Multitoque, dentro da área segura. Também funciona com mouse no desktop.

signal action_pressed
signal jump_pressed
signal run_toggled(on: bool)
signal tool_pressed
signal map_pressed
signal pause_pressed

var player
var stick_id := -1
var stick_origin := Vector2.ZERO
var stick_pos := Vector2.ZERO
var look_id := -1
var look_last := Vector2.ZERO
var buttons := {}
var pressed_btn := {}
var run_on := false
var action_label := ""
var action_visible := false
const STICK_R := 90.0

func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	set_anchors_preset(Control.PRESET_FULL_RECT)
	resized.connect(_layout)
	_layout()

func _layout() -> void:
	var s := size
	var u := clampf(s.y / 900.0, 0.6, 1.6)
	buttons = {
		"action": {"c": Vector2(s.x - 190 * u, s.y - 175 * u), "r": 74 * u, "icon": "✋"},
		"jump":   {"c": Vector2(s.x - 80 * u, s.y - 270 * u), "r": 56 * u, "icon": "⤒"},
		"run":    {"c": Vector2(s.x - 330 * u, s.y - 95 * u), "r": 52 * u, "icon": "»"},
		"tool":   {"c": Vector2(s.x - 80 * u, s.y - 110 * u), "r": 46 * u, "icon": "☀"},
		"map":    {"c": Vector2(s.x - 70 * u, 250 * u), "r": 38 * u, "icon": "M"},
		"pause":  {"c": Vector2(s.x - 70 * u, 160 * u), "r": 38 * u, "icon": "II"},
	}
	queue_redraw()

func _btn_at(p: Vector2) -> String:
	for k in buttons:
		var b: Dictionary = buttons[k]
		if k == "action" and not action_visible:
			continue
		if p.distance_to(b["c"]) < float(b["r"]) * 1.15:
			return k
	return ""

func _input(e: InputEvent) -> void:
	if not visible:
		return
	if e is InputEventScreenTouch:
		var idx: int = e.index
		if e.pressed:
			var b := _btn_at(e.position)
			if b != "":
				pressed_btn[idx] = b
				_press(b)
				get_viewport().set_input_as_handled()
			elif e.position.x < size.x * 0.42 and stick_id == -1:
				stick_id = idx; stick_origin = e.position; stick_pos = e.position
				get_viewport().set_input_as_handled()
			elif look_id == -1:
				look_id = idx; look_last = e.position
				get_viewport().set_input_as_handled()
		else:
			if idx == stick_id:
				stick_id = -1
				if player: player.touch_move = Vector2.ZERO
			if idx == look_id:
				look_id = -1
			if pressed_btn.has(idx):
				if pressed_btn[idx] == "jump": Input.action_release("jump")
				pressed_btn.erase(idx)
		queue_redraw()
	elif e is InputEventScreenDrag:
		var idx2: int = e.index
		if idx2 == stick_id:
			stick_pos = e.position
			var v: Vector2 = (stick_pos - stick_origin) / STICK_R
			if v.length() > 1.0: v = v.normalized()
			if player: player.touch_move = v
			get_viewport().set_input_as_handled()
			queue_redraw()
		elif idx2 == look_id:
			var d: Vector2 = e.position - look_last
			look_last = e.position
			if player: player.touch_look += d * 0.006
			get_viewport().set_input_as_handled()

func _press(b: String) -> void:
	if GameState.settings["vibration"]:
		Input.vibrate_handheld(25)
	match b:
		"action": action_pressed.emit()
		"jump":
			Input.action_press("jump")
			jump_pressed.emit()
		"run":
			run_on = not run_on
			run_toggled.emit(run_on)
		"tool": tool_pressed.emit()
		"map": map_pressed.emit()
		"pause": pause_pressed.emit()

func set_action(label: String) -> void:
	var vis := label != ""
	if vis != action_visible or label != action_label:
		action_visible = vis; action_label = label
		queue_redraw()

func _draw() -> void:
	var f := get_theme_default_font()
	# joystick
	if stick_id != -1:
		draw_circle(stick_origin, STICK_R, Color(1, 1, 1, 0.12))
		draw_arc(stick_origin, STICK_R, 0, TAU, 48, Color(1, 1, 1, 0.5), 3.0)
		var off := (stick_pos - stick_origin).limit_length(STICK_R)
		draw_circle(stick_origin + off, 38.0, Color(1, 1, 1, 0.55))
	else:
		var hint := Vector2(size.x * 0.13, size.y * 0.74)
		draw_arc(hint, STICK_R * 0.8, 0, TAU, 48, Color(1, 1, 1, 0.45), 2.0)
		draw_circle(hint, 30.0, Color(1, 1, 1, 0.35))
	for k in buttons:
		var b: Dictionary = buttons[k]
		if k == "action" and not action_visible:
			continue
		var c: Vector2 = b["c"]; var r: float = b["r"]
		var on: bool = (k == "run" and run_on) or pressed_btn.values().has(k)
		var bg := Color(0.98, 0.78, 0.28, 0.85) if k == "action" else Color(0.08, 0.12, 0.16, 0.75)
		if on: bg = Color(0.98, 0.6, 0.2, 0.9)
		draw_circle(c, r, bg)
		draw_arc(c, r, 0, TAU, 40, Color(1, 1, 1, 0.7), 2.5)
		var icon: String = b["icon"]
		var fs := int(r * 0.8)
		var sz := f.get_string_size(icon, HORIZONTAL_ALIGNMENT_LEFT, -1, fs)
		draw_string(f, c + Vector2(-sz.x * 0.5, sz.y * 0.3), icon, HORIZONTAL_ALIGNMENT_LEFT, -1, fs, Color(0.1, 0.08, 0.05) if k == "action" else Color(1, 1, 1))
		if k == "action" and action_label != "":
			var fs2 := int(20 * clampf(size.y / 900.0, 0.7, 1.5))
			var s2 := f.get_string_size(action_label, HORIZONTAL_ALIGNMENT_LEFT, -1, fs2)
			var p := c + Vector2(-s2.x * 0.5, -r - 14)
			draw_rect(Rect2(p + Vector2(-10, -s2.y), s2 + Vector2(20, 10)), Color(0, 0, 0, 0.45))
			draw_string(f, p, action_label, HORIZONTAL_ALIGNMENT_LEFT, -1, fs2, Color(1, 1, 1))
