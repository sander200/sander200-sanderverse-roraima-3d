extends CanvasLayer
## Interface: objetivo, bússola, minimapa, energia, prompt contextual, diálogo
## com retrato e efeito de digitação, escolhas, avisos, menus (título, pausa,
## ajustes, galeria/decisões) e tela final. Tudo dentro da área segura.

signal dialogue_finished
signal choice_made(index: int)
signal new_game
signal continue_game
signal resume
signal to_menu
signal settings_changed
signal replay_intro

const PortraitScript := preload("res://scripts/ui/Portrait.gd")
const TouchScript := preload("res://scripts/ui/TouchControls.gd")

var root: Control          # área segura
var theme_res: Theme
var obj_panel: PanelContainer
var obj_label: Label
var obj_title: Label
var compass: Control
var minimap: Control
var map_tex: ImageTexture
var stamina_bar: Control
var toast_box: VBoxContainer
var dlg_panel: PanelContainer
var dlg_name: Label
var dlg_text: RichTextLabel
var dlg_portrait: Control
var dlg_hint: Label
var choice_panel: PanelContainer
var choice_box: VBoxContainer
var choice_title: Label
var title_screen: Control
var pause_menu: Control
var settings_panel: Control
var journal_panel: Control
var end_card: Control
var fade: ColorRect
var _fade_tw: Tween
var touch: Control
var big_map: Control
var prompt_label: Label

var player: Node3D
var target_pos: Variant = null
var stamina := 1.0
var queue: Array = []
var typing := 0.0
var dlg_active := false
var choice_active := false
var map_rect := Rect2(-200, -200, 400, 400)
var dialogue_cb: Callable
var discovered_markers: Array = []   # [{pos: Vector2, kind: String, color: Color, pulse: float}]

func _ready() -> void:
	layer = 10
	process_mode = Node.PROCESS_MODE_ALWAYS
	_make_theme()
	root = Control.new(); root.name = "Safe"; root.theme = theme_res
	root.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(root)
	get_viewport().size_changed.connect(_apply_safe_area)
	_apply_safe_area()
	_build_hud()
	_build_dialogue()
	_build_choices()
	touch = TouchScript.new(); touch.name = "Touch"; root.add_child(touch)
	# Força controles de toque em mobile (Android/iOS) e web mobile
	touch.visible = true  # força controles sempre visíveis
	var is_mobile := OS.has_feature("mobile") or OS.has_feature("android") or OS.has_feature("web_android") or OS.has_feature("web_ios")
	if is_mobile:
		touch.mouse_filter = Control.MOUSE_FILTER_STOP
	fade = ColorRect.new(); fade.color = Color(0, 0, 0, 0); fade.mouse_filter = Control.MOUSE_FILTER_IGNORE
	fade.set_anchors_preset(Control.PRESET_FULL_RECT); add_child(fade)
	GameState.settings_changed.connect(_on_settings)
	_on_settings()

# ------------------------------------------------------------------ tema
func _make_theme() -> void:
	theme_res = Theme.new()
	var s: float = GameState.settings["text_scale"]
	theme_res.default_font_size = int(24 * s)
	var panel := StyleBoxFlat.new()
	panel.bg_color = Color(0.06, 0.09, 0.12, 0.78)
	panel.set_corner_radius_all(18); panel.set_content_margin_all(18)
	panel.border_color = Color(0.98, 0.84, 0.5, 0.55); panel.set_border_width_all(2)
	theme_res.set_stylebox("panel", "PanelContainer", panel)
	var btn := StyleBoxFlat.new()
	btn.bg_color = Color(0.98, 0.93, 0.82, 0.95); btn.set_corner_radius_all(16)
	btn.content_margin_left = 26; btn.content_margin_right = 26; btn.content_margin_top = 14; btn.content_margin_bottom = 14
	btn.shadow_color = Color(0, 0, 0, 0.35); btn.shadow_size = 6; btn.shadow_offset = Vector2(0, 3)
	var hov := btn.duplicate(); hov.bg_color = Color(1.0, 0.82, 0.42)
	var prs := btn.duplicate(); prs.bg_color = Color(0.95, 0.66, 0.28)
	var foc := btn.duplicate(); foc.bg_color = Color(1.0, 0.86, 0.5); foc.border_color = Color(0.2, 0.5, 0.9); foc.set_border_width_all(3)
	theme_res.set_stylebox("normal", "Button", btn)
	theme_res.set_stylebox("hover", "Button", hov)
	theme_res.set_stylebox("pressed", "Button", prs)
	theme_res.set_stylebox("focus", "Button", foc)
	theme_res.set_color("font_color", "Button", Color(0.16, 0.11, 0.06))
	theme_res.set_color("font_hover_color", "Button", Color(0.12, 0.08, 0.04))
	theme_res.set_color("font_pressed_color", "Button", Color(0.1, 0.06, 0.02))
	theme_res.set_color("font_focus_color", "Button", Color(0.1, 0.06, 0.02))
	theme_res.set_font_size("font_size", "Button", int(26 * s))
	theme_res.set_color("font_color", "Label", Color(0.98, 0.96, 0.9))
	theme_res.set_color("font_shadow_color", "Label", Color(0, 0, 0, 0.6))
	theme_res.set_constant("shadow_offset_x", "Label", 1); theme_res.set_constant("shadow_offset_y", "Label", 2)
	theme_res.set_color("default_color", "RichTextLabel", Color(0.98, 0.96, 0.9))
	theme_res.set_font_size("normal_font_size", "RichTextLabel", int(27 * s))
	theme_res.set_font_size("bold_font_size", "RichTextLabel", int(27 * s))

