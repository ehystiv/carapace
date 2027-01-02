"""Writes models as text that js/scene/mesh.js reads: planes of small differences, one plain character for each small byte, which compress well."""
import json
import numpy as np
from kit import srgb


def plane(x): return np.asarray(x).astype(np.int64)
def delta(x, bits):
    d = np.diff(x, prepend=0) & ((1 << bits) - 1); half = 1 << (bits - 1); d = np.where(d >= half, d - (1 << bits), d); return np.where(d < 0, -2 * d - 1, 2 * d)
def octa(n):
    n = np.where(np.abs(n).sum(1)[:, None] > 1e-6, n, [0, 1, 0]); n = n / np.abs(n).sum(1)[:, None]; x, y, z = n.T; f = z < 0; s = lambda v: np.where(v >= 0, 1, -1)
    u = np.where(f, (1 - np.abs(y)) * s(x), x); v = np.where(f, (1 - np.abs(x)) * s(y), y); return [np.round((k * .5 + .5) * 63) for k in (u, v)]
def short(x):
    """Numbers up to 32767 in one or two bytes."""
    out = bytearray()
    for v in x: out += bytes([v]) if v < 128 else bytes([128 | v >> 8, v & 255])
    return bytes(out)


def pack(P, N, C, G, L, bits=11):
    lo, hi = P.min(0), P.max(0); step = max(hi - lo) / ((1 << bits) - 1); at = plane(np.round((P - lo) / step)); nu, nv = (plane(x) for x in octa(N)); col = plane(np.round(srgb(C) * 31))
    lights = sorted(set(np.round(G, 2))); g = np.searchsorted(lights, np.round(G, 2)); leaf = plane(np.round(np.clip(L, 0, 1) * 200))
    rows = np.c_[at, nu, nv, col, g, leaf]; uniq, first, back = np.unique(rows, axis=0, return_index=True, return_inverse=True); order = np.argsort(first); rank = np.empty_like(order); rank[order] = np.arange(len(order)); ix = rank[back.ravel()]; v = uniq[order]
    tri = ix.reshape(-1, 3); p = v[:, :3][tri]; area = np.linalg.norm(np.cross(p[:, 1] - p[:, 0], p[:, 2] - p[:, 0]), axis=1); ix = tri[area > 0].ravel()
    seen = np.unique(ix, return_index=True); used = seen[0][np.argsort(seen[1])]; new = np.full(len(v), -1); new[used] = np.arange(len(used)); v = v[used]; ix = new[ix]; assert len(v) < 32768
    top = np.maximum.accumulate(np.r_[-1, ix])[:-1] + 1; data = b''.join([*(short(delta(v[:, k], 12)) for k in range(3)), *(bytes(delta(v[:, k], 6).astype(np.uint8)) for k in range(3, 8)), bytes(v[:, 8].astype(np.uint8)), bytes(v[:, 9].astype(np.uint8)), short(top - ix)])
    return {'v': len(v), 't': len(ix) // 3, 'at': [round(float(x), 4) for x in lo], 'step': round(float(step), 7), 'glow': [float(x) for x in lights], 'd': ''.join(chr(b + 35 if b < 57 else b + 36 if b < 91 else b + 70) for b in data)}


def write(path, models, what):
    with open(path, 'w', encoding='utf-8') as f:
        f.write(f'// {what} Made by tools/blender/make.py: do not edit by hand.\nexport default {{\n')
        for k, m in models.items(): f.write(f'  {json.dumps(k)}: {json.dumps(m, separators=(",", ":"), ensure_ascii=False)},\n')
        f.write('};\n')
