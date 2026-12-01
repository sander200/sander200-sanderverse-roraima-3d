// Olho estilizado desenhado por pixel: esclera, íris castanha com anel e
// raios, pupila, dois brilhos e sombra da pálpebra superior. Fica nítido em
// qualquer resolução da malha (o UV vem do gerador do personagem).
shader_type spatial;
render_mode cull_back, specular_disabled;

uniform vec4 sclera : source_color = vec4(0.97, 0.96, 0.94, 1.0);
uniform vec4 iris_outer : source_color = vec4(0.22, 0.12, 0.06, 1.0);
uniform vec4 iris_inner : source_color = vec4(0.56, 0.34, 0.16, 1.0);
uniform vec4 pupil : source_color = vec4(0.02, 0.015, 0.01, 1.0);
uniform float iris_radius = 0.6;
uniform float pupil_radius = 0.25;
uniform vec2 look = vec2(0.0, 0.0);

void fragment() {
	vec2 p = (UV - 0.5) * 2.0 - look;
	float r = length(p);
	float aa = fwidth(r) * 1.2 + 0.004;
	vec3 col = sclera.rgb;
	// leve sombreado da esclera nas bordas
	col *= mix(1.0, 0.82, smoothstep(0.55, 1.0, length((UV - 0.5) * 2.0)));
	float ang = atan(p.y, p.x);
	float rays = 0.5 + 0.5 * sin(ang * 22.0) * 0.35;
	vec3 iris = mix(iris_inner.rgb, iris_outer.rgb, smoothstep(pupil_radius, iris_radius, r) * 0.85 + rays * 0.15);
	iris = mix(iris, iris_outer.rgb * 0.6, smoothstep(iris_radius - 0.1, iris_radius, r));
	col = mix(col, iris, 1.0 - smoothstep(iris_radius - aa, iris_radius + aa, r));
	col = mix(col, pupil.rgb, 1.0 - smoothstep(pupil_radius - aa, pupil_radius + aa, r));
	// sombra da pálpebra superior
	float lid = smoothstep(-0.25, -0.75, (UV.y - 0.5) * 2.0);
	col *= mix(1.0, 0.72, lid);
	// brilhos
	float h1 = 1.0 - smoothstep(0.11 - aa, 0.11 + aa, length(p - vec2(-0.2, -0.22)));
	float h2 = 1.0 - smoothstep(0.05 - aa, 0.05 + aa, length(p - vec2(0.2, 0.16)));
	col = mix(col, vec3(1.0), max(h1, h2 * 0.85));
	ALBEDO = col;
	EMISSION = col * 0.18 + vec3(1.0) * max(h1, h2) * 0.6;
	ROUGHNESS = 0.3;
}

void light() {
	float ndl = clamp(dot(NORMAL, LIGHT), 0.0, 1.0);
	DIFFUSE_LIGHT += LIGHT_COLOR / PI * mix(0.75, 1.0, ndl) * mix(0.6, 1.0, ATTENUATION);
}
