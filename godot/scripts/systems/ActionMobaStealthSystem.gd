extends Node3D
## Sanderverse: Aventuras en Roraima — Sistema Táctico MOBA, Sigilo, Doña Bárbara, Caimán y Misterio (Godot 4.5)
## Fusiona acción-aventura, sigilo en maleza, habilidades dependientes del terreno (Selva/Agua/Roca),
## emboscadas de Caimán, el Santuario del Pantanal de Doña Bárbara y 4 evidencias forenses 3D.

signal clue_collected(clue_id: String, total_found: int)
signal encounter_cleared(encounter_id: String)

var _cam: Camera3D
var _height_fn: Callable

var _barbara_root: Node3D
var _altar_flames: Array[MeshInstance3D] = []
var _bushes: Array[Dictionary] = []
var _enemies: Array[Dictionary] = []
var _clues: Array[Dictionary] = []
var _fx_rings: Array[Dictionary] = []

var hp: float = 100.0
var max_hp: float = 100.0
var in_stealth: bool = false
var stealth_cloak_timer: float = 0.0
var barbara_blessing: bool = false
var found_clues: Array[String] = []

var cd_strike: float = 0.0
var cd_terrain: float = 0.0
var cd_dash: float = 0.0
var cd_kai: float = 0.0

var _hud_layer: CanvasLayer
var _lbl_status: Label
var _lbl_skills: Label
var _lbl_mystery: Label
var _lbl_toast: Label
var _toast_timer: float = 0.0
var _time: float = 0.0

func setup(camera: Camera3D, height_callable: Callable) -> void:
	_cam = camera
	_height_fn = height_callable
	_build_dona_barbara_sanctuary()
	_build_stealth_bushes()
	_build_caiman_raiders_and_boss()
	_build_forensic_clues()
	_build_tactical_hud()

func _h(x: float, z: float) -> float:
	if _height_fn.is_valid():
		return float(_height_fn.call(x, z))
	return 1.5

