extends Node3D
class_name SpatialAudioManager
## Sistema de Gestión de Audio Espacial 3D — Sanderverse: Aventuras en Roraima (Godot 4.5)
## Gestiona nodos AudioStreamPlayer3D con atenuación espacial física para:
##   1. Flujo de agua del Salto Ángel + poza de impacto
##   2. Viento abierto de la Gran Sabana (sensible a la altitud de la cámara)
##   3. Pájaros amazónicos del Escudo Guayanés (Campanero, Turpial, Guacamaya) + ranas nocturnas
##
## Funciona 100% de forma procedural mediante AudioStreamGenerator sin archivos externos rotos,
## y permite asignar archivos .ogg/.wav reales opcionales desde el Inspector de Godot.

@export_group("Audio personalizado opcional (.ogg / .wav)")
@export var custom_waterfall_stream: AudioStream
@export var custom_splash_stream: AudioStream
@export var custom_wind_stream: AudioStream
@export var custom_birds_stream: AudioStream

@export_group("Posiciones espaciales 3D")
@export var waterfall_position := Vector3(0.0, 22.0, -34.0)
@export var splash_position := Vector3(0.0, 1.5, -30.5)
@export var sabana_wind_center := Vector3(4.0, 5.5, 22.0)
@export var bird_perches: Array[Vector3] = [
	Vector3(-12.0, 9.5, 28.0),
	Vector3(16.0, 10.5, 19.0),
	Vector3(-18.0, 11.0, 6.0),
]

@export_range(-24.0, 6.0, 0.5) var master_gain_db := 0.0

var waterfall_player: AudioStreamPlayer3D
var splash_player: AudioStreamPlayer3D
var sabana_wind_player: AudioStreamPlayer3D
var bird_players: Array[AudioStreamPlayer3D] = []

var _wf_pb: AudioStreamGeneratorPlayback
var _sp_pb: AudioStreamGeneratorPlayback
var _wd_pb: AudioStreamGeneratorPlayback
var _bird_pbs: Array[AudioStreamGeneratorPlayback] = []

var _rng := RandomNumberGenerator.new()
var _wf_lp := 0.0
var _sp_lp := 0.0
var _wd_lp := 0.0
var _wd_lp2 := 0.0
var _time_acc := 0.0
var _night_factor := 0.0

# Estado individual de canto procedural para cada ave amazónica en 3D
var _bird_states: Array[Dictionary] = []

func _ready() -> void:
	_rng.seed = 4042026
	_setup_players()

func set_night_factor(nf: float) -> void:
	_night_factor = clampf(nf, 0.0, 1.0)

func _make_player_3d(node_name: String, pos: Vector3, unit_sz: float, max_dist: float, vol_db: float, custom_stream: AudioStream) -> AudioStreamPlayer3D:
	var p := AudioStreamPlayer3D.new()
	p.name = node_name
	p.position = pos
	p.attenuation_model = AudioStreamPlayer3D.ATTENUATION_INVERSE_DISTANCE
	p.unit_size = unit_sz
	p.max_distance = max_dist
	p.volume_db = vol_db + master_gain_db
	p.panning_strength = 1.35
	p.doppler_tracking = AudioStreamPlayer3D.DOPPLER_TRACKING_IDLE_STEP

	if custom_stream != null:
		p.stream = custom_stream
	else:
		var gen := AudioStreamGenerator.new()
		gen.mix_rate = 22050.0
		gen.buffer_length = 0.22
		p.stream = gen

	add_child(p)
	p.play()
	return p

func _setup_players() -> void:
	waterfall_player = _make_player_3d("SaltoAngelWater3D", waterfall_position, 22.0, 210.0, -3.5, custom_waterfall_stream)
	splash_player = _make_player_3d("PlungePoolSplash3D", splash_position, 13.0, 115.0, -5.0, custom_splash_stream)
	sabana_wind_player = _make_player_3d("GranSabanaWind3D", sabana_wind_center, 26.0, 180.0, -7.5, custom_wind_stream)

	if custom_waterfall_stream == null:
		_wf_pb = waterfall_player.get_stream_playback() as AudioStreamGeneratorPlayback
	if custom_splash_stream == null:
		_sp_pb = splash_player.get_stream_playback() as AudioStreamGeneratorPlayback
	if custom_wind_stream == null:
		_wd_pb = sabana_wind_player.get_stream_playback() as AudioStreamGeneratorPlayback

	bird_players.clear()
	_bird_pbs.clear()
	_bird_states.clear()
	for i in bird_perches.size():
		var bp := _make_player_3d("AmazonBird3D_%d" % i, bird_perches[i], 9.0, 95.0, -6.5, custom_birds_stream)
		bird_players.append(bp)
		var pb: AudioStreamGeneratorPlayback = null
		if custom_birds_stream == null:
			pb = bp.get_stream_playback() as AudioStreamGeneratorPlayback
		_bird_pbs.append(pb)
		_bird_states.append({
			"species": i % 3, # 0=Campanero, 1=Turpial, 2=Guacamaya
			"cooldown": _rng.randf_range(1.2, 4.5),
			"active": 0.0,
			"dur": 0.5,
			"phase": 0.0,
			"base_freq": 1500.0,
		})

