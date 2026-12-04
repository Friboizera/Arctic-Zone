extends Node2D

@export var fire_rate: float = 0.05
@export var weapon_name: String = "Defense weapon"
@export var bullet_damage: float = 15.0
@export var bullet_speed: float = 600.0
@export var bullet_lifetime: float = 2.0
@export var projectile_count: int = 1
@export var spread_angle_degrees: float = 0.0
@export var muzzle_offset: Vector2 = Vector2.ZERO
@export var sprite_sheet: Texture2D
@export var sprite_scale: float = 0.16
@export var sprite_offset: Vector2 = Vector2.ZERO
@export var bullet_scene: PackedScene = preload("res://Scenes/Components/Bullet.tscn")

@onready var animated_sprite: AnimatedSprite2D = get_node_or_null("AnimatedSprite2D") as AnimatedSprite2D

var can_shoot: bool = true
var shoot_timer: float = 0.0

func _ready() -> void:
	if sprite_sheet:
		_setup_sprite_animations()

func _process(delta: float) -> void:
	if not can_shoot:
		shoot_timer = maxf(0.0, shoot_timer - delta)
		if shoot_timer <= 0.0:
			can_shoot = true

	if animated_sprite:
		animated_sprite.flip_v = cos(global_rotation) < 0.0

func shoot() -> void:
	if not can_shoot:
		return

	can_shoot = false
	shoot_timer = fire_rate

	if animated_sprite and animated_sprite.sprite_frames.has_animation(&"fire"):
		animated_sprite.play(&"fire")
		animated_sprite.frame = 0

	if not bullet_scene:
		push_error("%s has no projectile scene assigned." % weapon_name)
		return

	var shots := maxi(1, projectile_count)
	for shot_index in range(shots):
		var projectile := bullet_scene.instantiate() as Bullet
		if not projectile:
			push_error("%s projectile scene does not contain a Bullet." % weapon_name)
			return

		var spread := 0.0
		if shots > 1:
			var progress := float(shot_index) / float(shots - 1)
			spread = deg_to_rad(spread_angle_degrees) * (progress - 0.5)

		projectile.configure(
			get_parent(),
			bullet_speed,
			bullet_damage,
			bullet_lifetime
		)
		get_tree().current_scene.add_child(projectile)
		projectile.global_position = global_position + muzzle_offset.rotated(global_rotation)
		projectile.global_rotation = global_rotation + spread

func _setup_sprite_animations() -> void:
	if not animated_sprite:
		push_error("%s has a sprite sheet but no AnimatedSprite2D node." % weapon_name)
		return
	if sprite_sheet.get_width() % 4 != 0:
		push_error("%s sprite sheet width must be divisible into four frames." % weapon_name)
		return

	var frames := SpriteFrames.new()
	frames.add_animation(&"idle")
	frames.set_animation_loop(&"idle", true)
	frames.add_frame(&"idle", _get_frame_texture(0))
	frames.add_animation(&"fire")
	frames.set_animation_speed(&"fire", 24.0)
	frames.set_animation_loop(&"fire", false)
	frames.add_frame(&"fire", _get_frame_texture(1))
	frames.add_frame(&"fire", _get_frame_texture(2))

	animated_sprite.sprite_frames = frames
	animated_sprite.position = sprite_offset
	animated_sprite.scale = Vector2.ONE * sprite_scale
	animated_sprite.animation_finished.connect(_on_animation_finished)
	animated_sprite.play(&"idle")

func _get_frame_texture(frame_index: int) -> AtlasTexture:
	var frame_width := sprite_sheet.get_width() / 4
	var frame := AtlasTexture.new()
	frame.atlas = sprite_sheet
	frame.region = Rect2(
		frame_index * frame_width,
		0,
		frame_width,
		sprite_sheet.get_height()
	)
	return frame

func _on_animation_finished() -> void:
	if animated_sprite and animated_sprite.animation == &"fire":
		animated_sprite.play(&"idle")
