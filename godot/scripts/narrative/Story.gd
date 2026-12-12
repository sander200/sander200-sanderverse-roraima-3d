extends Node
## Lógica do Capítulo III: objetos da história, interações contextuais,
## gatilhos por objetivo, clima por zona, enigma de Mawari e finais.
## Tudo referenciado por IDs estáveis (objetivos, decisões, flags).

const Props := preload("res://scripts/world/Props.gd")

var main
var world
var player
var hud
var atmo

var canoe: Node3D
var canoe_yaw := 0.0
var canoe_speed := 0.0
var nayara: Node3D
var ramon: Node3D
var stones: Array = []
var stone_targets: Array = []
var stone_beams: Array = []
var altar_m: Node3D
var rainbow: MeshInstance3D
var wazaca: Node3D
var wazaca_altar: Node3D
var crystal: Node3D
var heli: Node3D
var creature: Node3D
var wisps: Node3D
var ladder: Node3D
var gallery_nodes := {}
var interact_target: Dictionary = {}
var weather_t := 40.0
var save_t := 0.0
var elapsed := 0.0
var puzzle_time := 0.0
var creature_t := 75.0
var creature_on := false
var altar_wait := -1.0
var summit_was := false
var extras: Array[Node3D] = []

func setup(m) -> void:
	main = m; world = m.world; player = m.player; hud = m.hud; atmo = m.atmo
	_spawn()

func P(k: String) -> Vector2:
	return Terrain.POI[k]

func at(v: Vector2, dy := 0.0) -> Vector3:
	return Vector3(v.x, world.h_at(v.x, v.y) + dy, v.y)

# ------------------------------------------------------------------ objetos
func _spawn() -> void:
	var root := Node3D.new(); root.name = "StoryProps"; main.add_child(root)
	# cais da lagoa e da Ilha Ratón
	var d1: Node3D = Props.dock(Vector3(P("dock").x, 0.0, P("dock").y + 4.0), 0.0, 10.0)
	root.add_child(d1)
	var dv := P("isla_land") - P("isla_dock")
	root.add_child(Props.dock(Vector3(P("isla_land").x, 0.0, P("isla_land").y), atan2(dv.x, dv.y), 7.0))
	# curiara
	canoe = Props.canoe()
	root.add_child(canoe)
	canoe.global_position = Vector3(P("canoe").x, -0.05, P("canoe").y)
	canoe_yaw = 0.0
	# NPCs
	nayara = _npc("nayara", at(P("nayara")))
	root.add_child(nayara)
	nayara.look_at(at(P("start"), 0.0) * Vector3(1, 0, 1) + Vector3(0, nayara.position.y, 0), Vector3.UP)
	ramon = _npc("ramon", at(P("abuelo")))
	root.add_child(ramon)
	_spawn_extras(root)
	# Pedras de Mawari + altar do mirante
	var keys := ["stone1", "stone2", "stone3"]
	altar_m = Props.altar(Color(0.55, 0.47, 0.40))
	root.add_child(altar_m)
	altar_m.global_position = at(P("altar_mirador"), -0.1)
	for i in 3:
		var s: Node3D = Props.mawari_stone()
		root.add_child(s)
		s.global_position = at(P(keys[i]), -0.1)
		stones.append(s)
	stone_targets = [P("stone2"), P("stone3"), P("altar_mirador")]
	_update_stones(true)
	# arco-íris sobre o poço do salto
	rainbow = _rainbow()
	rainbow.visible = false
	root.add_child(rainbow)
	rainbow.global_position = Vector3(Terrain.POZA["c"].x + 4.0, 0.0, Terrain.POZA["c"].y + 10.0)
	# Wazacá + altar no topo
	wazaca = Props.wazaca_stump()
	root.add_child(wazaca)
	wazaca.global_position = at(P("wazaca"), -0.3)
	wazaca_altar = Props.altar(Color(0.3, 0.29, 0.3))
	root.add_child(wazaca_altar)
	var wa := P("wazaca") + Vector2(0, 9.0)
	wazaca_altar.global_position = at(wa, -0.1)
	# vale dos cristais
	var cr := P("crystals")
	var rng := RandomNumberGenerator.new(); rng.seed = 77
	for k in 26:
		var a := rng.randf() * TAU; var r := rng.randf_range(3.0, 13.0)
		var pp := cr + Vector2(cos(a), sin(a)) * r
		var c: Node3D = Props.crystal(Color.from_hsv(rng.randf_range(0.72, 0.86), 0.5, 1.0), rng.randf_range(0.6, 1.8))
		root.add_child(c); c.global_position = at(pp, -0.1)
	crystal = Props.crystal(Color(1.0, 0.85, 0.5), 1.1)
	crystal.name = "LightCrystal"
	root.add_child(crystal); crystal.global_position = at(cr, 0.0)
	var cl := OmniLight3D.new(); cl.light_color = Color(1.0, 0.8, 0.5); cl.light_energy = 1.6; cl.omni_range = 10.0; cl.position.y = 1.0
	crystal.add_child(cl)
	# escada de corda (atalho depois de chegar ao topo)
	ladder = _ladder()
	root.add_child(ladder)
	ladder.visible = false
	# helicóptero e guardião (finais / aparições)
	heli = Props.helicopter(); heli.visible = false; root.add_child(heli)
	creature = Props.creature(); creature.visible = false; root.add_child(creature)
	# luzes azuis dos mawari (só com permissão)
	wisps = Node3D.new(); wisps.visible = false; root.add_child(wisps)
	var path := [Vector2(40, -125), Vector2(46, -140), Vector2(50, -158), Vector2(62, -170), Vector2(48, -184), Vector2(30, -194), Vector2(10, -204)]
	for i in path.size():
		var w := OmniLight3D.new(); w.light_color = Color(0.4, 0.7, 1.0); w.light_energy = 1.5; w.omni_range = 7.0
		var m := MeshInstance3D.new(); var sm := SphereMesh.new(); sm.radius = 0.18; sm.height = 0.36; m.mesh = sm
		m.material_override = Props.toon(Color(0.5, 0.8, 1.0), false, 3.0)
		w.add_child(m); wisps.add_child(w)
		w.global_position = at(path[i], 1.6)
	# achados fotografáveis
	for g in Content.GALLERY:
		var sp: Node3D = Props.sparkle(g["color"])
		root.add_child(sp)
		sp.global_position = at(g["pos"], 0.0)
		gallery_nodes[g["id"]] = sp

