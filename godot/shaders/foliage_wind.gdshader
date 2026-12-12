// Vento orgânico + alpha scissor para MultiMesh (mobile)
shader_type spatial;
render_mode cull_disabled, depth_prepass_alpha, diffuse_burley, specular_disabled;

uniform vec4 leaf_color : source_color = vec4(0.23, 0.42, 0.16, 1.0);
uniform vec4 trunk_color : source_color = vec4(0.32, 0.2, 0.1, 1.0);
uniform float wind_amp = 0.45;

varying float height_y;

void vertex() {
	height_y = VERTEX.y;
	float h = clamp(VERTEX.y / 8.0, 0.0, 1.0);
	float sway = sin(TIME * 1.5 + (MODEL_MATRIX[3].x + MODEL_MATRIX[3].z) * 0.15) * wind_amp * h;
	VERTEX.x += sway;
	VERTEX.z += sway * 0.35;
}

void fragment() {
	float is_leaf = step(1.4, height_y);
	ALBEDO = mix(trunk_color.rgb, leaf_color.rgb, is_leaf);
	// SSS simulado: folhas mais claras contra a luz
	ALBEDO += vec3(0.08, 0.12, 0.02) * is_leaf;
	ALPHA = 1.0;
	ALPHA_SCISSOR_THRESHOLD = 0.15;
	ROUGHNESS = 0.78;
}
