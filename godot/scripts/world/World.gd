extends Node3D
## Constrói o mundo: terreno em blocos + colisão, água, La Rampa, cachoeiras,
## pilares do labirinto no topo, tepuis distantes e vegetação.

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
	var fn := FastNoiseLite.new(); fn.frequency = 0.02; fn.fractal_octaves = 4
	noise_tex.noise = fn; noise_tex.seamless = true; noise_tex.width = 256; noise_tex.height = 256; noise_tex.generate_mipmaps = true
	_sample_heights()
	_build_terrain()
	_build_rock_cliffs()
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

func h_at(x: float, z: float) -> float:
	## altura interpolada (rápida) a partir da grade amostrada
	var fx := (x + Terrain.HALF) / Terrain.RES; var fz := (z + Terrain.HALF) / Terrain.RES
	fx = clampf(fx, 0.0, n_side - 1.001); fz = clampf(fz, 0.0, n_side - 1.001)
	var ix := int(fx); var iz := int(fz); var tx := fx - ix; var tz := fz - iz
	var a := heights[iz * n_side + ix]; var b := heights[iz * n_side + ix + 1]
	var c := heights[(iz + 1) * n_side + ix]; var d := heights[(iz + 1) * n_side + ix + 1]
	return lerpf(lerpf(a, b, tx), lerpf(c, d, tx), tz)

func normal_at(x: float, z: float) -> Vector3:
	var e := 1.0
	return Vector3(h_at(x - e, z) - h_at(x + e, z), 2.0 * e, h_at(x, z - e) - h_at(x, z + e)).normalized()

func _sample_heights() -> void:
	n_side = int(Terrain.HALF * 2.0 / Terrain.RES) + 1
	heights = PackedFloat32Array(); heights.resize(n_side * n_side)
	height_image = Image.create(n_side, n_side, false, Image.FORMAT_RF)
	for iz in n_side:
		var z := -Terrain.HALF + iz * Terrain.RES
		for ix in n_side:
			var x := -Terrain.HALF + ix * Terrain.RES
			var h := Terrain.height(x, z)
			heights[iz * n_side + ix] = h
			height_image.set_pixel(ix, iz, Color(h, 0, 0))

func _rock_material(file: String, tint: Color, scale: float, use_vcol: bool) -> StandardMaterial3D:
	## rocha PBR (CC0) com projeção triplanar, para malhas sem UV (rampa, pilares)
	var m := StandardMaterial3D.new()
	m.albedo_texture = load("res://assets/textures/%s_albedo.jpg" % file)
	m.normal_enabled = true; m.normal_texture = load("res://assets/textures/%s_normal.jpg" % file)
	m.uv1_triplanar = true; m.uv1_world_triplanar = true; m.uv1_scale = Vector3.ONE * scale
	m.albedo_color = tint; m.roughness = 0.9
	m.vertex_color_use_as_albedo = use_vcol
	m.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS_ANISOTROPIC
	return m

func _make_terrain_mat() -> ShaderMaterial:
	## shader PBR do terreno com as texturas CC0 (Poly Haven) em assets/textures
	var mat := ShaderMaterial.new(); mat.shader = TerrainMat
	mat.set_shader_parameter("detail_noise", noise_tex)
	for layer in ["savanna", "jungle", "rock", "summit", "sand", "jasper"]:
		var file: String = {"rock": "tepui_rock", "summit": "summit_rock"}.get(layer, layer)
		mat.set_shader_parameter(layer + "_alb", load("res://assets/textures/%s_albedo.jpg" % file))
		mat.set_shader_parameter(layer + "_nrm", load("res://assets/textures/%s_normal.jpg" % file))
	return mat

