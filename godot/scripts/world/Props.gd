class_name Props
extends RefCounted
## Objetos de cena gerados por código: curiara, cais, Pedras de Mawari,
## altar, toco do Wazacá com feixe de luz, cristais, helicóptero e o guardião.

const BeamShader := preload("res://shaders/beam.gdshader")

static var _prop_normal_tex: NoiseTexture2D

static func _shared_prop_normal() -> NoiseTexture2D:
	if _prop_normal_tex == null:
		var fn := FastNoiseLite.new()
		fn.seed = 64
		fn.frequency = 0.08
		fn.fractal_octaves = 4
		_prop_normal_tex = NoiseTexture2D.new()
		_prop_normal_tex.noise = fn
		_prop_normal_tex.seamless = true
		_prop_normal_tex.as_normal_map = true
		_prop_normal_tex.bump_strength = 4.2
		_prop_normal_tex.width = 128
		_prop_normal_tex.height = 128
	return _prop_normal_tex

## Cria material físico semi-realista StandardMaterial3D (sem contorno 2D preto)
static func toon(col: Color, _outline := false, emission := 0.0) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = col
	m.roughness = 0.32 if emission > 0.5 else 0.72
	m.metallic = 0.12 if emission > 0.5 else 0.04
	m.metallic_specular = 0.48
	m.normal_enabled = true
	m.normal_texture = _shared_prop_normal()
	m.normal_scale = 0.52
	if emission > 0.01:
		m.emission_enabled = true
		m.emission = col
		m.emission_energy_multiplier = emission
	return m

static func vc_toon() -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.vertex_color_use_as_albedo = true
	m.roughness = 0.68
	m.metallic = 0.02
	m.normal_enabled = true
	m.normal_texture = _shared_prop_normal()
	m.normal_scale = 0.65
	return m

static func mesh_node(mesh: Mesh, mat: Material, pos := Vector3.ZERO) -> MeshInstance3D:
	var mi := MeshInstance3D.new(); mi.mesh = mesh; mi.material_override = mat; mi.position = pos
	return mi

static func canoe() -> Node3D:
	## curiara: canoa longa de madeira escavada, bancos e remo
	var root := Node3D.new(); root.name = "Curiara"
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var L := 7.0; var segs := 18
	var prof := []
	for i in segs + 1:
		var t := float(i) / segs
		var z := (t - 0.5) * L
		var w := 0.62 * pow(sin(PI * t), 0.6) + 0.02
		var lift := 0.28 * pow(absf(t - 0.5) * 2.0, 3.0)
		prof.append([z, w, lift])
	var wood := Color(0.55, 0.33, 0.18); var dark := Color(0.35, 0.2, 0.1)
	for i in segs:
		var a: Array = prof[i]; var b: Array = prof[i + 1]
		for k in 6:
			var t0 := PI * k / 6.0; var t1 := PI * (k + 1) / 6.0
			var pa0 := Vector3(-cos(t0) * a[1], -sin(t0) * 0.42 + a[2] + 0.42, a[0])
			var pa1 := Vector3(-cos(t1) * a[1], -sin(t1) * 0.42 + a[2] + 0.42, a[0])
			var pb0 := Vector3(-cos(t0) * b[1], -sin(t0) * 0.42 + b[2] + 0.42, b[0])
			var pb1 := Vector3(-cos(t1) * b[1], -sin(t1) * 0.42 + b[2] + 0.42, b[0])
			var c := wood if k % 2 == 0 else wood.darkened(0.08)
			for v in [pa0, pb0, pb1, pa0, pb1, pa1]:
				st.set_color(c); st.add_vertex(v)
			for v in [pa0, pb1, pb0, pa0, pa1, pb1]:
				st.set_color(dark); st.add_vertex(v)
	st.generate_normals()
	root.add_child(mesh_node(st.commit(), vc_toon()))
	var bench := BoxMesh.new(); bench.size = Vector3(1.0, 0.06, 0.3)
	for z in [-1.8, 0.4, 2.2]:
		root.add_child(mesh_node(bench, toon(Color(0.62, 0.42, 0.24)), Vector3(0, 0.36, z)))
	var oar := Node3D.new(); oar.name = "Oar"
	var shaft := CylinderMesh.new(); shaft.top_radius = 0.025; shaft.bottom_radius = 0.025; shaft.height = 1.6
	oar.add_child(mesh_node(shaft, toon(Color(0.6, 0.4, 0.22))))
	var blade := BoxMesh.new(); blade.size = Vector3(0.18, 0.5, 0.03)
	oar.add_child(mesh_node(blade, toon(Color(0.6, 0.4, 0.22)), Vector3(0, -0.9, 0)))
	oar.position = Vector3(0.55, 0.6, 0.6); oar.rotation = Vector3(0.5, 0, 0.4)
	root.add_child(oar)
	return root

