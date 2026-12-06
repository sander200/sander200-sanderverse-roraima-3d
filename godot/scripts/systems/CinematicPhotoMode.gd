extends Node
class_name CinematicPhotoMode
## Modo Foto Cinematográfico — Sanderverse: Aventuras en Roraima (Godot 4.5 Forward+)
## Controles de cámara profesional sobre CameraAttributesPractical + shader de gradación:
##   - Profundidad de campo (DOF ON/OFF)
##   - Apertura real (f/1.4 a f/16) mapeada al desenfoque bokeh y plano de nitidez
##   - Enfoque manual (1.5 m a 180 m) + Autoenfoque (AF) por raycast al centro del encuadre
##   - Distancia focal / lente (24 mm a 105 mm)
##   - Control en vivo de la hora 24h (conectado a DayNightCycle24h)
##   - Filtros de color: Natural, Telenovela, Cine Documental, Atardecer Roraima y Bruma Kerepakupai
##   - Captura PNG en user://photos/ con tecla [C] | Activar/Salir con tecla [P]

const GradeShader := preload("res://shaders/photo_grade.gdshader")

const FILTERS := [
	{
		"id": "natural", "name": "Natural",
		"tint": Vector3(1.0, 1.0, 1.0), "sunset": Vector3(0.0, 0.0, 0.0), "shadow": Vector3(0.0, 0.0, 0.0),
		"sat": 1.02, "contrast": 1.04, "sharpness": 0.25, "clarity": 0.15, "polarize": 0.08, "mono": 0.0,
		"vig": 0.14, "glow": 0.0, "grain": 0.0,
	},
	{
		"id": "polarizador_cpl", "name": "Polarizador CPL",
		"tint": Vector3(0.99, 1.01, 1.03), "sunset": Vector3(0.06, 0.04, 0.0), "shadow": Vector3(-0.015, 0.01, 0.025),
		"sat": 1.15, "contrast": 1.18, "sharpness": 0.62, "clarity": 0.44, "polarize": 0.82, "mono": 0.0,
		"vig": 0.24, "glow": 0.0, "grain": 0.0,
	},
	{
		"id": "zeiss_geologico", "name": "Zeiss Geológico",
		"tint": Vector3(1.03, 1.01, 0.98), "sunset": Vector3(0.08, 0.04, 0.01), "shadow": Vector3(-0.018, 0.008, 0.024),
		"sat": 1.08, "contrast": 1.24, "sharpness": 0.86, "clarity": 0.64, "polarize": 0.38, "mono": 0.0,
		"vig": 0.28, "glow": 0.0, "grain": 0.012,
	},
	{
		"id": "velvia_tepuy", "name": "Velvia 50 Tepuy",
		"tint": Vector3(1.04, 1.01, 0.99), "sunset": Vector3(0.14, 0.05, 0.03), "shadow": Vector3(-0.025, 0.01, 0.032),
		"sat": 1.28, "contrast": 1.26, "sharpness": 0.66, "clarity": 0.48, "polarize": 0.56, "mono": 0.0,
		"vig": 0.30, "glow": 0.0, "grain": 0.016,
	},
	{
		"id": "kodachrome_64", "name": "Kodachrome 64",
		"tint": Vector3(1.07, 1.0, 0.91), "sunset": Vector3(0.14, 0.07, 0.01), "shadow": Vector3(0.02, 0.005, -0.015),
		"sat": 1.14, "contrast": 1.22, "sharpness": 0.56, "clarity": 0.40, "polarize": 0.26, "mono": 0.0,
		"vig": 0.34, "glow": 0.0, "grain": 0.028,
	},
	{
		"id": "leica_monocromo", "name": "Leica P&B",
		"tint": Vector3(1.01, 1.0, 0.98), "sunset": Vector3(0.02, 0.02, 0.01), "shadow": Vector3(-0.01, -0.008, -0.005),
		"sat": 0.0, "contrast": 1.38, "sharpness": 0.92, "clarity": 0.74, "polarize": 0.58, "mono": 1.0,
		"vig": 0.38, "glow": 0.0, "grain": 0.034,
	},
	{
		"id": "documental", "name": "Cine Documental",
		"tint": Vector3(0.97, 1.02, 1.03), "sunset": Vector3(0.08, 0.04, 0.0), "shadow": Vector3(-0.035, 0.015, 0.05),
		"sat": 0.94, "contrast": 1.20, "sharpness": 0.48, "clarity": 0.36, "polarize": 0.24, "mono": 0.0,
		"vig": 0.32, "glow": 0.03, "grain": 0.038,
	},
	{
		"id": "telenovela", "name": "Telenovela",
		"tint": Vector3(1.14, 1.02, 0.88), "sunset": Vector3(0.24, 0.14, 0.06), "shadow": Vector3(0.05, 0.02, -0.01),
		"sat": 1.24, "contrast": 0.94, "sharpness": 0.0, "clarity": 0.0, "polarize": 0.0, "mono": 0.0,
		"vig": 0.24, "glow": 0.44, "grain": 0.012,
	},
	{
		"id": "atardecer", "name": "Atardecer Roraima",
		"tint": Vector3(1.16, 0.93, 0.78), "sunset": Vector3(0.26, 0.07, 0.10), "shadow": Vector3(0.02, 0.0, -0.02),
		"sat": 1.22, "contrast": 1.16, "sharpness": 0.48, "clarity": 0.34, "polarize": 0.30, "mono": 0.0,
		"vig": 0.32, "glow": 0.10, "grain": 0.015,
	},
]

