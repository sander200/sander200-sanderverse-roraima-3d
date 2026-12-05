// res://shaders/sabana_grass.gdshader
// Shader de Vértices para Capim Dourado da Gran Sabana e Samambaias (MultiMeshInstance3D)
shader_type spatial;
render_mode cull_disabled, diffuse_burley, specular_schlick_ggx;

uniform vec4 base_color : source_color = vec4(0.22, 0.34, 0.12, 1.0);
uniform vec4 tip_color : source_color = vec4(0.98, 0.78, 0.36, 1.0);
uniform float wind_strength : hint_range(0.0, 1.5) = 0.42;
uniform float wind_speed : hint_range(0.1, 5.0) = 1.75;
uniform vec2 wind_dir = vec2(0.84, 0.38);

varying float v_h;
varying vec3 v_inst_col;
varying float v_gust;

void vertex() {
	v_h = clamp(UV.y, 0.0, 1.0);
	v_inst_col = INSTANCE_CUSTOM.rgb;
	vec3 w = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;

	vec2 wd = normalize(wind_dir);
	float wave = sin(dot(w.xz, wd) * 0.16 - TIME * wind_speed) * 0.65 + 0.35;
	float flutter = sin(w.x * 1.15 + w.z * 0.92 + TIME * wind_speed * 2.4) * 0.24;
	v_gust = clamp(wave, 0.0, 1.0);

	float bend = v_h * v_h * wind_strength * (0.45 + wave * 0.75 + flutter);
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
	BACKLIGHT = vec3(0.46, 0.36, 0.12) * (0.35 + 0.65 * v_h);
	ROUGHNESS = mix(0.88, 0.66, v_h);
	SPECULAR = 0.28;
	AO = mix(0.42, 1.0, smoothstep(0.0, 0.75, v_h));
	AO_LIGHT_AFFECT = 0.75;
}
