extends Node3D
## Vegetação instanciada (MultiMesh): capim dourado da savana, moriches,
## árvores da selva, arbustos/samambaias, flores e pedras. Poucas draw calls,
## distância de desenho por bloco.

const GrassShader := preload("res://shaders/grass.gdshader")
const FoliageShader := preload("res://shaders/foliage.gdshader")
const FoliageWindShader := preload("res://shaders/foliage_wind.gdshader")
const FoliageSpawnerScript := preload("res://scripts/foliage_spawner.gd")

var world
var rng := RandomNumberGenerator.new()
var trunk_body: StaticBody3D

func build(w, quality: String) -> void:
	world = w
	rng.seed = 2026
	trunk_body = StaticBody3D.new(); trunk_body.name = "TreeTrunks"; add_child(trunk_body)
	var density: float = {"baixo": 0.35, "medio": 0.7, "alto": 1.0}.get(quality, 0.7)
	_grass(density)
	_trees()
	_bushes(density)
	_rocks()
	_roraima_orchid_clusters(density)

func _foliage_mat() -> ShaderMaterial:
	var m := ShaderMaterial.new(); m.shader = FoliageShader
	return m

# ---------- capim ----------
func _blade_clump() -> ArrayMesh:
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var r := RandomNumberGenerator.new(); r.seed = 9
	for b in 7:
		var a := r.randf() * TAU
		var off := Vector3(r.randf_range(-0.25, 0.25), 0, r.randf_range(-0.25, 0.25))
		var h := r.randf_range(0.55, 1.1); var w := r.randf_range(0.05, 0.08)
		var dir := Vector3(cos(a), 0, sin(a)); var side := Vector3(-dir.z, 0, dir.x)
		var lean := dir * r.randf_range(0.1, 0.35)
		var p0 := off - side * w; var p1 := off + side * w
		var p2 := off + lean * 0.5 + Vector3(0, h * 0.55, 0) + side * w * 0.6
		var p3 := off + lean * 0.5 + Vector3(0, h * 0.55, 0) - side * w * 0.6
		var tip := off + lean + Vector3(0, h, 0)
		for v in [[p0, 0.0], [p1, 0.0], [p2, 0.55], [p0, 0.0], [p2, 0.55], [p3, 0.55], [p3, 0.55], [p2, 0.55], [tip, 1.0]]:
			st.set_uv(Vector2(0, v[1])); st.set_normal(Vector3.UP); st.add_vertex(v[0])
	return st.commit()

func _grass(density: float) -> void:
	var mesh := _blade_clump()
	var mat := ShaderMaterial.new(); mat.shader = GrassShader
	var chunk := 40.0
	var per_chunk := int(1400 * density)
	var cx := -Terrain.HALF
	while cx < Terrain.HALF:
		var cz := -Terrain.HALF
		while cz < Terrain.HALF:
			var xforms := []; var cols := []
			for i in per_chunk:
				var x := cx + rng.randf() * chunk; var z := cz + rng.randf() * chunk
				var y: float = world.h_at(x, z)
				if y < 0.5: continue
				var n: Vector3 = world.normal_at(x, z)
				if n.y < 0.86: continue
				if Terrain.trail(x, z) > 0.3 or Terrain.sand(x, z) > 0.3: continue
				var m := Terrain.moisture(x, z)
				if m > 0.75 and rng.randf() < 0.7: continue
				if Terrain.on_summit(x, z, y) and rng.randf() < 0.85: continue
				var s := rng.randf_range(0.7, 1.35)
				var b := Basis(Vector3.UP, rng.randf() * TAU).scaled(Vector3(s, s * rng.randf_range(0.8, 1.3), s))
				xforms.append(Transform3D(b, Vector3(x, y - 0.05, z)))
				var gold := Color(0.98, 0.82, 0.42).lerp(Color(0.62, 0.78, 0.30), m)
				cols.append(gold.lerp(Color(0.9, 0.7, 0.35), rng.randf() * 0.3))
			if xforms.size() > 0:
				var mm := MultiMesh.new(); mm.transform_format = MultiMesh.TRANSFORM_3D; mm.use_custom_data = true
				mm.mesh = mesh; mm.instance_count = xforms.size()
				for i in xforms.size():
					mm.set_instance_transform(i, xforms[i]); mm.set_instance_custom_data(i, cols[i])
				var mmi := MultiMeshInstance3D.new(); mmi.multimesh = mm; mmi.material_override = mat
				mmi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
				mmi.visibility_range_end = 75.0; mmi.visibility_range_end_margin = 10.0
				mmi.visibility_range_fade_mode = GeometryInstance3D.VISIBILITY_RANGE_FADE_SELF
				add_child(mmi)
			cz += chunk
		cx += chunk

