// Capim da savana (MultiMesh): balanço com vento, ponta dourada.
shader_type spatial;
render_mode cull_disabled, diffuse_lambert_wrap, specular_disabled;

uniform vec4 base_color : source_color = vec4(0.36, 0.45, 0.16, 1.0);
uniform vec4 tip_color : source_color = vec4(0.95, 0.80, 0.42, 1.0);
uniform float wind_strength = 0.35;
uniform float wind_speed = 1.6;
uniform vec2 wind_dir = vec2(0.8, 0.3);

varying float v_h;
varying vec3 v_inst;

void vertex() {
	v_h = UV.y;
	v_inst = INSTANCE_CUSTOM.rgb;
	vec3 w = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	float gust = sin(w.x * 0.18 + w.z * 0.12 + TIME * wind_speed) * 0.6 + sin(w.x * 0.9 + TIME * wind_speed * 2.3) * 0.25;
	float bend = v_h * v_h * wind_strength * (0.6 + gust);
	VERTEX.x += wind_dir.x * bend;
	VERTEX.z += wind_dir.y * bend;
	NORMAL = vec3(0.0, 1.0, 0.0);
}

void fragment() {
	vec3 tip = mix(tip_color.rgb, v_inst, 0.5);
	ALBEDO = mix(base_color.rgb * 0.7, tip, smoothstep(0.0, 1.0, v_h));
	BACKLIGHT = vec3(0.35, 0.3, 0.1);
	ROUGHNESS = 0.9;
}
