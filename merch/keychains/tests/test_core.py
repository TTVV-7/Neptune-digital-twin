import pytest
import trimesh
from manifold3d import Manifold

from kc.axle import axle_set
from kc.checks import bed_gap, captured, is_solid, min_gap, overhang_area, overhang_regions
from kc.export import write_model
from kc.model import Model, Part
from kc.solid import text

C = 0.35


@pytest.fixture(scope="module")
def axle():
    moving, keepout = axle_set(20, 10, 20, 6.5, clearance=C)
    body = Manifold.cube((40, 20, 20)) - keepout
    return moving, keepout, body


def test_axle_set_is_solid(axle):
    moving, keepout, body = axle
    assert is_solid(moving) and is_solid(keepout) and is_solid(body)


def test_axle_gap(axle):
    moving, _, body = axle
    assert min_gap(moving, body) >= 0.95 * C


def test_axle_captured(axle):
    moving, _, body = axle
    assert captured(moving, body, 2 * C)


def test_axle_no_overhang(axle):
    moving, _, body = axle
    assert overhang_area(body) < 1.0, overhang_regions(body)[:10]
    assert overhang_area(moving) < 1.0, overhang_regions(moving)[:10]


def test_bed_gap_widened(axle):
    moving, _, body = axle
    assert bed_gap(moving, body, 0.2) >= C + 0.35


def test_axle_too_narrow_raises():
    with pytest.raises(ValueError):
        axle_set(0, 0, 10, 6.5)


def test_text_digits():
    t = text("40", 5)
    assert t.area() > 0
    x0, y0, x1, y1 = t.bounds()
    assert abs((y1 - y0) - 5) < 0.2


def test_export_3mf_roundtrip(tmp_path):
    m = Model("t", [Part("t-a", Manifold.cube((1, 1, 1)), "#ff0000"),
                    Part("t-b", Manifold.cube((1, 1, 1)).translate((2, 0, 0)), "#00ff00")], 1)
    paths = write_model(m, tmp_path)
    scene = trimesh.load(tmp_path / "t.3mf")
    assert len(scene.geometry) == 2
    assert {p.name for p in paths} >= {"t-a.stl", "t-b.stl", "t.3mf"}
