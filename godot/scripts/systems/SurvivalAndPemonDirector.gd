extends Node
## Diretor de Sobrevivência, Minitarefas Pemón em Tempo Real, 3 Vidas, 4 Níveis,
## Fome + Frutas (Banana, Manga, Abacate), 3 Lesões de Cobras, Disparos Garimpeiros,
## Conjuros de Doña Bárbara e Idioma Sincronizado (es-VE / pt-BR / en-US).

signal noise_emitted(origin: Vector3, radius: float)
signal player_respawned(level_index: int, checkpoint_pos: Vector3, lives_left: int)
signal gunshot_heard(origin: Vector3)

const SCENE_ZARANDA := preload("res://scenes/minitasks/MiniTask_Zaranda.tscn")
const SCENE_STRING := preload("res://scenes/minitasks/MiniTask_StringSeal.tscn")
const SCENE_BLOWGUN := preload("res://scenes/minitasks/MiniTask_Blowgun.tscn")
const SCENE_TIPITI := preload("res://scenes/minitasks/MiniTask_Tipiti.tscn")

@export var world_seed: int = 20260417
@export var lang_code: String = "es-VE"

var lives: int = 3
var current_level: int = 1
var rpg_xp: int = 0
var rpg_skill_level: int = 1
var hunger: float = 100.0
var hp: float = 100.0
var injuries: Array[String] = [] # até 3 lesões: "mapanare", "cascabel", "cuaima"
var inventory: Dictionary = {
	"dardos": 3,
	"humo": 2,
	"antiveneno": 1,
	"banana": 1,
	"manga": 1,
	"abacate": 1,
}

# Checkpoints da metade de cada nível (ao morrer retorna à metade do nível anterior)
var level_midpoints: Array[Vector3] = [
	Vector3(-24.0, 2.0, 416.0),
	Vector3(-42.0, 2.5, 372.0),
	Vector3(68.0, 3.0, -118.0),
	Vector3(102.0, 24.0, -152.0),
]

var _used_tasks: Array[String] = []
var _active_task_layer: CanvasLayer = null
var _gunshot_player: AudioStreamPlayer = null
var _gunshot_gen: AudioStreamGenerator = null
var curiara_timer_left: float = 115.0
var curiara_timer_active: bool = false

func _ready() -> void:
	_setup_gunshot_audio()

func _setup_gunshot_audio() -> void:
	_gunshot_player = AudioStreamPlayer.new()
	_gunshot_player.name = "GarimpeiroGunshotSFX"
	_gunshot_gen = AudioStreamGenerator.new()
	_gunshot_gen.mix_rate = 22050.0
	_gunshot_gen.buffer_length = 0.25
	_gunshot_player.stream = _gunshot_gen
	add_child(_gunshot_player)

func play_garimpeiro_gunshot(origin: Vector3) -> void:
	gunshot_heard.emit(origin)
	if _gunshot_player == null:
		return
	_gunshot_player.play()
	var pb := _gunshot_player.get_stream_playback() as AudioStreamGeneratorPlayback
	if pb == null:
		return
	var frames := mini(pb.get_frames_available(), 3200)
	for i in range(frames):
		var env := exp(-float(i) / 420.0)
		var sample := (randf() * 2.0 - 1.0) * env * 0.72 + sin(float(i) * 0.08) * env * 0.35
		pb.push_frame(Vector2(sample, sample))

## IA Não-Repetitiva: instancia uma das 4 cenas CanvasLayer sem pausar a cena 3D.
func launch_random_pemon_minitask(is_curse: bool = false) -> void:
	if _active_task_layer != null:
		return
	var pool: Array[String] = ["zaranda", "string_seal", "blowgun", "tipiti"]
	var remaining: Array[String] = []
	for t in pool:
		if not _used_tasks.has(t):
			remaining.append(t)
	if remaining.is_empty():
		_used_tasks.clear()
		remaining = pool.duplicate()

	var chosen: String = remaining[randi() % remaining.size()]
	_used_tasks.append(chosen)

	var packed: PackedScene = SCENE_ZARANDA
	match chosen:
		"string_seal": packed = SCENE_STRING
		"blowgun": packed = SCENE_BLOWGUN
		"tipiti": packed = SCENE_TIPITI

	var layer := packed.instantiate() as CanvasLayer
	layer.set("skill_level", rpg_skill_level)
	layer.set("lang_code", lang_code)
	layer.connect("task_completed", Callable(self, "_on_minitask_completed").bind(chosen, is_curse))
	add_child(layer)
	_active_task_layer = layer

func _on_minitask_completed(success: bool, quality: float, task_id: String, is_curse: bool) -> void:
	_active_task_layer = null
	if success:
		var gained := int(round(35.0 + quality * 45.0))
		rpg_xp += gained
		rpg_skill_level = 1 + int(rpg_xp / 100)
		inventory["dardos"] = int(inventory.get("dardos", 0)) + 2
		if is_curse or task_id == "tipiti":
			inventory["antiveneno"] = int(inventory.get("antiveneno", 0)) + 1
	else:
		# Falha com consequência: emite raio acústico revelando o jogador aos inimigos próximos
		noise_emitted.emit(Vector3.ZERO, 36.0 if is_curse else 28.0)

func eat_fruit() -> bool:
	for k in ["abacate", "manga", "banana"]:
		if int(inventory.get(k, 0)) > 0:
			inventory[k] = int(inventory[k]) - 1
			var gain := 44.0 if k == "abacate" else (32.0 if k == "manga" else 26.0)
			hunger = minf(100.0, hunger + gain)
			hp = minf(100.0, hp + 12.0)
			return true
	return false

func inflict_snake_injury(species: String) -> void:
	if not injuries.has(species) and injuries.size() < 3:
		injuries.append(species)
	apply_damage(14.0)

func cure_snake_injuries() -> bool:
	if int(inventory.get("antiveneno", 0)) <= 0 or injuries.is_empty():
		return false
	inventory["antiveneno"] = int(inventory["antiveneno"]) - 1
	injuries.clear()
	hp = minf(100.0, hp + 22.0)
	return true

func apply_damage(amount: float) -> void:
	hp = maxf(0.0, hp - amount)
	if hp <= 0.0:
		_handle_player_death()

func _handle_player_death() -> void:
	lives = maxi(0, lives - 1)
	if lives <= 0:
		lives = 3
		current_level = 1
	else:
		current_level = maxi(1, current_level - 1)
	hp = 100.0
	hunger = maxf(60.0, hunger)
	injuries.clear()
	var cp := level_midpoints[clampi(current_level - 1, 0, level_midpoints.size() - 1)]
	player_respawned.emit(current_level, cp, lives)

func _process(delta: float) -> void:
	hunger = maxf(0.0, hunger - delta * 0.48)
	if hunger <= 0.0:
		apply_damage(delta * 2.2)
	if injuries.has("mapanare"):
		apply_damage(delta * 1.1)
	if curiara_timer_active:
		curiara_timer_left = maxf(0.0, curiara_timer_left - delta)

func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventKey and event.pressed and not event.echo:
		if event.keycode == KEY_T:
			launch_random_pemon_minitask(false)
		elif event.keycode == KEY_2:
			eat_fruit()
		elif event.keycode == KEY_3:
			cure_snake_injuries()
