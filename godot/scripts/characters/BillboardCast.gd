class_name BillboardCast
extends RefCounted
## Elenco oficial em sprite 2.5D (folhas de art/sprites). Não altera rosto, roupa nem proporção.

static func make(kind: String, pos: Vector3) -> Node3D:
	var root := Node3D.new()
	root.name = kind.capitalize()
	root.position = pos
	root.set_meta("cast_id", kind)
	var vis := SpriteCharacter.new()
	vis.name = "Body"
	vis.sprite_id = kind
	root.add_child(vis)
	vis.setup()
	if kind in ["calopsita", "calopsita_cinza", "paloma"]:
		root.set_meta("is_bird", true)
	var info: Array = SpriteCharacter.DB.get(kind, [1.7, 348, 22, "human"])
	var h := float(info[0])
	var col := StaticBody3D.new()
	var cs := CollisionShape3D.new()
	var sh := CapsuleShape3D.new()
	sh.radius = 0.28 if h >= 1.2 else 0.22
	sh.height = maxf(0.55, h * 0.62)
	cs.shape = sh
	cs.position.y = sh.height * 0.5
	col.add_child(cs)
	root.add_child(col)
	var marker := NpcMarker.new()
	marker.name = "HeadMarker"
	marker.position = Vector3(0, h + 0.1, 0)
	marker.show_radius = 4.0
	var gem := MeshInstance3D.new()
	var sm := SphereMesh.new()
	sm.radius = 0.04
	sm.height = 0.08
	var mat := StandardMaterial3D.new()
	mat.albedo_color = Color(1.0, 0.84, 0.28)
	mat.emission_enabled = true
	mat.emission = Color(1.0, 0.8, 0.2)
	mat.emission_energy_multiplier = 0.6
	gem.mesh = sm
	gem.material_override = mat
	gem.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	marker.add_child(gem)
	root.add_child(marker)
	return root
