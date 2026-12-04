extends Node2D

@export var initial_spawn_interval: float = 6.0 # Começa a cada 6 segundos
@export var min_spawn_interval: float = 1.5     # Intervalo mínimo entre inimigos
@export var spawn_region_size: Vector2 = Vector2(220.0, 180.0)
@export var spawn_direction: Vector2 = Vector2(1.0, 1.0)
@export var monster_scene: PackedScene = preload("res://Scenes/EnemyMonster.tscn")
@export var spider_mother_scene: PackedScene = preload("res://Scenes/SpiderMother.tscn")
@export var spider_mother_unlock_time_seconds: float = 90.0
@export_range(0.0, 1.0, 0.01) var spider_mother_spawn_chance: float = 0.12
@export var robot_scene: PackedScene = preload("res://Scenes/EnemyRobot.tscn")
@export var ranged_cyborg_scene: PackedScene = preload("res://Scenes/EnemyCyborgRanged.tscn")
@export var tank_scene: PackedScene = preload("res://Scenes/EnemyTank.tscn")
@export var tank_unlock_time_seconds: float = 120.0
@export_range(0.0, 1.0, 0.01) var tank_spawn_chance: float = 0.01

const RANGED_CYBORG_UNLOCK_TIME_SECONDS: float = 60.0
const RANGED_CYBORG_SHARE_OF_CYBORGS: float = 1.0 / 6.0

@onready var timer: Timer = $Timer

var time_alive: float = 0.0
var current_spawn_interval: float

func _ready() -> void:
	current_spawn_interval = initial_spawn_interval
	
	if not timer:
		timer = Timer.new()
		add_child(timer)
	
	timer.wait_time = current_spawn_interval
	if not timer.timeout.is_connected(_on_timer_timeout):
		timer.timeout.connect(_on_timer_timeout)
	timer.start()

func _process(delta: float) -> void:
	# Conta há quanto tempo o jogo está rodando
	time_alive += delta

func _on_timer_timeout() -> void:
	spawn_enemy()
	
	# A cada inimigo que nasce, o tempo do próximo diminui um pouquinho (0.05s)
	if current_spawn_interval > min_spawn_interval:
		current_spawn_interval -= 0.05
		timer.wait_time = max(min_spawn_interval, current_spawn_interval)

func spawn_enemy() -> void:
	var chosen_scene: PackedScene = monster_scene # Padrão: nasce monstro
	
	if (
		tank_scene
		and time_alive >= tank_unlock_time_seconds
		and get_tree().get_nodes_in_group("enemy_tank").is_empty()
		and randf() < tank_spawn_chance
	):
		chosen_scene = tank_scene
	elif (
		spider_mother_scene
		and time_alive >= spider_mother_unlock_time_seconds
		and randf() < spider_mother_spawn_chance
	):
		chosen_scene = spider_mother_scene
	# Depois de 30 segundos, os ciborgues começam a aparecer (40% de chance no total)
	elif time_alive > 30.0:
		if randf() < 0.40:
			if (
				ranged_cyborg_scene
				and time_alive >= RANGED_CYBORG_UNLOCK_TIME_SECONDS
				and randf() < RANGED_CYBORG_SHARE_OF_CYBORGS
			):
				chosen_scene = ranged_cyborg_scene
			else:
				chosen_scene = robot_scene
			
	if chosen_scene:
		var enemy = chosen_scene.instantiate() as Node2D
		get_tree().current_scene.add_child(enemy)
		var random_offset := Vector2(
			randf_range(0.0, maxf(0.0, spawn_region_size.x)) * signf(spawn_direction.x),
			randf_range(0.0, maxf(0.0, spawn_region_size.y)) * signf(spawn_direction.y)
		)
		enemy.global_position = global_position + random_offset
