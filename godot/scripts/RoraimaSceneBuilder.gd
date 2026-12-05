extends Node3D
## Sanderverse: Aventuras en Roraima — Construtor Procedural Forward+ (Godot 4.5)
## 100% autossuficiente: gera via FastNoiseLite todos os mapas PBR (Albedo, Normal Map e
## ORM empacotado [R=AO, G=Roughness, B=Metallic]), além de montar céu PhysicalSkyMaterial,
## SDFGI, SSR, SSAO, VolumetricFog, Monte Roraima estriado, Quebrada de Jaspe úmida,
## água Canaima/Orinoco, cachoeira com GPUParticles3D, Churuata Pemón e MultiMeshInstance3D.
## Controles ao rodar (F5): Botão Direito + Mouse (olhar) | WASD + Q/E (voo livre) | Espaço (pausar órbita)

const WaterShader := preload("res://shaders/canaima_water.gdshader")
const WaterfallShader := preload("res://shaders/roraima_waterfall.gdshader")
const GrassShader := preload("res://shaders/sabana_grass.gdshader")
const VolFogShader := preload("res://shaders/roraima_volumetric_fog.gdshader")
const SpatialAudioScript := preload("res://scripts/systems/SpatialAudioManager.gd")
const DayNightScript := preload("res://scripts/systems/DayNightCycle24h.gd")
const PhotoModeScript := preload("res://scripts/systems/CinematicPhotoMode.gd")

var rng := RandomNumberGenerator.new()
var terrain_noise: FastNoiseLite
var detail_noise: FastNoiseLite
var cam: Camera3D
var cam_yaw := 0.0
var cam_pitch := 0.08
var orbit_enabled := true
var orbit_time := 0.0
var mouse_dragging := false

# Materiais ORM compartilhados gerados proceduralmente via FastNoiseLite
var mat_roraima_cliff: ORMMaterial3D
var mat_jasper_wet: ORMMaterial3D
var mat_wet_rock: ORMMaterial3D
var mat_ground: ORMMaterial3D

func _ready() -> void:
	rng.seed = 2026
	terrain_noise = FastNoiseLite.new()
	terrain_noise.seed = 17
	terrain_noise.frequency = 0.014
	terrain_noise.fractal_octaves = 4

	detail_noise = FastNoiseLite.new()
	detail_noise.seed = 91
	detail_noise.frequency = 0.055
	detail_noise.fractal_octaves = 3

	_setup_environment_and_sun()
	_setup_camera()
	_setup_volumetric_clouds()
	_build_procedural_orm_materials()
	_build_terrain()
	_build_monte_roraima()
	_build_quebrada_de_jaspe()
	_build_water()
	_build_waterfall()
	_build_pemon_culture_props()
	_build_vegetation_multimesh()
	_setup_audio_daynight_and_photomode()

func _setup_audio_daynight_and_photomode() -> void:
	var day_cycle := DayNightScript.new()
	day_cycle.name = "DayNightCycle24h"
	add_child(day_cycle)

	var spatial_audio := SpatialAudioScript.new()
	spatial_audio.name = "SpatialAudioManager"
	add_child(spatial_audio)

	day_cycle.hour_changed.connect(func(_h: float, _lbl: String, nf: float):
		spatial_audio.set_night_factor(nf)
	)

	var photo_mode := PhotoModeScript.new()
	photo_mode.name = "CinematicPhotoMode"
	add_child(photo_mode)
	photo_mode.bind_targets(cam, day_cycle)

# ==============================================================================
# UTILITÁRIOS DE ÁRVORE E TERRENO
# ==============================================================================
func _get_or_create(parent: Node, node_name: String, cls) -> Node:
	if parent.has_node(node_name):
		return parent.get_node(node_name)
	var n: Node = cls.new()
	n.name = node_name
	parent.add_child(n)
	return n

func _height_at(x: float, z: float) -> float:
	# Relevo base da Gran Sabana com suaves ondulações
	var h := 2.4 + terrain_noise.get_noise_2d(x, z) * 4.2 + detail_noise.get_noise_2d(x, z) * 0.75

	# Bacia da Laguna de Canaima (centro em 0, 14)
	var d_lag := Vector2(x, z).distance_to(Vector2(0.0, 14.0))
	h = lerpf(-3.8, h, smoothstep(14.0, 31.0, d_lag))

	# Leito da Quebrada de Jaspe / Rio Carrao serpenteando da cachoeira até a laguna
	var river_x := sin(z * 0.09) * 5.5
	var d_riv := absf(x - river_x)
	if z > -40.0 and z < 22.0:
		h = lerpf(-1.9, h, smoothstep(3.2, 11.5, d_riv))

	# Trilha úmida de terra em primeiro plano (curva do observador até a margem)
	var trail_x := 6.0 + sin(z * 0.12) * 3.5
	if z > 24.0 and z < 60.0:
		var dt := absf(x - trail_x)
		h = lerpf(maxf(h - 0.35, 1.4), h, smoothstep(1.4, 4.2, dt))

	# Talude / base musgosa do Monte Roraima (z < -30)
	if z < -24.0:
		var d_wall := clampf((-24.0 - z) / 26.0, 0.0, 1.0)
		h += pow(d_wall, 1.7) * 18.0 * (1.0 - smoothstep(42.0, 72.0, absf(x)))

	return h

func _normal_at(x: float, z: float) -> Vector3:
	var e := 0.8
	return Vector3(_height_at(x - e, z) - _height_at(x + e, z), 2.0 * e, _height_at(x, z - e) - _height_at(x, z + e)).normalized()