var active := false
var dof_enabled := true
var f_stop := 2.8
var focus_distance := 22.0
var focal_mm := 35.0
var sharpness_val := 0.25
var contrast_val := 1.04
var letterbox := false
var active_filter_idx := 0
var _saved_fov := 52.0
var _prev_cycle_paused := false

var cam: Camera3D
var day_cycle: DayNightCycle24h
var cam_attrs: CameraAttributesPractical

var _grade_layer: CanvasLayer
var _grade_rect: ColorRect
var _grade_mat: ShaderMaterial
var _hud_layer: CanvasLayer
var _dock: PanelContainer
var _lbl_aperture: Label
var _lbl_focus: Label
var _lbl_lens: Label
var _lbl_sharpness: Label
var _lbl_contrast: Label
var _lbl_hour: Label
var _lbl_status: Label
var _sl_focus: HSlider
var _sl_sharpness: HSlider
var _sl_contrast: HSlider
var _sl_hour: HSlider
var _btn_dof: Button
var _btn_scope: Button
var _filter_buttons: Array[Button] = []

func _ready() -> void:
	cam_attrs = CameraAttributesPractical.new()
	cam_attrs.dof_blur_far_enabled = true
	cam_attrs.dof_blur_near_enabled = true
	cam_attrs.dof_blur_amount = 0.16
	_build_overlay_and_ui()
	_apply_filter(0)
	set_active(false)

func bind_targets(camera: Camera3D, cycle: DayNightCycle24h) -> void:
	cam = camera
	day_cycle = cycle
	if cam != null:
		_saved_fov = cam.fov

func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventKey and event.pressed and not event.echo:
		if event.keycode == KEY_P:
			set_active(not active)
		elif active and event.keycode == KEY_C:
			capture_screenshot()

func set_active(on: bool) -> void:
	active = on
	if cam == null:
		cam = get_viewport().get_camera_3d()
	if _grade_layer != null:
		_grade_layer.visible = on
	if _hud_layer != null:
		_hud_layer.visible = on

	if cam != null:
		if on:
			_saved_fov = cam.fov
			cam.attributes = cam_attrs
			_apply_camera_optics()
		else:
			cam.attributes = null
			cam.fov = _saved_fov

	if day_cycle != null:
		if on:
			_prev_cycle_paused = day_cycle.paused
			day_cycle.paused = true
			if _sl_hour != null:
				_sl_hour.set_value_no_signal(day_cycle.current_hour)
				_lbl_hour.text = day_cycle.get_clock_string()
		else:
			day_cycle.paused = _prev_cycle_paused

