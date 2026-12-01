"""Gera assets/characters/sander_hd.glb — Sander Feliciano esculpido por SDF.

Referência: docs/ref/sander/polo.png (estilo Pixar: robusto, cabeça grande,
cabelo crespo volumoso, cavanhaque, polo branca gola azul-marinho, bermuda
cargo bege, chinelos pretos "rider", relógio preto no pulso esquerdo).

Uso:  python gen_sander.py [saida.glb]
Mesmos nomes de ossos e clipes do sander.glb (Hips, Spine, Chest, Neck, Head,
UpperArm_L, LowerArm_L, Hand_L, Thumb_L, UpperLeg_L, LowerLeg_L, Foot_L…; clipes
idle, walk, run, jump, fall, land, swim, climb, wave, thumbs_up) + Fingers1/2 e
o clipe extra sit_paddle, para trocar depois por um modelo Meshy/Tripo+Mixamo.
"""
import sys, math
import numpy as np
from sdf import *
from build import extract, bake_ao, skin_weights, write_glb

def srgb(c):
    return tuple((np.array(c) ** 2.2).tolist())

SKIN = srgb((0.79, 0.60, 0.49)); SKIN_D = srgb((0.68, 0.49, 0.40)); LIP = srgb((0.72, 0.47, 0.43))
SHIRT = srgb((0.95, 0.95, 0.94)); NAVY = srgb((0.10, 0.13, 0.33)); SHORTS = srgb((0.80, 0.69, 0.53))
POCKET = srgb((0.73, 0.62, 0.46)); HAIR = srgb((0.07, 0.055, 0.05)); BEARD = srgb((0.16, 0.11, 0.09))
BROW = srgb((0.08, 0.06, 0.05)); MOUTH = srgb((0.30, 0.12, 0.11)); TEETH = srgb((0.97, 0.96, 0.92))
BLACK = srgb((0.07, 0.07, 0.08)); WHITE = srgb((0.95, 0.95, 0.95)); WATCHF = srgb((0.18, 0.2, 0.22))
STUB = srgb((0.62, 0.44, 0.33))

# ---------------- esqueleto ----------------
S_ = np.array([0.215, 1.285, -0.005]); E_ = np.array([0.345, 1.05, -0.02]); W_ = np.array([0.425, 0.835, 0.02])
K_ = np.array([0.13, 0.44, 0.012]); A_ = np.array([0.13, 0.095, 0.0]); HIPL = np.array([0.11, 0.80, 0.0])

def M(v, s):
    v = np.array(v, dtype=float).copy(); v[0] *= s; return v

def hand_frame(s):
    d = W_ - E_; d = d / np.linalg.norm(d); d = M(d, s)
    n = np.array([-s, 0.0, 0.0]); n = n - d * (n @ d); n /= np.linalg.norm(n)
    side = np.cross(n, d) * s
    W = M(W_, s)
    H = lambda u, v, w: W + d * u + side * v + n * w
    R = np.stack([d, side, n], axis=1)
    return d, side, n, H, R

def finger_geom(s):
    d, side, n, H, R = hand_frame(s)
    fingers = []
    for v, L in zip([0.025, 0.0085, -0.0085, -0.025], [0.058, 0.064, 0.060, 0.048]):
        base = H(0.088, v, 0.0)
        bend1 = math.radians(14); bend2 = math.radians(32)
        d1 = d * math.cos(bend1) + n * math.sin(bend1)
        d2 = d * math.cos(bend1 + bend2) + n * math.sin(bend1 + bend2)
        mid = base + d1 * L * 0.52
        tip = mid + d2 * L * 0.48
        fingers.append((base, mid, tip))
    thumb = (H(0.018, 0.028, 0.012), H(0.045, 0.052, 0.028), H(0.072, 0.062, 0.036))
    return fingers, thumb

BONES = []  # (nome, pai, cabeça)
def addb(name, parent, head):
    BONES.append((name, parent, np.array(head, dtype=float))); return len(BONES) - 1

iH = addb("Hips", -1, (0, 0.86, 0)); iS = addb("Spine", iH, (0, 0.98, 0)); iC = addb("Chest", iS, (0, 1.16, 0))
iN = addb("Neck", iC, (0, 1.34, -0.005)); iHd = addb("Head", iN, (0, 1.43, 0.0))
SEGS = {
    "Hips": [((-0.12, 0.78, 0), (0.12, 0.78, 0)), ((0, 0.80, 0), (0, 0.95, 0))],
    "Spine": [((0, 0.93, 0.02), (0, 1.10, 0.02)), ((-0.15, 1.0, 0.04), (0.15, 1.0, 0.04))],
    "Chest": [((-0.13, 1.21, 0), (0.13, 1.21, 0)), ((0, 1.12, 0), (0, 1.30, 0))],
    "Neck": [((0, 1.28, -0.01), (0, 1.42, -0.01))],
    "Head": [((0, 1.46, 0), (0, 1.76, 0))],
}
for s, sx in ((1, "_L"), (-1, "_R")):
    fingers, thumb = finger_geom(s)
    d, side, n, H, R = hand_frame(s)
    iu = addb("UpperArm" + sx, iC, M(S_, s)); il = addb("LowerArm" + sx, iu, M(E_, s)); ih = addb("Hand" + sx, il, M(W_, s))
    addb("Thumb" + sx, ih, thumb[0]); i1 = addb("Fingers1" + sx, ih, H(0.088, 0, 0)); addb("Fingers2" + sx, i1, fingers[1][1])
    SEGS["UpperArm" + sx] = [(M(S_, s), M(E_, s))]
    SEGS["LowerArm" + sx] = [(M(E_, s), M(W_, s))]
    SEGS["Hand" + sx] = [(H(-0.005, 0, 0), H(0.082, 0.012, 0)), (H(0.03, -0.022, 0), H(0.08, -0.022, 0))]
    SEGS["Thumb" + sx] = [(thumb[0], thumb[2])]
    SEGS["Fingers1" + sx] = [(f[0], f[1]) for f in fingers]
    SEGS["Fingers2" + sx] = [(f[1], f[2]) for f in fingers]
