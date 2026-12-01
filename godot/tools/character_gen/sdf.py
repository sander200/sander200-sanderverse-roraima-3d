"""Mini biblioteca SDF (campos de distância) para esculpir personagens estilizados.

Cada primitiva tem: geometria (distância assinada), cor/rótulo, osso e operação
(união suave, subtração suave ou só pintura). A malha sai por marching cubes,
é simplificada e recebe cores, normais suaves (gradiente do campo), oclusão
ambiente assada e pesos de pele por distância aos ossos.
"""
import numpy as np

def _v(a):
    return np.asarray(a, dtype=np.float64)

def smin(a, b, k):
    if k <= 0:
        return np.minimum(a, b)
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0.0, 1.0)
    return b * (1 - h) + a * h - k * h * (1 - h)

def smax(a, b, k):
    return -smin(-a, -b, k)

class Prim:
    op = "add"   # add | sub | paint | inter
    def __init__(self, color=(1, 1, 1), k=0.0, op="add", bias=0.0, tag=""):
        self.color = np.array(color, dtype=np.float64)
        self.k = k
        self.op = op
        self.bias = bias
        self.tag = tag
        self.clip = None  # função extra (intersecção com região)
        self.noise = 0.0
        self.noise_freq = 60.0

    def bbox(self):
        raise NotImplementedError

    def dist(self, p):
        raise NotImplementedError

    def eval(self, p):
        d = self.dist(p)
        if self.noise:
            d = d + self.noise * value_noise(p * self.noise_freq)
        if self.clip is not None:
            d = np.maximum(d, self.clip(p))
        return d

class Ellipsoid(Prim):
    def __init__(self, c, r, rot=None, **kw):
        super().__init__(**kw)
        self.c = _v(c); self.r = _v(r); self.rot = rot
    def bbox(self):
        m = self.r.max()
        return self.c - m, self.c + m
    def dist(self, p):
        q = p - self.c
        if self.rot is not None:
            q = q @ self.rot
        r = self.r
        k0 = np.linalg.norm(q / r, axis=1)
        k1 = np.linalg.norm(q / (r * r), axis=1)
        return k0 * (k0 - 1.0) / np.maximum(k1, 1e-9)

class Sphere(Prim):
    def __init__(self, c, r, **kw):
        super().__init__(**kw)
        self.c = _v(c); self.r = float(r)
    def bbox(self):
        return self.c - self.r, self.c + self.r
    def dist(self, p):
        return np.linalg.norm(p - self.c, axis=1) - self.r

class Cone(Prim):
    """Cone arredondado (cápsula com raios diferentes) entre a e b."""
    def __init__(self, a, b, ra, rb, **kw):
        super().__init__(**kw)
        self.a = _v(a); self.b = _v(b); self.ra = float(ra); self.rb = float(rb)
    def bbox(self):
        m = max(self.ra, self.rb)
        return np.minimum(self.a, self.b) - m, np.maximum(self.a, self.b) + m
    def dist(self, p):
        # Inigo Quilez — round cone
        a, b, r1, r2 = self.a, self.b, self.ra, self.rb
        ba = b - a
        l2 = ba @ ba
        rr = r1 - r2
        a2 = l2 - rr * rr
        il2 = 1.0 / l2
        pa = p - a
        y = pa @ ba
        z = y - l2
        xv = pa * l2 - np.outer(y, ba)
        x2 = np.einsum("ij,ij->i", xv, xv)
        y2 = y * y * l2
        z2 = z * z * l2
        k = np.sign(rr) * rr * rr * x2
        out = np.empty(len(p))
        c1 = np.sign(z) * a2 * z2 > k
        c2 = np.sign(y) * a2 * y2 < k
        c3 = ~(c1 | c2)
        out[c1] = np.sqrt(x2[c1] + z2[c1]) * il2 - r2
        out[c2] = np.sqrt(x2[c2] + y2[c2]) * il2 - r1
        out[c3] = (np.sqrt(x2[c3] * a2 * il2) + y[c3] * rr) * il2 - r1
        return out

class Torus(Prim):
    """Toro em torno do eixo 'axis' (normalizado), centro c."""
    def __init__(self, c, axis, R, r, **kw):
        super().__init__(**kw)
        self.c = _v(c); ax = _v(axis); self.ax = ax / np.linalg.norm(ax); self.R = R; self.r = r
    def bbox(self):
        m = self.R + self.r
        return self.c - m, self.c + m
    def dist(self, p):
        q = p - self.c
        h = q @ self.ax
        radial = np.linalg.norm(q - np.outer(h, self.ax), axis=1) - self.R
        return np.sqrt(radial ** 2 + h ** 2) - self.r

