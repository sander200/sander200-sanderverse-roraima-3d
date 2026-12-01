#!/usr/bin/env python3
"""Kai quadruped sprite sheet — NOT the 256x384 human PaintedSander format.

Format:
  sheet 1536x768 RGBA, 4 columns x 3 rows, cell 384x256 (wider than tall)
  rows from TOP: 0 front, 1 back, 2 side (left profile; right is flipped in code)
  columns 0-3 = walk/trot cycle; idle = column 0
  UV: repeat (1/4, 1/3); same flip/offset convention as PaintedSander
  Engine must load this sheet with a 384x256 cell, not 256x384.

Kai is a medium caramel mutt, red collar, ~0.55-0.60 m at the withers.
Human sheets use 348 px = 1.70 m (204.7 px/m), so a world-accurate Kai
would be ~115-123 px tall. This sheet draws him at ~200 px (paws to ear)
for readability in the 256-tall cell. Scale him in-engine to 0.55-0.60 m.
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage

# Reuse helpers from the human builder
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
SHEET_W, SHEET_H = CELL_W * COLS, CELL_H * ROWS  # 1536 x 768
TARGET_H = 200  # paws-to-ear, readability
FOOT_PAD = 12


def compose_quad_front_back(arr: np.ndarray, phase: int) -> np.ndarray:
    """Seamless weight-shift / bob for front and back standing views."""
    if phase == 0:
        return arr.copy()
    h, w = arr.shape[:2]
    a = arr[:, :, 3] >= 16
    ys, xs = np.where(a)
    if len(xs) == 0:
        return arr.copy()
    mid = float(np.median(xs))
    paw = float(ys.max())
    table = {
        1: dict(Ldy=5, Rdy=-6, lean=-2.0),
        2: dict(Ldy=-4, Rdy=-4, lean=0.0),
        3: dict(Ldy=-6, Rdy=5, lean=2.0),
    }
    p = table[phase]
    yy, xx = np.meshgrid(
        np.arange(h, dtype=np.float64), np.arange(w, dtype=np.float64), indexing="ij"
    )
    # more motion at the paws than at the head
    t = np.clip((yy - ys.min()) / max(ys.max() - ys.min(), 1), 0, 1) ** 1.3
    side = np.tanh((xx - mid) / 16.0)
    left_w, right_w = 0.5 * (1 - side), 0.5 * (1 + side)
    dy = t * (p["Ldy"] * left_w + p["Rdy"] * right_w)
    ang = np.deg2rad(-p["lean"])
    ca, sa = np.cos(ang), np.sin(ang)
    ox, oy = xx - mid, yy - paw
    ux = ca * ox + sa * oy + mid
    uy = -sa * ox + ca * oy + paw
    return _remap(arr, uy, ux - 0, sample_y=uy - dy, sample_x=ux)


def compose_quad_side(arr: np.ndarray, phase: int) -> np.ndarray:
    """Side trot: front and rear halves in opposite phase, body bob, slight stretch."""
    if phase == 0:
        return arr.copy()
    h, w = arr.shape[:2]
    a = arr[:, :, 3] >= 16
    ys, xs = np.where(a)
    if len(xs) == 0:
        return arr.copy()
    # character faces left, so the head/front is at smaller x
    mid_x = float(xs.min() + 0.55 * (xs.max() - xs.min()))  # chest, a bit forward of geometric mid
    hip_y = float(ys.min() + 0.45 * (ys.max() - ys.min()))
    paw = float(ys.max())
    # phase 1: front paws down/forward, rear up (contact)
    # phase 2: gathered / airborne (up, shorter)
    # phase 3: rear down, front up (opposite contact)
    table = {
        1: dict(Fdy=4, Rdy=-7, Fdx=-8, Rdx=6, stretch=1.06, bob=0, lean=-3.0),
        2: dict(Fdy=-5, Rdy=-5, Fdx=3, Rdx=-3, stretch=0.94, bob=8, lean=-4.5),
        3: dict(Fdy=-6, Rdy=4, Fdx=5, Rdx=-7, stretch=1.05, bob=0, lean=-3.0),
    }
    p = table[phase]
    yy, xx = np.meshgrid(
        np.arange(h, dtype=np.float64), np.arange(w, dtype=np.float64), indexing="ij"
    )
    # 0 at mid_x, 1 at front (small x), 1 at rear (large x)
    front_w = 0.5 * (1 - np.tanh((xx - mid_x) / 22.0))
    rear_w = 1.0 - front_w
    # more motion at the paws
    t_leg = np.clip((yy - hip_y) / max(paw - hip_y, 1), 0, 1) ** 1.1
    dy = t_leg * (p["Fdy"] * front_w + p["Rdy"] * rear_w)
    dx = t_leg * (p["Fdx"] * front_w + p["Rdx"] * rear_w)
    # overall length squash/stretch around mid_x
    sx = p["stretch"]
    x_unscaled = mid_x + (xx - mid_x) / sx
    # lean around the paws
    ang = np.deg2rad(-p["lean"])
    ca, sa = np.cos(ang), np.sin(ang)
    ox = x_unscaled - mid_x
    oy = yy - paw
    ux = ca * ox + sa * oy + mid_x
    uy = -sa * ox + ca * oy + paw
    return _remap(arr, uy - dy, ux - dx)


def _remap(arr, y_in, x_in, sample_y=None, sample_x=None):
    y_in = sample_y if sample_y is not None else y_in
    x_in = sample_x if sample_x is not None else x_in
    rgba = arr.astype(np.float32) / 255.0
    rgb = rgba[:, :, :3] * rgba[:, :, 3:4]
    chans = [rgb[:, :, 0], rgb[:, :, 1], rgb[:, :, 2], rgba[:, :, 3]]
    warped = np.zeros(arr.shape, dtype=np.float32)
    for i, ch in enumerate(chans):
        warped[:, :, i] = ndimage.map_coordinates(
            ch, [y_in, x_in], order=1, mode="constant", cval=0.0
        )
    alpha = np.clip(warped[:, :, 3], 0, 1)
    rgb_u = np.divide(
        warped[:, :, :3],
        alpha[..., None],
        out=np.zeros_like(warped[:, :, :3]),
        where=alpha[..., None] > 1e-4,
    )
    out = np.zeros(arr.shape, dtype=np.uint8)
    out[:, :, :3] = (np.clip(rgb_u, 0, 1) * 255.0 + 0.5).astype(np.uint8)
    out[:, :, 3] = (alpha * 255.0 + 0.5).astype(np.uint8)
    return out


def place_in_cell(arr: np.ndarray, lift: int = 0) -> Image.Image:
    cell = Image.new("RGBA", (CELL_W, CELL_H), (0, 0, 0, 0))
    a = arr[:, :, 3]
    x0, y0, x1, y1 = tight_bbox(a)
    crop = Image.fromarray(arr[y0 : y1 + 1, x0 : x1 + 1])
    cw, ch = crop.size
    x = (CELL_W - cw) // 2
    y = CELL_H - FOOT_PAD - lift - ch
    if y < 4:
        y = 4
    if y + ch > CELL_H - 4:
        y = CELL_H - 4 - ch
    cell.paste(crop, (x, y), crop)
    return cell


def build(front_path, side_path, back_path, out_dir: Path, name="kai"):
    out_dir.mkdir(parents=True, exist_ok=True)
    src = {
        "front": load_rgba(front_path),
        "side": load_rgba(side_path),
        "back": load_rgba(back_path),
    }
    heights = []
    for v, arr in src.items():
        x0, y0, x1, y1 = tight_bbox(arr[:, :, 3])
        heights.append(y1 - y0 + 1)
        print(f"  {v} tight {x1-x0+1}x{y1-y0+1}")
    # per-view scale: side is a different crop width but same world height
    lifts = {0: 0, 1: 2, 2: 8, 3: 2}
    cells = {}
    row_of = {"front": 0, "back": 1, "side": 2}
    for view in ("front", "back", "side"):
        for col in range(4):
            if view == "side":
                posed = compose_quad_side(src[view], col)
            else:
                posed = compose_quad_front_back(src[view], col)
            scaled = scale_to_height(posed, TARGET_H, common_scale=None)
            cell = place_in_cell(scaled, lift=lifts[col])
            cells[(row_of[view], col)] = cell
            a = np.array(cell)[:, :, 3]
            x0, y0, x1, y1 = tight_bbox(a)
            print(
                f"  cell {view} col{col} {x1-x0+1}x{y1-y0+1} "
                f"feet={CELL_H-1-y1} head={y0}"
            )

    sheet = Image.new("RGBA", (SHEET_W, SHEET_H), (0, 0, 0, 0))
    for r in range(3):
        for c in range(4):
            sheet.paste(cells[(r, c)], (c * CELL_W, r * CELL_H))
    sheet_path = out_dir / f"{name}-sheet.png"
    sheet.save(sheet_path)
    print("wrote", sheet_path, sheet.size)

    label_h, label_w = 28, 72
    prev_w = label_w + COLS * CELL_W
    prev_h = label_h + ROWS * CELL_H
    bg = checker(prev_w, prev_h, s=16, c0=(214, 216, 220, 255), c1=(186, 188, 194, 255))
    draw = ImageDraw.Draw(bg)
    font, font_s = try_font(16), try_font(14)
    for c, lab in enumerate(["idle / walk0", "walk 1", "walk 2", "walk 3"]):
        draw.text((label_w + c * CELL_W + 24, 6), lab, fill=(20, 20, 24, 255), font=font_s)
    for r, lab in enumerate(["frente", "espalda", "lado"]):
        draw.text((8, label_h + r * CELL_H + CELL_H // 2 - 8), lab, fill=(20, 20, 24, 255), font=font)
        for c in range(4):
            bg.paste(cells[(r, c)], (label_w + c * CELL_W, label_h + r * CELL_H), cells[(r, c)])
    for c in range(COLS + 1):
        x = label_w + c * CELL_W
        draw.line([(x, label_h), (x, prev_h)], fill=(40, 40, 48, 80), width=1)
    for r in range(ROWS + 1):
        y = label_h + r * CELL_H
        draw.line([(label_w, y), (prev_w, y)], fill=(40, 40, 48, 80), width=1)
    # format badge
    draw.text((6, label_h - 22), "384x256", fill=(20, 20, 24, 255), font=font_s)
    preview_path = out_dir / f"{name}-preview.png"
    bg.save(preview_path)
    print("wrote", preview_path, bg.size)

    for view, r in row_of.items():
        cells[(r, 0)].save(out_dir / f"{name}_{view}_idle.png")

    manifest = {
        "name": name,
        "format": "sanderverse-roraima-kai-quadruped",
        "not": "This is NOT the 256x384 human PaintedSander format. Do not load it with 256x384 UVs.",
        "source": "Official concept turnaround (front / left profile / back), rembg cut-out. Walk frames 1-3 are a procedural trot warp of the idle still, not newly drawn poses.",
        "sheet": {
            "file": f"{name}-sheet.png",
            "width": SHEET_W,
            "height": SHEET_H,
            "columns": COLS,
            "rows": ROWS,
            "cell": [CELL_W, CELL_H],
            "row_order_from_top": ["front", "back", "side_left"],
            "column_0": "idle and walk frame 0 (raw cut-out)",
            "columns_1_3": "procedural trot",
            "side_flip": "row 2 is the left profile; flip horizontally for the right profile",
            "padding_px": {"foot": FOOT_PAD},
            "target_character_height_px": TARGET_H,
            "world_scale_note": "Drawn at ~200 px (paws to ear) for readability. Human sheets use 348 px = 1.70 m. A world-accurate medium dog (0.55-0.60 m at the withers) would be ~115-123 px. Scale Kai in-engine to 0.55-0.60 m at the withers.",
        },
        "engine_uv": {
            "repeat": [0.25, 1 / 3],
            "offset": "flip ? ((col+1)/4, 1-(row+1)/3) : (col/4, 1-(row+1)/3)",
            "repeat_x_when_flipped": -0.25,
            "cell_pixels": [CELL_W, CELL_H],
            "plane_aspect": "cell 384x256 (width/height = 1.5); do not use the human plane 1.27 x 1.9",
            "idle_column": 0,
            "walk_column": "floor(t) % 4",
        },
        "preview": f"{name}-preview.png",
    }
    man_path = out_dir / "manifest.json"
    man_path.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n")
    print("wrote", man_path)
    return sheet_path, preview_path


if __name__ == "__main__":
    base = Path("/workspace/sprites/kai")
    build(
        front_path=base / "kai_front_source.png",
        side_path=base / "kai_side_source.png",
        back_path=base / "kai_back_source.png",
        out_dir=base,
    )
