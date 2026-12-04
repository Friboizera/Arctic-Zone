extends CharacterBody2D

@export var max_speed: float = 180.0
@export var current_temp: float = 100.0
@export var max_temp: float = 100.0
@export var crystal_count: int = 0
@export var max_health: float = 300.0
@export var starting_weapon_scene_path: String = "res://Scenes/Components/PistolWeapon.tscn"
@export var weapon_mount_offset: Vector2 = Vector2(0.0, 28.0)
@export var construction_backstep_speed: float = 300.0
@export var construction_backstep_duration: float = 0.32
@onready var current_health: float = max_health

@onready var weapon: Node2D = $Weapon
@onready var animated_sprite: AnimatedSprite2D = $AnimatedSprite2D
@onready var camera: Camera2D = $Camera2D

const WALK_FRAME_OFFSETS: Array[Vector2] = [
	Vector2(0.0, 0.0),
	Vector2(20.0, 0.0),
	Vector2(39.0, 0.0),
	Vector2(69.0, 0.0),
	Vector2(13.0, 160.0),
	Vector2(33.0, 160.0),
	Vector2(9.0, 160.0),
	Vector2(74.0, 160.0)
]
const WEAPON_WALK_BOB: Array[float] = [0.0, 1.2, 0.0, -1.2, 0.0, -1.2, 0.0, 1.2]

var is_in_heat_zone: bool = false
var freeze_damage_timer: float = 0.0
var construction_backstep_direction: Vector2 = Vector2.ZERO
var construction_backstep_timer: float = 0.0
var construction_clearance_body: PhysicsBody2D
var construction_clearance_timeout: float = 0.0

func _ready() -> void:
	add_to_group("player")
	animated_sprite.frame_changed.connect(_update_walk_pose)
	_update_walk_pose()
	if starting_weapon_scene_path != "res://Scenes/Components/PistolWeapon.tscn":
		equip_weapon(starting_weapon_scene_path)

func add_crystals(amount: int) -> void:
	crystal_count += amount

func add_heat(amount: float) -> void:
	if amount <= 0.0:
		push_error("Heat pickup amount must be positive.")
		return
	current_temp = minf(max_temp, current_temp + amount)

func heal(amount: float) -> bool:
	if amount <= 0.0:
		push_error("Healing pickup amount must be positive.")
		return false
	if current_health >= max_health:
		return false

	current_health = minf(max_health, current_health + amount)
	return true

func equip_weapon(weapon_scene_path: String) -> void:
	var new_scene = load(weapon_scene_path) as PackedScene
	if not new_scene:
		push_error("Could not load weapon scene: %s" % weapon_scene_path)
		return

	var new_weapon = new_scene.instantiate() as Node2D
	if not new_weapon:
		push_error("Weapon scene must have a Node2D root: %s" % weapon_scene_path)
		return

	if weapon and is_instance_valid(weapon):
		weapon.queue_free()
	new_weapon.name = "Weapon"
	new_weapon.position = weapon_mount_offset
	add_child(new_weapon)
	weapon = new_weapon
	_update_walk_pose()

func backstep_from_construction(
	origin: Vector2,
	preferred_direction: Vector2 = Vector2.ZERO,
	clearance_body: PhysicsBody2D = null
) -> void:
	var direction := preferred_direction
	if direction.length_squared() < 16.0:
		direction = global_position - origin
	if direction.length_squared() < 16.0:
		direction = -velocity
	if direction.length_squared() < 16.0:
		direction = -Vector2.RIGHT.rotated(weapon.global_rotation) if is_instance_valid(weapon) else Vector2.UP

	if absf(direction.x) > absf(direction.y):
		construction_backstep_direction = Vector2(signf(direction.x), 0.0)
	else:
		construction_backstep_direction = Vector2(0.0, signf(direction.y))
	construction_backstep_timer = construction_backstep_duration

	if is_instance_valid(construction_clearance_body):
		remove_collision_exception_with(construction_clearance_body)
	construction_clearance_body = clearance_body
	if is_instance_valid(construction_clearance_body):
		add_collision_exception_with(construction_clearance_body)
		construction_clearance_timeout = 1.5
	else:
		construction_clearance_timeout = 0.0

func take_damage(amount: float) -> void:
	current_health -= amount
	
	if camera and camera.has_method("shake"):
		camera.shake(2.0, 0.12)

	if animated_sprite:
		var tween = create_tween()
		animated_sprite.modulate = Color.RED
		tween.tween_property(animated_sprite, "modulate", Color.WHITE, 0.15)
		
	if current_health <= 0.0:
		current_health = 0.0
		var main = get_tree().current_scene
		var hud = main.find_child("HUD", true, false) if main else null
		if hud and hud.has_method("show_game_over"):
			var reason = "GAME OVER - PLAYER FROZE!" if current_temp <= 0.0 else "GAME OVER - PLAYER DIED!"
			hud.show_game_over(reason)
		else:
			print("GAME OVER - PLAYER DIED")
			get_tree().paused = true