func _process(delta: float) -> void:
	_time_acc += delta

	# Desplazamiento orgánico del viento de la Gran Sabana y respuesta a la altitud de la cámara
	var cam := get_viewport().get_camera_3d()
	var cam_alt := cam.global_position.y if cam != null else 5.0
	var alt_norm := clampf((cam_alt - 3.0) / 55.0, 0.0, 1.0)
	if sabana_wind_player != null:
		sabana_wind_player.position = sabana_wind_center + Vector3(
			sin(_time_acc * 0.22) * 18.0,
			clampf(cam_alt * 0.45, 2.0, 48.0),
			cos(_time_acc * 0.16) * 14.0
		)
		var gust := 0.5 + 0.5 * sin(_time_acc * 0.41)
		sabana_wind_player.volume_db = lerpf(-11.0, -3.5, clampf(alt_norm * 0.72 + gust * 0.35, 0.0, 1.0)) + master_gain_db

	# Llenado de buffers procedurales en tiempo real para los AudioStreamPlayer3D
	_fill_waterfall(_wf_pb, 0.085, 0.22)
	_fill_splash(_sp_pb, 0.26, 0.18)
	_fill_sabana_wind(_wd_pb, alt_norm)
	_update_amazon_birds(delta)

func _fill_waterfall(pb: AudioStreamGeneratorPlayback, lp_coeff: float, amp: float) -> void:
	if pb == null: return
	var frames := mini(pb.get_frames_available(), 512)
	for _i in frames:
		var white := _rng.randf_range(-1.0, 1.0)
		_wf_lp = lerpf(_wf_lp, white, lp_coeff)
		var rumble := _wf_lp * 1.45 + white * 0.12
		var s := clampf(rumble * amp, -0.95, 0.95)
		pb.push_frame(Vector2(s, s))

func _fill_splash(pb: AudioStreamGeneratorPlayback, lp_coeff: float, amp: float) -> void:
	if pb == null: return
	var frames := mini(pb.get_frames_available(), 512)
	for _i in frames:
		var white := _rng.randf_range(-1.0, 1.0)
		_sp_lp = lerpf(_sp_lp, white, lp_coeff)
		var hp := white - _sp_lp
		var s := clampf((_sp_lp * 0.55 + hp * 0.45) * amp, -0.95, 0.95)
		pb.push_frame(Vector2(s, s))

func _fill_sabana_wind(pb: AudioStreamGeneratorPlayback, alt_norm: float) -> void:
	if pb == null: return
	var frames := mini(pb.get_frames_available(), 512)
	var cutoff := lerpf(0.038, 0.115, alt_norm)
	var gust_env := 0.55 + 0.45 * sin(_time_acc * 0.52)
	for _i in frames:
		var white := _rng.randf_range(-1.0, 1.0)
		_wd_lp = lerpf(_wd_lp, white, cutoff)
		_wd_lp2 = lerpf(_wd_lp2, _wd_lp, cutoff * 1.4)
		var s := clampf((_wd_lp - _wd_lp2 * 0.55) * 0.65 * gust_env, -0.95, 0.95)
		pb.push_frame(Vector2(s, s))

func _update_amazon_birds(delta: float) -> void:
	var sr := 22050.0
	for idx in _bird_pbs.size():
		var pb := _bird_pbs[idx]
		if pb == null: continue
		var st: Dictionary = _bird_states[idx]
		var frames := mini(pb.get_frames_available(), 512)

		if st["active"] <= 0.0:
			st["cooldown"] -= delta
			if st["cooldown"] <= 0.0:
				var nocturnal := _night_factor > 0.48
				if nocturnal:
					st["species"] = 3 # Rana arborícola nocturna
					st["dur"] = _rng.randf_range(0.18, 0.34)
					st["base_freq"] = _rng.randf_range(780.0, 1180.0)
					st["cooldown"] = _rng.randf_range(1.6, 4.4)
				else:
					var sp := _rng.randi_range(0, 2)
					st["species"] = sp
					if sp == 0: # Pájaro Campanero (campanada metálica aguda)
						st["dur"] = 0.48
						st["base_freq"] = _rng.randf_range(2450.0, 2900.0)
					elif sp == 1: # Turpial (trino melódico descendente)
						st["dur"] = 0.62
						st["base_freq"] = _rng.randf_range(1550.0, 2050.0)
					else: # Guacamaya (llamado áspero lejano)
						st["dur"] = 0.38
						st["base_freq"] = _rng.randf_range(860.0, 1180.0)
					st["cooldown"] = _rng.randf_range(3.2, 8.5)
				st["active"] = st["dur"]
				st["phase"] = 0.0
				# Pequeña variación de posición en la copa de las palmeras
				var base_p := bird_perches[idx]
				bird_players[idx].position = base_p + Vector3(_rng.randf_range(-5.0, 5.0), _rng.randf_range(-1.5, 3.0), _rng.randf_range(-5.0, 5.0))

		for _i in frames:
			var sample := 0.0
			if st["active"] > 0.0:
				var progress := 1.0 - (st["active"] / maxf(st["dur"], 0.01))
				var env := sin(clampf(progress, 0.0, 1.0) * PI)
				var sp: int = st["species"]
				var freq: float = st["base_freq"]
				if sp == 0: # Campanero
					env = pow(maxf(0.0, 1.0 - progress), 2.1) * minf(1.0, progress * 22.0)
					freq *= 1.0 + 0.02 * sin(progress * TAU * 4.0)
				elif sp == 1: # Turpial
					freq *= 1.0 + 0.24 * sin(progress * PI * 3.0) - 0.12 * progress
				elif sp == 2: # Guacamaya
					freq *= 1.0 + 0.14 * sin(progress * TAU * 14.0)
				else: # Rana nocturna
					freq *= 1.0 + 0.28 * progress
					env *= 0.55 + 0.45 * sin(progress * TAU * 9.0)

				st["phase"] = fmod(st["phase"] + freq / sr, 1.0)
				var wave := sin(st["phase"] * TAU)
				if sp == 2:
					wave = clampf(wave * 1.65, -1.0, 1.0) # Timbre nasal de guacamaya
				sample = wave * env * 0.28
				st["active"] = maxf(0.0, st["active"] - 1.0 / sr)
			pb.push_frame(Vector2(sample, sample))
