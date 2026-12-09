class_name CharacterVisual
extends Node3D
## Carrega um personagem .glb (esqueleto + clipes), aplica o shader toon com
## contorno e monta um AnimationTree (máquina de estados + blend de locomoção).
## Os nomes de clipes são os mesmos do sander.glb / sander_hd.glb, então um
## modelo futuro (Meshy/Tripo + Mixamo) pode substituir sem mudar o código.

const ToonShader := preload("res://shaders/toon.gdshader")
const OutlineShader := preload("res://shaders/outline.gdshader")
const EyeShader := preload("res://shaders/eye.gdshader")
const LOOPED := ["idle", "walk", "run", "fall", "swim", "climb", "wave", "thumbs_up", "sit_paddle", "talk"]
const STATES := ["jump", "fall", "land", "swim", "climb", "wave", "thumbs_up", "sit_paddle", "talk"]

@export var model_path := "res://assets/characters/sander_hd.glb"
@export var tint := Color(1, 1, 1)
@export var outline_width := 0.0  # sem outline preto (estilo anime realista)
@export var skin_sss := 0.38  # SSS mais forte para pele semi-realista

var model: Node3D
var anim_player: AnimationPlayer
var tree: AnimationTree
var playback: AnimationNodeStateMachinePlayback
var has_anims := false
var current := "locomotion"
var toon_materials: Array[ShaderMaterial] = []
var eye_materials: Array[ShaderMaterial] = []
@export var vertex_color_gamma := 0.85
@export var specular := 0.06

func _ready() -> void:
	if model == null:
		setup()

func setup(path := "") -> void:
	if model != null and (path == "" or path == model_path):
		return   # já montado (o _ready() pode ter chamado antes)
	if model != null:
		model.queue_free(); model = null
		if tree: tree.queue_free(); tree = null
		toon_materials.clear(); eye_materials.clear()
	if path != "":
		model_path = path
	if not ResourceLoader.exists(model_path):
		push_warning("Modelo não encontrado: %s — usando boneco provisório" % model_path)
		model = _placeholder()
		add_child(model)
		return
	var scene: PackedScene = load(model_path)
	model = scene.instantiate()
	model.rotation.y = PI   # os .glb olham para +Z; no Godot "frente" é -Z
	add_child(model)
	_apply_toon(model)
	anim_player = _find_anim_player(model)
	if anim_player:
		_setup_tree()

func _apply_toon(n: Node) -> void:
	if n is MeshInstance3D:
		var mi := n as MeshInstance3D
		for s in mi.mesh.get_surface_count():
			var src: Material = mi.get_active_material(s)
			if src and src.resource_name.ends_with("_eye"):
				var em := ShaderMaterial.new(); em.shader = EyeShader
				mi.set_surface_override_material(s, em)
				eye_materials.append(em)
				continue
			var base := Color(1, 1, 1)
			if src is BaseMaterial3D:
				base = (src as BaseMaterial3D).albedo_color
			var has_vc: bool = (mi.mesh.surface_get_format(s) & Mesh.ARRAY_FORMAT_COLOR) != 0
			var m := ShaderMaterial.new(); m.shader = ToonShader
			m.set_shader_parameter("albedo_color", base)
			m.set_shader_parameter("use_vertex_color", 1.0 if has_vc else 0.0)
			m.set_shader_parameter("tint", tint)
			m.set_shader_parameter("sss_strength", skin_sss)
			m.set_shader_parameter("vertex_color_gamma", vertex_color_gamma)
			m.set_shader_parameter("specular_strength", specular)
			var o := ShaderMaterial.new(); o.shader = OutlineShader
			o.set_shader_parameter("outline_width", outline_width)
			o.set_shader_parameter("use_vertex_color", 1.0 if has_vc else 0.0)
			m.next_pass = o
			mi.set_surface_override_material(s, m)
			toon_materials.append(m)
		mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	for c in n.get_children():
		_apply_toon(c)

func set_emission(v: float) -> void:
	for m in toon_materials:
		m.set_shader_parameter("emission_boost", v)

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
			# saídas automáticas ao fim dos clipes sem loop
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
	var m := ShaderMaterial.new(); m.shader = ToonShader
	m.set_shader_parameter("use_vertex_color", 0.0); m.set_shader_parameter("albedo_color", tint)
	mi.material_override = m
	root.add_child(mi)
	return root
