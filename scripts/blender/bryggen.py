"""Bryggen, Bergen's old wooden wharf, for City Drive: fourteen painted gables on the harbour, the board alleys and warehouses behind them, the brick gables of the hotel.
  python bryggen.py OUT bryggen [preview]
x along compass 315 ( the wharf, to the north-west ), z to the right of that ( up the hill; the harbour is at minus ), from 60.3975, 5.3238; y 0 is the wharf's paving. Metres.
Plans are the open map's ( OpenStreetMap contributors ). Which gable has which paint, how high, and where its windows are is measured off photos on Wikimedia Commons, looked at only.
No shop's name is on it."""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
import numpy as np  # noqa: E402
from brickwork import edge  # noqa: E402
from fishwharf import Wharf, bar, planks  # noqa: E402
from glasstower import right  # noqa: E402
from lib import export, join, reset  # noqa: E402
from lonsdaleold import bricks  # noqa: E402
from mason import shade  # noqa: E402
from painted import look, noise, picture, rgb  # noqa: E402

# Every building's plan: ( middle, the map's colour, floors, height, corners )
PLANS = [
    (59, -43, 'red', 3, 13.0, [(60.8, -52.2), (62.6, -34.9), (56.6, -34.3), (54.8, -51.5)]),
    (66, -43, 'beige', 3, 16.0, [(70.2, -53.1), (72.1, -34.7), (62.7, -33.7), (60.8, -52.2)]),
    (36, -42, 'white', 3, 14.0, [(38.5, -49.8), (40.1, -33.9), (32.8, -33.2), (31.2, -49.1)]),
    (43, -42, 'white', 3, 14.0, [(46.0, -50.6), (47.6, -34.7), (40.1, -33.9), (38.5, -49.8)]),
    (78, -42, 'brown', 3, 16.0, [(80.6, -54.9), (71.0, -52.8), (76.1, -29.4), (85.6, -31.4)]),
    (11, -41, 'beige', 3, 13.0, [(9.0, -38.7), (7.8, -38.3), (8.2, -36.0), (9.3, -35.6), (18.1, -36.5), (16.8, -47.3), (8.1, -46.3), (8.1, -46.1)]),
    (51, -41, 'brown', 3, 16.0, [(54.8, -51.5), (56.6, -34.3), (47.8, -33.4), (47.6, -34.7), (46.0, -50.6)]),
    (-1, -40, 'brown', 3, 12.0, [(1.6, -45.0), (-1.8, -44.9), (-5.2, -43.8), (-3.3, -32.7), (2.9, -33.3)]),
    (-16, -35, 'white', 3, 13.0, [(-20.1, -41.9), (-13.2, -42.6), (-11.4, -28.4), (-18.4, -27.4)]),
    (5, -35, '', 0, 0.0, [(-3.3, -32.7), (-2.3, -25.2), (7.2, -26.2), (7.0, -28.3), (7.7, -28.5), (7.4, -31.7), (6.6, -31.6), (6.3, -33.7), (6.9, -33.7), (6.4, -38.1), (7.3, -38.2), (7.8, -38.3), (9.0, -38.7), (8.1, -46.1), (6.5, -45.9), (1.6, -45.0), (2.9, -33.3)]),
    (24, -35, '', 0, 0.0, [(25.7, -34.3), (26.4, -34.4), (24.9, -47.7), (17.1, -46.8), (20.4, -24.5), (26.7, -25.0)]),
    (-22, -34, 'white', 3, 13.0, [(-26.5, -41.4), (-20.5, -41.9), (-20.1, -41.9), (-18.4, -27.4), (-19.0, -27.4), (-24.7, -26.9)]),
    (-9, -34, 'beige', 3, 14.0, [(-2.6, -25.0), (-10.9, -24.1), (-11.4, -28.4), (-13.2, -42.6), (-8.9, -43.1), (-5.4, -43.5)]),
    (-55, -32, 'red', 3, 13.0, [(-61.3, -25.3), (-53.3, -25.0), (-53.2, -28.8), (-52.4, -28.8), (-52.3, -31.6), (-53.0, -31.6), (-52.9, -34.5), (-52.8, -40.8), (-52.7, -41.0), (-60.8, -40.8), (-61.8, -25.4)]),
    (-37, -32, 'red', 3, 14.0, [(-35.2, -41.0), (-35.4, -41.0), (-35.6, -40.9), (-44.3, -40.6), (-44.2, -20.4), (-35.6, -20.5), (-35.3, -28.0), (-35.1, -28.1), (-35.0, -28.1)]),
    (12, -31, '', 0, 0.0, [(9.3, -35.6), (8.2, -36.0), (8.9, -27.3), (9.9, -27.4), (10.2, -25.1), (19.6, -26.4), (18.1, -36.5)]),
    (-32, -30, 'red', 3, 13.0, [(-26.9, -41.7), (-35.2, -41.0), (-35.0, -28.1), (-34.7, -26.0), (-34.0, -26.1), (-33.4, -22.7), (-24.7, -23.0)]),
    (-14, -24, '', 0, 0.0, [(-18.4, -27.4), (-17.6, -20.7), (-10.6, -21.5), (-10.9, -24.1), (-11.4, -28.4)]),
    (74, -22, '', 0, 0.0, [(70.1, -25.1), (77.5, -25.7), (78.0, -19.5), (70.6, -18.9)]),
    (-51, -21, 'red', 3, 13.0, [(-44.3, -40.6), (-52.8, -40.8), (-52.9, -34.5), (-52.0, -34.5), (-52.6, -17.7), (-53.3, -17.8), (-53.6, -14.8), (-52.7, -14.8), (-53.4, -6.0), (-53.0, -5.9), (-46.4, -5.2), (-44.2, -20.4)]),
    (43, -21, '', 0, 0.0, [(38.8, -27.7), (45.8, -28.3), (46.7, -17.3), (46.4, -17.3), (41.0, -16.8), (39.7, -16.7)]),
    (58, -21, '', 0, 0.0, [(55.2, -23.9), (62.7, -24.5), (63.2, -18.3), (61.9, -18.2), (54.1, -17.6), (53.6, -23.8)]),
    (67, -21, '', 0, 0.0, [(62.7, -24.5), (70.1, -25.1), (70.6, -18.9), (69.8, -18.8), (63.2, -18.3)]),
    (-58, -20, '', 0, 0.0, [(-53.3, -25.0), (-61.3, -25.3), (-61.9, -14.8), (-54.0, -14.4)]),
    (-7, -20, '', 0, 0.0, [(-2.6, -25.0), (-1.8, -15.9), (-9.9, -14.9), (-10.6, -21.5), (-10.9, -24.1)]),
    (6, -19, '', 0, 0.0, [(-0.8, -9.2), (8.6, -10.5), (7.9, -19.2), (8.9, -19.3), (8.6, -22.6), (7.5, -22.5), (7.2, -26.2), (-2.3, -25.2)]),
    (-32, -17, '', 2, 0.0, [(-24.7, -23.0), (-33.4, -22.7), (-33.8, -22.7), (-33.7, -20.9), (-34.6, -20.8), (-34.1, -13.1), (-32.9, -13.2), (-32.6, -9.7), (-23.8, -10.5)]),
    (-13, -17, '', 0, 0.0, [(-9.8, -14.2), (-9.9, -14.9), (-10.6, -21.5), (-17.6, -20.7), (-16.7, -13.2)]),
    (-19, -14, '', 0, 0.0, [(-13.6, -0.8), (-14.4, -6.8), (-15.9, -6.6), (-16.7, -13.2), (-17.6, -20.7), (-18.4, -27.4), (-19.0, -27.4), (-24.7, -26.9), (-24.5, -23.7), (-23.5, -10.8), (-22.7, 0.2), (-16.3, -0.5)]),
    (13, -14, '', 0, 0.0, [(11.5, -11.7), (10.7, -11.7), (11.1, -8.5), (11.9, -8.6), (12.2, -5.3), (20.5, -5.3), (21.8, -5.5), (19.6, -26.4), (10.2, -25.1), (10.8, -19.3), (10.0, -19.1), (10.3, -16.0), (11.1, -16.1)]),
    (67, -12, '', 0, 0.0, [(61.9, -18.2), (63.0, -5.1), (64.2, -5.2), (70.0, -5.7), (70.5, -5.8), (70.1, -10.9), (68.9, -10.8), (68.6, -15.1), (70.0, -15.2), (69.8, -18.8), (63.2, -18.3)]),
    (-13, -10, '', 0, 0.0, [(-16.7, -13.2), (-9.8, -14.2), (-9.2, -7.6), (-14.4, -6.8), (-15.9, -6.6)]),
    (-7, -10, '', 0, 0.0, [(-9.9, -14.9), (-9.8, -14.2), (-9.2, -7.6), (-8.8, -3.5), (-0.7, -4.3), (-1.8, -15.9)]),
    (-39, -9, '', 2, 0.0, [(-46.4, -5.2), (-47.3, 2.4), (-45.8, 2.6), (-36.8, 3.1), (-36.2, 3.2), (-35.6, -10.3), (-34.8, -10.2), (-34.6, -13.2), (-35.5, -13.2), (-35.3, -20.5), (-35.6, -20.5), (-44.2, -20.4)]),
    (-11, -4, '', 0, 0.0, [(-14.4, -6.8), (-9.2, -7.6), (-8.8, -3.5), (-8.7, -1.4), (-13.6, -0.8)]),
    (7, -4, '', 0, 0.0, [(0.9, 0.5), (9.6, -0.8), (10.0, -0.8), (9.6, -3.6), (10.3, -3.7), (10.0, -6.5), (9.2, -6.4), (8.6, -10.5), (-0.8, -9.2), (0.4, 0.5)]),
    (-29, -3, '', 2, 0.0, [(-23.8, -10.5), (-32.6, -9.7), (-33.6, -9.6), (-33.5, -4.8), (-32.4, -4.9), (-32.0, 4.3), (-30.0, 4.3), (-23.0, 3.7), (-22.7, 0.2)]),
    (-53, -1, '', 0, 0.0, [(-47.3, 2.4), (-46.4, -5.2), (-53.0, -5.9), (-53.3, -4.6), (-54.0, -4.7), (-54.8, 0.8), (-55.8, 0.6), (-56.0, 2.1), (-54.0, 1.8)]),
    (38, 0, '', 3, 0.0, [(36.7, 38.6), (36.1, 31.0), (31.8, -22.5), (31.4, -27.1), (38.8, -27.7), (39.7, -16.7), (41.0, -16.8), (45.4, 37.9)]),
    (15, 2, '', 0, 0.0, [(21.8, -5.5), (20.5, -5.3), (12.2, -5.3), (12.4, 0.5), (11.6, 0.5), (11.5, 2.8), (11.5, 3.2), (12.5, 3.1), (12.5, 4.9), (12.8, 11.0), (22.1, 10.2)]),
    (72, 2, '', 4, 0.0, [(73.1, 32.5), (70.0, -5.7), (70.5, -5.8), (70.1, -10.9), (68.9, -10.8), (68.6, -15.1), (70.0, -15.2), (69.8, -18.8), (70.6, -18.9), (78.0, -19.5), (82.4, 36.3), (75.1, 36.9), (73.5, 37.0)]),
    (31, 4, '', 0, 0.0, [(30.1, 31.5), (25.7, -22.0), (31.8, -22.5), (36.1, 31.0)]),
    (84, 5, '', 3, 0.0, [(77.5, -25.7), (77.4, -26.4), (87.4, -27.2), (89.4, -2.6), (87.2, -2.5), (90.6, 39.5), (84.3, 40.0), (82.8, 40.1), (82.4, 36.3), (78.0, -19.5)]),
    (-5, 6, '', 0, 0.0, [(-8.8, -3.5), (-8.7, -1.4), (-7.6, 10.7), (-7.2, 15.1), (-0.2, 14.5), (1.1, 14.4), (-0.7, -4.3)]),
    (-52, 7, '', 2, 0.0, [(-48.2, 10.6), (-47.3, 2.4), (-54.0, 1.8), (-56.0, 2.1), (-56.2, 3.4), (-55.2, 3.5), (-56.7, 13.6), (-49.2, 14.9), (-48.4, 11.9)]),
    (-41, 7, '', 2, 0.0, [(-45.8, 2.6), (-47.3, 2.4), (-48.2, 10.6), (-39.4, 11.2), (-39.0, 11.3), (-38.6, 9.3), (-38.2, 6.4), (-38.0, 5.3), (-36.8, 5.3), (-36.8, 3.1)]),
    (-16, 7, '', 0, 0.0, [(-22.7, 0.2), (-23.0, 3.7), (-22.0, 10.7), (-16.0, 10.5), (-15.3, 10.5), (-15.1, 10.4), (-14.6, 10.4), (-8.2, 10.0), (-7.8, 10.0), (-9.6, -1.2), (-16.3, -0.5)]),
    (10, 7, '', 0, 0.0, [(3.5, 20.3), (12.1, 19.4), (11.1, 11.6), (11.9, 11.5), (12.2, 11.4), (11.9, 8.9), (11.6, 8.9), (10.8, 9.1), (10.3, 5.1), (11.3, 5.0), (12.5, 4.9), (12.5, 3.1), (11.5, 3.2), (11.5, 2.8), (11.2, 2.8), (10.1, 2.8), (9.6, -0.8), (0.9, 0.5)]),
    (-28, 9, '', 2, 0.0, [(-22.7, 12.3), (-22.0, 10.7), (-23.0, 3.7), (-30.0, 4.3), (-30.0, 7.2), (-31.1, 7.2), (-31.0, 9.8), (-30.1, 9.8), (-30.1, 12.3)]),
    (55, 9, '', 3, 0.0, [(45.8, -28.3), (54.8, -29.1), (55.2, -23.9), (53.6, -23.8), (54.1, -17.6), (58.6, 38.3), (60.6, 38.1), (61.2, 44.9), (62.7, 44.8), (63.2, 50.8), (52.0, 51.7), (46.4, -17.3), (46.7, -17.3)]),
    (62, 13, '', 3, 0.0, [(67.3, 33.0), (64.2, -5.2), (63.0, -5.1), (61.9, -18.2), (54.1, -17.6), (58.6, 38.3), (60.6, 38.1), (67.7, 37.5)]),
    (-27, 16, '', 2, 0.0, [(-22.7, 12.3), (-30.1, 12.3), (-30.3, 12.4), (-30.2, 21.1), (-23.2, 21.6)]),
    (-44, 17, '', 2, 0.0, [(-49.9, 26.0), (-41.8, 27.2), (-41.5, 27.2), (-39.8, 13.4), (-40.3, 13.4), (-40.2, 12.5), (-44.8, 11.8), (-45.0, 12.5), (-48.4, 11.9), (-49.2, 14.9), (-48.3, 14.9)]),
    (-11, 17, '', 0, 0.0, [(-8.2, 10.0), (-14.6, 10.4), (-14.0, 23.7), (-7.3, 23.5)]),
    (-58, 18, '', 0, 0.0, [(-56.7, 13.6), (-58.1, 13.6), (-58.0, 13.1), (-59.7, 12.8), (-60.0, 14.7), (-65.8, 13.9), (-67.2, 24.5), (-59.6, 25.7), (-59.6, 25.1), (-49.9, 26.0), (-48.3, 14.9), (-49.2, 14.9)]),
    (-35, 20, '', 2, 0.0, [(-39.0, 11.3), (-40.3, 27.9), (-32.0, 28.7), (-30.6, 12.2)]),
    (17, 20, '', 0, 0.0, [(14.6, 30.0), (23.5, 29.8), (23.9, 29.8), (22.5, 10.2), (22.1, 10.2), (12.8, 11.0), (13.5, 18.1), (12.5, 18.2), (12.6, 20.9), (13.7, 20.8)]),
    (-18, 21, 'red', 2, 0.0, [(-23.2, 21.6), (-22.7, 26.1), (-17.2, 26.0), (-17.2, 27.2), (-15.6, 27.2), (-15.6, 26.0), (-15.4, 25.9), (-14.8, 25.9), (-15.3, 10.5), (-16.0, 10.5), (-22.0, 10.7), (-22.7, 12.3)]),
    (-3, 22, '', 0, 0.0, [(-5.8, 28.9), (0.8, 28.5), (-0.2, 14.5), (-7.2, 15.1)]),
    (-28, 25, 'orange', 2, 0.0, [(-23.2, 21.6), (-30.2, 21.1), (-30.2, 23.7), (-30.9, 23.7), (-31.1, 26.0), (-30.2, 26.1), (-30.1, 29.0), (-22.7, 29.2), (-22.7, 26.1)]),
    (-46, 34, 'orange', 2, 0.0, [(-47.3, 36.3), (-46.0, 36.4), (-46.2, 37.7), (-44.8, 37.8), (-44.6, 36.6), (-43.2, 36.7), (-41.8, 27.2), (-49.9, 26.0), (-51.2, 35.6)]),
    (11, 34, '', 0, 0.0, [(4.5, 37.8), (4.7, 41.2), (12.8, 41.1), (13.3, 41.1), (13.2, 39.5), (12.9, 35.3), (13.2, 35.3), (13.4, 35.3), (13.4, 34.2), (13.6, 34.2), (13.5, 32.8), (13.2, 32.8), (12.8, 32.8), (12.1, 19.4), (3.5, 20.3), (4.3, 34.7)]),
    (17, 35, '', 0, 0.0, [(23.5, 29.8), (14.6, 30.0), (14.7, 34.2), (13.4, 34.2), (13.6, 37.2), (14.9, 37.1), (15.0, 39.8), (24.1, 39.4)]),
    (-63, 38, '', 0, 0.0, [(-67.9, 44.2), (-60.1, 44.9), (-59.1, 32.7), (-66.8, 32.0)]),
    (72, 38, '', 1, 0.0, [(68.2, 44.4), (75.6, 43.8), (75.1, 36.9), (73.5, 37.0), (73.1, 32.5), (67.3, 33.0), (67.7, 37.5)]),
    (29, 39, '', 0, 0.0, [(25.3, 42.3), (29.0, 41.9), (32.4, 42.1), (32.1, 36.6), (28.6, 36.5), (25.0, 37.0)]),
    (81, 40, '', 1, 0.0, [(75.6, 43.8), (84.5, 43.0), (84.3, 40.0), (82.8, 40.1), (82.4, 36.3), (75.1, 36.9)]),
    (-12, 41, 'red', 2, 0.0, [(-10.0, 38.7), (-10.0, 37.5), (-14.3, 37.1), (-14.4, 38.5), (-16.5, 38.4), (-16.9, 46.9), (-14.4, 47.4), (-9.4, 47.8), (-9.2, 41.4), (-7.3, 41.4), (-7.3, 38.9)]),
    (64, 42, '', 1, 0.0, [(62.7, 44.8), (68.2, 44.4), (67.7, 37.5), (60.6, 38.1), (61.2, 44.9)]),
    (0, 45, 'orange', 2, 0.0, [(4.7, 41.2), (4.5, 37.8), (-7.0, 37.7), (-7.7, 50.0), (0.7, 50.4), (0.9, 48.0), (3.8, 47.9)]),
    (-20, 49, 'red', 2, 0.0, [(-17.0, 52.1), (-14.8, 52.3), (-14.4, 47.4), (-16.9, 46.9), (-16.5, 38.4), (-23.3, 37.9), (-23.9, 46.0), (-23.6, 46.0), (-23.7, 46.8), (-23.4, 46.8), (-24.7, 57.3), (-18.2, 57.8), (-17.8, 54.0), (-17.2, 54.2)]),
    (-49, 50, '', 0, 0.0, [(-48.9, 48.9), (-48.6, 46.1), (-51.8, 45.8), (-52.1, 48.6), (-54.2, 48.4), (-54.9, 55.5), (-44.1, 56.6), (-43.8, 52.8), (-43.4, 49.4)]),
    (8, 51, '', 0, 0.0, [(12.1, 50.7), (12.4, 50.7), (12.6, 45.8), (12.8, 41.1), (4.7, 41.2), (3.8, 47.9), (3.7, 50.4), (4.1, 50.5), (3.7, 56.3), (3.3, 62.7), (10.1, 63.5)]),
    (37, 52, '', 1, 0.0, [(33.4, 57.4), (40.7, 57.4), (40.7, 47.1), (33.4, 47.1)]),
    (-36, 53, 'aqua', 1, 0.0, [(-42.9, 52.5), (-41.5, 52.6), (-41.7, 59.8), (-34.2, 60.8), (-33.8, 57.5), (-38.5, 56.9), (-38.4, 56.0), (-33.6, 56.7), (-33.4, 54.3), (-31.8, 54.6), (-31.6, 53.5), (-32.5, 53.3), (-31.3, 40.2), (-41.9, 39.1)]),
    (-28, 53, '', 0, 0.0, [(-32.4, 59.4), (-25.0, 60.0), (-24.7, 57.3), (-23.4, 46.8), (-23.7, 46.8), (-30.7, 46.0), (-31.6, 53.5), (-31.8, 54.6)]),
]
PAINTS = dict(plum=0x7d4650, ochre=0xd2934a, red=0xa8483f, deep=0x8f4038, white=0xf1f2ef, yellow=0xe6b93e, orange=0xbd7a42, mustard=0xc9952f, brick=0x9f4a42, scarlet=0xb8544a, rust=0x874640, grey=0x8b8376, brown=0x6d5642, tan=0xb58a4a)
ORDER = list(PAINTS)

