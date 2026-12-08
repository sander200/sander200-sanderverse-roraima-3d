extends Node3D
## Constructor procedural del mundo 3D Forward+ para "Sanderverse: Aventuras en Roraima":
## - Terreno en bloques con relieve PBR, colisión y mapas de máscaras
## - Materiales ORMMaterial3D avanzados (AO, Roughness, Metallic empaquetados + Normal Maps)
## - Paredones verticales estriados del Monte Roraima y lajas húmedas de Quebrada de Jaspe
## - Agua PBR con SSR, refracción y tintes Canaima/Orinoco + cascadas con 3 capas de GPUParticles3D
## - Vegetación instanciada en MultiMeshInstance3D (helechos, sabana alta, rocas húmedas, lianas)

const TerrainMat := preload("res://shaders/terrain.gdshader")
const WaterShader := preload("res://shaders/water.gdshader")
const WaterfallShader := preload("res://shaders/waterfall.gdshader")

var heights: PackedFloat32Array
var n_side: int
var height_image: Image
var ramp_steps: Array = []      # [{pos: Vector3, top: float, normal: Vector3}]
var ramp_curve: PackedVector3Array = PackedVector3Array()
var water_mat: ShaderMaterial
var terrain_mat: ShaderMaterial
var noise_tex: NoiseTexture2D
var quality := "medio"

func build(q: String) -> void:
	quality = q
	noise_tex = NoiseTexture2D.new()
	var fn := FastNoiseLite.new()
	fn.frequency = 0.02
	fn.fractal_octaves = 4
	noise_tex.noise = fn
	noise_tex.seamless = true
	noise_tex.width = 256
	noise_tex.height = 256
	noise_tex.generate_mipmaps = true

	_sample_heights()
	_build_terrain()
	_build_rock_cliffs()
	_build_jasper_outcrops()
	_build_collision()
	_build_water()
	_build_ramp()
	_build_waterfalls()
	_build_summit_rocks()
	_build_backdrop()

	var veg := preload("res://scripts/world/Vegetation.gd").new()
	veg.name = "Vegetation"
	add_child(veg)
	veg.build(self, q)

	var night_fireflies := preload("res://scripts/systems/NaturalNightFireflies.gd").new()
	night_fireflies.name = "NaturalNightFireflies"
	add_child(night_fireflies)
	night_fireflies.setup(null, Callable(self, "h_at"))

	var sabana := preload("res://scripts/world/GranSabana.gd").new()
	sabana.name = "GranSabana"
	add_child(sabana)
	sabana.build(self)

func h_at(x: float, z: float) -> float:
	var fx := (x + Terrain.HALF) / Terrain.RES
	var fz := (z + Terrain.HALF) / Terrain.RES
	fx = clampf(fx, 0.0, n_side - 1.001)
	fz = clampf(fz, 0.0, n_side - 1.001)
	var ix := int(fx)
	var iz := int(fz)
	var tx := fx - ix
	var tz := fz - iz
	var a := heights[iz * n_side + ix]
	var b := heights[iz * n_side + ix + 1]
	var c := heights[(iz + 1) * n_side + ix]
	var d := heights[(iz + 1) * n_side + ix + 1]
	return lerpf(lerpf(a, b, tx), lerpf(c, d, tx), tz)

func normal_at(x: float, z: float) -> Vector3:
	var e := 1.0
	return Vector3(h_at(x - e, z) - h_at(x + e, z), 2.0 * e, h_at(x, z - e) - h_at(x, z + e)).normalized()

func _sample_heights() -> void:
	n_side = int(Terrain.HALF * 2.0 / Terrain.RES) + 1
	heights = PackedFloat32Array()
	heights.resize(n_side * n_side)
	height_image = Image.create(n_side, n_side, false, Image.FORMAT_RF)
	for iz in n_side:
		var z := -Terrain.HALF + iz * Terrain.RES
		for ix in n_side:
			var x := -Terrain.HALF + ix * Terrain.RES
			var h := Terrain.height(x, z)
			heights[iz * n_side + ix] = h
			height_image.set_pixel(ix, iz, Color(h, 0, 0))

# ---------------- Materiales ORMMaterial3D procedurales (AO + Roughness + Metallic) ----------------
func _make_orm_texture(seed_val: int, freq: float, rough_min: float, rough_max: float, ao_strength: float, striated := false) -> ImageTexture:
	## Empaqueta un mapa ORM real de Godot 4.5: R = Ambient Occlusion, G = Roughness, B = Metallic
	var sz := 128
	var img := Image.create(sz, sz, false, Image.FORMAT_RGB8)
	var n_ao := FastNoiseLite.new()
	n_ao.seed = seed_val
	n_ao.frequency = freq
	n_ao.fractal_octaves = 4
	var n_r := FastNoiseLite.new()
	n_r.seed = seed_val + 41
	n_r.frequency = freq * 1.7
	n_r.fractal_octaves = 3

	for y in sz:
		var fy := float(y) / float(sz)
		for x in sz:
			var fx := float(x) / float(sz)
			var sx := fx * 64.0
			var sy := fy * (18.0 if striated else 64.0)
			var aov := clampf(n_ao.get_noise_2d(sx, sy) * 0.5 + 0.5, 0.0, 1.0)
			if striated:
				var strata := sin(fy * TAU * 6.0 + aov * 3.0) * 0.5 + 0.5
				aov = clampf(aov * 0.65 + strata * 0.35, 0.0, 1.0)
			var ao := lerpf(1.0 - ao_strength, 1.0, aov)
			var rv := clampf(n_r.get_noise_2d(sx, sy) * 0.5 + 0.5, 0.0, 1.0)
			var rough := lerpf(rough_min, rough_max, rv)
			img.set_pixel(x, y, Color(ao, rough, 0.0))
	img.generate_mipmaps()
	return ImageTexture.create_from_image(img)

