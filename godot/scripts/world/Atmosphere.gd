extends Node3D
## Iluminación global Forward+ y atmósfera inmersiva para "Sanderverse: Aventuras en Roraima":
## - Cielo procedural con PhysicalSkyMaterial (dispersión Rayleigh/Mie en hora dorada)
## - SDFGI (Signed Distance Field Global Illumination), SSR, SSAO y Glow/Bloom sutil
## - VolumetricFog global + niebla de profundidad cálida + FogVolumes (nubes bajas en la base
##   del tepuy, cinturón orográfico y corona de neblina en la cima)
## - DirectionalLight3D en ángulo rasante de hora dorada con Soft Shadows (4-split PSSM)
## - Clima dinámico suave: sol / nublado / niebla / lluvia / tormenta

signal weather_changed(new_weather: String)

const VolFogShader := preload("res://shaders/volumetric_fog.gdshader")
const GodRaysShader := preload("res://shaders/god_rays.gdshader")

var env: Environment
var sun: DirectionalLight3D
var sky_mat: PhysicalSkyMaterial
var rain: GPUParticles3D
var fog_volume_entries: Array[Dictionary] = [] # [{mat: ShaderMaterial, scale: float}]
var weather := "sol"
var storm := false
var auto_weather := true
var weather_timer := 38.0
var target := {}
var current := {}
var follow: Node3D
var flash_t := 0.0
var thunder_t := 8.0
var quality := "medio"

const PRESETS := {
	"sol": {
		"fog": 0.0036, "vol": 0.0044, "cap": 0.16, "hbias": 0.00, "aniso": 0.68,
		"sun": 2.45, "sun_col": Color(1.0, 0.84, 0.62),
		"turbidity": 11.5, "mie": 0.0085, "sky_energy": 1.18,
		"rain": 0.0, "wind": 0.28,
		"fogc": Color(0.95, 0.86, 0.74), "amb": 0.82,
	},
	"nublado": {
		"fog": 0.0072, "vol": 0.0082, "cap": 0.24, "hbias": 0.15, "aniso": 0.45,
		"sun": 1.15, "sun_col": Color(0.90, 0.88, 0.85),
		"turbidity": 26.0, "mie": 0.016, "sky_energy": 0.86,
		"rain": 0.0, "wind": 0.52,
		"fogc": Color(0.80, 0.81, 0.84), "amb": 0.76,
	},
	"niebla": {
		"fog": 0.0220, "vol": 0.0220, "cap": 0.46, "hbias": 0.46, "aniso": 0.28,
		"sun": 0.55, "sun_col": Color(0.90, 0.86, 0.80),
		"turbidity": 48.0, "mie": 0.028, "sky_energy": 0.74,
		"rain": 0.10, "wind": 0.42,
		"fogc": Color(0.87, 0.85, 0.82), "amb": 0.88,
	},
	"lluvia": {
		"fog": 0.0115, "vol": 0.0135, "cap": 0.34, "hbias": 0.24, "aniso": 0.38,
		"sun": 0.72, "sun_col": Color(0.76, 0.82, 0.90),
		"turbidity": 38.0, "mie": 0.022, "sky_energy": 0.62,
		"rain": 0.60, "wind": 0.90,
		"fogc": Color(0.72, 0.76, 0.80), "amb": 0.68,
	},
}

