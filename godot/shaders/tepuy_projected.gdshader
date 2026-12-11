// res://shaders/tepuy_projected.gdshader
// Projeção de textura real + névoa de distância (mobile-friendly)
shader_type spatial;
render_mode blend_mix, depth_draw_opaque, cull_back, diffuse_lambert, specular_disabled;

uniform sampler2D albedo_tex : source_color, filter_linear_mipmap, repeat_disable;
uniform vec4 fog_color : source_color = vec4(0.863, 0.894, 0.922, 1.0); // #DCE4EB
uniform float fog_start = 80.0;
uniform float fog_end = 280.0;
uniform float detail_strength : hint_range(0.0, 0.4) = 0.08;

void fragment() {
	vec3 albedo = texture(albedo_tex, UV).rgb;
	// Detalhe sutil (simula normal map leve sem textura extra)
	float detail = sin(UV.x * 48.0) * sin(UV.y * 36.0) * detail_strength;
	albedo *= 1.0 + detail;
	
	float dist = length(VERTEX);
	float fog = smoothstep(fog_start, fog_end, dist);
	ALBEDO = mix(albedo, fog_color.rgb, fog);
	ROUGHNESS = 0.82;
}