func _on_settings() -> void:
	var s: float = GameState.settings["text_scale"]
	theme_res.default_font_size = int(24 * s)
	theme_res.set_font_size("font_size", "Button", int(26 * s))
	theme_res.set_font_size("normal_font_size", "RichTextLabel", int(27 * s))
	if root: root.propagate_notification(Control.NOTIFICATION_THEME_CHANGED)

func _apply_safe_area() -> void:
	var vp := get_viewport().get_visible_rect().size
	var safe := DisplayServer.get_display_safe_area()
	var screen := Vector2(DisplayServer.screen_get_size())
	var m := Rect2(Vector2(24, 18), vp - Vector2(48, 36))
	if OS.has_feature("mobile") and screen.x > 0 and safe.size.x > 0:
		var sc := vp / screen
		var p := Vector2(safe.position) * sc
		var sz := Vector2(safe.size) * sc
		m = Rect2(p + Vector2(16, 12), sz - Vector2(32, 24))
	root.position = m.position; root.size = m.size

# ------------------------------------------------------------------ HUD
func _build_hud() -> void:
	obj_panel = PanelContainer.new(); obj_panel.position = Vector2(0, 0)
	obj_panel.custom_minimum_size = Vector2(420, 0)
	var vb := VBoxContainer.new(); obj_panel.add_child(vb)
	var t := Label.new(); obj_title = t; t.text = Content.t("objective").to_upper()
	t.add_theme_color_override("font_color", Color(1.0, 0.82, 0.4)); t.add_theme_font_size_override("font_size", 18)
	vb.add_child(t)
	obj_label = Label.new(); obj_label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	obj_label.custom_minimum_size = Vector2(380, 0)
	vb.add_child(obj_label)
	root.add_child(obj_panel)
	compass = Control.new(); compass.custom_minimum_size = Vector2(520, 46)
	compass.set_anchors_preset(Control.PRESET_CENTER_TOP); compass.position = Vector2(-260, 0); compass.size = Vector2(520, 46)
	compass.draw.connect(_draw_compass); compass.mouse_filter = Control.MOUSE_FILTER_IGNORE
	root.add_child(compass)
	minimap = Control.new(); minimap.size = Vector2(190, 190)
	minimap.set_anchors_preset(Control.PRESET_TOP_RIGHT); minimap.position = Vector2(-190 - 110, 0)
	minimap.draw.connect(_draw_minimap.bind(minimap, false)); minimap.mouse_filter = Control.MOUSE_FILTER_IGNORE
	root.add_child(minimap)
	stamina_bar = Control.new(); stamina_bar.size = Vector2(300, 18)
	stamina_bar.set_anchors_preset(Control.PRESET_CENTER_BOTTOM); stamina_bar.position = Vector2(-150, -60)
	stamina_bar.draw.connect(_draw_stamina); stamina_bar.mouse_filter = Control.MOUSE_FILTER_IGNORE
	root.add_child(stamina_bar)
	toast_box = VBoxContainer.new(); toast_box.set_anchors_preset(Control.PRESET_CENTER_TOP)
	toast_box.position = Vector2(-300, 70); toast_box.size = Vector2(600, 0); toast_box.mouse_filter = Control.MOUSE_FILTER_IGNORE
	toast_box.alignment = BoxContainer.ALIGNMENT_BEGIN
	root.add_child(toast_box)
	prompt_label = Label.new(); prompt_label.set_anchors_preset(Control.PRESET_CENTER_BOTTOM)
	prompt_label.position = Vector2(-300, -130); prompt_label.size = Vector2(600, 40)
	prompt_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	root.add_child(prompt_label)
	big_map = Control.new(); big_map.visible = false; big_map.set_anchors_preset(Control.PRESET_FULL_RECT)
	big_map.draw.connect(_draw_minimap.bind(big_map, true))
	big_map.gui_input.connect(func(e): if (e is InputEventMouseButton and e.pressed) or (e is InputEventScreenTouch and e.pressed): big_map.visible = false)
	root.add_child(big_map)

func set_map_image(img: Image) -> void:
	map_tex = ImageTexture.create_from_image(img)

func set_objective(text: String) -> void:
	obj_label.text = text
	obj_title.text = Content.t("objective").to_upper()
	var tw := create_tween()
	obj_panel.modulate = Color(1.6, 1.4, 0.9)
	tw.tween_property(obj_panel, "modulate", Color(1, 1, 1), 0.8)

func set_hud_visible(v: bool) -> void:
	for n in [obj_panel, compass, minimap, stamina_bar, prompt_label]:
		n.visible = v
	touch.visible = v  # força controles visíveis quando HUD está visível

func show_prompt(text: String) -> void:
	var key := "E" if not touch.visible else "✋"
	prompt_label.text = ("[%s]  %s" % [key, text]) if text != "" else ""
	touch.set_action(text)

func toast(text: String, secs := 3.5) -> void:
	var p := PanelContainer.new()
	var l := Label.new(); l.text = text; l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; l.custom_minimum_size = Vector2(560, 0)
	p.add_child(l); toast_box.add_child(p)
	p.modulate.a = 0.0
	var tw := create_tween()
	tw.tween_property(p, "modulate:a", 1.0, 0.25)
	tw.tween_interval(secs)
	tw.tween_property(p, "modulate:a", 0.0, 0.5)
	tw.tween_callback(p.queue_free)

