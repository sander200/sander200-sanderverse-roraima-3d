extends Node
class_name DayNightCycle24h
## Ciclo Dinámico Completo de 24 Horas — Sanderverse: Aventuras en Roraima (Godot 4.5 Forward+)
## Rota dinámicamente la DirectionalLight3D en órbita solar/lunar de 360° y actualiza
## PhysicalSkyMaterial, VolumetricFog, niebla de profundidad y el shader del agua en tiempo real,
## logrando amaneceres y atardeceres rojizos intensos típicos de los tepuyes del Escudo Guayanés.
##
## Atajo al jugar: tecla [T] avanza de fase (Amanecer → Mañana → Mediodía → Tarde → Atardecer rojizo → Noche).

signal hour_changed(hour: float, phase_label: String, night_factor: float)

@export_range(0.0, 24.0, 0.05) var current_hour := 17.6 ## Inicia cerca del atardecer dorado/rojizo
@export var cycle_duration_seconds := 300.0 ## 5 minutos reales por día completo de 24h
@export var paused := false
@export var sun_light_path: NodePath
@export var world_env_path: NodePath
@export var water_mesh_path: NodePath

var sun_light: DirectionalLight3D
var world_env: WorldEnvironment
var water_mesh: MeshInstance3D
var waterfall_mesh: MeshInstance3D
var god_rays_root: Node3D
var night_factor := 0.0
var crimson_factor := 0.0

