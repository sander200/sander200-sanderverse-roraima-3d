// Toon/cel-shading suave para personagens: faixas macias, sombra colorida,
// "subsurface" quente no terminador (pele), rim light e brilho estilizado.
shader_type spatial;
render_mode cull_back;

uniform vec4 albedo_color : source_color = vec4(1.0);
uniform float use_vertex_color : hint_range(0.0, 1.0) = 1.0;
uniform float vertex_color_gamma = 1.0; // 1/2.2 se o importador entregar cores já linearizadas duas vezes
uniform vec4 tint : source_color = vec4(1.0);
uniform vec4 shadow_tint : source_color = vec4(0.74, 0.68, 0.86, 1.0);
uniform vec4 sss_color : source_color = vec4(1.0, 0.58, 0.46, 1.0);
uniform float sss_strength : hint_range(0.0, 1.0) = 0.35;
uniform float rim_strength : hint_range(0.0, 2.0) = 0.45;
uniform float specular_strength : hint_range(0.0, 1.0) = 0.22;
uniform float band_softness : hint_range(0.01, 0.5) = 0.12;
uniform float emission_boost : hint_range(0.0, 4.0) = 0.0;

varying float v_ao;

void vertex() {
	v_ao = COLOR.a;
}

void fragment() {
	vec3 base = mix(albedo_color.rgb, pow(max(COLOR.rgb, vec3(0.0)), vec3(vertex_color_gamma)), use_vertex_color) * tint.rgb;
	ALBEDO = base;
	ROUGHNESS = 0.8;
	SPECULAR = 0.0;
	AO = mix(1.0, v_ao, 0.8);
	AO_LIGHT_AFFECT = 0.25;
	EMISSION = base * emission_boost;
}

void light() {
	float ndl = dot(NORMAL, LIGHT);
	float lit = smoothstep(0.0, band_softness, ndl + 0.04) * ATTENUATION;
	vec3 shade = mix(shadow_tint.rgb * 0.62, vec3(1.0), lit);
	float band = smoothstep(-0.3, 0.02, ndl) * (1.0 - smoothstep(0.02, 0.4, ndl));
	DIFFUSE_LIGHT += LIGHT_COLOR / PI * (shade + sss_color.rgb * band * sss_strength) ;
	float fres = pow(1.0 - clamp(dot(NORMAL, VIEW), 0.0, 1.0), 3.0);
	DIFFUSE_LIGHT += LIGHT_COLOR / PI * fres * rim_strength * smoothstep(-0.2, 0.4, ndl) * ATTENUATION;
	vec3 h = normalize(LIGHT + VIEW);
	SPECULAR_LIGHT += LIGHT_COLOR / PI * smoothstep(0.93, 0.96, dot(NORMAL, h)) * lit * specular_strength;
}