func _npc(kind: String, pos: Vector3) -> Node3D:
	## Personagens e fauna 100% em 3D com shader cel-shaded (sem sprites 2D pintados). O -Z do nó é a frente.
	var root := Node3D.new(); root.name = kind.capitalize()
	root.position = pos
	var body := Node3D.new(); body.name = "Body"; root.add_child(body)

	# Cachorro Kai em 3D cel-shaded
	if kind == "kai":
		var fur := Color(0.76, 0.56, 0.34)
		var belly := Color(0.92, 0.86, 0.76)
		var nose := Color(0.14, 0.10, 0.08)
		var torso := CapsuleMesh.new(); torso.radius = 0.14; torso.height = 0.52
		var tm := Props.mesh_node(torso, Props.toon(fur), Vector3(0, 0.34, 0)); tm.rotation.x = PI * 0.5; body.add_child(tm)
		var head := SphereMesh.new(); head.radius = 0.13; head.height = 0.24
		body.add_child(Props.mesh_node(head, Props.toon(fur), Vector3(0, 0.46, -0.26)))
		var snout := BoxMesh.new(); snout.size = Vector3(0.11, 0.09, 0.14)
		body.add_child(Props.mesh_node(snout, Props.toon(belly), Vector3(0, 0.43, -0.37)))
		var tip := SphereMesh.new(); tip.radius = 0.03; tip.height = 0.05
		body.add_child(Props.mesh_node(tip, Props.toon(nose, false), Vector3(0, 0.45, -0.44)))
		var ear := BoxMesh.new(); ear.size = Vector3(0.05, 0.12, 0.08)
		for sx in [-0.11, 0.11]:
			var em := Props.mesh_node(ear, Props.toon(Color(0.45, 0.28, 0.16)), Vector3(sx, 0.48, -0.23))
			em.rotation.z = signf(sx) * 0.25; body.add_child(em)
		var leg := CylinderMesh.new(); leg.top_radius = 0.038; leg.bottom_radius = 0.032; leg.height = 0.28
		for lp in [Vector3(-0.08, 0.14, -0.15), Vector3(0.08, 0.14, -0.15), Vector3(-0.08, 0.14, 0.16), Vector3(0.08, 0.14, 0.16)]:
			body.add_child(Props.mesh_node(leg, Props.toon(fur), lp))
		var tail := CapsuleMesh.new(); tail.radius = 0.03; tail.height = 0.24
		var tlm := Props.mesh_node(tail, Props.toon(belly), Vector3(0, 0.44, 0.28)); tlm.name = "Tail"; tlm.rotation.x = 0.65; body.add_child(tlm)
		var eye := SphereMesh.new(); eye.radius = 0.022; eye.height = 0.044
		for sx in [-0.05, 0.05]:
			body.add_child(Props.mesh_node(eye, Props.toon(nose, false), Vector3(sx, 0.50, -0.36)))
		return root

	# Aves vigias (calopsitas e pomba) em 3D cel-shaded
	if kind in ["calopsita", "calopsita_cinza", "paloma"]:
		var feather := Color(0.95, 0.88, 0.48) if kind == "calopsita" else (Color(0.58, 0.60, 0.64) if kind == "calopsita_cinza" else Color(0.84, 0.85, 0.88))
		var wing_c := Color(0.74, 0.72, 0.62) if kind == "calopsita" else (Color(0.40, 0.42, 0.46) if kind == "calopsita_cinza" else Color(0.55, 0.58, 0.64))
		var torso_b := CapsuleMesh.new(); torso_b.radius = 0.075; torso_b.height = 0.22
		var bm := Props.mesh_node(torso_b, Props.toon(feather), Vector3(0, 0.18, 0)); bm.rotation.x = 0.35; body.add_child(bm)
		var hd_b := SphereMesh.new(); hd_b.radius = 0.06; hd_b.height = 0.12
		body.add_child(Props.mesh_node(hd_b, Props.toon(Color(0.98, 0.90, 0.32) if kind != "paloma" else feather), Vector3(0, 0.31, -0.05)))
		var beak := CylinderMesh.new(); beak.top_radius = 0.0; beak.bottom_radius = 0.022; beak.height = 0.055
		var bkm := Props.mesh_node(beak, Props.toon(Color(0.88, 0.55, 0.18), false), Vector3(0, 0.30, -0.12)); bkm.rotation.x = -PI * 0.5; body.add_child(bkm)
		if kind != "paloma":
			var crest := CylinderMesh.new(); crest.top_radius = 0.0; crest.bottom_radius = 0.018; crest.height = 0.09
			var cr := Props.mesh_node(crest, Props.toon(Color(0.98, 0.86, 0.22), false), Vector3(0, 0.39, -0.03)); cr.rotation.x = -0.3; body.add_child(cr)
			var cheek := SphereMesh.new(); cheek.radius = 0.018; cheek.height = 0.032
			for sx in [-0.048, 0.048]:
				body.add_child(Props.mesh_node(cheek, Props.toon(Color(0.95, 0.35, 0.18), false), Vector3(sx, 0.30, -0.07)))
		var wing := BoxMesh.new(); wing.size = Vector3(0.03, 0.14, 0.18)
		for sx in [-0.075, 0.075]:
			var wm := Props.mesh_node(wing, Props.toon(wing_c), Vector3(sx, 0.19, 0.02)); wm.rotation.x = 0.35; body.add_child(wm)
		var tail_b := BoxMesh.new(); tail_b.size = Vector3(0.05, 0.02, 0.22)
		var tb := Props.mesh_node(tail_b, Props.toon(wing_c), Vector3(0, 0.10, 0.14)); tb.rotation.x = -0.55; body.add_child(tb)
		root.set_meta("is_bird", true)
		return root

	# Humanos 3D cel-shaded (Nayara, Abuelo Ramón, Krim, Lucha)
	var is_child := kind in ["krim", "lucha"]
	var skin := Color(0.62, 0.40, 0.27) if kind in ["nayara", "krim", "lucha"] else Color(0.52, 0.35, 0.24)
	var top := Color(0.85, 0.30, 0.18) if kind == "nayara" else (Color(0.82, 0.44, 0.18) if kind == "krim" else (Color(0.24, 0.56, 0.48) if kind == "lucha" else Color(0.88, 0.86, 0.80)))
	var bottom := Color(0.15, 0.25, 0.45) if kind == "nayara" else (Color(0.32, 0.24, 0.18) if is_child else Color(0.38, 0.30, 0.22))
	var hair := Color(0.9, 0.9, 0.88) if kind == "ramon" else Color(0.05, 0.04, 0.04)
	var hgt := 0.72 if is_child else (1.0 if kind == "nayara" else 0.95)
	if is_child:
		body.scale = Vector3.ONE * 0.76
		hgt = 1.0
	var cap := CapsuleMesh.new(); cap.radius = 0.22; cap.height = 0.75
	body.add_child(Props.mesh_node(cap, Props.toon(top), Vector3(0, 1.12 * hgt, 0)))
	var leg := CapsuleMesh.new(); leg.radius = 0.09; leg.height = 0.82
	for x in [-0.1, 0.1]:
		body.add_child(Props.mesh_node(leg, Props.toon(bottom), Vector3(x, 0.42, 0)))
	var skirt := CylinderMesh.new(); skirt.top_radius = 0.2; skirt.bottom_radius = 0.3 if kind in ["nayara", "lucha"] else 0.2; skirt.height = 0.45
	body.add_child(Props.mesh_node(skirt, Props.toon(bottom), Vector3(0, 0.75, 0)))
	var arm := CapsuleMesh.new(); arm.radius = 0.065; arm.height = 0.66
	for x in [-0.29, 0.29]:
		var a := Props.mesh_node(arm, Props.toon(skin), Vector3(x, 1.1 * hgt, 0)); a.rotation.z = signf(x) * 0.12
		body.add_child(a)
	var head := SphereMesh.new(); head.radius = 0.17; head.height = 0.36
	var hd := Props.mesh_node(head, Props.toon(skin), Vector3(0, 1.66 * hgt, 0)); body.add_child(hd)
	var hair_m := SphereMesh.new(); hair_m.radius = 0.185; hair_m.height = 0.3
	body.add_child(Props.mesh_node(hair_m, Props.toon(hair), Vector3(0, 1.72 * hgt, 0.03)))
	if kind == "nayara":
		var tail := CapsuleMesh.new(); tail.radius = 0.07; tail.height = 0.6
		var tl := Props.mesh_node(tail, Props.toon(hair), Vector3(0, 1.45, 0.16)); tl.rotation.x = 0.25; body.add_child(tl)
	elif kind == "krim":
		var band := CylinderMesh.new(); band.top_radius = 0.18; band.bottom_radius = 0.18; band.height = 0.05
		body.add_child(Props.mesh_node(band, Props.toon(Color(0.86, 0.18, 0.14)), Vector3(0, 1.76, 0)))
		var feather_k := CylinderMesh.new(); feather_k.top_radius = 0.0; feather_k.bottom_radius = 0.03; feather_k.height = 0.24
		var fk := Props.mesh_node(feather_k, Props.toon(Color(0.95, 0.78, 0.18)), Vector3(0.14, 1.88, 0.06)); fk.rotation.z = -0.35; body.add_child(fk)
	elif kind == "lucha":
		for sx in [-0.14, 0.14]:
			var braid := CapsuleMesh.new(); braid.radius = 0.05; braid.height = 0.42
			body.add_child(Props.mesh_node(braid, Props.toon(hair), Vector3(sx, 1.46, 0.06)))
	else:
		var hat := CylinderMesh.new(); hat.top_radius = 0.16; hat.bottom_radius = 0.34; hat.height = 0.1
		body.add_child(Props.mesh_node(hat, Props.toon(Color(0.85, 0.72, 0.42)), Vector3(0, 1.82 * hgt, 0)))
		var cane := CylinderMesh.new(); cane.top_radius = 0.02; cane.bottom_radius = 0.025; cane.height = 1.3
		body.add_child(Props.mesh_node(cane, Props.toon(Color(0.4, 0.26, 0.14)), Vector3(0.38, 0.65, -0.1)))
	var eye := SphereMesh.new(); eye.radius = 0.03; eye.height = 0.06
	for x in [-0.06, 0.06]:
		body.add_child(Props.mesh_node(eye, Props.toon(Color(0.08, 0.05, 0.04), false), Vector3(x, 1.68 * hgt, -0.155)))
	var col := StaticBody3D.new(); var cs := CollisionShape3D.new(); var sh := CapsuleShape3D.new(); sh.radius = 0.26 if is_child else 0.3; sh.height = 1.3 if is_child else 1.7
	cs.shape = sh; cs.position.y = sh.height * 0.5; col.add_child(cs); root.add_child(col)
	return root

