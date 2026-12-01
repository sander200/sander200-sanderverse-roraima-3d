// Cachoeira realista (Salto Ángel / Kama): cortina de água em camadas que cai
// acelerando, filetes verticais esticados, cabeças de espuma, transparência nas
// bordas e névoa branca crescendo para a base. Iluminada pelo sol/céu.
shader_type spatial;
render_mode blend_mix, cull_disabled, depth_draw_opaque, diffuse_burley, specular_schlick_ggx;

uniform sampler2D foam_noise : filter_linear_mipmap, repeat_enable;
uniform vec4 water_col : source_color = vec4(0.92, 0.95, 0.98, 1.0);
uniform vec4 deep_col : source_color = vec4(0.62, 0.62, 0.58, 1.0);   // água chá vista através
uniform float speed = 0.55;
uniform float aspect = 6.0;  // altura/largura da queda

void fragment() {
	// queda acelera: a fase cresce com o quadrado de UV.y
	float fall = UV.y * UV.y * 0.5 + UV.y * 0.5;
	vec2 base = vec2(UV.x * 2.0, fall * aspect * 0.35);
	float t = TIME * speed;
	float s1 = texture(foam_noise, vec2(base.x * 3.0, base.y * 0.25 - t)).r;
	float s2 = texture(foam_noise, vec2(base.x * 9.0 + 0.37, base.y * 0.6 - t * 1.7)).r;
	float s3 = texture(foam_noise, vec2(base.x * 22.0 + 0.71, base.y * 1.4 - t * 2.6)).r;
	float streak = clamp(s1 * 0.45 + s2 * 0.4 + s3 * 0.35, 0.0, 1.0);
	streak = smoothstep(0.32, 0.78, streak);
	float heads = smoothstep(0.62, 0.8, texture(foam_noise, vec2(base.x * 5.0, base.y * 0.9 - t * 2.0)).r);
	float spray = smoothstep(0.55, 1.0, UV.y);
	vec3 col = mix(deep_col.rgb, water_col.rgb, clamp(streak + heads * 0.6 + spray * 0.7, 0.0, 1.0));
	float edge = smoothstep(0.0, 0.22, UV.x) * smoothstep(1.0, 0.78, UV.x);
	float ragged = smoothstep(0.25, 0.6, s2 + edge * 0.6);
	ALBEDO = col;
	ROUGHNESS = mix(0.15, 0.6, streak);
	SPECULAR = 0.5;
	EMISSION = col * 0.3;  // a água branca espalha luz (não fica preta na sombra)
	ALPHA = clamp(edge * mix(0.55, 1.0, ragged) * (0.62 + 0.38 * max(streak, heads)) + spray * 0.25 * edge, 0.0, 0.97) * smoothstep(0.0, 0.03, UV.y);
}
