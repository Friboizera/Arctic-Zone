extends StaticBody2D

@export var health: float = 80.0
@export var turn_speed: float = 5.0
@onready var sprite_2d: Sprite2D = $Sprite2D
@onready var weapon: Node2D = $Weapon

func take_damage(amount: float) -> void:
	health -= amount
	if sprite_2d:
		var tween = create_tween()
		sprite_2d.modulate = Color.RED
		tween.tween_property(sprite_2d, "modulate", Color.WHITE, 0.15)
		
	if health <= 0.0:
		queue_free()

func _physics_process(delta: float) -> void:
	var enemies = get_tree().get_nodes_in_group("enemy")
	var nearest_enemy: Node2D = null
	var min_dist: float = 250.0 
	
	for enemy in enemies:
		if is_instance_valid(enemy):
			var dist = global_position.distance_to(enemy.global_position)
			if dist <= min_dist:
				min_dist = dist
				nearest_enemy = enemy
				
	if nearest_enemy:
		# Smooth rotation
		var target_angle = weapon.global_position.direction_to(nearest_enemy.global_position).angle()
		weapon.rotation = lerp_angle(weapon.rotation, weapon.to_local(nearest_enemy.global_position).angle(), turn_speed * delta)
		
		if weapon.has_method("shoot"):
			weapon.shoot()