func build(q: String) -> void:
	quality = q

	# 1. Cielo procedural físicamente basado (PhysicalSkyMaterial) para hora dorada en Canaima
	sky_mat = PhysicalSkyMaterial.new()
	sky_mat.rayleigh_coefficient = 2.35
	sky_mat.rayleigh_color = Color(0.24, 0.46, 0.84)
	sky_mat.mie_coefficient = 0.0085
	sky_mat.mie_eccentricity = 0.84
	sky_mat.mie_color = Color(1.0, 0.80, 0.54)
	sky_mat.turbidity = 11.5
	sky_mat.sun_disk_scale = 1.65
	sky_mat.ground_color = Color(0.22, 0.17, 0.12)
	sky_mat.energy_multiplier = 1.18
	sky_mat.use_debanding = true

	var sky := Sky.new()
	sky.sky_material = sky_mat
	sky.process_mode = Sky.PROCESS_MODE_QUALITY if q == "alto" else Sky.PROCESS_MODE_INCREMENTAL
	sky.radiance_size = Sky.RADIANCE_SIZE_256 if q == "alto" else Sky.RADIANCE_SIZE_128

	# 2. WorldEnvironment Forward+: SDFGI, SSR, SSAO, Glow/Bloom sutil y ACES Filmic
	env = Environment.new()
	env.background_mode = Environment.BG_SKY
	env.sky = sky
	env.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
	env.ambient_light_sky_contribution = 0.90
	env.ambient_light_energy = 0.95
	env.reflected_light_source = Environment.REFLECTION_SOURCE_SKY

	# Tone Mapping cinematográfico ACES + ajuste de color cálido de Gran Sabana
	env.tonemap_mode = Environment.TONE_MAPPER_ACES
	env.tonemap_exposure = 1.04
	env.tonemap_white = 6.5
	env.adjustment_enabled = true
	env.adjustment_brightness = 1.02
	env.adjustment_contrast = 1.12
	env.adjustment_saturation = 1.18

	# SDFGI (Signed Distance Field Global Illumination - Forward+)
	env.sdfgi_enabled = q != "baixo"
	env.sdfgi_use_occlusion = true
	env.sdfgi_read_sky_light = true
	env.sdfgi_bounce_feedback = 0.58
	env.sdfgi_cascades = 6 if q == "alto" else 4
	env.sdfgi_min_cell_size = 0.35
	env.sdfgi_y_scale = Environment.SDFGI_Y_SCALE_75_PERCENT
	env.sdfgi_energy = 1.12
	env.sdfgi_normal_bias = 1.1
	env.sdfgi_probe_bias = 1.1

	# SSR (Reflejos en tiempo real en pantalla para la laguna, ríos y piedras húmedas)
	env.ssr_enabled = q != "baixo"
	env.ssr_max_steps = 96 if q == "alto" else 48
	env.ssr_fade_in = 0.12
	env.ssr_fade_out = 1.8
	env.ssr_depth_tolerance = 0.25

	# SSAO e SSIL para oclusão realista em grietas de roca, raízes e rebote esmeralda nas folhas
	env.ssao_enabled = q != "baixo"
	env.ssao_radius = 1.75
	env.ssao_intensity = 1.48
	env.ssao_power = 1.4
	env.ssao_detail = 0.58
	env.ssil_enabled = q == "alto"
	env.ssil_radius = 5.2
	env.ssil_intensity = 1.10

	# Glow / Bloom sutil para destellos solares en agua, cascada y bioluminescência noturna
	env.glow_enabled = q != "baixo"
	env.glow_normalized = true
	env.glow_intensity = 0.42
	env.glow_strength = 0.84
	env.glow_bloom = 0.09
	env.glow_hdr_threshold = 1.06
	env.glow_hdr_scale = 2.0
	env.glow_blend_mode = Environment.GLOW_BLEND_MODE_SOFTLIGHT

	# Exponential Height Fog cálida / brumosa para escala épica e otimização de LOD distante
	env.fog_enabled = true
	env.fog_mode = Environment.FOG_MODE_EXPONENTIAL
	env.fog_light_color = Color(0.95, 0.86, 0.74, 1.0)
	env.fog_light_energy = 1.05
	env.fog_sun_scatter = 0.46
	env.fog_density = 0.0018
	env.fog_sky_affect = 0.14
	env.fog_aerial_perspective = 0.50
	env.fog_height = 6.5
	env.fog_height_density = 0.015

	# VolumetricFog global Forward+ (haces dorados y bruma tropical)
	env.volumetric_fog_enabled = q != "baixo"
	env.volumetric_fog_density = 0.0022 if q == "alto" else 0.0015
	env.volumetric_fog_albedo = Color(0.96, 0.90, 0.82)
	env.volumetric_fog_emission = Color(0.08, 0.06, 0.04)
	env.volumetric_fog_emission_energy = 0.65
	env.volumetric_fog_anisotropy = 0.68
	env.volumetric_fog_length = 260.0 if q == "alto" else 165.0
	env.volumetric_fog_detail_spread = 2.0
	env.volumetric_fog_gi_inject = 1.0 if q == "alto" else 0.65
	env.volumetric_fog_sky_affect = 0.16
	env.volumetric_fog_temporal_reprojection_enabled = true
	env.volumetric_fog_temporal_reprojection_amount = 0.90

	var we := WorldEnvironment.new()
	we.name = "WorldEnvironment"
	we.environment = env
	add_child(we)

	# 3. DirectionalLight3D en ángulo rasante de hora dorada con Soft Shadows (4-split PSSM)
	sun = DirectionalLight3D.new()
	sun.name = "Sun"
	sun.rotation_degrees = Vector3(-22.0, -118.0, 0.0)
	sun.light_color = Color(1.0, 0.78, 0.52)  # golden hour mais quente (estilo FF7/Tales)
	sun.light_energy = 2.15
	sun.light_indirect_energy = 1.25
	sun.light_volumetric_fog_energy = 1.65
	sun.light_angular_distance = 1.15 # Penumbra suave físicamente realista
	sun.shadow_enabled = true
	sun.directional_shadow_mode = DirectionalLight3D.SHADOW_PARALLEL_4_SPLITS
	sun.directional_shadow_split_1 = 0.08
	sun.directional_shadow_split_2 = 0.24
	sun.directional_shadow_split_3 = 0.55
	sun.directional_shadow_blend_splits = true
	sun.directional_shadow_max_distance = 190.0 if q != "baixo" else 75.0
	sun.shadow_blur = 2.1
	sun.shadow_bias = 0.025
	sun.shadow_normal_bias = 1.35
	add_child(sun)

	_build_summit_fog_volumes()
	_build_god_rays()
	_build_rain()
	current = PRESETS["sol"].duplicate()
	target = current.duplicate()
	_apply(current)