# ==============================================================================
# 1. SANTUARIO DEL PANTANAL — DOÑA BÁRBARA ("LA DUEÑA DE LOS PANTANALES")
# ==============================================================================
func _build_dona_barbara_sanctuary() -> void:
	var bx := -24.0
	var bz := 32.0
	var by := maxf(0.2, _h(bx, bz))

	_barbara_root = Node3D.new()
	_barbara_root.name = "DonaBarbara"
	_barbara_root.position = Vector3(bx, by, bz)
	add_child(_barbara_root)

	# Textura procedural de camisa a cuadros roja, blanca y azul marino
	var plaid_img := Image.create(64, 64, false, Image.FORMAT_RGBA8)
	plaid_img.fill(Color(0.95, 0.93, 0.89))
	for px in range(64):
		for py in range(64):
			var bx_mod := px % 16
			var by_mod := py % 16
			var col := Color(0.95, 0.93, 0.89)
			if bx_mod < 5 or by_mod < 5:
				col = col.lerp(Color(0.16, 0.28, 0.48), 0.75)
			if (bx_mod >= 7 and bx_mod < 12) or (by_mod >= 7 and by_mod < 12):
				col = col.lerp(Color(0.75, 0.17, 0.22), 0.78)
			plaid_img.set_pixel(px, py, col)
	var plaid_tex := ImageTexture.create_from_image(plaid_img)

	var mat_pants := StandardMaterial3D.new()
	mat_pants.albedo_color = Color(0.14, 0.13, 0.15)
	mat_pants.roughness = 0.65

	var mat_plaid := StandardMaterial3D.new()
	mat_plaid.albedo_texture = plaid_tex
	mat_plaid.uv1_scale = Vector3(2.2, 2.2, 1.0)
	mat_plaid.roughness = 0.68

	var mat_skin := StandardMaterial3D.new()
	mat_skin.albedo_color = Color(0.89, 0.66, 0.49)
	mat_skin.roughness = 0.56

	var mat_hair := StandardMaterial3D.new()
	mat_hair.albedo_color = Color(0.27, 0.17, 0.11)
	mat_hair.roughness = 0.78

	var mat_hat := StandardMaterial3D.new()
	mat_hat.albedo_color = Color(0.85, 0.71, 0.55)
	mat_hat.roughness = 0.74

	var mat_band := StandardMaterial3D.new()
	mat_band.albedo_color = Color(0.61, 0.39, 0.23)
	mat_band.roughness = 0.65

	var mat_buckle := StandardMaterial3D.new()
	mat_buckle.albedo_color = Color(0.79, 0.63, 0.32)
	mat_buckle.metallic = 0.75
	mat_buckle.roughness = 0.32

	# Pantalón ajustado oscuro
	var legs := MeshInstance3D.new()
	var legs_mesh := CylinderMesh.new()
	legs_mesh.top_radius = 0.22
	legs_mesh.bottom_radius = 0.18
	legs_mesh.height = 0.90
	legs.mesh = legs_mesh
	legs.material_override = mat_pants
	legs.position.y = 0.45
	_barbara_root.add_child(legs)

	# Cinturón café con hebilla dorada
	var belt := MeshInstance3D.new()
	var belt_mesh := CylinderMesh.new()
	belt_mesh.top_radius = 0.225
	belt_mesh.bottom_radius = 0.225
	belt_mesh.height = 0.065
	belt.mesh = belt_mesh
	belt.material_override = mat_band
	belt.position.y = 0.92
	_barbara_root.add_child(belt)

	var buckle := MeshInstance3D.new()
	var bk_mesh := BoxMesh.new()
	bk_mesh.size = Vector3(0.085, 0.07, 0.03)
	buckle.mesh = bk_mesh
	buckle.material_override = mat_buckle
	buckle.position = Vector3(0.0, 0.92, 0.22)
	_barbara_root.add_child(buckle)

	# Camisa a cuadros roja, blanca y azul marino
	var torso := MeshInstance3D.new()
	var torso_mesh := CylinderMesh.new()
	torso_mesh.top_radius = 0.19
	torso_mesh.bottom_radius = 0.20
	torso_mesh.height = 0.44
	torso.mesh = torso_mesh
	torso.material_override = mat_plaid
	torso.position.y = 1.16
	_barbara_root.add_child(torso)

	# Cabeza y melena rizada castaño oscuro
	var head := MeshInstance3D.new()
	var head_mesh := SphereMesh.new()
	head_mesh.radius = 0.23
	head_mesh.height = 0.44
	head.mesh = head_mesh
	head.material_override = mat_skin
	head.position.y = 1.60
	_barbara_root.add_child(head)

	for hx in [-0.24, 0.24]:
		for hy in [1.52, 1.36, 1.20]:
			var curl := MeshInstance3D.new()
			var cm := SphereMesh.new()
			cm.radius = 0.09
			cm.height = 0.18
			curl.mesh = cm
			curl.material_override = mat_hair
			curl.position = Vector3(hx, hy, -0.02)
			_barbara_root.add_child(curl)

	# Sombrero llanero beige con banda trenzada café y medallón circular frontal
	var brim := MeshInstance3D.new()
	var brim_mesh := CylinderMesh.new()
	brim_mesh.top_radius = 0.45
	brim_mesh.bottom_radius = 0.47
	brim_mesh.height = 0.045
	brim.mesh = brim_mesh
	brim.material_override = mat_hat
	brim.position.y = 1.78
	_barbara_root.add_child(brim)

	var crown := MeshInstance3D.new()
	var crown_mesh := CylinderMesh.new()
	crown_mesh.top_radius = 0.18
	crown_mesh.bottom_radius = 0.245
	crown_mesh.height = 0.22
	crown.mesh = crown_mesh
	crown.material_override = mat_hat
	crown.position.y = 1.90
	_barbara_root.add_child(crown)

	var band := MeshInstance3D.new()
	var band_mesh := TorusMesh.new()
	band_mesh.inner_radius = 0.22
	band_mesh.outer_radius = 0.255
	band.mesh = band_mesh
	band.material_override = mat_band
	band.position.y = 1.815
	_barbara_root.add_child(band)

	var medal := MeshInstance3D.new()
	var md_mesh := CylinderMesh.new()
	md_mesh.top_radius = 0.052
	md_mesh.bottom_radius = 0.052
	md_mesh.height = 0.025
	medal.mesh = md_mesh
	medal.material_override = mat_band
	medal.rotation.x = PI * 0.5
	medal.position = Vector3(0.0, 1.92, 0.21)
	_barbara_root.add_child(medal)

	# Altar del Pantanal con caldero de brebajes de mando y velas cálidas naturales
	var altar := Node3D.new()
	altar.name = "MarshAltar"
	altar.position = Vector3(bx - 2.4, maxf(0.2, _h(bx - 2.4, bz - 1.6)), bz - 1.6)
	add_child(altar)

	var stump := MeshInstance3D.new()
	var stump_mesh := CylinderMesh.new()
	stump_mesh.top_radius = 0.72
	stump_mesh.bottom_radius = 0.88
	stump_mesh.height = 0.82
	stump.mesh = stump_mesh
	var mat_wood := StandardMaterial3D.new()
	mat_wood.albedo_color = Color(0.22, 0.15, 0.10)
	mat_wood.roughness = 0.92
	stump.material_override = mat_wood
	stump.position.y = 0.41
	altar.add_child(stump)

	var cauldron := MeshInstance3D.new()
	var c_mesh := SphereMesh.new()
	c_mesh.radius = 0.34
	c_mesh.height = 0.50
	cauldron.mesh = c_mesh
	var mat_iron := StandardMaterial3D.new()
	mat_iron.albedo_color = Color(0.11, 0.11, 0.12)
	mat_iron.roughness = 0.6
	mat_iron.metallic = 0.45
	cauldron.material_override = mat_iron
	cauldron.position.y = 0.98
	altar.add_child(cauldron)

	# Velas rojas y luz cálida natural (sin neón artificial)
	var candle_light := OmniLight3D.new()
	candle_light.light_color = Color(1.0, 0.64, 0.30)
	candle_light.light_energy = 1.45
	candle_light.omni_range = 8.5
	candle_light.position = Vector3(0.0, 1.45, 0.0)
	altar.add_child(candle_light)

	var mat_flame := StandardMaterial3D.new()
	mat_flame.albedo_color = Color(1.0, 0.72, 0.28)
	mat_flame.emission_enabled = true
	mat_flame.emission = Color(1.0, 0.56, 0.18)
	mat_flame.emission_energy_multiplier = 2.4

	for i in range(4):
		var a := float(i) * TAU / 4.0 + 0.4
		var flame := MeshInstance3D.new()
		var f_mesh := SphereMesh.new()
		f_mesh.radius = 0.045
		f_mesh.height = 0.11
		flame.mesh = f_mesh
		flame.material_override = mat_flame
		flame.position = Vector3(cos(a) * 0.52, 1.12, sin(a) * 0.52)
		altar.add_child(flame)
		_altar_flames.append(flame)