func _apply_camera_optics() -> void:
	if cam == null: return
	# Mapeo óptico de lente 35mm full-frame (24mm..105mm)
	var vfov_rad := 2.0 * atan(24.0 / (2.0 * focal_mm))
	cam.fov = clampf(rad_to_deg(vfov_rad) * 1.45, 20.0, 74.0)

	# Mapeo físico f/1.4 (bokeh profundo) .. f/16 (todo nítido)
	var blur_norm := pow(clampf((16.0 - f_stop) / (16.0 - 1.4), 0.0, 1.0), 1.5)
	var use_dof := dof_enabled and blur_norm > 0.015
	cam_attrs.dof_blur_far_enabled = use_dof
	cam_attrs.dof_blur_near_enabled = use_dof
	cam_attrs.dof_blur_amount = lerpf(0.01, 0.28, blur_norm)
	var depth_band := lerpf(2.2, 26.0, 1.0 - blur_norm)
	cam_attrs.dof_blur_far_distance = focus_distance + depth_band * 0.5
	cam_attrs.dof_blur_far_transition = depth_band
	cam_attrs.dof_blur_near_distance = maxf(0.5, focus_distance - depth_band * 0.45)
	cam_attrs.dof_blur_near_transition = maxf(0.8, depth_band * 0.65)

func _apply_filter(idx: int) -> void:
	active_filter_idx = clampi(idx, 0, FILTERS.size() - 1)
	var f: Dictionary = FILTERS[active_filter_idx]
	sharpness_val = float(f["sharpness"])
	contrast_val = float(f["contrast"])
	if _sl_sharpness != null:
		_sl_sharpness.set_value_no_signal(sharpness_val)
		_lbl_sharpness.text = "%d%%" % int(round(sharpness_val * 100.0))
	if _sl_contrast != null:
		_sl_contrast.set_value_no_signal(contrast_val)
		_lbl_contrast.text = "%d%%" % int(round(contrast_val * 100.0))
	_sync_grade_uniforms()
	for i in _filter_buttons.size():
		_filter_buttons[i].button_pressed = (i == active_filter_idx)

func _sync_grade_uniforms() -> void:
	var f: Dictionary = FILTERS[active_filter_idx]
	_grade_mat.set_shader_parameter("tint", f["tint"])
	_grade_mat.set_shader_parameter("sunset_glow", f["sunset"])
	_grade_mat.set_shader_parameter("shadow_tint", f["shadow"])
	_grade_mat.set_shader_parameter("saturation", f["sat"])
	_grade_mat.set_shader_parameter("contrast", contrast_val)
	_grade_mat.set_shader_parameter("sharpness", sharpness_val)
	var clarity_boost := maxf(0.0, sharpness_val - float(f["sharpness"])) * 0.35
	_grade_mat.set_shader_parameter("clarity", clampf(float(f["clarity"]) + clarity_boost, 0.0, 1.0))
	_grade_mat.set_shader_parameter("polarize", f["polarize"])
	_grade_mat.set_shader_parameter("monochrome", f["mono"])
	_grade_mat.set_shader_parameter("vignette", f["vig"])
	_grade_mat.set_shader_parameter("dream_glow", f["glow"])
	_grade_mat.set_shader_parameter("grain", f["grain"])
	_grade_mat.set_shader_parameter("letterbox", 1.0 if letterbox else 0.0)

func _autofocus_center() -> void:
	if cam == null: return
	var world := cam.get_world_3d()
	if world == null: return
	var from := cam.global_position
	var to := from - cam.global_transform.basis.z * 180.0
	var query := PhysicsRayQueryParameters3D.create(from, to)
	var hit := world.direct_space_state.intersect_ray(query)
	var d := from.distance_to(hit["position"]) if not hit.is_empty() else from.distance_to(Vector3(0.0, 18.0, -48.0))
	focus_distance = clampf(d, 1.5, 180.0)
	_sl_focus.set_value_no_signal(focus_distance)
	_lbl_focus.text = "%.1f m" % focus_distance
	_apply_camera_optics()