# ---------- árvores ----------
func _moriche_mesh() -> ArrayMesh:
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var H := 11.0
	# tronco levemente curvo, com anéis
	var segs := 7; var rings := 10
	for r in rings:
		var t0 := float(r) / rings; var t1 := float(r + 1) / rings
		var c0 := Vector3(sin(t0 * 1.4) * 0.5, t0 * H, 0); var c1 := Vector3(sin(t1 * 1.4) * 0.5, t1 * H, 0)
		var r0 := lerpf(0.32, 0.22, t0); var r1 := lerpf(0.32, 0.22, t1)
		for s in segs:
			var a0 := TAU * s / segs; var a1 := TAU * (s + 1) / segs
			var col := Color(0.42, 0.36, 0.30) if r % 2 == 0 else Color(0.36, 0.31, 0.27)
			var p := [c0 + Vector3(cos(a0), 0, sin(a0)) * r0, c0 + Vector3(cos(a1), 0, sin(a1)) * r0, c1 + Vector3(cos(a1), 0, sin(a1)) * r1, c1 + Vector3(cos(a0), 0, sin(a0)) * r1]
			for v in [p[0], p[2], p[1], p[0], p[3], p[2]]:
				st.set_color(Color(col.r, col.g, col.b, 0.0)); st.add_vertex(v)
	var top := Vector3(sin(1.4) * 0.5, H, 0)
	# folhas em leque (palmadas), 16 frondes
	for f in 16:
		var a := TAU * f / 16.0 + 0.2 * sin(f * 3.0)
		var tilt := 0.35 + 0.5 * float(f % 3) / 2.0
		var d := Vector3(cos(a), 0, sin(a))
		var stem_end := top + d * 1.8 + Vector3(0, 0.9 - tilt, 0)
		var sideways := Vector3(-d.z, 0, d.x)
		# pecíolo
		for v in [top - sideways * 0.06, stem_end + sideways * 0.04, stem_end - sideways * 0.04]:
			st.set_color(Color(0.42, 0.5, 0.22, 0.3)); st.add_vertex(v)
		# leque: 9 lâminas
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
	# frutos (cachos castanho-avermelhados)
	for k in 3:
		var a := TAU * k / 3.0
		var c := top + Vector3(cos(a) * 0.5, -0.6, sin(a) * 0.5)
		_blob(st, c, 0.35, Color(0.48, 0.22, 0.12, 0.2), 1)
	st.generate_normals()
	return st.commit()

func _blob(st: SurfaceTool, c: Vector3, r: float, col: Color, sub: int, jitter := 0.18) -> void:
	var sm := SphereMesh.new(); sm.radius = r; sm.height = r * 2.0; sm.radial_segments = 8 + sub * 4; sm.rings = 5 + sub * 2
	var arr := sm.get_mesh_arrays()
	var verts: PackedVector3Array = arr[Mesh.ARRAY_VERTEX]; var idx: PackedInt32Array = arr[Mesh.ARRAY_INDEX]
	for i in idx.size():
		var v: Vector3 = verts[idx[i]]
		var n := v.normalized()
		var j := 1.0 + jitter * sin(v.x * 9.0 + c.x) * cos(v.z * 7.0 + c.z)
		var shade := 0.85 + 0.25 * clampf(n.y, -1.0, 1.0)
		st.set_color(Color(col.r * shade, col.g * shade, col.b * shade, col.a)); st.add_vertex(c + v * j)
	# (índice em ordem: SphereMesh já vem com winding correto)