# ==============================================================================
# 2. MALEZA DE OCULTACIÓN (STEALTH BUSHES ESTILO MOBA)
# ==============================================================================
func _build_stealth_bushes() -> void:
	var spots: Array[Vector3] = [
		Vector3(-18.0, 0.0, 34.0),
		Vector3(-27.0, 0.0, 26.0),
		Vector3(12.0, 0.0, 28.0),
		Vector3(19.0, 0.0, 18.0),
		Vector3(-8.0, 0.0, -4.0),
		Vector3(14.0, 0.0, -14.0),
	]
	var mat_leaf := StandardMaterial3D.new()
	mat_leaf.albedo_color = Color(0.12, 0.29, 0.14)
	mat_leaf.roughness = 0.82
	mat_leaf.cull_mode = BaseMaterial3D.CULL_DISABLED

	for sp in spots:
		var y := maxf(0.1, _h(sp.x, sp.z))
		var root := Node3D.new()
		root.position = Vector3(sp.x, y, sp.z)
		add_child(root)

		for j in range(10):
			var frond := MeshInstance3D.new()
			var fm := PrismMesh.new()
			fm.size = Vector3(0.75, 1.45, 0.18)
			frond.mesh = fm
			frond.material_override = mat_leaf
			var ang := float(j) * TAU / 10.0
			var dist := 0.5 + fmod(float(j) * 0.37, 1.4)
			frond.position = Vector3(cos(ang) * dist, 0.65, sin(ang) * dist)
			frond.rotation = Vector3(0.28, ang, 0.0)
			root.add_child(frond)

		_bushes.append({ "pos": Vector3(sp.x, y, sp.z), "radius": 3.4, "node": root })

