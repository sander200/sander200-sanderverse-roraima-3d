shader_type spatial;
render_mode cull_disabled, diffuse_burley, specular_schlick_ggx;

// Shader Forward+ de Vegetação Nativa de Canaima (Sanderverse: Aventuras en Roraima)
// 100% fotorrealismo natural de documentário 4K:
// - Subsurface Scattering real de clorofila (SSS_STRENGTH + BACKLIGHT) sob luz solar direta;
// - Vento orgânico baseado em ruído espacial 2D sincronizado com o clima;
// - Zero emissão artificial ou bioluminescência noturna.

uniform vec3 base_color : source_color = vec3(0.11, 0.31, 0.12);
uniform vec3 tip_color : source_color = vec3(0.24, 0.48, 0.18);
uniform vec3 sss_color : source_color = vec3(0.36, 0.68, 0.22);
uniform float sss_strength : hint_range(0.0, 1.0) = 0.58;
uniform float backlight_strength : hint_range(0.0, 1.5) = 0.52;
uniform float roughness_val : hint_range(0.05, 1.0) = 0.46;
uniform float clearcoat_val : hint_range(0.0, 1.0) = 0.24;

// Vento orgânico baseado em ruído
uniform float wind_strength : hint_range(0.0, 2.5) = 0.40;
uniform vec2 wind_dir = vec2(0.82, 0.57);
uniform float wind_scale : hint_range(0.02, 0.5) = 0.085;
uniform float sway_height_ref : hint_range(0.3, 16.0) = 4.5;
uniform float night_factor : hint_range(0.0, 1.0) = 0.0;

varying vec3 v_world_pos;
varying float v_height_t;

float hash21(vec2 p) {
	p = fract(p * vec2(123.34, 456.21));
	p += dot(p, p + 45.32);
	return fract(p.x * p.y);
}

float vnoise(vec2 p) {
	vec2 i = floor(p);
	vec2 f = fract(p);
	f = f * f * (3.0 - 2.0 * f);
	float a = hash21(i);
	float b = hash21(i + vec2(1.0, 0.0));
	float c = hash21(i + vec2(0.0, 1.0));
	float d = hash21(i + vec2(1.0, 1.0));
	return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

void vertex() {
	vec3 wp = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	v_world_pos = wp;
	v_height_t = clamp(VERTEX.y / max(0.25, sway_height_ref), 0.0, 1.0);

	// Rajadas de vento baseadas em ruído 2D propagando pelas copas, samambaias e morichales
	vec2 wdir = normalize(wind_dir + vec2(0.0001));
	vec2 n_uv = wp.xz * wind_scale - wdir * (TIME * 0.42);
	float gust = vnoise(n_uv) * 0.65 + vnoise(n_uv * 2.1 + 3.7) * 0.35;
	float phase = TIME * (1.55 + wind_strength * 0.65) + wp.x * 0.28 + wp.z * 0.24;
	float sway = (sin(phase) * 0.55 + (gust - 0.45) * 1.15) * wind_strength * (0.28 + 0.72 * v_height_t * v_height_t);
	float flutter = sin(TIME * 4.3 + wp.x * 1.9 + wp.z * 1.7) * 0.045 * wind_strength * v_height_t;

	VERTEX.x += (wdir.x * sway + flutter);
	VERTEX.z += (wdir.y * sway + flutter * 0.8);
	VERTEX.y -= abs(sway) * 0.08 * v_height_t;
}

void fragment() {
	float micro = vnoise(v_world_pos.xz * 2.8 + vec2(v_world_pos.y * 1.4));
	vec3 col = mix(base_color, tip_color, clamp(v_height_t * 0.82 + micro * 0.22, 0.0, 1.0));
	col *= COLOR.rgb;

	ALBEDO = col;
	ROUGHNESS = clamp(roughness_val - micro * 0.08, 0.12, 0.92);
	METALLIC = 0.0;
	CLEARCOAT = clearcoat_val;
	CLEARCOAT_ROUGHNESS = 0.18;

	// Subsurface Scattering realista de clorofila sob luz solar (desliga naturalmente à noite)
	float day_gate = 1.0 - smoothstep(0.18, 0.68, night_factor);
	SSS_STRENGTH = sss_strength * day_gate;
	SSS_TRANSMITTANCE_COLOR = vec4(sss_color, 1.0);
	SSS_TRANSMITTANCE_DEPTH = 0.22;
	SSS_TRANSMITTANCE_BOOST = 0.48;
	BACKLIGHT = sss_color * backlight_strength * (0.50 + 0.50 * v_height_t) * day_gate;
}