# ==============================================================================
# 1. AMBIENTE, ILUMINAÇÃO GLOBAL (SDFGI/SSR/GLOW) E HORA DORADA
# ==============================================================================
func _setup_environment_and_sun() -> void:
	# Céu procedural PhysicalSkyMaterial (dispersão Rayleigh/Mie de fim de tarde)
	var sky_mat := PhysicalSkyMaterial.new()
	sky_mat.rayleigh_coefficient = 2.35
	sky_mat.rayleigh_color = Color(0.24, 0.45, 0.84)
	sky_mat.mie_coefficient = 0.0088
	sky_mat.mie_eccentricity = 0.84
	sky_mat.mie_color = Color(1.0, 0.78, 0.50)
	sky_mat.turbidity = 12.0
	sky_mat.sun_disk_scale = 1.75
	sky_mat.ground_color = Color(0.20, 0.16, 0.11)
	sky_mat.energy_multiplier = 1.22
	sky_mat.use_debanding = true

	var sky := Sky.new()
	sky.sky_material = sky_mat
	sky.process_mode = Sky.PROCESS_MODE_QUALITY
	sky.radiance_size = Sky.RADIANCE_SIZE_256

	var env := Environment.new()
	env.background_mode = Environment.BG_SKY
	env.sky = sky
	env.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
	env.ambient_light_sky_contribution = 0.90
	env.ambient_light_energy = 0.82
	env.reflected_light_source = Environment.REFLECTION_SOURCE_SKY

	# Tone mapping cinematográfico ACES Filmic
	env.tonemap_mode = Environment.TONE_MAPPER_ACES
	env.tonemap_exposure = 1.05
	env.tonemap_white = 6.5
	env.adjustment_enabled = true
	env.adjustment_contrast = 1.06
	env.adjustment_saturation = 1.08

	# SDFGI (Signed Distance Field Global Illumination - Forward+)
	env.sdfgi_enabled = true
	env.sdfgi_use_occlusion = true
	env.sdfgi_read_sky_light = true
	env.sdfgi_bounce_feedback = 0.60
	env.sdfgi_cascades = 6
	env.sdfgi_min_cell_size = 0.35
	env.sdfgi_y_scale = Environment.SDFGI_Y_SCALE_75_PERCENT
	env.sdfgi_energy = 1.12

	# SSR (Reflexos em tempo real na laguna, rios e jaspe molhado)
	env.ssr_enabled = true
	env.ssr_max_steps = 96
	env.ssr_fade_in = 0.12
	env.ssr_fade_out = 1.8
	env.ssr_depth_tolerance = 0.25

	# SSAO e Glow/Bloom sutil
	env.ssao_enabled = true
	env.ssao_radius = 1.65
	env.ssao_intensity = 1.35
	env.glow_enabled = true
	env.glow_normalized = true
	env.glow_intensity = 0.42
	env.glow_strength = 0.84
	env.glow_bloom = 0.08
	env.glow_hdr_threshold = 1.06
	env.glow_blend_mode = Environment.GLOW_BLEND_MODE_SOFTLIGHT

	# Névoa de profundidade quente para escala monumental
	env.fog_enabled = true
	env.fog_mode = Environment.FOG_MODE_DEPTH
	env.fog_light_color = Color(0.96, 0.85, 0.72)
	env.fog_sun_scatter = 0.44
	env.fog_density = 0.0034
	env.fog_sky_affect = 0.14
	env.fog_aerial_perspective = 0.48
	env.fog_depth_begin = 26.0
	env.fog_depth_end = 360.0
	env.fog_depth_curve = 1.3
	env.fog_height = 5.5
	env.fog_height_density = 0.012

	# VolumetricFog global Forward+
	env.volumetric_fog_enabled = true
	env.volumetric_fog_density = 0.0046
	env.volumetric_fog_albedo = Color(0.96, 0.89, 0.80)
	env.volumetric_fog_emission = Color(0.08, 0.06, 0.04)
	env.volumetric_fog_emission_energy = 0.65
	env.volumetric_fog_anisotropy = 0.70
	env.volumetric_fog_length = 220.0
	env.volumetric_fog_gi_inject = 1.0
	env.volumetric_fog_sky_affect = 0.16
	env.volumetric_fog_temporal_reprojection_enabled = true

	var we: WorldEnvironment = _get_or_create(self, "WorldEnvironment", WorldEnvironment)
	we.environment = env

	# DirectionalLight3D em ângulo rasante de hora dourada com Soft Shadows
	var sun: DirectionalLight3D = _get_or_create(self, "SunLight", DirectionalLight3D)
	sun.rotation_degrees = Vector3(-21.0, -118.0, 0.0)
	sun.light_color = Color(1.0, 0.82, 0.58)
	sun.light_energy = 2.60
	sun.light_indirect_energy = 1.25
	sun.light_volumetric_fog_energy = 1.75
	sun.light_angular_distance = 1.20 # Penumbra suave (Soft Shadows Forward+)
	sun.shadow_enabled = true
	sun.directional_shadow_mode = DirectionalLight3D.SHADOW_PARALLEL_4_SPLITS
	sun.directional_shadow_blend_splits = true
	sun.directional_shadow_max_distance = 220.0
	sun.shadow_blur = 2.2
	sun.shadow_bias = 0.025
	sun.shadow_normal_bias = 1.35

func _setup_volumetric_clouds() -> void:
	var fog_root: Node3D = _get_or_create(self, "AtmosphereFog", Node3D)

	# Nuvens baixas contornando a base do Monte Roraima
	var base_fog: FogVolume = _get_or_create(fog_root, "BaseCloudFog", FogVolume)
	base_fog.shape = RenderingServer.FOG_VOLUME_SHAPE_ELLIPSOID
	base_fog.size = Vector3(175.0, 22.0, 82.0)
	base_fog.position = Vector3(0.0, 17.0, -56.0)
	var bmat := ShaderMaterial.new()
	bmat.shader = VolFogShader
	bmat.set_shader_parameter("base_density", 0.14)
	bmat.set_shader_parameter("noise_scale", 0.020)
	base_fog.material = bmat

	# Coroa de neblina orográfica constante no topo do tepuy
	var top_fog: FogVolume = _get_or_create(fog_root, "SummitMistFog", FogVolume)
	top_fog.shape = RenderingServer.FOG_VOLUME_SHAPE_ELLIPSOID
	top_fog.size = Vector3(155.0, 26.0, 74.0)
	top_fog.position = Vector3(0.0, 74.0, -64.0)
	var tmat := ShaderMaterial.new()
	tmat.shader = VolFogShader
	tmat.set_shader_parameter("base_density", 0.17)
	tmat.set_shader_parameter("noise_scale", 0.028)
	top_fog.material = tmat

func _setup_camera() -> void:
	var rig: Node3D = _get_or_create(self, "CameraRig", Node3D)
	cam = _get_or_create(rig, "MainCamera", Camera3D)
	cam.fov = 52.0
	cam.near = 0.15
	cam.far = 900.0
	cam.position = Vector3(5.5, _height_at(5.5, 44.0) + 3.2, 44.0)
	cam.look_at(Vector3(0.0, 21.0, -48.0), Vector3.UP)
	cam_yaw = cam.rotation.y
	cam_pitch = cam.rotation.x
	cam.make_current()