func _spawn_extras(root: Node3D) -> void:
	## Elenco em 3D cel-shaded que prepara arcos futuros: Krim e Lucha brincando na praia
	## com o Kai (arco «Os Meninos Desaparecidos») e as calopsitas vigias no mirante.
	var start := P("start")
	var spots := [["krim", 0.0], ["lucha", 0.9], ["kai", -0.8]]
	for s in spots:
		var v: Vector2 = _dry_spot(start, float(s[1]))
		var n := _npc(s[0], at(v))
		root.add_child(n)
		n.look_at(Vector3(start.x, n.position.y, start.y), Vector3.UP)
		n.set_meta("home", n.position)
		extras.append(n)
	var mir := P("abuelo")
	var birds := [["calopsita", Vector2(-2.5, 1.5), 0.0], ["calopsita_cinza", Vector2(-3.1, 1.2), 0.0], ["paloma", Vector2(2.6, -1.8), 0.0]]
	for b in birds:
		var v2: Vector2 = mir + (b[1] as Vector2)
		var bn := _npc(b[0], at(v2, float(b[2])))
		root.add_child(bn)
		bn.rotation.y = randf() * TAU
		extras.append(bn)

func _dry_spot(c: Vector2, a0: float) -> Vector2:
	## Ponto em terra seca (acima da água) perto de c, procurando em anéis.
	for r: float in [4.0, 5.5, 7.0, 9.0]:
		for i in 12:
			var a := a0 + float(i) * TAU / 12.0
			var v := c + Vector2(cos(a), sin(a)) * r
			if world.h_at(v.x, v.y) > 0.45:
				return v
	return c + Vector2(cos(a0), sin(a0)) * 3.0