static func dock(pos: Vector3, yaw: float, length := 9.0) -> Node3D:
	var root := Node3D.new(); root.name = "Muelle"; root.position = pos; root.rotation.y = yaw
	var plank := BoxMesh.new(); plank.size = Vector3(2.2, 0.12, length)
	root.add_child(mesh_node(plank, toon(Color(0.58, 0.40, 0.26)), Vector3(0, 0.5, -length * 0.5)))
	var post := CylinderMesh.new(); post.top_radius = 0.09; post.bottom_radius = 0.11; post.height = 3.0
	for z in [0.0, -length * 0.5, -length]:
		for x in [-1.0, 1.0]:
			root.add_child(mesh_node(post, toon(Color(0.4, 0.28, 0.18)), Vector3(x, -0.6, z)))
	var body := StaticBody3D.new(); var cs := CollisionShape3D.new(); var bs := BoxShape3D.new(); bs.size = Vector3(2.2, 0.2, length)
	cs.shape = bs; cs.position = Vector3(0, 0.5, -length * 0.5); body.add_child(cs); root.add_child(body)
	return root

static func mawari_stone() -> Node3D:
	## Pedra de Mawari: monólito arredondado com uma face branca entalhada (por onde sai a luz)
	var root := Node3D.new()
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var cap := CapsuleMesh.new(); cap.radius = 0.55; cap.height = 2.3; cap.radial_segments = 12; cap.rings = 6
	root.add_child(mesh_node(cap, toon(Color(0.42, 0.38, 0.36)), Vector3(0, 1.1, 0)))
	var face := BoxMesh.new(); face.size = Vector3(0.6, 0.9, 0.08)
	var fm := toon(Color(0.95, 0.94, 0.88), false, 0.25)
	var f := mesh_node(face, fm, Vector3(0, 1.35, -0.52)); f.name = "Face"
	root.add_child(f)
	var glyph := TorusMesh.new(); glyph.inner_radius = 0.12; glyph.outer_radius = 0.2
	var g := mesh_node(glyph, toon(Color(0.95, 0.75, 0.35), false, 0.8), Vector3(0, 1.35, -0.57)); g.rotation.x = PI * 0.5; g.name = "Glyph"
	root.add_child(g)
	var body := StaticBody3D.new(); var cs := CollisionShape3D.new(); var sh := CapsuleShape3D.new(); sh.radius = 0.55; sh.height = 2.3
	cs.shape = sh; cs.position.y = 1.1; body.add_child(cs); root.add_child(body)
	return root

static func beam(length: float, radius := 0.18, col := Color(1.0, 0.85, 0.55), power := 1.4) -> MeshInstance3D:
	var cyl := CylinderMesh.new(); cyl.top_radius = radius; cyl.bottom_radius = radius; cyl.height = length; cyl.radial_segments = 12
	var m := ShaderMaterial.new(); m.shader = BeamShader
	m.set_shader_parameter("beam_color", col); m.set_shader_parameter("power", power)
	var mi := mesh_node(cyl, m)
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	return mi

