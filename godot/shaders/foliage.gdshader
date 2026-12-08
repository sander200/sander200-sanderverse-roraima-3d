shader_type spatial;
render_mode cull_disabled, diffuse_lambert;

uniform vec3 leaf_color : source_color = vec3(0.22, 0.48, 0.18);
uniform float wind_strength = 0.25;

varying vec3 v_col;

void vertex() {
	vec3 w = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	float sway = sin(TIME * 1.2 + w.x * 0.3) * wind_strength * COLOR.a;
	VERTEX.x += sway * 0.4;
	VERTEX.z += sway * 0.3;
	v_col = COLOR.rgb * leaf_color;
}

void fragment() {
	ALBEDO = v_col;
	ROUGHNESS = 0.75;
	SPECULAR = 0.1;
	ALPHA = 1.0;
}
