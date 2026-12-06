// res://shaders/canaima_water.gdshader
// Shader PBR de Água Tanínica Realista para Godot 4.5 Forward+ (Parque Nacional Canaima)
// - Cor autêntica de "chá preto" / âmbar-avermelhado rica em taninos naturais das raízes dos tepuyes;
// - Espuma branca/dourada (champanhe) nas corredeiras, margens e base do Salto Ángel;
// - Reflexos SSR nítidos (rugosidade ~0.055), refração do fundo rochoso e luar prateado realista à noite.
shader_type spatial;
render_mode blend_mix, depth_draw_always, cull_disabled, diffuse_burley, specular_schlick_ggx;

uniform sampler2D screen_tex : hint_screen_texture, filter_linear_mipmap, repeat_disable;
uniform sampler2D depth_tex : hint_depth_texture, filter_linear, repeat_disable;
uniform sampler2D normal_a : hint_normal, filter_linear_mipmap, repeat_enable;
uniform sampler2D normal_b : hint_normal, filter_linear_mipmap, repeat_enable;

uniform vec2 lagoon_center = vec2(0.0, 22.0);
uniform float lagoon_radius = 28.0;
uniform vec4 tannin_shallow : source_color = vec4(0.56, 0.24, 0.08, 1.0); // Âmbar-avermelhado raso
uniform vec4 tannin_amber : source_color = vec4(0.76, 0.37, 0.13, 1.0);   // Reflexo cobre/chá nas lajes de jaspe
uniform vec4 tannin_deep : source_color = vec4(0.08, 0.03, 0.015, 1.0);   // "Chá preto" mogno profundo
uniform vec4 foam_gold : source_color = vec4(0.93, 0.83, 0.64, 1.0);      // Espuma dourada de taninos
uniform vec4 foam_white : source_color = vec4(0.99, 0.97, 0.92, 1.0);     // Espuma branca aerada

uniform vec3 sun_dir = vec3(-0.82, 0.36, 0.44);
uniform float night_factor : hint_range(0.0, 1.0) = 0.0;
uniform float wave_speed = 0.052;
uniform float wave_height = 0.060;
uniform float refraction_strength : hint_range(0.0, 0.12) = 0.038;

varying vec3 wpos;

float linearize_depth(float raw_d, mat4 inv_proj, vec2 suv) {
	vec4 ndc = vec4(suv * 2.0 - 1.0, raw_d, 1.0);
	vec4 view = inv_proj * ndc;
	view.xyz /= view.w;
	return -view.z;
}

void vertex() {
	wpos = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	float w = sin(wpos.x * 0.42 + TIME * 1.40) * 0.50
		+ cos(wpos.z * 0.35 - TIME * 1.12) * 0.40
		+ sin((wpos.x + wpos.z) * 0.85 + TIME * 2.1) * 0.20;
	VERTEX.y += w * wave_height;
	wpos.y += w * wave_height;
}

