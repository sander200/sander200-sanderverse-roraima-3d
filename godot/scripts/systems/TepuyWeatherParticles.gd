extends Node3D
class_name TepuyWeatherParticles
## Sistema de Partículas Meteorológicas de Canaima y Tepuyes — Godot 4.5 Forward+
## Simula:
##   1. Neblina matinal difusa (GPUParticles3D) que abraza los valles y la cima del tepuy,
##      integrada con DayNightCycle24h para dispersión solar cálida al amanecer (04:45–08:45)
##   2. Chubascos de lluvia tropical característicos del topo de los tepuyes con viento diagonal
##   3. Rocío / salpicaduras húmedas finas sobre la meseta y selva
##
## 100% fotorrealista natural (sin bioluminiscencia artificial) y 100% procedural.

@export var auto_rain_squalls := true
@export var summit_altitude_threshold := 28.0

var dawn_mist_gpu: GPUParticles3D
var rain_gpu: GPUParticles3D
var spray_gpu: GPUParticles3D

var _mist_mat: StandardMaterial3D
var _rain_mat: StandardMaterial3D
var _spray_mat: StandardMaterial3D
var _mist_proc: ParticleProcessMaterial
var _rain_proc: ParticleProcessMaterial

var _env: Environment
var _base_vol_density := 0.0115
var _base_fog_scatter := 0.55

var _hour := 6.2
var _night_factor := 0.0
var _crimson_factor := 0.2
var _sun_color := Color(1.0, 0.86, 0.72)

var _squall_timer := 18.0
var _rain_target := 0.0
var _rain_level := 0.0
var _dawn_mist_level := 0.0

var _rng := RandomNumberGenerator.new()

func _ready() -> void:
	_rng.seed = 9092026
	_bind_environment()
	_build_dawn_mist_particles()
	_build_tropical_rain_particles()
	_build_summit_spray_particles()

func _bind_environment() -> void:
	var root := get_parent()
	if root != null and root.has_node("WorldEnvironment"):
		var we := root.get_node("WorldEnvironment") as WorldEnvironment
		if we != null and we.environment != null:
			_env = we.environment
			_base_vol_density = _env.volumetric_fog_density
			_base_fog_scatter = _env.fog_sun_scatter

func sync_lighting(hour: float, sun_col: Color, night_factor: float, crimson_factor: float = 0.0) -> void:
	_hour = fposmod(hour, 24.0)
	_sun_color = sun_col
	_night_factor = clampf(night_factor, 0.0, 1.0)
	_crimson_factor = clampf(crimson_factor, 0.0, 1.0)

func _make_soft_puff_texture() -> ImageTexture:
	var size := 96
	var img := Image.create(size, size, false, Image.FORMAT_RGBA8)
	var c := float(size - 1) * 0.5
	for y in size:
		for x in size:
			var dx := (float(x) - c) / c
			var dy := (float(y) - c) / c
			var r2 := dx * dx + dy * dy
			var radial := exp(-r2 * 2.9) * clampf(1.0 - r2, 0.0, 1.0)
			var wisp := 0.72 + 0.28 * sin(dx * 3.1 + dy * 2.4) * cos(dy * 2.7 - dx * 1.9)
			var a := clampf(radial * wisp * 0.62, 0.0, 1.0)
			img.set_pixel(x, y, Color(1.0, 1.0, 1.0, a))
	return ImageTexture.create_from_image(img)

func _make_rain_streak_texture() -> ImageTexture:
	var img := Image.create(8, 48, false, Image.FORMAT_RGBA8)
	for y in 48:
		var v := float(y) / 47.0
		var v_fade := sin(v * PI)
		for x in 8:
			var u := absf((float(x) - 3.5) / 3.5)
			var a := clampf((1.0 - u) * v_fade * 0.78, 0.0, 1.0)
			img.set_pixel(x, y, Color(0.92, 0.96, 1.0, a))
	return ImageTexture.create_from_image(img)

