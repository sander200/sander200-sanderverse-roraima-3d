extends CharacterBody3D
## Sander: movimento em 3ª pessoa, corrida com energia, salto tolerante,
## nado em água funda (cabeça fora), escalada nos degraus de La Rampa,
## curiara e câmera com braço de mola (colisão + suavização).

signal stamina_changed(v: float, maxv: float)
signal state_changed(s: String)

enum S { GROUND, AIR, SWIM, CLIMB, CANOE, LOCKED }

const WALK := 3.4
const RUN := 6.6
const SWIM_SPEED := 2.3
const JUMP_V := 8.6
const COYOTE := 0.16
const BUFFER := 0.18
const CLIMB_SPEED := 1.9
const STAMINA_MAX := 100.0

var world
var main
var visual: SpriteCharacter
var state := S.GROUND
var stamina := STAMINA_MAX
var running := false          # alternado pelo botão de toque
var carrying := false         # cristal na mochila (mais lento)
var coyote_t := 0.0
var buffer_t := 0.0
var was_air := false
var air_time := 0.0
var climb_step: Dictionary = {}
var step_t := 0.0
var touch_move := Vector2.ZERO
var touch_look := Vector2.ZERO
var flashlight: SpotLight3D
var last_safe := Vector3.ZERO
var canoe: Node3D
var current_warned := false
var exhausted_t := 0.0

@onready var yaw_node: Node3D = $CamYaw
@onready var pitch_node: Node3D = $CamYaw/CamPitch
@onready var spring: SpringArm3D = $CamYaw/CamPitch/SpringArm3D
@onready var camera: Camera3D = $CamYaw/CamPitch/SpringArm3D/Camera3D

var cam_yaw := 0.0
var cam_pitch := -0.18
var cam_dist := 4.6

func _ready() -> void:
	visual = SpriteCharacter.new()
	visual.sprite_id = "sander"
	visual.name = "Visual"
	add_child(visual)
	visual.setup()
	spring.add_excluded_object(get_rid())
	flashlight = SpotLight3D.new()
	flashlight.light_energy = 3.0; flashlight.spot_range = 22.0; flashlight.spot_angle = 28.0
	flashlight.position = Vector3(0, 1.45, -0.3); flashlight.visible = false
	flashlight.shadow_enabled = false
	add_child(flashlight)
	last_safe = global_position

func set_state(s: int) -> void:
	if s == state:
		return
	state = s
	state_changed.emit(S.keys()[s])

func toggle_flashlight() -> void:
	flashlight.visible = not flashlight.visible
	AudioManager.play_sfx("ui", -6.0)

# ---------------- entrada ----------------
func _unhandled_input(e: InputEvent) -> void:
	if e is InputEventMouseMotion and Input.mouse_mode == Input.MOUSE_MODE_CAPTURED:
		var sens: float = GameState.settings["sensitivity"] * 0.0035
		cam_yaw -= e.relative.x * sens
		cam_pitch -= e.relative.y * sens * (-1.0 if GameState.settings["invert_y"] else 1.0)
	elif e is InputEventMouseButton and e.pressed:
		if e.button_index == MOUSE_BUTTON_WHEEL_UP: cam_dist = maxf(2.2, cam_dist - 0.4)
		elif e.button_index == MOUSE_BUTTON_WHEEL_DOWN: cam_dist = minf(9.0, cam_dist + 0.4)

func move_input() -> Vector2:
	var v := Input.get_vector("move_left", "move_right", "move_forward", "move_back")
	if touch_move.length() > 0.0:
		v = touch_move
	var dz: float = GameState.settings["deadzone"]
	if v.length() < dz:
		return Vector2.ZERO
	return v.normalized() * ((v.length() - dz) / (1.0 - dz))

func _process(delta: float) -> void:
	# câmera (gamepad + toque)
	var look := Input.get_vector("look_left", "look_right", "look_up", "look_down") * 2.4 * delta
	look += touch_look; touch_look = Vector2.ZERO
	var sens: float = GameState.settings["sensitivity"]
	cam_yaw -= look.x * sens
	cam_pitch -= look.y * sens * (-1.0 if GameState.settings["invert_y"] else 1.0)
	cam_pitch = clampf(cam_pitch, -1.15, 0.55)
	var smooth := 1.0 - exp(-14.0 * delta)
	yaw_node.rotation.y = lerp_angle(yaw_node.rotation.y, cam_yaw, smooth)
	pitch_node.rotation.x = lerpf(pitch_node.rotation.x, cam_pitch, smooth)
	var target_dist := cam_dist * (1.25 if state == S.CANOE else 1.0)
	spring.spring_length = lerpf(spring.spring_length, target_dist, 1.0 - exp(-4.0 * delta))
	if flashlight.visible:
		flashlight.rotation.y = visual.rotation.y