func _orm_rock_material(
	file: String,
	tint: Color,
	scale: float,
	use_vcol: bool,
	rough_min := 0.68,
	rough_max := 0.94,
	ao_strength := 0.55,
	wet_clearcoat := 0.0,
	striated := false,
	seed_val := 101,
) -> ORMMaterial3D:
	## ORMMaterial3D PBR con proyección triplanar en espacio mundo, Normal Map y mapa ORM procedural
	var m := ORMMaterial3D.new()
	m.albedo_texture = load("res://assets/textures/%s_albedo.jpg" % file)
	m.albedo_color = tint
	m.normal_enabled = true
	m.normal_texture = load("res://assets/textures/%s_normal.jpg" % file)
	m.normal_scale = 1.45 if striated else 1.15
	m.orm_texture = _make_orm_texture(seed_val, 0.06, rough_min, rough_max, ao_strength, striated)
	m.uv1_triplanar = true
	m.uv1_world_triplanar = true
	m.uv1_scale = Vector3.ONE * scale
	m.vertex_color_use_as_albedo = use_vcol
	m.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS_ANISOTROPIC
	if wet_clearcoat > 0.01:
		m.clearcoat_enabled = true
		m.clearcoat = wet_clearcoat
		m.clearcoat_roughness = 0.11
	return m

func _make_terrain_mat() -> ShaderMaterial:
	var mat := ShaderMaterial.new()
	mat.shader = TerrainMat
	mat.set_shader_parameter("detail_noise", noise_tex)
	for layer in ["savanna", "jungle", "rock", "summit", "sand", "jasper"]:
		var file: String = {"rock": "tepui_rock", "summit": "summit_rock"}.get(layer, layer)
		mat.set_shader_parameter(layer + "_alb", load("res://assets/textures/%s_albedo.jpg" % file))
		mat.set_shader_parameter(layer + "_nrm", load("res://assets/textures/%s_normal.jpg" % file))
	return mat

func _build_terrain() -> void:
	var mat: Material
	var is_mobile := OS.has_feature("mobile") or OS.has_feature("android")
	if is_mobile:
		# Shader curto, sem texturas: no APK o shader PBR completo já caiu no branco.
		var mobile := ShaderMaterial.new()
		mobile.shader = load("res://shaders/terrain_mobile.gdshader")
		mat = mobile
	else:
		mat = _make_terrain_mat()
	terrain_mat = mat
	var chunk := 32
	var cz := 0
	while cz < n_side - 1:
		var cx := 0
		while cx < n_side - 1:
			var st := SurfaceTool.new()
			st.begin(Mesh.PRIMITIVE_TRIANGLES)
			var w := mini(chunk, n_side - 1 - cx)
			var hh := mini(chunk, n_side - 1 - cz)
			for j in hh + 1:
				for i in w + 1:
					var ix := cx + i
					var iz := cz + j
					var x := -Terrain.HALF + ix * Terrain.RES
					var z := -Terrain.HALF + iz * Terrain.RES
					var y := heights[iz * n_side + ix]
					st.set_color(Color(Terrain.moisture(x, z), Terrain.sand(x, z), Terrain.trail(x, z), 1.0))
					st.set_normal(_grid_normal(ix, iz))
					st.set_uv(Vector2(x, z) * 0.1)
					st.add_vertex(Vector3(x, y, z))
			for j in hh:
				for i in w:
					var a := j * (w + 1) + i
					var b := a + 1
					var c := a + w + 1
					var d := c + 1
					st.add_index(a); st.add_index(b); st.add_index(c)
					st.add_index(b); st.add_index(d); st.add_index(c)
			var mi := MeshInstance3D.new()
			mi.mesh = st.commit()
			mi.material_override = mat
			mi.name = "Terrain_%d_%d" % [cx, cz]
			add_child(mi)
			cx += chunk
		cz += chunk

func _grid_normal(ix: int, iz: int) -> Vector3:
	var l := heights[iz * n_side + maxi(ix - 1, 0)]
	var r := heights[iz * n_side + mini(ix + 1, n_side - 1)]
	var u := heights[maxi(iz - 1, 0) * n_side + ix]
	var d := heights[mini(iz + 1, n_side - 1) * n_side + ix]
	return Vector3(l - r, 2.0 * Terrain.RES, u - d).normalized()

func _build_collision() -> void:
	var body := StaticBody3D.new()
	body.name = "TerrainBody"
	var shape := HeightMapShape3D.new()
	shape.map_width = n_side
	shape.map_depth = n_side
	var data := PackedFloat32Array()
	data.resize(n_side * n_side)
	for i in heights.size():
		data[i] = heights[i] / Terrain.RES
	shape.map_data = data
	var cs := CollisionShape3D.new()
	cs.shape = shape
	cs.scale = Vector3(Terrain.RES, Terrain.RES, Terrain.RES)
	body.add_child(cs)
	add_child(body)

