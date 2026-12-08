extends Node3D
## Marco da Gran Sabana dentro do mapa jogável: Monte Roraima, aldeia, Kavak,
## Salto Aponguao, véu do Kama, passo do Rio Tek e o mar de nuvens.

var world
var _seen := {}
var _player: Node3D

func build(w) -> void:
	world = w
	_huts(Vector2(-52, 186))
	_huts(Vector2(-40, 178))
	_fire(Vector2(-46, 182))
	_kavak(Vector2(128, 148))
	_cliff_fall(Vector2(96, 62), 16.0, 7.0, "Aponguao")
	_cliff_fall(Vector2(168, 36), 22.0, 5.5, "Kama")
	_ford(Vector2(6, 72))
	_roraima_top()
	_sea_of_clouds()

func _ready() -> void:
	set_process(true)

func _process(_delta: float) -> void:
	if _player == null or not is_instance_valid(_player):
		var main := get_parent().get_parent() if get_parent() else null
		if main:
			_player = main.get_node_or_null("Player")
		return
	var p := _player.global_position
	_visit("sabana", Vector2(p.x, p.z).distance_to(Vector2(90, 120)) < 28.0, "sabana")
	_visit("roraima", _on_roraima(p), "roraima")
	_visit("kavak", Vector2(p.x, p.z).distance_to(Vector2(128, 148)) < 16.0, "kavak")
	_visit("laguna", Vector2(p.x, p.z).distance_to(Terrain.LAGUNA["c"]) < float(Terrain.LAGUNA["r"]) + 8.0, "laguna")
	_visit("kama", Vector2(p.x, p.z).distance_to(Vector2(168, 36)) < 18.0, "kama")
	_visit("aponguao", Vector2(p.x, p.z).distance_to(Vector2(96, 62)) < 16.0, "aponguao")

func _visit(id: String, inside: bool, lm: String) -> void:
	if not inside or bool(_seen.get(id, false)):
		return
	_seen[id] = true
	var main := get_parent().get_parent()
	if main and main.get("hud"):
		main.hud.toast(I18n.tx("lm.%s.toast" % lm, id), 4.2)
	if id == "roraima" or id == "kama":
		AudioManager.play_theme("epic", 22.0)

func _on_roraima(p: Vector3) -> bool:
	for m in Terrain.MESAS:
		if str(m["name"]) == "Monte Roraima" and Terrain.mesa_d(m, p.x, p.z) < 1.2 and p.y > 40.0:
			return true
	return false

func _y(x: float, z: float, lift := 0.0) -> float:
	return world.h_at(x, z) + lift

func _huts(at: Vector2) -> void:
	var y := _y(at.x, at.y)
	if y < 0.4:
		return
	var root := Node3D.new()
	root.position = Vector3(at.x, y, at.y)
	var wall := CylinderMesh.new()
	wall.top_radius = 2.4
	wall.bottom_radius = 2.8
	wall.height = 2.2
	var wm := MeshInstance3D.new()
	wm.mesh = wall
	wm.position.y = 1.1
	wm.material_override = _mat(Color(0.62, 0.42, 0.24), 0.9)
	root.add_child(wm)
	var roof := CylinderMesh.new()
	roof.top_radius = 0.15
	roof.bottom_radius = 3.1
	roof.height = 2.4
	var rm := MeshInstance3D.new()
	rm.mesh = roof
	rm.position.y = 2.8
	rm.material_override = _mat(Color(0.45, 0.28, 0.14), 0.95)
	root.add_child(rm)
	add_child(root)

func _fire(at: Vector2) -> void:
	var y := _y(at.x, at.y)
	var light := OmniLight3D.new()
	light.light_color = Color(1.0, 0.55, 0.2)
	light.light_energy = 1.4
	light.omni_range = 8.0
	light.position = Vector3(at.x, y + 0.6, at.y)
	add_child(light)
	var stone := CylinderMesh.new()
	stone.top_radius = 0.7
	stone.bottom_radius = 0.8
	stone.height = 0.28
	var mi := MeshInstance3D.new()
	mi.mesh = stone
	mi.position = Vector3(at.x, y + 0.14, at.y)
	mi.material_override = _mat(Color(0.25, 0.22, 0.2), 0.95)
	add_child(mi)

