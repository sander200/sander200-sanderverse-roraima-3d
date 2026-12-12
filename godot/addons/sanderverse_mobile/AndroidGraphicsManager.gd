extends Node
class_name AndroidGraphicsManager
## Módulo independente de qualidade adaptativa para Android (Godot 4.7 Mobile).
## Não modifica scripts existentes. Adicione como AutoLoad ou nó filho na raiz.

## Nivel de calidad: 0 = Bajo, 1 = Medio, 2 = Alto
@export_range(0, 2) var quality_level: int = 0
@export var auto_adjust_fps: bool = true
@export var target_fps: int = 50

var _fps_check_timer: float = 0.0
const CHECK_INTERVAL: float = 3.0

func _ready() -> void:
	apply_quality_preset(quality_level)

func _process(delta: float) -> void:
	if not auto_adjust_fps:
		return
	_fps_check_timer += delta
	if _fps_check_timer >= CHECK_INTERVAL:
		_fps_check_timer = 0.0
		_evaluate_performance()

func _evaluate_performance() -> void:
	var current_fps := Engine.get_frames_per_second()
	if current_fps < target_fps - 8 and quality_level > 0:
		quality_level -= 1
		apply_quality_preset(quality_level)
	elif current_fps > target_fps + 12 and quality_level < 2:
		quality_level += 1
		apply_quality_preset(quality_level)

func apply_quality_preset(level: int) -> void:
	var viewport := get_viewport()
	if not viewport:
		return
	match level:
		0: # Gama baja
			viewport.scaling_3d_scale = 0.65
			viewport.msaa_3d = Viewport.MSAA_DISABLED
			_update_multimesh_density(0.45)
		1: # Gama media
			viewport.scaling_3d_scale = 0.80
			viewport.msaa_3d = Viewport.MSAA_2X
			_update_multimesh_density(0.75)
		2: # Gama alta
			viewport.scaling_3d_scale = 1.0
			viewport.msaa_3d = Viewport.MSAA_4X
			_update_multimesh_density(1.0)

func _update_multimesh_density(ratio: float) -> void:
	for node in get_tree().get_nodes_in_group("canaima_foliage"):
		var mm := node as MultiMeshInstance3D
		if mm == null or mm.multimesh == null:
			continue
		var total: int = mm.multimesh.instance_count
		mm.multimesh.visible_instance_count = int(float(total) * ratio)