# ---------------- Agua PBR Forward+ (SSR + Refracción + Canaima/Orinoco) ----------------
func _build_water() -> void:
	var tex := ImageTexture.create_from_image(height_image)
	water_mat = ShaderMaterial.new()
	water_mat.shader = WaterShader
	water_mat.set_shader_parameter("height_map", tex)
	water_mat.set_shader_parameter("world_rect", Vector4(-Terrain.HALF, -Terrain.HALF, Terrain.HALF * 2.0, Terrain.HALF * 2.0))
	water_mat.set_shader_parameter("lagoon_center", Terrain.LAGUNA["c"])
	water_mat.set_shader_parameter("lagoon_radius", float(Terrain.LAGUNA["r"]))
	water_mat.set_shader_parameter("poza_center", Terrain.POZA["c"])

	# Dirección solar sincronizada con la hora dorada de Atmosphere.gd (-22°, -118°)
	var sun_basis := Basis.from_euler(Vector3(deg_to_rad(-22.0), deg_to_rad(-118.0), 0.0))
	water_mat.set_shader_parameter("sun_dir", sun_basis.z)

	for k in 2:
		var nt := NoiseTexture2D.new()
		var fn := FastNoiseLite.new()
		fn.frequency = 0.042 + 0.035 * k
		fn.fractal_octaves = 4
		fn.seed = 11 + k * 7
		nt.noise = fn
		nt.seamless = true
		nt.as_normal_map = true
		nt.bump_strength = 5.5
		nt.width = 256
		nt.height = 256
		water_mat.set_shader_parameter("wave_a" if k == 0 else "wave_b", nt)

	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var step := 2.5
	var x := -Terrain.HALF
	while x < Terrain.HALF:
		var z := -Terrain.HALF
		while z < Terrain.HALF:
			var wet := false
			for c in [Vector2(x, z), Vector2(x + step, z), Vector2(x, z + step), Vector2(x + step, z + step)]:
				if h_at(c.x, c.y) < 0.65:
					wet = true
			if wet:
				var p := [Vector3(x, 0, z), Vector3(x + step, 0, z), Vector3(x, 0, z + step), Vector3(x + step, 0, z + step)]
				for v in [p[0], p[1], p[2], p[1], p[3], p[2]]:
					var fl := Terrain.river_flow(v.x, v.z)
					var near := 1.0 - smoothstep(10.0, 22.0, Terrain.dist_to_river(v.x, v.z))
					var spd := 0.14 + 0.86 * near
					st.set_color(Color(fl.x * 0.5 + 0.5, fl.y * 0.5 + 0.5, spd))
					st.set_normal(Vector3.UP)
					st.set_uv(Vector2(v.x, v.z) * 0.05)
					st.add_vertex(v)
			z += step
		x += step
	st.generate_tangents()
	var mi := MeshInstance3D.new()
	mi.name = "Water"
	mi.mesh = st.commit()
	mi.material_override = water_mat
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(mi)

	for i in range(0, Terrain.RIVER.size(), 2):
		var rp: Vector2 = Terrain.RIVER[i]
		var a := AudioManager.make_3d("river", 9.0, -4.0)
		a.position = Vector3(rp.x, 0.5, rp.y)
		add_child(a)

# ---------------- La Rampa ----------------
func _build_ramp() -> void:
	var legs := [
		{"x0": 36.0, "x1": 128.0, "off": 6.2, "w": 4.2, "y0": -1.0, "y1": 40.0},
		{"x0": 128.0, "x1": 38.0, "off": 2.4, "w": 3.2, "y0": 40.0, "y1": 70.6},
	]
	var y_start := h_at(36.0, Terrain.wall_z_south(36.0) + 6.2) + 0.15
	legs[0]["y0"] = y_start
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var col_mat := _orm_rock_material("tepui_rock", Color(1.35, 1.24, 1.18), 0.25, true, 0.65, 0.92, 0.55, 0.12, true, 202)
	var body := StaticBody3D.new()
	body.name = "LaRampa"
	var faces := PackedVector3Array()
	for leg in legs:
		var x0: float = leg["x0"]; var x1: float = leg["x1"]; var off: float = leg["off"]; var w: float = leg["w"]
		var y0: float = leg["y0"]; var y1: float = leg["y1"]
		var n := int(absf(x1 - x0) / 1.0)
		var steps_u := [0.34, 0.68]; var step_h := 3.3
		var prev := {}
		for i in n + 1:
			var u := float(i) / n
			var x := lerpf(x0, x1, u)
			var wz := Terrain.wall_z_south(x)
			var k := 0
			for su in steps_u:
				if u >= su: k += 1
			var y := y0 + (y1 - y0 - step_h * steps_u.size()) * u + step_h * k
			var inner := Vector3(x, y, wz + off - w * 0.5)
			var outer := Vector3(x, y, wz + off + w * 0.5)
			ramp_curve.append(Vector3(x, y, wz + off))
			if not prev.is_empty():
				var jump := y - float(prev["y"]) > 1.0
				if jump:
					var pi_: Vector3 = Vector3(x, prev["y"], inner.z)
					var po: Vector3 = Vector3(x, prev["y"], outer.z)
					_quad(st, faces, pi_, po, outer, inner, Color(0.55, 0.40, 0.33))
					_quad(st, faces, prev["in"], prev["out"], po, pi_, Color(0.68, 0.52, 0.40))
					var dirx := signf(x1 - x0)
					ramp_steps.append({"pos": Vector3(x, prev["y"], wz + off), "top": y, "dir": Vector3(dirx, 0, 0)})
				else:
					_quad(st, faces, prev["in"], prev["out"], outer, inner, Color(0.68, 0.52, 0.40))
				var t := 1.4
				_quad(st, faces, prev["out"], prev["out"] - Vector3(0, t, 0), outer - Vector3(0, t, 0), outer, Color(0.5, 0.36, 0.3))
				_quad(st, faces, prev["out"] - Vector3(0, t, 0), prev["in"] - Vector3(0, t, 0), inner - Vector3(0, t, 0), outer - Vector3(0, t, 0), Color(0.4, 0.3, 0.26))
			prev = {"y": y, "in": inner, "out": outer}
	_slab(st, faces, Vector3(131.0, 40.0, Terrain.wall_z_south(131.0) + 4.0), Vector3(6.0, 1.4, 9.0))
	_slab(st, faces, Vector3(38.0, 70.6, Terrain.wall_z_south(38.0) + 0.6), Vector3(4.0, 1.4, 5.0))
	st.generate_normals()
	var mi := MeshInstance3D.new()
	mi.name = "RampMesh"
	mi.mesh = st.commit()
	mi.material_override = col_mat
	add_child(mi)
	var shape := ConcavePolygonShape3D.new()
	shape.set_faces(faces)
	var cs := CollisionShape3D.new()
	cs.shape = shape
	body.add_child(cs)
	add_child(body)

func _quad(st: SurfaceTool, faces: PackedVector3Array, a: Vector3, b: Vector3, c: Vector3, d: Vector3, col: Color) -> void:
	for v in [a, b, c, a, c, d]:
		st.set_color(col); st.add_vertex(v); faces.append(v)
	for v in [a, c, b, a, d, c]:
		st.set_color(col * 0.9); st.add_vertex(v); faces.append(v)

