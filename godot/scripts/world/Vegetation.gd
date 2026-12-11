extends Node3D
## Vegetación y detalle en primer plano (MultiMeshInstance3D) con LOD espacial en 3 niveles:
## - Hierba alta de la Gran Sabana con shader de viento en vértices (grass.gdshader)
## - Helechos tropicales arqueados en zonas selváticas, húmedas y primer plano
## - Rocas húmedas con brillo especular (ORMMaterial3D + Clearcoat) en orillas y cascadas
## - Lianas colgantes suspendidas de las copas selváticas para encuadre cinematográfico
## - Palmas moriche, árboles de selva, arbustos con flores y orquídeas endémicas

const GrassShader := preload("res://shaders/grass.gdshader")
const FoliageShader := preload("res://shaders/foliage.gdshader")
const PandoraFoliageShader := preload("res://shaders/pandora_foliage.gdshader")
const FoliageWindShader := preload("res://shaders/foliage_wind.gdshader")
const FoliageSpawnerScript := preload("res://scripts/foliage_spawner.gd")

var world
var rng := RandomNumberGenerator.new()
var trunk_body: StaticBody3D
var lod_scale := 1.0
var liana_anchors: Array[Vector3] = [] # Puntos reales de copa selvática donde colgar lianas

func build(w, quality: String) -> void:
	world = w
	rng.seed = 2026
	liana_anchors.clear()
	lod_scale = {"baixo": 0.68, "medio": 0.86, "alto": 1.0}.get(quality, 0.86)
	trunk_body = StaticBody3D.new()
	trunk_body.name = "TreeTrunks"
	add_child(trunk_body)
	var density: float = {"baixo": 0.38, "medio": 0.75, "alto": 1.0}.get(quality, 0.75)

	_grass(density)
	_trees()
	_colossal_aerial_trees(density)
	_ferns(density)
	_heliamphora_and_bromeliads(density)
	_lianas(density)
	_bushes(density)
	_rocks()
	_wet_rocks(density)
	_roraima_orchid_clusters(density)

func _foliage_mat() -> ShaderMaterial:
	var m := ShaderMaterial.new()
	m.shader = FoliageShader
	return m

func _far_mat() -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.vertex_color_use_as_albedo = true
	m.roughness = 0.95
	m.specular_mode = BaseMaterial3D.SPECULAR_DISABLED
	return m

# ---------- Helper espacial LOD en 3 niveles (LOD0 cerca / LOD1 medio / LOD2 lejos) ----------
func _add_mm_lod(
	mesh_l0: Mesh,
	mesh_l1: Mesh,
	mesh_l2: Mesh,
	xforms: Array,
	d0: float,
	d1: float,
	d2: float,
	shadows: bool,
	mat_l0: Material,
	mat_far: Material,
	chunk_size := 72.0,
) -> void:
	if xforms.is_empty():
		return
	var buckets := {}
	for xf in xforms:
		var p: Vector3 = xf.origin
		var key := Vector2i(int(floor(p.x / chunk_size)), int(floor(p.z / chunk_size)))
		if not buckets.has(key):
			buckets[key] = []
		buckets[key].append(xf)

	var r0 := d0 * lod_scale
	var r1 := d1 * lod_scale
	var r2 := d2 * lod_scale
	var margin := 6.0

	for key in buckets:
		var arr: Array = buckets[key]
		_spawn_chunk_mm(mesh_l0, arr, mat_l0, 0.0, r0, margin, shadows)
		if mesh_l1 != null and r1 > r0:
			_spawn_chunk_mm(mesh_l1, arr, mat_l0, r0, r1, margin, false)
		if mesh_l2 != null and r2 > r1:
			_spawn_chunk_mm(mesh_l2, arr, mat_far, r1, r2, margin, false)

func _spawn_chunk_mm(mesh: Mesh, xforms: Array, mat: Material, begin_d: float, end_d: float, margin: float, shadows: bool) -> void:
	var mm := MultiMesh.new()
	mm.transform_format = MultiMesh.TRANSFORM_3D
	mm.mesh = mesh
	mm.instance_count = xforms.size()
	for i in xforms.size():
		mm.set_instance_transform(i, xforms[i])
	var mmi := MultiMeshInstance3D.new()
	mmi.multimesh = mm
	mmi.material_override = mat
	mmi.visibility_range_begin = begin_d
	mmi.visibility_range_begin_margin = margin if begin_d > 0.0 else 0.0
	mmi.visibility_range_end = end_d
	mmi.visibility_range_end_margin = margin
	mmi.visibility_range_fade_mode = GeometryInstance3D.VISIBILITY_RANGE_FADE_SELF
	mmi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON if shadows else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	mmi.add_to_group("canaima_foliage")
		mmi.add_to_group("canaima_foliage")
			add_child(mmi)

# ---------- 1. Hierba alta de la Gran Sabana (MultiMeshInstance3D + shader de viento) ----------
func _blade_clump() -> ArrayMesh:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var r := RandomNumberGenerator.new()
	r.seed = 9
	for b in 9:
		var a := r.randf() * TAU
		var off := Vector3(r.randf_range(-0.30, 0.30), 0.0, r.randf_range(-0.30, 0.30))
		var h := r.randf_range(0.68, 1.38)
		var w := r.randf_range(0.045, 0.085)
		var dir := Vector3(cos(a), 0.0, sin(a))
		var side := Vector3(-dir.z, 0.0, dir.x)
		var lean := dir * r.randf_range(0.14, 0.44)
		var p0 := off - side * w
		var p1 := off + side * w
		var p2 := off + lean * 0.45 + Vector3(0.0, h * 0.54, 0.0) + side * w * 0.58
		var p3 := off + lean * 0.45 + Vector3(0.0, h * 0.54, 0.0) - side * w * 0.58
		var tip := off + lean + Vector3(0.0, h, 0.0)
		for v in [[p0, 0.0], [p1, 0.0], [p2, 0.54], [p0, 0.0], [p2, 0.54], [p3, 0.54], [p3, 0.54], [p2, 0.54], [tip, 1.0]]:
			st.set_uv(Vector2(0.0, v[1]))
			st.set_normal(Vector3.UP)
			st.add_vertex(v[0])
	return st.commit()