# ==============================================================================
# 2. GERADOR PROCEDURAL DE MATERIAIS ORMMaterial3D (FastNoiseLite — SEM TEXTURAS EXTERNAS)
# ==============================================================================
func _make_procedural_orm_material(
	seed_val: int,
	col_a: Color,
	col_b: Color,
	col_accent: Color,
	rough_min: float,
	rough_max: float,
	ao_strength: float,
	uv_scale: float,
	mode: String, # "strata" | "jasper" | "ground"
	clearcoat_amt := 0.0,
	use_vcol := false,
) -> ORMMaterial3D:
	var sz := 256
	var alb_img := Image.create(sz, sz, false, Image.FORMAT_RGB8)
	var orm_img := Image.create(sz, sz, false, Image.FORMAT_RGB8)

	var fn1 := FastNoiseLite.new()
	fn1.seed = seed_val; fn1.frequency = 0.032; fn1.fractal_octaves = 5
	var fn2 := FastNoiseLite.new()
	fn2.seed = seed_val + 73; fn2.frequency = 0.085; fn2.fractal_octaves = 3

	for y in sz:
		var fy := float(y) / float(sz)
		for x in sz:
			var fx := float(x) / float(sz)
			var n1 := fn1.get_noise_2d(fx * 96.0, fy * 96.0) * 0.5 + 0.5
			var n2 := fn2.get_noise_2d(fx * 96.0, fy * 96.0) * 0.5 + 0.5
			var albedo := col_a.lerp(col_b, n1)
			var ao_val := n1

			if mode == "strata":
				# Estratos horizontais de arenito avermelhado e rocha escura + estrias verticais
				var strata := sin(fy * TAU * 7.0 + n1 * 3.8) * 0.5 + 0.5
				var flute := sin(fx * TAU * 10.0 + n2 * 2.2) * 0.5 + 0.5
				albedo = col_a.lerp(col_b, smoothstep(0.2, 0.85, strata))
				albedo = albedo.lerp(col_accent, smoothstep(0.66, 0.92, n2) * 0.45)
				albedo *= 0.76 + 0.34 * flute
				ao_val = clampf(flute * 0.55 + strata * 0.45, 0.0, 1.0)
			elif mode == "jasper":
				# Veios fluidos avermelhados/alaranjados típicos da Quebrada de Jaspe
				var vein := absf(sin((fx * 5.0 + fy * 3.0) * PI + n1 * 5.2))
				var vein_mask := smoothstep(0.75, 0.96, 1.0 - vein)
				albedo = col_a.lerp(col_b, n2).lerp(col_accent, vein_mask * 0.65)
				ao_val = 0.68 + 0.32 * (1.0 - vein_mask)
			else:
				albedo = albedo.lerp(col_accent, smoothstep(0.55, 0.85, n2) * 0.35)

			var ao := lerpf(1.0 - ao_strength, 1.0, clampf(ao_val, 0.0, 1.0))
			var rough := lerpf(rough_min, rough_max, clampf(n2, 0.0, 1.0))
			alb_img.set_pixel(x, y, albedo)
			orm_img.set_pixel(x, y, Color(ao, rough, 0.0)) # R=AO, G=Roughness, B=Metallic

	alb_img.generate_mipmaps()
	orm_img.generate_mipmaps()

	var nrm_tex := NoiseTexture2D.new()
	nrm_tex.noise = fn1
	nrm_tex.seamless = true
	nrm_tex.as_normal_map = true
	nrm_tex.bump_strength = 9.5 if mode == "strata" else (4.2 if mode == "jasper" else 6.0)
	nrm_tex.width = 256
	nrm_tex.height = 256

	var mat := ORMMaterial3D.new()
	mat.albedo_texture = ImageTexture.create_from_image(alb_img)
	mat.orm_texture = ImageTexture.create_from_image(orm_img)
	mat.normal_enabled = true
	mat.normal_texture = nrm_tex
	mat.normal_scale = 1.45 if mode == "strata" else 1.1
	mat.uv1_triplanar = true
	mat.uv1_world_triplanar = true
	mat.uv1_scale = Vector3.ONE * uv_scale
	mat.vertex_color_use_as_albedo = use_vcol
	if clearcoat_amt > 0.01:
		mat.clearcoat_enabled = true
		mat.clearcoat = clearcoat_amt
		mat.clearcoat_roughness = 0.10
	return mat

func _build_procedural_orm_materials() -> void:
	mat_roraima_cliff = _make_procedural_orm_material(
		101, Color(0.24, 0.21, 0.23), Color(0.66, 0.36, 0.26), Color(0.22, 0.38, 0.16),
		0.66, 0.94, 0.68, 0.08, "strata", 0.08, true
	)
	mat_jasper_wet = _make_procedural_orm_material(
		202, Color(0.68, 0.16, 0.10), Color(0.90, 0.36, 0.14), Color(0.98, 0.66, 0.28),
		0.10, 0.22, 0.42, 0.22, "jasper", 0.92, false
	)
	mat_wet_rock = _make_procedural_orm_material(
		303, Color(0.45, 0.19, 0.13), Color(0.26, 0.24, 0.22), Color(0.18, 0.34, 0.15),
		0.12, 0.26, 0.56, 0.35, "jasper", 0.88, false
	)
	mat_ground = _make_procedural_orm_material(
		404, Color(0.84, 0.74, 0.44), Color(0.42, 0.32, 0.20), Color(0.24, 0.40, 0.18),
		0.64, 0.92, 0.48, 0.14, "ground", 0.12, true
	)

# ==============================================================================
# 3. TERRENO (SOLO ÚMIDO, TRILHA, SABANA DOURADA E LEITO DE JASPE)
# ==============================================================================
func _build_terrain() -> void:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var half := 95.0
	var steps := 112
	var cell := (half * 2.0) / float(steps)

	for j in steps + 1:
		var z := -half + j * cell
		for i in steps + 1:
			var x := -half + i * cell
			var y := _height_at(x, z)
			var n := _normal_at(x, z)
			var slope := 1.0 - n.y

			# Mistura por vertex-color sobre o ORMMaterial3D procedural
			var col := Color(1.02, 0.90, 0.56) # Capim dourado da Gran Sabana
			var jungle_w := smoothstep(26.0, 5.0, absf(x - sin(z * 0.09) * 5.5))
			col = col.lerp(Color(0.30, 0.46, 0.22), jungle_w * 0.72)

			# Trilha de terra úmida em primeiro plano
			var trail_x := 6.0 + sin(z * 0.12) * 3.5
			if z > 22.0 and z < 60.0:
				var tr := 1.0 - smoothstep(1.3, 3.8, absf(x - trail_x))
				col = col.lerp(Color(0.42, 0.28, 0.18), tr * 0.85)

			# Leito avermelhado de Pedra Jaspe sob e ao redor da água
			var wet := 1.0 - smoothstep(-0.2, 1.4, y)
			col = col.lerp(Color(0.95, 0.38, 0.20), wet * 0.90)

			# Encostas musgosas ao pé do Monte Roraima
			col = col.lerp(Color(0.24, 0.40, 0.18), smoothstep(0.20, 0.55, slope) * 0.8)

			st.set_color(col)
			st.set_normal(n)
			st.set_uv(Vector2(x, z) * 0.08)
			st.add_vertex(Vector3(x, y, z))

	for j in steps:
		for i in steps:
			var a := j * (steps + 1) + i
			var b := a + 1
			var c := a + steps + 1
			var d := c + 1
			st.add_index(a); st.add_index(b); st.add_index(c)
			st.add_index(b); st.add_index(d); st.add_index(c)

	var mi: MeshInstance3D = _get_or_create(self, "TerrainMesh", MeshInstance3D)
	mi.mesh = st.commit()
	mi.material_override = mat_ground

