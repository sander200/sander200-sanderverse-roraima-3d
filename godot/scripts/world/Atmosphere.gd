extends Node3D
## Luz do sol (sombras longas de fim de tarde), céu estilizado, névoa leve e
## clima: sol / nublado / neblina / chuva / tempestade. Transições suaves.
## Volumétricos só ficam ligados na qualidade "alto" (economia no celular).

const SkyShader := preload("res://shaders/sky.gdshader")

var env: Environment
var sun: DirectionalLight3D
var sky_mat: ShaderMaterial
var rain: GPUParticles3D
var weather := "sol"
var storm := false
var target := {}
var current := {}
var follow: Node3D
var flash_t := 0.0
var thunder_t := 8.0
var quality := "medio"

const PRESETS := {
	"sol":     {"fog": 0.0010, "sun": 1.35, "cover": 0.38, "overcast": 0.0, "rain": 0.0, "fogc": Color(0.64, 0.72, 0.82), "amb": 0.55},
	"nublado": {"fog": 0.0028, "sun": 0.7, "cover": 0.75, "overcast": 0.35, "rain": 0.0, "fogc": Color(0.70, 0.74, 0.78), "amb": 0.6},
	"niebla":  {"fog": 0.030, "sun": 0.45, "cover": 0.9, "overcast": 0.6, "rain": 0.0, "fogc": Color(0.82, 0.85, 0.88), "amb": 0.75},
	"lluvia":  {"fog": 0.008, "sun": 0.35, "cover": 1.0, "overcast": 0.8, "rain": 1.0, "fogc": Color(0.55, 0.60, 0.66), "amb": 0.55},
}

func build(q: String) -> void:
	quality = q
	sky_mat = ShaderMaterial.new(); sky_mat.shader = SkyShader
	sky_mat.set_shader_parameter("hdri", load("res://assets/hdri/sky_partly_cloudy_2k.hdr"))
	var sky := Sky.new(); sky.sky_material = sky_mat
	sky.process_mode = Sky.PROCESS_MODE_QUALITY if q == "alto" else Sky.PROCESS_MODE_INCREMENTAL
	sky.radiance_size = Sky.RADIANCE_SIZE_128
	env = Environment.new()
	env.background_mode = Environment.BG_SKY; env.sky = sky
	env.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
	env.ambient_light_sky_contribution = 0.85
	env.ambient_light_energy = 0.55
	env.reflected_light_source = Environment.REFLECTION_SOURCE_SKY
	env.tonemap_mode = Environment.TONE_MAPPER_ACES
	env.tonemap_exposure = 1.0; env.tonemap_white = 6.0
	env.glow_enabled = q != "baixo"
	env.glow_intensity = 0.55; env.glow_bloom = 0.08; env.glow_hdr_threshold = 1.1
	env.fog_enabled = true
	env.fog_light_color = Color(0.64, 0.72, 0.82)
	env.fog_density = 0.0010
	env.fog_sky_affect = 0.12
	env.fog_aerial_perspective = 0.3
	# névoa baixa sobre rios e selva (neblina da manhã)
	env.fog_height = 2.0; env.fog_height_density = 0.006
	env.adjustment_enabled = true
	env.adjustment_saturation = 1.0; env.adjustment_contrast = 1.06
	if q == "alto":
		env.ssao_enabled = true; env.ssao_radius = 1.2; env.ssao_intensity = 1.4
	var we := WorldEnvironment.new(); we.environment = env
	add_child(we)
	sun = DirectionalLight3D.new(); sun.name = "Sun"
	# sol da manhã/tarde alinhado ao HDRI
	sun.rotation_degrees = Vector3(-48, -128, 0)  # mesma altura do sol no HDRI
	sun.light_color = Color(1.0, 0.94, 0.84)
	sun.light_energy = 1.35
	sun.shadow_enabled = true
	sun.directional_shadow_mode = DirectionalLight3D.SHADOW_PARALLEL_2_SPLITS if q != "alto" else DirectionalLight3D.SHADOW_PARALLEL_4_SPLITS
	sun.directional_shadow_max_distance = 90.0 if q != "baixo" else 45.0
	sun.shadow_blur = 1.5
	sun.shadow_bias = 0.04; sun.shadow_normal_bias = 1.2
	sun.light_angular_distance = 0.6
	add_child(sun)
	_build_rain()
	current = PRESETS["sol"].duplicate()
	target = current.duplicate()
	_apply(current)

func _build_rain() -> void:
	rain = GPUParticles3D.new(); rain.name = "Rain"
	rain.amount = 1400 if quality != "baixo" else 500
	rain.lifetime = 1.0; rain.emitting = false
	rain.visibility_aabb = AABB(Vector3(-30, -25, -30), Vector3(60, 50, 60))
	var pm := ParticleProcessMaterial.new()
	pm.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_BOX
	pm.emission_box_extents = Vector3(22, 1, 22)
	pm.direction = Vector3(0.15, -1, 0.05); pm.spread = 3.0
	pm.initial_velocity_min = 22.0; pm.initial_velocity_max = 26.0
	pm.gravity = Vector3(0, -9.8, 0)
	rain.process_material = pm
	var q := QuadMesh.new(); q.size = Vector2(0.02, 0.7)
	var m := StandardMaterial3D.new()
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	m.albedo_color = Color(0.8, 0.86, 0.95, 0.35)
	m.billboard_mode = BaseMaterial3D.BILLBOARD_FIXED_Y
	m.billboard_keep_scale = true
	q.material = m
	rain.draw_pass_1 = q
	rain.position.y = 18.0
	add_child(rain)

func set_weather(w: String, instant := false) -> void:
	if not PRESETS.has(w):
		return
	weather = w
	target = PRESETS[w].duplicate()
	if storm:
		target["rain"] = 1.0; target["sun"] = 0.2; target["overcast"] = 1.0; target["fogc"] = Color(0.42, 0.46, 0.55)
	if instant:
		current = target.duplicate(); _apply(current)

func set_storm(on: bool) -> void:
	storm = on
	set_weather("lluvia" if on else weather)

func _apply(c: Dictionary) -> void:
	env.fog_density = float(c["fog"])
	env.fog_light_color = c["fogc"]
	env.ambient_light_energy = float(c["amb"])
	sun.light_energy = float(c["sun"])
	sky_mat.set_shader_parameter("cloud_cover", float(c["cover"]))
	sky_mat.set_shader_parameter("overcast", float(c["overcast"]))
	var r := float(c["rain"])
	rain.emitting = r > 0.3
	AudioManager.set_layer("rain", r)

func _process(delta: float) -> void:
	if target.is_empty():
		return
	var k := 1.0 - exp(-0.6 * delta)
	var changed := false
	for key in ["fog", "sun", "cover", "overcast", "rain", "amb"]:
		var a: float = current[key]; var b: float = target[key]
		if absf(a - b) > 0.0005:
			current[key] = lerpf(a, b, k); changed = true
	var ca: Color = current["fogc"]; var cb: Color = target["fogc"]
	if not ca.is_equal_approx(cb):
		current["fogc"] = ca.lerp(cb, k); changed = true
	if changed:
		_apply(current)
	if follow:
		rain.global_position = follow.global_position + Vector3(0, 18, 0)
	if storm:
		thunder_t -= delta
		if thunder_t <= 0.0:
			thunder_t = randf_range(5.0, 11.0)
			flash_t = 0.25
			AudioManager.play_sfx("thunder", -2.0, randf_range(0.8, 1.1))
	if flash_t > 0.0:
		flash_t -= delta
		env.ambient_light_energy = float(current["amb"]) + (3.0 if flash_t > 0.12 else 0.0)