func _process(delta: float) -> void:
	if compass.visible: compass.queue_redraw()
	if minimap.visible: minimap.queue_redraw()
	if big_map.visible: big_map.queue_redraw()
	stamina_bar.queue_redraw()
	if dlg_active and typing >= 0.0:
		typing += delta * 48.0
		dlg_text.visible_characters = int(typing)
		if dlg_text.visible_characters >= dlg_text.get_total_character_count():
			dlg_text.visible_characters = -1; typing = -1.0
			dlg_hint.visible = true

func _cam_yaw() -> float:
	var cam := get_viewport().get_camera_3d()
	if cam == null:
		return 0.0
	var f := -cam.global_transform.basis.z
	return atan2(f.x, -f.z)   # 0 = norte (-Z)

func _draw_compass() -> void:
	var w := compass.size.x; var h := compass.size.y
	compass.draw_rect(Rect2(0, 0, w, h), Color(0.05, 0.08, 0.1, 0.55))
	var yaw := _cam_yaw()
	var f := compass.get_theme_default_font()
	var marks := {"N": 0.0, "NE": PI * 0.25, "E": PI * 0.5, "SE": PI * 0.75, "S": PI, "SO": -PI * 0.75, "O": -PI * 0.5, "NO": -PI * 0.25}
	for k in marks:
		var a := wrapf(float(marks[k]) - yaw, -PI, PI)
		if absf(a) < 1.1:
			var x := w * 0.5 + a / 1.1 * w * 0.5
			var fs := 24 if k.length() == 1 else 16
			var col := Color(1.0, 0.45, 0.35) if k == "N" else Color(1, 1, 1, 0.9)
			var sz := f.get_string_size(k, HORIZONTAL_ALIGNMENT_LEFT, -1, fs)
			compass.draw_string(f, Vector2(x - sz.x * 0.5, h * 0.5 + sz.y * 0.32), k, HORIZONTAL_ALIGNMENT_LEFT, -1, fs, col)
	for i in 24:
		var a2 := wrapf(TAU * i / 24.0 - yaw, -PI, PI)
		if absf(a2) < 1.1:
			var x2 := w * 0.5 + a2 / 1.1 * w * 0.5
			compass.draw_line(Vector2(x2, h - 8), Vector2(x2, h - 2), Color(1, 1, 1, 0.5), 2.0)
	if player and target_pos != null:
		var tp: Vector3 = target_pos
		var d := tp - player.global_position
		var ta := atan2(d.x, -d.z)
		var a3 := clampf(wrapf(ta - yaw, -PI, PI), -1.1, 1.1)
		var x3 := w * 0.5 + a3 / 1.1 * w * 0.5
		var pts := PackedVector2Array([Vector2(x3, 4), Vector2(x3 - 9, -10), Vector2(x3 + 9, -10)])
		compass.draw_colored_polygon(PackedVector2Array([Vector2(x3, h - 4), Vector2(x3 - 10, h + 10), Vector2(x3 + 10, h + 10)]), Color(1.0, 0.8, 0.3))
		var dist := "%d m" % int(Vector2(d.x, d.z).length())
		compass.draw_string(f, Vector2(x3 - 20, h + 30), dist, HORIZONTAL_ALIGNMENT_LEFT, -1, 16, Color(1.0, 0.9, 0.6))
		pts.clear()
	compass.draw_line(Vector2(w * 0.5, 0), Vector2(w * 0.5, 6), Color(1, 1, 1), 2.0)