for s, sx in ((1, "_L"), (-1, "_R")):
    iul = addb("UpperLeg" + sx, iH, M(HIPL, s)); ill = addb("LowerLeg" + sx, iul, M(K_, s)); addb("Foot" + sx, ill, M(A_, s))
    SEGS["UpperLeg" + sx] = [(M(HIPL, s), M(K_, s))]
    SEGS["LowerLeg" + sx] = [(M(K_, s), M(A_, s))]
    SEGS["Foot" + sx] = [(M(A_, s), M((0.135, 0.03, 0.15), s)), (M((0.13, 0.04, -0.03), s), M(A_, s))]
BIDX = {b[0]: i for i, b in enumerate(BONES)}
BONEINFO = {n: {"idx": BIDX[n], "segs": SEGS[n]} for n in BIDX}

# ---------------- partes ----------------
def hairline(p):
    z = p[:, 2]
    hl = 1.668 - 0.16 * np.clip((0.12 - z) / 0.28, 0, 1)
    return hl - p[:, 1]

def decal(base, region, off=0.0025, thick=0.0028, color=NAVY, k=0.0, lo=None, hi=None):
    """Faixa fina colada na superfície de 'base' (um Prim ou função) dentro de 'region'."""
    bf = base.eval if hasattr(base, "eval") else base
    rf = region.dist if hasattr(region, "dist") else region
    if lo is None:
        lo, hi = (region.bbox() if hasattr(region, "bbox") else base.bbox())
    return Func(lambda p: np.maximum(np.abs(bf(p) - off) - thick, rf(p)), np.array(lo) - 0.01, np.array(hi) + 0.01, color=color, k=k)

CRANIUM = Ellipsoid((0, 1.60, -0.005), (0.14, 0.155, 0.145))
JAW = Ellipsoid((0, 1.485, 0.035), (0.127, 0.09, 0.102))
EYE_C = 0.05; EYE_Y = 1.587; EYE_Z = 0.107; EYE_R = 0.035

def face_prims():
    P = []
    P.append(Ellipsoid((0, 1.60, -0.005), (0.14, 0.155, 0.145), color=SKIN, k=0))
    P.append(Ellipsoid((0, 1.485, 0.035), (0.127, 0.09, 0.102), color=SKIN, k=0.045))
    for s in (1, -1):
        P.append(Ellipsoid((0.073 * s, 1.517, 0.078), (0.068, 0.06, 0.062), color=SKIN, k=0.03))
    P.append(Ellipsoid((0, 1.447, 0.074), (0.058, 0.042, 0.048), color=SKIN, k=0.03))
    P.append(Ellipsoid((0, 1.452, 0.02), (0.10, 0.05, 0.085), color=SKIN, k=0.04))
    P.append(Cone((0, 1.26, -0.012), (0, 1.47, -0.012), 0.072, 0.07, color=SKIN, k=0.04))
    P.append(Ellipsoid((0, 1.622, 0.1), (0.112, 0.028, 0.045), color=SKIN, k=0.02))
    P.append(Cone((0, 1.592, 0.128), (0, 1.552, 0.148), 0.012, 0.019, color=SKIN, k=0.012))
    P.append(Ellipsoid((0, 1.541, 0.147), (0.032, 0.032, 0.032), color=SKIN, k=0.014))
    for s in (1, -1):
        P.append(Sphere((0.025 * s, 1.530, 0.137), 0.018, color=SKIN, k=0.01))
        P.append(Sphere((0.014 * s, 1.523, 0.152), 0.006, color=SKIN_D, op="sub", k=0.004))
        P.append(Ellipsoid((0.141 * s, 1.565, 0.0), (0.02, 0.04, 0.031), color=SKIN, k=0.012))
        P.append(Sphere((0.154 * s, 1.565, 0.006), 0.016, color=SKIN_D, op="sub", k=0.004))
        P.append(Sphere((EYE_C * s, EYE_Y, EYE_Z), EYE_R + 0.0035, color=SKIN, op="sub", k=0.006))
        P.append(Ellipsoid((EYE_C * s, EYE_Y + 0.036, EYE_Z), (EYE_R + 0.007, 0.015, EYE_R + 0.002), color=SKIN, k=0.006))
        P.append(Ellipsoid((EYE_C * s, EYE_Y - 0.034, EYE_Z + 0.002), (EYE_R + 0.002, 0.009, EYE_R - 0.004), color=SKIN, k=0.006))
    # sorriso fechado (estilo Pixar): sulco fino e curvo, cantos para cima + covinhas
    pts = []
    for x in np.linspace(-0.05, 0.05, 13):
        u = x / 0.05
        pts.append((x, 1.476 + 0.016 * u * u, 0.138 - 0.022 * u * u))
    P.append(Ellipsoid((0, 1.462, 0.132), (0.026, 0.007, 0.009), color=SKIN, k=0.007, bias=0.001))
    return P

def head_part():
    return Part("head", face_prims(), 0.0024, ["Head", "Neck"], 12000)

def teeth_part():
    return Part("teeth", [Ellipsoid((0, 1.4905, 0.127), (0.036, 0.0068, 0.0095), color=TEETH)], 0.0012, ["Head"], 400)