func _build_terrain() -> void:
	var mat := _make_terrain_mat()
	terrain_mat = mat
	var chunk := 32  # vértices por bloco (40 m)
	var cz := 0
	while cz < n_side - 1:
		var cx := 0
		while cx < n_side - 1:
			var st := SurfaceTool.new()
			st.begin(Mesh.PRIMITIVE_TRIANGLES)
			var w := mini(chunk, n_side - 1 - cx); var hh := mini(chunk, n_side - 1 - cz)
			for j in hh + 1:
				for i in w + 1:
					var ix := cx + i; var iz := cz + j
					var x := -Terrain.HALF + ix * Terrain.RES; var z := -Terrain.HALF + iz * Terrain.RES
					var y := heights[iz * n_side + ix]
					st.set_color(Color(Terrain.moisture(x, z), Terrain.sand(x, z), Terrain.trail(x, z), 1.0))
					st.set_normal(_grid_normal(ix, iz))
					st.set_uv(Vector2(x, z) * 0.1)
					st.add_vertex(Vector3(x, y, z))
			for j in hh:
				for i in w:
					var a := j * (w + 1) + i; var b := a + 1; var c := a + w + 1; var d := c + 1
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
	var l := heights[iz * n_side + maxi(ix - 1, 0)]; var r := heights[iz * n_side + mini(ix + 1, n_side - 1)]
	var u := heights[maxi(iz - 1, 0) * n_side + ix]; var d := heights[mini(iz + 1, n_side - 1) * n_side + ix]
	return Vector3(l - r, 2.0 * Terrain.RES, u - d).normalized()

func _build_collision() -> void:
	var body := StaticBody3D.new(); body.name = "TerrainBody"
	var shape := HeightMapShape3D.new()
	shape.map_width = n_side; shape.map_depth = n_side
	var data := PackedFloat32Array(); data.resize(n_side * n_side)
	for i in heights.size():
		data[i] = heights[i] / Terrain.RES
	shape.map_data = data
	var cs := CollisionShape3D.new(); cs.shape = shape
	cs.scale = Vector3(Terrain.RES, Terrain.RES, Terrain.RES)
	body.add_child(cs)
	add_child(body)

func _build_water() -> void:
	var tex := ImageTexture.create_from_image(height_image)
	water_mat = ShaderMaterial.new(); water_mat.shader = WaterShader
	water_mat.set_shader_parameter("height_map", tex)
	water_mat.set_shader_parameter("world_rect", Vector4(-Terrain.HALF, -Terrain.HALF, Terrain.HALF * 2.0, Terrain.HALF * 2.0))
	# reflexo do HDRI do céu com o mesmo giro do céu (sol do HDRI alinhado ao Sun)
	var sun_basis := Basis.from_euler(Vector3(deg_to_rad(-48.0), deg_to_rad(-128.0), 0.0))
	var L := sun_basis.z
	water_mat.set_shader_parameter("sky_hdri", load("res://assets/hdri/sky_partly_cloudy_2k.hdr"))
	water_mat.set_shader_parameter("sky_u_offset", 0.5947 - (atan2(L.x, -L.z) / TAU + 0.5))
	water_mat.set_shader_parameter("sun_dir", L)
	for k in 2:
		var nt := NoiseTexture2D.new(); var fn := FastNoiseLite.new(); fn.frequency = 0.04 + 0.03 * k; fn.seed = 3 + k
		nt.noise = fn; nt.seamless = true; nt.as_normal_map = true; nt.bump_strength = 6.0; nt.width = 256; nt.height = 256
		water_mat.set_shader_parameter("wave_a" if k == 0 else "wave_b", nt)
	# só onde há água: laguna, rio e poza (malha recortada, menos overdraw)
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var step := 2.5
	var x := -Terrain.HALF
	while x < Terrain.HALF:
		var z := -Terrain.HALF
		while z < Terrain.HALF:
			var wet := false
			for c in [Vector2(x, z), Vector2(x + step, z), Vector2(x, z + step), Vector2(x + step, z + step)]:
				if h_at(c.x, c.y) < 0.6:
					wet = true
			if wet:
				var p := [Vector3(x, 0, z), Vector3(x + step, 0, z), Vector3(x, 0, z + step), Vector3(x + step, 0, z + step)]
				for v in [p[0], p[1], p[2], p[1], p[3], p[2]]:
					# mapa de fluxo: direção da correnteza e velocidade (rio rápido, laguna parada)
					var fl := Terrain.river_flow(v.x, v.z)
					var near := 1.0 - smoothstep(10.0, 22.0, Terrain.dist_to_river(v.x, v.z))
					var spd := 0.12 + 0.88 * near
					st.set_color(Color(fl.x * 0.5 + 0.5, fl.y * 0.5 + 0.5, spd))
					st.set_normal(Vector3.UP); st.set_uv(Vector2(v.x, v.z) * 0.05); st.add_vertex(v)
			z += step
		x += step
	st.generate_tangents()
	var mi := MeshInstance3D.new(); mi.name = "Water"
	mi.mesh = st.commit(); mi.material_override = water_mat
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(mi)
	# som do rio ao longo do curso
	for i in range(0, Terrain.RIVER.size(), 2):
		var rp: Vector2 = Terrain.RIVER[i]
		var a := AudioManager.make_3d("river", 9.0, -4.0)
		a.position = Vector3(rp.x, 0.5, rp.y)
		add_child(a)