# ==============================================================================
# 3. EMBOSCADAS DE CAIMÁN Y SICARIOS DEL MERCURIO
# ==============================================================================
func _build_caiman_raiders_and_boss() -> void:
	_spawn_enemy("sicario_orilla_1", "Sicario del Mercurio", Vector3(15.0, 0.0, 24.0), 60.0, 3.6, false)
	_spawn_enemy("sicario_orilla_2", "Vigía de Caimán", Vector3(21.0, 0.0, 14.0), 60.0, 3.8, false)
	_spawn_enemy("caiman_jefe", "Caimán · Patrón del Mercurio", Vector3(12.0, 0.0, -18.0), 175.0, 4.4, true)

func _spawn_enemy(id: String, enemy_name: String, pos_xz: Vector3, max_e_hp: float, spd: float, is_boss: bool) -> void:
	var y := maxf(0.15, _h(pos_xz.x, pos_xz.z))
	var root := Node3D.new()
	root.name = id
	root.position = Vector3(pos_xz.x, y, pos_xz.z)
	add_child(root)

	var body := MeshInstance3D.new()
	var bm := CapsuleMesh.new()
	bm.radius = 0.32 if is_boss else 0.25
	bm.height = 1.65 if is_boss else 1.48
	body.mesh = bm
	var mat := StandardMaterial3D.new()
	mat.albedo_color = Color(0.28, 0.16, 0.11) if is_boss else Color(0.18, 0.22, 0.16)
	mat.roughness = 0.72
	body.material_override = mat
	body.position.y = 0.92
	root.add_child(body)

	var ring := MeshInstance3D.new()
	var rm := TorusMesh.new()
	rm.inner_radius = 1.15 if is_boss else 0.95
	rm.outer_radius = 1.32 if is_boss else 1.10
	ring.mesh = rm
	var rmat := StandardMaterial3D.new()
	rmat.albedo_color = Color(0.95, 0.35, 0.20, 0.65)
	rmat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	rmat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	ring.material_override = rmat
	ring.position.y = 0.08
	root.add_child(ring)

	_enemies.append({
		"id": id,
		"name": enemy_name,
		"node": root,
		"home": Vector3(pos_xz.x, y, pos_xz.z),
		"pos": Vector3(pos_xz.x, y, pos_xz.z),
		"hp": max_e_hp,
		"max_hp": max_e_hp,
		"speed": spd,
		"is_boss": is_boss,
		"alive": true,
		"stun_timer": 0.0,
		"attack_cd": 1.6,
	})

# ==============================================================================
# 4. EVIDENCIAS FORENSES 3D ("LAS MUERTES DEL CARRAO")
# ==============================================================================
func _build_forensic_clues() -> void:
	var defs: Array[Dictionary] = [
		{ "id": "frasco_mando", "title": "Frasco de Brebaje de Mando", "pos": Vector3(-21.0, 0.0, 29.0) },
		{ "id": "cartucho_mercurio", "title": "Cartucho con Rastro de Mercurio", "pos": Vector3(17.0, 0.0, 21.0) },
		{ "id": "cinta_amarre", "title": "Cinta Roja de Amarre en la Raíz", "pos": Vector3(-11.0, 0.0, 6.0) },
		{ "id": "bitacora_rasgada", "title": "Bitácora Rasgada del Guía Desaparecido", "pos": Vector3(10.0, 0.0, -12.0) },
	]
	var mat_clue := StandardMaterial3D.new()
	mat_clue.albedo_color = Color(0.88, 0.24, 0.30)
	mat_clue.emission_enabled = true
	mat_clue.emission = Color(0.85, 0.22, 0.28)
	mat_clue.emission_energy_multiplier = 1.6

	for d in defs:
		var p: Vector3 = d["pos"]
		var y := maxf(0.2, _h(p.x, p.z))
		var root := Node3D.new()
		root.position = Vector3(p.x, y, p.z)
		add_child(root)

		var marker := MeshInstance3D.new()
		var mm := OctahedronMesh.new()
		mm.radius = 0.26
		mm.height = 0.52
		marker.mesh = mm
		marker.material_override = mat_clue
		marker.position.y = 0.75
		root.add_child(marker)

		_clues.append({
			"id": d["id"],
			"title": d["title"],
			"pos": Vector3(p.x, y, p.z),
			"node": root,
			"marker": marker,
			"found": false,
		})

