class_name Terrain
extends RefCounted
## Geografia estilizada do Setor Ocidental de Canaima (escala de jogo, não real).
## Uma área pequena e bem acabada: Laguna de Canaima → rio Carrao/Churún →
## Ilha Ratón → mirante Laime → La Rampa → topo do Auyantepui (Wazacá).

const HALF := 320.0            # mundo jogável mais largo, rumo à escala do web
const RES := 2.0               # metros por vértice (a malha continua na mesma ordem de tamanho)
const WATER_Y := 0.0

const MESAS := [
	{"name": "Auyantepui", "c": Vector2(20, -175), "r": Vector2(125, 62), "h": 70.0, "wob": 0.012},
	{"name": "Kurún-tepui", "c": Vector2(-150, -55), "r": Vector2(48, 38), "h": 52.0, "wob": 0.05},
	{"name": "Kusarí-tepui", "c": Vector2(-158, 112), "r": Vector2(38, 56), "h": 44.0, "wob": 0.05},
	{"name": "Nonoy-tepui", "c": Vector2(158, 58), "r": Vector2(46, 42), "h": 50.0, "wob": 0.05},
	{"name": "Kukenán-tepui", "c": Vector2(175, 55), "r": Vector2(42, 32), "h": 78.0, "wob": 0.03},
	{"name": "Monte Roraima", "c": Vector2(248, 22), "r": Vector2(58, 42), "h": 98.0, "wob": 0.02},
	{"name": "Morro da Sabana", "c": Vector2(108, 78), "r": Vector2(16, 11), "h": 24.0, "wob": 0.04},
	{"name": "Morro do Kama", "c": Vector2(168, 40), "r": Vector2(18, 12), "h": 30.0, "wob": 0.04},
]
const RIVER := [Vector2(-2, 92), Vector2(14, 60), Vector2(2, 26), Vector2(-14, -4), Vector2(4, -34), Vector2(20, -62), Vector2(25, -84), Vector2(26, -100)]
const TEK := [Vector2(210, 8), Vector2(206, 36), Vector2(200, 70), Vector2(192, 110), Vector2(184, 150)]
const LAGUNA := {"c": Vector2(0, 130), "r": 46.0}
const POZA := {"c": Vector2(26, -103), "r": 11.0}
const MIRADOR := {"c": Vector2(62, -72), "h": 12.0, "s": 15.0}
const CHASM_Z := -150.0

# pontos de interesse (x, z)
const POI := {
	"start": Vector2(-30, 172), "nayara": Vector2(-23, 170), "dock": Vector2(-12, 160), "canoe": Vector2(-10, 150),
	"isla_dock": Vector2(31, -40), "isla_land": Vector2(38, -43), "abuelo": Vector2(58, -66),
	"stone1": Vector2(64, -64), "stone2": Vector2(70, -71), "stone3": Vector2(64, -78), "altar_mirador": Vector2(56, -82),
	"view": Vector2(52, -80), "ramp_base": Vector2(44, -105), "summit_arrive": Vector2(40, -118),
	"crystals": Vector2(64, -172), "wazaca": Vector2(8, -206),
}

static var _n1: FastNoiseLite
static var _n2: FastNoiseLite
static var _n3: FastNoiseLite
static var _ready := false

static func _init_noise() -> void:
	if _ready:
		return
	_n1 = FastNoiseLite.new(); _n1.seed = 7; _n1.frequency = 0.0075; _n1.fractal_octaves = 3
	_n2 = FastNoiseLite.new(); _n2.seed = 13; _n2.frequency = 0.045; _n2.fractal_octaves = 2
	_n3 = FastNoiseLite.new(); _n3.seed = 29; _n3.frequency = 0.02
	_ready = true

static func dist_to_river(x: float, z: float) -> float:
	var best := 1e9
	var p := Vector2(x, z)
	for i in RIVER.size() - 1:
		var a: Vector2 = RIVER[i]; var b: Vector2 = RIVER[i + 1]
		var ab := b - a
		var t := clampf((p - a).dot(ab) / ab.length_squared(), 0.0, 1.0)
		best = minf(best, p.distance_to(a + ab * t))
	return best

