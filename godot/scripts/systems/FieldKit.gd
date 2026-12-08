extends Node
## Nunchaku, pimenta, estilingue, perseguição longa, vida/fogueira e mapa.

const PLACES := {
	"camp": Vector2(-30, 172),
	"village": Vector2(-48, 188),
	"laguna": Vector2(0, 130),
	"kavak": Vector2(128, 148),
	"aponguao": Vector2(96, 62),
	"kama": Vector2(168, 36),
	"tek": Vector2(200, 70),
	"paraitepuy": Vector2(210, 120),
	"kukenan": Vector2(175, 55),
	"roraima": Vector2(248, 22),
	"auyan": Vector2(20, -175),
}
const FIRES := ["camp", "village", "kavak", "paraitepuy", "kama"]

var main
var weapon := "nunchaku"
var peppers := 3
var stones := 12
var hp := 100.0
var combo := 0
var combo_t := 0.0
var swing := 0.0
var aim_yaw := 0.0
var checkpoint := "camp"
var discovered := {"camp": true, "laguna": true}
var waypoint := Vector2.ZERO
var waypoint_on := false
var respawn_t := 0.0
var map_open := false
var map_zoom := 1.0
var map_center := Vector2(40, 40)
var prop: Node3D
var pursuers: Array = []
var pickups: Array = []
var shots: Array = []
var map_ui: Control
var map_card: Label
var dragging := false
var drag_from := Vector2.ZERO
var drag_center := Vector2.ZERO

func setup(m) -> void:
	main = m
	prop = Node3D.new()
	prop.name = "HeldWeapon"
	add_child(prop)
	_build_prop()
	_spawn_world()
	_build_map()
	_load()

func _load() -> void:
	var flags: Dictionary = GameState.data.get("flags", {})
	if typeof(flags.get("checkpoint", "")) == TYPE_STRING and str(flags.get("checkpoint", "")) != "":
		checkpoint = str(flags["checkpoint"])
	if flags.has("peppers"):
		peppers = int(flags["peppers"])
	if flags.has("stones"):
		stones = int(flags["stones"])
	if flags.get("weapon", "") in ["nunchaku", "sling", "pepper"]:
		set_weapon(str(flags["weapon"]))
	for id in PLACES.keys():
		if flags.get("geo_" + id, false):
			discovered[id] = true

func save_into() -> void:
	GameState.set_flag("checkpoint", checkpoint)
	GameState.set_flag("peppers", peppers)
	GameState.set_flag("stones", stones)
	GameState.set_flag("weapon", weapon)
	for id in discovered.keys():
		if discovered[id]:
			GameState.set_flag("geo_" + id, true)

func set_weapon(id: String) -> void:
	weapon = id
	_build_prop()
	if main and main.hud and main.hud.touch:
		main.hud.touch.set_weapon(id)

func use_primary() -> void:
	if respawn_t > 0.0 or main == null:
		return
	var player = main.player
	player.try_attack()
	if weapon == "nunchaku":
		_swing(player)
	elif weapon == "pepper":
		_pepper(player)
	else:
		_sling(player)

func _swing(player) -> void:
	if swing > 0.05:
		return
	combo = (combo % 3) + 1 if combo_t > 0.0 else 1
	combo_t = 0.7
	swing = 0.28
	var body := player as Node3D
	var fwd: Vector3 = -(body.get_node("Visual") as Node3D).global_transform.basis.z
	var x: float = body.global_position.x + fwd.x * 1.2
	var z: float = body.global_position.z + fwd.z * 1.2
	var n := _hit(x, z, 2.4 + combo * 0.2, 8.0 + combo * 6.0, 0.8 + combo * 0.6, 1.1 if combo == 3 else 0.3)
	main.hud.toast("%s %d%s" % [I18n.tx("ui.kit.combo", "Golpe"), combo, (" · " + I18n.tx("ui.kit.stun", "Atordoado")) if n else ""], 1.6)

func _pepper(player) -> void:
	if peppers <= 0:
		main.hud.toast(I18n.tx("ui.kit.noPepper", "Sem pimenta."), 2.2)
		return
	peppers -= 1
	var body := player as Node3D
	var fwd: Vector3 = -(body.get_node("Visual") as Node3D).global_transform.basis.z
	var x: float = body.global_position.x + fwd.x * 7.0
	var z: float = body.global_position.z + fwd.z * 7.0
	_hit(x, z, 7.0, 2.0, 0.4, 3.4)
	main.hud.toast(I18n.tx("ui.kit.blind", "A pimenta cega o grupo."), 2.4)

