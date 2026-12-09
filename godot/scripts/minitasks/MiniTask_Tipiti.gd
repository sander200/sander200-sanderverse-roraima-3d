extends CanvasLayer
## Minitarefa Pemón: Tipiti Extraction (Crafting)
## Segure para encher a tensão em ProgressBar dentro de uma zona doce que encolhe em tempo real;
## solte antes de atingir max_value (100%) para não arrebentar a fibra e alertar inimigos!

signal task_completed(success: bool, quality: float)

@export var skill_level: int = 1
@export var lang_code: String = "es-VE"

@onready var tension_bar: ProgressBar = $Panel/VBox/TensionBar
@onready var sweet_zone_rect: ColorRect = $Panel/VBox/TensionBar/SweetZone
@onready var task_timer: Timer = $TaskTimer
@onready var title_label: Label = $Panel/VBox/TitleLabel

var _active: bool = true
var _holding: bool = false
var _tension: float = 0.0
var _zone_center: float = 0.70
var _zone_half: float = 0.13

func _ready() -> void:
	_zone_center = randf_range(0.62, 0.78)
	_zone_half = minf(0.20, 0.125 + float(maxi(0, skill_level - 1)) * 0.018)
	task_timer.wait_time = 13.0 + float(maxi(0, skill_level - 1)) * 1.5
	task_timer.one_shot = true
	task_timer.timeout.connect(func(): _finish(false, 0.0))
	task_timer.start()

	match lang_code:
		"pt-BR":
			title_label.text = "Extração Tipiti · Segure e solte na zona dourada"
		"en-US":
			title_label.text = "Tipiti Extraction · Hold & release in golden zone"
		_:
			title_label.text = "Extracción Tipití · Mantén y suelta en zona dorada"

func _input(event: InputEvent) -> void:
	if not _active:
		return
	if event is InputEventScreenTouch:
		if event.pressed:
			_holding = true
		elif _holding:
			_holding = false
			_evaluate_release()
	elif event is InputEventKey and event.keycode == KEY_SPACE:
		if event.pressed and not event.echo:
			_holding = true
		elif not event.pressed and _holding:
			_holding = false
			_evaluate_release()
	elif event is InputEventKey and event.pressed and event.keycode == KEY_ESCAPE:
		_finish(false, 0.0)

func _process(delta: float) -> void:
	if not _active:
		return
	_zone_half = maxf(0.06, _zone_half - delta * 0.0055)
	if _holding:
		_tension += delta * 0.44
	else:
		_tension = maxf(0.0, _tension - delta * 0.18)

	tension_bar.value = clampf(_tension * 100.0, 0.0, 100.0)
	if sweet_zone_rect != null:
		sweet_zone_rect.anchor_left = maxf(0.0, _zone_center - _zone_half)
		sweet_zone_rect.anchor_right = minf(1.0, _zone_center + _zone_half)

	if _tension >= 1.0:
		# Fibra rompeu! Emite falha com penalidade sonora
		_finish(false, 0.0)

func _evaluate_release() -> void:
	if _tension < 0.08:
		return
	var err := absf(_tension - _zone_center)
	if err <= _zone_half:
		var qual := clampf(1.0 - err / maxf(0.01, _zone_half), 0.6, 1.0)
		_finish(true, qual)
	else:
		_finish(false, 0.0)

func _finish(success: bool, quality: float) -> void:
	if not _active:
		return
	_active = false
	task_completed.emit(success, quality)
	queue_free()
