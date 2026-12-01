// Contorno discreto (casco invertido). Usado como next_pass do toon.
shader_type spatial;
render_mode unshaded, cull_front, depth_draw_opaque;

uniform vec4 outline_color : source_color = vec4(0.10, 0.07, 0.09, 1.0);
uniform float outline_width = 0.006;
uniform float use_vertex_color : hint_range(0.0, 1.0) = 1.0;

varying vec3 v_col;

void vertex() {
	v_col = COLOR.rgb;
	vec4 view_pos = MODELVIEW_MATRIX * vec4(VERTEX, 1.0);
	float dist_scale = clamp(-view_pos.z * 0.12, 0.6, 3.0);
	VERTEX += NORMAL * outline_width * dist_scale;
}

void fragment() {
	ALBEDO = mix(outline_color.rgb, v_col * 0.22 + outline_color.rgb * 0.4, use_vertex_color);
}
