class_name CharacterVisual
extends Node3D
## Carrega um personagem .glb (esqueleto + clipes), aplica materiais físicos PBR
## Semi-Realistas 3D (StandardMaterial3D com roughness, normal_enabled e Subsurface
## Scattering na pele, estilo FF7 Remake / Tales of Arise — sem contornos 2D pretos)
## e monta um AnimationTree (máquina de estados + blend de locomoção).

const EyeShader := preload("res://shaders/eye.gdshader")
const LOOPED := ["idle", "walk", "run", "fall", "swim", "climb", "wave", "thumbs_up", "sit_paddle", "talk"]
const STATES := ["jump", "fall", "land", "swim", "climb", "wave", "thumbs_up", "sit_paddle", "talk"]

@export var model_path := "res://assets/characters/sander_hd.glb"
@export var tint := Color(1, 1, 1)
@export var skin_sss := 0.42
@export var default_roughness := 0.56

var model: Node3D
var anim_player: AnimationPlayer
var tree: AnimationTree
var playback: AnimationNodeStateMachinePlayback
var has_anims := false
var current := "locomotion"
var pbr_materials: Array[StandardMaterial3D] = []
var eye_materials: Array[ShaderMaterial] = []

static var _shared_skin_normal: NoiseTexture2D
static var _shared_cloth_normal: NoiseTexture2D

func _ready() -> void:
	if model == null:
		setup()

static func _get_micro_normal(is_skin: bool) -> NoiseTexture2D:
	if is_skin:
		if _shared_skin_normal == null:
			var fn := FastNoiseLite.new()
			fn.seed = 41
			fn.frequency = 0.24
			fn.fractal_octaves = 3
			_shared_skin_normal = NoiseTexture2D.new()
			_shared_skin_normal.noise = fn
			_shared_skin_normal.seamless = true
			_shared_skin_normal.as_normal_map = true
			_shared_skin_normal.bump_strength = 1.6
			_shared_skin_normal.width = 128
			_shared_skin_normal.height = 128
		return _shared_skin_normal
	if _shared_cloth_normal == null:
		var fn2 := FastNoiseLite.new()
		fn2.seed = 77
		fn2.frequency = 0.38
		fn2.fractal_octaves = 4
		_shared_cloth_normal = NoiseTexture2D.new()
		_shared_cloth_normal.noise = fn2
		_shared_cloth_normal.seamless = true
		_shared_cloth_normal.as_normal_map = true
		_shared_cloth_normal.bump_strength = 3.2
		_shared_cloth_normal.width = 128
		_shared_cloth_normal.height = 128
	return _shared_cloth_normal

func setup(path := "") -> void:
	if model != null and (path == "" or path == model_path):
		return
	if model != null:
		model.queue_free(); model = null
		if tree: tree.queue_free(); tree = null
		pbr_materials.clear(); eye_materials.clear()
	if path != "":
		model_path = path
	if not ResourceLoader.exists(model_path):
		push_warning("Modelo não encontrado: %s — usando boneco PBR provisório" % model_path)
		model = _placeholder()
		add_child(model)
		return
	var scene: PackedScene = load(model_path)
	model = scene.instantiate()
	model.rotation.y = PI   # os .glb olham para +Z; no Godot "frente" é -Z
	add_child(model)
	_apply_pbr_semireal(model)
	anim_player = _find_anim_player(model)
	if anim_player:
		_setup_tree()

func _is_skin_surface(mat_name: String, base: Color) -> bool:
	var low := mat_name.to_lower()
	if "skin" in low or "pele" in low or "piel" in low or "face" in low or "head" in low or "hand" in low:
		return true
	# Detecta tons quentes de pele quando não houver nome explícito
	return base.r > 0.45 and base.r > base.g * 1.08 and base.g > base.b * 1.08

