extends StaticBody2D

@export var max_health: float = 500.0
@export var heat_radius_per_complete_wall: float = 0.1
@export var all_walls_heat_radius_bonus: float = 0.2
@onready var current_health: float = max_health

@onready var heat_zone: Area2D = $HeatZone
@onready var heat_zone_shape: CircleShape2D = $HeatZone/CollisionShape2D.shape as CircleShape2D
@onready var animated_sprite: AnimatedSprite2D = $AnimatedSprite2D

const PERIMETER_GROUP_IDS: Array[String] = ["left", "top", "right", "bottom"]

var base_heat_radius: float

func _ready() -> void:
	add_to_group("generator")
	if not heat_zone_shape:
		push_error("Generator heat zone must use a CircleShape2D.")
		return
	base_heat_radius = heat_zone_shape.radius
	heat_zone.body_entered.connect(_on_heat_zone_body_entered)
	heat_zone.body_exited.connect(_on_heat_zone_body_exited)
	_update_frame()

func _process(_delta: float) -> void:
	if not heat_zone_shape:
		return

	var completed_walls := _get_completed_perimeter_walls()
	var radius_multiplier := 1.0 + completed_walls * heat_radius_per_complete_wall
	if completed_walls == PERIMETER_GROUP_IDS.size():
		radius_multiplier += all_walls_heat_radius_bonus

	var target_radius := base_heat_radius * radius_multiplier
	if not is_equal_approx(heat_zone_shape.radius, target_radius):
		heat_zone_shape.radius = target_radius

func _get_completed_perimeter_walls() -> int:
	var built_counts: Dictionary = {}
	var segment_counts: Dictionary = {}

	for node in get_tree().get_nodes_in_group("build_zone"):
		if not node is BuildZone:
			continue
		var build_zone := node as BuildZone
		if build_zone.perimeter_group_id.is_empty():
			continue

		segment_counts[build_zone.perimeter_group_id] = build_zone.perimeter_segment_count
		if build_zone.is_built:
			built_counts[build_zone.perimeter_group_id] = int(
				built_counts.get(build_zone.perimeter_group_id, 0)
			) + 1

	var completed_walls := 0
	for group_id in PERIMETER_GROUP_IDS:
		var expected_segments := int(segment_counts.get(group_id, 0))
		var built_segments := int(built_counts.get(group_id, 0))
		if expected_segments > 0 and built_segments >= expected_segments:
			completed_walls += 1
	return completed_walls

func _update_frame() -> void:
	if not animated_sprite:
		return

	var target_animation: StringName = (
		&"hot"
		if current_health > max_health * 0.5
		else &"freezing"
	)
	if animated_sprite.animation != target_animation or not animated_sprite.is_playing():
		animated_sprite.play(target_animation)

func take_damage(amount: float) -> void:
	current_health -= amount
	
	if animated_sprite:
		var tween = create_tween()
		animated_sprite.modulate = Color.RED
		tween.tween_property(animated_sprite, "modulate", Color.WHITE, 0.15)
		
	_update_frame()
		
	if current_health <= 0.0:
		current_health = 0.0
		var main = get_tree().current_scene
		var hud = main.find_child("HUD", true, false) if main else null
		if hud and hud.has_method("show_game_over"):
			hud.show_game_over("GAME OVER - GENERATOR DESTROYED!")
		else:
			print("GAME OVER - GENERATOR DESTROYED")
			get_tree().paused = true

func repair(amount: float) -> void:
	current_health = min(max_health, current_health + amount)
	_update_frame()
	
	if animated_sprite:
		var tween = create_tween()
		animated_sprite.modulate = Color.GREEN
		tween.tween_property(animated_sprite, "modulate", Color.WHITE, 0.15)

func _on_heat_zone_body_entered(body: Node2D) -> void:
	if body.has_method("enter_heat_zone"):
		body.enter_heat_zone()

func _on_heat_zone_body_exited(body: Node2D) -> void:
	if body.has_method("exit_heat_zone"):
		body.exit_heat_zone()