# Paleta calibrada de 24h con amaneceres (06:06) y atardeceres (18:12) rojizos sobre el tepuy
const KEYFRAMES := [
	{
		"hour": 0.0, "label": "Medianoche estrellada", "night": 1.0, "crimson": 0.0,
		"sun_col": Color(0.56, 0.70, 1.0), "sun_energy": 0.24,
		"rayleigh_col": Color(0.05, 0.09, 0.24), "rayleigh_coeff": 1.2,
		"mie_col": Color(0.24, 0.34, 0.62), "mie_coeff": 0.004, "turbidity": 4.0,
		"sky_energy": 0.14, "ambient_energy": 0.24, "exposure": 0.88,
		"fog_col": Color(0.09, 0.13, 0.24), "vol_albedo": Color(0.18, 0.24, 0.38), "vol_density": 0.0055,
	},
	{
		"hour": 4.75, "label": "Madrugada sobre el tepuy", "night": 0.62, "crimson": 0.58,
		"sun_col": Color(0.84, 0.38, 0.36), "sun_energy": 0.52,
		"rayleigh_col": Color(0.20, 0.16, 0.36), "rayleigh_coeff": 2.6,
		"mie_col": Color(0.88, 0.30, 0.24), "mie_coeff": 0.011, "turbidity": 14.0,
		"sky_energy": 0.48, "ambient_energy": 0.44, "exposure": 0.94,
		"fog_col": Color(0.36, 0.22, 0.28), "vol_albedo": Color(0.56, 0.32, 0.34), "vol_density": 0.0064,
	},
	{
		"hour": 6.10, "label": "Amanecer rojizo", "night": 0.08, "crimson": 0.95,
		"sun_col": Color(1.0, 0.38, 0.22), "sun_energy": 1.85,
		"rayleigh_col": Color(0.42, 0.26, 0.56), "rayleigh_coeff": 3.4,
		"mie_col": Color(1.0, 0.34, 0.20), "mie_coeff": 0.016, "turbidity": 18.0,
		"sky_energy": 1.08, "ambient_energy": 0.72, "exposure": 1.02,
		"fog_col": Color(0.88, 0.48, 0.40), "vol_albedo": Color(0.96, 0.56, 0.44), "vol_density": 0.0058,
	},
	{
		"hour": 8.5, "label": "Mañana en Canaima", "night": 0.0, "crimson": 0.05,
		"sun_col": Color(1.0, 0.94, 0.84), "sun_energy": 2.45,
		"rayleigh_col": Color(0.22, 0.48, 0.88), "rayleigh_coeff": 2.0,
		"mie_col": Color(0.98, 0.88, 0.72), "mie_coeff": 0.006, "turbidity": 8.0,
		"sky_energy": 1.25, "ambient_energy": 0.86, "exposure": 1.05,
		"fog_col": Color(0.78, 0.84, 0.88), "vol_albedo": Color(0.90, 0.92, 0.94), "vol_density": 0.0040,
	},
	{
		"hour": 12.5, "label": "Mediodía tropical", "night": 0.0, "crimson": 0.0,
		"sun_col": Color(1.0, 0.98, 0.92), "sun_energy": 2.80,
		"rayleigh_col": Color(0.18, 0.44, 0.90), "rayleigh_coeff": 1.8,
		"mie_col": Color(1.0, 0.95, 0.86), "mie_coeff": 0.005, "turbidity": 7.0,
		"sky_energy": 1.32, "ambient_energy": 0.92, "exposure": 1.04,
		"fog_col": Color(0.76, 0.82, 0.88), "vol_albedo": Color(0.92, 0.94, 0.96), "vol_density": 0.0034,
	},
	{
		"hour": 16.75, "label": "Tarde dorada", "night": 0.0, "crimson": 0.22,
		"sun_col": Color(1.0, 0.82, 0.56), "sun_energy": 2.55,
		"rayleigh_col": Color(0.24, 0.44, 0.82), "rayleigh_coeff": 2.4,
		"mie_col": Color(1.0, 0.72, 0.44), "mie_coeff": 0.009, "turbidity": 12.0,
		"sky_energy": 1.20, "ambient_energy": 0.80, "exposure": 1.05,
		"fog_col": Color(0.92, 0.80, 0.68), "vol_albedo": Color(0.96, 0.86, 0.74), "vol_density": 0.0045,
	},
	{
		"hour": 18.20, "label": "Atardecer rojizo", "night": 0.10, "crimson": 1.0,
		"sun_col": Color(1.0, 0.30, 0.18), "sun_energy": 1.80,
		"rayleigh_col": Color(0.40, 0.20, 0.52), "rayleigh_coeff": 3.8,
		"mie_col": Color(1.0, 0.26, 0.16), "mie_coeff": 0.018, "turbidity": 20.0,
		"sky_energy": 1.04, "ambient_energy": 0.68, "exposure": 1.02,
		"fog_col": Color(0.84, 0.38, 0.34), "vol_albedo": Color(0.96, 0.44, 0.36), "vol_density": 0.0056,
	},
	{
		"hour": 19.60, "label": "Crepúsculo carmesí", "night": 0.70, "crimson": 0.42,
		"sun_col": Color(0.68, 0.32, 0.46), "sun_energy": 0.46,
		"rayleigh_col": Color(0.12, 0.13, 0.34), "rayleigh_coeff": 2.2,
		"mie_col": Color(0.70, 0.26, 0.36), "mie_coeff": 0.009, "turbidity": 10.0,
		"sky_energy": 0.36, "ambient_energy": 0.38, "exposure": 0.92,
		"fog_col": Color(0.24, 0.18, 0.32), "vol_albedo": Color(0.40, 0.28, 0.44), "vol_density": 0.0058,
	},
]

const PHASE_JUMPS := [6.10, 9.50, 12.50, 16.75, 18.20, 22.50]

func _ready() -> void:
	_resolve_nodes()
	_apply_hour(current_hour)