static func river_flow(x: float, z: float) -> Vector2:
	## direção da correnteza (rio desce do salto para a laguna: sentido +z)
	var p := Vector2(x, z); var best := 1e9; var dir := Vector2(0, 1)
	for i in RIVER.size() - 1:
		var a: Vector2 = RIVER[i]; var b: Vector2 = RIVER[i + 1]
		var ab := b - a
		var t := clampf((p - a).dot(ab) / ab.length_squared(), 0.0, 1.0)
		var d := p.distance_to(a + ab * t)
		if d < best:
			best = d; dir = (a - b).normalized()
	return dir

static func mesa_d(m: Dictionary, x: float, z: float) -> float:
	_init_noise()
	var c: Vector2 = m["c"]; var r: Vector2 = m["r"]
	var ang := atan2(z - c.y, x - c.x)
	var wob: float = 1.0 + float(m["wob"]) * _n3.get_noise_2d(cos(ang) * 60.0, sin(ang) * 60.0) * 2.0
	var dx := absf(x - c.x) / (r.x * wob); var dz := absf(z - c.y) / (r.y * wob)
	return pow(pow(dx, 4.0) + pow(dz, 4.0), 0.25)

static func wall_z_south(x: float) -> float:
	## z da parede sul do Auyantepui (para colar La Rampa na parede)
	var m: Dictionary = MESAS[0]
	var c: Vector2 = m["c"]; var r: Vector2 = m["r"]
	var dx := clampf(absf(x - c.x) / r.x, 0.0, 0.999)
	return c.y + r.y * pow(1.0 - pow(dx, 4.0), 0.25)

static func height(x: float, z: float) -> float:
	_init_noise()
	var h := 3.2 + 3.2 * _n1.get_noise_2d(x, z) + 0.55 * _n2.get_noise_2d(x, z)
	# mirante Laime (colina)
	var mc: Vector2 = MIRADOR["c"]
	h += float(MIRADOR["h"]) * exp(-Vector2(x, z).distance_squared_to(mc) / (2.0 * pow(float(MIRADOR["s"]), 2.0)))
	# Gran Sabana: campo aberto a leste e ao norte, de onde se vê o Roraima
	var sabana := smoothstep(28.0, 70.0, x) * smoothstep(8.0, 48.0, z)
	if sabana > 0.01:
		var flat := 4.1 + 1.15 * _n1.get_noise_2d(x * 0.35, z * 0.35)
		h = lerpf(h, flat, sabana * 0.84)
	# tepuis
	for m in MESAS:
		var d := mesa_d(m, x, z)
		if d < 1.6:
			var H: float = m["h"]
			var apron := H * 0.2 * pow(1.0 - smoothstep(1.02, 1.5, d), 1.7)
			var wall := H * (1.0 - smoothstep(0.985, 1.03, d))
			var top := 0.0
			if d < 1.0:
				top = 1.2 * _n2.get_noise_2d(x * 0.7, z * 0.7) + 0.6 * _n1.get_noise_2d(x * 3.0, z * 3.0)
			h = maxf(h + apron, wall + top * (1.0 - smoothstep(0.95, 0.99, d)))
			if m["name"] == "Auyantepui" and d < 0.975:
				var cz := CHASM_Z + 6.0 * sin(x * 0.05)
				var cw := absf(z - cz)
				if cw < 2.6:
					h = lerpf(h, H - 34.0, 1.0 - smoothstep(1.4, 2.6, cw))
	# Rio Tek / Kukenán, entre o Kukenán e o Roraima
	var dtek := 1e9
	var tp := Vector2(x, z)
	for i in TEK.size() - 1:
		var a: Vector2 = TEK[i]
		var b: Vector2 = TEK[i + 1]
		var ab := b - a
		var u := clampf((tp - a).dot(ab) / ab.length_squared(), 0.0, 1.0)
		dtek = minf(dtek, tp.distance_to(a + ab * u))
	if dtek < 16.0:
		h = lerpf(-1.2, h, smoothstep(2.4, 16.0, dtek))
	# rio, laguna e poza
	var dr := dist_to_river(x, z)
	h = lerpf(-2.5, h, smoothstep(2.0, 13.0, dr))
	var lc: Vector2 = LAGUNA["c"]
	var dl := Vector2(x, z).distance_to(lc) / float(LAGUNA["r"])
	h = lerpf(-4.0, h, smoothstep(0.72, 1.18, dl))
	var pc: Vector2 = POZA["c"]
	var dp := Vector2(x, z).distance_to(pc) / float(POZA["r"])
	h = lerpf(-3.2, h, smoothstep(0.6, 1.3, dp))
	# borda do mundo sobe suavemente, sem engolir o topo dos tepuis
	var edge := maxf(absf(x), absf(z))
	var on_mesa := false
	for m2 in MESAS:
		if mesa_d(m2, x, z) < 1.2:
			on_mesa = true
			break
	if not on_mesa:
		h += smoothstep(270.0, 320.0, edge) * 14.0
	return h