func _sling(player) -> void:
	if stones <= 0:
		main.hud.toast(I18n.tx("ui.kit.noStone", "Sem pedra."), 2.2)
		return
	stones -= 1
	var body := player as Node3D
	var fwd: Vector3 = -(body.get_node("Visual") as Node3D).global_transform.basis.z
	fwd = fwd.rotated(Vector3.UP, aim_yaw)
	var mesh := MeshInstance3D.new()
	var s := SphereMesh.new()
	s.radius = 0.08
	s.height = 0.16
	mesh.mesh = s
	add_child(mesh)
	var origin: Vector3 = body.global_position + Vector3(0, 1.3, 0) + fwd * 0.6
	mesh.global_position = origin
	shots.append({"mesh": mesh, "v": fwd * 22.0, "life": 1.3})

func _hit(x: float, z: float, radius: float, dmg: float, knock: float, stun: float) -> int:
	var n := 0
	var enc: Node = main.get_node_or_null("Encounters")
	if enc and enc.active and not enc.active.is_empty():
		var anchor: Vector3 = enc.active["anchor"]
		if Vector2(anchor.x - x, anchor.z - z).length() < radius:
			n += 1
			enc.on_attack(main.player.global_position)
	for p in pursuers:
		if str(p["state"]) == "down":
			continue
		var px: float = p["x"]
		var pz: float = p["z"]
		var d := Vector2(px - x, pz - z).length()
		if d > radius:
			continue
		n += 1
		p["hp"] = float(p["hp"]) - dmg
		var len := maxf(d, 0.2)
		p["x"] = px + ((px - x) / len) * knock
		p["z"] = pz + ((pz - z) / len) * knock
		p["state"] = "stun"
		p["timer"] = stun
		if str(p["kind"]) == "truck":
			p["hits"] = int(p["hits"]) + 1
			if int(p["hits"]) >= 3 or float(p["hp"]) <= 0.0:
				p["state"] = "down"
				main.hud.toast(I18n.tx("ui.kit.truck", "O veículo para."), 2.4)
		elif float(p["hp"]) <= 0.0:
			p["state"] = "down"
	return n

func _process(delta: float) -> void:
	if main == null or main.player == null:
		return
	combo_t = maxf(0.0, combo_t - delta)
	swing = maxf(0.0, swing - delta)
	if respawn_t > 0.0:
		respawn_t -= delta
	var player = main.player
	prop.global_position = player.global_position
	if player.visual:
		prop.rotation.y = player.visual.rotation.y
	if main.state != "play":
		return
	var p: Vector3 = (player as Node3D).global_position
	for id in PLACES.keys():
		var at: Vector2 = PLACES[id]
		if Vector2(p.x - at.x, p.z - at.y).length() < 16.0:
			var fresh := not bool(discovered.get(id, false))
			discovered[id] = true
			if id in FIRES and checkpoint != id:
				checkpoint = id
				save_into()
				if fresh:
					main.hud.toast(I18n.tx("ui.kit.checkpoint", "Fogueira") + ": " + I18n.tx("geo." + id, id), 2.2)
			elif fresh:
				main.hud.toast(I18n.tx("geo." + id, id), 2.0)
				save_into()
	for item in pickups:
		if not item["alive"]:
			continue
		var node: Node3D = item["node"]
		if node.global_position.distance_to(p) < 1.8:
			item["alive"] = false
			node.visible = false
			if item["kind"] == "pepper":
				peppers = mini(8, peppers + 2)
				main.hud.toast(I18n.tx("ui.kit.pickupPepper", "+2"), 1.8)
			else:
				stones = mini(30, stones + 4)
				main.hud.toast(I18n.tx("ui.kit.pickupStone", "+4"), 1.8)
	for pu in pursuers:
		_step_pursuer(pu, delta, p)
	for i in range(shots.size() - 1, -1, -1):
		var s: Dictionary = shots[i]
		s["life"] = float(s["life"]) - delta
		var mesh: Node3D = s["mesh"]
		var v: Vector3 = s["v"]
		mesh.global_position += v * delta
		var hit := _hit(mesh.global_position.x, mesh.global_position.z, 0.9, 11.0, 0.4, 0.4)
		if hit > 0 or float(s["life"]) <= 0.0:
			mesh.queue_free()
			shots.remove_at(i)
	if hp <= 0.0 and respawn_t <= 0.0:
		_respawn()
	if map_open and map_ui:
		map_ui.queue_redraw()
	if waypoint_on and main.hud:
		main.hud.target_pos = Vector3(waypoint.x, main.world.h_at(waypoint.x, waypoint.y), waypoint.y)

