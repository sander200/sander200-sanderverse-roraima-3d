"""Malha + pele + animação -> .glb (glTF 2.0 binário) pronto para o Godot."""
import json, struct
import numpy as np
from skimage.measure import marching_cubes
import fast_simplification

def extract(part, verbose=True):
    lo, hi = part.bounds()
    r = part.res
    xs = np.arange(lo[0], hi[0] + r, r); ys = np.arange(lo[1], hi[1] + r, r); zs = np.arange(lo[2], hi[2] + r, r)
    X, Y, Z = np.meshgrid(xs, ys, zs, indexing="ij")
    P = np.stack([X.ravel(), Y.ravel(), Z.ravel()], axis=1)
    F = np.empty(len(P))
    step = 2_000_000
    for i in range(0, len(P), step):
        F[i:i + step] = part.field(P[i:i + step])
    F = F.reshape(X.shape)
    verts, faces, _, _ = marching_cubes(F, 0.0, spacing=(r, r, r))
    verts = verts + lo
    faces = faces[:, ::-1].copy()  # winding anti-horária (glTF) com normal para fora
    n0 = len(faces)
    if part.tris and len(faces) > part.tris:
        red = 1 - part.tris / len(faces)
        verts, faces = fast_simplification.simplify(verts.astype(np.float32), faces.astype(np.int32), red, agg=6)
        verts = verts.astype(np.float64)
    # projeta de volta à superfície (1 passo de Newton) e calcula normais pelo gradiente
    for _ in range(2):
        d = part.field(verts); g = gradient(part, verts)
        verts = verts - g * d[:, None]
    nrm = gradient(part, verts)
    if verbose:
        print(f"  {part.name}: {n0} -> {len(faces)} tris, {len(verts)} verts")
    return verts, faces.astype(np.uint32), nrm

def gradient(part, p, e=1e-3):
    g = np.zeros_like(p)
    for i in range(3):
        d = np.zeros(3); d[i] = e
        g[:, i] = part.field(p + d) - part.field(p - d)
    n = np.linalg.norm(g, axis=1, keepdims=True)
    return g / np.maximum(n, 1e-9)

def bake_ao(part, p, n, strength=0.9):
    ao = np.zeros(len(p))
    w = 1.0
    for i in range(1, 6):
        h = 0.006 * i * i
        d = part.field(p + n * h)
        ao += w * np.clip(h - d, 0, None) / h
        w *= 0.6
    return np.clip(1 - strength * ao * 0.5, 0.35, 1.0)

def seg_dist(p, a, b):
    ab = b - a
    t = np.clip(((p - a) @ ab) / max(ab @ ab, 1e-12), 0, 1)
    return np.linalg.norm(p - (a + np.outer(t, ab)), axis=1)

def skin_weights(p, bones, allowed, sigma=0.025):
    """bones: dict nome -> {'idx', 'segs': [(a,b),...]}. Pesos ~exp(-(d-dmin)/sigma), 4 maiores."""
    names = list(allowed)
    D = np.stack([np.min([seg_dist(p, np.array(a), np.array(b)) for a, b in bones[n]["segs"]], axis=0) for n in names], axis=1)
    W = np.exp(-(D - D.min(axis=1, keepdims=True)) / sigma)
    order = np.argsort(-W, axis=1)[:, :4]
    J = np.zeros((len(p), 4), dtype=np.uint16); WW = np.zeros((len(p), 4))
    for k in range(min(4, len(names))):
        idx = order[:, k]
        J[:, k] = np.array([bones[names[i]]["idx"] for i in range(len(names))])[idx]
        WW[:, k] = W[np.arange(len(p)), idx]
    WW[WW < 0.02] = 0
    WW /= WW.sum(axis=1, keepdims=True)
    return J, WW.astype(np.float32)

# ---------------- glTF ----------------
class GLB:
    def __init__(self):
        self.bin = bytearray(); self.views = []; self.acc = []
    def add(self, arr, comp, typ, target=None, minmax=False, normalized=False):
        arr = np.ascontiguousarray(arr)
        while len(self.bin) % 4: self.bin += b"\0"
        off = len(self.bin); self.bin += arr.tobytes()
        v = {"buffer": 0, "byteOffset": off, "byteLength": arr.nbytes}
        if target: v["target"] = target
        self.views.append(v)
        count = arr.shape[0]
        a = {"bufferView": len(self.views) - 1, "componentType": comp, "count": count, "type": typ}
        if normalized: a["normalized"] = True
        if minmax:
            a["min"] = arr.reshape(count, -1).min(axis=0).tolist(); a["max"] = arr.reshape(count, -1).max(axis=0).tolist()
        self.acc.append(a)
        return len(self.acc) - 1