# ---------------- La Rampa ----------------
func _build_ramp() -> void:
	## Duas pernas em zigue-zague coladas na parede sul, com 2 degraus de escalada cada.
	var legs := [
		{"x0": 36.0, "x1": 128.0, "off": 6.2, "w": 4.2, "y0": -1.0, "y1": 40.0},
		{"x0": 128.0, "x1": 38.0, "off": 2.4, "w": 3.2, "y0": 40.0, "y1": 70.6},
	]
	var y_start := h_at(36.0, Terrain.wall_z_south(36.0) + 6.2) + 0.15
	legs[0]["y0"] = y_start
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var col_mat := _rock_material("tepui_rock", Color(1.6, 1.55, 1.5), 0.25, true)
	var body := StaticBody3D.new(); body.name = "LaRampa"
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
					# face vertical do degrau (escalável)
					var pi_: Vector3 = Vector3(x, prev["y"], inner.z); var po: Vector3 = Vector3(x, prev["y"], outer.z)
					_quad(st, faces, pi_, po, outer, inner, Color(0.55, 0.40, 0.33))
					_quad(st, faces, prev["in"], prev["out"], po, pi_, Color(0.68, 0.52, 0.40))
					var dirx := signf(x1 - x0)
					ramp_steps.append({"pos": Vector3(x, prev["y"], wz + off), "top": y, "dir": Vector3(dirx, 0, 0)})
				else:
					_quad(st, faces, prev["in"], prev["out"], outer, inner, Color(0.68, 0.52, 0.40))
				# lateral externa e fundo (espessura)
				var t := 1.4
				_quad(st, faces, prev["out"], prev["out"] - Vector3(0, t, 0), outer - Vector3(0, t, 0), outer, Color(0.5, 0.36, 0.3))
				_quad(st, faces, prev["out"] - Vector3(0, t, 0), prev["in"] - Vector3(0, t, 0), inner - Vector3(0, t, 0), outer - Vector3(0, t, 0), Color(0.4, 0.3, 0.26))
			prev = {"y": y, "in": inner, "out": outer}
	# patamar da curva e chegada ao topo
	_slab(st, faces, Vector3(131.0, 40.0, Terrain.wall_z_south(131.0) + 4.0), Vector3(6.0, 1.4, 9.0))
	_slab(st, faces, Vector3(38.0, 70.6, Terrain.wall_z_south(38.0) + 0.6), Vector3(4.0, 1.4, 5.0))
	st.generate_normals()
	var mi := MeshInstance3D.new(); mi.name = "RampMesh"; mi.mesh = st.commit(); mi.material_override = col_mat
	add_child(mi)
	var shape := ConcavePolygonShape3D.new(); shape.set_faces(faces)
	var cs := CollisionShape3D.new(); cs.shape = shape; body.add_child(cs)
	add_child(body)