func _build_god_rays() -> void:
	if quality == "baixo":
		return
	var root := Node3D.new()
	root.name = "GodRayShafts"
	add_child(root)
	var specs := [
		{"pos": Vector3(0.0, 42.0, -76.0), "size": Vector2(26.0, 74.0), "rot": Vector3(0.22, -0.32, -0.34)},
		{"pos": Vector3(-56.0, 48.0, -68.0), "size": Vector2(22.0, 70.0), "rot": Vector3(0.20, -0.20, -0.38)},
		{"pos": Vector3(58.0, 46.0, -64.0), "size": Vector2(22.0, 68.0), "rot": Vector3(0.20, 0.24, -0.36)},
		{"pos": Vector3(-18.0, 16.0, 52.0), "size": Vector2(14.0, 32.0), "rot": Vector3(0.18, -0.18, -0.32)},
		{"pos": Vector3(24.0, 16.0, 34.0), "size": Vector2(14.0, 32.0), "rot": Vector3(0.18, 0.22, -0.32)},
	]
	for idx in specs.size():
		var sp: Dictionary = specs[idx]
		var mi := MeshInstance3D.new()
		mi.name = "GodRay_%d" % idx
		var q := QuadMesh.new()
		q.size = sp["size"]
		mi.mesh = q
		var mat := ShaderMaterial.new()
		mat.shader = GodRaysShader
		mat.set_shader_parameter("intensity", 0.40)
		mi.material_override = mat
		mi.position = sp["pos"]
		mi.rotation = sp["rot"]
		mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		root.add_child(mi)

