"""St John's, Newfoundland, for City Drive: the painted wooden rows of Gower, Victoria, Bond and Prescott Streets.
  python jellybean.py OUT st-johns-rows [preview]
x along compass 40.5 ( up Gower Street ), z to the right of that ( down to the harbour ), from 47.56669, -52.70715; y 0 is the street's ground there. Metres.
Each house's plan is the open map's ( OpenStreetMap contributors ); the ground's heights are the game's own ( off the open Terrarium tiles ). What the houses look like is off photos,
looked at only: which house is which colour and shape is made up in the manner of the street."""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
import numpy as np  # noqa: E402
from brickwork import edge  # noqa: E402
from fishwharf import Wharf  # noqa: E402
from glasstower import lid, right  # noqa: E402
from lib import export, join, reset  # noqa: E402
from mason import shade  # noqa: E402
from painted import look, noise, picture, rgb  # noqa: E402

# The ground, every 20 m: x from -120 along each row, z from -120 down the rows; metres over the middle's.
GROUND = np.array([
    (19.7, 19.1, 19.7, 20.2, 19.1, 17.2, 16.1, 14.7, 13.6, 13.3, 12.6, 11.9, 11.6),
    (16.6, 17.8, 17.3, 16.2, 15.3, 13.8, 12.9, 11.8, 11.5, 11.0, 10.5, 9.7, 9.9),
    (13.0, 13.8, 13.4, 12.8, 11.6, 10.6, 9.4, 9.0, 8.6, 8.7, 8.6, 8.5, 8.5),
    (11.4, 12.2, 11.6, 11.3, 10.4, 8.7, 7.9, 7.0, 6.6, 6.4, 6.3, 6.0, 6.4),
    (9.2, 9.4, 9.0, 7.8, 6.4, 5.9, 5.5, 4.2, 3.8, 3.8, 4.3, 3.9, 4.5),
    (6.4, 6.3, 5.8, 4.9, 3.8, 3.0, 2.5, 1.8, 1.6, 1.8, 1.7, 1.7, 1.7),
    (2.1, 2.5, 2.7, 2.3, 1.2, 0.3, 0.0, -0.2, -0.4, -0.5, -1.0, -0.6, -0.7),
    (-0.5, -0.6, -0.8, -1.0, -1.8, -2.2, -2.6, -3.0, -3.2, -3.7, -2.9, -4.0, -3.7),
    (-3.8, -3.6, -3.5, -3.8, -4.5, -4.8, -5.6, -5.8, -6.0, -5.8, -6.3, -7.0, -6.5),
    (-6.5, -6.4, -6.4, -6.7, -7.0, -7.4, -7.9, -8.3, -8.4, -8.8, -9.1, -8.9, -8.3),
    (-9.1, -9.2, -9.5, -9.9, -10.1, -10.6, -10.8, -11.2, -11.6, -11.5, -12.2, -11.2, -10.2),
    (-12.4, -11.9, -13.8, -13.6, -14.1, -14.5, -15.1, -15.2, -15.1, -14.7, -14.2, -14.8, -14.9),
    (-14.1, -14.0, -14.9, -15.3, -15.4, -16.6, -16.6, -16.6, -17.0, -17.3, -16.7, -15.6, -16.3),
])