func _quad(st: SurfaceTool, faces: PackedVector3Array, a: Vector3, b: Vector3, c: Vector3, d: Vector3, col: Color) -> void:
	for v in [a, b, c, a, c, d]:
		st.set_color(col); st.add_vertex(v); faces.append(v)
	for v in [a, c, b, a, d, c]:  # dupla face (colisão e visual dos dois lados)
		st.set_color(col * 0.9); st.add_vertex(v); faces.append(v)

func _slab(st: SurfaceTool, faces: PackedVector3Array, center: Vector3, size: Vector3) -> void:
	var h := size * 0.5
	var top := center.y
	var c := Color(0.66, 0.5, 0.39)
	var p := [Vector3(-h.x, 0, -h.z), Vector3(h.x, 0, -h.z), Vector3(h.x, 0, h.z), Vector3(-h.x, 0, h.z)]
	var t := []; var b := []
	for q in p:
		t.append(Vector3(center.x + q.x, top, center.z + q.z)); b.append(Vector3(center.x + q.x, top - size.y, center.z + q.z))
	_quad(st, faces, t[0], t[1], t[2], t[3], c)
	for i in 4:
		var j := (i + 1) % 4
		_quad(st, faces, t[i], b[i], b[j], t[j], c * 0.85)

# ---------------- cachoeiras ----------------
func _build_waterfalls() -> void:
	# Salto Ángel (Kerepakupai Merú) na parede sul do Auyantepui
	_waterfall(Vector3(26.0, 70.0, Terrain.wall_z_south(26.0) - 0.5), 7.5, 70.0, Vector3(26.0, 0.0, -103.0), true)
	# cachoeira menor no Kurún-tepui (só cenário)
	_waterfall(Vector3(-118.0, 52.0, -40.0), 3.5, 46.0, Vector3(-112.0, 4.0, -33.0), false)
	# Salto Kama: cortina larga descendo do Nonoy-tepui para a savana
	var kama := _wall_edge(Terrain.MESAS[3], Vector2(-1.0, -0.35))
	if not kama.is_empty():
		var top: Vector3 = kama["top"]; var foot: Vector3 = kama["foot"]
		_waterfall(top, 9.0, top.y - foot.y, foot, false)

func _wall_edge(m: Dictionary, dir: Vector2) -> Dictionary:
	## acha a borda da parede de um tepui andando do centro na direção dada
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