def write_glb(path, name, skel, mesh, clips):
    """skel: lista de (nome, pai_idx, cabeça_world). mesh: dict pos,nrm,col,joints,weights,idx."""
    g = GLB()
    pos = mesh["pos"].astype(np.float32)
    ip = g.add(pos, 5126, "VEC3", 34962, minmax=True)
    inn = g.add(mesh["nrm"].astype(np.float32), 5126, "VEC3", 34962)
    ic = g.add(mesh["col"].astype(np.float32), 5126, "VEC4", 34962)
    ij = g.add(mesh["joints"].astype(np.uint16), 5123, "VEC4", 34962)
    iw = g.add(mesh["weights"].astype(np.float32), 5126, "VEC4", 34962)
    ii = g.add(mesh["idx"].astype(np.uint32).ravel(), 5125, "SCALAR", 34963)
    prims_extra = []
    if "uv" in mesh:
        iuv = g.add(mesh["uv"].astype(np.float32), 5126, "VEC2", 34962)
    if "eye_idx" in mesh:
        iei = g.add(mesh["eye_idx"].astype(np.uint32).ravel(), 5125, "SCALAR", 34963)
        prims_extra.append({"attributes": {"POSITION": ip, "NORMAL": inn, "COLOR_0": ic, "TEXCOORD_0": iuv, "JOINTS_0": ij, "WEIGHTS_0": iw}, "indices": iei, "material": 1})
    nodes = []
    heads = [np.array(h) for _, _, h in skel]
    children = {i: [] for i in range(len(skel))}
    for i, (_, par, _) in enumerate(skel):
        if par >= 0: children[par].append(i)
    for i, (bn, par, h) in enumerate(skel):
        t = heads[i] - (heads[par] if par >= 0 else 0)
        nd = {"name": bn, "translation": [float(x) for x in t]}
        if children[i]: nd["children"] = children[i]
        nodes.append(nd)
    ibm = np.zeros((len(skel), 16), dtype=np.float32)
    for i, h in enumerate(heads):
        m = np.eye(4); m[:3, 3] = -h
        ibm[i] = m.T.ravel()  # column-major
    iibm = g.add(ibm, 5126, "MAT4")
    mesh_node = len(nodes)
    nodes.append({"name": name + "_Mesh", "mesh": 0, "skin": 0})
    root = len(nodes)
    nodes.append({"name": name, "children": [0, mesh_node]})
    anims = []
    for cname, (times, rots, hips_t) in clips.items():
        it = g.add(np.array(times, dtype=np.float32), 5126, "SCALAR", minmax=True)
        samplers, channels = [], []
        for bi, q in rots.items():
            iq = g.add(np.array(q, dtype=np.float32), 5126, "VEC4")
            samplers.append({"input": it, "output": iq, "interpolation": "LINEAR"})
            channels.append({"sampler": len(samplers) - 1, "target": {"node": bi, "path": "rotation"}})
        if hips_t is not None:
            itr = g.add(np.array(hips_t, dtype=np.float32), 5126, "VEC3")
            samplers.append({"input": it, "output": itr, "interpolation": "LINEAR"})
            channels.append({"sampler": len(samplers) - 1, "target": {"node": 0, "path": "translation"}})
        anims.append({"name": cname, "samplers": samplers, "channels": channels})
    gj = {
        "asset": {"version": "2.0", "generator": "Sanderverse character_gen (SDF -> skinned mesh)"},
        "scene": 0, "scenes": [{"name": name, "nodes": [root]}], "nodes": nodes,
        "meshes": [{"name": name + "_Mesh", "primitives": [{"attributes": {"POSITION": ip, "NORMAL": inn, "COLOR_0": ic, "JOINTS_0": ij, "WEIGHTS_0": iw}, "indices": ii, "material": 0}] + prims_extra}],
        "materials": [{"name": name + "_toon", "pbrMetallicRoughness": {"baseColorFactor": [1, 1, 1, 1], "metallicFactor": 0.0, "roughnessFactor": 0.75}},
                      {"name": name + "_eye", "pbrMetallicRoughness": {"baseColorFactor": [1, 1, 1, 1], "metallicFactor": 0.0, "roughnessFactor": 0.2}}],
        "skins": [{"name": name + "_Skin", "joints": list(range(len(skel))), "inverseBindMatrices": iibm, "skeleton": 0}],
        "animations": anims,
        "accessors": g.acc, "bufferViews": g.views, "buffers": [{"byteLength": len(g.bin)}],
    }
    js = json.dumps(gj, separators=(",", ":")).encode()
    while len(js) % 4: js += b" "
    while len(g.bin) % 4: g.bin += b"\0"
    total = 12 + 8 + len(js) + 8 + len(g.bin)
    with open(path, "wb") as f:
        f.write(struct.pack("<III", 0x46546C67, 2, total))
        f.write(struct.pack("<II", len(js), 0x4E4F534A)); f.write(js)
        f.write(struct.pack("<II", len(g.bin), 0x004E4942)); f.write(bytes(g.bin))