static func beam_between(a: Vector3, b: Vector3, radius := 0.12) -> MeshInstance3D:
	var mi := beam(a.distance_to(b), radius)
	mi.position = (a + b) * 0.5
	var up := (b - a).normalized()
	var side := up.cross(Vector3.FORWARD if absf(up.y) > 0.9 else Vector3.UP).normalized()
	mi.basis = Basis(side, up, side.cross(up)).orthonormalized()
	return mi

static func altar(col := Color(0.5, 0.44, 0.40)) -> Node3D:
	## altar de pedra com dois pilares e lintel (como na arte conceitual)
	var root := Node3D.new()
	var base := BoxMesh.new(); base.size = Vector3(3.2, 0.5, 2.4)
	root.add_child(mesh_node(base, toon(col), Vector3(0, 0.25, 0)))
	var step := BoxMesh.new(); step.size = Vector3(2.4, 0.4, 1.7)
	root.add_child(mesh_node(step, toon(col.darkened(0.08)), Vector3(0, 0.7, 0)))
	var pil := BoxMesh.new(); pil.size = Vector3(0.6, 2.8, 0.6)
	for x in [-1.1, 1.1]:
		root.add_child(mesh_node(pil, toon(col.darkened(0.12)), Vector3(x, 2.3, 0)))
	var lin := BoxMesh.new(); lin.size = Vector3(3.2, 0.5, 0.8)
	root.add_child(mesh_node(lin, toon(col.darkened(0.05)), Vector3(0, 3.9, 0)))
	var glyphs := BoxMesh.new(); glyphs.size = Vector3(1.4, 0.06, 0.9)
	var gm := mesh_node(glyphs, toon(Color(0.95, 0.8, 0.45), false, 0.3), Vector3(0, 0.93, 0)); gm.name = "Glyphs"
	root.add_child(gm)
	var body := StaticBody3D.new()
	for x in [-1.1, 1.1]:
		var cs := CollisionShape3D.new(); var bs := BoxShape3D.new(); bs.size = Vector3(0.6, 4.2, 0.6); cs.shape = bs; cs.position = Vector3(x, 2.1, 0); body.add_child(cs)
	var cs2 := CollisionShape3D.new(); var b2 := BoxShape3D.new(); b2.size = Vector3(3.2, 0.9, 2.4); cs2.shape = b2; cs2.position.y = 0.45; body.add_child(cs2)
	root.add_child(body)
	return root

static func crystal(col := Color(0.9, 0.5, 1.0), size := 1.0) -> Node3D:
	var root := Node3D.new()
	var prism := CylinderMesh.new(); prism.top_radius = 0.0; prism.bottom_radius = 0.22 * size; prism.height = 1.1 * size; prism.radial_segments = 6
	var m := toon(col, false, 1.6)
	var r := RandomNumberGenerator.new(); r.seed = int(size * 1000)
	for k in 5:
		var mi := mesh_node(prism, m, Vector3(r.randf_range(-0.2, 0.2), 0.45 * size, r.randf_range(-0.2, 0.2)) * Vector3(size, 1, size))
		mi.rotation = Vector3(r.randf_range(-0.4, 0.4), r.randf() * TAU, r.randf_range(-0.4, 0.4))
		mi.scale = Vector3.ONE * r.randf_range(0.6, 1.3)
		mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		root.add_child(mi)
	return root