func _grass(density: float) -> void:
	var mesh := _blade_clump()
	var mat := ShaderMaterial.new()
	mat.shader = GrassShader
	var chunk := 40.0
	var per_chunk := int(1650 * density)
	var cx := -Terrain.HALF
	while cx < Terrain.HALF:
		var cz := -Terrain.HALF
		while cz < Terrain.HALF:
			var xforms := []
			var cols := []
			for i in per_chunk:
				var x := cx + rng.randf() * chunk
				var z := cz + rng.randf() * chunk
				var y: float = world.h_at(x, z)
				if y < 0.45:
					continue
				var n: Vector3 = world.normal_at(x, z)
				if n.y < 0.85:
					continue
				if Terrain.trail(x, z) > 0.28 or Terrain.sand(x, z) > 0.32:
					continue
				var m := Terrain.moisture(x, z)
				if m > 0.78 and rng.randf() < 0.72:
					continue
				if Terrain.on_summit(x, z, y) and rng.randf() < 0.85:
					continue
				var s := rng.randf_range(0.75, 1.45)
				var b := Basis(Vector3.UP, rng.randf() * TAU).scaled(Vector3(s, s * rng.randf_range(0.85, 1.35), s))
				xforms.append(Transform3D(b, Vector3(x, y - 0.06, z)))
				var gold := Color(1.0, 0.82, 0.38).lerp(Color(0.54, 0.74, 0.26), m)
				cols.append(gold.lerp(Color(0.92, 0.68, 0.30), rng.randf() * 0.35))
			if xforms.size() > 0:
				var mm := MultiMesh.new()
				mm.transform_format = MultiMesh.TRANSFORM_3D
				mm.use_custom_data = true
				mm.mesh = mesh
				mm.instance_count = xforms.size()
				for i in xforms.size():
					mm.set_instance_transform(i, xforms[i])
					mm.set_instance_custom_data(i, cols[i])
				var mmi := MultiMeshInstance3D.new()
				mmi.name = "SavannaGrass_%d_%d" % [int(cx), int(cz)]
				mmi.multimesh = mm
				mmi.material_override = mat
				mmi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
				mmi.visibility_range_end = 82.0 * lod_scale
				mmi.visibility_range_end_margin = 12.0
				mmi.visibility_range_fade_mode = GeometryInstance3D.VISIBILITY_RANGE_FADE_SELF
				mmi.add_to_group("canaima_foliage")
		mmi.add_to_group("canaima_foliage")
			add_child(mmi)
			cz += chunk
		cx += chunk

# ---------- 2. Helechos tropicales en primer plano y selva (MultiMeshInstance3D) ----------
func _fern_mesh(lod1 := false) -> ArrayMesh:
	## Helecho amazónico con frondes arqueados segmentados (sway en puntas sin recorte alpha)
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var frond_count := 6 if lod1 else 11
	var segs := 3 if lod1 else 5
	for f in frond_count:
		var ang := TAU * float(f) / float(frond_count) + 0.18 * sin(float(f) * 2.7)
		var dir := Vector3(cos(ang), 0.0, sin(ang))
		var side := Vector3(-dir.z, 0.0, dir.x)
		var length := 1.05 + 0.35 * float(f % 3) / 2.0
		var arch_h := 0.52 + 0.24 * float((f + 1) % 3) / 2.0
		var base_col := Color(0.14, 0.36, 0.12)
		var tip_col := Color(0.36, 0.66, 0.20)
		for s in segs:
			var t0 := float(s) / float(segs)
			var t1 := float(s + 1) / float(segs)
			var p0 := dir * (t0 * length) + Vector3(0.0, sin(t0 * PI * 0.78) * arch_h, 0.0)
			var p1 := dir * (t1 * length) + Vector3(0.0, sin(t1 * PI * 0.78) * arch_h, 0.0)
			var w0 := sin(clampf(t0 * 1.15, 0.05, 1.0) * PI) * 0.24
			var w1 := sin(clampf(t1 * 1.15, 0.05, 1.0) * PI) * 0.24
			var c0 := base_col.lerp(tip_col, t0)
			var c1 := base_col.lerp(tip_col, t1)
			# Alpha fuera del rango 0.25..0.45 para mantener frondes sólidos con sway natural
			var a0 := 0.0 if t0 < 0.2 else (0.52 + 0.38 * t0)
			var a1 := 0.52 + 0.38 * t1
			var col0 := Color(c0.r, c0.g, c0.b, a0)
			var col1 := Color(c1.r, c1.g, c1.b, a1)
			var v0 := p0 - side * w0
			var v1 := p0 + side * w0
			var v2 := p1 + side * w1
			var v3 := p1 - side * w1
			for item in [[v0, col0], [v1, col0], [v2, col1], [v0, col0], [v2, col1], [v3, col1]]:
				st.set_color(item[1])
				st.add_vertex(item[0])
	st.generate_normals()
	return st.commit()

func _ferns(density: float) -> void:
	var fern_l0 := _fern_mesh(false)
	var fern_l1 := _fern_mesh(true)
	var xforms := []
	var target_count := int(1250 * density)
	var tries := 0
	while xforms.size() < target_count and tries < target_count * 7:
		tries += 1
		var x := rng.randf_range(-190.0, 190.0)
		var z := rng.randf_range(-175.0, 185.0)
		var y: float = world.h_at(x, z)
		if y < 0.25 or Terrain.on_summit(x, z, y):
			continue
		var n: Vector3 = world.normal_at(x, z)
		if n.y < 0.68:
			continue
		var m := Terrain.moisture(x, z)
		var tr := Terrain.trail(x, z)
		var near_edge := tr > 0.04 and tr < 0.42 # Encuadre natural en primer plano junto a los senderos
		if m < 0.42 and not near_edge:
			continue
		if tr > 0.45:
			continue
		var s := rng.randf_range(0.75, 1.65)
		var tilt := Basis.from_euler(Vector3(rng.randf_range(-0.14, 0.14), rng.randf() * TAU, rng.randf_range(-0.14, 0.14)))
		xforms.append(Transform3D(tilt.scaled(Vector3(s, s, s)), Vector3(x, y - 0.05, z)))

	_add_mm_lod(fern_l0, fern_l1, null, xforms, 46.0, 110.0, 110.0, false, _foliage_mat(), _far_mat(), 55.0)