func _build_dawn_mist_particles() -> void:
	dawn_mist_gpu = GPUParticles3D.new()
	dawn_mist_gpu.name = "DawnMorningMistGPU"
	dawn_mist_gpu.amount = 165
	dawn_mist_gpu.lifetime = 11.5
	dawn_mist_gpu.preprocess = 5.0
	dawn_mist_gpu.visibility_aabb = AABB(Vector3(-90, -25, -90), Vector3(180, 65, 180))

	_mist_proc = ParticleProcessMaterial.new()
	_mist_proc.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_BOX
	_mist_proc.emission_box_extents = Vector3(58.0, 6.5, 58.0)
	_mist_proc.direction = Vector3(1.0, 0.12, 0.55).normalized()
	_mist_proc.spread = 22.0
	_mist_proc.gravity = Vector3(0.0, 0.06, 0.0) # leve ascenso térmico matinal
	_mist_proc.initial_velocity_min = 0.6
	_mist_proc.initial_velocity_max = 1.65
	_mist_proc.scale_min = 0.85
	_mist_proc.scale_max = 1.85
	dawn_mist_gpu.process_material = _mist_proc

	_mist_mat = StandardMaterial3D.new()
	_mist_mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	_mist_mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	_mist_mat.billboard_mode = BaseMaterial3D.BILLBOARD_PARTICLES
	_mist_mat.depth_draw_mode = BaseMaterial3D.DEPTH_DRAW_DISABLED
	_mist_mat.albedo_texture = _make_soft_puff_texture()
	_mist_mat.albedo_color = Color(0.96, 0.88, 0.80, 0.28)
	_mist_mat.proximity_fade_enabled = true
	_mist_mat.proximity_fade_distance = 5.0

	var quad := QuadMesh.new()
	quad.size = Vector2(16.0, 11.5)
	quad.material = _mist_mat
	dawn_mist_gpu.draw_pass_1 = quad
	add_child(dawn_mist_gpu)

func _build_tropical_rain_particles() -> void:
	rain_gpu = GPUParticles3D.new()
	rain_gpu.name = "TepuyTropicalRainGPU"
	rain_gpu.amount = 1400
	rain_gpu.lifetime = 1.45
	rain_gpu.preprocess = 1.0
	rain_gpu.visibility_aabb = AABB(Vector3(-42, -32, -42), Vector3(84, 64, 84))

	_rain_proc = ParticleProcessMaterial.new()
	_rain_proc.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_BOX
	_rain_proc.emission_box_extents = Vector3(28.0, 2.0, 28.0)
	_rain_proc.direction = Vector3(0.24, -1.0, 0.14).normalized()
	_rain_proc.spread = 5.0
	_rain_proc.gravity = Vector3(3.2, -26.0, 1.8)
	_rain_proc.initial_velocity_min = 18.0
	_rain_proc.initial_velocity_max = 26.0
	rain_gpu.process_material = _rain_proc

	_rain_mat = StandardMaterial3D.new()
	_rain_mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	_rain_mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	_rain_mat.billboard_mode = BaseMaterial3D.BILLBOARD_FIXED_Y
	_rain_mat.depth_draw_mode = BaseMaterial3D.DEPTH_DRAW_DISABLED
	_rain_mat.albedo_texture = _make_rain_streak_texture()
	_rain_mat.albedo_color = Color(0.84, 0.91, 0.98, 0.0)

	var quad := QuadMesh.new()
	quad.size = Vector2(0.08, 1.65)
	quad.material = _rain_mat
	rain_gpu.draw_pass_1 = quad
	rain_gpu.emitting = false
	add_child(rain_gpu)

func _build_summit_spray_particles() -> void:
	spray_gpu = GPUParticles3D.new()
	spray_gpu.name = "SummitRainSprayGPU"
	spray_gpu.amount = 160
	spray_gpu.lifetime = 3.2
	spray_gpu.visibility_aabb = AABB(Vector3(-32, -14, -32), Vector3(64, 30, 64))

	var sp_proc := ParticleProcessMaterial.new()
	sp_proc.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_BOX
	sp_proc.emission_box_extents = Vector3(22.0, 5.0, 22.0)
	sp_proc.direction = Vector3(1.0, 0.15, 0.6).normalized()
	sp_proc.spread = 35.0
	sp_proc.gravity = Vector3(0.8, -0.35, 0.4)
	sp_proc.initial_velocity_min = 0.8
	sp_proc.initial_velocity_max = 2.4
	spray_gpu.process_material = sp_proc

	_spray_mat = StandardMaterial3D.new()
	_spray_mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	_spray_mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	_spray_mat.billboard_mode = BaseMaterial3D.BILLBOARD_PARTICLES
	_spray_mat.depth_draw_mode = BaseMaterial3D.DEPTH_DRAW_DISABLED
	_spray_mat.albedo_texture = _make_soft_puff_texture()
	_spray_mat.albedo_color = Color(0.90, 0.95, 0.99, 0.0)

	var quad := QuadMesh.new()
	quad.size = Vector2(0.95, 0.95)
	quad.material = _spray_mat
	spray_gpu.draw_pass_1 = quad
	spray_gpu.emitting = false
	add_child(spray_gpu)