func _waterfall(top: Vector3, width: float, height: float, foot: Vector3, main: bool) -> void:
	var mat := ShaderMaterial.new(); mat.shader = WaterfallShader
	mat.set_shader_parameter("foam_noise", noise_tex)
	mat.set_shader_parameter("aspect", height / width)
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var segs := 24
	var dir := Vector3(foot.x - top.x, 0, foot.z - top.z)
	var outward := dir.normalized() if dir.length() > 0.1 else Vector3(0, 0, 1)
	var side := outward.cross(Vector3.UP).normalized()
	for i in segs:
		for k in 2:
			pass
		var u0 := float(i) / segs; var u1 := float(i + 1) / segs
		var p0 := top + outward * (6.0 * u0 * u0 + 1.5 * u0) + Vector3(0, -height * u0, 0)
		var p1 := top + outward * (6.0 * u1 * u1 + 1.5 * u1) + Vector3(0, -height * u1, 0)
		var w0 := width * (1.0 + 0.6 * u0); var w1 := width * (1.0 + 0.6 * u1)
		var a := p0 - side * w0 * 0.5; var b := p0 + side * w0 * 0.5; var c := p1 + side * w1 * 0.5; var d := p1 - side * w1 * 0.5
		for v in [[a, Vector2(0, u0)], [b, Vector2(1, u0)], [c, Vector2(1, u1)], [a, Vector2(0, u0)], [c, Vector2(1, u1)], [d, Vector2(0, u1)]]:
			st.set_uv(v[1]); st.set_normal(outward); st.add_vertex(v[0])
	var mi := MeshInstance3D.new(); mi.mesh = st.commit(); mi.material_override = mat
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	mi.name = "Waterfall"
	add_child(mi)
	# névoa / spray na base
	var bottom := top + outward * 7.5 + Vector3(0, -height, 0)
	var pm := ParticleProcessMaterial.new()
	pm.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_SPHERE; pm.emission_sphere_radius = width * 0.6
	pm.direction = Vector3(0, 1, 0); pm.spread = 70.0; pm.initial_velocity_min = 2.0; pm.initial_velocity_max = 6.0
	pm.gravity = Vector3(0, -1.0, 0); pm.scale_min = 3.0; pm.scale_max = 8.0; pm.damping_min = 1.0; pm.damping_max = 2.0
	var grad := Gradient.new(); grad.set_color(0, Color(1, 1, 1, 0.0)); grad.add_point(0.2, Color(1, 1, 1, 0.45)); grad.set_color(grad.get_point_count() - 1, Color(1, 1, 1, 0.0))
	var gt := GradientTexture1D.new(); gt.gradient = grad; pm.color_ramp = gt
	var p := GPUParticles3D.new(); p.process_material = pm; p.amount = 72 if main else 28; p.lifetime = 4.0
	var q := QuadMesh.new(); q.size = Vector2(1, 1)
	var pmat := StandardMaterial3D.new(); pmat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; pmat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	pmat.billboard_mode = BaseMaterial3D.BILLBOARD_PARTICLES; pmat.vertex_color_use_as_albedo = true
	var rg := GradientTexture2D.new(); rg.fill = GradientTexture2D.FILL_RADIAL; rg.fill_from = Vector2(0.5, 0.5); rg.fill_to = Vector2(1.0, 0.5)
	var g2 := Gradient.new(); g2.set_color(0, Color(1, 1, 1, 1)); g2.set_color(1, Color(1, 1, 1, 0)); rg.gradient = g2
	pmat.albedo_texture = rg
	q.material = pmat; p.draw_pass_1 = q
	p.position = Vector3(bottom.x, maxf(foot.y, 0.0) + 1.0, bottom.z)
	p.visibility_aabb = AABB(Vector3(-20, -5, -20), Vector3(40, 30, 40))
	add_child(p)
	if main:
		var snd := AudioManager.make_3d("waterfall", 22.0, 2.0)
		snd.position = p.position
		add_child(snd)

# ---------------- Seções 3 e 5: Paredões rochosos 3D separados (RockCliffs) ----------------
func _build_rock_cliffs() -> void:
	## Modela paredões rochosos do Monte Roraima / tepuis como objetos 3D separados (RockCliffs)
	## em vez de depender apenas da grade vertical do terreno.
	var cliffs_root := Node3D.new()
	cliffs_root.name = "RockCliffs"
	add_child(cliffs_root)

	var rng := RandomNumberGenerator.new(); rng.seed = 314
	var cliff_mat := _rock_material("tepui_rock", Color(1.02, 0.90, 0.80), 0.14, true)
	var buttress_mesh := _rock_pillar(rng, 1.0, 1.0)

	var buttress_xforms: Array[Transform3D] = []
	for m in Terrain.MESAS:
		var c: Vector2 = m["c"]
		var r: Vector2 = m["r"]
		var hm: float = m["h"]
		var perim := 2.0 * (r.x + r.y)
		var step := 14.0 if quality == "alto" else 22.0
		var count := maxi(16, int(perim / step))
		for i in count:
			var ang := (float(i) / float(count)) * TAU + rng.randf_range(-0.04, 0.04)
			var ca := cos(ang); var sa := sin(ang)
			var dir := Vector2(signf(ca) * pow(absf(ca), 0.55), signf(sa) * pow(absf(sa), 0.55))
			var wx := c.x + dir.x * r.x * 1.01
			var wz := c.y + dir.y * r.y * 1.01
			if absf(wx) > Terrain.HALF - 12.0 or absf(wz) > Terrain.HALF - 12.0:
				continue
			# Preservar corredor livre em La Rampa e na queda do Salto Ángel
			if wx > 28.0 and wx < 138.0 and absf(wz - Terrain.wall_z_south(wx)) < 16.0:
				continue
			if absf(wx - 26.0) < 15.0 and absf(wz - Terrain.wall_z_south(26.0)) < 16.0:
				continue
			var ground_y := h_at(wx, wz)
			var col_h := clampf(hm - ground_y * 0.25, 22.0, hm + 4.0)
			var sx := rng.randf_range(4.5, 8.2)
			var sz := rng.randf_range(4.2, 7.6)
			var basis := Basis.from_euler(Vector3(rng.randf_range(-0.04, 0.04), atan2(wx - c.x, wz - c.y) + rng.randf_range(-0.25, 0.25), rng.randf_range(-0.04, 0.04))).scaled(Vector3(sx, col_h, sz))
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

	# Afloramentos rochosos 3D nos taludes e cristas da savana
	var talus_xforms: Array[Transform3D] = []
	var talus_targets := 140 if quality == "alto" else 80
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
	mm_talus.mesh = buttress_mesh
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

