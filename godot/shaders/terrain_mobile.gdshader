// Terreno leve para o APK: as mesmas máscaras do shader completo
// (COLOR.r umidade, COLOR.g areia, COLOR.b trilha), com cores procedurais
// da Gran Sabana, da selva e dos paredões. Sem texturas, para não cair no branco.
shader_type spatial;
render_mode diffuse_burley, specular_disabled, cull_back;

varying vec3 wpos;
varying vec3 wnrm;

void vertex() {
	wpos = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	wnrm = normalize((MODEL_MATRIX * vec4(NORMAL, 0.0)).xyz);
}

void fragment() {
	float moisture = COLOR.r;
	float sand = COLOR.g;
	float trail = COLOR.b;
	float slope = clamp(1.0 - wnrm.y, 0.0, 1.0);

	vec3 sabana = vec3(0.74, 0.62, 0.26);
	vec3 jungle = vec3(0.16, 0.36, 0.14);
	vec3 beach = vec3(0.86, 0.71, 0.52);
	vec3 dirt = vec3(0.46, 0.32, 0.18);
	vec3 rock = vec3(0.38, 0.30, 0.26);
	vec3 strata = vec3(0.64, 0.36, 0.26);
	vec3 summit = vec3(0.26, 0.25, 0.28);

	float bands = sin(wpos.y * 0.9 + wpos.x * 0.02) * 0.5 + 0.5;
	vec3 cliff = mix(rock, strata, bands);
	vec3 ground = mix(sabana, jungle, smoothstep(0.18, 0.78, moisture));
	ground = mix(ground, beach, smoothstep(0.15, 0.7, sand));
	ground = mix(ground, dirt, smoothstep(0.25, 0.85, trail));

	float rock_mask = smoothstep(0.42, 0.78, slope);
	vec3 col = mix(ground, cliff, rock_mask);
	float top = smoothstep(50.0, 78.0, wpos.y) * (1.0 - smoothstep(0.35, 0.7, slope));
	col = mix(col, summit, top);

	float n = fract(sin(dot(floor(wpos.xz * 0.17), vec2(12.9898, 78.233))) * 43758.5453);
	col *= mix(0.9, 1.08, n);

	ALBEDO = col;
	ROUGHNESS = mix(0.94, 0.7, rock_mask);
}