# The fronts, left to right from the harbour: a spot in each one's plan, its paint, its windows' and its edges' paint, eave, ridge, what's in the gable, rows of windows ( how far across, 0 to 1 from the left; how high their middles are ), and its shop
FRONTS = [
    ((78, -42), "plum", "white", "plum", 7.8, 12.7, ("win", 9.0), [((0.17, 0.33, 0.7), 6.2), ((0.17, 0.33, 0.7), 3.8)], ("shop", "plum", 0)),
    ((66, -42), "ochre", "white", "ochre", 8.2, 12.9, ("win", 9.1), [((0.17, 0.56, 0.79), 6.3), ((0.17, 0.56, 0.79), 3.7)], ("arches", "ochre", 0)),
    ((59, -42), "red", "green", "red", 8.2, 10.6, ("round", 8.9), [((0.2, 0.83), 6.3), ((0.2, 0.83), 3.7)], ("shop", "red", 0)),
    ((51, -42), "deep", "green", "deep", 8.2, 12.8, ("win", 9.4), [((0.18, 0.35, 0.75), 6.4), ((0.18, 0.35, 0.75), 3.75)], ("shop", "deep", 0.77)),
    ((43, -42), "white", "white", "white", 7.6, 11.7, ("win", 8.6), [((0.16, 0.36, 0.64, 0.84), 6.1), ((0.13, 0.33, 0.64), 3.6)], ("shop", "white", 0.86)),
    ((35, -42), "white", "white", "white", 7.6, 12.1, ("win", 8.7), [((0.27, 0.6, 0.8), 6.1), ((0.27, 0.6, 0.8), 3.6)], ("shop", "white", 0)),
    ((21, -40), "rust", "white", "rust", 7.6, 11.6, ("round", 8.8), [((0.2, 0.6, 0.82), 6.5), ((0.2, 0.6, 0.82), 4.0)], ("shop", "rust", 0)),
    ((12, -42), "yellow", "white", "yellow", 7.7, 11.9, ("win", 9.6), [((0.24, 0.45, 0.65, 0.84), 7.0), ((0.24, 0.45, 0.65, 0.84), 4.4)], ("shop", "yellow", 0)),
    ((5, -35), "brick", "grey", "brick", 6.9, 10.4, ("round", 7.9), [((0.24, 0.48, 0.82), 5.7), ((0.24, 0.48, 0.82), 3.6)], ("shop", "brick", 0.18)),
    ((-1, -40), "orange", "orange", "orange", 6.9, 10.0, ("round", 8.1), [((0.22, 0.52, 0.8), 5.9), ((0.22, 0.52, 0.8), 3.6)], ("shop", "orange", 0)),
    ((-9, -35), "mustard", "grey", "mustard", 7.2, 12.1, ("clock", 9.4), [((0.26, 0.62, 0.82), 6.3), ((0.26, 0.62, 0.82), 3.7)], ("arches", "mustard", 0.12)),
    ((-16, -35), "white", "white", "white", 7.3, 11.2, ("small", 8.9), [((0.12, 0.38, 0.72), 6.2), ((0.18, 0.38, 0.75), 3.9)], ("shop", "white", 0.88)),
    ((-22, -34), "white", "white", "white", 7.3, 11.3, ("small", 9.0), [((0.27, 0.56, 0.79), 6.1), ((0.27, 0.56, 0.79), 3.7)], ("shop", "white", 0)),
    ((-31, -32), "rust", "leaf", "rust", 8.2, 12.9, ("win", 9.8), [((0.2, 0.39, 0.76), 7.0), ((0.2, 0.39, 0.61, 0.77), 4.6)], ("shop", "rust", 0.93)),
    ((-40, -32), "brick", "green", "brick", 8.4, 13.4, ("win", 9.7), [((0.21, 0.49, 0.66, 0.84), 7.2), ((0.21, 0.49, 0.66, 0.84), 4.7)], ("shop", "brick", 0.06)),
    ((-51, -21), "scarlet", "grey", "grey", 8.3, 13.3, ("win", 9.8), [((0.19, 0.38, 0.58, 0.79), 7.3), ((0.19, 0.38, 0.58, 0.79), 4.75)], ("arches", "scarlet", 0.9)),
    ((-57, -33), "deep", "grey", "deep", 7.7, 11.6, ("win", 8.6), [((0.25, 0.78), 6.4), ((0.25, 0.78), 3.9)], ("shop", "deep", 0)),
]
# What isn't a warehouse or the hotel: the museum's and what stands apart; the game has them as they are.
LEFT = [(106, 28), (37, 52), (64, 64), (75, 65), (88, 63), (64, 42), (72, 38), (81, 40)]
# The hotel: brick, gables side by side.
HOTEL = lambda x, z: x > 24 and z > -30  # noqa: E731