# ==============================================================================
# 4. MONTE RORAIMA (MESETA ESCARPADA + PAREDES VERTICAIS ESTRIADAS)
# ==============================================================================
func _build_monte_roraima() -> void:
	var root: Node3D = _get_or_create(self, "MonteRoraima", Node3D)

	# Corpo principal do tepuy com paredes estriadas e estratos escalonados
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var segs := 64
	var rings := 12
	var rx := 68.0
	var rz := 28.0
	var H := 68.0
	var pts := []

	for r in rings + 1:
		var row := []
		var t := float(r) / float(rings)
		var y := t * H
		# Base larga musgosa -> parede vertical abrupta com degraus geológicos
		var profile := lerpf(1.42, 1.0, smoothstep(0.0, 0.24, t))
		var ledge := 1.0 + 0.032 * sin(t * TAU * 4.5)
		for s in segs:
			var a := TAU * float(s) / float(segs)
			var ca := cos(a); var sa := sin(a)
			var sq := Vector2(signf(ca) * pow(absf(ca), 0.52), signf(sa) * pow(absf(sa), 0.52))
			var flute := 1.0 + 0.055 * cos(a * 18.0) + 0.025 * sin(a * 31.0 + t * 2.0)
			row.append(Vector3(sq.x * rx * profile * ledge * flute, y, sq.y * rz * profile * ledge * flute))
		pts.append(row)

	for r in rings:
		var t := float(r) / float(rings)
		var dark_band := 0.68 if (r % 3 == 0) else 1.08
		for s in segs:
			var nxt := (s + 1) % segs
			var a: Vector3 = pts[r][s]; var b: Vector3 = pts[r][nxt]
			var c: Vector3 = pts[r + 1][nxt]; var d: Vector3 = pts[r + 1][s]
			var col := Color(0.95 * dark_band, 0.72 * dark_band, 0.62 * dark_band)
			if t < 0.24:
				col = col.lerp(Color(0.28, 0.48, 0.22), 1.0 - t / 0.24) # Vegetação musgosa na base
			elif r == rings - 1:
				col = col.lerp(Color(0.32, 0.45, 0.26), 0.42)
			for v in [a, c, b, a, d, c]:
				st.set_color(col); st.add_vertex(v)

	# Topo plano (meseta) do Roraima
	var center_top := Vector3(0.0, H + 0.8, 0.0)
	for s in segs:
		var nxt := (s + 1) % segs
		for v in [pts[rings][s], center_top, pts[rings][nxt]]:
			st.set_color(Color(0.36, 0.42, 0.34)); st.add_vertex(v)
	st.generate_normals()

	var mesa: MeshInstance3D = _get_or_create(root, "TepuyMesa", MeshInstance3D)
	mesa.mesh = st.commit()
	mesa.material_override = mat_roraima_cliff
	mesa.position = Vector3(0.0, 0.0, -68.0)

	# Contrafortes verticais estriados em MultiMeshInstance3D para relevo dramático lateral
	var col_mesh := _fluted_buttress_mesh()
	var xforms: Array[Transform3D] = []
	for i in 22:
		var u := lerpf(-0.92, 0.92, float(i) / 21.0)
		if absf(u) < 0.11: continue # Canal livre para a cachoeira
		var wx := u * 62.0
		var wz := -40.5 - pow(absf(u), 2.4) * 14.0 + rng.randf_range(-2.0, 2.0)
		var sx := rng.randf_range(3.8, 7.2)
		var sy := rng.randf_range(44.0, 66.0)
		var sz := rng.randf_range(3.5, 6.4)
		var b := Basis(Vector3.UP, rng.randf() * TAU).scaled(Vector3(sx, sy, sz))
		xforms.append(Transform3D(b, Vector3(wx, 1.0, wz)))

	var mmi: MultiMeshInstance3D = _get_or_create(root, "CliffButtresses", MultiMeshInstance3D)
	mmi.multimesh = _pack_multimesh(col_mesh, xforms)
	mmi.material_override = mat_roraima_cliff

func _fluted_buttress_mesh() -> ArrayMesh:
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var segs := 10; var rings := 8; var pts := []
	for r in rings + 1:
		var row := []; var t := float(r) / float(rings)
		var taper := lerpf(1.25, 0.78, t) * (1.0 + 0.09 * sin(t * TAU * 3.0))
		for s in segs:
			var a := TAU * float(s) / float(segs)
			var flute := 1.0 + 0.16 * cos(a * 4.0)
			row.append(Vector3(cos(a) * taper * flute, t, sin(a) * taper * flute))
		pts.append(row)
	for r in rings:
		var band := 0.72 if r % 2 == 0 else 1.05
		for s in segs:
			var nxt := (s + 1) % segs
			var col := Color(0.9 * band, 0.65 * band, 0.55 * band)
			if r <= 1: col = col.lerp(Color(0.28, 0.46, 0.22), 0.6)
			for v in [pts[r][s], pts[r + 1][nxt], pts[r][nxt], pts[r][s], pts[r + 1][s], pts[r + 1][nxt]]:
				st.set_color(col); st.add_vertex(v)
	st.generate_normals()
	return st.commit()

# ==============================================================================
# 5. QUEBRADA DE JASPE (LAJAS LISAS, ÚMIDAS, AVERMELHADAS COM VEIOS)
# ==============================================================================
func _build_quebrada_de_jaspe() -> void:
	var root: Node3D = _get_or_create(self, "QuebradaDeJaspe", Node3D)
	var slab := _jasper_slab_mesh()
	var xforms: Array[Transform3D] = []
	for i in 120:
		var z := rng.randf_range(-34.0, 34.0)
		var rx := sin(z * 0.09) * 5.5
		var side := -1.0 if i % 2 == 0 else 1.0
		var x := rx + side * rng.randf_range(3.5, 16.5)
		var y := _height_at(x, z)
		if y < -0.5 or y > 2.2: continue
		var s := rng.randf_range(1.4, 3.8)
		var b := Basis(Vector3.UP, rng.randf() * TAU).scaled(Vector3(s, rng.randf_range(0.45, 1.1), s * rng.randf_range(0.75, 1.3)))
		xforms.append(Transform3D(b, Vector3(x, y - 0.12, z)))

	var mmi: MultiMeshInstance3D = _get_or_create(root, "JasperSlabsMM", MultiMeshInstance3D)
	mmi.multimesh = _pack_multimesh(slab, xforms)
	mmi.material_override = mat_jasper_wet

func _jasper_slab_mesh() -> ArrayMesh:
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var segs := 10; var top := []; var bot := []
	for s in segs:
		var a := TAU * float(s) / float(segs)
		var r := 1.0 + 0.18 * sin(a * 3.0)
		top.append(Vector3(cos(a) * r * 0.9, 0.24, sin(a) * r * 0.9))
		bot.append(Vector3(cos(a) * r * 1.15, -0.25, sin(a) * r * 1.15))
	for s in segs:
		var n := (s + 1) % segs
		for v in [Vector3(0, 0.28, 0), top[n], top[s]]: st.add_vertex(v)
		for v in [top[s], top[n], bot[n], top[s], bot[n], bot[s]]: st.add_vertex(v)
	st.generate_normals()
	return st.commit()

