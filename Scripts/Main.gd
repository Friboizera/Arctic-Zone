extends Node2D

@export var smg_unlock_time_seconds: float = 30.0
@export var machinegun_unlock_time_seconds: float = 120.0
@export var smg_drop_end_time_seconds: float = 300.0
@export_range(0.0, 1.0) var special_loot_drop_chance: float = 0.25
@export_range(0.0, 1.0) var weapon_share_of_special_drops: float = 0.5
@export_range(0.0, 1.0) var healing_share_of_non_weapon_drops: float = 0.5

var survival_time_seconds: float = 0.0
var enemies_killed: int = 0
var tracked_enemy_ids: Dictionary = {}

const SHOTGUN_SCENE_PATH: String = "res://Scenes/Components/ShotgunWeapon.tscn"
const SMG_SCENE_PATH: String = "res://Scenes/Components/SMGWeapon.tscn"
const MACHINEGUN_SCENE_PATH: String = "res://Scenes/Components/MachinegunWeapon.tscn"
const TORCH_PICKUP_SCENE: PackedScene = preload("res://Scenes/Components/TorchPickup.tscn")
const HEALING_PICKUP_SCENE: PackedScene = preload("res://Scenes/Components/HealingPickup.tscn")
const LOOT_LIFETIME_SECONDS: float = 10.0

func _ready() -> void:
	get_tree().node_added.connect(_on_node_added)
	for enemy in get_tree().get_nodes_in_group("enemy"):
		_track_enemy(enemy)

	if smg_unlock_time_seconds < 0.0:
		push_error("SMG unlock time cannot be negative.")
	if machinegun_unlock_time_seconds <= smg_unlock_time_seconds:
		push_error("Machinegun must unlock after the SMG.")
	if smg_drop_end_time_seconds <= machinegun_unlock_time_seconds:
		push_error("SMG drops must end after the machinegun unlocks.")

func _on_node_added(node: Node) -> void:
	if node is CharacterBody2D:
		call_deferred("_track_enemy_if_applicable", node)

func _track_enemy_if_applicable(node: Node) -> void:
	if is_instance_valid(node) and node.is_in_group("enemy"):
		_track_enemy(node)

func _track_enemy(enemy: Node) -> void:
	var instance_id := enemy.get_instance_id()
	if tracked_enemy_ids.has(instance_id):
		return
	tracked_enemy_ids[instance_id] = true
	enemy.tree_exiting.connect(_on_enemy_tree_exiting.bind(instance_id), CONNECT_ONE_SHOT)

func _on_enemy_tree_exiting(instance_id: int) -> void:
	if not tracked_enemy_ids.has(instance_id):
		return
	tracked_enemy_ids.erase(instance_id)
	enemies_killed += 1

func _process(delta: float) -> void:
	survival_time_seconds += delta

func record_run_stats() -> void:
	var config := ConfigFile.new()
	config.set_value("last_run", "survival_time_seconds", survival_time_seconds)
	config.set_value("last_run", "enemies_killed", enemies_killed)
	var error := config.save("user://run_stats.cfg")
	if error != OK:
		push_error("Could not save last run statistics. Error code: %d" % error)

func spawn_enemy_drop(
	drop_position: Vector2,
	crystal_scene: PackedScene,
	weapon_crate_scene: PackedScene
) -> void:
	var drop_scene: PackedScene = crystal_scene
	var is_weapon_crate := false
	if randf() < special_loot_drop_chance:
		if randf() < weapon_share_of_special_drops:
			drop_scene = weapon_crate_scene
			is_weapon_crate = true
		elif randf() < healing_share_of_non_weapon_drops:
			drop_scene = HEALING_PICKUP_SCENE
		else:
			drop_scene = TORCH_PICKUP_SCENE

	if not drop_scene:
		push_error("No scene is configured for the enemy drop.")
		return

	var drop := drop_scene.instantiate() as Node2D
	if not drop:
		push_error("Enemy drop scene must have a Node2D root.")
		return

	if is_weapon_crate:
		if not drop.has_method("setup_weapon"):
			push_error("Weapon crate scene is missing setup_weapon().")
			drop.free()
			return
		drop.call("setup_weapon", get_weapon_drop_scene_path())

	drop.global_position = drop_position
	call_deferred("_add_enemy_drop", drop)

func _add_enemy_drop(drop: Node2D) -> void:
	add_child(drop)
	var lifetime_timer := Timer.new()
	lifetime_timer.one_shot = true
	lifetime_timer.wait_time = LOOT_LIFETIME_SECONDS
	lifetime_timer.timeout.connect(drop.queue_free)
	drop.add_child(lifetime_timer)
	lifetime_timer.start()

func get_weapon_drop_scene_path() -> String:
	if survival_time_seconds < smg_unlock_time_seconds:
		return SHOTGUN_SCENE_PATH
	if survival_time_seconds < machinegun_unlock_time_seconds:
		return SHOTGUN_SCENE_PATH if randf() < 0.5 else SMG_SCENE_PATH
	if survival_time_seconds < smg_drop_end_time_seconds:
		return SMG_SCENE_PATH if randf() < 0.5 else MACHINEGUN_SCENE_PATH
	return MACHINEGUN_SCENE_PATH
