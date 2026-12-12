extends Sprite3D
class_name CharacterSprite3D

@export var walk_frames: Array[int] = [0, 1, 2, 3]
@export var idle_frame: int = 0
@export var fps: float = 8.0

var _anim_timer: float = 0.0
var _frame_idx: int = 0
var _is_moving: bool = false

func _ready() -> void:
	# Garantir que o sprite não seja cortado e tenha recorte alfa limpo
	billboard = BaseMaterial3D.BILLBOARD_DISABLED
	alpha_cut = SpriteBase3D.ALPHA_CUT_DISCARD
	texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS
	shaded = true
	double_sided = true

func update_movement(velocity: Vector3, delta: float, camera_pos: Vector3) -> void:
	# 1. Orientação horizontal suave voltada para a câmera (sem inclinar para trás)
	var look_target := Vector3(camera_pos.x, global_position.y, camera_pos.z)
	if global_position.distance_squared_to(look_target) > 0.001:
		look_at(look_target, Vector3.UP)
		rotate_y(PI)

	# 2. Flip horizontal conforme direção do movimento
	if abs(velocity.x) > 0.08:
		flip_h = velocity.x < 0.0

	# 3. Troca de quadros determinística
	var horizontal_speed := Vector2(velocity.x, velocity.z).length()
	_is_moving = horizontal_speed > 0.15

	if _is_moving and walk_frames.size() > 0:
		_anim_timer += delta
		var step: float = 1.0 / maxf(fps, 1.0)
		if _anim_timer >= step:
			_anim_timer -= step
			_frame_idx = (_frame_idx + 1) % walk_frames.size()
		frame = walk_frames[_frame_idx]
	else:
		_anim_timer = 0.0
		_frame_idx = 0
		frame = idle_frame