# ==============================================================================
# 5. HUD TÁCTICO MOBA Y MISTERIO
# ==============================================================================
func _build_tactical_hud() -> void:
	_hud_layer = CanvasLayer.new()
	_hud_layer.layer = 12
	add_child(_hud_layer)

	var panel := PanelContainer.new()
	panel.anchor_left = 0.5
	panel.anchor_right = 0.5
	panel.anchor_top = 1.0
	panel.anchor_bottom = 1.0
	panel.offset_left = -310.0
	panel.offset_right = 310.0
	panel.offset_top = -98.0
	panel.offset_bottom = -14.0
	var sb := StyleBoxFlat.new()
	sb.bg_color = Color(0.06, 0.07, 0.09, 0.80)
	sb.border_color = Color(0.85, 0.72, 0.45, 0.32)
	sb.set_border_width_all(1)
	sb.set_corner_radius_all(12)
	sb.content_margin_left = 14
	sb.content_margin_right = 14
	sb.content_margin_top = 8
	sb.content_margin_bottom = 8
	panel.add_theme_stylebox_override("panel", sb)
	_hud_layer.add_child(panel)

	var vbox := VBoxContainer.new()
	panel.add_child(vbox)

	_lbl_status = Label.new()
	_lbl_status.text = "HP 100/100 · Terreno: SELVA · Visible"
	_lbl_status.add_theme_font_size_override("font_size", 13)
	_lbl_status.add_theme_color_override("font_color", Color(0.96, 0.90, 0.78))
	vbox.add_child(_lbl_status)

	_lbl_skills = Label.new()
	_lbl_skills.text = "[C] Sigilo | [F] Machete | [R] Cepo Raíces | [X] Esquiva | [K] Kai | [E] Evidencia"
	_lbl_skills.add_theme_font_size_override("font_size", 12)
	_lbl_skills.add_theme_color_override("font_color", Color(0.76, 0.84, 0.80))
	vbox.add_child(_lbl_skills)

	_lbl_mystery = Label.new()
	_lbl_mystery.text = "Misterio · Las Muertes del Carrao: 0/4 evidencias"
	_lbl_mystery.add_theme_font_size_override("font_size", 12)
	_lbl_mystery.add_theme_color_override("font_color", Color(0.95, 0.62, 0.62))
	vbox.add_child(_lbl_mystery)

	_lbl_toast = Label.new()
	_lbl_toast.anchor_left = 0.5
	_lbl_toast.anchor_right = 0.5
	_lbl_toast.anchor_top = 0.0
	_lbl_toast.offset_left = -260.0
	_lbl_toast.offset_right = 260.0
	_lbl_toast.offset_top = 56.0
	_lbl_toast.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_lbl_toast.add_theme_font_size_override("font_size", 15)
	_lbl_toast.add_theme_color_override("font_color", Color(1.0, 0.94, 0.78))
	_lbl_toast.visible = false
	_hud_layer.add_child(_lbl_toast)

func _show_toast(msg: String, dur: float = 3.2) -> void:
	_lbl_toast.text = msg
	_lbl_toast.visible = true
	_toast_timer = dur

func _detect_terrain(pos: Vector3) -> String:
	var h := _h(pos.x, pos.z)
	if h < 0.85:
		return "agua"
	if pos.y > 14.0 or h > 10.0:
		return "roca"
	return "selva"