func _build_summit_fog_volumes() -> void:
	if quality == "baixo":
		return
	fog_volume_entries.clear()
	for i in Terrain.MESAS.size():
		var m: Dictionary = Terrain.MESAS[i]
		var c: Vector2 = m["c"]
		var r: Vector2 = m["r"]
		var h: float = float(m["h"])
		var is_main := i == 0

		# A. Nubes bajas envolviendo la base del tepuy (escala épica al pie del paredón)
		var base_fv := FogVolume.new()
		base_fv.name = "BaseCloudVolFog_%d" % i
		base_fv.shape = RenderingServer.FOG_VOLUME_SHAPE_ELLIPSOID
		base_fv.size = Vector3(r.x * 3.15, 22.0 if is_main else 16.0, r.y * 3.15)
		base_fv.position = Vector3(c.x, 16.0 if is_main else 12.0, c.y)
		var bmat := ShaderMaterial.new()
		bmat.shader = VolFogShader
		bmat.set_shader_parameter("base_density", 0.13 if is_main else 0.09)
		bmat.set_shader_parameter("noise_scale", 0.020)
		bmat.set_shader_parameter("edge_softness", 1.85)
		bmat.set_shader_parameter("wind_velocity", Vector2(1.1, 0.55))
		base_fv.material = bmat
		add_child(base_fv)
		fog_volume_entries.append({"mat": bmat, "scale": 0.78 if is_main else 0.58})

		# B. Corona de neblina volumétrica constante sobre la meseta del Monte Roraima
		var fv := FogVolume.new()
		fv.name = "SummitVolFog_%d" % i
		fv.shape = RenderingServer.FOG_VOLUME_SHAPE_ELLIPSOID
		fv.size = Vector3(r.x * 2.50, 28.0 if is_main else 20.0, r.y * 2.50)
		fv.position = Vector3(c.x, h + (6.5 if is_main else 4.0), c.y)
		var mat := ShaderMaterial.new()
		mat.shader = VolFogShader
		mat.set_shader_parameter("base_density", 0.16 if is_main else 0.11)
		mat.set_shader_parameter("noise_scale", 0.028 if is_main else 0.034)
		fv.material = mat
		add_child(fv)
		fog_volume_entries.append({"mat": mat, "scale": 1.0 if is_main else 0.72})

		# C. Cinturón orográfico a media altura en la pared vertical principal
		if is_main and quality == "alto":
			var belt := FogVolume.new()
			belt.name = "CliffBeltVolFog"
			belt.shape = RenderingServer.FOG_VOLUME_SHAPE_ELLIPSOID
			belt.size = Vector3(r.x * 2.85, h * 0.40, r.y * 2.85)
			belt.position = Vector3(c.x, h * 0.54, c.y)
			var cmat := ShaderMaterial.new()
			cmat.shader = VolFogShader
			cmat.set_shader_parameter("base_density", 0.10)
			cmat.set_shader_parameter("noise_scale", 0.022)
			belt.material = cmat
			add_child(belt)
			fog_volume_entries.append({"mat": cmat, "scale": 0.65})

func _build_rain() -> void:
	rain = GPUParticles3D.new()
	rain.name = "Rain"
	rain.amount = 1600 if quality != "baixo" else 500
	rain.lifetime = 1.0
	rain.emitting = false
	rain.visibility_aabb = AABB(Vector3(-30, -25, -30), Vector3(60, 50, 60))
	var pm := ParticleProcessMaterial.new()
	pm.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_BOX
	pm.emission_box_extents = Vector3(22, 1, 22)
	pm.direction = Vector3(0.15, -1, 0.05)
	pm.spread = 3.0
	pm.initial_velocity_min = 22.0
	pm.initial_velocity_max = 26.0
	pm.gravity = Vector3(0, -9.8, 0)
	rain.process_material = pm
	var q := QuadMesh.new()
	q.size = Vector2(0.02, 0.72)
	var m := StandardMaterial3D.new()
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	m.albedo_color = Color(0.84, 0.89, 0.96, 0.34)
	m.billboard_mode = BaseMaterial3D.BILLBOARD_FIXED_Y
	m.billboard_keep_scale = true
	q.material = m
	rain.draw_pass_1 = q
	rain.position.y = 18.0
	add_child(rain)

