@tool
extends Node3D
class_name TepuyProjected
## Projeção 3D (Matte Painting) de tepuy a partir de imagem real.
## Arraste a textura no Inspector. Não depende de outros sistemas.

@export var textura_tepuy: Texture2D:
	set(v):
		textura_tepuy = v
		_rebuild()

@export_range(20.0, 200.0) var largura: float = 80.0
@export_range(30.0, 250.0) var altura: float = 90.0
@export_range(20.0, 180.0) var profundidade: float = 60.0
@export_range(0.3, 0.95) var fator_topo: float = 0.72  # quanto a cima é menor que a base

var _mesh_instance: MeshInstance3D
var _static_body: StaticBody3D
var _hi_mesh: ArrayMesh
var _lo_mesh: ArrayMesh

var _player: Node3D = null
var _lod_timer: float = 0.0
const LOD_FAR := 220.0
const LOD_MID := 120.0

func _process(delta: float) -> void:
	if Engine.is_editor_hint():
		return
	_lod_timer += delta
	if _lod_timer < 0.5:
		return
	_lod_timer = 0.0
	if not _player:
		_player = get_tree().get_first_node_in_group("player")
		if not _player:
			return
	var dist := global_position.distance_to(_player.global_position)
	visible = true
	scale = Vector3.ONE
	if not _mesh_instance:
		return
	if dist > LOD_FAR:
		_mesh_instance.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		if _lo_mesh:
			_mesh_instance.mesh = _lo_mesh
	elif dist > LOD_MID:
		_mesh_instance.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
		if _lo_mesh:
			_mesh_instance.mesh = _lo_mesh
	else:
		_mesh_instance.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
		if _hi_mesh:
			_mesh_instance.mesh = _hi_mesh


func _ready() -> void:
	_ensure_nodes()
	_rebuild()

func _ensure_nodes() -> void:
	if not _mesh_instance:
		_mesh_instance = MeshInstance3D.new()
		_mesh_instance.name = "TepuyMesh"
		add_child(_mesh_instance)
	if not _static_body:
		_static_body = StaticBody3D.new()
		_static_body.name = "Collision"
		add_child(_static_body)

func _rebuild() -> void:
	if not is_inside_tree():
		return
	_ensure_nodes()
	_hi_mesh = _build_tepuy_mesh()
	_lo_mesh = _build_simple_mesh()
	_mesh_instance.mesh = _hi_mesh
	_mesh_instance.material_override = _make_material()
	_rebuild_collision(_hi_mesh)

func _build_simple_mesh() -> ArrayMesh:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var hw := largura * 0.5
	var hd := profundidade * 0.5
	var top_hw := hw * fator_topo
	var top_hd := hd * fator_topo
	var base := [Vector3(-hw, 0, -hd), Vector3(hw, 0, -hd), Vector3(hw, 0, hd), Vector3(-hw, 0, hd)]
	var top := [Vector3(-top_hw, altura, -top_hd), Vector3(top_hw, altura, -top_hd), Vector3(top_hw, altura, top_hd), Vector3(-top_hw, altura, top_hd)]
	_add_quad(st, base[0], base[1], top[1], top[0])
	_add_quad(st, base[1], base[2], top[2], top[1])
	_add_quad(st, base[2], base[3], top[3], top[2])
	_add_quad(st, base[3], base[0], top[0], top[3])
	_add_quad(st, top[0], top[1], top[2], top[3])
	st.generate_normals()
	return st.commit()

func _add_quad(st: SurfaceTool, a: Vector3, b: Vector3, c: Vector3, d: Vector3) -> void:
	st.set_uv(Vector2(0, 0)); st.add_vertex(a)
	st.set_uv(Vector2(1, 0)); st.add_vertex(b)
	st.set_uv(Vector2(1, 1)); st.add_vertex(c)
	st.set_uv(Vector2(0, 0)); st.add_vertex(a)
	st.set_uv(Vector2(1, 1)); st.add_vertex(c)
	st.set_uv(Vector2(0, 1)); st.add_vertex(d)

