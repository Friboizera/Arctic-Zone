extends CharacterBody2D

@export var health: float = 150.0
@export var speed: float = 8.0
@export var egg_interval: float = 5.0
@export var babies_per_egg: int = 3
@export var baby_scene: PackedScene = preload("res://Scenes/SpiderBaby.tscn")
@export var crystal_scene: PackedScene = preload("res://Scenes/Components/Crystal.tscn")
@export var crate_scene: PackedScene = preload("res://Scenes/Components/WeaponCrate.tscn")
@export var death_particles_scene: PackedScene = preload("res://Scenes/Components/DeathParticles.tscn")

@onready var animated_sprite: AnimatedSprite2D = $AnimatedSprite2D

var player_target: Node2D
var egg_timer: float = 0.0
var is_dead: bool = false

func _ready() -> void:
	add_to_group("enemy")
	animated_sprite.play("walk")
	egg_timer = egg_interval
	player_target = get_tree().get_first_node_in_group("player") as Node2D

func _physics_process(delta: float) -> void:
	if is_dead:
		return

	_ignore_build_zone_walls()
	egg_timer -= delta
	if egg_timer <= 0.0:
		_lay_eggs()
		egg_timer = egg_interval

	if not is_instance_valid(player_target):
		player_target = get_tree().get_first_node_in_group("player") as Node2D
	if not is_instance_valid(player_target):
		velocity = Vector2.ZERO
		move_and_slide()
		return

	var direction := global_position.direction_to(player_target.global_position)
	velocity = direction * speed
	move_and_slide()
	if not is_zero_approx(direction.x):
		animated_sprite.flip_h = direction.x < 0.0

	for i in range(get_slide_collision_count()):
		var collider := get_slide_collision(i).get_collider()
		if collider is Node and (collider as Node).is_in_group("player"):
			if collider.has_method("take_damage"):
				collider.call("take_damage", 15.0)
			die()
			return

func _ignore_build_zone_walls() -> void:
	for structure in get_tree().get_nodes_in_group("build_zone"):
		if not structure is Node:
			continue
		var wall_body := (structure as Node).get_node_or_null("StaticBody2D") as StaticBody2D
		if wall_body:
			add_collision_exception_with(wall_body)

func _lay_eggs() -> void:
	if not baby_scene:
		push_error("Spider mother has no baby scene configured.")
		return

	var scene_root := get_tree().current_scene
	if not scene_root:
		push_error("Spider mother cannot lay eggs without an active scene.")
		return

	for i in range(babies_per_egg):
		var baby := baby_scene.instantiate() as Node2D
		if not baby:
			push_error("Spider baby scene must have a Node2D root.")
			continue
		scene_root.add_child(baby)
		baby.global_position = global_position + Vector2.from_angle(randf() * TAU) * 24.0

func take_damage(amount: float) -> void:
	if is_dead:
		return
	health -= amount
	if health <= 0.0:
		die()

func die() -> void:
	if is_dead:
		return
	is_dead = true

	if death_particles_scene:
		var particles := death_particles_scene.instantiate() as Node2D
		if particles:
			particles.global_position = global_position
			get_tree().current_scene.call_deferred("add_child", particles)

	var scene_root := get_tree().current_scene
	if scene_root and scene_root.has_method("spawn_enemy_drop"):
		scene_root.call("spawn_enemy_drop", global_position, crystal_scene, crate_scene)
	else:
		push_error("Current scene does not provide enemy drop handling.")

	queue_free()
