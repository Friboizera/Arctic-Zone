extends Area2D

@export var speed: float = 360.0
@export var damage: float = 4.0
@export var lifetime: float = 1.2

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
	if body.is_in_group("enemy") or body.is_in_group("player"):
		return

	var damage_target := _find_damage_target(body)
	if damage_target:
		damage_target.take_damage(damage)
	queue_free()

func _find_damage_target(body: Node2D) -> Node:
	var node: Node = body
	while node:
		if node.is_in_group("generator") or node.is_in_group("defense_tower"):
			if node.has_method("take_damage"):
				return node
		if node.is_in_group("build_zone"):
			if node.get("is_built") == true and node.has_method("take_damage"):
				return node
			return null
		node = node.get_parent()
	return null
