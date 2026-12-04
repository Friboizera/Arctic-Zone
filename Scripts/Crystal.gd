extends Area2D

var target: Node2D = null
var speed: float = 400.0 # Velocidade que o cristal voa até o player

func _ready() -> void:
	# Conecta os sinais de colisão via código automaticamente
	area_entered.connect(_on_area_entered)
	body_entered.connect(_on_body_entered)

func _process(delta: float) -> void:
	# Se o ímã achou um alvo, move o cristal na direção dele todo frame
	if target:
		global_position = global_position.move_toward(target.global_position, speed * delta)

# Detecta a área do ímã (MagnetArea)
func _on_area_entered(area: Area2D) -> void:
	if area.name == "MagnetArea":
		# Define o alvo como sendo o "pai" da MagnetArea (o Player)
		target = area.get_parent()

# Detecta o corpo físico do Player para coletar
func _on_body_entered(body: Node2D) -> void:
	if body.is_in_group("player") or body.has_method("add_crystals"):
		if body.has_method("add_crystals"):
			body.add_crystals(1)
		elif "crystal_count" in body:
			body.crystal_count += 1
			
		queue_free() # Destrói o cristal após coletar
