// res://shaders/sabana_grass.gdshader
// Shader de Vértices para Capim Dourado da Gran Sabana e Samambaias (MultiMeshInstance3D)
shader_type spatial;
render_mode cull_disabled, diffuse_burley, specular_schlick_ggx;

uniform vec4 base_color : source_color = vec4(0.22, 0.34, 0.12, 1.0);
uniform vec4 tip_color : source_color = vec4(0.98, 0.78, 0.36, 1.0);
uniform vec3 sss_color : source_color = vec3(0.48, 0.88, 0.30);
uniform float wind_strength : hint_range(0.0, 1.5) = 0.42;
uniform float wind_speed : hint_range(0.1, 5.0) = 1.75;
uniform vec2 wind_dir = vec2(0.84, 0.38);

varying float v_h;
varying vec3 v_inst_col;
varying float v_gust;

float hash21(vec2 p) {
	p = fract(p * vec2(123.34, 456.21));
	p += dot(p, p + 45.32);
	return fract(p.x * p.y);
}

float vnoise2(vec2 p) {
	vec2 i = floor(p);
	vec2 f = fract(p);
	f = f * f * (3.0 - 2.0 * f);
	return mix(
		mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
		mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
		f.y
	);
}

void vertex() {
	v_h = clamp(UV.y, 0.0, 1.0);
	v_inst_col = INSTANCE_CUSTOM.rgb;
	vec3 w = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;

	vec2 wd = normalize(wind_dir + vec2(0.0001));
	float gust_n = vnoise2(w.xz * 0.08 - wd * (TIME * wind_speed * 0.32));
	float wave = sin(dot(w.xz, wd) * 0.16 - TIME * wind_speed) * 0.45 + gust_n * 0.75;
	float flutter = sin(w.x * 1.15 + w.z * 0.92 + TIME * wind_speed * 2.4) * 0.24;
	v_gust = clamp(wave, 0.0, 1.0);

	float bend = v_h * v_h * wind_strength * (0.42 + wave * 0.78 + flutter);
	VERTEX.x += wd.x * bend;
	VERTEX.z += wd.y * bend;
	VERTEX.y -= abs(bend) * 0.20 * v_h;
	NORMAL = normalize(vec3(wd.x * bend * 0.35, 1.0, wd.y * bend * 0.35));
}

void fragment() {
	vec3 inst = (length(v_inst_col) > 0.01) ? v_inst_col : tip_color.rgb;
	vec3 tip = mix(tip_color.rgb, inst, 0.55);
	vec3 col = mix(base_color.rgb * 0.72, tip, smoothstep(0.0, 1.0, v_h));
	col *= 0.94 + 0.14 * v_gust * v_h;

	ALBEDO = col;
	SSS_STRENGTH = 0.62;
	SSS_TRANSMITTANCE_COLOR = vec4(mix(sss_color, tip, 0.38), 1.0);
	SSS_TRANSMITTANCE_DEPTH = 0.18;
	SSS_TRANSMITTANCE_BOOST = 0.48;
	BACKLIGHT = mix(sss_color, vec3(0.56, 0.46, 0.16), 0.42) * (0.42 + 0.68 * v_h);
	ROUGHNESS = mix(0.84, 0.58, v_h);
	SPECULAR = 0.32;
	AO = mix(0.42, 1.0, smoothstep(0.0, 0.75, v_h));
	AO_LIGHT_AFFECT = 0.75;
}
