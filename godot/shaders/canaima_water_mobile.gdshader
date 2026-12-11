// res://shaders/canaima_water_mobile.gdshader
// Versión optimizada para Mobile Renderer (Godot 4.7 Android)
// Agua de taninos (ámbar/cobre a té negro), corriente simple y espuma.
// Compatible con el grupo canaima_foliage y sin screen textures pesadas.

shader_type spatial;
render_mode blend_mix, depth_draw_opaque, cull_disabled, diffuse_lambert, specular_disabled;

uniform vec4 tannin_shallow : source_color = vec4(0.72, 0.28, 0.10, 0.82); // âmbar-vermelho (jaspe)
uniform vec4 tannin_deep : source_color = vec4(0.18, 0.06, 0.025, 0.92);  // chá preto avermelhado
uniform vec4 foam_color : source_color = vec4(0.98, 0.94, 0.85, 0.88);
uniform float wave_speed = 0.08;
uniform float foam_threshold = 0.62;
uniform vec2 flow_dir = vec2(0.15, 0.92);

varying vec3 wpos;

void vertex() {
	wpos = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	// Onda simple en vertex (bajo costo)
	float wave = sin(wpos.x * 0.35 + TIME * wave_speed) * 0.04
	           + sin(wpos.z * 0.28 - TIME * wave_speed * 0.7) * 0.03;
	VERTEX.y += wave;
}

void fragment() {
	float depth_factor = clamp((wpos.y + 1.5) * 0.35, 0.0, 1.0);
	vec3 water = mix(tannin_deep.rgb, tannin_shallow.rgb, depth_factor);
	
	// Espuma simple por ruido de posición + corriente
	float foam_noise = fract(sin(dot(wpos.xz * 0.8 + flow_dir * TIME * 1.4, vec2(12.9898, 78.233))) * 43758.5453);
	float foam = smoothstep(foam_threshold, foam_threshold + 0.18, foam_noise);
	
	ALBEDO = mix(water, foam_color.rgb, foam * 0.65);
	ROUGHNESS = mix(0.12, 0.35, foam);
	ALPHA = mix(tannin_deep.a, tannin_shallow.a, depth_factor);
}
