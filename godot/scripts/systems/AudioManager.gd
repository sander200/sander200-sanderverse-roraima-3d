extends Node
## Áudio em camadas com buses separados (Voice, Music, Ambience, SFX).
## Sem arquivos de som ainda: os sons são sintetizados na hora (placeholders
## procedurais). Para trocar por gravações reais, coloque .ogg em
## res://assets/audio/<nome>.ogg — eles têm prioridade sobre os sintetizados.

const RATE := 22050
var streams: Dictionary = {}
var music: AudioStreamPlayer
var theme: AudioStreamPlayer
var voice: AudioStreamPlayer
var amb_players: Dictionary = {}
var _rng := RandomNumberGenerator.new()
var theme_mode := ""
var theme_left := 0.0
var voice_cache := {}

func _ready() -> void:
	_rng.seed = 1234
	for b in ["Music", "Ambience", "SFX", "Voice"]:
		if AudioServer.get_bus_index(b) == -1:
			AudioServer.add_bus()
			var i := AudioServer.bus_count - 1
			AudioServer.set_bus_name(i, b)
			AudioServer.set_bus_send(i, "Master")
	var rev := AudioEffectReverb.new()
	rev.room_size = 0.6; rev.wet = 0.12; rev.dry = 1.0
	AudioServer.add_bus_effect(AudioServer.get_bus_index("Ambience"), rev)
	_build_streams()
	music = AudioStreamPlayer.new(); music.bus = "Music"; music.stream = get_stream("music"); music.volume_db = -14
	add_child(music)
	theme = AudioStreamPlayer.new()
	theme.bus = "Music"
	theme.stream = _load_mp3("res://assets/audio/musica-epica.mp3")
	if theme.stream is AudioStreamMP3:
		(theme.stream as AudioStreamMP3).loop = true
	add_child(theme)
	voice = AudioStreamPlayer.new()
	voice.bus = "Voice"
	add_child(voice)
	for n in ["jungle", "wind", "wind_summit", "rain"]:
		var p := AudioStreamPlayer.new(); p.bus = "Ambience"; p.stream = get_stream(n); p.volume_db = -80
		add_child(p); amb_players[n] = p
	apply_volumes()
	GameState.settings_changed.connect(apply_volumes)

func apply_volumes() -> void:
	var s: Dictionary = GameState.settings
	_set_bus("Master", float(s["volume_master"]))
	_set_bus("Music", float(s["volume_music"]))
	_set_bus("Ambience", float(s["volume_ambience"]))
	_set_bus("SFX", float(s["volume_sfx"]))
	_set_bus("Voice", float(s["volume_voice"]))

func _set_bus(n: String, v: float) -> void:
	var i := AudioServer.get_bus_index(n)
	if i >= 0:
		AudioServer.set_bus_volume_db(i, linear_to_db(maxf(v, 0.0001)))

func start_ambience() -> void:
	if music:
		music.stream_paused = false
		if not music.playing:
			music.play()
	for p in amb_players.values():
		p.stream_paused = false
		if not p.playing:
			p.play()

func stop_ambience() -> void:
	if music and music.playing:
		music.stream_paused = true
	for p in amb_players.values():
		if p.playing:
			p.stream_paused = true

## níveis 0..1 de cada camada ambiente (o mundo chama a cada frame com suavização)
func set_layer(n: String, level: float) -> void:
	var p: AudioStreamPlayer = amb_players.get(n)
	if p == null:
		return
	var target := -60.0 if level <= 0.01 else linear_to_db(level) - 6.0
	p.volume_db = lerpf(p.volume_db, target, 0.05)

## Mistura dinâmica por altitude do Monte Roraima (vale de selva -> encosta -> vento forte no cume)
func update_altitude_ambience(altitude: float, canyon_factor: float, wind_strength: float) -> void:
	var alt_norm := clampf(altitude / 70.0, 0.0, 1.0)
	var lowland := clampf(1.0 - maxf(0.0, altitude - 10.0) / 30.0, 0.0, 1.0)
	var summit := clampf((altitude - 42.0) / 26.0, 0.0, 1.0)
	set_layer("jungle", lowland * 0.72)
	set_layer("wind", clampf(0.14 + alt_norm * 0.55 + wind_strength * 0.28, 0.0, 1.0))
	set_layer("wind_summit", clampf(summit * (0.68 + wind_strength * 0.32) + canyon_factor * 0.18, 0.0, 1.0))
	var bus_idx := AudioServer.get_bus_index("Ambience")
	if bus_idx >= 0 and AudioServer.get_bus_effect_count(bus_idx) > 0:
		var fx := AudioServer.get_bus_effect(bus_idx, 0)
		if fx is AudioEffectReverb:
			fx.wet = lerpf(fx.wet, 0.10 + canyon_factor * 0.36 + summit * 0.14, 0.06)

func play_sfx(n: String, vol_db := 0.0, pitch := 1.0) -> void:
	var p := AudioStreamPlayer.new()
	p.stream = get_stream(n); p.bus = "SFX"; p.volume_db = vol_db; p.pitch_scale = pitch
	add_child(p); p.play()
	p.finished.connect(p.queue_free)

