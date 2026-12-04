extends CharacterBody2D

@export var health: float = 50.0
@export var speed: float = 42.0
@export var firing_range: float = 260.0
@export var minimum_firing_distance: float = 160.0
@export var burst_size: int = 5
@export var burst_fire_interval: float = 0.11
@export var burst_reposition_duration: float = 0.8
@export var bullet_damage: float = 4.0
@export var bullet_speed: float = 360.0
@export var bullet_lifetime: float = 1.2
@export var projectile_scene: PackedScene = preload("res://Scenes/Components/EnemyCyborgProjectile.tscn")
@export var crystal_scene: PackedScene = preload("res://Scenes/Components/Crystal.tscn")
@export var crate_scene: PackedScene = preload("res://Scenes/Components/WeaponCrate.tscn")
@export var death_particles_scene: PackedScene = preload("res://Scenes/Components/DeathParticles.tscn")

enum BehaviorState { APPROACH, BURST, REPOSITION }

@onready var animated_sprite: AnimatedSprite2D = $AnimatedSprite2D

var target: Node2D
var behavior_state: BehaviorState = BehaviorState.APPROACH
var shots_remaining: int = 0
var shot_timer: float = 0.0
var reposition_timer: float = 0.0
var reposition_side: float = 1.0
var is_dead: bool = false

func _ready() -> void:
	add_to_group("enemy")
	_play_animation(&"idle")

func _physics_process(delta: float) -> void:
	target = _find_target()
	if not is_instance_valid(target):
		velocity = Vector2.ZERO
		move_and_slide()
		_play_animation(&"idle")
		return

	var to_target := target.global_position - global_position
	var distance := to_target.length()
	var direction := to_target.normalized()

	match behavior_state:
		BehaviorState.APPROACH:
			if distance < minimum_firing_distance:
				_begin_reposition()
			elif distance <= firing_range:
				_begin_burst()
			else:
				velocity = direction * speed
				move_and_slide()
		BehaviorState.BURST:
			velocity = Vector2.ZERO
			move_and_slide()
			_update_burst(delta, direction)
		BehaviorState.REPOSITION:
			_update_reposition(delta, direction, distance)

	_update_facing(direction)
	if behavior_state == BehaviorState.BURST:
		_play_animation(&"shoot")
	elif velocity.length_squared() > 0.0:
		_play_animation(&"walk")
	else:
		_play_animation(&"idle")

func _find_target() -> Node2D:
	var build_zones := get_tree().get_nodes_in_group("build_zone")
	var gates: Array = []
	for structure in build_zones:
		if is_instance_valid(structure) and structure.get("is_built") == true and structure.get("is_gate") == true:
			gates.append(structure)
	if not gates.is_empty():
		return _get_nearest_structure(gates)

	var structures: Array = []
	for structure in build_zones:
		if is_instance_valid(structure) and structure.get("is_built") == true and structure.get("is_gate") != true:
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

func _begin_burst() -> void:
	behavior_state = BehaviorState.BURST
	shots_remaining = maxi(1, burst_size)
	shot_timer = 0.0
	velocity = Vector2.ZERO

func _update_burst(delta: float, direction: Vector2) -> void:
	shot_timer = maxf(0.0, shot_timer - delta)
	if shot_timer > 0.0:
		return

	_fire_projectile(direction)
	shots_remaining -= 1
	if shots_remaining <= 0:
		behavior_state = BehaviorState.REPOSITION
		reposition_timer = burst_reposition_duration
		reposition_side *= -1.0
	else:
		shot_timer = burst_fire_interval

func _begin_reposition() -> void:
	behavior_state = BehaviorState.REPOSITION
	reposition_timer = burst_reposition_duration

func _update_reposition(delta: float, direction: Vector2, distance: float) -> void:
	reposition_timer = maxf(0.0, reposition_timer - delta)
	var move_direction := direction
	if distance < minimum_firing_distance:
		move_direction = -direction
	elif distance <= minimum_firing_distance + 30.0:
		move_direction = direction.orthogonal() * reposition_side
	velocity = move_direction * speed
	move_and_slide()
	if reposition_timer <= 0.0:
		behavior_state = BehaviorState.APPROACH

func _fire_projectile(direction: Vector2) -> void:
	if not projectile_scene:
		push_error("Ranged cyborg has no projectile scene assigned.")
		return

	var projectile := projectile_scene.instantiate() as Area2D
	if not projectile or not projectile.has_method("configure"):
		push_error("Ranged cyborg projectile scene must have an Area2D root with configure().")
		if projectile:
			projectile.free()
		return

	projectile.call(
		"configure",
		self,
		direction,
		bullet_speed,
		bullet_damage,
		bullet_lifetime
	)
	var scene_root := get_tree().current_scene
	if not scene_root:
		push_error("Ranged cyborg cannot fire without an active scene.")
		projectile.free()
		return
	scene_root.add_child(projectile)
	projectile.global_position = global_position + direction * 14.0

func _update_facing(direction: Vector2) -> void:
	if is_zero_approx(direction.x):
		return
	animated_sprite.flip_h = direction.x > 0.0 if behavior_state == BehaviorState.BURST else direction.x < 0.0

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
