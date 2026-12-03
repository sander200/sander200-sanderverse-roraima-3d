extends Node3D
class_name NpcMarker

@export var player_path: NodePath
@export var show_radius: float = 3.5
@export var bob_height: float = 0.05
@export var bob_speed: float = 2.8

var _player: Node3D
var _base_y: float
var _time: float = 0.0
var is_dialogue_open: bool = false

func _ready() -> void:
	_base_y = position.y
	if not player_path.is_empty():
		_player = get_node_or_null(player_path) as Node3D

func _process(delta: float) -> void:
	if is_dialogue_open:
		visible = false
		return

	if not _player:
		var tree := get_tree()
		if tree and tree.current_scene:
			_player = tree.current_scene.find_child("Player", true, false) as Node3D

	if _player:
		var dist := global_position.distance_to(_player.global_position)
		visible = dist <= show_radius

	if visible:
		_time += delta * bob_speed
		position.y = _base_y + sin(_time) * bob_height

		var cam := get_viewport().get_camera_3d()
		if cam:
			var target := Vector3(cam.global_position.x, global_position.y, cam.global_position.z)
			if global_position.distance_squared_to(target) > 0.001:
				look_at(target, Vector3.UP)
				rotate_y(PI)
