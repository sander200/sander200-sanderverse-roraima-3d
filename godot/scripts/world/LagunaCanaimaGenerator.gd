@tool
extends Node3D
class_name LagunaCanaimaGenerator
## Gerador de cenário Laguna de Canaima com volume 3D real.
## Terreno com relevo, água de taninos e tepuis volumétricos.

@export var generate_on_ready: bool = true
@export var water_size: float = 220.0
@export var terrain_size: float = 400.0

func _ready() -> void:
	if generate_on_ready and not Engine.is_editor_hint():
		generate()

func generate() -> void:
	_clear()
	_build_terrain()
	_build_water()
	_build_tepuis()
	_build_vegetation_hints()

func _clear() -> void:
	for c in get_children():
		c.queue_free()

func _build_terrain() -> void:
	var terrain := MeshInstance3D.new()
	var mesh := PlaneMesh.new()
	mesh.size = Vector2(terrain_size, terrain_size)
	mesh.subdivide_width = 48
	mesh.subdivide_depth = 48
	terrain.mesh = mesh
	# Displace vertices for relief
	var st := SurfaceTool.new()
	st.create_from(mesh, 0)
	var arr := st.commit_to_arrays()
	var verts: PackedVector3Array = arr[Mesh.ARRAY_VERTEX]
	for i in verts.size():
		var v := verts[i]
		var h := sin(v.x * 0.015) * 4.5 + cos(v.z * 0.012) * 3.2 + sin(v.x * 0.04 + v.z * 0.03) * 1.8
		verts[i] = Vector3(v.x, h, v.z)
	arr[Mesh.ARRAY_VERTEX] = verts
	var amesh := ArrayMesh.new()
	amesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arr)
	terrain.mesh = amesh
	var mat := StandardMaterial3D.new()
	mat.albedo_color = Color("#C4A484")
	mat.roughness = 0.92
	terrain.material_override = mat
	terrain.name = "Terrain"
	add_child(terrain)
	# Colisão simples
	var body := StaticBody3D.new()
	var col := CollisionShape3D.new()
	var shape := BoxShape3D.new()
	shape.size = Vector3(terrain_size, 1.0, terrain_size)
	col.shape = shape
	col.position.y = -0.5
	body.add_child(col)
	add_child(body)

func _build_water() -> void:
	var water := MeshInstance3D.new()
	var mesh := PlaneMesh.new()
	mesh.size = Vector2(water_size, water_size * 0.6)
	water.mesh = mesh
	water.position = Vector3(0, 0.8, 40)
	var mat := ShaderMaterial.new()
	mat.shader = load("res://shaders/canaima_water_mobile.gdshader")
	water.material_override = mat
	water.name = "TanninWater"
	add_child(water)

func _build_tepuis() -> void:
	# Usa o TepuyProjected com as imagens reais
	var refs := [
		{ "tex": "res://assets/concept_refs/921368379_1796950842722250.jpg", "pos": Vector3(-60, 0, -40), "w": 70, "h": 95, "d": 50 },
		{ "tex": "res://assets/concept_refs/311582885_1796950846904557.jpg", "pos": Vector3(70, 0, -30), "w": 90, "h": 120, "d": 65 },
		{ "tex": "res://assets/concept_refs/798014960_1796950836066069.jpg", "pos": Vector3(0, 0, -90), "w": 100, "h": 80, "d": 70 },
	]
	var Tepuy := preload("res://scripts/world/TepuyProjected.gd")
	for r in refs:
		var t := Tepuy.new()
		t.textura_tepuy = load(r["tex"])
		t.largura = r["w"]
		t.altura = r["h"]
		t.profundidade = r["d"]
		t.position = r["pos"]
		t.name = "Tepuy"
		add_child(t)

func _build_vegetation_hints() -> void:
	# MultiMesh simples de palmeiras (placeholder otimizado)
	var mm := MultiMeshInstance3D.new()
	var multi := MultiMesh.new()
	multi.transform_format = MultiMesh.TRANSFORM_3D
	multi.instance_count = 24
	var palm := CylinderMesh.new()
	palm.top_radius = 0.15
	palm.bottom_radius = 0.35
	palm.height = 7.0
	multi.mesh = palm
	mm.multimesh = multi
	mm.add_to_group("canaima_foliage")
	for i in 24:
		var t := Transform3D()
		t.origin = Vector3(randf_range(-180, 180), 4, randf_range(-50, 180))
		multi.set_instance_transform(i, t)
	add_child(mm)
