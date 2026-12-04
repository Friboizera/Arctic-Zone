extends Node2D
class_name GateZone

@export var max_hp: float = 500.0
@export var open_distance: float = 65.0
@export var close_distance: float = 95.0
@export var start_built: bool = false

@export var anim_sprite: AnimatedSprite2D
@export var block_shape: CollisionShape2D
@export var block_body: CollisionObject2D

@export var closed_animation: StringName = &"closed"
@export var open_animation: StringName = &"open"

var current_hp: float = 500.0
var is_built: bool = false
var is_open: bool = false
var is_destroyed: bool = false
var player_node: Node2D = null

func _ready() -> void:
	current_hp = max_hp
	if anim_sprite == null:
		anim_sprite = get_node_or_null("AnimatedSprite2D") as AnimatedSprite2D
	if block_shape == null:
		block_shape = get_node_or_null("CollisionShape2D") as CollisionShape2D
		if block_shape == null:
			for child in get_children():
				if child is StaticBody2D:
					block_shape = child.get_node_or_null("CollisionShape2D") as CollisionShape2D
					if block_shape != null:
						block_body = child
						break
	if block_body == null and block_shape != null and block_shape.get_parent() is CollisionObject2D:
		block_body = block_shape.get_parent() as CollisionObject2D

	_find_player()
	set_built_from_group(start_built)

func set_built_from_group(built: bool) -> void:
	is_built = built
	is_destroyed = not built
	current_hp = max_hp
	visible = built
	if anim_sprite != null:
		anim_sprite.visible = built
	_set_gate_state(false, true)

func activate_structure() -> void:
	set_built_from_group(true)

func _process(_delta: float) -> void:
	if not is_built or is_destroyed:
		return

	if player_node == null or not is_instance_valid(player_node):
		_find_player()
		return

	var dist := global_position.distance_to(player_node.global_position)
	if not is_open and dist <= open_distance:
		_set_gate_state(true, false)
	elif is_open and dist >= close_distance:
		_set_gate_state(false, false)

func _find_player() -> void:
	player_node = get_tree().get_first_node_in_group("player") as Node2D

func _set_gate_state(open: bool, force: bool) -> void:
	if not force and is_open == open:
		return

	is_open = open
	var should_block := is_built and not is_destroyed and not is_open

	if block_body != null:
		block_body.process_mode = Node.PROCESS_MODE_INHERIT if should_block else Node.PROCESS_MODE_DISABLED
	if block_shape != null:
		block_shape.set_deferred("disabled", not should_block)

	if anim_sprite != null and anim_sprite.sprite_frames != null:
		var target_anim := open_animation if is_open else closed_animation
		if anim_sprite.sprite_frames.has_animation(target_anim):
			if anim_sprite.animation != target_anim:
				anim_sprite.play(target_anim)
		else:
			var default_anim := anim_sprite.animation if anim_sprite.animation != &"" else &"default"
			if anim_sprite.sprite_frames.has_animation(default_anim):
				anim_sprite.animation = default_anim
				anim_sprite.stop()
				var count := anim_sprite.sprite_frames.get_frame_count(default_anim)
				if count > 1:
					anim_sprite.frame = 1 if is_open else 0
				elif count == 1:
					anim_sprite.frame = 0

func take_damage(amount: float) -> void:
	if not is_built or is_destroyed or amount <= 0.0:
		return

	current_hp = maxf(0.0, current_hp - amount)
	if current_hp <= 0.0:
		_destroy_gate()

func _destroy_gate() -> void:
	is_destroyed = true
	is_built = false
	is_open = true
	if block_body != null:
		block_body.process_mode = Node.PROCESS_MODE_DISABLED
	if block_shape != null:
		block_shape.set_deferred("disabled", true)
	if anim_sprite != null:
		anim_sprite.visible = false
	visible = false