func _slab(st: SurfaceTool, faces: PackedVector3Array, center: Vector3, size: Vector3) -> void:
	var h := size * 0.5
	var top := center.y
	var c := Color(0.66, 0.5, 0.39)
	var p := [Vector3(-h.x, 0, -h.z), Vector3(h.x, 0, -h.z), Vector3(h.x, 0, h.z), Vector3(-h.x, 0, h.z)]
	var t := []; var b := []
	for q in p:
		t.append(Vector3(center.x + q.x, top, center.z + q.z))
		b.append(Vector3(center.x + q.x, top - size.y, center.z + q.z))
	_quad(st, faces, t[0], t[1], t[2], t[3], c)
	for i in 4:
		var j := (i + 1) % 4
		_quad(st, faces, t[i], b[i], b[j], t[j], c * 0.85)

# ---------------- Cascadas + 3 Capas de GPUParticles3D (Bruma, Rocío y Salpicado) ----------------
func _build_waterfalls() -> void:
	_waterfall(Vector3(26.0, 70.0, Terrain.wall_z_south(26.0) - 0.5), 7.5, 70.0, Vector3(26.0, 0.0, -103.0), true)
	_waterfall(Vector3(-118.0, 52.0, -40.0), 3.5, 46.0, Vector3(-112.0, 4.0, -33.0), false)
	var kama := _wall_edge(Terrain.MESAS[3], Vector2(-1.0, -0.35))
	if not kama.is_empty():
		var top: Vector3 = kama["top"]
		var foot: Vector3 = kama["foot"]
		_waterfall(top, 9.0, top.y - foot.y, foot, false)

func _wall_edge(m: Dictionary, dir: Vector2) -> Dictionary:
	var c: Vector2 = m["c"]; var hm: float = m["h"]
	var d := dir.normalized()
	var last_top := Vector3.ZERO
	for i in 400:
		var p := c + d * (i * 0.5)
		var y := h_at(p.x, p.y)
		if y > hm * 0.9:
			last_top = Vector3(p.x, y, p.y)
		elif last_top != Vector3.ZERO and y < hm * 0.25:
			var f := p + d * 4.0
			return {"top": last_top + Vector3(d.x, 0, d.y) * 0.8, "foot": Vector3(f.x, h_at(f.x, f.y), f.y)}
	return {}

func _radial_particle_tex() -> GradientTexture2D:
	var rg := GradientTexture2D.new()
	rg.width = 64
	rg.height = 64
	rg.fill = GradientTexture2D.FILL_RADIAL
	rg.fill_from = Vector2(0.5, 0.5)
	rg.fill_to = Vector2(1.0, 0.5)
	var g := Gradient.new()
	g.set_color(0, Color(1, 1, 1, 1))
	g.add_point(0.45, Color(1, 1, 1, 0.55))
	g.set_color(g.get_point_count() - 1, Color(1, 1, 1, 0))
	rg.gradient = g
	return rg