func _rainbow() -> MeshInstance3D:
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var bands := [Color(1, 0.2, 0.2), Color(1, 0.6, 0.1), Color(1, 1, 0.2), Color(0.3, 1, 0.3), Color(0.2, 0.6, 1), Color(0.5, 0.3, 1)]
	var R := 34.0; var w := 0.9; var segs := 48
	for b in bands.size():
		var r0 := R - b * w; var r1 := r0 - w
		var c: Color = bands[b]; c.a = 0.35
		for i in segs:
			var a0 := PI * i / segs; var a1 := PI * (i + 1) / segs
			var p := [Vector3(cos(a0) * r0, sin(a0) * r0, 0), Vector3(cos(a1) * r0, sin(a1) * r0, 0), Vector3(cos(a1) * r1, sin(a1) * r1, 0), Vector3(cos(a0) * r1, sin(a0) * r1, 0)]
			for v in [p[0], p[1], p[2], p[0], p[2], p[3]]:
				st.set_color(c); st.add_vertex(v)
	var m := StandardMaterial3D.new(); m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	m.vertex_color_use_as_albedo = true; m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	m.blend_mode = BaseMaterial3D.BLEND_MODE_ADD; m.cull_mode = BaseMaterial3D.CULL_DISABLED
	var mi := MeshInstance3D.new(); mi.mesh = st.commit(); mi.material_override = m
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	return mi

func _ladder() -> Node3D:
	var root := Node3D.new(); root.name = "Escalera"
	var top := Vector3(P("summit_arrive").x - 6.0, 70.0, Terrain.wall_z_south(P("summit_arrive").x - 6.0) + 0.6)
	var rope := CylinderMesh.new(); rope.top_radius = 0.03; rope.bottom_radius = 0.03; rope.height = 70.0
	for x in [-0.3, 0.3]:
		root.add_child(Props.mesh_node(rope, Props.toon(Color(0.7, 0.55, 0.3), false), top + Vector3(x, -35, 0)))
	var rung := BoxMesh.new(); rung.size = Vector3(0.66, 0.05, 0.08)
	for k in 70:
		root.add_child(Props.mesh_node(rung, Props.toon(Color(0.55, 0.38, 0.2), false), top + Vector3(0, -k * 1.0 - 0.5, 0)))
	return root

# ------------------------------------------------------------------ início
func begin(fresh: bool) -> void:
	_restore_world_state()
	var oid := GameState.objective_id()
	if fresh:
		main._place_player(at(P("start")))
		atmo.set_weather("sol", true)
	else:
		var pos: Dictionary = GameState.data.get("pos", {})
		if GameState.objective_index() <= 1 or pos.is_empty():
			main._place_player(_checkpoint_pos())
		elif oid == "navegar":
			main._place_player(at(P("dock")))
			_board()
		else:
			main._place_player(Vector3(float(pos["x"]), float(pos["y"]), float(pos["z"])))
		main.say("bienvenida_vuelta")
	refresh_objective()

func _checkpoint_pos() -> Vector3:
	var i := GameState.objective_index()
	if i <= 2: return at(P("start"))
	if i <= 7: return at(P("isla_land"))
	return at(P("summit_arrive"), 0.5)

func _restore_world_state() -> void:
	var solved: bool = GameState.data["puzzle"]["solved"]
	_update_stones(true)
	rainbow.visible = solved
	wazaca.get_node("Beam").visible = GameState.objective_index() >= 6 or GameState.seen("luz_cima")
	ladder.visible = GameState.flag("escalera", false)
	crystal.visible = GameState.flag("cristal", "") != "tomado"
	player.carrying = GameState.flag("cristal", "") == "tomado"
	atmo.set_storm(player.carrying and not GameState.flag("final", false))
	for id in gallery_nodes:
		gallery_nodes[id].visible = not GameState.data["gallery"].has(id)
	canoe.global_position = Vector3(P("canoe").x, -0.05, P("canoe").y)
	if GameState.objective_index() >= 3:
		var d := P("isla_dock")
		canoe.global_position = Vector3(d.x, -0.05, d.y)

func refresh_objective() -> void:
	if GameState.chapter_done():
		hud.set_objective(Content.t("tbc"))
		hud.target_pos = null
		return
	hud.set_objective(Content.tr_dict(Content.OBJECTIVES[GameState.objective_index()]))
	hud.target_pos = _objective_target()

