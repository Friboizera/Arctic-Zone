extends Area2D
class_name Bullet

@export var speed: float = 600.0
@export var damage: float = 15.0
@export var lifetime: float = 2.0

var shooter: Node

func configure(source: Node, projectile_speed: float, projectile_damage: float, projectile_lifetime: float) -> void:
	shooter = source
	speed = projectile_speed
	damage = projectile_damage
	lifetime = projectile_lifetime

func _ready() -> void:
	var timer := get_tree().create_timer(lifetime)
	timer.timeout.connect(queue_free)
	body_entered.connect(_on_body_entered)

func _physics_process(delta: float) -> void:
	position += transform.x * speed * delta

func _on_body_entered(body: Node2D) -> void:
	if body == shooter or (shooter and shooter.is_ancestor_of(body)):
		return

	if body.is_in_group("player") or body.is_in_group("generator"):
		return

	if body.has_method("take_damage"):
		body.take_damage(damage)
		queue_free()
