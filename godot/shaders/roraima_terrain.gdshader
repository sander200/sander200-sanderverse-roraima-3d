shader_type spatial;
render_mode blend_mix, depth_draw_opaque, cull_back, diffuse_burley, specular_schlick_ggx;

uniform vec3 sand_color : source_color = vec3(0.66, 0.56, 0.36);
uniform vec3 grass_color : source_color = vec3(0.24, 0.34, 0.12);
uniform vec3 dry_grass_color : source_color = vec3(0.42, 0.38, 0.16);
uniform vec3 rock_color : source_color = vec3(0.18, 0.16, 0.15);
uniform vec3 rock_highlight : source_color = vec3(0.45, 0.32, 0.22);

uniform float grass_start_height = 1.2;
uniform float rock_slope_threshold : hint_range(0.0, 1.0) = 0.62;
uniform float detail_scale = 0.45;

varying vec3 v_world_pos;
varying vec3 v_world_normal;

float hash(vec2 p) {
	return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float noise(vec2 p) {
	vec2 i = floor(p);
	vec2 f = fract(p);
	vec2 u = f * f * (3.0 - 2.0 * f);
	return mix(mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
	           mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}

float fbm(vec2 p) {
	float v = 0.0;
	float a = 0.5;
	for (int i = 0; i < 4; i++) {
		v += a * noise(p);
		p *= 2.03;
		a *= 0.5;
	}
	return v;
}

void vertex() {
	v_world_pos = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	v_world_normal = normalize((MODEL_MATRIX * vec4(NORMAL, 0.0)).xyz);
}

void fragment() {
	vec2 uv_world = v_world_pos.xz * detail_scale;
	float n_macro = fbm(uv_world * 0.18);
	float n_micro = fbm(uv_world * 1.4);

	// 1. Mistura de Grama do Lavrado (verde + dourado seco)
	vec3 lavrado = mix(grass_color, dry_grass_color, smoothstep(0.3, 0.75, n_macro));

	// 2. Transição Areia / Margem de Rio por Altura
	float height_mask = smoothstep(grass_start_height - 0.6, grass_start_height + 0.8, v_world_pos.y + (n_macro - 0.5) * 0.7);
	vec3 ground_col = mix(sand_color * (0.9 + 0.2 * n_micro), lavrado, height_mask);

	// 3. Rocha Estratificada de Tepui nas Encostas Íngremes
	float slope = clamp(v_world_normal.y, 0.0, 1.0);
	float strata = sin(v_world_pos.y * 2.8 + n_macro * 4.0) * 0.5 + 0.5;
	vec3 cliff_col = mix(rock_color, rock_highlight, smoothstep(0.4, 0.85, strata) * 0.65);

	float rock_mask = smoothstep(rock_slope_threshold - 0.12, rock_slope_threshold + 0.08, slope);
	vec3 final_albedo = mix(cliff_col, ground_col, rock_mask);

	// 4. Perturbação de Normal para relevo visual
	float h_dx = fbm((uv_world + vec2(0.03, 0.0)) * 1.2) - fbm((uv_world - vec2(0.03, 0.0)) * 1.2);
	float h_dz = fbm((uv_world + vec2(0.0, 0.03)) * 1.2) - fbm((uv_world - vec2(0.0, 0.03)) * 1.2);
	vec3 perturbed_normal = normalize(NORMAL + vec3(h_dx * 0.35, 0.0, h_dz * 0.35));

	ALBEDO = final_albedo;
	NORMAL = perturbed_normal;
	ROUGHNESS = mix(0.92, 0.78, rock_mask);
	SPECULAR = 0.15;
}
