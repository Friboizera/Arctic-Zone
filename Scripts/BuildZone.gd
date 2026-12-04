extends Area2D
class_name BuildZone

@export var build_cost: int = 20:
	set(value):
		build_cost = value
		if is_node_ready():
			_update_cost_label()
@export var build_duration: float = 1.5
@export var wall_max_hp: float = 200.0
@export var gate_max_hp: float = 500.0
@export var is_gate: bool = false
@export var gate_open_distance: float = 60.0
@export var gate_close_distance: float = 90.0
@export var spawn_perimeter_group: bool = false
@export var perimeter_group_id: String = ""
@export var perimeter_direction: Vector2 = Vector2.DOWN
@export var perimeter_spacing: float = 48.0
@export var perimeter_segment_count: int = 9
@export var build_scene: PackedScene

const BUILD_ZONE_SCENE: PackedScene = preload("res://Scenes/Components/BuildZone.tscn")

@onready var build_zone_sprite: Sprite2D = $BuildZoneSprite
@onready var cost_panel: PanelContainer = $CostPanel
@onready var cost_label: Label = $CostPanel/CostLabel
@onready var wall_sprite: Sprite2D = $WallSprite
@onready var door_sprite: Sprite2D = $DoorSprite
@onready var progress_bar: ProgressBar = $ProgressBar
@onready var static_body: StaticBody2D = $StaticBody2D

var current_hp: float = 200.0
var build_progress: float = 0.0
var is_built: bool = false
var is_gate_open: bool = false
var perimeter_group_spawned: bool = false
var gate_tween: Tween

func _ready() -> void:
	add_to_group("build_zone")
	current_hp = gate_max_hp if is_gate else wall_max_hp
	_update_collision()
	if progress_bar:
		progress_bar.max_value = build_duration
		progress_bar.visible = false
	_update_visuals()

func _process(delta: float) -> void:
	if not is_built:
		var players = get_overlapping_bodies().filter(func(b): return b.is_in_group("player"))
		if players.size() > 0:
			var player = players[0]
			var crystal_count = player.crystal_count if "crystal_count" in player else 0
			if crystal_count >= build_cost:
				if progress_bar: progress_bar.visible = true
				build_progress += delta
				if progress_bar: progress_bar.value = build_progress
				if build_progress >= build_duration:
					_complete_build(player)
			else:
				if progress_bar: progress_bar.visible = false
				build_progress = 0.0
		else:
			if progress_bar: progress_bar.visible = false
			build_progress = 0.0
	elif is_gate:
		_handle_gate_hysteresis()

func _handle_gate_hysteresis() -> void:
	var player = get_tree().get_first_node_in_group("player")
	if not player: return
	
	var dist = global_position.distance_to(player.global_position)
	if not is_gate_open and dist < gate_open_distance:
		_set_gate_open(true)
	elif is_gate_open and dist > gate_close_distance:
		_set_gate_open(false)

func _set_gate_open(open: bool) -> void:
	is_gate_open = open
	_update_collision()
	if door_sprite:
		if gate_tween and gate_tween.is_valid():
			gate_tween.kill()

		gate_tween = create_tween()
		if open:
			gate_tween.tween_callback(func(): door_sprite.frame = 1).set_delay(0.08)
			gate_tween.tween_callback(func(): door_sprite.frame = 3).set_delay(0.08)
			gate_tween.tween_callback(func(): door_sprite.frame = 2).set_delay(0.08)
		else:
			gate_tween.tween_callback(func(): door_sprite.frame = 3).set_delay(0.08)
			gate_tween.tween_callback(func(): door_sprite.frame = 1).set_delay(0.08)
			gate_tween.tween_callback(func(): door_sprite.frame = 0).set_delay(0.08)