func _spawn_fx_ring(pos: Vector3, col: Color, max_scale: float) -> void:
	var m := MeshInstance3D.new()
	var tm := TorusMesh.new()
	tm.inner_radius = 0.5
	tm.outer_radius = 0.85
	m.mesh = tm
	var mat := StandardMaterial3D.new()
	mat.albedo_color = col
	mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	m.material_override = mat
	m.position = Vector3(pos.x, maxf(0.15, pos.y + 0.15), pos.z)
	add_child(m)
	_fx_rings.append({ "node": m, "mat": mat, "age": 0.0, "dur": 0.55, "max_scale": max_scale })

func _unhandled_input(event: InputEvent) -> void:
	if not (event is InputEventKey and event.pressed and not event.echo):
		return
	if _cam == null:
		return
	var p := _cam.global_position
	var terrain := _detect_terrain(p)
	match event.keycode:
		KEY_F:
			if cd_strike <= 0.0:
				cd_strike = 1.1
				var mult := 2.2 if in_stealth else 1.0
				var dmg := (28.0 if barbara_blessing else 24.0) * mult
				_spawn_fx_ring(p, Color(0.98, 0.78, 0.35, 0.85), 3.2)
				var hits := 0
				for e in _enemies:
					if e["alive"] and p.distance_to(e["pos"]) < 6.0:
						_damage_enemy(e, dmg, 1.8 if in_stealth else 0.35)
						hits += 1
				if hits > 0 and in_stealth:
					_show_toast("¡Emboscada desde la maleza! Crítico x2.2")
				in_stealth = false
		KEY_R:
			if cd_terrain <= 0.0:
				cd_terrain = 7.0
				if terrain == "selva":
					_spawn_fx_ring(p, Color(0.24, 0.82, 0.44, 0.85), 6.2)
					for e in _enemies:
						if e["alive"] and p.distance_to(e["pos"]) < 7.8:
							_damage_enemy(e, 26.0, 2.8)
					_show_toast("Cepo de Raíces (Selva): enemigos inmovilizados")
				elif terrain == "agua":
					stealth_cloak_timer = 5.0
					_spawn_fx_ring(p, Color(0.45, 0.78, 0.96, 0.85), 5.2)
					_show_toast("Velo de Vapor (Agua): sigilo total por 5s")
				else:
					_spawn_fx_ring(p, Color(0.95, 0.62, 0.24, 0.85), 6.5)
					for e in _enemies:
						if e["alive"] and p.distance_to(e["pos"]) < 8.2:
							_damage_enemy(e, 38.0, 1.5)
					_show_toast("Estallido de Cuarzo (Roca): golpe perforante")
		KEY_X:
			if cd_dash <= 0.0:
				cd_dash = 3.2
				var fwd := -_cam.global_transform.basis.z
				fwd.y = 0.0
				if fwd.length() > 0.01:
					_cam.global_position += fwd.normalized() * 6.5
				_spawn_fx_ring(_cam.global_position, Color(0.88, 0.85, 0.72, 0.75), 2.8)
				_show_toast("Esquiva Sombra")
		KEY_K:
			if cd_kai <= 0.0:
				cd_kai = 12.0
				var best = null
				var best_d := 22.0
				for e in _enemies:
					if e["alive"]:
						var d := p.distance_to(e["pos"])
						if d < best_d:
							best_d = d
							best = e
				if best != null:
					_damage_enemy(best, 34.0, 2.8)
					_spawn_fx_ring(best["pos"], Color(0.96, 0.78, 0.35, 0.9), 4.0)
					_show_toast("¡Kai embiste a %s!" % best["name"])
				else:
					_show_toast("Kai vigila el sendero junto a ti")
		KEY_E:
			for c in _clues:
				if not c["found"] and p.distance_to(c["pos"]) < 6.0:
					c["found"] = true
					c["node"].visible = false
					found_clues.append(c["id"])
					clue_collected.emit(c["id"], found_clues.size())
					_show_toast("Evidencia %d/4: %s" % [found_clues.size(), c["title"]], 4.2)
					return
			if _barbara_root != null and p.distance_to(_barbara_root.global_position) < 6.5:
				barbara_blessing = true
				_show_toast("Doña Bárbara: «Toma mi Contra de raíz roja. Nadie te amarrará hoy.»", 4.5)