def brows_part():
    P = []
    for s in (1, -1):
        for a, b, ra, rb in [((0.02 * s, 1.645, 0.146), (0.052 * s, 1.655, 0.14), 0.011, 0.011), ((0.052 * s, 1.655, 0.14), (0.089 * s, 1.645, 0.124), 0.011, 0.007)]:
            c = Cone(a, b, ra, rb, color=BROW, k=0.004); c.noise = 0.0012; c.noise_freq = 500; P.append(c)
    return Part("brows", P, 0.0016, ["Head"], 1600)

def beard_part():
    P = []
    goatee = Func(lambda p: np.maximum(np.abs(JAW.dist(p) - 0.003) - 0.0045,
                                        Ellipsoid((0, 1.428, 0.11), (0.03, 0.02, 0.07)).dist(p)),
                  (-0.08, 1.38, 0.0), (0.08, 1.53, 0.2), color=BEARD, k=0)
    goatee.noise = 0.0018; goatee.noise_freq = 320; P.append(goatee)
    mpts = [(-0.036, 1.503, 0.133), (-0.014, 1.512, 0.146), (0.014, 1.512, 0.146), (0.036, 1.503, 0.133)]
    for a, b in zip(mpts[:-1], mpts[1:]):
        c = Cone(a, b, 0.0034, 0.0034, color=BEARD, k=0.003); c.noise = 0.0008; c.noise_freq = 380; P.append(c)
    return Part("beard", P, 0.0016, ["Head"], 3000)

def stubble_part():
    """Barba rala: casca fina e escura nas laterais da mandíbula (some sob o cavanhaque)."""
    st = Func(lambda p: np.maximum(np.maximum(np.abs(JAW.dist(p) - 0.0012) - 0.0009, p[:, 1] - 1.51 + 0.04 * np.clip(p[:, 2] - 0.06, 0, 1)),
                                   np.maximum(-p[:, 2] - 0.02, 1.415 - p[:, 1])),
              (-0.15, 1.38, -0.08), (0.15, 1.53, 0.16), color=STUB)
    return Part("stubble", [st], 0.0018, ["Head", "Neck"], 2500)

def hair_part():
    P = []
    cap = Ellipsoid((0, 1.618, -0.016), (0.147, 0.151, 0.152), color=HAIR, k=0)
    cap.clip = hairline; cap.noise = 0.002; cap.noise_freq = 200; P.append(cap)
    rng = np.random.default_rng(11)
    c0 = np.array([0, 1.618, -0.016]); rr = np.array([0.147, 0.151, 0.152])
    n_ok = 0
    while n_ok < 650:
        v = rng.normal(size=3); v /= np.linalg.norm(v)
        p = c0 + v * rr
        if hairline(p[None])[0] > -0.004:
            continue
        top = np.clip((p[1] - 1.655) / 0.1, 0, 1) ** 0.8
        front = np.clip((p[2] - 0.0) / 0.12, 0, 1)
        r = 0.009 + 0.008 * top + rng.uniform(0, 0.004)
        off = 0.003 + rng.uniform(0, 0.006) + 0.042 * top * (1 - 0.25 * front)
        q = c0 + v * (rr + off)
        P.append(Sphere(q, r, color=HAIR, k=0.005)); n_ok += 1
    # preenchimento do volume de cima
    fill = Ellipsoid((0, 1.655, -0.01), (0.15, 0.142, 0.158), color=HAIR, k=0.01)
    fill.clip = lambda p: hairline(p) + 0.03 * np.clip((p[:, 1] - 1.6) / 0.1, 0, 1) - 0.012
    P.append(fill)
    return Part("hair", P, 0.0021, ["Head"], 8000)

SHIRT_PRIMS = []
def shirt_prims():
    P = []
    P.append(Ellipsoid((0, 1.17, 0), (0.235, 0.17, 0.15), color=SHIRT, k=0))
    P.append(Ellipsoid((0, 0.99, 0.035), (0.235, 0.2, 0.185), color=SHIRT, k=0.08))
    P.append(Cone((-0.19, 1.28, -0.005), (0.19, 1.28, -0.005), 0.075, 0.075, color=SHIRT, k=0.06))
    P.append(Ellipsoid((0, 0.845, 0.015), (0.228, 0.09, 0.172), color=SHIRT, k=0.05))
    for s in (1, -1):
        S = M(S_, s); E = M(E_, s); SL = S + 0.45 * (E - S)
        P.append(Cone(S, SL, 0.082, 0.071, color=SHIRT, k=0.03))
    return P

def shirt_field(p):
    return Part("tmp", shirt_prims(), 0.01, [], 0).field(p)

def torso_part():
    return Part("shirt", shirt_prims(), 0.0055, ["Hips", "Spine", "Chest", "Neck", "UpperArm_L", "UpperArm_R"], 7000)

def collar_part():
    P = [Torus((0, 1.345, 0.008), (0, 1, 0.38), 0.083, 0.019, color=NAVY, k=0)]
    for s in (1, -1):
        rot = rot_axis((0, 0, 1), -0.9 * s) @ rot_axis((1, 0, 0), 0.5)
        P.append(Ellipsoid((0.042 * s, 1.31, 0.118), (0.034, 0.03, 0.008), rot=rot, color=NAVY, k=0.005))
    # tira branca na borda da gola
    P.append(decal(P[0], lambda p: np.abs(p[:, 1] - 1.33 - 0.38 * (p[:, 2] - 0.008) * 0) - 100, off=0.0, thick=0.0, color=NAVY))
    P.pop()
    # carcela (placket) azul-marinho + botões
    P.append(decal(shirt_field, RoundBox((0, 1.262, 0.16), (0.021, 0.062, 0.06), 0.002), off=0.0, thick=0.003, color=NAVY))
    return Part("collar", P, 0.0022, ["Chest", "Neck", "Spine"], 2500)