func _waterfall(top: Vector3, width: float, height: float, foot: Vector3, main: bool) -> void:
	var mat := ShaderMaterial.new()
	mat.shader = WaterfallShader
	mat.set_shader_parameter("foam_noise", noise_tex)
	mat.set_shader_parameter("aspect", height / width)

	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var segs := 28
	var dir := Vector3(foot.x - top.x, 0, foot.z - top.z)
	var outward := dir.normalized() if dir.length() > 0.1 else Vector3(0, 0, 1)
	var side := outward.cross(Vector3.UP).normalized()
	for i in segs:
		var u0 := float(i) / segs
		var u1 := float(i + 1) / segs
		var p0 := top + outward * (6.2 * u0 * u0 + 1.4 * u0) + Vector3(0, -height * u0, 0)
		var p1 := top + outward * (6.2 * u1 * u1 + 1.4 * u1) + Vector3(0, -height * u1, 0)
		var w0 := width * (1.0 + 0.62 * u0)
		var w1 := width * (1.0 + 0.62 * u1)
		var a := p0 - side * w0 * 0.5
		var b := p0 + side * w0 * 0.5
		var c := p1 + side * w1 * 0.5
		var d := p1 - side * w1 * 0.5
		for v in [[a, Vector2(0, u0)], [b, Vector2(1, u0)], [c, Vector2(1, u1)], [a, Vector2(0, u0)], [c, Vector2(1, u1)], [d, Vector2(0, u1)]]:
			st.set_uv(v[1]); st.set_normal(outward); st.add_vertex(v[0])
	st.generate_tangents()
	var mi := MeshInstance3D.new()
	mi.mesh = st.commit()
	mi.material_override = mat
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	mi.name = "Waterfall"
	add_child(mi)

	var bottom := top + outward * 7.6 + Vector3(0, -height, 0)
	var base_pos := Vector3(bottom.x, maxf(foot.y, 0.0) + 0.8, bottom.z)
	var rad_tex := _radial_particle_tex()

	# Capa 1: Bruma / Nube densa de impacto en la poza
	var pm_mist := ParticleProcessMaterial.new()
	pm_mist.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_SPHERE
	pm_mist.emission_sphere_radius = width * 0.65
	pm_mist.direction = Vector3(outward.x * 0.5, 0.9, outward.z * 0.5).normalized()
	pm_mist.spread = 68.0
	pm_mist.initial_velocity_min = 2.2
	pm_mist.initial_velocity_max = 6.5
	pm_mist.gravity = Vector3(0, 0.6, 0)
	pm_mist.damping_min = 1.1
	pm_mist.damping_max = 2.2
	pm_mist.scale_min = 4.0
	pm_mist.scale_max = 10.5
	var g_mist := Gradient.new()
	g_mist.set_color(0, Color(0.98, 0.96, 0.92, 0.0))
	g_mist.add_point(0.22, Color(0.98, 0.95, 0.90, 0.42))
	g_mist.set_color(g_mist.get_point_count() - 1, Color(0.95, 0.96, 0.98, 0.0))
	var gt_mist := GradientTexture1D.new(); gt_mist.gradient = g_mist
	pm_mist.color_ramp = gt_mist

	var mist := GPUParticles3D.new()
	mist.name = "WaterfallMist"
	mist.process_material = pm_mist
	mist.amount = 96 if main else 36
	mist.lifetime = 4.6
	var q_mist := QuadMesh.new(); q_mist.size = Vector2(1.0, 1.0)
	var m_mist := StandardMaterial3D.new()
	m_mist.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	m_mist.shading_mode = BaseMaterial3D.SHADING_MODE_PER_VERTEX
	m_mist.billboard_mode = BaseMaterial3D.BILLBOARD_PARTICLES
	m_mist.vertex_color_use_as_albedo = true
	m_mist.albedo_texture = rad_tex
	m_mist.depth_draw_mode = BaseMaterial3D.DEPTH_DRAW_DISABLED
	q_mist.material = m_mist
	mist.draw_pass_1 = q_mist
	mist.position = base_pos
	mist.visibility_aabb = AABB(Vector3(-24, -6, -24), Vector3(48, 36, 48))
	add_child(mist)

	# Capa 2: Rocío fino ascendente iluminado por el sol rasante
	var pm_spray := ParticleProcessMaterial.new()
	pm_spray.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_BOX
	pm_spray.emission_box_extents = Vector3(width * 0.55, 1.2, width * 0.35)
	pm_spray.direction = Vector3(outward.x, 1.2, outward.z).normalized()
	pm_spray.spread = 52.0
	pm_spray.initial_velocity_min = 4.5
	pm_spray.initial_velocity_max = 10.5
	pm_spray.gravity = Vector3(0, -3.2, 0)
	pm_spray.scale_min = 0.25
	pm_spray.scale_max = 0.72
	var g_spray := Gradient.new()
	g_spray.set_color(0, Color(1.0, 0.98, 0.92, 0.0))
	g_spray.add_point(0.15, Color(1.0, 0.96, 0.88, 0.72))
	g_spray.set_color(g_spray.get_point_count() - 1, Color(0.95, 0.98, 1.0, 0.0))
	var gt_spray := GradientTexture1D.new(); gt_spray.gradient = g_spray
	pm_spray.color_ramp = gt_spray

	var spray := GPUParticles3D.new()
	spray.name = "WaterfallSpray"
	spray.process_material = pm_spray
	spray.amount = 160 if main else 54
	spray.lifetime = 2.4
	var q_spray := QuadMesh.new(); q_spray.size = Vector2(0.45, 0.45)
	var m_spray := StandardMaterial3D.new()
	m_spray.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	m_spray.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	m_spray.billboard_mode = BaseMaterial3D.BILLBOARD_PARTICLES
	m_spray.vertex_color_use_as_albedo = true
	m_spray.albedo_texture = rad_tex
	q_spray.material = m_spray
	spray.draw_pass_1 = q_spray
	spray.position = base_pos + Vector3(0, 0.6, 0)
	spray.visibility_aabb = AABB(Vector3(-22, -4, -22), Vector3(44, 28, 44))
	add_child(spray)

	# Capa 3: Salpicado enérgico del agua al chocar contra las rocas de la base
	var pm_splash := ParticleProcessMaterial.new()
	pm_splash.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_RING
	pm_splash.emission_ring_radius = width * 0.48
	pm_splash.emission_ring_inner_radius = width * 0.14
	pm_splash.emission_ring_height = 0.8
	pm_splash.direction = Vector3(outward.x * 0.7, 1.0, outward.z * 0.7).normalized()
	pm_splash.spread = 45.0
	pm_splash.initial_velocity_min = 6.5
	pm_splash.initial_velocity_max = 13.5
	pm_splash.gravity = Vector3(0, -14.5, 0)
	pm_splash.scale_min = 0.14
	pm_splash.scale_max = 0.36
	var g_spl := Gradient.new()
	g_spl.set_color(0, Color(0.95, 0.98, 1.0, 0.92))
	g_spl.set_color(1, Color(0.85, 0.94, 0.98, 0.0))
	var gt_spl := GradientTexture1D.new(); gt_spl.gradient = g_spl
	pm_splash.color_ramp = gt_spl

	var splash := GPUParticles3D.new()
	splash.name = "WaterfallSplash"
	splash.process_material = pm_splash
	splash.amount = 140 if main else 44
	splash.lifetime = 1.35
	var q_spl := QuadMesh.new(); q_spl.size = Vector2(0.28, 0.55)
	q_spl.material = m_spray
	splash.draw_pass_1 = q_spl
	splash.position = base_pos + Vector3(0, 0.2, 0)
	splash.visibility_aabb = AABB(Vector3(-18, -4, -18), Vector3(36, 20, 36))
	add_child(splash)

	if main:
		var snd := AudioManager.make_3d("waterfall", 22.0, 2.0)
		snd.position = base_pos
		add_child(snd)

