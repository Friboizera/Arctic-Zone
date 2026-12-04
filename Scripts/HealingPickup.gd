extends Area2D

@export var heal_amount: float = 25.0

@onready var animated_sprite: AnimatedSprite2D = $AnimatedSprite2D

func _ready() -> void:
	add_to_group("loot")
	animated_sprite.play(&"healing")
	body_entered.connect(_on_body_entered)

func _on_body_entered(body: Node2D) -> void:
	if not body.has_method("heal"):
		return
	if not bool(body.call("heal", heal_amount)):
		return

	queue_free()
