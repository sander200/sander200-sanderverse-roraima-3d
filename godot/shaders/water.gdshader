// Shader PBR de Agua Tanínica Realista para Godot 4.5 Forward+ (Laguna de Canaima, Poza del Salto y Ríos Carrao/Churún):
// - Color auténtico de "té negro" / ámbar-rojizo rico en taninos naturales de las raíces de los tepuyes;
// - Espuma natural blanca y dorada (champán) en rápidos, orillas y poza del Salto Ángel;
// - Baja rugosidad (~0.06) + Clearcoat compatible con SSR en tiempo real y cielo PhysicalSkyMaterial;
// - Refracción real del fondo rocoso con SCREEN_TEXTURE + DEPTH_TEXTURE + mapa de altura.
shader_type spatial;
render_mode blend_mix, depth_draw_always, cull_disabled, diffuse_burley, specular_schlick_ggx;

uniform sampler2D screen_tex : hint_screen_texture, filter_linear_mipmap, repeat_disable;
uniform sampler2D depth_tex : hint_depth_texture, filter_linear, repeat_disable;
uniform sampler2D height_map : filter_linear, repeat_disable;
uniform vec4 world_rect = vec4(-200.0, -200.0, 400.0, 400.0); // x0, z0, w, h
uniform float height_scale = 1.0;

uniform sampler2D wave_a : hint_normal, filter_linear_mipmap, repeat_enable;
uniform sampler2D wave_b : hint_normal, filter_linear_mipmap, repeat_enable;

uniform vec2 lagoon_center = vec2(0.0, 130.0);
uniform float lagoon_radius = 46.0;
uniform vec2 poza_center = vec2(26.0, -103.0);

uniform vec4 lagoon_shallow : source_color = vec4(0.54, 0.23, 0.08, 1.0); // ámbar-cobre raso de Canaima
uniform vec4 lagoon_deep : source_color = vec4(0.075, 0.03, 0.015, 1.0); // té negro profundo
uniform vec4 river_shallow : source_color = vec4(0.74, 0.34, 0.12, 1.0); // ámbar-rojizo sobre jaspe
uniform vec4 river_deep : source_color = vec4(0.09, 0.035, 0.018, 1.0);  // té oscuro Carrao/Churún
uniform vec4 foam_gold : source_color = vec4(0.93, 0.83, 0.64, 1.0);
uniform vec4 foam_white : source_color = vec4(0.99, 0.97, 0.92, 1.0);

uniform float flow_speed = 0.95;
uniform float refraction_strength : hint_range(0.0, 0.12) = 0.036;
uniform vec3 sun_dir = vec3(-0.82, 0.37, 0.43);
uniform float wave_height = 0.070;

varying vec3 wpos;
varying vec3 vflow;

float terrain_h(vec2 xz) {
	vec2 uv = clamp((xz - world_rect.xy) / world_rect.zw, vec2(0.002), vec2(0.998));
	return texture(height_map, uv).r * height_scale;
}

float linearize_depth(float raw_d, mat4 inv_proj, vec2 suv) {
	vec4 ndc = vec4(suv * 2.0 - 1.0, raw_d, 1.0);
	vec4 view = inv_proj * ndc;
	view.xyz /= view.w;
	return -view.z;
}

void vertex() {
	vflow = vec3(COLOR.rg * 2.0 - 1.0, COLOR.b);
	wpos = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	float w = sin(wpos.x * 0.36 + TIME * 1.35) * 0.5
		+ sin(wpos.z * 0.29 - TIME * 1.15) * 0.5
		+ sin((wpos.x + wpos.z) * 0.78 + TIME * 2.1) * 0.25;
	VERTEX.y += w * wave_height;
	wpos.y += w * wave_height;
}