# ---------- 3. Lianas colgantes para profundidad y encuadre cinematográfico ----------
func _liana_mesh() -> ArrayMesh:
	## Tallo colgante curvo con hojas colgantes alternas (anclado en y=0, cuelga hacia -y)
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var segs := 10
	var length := 5.6
	var vine_col := Color(0.24, 0.34, 0.16)
	var leaf_col := Color(0.22, 0.50, 0.18)
	for i in segs:
		var t0 := float(i) / float(segs)
		var t1 := float(i + 1) / float(segs)
		var x0 := sin(t0 * PI * 1.4) * 0.24
		var x1 := sin(t1 * PI * 1.4) * 0.24
		var z0 := cos(t0 * PI * 1.1) * 0.14
		var z1 := cos(t1 * PI * 1.1) * 0.14
		var p0 := Vector3(x0, -t0 * length, z0)
		var p1 := Vector3(x1, -t1 * length, z1)
		var w := lerpf(0.055, 0.025, t0)
		var a0 := 0.0 if t0 < 0.15 else (0.55 + 0.42 * t0)
		var a1 := 0.55 + 0.42 * t1
		var c0 := Color(vine_col.r, vine_col.g, vine_col.b, a0)
		var c1 := Color(vine_col.r, vine_col.g, vine_col.b, a1)
		# Cinta cruzada para visibilidad desde cualquier ángulo de cámara
		for axis in [Vector3(w, 0, 0), Vector3(0, 0, w)]:
			for item in [
				[p0 - axis, c0], [p0 + axis, c0], [p1 + axis, c1],
				[p0 - axis, c0], [p1 + axis, c1], [p1 - axis, c1],
			]:
				st.set_color(item[1])
				st.add_vertex(item[0])
		# Hojas alternas colgando a lo largo de la liana
		if i >= 1 and i < segs:
			var side_dir := Vector3(1.0 if i % 2 == 0 else -1.0, -0.35, 0.4 if i % 3 == 0 else -0.4).normalized()
			var leaf_tip := p1 + side_dir * 0.42
			var perp := side_dir.cross(Vector3.UP).normalized() * 0.15
			var lc := Color(leaf_col.r, leaf_col.g, leaf_col.b, a1)
			for v in [p1, p1 + side_dir * 0.20 + perp, leaf_tip, p1, leaf_tip, p1 + side_dir * 0.20 - perp]:
				st.set_color(lc)
				st.add_vertex(v)
	st.generate_normals()
	return st.commit()

func _lianas(density: float) -> void:
	if liana_anchors.is_empty():
		return
	var mesh := _liana_mesh()
	var xforms := []
	var max_lianas := int(260 * density)
	for anchor in liana_anchors:
		if xforms.size() >= max_lianas:
			break
		var count := rng.randi_range(1, 3)
		for k in count:
			var off := Vector3(rng.randf_range(-2.2, 2.2), rng.randf_range(-0.6, 0.8), rng.randf_range(-2.2, 2.2))
			var s_y := rng.randf_range(0.65, 1.35)
			var s_xz := rng.randf_range(0.85, 1.25)
			var b := Basis(Vector3.UP, rng.randf() * TAU).scaled(Vector3(s_xz, s_y, s_xz))
			xforms.append(Transform3D(b, anchor + off))

	_add_mm_lod(mesh, null, null, xforms, 68.0, 68.0, 68.0, false, _foliage_mat(), _far_mat(), 60.0)

# ---------- 4. Rocas húmedas con brillo especular (ORMMaterial3D + Clearcoat) ----------
func _wet_rocks(density: float) -> void:
	var wet_mat: ORMMaterial3D = world._orm_rock_material(
		"jasper",
		Color(0.86, 0.52, 0.38),
		0.45,
		false,
		0.11, # Rugosidad muy baja: fuerte brillo especular mojado
		0.24,
		0.55,
		0.92, # Clearcoat de película de agua
		false,
		909
	)
	var rock_l0 := _rock_mesh(2, 0.30)
	var rock_l1 := _rock_mesh(1, 0.20)
	var xforms := []
	var target_count := int(340 * density)
	var tries := 0
	while xforms.size() < target_count and tries < target_count * 10:
		tries += 1
		var x := rng.randf_range(-175.0, 175.0)
		var z := rng.randf_range(-135.0, 180.0)
		var dr := Terrain.dist_to_river(x, z)
		var dp := Vector2(x, z).distance_to(Terrain.POZA["c"])
		var dl := absf(Vector2(x, z).distance_to(Terrain.LAGUNA["c"]) - float(Terrain.LAGUNA["r"]))
		if dr > 18.0 and dp > 24.0 and dl > 12.0:
			continue
		var y: float = world.h_at(x, z)
		if y < -0.6 or y > 3.2 or Terrain.trail(x, z) > 0.35:
			continue
		var s := rng.randf_range(0.35, 1.65)
		var b := Basis.from_euler(Vector3(rng.randf_range(-0.2, 0.2), rng.randf() * TAU, rng.randf_range(-0.2, 0.2))).scaled(Vector3(s * rng.randf_range(1.1, 1.7), s * 0.55, s))
		xforms.append(Transform3D(b, Vector3(x, y - s * 0.14, z)))

	_add_mm_lod(rock_l0, rock_l1, null, xforms, 58.0, 130.0, 130.0, true, wet_mat, _far_mat(), 64.0)

