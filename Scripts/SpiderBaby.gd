extends CharacterBody2D

@export var health: float = 5.0
@export var speed: float = 100.0
@export var damage: float = 3.0

@onready var animated_sprite: AnimatedSprite2D = $AnimatedSprite2D

var player_target: Node2D
var is_dead: bool = false

func _ready() -> void:
	add_to_group("enemy")
	animated_sprite.play("walk")
	player_target = get_tree().get_first_node_in_group("player") as Node2D

func _physics_process(_delta: float) -> void:
	if is_dead:
		return

	_ignore_build_zone_walls()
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
				collider.call("take_damage", damage)
			die()
			return

func _ignore_build_zone_walls() -> void:
	for structure in get_tree().get_nodes_in_group("build_zone"):
		if not structure is Node:
			continue
		var wall_body := (structure as Node).get_node_or_null("StaticBody2D") as StaticBody2D
		if wall_body:
			add_collision_exception_with(wall_body)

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