func _draw_minimap(c: Control, big: bool) -> void:
	var sz := c.size
	var rect: Rect2
	if big:
		var s := minf(sz.x, sz.y) * 0.92
		rect = Rect2((sz - Vector2(s, s)) * 0.5, Vector2(s, s))
		c.draw_rect(Rect2(Vector2.ZERO, sz), Color(0, 0, 0, 0.6))
	else:
		rect = Rect2(Vector2.ZERO, sz)
	var r := rect.size.x * 0.5
	var center := rect.position + rect.size * 0.5
	if not big:
		c.draw_circle(center, r + 4, Color(0.98, 0.9, 0.7, 0.9))
	if map_tex:
		if big:
			c.draw_texture_rect(map_tex, rect, false)
		else:
			# recorte circular real: polígono com UVs da região visível do mapa
			var view := 120.0
			var pp := Vector2(player.global_position.x, player.global_position.z) if player else Vector2.ZERO
			var pts := PackedVector2Array(); var uvs := PackedVector2Array()
			for k in 48:
				var a := TAU * k / 48.0
				var o := Vector2(cos(a), sin(a))
				pts.append(center + o * r)
				uvs.append((pp + o * view * 0.5 - map_rect.position) / map_rect.size)
			c.draw_polygon(pts, PackedColorArray([Color(1, 1, 1)]), uvs, map_tex)
	var to_px := func(w: Vector2) -> Vector2:
		if big:
			return rect.position + (w - map_rect.position) / map_rect.size * rect.size
		var pp2 := Vector2(player.global_position.x, player.global_position.z) if player else Vector2.ZERO
		return center + (w - pp2) / 120.0 * rect.size
	# Indicadores visuais de pontos de interesse descobertos por proximidade (flora rara, rochas icônicas, cachoeira, cristais)
	var now_s := Time.get_ticks_msec() * 0.001
	for dm in discovered_markers:
		var wpos: Vector2 = dm["pos"]
		var mpx: Vector2 = to_px.call(wpos)
		if not big and mpx.distance_to(center) > r - 8.0:
			continue
		var col: Color = dm["color"]
		var kind: String = dm["kind"]
		var pulse: float = float(dm.get("pulse", 0.0))
		if pulse > 0.01:
			var wave := fmod(now_s * 1.45, 1.0)
			var ring_r := 5.0 + wave * (10.0 + pulse * 6.0)
			c.draw_arc(mpx, ring_r, 0, TAU, 24, Color(col.r, col.g, col.b, (1.0 - wave) * (0.45 + pulse * 0.45)), 1.8)
		var sz_m := 7.0 if big else 5.5
		if kind == "flora":
			c.draw_circle(mpx, sz_m, col)
			c.draw_circle(mpx, sz_m * 0.42, Color(1.0, 0.98, 0.78))
		elif kind == "rocha":
			c.draw_colored_polygon(PackedVector2Array([mpx + Vector2(0, -sz_m), mpx + Vector2(sz_m, sz_m * 0.75), mpx + Vector2(-sz_m, sz_m * 0.75)]), col)
		elif kind == "cristal":
			c.draw_colored_polygon(PackedVector2Array([mpx + Vector2(0, -sz_m), mpx + Vector2(sz_m * 0.75, 0), mpx + Vector2(0, sz_m), mpx + Vector2(-sz_m * 0.75, 0)]), col)
		else:
			c.draw_circle(mpx, sz_m * 0.9, col)
		c.draw_arc(mpx, sz_m + 1.0, 0, TAU, 16, Color(0.06, 0.08, 0.1, 0.85), 1.4)
	if target_pos != null:
		var tp: Vector3 = target_pos
		var tpx: Vector2 = to_px.call(Vector2(tp.x, tp.z))
		if not big: tpx = center + (tpx - center).limit_length(r - 8)
		c.draw_circle(tpx, 9 if big else 7, Color(1.0, 0.75, 0.2))
		c.draw_arc(tpx, 13 if big else 10, 0, TAU, 24, Color(0.3, 0.15, 0.0), 2.0)
	if player:
		var p: Vector2 = to_px.call(Vector2(player.global_position.x, player.global_position.z))
		var yaw := _cam_yaw()
		var fwd := Vector2(sin(yaw), -cos(yaw))
		var side := Vector2(-fwd.y, fwd.x)
		var s2 := 12.0 if big else 9.0
		c.draw_colored_polygon(PackedVector2Array([p + fwd * s2, p - fwd * s2 * 0.6 + side * s2 * 0.7, p - fwd * s2 * 0.6 - side * s2 * 0.7]), Color(0.2, 0.55, 1.0))
	if not big:
		c.draw_arc(center, r, 0, TAU, 64, Color(0.3, 0.2, 0.1, 0.9), 3.0)
		var f := c.get_theme_default_font()
		c.draw_string(f, center + Vector2(-7, -r + 22), "N", HORIZONTAL_ALIGNMENT_LEFT, -1, 18, Color(1, 0.4, 0.3))

func _draw_stamina() -> void:
	if stamina >= 0.999:
		return
	var w := stamina_bar.size.x; var h := stamina_bar.size.y
	stamina_bar.draw_rect(Rect2(0, 0, w, h), Color(0, 0, 0, 0.45))
	var col := Color(0.45, 0.9, 0.4).lerp(Color(1.0, 0.3, 0.2), 1.0 - stamina)
	if stamina < 0.25 and int(Time.get_ticks_msec() / 200) % 2 == 0:
		col = Color(1, 0.9, 0.3)
	stamina_bar.draw_rect(Rect2(2, 2, (w - 4) * stamina, h - 4), col)

func set_stamina(v: float, m: float) -> void:
	stamina = v / m

# ------------------------------------------------------------------ diálogo
func _build_dialogue() -> void:
	dlg_panel = PanelContainer.new(); dlg_panel.visible = false
	dlg_panel.set_anchors_preset(Control.PRESET_BOTTOM_WIDE)
	dlg_panel.anchor_left = 0.08; dlg_panel.anchor_right = 0.92
	dlg_panel.offset_top = -230; dlg_panel.offset_bottom = -10
	var hb := HBoxContainer.new(); hb.add_theme_constant_override("separation", 22); dlg_panel.add_child(hb)
	dlg_portrait = PortraitScript.new(); dlg_portrait.custom_minimum_size = Vector2(170, 170)
	hb.add_child(dlg_portrait)
	var vb := VBoxContainer.new(); vb.size_flags_horizontal = Control.SIZE_EXPAND_FILL; hb.add_child(vb)
	dlg_name = Label.new(); dlg_name.add_theme_color_override("font_color", Color(1.0, 0.8, 0.38))
	dlg_name.add_theme_font_size_override("font_size", 26)
	vb.add_child(dlg_name)
	dlg_text = RichTextLabel.new(); dlg_text.fit_content = true; dlg_text.bbcode_enabled = false
	dlg_text.size_flags_vertical = Control.SIZE_EXPAND_FILL; dlg_text.scroll_active = false
	vb.add_child(dlg_text)
	dlg_hint = Label.new(); dlg_hint.text = "▼"; dlg_hint.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	vb.add_child(dlg_hint)
	dlg_panel.gui_input.connect(_on_dlg_input)
	root.add_child(dlg_panel)

