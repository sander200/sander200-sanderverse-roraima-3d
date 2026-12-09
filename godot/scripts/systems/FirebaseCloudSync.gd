extends Node
## FirebaseCloudSync — Autenticação Email/Senha, Cloud Save (Firestore) e Atualizações Online
## Compatível com Godot 4.5 (Desktop Forward+) e Android APK sem plugins nativos externos.

signal auth_changed(logged_in: bool, email: String)
signal cloud_save_loaded(data: Dictionary)
signal online_update_available(info: Dictionary)

const APP_VERSION := "4.5.2"
const PROJECT_ID := "seismic-envoy-327614"
const DATABASE_ID := "ai-studio-sander200sanderv-0a18680e-9dbb-4427-a52a-3dbd50baf48d"
const WEB_API_KEY := "AIzaSyAu6b0VFmC77cc6qO8bCvOYOlg8iA6g-sI"
const SESSION_CFG_PATH := "user://firebase_session.cfg"

const AUTH_SIGNIN_URL := "https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=" + WEB_API_KEY
const AUTH_SIGNUP_URL := "https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=" + WEB_API_KEY
const AUTH_REFRESH_URL := "https://securetoken.googleapis.com/v1/token?key=" + WEB_API_KEY
const FIRESTORE_BASE := "https://firestore.googleapis.com/v1/projects/" + PROJECT_ID + "/databases/" + DATABASE_ID + "/documents"

var uid := ""
var email := ""
var display_name := "Sander"
var id_token := ""
var refresh_token := ""
var has_remote_doc := false

var _http_auth: HTTPRequest
var _http_save: HTTPRequest
var _http_release: HTTPRequest
var _pending_auth_mode := ""
var _pending_save_mode := ""

var _layer: CanvasLayer
var _open_btn: Button
var _modal_bg: ColorRect
var _status_lbl: Label
var _email_in: LineEdit
var _pass_in: LineEdit
var _name_in: LineEdit
var _guest_box: VBoxContainer
var _user_box: VBoxContainer
var _user_info_lbl: Label
var _update_banner: PanelContainer
var _update_lbl: Label
var _update_url := ""

func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	_http_auth = HTTPRequest.new()
	_http_save = HTTPRequest.new()
	_http_release = HTTPRequest.new()
	add_child(_http_auth)
	add_child(_http_save)
	add_child(_http_release)
	_http_auth.request_completed.connect(_on_auth_response)
	_http_save.request_completed.connect(_on_save_response)
	_http_release.request_completed.connect(_on_release_response)

	_build_ui()
	_load_saved_session()
	check_online_updates()

func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventKey and event.pressed and not event.echo and event.keycode == KEY_F8:
		toggle_modal()
		get_viewport().set_input_as_handled()

func _platform_id() -> String:
	if OS.has_feature("android"):
		return "android"
	return "godot"