# ---------- 5. Palmas Moriche y Árboles de Selva (LOD0 / LOD1 / LOD2) ----------
func _moriche_mesh() -> ArrayMesh:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var H := 11.0
	var segs := 7; var rings := 10
	for r in rings:
		var t0 := float(r) / rings; var t1 := float(r + 1) / rings
		var c0 := Vector3(sin(t0 * 1.4) * 0.5, t0 * H, 0)
		var c1 := Vector3(sin(t1 * 1.4) * 0.5, t1 * H, 0)
		var r0 := lerpf(0.32, 0.22, t0); var r1 := lerpf(0.32, 0.22, t1)
		for s in segs:
			var a0 := TAU * s / segs; var a1 := TAU * (s + 1) / segs
			var col := Color(0.42, 0.36, 0.30) if r % 2 == 0 else Color(0.36, 0.31, 0.27)
			var p := [
				c0 + Vector3(cos(a0), 0, sin(a0)) * r0,
				c0 + Vector3(cos(a1), 0, sin(a1)) * r0,
				c1 + Vector3(cos(a1), 0, sin(a1)) * r1,
				c1 + Vector3(cos(a0), 0, sin(a0)) * r1,
			]
			for v in [p[0], p[2], p[1], p[0], p[3], p[2]]:
				st.set_color(Color(col.r, col.g, col.b, 0.0)); st.add_vertex(v)
	var top := Vector3(sin(1.4) * 0.5, H, 0)
	for f in 16:
		var a := TAU * f / 16.0 + 0.2 * sin(f * 3.0)
		var tilt := 0.35 + 0.5 * float(f % 3) / 2.0
		var d := Vector3(cos(a), 0, sin(a))
		var stem_end := top + d * 1.8 + Vector3(0, 0.9 - tilt, 0)
		var sideways := Vector3(-d.z, 0, d.x)
		for v in [top - sideways * 0.06, stem_end + sideways * 0.04, stem_end - sideways * 0.04]:
			st.set_color(Color(0.42, 0.5, 0.22, 0.2)); st.add_vertex(v)
		for k in 9:
			var fa := (float(k) / 8.0 - 0.5) * 2.2
			var ldir := (d * cos(fa) + sideways * sin(fa)).normalized()
			var droop := Vector3(0, -tilt * 1.2 - 0.3 * absf(fa), 0)
			var tip := stem_end + ldir * 2.4 + droop
			var midp := stem_end + ldir * 1.3 + droop * 0.35 + Vector3(0, 0.15, 0)
			var w := ldir.cross(Vector3.UP).normalized() * 0.16
			var g := Color(0.24, 0.52, 0.18).lerp(Color(0.55, 0.65, 0.22), float(k % 3) * 0.3)
			for v in [[stem_end, 0.5], [midp + w, 0.8], [midp - w, 0.8], [midp - w, 0.8], [midp + w, 0.8], [tip, 1.0]]:
				st.set_color(Color(g.r, g.g, g.b, v[1])); st.add_vertex(v[0])
	for k in 3:
		var a := TAU * k / 3.0
		var c := top + Vector3(cos(a) * 0.5, -0.6, sin(a) * 0.5)
		_blob(st, c, 0.35, Color(0.48, 0.22, 0.12, 0.2), 1)
	st.generate_normals()
	return st.commit()

func _moriche_lod1_mesh() -> ArrayMesh:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var H := 11.0
	var bark := Color(0.39, 0.33, 0.28, 0.0)
	for s in 5:
		var a0 := TAU * s / 5.0; var a1 := TAU * (s + 1) / 5.0
		var p := [
			Vector3(cos(a0) * 0.32, 0, sin(a0) * 0.32),
			Vector3(cos(a1) * 0.32, 0, sin(a1) * 0.32),
			Vector3(cos(a1) * 0.22 + 0.45, H, sin(a1) * 0.22),
			Vector3(cos(a0) * 0.22 + 0.45, H, sin(a0) * 0.22),
		]
		for v in [p[0], p[2], p[1], p[0], p[3], p[2]]:
			st.set_color(bark); st.add_vertex(v)
	var top := Vector3(0.45, H, 0)
	for f in 6:
		var a := TAU * f / 6.0
		var d := Vector3(cos(a), 0, sin(a)); var side := Vector3(-d.z, 0, d.x) * 0.85
		var tip := top + d * 3.8 + Vector3(0, -0.9, 0)
		var g := Color(0.32, 0.55, 0.20, 0.6)
		for v in [top - side * 0.3, top + d * 1.8 + Vector3(0, 0.5, 0) + side, tip, top + side * 0.3, tip, top + d * 1.8 + Vector3(0, 0.5, 0) - side]:
			st.set_color(g); st.add_vertex(v)
	st.generate_normals()
	return st.commit()

func _tree_lod2_mesh(height: float, crown_r: float, crown_col: Color) -> ArrayMesh:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var bark := Color(0.38, 0.30, 0.24, 0.0)
	for s in 4:
		var a0 := TAU * s / 4.0; var a1 := TAU * (s + 1) / 4.0
		var p := [
			Vector3(cos(a0) * 0.45, 0, sin(a0) * 0.45),
			Vector3(cos(a1) * 0.45, 0, sin(a1) * 0.45),
			Vector3(cos(a1) * 0.28, height * 0.8, sin(a1) * 0.28),
			Vector3(cos(a0) * 0.28, height * 0.8, sin(a0) * 0.28),
		]
		for v in [p[0], p[2], p[1], p[0], p[3], p[2]]:
			st.set_color(bark); st.add_vertex(v)
	_blob(st, Vector3(0, height * 0.88, 0), crown_r, Color(crown_col.r, crown_col.g, crown_col.b, 0.0), 0, 0.08)
	st.generate_normals()
	return st.commit()

func _blob(st: SurfaceTool, c: Vector3, r: float, col: Color, sub: int, jitter := 0.18) -> void:
	var sm := SphereMesh.new()
	sm.radius = r; sm.height = r * 2.0
	sm.radial_segments = 6 + sub * 4
	sm.rings = 4 + sub * 2
	var arr := sm.get_mesh_arrays()
	var verts: PackedVector3Array = arr[Mesh.ARRAY_VERTEX]
	var idx: PackedInt32Array = arr[Mesh.ARRAY_INDEX]
	for i in idx.size():
		var v: Vector3 = verts[idx[i]]
		var n := v.normalized()
		var j := 1.0 + jitter * sin(v.x * 9.0 + c.x) * cos(v.z * 7.0 + c.z)
		var shade := 0.85 + 0.25 * clampf(n.y, -1.0, 1.0)
		st.set_color(Color(col.r * shade, col.g * shade, col.b * shade, col.a))
		st.add_vertex(c + v * j)