func _resolve_nodes() -> void:
	var root := get_parent()
	if not sun_light_path.is_empty():
		sun_light = get_node_or_null(sun_light_path) as DirectionalLight3D
	elif root != null:
		sun_light = root.get_node_or_null("SunLight") as DirectionalLight3D

	if not world_env_path.is_empty():
		world_env = get_node_or_null(world_env_path) as WorldEnvironment
	elif root != null:
		world_env = root.get_node_or_null("WorldEnvironment") as WorldEnvironment

	if not water_mesh_path.is_empty():
		water_mesh = get_node_or_null(water_mesh_path) as MeshInstance3D
	elif root != null:
		water_mesh = root.get_node_or_null("WaterSystem/LagoonAndRiver") as MeshInstance3D

	if root != null:
		waterfall_mesh = root.get_node_or_null("WaterfallSystem/SaltoAngelMesh") as MeshInstance3D
		god_rays_root = root.get_node_or_null("GodRayShafts") as Node3D

func set_hour(hour: float) -> void:
	current_hour = fposmod(hour, 24.0)
	_apply_hour(current_hour)

func advance_phase() -> String:
	for h in PHASE_JUMPS:
		if h > current_hour + 0.35:
			set_hour(h)
			return get_phase_label()
	set_hour(PHASE_JUMPS[0])
	return get_phase_label()

func get_clock_string() -> String:
	var h := int(floor(current_hour)) % 24
	var m := int(floor((current_hour - floor(current_hour)) * 60.0)) % 60
	return "%02d:%02d" % [h, m]

func get_phase_label() -> String:
	if current_hour < 4.5 or current_hour >= 20.4: return "Noche estrellada"
	if current_hour < 5.5: return "Madrugada"
	if current_hour < 7.2: return "Amanecer rojizo"
	if current_hour < 11.2: return "Mañana"
	if current_hour < 15.2: return "Mediodía"
	if current_hour < 17.5: return "Tarde dorada"
	if current_hour < 19.1: return "Atardecer rojizo"
	return "Crepúsculo"

func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventKey and event.pressed and not event.echo and event.keycode == KEY_T:
		advance_phase()

func _process(delta: float) -> void:
	if not paused and cycle_duration_seconds > 1.0:
		current_hour = fposmod(current_hour + (delta / cycle_duration_seconds) * 24.0, 24.0)
		_apply_hour(current_hour)

