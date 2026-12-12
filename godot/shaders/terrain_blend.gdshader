shader_type spatial;
render_mode diffuse_burley, specular_disabled;

varying float h;

void vertex() {
	h = VERTEX.y;
}

void fragment() {
	vec3 sand = vec3(0.85, 0.72, 0.64); // #D9B8A3
	vec3 ochre = vec3(0.66, 0.48, 0.34);
	vec3 rock = vec3(0.72, 0.48, 0.34); // #B87A56
	float n = sin(UV.x * 90.0) * sin(UV.y * 70.0) * 0.04;
	vec3 col = mix(sand, ochre, smoothstep(-1.0, 2.5, h));
	col = mix(col, rock, smoothstep(3.0, 6.5, h));
	ALBEDO = col + n;
	ROUGHNESS = mix(0.92, 0.72, smoothstep(3.0, 6.0, h));
}
