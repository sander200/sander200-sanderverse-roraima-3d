extends Node3D
## Vitrine do personagem (ferramenta): luz neutra de estúdio, gira o modelo,
## e gera retratos para os diálogos (assets/ui/portrait_*.png).
## godot --path . res://scenes/tools/Showcase.tscn -- --out=/tmp/x.png --anim=idle --yaw=0.4 --gamma=1 --cam=full|face|portrait

func _ready() -> void:
	var args := {}
	for a in OS.get_cmdline_user_args():
		if a.begins_with("--") and "=" in a:
			var kv := a.substr(2).split("=", true, 1); args[kv[0]] = kv[1]
	var env := Environment.new()
	env.background_mode = Environment.BG_COLOR
	env.background_color = Color(0.86, 0.9, 0.95) if args.get("bg", "") != "clear" else Color(0, 0, 0, 0)
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = Color(0.75, 0.8, 0.9); env.ambient_light_energy = 0.7
	env.tonemap_mode = Environment.TONE_MAPPER_FILMIC; env.tonemap_white = 6.0
	var we := WorldEnvironment.new(); we.environment = env; add_child(we)
	var sun := DirectionalLight3D.new(); sun.rotation_degrees = Vector3(-35, 30, 0); sun.light_energy = 1.3
	sun.shadow_enabled = true; sun.light_color = Color(1.0, 0.95, 0.88); add_child(sun)
	var floor := MeshInstance3D.new(); var pm := PlaneMesh.new(); pm.size = Vector2(8, 8); floor.mesh = pm
	var fm := StandardMaterial3D.new(); fm.albedo_color = Color(0.85, 0.85, 0.85); floor.material_override = fm
	if args.get("bg", "") != "clear": add_child(floor)
	var cv := CharacterVisual.new()
	cv.model_path = args.get("model", "res://assets/characters/sander_hd.glb")
	add_child(cv); cv.setup()
	cv.rotation.y = float(args.get("yaw", "0")) + PI  # visual olha para -Z; câmera em +Z
	for m in cv.toon_materials:
		m.set_shader_parameter("vertex_color_gamma", float(args.get("gamma", "0.85")))
	if args.has("anim"): cv.force(args["anim"])
	if args.has("time") and cv.tree:
		cv.tree.advance(float(args["time"]))
	var cam := Camera3D.new(); add_child(cam)
	match args.get("cam", "full"):
		"face": cam.position = Vector3(0, 1.57, 0.95); cam.fov = 24; cam.look_at(Vector3(0, 1.56, 0))
		"portrait": cam.position = Vector3(0.18, 1.6, 1.1); cam.fov = 26; cam.look_at(Vector3(0, 1.55, 0))
		_: cam.position = Vector3(0, 1.0, 3.6); cam.fov = 35; cam.look_at(Vector3(0, 0.85, 0))
	cam.make_current()
	if args.get("bg", "") == "clear":
		get_viewport().transparent_bg = true
	for i in int(args.get("frames", "20")):
		await get_tree().process_frame
	var img := get_viewport().get_texture().get_image()
	if args.has("out"):
		img.save_png(args["out"]); print("SHOT ", args["out"])
	get_tree().quit()