func make_3d(n: String, unit_size := 10.0, vol_db := 0.0) -> AudioStreamPlayer3D:
	var p := AudioStreamPlayer3D.new()
	p.stream = get_stream(n); p.bus = "Ambience"; p.unit_size = unit_size; p.volume_db = vol_db
	p.max_distance = unit_size * 14.0; p.autoplay = true
	return p

func get_stream(n: String) -> AudioStream:
	var path := "res://assets/audio/%s.ogg" % n
	if ResourceLoader.exists(path):
		return load(path)
	return streams.get(n)

# ---------------- síntese ----------------
func _wav(samples: PackedFloat32Array, loop: bool) -> AudioStreamWAV:
	var bytes := PackedByteArray(); bytes.resize(samples.size() * 2)
	for i in samples.size():
		bytes.encode_s16(i * 2, int(clampf(samples[i], -1.0, 1.0) * 32000.0))
	var w := AudioStreamWAV.new()
	w.format = AudioStreamWAV.FORMAT_16_BITS; w.mix_rate = RATE; w.stereo = false; w.data = bytes
	if loop:
		w.loop_mode = AudioStreamWAV.LOOP_FORWARD; w.loop_begin = 0; w.loop_end = samples.size()
	return w

func _noise(seconds: float, lp: float, gain: float, mod_hz := 0.0, mod_depth := 0.0) -> PackedFloat32Array:
	var n := int(seconds * RATE); var out := PackedFloat32Array(); out.resize(n)
	var y := 0.0; var y2 := 0.0
	for i in n:
		var x := _rng.randf_range(-1.0, 1.0)
		y += lp * (x - y); y2 += lp * (y - y2)
		var m := 1.0
		if mod_hz > 0.0:
			m = 1.0 - mod_depth * (0.5 + 0.5 * sin(TAU * mod_hz * i / RATE + sin(TAU * mod_hz * 0.37 * i / RATE) * 2.0))
		out[i] = y2 * gain * m
	_fade_loop(out)
	return out

func _fade_loop(a: PackedFloat32Array) -> void:
	var f := int(RATE * 0.05)
	for i in f:
		var t := float(i) / f
		var j := a.size() - f + i
		a[i] = a[i] * t + a[j] * (1.0 - t)
	a.resize(a.size() - f)

func _build_streams() -> void:
	# selva: insetos + pássaros + folhas
	var jungle := _noise(8.0, 0.25, 0.22, 0.2, 0.4)
	for k in 14:
		var start := _rng.randi_range(0, jungle.size() - RATE)
		var f0 := _rng.randf_range(1800.0, 3600.0)
		var dur := int(RATE * _rng.randf_range(0.08, 0.25))
		var reps := _rng.randi_range(1, 4)
		for r in reps:
			var off := start + r * int(dur * 1.4)
			for i in dur:
				if off + i >= jungle.size(): break
				var t := float(i) / dur
				var env := sin(PI * t)
				jungle[off + i] += sin(TAU * (f0 + 900.0 * sin(PI * t)) * i / RATE) * env * 0.16
	for i in jungle.size():   # cigarras
		jungle[i] += sin(TAU * 4200.0 * i / RATE) * (0.5 + 0.5 * sin(TAU * 31.0 * i / RATE)) * 0.012 * (0.6 + 0.4 * sin(TAU * 0.13 * i / RATE))
	streams["jungle"] = _wav(jungle, true)
	streams["river"] = _wav(_noise(6.0, 0.08, 1.6, 0.35, 0.25), true)
	streams["waterfall"] = _wav(_noise(5.0, 0.22, 1.4, 0.8, 0.15), true)
	streams["wind"] = _wav(_noise(8.0, 0.03, 3.0, 0.12, 0.8), true)
	# Vento forte + assobio agudo de altitude para o topo do Monte Roraima
	var gale := _noise(7.0, 0.14, 1.9, 0.24, 0.55)
	for i in gale.size():
		var ph := float(i) / RATE
		var howl := sin(TAU * (640.0 + 180.0 * sin(TAU * 0.19 * ph)) * ph) * (0.5 + 0.5 * sin(TAU * 0.31 * ph))
		gale[i] = clampf(gale[i] + howl * 0.085, -1.0, 1.0)
	streams["wind_summit"] = _wav(gale, true)
	var rain := _noise(4.0, 0.6, 0.35)
	for k in 260:
		var p := _rng.randi_range(0, rain.size() - 200)
		for i in 120: rain[p + i] += _rng.randf_range(-1, 1) * exp(-i / 18.0) * 0.4
	streams["rain"] = _wav(rain, true)
	streams["music"] = _wav(_music(), true)
	streams["step"] = _wav(_burst(0.09, 0.35, 0.5), false)
	streams["splash"] = _wav(_burst(0.35, 0.5, 0.8), false)
	streams["jump"] = _wav(_sweep(0.18, 300.0, 520.0, 0.25), false)
	streams["chime"] = _wav(_chime([784.0, 988.0, 1175.0, 1568.0]), false)
	streams["decision"] = _wav(_chime([523.0, 659.0, 784.0, 1046.0, 1318.0]), false)
	streams["photo"] = _wav(_burst(0.06, 0.9, 0.7), false)
	streams["thunder"] = _wav(_noise(3.0, 0.015, 6.0, 1.3, 0.7), false)
	streams["static"] = _wav(_noise(1.5, 0.9, 0.5, 9.0, 0.6), false)
	streams["ui"] = _wav(_sweep(0.06, 900.0, 1200.0, 0.2), false)