# ==============================================================================
# 6. LAGUNA DE CANAIMA E RIO (SHADER PBR + SSR + REFRAÇÃO)
# ==============================================================================
func _build_water() -> void:
	var root: Node3D = _get_or_create(self, "WaterSystem", Node3D)
	var wmat := ShaderMaterial.new()
	wmat.shader = WaterShader
	wmat.set_shader_parameter("lagoon_center", Vector2(0.0, 14.0))
	wmat.set_shader_parameter("lagoon_radius", 24.0)
	var sun_basis := Basis.from_euler(Vector3(deg_to_rad(-21.0), deg_to_rad(-118.0), 0.0))
	wmat.set_shader_parameter("sun_dir", sun_basis.z)

	for k in 2:
		var nt := NoiseTexture2D.new()
		var fn := FastNoiseLite.new()
		fn.seed = 31 + k * 19; fn.frequency = 0.045 + 0.03 * k; fn.fractal_octaves = 4
		nt.noise = fn; nt.seamless = true; nt.as_normal_map = true; nt.bump_strength = 5.5
		nt.width = 256; nt.height = 256
		wmat.set_shader_parameter("normal_a" if k == 0 else "normal_b", nt)

	var plane := PlaneMesh.new()
	plane.size = Vector2(96.0, 96.0)
	plane.subdivide_width = 72
	plane.subdivide_depth = 72

	var water: MeshInstance3D = _get_or_create(root, "LagoonAndRiver", MeshInstance3D)
	water.mesh = plane
	water.material_override = wmat
	water.position = Vector3(0.0, 0.0, 2.0)
	water.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF

# ==============================================================================
# 7. CACHOEIRA ANIMADA + 3 CAMADAS DE GPUParticles3D (BRUMA, NÉVOA E RESPINGOS)
# ==============================================================================
func _build_waterfall() -> void:
	var root: Node3D = _get_or_create(self, "WaterfallSystem", Node3D)

	var flow_tex := NoiseTexture2D.new()
	var fn := FastNoiseLite.new(); fn.seed = 88; fn.frequency = 0.03; fn.fractal_octaves = 4
	flow_tex.noise = fn; flow_tex.seamless = true; flow_tex.width = 256; flow_tex.height = 256

	var mat := ShaderMaterial.new()
	mat.shader = WaterfallShader
	mat.set_shader_parameter("flow_noise", flow_tex)
	mat.set_shader_parameter("aspect", 7.2)

	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var segs := 28; var H := 67.0; var width := 8.5
	var top := Vector3(0.0, H, -39.5)
	for i in segs:
		var u0 := float(i) / segs; var u1 := float(i + 1) / segs
		var p0 := top + Vector3(0.0, -H * u0, 7.5 * u0 * u0 + 1.6 * u0)
		var p1 := top + Vector3(0.0, -H * u1, 7.5 * u1 * u1 + 1.6 * u1)
		var w0 := width * (1.0 + 0.55 * u0); var w1 := width * (1.0 + 0.55 * u1)
		var a := p0 - Vector3(w0 * 0.5, 0, 0); var b := p0 + Vector3(w0 * 0.5, 0, 0)
		var c := p1 + Vector3(w1 * 0.5, 0, 0); var d := p1 - Vector3(w1 * 0.5, 0, 0)
		for v in [[a, Vector2(0, u0)], [b, Vector2(1, u0)], [c, Vector2(1, u1)], [a, Vector2(0, u0)], [c, Vector2(1, u1)], [d, Vector2(0, u1)]]:
			st.set_uv(v[1]); st.set_normal(Vector3(0, 0, 1)); st.add_vertex(v[0])
	st.generate_tangents()

	var curtain: MeshInstance3D = _get_or_create(root, "WaterfallCurtain", MeshInstance3D)
	curtain.mesh = st.commit()
	curtain.material_override = mat
	curtain.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF

	var impact_pos := Vector3(0.0, 0.8, -30.5)
	var rad_tex := _radial_soft_tex()

	# Camada 1: Bruma densa na base
	var mist: GPUParticles3D = _get_or_create(root, "WaterfallMist", GPUParticles3D)
	mist.amount = 110; mist.lifetime = 4.6; mist.position = impact_pos
	mist.visibility_aabb = AABB(Vector3(-24, -6, -24), Vector3(48, 36, 48))
	var pm_m := ParticleProcessMaterial.new()
	pm_m.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_SPHERE; pm_m.emission_sphere_radius = 5.5
	pm_m.direction = Vector3(0, 0.85, 0.5).normalized(); pm_m.spread = 65.0
	pm_m.initial_velocity_min = 2.0; pm_m.initial_velocity_max = 6.2; pm_m.gravity = Vector3(0, 0.5, 0)
	pm_m.scale_min = 4.2; pm_m.scale_max = 11.0; pm_m.damping_min = 1.0; pm_m.damping_max = 2.0
	pm_m.color_ramp = _fade_gradient(Color(0.98, 0.95, 0.90, 0.42))
	mist.process_material = pm_m
	mist.draw_pass_1 = _particle_quad(Vector2(1.0, 1.0), rad_tex, false)

	# Camada 2: Névoa fina iluminada pelo sol de fim de tarde
	var spray: GPUParticles3D = _get_or_create(root, "WaterfallSpray", GPUParticles3D)
	spray.amount = 160; spray.lifetime = 2.4; spray.position = impact_pos + Vector3(0, 0.8, 0)
	spray.visibility_aabb = AABB(Vector3(-22, -4, -22), Vector3(44, 28, 44))
	var pm_s := ParticleProcessMaterial.new()
	pm_s.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_BOX; pm_s.emission_box_extents = Vector3(5.0, 1.2, 3.0)
	pm_s.direction = Vector3(0, 1.0, 0.65).normalized(); pm_s.spread = 52.0
	pm_s.initial_velocity_min = 4.5; pm_s.initial_velocity_max = 10.5; pm_s.gravity = Vector3(0, -3.2, 0)
	pm_s.scale_min = 0.25; pm_s.scale_max = 0.72
	pm_s.color_ramp = _fade_gradient(Color(1.0, 0.95, 0.86, 0.74))
	spray.process_material = pm_s
	spray.draw_pass_1 = _particle_quad(Vector2(0.45, 0.45), rad_tex, true)

	# Camada 3: Respingos enérgicos contra as pedras da poza
	var splash: GPUParticles3D = _get_or_create(root, "WaterfallSplash", GPUParticles3D)
	splash.amount = 150; splash.lifetime = 1.3; splash.position = impact_pos
	splash.visibility_aabb = AABB(Vector3(-18, -4, -18), Vector3(36, 20, 36))
	var pm_sp := ParticleProcessMaterial.new()
	pm_sp.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_RING
	pm_sp.emission_ring_radius = 4.5; pm_sp.emission_ring_inner_radius = 1.2; pm_sp.emission_ring_height = 0.8
	pm_sp.direction = Vector3(0, 1.0, 0.55).normalized(); pm_sp.spread = 48.0
	pm_sp.initial_velocity_min = 6.5; pm_sp.initial_velocity_max = 13.5; pm_sp.gravity = Vector3(0, -14.5, 0)
	pm_sp.scale_min = 0.16; pm_sp.scale_max = 0.38
	pm_sp.color_ramp = _fade_gradient(Color(0.96, 0.98, 1.0, 0.90))
	splash.process_material = pm_sp
	splash.draw_pass_1 = _particle_quad(Vector2(0.28, 0.56), rad_tex, true)

