// Terreno realista (PBR) da Gran Sabana / Canaima com texturas CC0 (Poly Haven):
// savana com rocha, chão de selva, paredes de arenito dos tepuis (projeção triplanar
// nas encostas), rocha escura do topo, leito de jaspe vermelho e areia da laguna.
// Máscaras: COLOR.r = umidade (selva), COLOR.g = areia, COLOR.b = trilha.
// Ruído macro quebra a repetição das texturas.
shader_type spatial;
render_mode diffuse_burley;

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

uniform vec4 savanna_tint : source_color = vec4(1.05, 0.98, 0.70, 1.0);   // capim dourado
uniform vec4 savanna_green : source_color = vec4(0.78, 0.92, 0.55, 1.0);
uniform vec4 rock_tint : source_color = vec4(0.92, 0.84, 0.80, 1.0);       // arenito avermelhado
uniform vec4 summit_tint : source_color = vec4(0.55, 0.55, 0.58, 1.0);    // quartzito escuro
uniform vec4 jasper_tint : source_color = vec4(1.15, 0.55, 0.42, 1.0);    // jaspe vermelho
uniform vec4 trail_tint : source_color = vec4(0.80, 0.60, 0.45, 1.0);
uniform vec4 algae : source_color = vec4(0.27, 0.40, 0.20, 1.0);
uniform float summit_height = 62.0;
uniform float ground_scale = 0.11;
uniform float rock_scale = 0.06;

varying vec3 wpos;
varying vec3 wnrm;

void vertex() {
	wpos = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	wnrm = normalize((MODEL_MATRIX * vec4(NORMAL, 0.0)).xyz);
}

void fragment() {
	float n1 = texture(detail_noise, wpos.xz * 0.013).r;
	float n2 = texture(detail_noise, wpos.xz * 0.07).r;
	float slope = 1.0 - wnrm.y;
	// chão (projeção de cima) com duas escalas para esconder a repetição
	vec2 guv = wpos.xz * ground_scale;
	vec2 guv2 = wpos.xz * ground_scale * 0.31 + vec2(0.37, 0.71);
	vec3 sav = mix(texture(savanna_alb, guv).rgb, texture(savanna_alb, guv2).rgb, 0.35);
	sav *= mix(savanna_green.rgb, savanna_tint.rgb, smoothstep(0.35, 0.7, n1 + n2 * 0.25));
	vec3 sav_n = texture(savanna_nrm, guv).rgb;
	vec3 jun = texture(jungle_alb, guv * 1.3).rgb;
	vec3 jun_n = texture(jungle_nrm, guv * 1.3).rgb;
	float wet = smoothstep(0.2, 0.8, COLOR.r);
	vec3 col = mix(sav, jun, wet);
	vec3 nm = mix(sav_n, jun_n, wet);
	// paredes dos tepuis: triplanar (x/z) com estratos
	vec3 bw = pow(abs(wnrm), vec3(4.0)); bw /= (bw.x + bw.y + bw.z);
	vec2 uvx = vec2(wpos.z, wpos.y) * rock_scale;
	vec2 uvz = vec2(wpos.x, wpos.y) * rock_scale;
	vec2 uvy = wpos.xz * rock_scale;
	vec3 rock = texture(rock_alb, uvx).rgb * bw.x + texture(rock_alb, uvz).rgb * bw.z + texture(rock_alb, uvy).rgb * bw.y;
	vec3 rock_n = texture(rock_nrm, uvx).rgb * bw.x + texture(rock_nrm, uvz).rgb * bw.z + texture(rock_nrm, uvy).rgb * bw.y;
	float strata = sin(wpos.y * 0.9 + n2 * 3.0) * 0.5 + 0.5;
	rock *= rock_tint.rgb * (0.85 + 0.25 * strata);
	// manchas escuras de escorrimento e algas nas paredes
	rock = mix(rock, rock * 0.55, smoothstep(0.62, 0.9, texture(detail_noise, vec2(wpos.x * 0.05, wpos.y * 0.004)).r) * 0.6);
	rock = mix(rock, algae.rgb * 0.7, smoothstep(0.6, 0.9, n2) * 0.35 * (1.0 - smoothstep(0.75, 1.0, slope)));
	float rk = smoothstep(0.38, 0.55, slope + (n2 - 0.5) * 0.15);
	col = mix(col, rock, rk);
	nm = mix(nm, rock_n, rk);
	// topo do tepui: quartzito escuro com algas
	float top = smoothstep(summit_height - 3.0, summit_height + 1.0, wpos.y) * (1.0 - smoothstep(0.4, 0.6, slope));
	vec3 summit = texture(summit_alb, guv * 0.7).rgb * summit_tint.rgb;
	summit = mix(summit, algae.rgb * 0.8, smoothstep(0.5, 0.8, n2) * 0.5);
	col = mix(col, summit, top);
	nm = mix(nm, texture(summit_nrm, guv * 0.7).rgb, top);
	// leito de jaspe sob a água / margens
	float bed = 1.0 - smoothstep(-0.2, 0.6, wpos.y);
	col = mix(col, texture(jasper_alb, guv * 1.5).rgb * jasper_tint.rgb, bed);
	nm = mix(nm, texture(jasper_nrm, guv * 1.5).rgb, bed);
	// areia rosada da laguna e trilhas
	float sd = COLOR.g * (1.0 - bed * 0.6);
	col = mix(col, texture(sand_alb, guv * 1.2).rgb * vec3(1.08, 1.0, 0.95), sd);
	nm = mix(nm, texture(sand_nrm, guv * 1.2).rgb, sd);
	float tr = COLOR.b * (1.0 - slope);
	col = mix(col, texture(sand_alb, guv * 2.0).rgb * trail_tint.rgb, tr);
	ALBEDO = col;
	// normal map aplicado em espaço de mundo (a malha do terreno não tem tangentes)
	vec2 d = (nm.xy * 2.0 - 1.0) * 0.9;
	vec3 Tg = normalize(mix(vec3(1.0, 0.0, 0.0), vec3(0.0, 0.0, 1.0), bw.x));
	vec3 Bg = mix(vec3(0.0, 0.0, 1.0), vec3(0.0, 1.0, 0.0), clamp(bw.x + bw.z, 0.0, 1.0));
	Tg = normalize(Tg - wnrm * dot(Tg, wnrm));
	Bg = normalize(Bg - wnrm * dot(Bg, wnrm));
	vec3 wn = normalize(wnrm + Tg * d.x + Bg * d.y);
	NORMAL = normalize((VIEW_MATRIX * vec4(wn, 0.0)).xyz);
	ROUGHNESS = mix(0.92, 0.55, bed);
	SPECULAR = 0.3;
}