func _unhandled_input(e: InputEvent) -> void:
	if e is InputEventKey and e.pressed and not e.echo:
		if e.keycode == KEY_1:
			set_weapon("nunchaku")
		elif e.keycode == KEY_2:
			set_weapon("sling")
		elif e.keycode == KEY_3:
			set_weapon("pepper")

func _objective_pos() -> Vector2:
	if main.hud and main.hud.target_pos != null:
		var t: Vector3 = main.hud.target_pos
		return Vector2(t.x, t.z)
	return PLACES["camp"]

func _respawn() -> void:
	respawn_t = 0.8
	hp = 100.0
	var at: Vector2 = PLACES.get(checkpoint, PLACES["camp"])
	main._place_player(Vector3(at.x, 0, at.y))
	if main.hud:
		main.hud.fade.color.a = 1.0
		main.hud.fade_to(0.0, 0.7)
		main.hud.toast(I18n.tx("ui.kit.respawn", "Você acorda na última fogueira."), 3.2)
	save_into()

func _step_pursuer(pu: Dictionary, delta: float, p: Vector3) -> void:
	if str(pu["state"]) == "down":
		return
	var px: float = pu["x"]
	var pz: float = pu["z"]
	var dist := Vector2(p.x - px, p.z - pz).length()
	if str(pu["state"]) == "stun":
		pu["timer"] = float(pu["timer"]) - delta
		if float(pu["timer"]) <= 0.0:
			pu["state"] = "search"
			pu["timer"] = 16.0
	elif dist < 72.0:
		pu["state"] = "chase"
		pu["last"] = Vector2(p.x, p.z)
		pu["timer"] = 18.0
	elif str(pu["state"]) == "chase":
		pu["state"] = "search"
		pu["timer"] = 18.0
	var target: Vector2 = pu["home"]
	var speed := 2.4
	if str(pu["state"]) == "chase" and dist < 150.0:
		target = Vector2(p.x, p.z)
		speed = 7.2 if str(pu["kind"]) == "truck" else 5.2
	elif str(pu["state"]) == "search":
		target = pu["last"]
		speed = 3.6
		pu["timer"] = float(pu["timer"]) - delta
		if float(pu["timer"]) <= 0.0:
			pu["state"] = "patrol"
	if str(pu["state"]) != "stun":
		var d := target - Vector2(px, pz)
		if d.length() > 1.2:
			var step := d.normalized() * speed * delta
			pu["x"] = px + step.x
			pu["z"] = pz + step.y
	var node: Node3D = pu["node"]
	node.global_position = Vector3(pu["x"], main.world.h_at(pu["x"], pu["z"]), pu["z"])
	if str(pu["state"]) == "chase" and dist < (3.2 if str(pu["kind"]) == "truck" else 1.7):
		hp -= (8.0 if str(pu["kind"]) == "truck" else 6.0) * delta

func _spawn_world() -> void:
	for id in FIRES:
		var at: Vector2 = PLACES[id]
		var fire := OmniLight3D.new()
		fire.light_color = Color(1, 0.45, 0.15)
		fire.light_energy = 1.3
		fire.omni_range = 7.0
		add_child(fire)
		fire.global_position = Vector3(at.x, 1.2, at.y)
		_mark(at, Color(1, 0.75, 0.3))
	for spot in [Vector2(90, 150), Vector2(150, 80), Vector2(220, 40), Vector2(60, 40), Vector2(190, 130)]:
		pickups.append(_pickup(spot, "pepper", Color(0.45, 0.7, 0.3)))
	for spot in [Vector2(110, 100), Vector2(180, 50), Vector2(230, 90), Vector2(140, 20)]:
		pickups.append(_pickup(spot, "stone", Color(0.7, 0.68, 0.6)))
	_pursuer(Vector2(200, 100), "man")
	_pursuer(Vector2(214, 92), "man")
	_pursuer(Vector2(188, 88), "truck")

