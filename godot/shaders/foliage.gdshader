// Folhagem (moriches e árvores da selva) com aparência mais natural: iluminação
// física (sem toon), aglomerados de folhas por ruído em espaço de mundo, contorno
// recortado (alpha scissor) para quebrar a silhueta das copas, translucidez ao sol.
shader_type spatial;
render_mode cull_disabled, diffuse_burley, specular_schlick_ggx;

uniform float wind_strength = 0.25;
uniform float hue_jitter = 0.18;
uniform float leaf_scale = 2.2;
uniform float edge_cut = 0.55;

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
	float sway = sin(TIME * 1.2 + w.x * 0.3 + w.z * 0.2) * 0.7 + sin(TIME * 2.7 + VERTEX.y + w.x) * 0.3;
	VERTEX.x += sway * COLOR.a * wind_strength;
	VERTEX.z += cos(TIME * 1.0 + w.z * 0.25) * COLOR.a * wind_strength * 0.5;
	float j = fract(sin(dot(w.xz, vec2(12.9898, 78.233))) * 43758.5453);
	// verdes menos saturados / mais escuros, como folhagem real sob o sol tropical
	vec3 c = COLOR.rgb * (1.0 - hue_jitter * 0.5 + hue_jitter * j);
	float l = dot(c, vec3(0.3, 0.59, 0.11));
	v_col = mix(vec3(l), c, 0.75) * 0.8;
	v_wp = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	v_sway = COLOR.a;
}

void fragment() {
	float n1 = vnoise(v_wp * leaf_scale);
	float n2 = vnoise(v_wp * leaf_scale * 3.1 + 7.0);
	float leaf = n1 * 0.6 + n2 * 0.4;
	vec3 col = v_col * mix(0.55, 1.2, leaf);
	col = mix(col, col * vec3(1.15, 1.1, 0.7), smoothstep(0.7, 0.9, n2) * 0.5);  // folhas velhas amareladas
	ALBEDO = col;
	BACKLIGHT = col * 0.6;
	ROUGHNESS = 0.7;
	SPECULAR = 0.35;
	// recorte só nas copas (COLOR.a ~0.35); troncos e palmas ficam sólidos
	float fres = 1.0 - abs(dot(NORMAL, VIEW));
	ALPHA = (v_sway > 0.25 && v_sway < 0.45) ? clamp(leaf + 0.45 - fres * edge_cut, 0.0, 1.0) : 1.0;
	ALPHA_SCISSOR_THRESHOLD = 0.42;
}