func say(lines: Array, cb := Callable()) -> void:
	queue = lines.duplicate()
	dialogue_cb = cb
	dlg_active = true
	dlg_panel.visible = true
	set_hud_visible(false)
	_next_line()

func _next_line() -> void:
	if queue.is_empty():
		dlg_active = false
		dlg_panel.visible = false
		set_hud_visible(true)
		var cb := dialogue_cb
		dialogue_cb = Callable()
		dialogue_finished.emit()
		if cb.is_valid(): cb.call()
		return
	var line = queue.pop_front()
	var who := ""
	var txt := ""
	var voice := ""
	if typeof(line) == TYPE_DICTIONARY:
		who = str(line.get("who", ""))
		txt = str(line.get("text", ""))
		voice = str(line.get("voice", ""))
		if str(line.get("portrait", "")) != "":
			dlg_portrait.set_who(str(line["portrait"]))
		else:
			dlg_portrait.set_who(who)
	else:
		var arr: Array = line
		who = str(arr[0])
		txt = str(arr[2]) if GameState.lang == "pt" and arr.size() > 2 else str(arr[1])
		if GameState.lang == "en" and arr.size() > 3:
			txt = str(arr[3])
		dlg_portrait.set_who(who)
	dlg_name.text = who
	dlg_text.text = txt
	dlg_text.visible_characters = 0
	typing = 0.0
	dlg_hint.visible = false
	var scale := float(GameState.settings.get("subtitle_scale", 1.0))
	dlg_text.add_theme_font_size_override("normal_font_size", int(26 * scale))
	if voice != "":
		AudioManager.play_voice(voice)
	AudioManager.play_sfx("static" if who.begins_with("Radio") else "ui", -14.0 if not who.begins_with("Radio") else -10.0)

func advance_dialogue() -> void:
	if not dlg_active:
		return
	if typing >= 0.0:
		typing = -1.0; dlg_text.visible_characters = -1; dlg_hint.visible = true
	else:
		_next_line()

func _on_dlg_input(e: InputEvent) -> void:
	if (e is InputEventMouseButton and e.pressed and e.button_index == MOUSE_BUTTON_LEFT) or (e is InputEventScreenTouch and e.pressed):
		advance_dialogue()

# ------------------------------------------------------------------ escolhas
func _build_choices() -> void:
	choice_panel = PanelContainer.new(); choice_panel.visible = false
	choice_panel.set_anchors_preset(Control.PRESET_CENTER)
	var vb := VBoxContainer.new(); vb.add_theme_constant_override("separation", 16)
	choice_panel.add_child(vb)
	choice_title = Label.new(); choice_title.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	choice_title.custom_minimum_size = Vector2(760, 0); choice_title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	vb.add_child(choice_title)
	choice_box = VBoxContainer.new(); choice_box.add_theme_constant_override("separation", 14)
	vb.add_child(choice_box)
	root.add_child(choice_panel)

func choose(dec: Dictionary, cb: Callable) -> void:
	choice_active = true
	set_hud_visible(false)
	for c in choice_box.get_children(): c.queue_free()
	var who: String = dec.get("who", "")
	choice_title.text = ("%s\n\n" % who if who != "" else "") + Content.tr_dict(dec)
	var opts: Array = dec["options"]
	for i in opts.size():
		var b := Button.new(); b.text = Content.tr_dict(opts[i])
		b.custom_minimum_size = Vector2(760, 76)
		b.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		var idx := i
		b.pressed.connect(func():
			choice_panel.visible = false; choice_active = false
			set_hud_visible(true)
			AudioManager.play_sfx("decision", -4.0)
			toast(Content.t("decision_toast"), 2.6)
			choice_made.emit(idx)
			cb.call(idx))
		choice_box.add_child(b)
	choice_panel.visible = true
	await get_tree().process_frame
	choice_panel.reset_size()
	choice_panel.position = (root.size - choice_panel.size) * 0.5
	(choice_box.get_child(0) as Button).grab_focus()

func choose_raw(title: String, options: Array, cb: Callable) -> void:
	choice_active = true
	set_hud_visible(false)
	for c in choice_box.get_children():
		c.queue_free()
	choice_title.text = title
	for i in options.size():
		var opt: Dictionary = options[i]
		var b := Button.new()
		b.text = str(opt.get("label", ""))
		b.custom_minimum_size = Vector2(760, 76)
		b.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		var idx := i
		b.pressed.connect(func():
			choice_panel.visible = false
			choice_active = false
			set_hud_visible(true)
			AudioManager.play_sfx("decision", -4.0)
			choice_made.emit(idx)
			cb.call(idx))
		choice_box.add_child(b)
	choice_panel.visible = true
	await get_tree().process_frame
	choice_panel.reset_size()
	choice_panel.position = (root.size - choice_panel.size) * 0.5
	if choice_box.get_child_count() > 0:
		(choice_box.get_child(0) as Button).grab_focus()