# ---------------- física ----------------
func _physics_process(delta: float) -> void:
	match state:
		S.LOCKED:
			velocity = velocity.move_toward(Vector3.ZERO, 30.0 * delta)
			velocity.y -= 24.0 * delta
			move_and_slide()
			visual.set_speed(0.0)
			if is_on_floor(): visual.play("locomotion")
		S.CANOE:
			_canoe_follow()
		S.CLIMB:
			_climb(delta)
		_:
			_move(delta)
	stamina_changed.emit(stamina, STAMINA_MAX)

func _move(delta: float) -> void:
	var inp := move_input()
	var cam_basis := Basis(Vector3.UP, yaw_node.global_rotation.y)
	var dir := (cam_basis * Vector3(inp.x, 0, inp.y))
	var ground_y: float = world.h_at(global_position.x, global_position.z)
	var depth := Terrain.WATER_Y - ground_y
	var feet_under := Terrain.WATER_Y - global_position.y
	var swimming := depth > 1.25 and feet_under > 1.0
	var wading := depth > 0.25 and feet_under > 0.2 and not swimming
	var want_run := (Input.is_action_pressed("run") or running) and inp.length() > 0.2
	var exhausted := exhausted_t > 0.0
	exhausted_t = maxf(0.0, exhausted_t - delta)
	var speed := WALK
	if swimming:
		set_state(S.SWIM)
		var diving := Input.is_action_pressed("dive")
		speed = SWIM_SPEED * (0.72 if diving else 1.0)
		stamina = maxf(0.0, stamina - (7.5 if diving else 2.2) * delta)
		if stamina <= 1.0:
			diving = false
	else:
		if want_run and stamina > 1.0 and not exhausted:
			speed = RUN
			stamina = maxf(0.0, stamina - 13.0 * delta)
			if stamina <= 1.0:
				exhausted_t = 2.0
				AudioManager.play_sfx("step", -2.0, 0.6)
		else:
			stamina = minf(STAMINA_MAX, stamina + 16.0 * delta)
		if wading: speed *= 0.65
		if carrying: speed *= 0.8
	var hv := Vector3(velocity.x, 0, velocity.z)
	var target := dir * speed
	var accel := 10.0 if is_on_floor() or swimming else 3.5
	hv = hv.lerp(target, 1.0 - exp(-accel * delta))
	# correnteza no rio (perigo anunciado: empurra rio abaixo)
	if swimming or wading:
		var dr := Terrain.dist_to_river(global_position.x, global_position.z)
		var lagoon := Vector2(global_position.x, global_position.z).distance_to(Terrain.LAGUNA["c"]) < 40.0
		if dr < 9.0 and not lagoon:
			var f := Terrain.river_flow(global_position.x, global_position.z) * (1.5 if swimming else 0.6)
			hv += Vector3(f.x, 0, f.y) * delta * 6.0
			if swimming and not current_warned and main:
				current_warned = true
				main.toast_line("corriente")
	velocity.x = hv.x; velocity.z = hv.z
	if swimming:
		var diving := Input.is_action_pressed("dive") and stamina > 1.0
		var target_y := Terrain.WATER_Y - (3.35 if diving else 1.18)
		velocity.y = (target_y - global_position.y) * (3.2 if diving else 4.0)
		if Input.is_action_just_pressed("jump") and not diving:
			velocity.y = 3.2
	else:
		if is_on_floor():
			coyote_t = COYOTE
			if was_air:
				if air_time > 0.35:
					visual.force("land")
					AudioManager.play_sfx("step", -2.0, 0.8)
				was_air = false
			air_time = 0.0
			if state != S.GROUND: set_state(S.GROUND)
			var n: Vector3 = get_floor_normal()
			if n.y > 0.8 and depth < 0.3:
				last_safe = global_position
		else:
			coyote_t -= delta
			air_time += delta
			was_air = true
			velocity.y -= 24.0 * delta
			if state != S.AIR: set_state(S.AIR)
		if Input.is_action_just_pressed("jump"):
			buffer_t = BUFFER
		buffer_t -= delta
		if buffer_t > 0.0 and coyote_t > 0.0:
			velocity.y = JUMP_V
			buffer_t = 0.0; coyote_t = 0.0
			visual.force("jump")
			AudioManager.play_sfx("jump", -8.0)
	move_and_slide()
	# escalada nos degraus de La Rampa
	if not swimming and is_on_wall() and inp.length() > 0.3:
		var step := _near_step()
		if not step.is_empty():
			climb_step = step
			set_state(S.CLIMB)
			velocity = Vector3.ZERO
			return
	# virar o corpo na direção do movimento
	var flat := Vector3(velocity.x, 0, velocity.z)
	if flat.length() > 0.3:
		var target_yaw := atan2(-flat.x, -flat.z)
		visual.rotation.y = lerp_angle(visual.rotation.y, target_yaw, 1.0 - exp(-10.0 * delta))
		# passos
		if is_on_floor() and not wading:
			step_t -= delta * flat.length()
			if step_t <= 0.0:
				step_t = 1.25
				AudioManager.play_sfx("step", -16.0 + flat.length(), randf_range(0.85, 1.15))
		elif wading:
			step_t -= delta * flat.length()
			if step_t <= 0.0:
				step_t = 1.6; AudioManager.play_sfx("splash", -14.0, randf_range(0.9, 1.2))
	# animação
	if swimming:
		visual.play("swim")
	elif not is_on_floor() and air_time > 0.12:
		if visual.current != "jump":
			visual.play("fall")
	elif visual.current != "land":
		visual.play("locomotion")
		visual.set_speed(flat.length())
	if world and global_position.y < -25.0:
		respawn()

