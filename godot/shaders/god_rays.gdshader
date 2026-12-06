shader_type spatial;
render_mode blend_add, depth_draw_never, cull_disabled, unshaded;

// Raios crepusculares volumétricos (God Rays de documentário 4K) atravessando copas densas e fendas dos tepuyes
uniform vec3 ray_color : source_color = vec3(1.0, 0.86, 0.62);
uniform vec3 moon_color : source_color = vec3(0.76, 0.84, 0.96);
uniform float intensity : hint_range(0.0, 2.0) = 0.38;
uniform float night_factor : hint_range(0.0, 1.0) = 0.0;
uniform float streak_density : hint_range(2.0, 24.0) = 11.0;

float hash21(vec2 p) {
	p = fract(p * vec2(127.1, 311.7));
	p += dot(p, p + 34.5);
	return fract(p.x * p.y);
}

float vnoise(vec2 p) {
	vec2 i = floor(p);
	vec2 f = fract(p);
	f = f * f * (3.0 - 2.0 * f);
	return mix(
		mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
		mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
		f.y
	);
}

void fragment() {
	// Suavização vertical (topo forte, base dissolvendo na névoa úmida)
	float v_fade = smoothstep(0.0, 0.28, UV.y) * smoothstep(1.0, 0.16, UV.y);
	// Suavização lateral para eliminar bordas geométricas do cone/plano
	float h_fade = sin(clamp(UV.x, 0.0, 1.0) * 3.14159265);
	h_fade = pow(max(h_fade, 0.0), 1.45);

	// Feixes filtrados por folhas e fendas rochosas
	float streaks = 0.55 + 0.45 * sin(UV.x * 6.28318 * streak_density + TIME * 0.22);
	float dust = 0.72 + 0.28 * vnoise(vec2(UV.x * 5.0 + TIME * 0.04, UV.y * 3.5 - TIME * 0.14));

	// Atenuação Fresnel quando visto de lado
	float ndv = abs(dot(normalize(NORMAL), normalize(VIEW)));
	float fresnel = pow(ndv, 1.25);

	// Fade por distância da câmera para evitar clipping abrupto
	float dist = length(VERTEX);
	float dist_fade = smoothstep(4.0, 22.0, dist) * smoothstep(320.0, 120.0, dist);

	vec3 col = mix(ray_color, moon_color, smoothstep(0.35, 0.85, night_factor));
	float alpha = v_fade * h_fade * streaks * dust * fresnel * dist_fade * intensity;

	ALBEDO = col;
	ALPHA = clamp(alpha, 0.0, 0.55);
}