func _mark(at: Vector2, color: Color) -> void:
	var m := MeshInstance3D.new()
	var mesh := SphereMesh.new()
	mesh.radius = 0.16
	mesh.height = 0.32
	m.mesh = mesh
	var mat := StandardMaterial3D.new()
	mat.albedo_color = color
	mat.emission_enabled = true
	mat.emission = color
	m.material_override = mat
	add_child(m)
	m.global_position = Vector3(at.x, 2.4, at.y)

func _pickup(at: Vector2, kind: String, color: Color) -> Dictionary:
	var m := MeshInstance3D.new()
	var mesh := SphereMesh.new()
	mesh.radius = 0.28 if kind == "pepper" else 0.12
	mesh.height = mesh.radius * 2.0
	m.mesh = mesh
	var mat := StandardMaterial3D.new()
	mat.albedo_color = color
	m.material_override = mat
	add_child(m)
	var y := 0.4
	if main and main.world:
		y = main.world.h_at(at.x, at.y) + 0.3
	m.global_position = Vector3(at.x, y, at.y)
	_mark(at, color)
	return {"node": m, "kind": kind, "alive": true}

func _pursuer(at: Vector2, kind: String) -> void:
	var body := MeshInstance3D.new()
	if kind == "truck":
		var box := BoxMesh.new()
		box.size = Vector3(2.2, 1.1, 4.0)
		body.mesh = box
	else:
		var cap := CapsuleMesh.new()
		cap.radius = 0.28
		cap.height = 1.3
		body.mesh = cap
	var mat := StandardMaterial3D.new()
	mat.albedo_color = Color(0.24, 0.29, 0.2)
	body.material_override = mat
	add_child(body)
	var y := 0.8
	if main and main.world:
		y = main.world.h_at(at.x, at.y) + (0.6 if kind == "truck" else 0.9)
	body.global_position = Vector3(at.x, y, at.y)
	pursuers.append({
		"node": body, "x": at.x, "z": at.y, "kind": kind, "hp": 36.0 if kind == "truck" else 24.0,
		"state": "patrol", "timer": 0.0, "home": at, "last": at, "hits": 0,
	})

func _build_prop() -> void:
	for c in prop.get_children():
		c.queue_free()
	var mesh := MeshInstance3D.new()
	var mat := StandardMaterial3D.new()
	if weapon == "pepper":
		var s := SphereMesh.new()
		s.radius = 0.08
		s.height = 0.22
		mesh.mesh = s
		mat.albedo_color = Color(0.75, 0.15, 0.1)
	elif weapon == "sling":
		var b := BoxMesh.new()
		b.size = Vector3(0.28, 0.06, 0.06)
		mesh.mesh = b
		mat.albedo_color = Color(0.35, 0.22, 0.12)
	else:
		var c := CylinderMesh.new()
		c.top_radius = 0.03
		c.bottom_radius = 0.03
		c.height = 0.4
		mesh.mesh = c
		mat.albedo_color = Color(0.3, 0.2, 0.1)
	mesh.material_override = mat
	mesh.position = Vector3(0.45, 1.15, 0.15)
	prop.add_child(mesh)

func demo(mode: String) -> void:
	if mode == "map":
		discovered["kama"] = true
		discovered["roraima"] = true
		discovered["kukenan"] = true
		main._place_player(Vector3(PLACES["kama"].x, 0, PLACES["kama"].y))
		if not map_open:
			toggle_map()
	elif mode == "nunchaku":
		set_weapon("nunchaku")
		main._place_player(Vector3(198, 0, 98))
		_swing(main.player)
	elif mode == "pepper":
		set_weapon("pepper")
		peppers = 3
		main._place_player(Vector3(202, 0, 96))
		_pepper(main.player)
	elif mode == "sling":
		set_weapon("sling")
		stones = 8
		main._place_player(Vector3(190, 0, 90))
		_sling(main.player)
	elif mode == "chase":
		main._place_player(Vector3(196, 0, 94))
	elif mode == "marker":
		waypoint = PLACES["roraima"]
		waypoint_on = true
		main._place_player(Vector3(PLACES["kama"].x - 18.0, 0, PLACES["kama"].y))

func toggle_map() -> void:
	map_open = not map_open
	if map_ui:
		map_ui.visible = map_open

