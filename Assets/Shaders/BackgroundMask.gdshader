shader_type canvas_item;

uniform vec4 bg_color : source_color = vec4(0.0, 0.0, 0.0, 1.0);
uniform float threshold : hint_range(0.0, 1.0) = 0.1;

void fragment() {
	vec4 color = texture(TEXTURE, UV);
	// Simple distance check to mask out potential solid background colors
	if (distance(color.rgb, bg_color.rgb) < threshold) {
		color.a = 0.0;
	}
	COLOR = color;
}