static func moisture(x: float, z: float) -> float:
	_init_noise()
	var dr := dist_to_river(x, z)
	var m := 1.0 - smoothstep(10.0, 38.0, dr)
	var lc: Vector2 = LAGUNA["c"]
	m = maxf(m, 1.0 - smoothstep(48.0, 70.0, Vector2(x, z).distance_to(lc)))
	var mc: Vector2 = MIRADOR["c"]
	m = maxf(m, 1.0 - smoothstep(10.0, 30.0, Vector2(x, z).distance_to(mc)) * 0.9)
	for mm in MESAS:
		var d := mesa_d(mm, x, z)
		if d > 1.0 and d < 1.5:
			m = maxf(m, 0.75 * (1.0 - smoothstep(1.05, 1.45, d)))
	if x > 40.0 and z > 20.0:
		var sab := smoothstep(40.0, 85.0, x) * smoothstep(20.0, 60.0, z)
		var river_wet := 1.0 - smoothstep(8.0, 20.0, dist_to_river(x, z))
		m = lerpf(minf(m, lerpf(1.0, 0.14, sab)), m, river_wet)
	return clampf(m + 0.15 * _n1.get_noise_2d(x * 2.0, z * 2.0), 0.0, 1.0)

static func sand(x: float, z: float) -> float:
	var lc: Vector2 = LAGUNA["c"]
	var d := Vector2(x, z).distance_to(lc)
	var s := (1.0 - smoothstep(48.0, 60.0, d)) * smoothstep(38.0, 44.0, d)
	return s * (1.0 if z > 128.0 else smoothstep(100.0, 128.0, z))

const TRAILS := [
	[Vector2(-30, 172), Vector2(-22, 166), Vector2(-14, 161)],
	[Vector2(38, -43), Vector2(44, -50), Vector2(50, -57), Vector2(56, -63)],
	[Vector2(56, -63), Vector2(54, -80), Vector2(48, -96), Vector2(44, -105)],
	[Vector2(-18, 160), Vector2(8, 150), Vector2(36, 138), Vector2(70, 128), Vector2(100, 142), Vector2(120, 156)],
]

static func trail(x: float, z: float) -> float:
	var p := Vector2(x, z); var best := 1e9
	for tr in TRAILS:
		for i in tr.size() - 1:
			var a: Vector2 = tr[i]; var b: Vector2 = tr[i + 1]
			var ab := b - a
			var t := clampf((p - a).dot(ab) / ab.length_squared(), 0.0, 1.0)
			best = minf(best, p.distance_to(a + ab * t))
	return 1.0 - smoothstep(1.0, 2.4, best)

static func on_summit(x: float, z: float, y: float) -> bool:
	for m in MESAS:
		if mesa_d(m, x, z) < 1.0 and y > float(m["h"]) * 0.72:
			return true
	return false
