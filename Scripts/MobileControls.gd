class_name MobileControls
extends Control

const DEADZONE: float = 0.16

var movement_finger_index: int = -1
var aim_finger_index: int = -1
var movement_center: Vector2 = Vector2.ZERO
var movement_home_center: Vector2 = Vector2.ZERO
var movement_vector: Vector2 = Vector2.ZERO
var aim_touch_position: Vector2 = Vector2.ZERO
var aim_position_world: Vector2 = Vector2.ZERO
var stick_radius: float = 72.0
var knob_radius: float = 30.0
var touch_mode_active: bool = false

static func is_mobile_platform() -> bool:
	return (
		OS.has_feature("mobile")
		or OS.has_feature("web_android")
		or OS.has_feature("web_ios")
		or DisplayServer.is_touchscreen_available()
	)

func _ready() -> void:
	add_to_group("mobile_controls")
	set_process_input(true)
	touch_mode_active = is_mobile_platform()
	visible = touch_mode_active
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	_update_stick_layout()
	resized.connect(_update_stick_layout)
	call_deferred("_update_stick_layout")

func _input(event: InputEvent) -> void:
	if event is InputEventScreenTouch:
		var touch := event as InputEventScreenTouch
		if not touch_mode_active:
			_enable_touch_mode()
		var local_position := _screen_to_local(touch.position)
		if touch.pressed:
			if movement_finger_index == -1 and local_position.x < size.x * 0.5:
				movement_finger_index = touch.index
				movement_center = local_position
				_update_movement(local_position)
				get_viewport().set_input_as_handled()
			elif aim_finger_index == -1 and local_position.x >= size.x * 0.5:
				aim_finger_index = touch.index
				_update_aim(touch.position, local_position)
				get_viewport().set_input_as_handled()
		else:
			if touch.index == movement_finger_index:
				movement_finger_index = -1
				movement_vector = Vector2.ZERO
				movement_center = movement_home_center
				queue_redraw()
				get_viewport().set_input_as_handled()
			elif touch.index == aim_finger_index:
				aim_finger_index = -1
				aim_touch_position = Vector2.ZERO
				queue_redraw()
				get_viewport().set_input_as_handled()
	elif event is InputEventScreenDrag:
		var drag := event as InputEventScreenDrag
		if not touch_mode_active:
			_enable_touch_mode()
		var local_position := _screen_to_local(drag.position)
		if drag.index == movement_finger_index:
			_update_movement(local_position)
			get_viewport().set_input_as_handled()
		elif drag.index == aim_finger_index:
			_update_aim(drag.position, local_position)
			get_viewport().set_input_as_handled()

func get_movement_direction() -> Vector2:
	return movement_vector

func get_aim_position_world() -> Vector2:
	return aim_position_world

func is_aiming() -> bool:
	return aim_finger_index >= 0

func is_firing() -> bool:
	return is_aiming()

func is_touch_mode_active() -> bool:
	return touch_mode_active

func _enable_touch_mode() -> void:
	touch_mode_active = true
	visible = true
	_update_stick_layout()
	queue_redraw()

func _update_stick_layout() -> void:
	var shortest_side := minf(size.x, size.y)
	if shortest_side <= 0.0:
		return

	stick_radius = shortest_side * 0.12
	knob_radius = stick_radius * 0.42
	var inset := stick_radius * 1.55
	movement_home_center = Vector2(inset, size.y - inset)
	if movement_finger_index == -1:
		movement_center = movement_home_center
	queue_redraw()

func _screen_to_local(screen_position: Vector2) -> Vector2:
	return get_global_transform_with_canvas().affine_inverse() * screen_position

func _update_movement(position: Vector2) -> void:
	var offset := (position - movement_center).limit_length(stick_radius)
	var strength := offset.length() / stick_radius
	movement_vector = Vector2.ZERO if strength < DEADZONE else offset / stick_radius
	queue_redraw()

func _update_aim(screen_position: Vector2, local_position: Vector2) -> void:
	aim_touch_position = local_position
	aim_position_world = get_viewport().get_canvas_transform().affine_inverse() * screen_position
	queue_redraw()

func _draw() -> void:
	if not visible:
		return

	_draw_stick(movement_center, movement_vector, movement_finger_index >= 0)
	if aim_finger_index >= 0:
		_draw_aim_marker(aim_touch_position)

func _draw_stick(center: Vector2, direction: Vector2, active: bool) -> void:
	var base_alpha := 0.3 if active else 0.18
	draw_circle(center, stick_radius, Color(0.04, 0.12, 0.19, base_alpha))
	draw_arc(center, stick_radius, 0.0, TAU, 48, Color(0.72, 0.91, 1.0, 0.58), 3.0, true)

	var knob_position := center + direction * stick_radius
	var knob_color := Color(0.25, 0.78, 0.9, 0.75 if active else 0.48)
	draw_circle(knob_position, knob_radius, knob_color)
	draw_arc(knob_position, knob_radius, 0.0, TAU, 32, Color(0.86, 0.97, 1.0, 0.8), 2.0, true)

func _draw_aim_marker(position: Vector2) -> void:
	var marker_color := Color(1.0, 0.84, 0.38, 0.8)
	draw_arc(position, 20.0, 0.0, TAU, 24, marker_color, 2.0, true)
	draw_line(position + Vector2(-28.0, 0.0), position + Vector2(-12.0, 0.0), marker_color, 2.0, true)
	draw_line(position + Vector2(12.0, 0.0), position + Vector2(28.0, 0.0), marker_color, 2.0, true)
	draw_line(position + Vector2(0.0, -28.0), position + Vector2(0.0, -12.0), marker_color, 2.0, true)
	draw_line(position + Vector2(0.0, 12.0), position + Vector2(0.0, 28.0), marker_color, 2.0, true)
