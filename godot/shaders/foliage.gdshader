// Folhagem nativa de Canaima (moriches e árvores da selva) — 100% fotorrealismo natural:
// iluminação física, aglomerados de folhas por ruído em espaço de mundo, contorno recortado
// (alpha scissor) e translucidez natural (Subsurface Scattering) sob o sol.
shader_type spatial;
render_mode cull_disabled, diffuse_burley, specular_schlick_ggx;

uniform float wind_strength = 0.32;
uniform vec2 wind_dir = vec2(0.82, 0.57);
uniform float hue_jitter = 0.18;
uniform float leaf_scale = 2.2;
uniform float edge_cut = 0.55;
uniform vec3 sss_leaf : source_color = vec3(0.36, 0.68, 0.22);
uniform float night_factor : hint_range(0.0, 1.0) = 0.0;

varying vec3 v_col;
varying vec3 v_wp;
varying float v_sway;

float hash3(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float vnoise(vec3 p) {
	vec3 i = floor(p); vec3 f = fract(p); f = f * f * (3.0 - 2.0 * f);
	float a = mix(mix(hash3(i), hash3(i + vec3(1, 0, 0)), f.x), mix(hash3(i + vec3(0, 1, 0)), hash3(i + vec3(1, 1, 0)), f.x), f.y);
	float b = mix(mix(hash3(i + vec3(0, 0, 1)), hash3(i + vec3(1, 0, 1)), f.x), mix(hash3(i + vec3(0, 1, 1)), hash3(i + vec3(1, 1, 1)), f.x), f.y);
	return mix(a, b, f.z);
}

void vertex() {
	vec3 w = (MODEL_MATRIX * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
	vec2 wd = normalize(wind_dir + vec2(0.0001));
	float gust = vnoise(vec3(w.xz * 0.07 - wd * (TIME * 0.38), TIME * 0.18));
	float sway = sin(TIME * 1.25 + w.x * 0.3 + w.z * 0.2) * 0.55 + (gust - 0.45) * 1.25 + sin(TIME * 2.9 + VERTEX.y + w.x) * 0.25;
	VERTEX.x += wd.x * sway * COLOR.a * wind_strength;
	VERTEX.z += wd.y * sway * COLOR.a * wind_strength;
	float j = fract(sin(dot(w.xz, vec2(12.9898, 78.233))) * 43758.5453);
	vec3 c = COLOR.rgb * (1.0 - hue_jitter * 0.5 + hue_jitter * j);
	float l = dot(c, vec3(0.3, 0.59, 0.11));
	v_col = mix(vec3(l), c, 0.84) * 0.85;
	v_wp = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	v_sway = COLOR.a;
}

void fragment() {
	float n1 = vnoise(v_wp * leaf_scale);
	float n2 = vnoise(v_wp * leaf_scale * 3.1 + 7.0);
	float leaf = n1 * 0.6 + n2 * 0.4;
	vec3 col = v_col * mix(0.55, 1.22, leaf);
	col = mix(col, col * vec3(1.12, 1.10, 0.74), smoothstep(0.7, 0.9, n2) * 0.42);
	ALBEDO = col;
	// Subsurface Scattering natural de folhagem tropical ao sol (zero brilho artificial noturno)
	float day_gate = 1.0 - smoothstep(0.18, 0.68, night_factor);
	SSS_STRENGTH = 0.58 * day_gate;
	SSS_TRANSMITTANCE_COLOR = vec4(mix(col, sss_leaf, 0.45), 1.0);
	SSS_TRANSMITTANCE_DEPTH = 0.22;
	SSS_TRANSMITTANCE_BOOST = 0.46;
	BACKLIGHT = mix(col, sss_leaf, 0.40) * 0.62 * day_gate;
	ROUGHNESS = mix(0.64, 0.40, leaf);
	SPECULAR = 0.36;
	CLEARCOAT = 0.20;
	CLEARCOAT_ROUGHNESS = 0.28;
	// recorte só nas copas (COLOR.a ~0.35); troncos e palmas ficam sólidos
	float fres = 1.0 - abs(dot(NORMAL, VIEW));
	ALPHA = (v_sway > 0.25 && v_sway < 0.45) ? clamp(leaf + 0.45 - fres * edge_cut, 0.0, 1.0) : 1.0;
	ALPHA_SCISSOR_THRESHOLD = 0.42;
}