func _tree_mesh(variant: int, lod1 := false) -> ArrayMesh:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var r := RandomNumberGenerator.new()
	r.seed = 100 + variant
	var H := r.randf_range(7.0, 10.0)
	var segs := 5 if lod1 else 7
	var rings := 2 if lod1 else 6
	var bark := Color(0.38, 0.30, 0.24, 0.0)
	for k in rings:
		var t0 := float(k) / rings; var t1 := float(k + 1) / rings
		var r0 := lerpf(0.55, 0.28, pow(t0, 0.5)); var r1 := lerpf(0.55, 0.28, pow(t1, 0.5))
		for s in segs:
			var a0 := TAU * s / segs; var a1 := TAU * (s + 1) / segs
			var p := [
				Vector3(cos(a0) * r0, t0 * H * 0.75, sin(a0) * r0),
				Vector3(cos(a1) * r0, t0 * H * 0.75, sin(a1) * r0),
				Vector3(cos(a1) * r1, t1 * H * 0.75, sin(a1) * r1),
				Vector3(cos(a0) * r1, t1 * H * 0.75, sin(a0) * r1),
			]
			for v in [p[0], p[2], p[1], p[0], p[3], p[2]]:
				st.set_color(bark); st.add_vertex(v)
	var greens := [Color(0.16, 0.42, 0.16), Color(0.22, 0.50, 0.18), Color(0.30, 0.56, 0.20), Color(0.12, 0.36, 0.20)]
	var n_blobs := 3 if lod1 else (6 + variant % 3)
	for b in n_blobs:
		var a := r.randf() * TAU; var rad := r.randf_range(0.6, 2.4)
		var c := Vector3(cos(a) * rad, H * r.randf_range(0.72, 1.0), sin(a) * rad)
		var g: Color = greens[r.randi() % greens.size()]
		_blob(st, c, r.randf_range(1.8, 2.7), Color(g.r, g.g, g.b, 0.35), 0 if lod1 else 1)
		if not lod1:
			var base := Vector3(0, H * 0.6, 0)
			var dirv := (c - base)
			var side := dirv.cross(Vector3.UP).normalized() * 0.12
			for v in [base - side, c + side * 0.5, base + side]:
				st.set_color(bark); st.add_vertex(v)
	st.generate_normals()
	return st.commit()

func _trees() -> void:
	var palm_l0 := _moriche_mesh()
	var palm_l1 := _moriche_lod1_mesh()
	var palm_l2 := _tree_lod2_mesh(11.0, 2.7, Color(0.32, 0.54, 0.20))
	var trees_l0 := [_tree_mesh(0, false), _tree_mesh(1, false), _tree_mesh(2, false)]
	var trees_l1 := [_tree_mesh(0, true), _tree_mesh(1, true), _tree_mesh(2, true)]
	var tree_l2 := _tree_lod2_mesh(8.5, 3.3, Color(0.22, 0.48, 0.18))
	var palm_x := []
	var tree_x := [[], [], []]
	var tries := 0
	while tries < 9000:
		tries += 1
		var x := rng.randf_range(-190, 190); var z := rng.randf_range(-190, 190)
		var y: float = world.h_at(x, z)
		if y < 0.4: continue
		if Terrain.on_summit(x, z, y): continue
		if Terrain.trail(x, z) > 0.1 or Terrain.sand(x, z) > 0.5: continue
		var n: Vector3 = world.normal_at(x, z)
		if n.y < 0.8: continue
		if _near_poi(x, z, 7.0): continue
		var m := Terrain.moisture(x, z)
		var dr := Terrain.dist_to_river(x, z)
		var lag := Vector2(x, z).distance_to(Terrain.LAGUNA["c"])
		var s := rng.randf_range(0.8, 1.25)
		var xf := Transform3D(Basis(Vector3.UP, rng.randf() * TAU).scaled(Vector3(s, s, s)), Vector3(x, y - 0.2, z))
		if (dr < 22.0 or lag < 64.0) and rng.randf() < 0.55 and palm_x.size() < 170:
			palm_x.append(xf); _trunk(x, y, z, 0.35)
		elif m > 0.55 and rng.randf() < 0.6:
			var v := rng.randi() % 3
			if tree_x[v].size() < 115:
				tree_x[v].append(xf); _trunk(x, y, z, 0.5)
				# Registrar copa selvática como punto de anclaje real para lianas colgantes
				liana_anchors.append(Vector3(x, y + 6.4 * s, z))
		elif m < 0.4 and rng.randf() < 0.025:
			var v2 := rng.randi() % 3
			tree_x[v2].append(xf); _trunk(x, y, z, 0.5)

	var mat_l0 := _foliage_mat()
	var mat_far := _far_mat()
	_add_mm_lod(palm_l0, palm_l1, palm_l2, palm_x, 75.0, 165.0, 290.0, true, mat_l0, mat_far)
	for v in 3:
		_add_mm_lod(trees_l0[v], trees_l1[v], tree_l2, tree_x[v], 72.0, 160.0, 290.0, true, mat_l0, mat_far)

func _near_poi(x: float, z: float, r: float) -> bool:
	for k in Terrain.POI:
		if Vector2(x, z).distance_to(Terrain.POI[k]) < r:
			return true
	return false

func _trunk(x: float, y: float, z: float, r: float) -> void:
	var cs := CollisionShape3D.new()
	var cap := CylinderShape3D.new()
	cap.radius = r; cap.height = 5.0
	cs.shape = cap
	cs.position = Vector3(x, y + 2.5, z)
	trunk_body.add_child(cs)