func _radial_soft_tex() -> GradientTexture2D:
	var rg := GradientTexture2D.new(); rg.width = 64; rg.height = 64
	rg.fill = GradientTexture2D.FILL_RADIAL; rg.fill_from = Vector2(0.5, 0.5); rg.fill_to = Vector2(1.0, 0.5)
	var g := Gradient.new()
	g.set_color(0, Color(1, 1, 1, 1)); g.add_point(0.45, Color(1, 1, 1, 0.55)); g.set_color(g.get_point_count() - 1, Color(1, 1, 1, 0))
	rg.gradient = g
	return rg

func _fade_gradient(peak: Color) -> GradientTexture1D:
	var g := Gradient.new()
	g.set_color(0, Color(peak.r, peak.g, peak.b, 0.0))
	g.add_point(0.2, peak)
	g.set_color(g.get_point_count() - 1, Color(peak.r, peak.g, peak.b, 0.0))
	var gt := GradientTexture1D.new(); gt.gradient = g
	return gt

func _particle_quad(sz: Vector2, tex: Texture2D, unshaded: bool) -> QuadMesh:
	var q := QuadMesh.new(); q.size = sz
	var m := StandardMaterial3D.new()
	m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED if unshaded else BaseMaterial3D.SHADING_MODE_PER_VERTEX
	m.billboard_mode = BaseMaterial3D.BILLBOARD_PARTICLES
	m.vertex_color_use_as_albedo = true
	m.albedo_texture = tex
	m.depth_draw_mode = BaseMaterial3D.DEPTH_DRAW_DISABLED
	q.material = m
	return q

# ==============================================================================
# 8. REFERÊNCIAS DA CULTURA PEMÓN (CHURUATA, CURIARA E MARCO DE PEDRAS)
# ==============================================================================
func _build_pemon_culture_props() -> void:
	var root: Node3D = _get_or_create(self, "PemonCultureProps", Node3D)

	# Churuata Pemón (cabana circular tradicional de palha de palmeira moriche)
	var churuata: Node3D = _get_or_create(root, "ChuruataPemon", Node3D)
	var cx := 21.0; var cz := 27.0
	churuata.position = Vector3(cx, _height_at(cx, cz) - 0.15, cz)

	var wood_mat := StandardMaterial3D.new(); wood_mat.albedo_color = Color(0.32, 0.21, 0.13); wood_mat.roughness = 0.88
	var thatch_mat := _make_procedural_orm_material(505, Color(0.68, 0.55, 0.30), Color(0.46, 0.36, 0.18), Color(0.76, 0.64, 0.36), 0.82, 0.96, 0.55, 0.6, "ground", 0.0, false)

	var roof := MeshInstance3D.new()
	var cone := CylinderMesh.new(); cone.top_radius = 0.15; cone.bottom_radius = 4.6; cone.height = 3.6; cone.radial_segments = 16
	roof.mesh = cone; roof.material_override = thatch_mat; roof.position.y = 3.9
	churuata.add_child(roof)

	for k in 8:
		var ang := TAU * float(k) / 8.0
		var post := MeshInstance3D.new()
		var cyl := CylinderMesh.new(); cyl.top_radius = 0.11; cyl.bottom_radius = 0.13; cyl.height = 2.6
		post.mesh = cyl; post.material_override = wood_mat
		post.position = Vector3(cos(ang) * 3.4, 1.3, sin(ang) * 3.4)
		churuata.add_child(post)

	# Curiara (canoa tradicional Pemón esculpida em tronco) na margem da laguna
	var canoe: MeshInstance3D = _get_or_create(root, "CuriaraCanoe", MeshInstance3D)
	var cmesh := CapsuleMesh.new(); cmesh.radius = 0.55; cmesh.height = 4.6
	canoe.mesh = cmesh; canoe.material_override = wood_mat
	canoe.scale = Vector3(1.0, 0.45, 1.0)
	canoe.rotation_degrees = Vector3(90.0, 32.0, 0.0)
	canoe.position = Vector3(-9.5, 0.18, 28.5)

	# Marco cerimonial de pedras (estilo Pemón) à beira da trilha olhando para o Roraima
	var cairn: Node3D = _get_or_create(root, "StoneCairn", Node3D)
	var kx := 9.5; var kz := 34.5
	cairn.position = Vector3(kx, _height_at(kx, kz), kz)
	var y_acc := 0.0
	for s in [0.58, 0.44, 0.32, 0.20]:
		var stone := MeshInstance3D.new()
		var sm := SphereMesh.new(); sm.radius = s; sm.height = s * 1.1
		stone.mesh = sm; stone.material_override = mat_wet_rock
		stone.position.y = y_acc + s * 0.45
		cairn.add_child(stone)
		y_acc += s * 0.82

