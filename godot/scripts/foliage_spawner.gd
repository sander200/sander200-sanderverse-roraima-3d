extends MultiMeshInstance3D
class_name FoliageSpawner

const Terrain = preload("res://scripts/world/Terrain.gd")

@export var plant_mesh: Mesh
@export var instance_count: int = 1200
@export var area_size: Vector2 = Vector2(90.0, 90.0)
@export var min_height: float = 1.3
@export var max_height: float = 12.0

func _ready() -> void:
	if not plant_mesh:
		return
	populate_foliage()

func populate_foliage() -> void:
	var mm := MultiMesh.new()
	mm.transform_format = MultiMesh.TRANSFORM_3D
	mm.use_custom_data = true
	mm.mesh = plant_mesh
	mm.instance_count = instance_count

	var rng := RandomNumberGenerator.new()
	rng.seed = 42109

	# Gerar centros de clusters para distribuição orgânica (orquídeas nascem em grupos)
	var cluster_centers: Array[Vector2] = []
	for c in range(28):
		cluster_centers.append(Vector2(
			rng.randf_range(-area_size.x * 0.45, area_size.x * 0.45),
			rng.randf_range(-area_size.y * 0.45, area_size.y * 0.45)
		))

	var valid_idx := 0
	for i in range(instance_count):
		var center: Vector2 = cluster_centers[i % cluster_centers.size()]
		var radius := rng.randf_range(0.0, 4.5)
		var angle := rng.randf_range(0.0, TAU)
		var pos_xz := center + Vector2(cos(angle), sin(angle)) * radius

		var y := get_terrain_height(pos_xz.x, pos_xz.y)
		if y < min_height or y > max_height:
			y = min_height

		var xform := Transform3D()
		var scale_val := rng.randf_range(0.75, 1.35)
		xform.basis = Basis(Vector3.UP, rng.randf_range(0.0, TAU)).scaled(Vector3(scale_val, scale_val, scale_val))
		xform.origin = Vector3(pos_xz.x, y, pos_xz.y)

		mm.set_instance_transform(valid_idx, xform)

		# Variação sutil de cor (branco, lilás, rosa-orquídea de Roraima)
		var palette := [
			Color(1.0, 1.0, 1.0),
			Color(0.92, 0.85, 1.0),
			Color(1.0, 0.95, 0.98)
		]
		var col: Color = palette[rng.randi() % palette.size()]
		mm.set_instance_custom_data(valid_idx, col)
		valid_idx += 1

	mm.visible_instance_count = valid_idx
	multimesh = mm

func get_terrain_height(x: float, z: float) -> float:
	return Terrain.height(x, z)
