// Feixe de luz (Wazacá / Pedras de Mawari): aditivo, suave nas bordas.
shader_type spatial;
render_mode blend_add, unshaded, cull_disabled, depth_draw_never;

uniform vec4 beam_color : source_color = vec4(1.0, 0.85, 0.55, 1.0);
uniform float power = 1.0;

void fragment() {
	float fres = clamp(dot(NORMAL, VIEW), 0.0, 1.0);
	float pulse = 0.85 + 0.15 * sin(TIME * 2.0 + UV.y * 10.0);
	ALBEDO = beam_color.rgb * pow(fres, 2.0) * power * pulse * (1.0 - UV.y * 0.6);
}