func _build_map() -> void:
	map_ui = Control.new()
	map_ui.visible = false
	map_ui.set_anchors_preset(Control.PRESET_FULL_RECT)
	map_ui.mouse_filter = Control.MOUSE_FILTER_STOP
	var layer := CanvasLayer.new()
	layer.layer = 12
	add_child(layer)
	layer.add_child(map_ui)
	map_ui.draw.connect(_draw_map)
	map_ui.gui_input.connect(_map_input)
	map_card = Label.new()
	map_card.position = Vector2(24, 24)
	map_card.add_theme_font_size_override("font_size", 22)
	map_ui.add_child(map_card)
	var close := Button.new()
	close.text = I18n.tx("ui.close", "Fechar")
	close.position = Vector2(24, 70)
	close.pressed.connect(func(): toggle_map())
	map_ui.add_child(close)

func _map_input(e: InputEvent) -> void:
	if e is InputEventMouseButton and e.pressed:
		if e.button_index == MOUSE_BUTTON_WHEEL_UP:
			map_zoom = minf(3.0, map_zoom * 1.1)
		elif e.button_index == MOUSE_BUTTON_WHEEL_DOWN:
			map_zoom = maxf(0.5, map_zoom * 0.9)
		elif e.button_index == MOUSE_BUTTON_LEFT:
			dragging = true
			drag_from = e.position
			drag_center = map_center
			_tap_map(e.position)
	elif e is InputEventMouseButton and not e.pressed:
		dragging = false
	elif e is InputEventMouseMotion and dragging and e.button_mask & MOUSE_BUTTON_MASK_LEFT:
		var k := 1.2 / map_zoom
		map_center = drag_center + Vector2(-(e.position.x - drag_from.x) * k, (e.position.y - drag_from.y) * k)
	elif e is InputEventScreenTouch and e.pressed:
		_tap_map(e.position)
	map_ui.queue_redraw()

func _tap_map(screen: Vector2) -> void:
	var world := _screen_to_world(screen)
	var best := ""
	var best_d := 16.0
	for id in PLACES.keys():
		var at: Vector2 = PLACES[id]
		var d := at.distance_to(world)
		if d < best_d:
			best = id
			best_d = d
	if best == "":
		map_card.text = ""
		return
	var known := bool(discovered.get(best, false))
	var name := I18n.tx("geo." + best, best) if known else I18n.tx("ui.kit.unknown", "?")
	map_card.text = name + " — " + I18n.tx("ui.kit.waypoint", "Rota")
	waypoint = PLACES[best]
	waypoint_on = true

func _screen_to_world(screen: Vector2) -> Vector2:
	var sz := map_ui.size
	var scale := 1.3 * map_zoom
	return map_center + Vector2((screen.x - sz.x * 0.5) / scale, -(screen.y - sz.y * 0.5) / scale)

func _draw_map() -> void:
	var sz := map_ui.size
	map_ui.draw_rect(Rect2(Vector2.ZERO, sz), Color(0.08, 0.12, 0.1))
	var scale := 1.3 * map_zoom
	var origin := sz * 0.5
	for id in PLACES.keys():
		var at: Vector2 = PLACES[id]
		var s := origin + Vector2((at.x - map_center.x) * scale, -(at.y - map_center.y) * scale)
		var known := bool(discovered.get(id, false))
		map_ui.draw_circle(s, 7.0, Color(0.95, 0.84, 0.5) if known else Color(0.55, 0.55, 0.6))
		var label := I18n.tx("geo." + id, id) if known else "?"
		map_ui.draw_string(ThemeDB.fallback_font, s + Vector2(8, 4), label, HORIZONTAL_ALIGNMENT_LEFT, -1, 14, Color.WHITE)
	if main and main.player:
		var p: Vector3 = main.player.global_position
		var s2 := origin + Vector2((p.x - map_center.x) * scale, -(p.z - map_center.y) * scale)
		map_ui.draw_circle(s2, 6.0, Color(0.4, 0.8, 0.35))
	if waypoint_on:
		var sw := origin + Vector2((waypoint.x - map_center.x) * scale, -(waypoint.y - map_center.y) * scale)
		map_ui.draw_rect(Rect2(sw - Vector2(8, 8), Vector2(16, 16)), Color(1, 0.6, 0.2), false, 2.0)
