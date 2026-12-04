extends Area2D

@export var weapon_scene_path: String = "res://Scenes/Components/ShotgunWeapon.tscn"

var preview_configured: bool = false

func _ready() -> void:
	if not preview_configured:
		setup_weapon(weapon_scene_path)
	body_entered.connect(_on_body_entered)

func setup_weapon(scene_path: String) -> void:
	weapon_scene_path = scene_path
	var packed_scene := load(scene_path) as PackedScene
	if not packed_scene:
		push_error("Could not load weapon scene for loot preview: %s" % scene_path)
		return

	var weapon_template := packed_scene.instantiate() as Node2D
	if not weapon_template:
		push_error("Loot scene does not have a Weapon root: %s" % scene_path)
		return
	var weapon_sheet := weapon_template.get("sprite_sheet") as Texture2D
	if not weapon_sheet:
		push_error("Weapon has no sprite sheet for its loot preview: %s" % scene_path)
		weapon_template.free()
		return

	var icon := get_node_or_null("Sprite2D") as Sprite2D
	if not icon:
		push_error("Weapon crate is missing its Sprite2D loot icon.")
		weapon_template.free()
		return

	if weapon_sheet.get_width() % 4 != 0:
		push_error("Weapon sprite sheet width must be divisible into four frames: %s" % scene_path)
		weapon_template.free()
		return

	var frame_width: int = int(weapon_sheet.get_width() / 4)
	var frame := AtlasTexture.new()
	frame.atlas = weapon_sheet
	frame.region = Rect2(
		0,
		0,
		frame_width,
		weapon_sheet.get_height()
	)
	icon.texture = frame
	icon.scale = Vector2(0.08, 0.12)
	icon.position = Vector2(-1, -3)
	weapon_template.free()
	preview_configured = true

func _on_body_entered(body: Node2D) -> void:
	if body.is_in_group("player") or body.has_method("equip_weapon"):
		if body.has_method("equip_weapon"):
			body.equip_weapon(weapon_scene_path)
		queue_free()
