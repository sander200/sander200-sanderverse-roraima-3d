#!/usr/bin/env python3
"""
Empacota o projeto autossuficiente Godot 4.5 (Forward+, ACES, Glow, SSAO, SDFGI,
StandardMaterial3D com normal_enabled e Subsurface Scattering na pele) em
public/downloads/sanderverse-roraima-godot45.zip.
"""

from pathlib import Path
import zipfile

ROOT = Path(__file__).resolve().parents[2]
GODOT_DIR = ROOT / "godot"
OUT_ZIP = ROOT / "public" / "downloads" / "sanderverse-roraima-godot45.zip"

PROJECT_GODOT = """; Sanderverse: Aventuras Monte Roraima — Projeto Godot 4.5 (Forward+ Semi-Realista 3D)
config_version=5

[application]

config/name="Sanderverse: Aventuras Monte Roraima"
config/description="Direção de arte Anime Semi-Realista 3D (Forward+, ACES, Glow, SSAO, SDFGI, Firebase Cloud Save e pele com Subsurface Scattering)."
config/version="4.5.2"
run/main_scene="res://Main.tscn"
config/features=PackedStringArray("4.5", "Forward Plus")
boot_splash/bg_color=Color(0.05, 0.08, 0.11, 1)

[display]

window/size/viewport_width=1600
window/size/viewport_height=900
window/stretch/mode="canvas_items"
window/stretch/aspect="expand"

[rendering]

renderer/rendering_method="forward_plus"
renderer/rendering_method.mobile="mobile"
anti_aliasing/quality/msaa_3d=2
anti_aliasing/quality/screen_space_aa=1
lights_and_shadows/directional_shadow/size=4096
lights_and_shadows/directional_shadow/soft_shadow_filter_quality=3
environment/subsurface_scattering/subsurface_scattering_quality=2
environment/defaults/default_clear_color=Color(0.76, 0.82, 0.90, 1)
"""

MAIN_TSCN = """[gd_scene load_steps=2 format=3]

[ext_resource type="Script" path="res://scripts/RoraimaSceneBuilder.gd" id="1_builder"]

[node name="Main" type="Node3D"]
script = ExtResource("1_builder")
"""

README_TXT = """Sanderverse: Aventuras Monte Roraima — Godot 4.5 (Forward+ Anime Semi-Realista 3D)
====================================================================================

1. Extraia este arquivo .zip em uma pasta local.
2. Abra o Godot 4.5+ e clique em "Import" -> selecione o arquivo project.godot.
3. Pressione F5 para executar a cena principal (Main.tscn).

O que já vem configurado automaticamente:
- Renderizador: Forward+ (renderer/rendering_method="forward_plus") com MSAA 4x e Soft Shadows 4K.
- WorldEnvironment: Tonemap ACES, Glow/Bloom suave, SSAO, SSIL, SSR, Volumetric Fog e Iluminação Global (SDFGI).
- Materiais Semi-Realistas 3D:
  * Cenário (Monte Roraima, Quebrada de Jaspe, Laguna de Canaima, Churuata Pemón) com mapas PBR/ORM procedurais e normal_enabled = true.
  * Personagens (Sander e Nayara + CharacterVisual.gd) usando StandardMaterial3D com roughness, normal_enabled = true e Subsurface Scattering físico na pele (subsurf_scatter_enabled = true, subsurf_scatter_skin_mode = true), sem contornos pretos 2D.

Controles na cena (F5):
- Botão Direito + Mouse: olhar ao redor
- W / A / S / D + Q / E: câmera livre
- Espaço: pausar / retomar órbita cinematográfica
- Teclas 1 a 6: saltar para os mirantes icônicos (Cachoeira, Rio Tek, Gran Sabana, Pedra Cogumelo, La Ventana, Jacuzzis)
- P: Modo Foto cinematográfico
- T: Testar Minitarefa Pemón em Tempo Real (Zaranda, Selo de Fio, Zarabatana, Tipiti) sem pausar o mundo 3D
- 2: Comer fruta (Banana / Manga / Abacate) · 3: Usar Antiveneno
- F8 (ou botão "☁️ Cuenta / Nube"): Login por e-mail/senha Firebase, sincronização de progresso na nuvem e avisos de atualização online
"""

# Todos os arquivos reais em godot/ necessários sem nenhum preload quebrado
FILES_TO_INCLUDE = [
    "scripts/RoraimaSceneBuilder.gd",
    "scripts/characters/CharacterVisual.gd",
    "scripts/characters/SpriteCharacter.gd",
    "scripts/world/Props.gd",
    "scripts/systems/SpatialAudioManager.gd",
    "scripts/systems/DayNightCycle24h.gd",
    "scripts/systems/CinematicPhotoMode.gd",
    "scripts/systems/NaturalNightFireflies.gd",
    "scripts/systems/TepuyWeatherParticles.gd",
    "scripts/systems/ActionMobaStealthSystem.gd",
    "scripts/systems/SurvivalAndPemonDirector.gd",
    "scripts/systems/FirebaseCloudSync.gd",
    "scripts/minitasks/MiniTask_Zaranda.gd",
    "scripts/minitasks/MiniTask_StringSeal.gd",
    "scripts/minitasks/MiniTask_Blowgun.gd",
    "scripts/minitasks/MiniTask_Tipiti.gd",
    "scenes/minitasks/MiniTask_Zaranda.tscn",
    "scenes/minitasks/MiniTask_StringSeal.tscn",
    "scenes/minitasks/MiniTask_Blowgun.tscn",
    "scenes/minitasks/MiniTask_Tipiti.tscn",
    "shaders/canaima_water.gdshader",
    "shaders/roraima_waterfall.gdshader",
    "shaders/sabana_grass.gdshader",
    "shaders/pandora_foliage.gdshader",
    "shaders/god_rays.gdshader",
    "shaders/roraima_volumetric_fog.gdshader",
    "shaders/photo_grade.gdshader",
    "shaders/eye.gdshader",
    "shaders/beam.gdshader",
]


def main() -> None:
    OUT_ZIP.parent.mkdir(parents=True, exist_ok=True)
    missing = [rel for rel in FILES_TO_INCLUDE if not (GODOT_DIR / rel).exists()]
    if missing:
        raise FileNotFoundError(f"Arquivos ausentes em godot/: {missing}")

    with zipfile.ZipFile(OUT_ZIP, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        zf.writestr("project.godot", PROJECT_GODOT)
        zf.writestr("Main.tscn", MAIN_TSCN)
        zf.writestr("README.txt", README_TXT)
        for rel in FILES_TO_INCLUDE:
            zf.write(GODOT_DIR / rel, arcname=rel)

    print(f"Gerado: {OUT_ZIP} ({OUT_ZIP.stat().st_size} bytes, {len(FILES_TO_INCLUDE) + 3} arquivos)")


if __name__ == "__main__":
    main()