def stripes_part():
    P = []
    for s in (1, -1):
        S = M(S_, s); E = M(E_, s); ax = (E - S) / np.linalg.norm(E - S)
        for f in (0.37, 0.415):
            c = S + f * (E - S)
            P.append(decal(shirt_field, lambda p, c=c, ax=ax: np.abs((p - c) @ ax) - 0.0065, off=0.0, thick=0.0025, color=NAVY, lo=c - 0.1, hi=c + 0.1))
    # logo veleiro (peito esquerdo)
    P.append(decal(shirt_field, lambda p: np.maximum(np.abs(p[:, 0] - 0.108) - 0.004 + (p[:, 1] - 1.212) * 0.25, np.abs(p[:, 1] - 1.228) - 0.014), off=0.0, thick=0.0022, color=NAVY, lo=(0.06, 1.18, 0.08), hi=(0.16, 1.27, 0.2)))
    P.append(decal(shirt_field, lambda p: np.maximum(np.abs(p[:, 0] - 0.108) - 0.012, np.abs(p[:, 1] - 1.209) - 0.003), off=0.0, thick=0.0022, color=NAVY, lo=(0.06, 1.18, 0.08), hi=(0.16, 1.27, 0.2)))
    return Part("stripes", P, 0.0016, ["Chest", "UpperArm_L", "UpperArm_R"], 3000)

def buttons_part():
    return Part("buttons", [Sphere((0, y, 0.163 + 0.002 * (1.29 - y)), 0.0055, color=WHITE) for y in (1.292, 1.252)], 0.0012, ["Chest"], 300)

def shorts_part():
    P = [Ellipsoid((0, 0.735, 0.0), (0.215, 0.11, 0.16), color=SHORTS, k=0)]
    for s in (1, -1):
        P.append(Cone((0.112 * s, 0.75, 0.0), (0.13 * s, 0.43, 0.015), 0.112, 0.098, color=SHORTS, k=0.04))
    return Part("shorts", P, 0.0045, ["Hips", "Spine", "UpperLeg_L", "UpperLeg_R"], 4000)

def pockets_part():
    P = []
    for s in (1, -1):
        P.append(Ellipsoid((0.222 * s, 0.575, 0.0), (0.026, 0.076, 0.066), color=POCKET, k=0))
        P.append(RoundBox((0.238 * s, 0.636, 0.0), (0.012, 0.009, 0.07), 0.004, color=POCKET, k=0.004))
    return Part("pockets", P, 0.0025, ["UpperLeg_L", "UpperLeg_R", "Hips"], 2000)

def arm_part(s):
    sx = "_L" if s > 0 else "_R"
    S = M(S_, s); E = M(E_, s); W = M(W_, s)
    P = [Cone(S + np.array([-0.015 * s, -0.005, 0]), E, 0.06, 0.048, color=SKIN, k=0),
         Sphere(E, 0.047, color=SKIN, k=0.02),
         Cone(E, W, 0.05, 0.036, color=SKIN, k=0.02),
         Ellipsoid(E * 0.62 + W * 0.38, (0.046, 0.06, 0.046), color=SKIN, k=0.03)]
    return Part("arm" + sx, P, 0.004, ["UpperArm" + sx, "LowerArm" + sx, "Hand" + sx], 2000)

def hand_part(s):
    sx = "_L" if s > 0 else "_R"
    d, side, n, H, R = hand_frame(s)
    fingers, thumb = finger_geom(s)
    P = [Cone(H(-0.035, 0, 0), H(0.015, 0, 0), 0.036, 0.034, color=SKIN, k=0),
         Ellipsoid(H(0.048, 0.0, 0.0), (0.05, 0.043, 0.023), rot=R, color=SKIN, k=0.02),
         Ellipsoid(H(0.035, 0.022, 0.012), (0.03, 0.022, 0.018), rot=R, color=SKIN, k=0.015)]
    for (b, m, t), r in zip(fingers, [0.0108, 0.0112, 0.0106, 0.0095]):
        P.append(Cone(b, m, r, r * 0.95, color=SKIN, k=0.006))
        P.append(Cone(m, t, r * 0.95, r * 0.85, color=SKIN, k=0.004))
    P.append(Cone(thumb[0], thumb[1], 0.0135, 0.0118, color=SKIN, k=0.008))
    P.append(Cone(thumb[1], thumb[2], 0.0118, 0.0098, color=SKIN, k=0.004))
    return Part("hand" + sx, P, 0.0019, ["LowerArm" + sx, "Hand" + sx, "Thumb" + sx, "Fingers1" + sx, "Fingers2" + sx], 3200)

def watch_part(s):
    sx = "_L" if s > 0 else "_R"
    d, side, n, H, R = hand_frame(s)
    if s > 0:   # relógio preto no pulso esquerdo
        P = [Torus(H(-0.022, 0, 0), d, 0.036, 0.0085, color=BLACK, k=0),
             RoundBox(H(-0.022, 0, -0.04), (0.012, 0.016, 0.006), 0.004, rot=R, color=BLACK, k=0.003),
             RoundBox(H(-0.022, 0, -0.0475), (0.0085, 0.0115, 0.0015), 0.002, rot=R, color=WATCHF, op="paint")]
    else:       # pulseira preta no direito
        P = [Torus(H(-0.024, 0, 0), d, 0.0355, 0.0065, color=BLACK, k=0)]
    return Part("watch" + sx, P, 0.0015, ["LowerArm" + sx, "Hand" + sx], 1200)