func _kavak(at: Vector2) -> void:
	var y := _y(at.x, at.y)
	for side in [-1.0, 1.0]:
		var box := BoxMesh.new()
		box.size = Vector3(2.2, 11.0, 14.0)
		var mi := MeshInstance3D.new()
		mi.mesh = box
		mi.position = Vector3(at.x + side * 3.2, y + 5.5, at.y)
		mi.material_override = _mat(Color(0.32, 0.28, 0.26), 0.92)
		add_child(mi)
		var body := StaticBody3D.new()
		var cs := CollisionShape3D.new()
		var sh := BoxShape3D.new()
		sh.size = box.size
		cs.shape = sh
		body.position = mi.position
		body.add_child(cs)
		add_child(body)
	var fall := BoxMesh.new()
	fall.size = Vector3(0.35, 6.0, 3.0)
	var water := MeshInstance3D.new()
	water.mesh = fall
	water.position = Vector3(at.x, y + 6.5, at.y - 6.0)
	var mat := _mat(Color(0.75, 0.86, 0.92, 0.65), 0.2)
	mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	water.material_override = mat
	add_child(water)

func _cliff_fall(at: Vector2, width: float, drop: float, _name: String) -> void:
	var y := _y(at.x, at.y)
	var cliff := BoxMesh.new()
	cliff.size = Vector3(width, drop, 3.2)
	var rock := MeshInstance3D.new()
	rock.mesh = cliff
	rock.position = Vector3(at.x, y + drop * 0.5, at.y)
	rock.material_override = _mat(Color(0.4, 0.32, 0.28), 0.9)
	add_child(rock)
	var body := StaticBody3D.new()
	var cs := CollisionShape3D.new()
	var sh := BoxShape3D.new()
	sh.size = cliff.size
	cs.shape = sh
	body.position = rock.position
	body.add_child(cs)
	add_child(body)
	var sheet := BoxMesh.new()
	sheet.size = Vector3(width * 0.8, drop + 1.5, 0.25)
	var veil := MeshInstance3D.new()
	veil.mesh = sheet
	veil.position = Vector3(at.x, y + drop * 0.45, at.y + 1.7)
	var mat := _mat(Color(0.82, 0.9, 0.95, 0.72), 0.15)
	mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	veil.material_override = mat
	add_child(veil)

func _ford(at: Vector2) -> void:
	var rng := RandomNumberGenerator.new()
	rng.seed = 19
	for i in 14:
		var ox := rng.randf_range(-6.0, 6.0)
		var oz := rng.randf_range(-3.0, 3.0)
		var y := _y(at.x + ox, at.y + oz, -0.15)
		var rock := SphereMesh.new()
		rock.radius = rng.randf_range(0.25, 0.55)
		rock.height = rock.radius * 1.3
		var mi := MeshInstance3D.new()
		mi.mesh = rock
		mi.position = Vector3(at.x + ox, maxf(y, -0.2), at.y + oz)
		mi.material_override = _mat(Color(0.55, 0.5, 0.46).lerp(Color(0.72, 0.38, 0.28), rng.randf()), 0.35)
		add_child(mi)

func _roraima_top() -> void:
	var c := Vector2(140, 158)
	for m in Terrain.MESAS:
		if str(m["name"]) == "Monte Roraima":
			c = m["c"]
	var y := _y(c.x, c.y, 0.15)
	var pool := CylinderMesh.new()
	pool.top_radius = 6.5
	pool.bottom_radius = 6.2
	pool.height = 0.25
	var water := MeshInstance3D.new()
	water.mesh = pool
	water.position = Vector3(c.x + 8.0, y, c.y - 6.0)
	var mat := _mat(Color(0.15, 0.2, 0.24, 0.85), 0.12)
	mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	water.material_override = mat
	add_child(water)
	for i in 7:
		var a := TAU * float(i) / 7.0
		var crystal := PrismMesh.new()
		crystal.size = Vector3(0.45, rng_h(i), 0.45)
		var mi := MeshInstance3D.new()
		mi.mesh = crystal
		mi.position = Vector3(c.x + cos(a) * 11.0, y + crystal.size.y * 0.5, c.y + sin(a) * 9.0)
		var cm := _mat(Color(0.72, 0.55, 0.85), 0.25)
		cm.emission_enabled = true
		cm.emission = Color(0.45, 0.3, 0.7)
		cm.emission_energy_multiplier = 0.35
		mi.material_override = cm
		add_child(mi)

func rng_h(i: int) -> float:
	return 1.2 + float(i % 3) * 0.7

func _sea_of_clouds() -> void:
	if RenderingServer.get_current_rendering_method() == "gl_compatibility":
		return
	var c := Vector2(140, 158)
	var h := 48.0
	for m in Terrain.MESAS:
		if str(m["name"]) == "Monte Roraima":
			c = m["c"]
			h = float(m["h"]) * 0.55
	var fog := FogVolume.new()
	fog.size = Vector3(160, 16, 120)
	fog.position = Vector3(c.x, h, c.y)
	var mat := FogMaterial.new()
	mat.density = 0.045
	mat.albedo = Color(0.82, 0.86, 0.9)
	fog.material = mat
	add_child(fog)

func _mat(color: Color, rough: float) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = color
	m.roughness = rough
	return m
