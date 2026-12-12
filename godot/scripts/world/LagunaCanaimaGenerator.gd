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
	_build_pickups()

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
	var mat := ShaderMaterial.new()
	mat.shader = load("res://shaders/terrain_blend.gdshader")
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
	mat.set_shader_parameter("biome", 0)
	water.material_override = mat
	water.name = "TanninWater"
	add_child(water)
	var probe := ReflectionProbe.new()
	probe.size = Vector3(water_size, 18, water_size * 0.6)
	probe.position = water.position + Vector3(0, 4, 0)
	probe.update_mode = ReflectionProbe.UPDATE_ONCE
	probe.name = "LagunaProbe"
	add_child(probe)
	var wet := Decal.new()
	wet.size = Vector3(30, 6, 16)
	wet.modulate = Color(0.45, 0.28, 0.16, 0.55)
	wet.position = Vector3(0, 2, 110)
	wet.name = "OrillaMojada"
	add_child(wet)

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

func _foliage_mesh() -> ArrayMesh:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	# tronco
	_box_tris(st, Vector3(0, 1.6, 0), Vector3(0.35, 3.2, 0.35))
	# copa de moriche (vários volumes)
	_box_tris(st, Vector3(0, 4.4, 0), Vector3(2.4, 0.35, 0.4))
	_box_tris(st, Vector3(0, 4.6, 0), Vector3(0.4, 0.35, 2.4))
	_box_tris(st, Vector3(0.8, 5.1, 0.4), Vector3(1.6, 0.25, 0.3))
	_box_tris(st, Vector3(-0.7, 5.0, -0.3), Vector3(1.5, 0.25, 0.3))
	st.generate_normals()
	return st.commit()

func _box_tris(st: SurfaceTool, c: Vector3, s: Vector3) -> void:
	var hx := s.x * 0.5
	var hy := s.y * 0.5
	var hz := s.z * 0.5
	var p := [
		c + Vector3(-hx, -hy, -hz), c + Vector3(hx, -hy, -hz), c + Vector3(hx, hy, -hz), c + Vector3(-hx, hy, -hz),
		c + Vector3(-hx, -hy, hz), c + Vector3(hx, -hy, hz), c + Vector3(hx, hy, hz), c + Vector3(-hx, hy, hz),
	]
	var faces := [[0,1,2,3],[5,4,7,6],[4,0,3,7],[1,5,6,2],[3,2,6,7],[4,5,1,0]]
	for f in faces:
		st.set_uv(Vector2(0, 0)); st.add_vertex(p[f[0]])
		st.set_uv(Vector2(1, 0)); st.add_vertex(p[f[1]])
		st.set_uv(Vector2(1, 1)); st.add_vertex(p[f[2]])
		st.set_uv(Vector2(0, 0)); st.add_vertex(p[f[0]])
		st.set_uv(Vector2(1, 1)); st.add_vertex(p[f[2]])
		st.set_uv(Vector2(0, 1)); st.add_vertex(p[f[3]])

func _build_vegetation_hints() -> void:
	var mm := MultiMeshInstance3D.new()
	var multi := MultiMesh.new()
	multi.transform_format = MultiMesh.TRANSFORM_3D
	multi.mesh = _foliage_mesh()
	multi.instance_count = 36
	mm.multimesh = multi
	mm.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	var mat := ShaderMaterial.new()
	mat.shader = load("res://shaders/foliage_wind.gdshader")
	mm.material_override = mat
	mm.add_to_group("canaima_foliage")
	for i in multi.instance_count:
		var ang := randf() * TAU
		var t := Transform3D(Basis(Vector3.UP, ang).scaled(Vector3.ONE * randf_range(0.75, 1.25)), Vector3(randf_range(-160, 160), 0.2, randf_range(-40, 160)))
		multi.set_instance_transform(i, t)
	add_child(mm)
	# pastizal baixo
	var grass := MultiMeshInstance3D.new()
	var gm := MultiMesh.new()
	gm.transform_format = MultiMesh.TRANSFORM_3D
	var blade := BoxMesh.new()
	blade.size = Vector3(0.12, 0.7, 0.04)
	gm.mesh = blade
	gm.instance_count = 80
	grass.multimesh = gm
	grass.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	var gmat := ShaderMaterial.new()
	gmat.shader = load("res://shaders/foliage_wind.gdshader")
	gmat.set_shader_parameter("leaf_color", Color("#8C9642"))
	gmat.set_shader_parameter("wind_amp", 0.7)
	grass.material_override = gmat
	grass.add_to_group("canaima_foliage")
	for i in gm.instance_count:
		gm.set_instance_transform(i, Transform3D(Basis(), Vector3(randf_range(-170, 170), 0.35, randf_range(-30, 170))))
	add_child(grass)

func _pickup(pos: Vector3, kind: String, color: Color) -> void:
	var area := Area3D.new()
	area.position = pos
	area.set_meta("kind", kind)
	var shape := CollisionShape3D.new()
	var sphere := SphereShape3D.new()
	sphere.radius = 1.3
	shape.shape = sphere
	area.add_child(shape)
	var vis := MeshInstance3D.new()
	var ball := SphereMesh.new()
	ball.radius = 0.28 if kind == "fruta" else 0.18
	ball.height = ball.radius * 2.0
	vis.mesh = ball
	var mat := StandardMaterial3D.new()
	mat.albedo_color = color
	vis.material_override = mat
	area.add_child(vis)
	area.body_entered.connect(func(body: Node) -> void:
		if not body.is_in_group("player"):
			return
		if body.has_method("grant_resource"):
			body.grant_resource(kind)
		area.queue_free()
	)
	add_child(area)

func _build_pickups() -> void:
	var spots := [
		Vector3(-20, 1.2, 20), Vector3(35, 1.2, 55), Vector3(-48, 1.2, 90),
		Vector3(12, 1.2, 130), Vector3(70, 1.2, 40), Vector3(-80, 1.2, 10),
	]
	for p in spots:
		_pickup(p, "fruta", Color(0.95, 0.72, 0.15))
	_pickup(Vector3(8, 1.0, 70), "agua", Color(0.35, 0.75, 0.95))
	_pickup(Vector3(-30, 1.0, 140), "agua", Color(0.35, 0.75, 0.95))