# ---------- 6. Arbustos y flores (LOD0 / LOD1) ----------
func _bush_mesh(flower: bool, lod1 := false) -> ArrayMesh:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var r := RandomNumberGenerator.new()
	r.seed = 77 if flower else 55
	if lod1:
		var col := Color(0.32, 0.52, 0.24, 0.0) if not flower else Color(0.55, 0.48, 0.34, 0.0)
		_blob(st, Vector3(0, 0.48, 0), 0.78, col, 0, 0.14)
		st.generate_normals()
		return st.commit()
	for k in 4:
		var c := Vector3(r.randf_range(-0.5, 0.5), r.randf_range(0.3, 0.7), r.randf_range(-0.5, 0.5))
		_blob(st, c, r.randf_range(0.45, 0.7), Color(0.2, 0.46, 0.18, 0.4), 0, 0.3)
	if flower:
		var cols := [Color(0.95, 0.35, 0.7), Color(1.0, 0.85, 0.2), Color(0.95, 0.5, 0.2)]
		for k in 9:
			var c := Vector3(r.randf_range(-0.7, 0.7), r.randf_range(0.7, 1.05), r.randf_range(-0.7, 0.7))
			var col: Color = cols[k % 3]
			_blob(st, c, 0.12, Color(col.r * 1.4, col.g * 1.4, col.b * 1.4, 0.6), 0, 0.0)
	for k in 8:
		var a := TAU * k / 8.0
		var d := Vector3(cos(a), 0, sin(a))
		var tip := d * 1.2 + Vector3(0, 0.5, 0)
		var w := d.cross(Vector3.UP) * 0.15
		for v in [[Vector3(0, 0.1, 0), 0.2], [d * 0.6 + Vector3(0, 0.6, 0) + w, 0.6], [tip, 1.0], [Vector3(0, 0.1, 0), 0.2], [tip, 1.0], [d * 0.6 + Vector3(0, 0.6, 0) - w, 0.6]]:
			st.set_color(Color(0.28, 0.55, 0.2, v[1])); st.add_vertex(v[0])
	st.generate_normals()
	return st.commit()

func _bushes(density: float) -> void:
	var bush_l0 := _bush_mesh(false, false); var bush_l1 := _bush_mesh(false, true)
	var flower_l0 := _bush_mesh(true, false); var flower_l1 := _bush_mesh(true, true)
	var bx := []; var fx := []
	for i in int(1500 * density):
		var x := rng.randf_range(-190, 190); var z := rng.randf_range(-190, 190)
		var y: float = world.h_at(x, z)
		if y < 0.3 or Terrain.trail(x, z) > 0.2: continue
		var n: Vector3 = world.normal_at(x, z)
		if n.y < 0.75: continue
		var m := Terrain.moisture(x, z)
		var summit := Terrain.on_summit(x, z, y)
		if m < 0.45 and not summit and rng.randf() < 0.8: continue
		var s := rng.randf_range(0.7, 1.5)
		var xf := Transform3D(Basis(Vector3.UP, rng.randf() * TAU).scaled(Vector3(s, s, s)), Vector3(x, y - 0.1, z))
		if rng.randf() < 0.25: fx.append(xf)
		else: bx.append(xf)
	var mat_l0 := _foliage_mat()
	var mat_far := _far_mat()
	_add_mm_lod(bush_l0, bush_l1, null, bx, 48.0, 125.0, 125.0, false, mat_l0, mat_far, 60.0)
	_add_mm_lod(flower_l0, flower_l1, null, fx, 42.0, 100.0, 100.0, false, mat_l0, mat_far, 60.0)

# ---------- 7. Rocas musgosas de sabana y ladera (ORMMaterial3D + 3-tier LOD) ----------
func _rock_mesh(sub: int, jitter: float) -> ArrayMesh:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	_blob(st, Vector3.ZERO, 1.0, Color(0.62, 0.48, 0.40, 0.0), sub, jitter)
	st.generate_normals()
	return st.commit()

func _rocks() -> void:
	var mat_l0: ORMMaterial3D = world._orm_rock_material(
		"tepui_rock",
		Color(0.84, 0.72, 0.62),
		0.45,
		false,
		0.68,
		0.94,
		0.55,
		0.05,
		false,
		411
	)
	var mat_far := _far_mat()
	var rock_l0 := _rock_mesh(2, 0.35)
	var rock_l1 := _rock_mesh(1, 0.25)
	var rock_l2 := _rock_mesh(0, 0.12)
	var xf := []
	for i in 260:
		var x := rng.randf_range(-190, 190); var z := rng.randf_range(-190, 190)
		var y: float = world.h_at(x, z)
		if y < 1.0 or Terrain.trail(x, z) > 0.2 or _near_poi(x, z, 5.0): continue
		var s := rng.randf_range(0.4, 2.2)
		var b := Basis(Vector3.UP, rng.randf() * TAU).scaled(Vector3(s * rng.randf_range(1.0, 1.8), s * 0.6, s))
		xf.append(Transform3D(b, Vector3(x, y - s * 0.2, z)))
	_add_mm_lod(rock_l0, rock_l1, rock_l2, xf, 60.0, 140.0, 235.0, true, mat_l0, mat_far, 72.0)

func _roraima_orchid_clusters(density: float) -> void:
	var spawner := MultiMeshInstance3D.new()
	spawner.name = "RoraimaOrchidClusters"
	spawner.set_script(FoliageSpawnerScript)
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for cross in 2:
		var ang := float(cross) * PI * 0.5 + 0.35
		var dx := cos(ang) * 0.28; var dz := sin(ang) * 0.28
		var p0 := Vector3(-dx, 0.0, -dz); var p1 := Vector3(dx, 0.0, dz)
		var p2 := Vector3(dx, 0.62, dz); var p3 := Vector3(-dx, 0.62, -dz)
		var n := Vector3(-sin(ang), 0.25, cos(ang)).normalized()
		for v in [[p0, Vector2(0, 1)], [p1, Vector2(1, 1)], [p2, Vector2(1, 0)], [p0, Vector2(0, 1)], [p2, Vector2(1, 0)], [p3, Vector2(0, 0)]]:
			st.set_uv(v[1]); st.set_normal(n); st.add_vertex(v[0])
	var mesh := st.commit()
	var mat := StandardMaterial3D.new()
	mat.albedo_color = Color(0.95, 0.78, 0.98)
	mat.vertex_color_use_as_albedo = true
	mat.cull_mode = BaseMaterial3D.CULL_DISABLED
	mat.roughness = 0.65
	mat.backlight_enabled = true
	mat.backlight = Color(0.25, 0.30, 0.15)
	spawner.material_override = mat
	spawner.visibility_range_end = 55.0 * lod_scale
	spawner.visibility_range_end_margin = 8.0
	spawner.visibility_range_fade_mode = GeometryInstance3D.VISIBILITY_RANGE_FADE_SELF
	spawner.set("plant_mesh", mesh)
	spawner.set("instance_count", int(1200 * density))
	spawner.set("area_size", Vector2(90.0, 90.0))
	add_child(spawner)