func _tree_mesh(variant: int) -> ArrayMesh:
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var r := RandomNumberGenerator.new(); r.seed = 100 + variant
	var H := r.randf_range(7.0, 10.0)
	var segs := 7
	var bark := Color(0.38, 0.30, 0.24, 0.0)
	# tronco + raízes tabulares
	for k in 6:
		var t0 := float(k) / 6.0; var t1 := float(k + 1) / 6.0
		var r0 := lerpf(0.55, 0.28, pow(t0, 0.5)); var r1 := lerpf(0.55, 0.28, pow(t1, 0.5))
		for s in segs:
			var a0 := TAU * s / segs; var a1 := TAU * (s + 1) / segs
			var p := [Vector3(cos(a0) * r0, t0 * H * 0.75, sin(a0) * r0), Vector3(cos(a1) * r0, t0 * H * 0.75, sin(a1) * r0), Vector3(cos(a1) * r1, t1 * H * 0.75, sin(a1) * r1), Vector3(cos(a0) * r1, t1 * H * 0.75, sin(a0) * r1)]
			for v in [p[0], p[2], p[1], p[0], p[3], p[2]]:
				st.set_color(bark); st.add_vertex(v)
	# copa em nuvens de folhagem
	var greens := [Color(0.16, 0.42, 0.16), Color(0.22, 0.50, 0.18), Color(0.30, 0.56, 0.20), Color(0.12, 0.36, 0.20)]
	var n_blobs := 6 + variant % 3
	for b in n_blobs:
		var a := r.randf() * TAU; var rad := r.randf_range(0.6, 2.4)
		var c := Vector3(cos(a) * rad, H * r.randf_range(0.72, 1.0), sin(a) * rad)
		var g: Color = greens[r.randi() % greens.size()]
		_blob(st, c, r.randf_range(1.6, 2.6), Color(g.r, g.g, g.b, 0.35), 1)
		# galho até o blob
		var base := Vector3(0, H * 0.6, 0)
		var dirv := (c - base)
		var side := dirv.cross(Vector3.UP).normalized() * 0.12
		for v in [base - side, c + side * 0.5, base + side]:
			st.set_color(bark); st.add_vertex(v)
	st.generate_normals()
	return st.commit()

func _trees() -> void:
	var palm := _moriche_mesh()
	var trees := [_tree_mesh(0), _tree_mesh(1), _tree_mesh(2)]
	var palm_x := []; var tree_x := [[], [], []]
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
		# morichal: palmeiras perto da água
		if (dr < 22.0 or lag < 64.0) and rng.randf() < 0.55 and palm_x.size() < 170:
			palm_x.append(xf); _trunk(x, y, z, 0.35)
		elif m > 0.55 and rng.randf() < 0.6:
			var v := rng.randi() % 3
			if tree_x[v].size() < 110:
				tree_x[v].append(xf); _trunk(x, y, z, 0.5)
		elif m < 0.4 and rng.randf() < 0.025:
			var v2 := rng.randi() % 3
			tree_x[v2].append(xf); _trunk(x, y, z, 0.5)
	_add_mm(palm, palm_x, 260.0, true)
	for v in 3:
		_add_mm(trees[v], tree_x[v], 260.0, true)

func _near_poi(x: float, z: float, r: float) -> bool:
	for k in Terrain.POI:
		if Vector2(x, z).distance_to(Terrain.POI[k]) < r:
			return true
	return false

