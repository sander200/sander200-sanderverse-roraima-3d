shader_type spatial;
render_mode cull_disabled, depth_prepass_alpha;

uniform sampler2D albedo_tex : source_color, filter_linear_mipmap;
uniform vec4 tint_color : source_color = vec4(1.0);
uniform float wind_strength = 0.035;
uniform float wind_speed = 1.5;
uniform float alpha_scissor_threshold = 0.45;

varying vec3 v_world_pos;

void vertex() {
	v_world_pos = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	// Apenas o topo da planta (UV.y próximo de 0) balança com o vento
	float sway_mask = clamp(1.0 - UV.y, 0.0, 1.0);
	float phase = v_world_pos.x * 1.37 + v_world_pos.z * 1.73;
	VERTEX.x += sin(TIME * wind_speed + phase) * wind_strength * sway_mask;
	VERTEX.z += cos(TIME * wind_speed * 0.8 + phase) * wind_strength * 0.6 * sway_mask;
}

void fragment() {
	vec4 tex = texture(albedo_tex, UV);
	if (tex.a < alpha_scissor_threshold) {
		discard;
	}
	ALBEDO = tex.rgb * tint_color.rgb * INSTANCE_CUSTOM.rgb;
	ROUGHNESS = 0.65;
	BACKLIGHT = vec3(0.25, 0.30, 0.15); // Subsurface scattering sutil nas folhas e pétalas
}