func _objective_target() -> Variant:
	match GameState.objective_id():
		"hablar_nayara": return at(P("nayara"))
		"subir_curiara": return canoe.global_position
		"navegar": return at(P("isla_dock"))
		"mirador": return at(Terrain.MIRADOR["c"])
		"abuelo": return at(P("abuelo"))
		"enigma": return at(P("stone1"))
		"fin": return at(P("view"))
		"rampa": return at(P("ramp_base")) if player.global_position.y < 20.0 else at(P("summit_arrive"), 70.0 - world.h_at(P("summit_arrive").x, P("summit_arrive").y))
		"cima", "cristales": return at(P("crystals"))
		"wazaca", "despertar": return at(P("wazaca"))
	return null

func _advance(id: String) -> void:
	if GameState.advance(id):
		AudioManager.play_sfx("chime", -6.0)
		refresh_objective()

# ------------------------------------------------------------------ interação
func _candidates() -> Array:
	var c: Array = []
	var oid := GameState.objective_id()
	c.append({"pos": nayara.global_position, "r": 3.2, "label": Content.t("talk") + " Nayara", "act": _talk_nayara})
	c.append({"pos": ramon.global_position, "r": 3.2, "label": Content.t("talk") + " Abuelo Ramón", "act": _talk_ramon})
	if player.state != player.S.CANOE and GameState.objective_index() >= 1 and GameState.objective_index() <= 2:
		c.append({"pos": canoe.global_position, "r": 4.5, "label": Content.t("board"), "act": _board})
	if player.state == player.S.CANOE and canoe.global_position.distance_to(at(P("isla_dock")) * Vector3(1, 0, 1)) < 13.0:
		c.append({"pos": canoe.global_position, "r": 99.0, "label": Content.t("leave"), "act": _leave_canoe})
	if oid == "enigma":
		for i in 3:
			c.append({"pos": stones[i].global_position, "r": 2.6, "label": Content.t("rotate"), "act": _rotate_stone.bind(i)})
	if oid == "cristales" and crystal.visible:
		c.append({"pos": crystal.global_position, "r": 3.0, "label": Content.t("crystal"), "act": _crystal_choice})
	if oid == "despertar":
		c.append({"pos": wazaca_altar.global_position, "r": 4.0, "label": Content.t("altar"), "act": _altar})
	if ladder.visible:
		var top: Vector3 = (ladder.get_child(0) as Node3D).global_position + Vector3(0, 35, 0)
		c.append({"pos": top, "r": 3.0, "label": "⇩", "act": func(): main._place_player(at(P("ramp_base")))})
		c.append({"pos": at(Vector2(top.x, top.z + 2.0)), "r": 3.0, "label": "⇧", "act": func(): main._place_player(at(P("summit_arrive"), 0.5))})
	for g in Content.GALLERY:
		var n: Node3D = gallery_nodes[g["id"]]
		if n.visible:
			c.append({"pos": n.global_position, "r": 2.6 if player.state != player.S.CANOE else 9.0, "label": Content.t("photo") + ": " + Content.tr_dict(g), "act": _photo.bind(g)})
	return c

func _update_interact() -> void:
	interact_target = {}
	if main.state != "play":
		hud.show_prompt("")
		return
	var best := 1e9
	for c in _candidates():
		var p: Vector3 = c["pos"]
		var d := Vector2(p.x - player.global_position.x, p.z - player.global_position.z).length()
		var dy := absf(p.y - player.global_position.y)
		if d < float(c["r"]) and dy < 4.0 and d < best:
			best = d; interact_target = c
	hud.show_prompt(str(interact_target.get("label", "")))

func interact() -> void:
	if interact_target.has("act"):
		var cb: Callable = interact_target["act"]
		cb.call()

func _photo(g: Dictionary) -> void:
	if GameState.add_gallery(g["id"]):
		gallery_nodes[g["id"]].visible = false
		AudioManager.play_sfx("photo", -2.0)
		hud.fade.color = Color(1, 1, 1, 0.8)
		hud.fade_to(0.0, 0.4)
		hud.toast("📷 %s %s" % [Content.t("found"), Content.tr_dict(g)])
		if not GameState.seen("primer_hallazgo"):
			main.say("primer_hallazgo")

func _face(npc: Node3D) -> void:
	var d: Vector3 = player.global_position - npc.global_position
	npc.rotation.y = atan2(-d.x, -d.z)   # -Z (frente do sprite) para o jogador
	var to: Vector3 = npc.global_position - player.global_position
	player.visual.rotation.y = atan2(-to.x, -to.z)

func _talk_nayara() -> void:
	_face(nayara)
	if GameState.is_objective("hablar_nayara"):
		main.say("nayara_intro", func():
			main.decide("nayara", func(i):
				GameState.set_flag("nayaraTrust", "confia" if i == 0 else "recela")
				if i == 0: GameState.data["inventory"]["radio"] = 1
				main.say("nayara_confia" if i == 0 else "nayara_recela", func(): _advance("hablar_nayara"))))
	else:
		var trust: String = GameState.flag("nayaraTrust", "")
		main.say("nayara_again_" + trust if trust != "" else "nayara_again")

func _talk_ramon() -> void:
	_face(ramon)
	if GameState.is_objective("abuelo") or GameState.is_objective("mirador"):
		if GameState.is_objective("mirador"): _advance("mirador")
		main.say("abuelo", func():
			main.decide("permiso_d", func(i):
				GameState.set_flag("permiso", i == 0)
				main.say("abuelo_permiso" if i == 0 else "abuelo_sinpermiso", func():
					_advance("abuelo"))))
	elif GameState.is_objective("enigma"):
		main.say("pista_enigma")
	else:
		main.toast_line("bienvenida_vuelta")

