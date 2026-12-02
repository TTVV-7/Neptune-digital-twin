"""Write a model as STLs (one per part) and a 3MF with a named object per part."""
from pathlib import Path

import numpy as np
import trimesh


def to_trimesh(m, colour=None):
    mesh = m.to_mesh()
    tm = trimesh.Trimesh(np.asarray(mesh.vert_properties)[:, :3], np.asarray(mesh.tri_verts), process=False)
    if colour:
        rgb = [int(colour[i:i + 2], 16) for i in (1, 3, 5)] + [255]
        tm.visual.face_colors = np.tile(rgb, (len(tm.faces), 1))
    return tm


def write_model(model, out_dir: Path):
    out_dir = Path(out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)
    written = []
    scene = trimesh.Scene()
    for p in model.parts:
        tm = to_trimesh(p.solid, p.colour)
        path = out_dir / f"{p.name}.stl"
        tm.export(path)
        written.append(path)
        scene.add_geometry(tm, node_name=p.name, geom_name=p.name)
    path = out_dir / f"{model.name}.3mf"
    scene.export(path)
    written.append(path)
    return written