# ------------------------------------------------------------------ menus
func _menu_panel(title: String) -> Array:
	var bg := ColorRect.new(); bg.color = Color(0.02, 0.04, 0.06, 0.55); bg.set_anchors_preset(Control.PRESET_FULL_RECT)
	var cc := CenterContainer.new(); cc.set_anchors_preset(Control.PRESET_FULL_RECT); bg.add_child(cc)
	var p := PanelContainer.new(); cc.add_child(p)
	var vb := VBoxContainer.new(); vb.add_theme_constant_override("separation", 14); p.add_child(vb)
	if title != "":
		var l := Label.new(); l.text = title; l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		l.add_theme_font_size_override("font_size", 34); l.add_theme_color_override("font_color", Color(1.0, 0.82, 0.42))
		vb.add_child(l)
	root.add_child(bg)
	return [bg, vb]

func _btn(parent: Control, text: String, cb: Callable) -> Button:
	var b := Button.new(); b.text = text; b.custom_minimum_size = Vector2(460, 70)
	b.pressed.connect(func(): AudioManager.play_sfx("ui", -8.0); cb.call())
	parent.add_child(b)
	return b

func show_title() -> void:
	if title_screen: title_screen.queue_free()
	set_hud_visible(false)
	title_screen = Control.new(); title_screen.set_anchors_preset(Control.PRESET_FULL_RECT)
	root.add_child(title_screen)
	var grad := TextureRect.new()
	grad.position = -root.position; grad.size = get_viewport().get_visible_rect().size
	var gt := GradientTexture2D.new(); var g := Gradient.new()
	g.set_color(0, Color(0.02, 0.05, 0.1, 0.0)); g.set_color(1, Color(0.02, 0.05, 0.1, 0.75))
	gt.gradient = g; gt.fill_from = Vector2(0.5, 0.0); gt.fill_to = Vector2(0.5, 1.0)
	grad.texture = gt; grad.stretch_mode = TextureRect.STRETCH_SCALE; grad.mouse_filter = Control.MOUSE_FILTER_IGNORE
	title_screen.add_child(grad)
	var vb := VBoxContainer.new(); vb.set_anchors_preset(Control.PRESET_CENTER_LEFT)
	vb.position = Vector2(40, -260); vb.add_theme_constant_override("separation", 14)
	title_screen.add_child(vb)
	var l1 := Label.new(); l1.text = "SANDERVERSE"; l1.add_theme_font_size_override("font_size", 86)
	l1.add_theme_color_override("font_color", Color(1.0, 0.86, 0.45)); l1.add_theme_constant_override("outline_size", 12)
	l1.add_theme_color_override("font_outline_color", Color(0.25, 0.12, 0.05))
	vb.add_child(l1)
	var l2 := Label.new(); l2.text = "Aventuras Monte Roraima"; l2.add_theme_font_size_override("font_size", 40)
	l2.add_theme_constant_override("outline_size", 8); l2.add_theme_color_override("font_outline_color", Color(0.05, 0.1, 0.15))
	vb.add_child(l2)
	var l3 := Label.new(); l3.text = Content.tr_dict(Content.SUBTITLE); l3.add_theme_font_size_override("font_size", 26)
	l3.add_theme_color_override("font_color", Color(0.75, 0.95, 1.0))
	vb.add_child(l3)
	var sp := Control.new(); sp.custom_minimum_size = Vector2(0, 26); vb.add_child(sp)
	var first: Button
	if GameState.has_save():
		first = _btn(vb, Content.t("continue"), func(): _close_title(); continue_game.emit())
	var nb := _btn(vb, Content.t("new"), func(): _close_title(); new_game.emit())
	if first == null: first = nb
	_btn(vb, _lang_label(), func():
		GameState.cycle_lang(); show_title())
	_btn(vb, Content.t("settings"), func(): show_settings())
	if ResourceLoader.exists("res://assets/intro/sanderverse_intro.ogv"):
		var intro_lbl := "🎬 Rever Intro" if GameState.lang == "pt" else "🎬 Ver Intro"
		_btn(vb, intro_lbl, func(): _close_title(); replay_intro.emit())
	var hint := Label.new(); hint.text = Content.t("controls"); hint.add_theme_font_size_override("font_size", 17)
	hint.set_anchors_preset(Control.PRESET_BOTTOM_WIDE); hint.position.y = -34; hint.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	hint.visible = not touch.visible
	title_screen.add_child(hint)
	first.grab_focus()

func _close_title() -> void:
	if title_screen:
		title_screen.queue_free(); title_screen = null

func toggle_pause(open: bool) -> void:
	if pause_menu:
		pause_menu.queue_free(); pause_menu = null
	if not open:
		return
	var r := _menu_panel(Content.t("pause"))
	pause_menu = r[0]
	var vb: VBoxContainer = r[1]
	var b := _btn(vb, Content.t("resume"), func(): resume.emit())
	_btn(vb, Content.t("gallery") + " · " + Content.t("decisions"), func(): show_journal())
	_btn(vb, Content.t("settings"), func(): show_settings())
	_btn(vb, _lang_label(), func():
		GameState.cycle_lang(); settings_changed.emit(); toggle_pause(true))
	_btn(vb, Content.t("menu"), func(): to_menu.emit())
	b.grab_focus()

