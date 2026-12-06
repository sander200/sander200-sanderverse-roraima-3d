shader_type canvas_item;
// Gradación óptica y cinematográfica para el Modo Foto de Sanderverse: Aventuras en Roraima (Godot 4.5)
// Soporta lentes profesionales (Polarizador CPL, Zeiss Geológico, Velvia 50 Tepuy, Kodachrome 64, Leica P&B),
// nitidez óptica adaptativa (Unsharp Mask), claridad geológica de paredones, Telenovela, Cine Documental y 2.39:1.

uniform sampler2D screen_tex : hint_screen_texture, repeat_disable, filter_linear_mipmap;
uniform vec3 tint = vec3(1.0, 1.0, 1.0);
uniform vec3 sunset_glow = vec3(0.0, 0.0, 0.0);
uniform vec3 shadow_tint = vec3(0.0, 0.0, 0.0);
uniform float saturation = 1.0;
uniform float contrast = 1.0;
uniform float sharpness = 0.25;
uniform float clarity = 0.15;
uniform float polarize = 0.08;
uniform float monochrome = 0.0;
uniform float vignette = 0.14;
uniform float dream_glow = 0.0;
uniform float grain = 0.0;
uniform float letterbox = 0.0;

float hash12(vec2 p) {
	vec3 p3 = fract(vec3(p.xyx) * 0.1031);
	p3 += dot(p3, p3.yzx + 33.33);
	return fract((p3.x + p3.y) * p3.z);
}

