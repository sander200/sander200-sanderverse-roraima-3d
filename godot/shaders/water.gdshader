// Água leve para mobile com correnteza: mapa de fluxo nos vértices (COLOR.rg =
// direção, COLOR.b = velocidade) animado em duas fases que se cruzam (sem
// esticar a textura). Cor por profundidade (lida de um mapa de altura do
// terreno, sem depth texture), ondas, reflexo do céu por Fresnel, brilho do
// sol e espuma localizada nas margens. Rio "azul/chá".
shader_type spatial;
render_mode blend_mix, depth_draw_always, cull_disabled, specular_schlick_ggx;

uniform sampler2D height_map : filter_linear, repeat_disable;
uniform vec4 world_rect = vec4(-200.0, -200.0, 400.0, 400.0); // x0, z0, w, h
uniform float height_scale = 1.0;
uniform sampler2D wave_a : hint_normal, filter_linear_mipmap, repeat_enable;
uniform sampler2D wave_b : hint_normal, filter_linear_mipmap, repeat_enable;
uniform vec4 shallow : source_color = vec4(0.70, 0.42, 0.28, 1.0);
uniform vec4 mid : source_color = vec4(0.30, 0.20, 0.10, 1.0);  // água cor de chá (taninos)
uniform vec4 deep : source_color = vec4(0.08, 0.05, 0.03, 1.0);
uniform vec4 sky_reflect : source_color = vec4(0.85, 0.85, 0.85, 1.0);  // escurece o reflexo (água escura de taninos)
uniform vec4 foam_color : source_color = vec4(0.95, 0.97, 1.0, 1.0);
uniform float flow_speed = 0.9;
// reflexo do céu real: o mesmo HDRI do céu, amostrado na direção refletida
uniform sampler2D sky_hdri : filter_linear, repeat_enable;
uniform float sky_u_offset = 0.0;   // giro do HDRI (igual ao do céu)
uniform float sky_energy = 1.7;
uniform vec3 sun_dir = vec3(0.0, 0.7, 0.7);
uniform float wave_height = 0.08;

varying vec3 wpos;
varying vec3 vflow;

float terrain_h(vec2 xz) {
	vec2 uv = (xz - world_rect.xy) / world_rect.zw;
	return texture(height_map, uv).r * height_scale;
}

void vertex() {
	vflow = vec3(COLOR.rg * 2.0 - 1.0, COLOR.b);
	wpos = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	float w = sin(wpos.x * 0.35 + TIME * 1.3) * 0.5 + sin(wpos.z * 0.27 - TIME * 1.1) * 0.5 + sin((wpos.x + wpos.z) * 0.8 + TIME * 2.1) * 0.25;
	VERTEX.y += w * wave_height;
	wpos.y += w * wave_height;
}

void fragment() {
	float depth = max(wpos.y - terrain_h(wpos.xz), 0.0);
	vec2 fdir = vflow.xy * vflow.z * flow_speed;
	float ph0 = fract(TIME * 0.25);
	float ph1 = fract(TIME * 0.25 + 0.5);
	float wgt = abs(ph0 - 0.5) * 2.0;
	vec2 base = wpos.xz * 0.3;
	vec3 na = texture(wave_a, base - fdir * ph0 * 0.9).rgb * 2.0 - 1.0;
	vec3 nb = texture(wave_a, base - fdir * ph1 * 0.9 + vec2(0.5)).rgb * 2.0 - 1.0;
	vec3 n1 = mix(na, nb, wgt);
	vec3 n2 = texture(wave_b, wpos.xz * 0.75 + vec2(TIME * 0.012, -TIME * 0.009)).rgb * 2.0 - 1.0;
	vec3 nm = normalize(vec3(n1.xy * (0.8 + vflow.z) + n2.xy * 0.6, 1.1));
	NORMAL_MAP = nm * 0.5 + 0.5;
	NORMAL_MAP_DEPTH = 1.0;
	float d1 = smoothstep(0.0, 1.4, depth);
	float d2 = smoothstep(1.0, 4.5, depth);
	vec3 col = mix(shallow.rgb, mid.rgb, d1);
	col = mix(col, deep.rgb, d2);
	// normal perturbada em espaço de mundo -> direção refletida -> HDRI
	vec3 nw = normalize(vec3(nm.x * 0.35, 1.0, nm.y * 0.35));
	vec3 vdir = normalize(wpos - CAMERA_POSITION_WORLD);
	vec3 r = reflect(vdir, nw); r.y = abs(r.y) + 0.02; r = normalize(r);
	vec2 st = vec2(atan(r.x, -r.z) / (2.0 * PI) + 0.5 + sky_u_offset, acos(r.y) / PI);
	vec3 refl = min(texture(sky_hdri, st).rgb * sky_energy, vec3(6.0)) * sky_reflect.rgb * 1.25;
	refl += vec3(1.0, 0.95, 0.85) * pow(max(dot(r, normalize(sun_dir)), 0.0), 600.0) * 20.0;
	float fres = 0.03 + 0.97 * pow(1.0 - clamp(dot(-vdir, nw), 0.0, 1.0), 5.0);
	fres = min(fres, 0.85);
	float fa = texture(wave_b, wpos.xz * 0.3 - fdir * ph0 * 2.5).r;
	float fb = texture(wave_b, wpos.xz * 0.3 - fdir * ph1 * 2.5 + vec2(0.5)).r;
	float foam_n = mix(fa, fb, wgt);
	float foam = (1.0 - smoothstep(0.05, 0.45, depth)) * smoothstep(0.35, 0.65, foam_n + 0.25 * sin(TIME * 2.0 + depth * 18.0));
	// espuma/bolhas arrastadas pela correnteza nas corredeiras rasas
	foam = max(foam, smoothstep(0.62, 0.8, foam_n) * vflow.z * (1.0 - smoothstep(0.4, 1.6, depth)));
	col = mix(col, foam_color.rgb, foam * 0.55);
	ALBEDO = col * (1.0 - fres * (1.0 - foam));
	EMISSION = refl * fres * (1.0 - foam);
	ROUGHNESS = 0.25;
	METALLIC = 0.0;
	SPECULAR = 0.05;
	ALPHA = clamp(mix(0.45, 0.96, d1) + foam * 0.4 + fres * 0.2, 0.0, 1.0);
}