func capture_screenshot() -> void:
	if _hud_layer != null:
		_hud_layer.visible = false
	await RenderingServer.frame_post_draw
	var img := get_viewport().get_texture().get_image()
	DirAccess.make_dir_recursive_absolute("user://photos")
	var fname := "user://photos/roraima_%s_%d.png" % [FILTERS[active_filter_idx]["id"], Time.get_unix_time_from_system()]
	img.save_png(fname)
	if _hud_layer != null:
		_hud_layer.visible = active
	if _lbl_status != null:
		_lbl_status.text = "Captura guardada: %s (%s · f/%.1f)" % [fname, FILTERS[active_filter_idx]["name"], f_stop]

func _build_overlay_and_ui() -> void:
	# Capa 1: Shader post-proceso de gradación de color (se incluye en las capturas PNG)
	_grade_layer = CanvasLayer.new()
	_grade_layer.name = "PhotoGradeLayer"
	_grade_layer.layer = 5
	add_child(_grade_layer)

	_grade_mat = ShaderMaterial.new()
	_grade_mat.shader = GradeShader
	_grade_rect = ColorRect.new()
	_grade_rect.set_anchors_preset(Control.PRESET_FULL_RECT)
	_grade_rect.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_grade_rect.material = _grade_mat
	_grade_layer.add_child(_grade_rect)

	# Capa 2: Dock inferior cinematográfico (se oculta al capturar PNG)
	_hud_layer = CanvasLayer.new()
	_hud_layer.name = "PhotoHudLayer"
	_hud_layer.layer = 10
	add_child(_hud_layer)

	_dock = PanelContainer.new()
	_dock.set_anchors_preset(Control.PRESET_BOTTOM_WIDE)
	_dock.offset_left = 40
	_dock.offset_right = -40
	_dock.offset_top = -205
	_dock.offset_bottom = -16
	_hud_layer.add_child(_dock)

	var vbox := VBoxContainer.new()
	vbox.add_theme_constant_override("separation", 8)
	_dock.add_child(vbox)

	# Fila 1: Interruptores ópticos + acciones
	var top_row := HBoxContainer.new()
	top_row.add_theme_constant_override("separation", 8)
	vbox.add_child(top_row)

	_btn_dof = Button.new()
	_btn_dof.text = "DOF: ON"
	_btn_dof.toggle_mode = true
	_btn_dof.button_pressed = true
	_btn_dof.toggled.connect(func(v: bool):
		dof_enabled = v
		_btn_dof.text = "DOF: ON" if v else "DOF: OFF"
		_apply_camera_optics()
	)
	top_row.add_child(_btn_dof)

	var btn_af := Button.new()
	btn_af.text = "AF Centro"
	btn_af.pressed.connect(_autofocus_center)
	top_row.add_child(btn_af)

	_btn_scope = Button.new()
	_btn_scope.text = "2.39:1"
	_btn_scope.toggle_mode = true
	_btn_scope.toggled.connect(func(v: bool):
		letterbox = v
		_grade_mat.set_shader_parameter("letterbox", 1.0 if v else 0.0)
	)
	top_row.add_child(_btn_scope)

	var spacer := Control.new()
	spacer.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	top_row.add_child(spacer)

	var btn_snap := Button.new()
	btn_snap.text = "Capturar PNG (C)"
	btn_snap.pressed.connect(capture_screenshot)
	top_row.add_child(btn_snap)

	var btn_exit := Button.new()
	btn_exit.text = "Salir (P)"
	btn_exit.pressed.connect(func(): set_active(false))
	top_row.add_child(btn_exit)

	# Fila 2: Sliders de Apertura, Enfoque Manual, Lente y Hora 24h
	var sliders_row := HBoxContainer.new()
	sliders_row.add_theme_constant_override("separation", 14)
	vbox.add_child(sliders_row)

	_lbl_aperture = _add_slider(sliders_row, "Apertura", 1.4, 16.0, 0.2, f_stop, "f/2.8", func(v: float):
		f_stop = v
		_lbl_aperture.text = "f/%.1f" % v
		_apply_camera_optics()
	)
	var focus_pair := _add_slider_with_node(sliders_row, "Enfoque", 1.5, 180.0, 0.5, focus_distance, "22.0 m", func(v: float):
		focus_distance = v
		_lbl_focus.text = "%.1f m" % v
		_apply_camera_optics()
	)
	_lbl_focus = focus_pair[0]
	_sl_focus = focus_pair[1]

	_lbl_lens = _add_slider(sliders_row, "Lente", 24.0, 105.0, 1.0, focal_mm, "35 mm", func(v: float):
		focal_mm = v
		_lbl_lens.text = "%d mm" % int(v)
		_apply_camera_optics()
	)

	var hour_pair := _add_slider_with_node(sliders_row, "Hora 24h", 0.0, 24.0, 0.1, 17.6, "17:36", func(v: float):
		if day_cycle != null:
			day_cycle.set_hour(v)
			_lbl_hour.text = day_cycle.get_clock_string()
	)
	_lbl_hour = hour_pair[0]
	_sl_hour = hour_pair[1]

	# Fila 2B: Nitidez óptica y Contraste geológico
	var grade_row := HBoxContainer.new()
	grade_row.add_theme_constant_override("separation", 14)
	vbox.add_child(grade_row)

	var sharp_pair := _add_slider_with_node(grade_row, "Nitidez", 0.0, 1.5, 0.05, sharpness_val, "25%", func(v: float):
		sharpness_val = v
		_lbl_sharpness.text = "%d%%" % int(round(v * 100.0))
		_sync_grade_uniforms()
	)
	_lbl_sharpness = sharp_pair[0]
	_sl_sharpness = sharp_pair[1]

	var contrast_pair := _add_slider_with_node(grade_row, "Contraste", 0.75, 1.60, 0.02, contrast_val, "104%", func(v: float):
		contrast_val = v
		_lbl_contrast.text = "%d%%" % int(round(v * 100.0))
		_sync_grade_uniforms()
	)
	_lbl_contrast = contrast_pair[0]
	_sl_contrast = contrast_pair[1]

	# Fila 3: Filtros ópticos y cinematográficos
	var filter_row := HFlowContainer.new()
	filter_row.add_theme_constant_override("h_separation", 6)
	filter_row.add_theme_constant_override("v_separation", 4)
	vbox.add_child(filter_row)
	_filter_buttons.clear()
	for i in FILTERS.size():
		var b := Button.new()
		b.text = FILTERS[i]["name"]
		b.toggle_mode = true
		var captured_i := i
		b.pressed.connect(func(): _apply_filter(captured_i))
		filter_row.add_child(b)
		_filter_buttons.append(b)

	_lbl_status = Label.new()
	_lbl_status.text = "Modo Foto Cinematográfico | WASD+QE mover cámara · Botón Derecho girar · T avanzar hora · C capturar · P salir"
	vbox.add_child(_lbl_status)

func _add_slider(parent: Control, title: String, mn: float, mx: float, stp: float, val: float, init_txt: String, cb: Callable) -> Label:
	return _add_slider_with_node(parent, title, mn, mx, stp, val, init_txt, cb)[0]

func _add_slider_with_node(parent: Control, title: String, mn: float, mx: float, stp: float, val: float, init_txt: String, cb: Callable) -> Array:
	var box := HBoxContainer.new()
	box.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	parent.add_child(box)
	var lbl := Label.new()
	lbl.text = title
	box.add_child(lbl)
	var sl := HSlider.new()
	sl.min_value = mn; sl.max_value = mx; sl.step = stp; sl.value = val
	sl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	sl.value_changed.connect(cb)
	box.add_child(sl)
	var val_lbl := Label.new()
	val_lbl.text = init_txt
	val_lbl.custom_minimum_size = Vector2(54, 0)
	box.add_child(val_lbl)
	return [val_lbl, sl]