void fragment() {
	vec2 uv = SCREEN_UV;
	if (letterbox > 0.5 && (uv.y < 0.115 || uv.y > 0.885)) {
		COLOR = vec4(0.015, 0.012, 0.01, 1.0);
	} else {
		vec2 px1 = SCREEN_PIXEL_SIZE;
		vec3 col = texture(screen_tex, uv).rgb;

		// 1) Nitidez óptica adaptativa (Unsharp Mask tipo Zeiss/Leica para estratos de arenisca)
		if (sharpness > 0.01) {
			vec3 n = texture(screen_tex, uv + vec2(0.0, px1.y)).rgb;
			vec3 s = texture(screen_tex, uv - vec2(0.0, px1.y)).rgb;
			vec3 e = texture(screen_tex, uv + vec2(px1.x, 0.0)).rgb;
			vec3 w = texture(screen_tex, uv - vec2(px1.x, 0.0)).rgb;
			vec3 ne = texture(screen_tex, uv + vec2(px1.x, px1.y)).rgb;
			vec3 sw = texture(screen_tex, uv - vec2(px1.x, px1.y)).rgb;
			vec3 local_avg = (n + s + e + w) * 0.18 + (ne + sw) * 0.14;
			vec3 detail = col - local_avg;
			vec3 min_n = min(col, min(min(n, s), min(e, w)));
			vec3 max_n = max(col, max(max(n, s), max(e, w)));
			float halo_guard = 1.0 - smoothstep(0.32, 0.88, length(max_n - min_n));
			col += clamp(detail, vec3(-0.18), vec3(0.18)) * sharpness * (0.95 + 0.55 * halo_guard);
		}

		// 2) Claridad geológica / micro-contraste de medio radio para relieve en paredones rochosos
		if (clarity > 0.01) {
			vec2 r = px1 * 3.8;
			vec3 wide =
				texture(screen_tex, uv + vec2( r.x,  0.0)).rgb +
				texture(screen_tex, uv + vec2(-r.x,  0.0)).rgb +
				texture(screen_tex, uv + vec2( 0.0,  r.y)).rgb +
				texture(screen_tex, uv + vec2( 0.0, -r.y)).rgb +
				texture(screen_tex, uv + vec2( r.x,  r.y) * 0.75).rgb +
				texture(screen_tex, uv + vec2(-r.x,  r.y) * 0.75).rgb +
				texture(screen_tex, uv + vec2( r.x, -r.y) * 0.75).rgb +
				texture(screen_tex, uv + vec2(-r.x, -r.y) * 0.75).rgb;
			wide *= 0.125;
			float mid_luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
			float mid_mask = smoothstep(0.05, 0.26, mid_luma) * (1.0 - smoothstep(0.76, 0.97, mid_luma));
			col += clamp(col - wide, vec3(-0.22), vec3(0.22)) * clarity * 0.72 * mid_mask;
		}

		// 3) Polarizador Circular (CPL): corta neblina/reflejo, profundiza cielo y realza arenisca y selva
		if (polarize > 0.01) {
			float p_luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
			float blue_dom = clamp(col.b - max(col.r, col.g) * 0.86, 0.0, 1.0);
			float sky_band = smoothstep(0.32, 0.96, 1.0 - uv.y);
			col *= 1.0 - blue_dom * sky_band * polarize * 0.48;
			col.b += blue_dom * sky_band * polarize * 0.09;
			float haze_lift = smoothstep(0.22, 0.78, p_luma) * (1.0 - abs(col.r - col.b) * 1.4);
			col = mix(col, (col - vec3(0.035)) * 1.07, clamp(haze_lift, 0.0, 1.0) * polarize * 0.38);
			float rock_warm = clamp((col.r - col.b) * 1.4, 0.0, 1.0);
			float veg_green = clamp((col.g - max(col.r, col.b) * 0.85) * 1.5, 0.0, 1.0);
			col += vec3(0.045, 0.014, -0.018) * rock_warm * polarize * 0.45;
			col += vec3(-0.012, 0.042, -0.010) * veg_green * polarize * 0.45;
		}

		// 4) Difusión luminosa tipo "Telenovela" en altas luces
		if (dream_glow > 0.01) {
			vec2 px = px1 * 4.5;
			vec3 blur =
				texture(screen_tex, uv + vec2( px.x,  px.y)).rgb +
				texture(screen_tex, uv + vec2(-px.x,  px.y)).rgb +
				texture(screen_tex, uv + vec2( px.x, -px.y)).rgb +
				texture(screen_tex, uv + vec2(-px.x, -px.y)).rgb +
				texture(screen_tex, uv + vec2( px.x * 1.8, 0.0)).rgb +
				texture(screen_tex, uv + vec2(-px.x * 1.8, 0.0)).rgb;
			blur /= 6.0;
			float hi = smoothstep(0.42, 0.98, dot(blur, vec3(0.299, 0.587, 0.114)));
			col = mix(col, blur * vec3(1.06, 1.01, 0.94), dream_glow * 0.34);
			col += blur * hi * vec3(1.08, 0.94, 0.78) * dream_glow * 0.48;
		}

		col = max(col, vec3(0.0));

		// 5) Saturación / Monocromo óptico con filtro rojo (Leica P&B)
		float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
		if (monochrome > 0.01) {
			float red_luma = dot(col, vec3(0.46, 0.42, 0.12));
			col = mix(mix(vec3(luma), col, saturation), vec3(red_luma), monochrome);
		} else {
			col = mix(vec3(luma), col, saturation);
		}

		// 6) Contraste fílmico con curva S suave
		vec3 lin_c = (col - 0.5) * contrast + 0.5;
		vec3 c01 = clamp(col, vec3(0.0), vec3(1.0));
		vec3 s_curve = c01 * c01 * (3.0 - 2.0 * c01);
		float s_blend = clamp((contrast - 1.0) * 0.85, 0.0, 0.48);
		col = mix(lin_c, mix(col, s_curve, 0.85) * (0.94 + 0.08 * contrast), s_blend);

		// 7) Split-toning de sombras (Cine Documental)
		float post_luma = dot(clamp(col, vec3(0.0), vec3(1.0)), vec3(0.2126, 0.7152, 0.0722));
		float shadow_w = 1.0 - smoothstep(0.05, 0.52, post_luma);
		col += shadow_tint * shadow_w;

		// 8) Tinte y calidez superior de tepuy
		col *= tint;
		float sky_w = smoothstep(0.25, 0.95, 1.0 - uv.y) * 0.55 + smoothstep(0.45, 1.0, post_luma) * 0.45;
		col += sunset_glow * sky_w * 0.42;

		// 9) Grano orgánico 35mm
		if (grain > 0.002) {
			float g = hash12(floor(FRAGCOORD.xy) + fract(TIME * 17.3) * 120.0) - 0.5;
			col += g * grain;
		}

		// 10) Viñeta óptica suave
		vec2 c = uv - 0.5;
		float vig = 1.0 - dot(c, c) * vignette * 2.2;
		col *= clamp(vig, 0.25, 1.0);

		COLOR = vec4(clamp(col, 0.0, 1.0), 1.0);
	}
}