func _process(_delta: float) -> void:
	var aim_position := get_global_mouse_position()
	var mobile_controls := get_tree().get_first_node_in_group("mobile_controls")
	var touch_shooting := false
	var touch_mode_active := false
	if mobile_controls:
		touch_mode_active = bool(mobile_controls.call("is_touch_mode_active"))
	if touch_mode_active:
		var last_aim_direction := Vector2.RIGHT
		if is_instance_valid(weapon):
			last_aim_direction = Vector2.RIGHT.rotated(weapon.global_rotation)
		aim_position = global_position + last_aim_direction * 1000.0
		if bool(mobile_controls.call("is_aiming")):
			aim_position = mobile_controls.call("get_aim_position_world")
		touch_shooting = bool(mobile_controls.call("is_firing"))

	var aim_direction := aim_position - global_position
	if not is_zero_approx(aim_direction.x):
		var should_flip_h := aim_direction.x < 0.0
		if animated_sprite.flip_h != should_flip_h:
			animated_sprite.flip_h = should_flip_h
			_update_walk_pose()

	if weapon:
		weapon.look_at(aim_position)
		
	var mouse_shooting := Input.is_mouse_button_pressed(MOUSE_BUTTON_LEFT) and not touch_mode_active
	if mouse_shooting or touch_shooting:
		if weapon and weapon.has_method("shoot"):
			weapon.shoot()

func _physics_process(delta: float) -> void:
	if is_in_heat_zone:
		current_temp = min(max_temp, current_temp + 15.0 * delta)
	else:
		current_temp = max(0.0, current_temp - 5.0 * delta)
		
	var active_speed = max_speed
	if current_temp <= 0.0:
		current_temp = 0.0
		active_speed = 80.0
		freeze_damage_timer += delta
		if freeze_damage_timer >= 1.0:
			freeze_damage_timer = 0.0
			take_damage(5.0)
	elif current_temp <= 50.0:
		active_speed = 80.0
	else:
		freeze_damage_timer = 0.0

	if construction_backstep_timer > 0.0:
		construction_backstep_timer = maxf(0.0, construction_backstep_timer - delta)
		var backstep_strength := construction_backstep_timer / construction_backstep_duration
		velocity = construction_backstep_direction * construction_backstep_speed * backstep_strength
		_play_player_animation(&"walk")
		move_and_slide()
		_update_construction_clearance(delta)
		return

	var direction := Vector2.ZERO
	var mobile_controls := get_tree().get_first_node_in_group("mobile_controls")
	if mobile_controls:
		direction = mobile_controls.call("get_movement_direction")

	if direction.is_zero_approx():
		if Input.is_action_pressed("ui_right") or Input.is_key_pressed(KEY_D) or Input.is_key_pressed(KEY_RIGHT):
			direction.x += 1.0
		if Input.is_action_pressed("ui_left") or Input.is_key_pressed(KEY_A) or Input.is_key_pressed(KEY_LEFT):
			direction.x -= 1.0
		if Input.is_action_pressed("ui_down") or Input.is_key_pressed(KEY_S) or Input.is_key_pressed(KEY_DOWN):
			direction.y += 1.0
		if Input.is_action_pressed("ui_up") or Input.is_key_pressed(KEY_W) or Input.is_key_pressed(KEY_UP):
			direction.y -= 1.0
		
	direction = direction.normalized()
	
	if direction != Vector2.ZERO:
		velocity = direction * active_speed
		_play_player_animation(&"walk")
	else:
		velocity = Vector2.ZERO
		_play_player_animation(&"idle")
		
	move_and_slide()
	_update_construction_clearance(delta)

func _update_construction_clearance(delta: float) -> void:
	if not is_instance_valid(construction_clearance_body):
		construction_clearance_body = null
		return

	if not _overlaps_construction_body():
		_clear_construction_clearance()
		return

	construction_clearance_timeout -= delta
	if construction_clearance_timeout <= 0.0:
		global_position += construction_backstep_direction * 40.0
		_clear_construction_clearance()

func _overlaps_construction_body() -> bool:
	var player_shape := get_node_or_null("CollisionShape2D") as CollisionShape2D
	var obstacle_shape := construction_clearance_body.get_node_or_null("CollisionShape2D") as CollisionShape2D
	if not player_shape or not obstacle_shape:
		return global_position.distance_to(construction_clearance_body.global_position) < 32.0
	if not player_shape.shape is RectangleShape2D or not obstacle_shape.shape is RectangleShape2D:
		return global_position.distance_to(construction_clearance_body.global_position) < 32.0

	var player_rectangle := player_shape.shape as RectangleShape2D
	var obstacle_rectangle := obstacle_shape.shape as RectangleShape2D
	var local_player_position := obstacle_shape.to_local(player_shape.global_position)
	var combined_half_extents := (player_rectangle.size + obstacle_rectangle.size) * 0.5
	return (
		absf(local_player_position.x) < combined_half_extents.x + 1.0
		and absf(local_player_position.y) < combined_half_extents.y + 1.0
	)

func _clear_construction_clearance() -> void:
	if is_instance_valid(construction_clearance_body):
		remove_collision_exception_with(construction_clearance_body)
	construction_clearance_body = null
	construction_clearance_timeout = 0.0

func _play_player_animation(animation_name: StringName) -> void:
	if animated_sprite.animation != animation_name:
		animated_sprite.play(animation_name)
	_update_walk_pose()

func _update_walk_pose() -> void:
	if not animated_sprite:
		return

	if animated_sprite.animation == &"walk":
		var frame_index := clampi(animated_sprite.frame, 0, WALK_FRAME_OFFSETS.size() - 1)
		var sprite_offset := WALK_FRAME_OFFSETS[frame_index]
		if animated_sprite.flip_h:
			sprite_offset.x = -sprite_offset.x
		animated_sprite.offset = sprite_offset
		if weapon:
			weapon.position = weapon_mount_offset + Vector2(0.0, WEAPON_WALK_BOB[frame_index])
	else:
		animated_sprite.offset = Vector2.ZERO
		if weapon:
			weapon.position = weapon_mount_offset

func enter_heat_zone() -> void:
	is_in_heat_zone = true

func exit_heat_zone() -> void:
	is_in_heat_zone = false
