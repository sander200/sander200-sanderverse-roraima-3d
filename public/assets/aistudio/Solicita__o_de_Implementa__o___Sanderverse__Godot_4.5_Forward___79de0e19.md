# Solicitação de Implementação Técnica — Sanderverse (Godot 4.5 Forward+)

Aplique as seguintes melhorias visuais, de shaders e de scripts na cena principal do jogo (**Sanderverse**), mantendo o estilo **Cinematic Stylized Semi-Realistic 2.5D** inspirado nas paisagens de Roraima (tepuis, lavrado, margens de rios e orquídeas).

---

## 1. Objetivo das Alterações

1. **Terreno e Paredões (Tepui):** Substituir o aspecto liso e chapado por um shader procedimental PBR com transição natural entre areia/margem, vegetação de lavrado e rocha estratificada nas encostas íngremes, incluindo micro-relevo de normais.
2. **Vegetação e Orquídeas:** Distribuir tufos de capim, folhagens e orquídeas em agrupamentos orgânicos (*clusters*) assentes na altura real do terreno via `MultiMeshInstance3D`, com oscilação suave ao vento.
3. **Personagens (Sprites):** Garantir troca determinística de quadros por estado e direção, rotação horizontal estável voltada para a câmera e sombra de contato sob os pés.
4. **Marcadores de NPC:** Reduzir o tamanho do indicador visual sobre os NPCs (como Nayara), ancorando-o logo acima da cabeça, exibindo-o apenas dentro do raio de interação e ocultando-o durante diálogos.
5. **Iluminação e Atmosfera:** Configurar `DirectionalLight3D` e `WorldEnvironment` (SSAO, Fog de profundidade e Tonemap ACES) para eliminar o visual plano e integrar o horizonte.

---

## 2. Shaders a Aplicar

### 2.1. Terreno e Encostas (`res://shaders/roraima_terrain.gdshader`)
Aplicar em um `ShaderMaterial` no `MeshInstance3D` do terreno:

```glsl
shader_type spatial;
render_mode cull_back, depth_draw_opaque;

uniform vec3 sand_color : source_color = vec3(0.66, 0.56, 0.36);
uniform vec3 grass_color : source_color = vec3(0.24, 0.34, 0.12);
uniform vec3 dry_grass_color : source_color = vec3(0.42, 0.38, 0.16);
uniform vec3 rock_color : source_color = vec3(0.18, 0.16, 0.15);
uniform vec3 rock_highlight : source_color = vec3(0.45, 0.32, 0.22);

uniform float grass_start_height : hint_range(-10.0, 50.0) = 1.2;
uniform float rock_slope_threshold : hint_range(0.0, 1.0) = 0.62;
uniform float detail_scale : hint_range(0.05, 5.0) = 0.45;
uniform float roughness_min : hint_range(0.1, 1.0) = 0.55;
uniform float roughness_max : hint_range(0.1, 1.0) = 0.95;

varying vec3 v_world_pos;
varying vec3 v_world_normal;

float hash21(vec2 p) {
	p = fract(p * vec2(123.34, 456.21));
	p += dot(p, p + 45.32);
	return fract(p.x * p.y);
}

float value_noise(vec2 p) {
	vec2 i = floor(p);
	vec2 f = fract(p);
	vec2 u = f * f * (3.0 - 2.0 * f);

	float a = hash21(i);
	float b = hash21(i + vec2(1.0, 0.0));
	float c = hash21(i + vec2(0.0, 1.0));
	float d = hash21(i + vec2(1.0, 1.0));

	return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fbm(vec2 p) {
	float val = 0.0;
	float amp = 0.5;
	for (int i = 0; i < 4; i++) {
		val += amp * value_noise(p);
		p *= 2.03;
		amp *= 0.5;
	}
	return val;
}

void vertex() {
	vec4 wp = MODEL_MATRIX * vec4(VERTEX, 1.0);
	v_world_pos = wp.xyz;
	v_world_normal = normalize((MODEL_MATRIX * vec4(NORMAL, 0.0)).xyz);
}

void fragment() {
	vec3 n = normalize(v_world_normal);
	float flatness = clamp(n.y, 0.0, 1.0);
	float slope = 1.0 - flatness;

	float n_macro = fbm(v_world_pos.xz * detail_scale * 0.25);
	float n_micro = fbm(v_world_pos.xz * detail_scale * 2.4 + vec2(11.3, 7.1));
	float strata = fbm(vec2(v_world_pos.x * 0.08 + v_world_pos.z * 0.08, v_world_pos.y * 0.45));

	float dry_mask = smoothstep(0.35, 0.75, n_macro);
	vec3 veg_col = mix(grass_color, dry_grass_color, dry_mask);
	veg_col *= mix(0.82, 1.18, n_micro);

	float height_blend = smoothstep(grass_start_height - 0.6, grass_start_height + 1.8, v_world_pos.y + (n_macro - 0.5) * 1.4);
	vec3 base_col = mix(sand_color * mix(0.88, 1.12, n_micro), veg_col, height_blend);

	vec3 cliff_col = mix(rock_color, rock_highlight, clamp(strata * 0.85 + n_micro * 0.25, 0.0, 1.0));
	float rock_mask = smoothstep(rock_slope_threshold - 0.12, rock_slope_threshold + 0.12, slope + (n_micro - 0.5) * 0.12);

	vec3 final_albedo = mix(base_col, cliff_col, rock_mask);

	float h_dx = fbm((v_world_pos.xz + vec2(0.15, 0.0)) * detail_scale * 3.0) - n_micro;
	float h_dz = fbm((v_world_pos.xz + vec2(0.0, 0.15)) * detail_scale * 3.0) - n_micro;
	NORMAL = normalize(NORMAL + vec3(-h_dx * 1.4, 0.0, -h_dz * 1.4));

	ALBEDO = final_albedo;
	ROUGHNESS = mix(roughness_max, roughness_min, clamp(slope * 0.6 + (1.0 - n_micro) * 0.2, 0.0, 1.0));
	SPECULAR = 0.3;
}
```