# ( which way they face ), [ each house's plan ]
STREETS = [
    ((0, 1), [  # gower north: 18
        [(-81.1, -8.0), (-91.5, -7.8), (-92.5, -12.7), (-92.0, -18.1), (-81.1, -18.4)],
        [(-73.9, -7.3), (-81.1, -7.2), (-81.2, -14.6), (-74.1, -14.6)],
        [(-68.1, -7.3), (-73.9, -7.3), (-74.1, -15.1), (-68.1, -15.0)],
        [(-62.1, -15.1), (-68.1, -15.0), (-68.1, -7.3), (-62.0, -7.4)],
        [(-62.1, -20.2), (-58.8, -20.1), (-57.4, -18.1), (-57.4, -15.1), (-55.7, -15.1), (-55.5, -7.5), (-62.0, -7.4)],
        [(-51.8, -18.2), (-44.6, -18.4), (-44.4, -8.4), (-51.5, -8.4)],
        [(-32.6, -17.1), (-44.6, -17.2), (-44.4, -8.1), (-31.7, -8.1)],
        [(-24.7, -7.7), (-26.0, -16.7), (-32.5, -15.7), (-31.7, -8.1)],
        [(-26.0, -16.2), (-19.0, -16.0), (-17.6, -7.3), (-24.6, -7.2)],
        [(-19.0, -16.0), (-17.7, -7.6), (-10.6, -7.8), (-11.9, -16.2)],
        [(14.3, -16.2), (14.2, -20.2), (6.4, -19.7), (7.6, -12.7), (11.8, -13.0)],
        [(14.3, -16.2), (11.8, -13.0), (7.6, -12.7), (8.0, -8.3), (18.2, -8.2), (18.1, -16.1)],
        [(24.1, -16.6), (24.1, -19.1), (17.8, -19.1), (18.2, -8.2), (24.0, -8.2), (24.0, -9.0), (23.4, -9.0), (23.4, -16.6)],
        [(29.8, -16.6), (23.4, -16.6), (23.4, -9.0), (24.0, -9.0), (24.0, -7.8), (29.8, -7.8)],
        [(36.1, -16.7), (29.8, -16.6), (29.8, -7.8), (36.2, -7.9)],
        [(42.1, -16.7), (36.1, -16.7), (36.2, -7.9), (42.1, -7.9)],
        [(42.0, -18.0), (42.1, -8.9), (48.4, -8.9), (48.3, -18.1)],
        [(56.3, -16.8), (48.3, -16.7), (48.4, -8.0), (56.5, -8.1)],
    ]),
    ((0, -1), [  # gower south: 7
        [(7.9, 10.9), (8.3, 16.0), (17.1, 15.4), (16.7, 10.4)],
        [(8.3, 16.0), (8.7, 21.2), (17.4, 20.5), (17.1, 15.4)],
        [(28.2, 10.6), (20.4, 10.7), (20.5, 20.3), (28.3, 20.3)],
        [(35.4, 10.2), (28.2, 10.6), (28.3, 19.3), (35.7, 19.2)],
        [(41.8, 10.1), (35.4, 10.2), (35.7, 20.3), (42.0, 20.1)],
        [(47.0, 9.9), (41.8, 10.1), (42.0, 16.1), (47.2, 16.0)],
        [(54.0, 9.7), (47.0, 9.9), (47.2, 17.5), (54.2, 17.2)],
    ]),
    ((0, -1), [  # gower south, on: 2
        [(88.6, 9.5), (93.3, 9.4), (93.7, 21.8), (86.6, 21.9)],
        [(93.3, 9.9), (100.5, 9.7), (100.6, 17.8), (93.6, 18.6)],
    ]),
    ((-1, 0), [  # victoria east: 7
        [(0.3, -58.6), (-1.0, -66.0), (7.1, -66.7), (8.4, -59.3)],
        [(1.2, -52.0), (0.3, -58.6), (13.7, -59.8), (14.6, -54.5), (9.8, -53.9), (10.1, -52.8)],
        [(2.7, -45.0), (1.7, -52.1), (10.1, -52.8), (11.1, -45.7)],
        [(3.5, -38.6), (2.7, -45.0), (11.8, -45.8), (12.7, -39.6)],
        [(13.5, -33.6), (12.7, -39.6), (3.5, -38.6), (4.3, -32.7)],
        [(5.4, -26.6), (4.3, -32.7), (13.5, -33.6), (14.6, -27.3)],
        [(6.4, -19.7), (5.4, -26.6), (13.4, -27.2), (14.2, -20.2)],
    ]),
    ((1, 0), [  # victoria west: 7
        [(-28.2, -63.7), (-19.8, -64.4), (-18.7, -57.3), (-27.1, -56.0)],
        [(-18.7, -57.3), (-18.2, -51.3), (-26.1, -48.7), (-27.1, -56.0)],
        [(-26.1, -48.7), (-25.0, -42.7), (-16.8, -44.0), (-18.2, -51.3)],
        [(-25.0, -42.7), (-24.1, -36.6), (-15.9, -37.9), (-16.8, -44.0)],
        [(-24.1, -36.6), (-23.1, -30.6), (-14.9, -31.9), (-15.9, -37.9)],
        [(-23.2, -31.2), (-23.7, -34.3), (-34.3, -33.0), (-33.3, -25.5), (-25.6, -26.6), (-26.3, -30.1)],
        [(-23.9, -31.0), (-22.9, -24.5), (-18.8, -25.2), (-18.6, -24.0), (-13.8, -24.7), (-14.9, -31.9), (-23.1, -30.6)],
    ]),
    ((-1, 0), [  # victoria low: 9
        [(28.2, 10.6), (20.4, 10.7), (20.5, 20.3), (28.3, 20.3)],
        [(8.3, 16.0), (8.7, 21.2), (17.4, 20.5), (17.1, 15.4)],
        [(8.7, 21.2), (9.2, 26.3), (17.6, 25.6), (17.4, 20.5)],
        [(9.2, 26.3), (9.6, 31.2), (18.1, 30.1), (17.6, 25.6)],
        [(9.6, 31.2), (10.0, 35.8), (18.8, 34.8), (18.1, 30.1)],
        [(12.4, 46.6), (22.6, 45.9), (23.2, 55.2), (13.0, 55.9)],
        [(13.0, 55.9), (14.0, 69.3), (24.4, 68.4), (24.2, 66.5), (28.0, 66.1), (27.3, 58.4), (23.6, 58.9), (23.2, 55.2)],
        [(24.4, 68.4), (25.5, 77.9), (30.3, 77.7), (30.5, 80.6), (15.5, 81.8), (14.0, 69.3)],
        [(15.5, 81.8), (16.2, 87.1), (25.0, 86.5), (24.5, 81.1)],
    ]),
    ((0, -1), [  # bond: 10
        [(20.2, -67.9), (15.3, -67.4), (16.3, -59.5), (20.9, -59.8)],
        [(20.2, -67.9), (24.9, -68.4), (25.7, -60.2), (20.9, -59.8)],
        [(29.8, -68.7), (24.9, -68.4), (25.7, -60.2), (30.4, -60.6)],
        [(29.8, -68.7), (35.5, -69.1), (36.0, -61.0), (30.4, -60.6)],
        [(41.7, -69.7), (35.5, -69.1), (36.1, -61.7), (42.1, -62.1)],
        [(41.7, -69.7), (48.0, -70.2), (48.8, -61.9), (42.2, -61.3)],
        [(53.8, -70.6), (48.0, -70.2), (48.8, -61.9), (55.0, -62.0)],
        [(59.9, -71.3), (53.8, -70.6), (55.0, -62.0), (60.8, -62.6)],
        [(67.0, -72.1), (59.9, -71.3), (60.9, -62.1), (68.2, -62.8)],
        [(67.0, -72.1), (68.2, -62.8), (71.0, -59.8), (78.1, -71.0), (77.0, -73.0)],
    ]),
    ((1, 0), [  # prescott west: 5
        [(57.7, -41.4), (59.4, -43.5), (59.4, -46.0), (55.0, -45.8), (54.9, -48.2), (46.4, -48.0), (46.7, -41.6)],
        [(56.1, -35.2), (57.7, -41.4), (46.7, -41.6), (46.9, -37.2), (46.1, -37.2), (46.0, -35.5)],
        [(46.3, -29.1), (46.0, -35.5), (55.4, -35.2), (55.5, -29.2)],
        [(55.5, -22.8), (55.5, -29.2), (45.8, -29.1), (45.9, -27.8), (44.2, -26.4), (44.3, -22.8)],
        [(48.2, -22.7), (55.5, -22.8), (55.6, -16.8), (48.3, -16.7)],
    ]),
    ((1, 0), [  # prescott west, new: 4
        [(43.7, 26.0), (54.2, 25.5), (54.4, 27.3), (55.2, 27.8), (54.4, 30.9), (44.0, 31.5)],
        [(44.0, 31.5), (54.4, 30.9), (55.5, 35.0), (54.8, 36.3), (44.3, 36.9)],
        [(44.3, 36.9), (54.8, 36.3), (54.9, 38.3), (55.8, 38.8), (55.0, 41.9), (44.6, 42.5)],
        [(44.6, 42.5), (55.0, 41.9), (55.9, 45.9), (55.1, 47.2), (44.6, 47.8)],
    ]),
    ((-1, 0), [  # prescott east: 4
        [(73.4, 16.9), (73.3, 9.4), (80.2, 9.1), (80.6, 16.7)],
        [(73.7, 23.6), (73.4, 16.9), (80.6, 16.7), (80.9, 23.2)],
        [(81.2, 29.9), (80.9, 23.2), (73.7, 23.6), (74.1, 30.3)],
        [(82.4, 48.7), (82.8, 56.3), (74.8, 56.7), (74.4, 49.1)],
    ]),
]

