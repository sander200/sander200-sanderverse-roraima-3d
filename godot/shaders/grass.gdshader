shader_type spatial;
render_mode cull_disabled, diffuse_lambert;

uniform vec4 base_color : source_color = vec4(0.32, 0.42, 0.16, 1.0);
uniform vec4 tip_color : source_color = vec4(0.85, 0.72, 0.32, 1.0);

void vertex() {
	float h = UV.y;
	float bend = h * h * 0.35 * sin(TIME * 1.5 + VERTEX.x * 0.4);
	VERTEX.x += bend * 0.6;
	VERTEX.z += bend * 0.4;
}

void fragment() {
	float h = UV.y;
	vec3 col = mix(base_color.rgb, tip_color.rgb, h);
	ALBEDO = col;
	ROUGHNESS = 0.8;
}