def rise(z):
    """The ground, up the hill behind."""
    return float(np.interp(z, (8, 20, 40, 60), (0, 0.9, 2.7, 4.4)))


def boards():
    """Every paint in one picture, a column each: broad old boards, seven to 1.5 m, some paler than the next."""
    rnd = np.random.default_rng(6)
    H, N, n = 140, 1792, len(ORDER)
    y, x = np.mgrid[0:H, 0:N]
    c = np.array([rgb(PAINTS[q]) for q in ORDER])[np.minimum(x * n // N, n - 1)]
    t = (y % 20 + 0.5) / 20
    one = rnd.normal(0, 0.035, (7, n))[y // 20, np.minimum(x * n // N, n - 1)]
    c = c * (1 + one + 0.05 * noise((H, N), 5, 40, rnd))[..., None] * ((1.05 - 0.1 * t) * np.where(t > 0.88, 0.62, 1.0))[..., None]
    return picture("br_boards", np.clip(c, 0, 1), 0.8)


def pantiles(name, tones, seed):
    """Rows of S-shaped clay tiles, 0.25 by 0.33 m, no two quite alike, moss here and there; 3 m to the picture."""
    rnd = np.random.default_rng(seed)
    N = 768
    y, x = np.mgrid[0:N, 0:N]
    w, h = N // 12, N // 9
    i, j = x // w, y // h
    pal = np.array([rgb(t) for t in tones])
    c = pal[rnd.integers(0, len(tones), (10, 12))[j, i]]
    u, v = (x % w) / w, (y % h) / h
    c = c * (0.72 + 0.42 * np.sin(math.pi * np.clip(u * 1.25, 0, 1)) * (0.85 + 0.15 * v) - 0.35 * (v > 0.93) * (u < 0.8))[..., None]
    moss = np.clip(noise((N, N), 90, 60, rnd) * 1.6 - 0.75, 0, 0.5)[..., None]
    return picture(name, np.clip(c * (1 - moss) + moss * rgb(0x5d6a3e), 0, 1), 0.9)


class Paint:
    def __init__(self, sheet, name):
        self.s, self.i = sheet, ORDER.index(name)

    def poly(self, *pts):
        n = len(self.s.at)
        self.s.poly(*pts)
        for j in range(n, len(self.s.at)):
            u, v = self.s.at[j]
            self.s.at[j] = ((self.i + 0.5 + 0.3 * math.sin(0.9 * u)) / len(ORDER), v)


def cut(ring, off, way):
    """The part of a plan on one side of a line: off( p ) its distance over, way 1 or -1."""
    o = []
    for a, b in zip(ring, ring[1:] + ring[:1]):
        s, t = off(a) * way, off(b) * way
        if s >= 0:
            o.append(a)
        if s * t < 0:
            q = s / (s - t)
            o.append((a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q))
    return [p for i, p in enumerate(o) if math.dist(p, o[i - 1]) > 0.02]


def grown(ring, d):
    """A plan a little wider all round."""
    ring = [p for i, p in enumerate(ring) if math.dist(p, ring[i - 1]) > 0.05]
    o = []
    for i, p in enumerate(ring):
        (ax, az), (bx, bz) = ring[i - 1], ring[(i + 1) % len(ring)]
        m, n = math.dist(p, (ax, az)), math.dist(p, (bx, bz))
        u, v = ((p[1] - az) / m, -(p[0] - ax) / m), ((bz - p[1]) / n, -(bx - p[0]) / n)
        k = max(0.45, 1 + u[0] * v[0] + u[1] * v[1])
        o.append((p[0] + (u[0] + v[0]) * d / k, p[1] + (u[1] + v[1]) * d / k))
    return o


class Bryggen(Wharf):
    def __init__(self):
        super().__init__()
        m = self.m
        self.lap = self.skin(boards(), 1.5, "br_lap")
        self.old = self.skin(pantiles("br_old", (0x9c5a48, 0x8a4e42, 0xa9664e, 0x6f5450, 0x7c6258), 2), 3.0, "br_oldtiles")
        self.new = self.skin(pantiles("br_new", (0xa9503a, 0x9c4735, 0xb25a40, 0x8f4434), 5), 3.0, "br_newtiles")
        self.brick, self.boardwalk = self.skin(bricks("br_brick", 0x7c4638, 0.8), 3.0, "br_brick"), self.skin(planks(), 4.0, "br_planks")
        self.trims = dict(white=self.white, green=m("br_green", 0x6f8468, 0.7), leaf=m("br_leaf", 0x5c8f55, 0.7), grey=m("br_grey", 0x9aa294, 0.8), **{n: m("br_t" + n, PAINTS[n], 0.75) for n in ORDER if n not in ("white", "grey")})
        self.wood, self.dial, self.rock, self.iron = m("br_wood", 0x8a5230, 0.8), m("br_dial", 0xf4f2e6, 0.6), m("br_rock", 0x8c8a84, 0.95), m("br_iron", 0x4a2f2a, 0.8)

    def pane_at(self, F, s, y, w, h, trim, across=2, up=3, d=0.0, shop=False):
        """A window on a wall: glass, its bars, a wide board round it, a sill."""
        a, b, y0, y1 = s - w / 2, s + w / 2, y - h / 2, y + h / 2
        g = self.shop if shop else self.pane
        n, r = len(g.pts), self.roll
        g.pts += [F(b, y0, d + 0.02), F(a, y0, d + 0.02), F(a, y1, d + 0.02), F(b, y1, d + 0.02)]
        u, t = (r.random(), w / 6) if shop else (r.choice((0, 0, 0, 1, 2, 3)) / 4 + 0.012, 0.236)
        g.at += [(u + t, 0.04), (u, 0.04), (u, 0.94), (u + t, 0.94)]
        g.faces.append((n, n + 1, n + 2, n + 3))
        for i in range(1, across):
            self.board(trim, F, a + w * i / across, 0.09 if i * 2 == across else 0.05, y0, y1, d + 0.06)
        for i in range(1, up):
            q = y0 + h * i / up
            self.board(trim, F, s, w, q - 0.025, q + 0.025, d + 0.05)
        for q in (a - 0.05, b + 0.05):
            self.board(trim, F, q, 0.13, y0 - 0.02, y1 + 0.02, d + 0.1)
        self.board(trim, F, s, w + 0.24, y1 + 0.02, y1 + 0.15, d + 0.12)
        self.board(trim, F, s, w + 0.26, y0 - 0.12, y0 - 0.02, d + 0.12)

    def hole(self, F, s, y, w, h, trim, across=2, up=2):
        """A plain window for the sides and the lanes: one board behind the glass, thin bars on it."""
        self.board(trim, F, s, w + 0.26, y - h / 2 - 0.13, y + h / 2 + 0.13, 0.05)
        g, u = self.pane, self.roll.choice((0, 0, 1, 2, 3)) / 4 + 0.012
        n = len(g.pts)
        a, b, y0, y1 = s - w / 2, s + w / 2, y - h / 2, y + h / 2
        g.pts += [F(b, y0, 0.075), F(a, y0, 0.075), F(a, y1, 0.075), F(b, y1, 0.075)]
        g.at += [(u + 0.236, 0.04), (u, 0.04), (u, 0.94), (u + 0.236, 0.94)]
        g.faces.append((n, n + 1, n + 2, n + 3))
        if across > 1:
            self.k.poly(trim, F(s + 0.04, y0, 0.1), F(s - 0.04, y0, 0.1), F(s - 0.04, y1, 0.1), F(s + 0.04, y1, 0.1))
        for i in range(1, up):
            q = y0 + h * i / up
            self.k.poly(trim, F(b, q - 0.03, 0.1), F(a, q - 0.03, 0.1), F(a, q + 0.03, 0.1), F(b, q + 0.03, 0.1))

    def disc(self, m, F, s, y, r, d, n=16, squash=1.0):
        self.k.poly(m, *[F(s - r * math.sin(2 * math.pi * i / n), y + r * squash * math.cos(2 * math.pi * i / n), d) for i in range(n)])

    def arch(self, m, F, s, w, y0, top, d, n=8):
        """A round-headed opening's face."""
        r = w / 2
        self.k.poly(m, F(s + r, y0, d), F(s - r, y0, d), *[F(s - r * math.cos(math.pi * i / n), top - r + r * math.sin(math.pi * i / n), d) for i in range(n + 1)])

    def gable(self, ring, d, at, eave, ridge, skin, tiles, trim, over=0.35, foot=-3.0, wide=None):
        """Walls up to a pitched roof over any plan: `d` which way its ridge runs, through `at`. Gives back its walls."""
        ring = right(ring)
        off = lambda p: (p[0] - at[0]) * d[1] - (p[1] - at[1]) * d[0]  # noqa: E731
        half = wide / 2 if wide else max(abs(off(p)) for p in ring)
        slope = (ridge - eave) / half
        up = lambda p: ridge - abs(off(p)) * slope  # noqa: E731
        walls = []
        for a, b in zip(ring, ring[1:] + ring[:1]):
            if math.dist(a, b) < 0.05:
                continue
            F = edge(a, b)
            walls.append(F)
            s, t = off(a), off(b)
            peak = []
            if s * t < 0:
                q = s / (s - t)
                p = (a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q)
                peak = [(p[0], up(p), p[1])]
            skin.poly((b[0], foot, b[1]), (a[0], foot, a[1]), (a[0], up(a), a[1]), *peak, (b[0], up(b), b[1]))
        wide = grown(ring, over)
        for way in (1, -1):
            half_ = cut(wide, off, way)
            if len(half_) < 3:
                continue
            top = [(p[0], up(p) + 0.16, p[1]) for p in half_]
            k = max(range(len(top)), key=lambda i: math.dist(top[i], top[i - 1]) * math.dist(top[i], top[(i + 1) % len(top)]))
            top = top[k - 1:] + top[:k - 1]
            tiles.poly(*top[::-1])
            low = [(x, y - 0.2, z) for x, y, z in top]
            self.k.poly(trim, *low)
            for i, p in enumerate(top):
                q = top[(i + 1) % len(top)]
                if abs(off((p[0], p[2]))) < 0.03 and abs(off((q[0], q[2]))) < 0.03:
                    continue
                self.k.poly(trim, low[(i + 1) % len(top)], low[i], p, q)
        self.last = up
        return walls

    def front(self, spot, paint, win, rim, eave, ridge, top, rows, shop):
        ring = min(PLANS, key=lambda q: math.dist(q[:2], spot))[5]
        ring = right(ring)
        ring = [p for i, p in enumerate(ring) if math.dist(p, ring[i - 1]) > 0.3]
        looks = lambda F: F(0, 0, 1)[2] - F(0, 0, 0)[2]  # noqa: E731
        zmin = min(p[1] for p in ring)
        near = [p for p in ring if p[1] < zmin + 2.2]
        l, r = max(near, key=lambda p: p[0]), min(near, key=lambda p: p[0])
        G = edge(l, r)
        if looks(G) > 0:
            G = edge(r, l)
        o, p = G(0, 0, 0), G(0, 0, -1)
        d = (p[0] - o[0], p[2] - o[2])
        w, T, R = G.long, self.trims[win], self.trims[rim]
        ring = [q for q in ring if q[1] >= zmin + 2.2 or q in (l, r)]
        self.gable(ring, d, (o[0], o[2]), eave, ridge, Paint(self.lap, paint), self.new if paint in ("plum", "ochre", "red", "deep") else self.old, R, 0.3, wide=w)
        s = lambda f: w * (0.5 - f) * (1 if G(1, 0, 0)[0] > G(0, 0, 0)[0] else -1)  # noqa: E731
        k = self.k
        for e in (-1, 1):                                                                     # corner boards and the boards up its gable
            self.board(R, G, e * (w / 2 - 0.1), 0.2, 0, eave - 0.1, 0.05)
            bar(k, R, G(e * (w / 2 + 0.3), eave - 0.24, 0.3), G(0, ridge + 0.03, 0.3), 0.1, 0.34)
        kind, y = top
        if kind == "round":
            self.disc(T, G, 0, y, 0.52, 0.06)
            self.disc(self.ink, G, 0, y, 0.38, 0.08)
            self.board(T, G, 0, 0.07, y - 0.4, y + 0.4, 0.12)
            self.board(T, G, 0, 0.8, y - 0.035, y + 0.035, 0.12)
        elif kind == "clock":
            for e in (-1.05, 1.05):
                self.pane_at(G, e, y - 0.1, 0.6, 1.3, T, 1, 3)
            self.disc(self.ink, G, 0, y + 0.1, 0.72, 0.1, 20)
            self.disc(self.dial, G, 0, y + 0.1, 0.64, 0.12, 20)
            bar(k, self.ink, G(0, y + 0.1, 0.16), G(0.1, y + 0.6, 0.16), 0.05)
            bar(k, self.ink, G(0, y + 0.1, 0.16), G(-0.36, y + 0.2, 0.16), 0.06)
        else:
            self.pane_at(G, 0, y, 0.62 if kind == "small" else 1.0, 1.0 if kind == "small" else 1.4, T)
        n = max(len(q[0]) for q in rows)
        for across, y in rows:
            for f in across:
                self.pane_at(G, s(f), y, 1.12 if w / n > 1.8 else 0.98, 1.6, T)
        # Its ground floor: a board over the shop, big panes in brown wood, a door; the way in to the yard behind.
        style, _, gate = shop
        head = min(q[1] for q in rows) - 1.12
        k.box(R, (w - 0.1, 0.14, 0.3), (0, head, 0.12), G)
        k.box(self.rock, (w - 0.06, 0.32, 0.12), (0, -0.05, 0.03), G)
        tall = min(head - 0.2, 2.35)
        way = 1.9 if gate else 0.0
        if gate:
            c = s(gate)
            c = max(-w / 2 + 1.15, min(w / 2 - 1.15, c))
            self.arch(T if win != rim else self.wood, G, c, 2.15, 0.0, tall + 0.2, 0.06)
            self.arch(self.ink, G, c, 1.75, 0.0, tall, 0.09)
        free = [(-w / 2 + 0.35, w / 2 - 0.35)]
        if gate:
            free = [(-w / 2 + 0.35, c - way / 2 - 0.35), (c + way / 2 + 0.35, w / 2 - 0.35)]
        lit = self.white if paint in ("white", "ochre") else self.wood
        for a, b in free:
            if b - a < 1.2:
                continue
            if style == "arches":
                n = max(1, round((b - a) / 2.3))
                for i in range(n):
                    c_ = a + (b - a) * (i + 0.5) / n
                    self.arch(T, G, c_, 1.7, 0.25, tall + 0.12, 0.06)
                    self.arch(self.ink, G, c_, 1.4, 0.35, tall - 0.05, 0.08)
                    self.board(T, G, c_, 0.08, 0.35, tall - 0.05, 0.13)
                    self.board(T, G, c_, 1.4, 1.5, 1.58, 0.13)
                continue
            door = 1.1 if b - a > 3 else 0
            m = (a + b) / 2
            for p, q in ([(a, m - door / 2 - 0.1), (m + door / 2 + 0.1, b)] if door else [(a, b)]):
                self.pane_at(G, (p + q) / 2, (0.55 + tall) / 2, q - p - 0.2, tall - 0.55, lit, max(1, round((q - p) / 1.2)), 1, shop=True)
                k.box(lit, (q - p, 0.42, 0.08), ((p + q) / 2, 0.02, 0.05), G)
            if door:
                self.face(self.ink, G, m - 0.5, m + 0.5, 0.05, tall, 0.03)
                self.pane_at(G, m, tall * 0.62, 0.66, tall * 0.5, lit, 2, 3, 0.02)

    def store(self, plan, roll):
        """A warehouse in the yards: old boards, small panes, open lofts along its sides, a hoist's dormer over the lane."""
        cx, cz, tag, floors, _, ring = plan
        ring = right(ring)
        best = None
        for a, b in zip(ring, ring[1:] + ring[:1]):
            t = math.atan2(b[1] - a[1], b[0] - a[0])
            c, s_ = math.cos(t), math.sin(t)
            U, W = [p[0] * c + p[1] * s_ for p in ring], [-p[0] * s_ + p[1] * c for p in ring]
            u, w = max(U) - min(U), max(W) - min(W)
            if best is None or u * w < best[0]:
                mu, mw = (max(U) + min(U)) / 2, (max(W) + min(W)) / 2
                best = (u * w, (c, s_) if u >= w else (-s_, c), (mu * c - mw * s_, mu * s_ + mw * c), max(u, w), min(u, w))
        _, d, at, long, wide = best
        g = min(rise(p[1]) for p in ring)
        if HOTEL(cx, cz):
            up = max(4 if cx > 60 else 3, floors) * 2.9
            if wide > 13:                                                                      # ( side by side gables over one wide plan )
                d = d if abs(d[1]) > 0.7 else (-d[1], d[0])
            eave = g + 7.6 + (cx % 3) * 0.8
            walls = self.gable(ring, d, at, eave, eave + min(5.0, wide * 0.42), self.brick, self.new, self.iron, 0.3, g - 3)
            for F in walls:
                n = int(F.long // 3.4)
                for i in range(n):
                    for y in (1.7, 4.4, 6.9):
                        if g + y + 0.9 < self.last(F((i + 0.5) / n * F.long - F.long / 2, 0, 0)[::2]):
                            self.hole(F, (i + 0.5) / n * F.long - F.long / 2, g + y, 1.0, 1.5, self.iron, 2, 1)
            return
        paint = {"red": "brick", "orange": "orange", "aqua": "grey"}.get(tag) or roll.choice(("brick", "red", "tan", "tan", "mustard", "grey", "brown", "brown", "rust"))
        trim = self.trims[paint] if roll.random() < 0.6 else self.wood
        eave = g + (5.3 if cz < 15 else 4.6) + roll.uniform(-0.3, 0.5)
        walls = self.gable(ring, d, at, eave, eave + min(4.6, wide * 0.46), Paint(self.lap, paint), self.old if roll.random() < 0.45 else self.new, trim, 0.4, g - 3)
        for F in walls:
            n = int(F.long // 3.0)
            for i in range(n):
                q = (i + 0.5) / n * F.long - F.long / 2
                r = roll.random()
                if r < 0.4:
                    self.hole(F, q, g + 1.55, 1.0, 1.35, trim, 2, 3)
                elif r < 0.62:                                                                 # double doors, strap hinges
                    for e in (-0.42, 0.42):
                        self.board(self.wood, F, q + e, 0.8, g + 0.05, g + 2.1, 0.06)
                    self.board(trim, F, q, 1.9, g + 2.1, g + 2.25, 0.1)
                if F.long > long * 0.6 and roll.random() < 0.55:                                # an open loft
                    self.face(self.ink, F, q - 1.2, q + 1.2, g + 3.3, g + 4.35, 0.03)
                    for e in (-1.2, 0, 1.2):
                        self.board(trim, F, q + e, 0.14, g + 3.2, g + 4.45, 0.09)
                    self.board(trim, F, q, 2.6, g + 3.12, g + 3.3, 0.1)
                elif roll.random() < 0.6:
                    self.hole(F, q, g + 3.75, 0.85, 1.1, trim, 2, 2)

    def alleys(self):
        """Boards underfoot between the warehouses, as far back as the ground's level."""
        self.boardwalk.poly((-51.5, 0.09, -30), (-51.5, 0.09, 11), (24, 0.09, 11), (24, 0.09, -30))


def bryggen():
    b = Bryggen()
    roll = random.Random(9)
    only = os.environ.get("ONLY")
    used = []
    for q in FRONTS:
        ring = min(PLANS, key=lambda p: math.dist(p[:2], q[0]))
        used.append(ring)
        b.front(*q)
    for plan in PLANS:
        if plan in used or plan[:2] in LEFT or only:
            continue
        b.store(plan, roll)
    b.alleys()
    return b


if __name__ == "__main__":
    out_, name = sys.argv[1], sys.argv[2]
    reset()
    b = bryggen()
    o = join([s.solid(t) for s, t in b.skins if s.faces] + [b.k.node("kit", 0.01, 1.0, 1, ground=False)], name)
    shade(o, 5.0, 0.55, 10, True)
    export(os.path.join(out_, name + ".glb"), [o])
    if len(sys.argv) > 3:
        at = [float(v) for v in os.environ.get("AT", "10,4,-20,110").split(",")]
        look(sys.argv[3], tuple(at[:3]), at[3], [tuple(float(v) for v in q.split(",")) for q in os.environ["FROM"].split(";")] if "FROM" in os.environ else ((0, 8), (35, 25), (325, 25), (180, 40)), 900)