# ---------------- Paredones estriados de Monte Roraima (ORMMaterial3D) ----------------
func _fluted_cliff_buttress(rng: RandomNumberGenerator) -> ArrayMesh:
	## Geometría de contrafuerte vertical estriado con estratos escalonados y musgo en base/cumbre
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var segs := 12
	var rings := 10
	var pts := []
	for r in rings + 1:
		var row := []
		var t := float(r) / float(rings)
		# Escalonado geológico horizontal (estratos)
		var ledge := 1.0 + 0.11 * sin(t * TAU * 3.0) + 0.06 * cos(t * TAU * 7.0)
		var taper := lerpf(1.22, 0.78, t)
		for s in segs:
			var a := TAU * float(s) / float(segs)
			# Estrías verticales profundas típicas de los paredones del Roraima
			var flute := 1.0 + 0.18 * cos(a * 4.0) + 0.09 * sin(a * 6.0 + t * 1.4)
			var jit := 1.0 + rng.randf_range(-0.04, 0.04)
			var rad := taper * ledge * flute * jit
			row.append(Vector3(cos(a) * rad, t, sin(a) * rad))
		pts.append(row)
	for r in rings:
		var t := float(r) / float(rings)
		var strata_dark := 0.72 if (r % 3 == 0) else 1.04
		for s in segs:
			var a: Vector3 = pts[r][s]
			var b: Vector3 = pts[r][(s + 1) % segs]
			var c: Vector3 = pts[r + 1][(s + 1) % segs]
			var d: Vector3 = pts[r + 1][s]
			var col := Color(0.86 * strata_dark, 0.62 * strata_dark, 0.50 * strata_dark)
			if r <= 1:
				col = col.lerp(Color(0.32, 0.46, 0.24), 0.55) # musgo en la base
			elif r == rings - 1:
				col = col.lerp(Color(0.28, 0.42, 0.22), 0.45) # vegetación de cornisa
			for v in [a, c, b, a, d, c]:
				st.set_color(col)
				st.add_vertex(v)
	var top := Vector3(0.0, 1.0, 0.0)
	for s in segs:
		for v in [pts[rings][s], top, pts[rings][(s + 1) % segs]]:
			st.set_color(Color(0.30, 0.44, 0.24))
			st.add_vertex(v)
	st.generate_normals()
	return st.commit()

func _build_rock_cliffs() -> void:
	var cliffs_root := Node3D.new()
	cliffs_root.name = "RockCliffs"
	add_child(cliffs_root)

	var rng := RandomNumberGenerator.new()
	rng.seed = 314
	var cliff_mat := _orm_rock_material("tepui_rock", Color(1.06, 0.88, 0.76), 0.13, true, 0.64, 0.94, 0.68, 0.08, true, 314)
	var buttress_mesh := _fluted_cliff_buttress(rng)

	var buttress_xforms: Array[Transform3D] = []
	for m in Terrain.MESAS:
		var c: Vector2 = m["c"]
		var r: Vector2 = m["r"]
		var hm: float = m["h"]
		var perim := 2.0 * (r.x + r.y)
		var step := 12.5 if quality == "alto" else 20.0
		var count := maxi(18, int(perim / step))
		for i in count:
			var ang := (float(i) / float(count)) * TAU + rng.randf_range(-0.04, 0.04)
			var ca := cos(ang); var sa := sin(ang)
			var dir := Vector2(signf(ca) * pow(absf(ca), 0.55), signf(sa) * pow(absf(sa), 0.55))
			var wx := c.x + dir.x * r.x * 1.01
			var wz := c.y + dir.y * r.y * 1.01
			if absf(wx) > Terrain.HALF - 12.0 or absf(wz) > Terrain.HALF - 12.0:
				continue
			if wx > 28.0 and wx < 138.0 and absf(wz - Terrain.wall_z_south(wx)) < 16.0:
				continue
			if absf(wx - 26.0) < 15.0 and absf(wz - Terrain.wall_z_south(26.0)) < 16.0:
				continue
			var ground_y := h_at(wx, wz)
			var col_h := clampf(hm - ground_y * 0.25, 22.0, hm + 4.5)
			var sx := rng.randf_range(4.8, 8.6)
			var sz := rng.randf_range(4.4, 7.8)
			var basis := Basis.from_euler(Vector3(rng.randf_range(-0.04, 0.04), atan2(wx - c.x, wz - c.y) + rng.randf_range(-0.22, 0.22), rng.randf_range(-0.04, 0.04))).scaled(Vector3(sx, col_h, sz))
			buttress_xforms.append(Transform3D(basis, Vector3(wx, ground_y * 0.22 - 2.0, wz)))

	var mm_buttress := MultiMesh.new()
	mm_buttress.transform_format = MultiMesh.TRANSFORM_3D
	mm_buttress.mesh = buttress_mesh
	mm_buttress.instance_count = buttress_xforms.size()
	for i in buttress_xforms.size():
		mm_buttress.set_instance_transform(i, buttress_xforms[i])
	var mmi_buttress := MultiMeshInstance3D.new()
	mmi_buttress.name = "CliffButtresses"
	mmi_buttress.multimesh = mm_buttress
	mmi_buttress.material_override = cliff_mat
	cliffs_root.add_child(mmi_buttress)

	# Afloramentos rochosos 3D en taludes y laderas
	var talus_mesh := _rock_pillar(rng, 1.0, 1.0)
	var talus_xforms: Array[Transform3D] = []
	var talus_targets := 150 if quality == "alto" else 85
	for i in talus_targets * 3:
		if talus_xforms.size() >= talus_targets:
			break
		var x := rng.randf_range(-Terrain.HALF + 20.0, Terrain.HALF - 20.0)
		var z := rng.randf_range(-Terrain.HALF + 20.0, Terrain.HALF - 20.0)
		var y := h_at(x, z)
		if y < 2.2 or y > 58.0 or Terrain.trail(x, z) > 0.25:
			continue
		var n := normal_at(x, z)
		if n.y > 0.93 and rng.randf() > 0.22:
			continue
		var sx := rng.randf_range(1.6, 4.2)
		var sy := rng.randf_range(1.2, 3.4)
		var sz := rng.randf_range(1.5, 3.8)
		var basis := Basis.from_euler(Vector3(rng.randf_range(-0.15, 0.15), rng.randf() * TAU, rng.randf_range(-0.15, 0.15))).scaled(Vector3(sx, sy, sz))
		talus_xforms.append(Transform3D(basis, Vector3(x, y - sy * 0.25, z)))

	var mm_talus := MultiMesh.new()
	mm_talus.transform_format = MultiMesh.TRANSFORM_3D
	mm_talus.mesh = talus_mesh
	mm_talus.instance_count = talus_xforms.size()
	for i in talus_xforms.size():
		mm_talus.set_instance_transform(i, talus_xforms[i])
	var mmi_talus := MultiMeshInstance3D.new()
	mmi_talus.name = "TalusOutcrops"
	mmi_talus.multimesh = mm_talus
	mmi_talus.material_override = cliff_mat
	mmi_talus.visibility_range_end = 260.0
	mmi_talus.visibility_range_end_margin = 25.0
	mmi_talus.visibility_range_fade_mode = GeometryInstance3D.VISIBILITY_RANGE_FADE_SELF
	cliffs_root.add_child(mmi_talus)