func _compute_dawn_mist_curve(hour: float, on_summit: bool) -> float:
	var rise := smoothstep(4.45, 5.75, hour)
	var burn_start := 7.35 if on_summit else 6.95
	var burn_end := 9.45 if on_summit else 8.85
	var burn_off := 1.0 - smoothstep(burn_start, burn_end, hour)
	return clampf(rise * burn_off, 0.0, 1.0)

func _process(delta: float) -> void:
	var cam := get_viewport().get_camera_3d()
	var cam_pos := cam.global_position if cam != null else Vector3(0.0, 6.0, 20.0)
	var on_summit := cam_pos.y > summit_altitude_threshold

	# Seguir suavemente a câmera mantendo os bancos de neblina e chuva ao redor do explorador
	dawn_mist_gpu.global_position = Vector3(cam_pos.x, cam_pos.y + (0.5 if on_summit else -1.5), cam_pos.z)
	rain_gpu.global_position = Vector3(cam_pos.x, cam_pos.y + 18.0, cam_pos.z)
	spray_gpu.global_position = Vector3(cam_pos.x, cam_pos.y + 1.0, cam_pos.z)

	# Chubascos tropicais aleatórios (mais frequentes e intensos no topo dos tepuyes)
	if auto_rain_squalls:
		_squall_timer -= delta
		if _squall_timer <= 0.0:
			var rain_prob := 0.58 if on_summit else 0.34
			_rain_target = _rng.randf_range(0.55, 1.0) if _rng.randf() < rain_prob else 0.0
			_squall_timer = _rng.randf_range(16.0, 32.0)

	var damp := 1.0 - exp(-delta * 0.95)
	_rain_level = lerpf(_rain_level, _rain_target, damp)

	# Curva de neblina matinal difusa sincronizada com a iluminação de 24h
	var dawn_curve := _compute_dawn_mist_curve(_hour, on_summit)
	var mist_target := clampf(dawn_curve * (1.0 if on_summit else 0.88) + (0.35 if on_summit else 0.0) + _rain_level * 0.25, 0.0, 1.0)
	_dawn_mist_level = lerpf(_dawn_mist_level, mist_target, damp)

	# Paleta natural da neblina matinal: difusão dourado-pêssego ao amanhecer, prata lunar à noite
	var cool_mist := Color(0.84, 0.89, 0.94, 1.0)
	var warm_dawn := _sun_color.lerp(Color(0.98, 0.78, 0.62, 1.0), 0.45 + _crimson_factor * 0.3)
	var lunar_mist := Color(0.56, 0.64, 0.74, 1.0)
	var mist_col := cool_mist.lerp(warm_dawn, clampf(dawn_curve * 0.82, 0.0, 0.9)).lerp(lunar_mist, _night_factor * 0.78)
	mist_col.a = _dawn_mist_level * (0.36 if on_summit else 0.30)
	_mist_mat.albedo_color = mist_col
	dawn_mist_gpu.emitting = mist_col.a > 0.02

	# Chuva tropical inclinada pelo vento do tepuy
	var rain_alpha := _rain_level * (0.62 if on_summit else 0.52)
	var rain_col := Color(0.82, 0.90, 0.98, rain_alpha).lerp(_sun_color, 0.16 * (1.0 - _night_factor))
	rain_col.a = rain_alpha
	_rain_mat.albedo_color = rain_col
	_rain_proc.gravity = Vector3(5.6 if on_summit else 3.2, -29.0 if on_summit else -25.0, 3.0 if on_summit else 1.8)
	rain_gpu.emitting = rain_alpha > 0.03

	# Rocío fino e salpicaduras úmidas ao amanhecer ou durante chuva
	var spray_alpha := clampf(_rain_level * 0.42 + dawn_curve * 0.18 + (0.10 if on_summit else 0.0), 0.0, 0.50)
	var spray_col := Color(0.88, 0.94, 0.98, spray_alpha).lerp(warm_dawn, dawn_curve * 0.42)
	spray_col.a = spray_alpha
	_spray_mat.albedo_color = spray_col
	spray_gpu.emitting = spray_alpha > 0.03

	# Integrar a neblina matinal difusa de forma compositiva sobre o VolumetricFog do ciclo de 24h
	if _env != null:
		var env_mist_boost := 1.0 + _dawn_mist_level * 0.42 + _rain_level * 0.30
		_env.volumetric_fog_density = clampf(_env.volumetric_fog_density * env_mist_boost, 0.003, 0.034)
		_env.fog_sun_scatter = clampf(_base_fog_scatter + dawn_curve * 0.36, 0.2, 0.95)
		if dawn_curve > 0.04:
			_env.volumetric_fog_albedo = _env.volumetric_fog_albedo.lerp(warm_dawn, dawn_curve * 0.32)
