extends StaticBody2D
class_name DefenseTower

@export var detection_range: float = 250.0
@export var max_health: float = 500.0
@export var rebuild_cost: int = 20
@export var rebuild_duration: float = 1.0

@onready var turret_sprite: AnimatedSprite2D = $AnimatedSprite2D
@onready var weapon: Node2D = $Weapon

const BUILD_ZONE_SCENE: PackedScene = preload("res://Scenes/Components/BuildZone.tscn")
const TOWER_SCENE_PATH: String = "res://Scenes/Components/DefenseTower.tscn"

var current_health: float = 500.0

func _ready() -> void:
	add_to_group("defense_tower")
	current_health = max_health
	turret_sprite.play("idle")

func _physics_process(_delta: float) -> void:
	var target := _find_nearest_enemy()
	if not target:
		if turret_sprite.animation != &"idle":
			turret_sprite.play("idle")
		return

	if turret_sprite.animation != &"fire":
		turret_sprite.play("fire")

	var target_angle := global_position.direction_to(target.global_position).angle()
	weapon.global_rotation = target_angle
	weapon.shoot()

func take_damage(amount: float) -> void:
	if amount <= 0.0 or current_health <= 0.0:
		return

	current_health = maxf(0.0, current_health - amount)
	if current_health <= 0.0:
		_spawn_rebuild_zone()

func _spawn_rebuild_zone() -> void:
	var tower_scene := load(TOWER_SCENE_PATH) as PackedScene
	if not tower_scene:
		push_error("Could not load the defense tower scene for rebuilding.")
		return

	var build_zone := BUILD_ZONE_SCENE.instantiate() as BuildZone
	if not build_zone:
		push_error("Could not create a build zone for the destroyed defense tower.")
		return

	build_zone.build_cost = rebuild_cost
	build_zone.build_duration = rebuild_duration
	build_zone.build_scene = tower_scene
	var scene_root := get_tree().current_scene
	scene_root.add_child(build_zone)
	build_zone.global_position = global_position
	queue_free()

func _find_nearest_enemy() -> Node2D:
	var nearest_enemy: Node2D = null
	var nearest_distance := detection_range

	for enemy in get_tree().get_nodes_in_group("enemy"):
		if not is_instance_valid(enemy) or not enemy is Node2D:
			continue

		var enemy_node := enemy as Node2D
		var distance := global_position.distance_to(enemy_node.global_position)
		if distance <= nearest_distance:
			nearest_distance = distance
			nearest_enemy = enemy_node

	return nearest_enemy
