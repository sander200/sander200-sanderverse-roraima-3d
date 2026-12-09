shader_type spatial;
render_mode cull_disabled, diffuse_burley, specular_schlick_ggx;

uniform vec3 leaf_color : source_color = vec3(0.18, 0.42, 0.14);
uniform float wind_strength = 0.22;
uniform float roughness_base = 0.62;

varying vec3 v_col;
varying float v_h;

void vertex() {
	vec3 w = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	float sway = sin(TIME * 1.1 + w.x * 0.28 + w.z * 0.19) * wind_strength * COLOR.a;
	VERTEX.x += sway * 0.45;
	VERTEX.z += sway * 0.32;
	v_col = COLOR.rgb * leaf_color;
	v_h = UV.y;
}

void fragment() {
	vec3 col = v_col * mix(0.72, 1.15, v_h);
	ALBEDO = col;
	ROUGHNESS = mix(roughness_base + 0.12, roughness_base - 0.08, v_h);
	SPECULAR = 0.18;
	// SSS sutil para folhas à contraluz
	SSS_STRENGTH = 0.22;
	SSS_TRANSMITTANCE_COLOR = vec4(col * 1.4, 1.0);
	ALPHA = 1.0;
}