static func wazaca_stump() -> Node3D:
	## toco petrificado do Wazacá, do tamanho de uma casa
	var root := Node3D.new()
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var segs := 16; var rings := 5
	var r := RandomNumberGenerator.new(); r.seed = 3
	var rows := []
	for k in rings + 1:
		var t := float(k) / rings
		var row := []
		for s in segs:
			var a := TAU * s / segs
			var flare := 1.0 + 0.9 * pow(1.0 - t, 3.0) * (0.6 + 0.4 * sin(a * 5.0))
			var rad := 4.2 * flare * (1.0 + r.randf_range(-0.05, 0.05))
			row.append(Vector3(cos(a) * rad, t * 6.5, sin(a) * rad))
		rows.append(row)
	for k in rings:
		for s in segs:
			var a: Vector3 = rows[k][s]; var b: Vector3 = rows[k][(s + 1) % segs]; var c: Vector3 = rows[k + 1][(s + 1) % segs]; var d: Vector3 = rows[k + 1][s]
			var col := Color(0.36, 0.30, 0.28).lerp(Color(0.46, 0.40, 0.36), float(s % 3) / 3.0)
			for v in [a, c, b, a, d, c]:
				st.set_color(col); st.add_vertex(v)
	for s in segs:
		var col := Color(0.52, 0.44, 0.36) if s % 2 == 0 else Color(0.46, 0.38, 0.32)
		for v in [Vector3(0, 6.4, 0), rows[rings][(s + 1) % segs], rows[rings][s]]:
			st.set_color(col); st.add_vertex(v)
	st.generate_normals()
	root.add_child(mesh_node(st.commit(), vc_toon()))
	var body := StaticBody3D.new(); var cs := CollisionShape3D.new(); var cyl := CylinderShape3D.new(); cyl.radius = 4.6; cyl.height = 6.5
	cs.shape = cyl; cs.position.y = 3.25; body.add_child(cs); root.add_child(body)
	var b := beam(400.0, 1.4, Color(1.0, 0.86, 0.6), 1.0); b.name = "Beam"; b.position.y = 206.0
	root.add_child(b)
	var light := OmniLight3D.new(); light.light_color = Color(1.0, 0.85, 0.6); light.light_energy = 2.0; light.omni_range = 24.0; light.position.y = 8.0
	root.add_child(light)
	return root

static func helicopter() -> Node3D:
	var root := Node3D.new(); root.name = "Helicoptero"
	var body := SphereMesh.new(); body.radius = 1.4; body.height = 2.4
	root.add_child(mesh_node(body, toon(Color(0.18, 0.2, 0.22))))
	var tail := CylinderMesh.new(); tail.top_radius = 0.15; tail.bottom_radius = 0.35; tail.height = 4.5
	var t := mesh_node(tail, toon(Color(0.18, 0.2, 0.22)), Vector3(0, 0.3, 3.0)); t.rotation.x = PI * 0.5; root.add_child(t)
	var rotor := BoxMesh.new(); rotor.size = Vector3(9.0, 0.06, 0.3)
	var r := mesh_node(rotor, toon(Color(0.1, 0.1, 0.1), false), Vector3(0, 1.35, 0)); r.name = "Rotor"; root.add_child(r)
	var spot := SpotLight3D.new(); spot.light_energy = 8.0; spot.spot_range = 70.0; spot.spot_angle = 14.0; spot.rotation.x = -0.9
	root.add_child(spot)
	return root

static func creature() -> Node3D:
	## o "guardião" entre as nuvens: serpente/ave enorme, sombria, olhos dourados
	var root := Node3D.new(); root.name = "Guardian"
	var m := toon(Color(0.12, 0.14, 0.2), false)
	for k in 12:
		var s := SphereMesh.new(); s.radius = 3.0 - k * 0.18; s.height = s.radius * 2.0
		var seg := mesh_node(s, m, Vector3(sin(k * 0.6) * 4.0, -k * 3.2, cos(k * 0.4) * 2.0))
		seg.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		root.add_child(seg)
	var eye := SphereMesh.new(); eye.radius = 0.45; eye.height = 0.9
	for x in [-1.3, 1.3]:
		root.add_child(mesh_node(eye, toon(Color(1.0, 0.75, 0.2), false, 3.0), Vector3(x, 0.6, -2.6)))
	return root

static func sparkle(col := Color(1.0, 0.9, 0.5)) -> Node3D:
	## marcador de achado fotografável (brilho flutuante)
	var root := Node3D.new()
	var s := SphereMesh.new(); s.radius = 0.12; s.height = 0.24
	var mi := mesh_node(s, toon(col, false, 2.5), Vector3(0, 1.4, 0)); mi.name = "Mote"
	root.add_child(mi)
	var l := OmniLight3D.new(); l.light_color = col; l.light_energy = 0.8; l.omni_range = 3.0; l.position.y = 1.4
	root.add_child(l)
	return root
