// Água por bioma. biome: 0 taninos, 1 turquesa, 2 jaspe
shader_type spatial;
render_mode blend_mix, depth_draw_opaque, cull_disabled, diffuse_lambert, specular_schlick_ggx;

uniform int biome = 0;
uniform vec4 foam_color : source_color = vec4(0.96, 0.94, 0.88, 0.9);
uniform float wave_speed = 0.12;
uniform float foam_amount = 0.4;
uniform vec2 flow = vec2(0.12, 0.8);
uniform vec3 bed_color = vec3(0.78, 0.20, 0.08);

varying vec3 world_pos;

void vertex() {
	world_pos = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	float w = sin(world_pos.x * 0.45 + TIME * wave_speed) * 0.06
	        + sin(world_pos.z * 0.32 + flow.y * TIME) * 0.045;
	VERTEX.y += w;
}

void fragment() {
	vec3 shallow = vec3(0.55, 0.22, 0.07);
	vec3 deepc = vec3(0.12, 0.035, 0.015);
	float alpha_base = 0.86;
	if (biome == 1) {
		shallow = vec3(0.05, 0.54, 0.49);
		deepc = vec3(0.02, 0.22, 0.28);
		alpha_base = 0.72;
	} else if (biome == 2) {
		shallow = bed_color;
		deepc = bed_color * 0.55;
		alpha_base = 0.42;
	}
	float edge = fract(sin(dot(world_pos.xz * 0.08, vec2(12.9, 78.2))) * 43758.5);
	float depth_mix = clamp(edge, 0.15, 0.95);
	vec3 col = mix(deepc, shallow, depth_mix);
	float foam = sin((world_pos.x * flow.x + world_pos.z * flow.y) * 1.4 + TIME * 1.6);
	foam = smoothstep(0.45, 0.92, foam * 0.5 + 0.5) * foam_amount;
	// espuma extra nas bordas do plano (orilha)
	vec2 uv = UV;
	float shore = smoothstep(0.08, 0.0, min(min(uv.x, 1.0 - uv.x), min(uv.y, 1.0 - uv.y)));
	foam = max(foam, shore * 0.85);
	ALBEDO = mix(col, foam_color.rgb, foam);
	ROUGHNESS = mix(0.08, 0.42, foam);
	METALLIC = biome == 2 ? 0.05 : 0.18;
	SPECULAR = 0.55;
	ALPHA = mix(alpha_base, 0.55, foam);
}
