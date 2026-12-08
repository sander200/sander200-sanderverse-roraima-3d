class_name SpriteCharacter
extends Node3D
## Personagem 2D pintado (billboard) no mundo 3D — substitui o CharacterVisual (.glb).
## Folha 4x3: linhas = frente / costas / perfil esquerdo (espelha para a direita);
## coluna 0 = parado, colunas 0-3 = ciclo de caminhada.
## A "frente" do personagem é o -Z deste nó (mesma convenção do CharacterVisual),
## então Player/Story continuam girando rotation.y como antes.
## API compatível: setup(), play(), force(), set_speed(), set_emission(), current.

## id → [altura no mundo (m) da figura desenhada, altura da figura em px na folha, pés (px de margem), tipo]
const DB := {
	"sander": [1.75, 348, 22, "human"], "nayara": [1.64, 348, 22, "human"], "ramon": [1.60, 348, 22, "human"],
	"luna": [1.62, 348, 22, "human"], "montiel": [1.68, 348, 22, "human"], "ernesto": [1.74, 348, 22, "human"],
	"caiman": [1.76, 348, 22, "human"], "gringo": [1.58, 348, 22, "human"], "dona_barbara": [1.70, 348, 22, "human"],
	"krim": [1.28, 262, 20, "human"], "sabio": [1.25, 262, 20, "human"],  # sabio = Bei, o menino sábio
	"lucha": [1.50, 348, 22, "human"],   # 1,20 m de corpo + cocar
	"kai": [0.70, 200, 15, "animal"], "capibara": [0.48, 170, 14, "animal"],
	"calopsita": [0.30, 170, 12, "bird"], "calopsita_cinza": [0.30, 170, 12, "bird"], "paloma": [0.28, 170, 12, "bird"],
}

@export var sprite_id := "sander"
var model_path := ""          # ignorado (compatibilidade com CharacterVisual)
var current := "locomotion"
var sprite: Sprite3D
var kind := "human"
var speed := 0.0
var anim_t := 0.0
var land_t := 0.0
var bob_t := 0.0
var flying := false
var _cam_override: Camera3D

var _tex_main: Texture2D
var _tex_swim: Texture2D
var _tex_actions: Texture2D

func _ready() -> void:
	if sprite == null:
		setup()

func setup(id := "") -> void:
	if id != "":
		sprite_id = id
	if sprite != null:
		sprite.queue_free()
	var info: Array = DB.get(sprite_id, DB["sander"])
	kind = info[3]
	var path := "res://assets/sprites/%s-sheet.png" % sprite_id
	_tex_main = load(path)
	if sprite_id in ["sander", "ramon", "luna", "nayara", "montiel", "ernesto", "caiman"]:
		var swim_path := "res://assets/sprites/%s-swim.png" % sprite_id
		var act_path := "res://assets/sprites/%s-actions.png" % sprite_id
		_tex_swim = load(swim_path) if ResourceLoader.exists(swim_path) else _tex_main
		_tex_actions = load(act_path) if ResourceLoader.exists(act_path) else _tex_main
	else:
		_tex_swim = _tex_main
		_tex_actions = _tex_main
	sprite = Sprite3D.new()
	sprite.name = "Sprite"
	sprite.texture = _tex_main
	sprite.hframes = 4
	sprite.vframes = 3
	sprite.billboard = BaseMaterial3D.BILLBOARD_FIXED_Y
	sprite.alpha_cut = SpriteBase3D.ALPHA_CUT_DISCARD
	sprite.alpha_scissor_threshold = 0.45
	sprite.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS
	sprite.shaded = false   # preserva identidade oficial com tom quente integrado ao fim de tarde
	sprite.modulate = Color(1.0, 0.98, 0.94, 1.0)
	sprite.double_sided = true
	sprite.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	var cell_h: float = 384.0 if kind == "human" else 256.0
	sprite.pixel_size = float(info[0]) / float(info[1])
	sprite.centered = true
	sprite.offset = Vector2(0, cell_h * 0.5 - float(info[2]))   # pés ancorados no solo (y = 0) sem flutuar
	add_child(sprite)

	# Sombra de contato firme sob os pés (Seção 6 — evita aparência de flutuação)
	if get_node_or_null("ContactShadow") == null:
		var contact_shadow := MeshInstance3D.new()
		contact_shadow.name = "ContactShadow"
		var disc := CylinderMesh.new()
		disc.top_radius = float(info[0]) * 0.24
		disc.bottom_radius = float(info[0]) * 0.24
		disc.height = 0.008
		disc.radial_segments = 18
		var smat := StandardMaterial3D.new()
		smat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
		smat.albedo_color = Color(0.04, 0.05, 0.03, 0.58)
		smat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		disc.material = smat
		contact_shadow.mesh = disc
		contact_shadow.position = Vector3(0.0, 0.012, 0.0)
		contact_shadow.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		add_child(contact_shadow)

	_update_frame(0.0)

