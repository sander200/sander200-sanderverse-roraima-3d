// Água de taninos otimizada para Mobile (Godot 4.5/4.7)
shader_type spatial;
render_mode blend_mix, depth_draw_opaque, cull_disabled, diffuse_lambert, specular_schlick_ggx;

uniform vec4 tannin_shallow : source_color = vec4(0.55, 0.22, 0.07, 0.78); // #8C3812
uniform vec4 tannin_deep : source_color = vec4(0.12, 0.035, 0.015, 0.92);  // #1E0904
uniform vec4 foam_color : source_color = vec4(0.96, 0.90, 0.75, 0.85);
uniform float wave_speed = 0.12;
uniform float foam_amount = 0.35;
uniform vec2 flow = vec2(0.1, 0.85);

varying vec3 world_pos;

void vertex() {
	world_pos = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	float w = sin(world_pos.x * 0.4 + TIME * wave_speed) * 0.05
	        + sin(world_pos.z * 0.3 - TIME * wave_speed * 0.8) * 0.04;
	VERTEX.y += w;
}

void fragment() {
	float depth = clamp((world_pos.y + 2.0) * 0.25, 0.0, 1.0);
	vec3 col = mix(tannin_deep.rgb, tannin_shallow.rgb, depth);
	
	float foam = sin(world_pos.x * 1.2 + TIME * 1.5) * sin(world_pos.z * 0.9 - TIME) * 0.5 + 0.5;
	foam = smoothstep(0.55, 0.85, foam) * foam_amount;
	
	ALBEDO = mix(col, foam_color.rgb, foam);
	ROUGHNESS = mix(0.08, 0.4, foam);
	METALLIC = 0.15;
	ALPHA = mix(0.85, 0.95, depth);
}
