extends Node3D
class_name ConceptWorld
## Mundo construído a partir das imagens de conceito Canaima.
## Cada imagem vira um ambiente 3D explorável (plano texturizado + profundidade).

const CONCEPT_DIR := "res://assets/concept_refs/"

## Locais principais mapeados para as imagens (ordem aproximada da jornada)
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

func _ready() -> void:
	_build_world()

func _build_world() -> void:
	for loc in LOCATIONS:
		_create_location(loc)

func _create_location(loc: Dictionary) -> void:
	var path := CONCEPT_DIR + loc["file"]
	if not ResourceLoader.exists(path):
		push_warning("Concept image missing: " + path)
		return
	
	# Plano vertical texturizado (fundo cinematográfico)
	var plane := MeshInstance3D.new()
	var mesh := PlaneMesh.new()
	mesh.size = Vector2(loc["scale"], loc["scale"] * 0.65)
	plane.mesh = mesh
	plane.rotation_degrees = Vector3(-90, 0, 0)  # deitado no chão
	plane.position = loc["pos"]
	
	var mat := StandardMaterial3D.new()
	mat.albedo_texture = load(path)
	mat.roughness = 0.85
	mat.metallic = 0.0
	mat.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS
	plane.material_override = mat
	plane.name = loc["id"]
	add_child(plane)
	
	# Plano vertical de fundo (skyline do local)
	var backdrop := MeshInstance3D.new()
	var bd_mesh := PlaneMesh.new()
	bd_mesh.size = Vector2(loc["scale"] * 1.4, loc["scale"] * 0.9)
	backdrop.mesh = bd_mesh
	backdrop.position = loc["pos"] + Vector3(0, loc["scale"] * 0.35, -loc["scale"] * 0.4)
	backdrop.rotation_degrees = Vector3(0, 0, 0)
	var bd_mat := StandardMaterial3D.new()
	bd_mat.albedo_texture = load(path)
	bd_mat.roughness = 0.9
	bd_mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	backdrop.material_override = bd_mat
	backdrop.name = loc["id"] + "_backdrop"
	add_child(backdrop)
