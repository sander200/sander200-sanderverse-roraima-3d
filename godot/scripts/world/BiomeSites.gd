extends Node3D
class_name BiomeSites
## Salto Ángel, Garganta de Kavac e Quebrada de Jaspe em volume 3D.

func _ready() -> void:
	_salto_angel()
	_kavac()
	_jaspe()

func _water(pos: Vector3, size: Vector2, biome: int, y: float) -> void:
	var water := MeshInstance3D.new()
	var mesh := PlaneMesh.new()
	mesh.size = size
	water.mesh = mesh
	water.position = pos + Vector3(0, y, 0)
	var mat := ShaderMaterial.new()
	mat.shader = load("res://shaders/canaima_water_mobile.gdshader")
	mat.set_shader_parameter("biome", biome)
	water.material_override = mat
	add_child(water)

func _box(pos: Vector3, size: Vector3, color: Color, name_s: String) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	var box := BoxMesh.new()
	box.size = size
	mi.mesh = box
	mi.position = pos
	var mat := StandardMaterial3D.new()
	mat.albedo_color = color
	mat.roughness = 0.82
	mi.material_override = mat
	mi.name = name_s
	add_child(mi)
	var body := StaticBody3D.new()
	var col := CollisionShape3D.new()
	var shape := BoxShape3D.new()
	shape.size = size
	col.shape = shape
	body.position = pos
	body.add_child(col)
	add_child(body)
	return mi

func _salto_angel() -> void:
	# Mirador + parede + queda
	_box(Vector3(28, 18, -130), Vector3(36, 48, 14), Color("#B87A56"), "ParedAngel")
	_box(Vector3(8, 42, -118), Vector3(22, 3, 10), Color("#A87B56"), "MiradorLaime")
	var fall := MeshInstance3D.new()
	var plane := PlaneMesh.new()
	plane.size = Vector2(10, 46)
	fall.mesh = plane
	fall.position = Vector3(40, 24, -124)
	fall.rotation_degrees = Vector3(0, 0, 0)
	var mat := StandardMaterial3D.new()
	mat.albedo_color = Color(0.92, 0.95, 0.98, 0.72)
	mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	mat.roughness = 0.18
	fall.material_override = mat
	fall.name = "CascadaAngel"
	add_child(fall)
	var mist := GPUParticles3D.new()
	var pmat := ParticleProcessMaterial.new()
	pmat.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_BOX
	pmat.emission_box_extents = Vector3(6, 1, 4)
	pmat.direction = Vector3(0, 1, 0)
	pmat.spread = 30.0
	pmat.initial_velocity_min = 0.4
	pmat.initial_velocity_max = 1.4
	pmat.gravity = Vector3(0, 0.2, 0)
	mist.process_material = pmat
	mist.amount = 48
	mist.lifetime = 3.2
	mist.position = Vector3(40, 2, -118)
	var draw := QuadMesh.new()
	draw.size = Vector2(1.4, 1.4)
	mist.draw_pass_1 = draw
	add_child(mist)
	_water(Vector3(36, 0, -100), Vector2(70, 40), 0, 0.4)

func _kavac() -> void:
	# Cañón inundado
	_box(Vector3(-110, 8, 30), Vector3(8, 22, 70), Color("#2E2927"), "KavacWallL")
	_box(Vector3(-70, 8, 30), Vector3(8, 22, 70), Color("#2E2927"), "KavacWallR")
	_box(Vector3(-90, 20, 30), Vector3(40, 3, 50), Color("#3A332E"), "KavacRoof")
	var hole := OmniLight3D.new()
	hole.light_color = Color(0.85, 0.92, 1.0)
	hole.light_energy = 2.4
	hole.omni_range = 28.0
	hole.position = Vector3(-90, 16, 10)
	add_child(hole)
	_water(Vector3(-90, 0, 30), Vector2(28, 60), 1, 1.2)

func _jaspe() -> void:
	var bed := MeshInstance3D.new()
	var mesh := PlaneMesh.new()
	mesh.size = Vector2(48, 90)
	mesh.subdivide_width = 8
	mesh.subdivide_depth = 12
	bed.mesh = mesh
	bed.position = Vector3(170, 0.2, 90)
	var mat := StandardMaterial3D.new()
	mat.albedo_color = Color("#C83214")
	mat.roughness = 0.12
	mat.metallic_specular = 0.7
	bed.material_override = mat
	bed.name = "LechoJaspe"
	add_child(bed)
	_water(Vector3(170, 0, 90), Vector2(44, 86), 2, 0.55)
	var soot := Decal.new()
	soot.size = Vector3(12, 4, 10)
	soot.modulate = Color(0.15, 0.12, 0.1, 0.85)
	soot.position = Vector3(188, 2, 120)
	soot.name = "GarimpoSoot"
	add_child(soot)