# ---------------- Quebrada de Jaspe: lajas y piedras lisas húmedas (ORMMaterial3D) ----------------
func _jasper_slab_mesh(rng: RandomNumberGenerator) -> ArrayMesh:
	## Laja lisa y estratificada característica de la Quebrada de Jaspe
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var segs := 10
	var top_pts: Array[Vector3] = []
	var bot_pts: Array[Vector3] = []
	for s in segs:
		var a := TAU * float(s) / float(segs)
		var r := 1.0 + 0.18 * sin(a * 3.0) + rng.randf_range(-0.08, 0.08)
		top_pts.append(Vector3(cos(a) * r * 0.92, 0.22 + rng.randf_range(-0.03, 0.03), sin(a) * r * 0.92))
		bot_pts.append(Vector3(cos(a) * r * 1.12, -0.25, sin(a) * r * 1.12))
	var center_top := Vector3(0.0, 0.26, 0.0)
	for s in segs:
		var nxt := (s + 1) % segs
		for v in [center_top, top_pts[nxt], top_pts[s]]:
			st.add_vertex(v)
		for v in [top_pts[s], top_pts[nxt], bot_pts[nxt], top_pts[s], bot_pts[nxt], bot_pts[s]]:
			st.add_vertex(v)
	st.generate_normals()
	return st.commit()

func _build_jasper_outcrops() -> void:
	## Coloca lajas lisas, húmedas y rojizas/anaranjadas de piedra jaspe en los márgenes del río y poza
	var rng := RandomNumberGenerator.new()
	rng.seed = 777
	var jasper_mat := _orm_rock_material(
		"jasper",
		Color(1.25, 0.56, 0.34),
		0.32,
		false,
		0.10, # Rugosidad muy baja: efecto piedra jaspe mojada
		0.24,
		0.45,
		0.88, # Clearcoat de agua escurriendo sobre la piedra
		false,
		777
	)
	jasper_mat.normal_scale = 1.25

	var slab_mesh := _jasper_slab_mesh(rng)
	var xforms: Array[Transform3D] = []
	var target_count := 160 if quality == "alto" else 95
	var tries := 0
	while xforms.size() < target_count and tries < 2600:
		tries += 1
		var x := rng.randf_range(-160.0, 160.0)
		var z := rng.randf_range(-130.0, 170.0)
		var dr := Terrain.dist_to_river(x, z)
		var dp := Vector2(x, z).distance_to(Terrain.POZA["c"])
		var dl := absf(Vector2(x, z).distance_to(Terrain.LAGUNA["c"]) - float(Terrain.LAGUNA["r"]))
		if dr > 16.0 and dp > 22.0 and dl > 10.0:
			continue
		var y := h_at(x, z)
		if y < -0.55 or y > 2.2:
			continue
		var sx := rng.randf_range(1.4, 4.2)
		var sy := rng.randf_range(0.55, 1.45)
		var sz := rng.randf_range(1.2, 3.6)
		var n := normal_at(x, z)
		var rot := Basis(Vector3.UP, rng.randf() * TAU)
		var tilt := Basis.from_euler(Vector3((n.z) * 0.25, 0.0, (-n.x) * 0.25))
		xforms.append(Transform3D((tilt * rot).scaled(Vector3(sx, sy, sz)), Vector3(x, y - 0.08, z)))

	if xforms.is_empty():
		return
	var mm := MultiMesh.new()
	mm.transform_format = MultiMesh.TRANSFORM_3D
	mm.mesh = slab_mesh
	mm.instance_count = xforms.size()
	for i in xforms.size():
		mm.set_instance_transform(i, xforms[i])
	var mmi := MultiMeshInstance3D.new()
	mmi.name = "QuebradaDeJaspeSlabs"
	mmi.multimesh = mm
	mmi.material_override = jasper_mat
	mmi.visibility_range_end = 190.0
	mmi.visibility_range_end_margin = 18.0
	mmi.visibility_range_fade_mode = GeometryInstance3D.VISIBILITY_RANGE_FADE_SELF
	add_child(mmi)

# ---------------- Cumbre: pilares de cuarcita erosionada ----------------
func _build_summit_rocks() -> void:
	var rng := RandomNumberGenerator.new()
	rng.seed = 42
	var mat := _orm_rock_material("summit_rock", Color(0.58, 0.58, 0.63), 0.30, false, 0.58, 0.88, 0.62, 0.16, true, 42)
	var path := [Vector2(40, -125), Vector2(46, -140), Vector2(50, -158), Vector2(62, -170), Vector2(48, -184), Vector2(30, -194), Vector2(10, -204)]
	var body := StaticBody3D.new()
	body.name = "SummitRocks"
	add_child(body)
	var placed := 0
	var tries := 0
	while placed < 70 and tries < 900:
		tries += 1
		var x := rng.randf_range(-40, 100)
		var z := rng.randf_range(-215, -122)
		if Terrain.mesa_d(Terrain.MESAS[0], x, z) > 0.9:
			continue
		if absf(z - (Terrain.CHASM_Z + 6.0 * sin(x * 0.05))) < 5.0:
			continue
		var dmin := 1e9
		for i in path.size() - 1:
			var a: Vector2 = path[i]; var b: Vector2 = path[i + 1]; var ab := b - a
			var t := clampf((Vector2(x, z) - a).dot(ab) / ab.length_squared(), 0.0, 1.0)
			dmin = minf(dmin, Vector2(x, z).distance_to(a + ab * t))
		if dmin < 5.5 or Vector2(x, z).distance_to(Terrain.POI["wazaca"]) < 18.0 or Vector2(x, z).distance_to(Terrain.POI["crystals"]) < 10.0:
			continue
		var y := h_at(x, z)
		var hgt := rng.randf_range(5.0, 14.0)
		var rad := rng.randf_range(1.6, 3.6)
		var mi := MeshInstance3D.new()
		mi.mesh = _rock_pillar(rng, hgt, rad)
		mi.material_override = mat
		mi.position = Vector3(x, y - 0.5, z)
		mi.rotation.y = rng.randf() * TAU
		add_child(mi)
		var cs := CollisionShape3D.new()
		var cyl := CylinderShape3D.new()
		cyl.radius = rad * 0.9
		cyl.height = hgt
		cs.shape = cyl
		cs.position = Vector3(x, y + hgt * 0.5 - 0.5, z)
		body.add_child(cs)
		placed += 1