func _damage_enemy(e: Dictionary, amount: float, stun_sec: float) -> void:
	e["hp"] = maxf(0.0, float(e["hp"]) - amount)
	e["stun_timer"] = maxf(float(e["stun_timer"]), stun_sec)
	if float(e["hp"]) <= 0.0:
		e["alive"] = false
		e["node"].visible = false
		encounter_cleared.emit(e["id"])
		_show_toast("¡%s neutralizado!" % e["name"], 3.8)

func _process(delta: float) -> void:
	_time += delta
	cd_strike = maxf(0.0, cd_strike - delta)
	cd_terrain = maxf(0.0, cd_terrain - delta)
	cd_dash = maxf(0.0, cd_dash - delta)
	cd_kai = maxf(0.0, cd_kai - delta)
	stealth_cloak_timer = maxf(0.0, stealth_cloak_timer - delta)

	if _toast_timer > 0.0:
		_toast_timer -= delta
		if _toast_timer <= 0.0:
			_lbl_toast.visible = false

	# Animar velas de Doña Bárbara y evidencias forenses
	for i in range(_altar_flames.size()):
		_altar_flames[i].scale.y = 0.85 + sin(_time * 11.0 + float(i) * 1.7) * 0.25
	for i in range(_clues.size()):
		if not _clues[i]["found"]:
			var mk: MeshInstance3D = _clues[i]["marker"]
			mk.rotation.y = _time * 1.6 + float(i)
			mk.position.y = 0.75 + sin(_time * 2.8 + float(i)) * 0.08

	# Actualizar FX expansivos
	for i in range(_fx_rings.size() - 1, -1, -1):
		var fx: Dictionary = _fx_rings[i]
		fx["age"] = float(fx["age"]) + delta
		var p := float(fx["age"]) / float(fx["dur"])
		if p >= 1.0:
			fx["node"].queue_free()
			_fx_rings.remove_at(i)
		else:
			var sc := 1.0 + p * float(fx["max_scale"])
			fx["node"].scale = Vector3(sc, 1.0, sc)
			var mat: StandardMaterial3D = fx["mat"]
			mat.albedo_color.a = (1.0 - p) * 0.85

	if _cam == null:
		return
	var p := _cam.global_position
	var in_bush := false
	for b in _bushes:
		if Vector2(p.x - b["pos"].x, p.z - b["pos"].z).length() < float(b["radius"]):
			in_bush = true
			break
	in_stealth = stealth_cloak_timer > 0.0 or (in_bush and Input.is_key_pressed(KEY_C))

	# IA simple de patrulla / persecución contra sigilo
	for e in _enemies:
		if not e["alive"]:
			continue
		if float(e["stun_timer"]) > 0.0:
			e["stun_timer"] = float(e["stun_timer"]) - delta
			continue
		var epos: Vector3 = e["pos"]
		var d := Vector2(p.x - epos.x, p.z - epos.z).length()
		var detect := 3.2 if in_stealth else 16.0
		if d < detect and d > 2.4:
			var dir := Vector2(p.x - epos.x, p.z - epos.z).normalized()
			epos.x += dir.x * float(e["speed"]) * delta
			epos.z += dir.y * float(e["speed"]) * delta
			epos.y = maxf(0.15, _h(epos.x, epos.z))
			e["pos"] = epos
			e["node"].position = epos

	var terrain := _detect_terrain(p)
	var t_skill := "Cepo Raíces" if terrain == "selva" else ("Velo Vapor" if terrain == "agua" else "Estallido Cuarzo")
	var st_txt := "OCULTO (x2.2)" if in_stealth else "Visible"
	_lbl_status.text = "HP %d/%d · Terreno: %s · %s%s" % [
		int(hp), int(max_hp), terrain.to_upper(), st_txt, " · Contra Roja" if barbara_blessing else ""
	]
	_lbl_skills.text = "[C] Sigilo | [F] Machete (%.1fs) | [R] %s (%.1fs) | [X] Esquiva (%.1fs) | [K] Kai (%.1fs)" % [
		cd_strike, t_skill, cd_terrain, cd_dash, cd_kai
	]
	_lbl_mystery.text = "Misterio · Las Muertes del Carrao: %d/4 evidencias ([E] inspeccionar)" % found_clues.size()