# ---------------- topo: pilares de rocha (labirinto) ----------------
func _build_summit_rocks() -> void:
	var rng := RandomNumberGenerator.new(); rng.seed = 42
	var mat := _rock_material("summit_rock", Color(0.62, 0.62, 0.66), 0.3, false)
	var path := [Vector2(40, -125), Vector2(46, -140), Vector2(50, -158), Vector2(62, -170), Vector2(48, -184), Vector2(30, -194), Vector2(10, -204)]
	var body := StaticBody3D.new(); body.name = "SummitRocks"; add_child(body)
	var placed := 0
	var tries := 0
	while placed < 70 and tries < 900:
		tries += 1
		var x := rng.randf_range(-40, 100); var z := rng.randf_range(-215, -122)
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
		var hgt := rng.randf_range(5.0, 14.0); var rad := rng.randf_range(1.6, 3.6)
		var mi := MeshInstance3D.new()
		mi.mesh = _rock_pillar(rng, hgt, rad)
		mi.material_override = mat
		mi.position = Vector3(x, y - 0.5, z); mi.rotation.y = rng.randf() * TAU
		add_child(mi)
		var cs := CollisionShape3D.new(); var cyl := CylinderShape3D.new(); cyl.radius = rad * 0.9; cyl.height = hgt
		cs.shape = cyl; cs.position = Vector3(x, y + hgt * 0.5 - 0.5, z); body.add_child(cs)
		placed += 1

func _rock_pillar(rng: RandomNumberGenerator, hgt: float, rad: float) -> ArrayMesh:
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var segs := 7; var rings := 6
	var pts := []
	for r in rings + 1:
		var row := []
		var t := float(r) / rings
		var rr := rad * (1.0 - 0.25 * t) * (1.0 + 0.25 * sin(t * 7.0 + rng.randf()))
		for s in segs:
			var a := TAU * s / segs
			var jit := 1.0 + rng.randf_range(-0.12, 0.12)
			row.append(Vector3(cos(a) * rr * jit, t * hgt, sin(a) * rr * jit))
		pts.append(row)
	for r in rings:
		for s in segs:
			var a: Vector3 = pts[r][s]; var b: Vector3 = pts[r][(s + 1) % segs]; var c: Vector3 = pts[r + 1][(s + 1) % segs]; var d: Vector3 = pts[r + 1][s]
			var shade := 0.16 + 0.05 * float(r % 2) + rng.randf() * 0.03
			var col := Color(shade, shade, shade * 1.05)
			if r == rings - 1: col = Color(0.22, 0.32, 0.18)
			for v in [a, c, b, a, d, c]:
				st.set_color(col); st.add_vertex(v)
	var top: Vector3 = Vector3(0, hgt, 0)
	for s in segs:
		for v in [pts[rings][s], top, pts[rings][(s + 1) % segs]]:
			st.set_color(Color(0.25, 0.38, 0.2)); st.add_vertex(v)
	st.generate_normals()
	return st.commit()