func _apply_hour(hour: float) -> void:
	if sun_light == null or world_env == null:
		_resolve_nodes()
	if sun_light == null or world_env == null or world_env.environment == null:
		return

	# Interpolar entre los 2 keyframes adyacentes en el ciclo circular de 24h
	var n := KEYFRAMES.size()
	var i0 := n - 1
	for i in n:
		if hour >= KEYFRAMES[i]["hour"]:
			i0 = i
	var i1 := (i0 + 1) % n
	var k0: Dictionary = KEYFRAMES[i0]
	var k1: Dictionary = KEYFRAMES[i1]
	var span: float = (24.0 - k0["hour"] + k1["hour"]) if i1 == 0 else (k1["hour"] - k0["hour"])
	var raw_u := fposmod(hour - k0["hour"], 24.0) / maxf(span, 0.001)
	var u := raw_u * raw_u * (3.0 - 2.0 * raw_u)

	night_factor = lerpf(k0["night"], k1["night"], u)
	crimson_factor = lerpf(k0["crimson"], k1["crimson"], u)

	# 1. Rotación dinámica de DirectionalLight3D (órbita solar de día / lunar de noche)
	var solar_angle := ((hour - 6.0) / 24.0) * TAU # 0=Este(06:00), PI/2=Cenit(12:00), PI=Oeste(18:00)
	var elevation_deg := rad_to_deg(asin(clampf(sin(solar_angle) * 0.92, -0.99, 0.99)))
	var azimuth_deg := lerpf(-68.0, -142.0, clampf(cos(solar_angle) * -0.5 + 0.5, 0.0, 1.0))

	if elevation_deg < -4.0:
		# Luz lunar alta durante la noche manteniendo sombras suaves
		var moon_elev := clampf(-elevation_deg * 0.72, 14.0, 58.0)
		sun_light.rotation_degrees = Vector3(-moon_elev, azimuth_deg + 180.0, 0.0)
	else:
		sun_light.rotation_degrees = Vector3(-maxf(elevation_deg, 2.2), azimuth_deg, 0.0)

	sun_light.light_color = (k0["sun_col"] as Color).lerp(k1["sun_col"] as Color, u)
	sun_light.light_energy = lerpf(k0["sun_energy"], k1["sun_energy"], u)
	sun_light.light_volumetric_fog_energy = lerpf(1.25, 2.45, crimson_factor) * (1.0 - night_factor * 0.62)

	# 2. Actualizar PhysicalSkyMaterial en tiempo real
	var env := world_env.environment
	if env.sky != null and env.sky.sky_material is PhysicalSkyMaterial:
		var sky_mat := env.sky.sky_material as PhysicalSkyMaterial
		sky_mat.rayleigh_color = (k0["rayleigh_col"] as Color).lerp(k1["rayleigh_col"] as Color, u)
		sky_mat.rayleigh_coefficient = lerpf(k0["rayleigh_coeff"], k1["rayleigh_coeff"], u)
		sky_mat.mie_color = (k0["mie_col"] as Color).lerp(k1["mie_col"] as Color, u)
		sky_mat.mie_coefficient = lerpf(k0["mie_coeff"], k1["mie_coeff"], u)
		sky_mat.turbidity = lerpf(k0["turbidity"], k1["turbidity"], u)
		sky_mat.energy_multiplier = lerpf(k0["sky_energy"], k1["sky_energy"], u)
		sky_mat.sun_disk_scale = lerpf(1.4, 2.6, crimson_factor) * (1.0 - night_factor * 0.65)

	# 3. Niebla exponencial, VolumetricFog y Bloom sutil de documental 4K (sin brillo artificial nocturno)
	env.ambient_light_energy = lerpf(k0["ambient_energy"], k1["ambient_energy"], u)
	env.tonemap_exposure = lerpf(k0["exposure"], k1["exposure"], u)
	env.fog_light_color = (k0["fog_col"] as Color).lerp(k1["fog_col"] as Color, u)
	env.fog_sun_scatter = lerpf(0.28, 0.72, crimson_factor) * (1.0 - night_factor * 0.75)
	env.volumetric_fog_albedo = (k0["vol_albedo"] as Color).lerp(k1["vol_albedo"] as Color, u)
	env.volumetric_fog_density = lerpf(k0["vol_density"], k1["vol_density"], u)
	env.glow_intensity = lerpf(0.36, 0.28, night_factor) + crimson_factor * 0.08
	env.glow_bloom = lerpf(0.06, 0.04, night_factor)
	env.glow_hdr_threshold = lerpf(1.12, 1.18, night_factor)

	# 4. Sincronizar agua tanínica, cachoeira e raios solares/lunares (God Rays)
	var sun_dir_vec := sun_light.global_transform.basis.z
	if water_mesh != null and water_mesh.material_override is ShaderMaterial:
		var wm := water_mesh.material_override as ShaderMaterial
		wm.set_shader_parameter("sun_dir", sun_dir_vec)
		wm.set_shader_parameter("night_factor", night_factor)
	if waterfall_mesh != null and waterfall_mesh.material_override is ShaderMaterial:
		var fm := waterfall_mesh.material_override as ShaderMaterial
		fm.set_shader_parameter("night_factor", night_factor)
	if god_rays_root != null:
		var ray_str := lerpf(0.16, 0.56, crimson_factor) * (1.0 - night_factor * 0.72) + night_factor * 0.14
		for child in god_rays_root.get_children():
			if child is MeshInstance3D and child.material_override is ShaderMaterial:
				var gm := child.material_override as ShaderMaterial
				gm.set_shader_parameter("intensity", ray_str)
				gm.set_shader_parameter("night_factor", night_factor)
				gm.set_shader_parameter("ray_color", sun_light.light_color)

	hour_changed.emit(current_hour, get_phase_label(), night_factor)
