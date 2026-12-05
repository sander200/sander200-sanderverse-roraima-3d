// Shader PBR de Cascada para Godot 4.5 Forward+ (Salto Ángel / Kerepakupai Merú / Kama):
// Flujo vertical animado por desplazamiento de coordenadas UV con ruido multi-octava,
// espuma blanca densa en la caída e impacto, distorsión refrativa (SCREEN_TEXTURE)
// y brillo especular de hora dorada.
shader_type spatial;
render_mode blend_mix, cull_disabled, depth_draw_opaque, diffuse_burley, specular_schlick_ggx;

uniform sampler2D screen_tex : hint_screen_texture, filter_linear_mipmap, repeat_disable;
uniform sampler2D foam_noise : filter_linear_mipmap, repeat_enable;
uniform vec4 foam_white : source_color = vec4(0.97, 0.98, 1.0, 1.0);
uniform vec4 water_tint : source_color = vec4(0.32, 0.60, 0.58, 1.0);
uniform vec4 golden_scatter : source_color = vec4(1.0, 0.88, 0.70, 1.0);
uniform float flow_speed = 0.68;
uniform float aspect = 6.0;
uniform float refraction_amount : hint_range(0.0, 0.08) = 0.026;

void fragment() {
	// Caída acelerada por gravedad (UV.y = 0 arriba -> UV.y = 1 en la poza)
	float fall = UV.y * UV.y * 0.55 + UV.y * 0.45;
	float t = TIME * flow_speed;

	// Distorsión lateral orgánica por ruido para romper la verticalidad uniforme
	float warp = (texture(foam_noise, vec2(UV.x * 2.4, fall * 1.4 - t * 0.9)).r - 0.5) * 0.14;
	vec2 flow_uv = vec2((UV.x + warp) * 2.2, fall * aspect * 0.36);

	// 3 octavas de flujo vertical animado
	float s1 = texture(foam_noise, vec2(flow_uv.x * 2.8, flow_uv.y * 0.26 - t)).r;
	float s2 = texture(foam_noise, vec2(flow_uv.x * 8.5 + 0.37, flow_uv.y * 0.62 - t * 1.75)).r;
	float s3 = texture(foam_noise, vec2(flow_uv.x * 20.0 + 0.71, flow_uv.y * 1.35 - t * 2.65)).r;
	float streak = smoothstep(0.28, 0.76, clamp(s1 * 0.44 + s2 * 0.38 + s3 * 0.34, 0.0, 1.0));
	float crest_foam = smoothstep(0.56, 0.80, texture(foam_noise, vec2(flow_uv.x * 4.8, flow_uv.y * 0.88 - t * 2.1)).r);

	// Espuma blanca intensa en el labio superior (despegue) y en la base (choque con las rocas)
	float top_lip_foam = 1.0 - smoothstep(0.02, 0.14, UV.y);
	float base_impact_foam = smoothstep(0.68, 1.0, UV.y);

	// Normal map procedural de los filamentos de agua para iluminación PBR y Fresnel
	float e = 0.016;
	float dx = texture(foam_noise, vec2((flow_uv.x + e) * 6.0, flow_uv.y * 0.52 - t * 1.45)).r - s2;
	float dy = texture(foam_noise, vec2(flow_uv.x * 6.0, (flow_uv.y + e) * 0.52 - t * 1.45)).r - s2;
	NORMAL_MAP = normalize(vec3(dx * 2.4, dy * 1.8, 1.0)) * 0.5 + 0.5;
	NORMAL_MAP_DEPTH = 0.90;

	float edge = smoothstep(0.0, 0.20, UV.x) * smoothstep(1.0, 0.80, UV.x);
	float thickness = edge * mix(1.0, 0.48, UV.y);

	// Refracción del paredón rocoso detrás del velo de agua
	vec2 refract_uv = clamp(SCREEN_UV + vec2(dx, dy) * refraction_amount * (0.45 + thickness), vec2(0.002), vec2(0.998));
	vec3 bg_refracted = texture(screen_tex, refract_uv).rgb;

	float fres = clamp(0.03 + 0.97 * pow(1.0 - clamp(dot(NORMAL, VIEW), 0.0, 1.0), 4.0), 0.03, 0.88);
	float foam_mix = clamp(streak * 0.82 + crest_foam * 0.58 + top_lip_foam * 0.65 + base_impact_foam * 0.85, 0.0, 1.0);

	vec3 water_core = mix(bg_refracted, water_tint.rgb, 0.42);
	vec3 body = mix(water_core, foam_white.rgb, foam_mix);
	body = mix(body, golden_scatter.rgb, fres * 0.32);

	float ragged = smoothstep(0.22, 0.58, s2 + edge * 0.62);
	ALBEDO = body;
	ROUGHNESS = mix(0.08, 0.55, foam_mix);
	METALLIC = 0.0;
	SPECULAR = 0.68;
	CLEARCOAT = 0.78 * (1.0 - foam_mix * 0.6);
	CLEARCOAT_ROUGHNESS = 0.08;
	// Dispersión translúcida sutil iluminada por el sol en la espuma
	EMISSION = mix(body, golden_scatter.rgb, 0.22) * (0.18 + foam_mix * 0.14 + fres * 0.18);
	ALPHA = clamp(edge * mix(0.55, 1.0, ragged) * (0.60 + 0.40 * max(streak, crest_foam)) + base_impact_foam * 0.30 * edge, 0.0, 0.98) * smoothstep(0.0, 0.025, UV.y);
}