func set_camera(c: Camera3D) -> void:
	_cam_override = c

func set_speed(v: float) -> void:
	speed = v

func set_emission(_v: float) -> void:
	pass

func play(state: String) -> void:
	if state == current:
		return
	current = state
	if state == "land":
		land_t = 0.22

func force(state: String) -> void:
	current = state
	anim_t = 0.0
	if state == "land":
		land_t = 0.22

func _process(delta: float) -> void:
	if sprite == null:
		return
	if land_t > 0.0:
		land_t -= delta
		if land_t <= 0.0 and current == "land":
			current = "locomotion"
	_update_frame(delta)

func _update_frame(delta: float) -> void:
	var cam: Camera3D = _cam_override
	if cam == null and is_inside_tree():
		cam = get_viewport().get_camera_3d()
	var row := 0
	var flip := false
	if cam:
		var fwd := -global_transform.basis.z
		fwd.y = 0.0
		var to_cam := cam.global_position - global_position
		to_cam.y = 0.0
		if fwd.length_squared() > 1e-6 and to_cam.length_squared() > 1e-6:
			fwd = fwd.normalized(); to_cam = to_cam.normalized()
			var ang := acos(clampf(fwd.dot(to_cam), -1.0, 1.0))
			if ang < PI * 0.3:
				row = 0
			elif ang > PI * 0.7:
				row = 1
			else:
				row = 2
				# perfil desenhado olhando para a esquerda da tela; espelha se olha para a direita
				flip = fwd.dot(cam.global_transform.basis.x) > 0.0
	var col := 0
	var y := 0.0
	var target_tex: Texture2D = _tex_main
	var has_act := sprite_id in ["sander", "ramon", "luna", "nayara", "montiel", "ernesto", "caiman"] and _tex_actions != null
	match current:
		"locomotion":
			if speed > 0.15:
				var rate := 10.5 if speed > 5.0 else 7.8
				anim_t += delta * rate
				if sprite_id in ["sander", "luna", "ernesto"] and speed > 5.0 and row != 1 and _tex_actions != null:
					target_tex = _tex_actions
					row = 2
					col = int(anim_t) % 2
				else:
					col = int(anim_t) % 4
			else:
				anim_t = 0.0
				col = 0
				bob_t += delta
				if kind == "bird":
					col = 1 if fmod(bob_t, 3.0) > 2.8 else 0   # pulinho de vez em quando
		"jump":
			if has_act:
				target_tex = _tex_actions
				row = 0; col = 1
			else:
				col = 2
		"fall":
			if has_act:
				target_tex = _tex_actions
				row = 0; col = 2
			else:
				col = 2
		"land":
			if has_act:
				target_tex = _tex_actions
				row = 0; col = 3
				y = -0.05
			else:
				col = 0
		"pickup", "interact":
			if has_act:
				target_tex = _tex_actions
				anim_t += delta * 3.5
				row = 1; col = clampi(int(anim_t), 0, 3)
			else:
				col = 0
		"talk":
			if sprite_id in ["ramon", "luna", "nayara", "montiel", "ernesto", "caiman"] and _tex_actions != null:
				target_tex = _tex_actions
				anim_t += delta * 1.8
				row = 2; col = 2 if sprite_id == "luna" else (int(anim_t) % 3)
				flip = false
			else:
				col = 0
		"crouch":
			if has_act:
				target_tex = _tex_actions
				row = 2; col = 3
				y = -0.06
			else:
				col = 0
		"strike":
			if has_act:
				target_tex = _tex_actions
				row = 1
				col = 0
			else:
				col = 2
			y = 0.02
		"swim":
			if sprite_id in ["sander", "ramon", "luna", "montiel", "ernesto", "caiman"] and _tex_swim != null:
				target_tex = _tex_swim
			anim_t += delta * 5.2
			col = int(anim_t) % 4
			y = -0.52   # nado horizontal alinhado à superfície da água
		"climb":
			row = 1; flip = false
			anim_t += delta * maxf(speed, 1.0) * 4.0
			col = int(anim_t) % 4
		"fly":
			anim_t += delta * 10.0
			col = 2 + int(anim_t) % 2
		"sit_paddle":
			col = 0; y = -0.35
		_:
			col = 0
	if kind == "bird" and flying:
		anim_t += delta * 10.0
		col = 2 + int(anim_t) % 2
	if sprite.texture != target_tex and target_tex != null:
		sprite.texture = target_tex
	sprite.frame = row * 4 + col
	sprite.flip_h = flip
	sprite.position.y = y
