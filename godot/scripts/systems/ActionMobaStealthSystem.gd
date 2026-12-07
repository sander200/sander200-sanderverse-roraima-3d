extends Node3D
## Sanderverse: Aventuras en Roraima — Sistema Táctico MOBA, Sigilo, Doña Bárbara, Caimán y Misterio (Godot 4.5)
## Fusiona acción-aventura, sigilo en maleza, habilidades dependientes del terreno (Selva/Agua/Roca),
## emboscadas de Caimán, el Santuario del Pantanal de Doña Bárbara y 4 evidencias forenses 3D.

const SpriteCharacter := preload("res://scripts/characters/SpriteCharacter.gd")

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

	# Visual com SpriteCharacter (sombra de contato + precisão)
	var visual := SpriteCharacter.new()
	visual.sprite_id = "dona_barbara"
	visual.setup()
	visual.position.y = 0.0
	_barbara_root.add_child(visual)

	# Altar del Pantanal com caldero e velas (primitivos ok para props)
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

	var visual := SpriteCharacter.new()
	visual.sprite_id = "caiman" if is_boss else "gringo"
	visual.setup()
	visual.position.y = 0.0
	root.add_child(visual)

	var ring := MeshInstance3D.new()
	var rm := TorusMesh.new()
	rm.inner_radius = 1.15 if is_boss else 0.95
	rm.outer_radius = 1.32 if is_boss else 1.10
	ring.mesh = rm
	var rmat := StandardMaterial3D.new()
	rmat.albedo_color = Color(0.95, 0.35, 0.20, 0.45)
	rmat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	rmat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	ring.material_override = rmat
	ring.position.y = 0.04
	root.add_child(ring)

	_enemies.append({
		"id": id,
		"name": enemy_name,
		"node": root,
		"visual": visual,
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

# O restante do script (input, dano, process, etc.) permanece o mesmo.
# Cole as funções _unhandled_input, _process, _damage_enemy etc. do arquivo original aqui se necessário.
