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
	"sander": [1.75, 348, 16, "human"], "nayara": [1.64, 348, 16, "human"], "ramon": [1.60, 348, 16, "human"],
	"luna": [1.62, 348, 16, "human"], "montiel": [1.68, 348, 16, "human"], "ernesto": [1.74, 348, 16, "human"],
	"caiman": [1.76, 348, 16, "human"], "gringo": [1.58, 348, 16, "human"], "dona_barbara": [1.70, 348, 16, "human"],
	"krim": [1.28, 262, 16, "human"], "sabio": [1.25, 262, 16, "human"],  # sabio = Bei, o menino sábio
	"lucha": [1.50, 348, 16, "human"],   # 1,20 m de corpo + cocar
	"kai": [0.70, 200, 12, "animal"], "capibara": [0.48, 170, 12, "animal"],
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
	sprite = Sprite3D.new()
	sprite.name = "Sprite"
	sprite.texture = load(path)
	sprite.hframes = 4
	sprite.vframes = 3
	sprite.billboard = BaseMaterial3D.BILLBOARD_FIXED_Y
	sprite.alpha_cut = SpriteBase3D.ALPHA_CUT_DISCARD
	sprite.alpha_scissor_threshold = 0.5
	sprite.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS
	sprite.shaded = false   # pintura já tem luz própria; sem contraluz escuro
	sprite.double_sided = true
	sprite.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	var cell_h: float = 384.0 if kind == "human" else 256.0
	sprite.pixel_size = float(info[0]) / float(info[1])
	sprite.centered = true
	sprite.offset = Vector2(0, cell_h * 0.5 - float(info[2]))   # pés em y = 0
	add_child(sprite)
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
		land_t = 0.18

func force(state: String) -> void:
	current = state
	anim_t = 0.0
	if state == "land":
		land_t = 0.18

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
	match current:
		"locomotion":
			if speed > 0.25:
				anim_t += delta * clampf(speed * 2.4, 4.0, 13.0)
				col = int(anim_t) % 4
			else:
				anim_t = 0.0
				bob_t += delta
				if kind == "bird":
					col = 1 if fmod(bob_t, 3.0) > 2.8 else 0   # pulinho de vez em quando
		"jump", "fall":
			col = 2
		"swim":
			anim_t += delta * 5.0
			col = int(anim_t) % 4
			y = -0.95   # só o tronco fora d'água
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
	sprite.frame = row * 4 + col
	sprite.flip_h = flip
	sprite.position.y = y
