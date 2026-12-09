shader_type spatial;
render_mode cull_disabled, diffuse_burley;

uniform vec4 base_color : source_color = vec4(0.28, 0.36, 0.14, 1.0);
uniform vec4 tip_color : source_color = vec4(0.92, 0.78, 0.38, 1.0);

void vertex() {
	float h = UV.y;
	float bend = h * h * 0.32 * sin(TIME * 1.4 + VERTEX.x * 0.35);
	VERTEX.x += bend * 0.55;
	VERTEX.z += bend * 0.38;
}

void fragment() {
	float h = UV.y;
	vec3 col = mix(base_color.rgb, tip_color.rgb, smoothstep(0.15, 0.95, h));
	ALBEDO = col;
	ROUGHNESS = mix(0.82, 0.58, h);
	SPECULAR = 0.12;
}
