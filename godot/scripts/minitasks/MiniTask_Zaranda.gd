extends CanvasLayer
## Minitarefa Pemón: Zaranda (Giro Armônico em Tempo Real)
## Estrutura desacoplada em CanvasLayer (NUNCA pausa get_tree().paused = true).
## Emite task_completed(success: bool, quality: float) para recompensas ou alerta sonoro.

signal task_completed(success: bool, quality: float)

@export var skill_level: int = 1
@export var lang_code: String = "es-VE"

@onready var spin_bar: TextureProgressBar = $Panel/VBox/SpinProgress
@onready var ritual_bar: TextureProgressBar = $Panel/VBox/RitualProgress
@onready var task_timer: Timer = $TaskTimer
@onready var hum_player: AudioStreamPlayer = $HumPlayer
@onready var title_label: Label = $Panel/VBox/TitleLabel
@onready var status_label: Label = $Panel/VBox/StatusLabel

var _spin_speed: float = 0.25
var _ritual_progress: float = 0.0
var _active: bool = true
var _last_touch_x: float = -1.0
var _playback: AudioStreamGeneratorPlayback = null
var _phase: float = 0.0

func _ready() -> void:
	# Progressão RPG: níveis maiores aumentam o tempo limite e a banda harmônica
	var total_time := 13.5 + float(maxi(0, skill_level - 1)) * 1.6
	task_timer.wait_time = total_time
	task_timer.one_shot = true
	task_timer.timeout.connect(_on_timeout)
	task_timer.start()

	_apply_localized_texts()
	_setup_procedural_hum()

func _apply_localized_texts() -> void:
	match lang_code:
		"pt-BR":
			title_label.text = "Zaranda Pemón · Tempo Real (Toque / Deslize)"
		"en-US":
			title_label.text = "Pemón Zaranda · Real Time (Tap / Swipe)"
		_:
			title_label.text = "Zaranda Pemón · Tiempo Real (Toca / Desliza)"

func _setup_procedural_hum() -> void:
	var gen := AudioStreamGenerator.new()
	gen.mix_rate = 22050.0
	gen.buffer_length = 0.2
	hum_player.stream = gen
	hum_player.volume_db = -10.0
	hum_player.play()
	_playback = hum_player.get_stream_playback() as AudioStreamGeneratorPlayback

func _input(event: InputEvent) -> void:
	if not _active:
		return
	if event is InputEventScreenTouch and event.pressed:
		_last_touch_x = event.position.x
		_impulse_spin(0.15)
	elif event is InputEventScreenDrag:
		if _last_touch_x >= 0.0:
			var vel_x := absf(event.position.x - _last_touch_x)
			if vel_x > 16.0:
				_last_touch_x = event.position.x
				_impulse_spin(clampf(vel_x * 0.004, 0.04, 0.18))
	elif event is InputEventKey and event.pressed and not event.echo:
		if event.keycode == KEY_SPACE:
			_impulse_spin(0.16)
		elif event.keycode == KEY_ESCAPE:
			_finish(false, 0.0)

func _impulse_spin(amount: float) -> void:
	_spin_speed = clampf(_spin_speed + amount, 0.0, 1.0)

func _process(delta: float) -> void:
	if not _active:
		return
	_spin_speed = maxf(0.0, _spin_speed - delta * 0.36)
	var min_band := maxf(0.30, 0.44 - float(skill_level - 1) * 0.03)
	var max_band := minf(0.92, 0.80 + float(skill_level - 1) * 0.025)
	var in_band := _spin_speed >= min_band and _spin_speed <= max_band

	if in_band:
		_ritual_progress = minf(1.0, _ritual_progress + delta * 0.31)
	elif _spin_speed > max_band:
		_ritual_progress = maxf(0.0, _ritual_progress - delta * 0.08)

	spin_bar.value = _spin_speed * 100.0
	ritual_bar.value = _ritual_progress * 100.0
	status_label.text = "%.1fs | RPM %d%%" % [task_timer.time_left, int(_spin_speed * 100.0)]

	# Pitch-shift dinâmico do zumbido baseado na velocidade de giro
	hum_player.pitch_scale = lerpf(0.75, 1.95, _spin_speed)
	_fill_hum_buffer()

	if _ritual_progress >= 1.0:
		var qual := clampf(0.65 + (task_timer.time_left / maxf(1.0, task_timer.wait_time)) * 0.35, 0.0, 1.0)
		_finish(true, qual)

func _fill_hum_buffer() -> void:
	if _playback == null:
		return
	var frames := _playback.get_frames_available()
	var freq := 165.0 + _spin_speed * 260.0
	var amp := 0.04 + _spin_speed * 0.16
	for _i in range(frames):
		var s := (sin(_phase * TAU) + 0.35 * sin(_phase * TAU * 2.0)) * amp
		_playback.push_frame(Vector2(s, s))
		_phase = fmod(_phase + freq / 22050.0, 1.0)

func _on_timeout() -> void:
	_finish(false, 0.0)

func _finish(success: bool, quality: float) -> void:
	if not _active:
		return
	_active = false
	hum_player.stop()
	task_completed.emit(success, quality)
	queue_free()