func _trunk(x: float, y: float, z: float, r: float) -> void:
	var cs := CollisionShape3D.new(); var cap := CylinderShape3D.new(); cap.radius = r; cap.height = 5.0
	cs.shape = cap; cs.position = Vector3(x, y + 2.5, z); trunk_body.add_child(cs)

func _add_mm(mesh: Mesh, xforms: Array, vis: float, shadows: bool) -> void:
	if xforms.is_empty():
		return
	var mm := MultiMesh.new(); mm.transform_format = MultiMesh.TRANSFORM_3D; mm.mesh = mesh
	mm.instance_count = xforms.size()
	for i in xforms.size():
		mm.set_instance_transform(i, xforms[i])
	var mmi := MultiMeshInstance3D.new(); mmi.multimesh = mm; mmi.material_override = _foliage_mat()
	mmi.visibility_range_end = vis
	mmi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON if shadows else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(mmi)

# ---------- arbustos, samambaias e flores ----------
func _bush_mesh(flower: bool) -> ArrayMesh:
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var r := RandomNumberGenerator.new(); r.seed = 77 if flower else 55
	for k in 4:
		var c := Vector3(r.randf_range(-0.5, 0.5), r.randf_range(0.3, 0.7), r.randf_range(-0.5, 0.5))
		_blob(st, c, r.randf_range(0.45, 0.7), Color(0.2, 0.46, 0.18, 0.4), 0, 0.3)
	if flower:
		var cols := [Color(0.95, 0.35, 0.7), Color(1.0, 0.85, 0.2), Color(0.95, 0.5, 0.2)]
		for k in 9:
			var c := Vector3(r.randf_range(-0.7, 0.7), r.randf_range(0.7, 1.05), r.randf_range(-0.7, 0.7))
			var col: Color = cols[k % 3]
			_blob(st, c, 0.12, Color(col.r * 1.4, col.g * 1.4, col.b * 1.4, 0.6), 0, 0.0)
	# folhas de samambaia (lâminas)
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
	var bush := _bush_mesh(false); var flower := _bush_mesh(true)
	var bx := []; var fx := []
	for i in int(1600 * density):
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
	_add_mm(bush, bx, 120.0, false)
	_add_mm(flower, fx, 90.0, false)

func _rocks() -> void:
	var mat := StandardMaterial3D.new(); mat.vertex_color_use_as_albedo = true; mat.roughness = 1.0
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES)
	_blob(st, Vector3.ZERO, 1.0, Color(0.62, 0.48, 0.40, 0.0), 1, 0.35)
	st.generate_normals()
	var mesh := st.commit()
	var xf := []
	for i in 260:
		var x := rng.randf_range(-190, 190); var z := rng.randf_range(-190, 190)
		var y: float = world.h_at(x, z)
		if y < -1.5 or Terrain.trail(x, z) > 0.2 or _near_poi(x, z, 5.0): continue
		var s := rng.randf_range(0.4, 2.2)
		var b := Basis(Vector3.UP, rng.randf() * TAU).scaled(Vector3(s * rng.randf_range(1.0, 1.8), s * 0.6, s))
		xf.append(Transform3D(b, Vector3(x, y - s * 0.2, z)))
	var mm := MultiMesh.new(); mm.transform_format = MultiMesh.TRANSFORM_3D; mm.mesh = mesh; mm.instance_count = xf.size()
	for i in xf.size():
		mm.set_instance_transform(i, xf[i])
	var mmi := MultiMeshInstance3D.new(); mmi.multimesh = mm; mmi.material_override = mat; mmi.visibility_range_end = 200.0
	add_child(mmi)

func _roraima_orchid_clusters(density: float) -> void:
	var spawner := MultiMeshInstance3D.new()
	spawner.name = "RoraimaOrchidClusters"
	spawner.set_script(FoliageSpawnerScript)
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES)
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
	spawner.set("plant_mesh", mesh)
	spawner.set("instance_count", int(1200 * density))
	spawner.set("area_size", Vector2(90.0, 90.0))
	add_child(spawner)