def leg_part(s):
    sx = "_L" if s > 0 else "_R"
    K = M(K_, s); A = M(A_, s)
    P = [Cone(M((0.112, 0.64, 0.0), s), K, 0.086, 0.069, color=SKIN, k=0),
         Cone(K, A, 0.068, 0.045, color=SKIN, k=0.02),
         Ellipsoid(M((0.132, 0.31, -0.022), s), (0.062, 0.095, 0.066), color=SKIN, k=0.04),
         Sphere(A, 0.047, color=SKIN, k=0.025),
         Ellipsoid(M((0.132, 0.045, 0.058), s), (0.052, 0.04, 0.104), color=SKIN, k=0.03),
         Sphere(M((0.13, 0.046, -0.025), s), 0.042, color=SKIN, k=0.02)]
    for x, z, r in [(0.112, 0.153, 0.02), (0.135, 0.149, 0.016), (0.149, 0.141, 0.015), (0.161, 0.13, 0.014), (0.17, 0.115, 0.013)]:
        P.append(Sphere(M((x, 0.032, z), s), r, color=SKIN, k=0.008))
    return Part("leg" + sx, P, 0.0034, ["UpperLeg" + sx, "LowerLeg" + sx, "Foot" + sx], 3600)

def sandal_part(s):
    sx = "_L" if s > 0 else "_R"
    c = M((0.136, 0.011, 0.058), s)
    P = [RoundBox(c, (0.056, 0.006, 0.128), 0.006, color=BLACK, k=0)]
    ec = M((0.136, 0.034, 0.078), s)
    def strap(p, ec=ec):
        e = Ellipsoid(ec, (0.068, 0.06, 0.072)).dist(p)
        shell = np.abs(e) - 0.0075
        slab = np.maximum(0.032 - p[:, 2], p[:, 2] - 0.128)
        return np.maximum(np.maximum(shell, slab), 0.016 - p[:, 1])
    P.append(Func(strap, ec - 0.09, ec + 0.09, color=BLACK, k=0.004))
    P.append(RoundBox(M((0.136, 0.094, 0.08), s), (0.032, 0.012, 0.012), 0.002, color=WHITE, op="paint"))
    return Part("sandal" + sx, P, 0.0026, ["Foot" + sx], 1800)

def eye_mesh(s):
    """Globo ocular de alta resolução; a íris/pupila/brilho são desenhados por
    pixel no shader (shaders/eye.gdshader) a partir do UV, então ficam nítidos."""
    c = np.array([EYE_C * s, EYE_Y, EYE_Z]); r = EYE_R
    fwd = np.array([0.08 * s, 0.02, 1.0]); fwd /= np.linalg.norm(fwd)
    right = np.cross(np.array([0.0, 1.0, 0.0]), fwd); right /= np.linalg.norm(right)
    up = np.cross(fwd, right)
    nu, nv = 40, 28
    V, N, C, UV, F = [], [], [], [], []
    for i in range(nv + 1):
        th = math.pi * i / nv
        for j in range(nu):
            ph = 2 * math.pi * j / nu
            nn = np.array([math.sin(th) * math.cos(ph), math.cos(th), math.sin(th) * math.sin(ph)])
            V.append(c + nn * r); N.append(nn); C.append((1.0, 1.0, 1.0))
            if nn @ fwd > 0:
                UV.append((0.5 + 0.5 * (nn @ right), 0.5 - 0.5 * (nn @ up)))
            else:
                UV.append((0.5 + 0.5 * np.sign(nn @ right + 1e-6), 0.5))
    for i in range(nv):
        for j in range(nu):
            a = i * nu + j; b = i * nu + (j + 1) % nu; c2 = a + nu; d2 = b + nu
            F.append((a, c2, b)); F.append((b, c2, d2))
    return np.array(V), np.array(F, dtype=np.uint32), np.array(N), np.array(C), np.array(UV)

def mouth_mesh(head):
    """Sorriso: curva com cantos para cima, projetada na pele e afastada 1 mm."""
    def fld(p): return head.field(p)
    def grad(p, e=1e-4):
        g = np.zeros_like(p)
        for k in range(3):
            d = np.zeros(3); d[k] = e
            g[:, k] = (fld(p + d) - fld(p - d)) / (2 * e)
        return g / (np.linalg.norm(g, axis=1, keepdims=True) + 1e-9)
    xs = np.linspace(-0.04, 0.04, 25)
    u = xs / 0.04
    C = np.c_[xs, 1.467 + 0.004 * u * u + 0.006 * u ** 6, np.full_like(xs, 0.2)]
    for _ in range(40):   # marcha em -Z (raio frontal), sem escorregar para o nariz
        C[:, 2] = C[:, 2] - np.clip(fld(C), -0.01, 0.01)
    N0 = grad(C)
    C = C + N0 * 0.0012
    rad = 0.0034 * (1.0 - 0.45 * u ** 4)
    ring = 8
    V, Nn, F = [], [], []
    for i in range(len(C)):
        t = C[min(i + 1, len(C) - 1)] - C[max(i - 1, 0)]; t /= np.linalg.norm(t)
        a = N0[i] - t * (N0[i] @ t); a /= np.linalg.norm(a); b = np.cross(t, a)
        for k in range(ring):
            ang = 2 * math.pi * k / ring
            d = a * math.cos(ang) + b * math.sin(ang)
            V.append(C[i] + d * rad[i] * np.array([1, 1, 0.5])); Nn.append(d)
    for i in range(len(C) - 1):
        for k in range(ring):
            a0 = i * ring + k; a1 = i * ring + (k + 1) % ring; b0 = a0 + ring; b1 = a1 + ring
            F.append((a0, b0, a1)); F.append((a1, b0, b1))
    V = np.array(V); F = np.array(F, dtype=np.uint32); Nn = np.array(Nn)
    tri = V[F]; fn = np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0])
    if (fn * Nn[F].mean(axis=1)).sum() < 0: F = F[:, ::-1].copy()
    col = np.tile(np.array(srgb((0.36, 0.13, 0.12))), (len(V), 1))
    return V, F, Nn, col