void fragment() {
	// 1. Ondas dinámicas animadas con dos capas de mapas de normales
	vec2 fdir = vflow.xy * vflow.z * flow_speed;
	float ph0 = fract(TIME * 0.24);
	float ph1 = fract(TIME * 0.24 + 0.5);
	float wgt = abs(ph0 - 0.5) * 2.0;

	vec2 base_uv = wpos.xz * 0.28;
	vec3 na = texture(wave_a, base_uv - fdir * ph0 * 0.95).rgb * 2.0 - 1.0;
	vec3 nb = texture(wave_a, base_uv - fdir * ph1 * 0.95 + vec2(0.5)).rgb * 2.0 - 1.0;
	vec3 n1 = mix(na, nb, wgt);
	vec3 n2 = texture(wave_b, wpos.xz * 0.72 + vec2(TIME * 0.018, -TIME * 0.013)).rgb * 2.0 - 1.0;
	vec3 nm = normalize(vec3(n1.xy * (0.85 + vflow.z * 0.9) + n2.xy * 0.55, 1.15));
	NORMAL_MAP = nm * 0.5 + 0.5;
	NORMAL_MAP_DEPTH = 0.95;

	// 2. Profundidad óptica real
	float terrain_depth = max(wpos.y - terrain_h(wpos.xz), 0.0);
	float scene_d = linearize_depth(texture(depth_tex, SCREEN_UV).r, INV_PROJECTION_MATRIX, SCREEN_UV);
	float surf_d = -VERTEX.z;
	float view_depth = max(scene_d - surf_d, 0.0);
	float depth = min(terrain_depth, view_depth > 0.01 ? view_depth : terrain_depth);

	// 3. Refracción del fondo rocoso proporcional a la profundidad
	float refract_scale = refraction_strength * clamp(depth * 0.55, 0.06, 1.0);
	vec2 refract_uv = clamp(SCREEN_UV + nm.xy * refract_scale, vec2(0.002), vec2(0.998));
	float refracted_scene_d = linearize_depth(texture(depth_tex, refract_uv).r, INV_PROJECTION_MATRIX, refract_uv);
	vec2 safe_uv = (refracted_scene_d >= surf_d - 0.05) ? refract_uv : SCREEN_UV;
	vec3 under_col = texture(screen_tex, safe_uv).rgb;

	// 4. Tinte tanínico natural ("té negro" / ámbar-rojizo) en laguna, poza y ríos
	float d_lag = length(wpos.xz - lagoon_center) / max(lagoon_radius, 1.0);
	float d_poza = length(wpos.xz - poza_center) / 20.0;
	float pool_zone = max(1.0 - smoothstep(0.65, 1.35, d_lag), 1.0 - smoothstep(0.55, 1.25, d_poza));

	vec3 shallow_tint = mix(river_shallow.rgb, lagoon_shallow.rgb, pool_zone);
	vec3 deep_tint = mix(river_deep.rgb, lagoon_deep.rgb, pool_zone);
	vec3 absorption_k = vec3(0.40, 0.96, 1.60);

	// Cáusticas ámbar-doradas filtradas por los taninos sobre el fondo raso
	float caust_a = texture(wave_b, wpos.xz * 0.56 + nm.xy * 0.22 - fdir * ph0).r;
	float caust_b = texture(wave_a, wpos.xz * 0.80 - nm.xy * 0.18 + vec2(TIME * 0.05)).g;
	float caust = pow(clamp(caust_a * caust_b * 1.45, 0.0, 1.0), 2.1) * exp(-depth * 0.68);
	under_col += vec3(1.04, 0.66, 0.30) * caust * 0.65;

	// Absorción óptica Beer-Lambert tanínica
	vec3 beer = exp(-depth * absorption_k);
	vec3 water_body = mix(shallow_tint, deep_tint, smoothstep(0.12, 3.1, depth));
	vec3 col = mix(water_body, under_col * mix(vec3(1.0), vec3(0.98, 0.72, 0.46), 0.34), beer);

	// 5. Espuma blanca-dorada de taninos en orillas, rocas rasas y rápidos
	float fa = texture(wave_b, wpos.xz * 0.32 - fdir * ph0 * 2.4).r;
	float fb = texture(wave_b, wpos.xz * 0.32 - fdir * ph1 * 2.4 + vec2(0.5)).r;
	float foam_n = mix(fa, fb, wgt);
	float shore_foam = (1.0 - smoothstep(0.03, 0.48, depth))
		* smoothstep(0.28, 0.62, foam_n + 0.24 * sin(TIME * 2.2 + depth * 18.0));
	float rapid_foam = smoothstep(0.56, 0.76, foam_n) * vflow.z * (1.0 - smoothstep(0.35, 1.90, depth));
	float foam = clamp(max(shore_foam, rapid_foam), 0.0, 1.0);
	vec3 foam_col = mix(foam_gold.rgb, foam_white.rgb, smoothstep(0.35, 0.78, foam_n + rapid_foam * 0.25));
	col = mix(col, foam_col, foam * 0.82);

	// 6. Destello solar natural (SSR y PhysicalSky manejan los reflejos del cielo y selva)
	vec3 nw = normalize(vec3(nm.x * 0.32, 1.0, nm.y * 0.32));
	vec3 vdir = normalize(wpos - CAMERA_POSITION_WORLD);
	vec3 refl_dir = reflect(vdir, nw);
	float sun_glint = pow(max(dot(normalize(refl_dir), normalize(sun_dir)), 0.0), 420.0) * (1.0 - foam);
	float fresnel = clamp(0.025 + 0.975 * pow(1.0 - clamp(dot(-vdir, nw), 0.0, 1.0), 4.8), 0.02, 0.92);

	ALBEDO = col;
	ROUGHNESS = mix(0.06, 0.58, foam);
	METALLIC = 0.0;
	SPECULAR = 0.70;
	CLEARCOAT = 0.96 * (1.0 - foam);
	CLEARCOAT_ROUGHNESS = 0.05;
	EMISSION = vec3(1.0, 0.86, 0.62) * sun_glint * 2.6;
	ALPHA = clamp(mix(0.54, 0.99, 1.0 - exp(-depth * 1.25)) + foam * 0.45 + fresnel * 0.28, 0.40, 1.0);
}