# ---------- 8. Árvores Colossais, Heliamphora, Drosera roraimae, Orquídeas Selvagens e Bromélias (Canaima 4K) ----------
func _canaima_foliage_mat(base_c: Color, tip_c: Color, wind: float, sway_h: float, clearcoat := 0.24) -> ShaderMaterial:
	var m := ShaderMaterial.new()
	m.shader = PandoraFoliageShader
	m.set_shader_parameter("base_color", base_c)
	m.set_shader_parameter("tip_color", tip_c)
	m.set_shader_parameter("wind_strength", wind)
	m.set_shader_parameter("sway_height_ref", sway_h)
	m.set_shader_parameter("clearcoat_val", clearcoat)
	return m

func _colossal_tree_mesh(lod1 := false) -> ArrayMesh:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var H := 17.0
	var segs := 5 if lod1 else 8
	var rings := 2 if lod1 else 6
	var bark := Color(0.30, 0.24, 0.18, 0.0)
	for k in rings:
		var t0 := float(k) / rings; var t1 := float(k + 1) / rings
		var r0 := lerpf(1.55, 0.65, pow(t0, 0.55)); var r1 := lerpf(1.55, 0.65, pow(t1, 0.55))
		for s in segs:
			var a0 := TAU * s / segs; var a1 := TAU * (s + 1) / segs
			var p := [
				Vector3(cos(a0) * r0, t0 * H * 0.82, sin(a0) * r0),
				Vector3(cos(a1) * r0, t0 * H * 0.82, sin(a1) * r0),
				Vector3(cos(a1) * r1, t1 * H * 0.82, sin(a1) * r1),
				Vector3(cos(a0) * r1, t1 * H * 0.82, sin(a0) * r1),
			]
			for v in [p[0], p[2], p[1], p[0], p[3], p[2]]:
				st.set_color(bark); st.add_vertex(v)
	if not lod1:
		for i in 5:
			var a := TAU * float(i) / 5.0
			var d := Vector3(cos(a), 0.0, sin(a))
			var side := Vector3(-d.z, 0.0, d.x) * 0.16
			var p_top := d * 1.0 + Vector3(0.0, H * 0.50, 0.0)
			var p_mid := d * 2.8 + Vector3(0.0, H * 0.24, 0.0)
			var p_bot := d * 3.8
			for seg in [[p_top, p_mid], [p_mid, p_bot]]:
				var a_pt: Vector3 = seg[0]; var b_pt: Vector3 = seg[1]
				for v in [a_pt - side, a_pt + side, b_pt + side, a_pt - side, b_pt + side, b_pt - side]:
					st.set_color(bark); st.add_vertex(v)
	var canopy_pts := [Vector3(0.0, H * 0.90, 0.0), Vector3(3.4, H * 0.82, 1.6), Vector3(-3.2, H * 0.84, -1.8)]
	for idx in (1 if lod1 else canopy_pts.size()):
		_blob(st, canopy_pts[idx], 4.6 if idx == 0 else 3.4, Color(0.18, 0.44, 0.17, 0.35), 0 if lod1 else 1, 0.20)
	st.generate_normals()
	return st.commit()

func _colossal_aerial_trees(density: float) -> void:
	var l0 := _colossal_tree_mesh(false)
	var l1 := _colossal_tree_mesh(true)
	var l2 := _tree_lod2_mesh(17.0, 5.2, Color(0.18, 0.44, 0.17))
	var xf := []
	var target_n := int(38 * density)
	var tries := 0
	while xf.size() < target_n and tries < 1800:
		tries += 1
		var x := rng.randf_range(-175.0, 175.0); var z := rng.randf_range(-165.0, 175.0)
		var y: float = world.h_at(x, z)
		if y < 0.8 or Terrain.on_summit(x, z, y): continue
		if Terrain.trail(x, z) > 0.12 or Terrain.sand(x, z) > 0.35 or _near_poi(x, z, 11.0): continue
		if Terrain.moisture(x, z) < 0.56 or world.normal_at(x, z).y < 0.82: continue
		var s := rng.randf_range(0.88, 1.38)
		xf.append(Transform3D(Basis(Vector3.UP, rng.randf() * TAU).scaled(Vector3.ONE * s), Vector3(x, y - 0.35, z)))
		_trunk(x, y, z, 1.25 * s)
		liana_anchors.append(Vector3(x, y + 11.2 * s, z))
	_add_mm_lod(l0, l1, l2, xf, 95.0, 200.0, 340.0, true, _foliage_mat(), _far_mat(), 85.0)

func _heliamphora_mesh() -> ArrayMesh:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for p in 5:
		var ang := TAU * float(p) / 5.0
		var dir := Vector3(cos(ang), 0.0, sin(ang))
		var side := Vector3(-dir.z, 0.0, dir.x)
		var h := 0.72 + float(p % 2) * 0.24
		var base := dir * 0.08
		var mid := dir * 0.22 + Vector3(0.0, h * 0.58, 0.0)
		var rim := dir * 0.32 + Vector3(0.0, h, 0.0)
		for v in [base - side * 0.05, base + side * 0.05, mid + side * 0.13, base - side * 0.05, mid + side * 0.13, mid - side * 0.13, mid - side * 0.13, mid + side * 0.13, rim]:
			st.set_color(Color(1.0, 1.0, 1.0, 1.0)); st.add_vertex(v)
	st.generate_normals()
	return st.commit()

