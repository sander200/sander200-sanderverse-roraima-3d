// res://shaders/roraima_waterfall.gdshader
// Shader PBR de Cachoeira Natural para Godot 4.5 Forward+ (Salto Ángel / Kerepakupai Merú)
// Água tanínica aerada em espuma branca-dourada / champanhe, refração realista e luar prateado à noite.
shader_type spatial;
render_mode blend_mix, cull_disabled, depth_draw_opaque, diffuse_burley, specular_schlick_ggx;

uniform sampler2D screen_tex : hint_screen_texture, filter_linear_mipmap, repeat_disable;
uniform sampler2D flow_noise : filter_linear_mipmap, repeat_enable;
uniform vec4 foam_white : source_color = vec4(0.99, 0.97, 0.92, 1.0);
uniform vec4 foam_gold : source_color = vec4(0.93, 0.84, 0.66, 1.0);
uniform vec4 water_core : source_color = vec4(0.46, 0.26, 0.14, 1.0); // Núcleo tanínico âmbar
uniform vec4 golden_rim : source_color = vec4(1.0, 0.88, 0.68, 1.0);
uniform float flow_speed = 0.72;
uniform float aspect = 5.5;
uniform float refraction_amount : hint_range(0.0, 0.08) = 0.028;
uniform float night_factor : hint_range(0.0, 1.0) = 0.0;

void fragment() {
	float fall = UV.y * UV.y * 0.55 + UV.y * 0.45;
	float t = TIME * flow_speed;

	float warp = (texture(flow_noise, vec2(UV.x * 2.2, fall * 1.4 - t * 0.85)).r - 0.5) * 0.14;
	vec2 fuv = vec2((UV.x + warp) * 2.2, fall * aspect * 0.35);

	float n1 = texture(flow_noise, vec2(fuv.x * 2.6, fuv.y * 0.25 - t)).r;
	float n2 = texture(flow_noise, vec2(fuv.x * 8.0 + 0.37, fuv.y * 0.60 - t * 1.75)).r;
	float n3 = texture(flow_noise, vec2(fuv.x * 19.0 + 0.71, fuv.y * 1.35 - t * 2.60)).r;
	float streaks = smoothstep(0.28, 0.76, clamp(n1 * 0.45 + n2 * 0.38 + n3 * 0.34, 0.0, 1.0));
	float crests = smoothstep(0.56, 0.80, texture(flow_noise, vec2(fuv.x * 4.6, fuv.y * 0.85 - t * 2.1)).r);

	float top_lip = 1.0 - smoothstep(0.02, 0.14, UV.y);
	float base_impact = smoothstep(0.68, 1.0, UV.y);

	float e = 0.016;
	float dx = texture(flow_noise, vec2((fuv.x + e) * 6.0, fuv.y * 0.5 - t * 1.45)).r - n2;
	float dy = texture(flow_noise, vec2(fuv.x * 6.0, (fuv.y + e) * 0.5 - t * 1.45)).r - n2;
	NORMAL_MAP = normalize(vec3(dx * 2.4, dy * 1.8, 1.0)) * 0.5 + 0.5;
	NORMAL_MAP_DEPTH = 0.90;

	float edge = smoothstep(0.0, 0.20, UV.x) * smoothstep(1.0, 0.80, UV.x);
	vec2 refr_uv = clamp(SCREEN_UV + vec2(dx, dy) * refraction_amount * (0.45 + edge * 0.6), vec2(0.002), vec2(0.998));
	vec3 bg = texture(screen_tex, refr_uv).rgb;

	float fres = clamp(0.03 + 0.97 * pow(1.0 - clamp(dot(NORMAL, VIEW), 0.0, 1.0), 4.0), 0.03, 0.88);
	float foam_mix = clamp(streaks * 0.82 + crests * 0.58 + top_lip * 0.65 + base_impact * 0.86, 0.0, 1.0);

	vec3 foam_col = mix(foam_gold.rgb, foam_white.rgb, smoothstep(0.30, 0.82, foam_mix));
	vec3 rim_tint = mix(golden_rim.rgb, vec3(0.74, 0.82, 0.94), smoothstep(0.25, 0.85, night_factor));
	vec3 body = mix(mix(bg, water_core.rgb, 0.44), foam_col, foam_mix);
	body = mix(body, rim_tint, fres * 0.34);

	float ragged = smoothstep(0.22, 0.58, n2 + edge * 0.62);
	ALBEDO = body;
	ROUGHNESS = mix(0.07, 0.54, foam_mix);
	METALLIC = 0.0;
	SPECULAR = 0.70;
	CLEARCOAT = 0.82 * (1.0 - foam_mix * 0.55);
	CLEARCOAT_ROUGHNESS = 0.07;
	// Apenas dispersão solar/lunar suave nas gotículas aeradas — zero brilho artificial
	float scatter_scale = mix(1.0, 0.28, night_factor);
	EMISSION = mix(body, rim_tint, 0.28) * (0.14 + foam_mix * 0.12 + fres * 0.16) * scatter_scale;
	ALPHA = clamp(edge * mix(0.55, 1.0, ragged) * (0.60 + 0.40 * max(streaks, crests)) + base_impact * 0.30 * edge, 0.0, 0.98) * smoothstep(0.0, 0.025, UV.y);
}