func _build_ui() -> void:
	_layer = CanvasLayer.new()
	_layer.name = "FirebaseCloudUI"
	_layer.layer = 35
	add_child(_layer)

	# Botão discreto no canto superior direito (funciona em Touch Android e Desktop)
	_open_btn = Button.new()
	_open_btn.text = "☁️ Cuenta / Nube (F8)"
	_open_btn.anchor_left = 1.0
	_open_btn.anchor_right = 1.0
	_open_btn.offset_left = -210
	_open_btn.offset_right = -14
	_open_btn.offset_top = 14
	_open_btn.offset_bottom = 48
	_open_btn.pressed.connect(toggle_modal)
	_layer.add_child(_open_btn)

	# Banner de atualização online no topo central
	_update_banner = PanelContainer.new()
	_update_banner.visible = false
	_update_banner.anchor_left = 0.5
	_update_banner.anchor_right = 0.5
	_update_banner.offset_left = -270
	_update_banner.offset_right = 270
	_update_banner.offset_top = 12
	_update_banner.offset_bottom = 54
	var ub_box := HBoxContainer.new()
	ub_box.add_theme_constant_override("separation", 10)
	_update_lbl = Label.new()
	_update_lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_update_lbl.text = "Nueva actualización online disponible"
	var ub_go := Button.new()
	ub_go.text = "Actualizar"
	ub_go.pressed.connect(func():
		if _update_url != "":
			OS.shell_open(_update_url)
	)
	var ub_close := Button.new()
	ub_close.text = "✕"
	ub_close.pressed.connect(func(): _update_banner.visible = false)
	ub_box.add_child(_update_lbl)
	ub_box.add_child(ub_go)
	ub_box.add_child(ub_close)
	_update_banner.add_child(ub_box)
	_layer.add_child(_update_banner)

	# Modal de Login Email/Senha + Sincronização Nuvem
	_modal_bg = ColorRect.new()
	_modal_bg.visible = false
	_modal_bg.color = Color(0.03, 0.05, 0.08, 0.82)
	_modal_bg.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	_layer.add_child(_modal_bg)

	var center := CenterContainer.new()
	center.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	_modal_bg.add_child(center)

	var panel := PanelContainer.new()
	panel.custom_minimum_size = Vector2(400, 0)
	center.add_child(panel)

	var margin := MarginContainer.new()
	margin.add_theme_constant_override("margin_left", 18)
	margin.add_theme_constant_override("margin_right", 18)
	margin.add_theme_constant_override("margin_top", 16)
	margin.add_theme_constant_override("margin_bottom", 16)
	panel.add_child(margin)

	var vbox := VBoxContainer.new()
	vbox.add_theme_constant_override("separation", 10)
	margin.add_child(vbox)

	var header := HBoxContainer.new()
	var title := Label.new()
	title.text = "☁️ Cuenta Sanderverse (Firebase)"
	title.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	title.add_theme_font_size_override("font_size", 18)
	var close_btn := Button.new()
	close_btn.text = "✕"
	close_btn.pressed.connect(func(): set_modal_visible(false))
	header.add_child(title)
	header.add_child(close_btn)
	vbox.add_child(header)

	var sub := Label.new()
	sub.text = "Sincroniza tu avance entre Web, Godot 4.5 y Android APK (v%s)" % APP_VERSION
	sub.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	vbox.add_child(sub)

	_guest_box = VBoxContainer.new()
	_guest_box.add_theme_constant_override("separation", 8)
	_name_in = LineEdit.new()
	_name_in.placeholder_text = "Nombre (opcional al registrarse)"
	_email_in = LineEdit.new()
	_email_in.placeholder_text = "Correo electrónico"
	_pass_in = LineEdit.new()
	_pass_in.placeholder_text = "Contraseña (mín. 6 caracteres)"
	_pass_in.secret = true
	var btn_row := HBoxContainer.new()
	btn_row.add_theme_constant_override("separation", 8)
	var login_btn := Button.new()
	login_btn.text = "Iniciar sesión"
	login_btn.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	login_btn.pressed.connect(func(): sign_in_email(_email_in.text, _pass_in.text))
	var reg_btn := Button.new()
	reg_btn.text = "Crear cuenta"
	reg_btn.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	reg_btn.pressed.connect(func(): register_email(_email_in.text, _pass_in.text, _name_in.text))
	btn_row.add_child(login_btn)
	btn_row.add_child(reg_btn)
	_guest_box.add_child(_name_in)
	_guest_box.add_child(_email_in)
	_guest_box.add_child(_pass_in)
	_guest_box.add_child(btn_row)
	vbox.add_child(_guest_box)

	_user_box = VBoxContainer.new()
	_user_box.visible = false
	_user_box.add_theme_constant_override("separation", 8)
	_user_info_lbl = Label.new()
	_user_info_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	var sync_btn := Button.new()
	sync_btn.text = "☁️ Guardar progreso en la nube"
	sync_btn.pressed.connect(sync_current_progress)
	var load_btn := Button.new()
	load_btn.text = "⬇️ Cargar progreso de la nube"
	load_btn.pressed.connect(load_cloud_progress)
	var upd_btn := Button.new()
	upd_btn.text = "🔄 Buscar actualizaciones online"
	upd_btn.pressed.connect(check_online_updates)
	var logout_btn := Button.new()
	logout_btn.text = "Cerrar sesión"
	logout_btn.pressed.connect(sign_out)
	_user_box.add_child(_user_info_lbl)
	_user_box.add_child(sync_btn)
	_user_box.add_child(load_btn)
	_user_box.add_child(upd_btn)
	_user_box.add_child(logout_btn)
	vbox.add_child(_user_box)

	_status_lbl = Label.new()
	_status_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_status_lbl.text = "Modo local activo."
	vbox.add_child(_status_lbl)

func toggle_modal() -> void:
	set_modal_visible(not _modal_bg.visible)

func set_modal_visible(show_it: bool) -> void:
	_modal_bg.visible = show_it
	if show_it:
		Input.mouse_mode = Input.MOUSE_MODE_VISIBLE