func _drosera_mesh() -> ArrayMesh:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for i in 10:
		var ang := TAU * float(i) / 10.0
		var dir := Vector3(cos(ang), 0.0, sin(ang))
		var side := Vector3(-dir.z, 0.0, dir.x) * 0.045
		var len_r := 0.30 if i % 2 == 0 else 0.20
		var mid := dir * (len_r * 0.55) + Vector3(0.0, 0.09, 0.0)
		var tip := dir * len_r + Vector3(0.0, 0.12 if i % 2 == 1 else 0.06, 0.0)
		for v in [Vector3.ZERO - side * 0.4, Vector3.ZERO + side * 0.4, mid + side, Vector3.ZERO - side * 0.4, mid + side, mid - side, mid - side, mid + side, tip]:
			st.set_color(Color(1.0, 1.0, 1.0, 1.0)); st.add_vertex(v)
	st.generate_normals()
	return st.commit()

func _wild_orchid_mesh() -> ArrayMesh:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var leaf_col := Color(0.20, 0.44, 0.17, 1.0)
	var petal_col := Color(0.84, 0.48, 0.70, 1.0)
	var lip_col := Color(0.58, 0.16, 0.38, 1.0)
	for l in 4:
		var ang := TAU * float(l) / 4.0 + 0.3
		var d := Vector3(cos(ang), 0.0, sin(ang))
		var s := Vector3(-d.z, 0.0, d.x) * 0.08
		var mid := d * 0.26 + Vector3(0.0, 0.24, 0.0)
		var tip := d * 0.48 + Vector3(0.0, 0.14, 0.0)
		for v in [Vector3.ZERO - s * 0.4, Vector3.ZERO + s * 0.4, mid + s, Vector3.ZERO - s * 0.4, mid + s, mid - s, mid - s, mid + s, tip]:
			st.set_color(leaf_col); st.add_vertex(v)
	# Haste floral e pétalas de Cattleya / Sobralia
	var top := Vector3(0.08, 0.72, 0.04)
	for p in 5:
		var pa := TAU * float(p) / 5.0
		var pd := Vector3(cos(pa), 0.25, sin(pa)).normalized()
		var ps := Vector3(-pd.z, 0.0, pd.x) * 0.055
		var pt := top + pd * 0.16
		var col := lip_col if p == 0 else petal_col
		for v in [top - ps, top + ps, pt]:
			st.set_color(col); st.add_vertex(v)
	st.generate_normals()
	return st.commit()

func _bromeliad_mesh() -> ArrayMesh:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for b in 9:
		var ang := TAU * float(b) / 9.0
		var dir := Vector3(cos(ang), 0.0, sin(ang))
		var side := Vector3(-dir.z, 0.0, dir.x) * 0.14
		var mid := dir * 0.45 + Vector3(0.0, 0.36, 0.0)
		var tip := dir * 0.88 + Vector3(0.0, 0.12, 0.0)
		for v in [Vector3.ZERO - side * 0.5, Vector3.ZERO + side * 0.5, mid + side, Vector3.ZERO - side * 0.5, mid + side, mid - side, mid - side, mid + side, tip]:
			st.set_color(Color(1.0, 1.0, 1.0, 1.0)); st.add_vertex(v)
	st.generate_normals()
	return st.commit()

func _heliamphora_and_bromeliads(density: float) -> void:
	var heli_xf := []
	var drosera_xf := []
	var orchid_xf := []
	var brom_xf := []
	var target_h := int(240 * density)
	var target_d := int(200 * density)
	var target_o := int(180 * density)
	var target_b := int(320 * density)
	for _i in range(4800):
		if heli_xf.size() >= target_h and drosera_xf.size() >= target_d and orchid_xf.size() >= target_o and brom_xf.size() >= target_b:
			break
		var x := rng.randf_range(-185.0, 185.0); var z := rng.randf_range(-175.0, 185.0)
		var y: float = world.h_at(x, z)
		if y < 0.35 or Terrain.trail(x, z) > 0.35: continue
		if world.normal_at(x, z).y < 0.66: continue
		var on_sum := Terrain.on_summit(x, z, y)
		var moist := Terrain.moisture(x, z)
		var s := rng.randf_range(0.75, 1.45)
		var xf := Transform3D(Basis(Vector3.UP, rng.randf() * TAU).scaled(Vector3.ONE * s), Vector3(x, y - 0.04, z))
		if (on_sum or moist > 0.64) and heli_xf.size() < target_h:
			heli_xf.append(xf)
		elif (on_sum or moist > 0.60) and drosera_xf.size() < target_d:
			drosera_xf.append(xf)
		elif moist > 0.54 and orchid_xf.size() < target_o:
			orchid_xf.append(xf)
		elif moist > 0.46 and brom_xf.size() < target_b:
			brom_xf.append(xf)

	var heli_mat := _canaima_foliage_mat(Color(0.22, 0.42, 0.16), Color(0.68, 0.22, 0.26), 0.24, 0.95, 0.32)
	var drosera_mat := _canaima_foliage_mat(Color(0.36, 0.12, 0.10), Color(0.76, 0.16, 0.18), 0.14, 0.35, 0.92)
	var orchid_mat := _canaima_foliage_mat(Color(0.92, 0.94, 0.92), Color(1.0, 0.98, 1.0), 0.22, 0.85, 0.18)
	var brom_mat := _canaima_foliage_mat(Color(0.15, 0.44, 0.15), Color(0.74, 0.30, 0.16), 0.26, 0.85, 0.24)
	_add_mm_lod(_heliamphora_mesh(), null, null, heli_xf, 56.0, 56.0, 56.0, false, heli_mat, _far_mat(), 55.0)
	_add_mm_lod(_drosera_mesh(), null, null, drosera_xf, 42.0, 42.0, 42.0, false, drosera_mat, _far_mat(), 45.0)
	_add_mm_lod(_wild_orchid_mesh(), null, null, orchid_xf, 52.0, 52.0, 52.0, false, orchid_mat, _far_mat(), 50.0)
	_add_mm_lod(_bromeliad_mesh(), null, null, brom_xf, 62.0, 62.0, 62.0, false, brom_mat, _far_mat(), 55.0)
