"""The checks every model must pass. build.py runs these too."""
import math

from manifold3d import Manifold

from kc.checks import bed_gap, captured, is_solid, min_gap, overhang_area, overhang_regions, sweep_hits, thin_area


def check_model(model, clearance, overhang_max=2.0, length=(45, 60), car=True):
    """Returns a list of (name, ok, detail)."""
    out = []
    fixed = model.fixed()
    for p in model.parts:
        out.append((f"solid {p.name}", is_solid(p.solid), ""))
    # Fixed parts that are separate objects must still be one body (bonded inlays).
    for p in model.moving():
        g = min_gap(p.solid, fixed)
        out.append((f"gap {p.name}", g >= 0.95 * clearance, f"{g:.3f} mm"))
        bg = bed_gap(p.solid, fixed, 0.2)
        out.append((f"bed gap {p.name}", bg >= clearance + 0.3, f"{bg:.3f} mm"))
        axes = "z" if car else "xyz"
        out.append((f"captured {p.name}", captured(p.solid, fixed, 2 * clearance, axes), ""))
        for q in model.moving():
            if q.name > p.name:
                g2 = min_gap(p.solid, q.solid)
                out.append((f"gap {p.name}/{q.name}", g2 >= 0.95 * clearance, f"{g2:.3f} mm"))
    # Overhangs: the fixed parts as one (an inlay rests on the body), and each moving part alone.
    for name, solid in [("fixed parts", fixed)] + [(p.name, p.solid) for p in model.moving()]:
        oa = overhang_area(solid)
        regions = overhang_regions(solid)[:5] if oa >= overhang_max else ""
        out.append((f"overhang {name}", oa < overhang_max, f"{oa:.2f} mm2 {regions}"))
    pieces = len(fixed.decompose())
    out.append(("fixed parts one piece", pieces == 1, f"{pieces} pieces"))
    if model.silhouette is not None:
        sil = model.silhouette
        for ok_cs in model.thin_ok:
            sil = sil - ok_cs
        lost = thin_area(sil, 0.6)
        out.append(("thin features", lost / sil.area() < 0.02, f"{100 * lost / sil.area():.2f} % of outline"))
    if model.sweep:
        s = model.sweep
        hits = sweep_hits(model.part(s["part"]).solid, fixed, s["axis"], s["angles"], s.get("ignore"))
        out.append(("sweep " + s["part"], hits == [], f"hits at {hits}"))
    if model.keyring:
        x, y, d = model.keyring
        out.append(("key-ring hole", d >= 4.5, f"{d} mm"))
        # Material round it: a ring 2 mm wide round the hole is all body.
        ring = Manifold.cylinder(model.width, d / 2 + 2.0, d / 2 + 2.0, 64).translate((x, y, 0)) - \
            Manifold.cylinder(model.width, d / 2 + 0.05, d / 2 + 0.05, 64).translate((x, y, 0))
        missing = (ring - fixed).volume() / ring.volume()
        out.append(("key-ring wall 2 mm", missing < 0.02, f"{100 * missing:.1f} % missing"))
        hole = Manifold.cylinder(model.width, d / 2 - 0.05, d / 2 - 0.05, 64).translate((x, y, 0))
        out.append(("key-ring hole clear", (hole ^ fixed).volume() < 0.01, ""))
    bb = Manifold.batch_boolean([p.solid for p in model.parts], __import__("manifold3d").OpType.Add).bounding_box()
    out.append(("on the bed", abs(bb[2]) < 1e-6, f"min z {bb[2]:.3f}"))
    size = (bb[3] - bb[0], bb[4] - bb[1], bb[5] - bb[2])
    out.append(("size", length[0] <= max(size[0], size[1]) <= length[1], " x ".join(f"{s:.1f}" for s in size)))
    if car:
        lowest_wheel = min(p.solid.bounding_box()[1] for p in model.moving() if "axle" in p.name)
        lowest_body = fixed.bounding_box()[1]
        out.append(("wheels lowest", lowest_wheel < lowest_body - 1.0, f"{lowest_body - lowest_wheel:.2f} mm below body"))
    return out


def assert_model(model, clearance, **kw):
    res = check_model(model, clearance, **kw)
    bad = [r for r in res if not r[1]]
    assert not bad, "\n".join(f"{n}: {d}" for n, ok, d in bad)