### 2.2. Vento Suave para Plantas e Orquídeas (`res://shaders/foliage_wind.gdshader`)
Aplicar no material dos meshes de capim, folhagens e orquídeas:

```glsl
shader_type spatial;
render_mode cull_disabled, depth_draw_opaque;

uniform sampler2D albedo_tex : source_color, filter_linear_mipmap;
uniform float wind_strength : hint_range(0.0, 0.25) = 0.035;
uniform float wind_speed : hint_range(0.0, 6.0) = 1.5;
uniform float roughness_val : hint_range(0.0, 1.0) = 0.68;

void vertex() {
	float top_factor = clamp(1.0 - UV.y, 0.0, 1.0);
	vec4 inst_world = MODEL_MATRIX * vec4(0.0, 0.0, 0.0, 1.0);
	float phase = inst_world.x * 1.37 + inst_world.z * 1.73;

	VERTEX.x += sin(TIME * wind_speed + phase) * wind_strength * top_factor;
	VERTEX.z += cos(TIME * wind_speed * 0.82 + phase) * wind_strength * 0.65 * top_factor;
}

void fragment() {
	vec4 tex = texture(albedo_tex, UV);
	if (tex.a < 0.45) {
		discard;
	}
	ALBEDO = tex.rgb * COLOR.rgb;
	ROUGHNESS = roughness_val;
	SPECULAR = 0.35;
}
```

---

## 3. Scripts GDScript a Implementar

### 3.1. Distribuição de Vegetação e Orquídeas (`res://scripts/foliage_spawner.gd`)
Anexar ao nó `MultiMeshInstance3D` de vegetação e conectar `get_terrain_height(x, z)` à altura real do solo:

```gdscript
extends MultiMeshInstance3D

@export var instance_count: int = 1200
@export var area_size: Vector2 = Vector2(60.0, 60.0)
@export var min_scale: float = 0.75
@export var max_scale: float = 1.35
@export var cluster_seed: int = 42
@export var color_tints: PackedColorArray = PackedColorArray([
	Color(1.0, 1.0, 1.0, 1.0),
	Color(0.92, 0.85, 1.0, 1.0),
	Color(1.0, 0.95, 0.98, 1.0)
])

var _rng := RandomNumberGenerator.new()

func _ready() -> void:
	_rng.seed = cluster_seed
	populate()

func get_terrain_height(_x: float, _z: float) -> float:
	return 0.0

func populate() -> void:
	if multimesh == null:
		multimesh = MultiMesh.new()
		multimesh.transform_format = MultiMesh.TRANSFORM_3D
		multimesh.use_colors = true

	multimesh.instance_count = instance_count

	var centers: Array[Vector2] = []
	for i in range(28):
		centers.append(Vector2(
			_rng.randf_range(-area_size.x * 0.5, area_size.x * 0.5),
			_rng.randf_range(-area_size.y * 0.5, area_size.y * 0.5)
		))

	for i in range(instance_count):
		var c := centers[_rng.randi() % centers.size()]
		var radius := _rng.randf_range(0.0, 4.5)
		var angle := _rng.randf_range(0.0, TAU)

		var x := clampf(c.x + cos(angle) * radius, -area_size.x * 0.5, area_size.x * 0.5)
		var z := clampf(c.y + sin(angle) * radius, -area_size.y * 0.5, area_size.y * 0.5)
		var y := get_terrain_height(x, z)

		var s := _rng.randf_range(min_scale, max_scale)
		var basis := Basis.from_euler(Vector3(0.0, _rng.randf_range(0.0, TAU), 0.0)).scaled(Vector3.ONE * s)
		multimesh.set_instance_transform(i, Transform3D(basis, Vector3(x, y, z)))

		if color_tints.size() > 0:
			multimesh.set_instance_color(i, color_tints[_rng.randi() % color_tints.size()])
```

