extends Area2D

@export var speed: float = 600.0
@export var damage: float = 15.0
@export var lifetime: float = 0.9

var shooter: Node
var direction: Vector2 = Vector2.RIGHT

func configure(
	source: Node,
	shot_direction: Vector2,
	projectile_speed: float,
	projectile_damage: float,
	projectile_lifetime: float
) -> void:
	shooter = source
	direction = shot_direction.normalized()
	speed = projectile_speed
	damage = projectile_damage
	lifetime = projectile_lifetime
	rotation = direction.angle()

func _ready() -> void:
	var timer := get_tree().create_timer(lifetime)
	timer.timeout.connect(queue_free)
	body_entered.connect(_on_body_entered)

func _physics_process(delta: float) -> void:
	global_position += direction * speed * delta

func _on_body_entered(body: Node2D) -> void:
	if is_instance_valid(shooter) and (body == shooter or shooter.is_ancestor_of(body)):
		return
	if body.is_in_group("enemy"):
		return

	if body.is_in_group("player") and body.has_method("take_damage"):
		body.take_damage(damage)
	queue_free()
