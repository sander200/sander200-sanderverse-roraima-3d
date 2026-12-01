#!/usr/bin/env python3
"""Small-creature sprite sheets (birds and capybara).

Format (same grid math as Kai, NOT the 256x384 human sheet):
  sheet 1536x768 RGBA, 4 columns x 3 rows, cell 384x256
  rows from TOP: 0 front, 1 back, 2 side (left profile; flip for right)
  For birds, columns: 0 idle (perched), 1 hop, 2 fly, 3 fly flap
  For capybara, columns: 0 idle, 1-3 procedural walk
  UV: repeat (1/4, 1/3); same flip/offset convention as PaintedSander
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

sys.path.insert(0, str(Path(__file__).resolve().parent))
from build_character_sheet import (  # noqa: E402
    affine_around,
    checker,
    load_rgba,
    scale_to_height,
    tight_bbox,
    try_font,
)

CELL_W, CELL_H = 384, 256
COLS, ROWS = 4, 3
SHEET_W, SHEET_H = CELL_W * COLS, CELL_H * ROWS
FOOT_PAD = 14


def hop_pose(arr: np.ndarray, lift_amt=10, squash=0.96) -> np.ndarray:
    """Slight squash-and-stretch hop of a perched / standing still."""
    h, w = arr.shape[:2]
    a = arr[:, :, 3] >= 16
    ys, xs = np.where(a)
    if len(xs) == 0:
        return arr.copy()
    cx, foot = float(np.median(xs)), float(ys.max())
    return affine_around(arr, (cx, foot), scale=(1.0 / squash, squash), shift=(0, -lift_amt * 0.3))


def flap_pose(arr: np.ndarray, phase=0) -> np.ndarray:
    """Subtle second flight frame: slight rotation and vertical bob of the whole bird."""
    h, w = arr.shape[:2]
    a = arr[:, :, 3] >= 16
    ys, xs = np.where(a)
    if len(xs) == 0:
        return arr.copy()
    cx, cy = float(np.median(xs)), float(np.median(ys))
    ang = 4.0 if phase == 0 else -3.0
    sc = 1.04 if phase == 0 else 0.97
    return affine_around(arr, (cx, cy), angle_deg=ang, scale=(sc, 1 / sc), shift=(0, -4 if phase == 0 else 3))


def walk_side(arr: np.ndarray, phase: int) -> np.ndarray:
    if phase == 0:
        return arr.copy()
    table = {
        1: dict(lean=-3.0, stretch=1.04, bob=0),
        2: dict(lean=-4.5, stretch=0.94, bob=8),
        3: dict(lean=-3.0, stretch=1.03, bob=0),
    }
    p = table[phase]
    h, w = arr.shape[:2]
    a = arr[:, :, 3] >= 16
    ys, xs = np.where(a)
    mid_x = float(xs.min() + 0.5 * (xs.max() - xs.min()))
    paw = float(ys.max())
    # squash/stretch around mid, lean around paws
    tmp = affine_around(arr, (mid_x, paw), scale=(p["stretch"], 1.0))
    return affine_around(tmp, (mid_x, paw), angle_deg=p["lean"], shift=(0, -p["bob"] * 0.2))


def walk_front(arr: np.ndarray, phase: int) -> np.ndarray:
    if phase == 0:
        return arr.copy()
    table = {
        1: dict(lean=-2.0, L=5, R=-5),
        2: dict(lean=0.0, L=-4, R=-4),
        3: dict(lean=2.0, L=-5, R=5),
    }
    p = table[phase]
    h, w = arr.shape[:2]
    a = arr[:, :, 3] >= 16
    ys, xs = np.where(a)
    mid, paw = float(np.median(xs)), float(ys.max())
    yy, xx = np.meshgrid(
        np.arange(h, dtype=np.float64), np.arange(w, dtype=np.float64), indexing="ij"
    )
    t = np.clip((yy - ys.min()) / max(ys.max() - ys.min(), 1), 0, 1) ** 1.2
    side = np.tanh((xx - mid) / 16.0)
    dy = t * (p["L"] * 0.5 * (1 - side) + p["R"] * 0.5 * (1 + side))
    ang = np.deg2rad(-p["lean"])
    ca, sa = np.cos(ang), np.sin(ang)
    ox, oy = xx - mid, yy - paw
    ux = ca * ox + sa * oy + mid
    uy = -sa * ox + ca * oy + paw
    rgba = arr.astype(np.float32) / 255.0
    rgb = rgba[:, :, :3] * rgba[:, :, 3:4]
    chans = [rgb[:, :, 0], rgb[:, :, 1], rgb[:, :, 2], rgba[:, :, 3]]
    warped = np.zeros(arr.shape, dtype=np.float32)
    for i, ch in enumerate(chans):
        warped[:, :, i] = ndimage.map_coordinates(ch, [uy - dy, ux], order=1, mode="constant", cval=0.0)
    alpha = np.clip(warped[:, :, 3], 0, 1)
    rgb_u = np.divide(warped[:, :, :3], alpha[..., None], out=np.zeros_like(warped[:, :, :3]), where=alpha[..., None] > 1e-4)
    out = np.zeros(arr.shape, dtype=np.uint8)
    out[:, :, :3] = (np.clip(rgb_u, 0, 1) * 255.0 + 0.5).astype(np.uint8)
    out[:, :, 3] = (alpha * 255.0 + 0.5).astype(np.uint8)
    return out


def place_in_cell(arr: np.ndarray, lift: int = 0, target=None) -> Image.Image:
    cell = Image.new("RGBA", (CELL_W, CELL_H), (0, 0, 0, 0))
    a = arr[:, :, 3]
    x0, y0, x1, y1 = tight_bbox(a)
    crop = Image.fromarray(arr[y0 : y1 + 1, x0 : x1 + 1])
    cw, ch = crop.size
    # if wider than cell, scale down to fit
    max_w, max_h = CELL_W - 16, CELL_H - 16
    if cw > max_w or ch > max_h:
        sc = min(max_w / cw, max_h / ch)
        crop = crop.resize((max(1, int(cw * sc)), max(1, int(ch * sc))), Image.Resampling.LANCZOS)
        cw, ch = crop.size
    x = (CELL_W - cw) // 2
    y = CELL_H - FOOT_PAD - lift - ch
    if y < 4:
        y = 4
    if y + ch > CELL_H - 4:
        y = CELL_H - 4 - ch
    cell.paste(crop, (x, y), crop)
    return cell


def build_bird(name: str, out_dir: Path, target_h=170, source_note=""):
    out_dir = Path(out_dir)
    perch = {v: load_rgba(out_dir / f"{name}_{v}_source.png") for v in ("front", "back", "side")}
    fly = {v: load_rgba(out_dir / f"{name}_{v}_fly_source.png") for v in ("front", "back", "side")}
    lifts = {0: 0, 1: 10, 2: 28, 3: 24}  # fly frames float higher
    col_labels = ["idle", "hop", "fly", "fly 2"]
    cells = {}
    row_of = {"front": 0, "back": 1, "side": 2}
    for view in ("front", "back", "side"):
        for col in range(4):
            if col == 0:
                posed = perch[view]
                scaled = scale_to_height(posed, target_h, common_scale=None)
            elif col == 1:
                posed = hop_pose(perch[view])
                scaled = scale_to_height(posed, target_h, common_scale=None)
            elif col == 2:
                posed = fly[view]
                # fly is wider; scale so it fits, aiming for similar body size
                scaled = scale_to_height(posed, int(target_h * 0.95), common_scale=None)
            else:
                posed = flap_pose(fly[view], phase=1)
                scaled = scale_to_height(posed, int(target_h * 0.95), common_scale=None)
            cell = place_in_cell(scaled, lift=lifts[col])
            cells[(row_of[view], col)] = cell
            a = np.array(cell)[:, :, 3]
            x0, y0, x1, y1 = tight_bbox(a)
            print(f"  {name} {view} c{col} {x1-x0+1}x{y1-y0+1} feet={CELL_H-1-y1} top={y0}")
    _write(name, out_dir, cells, col_labels, "sanderverse-roraima-ave-vigia", source_note, target_h,
           "Columns: 0 perched idle, 1 hop (procedural), 2 fly, 3 fly flap (slight procedural warp of the fly still). "
           "A cockatiel is ~30 cm long; at the human scale of 348 px = 1.70 m that would be ~61 px. "
           "This sheet draws the bird at ~170 px for readability. Scale in-engine to about 0.30 m body length.")


def build_capybara(name: str, out_dir: Path, target_h=170, source_note=""):
    out_dir = Path(out_dir)
    src = {v: load_rgba(out_dir / f"{name}_{v}_source.png") for v in ("front", "back", "side")}
    lifts = {0: 0, 1: 2, 2: 8, 3: 2}
    col_labels = ["idle", "walk 1", "walk 2", "walk 3"]
    cells = {}
    row_of = {"front": 0, "back": 1, "side": 2}
    for view in ("front", "back", "side"):
        for col in range(4):
            if view == "side":
                posed = walk_side(src[view], col)
            else:
                posed = walk_front(src[view], col)
            scaled = scale_to_height(posed, target_h, common_scale=None)
            cell = place_in_cell(scaled, lift=lifts[col])
            cells[(row_of[view], col)] = cell
            a = np.array(cell)[:, :, 3]
            x0, y0, x1, y1 = tight_bbox(a)
            print(f"  {name} {view} c{col} {x1-x0+1}x{y1-y0+1} feet={CELL_H-1-y1} top={y0}")
    _write(name, out_dir, cells, col_labels, "sanderverse-roraima-capibara", source_note, target_h,
           "Companion of the niño sabio. Columns 0 idle, 1-3 procedural walk. "
           "Drawn at ~170 px for readability. A young capybara is about 0.5 m long; scale in-engine accordingly.")


def _write(name, out_dir, cells, col_labels, fmt, source_note, target_h, scale_note):
    sheet = Image.new("RGBA", (SHEET_W, SHEET_H), (0, 0, 0, 0))
    for r in range(3):
        for c in range(4):
            sheet.paste(cells[(r, c)], (c * CELL_W, r * CELL_H))
    sheet_path = out_dir / f"{name}-sheet.png"
    sheet.save(sheet_path)
    print("wrote", sheet_path, sheet.size)

    label_h, label_w = 28, 80
    prev_w = label_w + COLS * CELL_W
    prev_h = label_h + ROWS * CELL_H
    bg = checker(prev_w, prev_h, s=16, c0=(214, 216, 220, 255), c1=(186, 188, 194, 255))
    draw = ImageDraw.Draw(bg)
    font, font_s = try_font(16), try_font(13)
    for c, lab in enumerate(col_labels):
        draw.text((label_w + c * CELL_W + 20, 6), lab, fill=(20, 20, 24, 255), font=font_s)
    for r, lab in enumerate(["frente", "espalda", "lado"]):
        draw.text((6, label_h + r * CELL_H + CELL_H // 2 - 8), lab, fill=(20, 20, 24, 255), font=font)
        for c in range(4):
            bg.paste(cells[(r, c)], (label_w + c * CELL_W, label_h + r * CELL_H), cells[(r, c)])
    for c in range(COLS + 1):
        x = label_w + c * CELL_W
        draw.line([(x, label_h), (x, prev_h)], fill=(40, 40, 48, 80), width=1)
    for r in range(ROWS + 1):
        y = label_h + r * CELL_H
        draw.line([(label_w, y), (prev_w, y)], fill=(40, 40, 48, 80), width=1)
    draw.text((6, 6), "384x256", fill=(20, 20, 24, 255), font=font_s)
    preview_path = out_dir / f"{name}-preview.png"
    bg.save(preview_path)
    print("wrote", preview_path, bg.size)

    row_of = {"front": 0, "back": 1, "side": 2}
    for view, r in row_of.items():
        cells[(r, 0)].save(out_dir / f"{name}_{view}_idle.png")

    manifest = {
        "name": name,
        "format": fmt,
        "not": "This is NOT the 256x384 human PaintedSander format. Do not load it with 256x384 UVs.",
        "source": source_note,
        "sheet": {
            "file": f"{name}-sheet.png",
            "width": SHEET_W,
            "height": SHEET_H,
            "columns": COLS,
            "rows": ROWS,
            "cell": [CELL_W, CELL_H],
            "row_order_from_top": ["front", "back", "side_left"],
            "columns": col_labels,
            "side_flip": "row 2 is the left profile; flip horizontally for the right profile",
            "target_character_height_px": target_h,
            "world_scale_note": scale_note,
        },
        "engine_uv": {
            "repeat": [0.25, 1 / 3],
            "offset": "flip ? ((col+1)/4, 1-(row+1)/3) : (col/4, 1-(row+1)/3)",
            "repeat_x_when_flipped": -0.25,
            "cell_pixels": [CELL_W, CELL_H],
        },
        "preview": f"{name}-preview.png",
    }
    (out_dir / "manifest.json").write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n")
    print("wrote", out_dir / "manifest.json")


if __name__ == "__main__":
    notes = {
        "calopsita": "White crested vinyl-toy cockatiel from the user's bird photo (the center bird). Perched turnaround + flying turnaround, rembg, no watermark. Vigía / watcher. Hop and the second fly frame are procedural.",
        "calopsita_cinza": "Grey cockatiel with a yellow crest from the user's bird photo (the left bird). Perched + flying turnarounds. The generated look picked up small white wing bars (a bit like the third bird). Vigía / watcher.",
        "paloma": "The third bird in the user's photo has no crest and white wing patches; it reads as a pigeon/dove more than a cockatiel. Included as a third vigía. Perched + flying turnarounds.",
        "capibara": "Cream vinyl-toy capybara companion of the niño sabio, from the same user image. Optional companion sprite. Walk frames 1-3 are procedural.",
    }
    kind = sys.argv[1]
    name = kind
    base = Path("/workspace/sprites") / name
    if kind in ("calopsita", "calopsita_cinza", "paloma"):
        build_bird(name, base, source_note=notes[kind])
    elif kind == "capibara":
        build_capybara(name, base, source_note=notes[kind])
    else:
        raise SystemExit(f"unknown {kind}")
