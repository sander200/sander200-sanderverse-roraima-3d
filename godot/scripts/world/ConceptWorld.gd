extends Node3D
class_name ConceptWorld
## Mundo de conceito otimizado para mobile.
## Carrega texturas sob demanda e aplica LOD por distância.

const CONCEPT_DIR := "res://assets/concept_refs/"

const LOCATIONS: Array[Dictionary] = [
	{ "id": "laguna_canaima", "file": "798014960_1796950836066069.jpg", "pos": Vector3(0, 0, 400), "scale": 80.0 },
	{ "id": "salto_angel", "file": "921368379_1796950842722250.jpg", "pos": Vector3(40, 20, -80), "scale": 120.0 },
	{ "id": "rio_jaspe", "file": "312769999_1796950865440038.jpg", "pos": Vector3(-20, -2, 120), "scale": 60.0 },
	{ "id": "tepuis_neblina", "file": "311582885_1796950846904557.jpg", "pos": Vector3(80, 40, -160), "scale": 150.0 },
	{ "id": "morichal", "file": "752259933_1796950856305459.jpg", "pos": Vector3(-60, 0, 200), "scale": 70.0 },
	{ "id": "canon_diablo", "file": "70952735_1796950876938486.jpg", "pos": Vector3(15, -5, 40), "scale": 50.0 },
	{ "id": "playa_rosada", "file": "129267000_1796950882088618.jpg", "pos": Vector3(-30, 0, 380), "scale": 55.0 },
	{ "id": "cumbre_roraima", "file": "1041240728_1796950887526080.jpg", "pos": Vector3(0, 80, -220), "scale": 100.0 },
	{ "id": "pozo_azul", "file": "524360560_1796950893128577.jpg", "pos": Vector3(90, 5, -40), "scale": 45.0 },
	{ "id": "sabana_gran", "file": "25475269_1796950897687676.jpg", "pos": Vector3(120, 10, 100), "scale": 90.0 },
	{ "id": "kako_paru", "file": "646361635_1796950903800822.jpg", "pos": Vector3(-80, -3, 60), "scale": 55.0 },
	{ "id": "cueva_kavac", "file": "341757282_1796950916396402.jpg", "pos": Vector3(30, -10, -30), "scale": 40.0 },
	{ "id": "salto_catedral", "file": "685425376_1796950920794030.jpg", "pos": Vector3(60, 15, -100), "scale": 70.0 },
	{ "id": "aponguao", "file": "929094252_1796950928373892.jpg", "pos": Vector3(140, 20, 20), "scale": 65.0 },
	{ "id": "el_abismo", "file": "943528262_1796950934230391.jpg", "pos": Vector3(180, 30, -60), "scale": 80.0 },
	{ "id": "piedra_virgen", "file": "901133342_1796950942141560.jpg", "pos": Vector3(100, 25, 80), "scale": 50.0 },
	{ "id": "la_escalera", "file": "371003058_1796950946391328.jpg", "pos": Vector3(70, 40, 40), "scale": 45.0 },
	{ "id": "pozo_pacheco", "file": "690566730_1796950950407257.jpg", "pos": Vector3(110, 8, -20), "scale": 40.0 },
	{ "id": "salto_kawi", "file": "469832065_1796950966924961.jpg", "pos": Vector3(160, 18, 60), "scale": 55.0 },
	{ "id": "wadakapiapue", "file": "622208876_1796950973227016.jpg", "pos": Vector3(200, 50, 0), "scale": 90.0 },
	{ "id": "cerro_abismo", "file": "774339801_1796950979366741.jpg", "pos": Vector3(220, 35, -40), "scale": 70.0 },
	{ "id": "sima_aonda", "file": "211132201_1796950988924721.jpg", "pos": Vector3(-40, -15, -50), "scale": 35.0 },
	{ "id": "cueva_brewer", "file": "105370739_1796950994676726.jpg", "pos": Vector3(10, -20, -70), "scale": 30.0 },
	{ "id": "jacuzzis", "file": "1004189655_1796951001402334.jpg", "pos": Vector3(50, 15, -140), "scale": 40.0 },
	{ "id": "heliamphora", "file": "79476083_1796951011736699.jpg", "pos": Vector3(25, 25, -190), "scale": 25.0 },
]

var _planes: Array[Dictionary] = []
var _player: Node3D = null
var _lod_timer: float = 0.0
const LOD_INTERVAL := 0.4
const VISIBLE_DISTANCE := 180.0
const UNLOAD_DISTANCE := 280.0

func _ready() -> void:
	_build_placeholders()
	# Tenta achar o player
	await get_tree().process_frame
	_player = get_tree().get_first_node_in_group("player")

func _build_placeholders() -> void:
	for loc in LOCATIONS:
		var plane := MeshInstance3D.new()
		var mesh := PlaneMesh.new()
		mesh.size = Vector2(loc["scale"], loc["scale"] * 0.65)
		plane.mesh = mesh
		plane.rotation_degrees = Vector3(-90, 0, 0)
		plane.position = loc["pos"]
		plane.name = loc["id"]
		plane.visible = false
		add_child(plane)
		_planes.append({
			"node": plane,
			"loc": loc,
			"loaded": false,
			"backdrop": null,
		})

func _process(delta: float) -> void:
	if not _player:
		return
	_lod_timer += delta
	if _lod_timer < LOD_INTERVAL:
		return
	_lod_timer = 0.0
	_update_lod()

func _update_lod() -> void:
	var ppos := _player.global_position
	for entry in _planes:
		var node: MeshInstance3D = entry["node"]
		var dist := node.global_position.distance_to(ppos)
		if dist < VISIBLE_DISTANCE:
			if not entry["loaded"]:
				_load_texture(entry)
			node.visible = true
			if entry["backdrop"]:
				entry["backdrop"].visible = true
		elif dist > UNLOAD_DISTANCE:
			node.visible = false
			if entry["backdrop"]:
				entry["backdrop"].visible = false
			# Opcional: descarregar textura para economizar VRAM
			if entry["loaded"] and dist > UNLOAD_DISTANCE * 1.4:
				_unload_texture(entry)
		else:
			node.visible = dist < VISIBLE_DISTANCE + 40.0

func _load_texture(entry: Dictionary) -> void:
	var loc: Dictionary = entry["loc"]
	var path: String = CONCEPT_DIR + str(loc["file"])
	if not ResourceLoader.exists(path):
		return
	var tex: Texture2D = load(path)
	if not tex:
		return
	var mat := StandardMaterial3D.new()
	mat.albedo_texture = tex
	mat.roughness = 0.85
	mat.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS
	entry["node"].material_override = mat
	entry["loaded"] = true
	# Backdrop simples
	var backdrop := MeshInstance3D.new()
	var bd_mesh := PlaneMesh.new()
	bd_mesh.size = Vector2(loc["scale"] * 1.2, loc["scale"] * 0.75)
	backdrop.mesh = bd_mesh
	backdrop.position = loc["pos"] + Vector3(0, loc["scale"] * 0.3, -loc["scale"] * 0.35)
	var bd_mat := StandardMaterial3D.new()
	bd_mat.albedo_texture = tex
	bd_mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	backdrop.material_override = bd_mat
	backdrop.name = loc["id"] + "_bd"
	add_child(backdrop)
	entry["backdrop"] = backdrop

func _unload_texture(entry: Dictionary) -> void:
	entry["node"].material_override = null
	entry["loaded"] = false
	if entry["backdrop"]:
		entry["backdrop"].queue_free()
		entry["backdrop"] = null