void fragment() {
	// 1. Ondas dinâmicas com dois mapas de normais em movimento cruzado
	vec2 uv_a = wpos.xz * 0.085 + vec2(TIME * wave_speed, TIME * wave_speed * 0.62);
	vec2 uv_b = wpos.xz * 0.145 + vec2(-TIME * wave_speed * 0.78, TIME * wave_speed * 1.12);
	vec3 na = texture(normal_a, uv_a).rgb * 2.0 - 1.0;
	vec3 nb = texture(normal_b, uv_b).rgb * 2.0 - 1.0;
	vec3 nm = normalize(vec3((na.xy + nb.xy * 0.82) * 0.88, 1.1));
	NORMAL_MAP = nm * 0.5 + 0.5;
	NORMAL_MAP_DEPTH = 0.94;

	// 2. Profundidade real a partir do Depth Buffer
	float scene_d = linearize_depth(texture(depth_tex, SCREEN_UV).r, INV_PROJECTION_MATRIX, SCREEN_UV);
	float surf_d = -VERTEX.z;
	float depth = max(scene_d - surf_d, 0.0);

	// 3. Refração do fundo rochoso (protegida contra vazamento de objetos fora d'água)
	float refr_amt = refraction_strength * clamp(depth * 0.45, 0.06, 1.0);
	vec2 refr_uv = clamp(SCREEN_UV + nm.xy * refr_amt, vec2(0.002), vec2(0.998));
	float refr_d = linearize_depth(texture(depth_tex, refr_uv).r, INV_PROJECTION_MATRIX, refr_uv);
	vec2 safe_uv = (refr_d >= surf_d - 0.05) ? refr_uv : SCREEN_UV;
	vec3 under_col = texture(screen_tex, safe_uv).rgb;

	// 4. Óptica tanínica realista ("chá preto" / âmbar-avermelhado de Canaima)
	float lag_factor = 1.0 - smoothstep(lagoon_radius * 0.65, lagoon_radius * 1.35, length(wpos.xz - lagoon_center));
	vec3 shallow_col = mix(tannin_amber.rgb, tannin_shallow.rgb, lag_factor * 0.55);
	vec3 deep_col = tannin_deep.rgb;
	// Absorção Beer-Lambert tanínica: absorve azul/verde rapidamente, transmite vermelho/âmbar nas rasas
	vec3 absorb = vec3(0.40, 0.96, 1.62);

	// Cáusticas dourado-âmbar sutis sobre o leito raso de quartzo rosado e jaspe
	float c1 = texture(normal_a, wpos.xz * 0.16 + nm.xy * 0.18 + vec2(TIME * 0.04)).r;
	float c2 = texture(normal_b, wpos.xz * 0.22 - nm.xy * 0.14 - vec2(TIME * 0.03)).g;
	float caustics = pow(clamp(c1 * c2 * 1.55, 0.0, 1.0), 2.1) * exp(-depth * 0.68);
	under_col += vec3(1.05, 0.66, 0.30) * caustics * (0.72 * (1.0 - night_factor * 0.85));

	vec3 beer = exp(-depth * absorb);
	vec3 body_col = mix(shallow_col, deep_col, smoothstep(0.12, 3.2, depth));
	vec3 col = mix(body_col, under_col * mix(vec3(1.0), vec3(0.98, 0.70, 0.44), 0.35), beer);

	// 5. Espuma orgânica branca-dourada (típica dos taninos de Canaima) nas margens e pedras rasas
	float foam_noise = texture(normal_b, wpos.xz * 0.19 + vec2(TIME * 0.03, -TIME * 0.04)).r;
	float foam = (1.0 - smoothstep(0.05, 0.68, depth))
		* smoothstep(0.30, 0.64, foam_noise + 0.20 * sin(TIME * 2.1 + depth * 14.0));
	vec3 foam_col = mix(foam_gold.rgb, foam_white.rgb, smoothstep(0.38, 0.78, foam_noise));
	foam_col *= mix(vec3(1.0), vec3(0.54, 0.62, 0.74), night_factor);
	col = mix(col, foam_col, foam * 0.84);

	// 6. Reflexo especular solar (dourado) ou lunar (prateado) — zero emissão artificial
	vec3 nw = normalize(vec3(nm.x * 0.35, 1.0, nm.y * 0.35));
	vec3 vdir = normalize(wpos - CAMERA_POSITION_WORLD);
	vec3 rdir = reflect(vdir, nw);
	float sun_glint = pow(max(dot(normalize(rdir), normalize(sun_dir)), 0.0), 420.0) * (1.0 - foam);
	float fresnel = clamp(0.025 + 0.975 * pow(1.0 - clamp(dot(-vdir, nw), 0.0, 1.0), 4.8), 0.02, 0.94);

	vec3 glint_col = mix(vec3(1.0, 0.85, 0.60), vec3(0.76, 0.84, 0.96), night_factor);
	float glint_power = mix(2.8, 1.15, night_factor);

	ALBEDO = col;
	ROUGHNESS = mix(0.05, 0.58, foam); // Espelho tanínico nítido para SSR em Forward+
	METALLIC = 0.0;
	SPECULAR = 0.74;
	CLEARCOAT = 0.98 * (1.0 - foam);
	CLEARCOAT_ROUGHNESS = 0.045;
	EMISSION = glint_col * sun_glint * glint_power;
	ALPHA = clamp(mix(0.56, 0.99, 1.0 - exp(-depth * 1.25)) + foam * 0.44 + fresnel * 0.28, 0.42, 1.0);
}
