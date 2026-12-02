"""Build every keychain, check it, and write out/<name>/: an STL per part, a 3MF and manifest.json.

    python build.py                    # all models, CLEARANCE from kc/params.py
    python build.py --clearance 0.30   # after printing the coupon
    python build.py --only wedge
Exits non-zero if any check fails.
"""
import argparse
import importlib
import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path[:0] = [str(HERE), str(HERE / "tests")]

from car_checks import check_model  # noqa: E402
from kc.export import write_model  # noqa: E402
from kc.params import CLEARANCE  # noqa: E402

# name: (orientation for previews, check options)
MODELS = {
    "coupon": ("side", {"length": (60, 120)}),
    "formula": ("side", {}),
    "wedge": ("side", {}),
    "saucer": ("flat", {"car": False, "length": (40, 50)}),
}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--clearance", type=float, default=CLEARANCE)
    ap.add_argument("--only")
    args = ap.parse_args()
    failed = False
    for name, (orientation, opts) in MODELS.items():
        if args.only and name != args.only:
            continue
        try:
            mod = importlib.import_module(f"models.{name}")
        except ModuleNotFoundError:
            print(f"-- {name}: not built yet, skipped")
            continue
        model = mod.build(clearance=args.clearance)
        clearance = 0.25 if name == "coupon" else args.clearance
        res = check_model(model, clearance, **opts)
        if name == "coupon":  # each axle has its own gap: captured is tested per axle in its tests
            res = [r for r in res if not r[0].startswith("captured")]
        print(f"\n== {name}")
        for n, ok, detail in res:
            print(f"  {'PASS' if ok else 'FAIL'}  {n:32s} {detail}")
            failed |= not ok
        out = HERE / "out" / name
        write_model(model, out)
        manifest = {"name": name, "orientation": orientation, "clearance": args.clearance,
                    "parts": [{"file": f"{p.name}.stl", "colour": p.colour, "moving": p.moving} for p in model.parts]}
        (out / "manifest.json").write_text(json.dumps(manifest, indent=2))
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()