# ---------------- animações ----------------
def qaxis(axis, deg):
    a = np.array(axis, dtype=float); a /= np.linalg.norm(a); h = math.radians(deg) / 2
    return np.array([*(a * math.sin(h)), math.cos(h)])

def qmul(a, b):
    x1, y1, z1, w1 = a; x2, y2, z2, w2 = b
    return np.array([w1*x2 + x1*w2 + y1*z2 - z1*y2, w1*y2 - x1*z2 + y1*w2 + z1*x2, w1*z2 + x1*y2 - y1*x2 + z1*w2, w1*w2 - x1*x2 - y1*y2 - z1*z2])

def eul(x=0, y=0, z=0):
    return qmul(qaxis((0, 0, 1), z), qmul(qaxis((0, 1, 0), y), qaxis((1, 0, 0), x)))

CURL = {}
for s, sx in ((1, "_L"), (-1, "_R")):
    d, side, n, H, R = hand_frame(s)
    CURL[sx] = np.cross(d, n)
    CURL["t" + sx] = d

def pose(t, fn):
    """fn(t) -> dict bone->(x,y,z) em convenção do lado esquerdo; '_R' espelha y,z. Chaves 'curl_L' etc."""
    raw = fn(t)
    out = {}
    hips = raw.pop("hips_pos", (0, 0.86, 0))
    for k, v in raw.items():
        if k.startswith("curl"):
            sx = k[-2:]; c1, c2, th = v
            out["Fingers1" + sx] = qaxis(CURL[sx], c1); out["Fingers2" + sx] = qaxis(CURL[sx], c2)
            out["Thumb" + sx] = qaxis(CURL[sx], th)
            continue
        x, y, z = v
        if k.endswith("_R"):
            y, z = -y, -z
        out[k] = eul(x, y, z)
    return out, hips

def both(d, name, x=0, y=0, z=0, rx=None, ry=None, rz=None):
    d[name + "_L"] = (x, y, z)
    d[name + "_R"] = (x if rx is None else rx, y if ry is None else ry, z if rz is None else rz)

TAU = 2 * math.pi
def a_idle(t):
    p = TAU * t; b = math.sin(p)
    d = {"Spine": (1.5 * b, 0, 0), "Chest": (2 * b, 0, 0), "Head": (-1.5 * b, 6 * math.sin(p * 0.5 + 0.4), 1.5 * math.sin(p * 0.5)),
         "hips_pos": (0, 0.86 - 0.004 * (1 + b) * 0.5, 0), "Neck": (0, 0, 0)}
    both(d, "UpperArm", 3 * b, 0, -9 - 1.5 * b); both(d, "LowerArm", -14 - 2 * b, 0, 0)
    both(d, "Hand", 0, 0, 0); d["curl_L"] = (12, 10, 4); d["curl_R"] = (12, 10, 4)
    both(d, "UpperLeg", 0, 0, 1); both(d, "LowerLeg", 2, 0, 0); both(d, "Foot", -2, 0, 0)
    return d

def locomotion(t, amp_leg, knee, amp_arm, elbow, lean, bob, base, twist):
    p = TAU * t; d = {}
    sL = math.sin(p); sR = -sL
    d["UpperLeg_L"] = (-amp_leg * sL, 0, 1); d["UpperLeg_R"] = (-amp_leg * sR, 0, 1)
    kL = 6 + knee * max(0.0, math.cos(p)) ** 1.4; kR = 6 + knee * max(0.0, math.cos(p + math.pi)) ** 1.4
    d["LowerLeg_L"] = (kL, 0, 0); d["LowerLeg_R"] = (kR, 0, 0)
    d["Foot_L"] = (-0.45 * kL + 0.3 * amp_leg * sL * 0.5, 0, 0); d["Foot_R"] = (-0.45 * kR + 0.3 * amp_leg * sR * 0.5, 0, 0)
    d["UpperArm_L"] = (amp_arm * sL, 0, -8); d["UpperArm_R"] = (amp_arm * sR, 0, -8)
    d["LowerArm_L"] = (-elbow - 10 * max(0, -sL), 0, 0); d["LowerArm_R"] = (-elbow - 10 * max(0, -sR), 0, 0)
    d["Hips"] = (lean * 0.3, twist * sL, 2.5 * math.cos(p))
    d["Spine"] = (lean * 0.5, -twist * 0.5 * sL, 0); d["Chest"] = (lean * 0.4, -twist * 0.6 * sL, -1.5 * math.cos(p))
    d["Head"] = (-lean * 0.8, twist * 0.3 * sL, 0)
    d["hips_pos"] = (0, base - bob * abs(math.sin(p)) + bob * 0.5, 0)
    d["curl_L"] = (25, 25, 8); d["curl_R"] = (25, 25, 8)
    return d

def a_walk(t): return locomotion(t, 27, 42, 20, 14, 3, 0.025, 0.86, 6)
def a_run(t):
    d = locomotion(t, 48, 88, 42, 70, 14, 0.045, 0.84, 9); d["curl_L"] = (70, 80, 30); d["curl_R"] = (70, 80, 30); return d