func _rock_pillar(rng: RandomNumberGenerator, hgt: float, rad: float) -> ArrayMesh:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var segs := 8
	var rings := 7
	var pts := []
	for r in rings + 1:
		var row := []
		var t := float(r) / rings
		var rr := rad * (1.0 - 0.24 * t) * (1.0 + 0.24 * sin(t * 7.5 + rng.randf()))
		for s in segs:
			var a := TAU * s / segs
			var jit := 1.0 + rng.randf_range(-0.12, 0.12)
			row.append(Vector3(cos(a) * rr * jit, t * hgt, sin(a) * rr * jit))
		pts.append(row)
	for r in rings:
		for s in segs:
			var a: Vector3 = pts[r][s]
			var b: Vector3 = pts[r][(s + 1) % segs]
			var c: Vector3 = pts[r + 1][(s + 1) % segs]
			var d: Vector3 = pts[r + 1][s]
			var shade := 0.22 + 0.06 * float(r % 2) + rng.randf() * 0.04
			var col := Color(shade, shade * 0.96, shade * 1.02)
			if r == rings - 1:
				col = Color(0.24, 0.36, 0.20)
			for v in [a, c, b, a, d, c]:
				st.set_color(col); st.add_vertex(v)
	var top := Vector3(0, hgt, 0)
	for s in segs:
		for v in [pts[rings][s], top, pts[rings][(s + 1) % segs]]:
			st.set_color(Color(0.25, 0.38, 0.20)); st.add_vertex(v)
	st.generate_normals()
	return st.commit()

# ---------------- Tepuyes lejanos con estrías verticales ----------------
func _build_backdrop() -> void:
	var rng := RandomNumberGenerator.new()
	rng.seed = 5
	var mat := _orm_rock_material("tepui_rock", Color(0.96, 0.80, 0.72), 0.012, false, 0.78, 0.95, 0.55, 0.0, true, 505)
	var ring_mat := _orm_rock_material("savanna", Color(0.98, 0.86, 0.56), 0.04, false, 0.86, 0.96, 0.30, 0.0, false, 506)
	var ring_st := SurfaceTool.new()
	ring_st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var R0 := 190.0; var R1 := 1400.0; var segs := 48
	for i in segs:
		var a0 := TAU * i / segs; var a1 := TAU * (i + 1) / segs
		var p := [
			Vector3(cos(a0) * R0, 14.0, sin(a0) * R0),
			Vector3(cos(a1) * R0, 14.0, sin(a1) * R0),
			Vector3(cos(a1) * R1, 4.0, sin(a1) * R1),
			Vector3(cos(a0) * R1, 4.0, sin(a0) * R1),
		]
		for v in [p[0], p[2], p[1], p[0], p[3], p[2]]:
			ring_st.set_color(Color(0.15, 0.0, 0.0)); ring_st.set_normal(Vector3.UP); ring_st.add_vertex(v)
	var ring := MeshInstance3D.new()
	ring.mesh = ring_st.commit()
	ring.material_override = ring_mat
	ring.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(ring)

	for k in 9:
		var ang := TAU * k / 9.0 + rng.randf_range(-0.2, 0.2)
		var dist := rng.randf_range(420.0, 900.0)
		var c := Vector3(cos(ang) * dist, 0, sin(ang) * dist)
		var mi := MeshInstance3D.new()
		mi.mesh = _mesa_mesh(rng, rng.randf_range(95, 225), rng.randf_range(65, 145), rng.randf_range(75, 165))
		mi.material_override = mat
		mi.position = c
		mi.rotation.y = rng.randf() * TAU
		mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		add_child(mi)

func _mesa_mesh(rng: RandomNumberGenerator, rx: float, rz: float, h: float) -> ArrayMesh:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var segs := 36
	var top := []; var mid_hi := []; var mid_lo := []; var base := []
	for s in segs:
		var a := TAU * s / segs
		var c := cos(a); var sn := sin(a)
		var sq := Vector2(signf(c) * pow(absf(c), 0.5), signf(sn) * pow(absf(sn), 0.5))
		var flute := 1.0 + 0.055 * cos(a * 12.0) + rng.randf_range(-0.04, 0.04)
		top.append(Vector3(sq.x * rx * flute, h, sq.y * rz * flute))
		mid_hi.append(Vector3(sq.x * rx * flute * 1.03, h * 0.62, sq.y * rz * flute * 1.03))
		mid_lo.append(Vector3(sq.x * rx * flute * 1.08, h * 0.26, sq.y * rz * flute * 1.08))
		base.append(Vector3(sq.x * rx * 1.55, 0.0, sq.y * rz * 1.55))
	for s in segs:
		var n := (s + 1) % segs
		for tri in [
			[top[s], mid_hi[n], top[n]], [top[s], mid_hi[s], mid_hi[n]],
			[mid_hi[s], mid_lo[n], mid_hi[n]], [mid_hi[s], mid_lo[s], mid_lo[n]],
			[mid_lo[s], base[n], mid_lo[n]], [mid_lo[s], base[s], base[n]],
		]:
			for v in tri:
				st.add_vertex(v)
		for v in [Vector3(0, h, 0), top[s], top[n]]:
			st.add_vertex(v)
	st.generate_normals()
	return st.commit()