func _near_step() -> Dictionary:
	for s in world.ramp_steps:
		var p: Vector3 = s["pos"]
		var d := Vector2(global_position.x - p.x, global_position.z - p.z).length()
		if d < 3.2 and global_position.y > p.y - 1.0 and global_position.y < float(s["top"]) - 0.3:
			return s
	return {}

func _climb(delta: float) -> void:
	var inp := move_input()
	var top: float = climb_step["top"]
	var p: Vector3 = climb_step["pos"]
	var dirx: Vector3 = climb_step["dir"]
	visual.rotation.y = lerp_angle(visual.rotation.y, atan2(-dirx.x, -dirx.z), 0.3)
	if inp.length() > 0.2:
		stamina -= 22.0 * delta
		velocity = Vector3(0, CLIMB_SPEED, 0)
		visual.play("climb")
	else:
		velocity = Vector3.ZERO
		stamina -= 6.0 * delta
	move_and_slide()
	if stamina <= 0.0:
		stamina = 0.0
		exhausted_t = 2.5
		set_state(S.AIR)
		velocity = -dirx * 2.0
		if main: main.toast(Content.t("no_stamina"))
		return
	if global_position.y >= top - 0.05:
		global_position = Vector3(global_position.x, top + 0.1, global_position.z) + dirx * 0.9
		velocity = Vector3.ZERO
		set_state(S.GROUND)
		visual.force("land")
	elif Input.is_action_just_pressed("jump") and inp.y > 0.5:
		set_state(S.AIR); velocity = -dirx * 3.0 + Vector3(0, 3, 0)

func respawn() -> void:
	velocity = Vector3.ZERO
	global_position = last_safe + Vector3(0, 0.5, 0)
	if main:
		main.toast(Content.t("respawn"))

# ---------------- curiara ----------------
func enter_canoe(c: Node3D) -> void:
	canoe = c
	set_state(S.CANOE)
	collision_layer = 0; collision_mask = 0
	visual.play("sit_paddle")

func exit_canoe(to: Vector3) -> void:
	canoe = null
	collision_layer = 1; collision_mask = 1
	global_position = to
	velocity = Vector3.ZERO
	set_state(S.GROUND)
	visual.play("locomotion")

func _canoe_follow() -> void:
	if canoe == null:
		return
	global_position = canoe.global_position + canoe.global_transform.basis * Vector3(0, 0.12, 0.4)
	visual.rotation.y = canoe.global_rotation.y
	visual.play("sit_paddle")
	stamina = minf(STAMINA_MAX, stamina + 0.3)

func grant_resource(kind: String) -> void:
	if kind == "fruta":
		stamina = minf(STAMINA_MAX, stamina + 28.0)
		var inv: Dictionary = GameState.data.get("inventory", {})
		inv["fruta"] = int(inv.get("fruta", 0)) + 1
		GameState.data["inventory"] = inv
		if main:
			main.toast("Fruta +" + str(inv["fruta"]) + "  · energia recuperada")
	elif kind == "agua":
		stamina = minf(STAMINA_MAX, stamina + 40.0)
		if main:
			main.toast("Água doce · cantimplora cheia")
	stamina_changed.emit(stamina, STAMINA_MAX)