func _complete_build(player: Node2D) -> void:
	if build_scene:
		var instance := build_scene.instantiate()
		if not instance is Node2D:
			push_error("BuildZone build_scene must instantiate a Node2D.")
			instance.free()
			return

		var structure := instance as Node2D
		get_tree().current_scene.add_child(structure)
		structure.global_position = global_position
		if player.has_method("add_crystals"):
			player.add_crystals(-build_cost)
		_request_player_backstep(player, Vector2.ZERO, structure as PhysicsBody2D)
		queue_free()
		return

	if player.has_method("add_crystals"):
		player.add_crystals(-build_cost)

	if spawn_perimeter_group:
		_spawn_perimeter_group(player)
		return

	is_built = true
	is_gate_open = is_gate and _is_player_near_gate()
	current_hp = gate_max_hp if is_gate else wall_max_hp
	if progress_bar: progress_bar.visible = false
	_update_collision()
	_update_visuals()

	_request_player_backstep(player, Vector2.ZERO, static_body)

func activate_structure() -> void:
	is_built = true
	is_gate_open = is_gate and _is_player_near_gate()
	current_hp = gate_max_hp if is_gate else wall_max_hp
	build_progress = build_duration
	if progress_bar:
		progress_bar.visible = false
	_update_collision()
	_update_visuals()

func _is_player_near_gate() -> bool:
	var player := get_tree().get_first_node_in_group("player") as Node2D
	return player != null and global_position.distance_to(player.global_position) <= gate_open_distance

func _request_player_backstep(
	player: Node2D,
	preferred_direction: Vector2 = Vector2.ZERO,
	clearance_body: PhysicsBody2D = null
) -> void:
	if player.has_method("backstep_from_construction"):
		player.call("backstep_from_construction", global_position, preferred_direction, clearance_body)

func _spawn_perimeter_group(player: Node2D) -> void:
	if perimeter_group_spawned:
		return
	perimeter_group_spawned = true

	if progress_bar:
		progress_bar.visible = false

	var direction := perimeter_direction.normalized()
	if direction == Vector2.ZERO:
		direction = Vector2.DOWN

	var escape_direction := Vector2(-direction.y, direction.x)
	var generator := get_tree().get_first_node_in_group("generator") as Node2D
	if generator and escape_direction.dot(global_position - generator.global_position) < 0.0:
		escape_direction = -escape_direction
	_request_player_backstep(player, escape_direction)

	var center_index := perimeter_segment_count / 2
	for i in range(perimeter_segment_count):
		var segment := BUILD_ZONE_SCENE.instantiate() as BuildZone
		segment.name = "PerimeterWallLeft" if i < center_index else ("PerimeterGate" if i == center_index else "PerimeterWallRight")
		segment.is_gate = i == center_index
		segment.spawn_perimeter_group = false
		segment.perimeter_group_id = perimeter_group_id
		segment.perimeter_segment_count = perimeter_segment_count
		segment.build_cost = 5
		segment.global_position = global_position + direction * (i - center_index) * perimeter_spacing
		segment.rotation = PI / 2.0 if abs(direction.y) > abs(direction.x) else 0.0

		get_tree().current_scene.add_child(segment)
		segment.activate_structure()

	queue_free()

func take_damage(amount: float) -> void:
	if not is_built: return
	current_hp -= amount
	if current_hp <= 0:
		is_built = false
		is_gate_open = false
		current_hp = gate_max_hp if is_gate else wall_max_hp
		_update_collision()
		_update_visuals()

func _update_collision() -> void:
	var col_shape = static_body.get_node_or_null("CollisionShape2D")
	if col_shape:
		col_shape.set_deferred("disabled", not is_built or (is_gate and is_gate_open))

func _update_visuals() -> void:
	if build_zone_sprite: build_zone_sprite.visible = not is_built
	if cost_panel:
		cost_panel.visible = not is_built
	_update_cost_label()
	if wall_sprite: wall_sprite.visible = is_built and not is_gate
	if door_sprite: door_sprite.visible = is_built and is_gate
	
	if is_built and is_gate and door_sprite:
		door_sprite.frame = 2 if is_gate_open else 0

func _update_cost_label() -> void:
	if cost_label:
		cost_label.text = "%d cristais" % build_cost