func show_settings() -> void:
	if settings_panel: settings_panel.queue_free()
	var r := _menu_panel(Content.t("settings"))
	settings_panel = r[0]
	var vb: VBoxContainer = r[1]
	var add_slider := func(label: String, key: String, mn: float, mx: float, st: float):
		var hb := HBoxContainer.new(); hb.add_theme_constant_override("separation", 16)
		var l := Label.new(); l.text = label; l.custom_minimum_size = Vector2(330, 0); hb.add_child(l)
		var s := HSlider.new(); s.min_value = mn; s.max_value = mx; s.step = st; s.value = float(GameState.settings[key])
		s.custom_minimum_size = Vector2(300, 48)
		s.value_changed.connect(func(v): GameState.set_setting(key, v))
		hb.add_child(s); vb.add_child(hb)
	var add_check := func(label: String, key: String):
		var c := CheckButton.new(); c.text = label; c.button_pressed = bool(GameState.settings[key])
		c.toggled.connect(func(v): GameState.set_setting(key, v))
		vb.add_child(c)
	add_slider.call(Content.t("sensitivity"), "sensitivity", 0.3, 2.5, 0.05)
	add_check.call(Content.t("invert"), "invert_y")
	add_slider.call(Content.t("deadzone"), "deadzone", 0.0, 0.45, 0.01)
	add_slider.call(Content.t("textsize"), "text_scale", 0.8, 1.5, 0.05)
	add_check.call(Content.t("vibration"), "vibration")
	add_check.call(Content.t("reduce_motion"), "reduce_motion")
	add_slider.call("Música / Music", "volume_music", 0.0, 1.0, 0.05)
	add_slider.call("Ambiente", "volume_ambience", 0.0, 1.0, 0.05)
	add_slider.call("SFX", "volume_sfx", 0.0, 1.0, 0.05)
	add_slider.call("Voz", "volume_voice", 0.0, 1.0, 0.05)
	var q := OptionButton.new()
	for o in ["baixo", "medio", "alto"]: q.add_item(o)
	q.selected = ["baixo", "medio", "alto"].find(GameState.settings["quality"])
	q.item_selected.connect(func(i): GameState.set_setting("quality", ["baixo", "medio", "alto"][i]); toast("↻ " + Content.t("quality")))
	var hq := HBoxContainer.new(); var lq := Label.new(); lq.text = Content.t("quality"); lq.custom_minimum_size = Vector2(330, 0)
	hq.add_child(lq); hq.add_child(q); vb.add_child(hq)
	var lang_btn := OptionButton.new()
	for pair in [["pt", "Português"], ["es", "Español"], ["en", "English"]]:
		lang_btn.add_item(pair[1])
	lang_btn.selected = ["pt", "es", "en"].find(GameState.lang)
	lang_btn.item_selected.connect(func(i):
		GameState.lang = ["pt", "es", "en"][i]
		GameState.save_settings())
	var hl := HBoxContainer.new()
	var ll := Label.new()
	ll.text = I18n.tx("ui.lang", "Idioma")
	ll.custom_minimum_size = Vector2(330, 0)
	hl.add_child(ll)
	hl.add_child(lang_btn)
	vb.add_child(hl)
	var ctrl := OptionButton.new()
	for pair2 in [["auto", "auto"], ["touch", "touch"], ["keys", "keys"]]:
		ctrl.add_item(pair2[0])
	var modes := ["auto", "touch", "keys"]
	ctrl.selected = maxi(0, modes.find(str(GameState.settings.get("controls", "auto"))))
	ctrl.item_selected.connect(func(i):
		GameState.set_setting("controls", modes[i])
		touch.visible = _touch_enabled())
	var hc := HBoxContainer.new()
	var lc := Label.new()
	lc.text = I18n.tx("ui.ctrl", "Controles")
	lc.custom_minimum_size = Vector2(330, 0)
	hc.add_child(lc)
	hc.add_child(ctrl)
	vb.add_child(hc)
	_btn(vb, I18n.tx("ui.replay", "Rever introdução"), func():
		settings_panel.queue_free(); settings_panel = null
		replay_intro.emit())
	_btn(vb, I18n.tx("ui.rights", "Direitos"), func(): show_rights())
	var danger := Label.new()
	danger.text = I18n.tx("ui.danger", "Zona de perigo")
	danger.add_theme_color_override("font_color", Color(0.95, 0.45, 0.35))
	vb.add_child(danger)
	var help := Label.new()
	help.text = I18n.plain(I18n.tx("ui.deleteHelp", "")) + "\n" + I18n.plain(I18n.tx("ui.localOnly", ""))
	help.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	help.custom_minimum_size = Vector2(760, 0)
	vb.add_child(help)
	var wipe_box := VBoxContainer.new()
	wipe_box.visible = false
	var hint := Label.new()
	hint.text = I18n.tx("ui.deleteType", "")
	hint.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	hint.custom_minimum_size = Vector2(760, 0)
	wipe_box.add_child(hint)
	var word := LineEdit.new()
	word.placeholder_text = I18n.tx("ui.deleteWord", "APAGAR")
	word.custom_minimum_size = Vector2(420, 56)
	wipe_box.add_child(word)
	var go := Button.new()
	go.text = I18n.tx("ui.delete", "Apagar")
	go.pressed.connect(func():
		if word.text.strip_edges() != I18n.tx("ui.deleteWord", "APAGAR"):
			toast(I18n.tx("ui.deleteType", ""), 2.4)
			return
		GameState.wipe_all_local()
		settings_panel.queue_free()
		settings_panel = null
		get_tree().reload_current_scene())
	wipe_box.add_child(go)
	vb.add_child(wipe_box)
	_btn(vb, I18n.tx("ui.delete", "Apagar dados locais"), func(): wipe_box.visible = true)
	var scroll_parent := vb.get_parent()
	if scroll_parent is PanelContainer:
		var scroll := ScrollContainer.new()
		scroll.custom_minimum_size = Vector2(860, mini(760.0, root.size.y * 0.82))
		vb.reparent(scroll)
		scroll_parent.add_child(scroll)
	var back := _btn(vb, I18n.tx("ui.close", "OK"), func(): settings_panel.queue_free(); settings_panel = null; settings_changed.emit())
	back.grab_focus()

