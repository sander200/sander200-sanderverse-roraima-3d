// Céu realista: HDRI CC0 (Poly Haven "kloofendal_48d_partly_cloudy_puresky", 2k)
// girado para que o sol do HDRI coincida com a DirectionalLight. As nuvens
// procedurais só entram quando o clima pede mais cobertura (nublado/chuva).
shader_type sky;

uniform sampler2D hdri : filter_linear, repeat_enable;
uniform float hdri_energy = 1.7;
uniform float hdri_sun_u = 0.5947;   // posição horizontal do sol dentro do HDRI
uniform float hdri_clamp = 9.0;      // corta o sol do HDRI (o disco é desenhado abaixo)

uniform vec4 zenith : source_color = vec4(0.16, 0.42, 0.82, 1.0);
uniform vec4 horizon : source_color = vec4(0.72, 0.84, 0.95, 1.0);
uniform vec4 ground : source_color = vec4(0.42, 0.45, 0.40, 1.0);
uniform vec4 sun_tint : source_color = vec4(1.0, 0.92, 0.75, 1.0);
uniform vec4 cloud_light : source_color = vec4(1.0, 0.98, 0.95, 1.0);
uniform vec4 cloud_shadow : source_color = vec4(0.62, 0.66, 0.78, 1.0);
uniform float cloud_cover : hint_range(0.0, 1.0) = 0.45;
uniform float overcast : hint_range(0.0, 1.0) = 0.0;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
	vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
	return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) {
	float v = 0.0; float a = 0.5;
	for (int i = 0; i < 5; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; }
	return v;
}

void sky() {
	vec3 d = EYEDIR;
	float h = d.y;
	vec3 sd = LIGHT0_DIRECTION;
	float u_l = atan(sd.x, -sd.z) / (2.0 * PI) + 0.5;
	vec2 st = vec2(atan(d.x, -d.z) / (2.0 * PI) + 0.5 - u_l + hdri_sun_u, acos(clamp(d.y, -1.0, 1.0)) / PI);
	vec3 col = min(texture(hdri, st).rgb * hdri_energy, vec3(hdri_clamp));
	col = mix(col, ground.rgb * 0.6, smoothstep(0.0, -0.12, h));
	float sdot = max(dot(d, sd), 0.0);
	col += sun_tint.rgb * pow(sdot, 900.0) * 30.0 * LIGHT0_ENERGY * (1.0 - overcast);
	float extra = clamp((cloud_cover - 0.45) * 2.0, 0.0, 1.0);
	if (h > 0.0 && extra > 0.0) {
		vec2 uv = d.xz / (h + 0.15) * 1.4;
		float c = fbm(uv * 1.3 + vec2(3.1, 1.7));
		float cover = mix(cloud_cover, 1.0, overcast);
		float dens = smoothstep(1.0 - cover, 1.0 - cover + 0.3, c) * extra;
		float shade = fbm(uv * 1.3 + vec2(3.1, 1.7) + sd.xz * 0.08);
		vec3 cc = mix(cloud_shadow.rgb, cloud_light.rgb, clamp((c - shade) * 4.0 + 0.6, 0.0, 1.0)) * mix(1.0, 0.55, overcast);
		col = mix(col, cc, dens * smoothstep(0.0, 0.12, h));
	}
	float lum = dot(col, vec3(0.3, 0.59, 0.11));
	col = mix(col, vec3(lum) * vec3(0.9, 0.95, 1.0) * 0.85 + 0.12, overcast * 0.75);
	COLOR = col;
}
