extends Control

@onready var start_button: Button = $CenterContainer/MenuCard/MarginContainer/VBoxContainer/StartButton
@onready var last_run_label: Label = $CenterContainer/MenuCard/MarginContainer/VBoxContainer/LastRunLabel
@onready var controls_label: Label = $CenterContainer/MenuCard/MarginContainer/VBoxContainer/ControlsLabel

func _ready() -> void:
	if start_button:
		start_button.pressed.connect(_on_start_button_pressed)
	_update_controls_label(MobileControls.is_mobile_platform())
	_show_last_run()

func _input(event: InputEvent) -> void:
	if event is InputEventScreenTouch and (event as InputEventScreenTouch).pressed:
		_update_controls_label(true)

func _update_controls_label(use_touch_controls: bool) -> void:
	if not controls_label:
		return
	if use_touch_controls:
		controls_label.text = "LEFT STICK  MOVE     •     SECOND FINGER  HOLD RIGHT SIDE TO AIM + SHOOT"
	else:
		controls_label.text = "WASD / ARROWS  MOVE     •     MOUSE  AIM     •     LEFT CLICK  SHOOT"

func _show_last_run() -> void:
	var config := ConfigFile.new()
	var error := config.load("user://run_stats.cfg")
	if error == ERR_FILE_NOT_FOUND:
		last_run_label.text = "LAST RUN  |  No previous results"
		return
	if error != OK:
		push_error("Could not load last run statistics. Error code: %d" % error)
		last_run_label.text = "LAST RUN  |  Results unavailable"
		return

	var seconds := maxf(0.0, float(config.get_value("last_run", "survival_time_seconds", 0.0)))
	var total_seconds := int(seconds)
	var time_text := "%02d:%02d" % [int(total_seconds / 60.0), total_seconds % 60]
	var enemies_killed := maxi(0, int(config.get_value("last_run", "enemies_killed", 0)))
	last_run_label.text = "LAST RUN  |  %s survived  |  %d enemies defeated" % [
		time_text,
		enemies_killed
	]

func _on_start_button_pressed() -> void:
	get_tree().paused = false
	get_tree().change_scene_to_file("res://Scenes/Main.tscn")
