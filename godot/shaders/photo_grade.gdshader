shader_type canvas_item;
// Gradación cinematográfica para el Modo Foto de Sanderverse: Aventuras en Roraima (Godot 4.5)
// Soporta filtros "Natural", "Telenovela" (halación cálida), "Cine Documental" (contraste fílmico + grano 35mm),
// "Atardecer Roraima" y "Bruma Kerepakupai", además de franjas panorámicas 2.39:1.

uniform sampler2D screen_tex : hint_screen_texture, repeat_disable, filter_linear_mipmap;
uniform vec3 tint = vec3(1.0, 1.0, 1.0);
uniform vec3 sunset_glow = vec3(0.0, 0.0, 0.0);
uniform vec3 shadow_tint = vec3(0.0, 0.0, 0.0);
uniform float saturation = 1.0;
uniform float contrast = 1.0;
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
		vec3 col = texture(screen_tex, uv).rgb;

		// Difusión luminosa tipo "Telenovela" en altas luces
		if (dream_glow > 0.01) {
			vec2 px = SCREEN_PIXEL_SIZE * 4.5;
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

		// Saturación y contraste fílmico
		float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
		col = mix(vec3(luma), col, saturation);
		col = (col - 0.5) * contrast + 0.5;

		// Split-toning de sombras (Cine Documental)
		float shadow_w = 1.0 - smoothstep(0.05, 0.52, luma);
		col += shadow_tint * shadow_w;

		// Tinte y calidez superior de tepuy
		col *= tint;
		float sky_w = smoothstep(0.25, 0.95, 1.0 - uv.y) * 0.55 + smoothstep(0.45, 1.0, luma) * 0.45;
		col += sunset_glow * sky_w * 0.42;

		// Grano orgánico 35mm
		if (grain > 0.002) {
			float g = hash12(floor(FRAGCOORD.xy) + fract(TIME * 17.3) * 120.0) - 0.5;
			col += g * grain;
		}

		// Viñeta óptica suave
		vec2 c = uv - 0.5;
		float vig = 1.0 - dot(c, c) * vignette * 2.2;
		col *= clamp(vig, 0.25, 1.0);

		COLOR = vec4(clamp(col, 0.0, 1.0), 1.0);
	}
}
