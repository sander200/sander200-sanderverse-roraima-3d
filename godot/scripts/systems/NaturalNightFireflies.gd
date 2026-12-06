extends Node3D
class_name NaturalNightFireflies

## Sistema Noturno Natural de Vaga-lumes Ribeirinhos (Parque Nacional Canaima — Godot 4.5 Forward+)
## Substitui qualquer bioluminescência artificial por vaga-lumes tropicais reais (Lampyridae):
##  - Surgem estritamente à noite sobre as margens dos rios tanínicos, morichales e base do Salto Ángel;
##  - Piscar intermitente quente amarelo-esverdeado orgânico, zero plantas neon ou luzes artificiais.

var _fireflies: GPUParticles3D
var _firefly_mat: StandardMaterial3D
var _night_factor: float = 0.0
var _time: float = 0.0


func setup(_player_ref: Node3D = null, _height_fn: Callable = Callable()) -> void:
	_build_river_fireflies()
	set_night_factor(0.0)


func _build_river_fireflies() -> void:
	_fireflies = GPUParticles3D.new()
	_fireflies.name = "RiverFireflies"
	_fireflies.amount = 110
	_fireflies.lifetime = 5.4
	_fireflies.preprocess = 2.0
	_fireflies.randomness = 0.65
	_fireflies.visibility_aabb = AABB(Vector3(-180, -4, -180), Vector3(360, 26, 360))
	_fireflies.position = Vector3(4.0, 2.8, 35.0)
	_fireflies.emitting = false

	var proc := ParticleProcessMaterial.new()
	proc.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_BOX
	proc.emission_box_extents = Vector3(135.0, 2.2, 145.0)
	proc.direction = Vector3(0, 1, 0)
	proc.spread = 180.0
	proc.initial_velocity_min = 0.14
	proc.initial_velocity_max = 0.48
	proc.gravity = Vector3(0, 0.015, 0)
	proc.turbulence_enabled = true
	proc.turbulence_noise_strength = 0.65
	proc.turbulence_noise_scale = 2.4
	proc.scale_min = 0.05
	proc.scale_max = 0.11

	# Pulso orgânico de acender/apagar realista (vaga-lume natural)
	var grad := Gradient.new()
	grad.offsets = PackedFloat32Array([0.0, 0.18, 0.28, 0.42, 0.72, 0.84, 1.0])
	grad.colors = PackedColorArray([
		Color(0.88, 0.96, 0.44, 0.0),
		Color(0.92, 0.98, 0.48, 0.95),
		Color(0.86, 0.94, 0.42, 0.05),
		Color(0.86, 0.94, 0.42, 0.0),
		Color(0.94, 0.96, 0.46, 0.88),
		Color(0.88, 0.95, 0.44, 0.05),
		Color(0.88, 0.95, 0.44, 0.0),
	])
	var grad_tex := GradientTexture1D.new()
	grad_tex.gradient = grad
	proc.color_ramp = grad_tex
	_fireflies.process_material = proc

	var quad := QuadMesh.new()
	quad.size = Vector2(0.18, 0.18)
	_firefly_mat = StandardMaterial3D.new()
	_firefly_mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	_firefly_mat.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
	_firefly_mat.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED
	_firefly_mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	_firefly_mat.vertex_color_use_as_albedo = true
	_firefly_mat.albedo_color = Color(0.94, 0.98, 0.52, 0.88)
	_firefly_mat.no_depth_test = false
	quad.material = _firefly_mat
	_fireflies.draw_pass_1 = quad

	add_child(_fireflies)


func set_night_factor(nf: float) -> void:
	_night_factor = clampf(nf, 0.0, 1.0)
	var active := _night_factor > 0.24
	if _fireflies:
		_fireflies.emitting = active
		_fireflies.visible = active
	if _firefly_mat:
		var a := clampf((_night_factor - 0.24) / 0.45, 0.0, 1.0)
		_firefly_mat.albedo_color = Color(0.94, 0.98, 0.52, a * 0.90)


func _process(delta: float) -> void:
	_time += delta
	if _fireflies and _fireflies.visible:
		# Leve deriva sobre os rios e morichales acompanhando a brisa noturna
		_fireflies.position.y = 2.6 + sin(_time * 0.45) * 0.35