# ==============================================================================
# 9. VEGETAÇÃO E DETALHES DE PRIMEIRO PLANO (MultiMeshInstance3D)
# ==============================================================================
func _build_vegetation_multimesh() -> void:
	var root: Node3D = _get_or_create(self, "Vegetation", Node3D)

	# A. Grama alta dourada da Gran Sabana com shader de vento em vértices
	var grass_mat := ShaderMaterial.new(); grass_mat.shader = GrassShader
	var grass_mesh := _grass_clump_mesh()
	var g_xforms: Array[Transform3D] = []
	var g_cols: Array[Color] = []
	for i in 4800:
		var x := rng.randf_range(-58.0, 58.0); var z := rng.randf_range(-18.0, 62.0)
		var y := _height_at(x, z)
		if y < 0.45 or _normal_at(x, z).y < 0.84: continue
		if absf(x - (6.0 + sin(z * 0.12) * 3.5)) < 2.1 and z > 24.0: continue # Mantém trilha livre
		var s := rng.randf_range(0.75, 1.55)
		g_xforms.append(Transform3D(Basis(Vector3.UP, rng.randf() * TAU).scaled(Vector3(s, s * rng.randf_range(0.85, 1.35), s)), Vector3(x, y - 0.06, z)))
		g_cols.append(Color(1.0, 0.80, 0.36).lerp(Color(0.55, 0.76, 0.26), rng.randf() * 0.45))
	var grass_mm: MultiMeshInstance3D = _get_or_create(root, "SavannaGrassMM", MultiMeshInstance3D)
	grass_mm.multimesh = _pack_multimesh(grass_mesh, g_xforms, g_cols)
	grass_mm.material_override = grass_mat
	grass_mm.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF

	# B. Samambaias amazônicas em primeiro plano e áreas úmidas
	var fern_mat := ShaderMaterial.new(); fern_mat.shader = GrassShader
	fern_mat.set_shader_parameter("base_color", Color(0.10, 0.28, 0.10))
	fern_mat.set_shader_parameter("tip_color", Color(0.32, 0.62, 0.18))
	fern_mat.set_shader_parameter("wind_strength", 0.18)
	var fern_mesh := _fern_clump_mesh()
	var f_xforms: Array[Transform3D] = []
	for i in 850:
		var x := rng.randf_range(-42.0, 42.0); var z := rng.randf_range(-34.0, 54.0)
		var y := _height_at(x, z)
		if y < 0.35 or y > 12.0: continue
		var near_fg := z > 28.0 and absf(x - 5.5) > 2.2 and absf(x - 5.5) < 22.0
		var near_riv := absf(x - sin(z * 0.09) * 5.5) < 16.0
		if not near_fg and not near_riv: continue
		var s := rng.randf_range(0.85, 1.75)
		f_xforms.append(Transform3D(Basis(Vector3.UP, rng.randf() * TAU).scaled(Vector3(s, s, s)), Vector3(x, y - 0.05, z)))
	var fern_mm: MultiMeshInstance3D = _get_or_create(root, "FernsMM", MultiMeshInstance3D)
	fern_mm.multimesh = _pack_multimesh(fern_mesh, f_xforms)
	fern_mm.material_override = fern_mat

	# C. Rochas úmidas com brilho especular (margens e primeiro plano)
	var rock_mesh := _rock_mesh()
	var r_xforms: Array[Transform3D] = []
	for i in 240:
		var x := rng.randf_range(-40.0, 40.0); var z := rng.randf_range(-34.0, 50.0)
		var y := _height_at(x, z)
		if y < -0.6 or y > 3.8: continue
		var s := rng.randf_range(0.45, 2.0)
		var b := Basis.from_euler(Vector3(rng.randf_range(-0.2, 0.2), rng.randf() * TAU, rng.randf_range(-0.2, 0.2))).scaled(Vector3(s * 1.4, s * 0.6, s))
		r_xforms.append(Transform3D(b, Vector3(x, y - s * 0.15, z)))
	var wet_mm: MultiMeshInstance3D = _get_or_create(root, "WetRocksMM", MultiMeshInstance3D)
	wet_mm.multimesh = _pack_multimesh(rock_mesh, r_xforms)
	wet_mm.material_override = mat_wet_rock

	# D. Palmeiras Moriche e Cipós Pendentes (encuadre cinematográfico da câmera)
	var palm_mesh := _moriche_palm_mesh()
	var palm_mat := StandardMaterial3D.new(); palm_mat.vertex_color_use_as_albedo = true; palm_mat.roughness = 0.72; palm_mat.cull_mode = BaseMaterial3D.CULL_DISABLED
	var p_xforms: Array[Transform3D] = []
	var liana_xforms: Array[Transform3D] = []

	# Palmeiras estratégicas emoldurando esquerda e direita da câmera + margens da laguna
	var hero_palms := [Vector2(-7.5, 36.0), Vector2(14.5, 35.0), Vector2(-14.0, 26.0), Vector2(18.0, 18.0), Vector2(-22.0, 12.0)]
	for hp in hero_palms:
		var py := _height_at(hp.x, hp.y)
		var s := rng.randf_range(0.95, 1.2)
		p_xforms.append(Transform3D(Basis(Vector3.UP, rng.randf() * TAU).scaled(Vector3.ONE * s), Vector3(hp.x, py - 0.2, hp.y)))
		for k in 3:
			var loff := Vector3(rng.randf_range(-1.8, 1.8), 9.6 * s, rng.randf_range(-1.8, 1.8))
			liana_xforms.append(Transform3D(Basis(Vector3.UP, rng.randf() * TAU).scaled(Vector3(1.0, rng.randf_range(0.75, 1.25), 1.0)), Vector3(hp.x, py, hp.y) + loff))

	for i in 55:
		var x := rng.randf_range(-52.0, 52.0); var z := rng.randf_range(-28.0, 48.0)
		var y := _height_at(x, z)
		if y < 0.6 or y > 10.0 or Vector2(x, z).distance_to(Vector2(5.5, 44.0)) < 10.0: continue
		if Vector2(x, z).distance_to(Vector2(21.0, 27.0)) < 8.0: continue
		var s := rng.randf_range(0.85, 1.3)
		p_xforms.append(Transform3D(Basis(Vector3.UP, rng.randf() * TAU).scaled(Vector3.ONE * s), Vector3(x, y - 0.2, z)))
		if rng.randf() < 0.6:
			liana_xforms.append(Transform3D(Basis(Vector3.UP, rng.randf() * TAU), Vector3(x + rng.randf_range(-1.5, 1.5), y + 9.2 * s, z + rng.randf_range(-1.5, 1.5))))

	var palm_mm: MultiMeshInstance3D = _get_or_create(root, "MorichePalmsMM", MultiMeshInstance3D)
	palm_mm.multimesh = _pack_multimesh(palm_mesh, p_xforms)
	palm_mm.material_override = palm_mat

	var liana_mm: MultiMeshInstance3D = _get_or_create(root, "HangingLianasMM", MultiMeshInstance3D)
	liana_mm.multimesh = _pack_multimesh(_liana_mesh(), liana_xforms)
	liana_mm.material_override = fern_mat

# ==============================================================================
# MALHAS PROCEDURAIS DE VEGETAÇÃO E EMPACOTAMENTO MULTIMESH
# ==============================================================================
func _pack_multimesh(mesh: Mesh, xforms: Array[Transform3D], cols: Array[Color] = []) -> MultiMesh:
	var mm := MultiMesh.new()
	mm.transform_format = MultiMesh.TRANSFORM_3D
	mm.use_custom_data = not cols.is_empty()
	mm.mesh = mesh
	mm.instance_count = xforms.size()
	for i in xforms.size():
		mm.set_instance_transform(i, xforms[i])
		if not cols.is_empty():
			mm.set_instance_custom_data(i, cols[i])
	return mm

func _grass_clump_mesh() -> ArrayMesh:
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var r := RandomNumberGenerator.new(); r.seed = 12
	for b in 9:
		var a := r.randf() * TAU
		var off := Vector3(r.randf_range(-0.28, 0.28), 0, r.randf_range(-0.28, 0.28))
		var h := r.randf_range(0.65, 1.32); var w := r.randf_range(0.045, 0.08)
		var dir := Vector3(cos(a), 0, sin(a)); var side := Vector3(-dir.z, 0, dir.x)
		var lean := dir * r.randf_range(0.14, 0.42)
		var p0 := off - side * w; var p1 := off + side * w
		var p2 := off + lean * 0.45 + Vector3(0, h * 0.54, 0) + side * w * 0.55
		var p3 := off + lean * 0.45 + Vector3(0, h * 0.54, 0) - side * w * 0.55
		var tip := off + lean + Vector3(0, h, 0)
		for v in [[p0, 0.0], [p1, 0.0], [p2, 0.54], [p0, 0.0], [p2, 0.54], [p3, 0.54], [p3, 0.54], [p2, 0.54], [tip, 1.0]]:
			st.set_uv(Vector2(0, v[1])); st.set_normal(Vector3.UP); st.add_vertex(v[0])
	return st.commit()