func _apply_pbr_semireal(n: Node) -> void:
	if n is MeshInstance3D:
		var mi := n as MeshInstance3D
		if mi.mesh != null:
			for s in mi.mesh.get_surface_count():
				var src: Material = mi.get_active_material(s)
				var sname := src.resource_name if src != null else ""
				if src and sname.ends_with("_eye"):
					var em := ShaderMaterial.new(); em.shader = EyeShader
					mi.set_surface_override_material(s, em)
					eye_materials.append(em)
					continue

				var base := Color(1, 1, 1)
				var src_tex: Texture2D = null
				var src_norm: Texture2D = null
				if src is BaseMaterial3D:
					var bm := src as BaseMaterial3D
					base = bm.albedo_color
					src_tex = bm.albedo_texture
					src_norm = bm.normal_texture

				var has_vc: bool = (mi.mesh.surface_get_format(s) & Mesh.ARRAY_FORMAT_COLOR) != 0
				var is_hair := ("hair" in sname.to_lower()) or ("cabelo" in sname.to_lower()) or ("pelo" in sname.to_lower())
				var is_skin := (not is_hair) and (_is_skin_surface(sname, base) or (has_vc and skin_sss > 0.05))

				var m := StandardMaterial3D.new()
				m.albedo_color = base * tint
				m.albedo_texture = src_tex
				m.vertex_color_use_as_albedo = has_vc
				m.metallic = 0.04 if is_hair else 0.0
				m.metallic_specular = 0.52 if is_hair else 0.42
				m.roughness = 0.34 if is_hair else (0.48 if is_skin else default_roughness)

				# Normal map físico (preserva normal do GLB ou aplica micro-detalhe procedural)
				m.normal_enabled = true
				m.normal_texture = src_norm if src_norm != null else _get_micro_normal(is_skin)
				m.normal_scale = 0.28 if is_skin else 0.48

				# Subsurface Scattering físico na pele (Forward+ Godot 4.5)
				if is_skin and skin_sss > 0.01:
					m.subsurf_scatter_enabled = true
					m.subsurf_scatter_skin_mode = true
					m.subsurf_scatter_strength = clampf(skin_sss, 0.15, 0.75)
					m.subsurf_scatter_scale = 0.045
					m.rim_enabled = true
					m.rim = 0.22
					m.rim_tint = 0.45
				elif is_hair:
					m.clearcoat_enabled = true
					m.clearcoat = 0.28
					m.clearcoat_roughness = 0.35
					m.rim_enabled = true
					m.rim = 0.32
					m.rim_tint = 0.5

				mi.set_surface_override_material(s, m)
				pbr_materials.append(m)
		mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	for c in n.get_children():
		_apply_pbr_semireal(c)

func set_emission(v: float) -> void:
	for m in pbr_materials:
		m.emission_enabled = v > 0.005
		m.emission = m.albedo_color
		m.emission_energy_multiplier = v

func _find_anim_player(n: Node) -> AnimationPlayer:
	if n is AnimationPlayer:
		return n
	for c in n.get_children():
		var r := _find_anim_player(c)
		if r: return r
	return null

func _setup_tree() -> void:
	for lib_name in anim_player.get_animation_library_list():
		var lib := anim_player.get_animation_library(lib_name)
		for a in lib.get_animation_list():
			var anim := lib.get_animation(a)
			anim.loop_mode = Animation.LOOP_LINEAR if a in LOOPED else Animation.LOOP_NONE
	var names := anim_player.get_animation_list()
	has_anims = names.size() > 0
	var sm := AnimationNodeStateMachine.new()
	var loco := AnimationNodeBlendSpace1D.new()
	loco.min_space = 0.0; loco.max_space = 7.0
	for pair in [["idle", 0.0], ["walk", 2.6], ["run", 6.5]]:
		if pair[0] in names:
			var an := AnimationNodeAnimation.new(); an.animation = pair[0]
			loco.add_blend_point(an, pair[1])
	sm.add_node("locomotion", loco, Vector2(0, 0))
	var i := 1
	for st in STATES:
		if st in names:
			var an2 := AnimationNodeAnimation.new(); an2.animation = st
			sm.add_node(st, an2, Vector2(200 * i, 100))
			i += 1
	var all := ["locomotion"]
	for st in STATES:
		if sm.has_node(st): all.append(st)
	for a in all:
		for b in all:
			if a == b: continue
			var tr := AnimationNodeStateMachineTransition.new()
			tr.xfade_time = 0.18 if b != "land" else 0.08
			if (a == "jump" and b == "fall") or (a == "land" and b == "locomotion"):
				tr.switch_mode = AnimationNodeStateMachineTransition.SWITCH_MODE_AT_END
				tr.advance_mode = AnimationNodeStateMachineTransition.ADVANCE_MODE_AUTO
			sm.add_transition(a, b, tr)
	tree = AnimationTree.new()
	tree.name = "AnimationTree"
	add_child(tree)
	tree.anim_player = tree.get_path_to(anim_player)
	tree.tree_root = sm
	tree.active = true
	playback = tree.get("parameters/playback")
	playback.start("locomotion")

func set_speed(v: float) -> void:
	if tree:
		tree.set("parameters/locomotion/blend_position", v)

func play(state: String) -> void:
	if playback == null:
		return
	if state == current:
		return
	if state != "locomotion" and not (tree.tree_root as AnimationNodeStateMachine).has_node(state):
		state = "locomotion"
	current = state
	playback.travel(state)

func force(state: String) -> void:
	if playback == null:
		return
	current = state
	playback.start(state)

func _process(_d: float) -> void:
	if playback:
		var n := String(playback.get_current_node())
		if n != "":
			current = n

func _placeholder() -> Node3D:
	var root := Node3D.new()
	var mi := MeshInstance3D.new()
	var cap := CapsuleMesh.new(); cap.radius = 0.32; cap.height = 1.75
	mi.mesh = cap; mi.position.y = 0.88
	var m := StandardMaterial3D.new()
	m.albedo_color = tint
	m.roughness = 0.52
	m.normal_enabled = true
	m.normal_texture = _get_micro_normal(true)
	m.normal_scale = 0.25
	m.subsurf_scatter_enabled = true
	m.subsurf_scatter_skin_mode = true
	m.subsurf_scatter_strength = 0.38
	mi.material_override = m
	pbr_materials.append(m)
	root.add_child(mi)
	return root