func set_weather(w: String, instant := false) -> void:
	if not PRESETS.has(w):
		return
	var changed := weather != w
	weather = w
	target = PRESETS[w].duplicate()
	if storm:
		target["rain"] = 1.0
		target["sun"] = 0.25
		target["turbidity"] = 58.0
		target["mie"] = 0.032
		target["sky_energy"] = 0.42
		target["fogc"] = Color(0.42, 0.46, 0.54)
		target["vol"] = 0.018
		target["cap"] = 0.38
		target["wind"] = 1.25
	if instant:
		current = target.duplicate()
		_apply(current)
	elif changed:
		weather_changed.emit(w)

func set_storm(on: bool) -> void:
	storm = on
	set_weather("lluvia" if on else weather)

func get_wind_strength() -> float:
	return float(current.get("wind", 0.28))

func _apply(c: Dictionary) -> void:
	env.fog_density = float(c["fog"])
	env.fog_light_color = c["fogc"]
	if env.volumetric_fog_enabled:
		var q_scale := 1.0 if quality == "alto" else 0.72
		env.volumetric_fog_density = float(c["vol"]) * q_scale
		env.volumetric_fog_albedo = c["fogc"]
		env.volumetric_fog_anisotropy = float(c["aniso"])
		var cap_dens := float(c["cap"])
		var hbias := float(c["hbias"])
		var amb_lift := clampf(float(c["amb"]) / 0.80, 0.75, 1.22)
		for entry in fog_volume_entries:
			var mat: ShaderMaterial = entry["mat"]
			var sc: float = float(entry["scale"])
			mat.set_shader_parameter("base_density", cap_dens * sc)
			mat.set_shader_parameter("fog_albedo", c["fogc"])
			mat.set_shader_parameter("sun_scatter_col", c["sun_col"])
			mat.set_shader_parameter("height_bias", hbias)
			mat.set_shader_parameter("ambient_lift", amb_lift)

	env.ambient_light_energy = float(c["amb"])
	sun.light_energy = float(c["sun"])
	sun.light_color = c["sun_col"]

	# Actualizar parámetros físicos del cielo procedural
	sky_mat.turbidity = float(c["turbidity"])
	sky_mat.mie_coefficient = float(c["mie"])
	sky_mat.mie_color = c["sun_col"]
	sky_mat.energy_multiplier = float(c["sky_energy"])

	var r := float(c["rain"])
	rain.emitting = r > 0.22
	rain.amount_ratio = clampf(r, 0.25, 1.0)
	AudioManager.set_layer("rain", r)

func _process(delta: float) -> void:
	if target.is_empty():
		return
	if auto_weather and not storm:
		weather_timer -= delta
		if weather_timer <= 0.0:
			var pool := ["sol", "lluvia", "niebla"].filter(func(st): return st != weather)
			var next_w: String = pool[randi() % pool.size()]
			set_weather(next_w)
			var on_summit := follow != null and follow.global_position.y > 55.0
			weather_timer = randf_range(26.0, 44.0) if on_summit else randf_range(38.0, 64.0)

	var k := 1.0 - exp(-0.55 * delta)
	var changed := false
	for key in ["fog", "vol", "cap", "hbias", "aniso", "sun", "turbidity", "mie", "sky_energy", "rain", "wind", "amb"]:
		var a: float = current[key]
		var b: float = target[key]
		if absf(a - b) > 0.0005:
			current[key] = lerpf(a, b, k)
			changed = true
	for ckey in ["fogc", "sun_col"]:
		var ca: Color = current[ckey]
		var cb: Color = target[ckey]
		if not ca.is_equal_approx(cb):
			current[ckey] = ca.lerp(cb, k)
			changed = true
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