# ---------------- tepuis distantes (silhuetas além do mapa) ----------------
func _build_backdrop() -> void:
	var rng := RandomNumberGenerator.new(); rng.seed = 5
	# tepuis distantes com a mesma rocha de arenito (CC0) em escala grande
	var mat := _rock_material("tepui_rock", Color(0.95, 0.85, 0.8), 0.012, false)
	var ring_mat := _rock_material("savanna", Color(0.95, 0.88, 0.62), 0.04, false)
	var ring_st := SurfaceTool.new(); ring_st.begin(Mesh.PRIMITIVE_TRIANGLES)
	# chão distante (savana)
	var R0 := 190.0; var R1 := 1400.0; var segs := 48
	for i in segs:
		var a0 := TAU * i / segs; var a1 := TAU * (i + 1) / segs
		var p := [Vector3(cos(a0) * R0, 14.0, sin(a0) * R0), Vector3(cos(a1) * R0, 14.0, sin(a1) * R0), Vector3(cos(a1) * R1, 4.0, sin(a1) * R1), Vector3(cos(a0) * R1, 4.0, sin(a0) * R1)]
		for v in [p[0], p[2], p[1], p[0], p[3], p[2]]:
			ring_st.set_color(Color(0.15, 0.0, 0.0)); ring_st.set_normal(Vector3.UP); ring_st.add_vertex(v)
	var ring := MeshInstance3D.new(); ring.mesh = ring_st.commit(); ring.material_override = ring_mat
	ring.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(ring)
	for k in 9:
		var ang := TAU * k / 9.0 + rng.randf_range(-0.2, 0.2)
		var dist := rng.randf_range(420.0, 900.0)
		var c := Vector3(cos(ang) * dist, 0, sin(ang) * dist)
		var mi := MeshInstance3D.new()
		mi.mesh = _mesa_mesh(rng, rng.randf_range(90, 220), rng.randf_range(60, 140), rng.randf_range(70, 160))
		mi.material_override = mat; mi.position = c; mi.rotation.y = rng.randf() * TAU
		mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		add_child(mi)

func _mesa_mesh(rng: RandomNumberGenerator, rx: float, rz: float, h: float) -> ArrayMesh:
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var segs := 28
	var top := []; var mid := []; var base := []
	for s in segs:
		var a := TAU * s / segs
		var c := cos(a); var sn := sin(a)
		var sq := Vector2(signf(c) * pow(absf(c), 0.5), signf(sn) * pow(absf(sn), 0.5))
		var j := 1.0 + rng.randf_range(-0.06, 0.06)
		top.append(Vector3(sq.x * rx * j, h, sq.y * rz * j))
		mid.append(Vector3(sq.x * rx * j * 1.04, h * 0.25, sq.y * rz * j * 1.04))
		base.append(Vector3(sq.x * rx * 1.5, 0.0, sq.y * rz * 1.5))
	for s in segs:
		var n := (s + 1) % segs
		for tri in [[top[s], mid[n], top[n]], [top[s], mid[s], mid[n]], [mid[s], base[n], mid[n]], [mid[s], base[s], base[n]]]:
			var col := Color(0.0, 0.0, 0.0) if tri[0].y > h * 0.5 else Color(0.7, 0.0, 0.0)
			for v in tri:
				st.set_color(col); st.add_vertex(v)
		for v in [Vector3(0, h, 0), top[s], top[n]]:
			st.set_color(Color(0.3, 0.0, 0.0)); st.add_vertex(v)
	st.generate_normals()
	return st.commit()