def a_jump(t):
    c = math.sin(min(t / 0.45, 1) * math.pi) if t < 0.45 else 0
    u = max(0, (t - 0.4) / 0.6)
    d = {"hips_pos": (0, 0.86 - 0.09 * c + 0.03 * u, 0), "Spine": (14 * c - 4 * u, 0, 0), "Head": (-8 * c, 0, 0)}
    both(d, "UpperLeg", -38 * c - 10 * u, 0, 2); both(d, "LowerLeg", 62 * c + 20 * u, 0, 0); both(d, "Foot", -24 * c + 15 * u, 0, 0)
    both(d, "UpperArm", 25 * c - 70 * u, 0, -6 + 10 * u); both(d, "LowerArm", -20 - 20 * u, 0, 0)
    d["curl_L"] = (30, 30, 10); d["curl_R"] = (30, 30, 10)
    return d

def a_fall(t):
    p = TAU * t; d = {"Spine": (-4, 0, 0), "Head": (-6, 0, 0), "hips_pos": (0, 0.86, 0)}
    d["UpperArm_L"] = (-10 + 8 * math.sin(p), 0, 55 + 10 * math.sin(p)); d["UpperArm_R"] = (-10 - 8 * math.sin(p), 0, 55 + 10 * math.cos(p))
    both(d, "LowerArm", -25, 0, 0)
    d["UpperLeg_L"] = (-30 + 6 * math.sin(p), 0, 4); d["UpperLeg_R"] = (8 - 6 * math.sin(p), 0, 4)
    d["LowerLeg_L"] = (45, 0, 0); d["LowerLeg_R"] = (25, 0, 0); both(d, "Foot", -10, 0, 0)
    d["curl_L"] = (5, 5, 0); d["curl_R"] = (5, 5, 0)
    return d

def a_land(t):
    t = min(max(t, 0.0), 1.0)
    c = math.sin(t * math.pi) * (1 - t) ** 0.3
    d = {"hips_pos": (0, 0.86 - 0.12 * c, 0), "Spine": (18 * c, 0, 0), "Head": (-10 * c, 0, 0)}
    both(d, "UpperLeg", -45 * c, 0, 2); both(d, "LowerLeg", 80 * c, 0, 0); both(d, "Foot", -35 * c, 0, 0)
    both(d, "UpperArm", -20 * c, 0, -8 + 25 * c); both(d, "LowerArm", -20, 0, 0)
    d["curl_L"] = (20, 20, 5); d["curl_R"] = (20, 20, 5)
    return d

def a_swim(t):
    p = TAU * t; d = {"Hips": (55, 0, 0), "Spine": (5, 0, 0), "Head": (-55, 0, 0), "hips_pos": (0, 0.86, 0)}
    for sx, ph in (("_L", 0), ("_R", math.pi)):
        q = p + ph
        d["UpperArm" + sx] = (-95 + 40 * math.sin(q), 0, 25 + 20 * math.cos(q))
        d["LowerArm" + sx] = (-30 - 25 * max(0, math.cos(q)), 0, 0)
        d["UpperLeg" + sx] = (18 * math.sin(2 * q), 0, 4); d["LowerLeg" + sx] = (20 + 15 * max(0, math.sin(2 * q)), 0, 0)
        d["Foot" + sx] = (30, 0, 0)
    d["curl_L"] = (8, 8, 0); d["curl_R"] = (8, 8, 0)
    return d

def a_climb(t):
    p = TAU * t; d = {"Spine": (6, 0, 0), "Head": (-18, 0, 0), "hips_pos": (0, 0.86 + 0.02 * math.sin(2 * p), 0)}
    for sx, ph in (("_L", 0), ("_R", math.pi)):
        q = p + ph
        d["UpperArm" + sx] = (-150 + 28 * math.sin(q), 0, 12)
        d["LowerArm" + sx] = (-35 - 35 * max(0, -math.sin(q)), 0, 0)
        d["UpperLeg" + sx] = (-45 - 28 * math.sin(q), 0, 6); d["LowerLeg" + sx] = (65 + 25 * math.sin(q), 0, 0)
        d["Foot" + sx] = (-15, 0, 0)
    d["curl_L"] = (55, 60, 20); d["curl_R"] = (55, 60, 20)
    return d

def a_wave(t):
    p = TAU * t; d = a_idle(t)
    d["UpperArm_R"] = (-15, 0, 150); d["LowerArm_R"] = (-25, 0, 35 * math.sin(2 * p) - 10)
    d["Hand_R"] = (0, 0, 10 * math.sin(2 * p)); d["curl_R"] = (0, 0, -10)
    d["Head"] = (-3, -8, 4); d["Chest"] = (0, -5, 3)
    return d

def a_thumbs(t):
    p = TAU * t; b = 0.5 + 0.5 * math.sin(p * 2)
    d = {"Spine": (2 * b, 0, 0), "Head": (-4 * b, 0, 3 * math.sin(p)), "hips_pos": (0, 0.86 - 0.008 * b, 0)}
    both(d, "UpperArm", -18, 0, -16); both(d, "LowerArm", -92 + 6 * b, 0, 0); both(d, "Hand", 0, 0, 0)
    d["curl_L"] = (95, 100, -18); d["curl_R"] = (95, 100, -18)
    both(d, "UpperLeg", 0, 0, 2)
    return d

def a_sit(t):
    p = TAU * t
    d = {"hips_pos": (0, 0.45, 0), "Spine": (8, 14 * math.sin(p), 0), "Chest": (4, 10 * math.sin(p), 0), "Head": (-8, -12 * math.sin(p), 0)}
    both(d, "UpperLeg", -84, 0, 6); both(d, "LowerLeg", 82, 0, 0); both(d, "Foot", -5, 0, 0)
    d["UpperArm_L"] = (-55 + 22 * math.sin(p), 0, -6); d["UpperArm_R"] = (-55 - 22 * math.sin(p), 0, -6)
    d["LowerArm_L"] = (-45 - 15 * math.cos(p), 0, 0); d["LowerArm_R"] = (-45 + 15 * math.cos(p), 0, 0)
    d["curl_L"] = (80, 85, 30); d["curl_R"] = (80, 85, 30)
    return d

