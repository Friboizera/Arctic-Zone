extends CharacterBody2D

@export var health: float = 50.0
@export var speed: float = 40.0
@export var crystal_scene: PackedScene = preload("res://Scenes/Components/Crystal.tscn")
@export var crate_scene: PackedScene = preload("res://Scenes/Components/WeaponCrate.tscn")
@export var death_particles_scene: PackedScene = preload("res://Scenes/Components/DeathParticles.tscn")

@onready var animated_sprite: AnimatedSprite2D = $AnimatedSprite2D

var target: Node2D = null
var wall_attack_timer: float = 0.0

func _ready() -> void:
	add_to_group("enemy")
	animated_sprite.play("default")
	_find_target()

func _find_target() -> Node2D:
	var gates: Array = get_tree().get_nodes_in_group("build_zone").filter(
		func(structure): return structure.is_built and structure.is_gate
	)
	if not gates.is_empty():
		return _get_nearest_structure(gates)

	var structures: Array = []
	for wall in get_tree().get_nodes_in_group("build_zone"):
		if wall.is_built and not wall.is_gate:
			structures.append(wall)
	structures.append_array(get_tree().get_nodes_in_group("defense_tower"))

	if not structures.is_empty():
		return _get_nearest_structure(structures)

	return get_tree().get_first_node_in_group("generator") as Node2D

func _get_nearest_structure(structures: Array) -> Node2D:
	var nearest: Node2D = null
	var nearest_distance := INF
	for structure in structures:
		if not is_instance_valid(structure) or not structure is Node2D:
			continue
		var structure_node := structure as Node2D
		var distance := global_position.distance_to(structure_node.global_position)
		if distance < nearest_distance:
			nearest_distance = distance
			nearest = structure_node
	return nearest

func _physics_process(delta: float) -> void:
	wall_attack_timer = max(0.0, wall_attack_timer - delta)

	target = _find_target()
		
	if target and is_instance_valid(target):
		var direction = global_position.direction_to(target.global_position)
		velocity = direction * speed
		move_and_slide()
		
		# Flip sprite
		if direction.x != 0:
			animated_sprite.flip_h = (direction.x < 0)
		
		# Kamikaze attack on collision
		for i in range(get_slide_collision_count()):
			var collision = get_slide_collision(i)
			var collider = collision.get_collider()
			if not collider:
				continue

			var damage_target := _get_damage_target(collider)

			if damage_target and wall_attack_timer <= 0.0:
				damage_target.take_damage(25.0)
				wall_attack_timer = 0.8
				die()
				break

func _get_damage_target(collider: Object) -> Node:
	if not collider is Node:
		return null

	var node := collider as Node
	while node:
		if node.has_method("take_damage"):
			if node.is_in_group("generator") or node.is_in_group("defense_tower"):
				return node
			if node.is_in_group("build_zone") and node.get("is_built") == true:
				return node
		node = node.get_parent()
	return null
	
func take_damage(amount: float) -> void:
	health -= amount
	if health <= 0.0:
		die()

func die() -> void:
	if death_particles_scene:
		var particles = death_particles_scene.instantiate() as Node2D
		particles.global_position = global_position
		get_tree().current_scene.call_deferred("add_child", particles)
		
	var scene_root := get_tree().current_scene
	if scene_root and scene_root.has_method("spawn_enemy_drop"):
		scene_root.call("spawn_enemy_drop", global_position, crystal_scene, crate_scene)
	else:
		push_error("Current scene does not provide enemy drop handling.")
		
	queue_free()