func _fern_clump_mesh() -> ArrayMesh:
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for f in 10:
		var ang := TAU * float(f) / 10.0; var dir := Vector3(cos(ang), 0, sin(ang)); var side := Vector3(-dir.z, 0, dir.x)
		var len_f := 1.05 + 0.30 * float(f % 3) / 2.0; var h_f := 0.55 + 0.20 * float((f + 1) % 3) / 2.0
		for s in 4:
			var t0 := float(s) / 4.0; var t1 := float(s + 1) / 4.0
			var p0 := dir * (t0 * len_f) + Vector3(0, sin(t0 * PI * 0.78) * h_f, 0)
			var p1 := dir * (t1 * len_f) + Vector3(0, sin(t1 * PI * 0.78) * h_f, 0)
			var w0 := sin(clampf(t0 * 1.15, 0.08, 1.0) * PI) * 0.24
			var w1 := sin(clampf(t1 * 1.15, 0.08, 1.0) * PI) * 0.24
			for item in [[p0 - side * w0, t0], [p0 + side * w0, t0], [p1 + side * w1, t1], [p0 - side * w0, t0], [p1 + side * w1, t1], [p1 - side * w1, t1]]:
				st.set_uv(Vector2(0, item[1])); st.set_normal(Vector3.UP); st.add_vertex(item[0])
	st.generate_normals()
	return st.commit()

func _liana_mesh() -> ArrayMesh:
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var segs := 9; var length := 5.4
	for i in segs:
		var t0 := float(i) / segs; var t1 := float(i + 1) / segs
		var p0 := Vector3(sin(t0 * PI * 1.4) * 0.25, -t0 * length, cos(t0 * PI) * 0.14)
		var p1 := Vector3(sin(t1 * PI * 1.4) * 0.25, -t1 * length, cos(t1 * PI) * 0.14)
		var w := lerpf(0.055, 0.025, t0)
		for axis in [Vector3(w, 0, 0), Vector3(0, 0, w)]:
			for item in [[p0 - axis, t0], [p0 + axis, t0], [p1 + axis, t1], [p0 - axis, t0], [p1 + axis, t1], [p1 - axis, t1]]:
				st.set_uv(Vector2(0, item[1])); st.add_vertex(item[0])
		if i >= 1:
			var sd := Vector3(1.0 if i % 2 == 0 else -1.0, -0.35, 0.3).normalized()
			var perp := sd.cross(Vector3.UP).normalized() * 0.16
			for v in [p1, p1 + sd * 0.22 + perp, p1 + sd * 0.44, p1, p1 + sd * 0.44, p1 + sd * 0.22 - perp]:
				st.set_uv(Vector2(0, t1)); st.add_vertex(v)
	st.generate_normals()
	return st.commit()

func _rock_mesh() -> ArrayMesh:
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var sm := SphereMesh.new(); sm.radius = 1.0; sm.height = 2.0; sm.radial_segments = 12; sm.rings = 8
	var arr := sm.get_mesh_arrays(); var verts: PackedVector3Array = arr[Mesh.ARRAY_VERTEX]; var idx: PackedInt32Array = arr[Mesh.ARRAY_INDEX]
	for i in idx.size():
		var v: Vector3 = verts[idx[i]]
		var j := 1.0 + 0.26 * sin(v.x * 6.5) * cos(v.z * 5.5)
		st.add_vertex(v * j)
	st.generate_normals()
	return st.commit()

func _moriche_palm_mesh() -> ArrayMesh:
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var H := 10.5; var segs := 6; var rings := 8
	for r in rings:
		var t0 := float(r) / rings; var t1 := float(r + 1) / rings
		var c0 := Vector3(sin(t0 * 1.4) * 0.45, t0 * H, 0); var c1 := Vector3(sin(t1 * 1.4) * 0.45, t1 * H, 0)
		var r0 := lerpf(0.30, 0.20, t0); var r1 := lerpf(0.30, 0.20, t1)
		var bark := Color(0.38, 0.30, 0.24)
		for s in segs:
			var a0 := TAU * s / segs; var a1 := TAU * (s + 1) / segs
			var p := [c0 + Vector3(cos(a0), 0, sin(a0)) * r0, c0 + Vector3(cos(a1), 0, sin(a1)) * r0, c1 + Vector3(cos(a1), 0, sin(a1)) * r1, c1 + Vector3(cos(a0), 0, sin(a0)) * r1]
			for v in [p[0], p[2], p[1], p[0], p[3], p[2]]: st.set_color(bark); st.add_vertex(v)
	var top := Vector3(sin(1.4) * 0.45, H, 0)
	for f in 14:
		var a := TAU * float(f) / 14.0; var d := Vector3(cos(a), 0, sin(a)); var side := Vector3(-d.z, 0, d.x)
		var mid := top + d * 2.1 + Vector3(0, 0.7, 0); var tip := top + d * 4.0 + Vector3(0, -1.1, 0)
		var g := Color(0.20, 0.46, 0.16).lerp(Color(0.42, 0.60, 0.20), float(f % 3) * 0.35)
		for v in [top - side * 0.15, mid + side * 0.48, tip, top + side * 0.15, tip, mid - side * 0.48]:
			st.set_color(g); st.add_vertex(v)
	st.generate_normals()
	return st.commit()

# ==============================================================================
# CÂMERA CINEMATOGRÁFICA + NAVEGAÇÃO LIVRE (WASD / Q / E + MOUSE DIREITO)
# ==============================================================================
func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventMouseButton and event.button_index == MOUSE_BUTTON_RIGHT:
		mouse_dragging = event.pressed
		orbit_enabled = false
	elif event is InputEventMouseMotion and mouse_dragging:
		cam_yaw -= event.relative.x * 0.004
		cam_pitch = clampf(cam_pitch - event.relative.y * 0.004, -1.2, 1.2)
		cam.rotation = Vector3(cam_pitch, cam_yaw, 0.0)
	elif event is InputEventKey and event.pressed and event.keycode == KEY_SPACE:
		orbit_enabled = not orbit_enabled

func _process(delta: float) -> void:
	if cam == null: return
	if orbit_enabled:
		orbit_time += delta * 0.16
		var ox := 5.5 + sin(orbit_time) * 6.5
		var oz := 44.0 + cos(orbit_time * 0.7) * 3.0
		cam.position = Vector3(ox, _height_at(ox, oz) + 3.2, oz)
		cam.look_at(Vector3(0.0, 21.0, -48.0), Vector3.UP)
		cam_yaw = cam.rotation.y
		cam_pitch = cam.rotation.x
		return

	var move := Vector3.ZERO
	if Input.is_key_pressed(KEY_W): move -= cam.global_transform.basis.z
	if Input.is_key_pressed(KEY_S): move += cam.global_transform.basis.z
	if Input.is_key_pressed(KEY_A): move -= cam.global_transform.basis.x
	if Input.is_key_pressed(KEY_D): move += cam.global_transform.basis.x
	if Input.is_key_pressed(KEY_E): move += Vector3.UP
	if Input.is_key_pressed(KEY_Q): move -= Vector3.UP
	if move.length() > 0.01:
		cam.global_position += move.normalized() * 18.0 * delta
