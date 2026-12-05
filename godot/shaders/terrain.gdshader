// Terreno PBR Avanzado para Godot 4.5 Forward+ (Monte Roraima, Quebrada de Jaspe y Gran Sabana):
// - Paredes verticales estriadas del Monte Roraima con proyección triplanar, estratos de
//   arenisca rojiza/oscura, escurrimientos de lluvia, oclusión ambiental (AO) y musgo en base/laderas.
// - Quebrada de Jaspe y márgenes rocosas: textura lisa, húmeda, rojiza/anaranjada con vetas
//   características, rugosidad baja (0.14-0.22) y Clearcoat de efecto mojado.
// - Suelo de tierra húmeda en senderos, sabana dorada en zonas abiertas y selva musgosa.
// Máscaras de vértice: COLOR.r = humedad (selva), COLOR.g = arena, COLOR.b = sendero.
shader_type spatial;
render_mode diffuse_burley, specular_schlick_ggx;

uniform sampler2D detail_noise : filter_linear_mipmap, repeat_enable;
uniform sampler2D savanna_alb : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D savanna_nrm : hint_normal, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D jungle_alb : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D jungle_nrm : hint_normal, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D rock_alb : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D rock_nrm : hint_normal, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D summit_alb : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D summit_nrm : hint_normal, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D sand_alb : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D sand_nrm : hint_normal, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D jasper_alb : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D jasper_nrm : hint_normal, filter_linear_mipmap_anisotropic, repeat_enable;

uniform vec4 savanna_tint : source_color = vec4(1.12, 0.96, 0.62, 1.0);   // sabana dorada
uniform vec4 savanna_green : source_color = vec4(0.68, 0.86, 0.44, 1.0);
uniform vec4 rock_red_strata : source_color = vec4(0.92, 0.56, 0.42, 1.0); // estrato rojizo iluminado
uniform vec4 rock_dark_strata : source_color = vec4(0.32, 0.28, 0.30, 1.0);// estrato cuarcita oscura
uniform vec4 summit_tint : source_color = vec4(0.46, 0.45, 0.49, 1.0);     // meseta cuarcita oscura
uniform vec4 jasper_red : source_color = vec4(1.18, 0.42, 0.24, 1.0);      // jaspe rojo intenso
uniform vec4 jasper_orange : source_color = vec4(1.24, 0.66, 0.32, 1.0);   // vetas anaranjadas
uniform vec4 trail_wet_earth : source_color = vec4(0.44, 0.30, 0.21, 1.0); // tierra húmeda de sendero
uniform vec4 moss_color : source_color = vec4(0.20, 0.38, 0.16, 1.0);      // musgo de ladera y base
uniform float summit_height = 62.0;
uniform float ground_scale = 0.11;
uniform float rock_scale = 0.065;

varying vec3 wpos;
varying vec3 wnrm;

void vertex() {
	wpos = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	wnrm = normalize((MODEL_MATRIX * vec4(NORMAL, 0.0)).xyz);
}

