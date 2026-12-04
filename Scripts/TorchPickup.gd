extends Area2D

@export var heat_amount: float = 20.0

@onready var animated_sprite: AnimatedSprite2D = $AnimatedSprite2D

func _ready() -> void:
	add_to_group("loot")
	animated_sprite.play(&"burning")
	body_entered.connect(_on_body_entered)

func _on_body_entered(body: Node2D) -> void:
	if not body.has_method("add_heat"):
		return

	body.call("add_heat", heat_amount)
	queue_free()