# ------------------------------------------------------------------ curiara
func _board() -> void:
	player.enter_canoe(canoe)
	canoe_yaw = canoe.rotation.y
	if GameState.is_objective("subir_curiara"):
		_advance("subir_curiara")

func _leave_canoe() -> void:
	canoe_speed = 0.0
	player.exit_canoe(at(P("isla_land"), 0.3))
	if GameState.is_objective("navegar"):
		_advance("navegar")
		main.say("isla")

func _canoe_tick(delta: float) -> void:
	var t: float = main.t
	if player.state == player.S.CANOE:
		var inp: Vector2 = player.move_input()
		canoe_yaw -= inp.x * 1.1 * delta
		var target := -inp.y * (6.5 if Input.is_action_pressed("run") or player.running else 4.6)
		canoe_speed = lerpf(canoe_speed, target, 1.0 - exp(-1.5 * delta))
		var fwd := Vector3(-sin(canoe_yaw), 0, -cos(canoe_yaw))
		var pos := canoe.global_position + fwd * canoe_speed * delta
		var flow := Terrain.river_flow(pos.x, pos.z)
		if Terrain.dist_to_river(pos.x, pos.z) < 10.0:
			pos += Vector3(flow.x, 0, flow.y) * 0.9 * delta
		if world.h_at(pos.x, pos.z) < -0.55:
			canoe.global_position = Vector3(pos.x, canoe.global_position.y, pos.z)
		else:
			canoe_speed *= -0.3
		# remo animado
		var oar: Node3D = canoe.get_node("Oar")
		oar.rotation.x = 0.5 + sin(t * 3.0) * 0.5 * clampf(absf(canoe_speed) / 4.0, 0.0, 1.0)
		if absf(canoe_speed) > 1.0 and int(t * 1.5) != int((t - delta) * 1.5):
			AudioManager.play_sfx("splash", -16.0, randf_range(0.8, 1.1))
	canoe.global_position.y = Terrain.WATER_Y - 0.08 + sin(t * 1.8) * 0.05
	canoe.rotation = Vector3(sin(t * 1.3) * 0.02, canoe_yaw, sin(t * 1.7) * 0.03 + canoe_speed * 0.004)

# ------------------------------------------------------------------ enigma
func _rotate_stone(i: int) -> void:
	var st: Array = GameState.data["puzzle"]["stones"]
	st[i] = (int(st[i]) + 1) % 4
	AudioManager.play_sfx("chime", -14.0, 0.6 + i * 0.15)
	_update_stones(false)
	if _stones_ok() and not GameState.data["puzzle"]["solved"]:
		GameState.data["puzzle"]["solved"] = true
		GameState.save_game()
		_puzzle_solved()

func _stones_ok() -> bool:
	for v in GameState.data["puzzle"]["stones"]:
		if int(v) != 0: return false
	return true

func _glow(mesh: MeshInstance3D, amount: float) -> void:
	if mesh == null or mesh.material_override == null:
		return
	var mat := mesh.material_override
	if mat is ShaderMaterial:
		(mat as ShaderMaterial).set_shader_parameter("emission_boost", amount)
	elif mat is StandardMaterial3D:
		var sm := mat as StandardMaterial3D
		sm.emission_enabled = true
		sm.emission = sm.albedo_color
		sm.emission_energy_multiplier = amount

func _update_stones(instant: bool) -> void:
	var st: Array = GameState.data["puzzle"]["stones"]
	for b in stone_beams: b.queue_free()
	stone_beams.clear()
	var lit := true
	for i in 3:
		var s: Node3D = stones[i]
		var tg: Vector2 = stone_targets[i]
		var d := Vector2(tg.x - s.global_position.x, tg.y - s.global_position.z)
		var yaw := atan2(-d.x, -d.y) + int(st[i]) * PI * 0.5
		if instant: s.rotation.y = yaw
		else: create_tween().tween_property(s, "rotation:y", yaw if yaw > s.rotation.y - 0.01 else yaw + TAU, 0.35)
		var glyph: MeshInstance3D = s.get_node("Glyph")
		_glow(glyph, 2.5 if lit else 0.3)
		if lit and int(st[i]) == 0:
			var a := s.global_position + Vector3(0, 1.35, 0)
			var tgt_node: Node3D = stones[i + 1] if i < 2 else altar_m
			var b: MeshInstance3D = Props.beam_between(a, tgt_node.global_position + Vector3(0, 1.35 if i < 2 else 1.0, 0))
			main.add_child(b); stone_beams.append(b)
		else:
			lit = false

func _puzzle_solved() -> void:
	AudioManager.play_sfx("decision", -2.0)
	var up: MeshInstance3D = Props.beam(60.0, 0.25)
	main.add_child(up); up.global_position = altar_m.global_position + Vector3(0, 31, 0)
	stone_beams.append(up)
	rainbow.visible = true
	var from: Transform3D = player.camera.global_transform
	var look := Vector3(Terrain.POZA["c"].x, 30.0, Terrain.POZA["c"].y)
	var to := Transform3D(Basis(), at(P("view"), 6.0)).looking_at(look, Vector3.UP)
	await main.cinematic(from, to, 3.0)
	main.say("enigma_ok", func():
		main.end_cinematic()
		_advance("enigma"))

# ------------------------------------------------------------------ cristal / altar / finais
func _crystal_choice() -> void:
	main.decide("cristal_d", func(i):
		if i == 0:
			GameState.set_flag("cristal", "tomado")
			GameState.data["inventory"]["cristal"] = 1
			crystal.visible = false
			player.carrying = true
			atmo.set_storm(true)
			main.toast(Content.t("storm"))
			main.say("cristal_tomado", func(): _advance("cristales"))
		else:
			GameState.set_flag("cristal", "respetado")
			AudioManager.play_sfx("photo", -2.0)
			main.say("cristal_respetado", func(): _advance("cristales")))