func _refresh_ui_state() -> void:
	var logged_in := uid != "" and id_token != ""
	_guest_box.visible = not logged_in
	_user_box.visible = logged_in
	if logged_in:
		_open_btn.text = "☁️ %s" % (email.split("@")[0] if email != "" else "Nube")
		_user_info_lbl.text = "Conectado: %s\nPlataforma: %s · Firestore sincronizado" % [email, _platform_id()]
	else:
		_open_btn.text = "☁️ Cuenta / Nube (F8)"

# ==============================================================================
# AUTENTICAÇÃO EMAIL/SENHA (FIREBASE IDENTITY TOOLKIT REST)
# ==============================================================================
func sign_in_email(user_email: String, password: String) -> void:
	var clean_email := user_email.strip_edges()
	if clean_email == "" or password.length() < 6:
		_status_lbl.text = "Ingresa un correo válido y contraseña de al menos 6 caracteres."
		return
	_pending_auth_mode = "signin"
	_status_lbl.text = "Iniciando sesión en Firebase..."
	var body := JSON.stringify({"email": clean_email, "password": password, "returnSecureToken": true})
	_http_auth.request(AUTH_SIGNIN_URL, ["Content-Type: application/json"], HTTPClient.METHOD_POST, body)

func register_email(user_email: String, password: String, explorer_name := "") -> void:
	var clean_email := user_email.strip_edges()
	if clean_email == "" or password.length() < 6:
		_status_lbl.text = "Ingresa un correo válido y contraseña de al menos 6 caracteres."
		return
	if explorer_name.strip_edges() != "":
		display_name = explorer_name.strip_edges().substr(0, 80)
	_pending_auth_mode = "signup"
	_status_lbl.text = "Creando cuenta en Firebase..."
	var body := JSON.stringify({"email": clean_email, "password": password, "returnSecureToken": true})
	_http_auth.request(AUTH_SIGNUP_URL, ["Content-Type: application/json"], HTTPClient.METHOD_POST, body)

func sign_out() -> void:
	uid = ""
	email = ""
	id_token = ""
	refresh_token = ""
	has_remote_doc = false
	if FileAccess.file_exists(SESSION_CFG_PATH):
		DirAccess.remove_absolute(ProjectSettings.globalize_path(SESSION_CFG_PATH))
	_status_lbl.text = "Sesión cerrada."
	_refresh_ui_state()
	auth_changed.emit(false, "")

func _save_session() -> void:
	var cfg := ConfigFile.new()
	cfg.set_value("auth", "uid", uid)
	cfg.set_value("auth", "email", email)
	cfg.set_value("auth", "display_name", display_name)
	cfg.set_value("auth", "refresh_token", refresh_token)
	cfg.save(SESSION_CFG_PATH)

func _load_saved_session() -> void:
	var cfg := ConfigFile.new()
	if cfg.load(SESSION_CFG_PATH) != OK:
		return
	refresh_token = str(cfg.get_value("auth", "refresh_token", ""))
	email = str(cfg.get_value("auth", "email", ""))
	display_name = str(cfg.get_value("auth", "display_name", "Sander"))
	if refresh_token == "":
		return
	_pending_auth_mode = "refresh"
	var body := "grant_type=refresh_token&refresh_token=" + refresh_token.uri_encode()
	_http_auth.request(AUTH_REFRESH_URL, ["Content-Type: application/x-www-form-urlencoded"], HTTPClient.METHOD_POST, body)

func _on_auth_response(_result: int, code: int, _headers: PackedStringArray, body: PackedByteArray) -> void:
	var txt := body.get_string_from_utf8()
	var parsed: Variant = JSON.parse_string(txt)
	if typeof(parsed) != TYPE_DICTIONARY:
		_status_lbl.text = "Sin conexión con Firebase (%d)." % code
		return
	var d: Dictionary = parsed
	if code >= 400 or d.has("error"):
		var msg := str(d.get("error", {}).get("message", "AUTH_ERROR"))
		if msg == "OPERATION_NOT_ALLOWED":
			_status_lbl.text = "Activa Email/Password en Firebase Console → Authentication → Sign-in method."
		elif msg == "INVALID_LOGIN_CREDENTIALS" or msg == "INVALID_PASSWORD" or msg == "EMAIL_NOT_FOUND":
			_status_lbl.text = "Correo o contraseña incorrectos."
		elif msg == "EMAIL_EXISTS":
			_status_lbl.text = "Ese correo ya existe. Usa Iniciar sesión."
		else:
			_status_lbl.text = "Error de autenticación: %s" % msg
		return

	if _pending_auth_mode == "refresh":
		id_token = str(d.get("id_token", ""))
		refresh_token = str(d.get("refresh_token", refresh_token))
		uid = str(d.get("user_id", ""))
	else:
		id_token = str(d.get("idToken", ""))
		refresh_token = str(d.get("refreshToken", ""))
		uid = str(d.get("localId", ""))
		email = str(d.get("email", email))
		if display_name == "" or display_name == "Sander":
			display_name = email.split("@")[0]

	_pass_in.text = ""
	_save_session()
	_refresh_ui_state()
	_status_lbl.text = "✅ Conectado a Firebase. Cargando progreso..."
	auth_changed.emit(true, email)
	load_cloud_progress()