# The Battery: north and east of 47.5681, -52.6890; its ground every 20 m from -130 ( the water: under 1 ), over the ground at BENCH.
HILL = np.array([
    (0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 3.5, 10.1, 14.3, 15.5),
    (0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 1.3, 4.6, 12.8, 18.3, 22.3),
    (0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 2.1, 6.9, 14.8, 21.1, 25.1),
    (0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 3.3, 10.0, 15.8, 22.0, 28.9),
    (0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 4.3, 11.3, 17.3, 23.7, 30.6),
    (0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 2.9, 7.1, 14.2, 20.7, 26.7, 32.5),
    (0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 3.8, 10.5, 16.8, 23.2, 29.1, 34.8),
    (0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 2.7, 5.4, 12.9, 18.9, 25.6, 31.9, 37.0),
    (0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 7.2, 10.7, 16.1, 22.8, 28.5, 34.4, 38.8),
    (0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 7.9, 14.7, 21.0, 26.9, 32.5, 37.0, 40.6),
    (0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 12.8, 16.3, 21.7, 28.2, 34.2, 39.4, 42.6, 44.7),
    (0.8, 0.8, 0.8, 0.8, 1.8, 9.0, 17.4, 24.0, 30.8, 37.4, 43.3, 47.8, 50.4, 51.4),
    (0.8, 0.8, 0.8, 4.6, 11.8, 17.6, 25.2, 33.3, 40.3, 46.5, 51.8, 55.4, 56.9, 56.2),
    (0.8, 0.8, 0.8, 6.3, 15.5, 23.7, 32.8, 41.4, 48.6, 55.3, 59.8, 62.4, 63.0, 61.8),
])
BENCH = (60, 30)
HOMES = [
    [(70.6, -114.4), (63.4, -113.8), (62.4, -125.4), (69.6, -126.0)],
    [(92.6, -120.3), (85.8, -110.0), (79.7, -113.9), (83.8, -119.4), (79.9, -121.7), (83.1, -126.7)],
    [(133.4, -109.7), (123.2, -106.9), (120.4, -116.9), (119.2, -116.6), (117.7, -122.0), (124.2, -123.8), (125.0, -120.9), (133.5, -123.3), (135.3, -116.8), (131.7, -115.8)],
    [(100.7, -109.4), (106.2, -116.5), (109.5, -113.9), (108.4, -112.5), (109.6, -111.5), (102.5, -102.3), (100.5, -103.8), (103.3, -107.5)],
    [(98.4, -101.1), (93.7, -104.7), (95.5, -107.0), (93.4, -108.7), (96.5, -112.7), (103.3, -107.5)],
    [(117.6, -112.5), (121.0, -102.4), (113.2, -99.7), (109.7, -109.9)],
    [(50.0, -108.9), (47.1, -100.2), (42.3, -101.8), (45.2, -110.5)],
    [(64.5, -101.2), (65.0, -107.5), (71.2, -107.0), (71.1, -105.4), (72.3, -105.3), (71.9, -100.6)],
    [(125.8, -104.0), (132.6, -104.9), (133.6, -97.4), (126.9, -96.5)],
    [(119.5, -92.2), (118.2, -96.4), (120.8, -97.1), (120.1, -99.3), (117.8, -98.6), (117.4, -99.7), (111.3, -97.8), (113.5, -90.3)],
    [(81.6, -89.8), (81.7, -90.7), (75.6, -93.6), (78.9, -101.7), (87.2, -101.4), (89.0, -90.1)],
    [(78.5, -84.7), (72.2, -87.8), (73.2, -90.0), (69.5, -91.9), (73.2, -99.3), (76.7, -97.2), (75.1, -93.5), (81.4, -90.4)],
    [(45.5, -94.3), (51.5, -90.8), (48.8, -86.1), (42.8, -89.6)],
    [(96.5, -90.8), (104.2, -94.0), (107.9, -85.0), (100.3, -81.8)],
    [(89.0, -90.1), (89.9, -84.1), (82.4, -83.4), (81.9, -89.9)],
    [(73.8, -85.6), (79.3, -77.9), (73.7, -73.8), (72.8, -75.0), (73.7, -75.7), (69.1, -82.2)],
    [(91.4, -82.0), (96.4, -74.4), (88.8, -69.4), (83.9, -77.1)],
    [(67.3, -68.0), (61.8, -63.7), (56.5, -70.4), (60.6, -73.7), (62.5, -71.2), (63.8, -72.3)],
    [(114.5, -73.0), (114.5, -70.2), (116.2, -70.2), (116.2, -67.3), (114.6, -67.3), (114.6, -65.0), (109.7, -64.9), (109.7, -66.9), (107.3, -66.9), (107.3, -70.5), (109.7, -70.5), (109.7, -73.0)],
    [(60.8, -63.0), (54.9, -58.4), (51.1, -63.2), (57.1, -67.8)],
    [(54.6, -58.0), (47.3, -51.4), (42.5, -56.8), (44.3, -58.5), (36.9, -66.8), (41.0, -70.4), (48.5, -62.1), (49.9, -63.3)],
    [(105.0, -61.3), (113.6, -57.2), (109.6, -49.1), (101.1, -53.2)],
    [(46.7, -51.0), (34.5, -57.2), (30.8, -49.8), (39.0, -45.6), (40.6, -48.6), (44.5, -46.6)],
    [(55.5, -44.6), (54.1, -45.3), (54.8, -46.7), (50.2, -48.9), (44.2, -36.8), (47.4, -35.2), (48.7, -37.9), (49.7, -37.4), (50.2, -38.4), (51.1, -37.9), (53.9, -43.4), (54.7, -43.0)],
    [(36.4, -30.7), (33.6, -25.0), (25.7, -29.0), (28.6, -34.7)],
    [(38.9, -25.8), (42.7, -33.3), (43.5, -32.9), (43.0, -31.8), (48.9, -28.9), (45.6, -22.4)],
    [(33.6, -25.0), (30.4, -18.9), (24.4, -22.0), (25.5, -24.1), (22.0, -25.9), (23.9, -29.6)],
    [(38.7, -25.4), (45.4, -22.0), (42.9, -17.0), (36.2, -20.3)],
    [(25.0, -18.1), (22.6, -14.0), (14.8, -18.6), (17.2, -22.7)],
    [(25.4, -11.7), (23.2, -7.0), (12.8, -11.8), (15.0, -16.6)],
    [(40.0, 0.6), (43.2, -3.9), (49.7, 0.7), (46.4, 5.2)],
    [(29.7, -5.2), (37.5, -2.0), (33.8, 6.7), (26.1, 3.5)],
    [(44.8, 15.9), (47.0, 11.7), (49.1, 12.9), (50.3, 10.8), (48.2, 9.7), (48.9, 8.3), (46.8, 7.1), (45.7, 9.2), (44.2, 8.4), (43.6, 9.6), (42.7, 9.1), (40.4, 13.6)],
    [(25.1, 8.5), (30.2, 12.2), (26.9, 21.4), (21.0, 19.0)],
    [(31.3, 25.1), (27.9, 32.2), (20.7, 28.8), (24.2, 21.6)],
    [(8.7, 40.0), (2.9, 47.3), (-2.8, 42.8), (3.0, 35.5)],
    [(12.2, 44.3), (17.9, 47.1), (13.9, 55.3), (8.2, 52.5)],
    [(2.8, 52.7), (-2.2, 62.3), (-5.6, 58.5), (-1.7, 50.4)],
    [(6.5, 56.4), (9.7, 58.1), (7.2, 62.5), (8.4, 63.1), (6.6, 66.3), (2.3, 63.9)],
    [(-17.8, 69.6), (-23.2, 73.7), (-26.3, 66.2), (-22.4, 63.6)],
    [(-1.0, 69.2), (4.6, 73.0), (-3.4, 81.9), (-7.6, 78.9)],
    [(-26.9, 86.1), (-30.2, 90.4), (-33.0, 87.1), (-35.2, 90.4), (-40.6, 88.3), (-34.0, 80.3)],
    [(-65.0, 99.4), (-68.6, 106.7), (-73.4, 104.3), (-69.8, 97.0)],
    [(-54.7, 101.5), (-59.2, 100.3), (-61.9, 100.7), (-66.1, 110.7), (-68.9, 112.9), (-62.0, 97.5), (-59.9, 99.0), (-58.6, 98.8)],
    [(-57.9, 125.5), (-54.1, 126.7), (-56.1, 133.5), (-59.9, 132.4)],
    [(-61.2, 138.0), (-59.1, 134.4), (-63.0, 132.6), (-65.8, 137.0), (-66.3, 140.1), (-65.0, 142.9), (-63.9, 142.3), (-63.4, 142.9), (-62.4, 142.6), (-62.6, 141.2), (-61.6, 141.5)],
]
# Fishing stages at the water's edge: x, z, turned by, which paint.
STAGES = [(40, -62, 200, "brick"), (20, -22, 208, "white"), (12, -4, 210, "red"), (-4, 34, 212, "brick"), (46, -96, 186, "mustard")]