func _is_sun() -> bool:
	return atmo.weather == "sol" and not atmo.storm

func _altar() -> void:
	if GameState.flag("cristal", "") == "tomado":
		main.decide("altar_cristal", func(i): _awaken("colocar" if i == 0 else "quedar"))
	elif not _is_sun():
		if altar_wait < 0.0:
			main.say("altar_espera")
			altar_wait = randf_range(6.0, 16.0)
	else:
		main.decide("altar_sol", func(i): _awaken("sol" if i == 0 else "tocar"))

func _awaken(kind: String) -> void:
	GameState.set_flag("altar", kind)
	if kind == "colocar":
		GameState.data["inventory"]["cristal"] = 0
		player.carrying = false
		var c: Node3D = Props.crystal(Color(1.0, 0.85, 0.5), 0.8)
		main.add_child(c); c.global_position = wazaca_altar.global_position + Vector3(0, 0.95, 0)
	var glyphs: MeshInstance3D = wazaca_altar.get_node("Glyphs")
	_glow(glyphs, 3.0)
	AudioManager.play_sfx("decision", 0.0)
	var F := func(k: String, d: Variant = null) -> Variant: return GameState.flag(k, d)
	var w_min := 1.0 + (2.0 if F.call("mineros_alerta", false) else 0.0) + (1.5 if F.call("nayaraTrust", "") == "recela" else 0.0)
	var w_cri := 1.0 + (2.0 if F.call("cristal", "") == "tomado" else 0.0) + (1.5 if F.call("permiso", null) == false else 0.0) + (1.0 if kind == "quedar" or kind == "tocar" else 0.0)
	var w_voz := 1.0 + (1.5 if F.call("permiso", null) == true else 0.0) + (1.0 if F.call("nayaraTrust", "") == "confia" else 0.0) + (0.5 if F.call("montiel", "") == "aliada" else 0.0)
	var r := randf() * (w_min + w_cri + w_voz)
	var variant := "mineros" if r < w_min else ("criatura" if r < w_min + w_cri else "voz")
	GameState.set_flag("final", variant)
	GameState.save_game()
	var W := wazaca.global_position
	var away: Vector3 = (player.global_position - W).normalized()
	if variant == "mineros":
		heli.visible = true
		heli.global_position = W + Vector3(0, 30, 60)
		heli.look_at(player.global_position, Vector3.UP)
		create_tween().tween_property(heli, "global_position", W + Vector3(-6, 16, 22), 5.0).set_trans(Tween.TRANS_SINE)
	elif variant == "criatura":
		creature.visible = true
		creature.global_position = Vector3(W.x - 10, 20, -110)
		create_tween().tween_property(creature, "global_position", Vector3(W.x - 10, 95, -112), 5.0).set_trans(Tween.TRANS_SINE)
	else:
		AudioManager.play_sfx("static", 0.0)
	var from: Transform3D = player.camera.global_transform
	var cam_pos: Vector3 = player.global_position + away * 16.0 + Vector3(0, 9, 0)
	var look := W + Vector3(0, 25 if variant != "criatura" else 45, 0)
	var to := Transform3D(Basis(), cam_pos).looking_at(look, Vector3.UP)
	await main.cinematic(from, to, 5.0)
	main.say("final_" + variant, func(): _cliffhanger(variant))

func _cliffhanger(variant: String) -> void:
	_advance("despertar")
	GameState.export_for_next_chapter()
	main.end_cinematic()
	main.state = "end"
	Input.mouse_mode = Input.MOUSE_MODE_VISIBLE
	var extra := ""
	if randf() < 0.4:
		if variant != "criatura":
			extra = "Y entre las nubes, algo enorme abre un ojo dorado…" if GameState.lang == "es" else "E entre as nuvens, algo enorme abre um olho dourado…"
		else:
			extra = "A lo lejos, un rotor corta la niebla." if GameState.lang == "es" else "Ao longe, um rotor corta a neblina."
	hud.show_end(Content.tr_dict(Content.ENDINGS[variant]), extra)

# ------------------------------------------------------------------ gatilhos
func _beat(key: String, cb := Callable()) -> bool:
	if GameState.seen(key) or main.state != "play":
		return false
	main.say(key, cb)
	return true

func _near(v: Vector2, r: float) -> bool:
	return Vector2(player.global_position.x - v.x, player.global_position.z - v.y).length() < r

