// res://shaders/canaima_water.gdshader
// Shader PBR de Água para Godot 4.5 Forward+ (Laguna de Canaima e Rio Carrao/Orinoco)
// Funciona 100% com mapas de normais procedurais (FastNoiseLite) — sem texturas externas.
shader_type spatial;
render_mode blend_mix, depth_draw_always, cull_disabled, diffuse_burley, specular_schlick_ggx;

uniform sampler2D screen_tex : hint_screen_texture, filter_linear_mipmap, repeat_disable;
uniform sampler2D depth_tex : hint_depth_texture, filter_linear, repeat_disable;
uniform sampler2D normal_a : hint_normal, filter_linear_mipmap, repeat_enable;
uniform sampler2D normal_b : hint_normal, filter_linear_mipmap, repeat_enable;

uniform vec2 lagoon_center = vec2(0.0, 22.0);
uniform float lagoon_radius = 28.0;
uniform vec4 emerald_shallow : source_color = vec4(0.14, 0.72, 0.64, 1.0); // Turquesa Canaima
uniform vec4 emerald_deep : source_color = vec4(0.03, 0.22, 0.25, 1.0);    // Verde-esmeralda profundo
uniform vec4 tannin_shallow : source_color = vec4(0.76, 0.34, 0.14, 1.0);  // Âmbar/avermelhado (Orinoco/Jaspe)
uniform vec4 tannin_deep : source_color = vec4(0.14, 0.06, 0.04, 1.0);     // Tanino escuro
uniform vec4 foam_color : source_color = vec4(0.97, 0.96, 0.93, 1.0);

uniform vec3 sun_dir = vec3(-0.82, 0.36, 0.44);
uniform float wave_speed = 0.055;
uniform float wave_height = 0.065;
uniform float refraction_strength : hint_range(0.0, 0.12) = 0.036;

varying vec3 wpos;

float linearize_depth(float raw_d, mat4 inv_proj, vec2 suv) {
	vec4 ndc = vec4(suv * 2.0 - 1.0, raw_d, 1.0);
	vec4 view = inv_proj * ndc;
	view.xyz /= view.w;
	return -view.z;
}

void vertex() {
	wpos = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	float w = sin(wpos.x * 0.42 + TIME * 1.45) * 0.50
		+ cos(wpos.z * 0.35 - TIME * 1.15) * 0.40
		+ sin((wpos.x + wpos.z) * 0.85 + TIME * 2.2) * 0.20;
	VERTEX.y += w * wave_height;
	wpos.y += w * wave_height;
}

void fragment() {
	// 1. Ondas dinâmicas com dois mapas de normais em movimento cruzado
	vec2 uv_a = wpos.xz * 0.085 + vec2(TIME * wave_speed, TIME * wave_speed * 0.62);
	vec2 uv_b = wpos.xz * 0.145 + vec2(-TIME * wave_speed * 0.78, TIME * wave_speed * 1.12);
	vec3 na = texture(normal_a, uv_a).rgb * 2.0 - 1.0;
	vec3 nb = texture(normal_b, uv_b).rgb * 2.0 - 1.0;
	vec3 nm = normalize(vec3((na.xy + nb.xy * 0.8) * 0.85, 1.1));
	NORMAL_MAP = nm * 0.5 + 0.5;
	NORMAL_MAP_DEPTH = 0.92;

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

	// 4. Transição regional: Laguna Esmeralda/Turquesa vs Rio de Taninos (Quebrada de Jaspe / Orinoco)
	float lag_factor = 1.0 - smoothstep(lagoon_radius * 0.65, lagoon_radius * 1.35, length(wpos.xz - lagoon_center));
	vec3 shallow_col = mix(tannin_shallow.rgb, emerald_shallow.rgb, lag_factor);
	vec3 deep_col = mix(tannin_deep.rgb, emerald_deep.rgb, lag_factor);
	vec3 absorb = mix(vec3(0.45, 0.95, 1.45), vec3(0.92, 0.36, 0.42), lag_factor);

	// Cáusticas refratadas no leito rochoso raso
	float c1 = texture(normal_a, wpos.xz * 0.16 + nm.xy * 0.18 + vec2(TIME * 0.04)).r;
	float c2 = texture(normal_b, wpos.xz * 0.22 - nm.xy * 0.14 - vec2(TIME * 0.03)).g;
	float caustics = pow(clamp(c1 * c2 * 1.5, 0.0, 1.0), 2.2) * exp(-depth * 0.55);
	under_col += mix(vec3(0.92, 0.62, 0.32), vec3(0.42, 0.92, 0.86), lag_factor) * caustics * 0.72;

	// Absorção óptica Beer-Lambert
	vec3 beer = exp(-depth * absorb);
	vec3 body_col = mix(shallow_col, deep_col, smoothstep(0.15, 4.2, depth));
	vec3 col = mix(body_col, under_col * mix(vec3(1.0), shallow_col * 1.25, 0.22), beer);

	// 5. Espuma orgânica nas margens e pedras rasas
	float foam_noise = texture(normal_b, wpos.xz * 0.19 + vec2(TIME * 0.03, -TIME * 0.04)).r;
	float foam = (1.0 - smoothstep(0.05, 0.65, depth))
		* smoothstep(0.32, 0.64, foam_noise + 0.20 * sin(TIME * 2.1 + depth * 14.0));
	col = mix(col, foam_color.rgb, foam * 0.78);

	// 6. Reflexo especular solar + PBR calibrado para SSR real em Forward+
	vec3 nw = normalize(vec3(nm.x * 0.35, 1.0, nm.y * 0.35));
	vec3 vdir = normalize(wpos - CAMERA_POSITION_WORLD);
	vec3 rdir = reflect(vdir, nw);
	float sun_glint = pow(max(dot(normalize(rdir), normalize(sun_dir)), 0.0), 420.0) * (1.0 - foam);
	float fresnel = clamp(0.02 + 0.98 * pow(1.0 - clamp(dot(-vdir, nw), 0.0, 1.0), 5.0), 0.02, 0.92);

	ALBEDO = col;
	ROUGHNESS = mix(0.08, 0.56, foam); // Rugosidade ~0.08 ativa reflexos SSR nítidos
	METALLIC = 0.0;
	SPECULAR = 0.65;
	CLEARCOAT = 0.92 * (1.0 - foam);
	CLEARCOAT_ROUGHNESS = 0.06;
	EMISSION = vec3(1.0, 0.84, 0.58) * sun_glint * 3.0;
	ALPHA = clamp(mix(0.50, 0.98, 1.0 - exp(-depth * 0.85)) + foam * 0.42 + fresnel * 0.30, 0.38, 1.0);
}
