extends CanvasLayer
## Minitarefa Pemón: String Figure (Spirit Seal)
## Usa Line2D + Area2D (5 nós em ordem) e rastreia InputEventScreenDrag contínuo sem levantar o dedo.
## Nunca pausa a árvore de cena para manter tensão real-time.

signal task_completed(success: bool, quality: float)

@export var skill_level: int = 1
@export var lang_code: String = "es-VE"

@onready var trail_line: Line2D = $SealCanvas/TrailLine
@onready var pattern_root: Node2D = $SealCanvas/PatternNodes
@onready var task_timer: Timer = $TaskTimer
@onready var title_label: Label = $Panel/TitleLabel

var _active: bool = true
var _dragging: bool = false
var _next_index: int = 0
var _nodes: Array[Area2D] = []

func _ready() -> void:
	for child in pattern_root.get_children():
		if child is Area2D:
			_nodes.append(child)
	task_timer.wait_time = 15.0 + float(maxi(0, skill_level - 1)) * 1.5
	task_timer.one_shot = true
	task_timer.timeout.connect(func(): _finish(false, 0.0))
	task_timer.start()

	match lang_code:
		"pt-BR":
			title_label.text = "Selo de Fio Espiritual · Conecte 1→5 sem soltar"
		"en-US":
			title_label.text = "Spirit String Seal · Connect 1→5 without lifting"
		_:
			title_label.text = "Sello de Hilo Espiritual · Conecta 1→5 sin soltar"

func _input(event: InputEvent) -> void:
	if not _active:
		return
	var hit_radius := minf(44.0, 28.0 + float(skill_level - 1) * 3.5)

	if event is InputEventScreenTouch:
		if event.pressed:
			if _nodes.size() > 0 and event.position.distance_to(_nodes[0].global_position) <= hit_radius:
				_dragging = true
				_next_index = 1
				trail_line.clear_points()
				trail_line.add_point(_nodes[0].global_position)
			else:
				_finish(false, 0.0)
		elif _dragging:
			_dragging = false
			if _next_index < _nodes.size():
				_finish(false, 0.0)
	elif event is InputEventScreenDrag and _dragging:
		trail_line.add_point(event.position)
		if _next_index < _nodes.size():
			var target := _nodes[_next_index]
			if event.position.distance_to(target.global_position) <= hit_radius:
				_next_index += 1
				if _next_index >= _nodes.size():
					_dragging = false
					var qual := clampf(0.68 + (task_timer.time_left / maxf(1.0, task_timer.wait_time)) * 0.32, 0.0, 1.0)
					_finish(true, qual)
			else:
				for j in range(_next_index + 1, _nodes.size()):
					if event.position.distance_to(_nodes[j].global_position) <= hit_radius * 0.65:
						_finish(false, 0.0)
						return
	elif event is InputEventKey and event.pressed and event.keycode == KEY_ESCAPE:
		_finish(false, 0.0)

func _finish(success: bool, quality: float) -> void:
	if not _active:
		return
	_active = false
	task_completed.emit(success, quality)
	queue_free()