class RoundBox(Prim):
    def __init__(self, c, half, rad, rot=None, **kw):
        super().__init__(**kw)
        self.c = _v(c); self.h = _v(half); self.rad = rad; self.rot = rot
    def bbox(self):
        m = np.linalg.norm(self.h) + self.rad
        return self.c - m, self.c + m
    def dist(self, p):
        q = p - self.c
        if self.rot is not None:
            q = q @ self.rot
        q = np.abs(q) - self.h
        return np.linalg.norm(np.maximum(q, 0), axis=1) + np.minimum(q.max(axis=1), 0) - self.rad

class Func(Prim):
    def __init__(self, f, lo, hi, **kw):
        super().__init__(**kw)
        self.f = f; self.lo = _v(lo); self.hi = _v(hi)
    def bbox(self):
        return self.lo, self.hi
    def dist(self, p):
        return self.f(p)

def rot_from_to(a, b):
    a = _v(a) / np.linalg.norm(a); b = _v(b) / np.linalg.norm(b)
    v = np.cross(a, b); c = a @ b
    if np.linalg.norm(v) < 1e-9:
        return np.eye(3) if c > 0 else -np.eye(3)
    vx = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]])
    return np.eye(3) + vx + vx @ vx * (1 / (1 + c))

def rot_axis(axis, ang):
    axis = _v(axis) / np.linalg.norm(axis)
    x, y, z = axis; c, s = np.cos(ang), np.sin(ang); C = 1 - c
    return np.array([[c + x*x*C, x*y*C - z*s, x*z*C + y*s],
                     [y*x*C + z*s, c + y*y*C, y*z*C - x*s],
                     [z*x*C - y*s, z*y*C + x*s, c + z*z*C]])

def _hash(i):
    i = (i.astype(np.int64) * 374761393) & 0xFFFFFFFF
    i = ((i ^ (i >> 13)) * 1274126177) & 0xFFFFFFFF
    return ((i ^ (i >> 16)) & 0xFFFF) / 65535.0

def value_noise(p):
    f = np.floor(p); t = p - f; t = t * t * (3 - 2 * t)
    f = f.astype(np.int64)
    def h(dx, dy, dz):
        return _hash(f[:, 0] + dx + (f[:, 1] + dy) * 157 + (f[:, 2] + dz) * 113)
    x00 = h(0,0,0) * (1-t[:,0]) + h(1,0,0) * t[:,0]
    x10 = h(0,1,0) * (1-t[:,0]) + h(1,1,0) * t[:,0]
    x01 = h(0,0,1) * (1-t[:,0]) + h(1,0,1) * t[:,0]
    x11 = h(0,1,1) * (1-t[:,0]) + h(1,1,1) * t[:,0]
    y0 = x00 * (1-t[:,1]) + x10 * t[:,1]
    y1 = x01 * (1-t[:,1]) + x11 * t[:,1]
    return (y0 * (1-t[:,2]) + y1 * t[:,2]) * 2 - 1

class Part:
    """Uma parte da malha (cabeça, mãos…), com resolução própria."""
    def __init__(self, name, prims, res, bones_allowed, tris, side=None):
        self.name = name; self.prims = prims; self.res = res
        self.bones_allowed = bones_allowed; self.tris = tris; self.side = side

    def field(self, p):
        d = np.full(len(p), 1e3)
        for pr in self.prims:
            if pr.op == "paint":
                continue
            lo, hi = pr.bbox()
            pad = max(pr.k, 0) * 2 + 0.01
            m = np.all((p >= lo - pad) & (p <= hi + pad), axis=1)
            if not m.any():
                continue
            di = pr.eval(p[m])
            if pr.op == "add":
                d[m] = smin(d[m], di, pr.k)
            elif pr.op == "sub":
                d[m] = smax(d[m], -di, pr.k)
        return d

    def bounds(self):
        los, his = [], []
        for pr in self.prims:
            if pr.op == "add":
                lo, hi = pr.bbox(); los.append(lo); his.append(hi)
        return np.min(los, axis=0) - 0.02, np.max(his, axis=0) + 0.02

    def colors(self, p, normals):
        """Cor por primitiva mais próxima (com viés) + pinturas por cima."""
        best = np.full(len(p), 1e9)
        col = np.ones((len(p), 3))
        for pr in self.prims:
            if pr.op not in ("add", "sub"):
                continue
            d = pr.eval(p)
            if pr.op == "sub":
                d = np.abs(d)
            d = d - pr.bias
            m = d < best
            best[m] = d[m]; col[m] = pr.color
        for pr in self.prims:
            if pr.op != "paint":
                continue
            d = pr.eval(p)
            m = d < 0
            col[m] = pr.color
        return col
