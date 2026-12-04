extends CharacterBody2D

@export var health: float = 30.0
@export var speed: float = 75.0
@export var crystal_scene: PackedScene = preload("res://Scenes/Components/Crystal.tscn")
@export var crate_scene: PackedScene = preload("res://Scenes/Components/WeaponCrate.tscn")
@export var death_particles_scene: PackedScene = preload("res://Scenes/Components/DeathParticles.tscn")

@onready var animated_sprite: AnimatedSprite2D = $AnimatedSprite2D

var player_target: Node2D = null
var wall_attack_timer: float = 0.0

func _ready() -> void:
	add_to_group("enemy")
	animated_sprite.play("walk")
	if not player_target:
		player_target = get_tree().get_first_node_in_group("player")

func _physics_process(delta: float) -> void:
	wall_attack_timer = max(0.0, wall_attack_timer - delta)

	if player_target and is_instance_valid(player_target):
		var direction = global_position.direction_to(player_target.global_position)
		velocity = direction * speed
		move_and_slide()
		
		# Flip sprite
		if direction.x != 0:
			animated_sprite.flip_h = (direction.x < 0)
		
		# Kamikaze attack on collision with Player
		for i in range(get_slide_collision_count()):
			var collision = get_slide_collision(i)
			var collider = collision.get_collider()
			if collider:
				if collider.is_in_group("player") or collider == player_target:
					if collider.has_method("take_damage"):
						collider.take_damage(15.0)
						die()
						break

				var structure = _get_build_zone(collider)
				if structure and wall_attack_timer <= 0.0:
					structure.take_damage(15.0)
					wall_attack_timer = 0.8
					break
	else:
		player_target = get_tree().get_first_node_in_group("player")

func _get_build_zone(collider: Object) -> Node:
	if collider is Node:
		var node := collider as Node
		while node:
			if node.is_in_group("build_zone") and node.has_method("take_damage"):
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
