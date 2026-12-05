// Shader de Fog Volumétrico 3D para Godot 4.5 Forward+ (FogVolume)
// Simula nubes bajas cálidas rodeando la base del tepuy y neblina orográfica
// envolviendo la cima del Monte Roraima / Auyantepuy con dispersión de hora dorada.
shader_type fog;

uniform float base_density : hint_range(0.0, 2.0) = 0.16;
uniform vec4 fog_albedo : source_color = vec4(0.95, 0.88, 0.78, 1.0);
uniform vec4 sun_scatter_col : source_color = vec4(1.0, 0.84, 0.62, 1.0);
uniform float noise_scale : hint_range(0.005, 0.2) = 0.026;
uniform vec2 wind_velocity = vec2(1.2, 0.65);
uniform float edge_softness : hint_range(0.5, 4.0) = 1.75;
uniform float height_bias : hint_range(0.0, 0.7) = 0.0;
uniform float ambient_lift : hint_range(0.5, 1.4) = 1.0;

float hash31(vec3 p) {
	p = fract(p * 0.1031);
	p += dot(p, p.yzx + 33.33);
	return fract((p.x + p.y) * p.z);
}

float vnoise3(vec3 p) {
	vec3 i = floor(p);
	vec3 f = fract(p);
	f = f * f * (3.0 - 2.0 * f);
	float n000 = hash31(i);
	float n100 = hash31(i + vec3(1.0, 0.0, 0.0));
	float n010 = hash31(i + vec3(0.0, 1.0, 0.0));
	float n110 = hash31(i + vec3(1.0, 1.0, 0.0));
	float n001 = hash31(i + vec3(0.0, 0.0, 1.0));
	float n101 = hash31(i + vec3(1.0, 0.0, 1.0));
	float n011 = hash31(i + vec3(0.0, 1.0, 1.0));
	float n111 = hash31(i + vec3(1.0, 1.0, 1.0));
	return mix(
		mix(mix(n000, n100, f.x), mix(n010, n110, f.x), f.y),
		mix(mix(n001, n101, f.x), mix(n011, n111, f.x), f.y),
		f.z
	);
}

float fbm3(vec3 p) {
	float v = 0.0;
	float a = 0.55;
	for (int i = 0; i < 3; i++) {
		v += a * vnoise3(p);
		p = p * 2.04 + vec3(5.2, 3.1, 7.4);
		a *= 0.48;
	}
	return v;
}

void fog() {
	vec3 local = UVW * 2.0 - 1.0;
	float r2 = dot(local, local);
	float radial = pow(clamp(1.0 - r2, 0.0, 1.0), edge_softness);
	float vertical = smoothstep(-1.0 - height_bias * 0.25, -0.18 - height_bias * 0.22, local.y)
		* (1.0 - smoothstep(0.28 + height_bias * 0.18, 1.0, local.y));

	vec3 advect = vec3(wind_velocity.x * TIME, TIME * 0.22, wind_velocity.y * TIME);
	float n = fbm3((WORLD_POSITION + advect) * noise_scale);
	float wisps = smoothstep(max(0.14, 0.28 - height_bias * 0.18), 0.78, n);

	DENSITY = base_density * radial * vertical * wisps;
	ALBEDO = fog_albedo.rgb * ambient_lift;
	// Dispersión dorada en la corona superior y bordes iluminados por el sol rasante
	float top_glow = smoothstep(-0.25, 0.85, local.y);
	EMISSION = sun_scatter_col.rgb * top_glow * 0.11 * wisps;
}
