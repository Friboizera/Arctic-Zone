extends CanvasLayer

@onready var player_hp_label: Label = $MarginContainer/VBoxContainer/PlayerHPLabel
@onready var generator_hp_label: Label = $MarginContainer/VBoxContainer/GeneratorHPLabel
@onready var temp_label: Label = $MarginContainer/VBoxContainer/TempLabel
@onready var crystals_label: Label = $MarginContainer/VBoxContainer/CrystalsLabel
@onready var weapon_label: Label = $MarginContainer/VBoxContainer/WeaponLabel
@onready var action_tips_label: Label = $MarginContainer/VBoxContainer/ActionTipsLabel
@onready var survival_time_label: Label = $MarginContainer/VBoxContainer/SurvivalTimeLabel
@onready var enemies_killed_label: Label = $MarginContainer/VBoxContainer/EnemiesKilledLabel

@onready var game_over_panel: ColorRect = $GameOverPanel
@onready var game_over_label: Label = $GameOverPanel/CenterContainer/GameOverCard/MarginContainer/VBoxContainer/GameOverLabel
@onready var game_over_survival_label: Label = $GameOverPanel/CenterContainer/GameOverCard/MarginContainer/VBoxContainer/SurvivalTimeLabel
@onready var game_over_kills_label: Label = $GameOverPanel/CenterContainer/GameOverCard/MarginContainer/VBoxContainer/EnemiesKilledLabel
@onready var restart_button: Button = $GameOverPanel/CenterContainer/GameOverCard/MarginContainer/VBoxContainer/RestartButton

var game_over_recorded: bool = false

func _ready() -> void:
	if game_over_panel:
		game_over_panel.visible = false
	if restart_button:
		restart_button.pressed.connect(_on_restart_button_pressed)

func show_game_over(message: String) -> void:
	var main := get_tree().current_scene
	if not game_over_recorded:
		if main and main.has_method("record_run_stats"):
			main.call("record_run_stats")
		game_over_recorded = true
	_update_run_stats(main)

	if game_over_label:
		game_over_label.text = message
	if game_over_panel:
		game_over_panel.visible = true
	get_tree().paused = true

func _on_restart_button_pressed() -> void:
	get_tree().paused = false
	get_tree().reload_current_scene()

func _process(_delta: float) -> void:
	var main = get_tree().current_scene
	if not main:
		return

	_update_run_stats(main)
		
	var player = main.find_child("Player", true, false)
	var generator = main.find_child("Generator", true, false)
	
	if player and "current_health" in player and "max_health" in player:
		player_hp_label.text = "Player HP: %d / %d" % [int(player.current_health), int(player.max_health)]
	if player and "current_temp" in player:
		temp_label.text = "Temperature: %d%%" % int(player.current_temp)
	if player and "crystal_count" in player:
		crystals_label.text = "Crystals: %d" % player.crystal_count
	if player and player.weapon and is_instance_valid(player.weapon):
		var current_weapon_name: String = player.weapon.weapon_name
		weapon_label.text = "Weapon: %s" % current_weapon_name
		
	if generator and "current_health" in generator and "max_health" in generator:
		generator_hp_label.text = "Generator HP: %d / %d" % [int(generator.current_health), int(generator.max_health)]

	if player:
		var mobile_controls := get_tree().get_first_node_in_group("mobile_controls")
		var touch_mode_active := MobileControls.is_mobile_platform()
		if mobile_controls:
			touch_mode_active = touch_mode_active or bool(mobile_controls.call("is_touch_mode_active"))
		if touch_mode_active:
			action_tips_label.text = "CONTROLS\nLeft stick: Move\nSecond finger: Hold right side to aim and shoot"
		else:
			action_tips_label.text = "CONTROLS\nWASD / Arrows: Move\nMouse: Aim\nLeft Click: Shoot"

func _update_run_stats(main: Node) -> void:
	if not main:
		return

	if "survival_time_seconds" in main:
		var time_text := _format_elapsed_time(float(main.get("survival_time_seconds")))
		survival_time_label.text = "Survival time: %s" % time_text
		game_over_survival_label.text = "Survival time: %s" % time_text
	if "enemies_killed" in main:
		var kills_text := "Enemies killed: %d" % int(main.get("enemies_killed"))
		enemies_killed_label.text = kills_text
		game_over_kills_label.text = kills_text

func _format_elapsed_time(seconds: float) -> String:
	var total_seconds := maxi(0, int(seconds))
	return "%02d:%02d" % [int(total_seconds / 60.0), total_seconds % 60]