func _build_tepuy_mesh() -> ArrayMesh:
	# Malla volumétrica simple: base ancha, paredes inclinadas, cima plana
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	
	var hw := largura * 0.5
	var hd := profundidade * 0.5
	var top_hw := hw * fator_topo
	var top_hd := hd * fator_topo
	
	# Vértices (base e topo)
	var base := [
		Vector3(-hw, 0, -hd), Vector3(hw, 0, -hd),
		Vector3(hw, 0, hd), Vector3(-hw, 0, hd)
	]
	var top := [
		Vector3(-top_hw, altura, -top_hd), Vector3(top_hw, altura, -top_hd),
		Vector3(top_hw, altura, top_hd), Vector3(-top_hw, altura, top_hd)
	]
	
	# Paredes (4 faces)
	_add_wall(st, base[0], base[1], top[1], top[0], Vector2(0,0), Vector2(1,0), Vector2(1,1), Vector2(0,1))
	_add_wall(st, base[1], base[2], top[2], top[1], Vector2(0,0), Vector2(1,0), Vector2(1,1), Vector2(0,1))
	_add_wall(st, base[2], base[3], top[3], top[2], Vector2(0,0), Vector2(1,0), Vector2(1,1), Vector2(0,1))
	_add_wall(st, base[3], base[0], top[0], top[3], Vector2(0,0), Vector2(1,0), Vector2(1,1), Vector2(0,1))
	
	# Cima (plano)
	_add_wall(st, top[0], top[1], top[2], top[3], Vector2(0,0), Vector2(1,0), Vector2(1,1), Vector2(0,1))
	
	st.generate_normals()
	return st.commit()

func _add_wall(st: SurfaceTool, a: Vector3, b: Vector3, c: Vector3, d: Vector3, ua: Vector2, ub: Vector2, uc: Vector2, ud: Vector2) -> void:
	# Subdivisão simples para mais volume visual
	var mid_ab = (a + b) * 0.5
	var mid_dc = (d + c) * 0.5
	var mid_ad = (a + d) * 0.5
	var mid_bc = (b + c) * 0.5
	var center = (a + b + c + d) * 0.25
	# Empurra o centro levemente para fora para dar volume
	var normal = (b - a).cross(d - a).normalized()
	center += normal * 1.8
	st.set_uv(ua); st.add_vertex(a)
	st.set_uv((ua+ub)*0.5); st.add_vertex(mid_ab)
	st.set_uv((ua+ud)*0.5); st.add_vertex(mid_ad)
	st.set_uv((ua+ub)*0.5); st.add_vertex(mid_ab)
	st.set_uv(ub); st.add_vertex(b)
	st.set_uv((ub+uc)*0.5); st.add_vertex(mid_bc)
	st.set_uv((ua+ud)*0.5); st.add_vertex(mid_ad)
	st.set_uv(Vector2(0.5,0.5)); st.add_vertex(center)
	st.set_uv((ub+uc)*0.5); st.add_vertex(mid_bc)
	st.set_uv((ub+uc)*0.5); st.add_vertex(mid_bc)
	st.set_uv(uc); st.add_vertex(c)
	st.set_uv((uc+ud)*0.5); st.add_vertex(mid_dc)
	st.set_uv((ua+ud)*0.5); st.add_vertex(mid_ad)
	st.set_uv((uc+ud)*0.5); st.add_vertex(mid_dc)
	st.set_uv(ud); st.add_vertex(d)

func _make_material() -> ShaderMaterial:
	var mat := ShaderMaterial.new()
	mat.shader = load("res://shaders/tepuy_projected.gdshader")
	if textura_tepuy:
		mat.set_shader_parameter("albedo_tex", textura_tepuy)
	mat.set_shader_parameter("fog_color", Color("#DCE4EB"))
	mat.set_shader_parameter("fog_start", 80.0)
	mat.set_shader_parameter("fog_end", 280.0)
	return mat

func _rebuild_collision(mesh: ArrayMesh) -> void:
	for child in _static_body.get_children():
		child.queue_free()
	var shape := ConcavePolygonShape3D.new()
	shape.set_faces(mesh.get_faces())
	var col := CollisionShape3D.new()
	col.shape = shape
	_static_body.add_child(col)