# ==============================================================================
# CLOUD SAVE (FIRESTORE REST + SERVER TIMESTAMP PARA REGRAS ESTRITAS)
# ==============================================================================
func load_cloud_progress() -> void:
	if uid == "" or id_token == "":
		return
	_pending_save_mode = "load"
	var url := "%s/playerSaves/%s" % [FIRESTORE_BASE, uid]
	var headers := ["Authorization: Bearer " + id_token]
	_http_save.request(url, headers, HTTPClient.METHOD_GET)

func sync_current_progress() -> void:
	if uid == "" or id_token == "":
		return
	var gs: Node = get_node_or_null("/root/GameState")
	var obj := 0
	var lvl := 1
	var lives := 3
	var xp := 0
	var skill_lvl := 1
	var hunger := 100.0
	var outfit := "campo"
	var puzzle_solved := false
	var seed_val := 20260417

	if gs != null and gs.get("data") is Dictionary:
		var gd: Dictionary = gs.get("data")
		obj = clampi(int(gd.get("objective", 0)), 0, 100)
		lvl = clampi(int(gd.get("level", 1)), 1, 20)
		lives = clampi(int(gd.get("lives", 3)), 0, 10)
		xp = clampi(int(gd.get("rpgXp", 0)), 0, 1000000)
		skill_lvl = clampi(int(gd.get("rpgSkillLevel", 1)), 1, 100)
		hunger = clampf(float(gd.get("hunger", 100.0)), 0.0, 100.0)
		outfit = str(gd.get("outfit", "campo")).substr(0, 40)
		puzzle_solved = bool(gd.get("puzzle", {}).get("solved", false))
		seed_val = int(gd.get("seed", 20260417))

	var doc_name := "projects/%s/databases/%s/documents/playerSaves/%s" % [PROJECT_ID, DATABASE_ID, uid]
	var fields := {
		"displayName": {"stringValue": display_name.substr(0, 80)},
		"platform": {"stringValue": _platform_id()},
		"version": {"stringValue": APP_VERSION},
		"objective": {"integerValue": str(obj)},
		"level": {"integerValue": str(lvl)},
		"lives": {"integerValue": str(lives)},
		"rpgXp": {"integerValue": str(xp)},
		"rpgSkillLevel": {"integerValue": str(skill_lvl)},
		"hunger": {"doubleValue": hunger},
		"seed": {"integerValue": str(seed_val)},
		"outfit": {"stringValue": outfit},
		"puzzleSolved": {"booleanValue": puzzle_solved},
	}

	var write_obj: Dictionary
	if not has_remote_doc:
		fields["ownerId"] = {"stringValue": uid}
		write_obj = {
			"update": {"name": doc_name, "fields": fields},
			"updateTransforms": [
				{"fieldPath": "createdAt", "setToServerValue": "REQUEST_TIME"},
				{"fieldPath": "updatedAt", "setToServerValue": "REQUEST_TIME"},
			],
		}
	else:
		write_obj = {
			"update": {"name": doc_name, "fields": fields},
			"updateMask": {"fieldPaths": fields.keys()},
			"updateTransforms": [
				{"fieldPath": "updatedAt", "setToServerValue": "REQUEST_TIME"},
			],
		}

	_pending_save_mode = "sync"
	_status_lbl.text = "Sincronizando con Firestore..."
	var url := FIRESTORE_BASE + ":commit"
	var headers := ["Content-Type: application/json", "Authorization: Bearer " + id_token]
	_http_save.request(url, headers, HTTPClient.METHOD_POST, JSON.stringify({"writes": [write_obj]}))

