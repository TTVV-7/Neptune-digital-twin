"""Print checks for a model."""
import math

import numpy as np
from manifold3d import JoinType, Manifold

from .solid import rotate_about


def is_solid(m: Manifold) -> bool:
    return (not m.is_empty()) and m.status().name == "NoError" and m.genus() >= 0 and m.volume() > 0


def min_gap(a: Manifold, b: Manifold, search=3.0) -> float:
    """Smallest distance between two solids (search caps how far it looks)."""
    if (a ^ b).volume() > 1e-6:
        return 0.0
    return a.min_gap(b, search)


def _hits(a, b, tol=0.01):
    return (a ^ b).volume() > tol


def captured(moving: Manifold, fixed: Manifold, d: float, axes="z") -> bool:
    """Moving the part d along each axis given, both ways, runs into the fixed part."""
    vec = {"x": (1, 0, 0), "y": (0, 1, 0), "z": (0, 0, 1)}
    for ax in axes:
        for s in (1, -1):
            v = tuple(s * d * c for c in vec[ax])
            if not _hits(moving.translate(v), fixed):
                return False
    return True


def sweep_hits(moving, fixed, axis, angles, ignore=None):
    """Angles at which the part, turned about the vertical axis, runs into the fixed part."""
    target = fixed - ignore if ignore is not None else fixed
    return [a for a in angles if _hits(rotate_about(moving, axis[0], axis[1], a), target)]


def _mesh(m):
    mesh = m.to_mesh()
    v = np.asarray(mesh.vert_properties)[:, :3]
    f = np.asarray(mesh.tri_verts)
    return v, f


def overhang_area(m: Manifold, max_deg=45.0, bed_tol=0.05) -> float:
    """Area (mm^2) facing down more steeply than max_deg from vertical, not on the bed."""
    v, f = _mesh(m)
    a, b, c = v[f[:, 0]], v[f[:, 1]], v[f[:, 2]]
    n = np.cross(b - a, c - a)
    area = np.linalg.norm(n, axis=1) / 2
    nz = n[:, 2] / np.maximum(np.linalg.norm(n, axis=1), 1e-12)
    on_bed = np.maximum(np.maximum(a[:, 2], b[:, 2]), c[:, 2]) < bed_tol
    bad = (nz < -math.sin(math.radians(max_deg)) - 1e-3) & ~on_bed
    return float(area[bad].sum())


def overhang_regions(m: Manifold, max_deg=45.0, bed_tol=0.05):
    """Centres and areas of the overhanging faces, for reporting."""
    v, f = _mesh(m)
    a, b, c = v[f[:, 0]], v[f[:, 1]], v[f[:, 2]]
    n = np.cross(b - a, c - a)
    area = np.linalg.norm(n, axis=1) / 2
    nz = n[:, 2] / np.maximum(np.linalg.norm(n, axis=1), 1e-12)
    on_bed = np.maximum(np.maximum(a[:, 2], b[:, 2]), c[:, 2]) < bed_tol
    bad = (nz < -math.sin(math.radians(max_deg)) - 1e-3) & ~on_bed
    cen = (a + b + c) / 3
    return [(tuple(np.round(cen[i], 2)), float(area[i])) for i in np.nonzero(bad)[0]]


def thin_area(cs, r=0.6) -> float:
    """Area of the outline lost when opened by r: features thinner than 2r."""
    opened = cs.offset(-r, JoinType.Round).offset(r, JoinType.Round)
    return cs.area() - (cs ^ opened).area()


def bed_gap(moving: Manifold, fixed: Manifold, z=0.2) -> float:
    """Gap between the two in the layer at height z."""
    sa = Manifold.extrude(moving.slice(z), 0.01)
    sb = Manifold.extrude(fixed.slice(z), 0.01)
    if sa.is_empty() or sb.is_empty():
        return math.inf
    return min_gap(sa, sb, 3.0)