func _burst(sec: float, lp: float, gain: float) -> PackedFloat32Array:
	var n := int(sec * RATE); var out := PackedFloat32Array(); out.resize(n); var y := 0.0
	for i in n:
		y += lp * (_rng.randf_range(-1, 1) - y)
		out[i] = y * gain * exp(-6.0 * i / n)
	return out

func _sweep(sec: float, f0: float, f1: float, gain: float) -> PackedFloat32Array:
	var n := int(sec * RATE); var out := PackedFloat32Array(); out.resize(n); var ph := 0.0
	for i in n:
		var t := float(i) / n
		ph += TAU * lerpf(f0, f1, t) / RATE
		out[i] = sin(ph) * gain * sin(PI * t)
	return out

func _chime(freqs: Array) -> PackedFloat32Array:
	var n := int(1.6 * RATE); var out := PackedFloat32Array(); out.resize(n)
	for k in freqs.size():
		var off := int(k * 0.09 * RATE)
		for i in range(off, n):
			var t := float(i - off) / RATE
			out[i] += (sin(TAU * freqs[k] * t) + 0.3 * sin(TAU * freqs[k] * 2.0 * t)) * exp(-3.2 * t) * 0.12
	return out

func _music() -> PackedFloat32Array:
	# pad suave em pentatônica (ré maior) — trilha placeholder, 16 s em loop
	var n := int(16.0 * RATE); var out := PackedFloat32Array(); out.resize(n)
	var chords := [[146.8, 220.0, 293.7], [123.5, 185.0, 246.9], [130.8, 196.0, 261.6], [110.0, 164.8, 220.0]]
	var melody := [587.3, 659.3, 740.0, 880.0, 987.8, 880.0, 740.0, 659.3]
	for c in 4:
		var s0 := c * 4 * RATE
		for i in 4 * RATE:
			var t := float(i) / RATE
			var env := minf(1.0, t / 1.2) * minf(1.0, (4.0 - t) / 1.2)
			var v := 0.0
			for f in chords[c]:
				v += sin(TAU * f * t) * 0.05 + sin(TAU * f * 1.003 * t) * 0.03
			out[s0 + i] += v * env
	for k in 16:
		var f: float = melody[(k * 3) % melody.size()]
		var s1 := int(k * RATE + RATE * 0.5)
		for i in int(0.9 * RATE):
			if s1 + i >= n: break
			var t := float(i) / RATE
			out[s1 + i] += sin(TAU * f * t) * exp(-2.5 * t) * 0.05
	return out

func _process(delta: float) -> void:
	if theme_left > 0.0:
		theme_left = maxf(0.0, theme_left - delta)
		if theme_left <= 0.0 and theme_mode == "epic":
			stop_theme()

## intro = 55% da faixa; epic = 25%. O slider de música do jogador ainda multiplica no bus.
func play_theme(mode: String, seconds := 0.0) -> void:
	if theme == null or theme.stream == null:
		return
	var lin := 0.55 if mode == "intro" else 0.25
	theme.volume_db = linear_to_db(lin)
	theme_mode = mode
	theme_left = seconds
	if music:
		music.stream_paused = true
	if not theme.playing:
		theme.play()

func stop_theme() -> void:
	theme_mode = ""
	theme_left = 0.0
	if theme and theme.playing:
		theme.stop()
	if music:
		music.stream_paused = false

func play_voice(id: String) -> void:
	if id == "" or str(GameState.settings.get("voice_mode", "recorded")) == "off":
		return
	if voice and voice.playing:
		voice.stop()
	var stream := _voice_stream(id)
	if stream == null:
		return
	voice.stream = stream
	voice.play()

func _voice_stream(id: String) -> AudioStream:
	var lang := GameState.lang if GameState.lang in ["pt", "es", "en"] else "pt"
	for candidate in [lang, "pt"]:
		var path := "res://assets/audio/voices/%s/%s.mp3" % [candidate, id]
		if voice_cache.has(path):
			return voice_cache[path]
		var stream := _load_mp3(path)
		if stream:
			voice_cache[path] = stream
			return stream
	return null

func _load_mp3(path: String) -> AudioStream:
	if ResourceLoader.exists(path):
		var res = load(path)
		if res is AudioStream:
			return res
	if not FileAccess.file_exists(path):
		return null
	var f := FileAccess.open(path, FileAccess.READ)
	if f == null:
		return null
	var stream := AudioStreamMP3.new()
	stream.data = f.get_buffer(f.get_length())
	return stream
