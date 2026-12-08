extends Node
## Ferramenta de desenvolvimento: captura de telas automática.
## Uso: godot --path . -- --shot=/tmp/a.png --mode=play --pos=x,z --yaw=0.5 --pitch=-0.2 --dist=5 --obj=3 --frames=90
## (não é usada no jogo normal; só age se --shot for passado)

var args := {}
var frames := 90
var main

func _ready() -> void:
	for a in OS.get_cmdline_user_args():
		if a.begins_with("--") and "=" in a:
			var kv := a.substr(2).split("=", true, 1)
			args[kv[0]] = kv[1]
	if not args.has("shot"):
		queue_free(); return
	main = get_parent()
	frames = int(args.get("frames", "90"))
	await get_tree().process_frame
	await get_tree().process_frame
	if args.get("mode", "menu") != "menu":
		if args.has("obj"):
			GameState.new_game_data()
			GameState.data["objective"] = int(args["obj"])
			for kv in str(args.get("flags", "")).split(";", false):
				var p := kv.split(":")
				GameState.data["flags"][p[0]] = p[1] == "true" if p[1] in ["true", "false"] else p[1]
		main.hud._close_title()
		main._start_play()
		main.story._restore_world_state()
		main.story.refresh_objective()
		if args.has("pos"):
			var xz := str(args["pos"]).split(",")
			var v := Vector3(float(xz[0]), 0, float(xz[1]))
			if xz.size() > 2: v = Vector3(float(xz[0]), float(xz[1]), float(xz[2]))
			main._place_player(v)
			if xz.size() > 2: main.player.global_position = v
		var pl = main.player
		pl.cam_yaw = float(args.get("yaw", "0")); pl.cam_pitch = float(args.get("pitch", "-0.2"))
		pl.yaw_node.rotation.y = pl.cam_yaw; pl.pitch_node.rotation.x = pl.cam_pitch
		pl.cam_dist = float(args.get("dist", "4.6")); pl.spring.spring_length = pl.cam_dist
		pl.visual.rotation.y = float(args.get("face", str(pl.cam_yaw + PI)))
		if args.has("weather"): main.atmo.set_weather(args["weather"], true)
		if args.get("canoe", "") == "1": main.story._board()
		if args.has("anim"): pl.visual.play(args["anim"])
		if args.has("say"): main.say(args["say"])
		if args.has("choice"): main.decide(args["choice"], func(_i): pass)
		if args.get("free", "") == "1":
			var cam: Camera3D = main.cine_cam
			var cp := str(args["campos"]).split(","); var cl := str(args["camlook"]).split(",")
			cam.global_position = Vector3(float(cp[0]), float(cp[1]), float(cp[2]))
			cam.look_at(Vector3(float(cl[0]), float(cl[1]), float(cl[2])))
			cam.make_current(); main.state = "cine"
			main.hud.set_hud_visible(args.get("hud", "0") == "1")
		if args.get("touch", "") == "1":
			main.hud.touch.visible = true
		if args.has("kit"):
			var kit: Node = main.get_node_or_null("FieldKit")
			if kit and kit.has_method("demo"):
				kit.call("demo", str(args["kit"]))
	for i in frames:
		await get_tree().process_frame
	var img := get_viewport().get_texture().get_image()
	if img:
		img.save_png(args["shot"])
		print("SHOT saved ", args["shot"])
	else:
		print("SHOT skipped (headless)")
	get_tree().quit()