func tick(delta: float) -> void:
	_canoe_tick(delta)
	if main.state == "menu":
		return
	elapsed += delta
	_update_interact()
	_animate(delta)
	if main.state != "play":
		return
	var oid := GameState.objective_id()
	var pp: Vector3 = player.global_position
	if GameState.objective_index() <= 1 and elapsed > 14.0 and not GameState.seen("luz_cima") and _beat("luz_cima"):
		wazaca.get_node("Beam").visible = true
	if oid == "navegar":
		if not GameState.seen("curiara_sale") and canoe.global_position.distance_to(Vector3(P("dock").x, 0, P("dock").y)) > 30.0:
			_beat("curiara_sale")
		elif GameState.seen("curiara_sale") and not GameState.seen("canon") and canoe.global_position.z < 30.0:
			_beat("canon", func():
				main.decide("montiel_d", func(i):
					GameState.set_flag("montiel", "aliada" if i == 0 else "duda")
					if i == 0: GameState.set_flag("mineros_alerta", true)
					main.say("montiel_aliada" if i == 0 else "montiel_duda")))
	if oid == "mirador" and _near(Terrain.MIRADOR["c"], 18.0):
		_advance("mirador"); main.say("mirador_llega")
	if oid == "enigma" and _near(P("stone1"), 25.0):
		puzzle_time += delta
		if puzzle_time > 50.0: _beat("pista_enigma")
	if oid == "fin" and _near(P("view"), 7.0):
		main.say("post_enigma", func():
			wazaca.get_node("Beam").visible = true
			if not GameState.seen("luz_cima"): main.say("luz_cima")
			_advance("fin"))
	if oid == "rampa":
		if _near(P("ramp_base"), 10.0): _beat("rampa_base")
		if pp.y > 66.0 and Terrain.on_summit(pp.x, pp.z, pp.y):
			_advance("rampa")
			GameState.set_flag("escalera", true); ladder.visible = true
			main.say("cima_llega", func():
				if GameState.flag("nayaraTrust", "") == "confia":
					get_tree().create_timer(6.0).timeout.connect(func(): AudioManager.play_sfx("static", -6.0); main.say("radio_nayara_cima"))
				elif GameState.flag("montiel", "") == "aliada" or randf() < 0.4:
					get_tree().create_timer(9.0).timeout.connect(func(): AudioManager.play_sfx("static", -6.0); main.say("radio_montiel_cima")))
	if oid == "cima" and _near(P("crystals"), 14.0):
		_advance("cima")
	if oid == "wazaca" and _near(P("wazaca"), 13.0):
		_advance("wazaca"); main.say("wazaca_llega")
	if altar_wait > 0.0:
		altar_wait -= delta
		if altar_wait <= 0.0:
			atmo.set_weather("sol")
			altar_wait = -1.0
			main.toast(Content.t("weather_sol"))
	_weather(delta, pp)
	_creature(delta)
	save_t += delta
	if save_t > 8.0:
		save_t = 0.0; save_position()
	if oid == "subir_curiara" or oid == "rampa":
		hud.target_pos = _objective_target()

func _weather(delta: float, pp: Vector3) -> void:
	var summit: bool = Terrain.on_summit(pp.x, pp.z, pp.y)
	if summit != summit_was:
		summit_was = summit
		weather_t = 0.0
	if atmo.storm or altar_wait > 0.0:
		return
	weather_t -= delta
	if weather_t > 0.0:
		return
	var w := "sol"
	if summit:
		var permiso: Variant = GameState.flag("permiso", null)
		var r := randf()
		if permiso == true: w = "sol" if r < 0.45 else ("nublado" if r < 0.8 else "niebla")
		else: w = "niebla" if r < 0.6 else ("nublado" if r < 0.85 else "sol")
		weather_t = randf_range(35.0, 70.0)
	else:
		var r2 := randf()
		w = "sol" if r2 < 0.6 else ("nublado" if r2 < 0.82 else "lluvia")
		weather_t = randf_range(60.0, 120.0)
	if w != atmo.weather:
		atmo.set_weather(w)
		main.toast(Content.t("weather_" + w))
	wisps.visible = summit and GameState.flag("permiso", null) == true and w != "sol"

func _creature(delta: float) -> void:
	if GameState.flag("final", false):
		return
	creature_t -= delta
	if creature_t > 0.0:
		return
	if creature_on:
		creature.visible = false; creature_on = false
		creature_t = randf_range(90.0, 240.0)
	elif randf() < (0.7 if GameState.flag("permiso", null) == false else 0.45) or not GameState.seen("criatura_vista"):
		creature.visible = true; creature_on = true
		creature.global_position = Vector3(randf_range(-60, 80), 110.0, -150.0)
		creature_t = 22.0
		get_tree().create_timer(6.0).timeout.connect(func(): if creature.visible: _beat("criatura_vista"))
	else:
		creature_t = randf_range(60.0, 180.0)

func _animate(delta: float) -> void:
	var t: float = main.t
	for id in gallery_nodes:
		var n: Node3D = gallery_nodes[id]
		if n.visible:
			n.get_node("Mote").position.y = 1.4 + sin(t * 2.0 + n.position.x) * 0.15
	for npc: Node3D in [nayara, ramon]:
		var b: Node3D = npc.get_node_or_null("Body")
		if b: b.position.y = sin(t * 1.6 + npc.position.x) * 0.012
		var hm: Node3D = npc.get_node_or_null("HeadMarker")
		if hm:
			hm.set("is_dialogue_open", main.state != "play")
	# Krim e Lucha brincam de pega-pega em volta do ponto inicial; o Kai acompanha; aves vigias se mexem
	var k := 0
	for e: Node3D in extras:
		var eb: Node3D = e.get_node_or_null("Body")
		if e.has_meta("is_bird"):
			if eb:
				eb.position.y = absf(sin(t * 2.6 + float(k) * 1.4)) * 0.04
				eb.rotation.y = sin(t * 1.1 + float(k)) * 0.35
			k += 1
			continue
		if not e.has_meta("home"):
			continue
		var home: Vector3 = e.get_meta("home")
		var ph := t * 0.55 + float(k) * 2.1
		var r := 1.6 + 0.4 * sin(t * 0.3 + k)
		var np := home + Vector3(cos(ph) * r, 0.0, sin(ph) * r)
		np.y = world.h_at(np.x, np.z)
		var vel := (np - e.position) / maxf(delta, 0.001)
		if vel.length() > 0.05:
			e.rotation.y = atan2(-vel.x, -vel.z)
		e.position = np
		if eb:
			var spd := Vector2(vel.x, vel.z).length()
			if eb.has_method("set_speed"):
				eb.call("set_speed", spd)
		k += 1
	if heli.visible:
		heli.get_node("Rotor").rotation.y += delta * 25.0
	if creature_on and not GameState.flag("final", false):
		creature.global_position += Vector3(sin(t * 0.2) * 4.0, sin(t * 0.5) * 0.6, 0) * delta
	crystal.rotation.y += delta * 0.4

func save_position() -> void:
	if player == null:
		return
	var p: Vector3 = player.global_position
	if player.state == player.S.SWIM or player.state == player.S.CLIMB:
		p = player.last_safe
	GameState.data["pos"] = {"x": p.x, "y": p.y + 0.2, "z": p.z}
	GameState.save_game()