func _on_save_response(_result: int, code: int, _headers: PackedStringArray, body: PackedByteArray) -> void:
	var txt := body.get_string_from_utf8()
	if _pending_save_mode == "load":
		if code == 404:
			has_remote_doc = false
			_status_lbl.text = "Cuenta nueva sin guardado previo. Sincronizando progreso actual..."
			sync_current_progress()
			return
		if code >= 400:
			_status_lbl.text = "Error al leer nube (%d)." % code
			return
		has_remote_doc = true
		var parsed: Variant = JSON.parse_string(txt)
		if typeof(parsed) == TYPE_DICTIONARY and parsed.has("fields"):
			var f: Dictionary = parsed["fields"]
			var cloud := {
				"objective": int(f.get("objective", {}).get("integerValue", 0)),
				"level": int(f.get("level", {}).get("integerValue", 1)),
				"lives": int(f.get("lives", {}).get("integerValue", 3)),
				"rpgXp": int(f.get("rpgXp", {}).get("integerValue", 0)),
				"rpgSkillLevel": int(f.get("rpgSkillLevel", {}).get("integerValue", 1)),
				"hunger": float(f.get("hunger", {}).get("doubleValue", f.get("hunger", {}).get("integerValue", 100))),
				"outfit": str(f.get("outfit", {}).get("stringValue", "campo")),
			}
			var gs: Node = get_node_or_null("/root/GameState")
			if gs != null and gs.get("data") is Dictionary:
				var gd: Dictionary = gs.get("data")
				if cloud["objective"] >= int(gd.get("objective", 0)):
					gd["objective"] = cloud["objective"]
					gd["level"] = cloud["level"]
					gd["lives"] = cloud["lives"]
					gd["rpgXp"] = cloud["rpgXp"]
					gd["rpgSkillLevel"] = cloud["rpgSkillLevel"]
					gd["hunger"] = cloud["hunger"]
					gd["outfit"] = cloud["outfit"]
					if gs.has_method("save_game"):
						gs.call("save_game")
			_status_lbl.text = "⬇️ Avance sincronizado (Nivel %d · Objetivo %d)." % [cloud["level"], cloud["objective"]]
			cloud_save_loaded.emit(cloud)
	elif _pending_save_mode == "sync":
		if code >= 400:
			_status_lbl.text = "Error al guardar en la nube (%d)." % code
		else:
			has_remote_doc = true
			_status_lbl.text = "☁️ Progreso guardado en Firebase Firestore."

# ==============================================================================
# ACTUALIZACIONES ONLINE EN VIVO (/appReleases/current)
# ==============================================================================
func check_online_updates() -> void:
	var url := FIRESTORE_BASE + "/appReleases/current"
	_http_release.request(url, [], HTTPClient.METHOD_GET)

func _compare_semver(a: String, b: String) -> int:
	var pa := a.split(".")
	var pb := b.split(".")
	var n := maxi(pa.size(), pb.size())
	for i in n:
		var va := int(pa[i]) if i < pa.size() else 0
		var vb := int(pb[i]) if i < pb.size() else 0
		if va != vb:
			return 1 if va > vb else -1
	return 0

func _on_release_response(_result: int, code: int, _headers: PackedStringArray, body: PackedByteArray) -> void:
	if code != 200:
		return
	var parsed: Variant = JSON.parse_string(body.get_string_from_utf8())
	if typeof(parsed) != TYPE_DICTIONARY or not parsed.has("fields"):
		return
	var f: Dictionary = parsed["fields"]
	var latest := str(f.get("latestVersion", {}).get("stringValue", APP_VERSION))
	var msg := str(f.get("hotfixMessagePt", {}).get("stringValue", f.get("hotfixMessageEs", {}).get("stringValue", f.get("changelogPt", {}).get("stringValue", ""))))
	var apk_url := str(f.get("apkUrl", {}).get("stringValue", ""))
	var zip_url := str(f.get("godotZipUrl", {}).get("stringValue", ""))
	var web_url := str(f.get("webUrl", {}).get("stringValue", ""))
	_update_url = apk_url if (OS.has_feature("android") and apk_url != "") else (zip_url if zip_url != "" else web_url)

	if _compare_semver(latest, APP_VERSION) > 0 or msg != "":
		_update_lbl.text = "🚀 v%s: %s" % [latest, msg if msg != "" else "Nueva actualización disponible online"]
		_update_banner.visible = true
		online_update_available.emit({"latestVersion": latest, "message": msg, "url": _update_url})
