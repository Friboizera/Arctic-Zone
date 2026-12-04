extends Camera2D

var shake_intensity: float = 0.0
var shake_timer: float = 0.0

func _process(delta: float) -> void:
	if shake_timer > 0.0:
		shake_timer -= delta
		offset = Vector2(randf_range(-shake_intensity, shake_intensity), randf_range(-shake_intensity, shake_intensity))
		if shake_timer <= 0.0:
			offset = Vector2.ZERO

func shake(intensity: float, duration: float) -> void:
	shake_intensity = intensity
	shake_timer = duration
