"""A keychain model: coloured parts placed on the print bed (z = 0), and how its moving parts move."""
from dataclasses import dataclass, field

from manifold3d import CrossSection, Manifold, OpType


@dataclass
class Part:
    name: str
    solid: Manifold
    colour: str
    moving: bool = False
    # The vertical axis a moving part turns about, as (x, y).
    axis: tuple | None = None


@dataclass
class Model:
    name: str
    parts: list
    width: float
    # The outline seen from the side (cars) or from above (saucer), for the thin-feature check.
    silhouette: CrossSection | None = None
    # Parts of the silhouette allowed to be thin (a click finger, say).
    thin_ok: list = field(default_factory=list)
    # {"part": name, "axis": (x, y), "angles": [deg...], "ignore": Manifold} for a hinged part.
    sweep: dict | None = None
    # Key-ring hole: (x, y, diameter).
    keyring: tuple | None = None

    def part(self, name):
        return next(p for p in self.parts if p.name == name)

    def moving(self):
        return [p for p in self.parts if p.moving]

    def fixed(self):
        """All the parts that don't move, as one solid."""
        return Manifold.batch_boolean([p.solid for p in self.parts if not p.moving], OpType.Add)

