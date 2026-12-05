// res://shaders/roraima_volumetric_fog.gdshader
// Shader de FogVolume 3D para Godot 4.5 Forward+ (Nuvens baixas na base e topo do Monte Roraima)
shader_type fog;

uniform float base_density : hint_range(0.0, 2.0) = 0.14;
uniform vec4 fog_albedo : source_color = vec4(0.96, 0.89, 0.79, 1.0);
uniform vec4 sun_scatter_col : source_color = vec4(1.0, 0.82, 0.58, 1.0);
uniform float noise_scale : hint_range(0.005, 0.2) = 0.024;
uniform vec2 wind_velocity = vec2(1.2, 0.6);
uniform float edge_softness : hint_range(0.5, 4.0) = 1.75;

float hash31(vec3 p) {
	p = fract(p * 0.1031);
	p += dot(p, p.yzx + 33.33);
	return fract((p.x + p.y) * p.z);
}

float vnoise3(vec3 p) {
	vec3 i = floor(p);
	vec3 f = fract(p);
	f = f * f * (3.0 - 2.0 * f);
	return mix(
		mix(mix(hash31(i), hash31(i + vec3(1, 0, 0)), f.x), mix(hash31(i + vec3(0, 1, 0)), hash31(i + vec3(1, 1, 0)), f.x), f.y),
		mix(mix(hash31(i + vec3(0, 0, 1)), hash31(i + vec3(1, 0, 1)), f.x), mix(hash31(i + vec3(0, 1, 1)), hash31(i + vec3(1, 1, 1)), f.x), f.y),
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
	float radial = pow(clamp(1.0 - dot(local, local), 0.0, 1.0), edge_softness);
	float vertical = smoothstep(-1.0, -0.2, local.y) * (1.0 - smoothstep(0.25, 1.0, local.y));
	vec3 advect = vec3(wind_velocity.x * TIME, TIME * 0.22, wind_velocity.y * TIME);
	float wisps = smoothstep(0.28, 0.78, fbm3((WORLD_POSITION + advect) * noise_scale));

	DENSITY = base_density * radial * vertical * wisps;
	ALBEDO = fog_albedo.rgb;
	EMISSION = sun_scatter_col.rgb * smoothstep(-0.2, 0.85, local.y) * 0.12 * wisps;
}