void fragment() {
	float n1 = texture(detail_noise, wpos.xz * 0.013).r;
	float n2 = texture(detail_noise, wpos.xz * 0.072).r;
	float n3 = texture(detail_noise, wpos.xz * 0.21 + vec2(0.19, 0.43)).r;
	float slope = clamp(1.0 - wnrm.y, 0.0, 1.0);

	// 1. Suelo base: Gran Sabana dorada vs suelo húmedo selvático (doble escala anti-tiling)
	vec2 guv = wpos.xz * ground_scale;
	vec2 guv2 = wpos.xz * ground_scale * 0.31 + vec2(0.37, 0.71);
	vec3 sav = mix(texture(savanna_alb, guv).rgb, texture(savanna_alb, guv2).rgb, 0.38);
	sav *= mix(savanna_green.rgb, savanna_tint.rgb, smoothstep(0.30, 0.72, n1 + n2 * 0.28));
	vec3 sav_n = texture(savanna_nrm, guv).rgb;

	vec3 jun = texture(jungle_alb, guv * 1.35).rgb * vec3(0.76, 0.84, 0.70);
	vec3 jun_n = texture(jungle_nrm, guv * 1.35).rgb;
	float wet_biome = smoothstep(0.18, 0.78, COLOR.r);

	vec3 col = mix(sav, jun, wet_biome);
	vec3 nm = mix(sav_n, jun_n, wet_biome);
	float rough = mix(0.90, 0.74, wet_biome);
	float ao = mix(0.95, 0.78 + 0.22 * n3, wet_biome);
	float clearcoat = 0.0;

	// 2. Monte Roraima: paredes verticales estriadas con estratos rojizos/oscuros y musgo
	vec3 bw = pow(abs(wnrm), vec3(4.0));
	bw /= max(bw.x + bw.y + bw.z, 0.0001);
	vec2 uvx = vec2(wpos.z, wpos.y) * rock_scale;
	vec2 uvz = vec2(wpos.x, wpos.y) * rock_scale;
	vec2 uvy = wpos.xz * rock_scale;

	vec3 rock_base = texture(rock_alb, uvx).rgb * bw.x
		+ texture(rock_alb, uvz).rgb * bw.z
		+ texture(rock_alb, uvy).rgb * bw.y;
	vec3 rock_n = texture(rock_nrm, uvx).rgb * bw.x
		+ texture(rock_nrm, uvz).rgb * bw.z
		+ texture(rock_nrm, uvy).rgb * bw.y;

	// Estratos horizontales geológicos (capas de arenisca rojiza alternadas con roca oscura)
	float strata_a = sin(wpos.y * 0.82 + n1 * 4.5) * 0.5 + 0.5;
	float strata_b = sin(wpos.y * 2.65 + n2 * 2.2) * 0.5 + 0.5;
	float strata_mix = clamp(strata_a * 0.65 + strata_b * 0.35, 0.0, 1.0);
	vec3 strata_tint = mix(rock_dark_strata.rgb, rock_red_strata.rgb, smoothstep(0.22, 0.82, strata_mix));

	// Estrías verticales de erosión y escurrimientos oscuros por las paredes
	float fluting = texture(detail_noise, vec2((wpos.x + wpos.z) * 0.14, wpos.y * 0.012)).r;
	float runoff = smoothstep(0.56, 0.88, texture(detail_noise, vec2((wpos.x - wpos.z) * 0.055, wpos.y * 0.004)).r);
	vec3 rock = rock_base * strata_tint * (0.78 + 0.34 * fluting);
	rock = mix(rock, rock * 0.42, runoff * 0.68);

	// Vegetación musgosa en la base, laderas y repisas del tepuy
	float base_moss = (1.0 - smoothstep(10.0, 34.0, wpos.y)) * smoothstep(0.32, 0.72, n2 + wet_biome * 0.35);
	float ledge_moss = smoothstep(0.52, 0.82, n2) * (1.0 - smoothstep(0.62, 0.92, slope));
	float moss_mask = clamp(max(base_moss * 0.75, ledge_moss * 0.55), 0.0, 0.85);
	rock = mix(rock, moss_color.rgb * (0.75 + 0.4 * n3), moss_mask);

	// Oclusión ambiental procedural en grietas de estratos y estrías verticales
	float rock_ao = clamp(0.48 + 0.52 * fluting * (0.55 + 0.45 * strata_b), 0.35, 1.0);
	float rock_rough = mix(0.86, 0.44, runoff * 0.65);

	float rk = smoothstep(0.34, 0.54, slope + (n2 - 0.5) * 0.16);
	col = mix(col, rock, rk);
	nm = mix(nm, rock_n, rk);
	rough = mix(rough, rock_rough, rk);
	ao = mix(ao, rock_ao, rk);

	// 3. Meseta / Cumbre del tepuy: cuarcita oscura erosionada con musgo y líquenes
	float top = smoothstep(summit_height - 3.0, summit_height + 1.2, wpos.y) * (1.0 - smoothstep(0.38, 0.60, slope));
	vec3 summit = texture(summit_alb, guv * 0.72).rgb * summit_tint.rgb;
	summit = mix(summit, moss_color.rgb * 0.9, smoothstep(0.48, 0.82, n2) * 0.52);
	col = mix(col, summit, top);
	nm = mix(nm, texture(summit_nrm, guv * 0.72).rgb, top);
	rough = mix(rough, mix(0.84, 0.52, n3), top);
	ao = mix(ao, 0.62 + 0.38 * n3, top);

	// 4. Quebrada de Jaspe y zonas rocosas húmedas: piedra lisa, rojiza/anaranjada con vetas
	float jasper_zone = 1.0 - smoothstep(-0.15, 1.25, wpos.y);
	float wet_sheen_zone = 1.0 - smoothstep(0.0, 1.75, wpos.y);
	vec2 j_uv = guv * 1.45;
	float vein_warp = texture(detail_noise, wpos.xz * 0.12).r * 0.35;
	float vein = abs(sin((wpos.x * 0.85 + wpos.z * 0.55) + vein_warp * 8.0));
	float vein_band = smoothstep(0.76, 0.96, 1.0 - vein);
	vec3 j_tex = texture(jasper_alb, j_uv + vec2(vein_warp * 0.18)).rgb;
	vec3 jasper_col = j_tex * mix(jasper_red.rgb, jasper_orange.rgb, smoothstep(0.28, 0.75, n2));
	jasper_col = mix(jasper_col, vec3(0.98, 0.76, 0.48), vein_band * 0.42);
	vec3 jasper_n = texture(jasper_nrm, j_uv).rgb;

	col = mix(col, jasper_col, jasper_zone);
	nm = mix(nm, jasper_n, jasper_zone);
	// Rugosidad muy baja (efecto mojado realista) + Clearcoat en piedra jaspe húmeda
	rough = mix(rough, mix(0.14, 0.26, n3), wet_sheen_zone * 0.92);
	clearcoat = max(clearcoat, wet_sheen_zone * 0.82);
	ao = mix(ao, 0.78 + 0.22 * (1.0 - vein_band), jasper_zone);

	// 5. Arena rosada de la Laguna de Canaima
	float sd = COLOR.g * (1.0 - jasper_zone * 0.55);
	col = mix(col, texture(sand_alb, guv * 1.25).rgb * vec3(1.10, 0.98, 0.90), sd);
	nm = mix(nm, texture(sand_nrm, guv * 1.25).rgb, sd);
	rough = mix(rough, mix(0.82, 0.28, wet_sheen_zone), sd);

	// 6. Senderos de tierra húmeda con relieve y huellas oscuras
	float tr = COLOR.b * (1.0 - slope * 0.85);
	vec3 trail_col = texture(jungle_alb, guv * 1.9).rgb * trail_wet_earth.rgb * (0.82 + 0.32 * n3);
	col = mix(col, trail_col, tr);
	nm = mix(nm, texture(jungle_nrm, guv * 1.9).rgb, tr);
	rough = mix(rough, mix(0.56, 0.34, wet_biome), tr);
	clearcoat = max(clearcoat, tr * wet_biome * 0.32);

	ALBEDO = col;
	// Normal map en espacio mundo (con detalle de estrías verticales en paredes)
	vec2 d = (nm.xy * 2.0 - 1.0) * mix(0.95, 1.35, rk);
	d.x += (fluting - 0.5) * 0.55 * rk;
	vec3 Tg = normalize(mix(vec3(1.0, 0.0, 0.0), vec3(0.0, 0.0, 1.0), bw.x));
	vec3 Bg = mix(vec3(0.0, 0.0, 1.0), vec3(0.0, 1.0, 0.0), clamp(bw.x + bw.z, 0.0, 1.0));
	Tg = normalize(Tg - wnrm * dot(Tg, wnrm));
	Bg = normalize(Bg - wnrm * dot(Bg, wnrm));
	vec3 wn = normalize(wnrm + Tg * d.x + Bg * d.y);
	NORMAL = normalize((VIEW_MATRIX * vec4(wn, 0.0)).xyz);

	ROUGHNESS = clamp(rough, 0.10, 0.96);
	SPECULAR = mix(0.38, 0.68, wet_sheen_zone);
	AO = clamp(ao, 0.32, 1.0);
	AO_LIGHT_AFFECT = 0.72;
	CLEARCOAT = clearcoat;
	CLEARCOAT_ROUGHNESS = 0.12;
}