func _lang_label() -> String:
	var names := {"pt": "Português", "es": "Español", "en": "English"}
	return I18n.tx("ui.lang", "Idioma") + ": " + str(names.get(GameState.lang, GameState.lang))

func _touch_enabled() -> bool:
	var mode := str(GameState.settings.get("controls", "auto"))
	if mode == "keys":
		return false
	return true

func show_rights() -> void:
	if settings_panel:
		settings_panel.queue_free()
		settings_panel = null
	var r := _menu_panel(I18n.tx("ui.rightsTitle", "Direitos"))
	settings_panel = r[0]
	var vb: VBoxContainer = r[1]
	var body := Label.new()
	body.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	body.custom_minimum_size = Vector2(780, 0)
	body.text = "© 2026 Beisander Lameda (Sander) — Sanderverse. Todos os direitos reservados.\n© 2026 Beisander Lameda (Sander) — Sanderverse. All rights reserved.\n\nO jogo, a história, os personagens, o logo, a arte e a música “Sanderverse remast3r (Remix)” são de Beisander Lameda (Sander).\n\n" + I18n.tx("ui.tribute", "") + "\n\n" + I18n.tx("ui.tech", "Tecnologia") + "\nGodot Engine — MIT\nThree.js, Vite, Capacitor, TypeScript, Fontsource — ver LICENSES.md\n\n" + I18n.tx("ui.localOnly", "")
	vb.add_child(body)
	_btn(vb, I18n.tx("ui.close", "Fechar"), func():
		settings_panel.queue_free()
		settings_panel = null)

func show_journal() -> void:
	if journal_panel: journal_panel.queue_free()
	var r := _menu_panel(Content.t("gallery"))
	journal_panel = r[0]
	var vb: VBoxContainer = r[1]
	var gal: Array = GameState.data["gallery"]
	for g in Content.GALLERY:
		var l := Label.new()
		var got: bool = gal.has(g["id"])
		l.text = ("📷 " if got else "· ") + (Content.tr_dict(g) if got else "?????")
		l.add_theme_color_override("font_color", Color(1, 1, 1) if got else Color(0.6, 0.6, 0.6))
		vb.add_child(l)
	var l2 := Label.new(); l2.text = "\n" + Content.t("decisions"); l2.add_theme_color_override("font_color", Color(1.0, 0.82, 0.42)); vb.add_child(l2)
	for c in GameState.data["choices"]:
		var l3 := Label.new(); l3.text = "• " + str(c.get("label", "")); vb.add_child(l3)
	var l4 := Label.new(); l4.text = "\n" + Content.t("inventory") + ": " + ", ".join(PackedStringArray((GameState.data["inventory"] as Dictionary).keys().filter(func(k): return int(GameState.data["inventory"][k]) > 0)))
	vb.add_child(l4)
	var b := _btn(vb, "OK", func(): journal_panel.queue_free(); journal_panel = null)
	b.grab_focus()

func show_end(ending_text: String, extra: String) -> void:
	set_hud_visible(false)
	var r := _menu_panel(Content.t("chapter_complete"))
	end_card = r[0]
	var vb: VBoxContainer = r[1]
	var l := Label.new(); l.text = ending_text; l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	l.custom_minimum_size = Vector2(760, 0); l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; vb.add_child(l)
	if extra != "":
		var le := Label.new(); le.text = extra; le.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART; le.custom_minimum_size = Vector2(760, 0)
		le.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; le.add_theme_color_override("font_color", Color(0.75, 0.9, 1.0)); vb.add_child(le)
	var tbc := Label.new(); tbc.text = Content.t("tbc"); tbc.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	tbc.add_theme_font_size_override("font_size", 38); tbc.add_theme_color_override("font_color", Color(1.0, 0.82, 0.42)); vb.add_child(tbc)
	var l2 := Label.new(); l2.text = Content.t("your_choices"); vb.add_child(l2)
	for c in GameState.data["choices"]:
		var l3 := Label.new(); l3.text = "• " + str(c.get("label", "")); vb.add_child(l3)
	var b := _btn(vb, Content.t("keep"), func(): end_card.queue_free(); end_card = null; set_hud_visible(true); resume.emit())
	_btn(vb, Content.t("menu"), func(): to_menu.emit())
	b.grab_focus()

func fade_to(a: float, t := 0.6) -> void:
	if _fade_tw and _fade_tw.is_running():
		_fade_tw.kill()
	if t <= 0.0:
		fade.color.a = a
		return
	_fade_tw = create_tween().set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT)
	_fade_tw.tween_property(fade, "color:a", a, t)
	await _fade_tw.finished

func any_menu_open() -> bool:
	return title_screen != null or pause_menu != null or settings_panel != null or journal_panel != null or end_card != null
