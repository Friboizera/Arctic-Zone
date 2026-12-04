extends CharacterBody2D

@export var health: float = 10.0
@export var speed: float = 45.0
@export var firing_range: float = 240.0
@export var fire_interval: float = 0.4
@export var bullet_damage: float = 15.0
@export var bullet_speed: float = 600.0
@export var bullet_lifetime: float = 0.9
@export var projectile_scene: PackedScene = preload("res://Scenes/Components/EnemyDroidProjectile.tscn")

@onready var animated_sprite: AnimatedSprite2D = $AnimatedSprite2D

var player_target: Node2D
var fire_timer: float = 0.0
var shoot_animation_timer: float = 0.0
var is_dead: bool = false

func _ready() -> void:
	add_to_group("enemy")
	animated_sprite.play(&"walk")
	player_target = get_tree().get_first_node_in_group("player") as Node2D

func _physics_process(delta: float) -> void:
	if is_dead:
		return

	fire_timer = maxf(0.0, fire_timer - delta)
	shoot_animation_timer = maxf(0.0, shoot_animation_timer - delta)
	if not is_instance_valid(player_target):
		player_target = get_tree().get_first_node_in_group("player") as Node2D
	if not is_instance_valid(player_target):
		velocity = Vector2.ZERO
		move_and_slide()
		_play_animation(&"idle")
		return

	var to_player := player_target.global_position - global_position
	var distance := to_player.length()
	var direction := to_player.normalized()
	if distance > firing_range:
		velocity = direction * speed
		_play_animation(&"shoot" if shoot_animation_timer > 0.0 else &"walk")
	else:
		velocity = Vector2.ZERO
		if fire_timer <= 0.0:
			_fire(direction)
		_play_animation(&"shoot" if shoot_animation_timer > 0.0 else &"idle")
	move_and_slide()

	if not is_zero_approx(direction.x):
		animated_sprite.flip_h = direction.x < 0.0

func _fire(direction: Vector2) -> void:
	if not projectile_scene:
		push_error("Enemy droid has no projectile scene configured.")
		return

	var projectile := projectile_scene.instantiate() as Area2D
	if not projectile or not projectile.has_method("configure"):
		push_error("Enemy droid projectile must have an Area2D root with configure().")
		if projectile:
			projectile.free()
		return

	projectile.call("configure", self, direction, bullet_speed, bullet_damage, bullet_lifetime)
	var scene_root := get_tree().current_scene
	if not scene_root:
		push_error("Enemy droid cannot fire without an active scene.")
		projectile.free()
		return
	scene_root.add_child(projectile)
	projectile.global_position = global_position + direction * 14.0
	fire_timer = fire_interval
	shoot_animation_timer = 0.15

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
	queue_free()