def a_talk(t):
    p = TAU * t; d = a_idle(t)
    d["UpperArm_L"] = (-20 - 10 * math.sin(p), 0, -6); d["LowerArm_L"] = (-55 - 15 * math.sin(p * 2), 0, 0)
    d["Head"] = (-3 + 3 * math.sin(p * 3), 8 * math.sin(p), 0)
    d["curl_L"] = (10, 10, 0)
    return d

CLIPS = {"idle": (a_idle, 2.4), "walk": (a_walk, 1.0), "run": (a_run, 0.62), "jump": (a_jump, 0.45),
         "fall": (a_fall, 0.7), "land": (a_land, 0.4), "swim": (a_swim, 1.3), "climb": (a_climb, 1.1),
         "wave": (a_wave, 1.6), "thumbs_up": (a_thumbs, 1.6), "sit_paddle": (a_sit, 1.6), "talk": (a_talk, 2.0)}

def bake_clips():
    out = {}
    for name, (fn, dur) in CLIPS.items():
        n = max(2, int(round(dur * 30)) + 1)
        times = [dur * i / (n - 1) for i in range(n)]
        rots = {i: [] for i in range(len(BONES))}
        hips_t = []
        for tt in times:
            q, hp = pose(tt / dur, fn)
            for i, (bn, _, _) in enumerate(BONES):
                rots[i].append(q.get(bn, np.array([0, 0, 0, 1.0])))
            hips_t.append(hp)
        out[name] = (times, rots, hips_t)
    return out

# ---------------- montagem ----------------
def build(path):
    parts = [head_part(), brows_part(), beard_part(), hair_part(), torso_part(), collar_part(),
             stripes_part(), buttons_part(), shorts_part(), pockets_part()] + [f(s) for s in (1, -1) for f in (arm_part, hand_part, watch_part, leg_part, sandal_part)]
    POS, NRM, COL, J, W, IDX, UVS = [], [], [], [], [], [], []
    base = 0
    sig = {"head": 0.02, "shirt": 0.03, "shorts": 0.03, "collar": 0.03, "stripes": 0.03, "pockets": 0.03, "arm": 0.03, "hand": 0.006, "watch": 0.01, "leg": 0.035, "sandal": 0.05}
    for part in parts:
        cache = f"/tmp/cg_cache_{part.name}.npz"
        import os
        if os.environ.get("CG_CACHE") and os.path.exists(cache):
            z = np.load(cache); v, f, n = z["v"], z["f"], z["n"]
        else:
            v, f, n = extract(part); np.savez(cache, v=v, f=f, n=n)
        # garante normais para fora (winding)
        tri = v[f]; fn = np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0])
        if (fn * n[f].mean(axis=1)).sum() < 0:
            f = f[:, ::-1].copy()
        col = part.colors(v, n)
        ao = bake_ao(part, v, n)
        col = col * ((0.78 + 0.22 * ao[:, None]) if part.name == "head" else (0.55 + 0.45 * ao[:, None]))
        key = part.name.rstrip("_LR").replace("_", "")
        key = "".join(ch for ch in part.name.split("_")[0])
        j, w = skin_weights(v, BONEINFO, part.bones_allowed, sig.get(key, 0.03))
        POS.append(v); NRM.append(n); COL.append(np.c_[col, ao]); J.append(j); W.append(w); IDX.append(f + base); UVS.append(np.zeros((len(v), 2))); base += len(v)
    EYE_IDX = []
    for s in (1, -1):
        v, f, n, c, uv = eye_mesh(s)
        tri = v[f]; fn = np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0])
        if (fn * n[f].mean(axis=1)).sum() < 0:
            f = f[:, ::-1].copy()
        POS.append(v); NRM.append(n); COL.append(np.c_[c, np.ones(len(v))])
        J.append(np.tile(np.array([BIDX["Head"], 0, 0, 0], dtype=np.uint16), (len(v), 1)))
        W.append(np.tile(np.array([1, 0, 0, 0], dtype=np.float32), (len(v), 1))); EYE_IDX.append(f + base); UVS.append(uv); base += len(v)
    # boca: tubo analítico projetado na superfície do rosto (nítido, sem depender da resolução)
    head = parts[0]
    v, f, n, c = mouth_mesh(head)
    POS.append(v); NRM.append(n); COL.append(np.c_[c, np.ones(len(v))])
    J.append(np.tile(np.array([BIDX["Head"], 0, 0, 0], dtype=np.uint16), (len(v), 1)))
    W.append(np.tile(np.array([1, 0, 0, 0], dtype=np.float32), (len(v), 1))); IDX.append(f + base); UVS.append(np.zeros((len(v), 2))); base += len(v)
    mesh = {"pos": np.vstack(POS), "nrm": np.vstack(NRM), "col": np.vstack(COL), "joints": np.vstack(J), "weights": np.vstack(W), "idx": np.vstack(IDX),
            "uv": np.vstack(UVS), "eye_idx": np.vstack(EYE_IDX)}
    print("total:", len(mesh["pos"]), "verts", len(mesh["idx"]) + len(mesh["eye_idx"]), "tris")
    skel = [(b[0], b[1], b[2]) for b in BONES]
    write_glb(path, "Sander", skel, mesh, bake_clips())
    np.savez_compressed(path.replace(".glb", "_preview.npz"), **mesh)
    print("ok ->", path)

if __name__ == "__main__":
    build(sys.argv[1] if len(sys.argv) > 1 else "../../assets/characters/sander_hd.glb")