# The lane along the foot of the hill and the two off it: no deck stands out over them.
LANE = [(71, -151), (64, -143), (60, -139), (59, -131), (58, -124), (59, -115), (60, -106), (63, -90), (65, -87), (69, -77), (71, -73), (71, -69), (69, -66), (66, -64), (61, -60), (52, -53), (48, -48),
        (42, -39), (39, -30), (32, -16), (25, -4), (18, 17), (17, 25), (13, 35), (10, 41), (5, 52), (-1, 63), (-7, 73)]


def by_lane(q, room):
    """Is a spot within `room` metres of the lane's middle?"""
    for (ax, az), (bx, bz) in zip(LANE, LANE[1:]):
        dx, dz = bx - ax, bz - az
        t = max(0, min(1, ((q[0] - ax) * dx + (q[1] - az) * dz) / (dx * dx + dz * dz)))
        if math.hypot(q[0] - ax - t * dx, q[1] - az - t * dz) < room:
            return True
    return False


PAINTS = dict(red=0xd8443c, mustard=0xf2c044, teal=0x3fa39c, sky=0x8fc4e8, green=0x5fae6a, violet=0x9a78c8, pink=0xf09ab4, orange=0xf0924a, navy=0x46639a, cream=0xf6ecc8, white=0xf1f2f0, salmon=0xf2ac92, sage=0xb4c8a0,
              plum=0x9a4a68, lemon=0xf8e27c, royal=0x4a86d8, brick=0xb05a48, mint=0xa4dcc4, grey=0xb0b6ba, lime=0xb8d060)
