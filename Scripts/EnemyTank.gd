extends CharacterBody2D

@export var health: float = 300.0
@export var speed: float = 12.0
@export var cannon_range: float = 280.0
@export var cannon_damage: float = 80.0
@export var cannon_fire_interval: float = 4.5
@export var cannon_projectile_speed: float = 300.0
@export var cannon_projectile_lifetime: float = 2.0
@export var projectile_scene: PackedScene = preload("res://Scenes/Components/EnemyCyborgProjectile.tscn")
@export var droid_scene: PackedScene = preload("res://Scenes/EnemyDroid.tscn")
@export var droids_per_deployment: int = 5
@export var first_deployment_delay: float = 2.0
@export var deployment_interval: float = 8.0
@export var crystal_scene: PackedScene = preload("res://Scenes/Components/Crystal.tscn")
@export var crate_scene: PackedScene = preload("res://Scenes/Components/WeaponCrate.tscn")
@export var death_particles_scene: PackedScene = preload("res://Scenes/Components/DeathParticles.tscn")

const DROID_DEPLOYMENT_RADIUS: float = 64.0

@onready var animated_sprite: AnimatedSprite2D = $AnimatedSprite2D

var target: Node2D
var cannon_timer: float = 0.0
var cannon_animation_timer: float = 0.0
var deployment_timer: float = 0.0
var deployment_spawn_timer: float = 0.0
var deployed_droids: int = 0
var is_deploying: bool = false
var is_dead: bool = false

func _ready() -> void:
	add_to_group("enemy")
	add_to_group("enemy_tank")
	deployment_timer = first_deployment_delay
	animated_sprite.play(&"move")
	target = _find_target()

func _physics_process(delta: float) -> void:
	if is_dead:
		return

	cannon_timer = maxf(0.0, cannon_timer - delta)
	cannon_animation_timer = maxf(0.0, cannon_animation_timer - delta)
	target = _find_target()

	if is_instance_valid(target):
		var direction := global_position.direction_to(target.global_position)
		var distance := global_position.distance_to(target.global_position)
		rotation = direction.angle()
		velocity = direction * speed if distance > cannon_range else Vector2.ZERO
		move_and_slide()

		if distance <= cannon_range and cannon_timer <= 0.0:
			_fire_cannon(direction)
	else:
		velocity = Vector2.ZERO
		move_and_slide()

	_update_deployment(delta)
	_update_animation()

func _find_target() -> Node2D:
	var build_zones := get_tree().get_nodes_in_group("build_zone")
	var gates: Array = []
	for structure in build_zones:
		if (
			is_instance_valid(structure)
			and structure.get("is_built") == true
			and structure.get("is_gate") == true
		):
			gates.append(structure)
	if not gates.is_empty():
		return _get_nearest_structure(gates)

	var structures: Array = []
	for structure in build_zones:
		if (
			is_instance_valid(structure)
			and structure.get("is_built") == true
			and structure.get("is_gate") != true
		):
			structures.append(structure)
	structures.append_array(get_tree().get_nodes_in_group("defense_tower"))
	if not structures.is_empty():
		return _get_nearest_structure(structures)

	return get_tree().get_first_node_in_group("generator") as Node2D

func _get_nearest_structure(structures: Array) -> Node2D:
	var nearest: Node2D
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

func _fire_cannon(direction: Vector2) -> void:
	if not projectile_scene:
		push_error("Enemy tank has no cannon projectile scene configured.")
		return

	var projectile := projectile_scene.instantiate() as Area2D
	if not projectile or not projectile.has_method("configure"):
		push_error("Enemy tank projectile must have an Area2D root with configure().")
		if projectile:
			projectile.free()
		return

	projectile.call(
		"configure",
		self,
		direction,
		cannon_projectile_speed,
		cannon_damage,
		cannon_projectile_lifetime
	)
	var scene_root := get_tree().current_scene
	if not scene_root:
		push_error("Enemy tank cannot fire without an active scene.")
		projectile.free()
		return
	scene_root.add_child(projectile)
	projectile.global_position = global_position + direction * 34.0
	cannon_timer = cannon_fire_interval
	cannon_animation_timer = 0.35

func _update_deployment(delta: float) -> void:
	if is_deploying:
		deployment_spawn_timer -= delta
		if deployment_spawn_timer > 0.0:
			return

		_spawn_droid(deployed_droids)
		deployed_droids += 1
		if deployed_droids >= maxi(1, droids_per_deployment):
			deployed_droids = 0
			is_deploying = false
			deployment_timer = deployment_interval
		else:
			deployment_spawn_timer = 0.25
		return

	deployment_timer -= delta
	if deployment_timer <= 0.0:
		is_deploying = true
		deployed_droids = 0
		deployment_spawn_timer = 0.25
		animated_sprite.play(&"deploy")

func _spawn_droid(index: int) -> void:
	if not droid_scene:
		push_error("Enemy tank has no droid scene configured.")
		return

	var droid := droid_scene.instantiate() as Node2D
	if not droid:
		push_error("Enemy droid scene must have a Node2D root.")
		return

	var scene_root := get_tree().current_scene
	if not scene_root:
		push_error("Enemy tank cannot deploy droids without an active scene.")
		droid.free()
		return

	scene_root.add_child(droid)
	var spawn_center := global_position
	if is_instance_valid(target):
		spawn_center = target.global_position
	var angle := TAU * float(index) / float(maxi(1, droids_per_deployment))
	droid.global_position = spawn_center + Vector2.RIGHT.rotated(angle) * DROID_DEPLOYMENT_RADIUS

func _update_animation() -> void:
	if is_deploying:
		_play_animation(&"deploy")
	elif cannon_animation_timer > 0.0:
		_play_animation(&"fire")
	else:
		_play_animation(&"move")

func _play_animation(animation_name: StringName) -> void:
	if animated_sprite.animation != animation_name:
		animated_sprite.play(animation_name)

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