### 3.2. Controle de Sprite3D dos Personagens (`res://scripts/character_sprite_3d.gd`)
Anexar ao nó controlador do personagem (`Player` e NPCs) com `alpha_cut = ALPHA_CUT_DISCARD` no `Sprite3D`:

```gdscript
extends Node3D

@export var sprite_3d: Sprite3D
@export var walk_frames: Array[int] = [0, 1, 2, 3]
@export var idle_frame: int = 0
@export var fps: float = 8.0

var _anim_timer: float = 0.0
var _frame_idx: int = 0
var _is_moving: bool = false

func set_moving(moving: bool, move_dir: Vector3 = Vector3.ZERO) -> void:
	_is_moving = moving
	if sprite_3d == null:
		return

	if abs(move_dir.x) > 0.05:
		sprite_3d.flip_h = move_dir.x < 0.0

	if not _is_moving:
		_frame_idx = 0
		_anim_timer = 0.0
		sprite_3d.frame = idle_frame

func update_sprite(delta: float, camera: Camera3D) -> void:
	if sprite_3d == null:
		return

	if camera != null:
		var target := Vector3(camera.global_position.x, sprite_3d.global_position.y, camera.global_position.z)
		if sprite_3d.global_position.distance_to(target) > 0.01:
			sprite_3d.look_at(target, Vector3.UP)
			sprite_3d.rotate_y(PI)

	if _is_moving and walk_frames.size() > 0:
		_anim_timer += delta
		var step := 1.0 / maxf(1.0, fps)
		while _anim_timer >= step:
			_anim_timer -= step
			_frame_idx = (_frame_idx + 1) % walk_frames.size()
			sprite_3d.frame = walk_frames[_frame_idx]
```

### 3.3. Marcador Discreto sobre NPCs (`res://scripts/npc_marker.gd`)
Anexar a um `Marker3D` posicionado logo acima da cabeça de cada NPC:

```gdscript
extends Node3D

@export var player_path: NodePath
@export var show_radius: float = 3.5
@export var bob_height: float = 0.05
@export var bob_speed: float = 2.8
@export var is_dialogue_open: bool = false

var _player: Node3D
var _base_y: float
var _t: float = 0.0

func _ready() -> void:
	_base_y = position.y
	visible = false
	if player_path != NodePath():
		_player = get_node_or_null(player_path)

func _process(delta: float) -> void:
	if is_dialogue_open or _player == null:
		visible = false
		return

	var dist := global_position.distance_to(_player.global_position)
	visible = dist <= show_radius
	if not visible:
		return

	_t += delta * bob_speed
	position.y = _base_y + sin(_t) * bob_height

	var cam := get_viewport().get_camera_3d()
	if cam != null:
		var look_pos := Vector3(cam.global_position.x, global_position.y, cam.global_position.z)
		if global_position.distance_to(look_pos) > 0.01:
			look_at(look_pos, Vector3.UP)
```

---

## 4. Configuração de Iluminação e Ambiente (Forward+)

- **`DirectionalLight3D`:**
  - `shadow_enabled = true`
  - `directional_shadow_mode = SHADOW_PARALLEL_4_SPLITS`
  - `shadow_bias = 0.03`
  - `light_color = Color(1.0, 0.93, 0.82)`
  - `light_energy = 1.8`
- **`WorldEnvironment` (`Environment`):**
  - `ssao_enabled = true`, `ssao_radius = 1.6`, `ssao_intensity = 1.8`
  - `fog_enabled = true`, `fog_mode = FOG_MODE_DEPTH`, `fog_density = 0.008`, `fog_sun_scatter = 0.25`, `fog_light_color = Color(0.86, 0.90, 0.95, 1.0)`
  - `tonemap_mode = TONEMAP_ACES`, `tonemap_exposure = 1.05`
  - `glow_enabled = true` com `glow_hdr_threshold = 1.1`