ORDER = list(PAINTS)
WHITE = ("white", "cream")


def clapboard():
    """Every paint in one picture, a wide column each: narrow boards, eight to the tile ( 1.2 m )."""
    rnd = np.random.default_rng(4)
    H, N, n = 128, 2048, len(ORDER)
    long, col = np.mgrid[0:H, 0:N]
    c = np.array([rgb(PAINTS[q]) for q in ORDER])[np.minimum(col * n // N, n - 1)]
    t = (long % 16 + 0.5) / 16
    c = c * (1 + 0.035 * noise((H, N), 16, 16, rnd))[..., None] * ((1.04 - 0.1 * t) * np.where(t > 0.88, 0.7, 1.0))[..., None]
    return picture("jb_boards", np.clip(c, 0, 1), 0.75)


class Paint:
    def __init__(self, sheet, name):
        self.s, self.i = sheet, ORDER.index(name)

    def poly(self, *pts):
        n = len(self.s.at)
        self.s.poly(*pts)
        for j in range(n, len(self.s.at)):
            u, v = self.s.at[j]
            self.s.at[j] = ((self.i + 0.5 + 0.12 * math.sin(3 * u)) / len(ORDER), v)


def lie(table, first, x, z):
    u, v = min(max((x - first) / 20, 0), table.shape[1] - 1.001), min(max((z - first) / 20, 0), table.shape[0] - 1.001)
    i, j = int(u), int(v)
    a, b = u - i, v - j
    return float((table[j, i] * (1 - a) + table[j, i + 1] * a) * (1 - b) + (table[j + 1, i] * (1 - a) + table[j + 1, i + 1] * a) * b)


def street(x, z):
    return lie(GROUND, -120, x, z)


def hill(x, z):
    return lie(HILL, -130, x, z) - lie(HILL, -130, *BENCH)


class Row(Wharf):
    def __init__(self, ground):
        super().__init__()
        self.ground = ground
        m = self.m
        self.lap = self.skin(clapboard(), 1.2, "clap")
        self.stone, self.chim, self.pot = m("steps", 0xa9a6a0, 0.95), m("chimney", 0xa8604a, 0.95), m("pot", 0xc98a68, 0.95)
        self.trims = [self.white, m("trimcream", 0xf4ecd2, 0.7), m("trimnavy", 0x39507c, 0.7), m("trimgreen", 0x3f7a5c, 0.7), m("trimred", 0xb8443e, 0.7)]
        self.doors = [m("door%d" % i, c, 0.6) for i, c in enumerate((0xc8372f, 0x2f5a9a, 0xf0c040, 0x2f7f6a, 0x7a4a94, 0x3a3d42, 0xe88a3c))]

    def door(self, F, s, y, d, trim, m):
        """Two boards wide, a light over it, a flat hood on brackets, steps to the pavement."""
        k = self.k
        self.face(self.ink, F, s - 0.48, s + 0.48, y + 2.12, y + 2.5, d + 0.03)
        self.face(m, F, s - 0.48, s + 0.48, y, y + 2.08, d + 0.03)
        for a, b in ((0.25, 0.85), (1.15, 1.9)):
            for e in (-0.22, 0.22):
                self.board(m if a < 1 else self.ink, F, s + e, 0.3, y + a, y + b, d + 0.06)
        for e in (-0.57, 0.57):
            self.board(trim, F, s + e, 0.18, y - 0.05, y + 2.62, d + 0.1)
        self.board(trim, F, s, 0.98, y + 2.08, y + 2.13, d + 0.08)
        k.box(trim, (1.6, 0.14, 0.42), (s, y + 2.6, d + 0.2), F)

    def steps(self, F, s, y, d, foot):
        n = max(1, min(6, math.ceil((y - foot) / 0.19)))
        for i in range(n):
            self.k.box(self.stone, (1.25, y - 0.02 - i * 0.19 - foot + 1.2, 0.29), (s, foot - 1.2, d + 0.145 + i * 0.29), F)

    def bay(self, skin, F, s, wide, y0, tops, trim, foot, reach=0.75, splay=0.65):
        """A three-sided bay up a front from the ground: windows on all sides of it, a moulding at each floor."""
        k = self.k
        a = [(F(q, 0, d)[0], F(q, 0, d)[2]) for q, d in ((s - wide / 2, 0), (s - wide / 2 + splay, reach), (s + wide / 2 - splay, reach), (s + wide / 2, 0))]
        rim = [(F(q, 0, d)[0], F(q, 0, d)[2]) for q, d in ((s - wide / 2 - 0.14, 0), (s - wide / 2 + splay - 0.08, reach + 0.14), (s + wide / 2 - splay + 0.08, reach + 0.14), (s + wide / 2 + 0.14, 0))]
        y = y0
        for i, top in enumerate(tops):
            for j, (p, q) in enumerate(zip(a, a[1:])):
                G = edge(p, q)
                if i == 0:
                    skin.poly(G(G.long / 2, foot - 2), G(-G.long / 2, foot - 2), G(-G.long / 2, y), G(G.long / 2, y))
                self.openings(skin, G, y, top, trim, [("sash" if j == 1 else "tall", 0)])
            for (p, q), (u, v) in zip(zip(a, a[1:]), zip(rim, rim[1:])):
                t, b = top + 0.12, top - 0.14
                k.poly(trim, (v[0], b, v[1]), (u[0], b, u[1]), (u[0], t, u[1]), (v[0], t, v[1]))
                k.poly(trim, (q[0], b, q[1]), (p[0], b, p[1]), (u[0], b, u[1]), (v[0], b, v[1]))
            k.poly(trim if i < len(tops) - 1 else self.lead, *[(x, top + 0.12, z) for x, z in rim[::-1]])
            y = top

    def house(self, ring, face, paint, trim, kind, side, bay, storeys, door, lift=0.55, deck=0.0):
        k, roll = self.k, self.roll
        ring = right(ring)
        mid = (sum(p[0] for p in ring) / len(ring), sum(p[1] for p in ring) / len(ring))
        ring = [(x + (mid[0] - x) * 0.004, z + (mid[1] - z) * 0.004) for x, z in ring]      # ( a hair between neighbours )
        walls = [edge(a, b) for a, b in zip(ring, ring[1:] + ring[:1])]

        def looks(F):
            a, b = F(0, 0, 0), F(0, 0, 1)
            return (b[0] - a[0]) * face[0] + (b[2] - a[2]) * face[1]
        front = max(range(len(walls)), key=lambda i: (looks(walls[i]) > 0.7) * walls[i].long * looks(walls[i]))
        rear = max(range(len(walls)), key=lambda i: (looks(walls[i]) < -0.7) * walls[i].long)
        F, h = walls[front], walls[front].long / 2
        skin, w = Paint(self.lap, paint), 2 * h
        while deck and any(by_lane(F(h * i / 4, 0, deck)[::2], 4.2) for i in range(-4, 5)):
            deck = deck - 0.5 if deck > 1.4 else 0.0
        a, b = F(-h, 0, 0.3), F(h, 0, 0.3)
        g0, g1 = self.ground(a[0], a[2]), self.ground(b[0], b[2])
        zero = max(g0, g1) + lift if abs(g0 - g1) < 1.4 else (g0 + g1) / 2 + lift + 0.4
        foot = min(self.ground(*p) for p in ring) - 2.0
        high = 2.75
        y1 = zero + high * storeys
        # Its walls.
        for i, W in enumerate(walls):
            sill = zero - 0.16
            self.even("footing", 0xa8a49c, 0.95).poly(W(W.long / 2, foot), W(-W.long / 2, foot), W(-W.long / 2, sill), W(W.long / 2, sill))
            skin.poly(W(W.long / 2, sill), W(-W.long / 2, sill), W(-W.long / 2, zero), W(W.long / 2, zero))
            if i == front:
                ds = side * (h - 0.95)
                rest = -side * 0.62
                n = max(2, round((w - 0.6) / 2.05))
                at = [((i + 0.5) / n * 2 - 1) * 0.97 for i in range(n)]
                for j in range(storeys):
                    y = zero + high * j
                    taken = [(ds, 1.6)] if j == 0 else []
                    if j < bay:
                        taken.append((-side * (h - 1.35 - (w - 5) * 0.1), min(2.5, w - 2.3) / 2 + 0.55))
                    plan = [("sash", q) for q in at if all(abs(q * h - c) > r for c, r in taken)]
                    if j == 0 and not plan and not bay:
                        plan = [("sash", rest / h * (h - 0.6))]
                    self.openings(skin, W, y, y + high, trim, plan)
                self.door(W, ds, zero, 0, trim, door)
                q = W(ds, 0, 0.6)
                if deck:
                    self.porch(W, zero, deck, trim)
                    continue
                self.steps(W, ds, zero, 0, self.ground(q[0], q[2]))
                if bay:
                    c = -side * (h - 1.35 - (w - 5) * 0.1)
                    self.bay(skin, W, c, min(2.5, w - 2.3), zero, [zero + high * (j + 1) - 0.1 for j in range(bay)], trim, zero - lift)
            elif i == rear and W.long > 3:
                for j in range(storeys):
                    self.openings(skin, W, zero + high * j, zero + high * (j + 1), trim, [("win", -0.5), ("small" if j % 2 else "win", 0.5)])
            else:
                skin.poly(W(W.long / 2, zero), W(-W.long / 2, zero), W(-W.long / 2, y1), W(W.long / 2, y1))
        # Corner boards, a cornice on brackets, its roof.
        for e in (-1, 1):
            self.board(trim, F, e * (h - 0.09), 0.17, zero - lift * 0.6, y1 - 0.3, 0.05)
        self.board(trim, F, 0, w, y1 - 0.42, y1 - 0.02, 0.07)
        k.box(trim, (w - 0.02, 0.16, 0.5), (0, y1 - 0.02, 0.2), F)
        n = max(3, round(w / 1.1))
        for i in range(n + 1):
            k.box(trim, (0.13, 0.34, 0.26), (-h + 0.12 + (w - 0.24) * i / n, y1 - 0.36, 0.16), F)
        if kind == "mansard":
            y2 = y1 + 2.35
            n = {}
            for i, d in ((front, 0.95), (rear, 0.95)):
                W = walls[i]
                o, p = W(0, 0, 0), W(0, 0, 1)
                for j in (i, (i + 1) % len(ring)):
                    n[j] = (ring[j][0] - (p[0] - o[0]) * d, ring[j][1] - (p[2] - o[2]) * d)
            up = [n.get(j, ring[j]) for j in range(len(ring))]
            for i, W in enumerate(walls):
                a, b, c, d = ring[i], ring[(i + 1) % len(ring)], up[(i + 1) % len(ring)], up[i]
                (self.shake if i in (front, rear) else skin).poly((b[0], y1, b[1]), (a[0], y1, a[1]), (d[0], y2, d[1]), (c[0], y2, c[1]))
            lid(self.tarry(), up, y2)
            G = edge(up[front], up[(front + 1) % len(ring)])
            k.box(trim, (G.long, 0.2, 0.24), (0, y2 - 0.12, 0.06), G)
            for s in ((-0.5, 0.5) if w > 5 else (0.0,)):
                s *= h
                k.box(trim, (1.12, 1.75, 1.0), (s, y1 + 0.22, -0.72), F)
                self.openings(skin, Sub(F, s, 1.0), y1 + 0.24, y1 + 1.95, trim, [("dormer", 0)], -0.2)
                self.hat(F, s, 1.36, y1 + 1.97, -0.05, -1.3, trim)
            top = y2
        elif kind == "gable":                                                                # its ridge along the street
            A, B, C, D = F(-h, y1, 0.32), F(h, y1, 0.32), None, None
            R = walls[rear]
            C, D = R(-R.long / 2, y1, 0.32), R(R.long / 2, y1, 0.32)
            deep = math.dist((A[0], A[2]), (D[0], D[2]))
            top = y1 + deep * 0.36
            p, q = [((u[0] + v[0]) / 2, top, (u[2] + v[2]) / 2) for u, v in ((A, D), (B, C))]
            self.shake.poly(B, A, p, q)
            self.shake.poly(D, C, q, p)
            skin.poly(A, D, p)
            skin.poly(C, B, q)
        else:
            top = y1 + 0.14
            lid(self.tarry(), ring, top)
        if roll.random() < 0.6:
            s, d = roll.choice((-1, 1)) * (h - 0.6), -roll.uniform(2.6, 5.0)
            k.box(self.chim, (0.62, 1.9 if kind != "gable" else 2.2, 0.95), (s, top - (0.6 if kind != "gable" else 1.4), d), F)
            for e in (-0.2, 0.2):
                q = F(s, top + (1.3 if kind != "gable" else 0.8), d + e)
                k.turned(self.pot, [(0.13, 0), (0.1, 0.4), (0.0, 0.4)], 7, at=q)

    def porch(self, F, y, deep, trim):
        """A deck along a front, over the rocks on posts, a railing round it."""
        k, h = self.k, F.long / 2 - 0.15
        k.box(self.post, (2 * h, 0.2, deep), (0, y - 0.24, deep / 2 + 0.02), F)
        n = max(1, round(2 * h / 2.6))
        for i in range(n + 1):
            s = -h + 0.12 + (2 * h - 0.24) * i / n
            q = F(s, 0, deep - 0.15)
            foot = self.ground(q[0], q[2]) - 0.8
            if foot < y - 0.5:
                k.box(self.post, (0.2, y - 0.24 - foot, 0.2), (s, foot, deep - 0.15), F)
        self.rail(F, -h, h, y - 0.04, deep - 0.08, trim)
        for e in (-1, 1):
            a, b = F(e * (h - 0.05), 0, 0.05), F(e * (h - 0.05), 0, deep - 0.1)
            G = edge((a[0], a[2]), (b[0], b[2]))
            self.rail(G, -G.long / 2, G.long / 2, y - 0.04, 0, trim)

    def tarry(self):
        return self.even("tarred", 0x86857f, 0.95)

    def hat(self, F, s, w, y, d0, d1, trim):
        """A dormer's little gable."""
        p, q, r = (lambda d: F(s - w / 2, y, d)), (lambda d: F(s + w / 2, y, d)), (lambda d: F(s, y + 0.42, d))
        self.k.poly(trim, q(d0), p(d0), r(d0))
        self.shake.poly(q(d1), q(d0), r(d0), r(d1))
        self.shake.poly(p(d0), p(d1), r(d1), r(d0))


class Sub:
    """A piece of a wall's frame round s."""

    def __init__(self, F, s, long):
        self.F, self.s, self.long = F, s, long

    def __call__(self, s, y, d=0.0):
        return self.F(self.s + s, y, d)


def rows():
    b = Row(street)
    roll = random.Random(11)
    last = None
    for face, plans in STREETS:
        kind, storeys, bays, side = "flat", 3, 0, 1
        for i, ring in enumerate(plans):
            if i % 3 == 0 or roll.random() < 0.3:                                            # ( two or three alike, as they were built )
                kind, storeys = roll.choice((("mansard", 2), ("mansard", 2), ("flat", 3), ("flat", 2), ("flat", 3), ("gable", 2)))
                bays, side = roll.choice((0, 0, 1, 2, 2)), roll.choice((-1, 1))
            paint = roll.choice([q for q in ORDER if q != last and (q not in WHITE or roll.random() < 0.5)])
            last = paint
            trim = roll.choice(b.trims[:1] * 6 + b.trims[1:]) if paint not in WHITE else roll.choice(b.trims[2:])
            b.house(ring, face, paint, trim, kind, side, min(bays, storeys), storeys, roll.choice(b.doors))
    return b


def battery():
    """Small houses stepping up the rock at the harbour's mouth, each looking out over the water; red sheds on stages at its edge."""
    b = Row(hill)
    roll = random.Random(3)
    last = None
    for ring in HOMES:
        kind, storeys = roll.choice((("gable", 1), ("gable", 2), ("flat", 2), ("flat", 1), ("gable", 2), ("flat", 2)))
        paint = roll.choice([q for q in ("white", "white", "cream", "red", "mustard", "sky", "green", "grey", "navy", "sage", "lemon", "brick", "teal") if q != last])
        last = paint
        trim = b.trims[0] if paint not in WHITE else roll.choice(b.trims[2:])
        b.house(ring, (-0.85, -0.53), paint, trim, kind, roll.choice((-1, 1)), 0, storeys, roll.choice(b.doors), 0.5, roll.choice((0.0, 1.8, 2.4)))
    level = 2.7 - lie(HILL, -130, *BENCH)
    b.ground = lambda x, z: level - 0.5
    for x, z, turn, paint in STAGES:
        c, d = math.cos(math.radians(turn)), math.sin(math.radians(turn))                    # ( out over the water )
        at = lambda u, v: (x + u * c - v * d, z + u * d + v * c)  # noqa: E731
        F2 = lambda s_, y, q=0.0, c=c, d=d, x=x, z=z: (x + q * c - s_ * d, y, z + q * d + s_ * c)  # noqa: E731
        b.k.box(b.post, (8.4, 0.22, 14.0), (0, level - 0.24, 0), F2)
        for s in (-3.9, 0.0, 3.9):
            for q in (-6.6, -2.2, 2.2, 6.6):
                b.k.box(b.post, (0.24, 5.2, 0.24), (s, level - 5.4, q), F2)
        for q in (-6.6, 6.6):
            b.k.box(b.post, (8.4, 0.24, 0.16), (0, level - 0.7, q), F2)
        b.house([at(-6, -3), at(-6, 3), at(2.5, 3), at(2.5, -3)], (c, d), paint, b.white if paint != "white" else b.trims[4], "gable", 1, 0, 1, b.doors[5], 0.52)
        b.k.box(b.post, (1.6, 0.8, 1.2), (2.6, level, 5.2), F2)                              # crates on it
        b.k.box(b.gay[2], (1.0, 0.7, 0.8), (-2.4, level, 4.6), F2)
    return b


MODELS = {"st-johns-rows": rows, "st-johns-battery": battery}

if __name__ == "__main__":
    out_, name = sys.argv[1], sys.argv[2]
    reset()
    b = MODELS[name]()
    o = join([s.solid(t) for s, t in b.skins if s.faces] + [b.k.node("kit", 0.01, 1.0, 1, ground=False)], name)
    shade(o, 5.0, 0.55, 10, True)
    export(os.path.join(out_, name + ".glb"), [o])
    if len(sys.argv) > 3:
        at = [float(v) for v in os.environ.get("AT", "0,4,0,150").split(",")]
        look(sys.argv[3], tuple(at[:3]), at[3], [tuple(float(v) for v in q.split(",")) for q in os.environ["FROM"].split(";")] if "FROM" in os.environ else ((200, 30), (20, 30), (110, 25), (300, 25)), 900)
