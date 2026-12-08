extends Control
## Retrato do personagem que fala. Usa assets/ui/portrait_<id>.png quando existe
## (recortado da folha de sprite pintada do personagem); senão desenha um medalhão com a inicial.

var who := ""
var tex: Texture2D
var col := Color(0.3, 0.5, 0.6)
var radio := false

const COLORS := {"sander": Color(0.13, 0.36, 0.72), "nayara": Color(0.75, 0.32, 0.22), "ramon": Color(0.45, 0.33, 0.22), "montiel": Color(0.22, 0.52, 0.42), "ernesto": Color(0.5, 0.42, 0.2)}

static func key_for(name: String) -> String:
	var n := name.to_lower()
	if "montiel" in n: return "montiel"
	if "nayara" in n: return "nayara"
	if "ramón" in n or "ramon" in n: return "ramon"
	if "ernesto" in n: return "ernesto"
	if "sander" in n: return "sander"
	if "krim" in n: return "krim"
	if "lucha" in n: return "lucha"
	if "luna" in n: return "luna"
	if "kai" in n or n == "kai": return "kai"
	if "caim" in n: return "caiman"
	if "montiel" in n: return "montiel"
	return "unknown"

func set_who(name: String) -> void:
	who = name
	radio = name.begins_with("Radio")
	var k := key_for(name)
	col = COLORS.get(k, Color(0.3, 0.3, 0.35))
	var p := "res://assets/ui/portrait_%s.png" % k
	tex = load(p) if ResourceLoader.exists(p) else null
	if tex == null:
		var sheet := "res://assets/sprites/%s-sheet.png" % k
		if ResourceLoader.exists(sheet):
			var atlas := AtlasTexture.new()
			var full: Texture2D = load(sheet)
			atlas.atlas = full
			var cell := Vector2(full.get_width() / 4.0, full.get_height() / 3.0)
			atlas.region = Rect2(Vector2.ZERO, cell)
			tex = atlas
	queue_redraw()

func _draw() -> void:
	var r := minf(size.x, size.y) * 0.5
	var c := size * 0.5
	draw_circle(c, r, Color(0.98, 0.94, 0.84))
	draw_circle(c, r - 4.0, col)
	if tex:
		var s := (r - 6.0) * 2.0
		draw_texture_rect(tex, Rect2(c - Vector2(s, s) * 0.5, Vector2(s, s)), false)
	else:
		var f := get_theme_default_font()
		var letter := "?" if who == "" or who.begins_with("?") else who.replace("Radio · ", "").replace("Dra. ", "").replace("Abuelo ", "").substr(0, 1)
		var fs := int(r * 1.1)
		var sz := f.get_string_size(letter, HORIZONTAL_ALIGNMENT_LEFT, -1, fs)
		draw_string(f, c + Vector2(-sz.x * 0.5, sz.y * 0.32), letter, HORIZONTAL_ALIGNMENT_LEFT, -1, fs, Color(1, 1, 1))
	if radio:
		# pequeno ícone de rádio com ondas
		var rc := c + Vector2(r * 0.68, r * 0.68)
		draw_circle(rc, r * 0.3, Color(0.1, 0.1, 0.12))
		for k in 3:
			draw_arc(rc, r * (0.1 + 0.07 * k), -0.9, 0.9, 10, Color(0.6, 1.0, 0.7), 2.0)
