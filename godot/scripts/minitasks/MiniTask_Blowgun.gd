extends CanvasLayer
## Minitarefa Pemón: Blowgun (Curare Aim)
## Move um cursor ao longo de Path2D/PathFollow2D (curva de respiração) com AnimationPlayer;
## verifica precisão do progress_ratio ao soltar o toque/tecla.

signal task_completed(success: bool, quality: float)

@export var skill_level: int = 1
@export var lang_code: String = "es-VE"

@onready var breath_follow: PathFollow2D = $AimPanel/BreathPath/BreathCursor
@onready var anim_player: AnimationPlayer = $AnimationPlayer
@onready var title_label: Label = $AimPanel/TitleLabel
@onready var hits_label: Label = $AimPanel/HitsLabel

var _active: bool = true
var _time_left: float = 13.5
var _hits: int = 0
var _quality_acc: float = 0.0
var _phase: float = 0.0

func _ready() -> void:
	_time_left = 13.5 + float(maxi(0, skill_level - 1)) * 1.5
	match lang_code:
		"pt-BR":
			title_label.text = "Zarabatana de Curare · Solte na zona dourada (2 acertos)"
		"en-US":
			title_label.text = "Curare Blowgun · Release in golden zone (2 hits)"
		_:
			title_label.text = "Cerbatana de Curare · Suelta en zona dorada (2 aciertos)"
	if anim_player != null and anim_player.has_animation("breath_pulse"):
		anim_player.play("breath_pulse")

func _process(delta: float) -> void:
	if not _active:
		return
	_time_left -= delta
	if _time_left <= 0.0:
		_finish(false, 0.0)
		return
	var speed := maxf(1.3, 2.05 - float(skill_level - 1) * 0.12)
	_phase += delta * speed
	breath_follow.progress_ratio = 0.5 + 0.5 * sin(_phase)
	hits_label.text = "%d / 2 | %.1fs" % [_hits, _time_left]

func _input(event: InputEvent) -> void:
	if not _active:
		return
	var release_trigger := false
	if event is InputEventScreenTouch and not event.pressed:
		release_trigger = true
	elif event is InputEventKey and not event.pressed and event.keycode == KEY_SPACE:
		release_trigger = true
	elif event is InputEventKey and event.pressed and event.keycode == KEY_ESCAPE:
		_finish(false, 0.0)
		return

	if release_trigger:
		var half_tol := minf(0.20, 0.115 + float(skill_level - 1) * 0.018)
		var err := absf(breath_follow.progress_ratio - 0.5)
		if err <= half_tol:
			_hits += 1
			_quality_acc += (1.0 - err / half_tol)
			if _hits >= 2:
				_finish(true, maxf(0.55, _quality_acc * 0.5))
		else:
			_finish(false, 0.0)

func _finish(success: bool, quality: float) -> void:
	if not _active:
		return
	_active = false
	task_completed.emit(success, quality)
	queue_free()
