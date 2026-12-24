"""The Adriatic for City Drive, as europe.py: Dubrovnik's walls and towers, its fort on the rock.
  python europe_adriatic.py OUT id...    ( x along the map's heading, z to the right of it; metres; icon-places.js )"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from europe_halls import clockface  # noqa: E402
from europe_neva import onto, spread  # noqa: E402
from europe_towers import edges, inward  # noqa: E402
from europe_west import bowed, off  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from mason import TAU, Kit, around, clamp, ease, mix  # noqa: E402
from paris import facing  # noqa: E402

# The game's ground in Dubrovnik, m over the sea: a row each 10 m from z -250 (the hill) to 260 (the open sea), a column each 10 m from x -300 to 270.
GROUND = [
    [39, 40, 40, 41, 42, 42, 43, 43, 44, 44, 45, 46, 46, 46, 47, 47, 48, 48, 47, 48, 48, 48, 47, 46, 47, 46, 46, 46, 46, 46, 45, 44, 43, 43, 42, 42, 41, 41, 41, 40, 40, 40, 41, 42, 42, 42, 43, 43, 44, 45, 45, 46, 47, 47, 48, 49, 49, 50],
    [37, 38, 38, 39, 40, 40, 41, 42, 42, 43, 44, 44, 45, 46, 46, 46, 47, 46, 47, 47, 48, 47, 47, 46, 46, 45, 45, 45, 44, 44, 43, 43, 43, 43, 42, 42, 41, 41, 40, 40, 40, 40, 40, 39, 39, 42, 42, 42, 42, 43, 44, 45, 46, 47, 48, 49, 50, 50],
    [35, 36, 36, 37, 38, 38, 39, 40, 41, 42, 43, 43, 44, 45, 45, 46, 46, 46, 46, 46, 46, 46, 46, 45, 45, 45, 44, 44, 43, 43, 43, 43, 41, 40, 40, 39, 39, 39, 39, 39, 39, 39, 39, 39, 39, 39, 39, 39, 40, 40, 40, 41, 42, 43, 43, 44, 45, 46],
    [33, 34, 34, 35, 36, 36, 37, 38, 39, 40, 41, 42, 43, 44, 44, 45, 45, 45, 46, 45, 45, 45, 45, 44, 44, 44, 43, 43, 42, 42, 41, 40, 40, 39, 39, 38, 38, 38, 38, 38, 38, 38, 37, 37, 37, 37, 37, 38, 38, 38, 39, 39, 40, 40, 41, 42, 42, 43],
    [31, 32, 32, 33, 34, 34, 35, 36, 38, 39, 40, 41, 42, 43, 43, 44, 44, 45, 44, 44, 44, 44, 44, 43, 43, 43, 42, 42, 41, 41, 40, 40, 39, 38, 38, 38, 37, 37, 37, 37, 37, 37, 37, 36, 36, 36, 36, 37, 37, 37, 37, 38, 38, 38, 39, 39, 40, 40],
    [29, 30, 30, 31, 32, 32, 34, 35, 36, 37, 38, 40, 41, 42, 42, 43, 43, 44, 44, 44, 43, 43, 43, 42, 42, 42, 42, 41, 40, 40, 39, 38, 38, 38, 37, 37, 37, 36, 36, 36, 36, 36, 36, 36, 36, 36, 36, 36, 36, 36, 36, 36, 36, 36, 37, 37, 38, 38],
    [27, 28, 28, 29, 30, 30, 32, 33, 34, 36, 37, 38, 39, 40, 41, 42, 42, 42, 42, 42, 42, 42, 42, 41, 41, 40, 40, 40, 40, 39, 38, 38, 37, 37, 37, 36, 36, 36, 36, 36, 36, 36, 36, 36, 35, 35, 35, 35, 35, 35, 35, 35, 34, 34, 35, 35, 35, 35],
    [25, 26, 26, 27, 28, 29, 30, 31, 32, 34, 35, 37, 38, 39, 40, 41, 41, 41, 41, 41, 41, 41, 40, 40, 40, 39, 39, 38, 38, 38, 37, 37, 36, 36, 36, 36, 36, 36, 35, 36, 36, 36, 36, 35, 35, 35, 34, 34, 34, 34, 33, 33, 33, 33, 32, 32, 33, 33],
    [23, 24, 24, 25, 26, 27, 28, 30, 31, 32, 34, 35, 36, 37, 38, 38, 39, 40, 40, 40, 39, 39, 39, 38, 38, 38, 37, 37, 37, 36, 36, 36, 36, 36, 36, 35, 35, 35, 35, 35, 35, 35, 35, 35, 34, 34, 34, 33, 32, 32, 32, 31, 31, 30, 29, 29, 29, 29],
    [21, 22, 22, 23, 24, 25, 26, 28, 29, 30, 32, 33, 35, 36, 36, 38, 38, 38, 38, 38, 38, 37, 37, 37, 36, 36, 36, 36, 35, 35, 36, 36, 35, 35, 35, 35, 35, 35, 35, 35, 34, 34, 35, 34, 34, 33, 32, 32, 31, 30, 30, 28, 28, 28, 29, 27, 27, 27],
    [20, 20, 21, 22, 23, 24, 24, 26, 27, 29, 30, 31, 33, 34, 35, 36, 36, 36, 36, 36, 36, 36, 35, 35, 35, 35, 34, 34, 34, 34, 34, 34, 34, 35, 34, 34, 34, 34, 34, 34, 34, 34, 34, 33, 32, 31, 31, 30, 29, 28, 28, 28, 26, 26, 26, 27, 26, 25],
    [17, 18, 19, 20, 22, 22, 23, 25, 26, 27, 28, 30, 31, 32, 33, 34, 34, 35, 35, 35, 34, 34, 34, 34, 33, 33, 33, 33, 32, 32, 33, 33, 33, 33, 34, 33, 33, 34, 34, 33, 33, 32, 32, 31, 30, 30, 29, 28, 28, 27, 26, 26, 26, 26, 24, 23, 22, 22],
    [17, 16, 18, 18, 20, 22, 23, 23, 24, 26, 27, 28, 29, 30, 31, 32, 32, 33, 33, 33, 33, 32, 32, 32, 31, 31, 31, 31, 31, 31, 31, 31, 32, 32, 32, 32, 32, 32, 32, 32, 32, 32, 32, 31, 30, 30, 28, 28, 27, 26, 26, 25, 23, 22, 22, 21, 20, 20],
    [15, 15, 15, 16, 18, 20, 21, 22, 23, 24, 25, 26, 28, 28, 29, 30, 31, 31, 31, 31, 31, 31, 30, 30, 29, 29, 29, 29, 29, 29, 29, 30, 30, 30, 31, 31, 31, 31, 31, 31, 30, 30, 29, 29, 28, 27, 26, 26, 25, 24, 23, 22, 21, 20, 19, 18, 17, 17],
    [14, 14, 15, 16, 16, 18, 19, 21, 22, 23, 24, 25, 26, 27, 28, 29, 29, 29, 29, 29, 29, 28, 28, 28, 27, 27, 27, 27, 27, 27, 27, 28, 28, 29, 29, 30, 30, 30, 29, 29, 28, 28, 28, 27, 26, 26, 24, 24, 22, 21, 21, 20, 19, 19, 18, 18, 17, 17],
    [13, 14, 14, 15, 15, 17, 18, 20, 21, 22, 23, 24, 24, 26, 27, 27, 27, 27, 27, 27, 27, 26, 26, 25, 25, 25, 25, 25, 25, 25, 26, 26, 26, 27, 27, 28, 28, 28, 28, 27, 27, 26, 26, 25, 24, 24, 22, 21, 20, 20, 19, 18, 18, 17, 16, 15, 14, 14],
    [12, 12, 13, 14, 15, 16, 17, 18, 18, 20, 22, 23, 23, 24, 25, 26, 26, 26, 25, 25, 24, 24, 24, 23, 23, 22, 22, 22, 23, 23, 24, 24, 24, 25, 25, 26, 26, 26, 25, 25, 24, 24, 24, 23, 22, 21, 20, 18, 19, 17, 16, 15, 14, 13, 13, 12, 11, 11],
    [12, 12, 13, 13, 14, 14, 15, 17, 18, 19, 20, 21, 22, 22, 24, 24, 24, 24, 23, 23, 22, 22, 22, 21, 21, 20, 20, 20, 21, 21, 22, 22, 22, 23, 23, 23, 24, 24, 23, 23, 22, 22, 21, 21, 20, 19, 18, 17, 17, 16, 15, 14, 12, 10, 8, 8, 8, 8],
    [12, 12, 12, 13, 13, 13, 14, 15, 16, 18, 19, 21, 21, 21, 21, 21, 21, 22, 21, 21, 20, 20, 20, 19, 19, 18, 18, 18, 19, 19, 20, 20, 20, 21, 21, 21, 21, 21, 21, 20, 20, 20, 19, 19, 18, 16, 16, 16, 15, 14, 14, 12, -3, -3, -3, -3, -3, -3],
    [10, 10, 11, 11, 12, 12, 13, 14, 14, 16, 17, 18, 20, 20, 21, 20, 20, 19, 19, 18, 18, 18, 18, 17, 17, 17, 17, 17, 17, 17, 18, 18, 18, 19, 19, 19, 19, 19, 19, 18, 18, 18, 17, 16, 15, 15, 15, 14, 13, 12, 12, -3, -3, -3, -3, -3, -3, -3],
    [8, 8, 8, 8, 9, 11, 12, 13, 13, 14, 15, 16, 17, 18, 18, 19, 19, 18, 18, 18, 17, 17, 16, 16, 15, 15, 15, 15, 15, 16, 16, 16, 17, 17, 17, 17, 17, 17, 16, 16, 16, 15, 14, 14, 15, 14, 13, 12, 10, 9, -3, -3, -3, -3, -3, -3, -3, -3],
    [-3, -3, -3, 4, 7, 9, 11, 12, 12, 13, 14, 15, 16, 16, 16, 16, 16, 16, 17, 16, 16, 15, 16, 15, 14, 14, 14, 14, 13, 14, 14, 15, 15, 15, 15, 15, 15, 15, 15, 14, 14, 13, 13, 13, 12, -3, -3, -3, 7, -3, -3, -3, -3, -3, -3, -3, -3, -3],
    [-3, -3, -3, -3, 4, 8, 10, 11, 11, 12, 13, 14, 14, 15, 15, 15, 15, 15, 15, 15, 15, 14, 14, 14, 14, 13, 13, 13, 13, 13, 13, 13, 13, 13, 14, 14, 14, 13, 13, 13, 12, 12, 11, 11, 11, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3],
    [-3, -3, -3, -3, 2, 5, 8, 10, 11, 12, 12, 13, 14, 14, 14, 14, 14, 14, 14, 14, 14, 14, 13, 13, 13, 13, 13, 12, 12, 12, 13, 12, 13, 13, 13, 13, 12, 12, 12, 11, 11, 11, 10, 10, 10, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3],
    [-3, -3, -3, -3, 0, 3, 5, 8, 10, 12, 12, 13, 13, 14, 14, 14, 14, 14, 14, 14, 13, 13, 13, 13, 13, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 11, 11, 10, 10, 10, 10, 9, 9, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3],
    [-3, 0, 0, -3, 0, 0, 3, 7, 11, 12, 12, 12, 13, 13, 14, 14, 14, 14, 14, 13, 13, 13, 13, 13, 12, 12, 12, 12, 12, 12, 12, 12, 12, 11, 11, 11, 11, 11, 10, 10, 10, 10, 9, 9, 8, 6, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3],
    [-3, 0, 0, 0, 0, 0, 2, 7, 11, 13, 12, 12, 13, 13, 14, 14, 14, 14, 14, 13, 13, 13, 13, 12, 12, 12, 12, 12, 11, 11, 11, 11, 11, 11, 10, 10, 10, 10, 10, 10, 9, 9, 9, 9, 8, 5, 2, 0, 0, -3, -3, -3, -3, -3, -3, -3, -3, -3],
    [-3, 0, 0, 0, 0, 0, 2, 7, 12, 13, 13, 13, 13, 14, 14, 14, 14, 14, 14, 13, 13, 13, 13, 12, 12, 12, 12, 11, 11, 11, 11, 11, 11, 10, 10, 10, 10, 10, 10, 10, 9, 9, 9, 9, 8, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3],
    [-3, -3, -3, 0, 0, 0, 2, 7, 11, 13, 13, 13, 13, 14, 14, 14, 14, 14, 14, 14, 13, 13, 13, 12, 12, 12, 12, 11, 11, 11, 11, 10, 10, 10, 10, 10, 10, 10, 10, 9, 9, 9, 9, 9, 8, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3],
    [-3, -3, -3, -3, -3, -3, 2, 6, 9, 11, 12, 13, 13, 14, 14, 14, 14, 14, 14, 14, 14, 14, 13, 13, 13, 12, 12, 12, 11, 11, 11, 10, 10, 10, 10, 10, 10, 10, 10, 9, 9, 9, 9, 9, 8, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3],
    [-3, -3, -3, -3, -3, -3, 1, 3, 6, 9, 12, 13, 14, 14, 14, 14, 15, 15, 15, 15, 14, 14, 14, 14, 14, 13, 13, 12, 12, 11, 11, 11, 11, 10, 10, 10, 10, 10, 10, 10, 9, 9, 9, 9, 8, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3],
    [-3, -3, -3, -3, -3, -3, -3, 1, 3, 7, 11, 13, 14, 14, 14, 15, 15, 15, 15, 15, 15, 15, 15, 15, 14, 14, 14, 13, 13, 12, 12, 11, 11, 11, 11, 11, 11, 10, 10, 10, 10, 9, 9, 9, 9, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3],
    [-3, -3, -3, -3, -3, -3, -3, 0, 1, 6, 11, 14, 14, 14, 14, 15, 15, 16, 16, 16, 16, 16, 16, 16, 16, 15, 15, 14, 14, 13, 12, 12, 12, 12, 11, 11, 11, 11, 11, 10, 10, 10, 10, 9, 9, -3, -3, 7, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3],
    [-3, -3, -3, -3, -3, -3, -3, -3, 1, 6, 12, 14, 14, 14, 14, 15, 16, 16, 16, 16, 16, 17, 17, 17, 16, 16, 16, 15, 14, 14, 13, 13, 12, 12, 12, 12, 11, 11, 11, 11, 11, 10, 10, 10, 9, 9, -3, -3, -3, -3, -3, -3, -3, -3, 0, 0, -3, -3],
    [-3, -3, -3, -3, -3, -3, -3, -3, 1, 6, 11, 14, 14, 14, 14, 15, 16, 16, 16, 17, 17, 17, 17, 17, 17, 17, 16, 16, 15, 15, 14, 14, 13, 13, 13, 12, 12, 12, 12, 11, 11, 11, 10, 10, 10, -3, -3, -3, -3, -3, -3, -3, -3, 0, 0, 0, -3, -3],
    [-3, -3, -3, -3, -3, -3, -3, -3, 1, 5, 9, 12, 13, 14, 14, 15, 16, 17, 17, 17, 17, 18, 18, 17, 17, 17, 17, 16, 16, 15, 15, 14, 14, 14, 13, 13, 13, 12, 12, 12, 12, 11, 11, 10, 10, 10, 9, 9, 9, 7, 4, -3, -3, 1, 1, 0, 0, -3],
    [-3, -3, -3, -3, -3, -3, -3, -3, 1, 3, 6, 9, 12, 14, 14, 15, 17, 18, 18, 18, 18, 18, 17, 17, 17, 17, 17, 17, 16, 16, 15, 14, 14, 14, 14, 13, 13, 13, 13, 13, 12, 12, 12, 11, 10, 10, 9, 9, 9, 8, 6, 4, 3, 3, 2, 1, 0, -3],
    [-3, -3, -3, -3, -3, -3, -3, -3, 0, 1, 3, 7, 11, 13, 14, 15, 17, 18, 19, 18, 18, 18, 17, 17, 17, 17, 17, 17, 16, 16, 15, 15, 14, 14, 14, 14, 14, 13, 13, 13, 13, 13, 12, 12, 11, 10, 10, 9, 9, 8, 7, 6, 6, 5, 4, 2, 0, 0],
    [-3, -3, -3, -3, -3, -3, -3, -3, 0, 0, 1, 5, 10, 13, 14, 15, 16, 18, 19, 19, 18, 18, 17, 17, 17, 17, 17, 16, 16, 15, 15, 14, 14, 14, 14, 14, 14, 14, 14, 14, 14, 13, 13, 12, 11, 10, 10, 9, 9, 8, 8, 8, 8, 7, 5, 2, 0, -3],
    [-3, -3, -3, -3, -3, -3, -3, -3, 0, 0, 0, 4, 10, 13, 13, 14, 16, 17, 19, 19, 19, 18, 17, 17, 17, 17, 16, 16, 16, 15, 15, 14, 14, 14, 14, 14, 14, 14, 14, 14, 14, 14, 13, 12, 12, 11, 10, 9, 8, 8, 8, 8, 8, 8, 5, 2, 0, -3],
    [-3, -3, -3, -3, -3, -3, -3, -3, -3, 0, 0, 4, 9, 12, 13, 13, 14, 16, 18, 18, 18, 18, 17, 17, 16, 16, 16, 16, 15, 15, 14, 14, 14, 14, 14, 13, 13, 13, 14, 14, 14, 14, 13, 13, 12, 11, 10, 9, 8, 8, 8, 8, 8, 7, -3, -3, -3, -3],
    [-3, -3, -3, -3, -3, -3, -3, -3, -3, -3, 0, 4, 8, 10, 11, 12, 13, 14, 16, 17, 18, 18, 17, 16, 16, 15, 15, 15, 15, 14, 14, 14, 14, 13, 13, 13, 13, 13, 13, 14, 14, 14, 14, 13, 12, 11, 10, 9, 9, 8, 7, 6, 6, 5, 4, -3, -3, -3],
    [-3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, 2, 5, 8, 10, 11, 12, 13, 14, 16, 16, 17, 16, 15, 14, 14, 14, 14, 14, 14, 13, 13, 13, 12, 12, 12, 12, 12, 12, 13, 14, 14, 14, 14, 13, 12, 11, 10, 9, 8, 6, 4, 4, 3, -3, -3, -3, -3],
    [-3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, 2, 5, 8, 10, 11, 12, 12, 13, 14, 15, 15, 14, 13, 13, 13, 13, 13, 13, 13, 12, 12, 12, 12, 11, 11, 11, 12, 12, 13, 14, 14, 14, 12, 11, 10, 10, 9, 7, 5, -3, -3, -3, -3, -3, -3, -3],
    [-3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, 0, 2, 6, 8, 9, 9, 9, 10, 11, 11, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 11, 11, 11, 10, 10, 10, 11, 11, 12, 12, 12, 12, 11, 10, 9, 8, 7, 6, 3, -3, -3, -3, -3, -3, -3, -3],
    [-3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, 0, 1, 3, 5, 6, 6, 6, 6, 6, 7, 8, 10, 11, 11, 11, 11, 11, 11, 11, 11, 10, 10, 10, 10, 10, 10, 10, 10, 10, 9, 8, 8, 7, 7, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3],
    [-3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, 0, 0, 2, 2, -3, 3, 3, 3, 3, 3, 5, 7, 9, 10, 10, 9, 10, 10, 10, 10, 9, 9, 9, 9, 8, 8, 9, 9, 8, 6, 4, 3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3],
    [-3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, 0, -3, -3, -3, -3, -3, 0, 0, 0, 0, 2, 5, 7, 8, 8, 8, 8, 8, 8, 8, 8, 7, 7, 7, 7, 7, 7, 7, 6, 3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3],
    [-3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, 5, 5, 5, 5, 5, 5, 5, 5, -3, -3, -3, -3, 4, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3],
    [-3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, 2, 2, 2, 2, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3],
    [-3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3],
    [-3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3, -3],
]
# The towers' own outlines, from the open map.
TOWERS = {
    "lovrijenac": [(-441.6, 54.5), (-444.7, 27.3), (-448.2, 14.6), (-448.7, 2.7), (-444.7, -0.8), (-434.2, 3.6), (-420.1, 16.8), (-404.3, 33.9), (-403, 38.3), (-402.6, 45.7)],
    "stephen": [(123.5, 212.9), (105.1, 226.1), (85.8, 228.3), (85.4, 222.6), (121.3, 209.4)],
    "saviour": [(200.8, 184.8), (192.9, 197.6), (176.6, 196.3), (170, 190.5), (195.1, 169.5)],
    "minceta": [(-98.9, -207.9), (-101.1, -210.9), (-104.2, -218.4), (-102.9, -226.7), (-100.7, -230.7), (-95.9, -235.1), (-91.9, -236.8), (-86.7, -237.7), (-80.9, -236.4), (-77, -234.2), (-73.5, -231.1), (-70.9, -225.4), (-70, -220.2), (-72.2, -211.4), (-74.8, -207), (-78.8, -203.5), (-85.8, -203), (-92.8, -204.4)],
    "john": [(252.1, 81.3), (256, 88.3), (255.6, 96.6), (253.4, 103.2), (246, 111.6), (257.4, 130), (253.8, 144.9), (238.9, 142.3), (228.4, 148.4), (225.3, 144), (235.9, 120.8), (223.1, 116.4), (224.5, 111.1), (239.4, 75.1), (249, 79.1)],
    "peter": [(-157.7, 188.4), (-155.5, 192.3), (-158.2, 196.3), (-161.7, 196.7), (-165.2, 193.2), (-163.9, 188.8)],
    "barbara": [(-55.9, -202.2), (-52, -205.7), (-49.4, -205.7), (-45.4, -204.8), (-42.8, -201.7), (-42.3, -197.8), (-42.3, -196), (-43.2, -194.3), (-45.8, -195.6), (-50.2, -187.7), (-59.4, -193), (-55.1, -200.9)],
    "vid": [(10.3, -157.4), (12.5, -159.2), (16.9, -160), (21.3, -158.3), (24.8, -153.9), (24.4, -148.6), (16, -142.1), (7.2, -149.1)],
    "margaret": [(-11.6, 234.9), (-3.7, 239.3), (10.8, 239.3), (10.8, 238.4), (13, 237.9), (13.8, 244.1), (12.1, 247.2), (-1.5, 247.2), (-10.7, 243.6), (-14.3, 239.7)],
    "drezvenik": [(46.3, -136.4), (49.4, -139.4), (56, -139), (58.6, -134.2), (59, -130.6), (56, -124.1), (44.5, -127.1)],
    "asimon": [(182.8, -115.7), (179.7, -109.1), (177.1, -110), (175.3, -119.7), (183.6, -117.9)],
    "puncjela": [(-239.8, -38.5), (-234.5, -35.4), (-242.4, -22.7), (-249.9, -27.1), (-242.4, -39.8)],
    "bokar": [(-268.3, 20.3), (-278.8, 15.9), (-282.4, 16.3), (-285.9, 15.5), (-288.5, 13.7), (-291.1, 8.9), (-291.6, 4.9), (-289.8, 0.5), (-285.9, -2.5), (-280.2, -3), (-274.5, 0.1), (-263.5, 2.3), (-259.5, 4.5)],
    "luke": [(198.1, -70.5), (199.4, -67.5), (199.9, -64.8), (199, -62.2), (197.2, -59.6), (194.2, -58.3), (186.3, -58.3), (192.9, -74)],
    "lucija": [(-26.1, -183.7), (-24.3, -185.5), (-20.8, -186.8), (-18.6, -186.8), (-14.7, -185.5), (-13.4, -183.7), (-11.2, -180.2), (-11.2, -176.7), (-12.5, -173.2), (-18.6, -171), (-27.9, -176.7)],
    "jakov": [(99.4, -130.6), (101.2, -132.4), (107.7, -133.3), (110.8, -132), (113, -128.9), (113.4, -127.1), (97.2, -127.1)],
}
# The walk on the walls, from Minceta round by the harbour and the sea and back: x, z, how high it lies over the sea. Between two gates each.
WALK = [
    # The Pile gate up to Minceta, and down to the Ploce gate.
    [(-198, -69, 23), (-178, -93, 28), (-152, -133, 37), (-121, -178, 47), (-100, -206, 52), (-79, -205, 53), (-56, -190, 50), (-32, -176, 48), (-20, -170, 47), (12, -142, 42), (52, -122, 37), (90, -126, 33), (105, -128, 31), (140, -124, 27), (176, -116, 21)],
    # The Ploce gate round the harbour, Saint John's, the cliffs and Bokar, back to Pile.
    [(188, -98, 18), (191, -84, 15), (194, -66, 13), (180, -54, 12), (160, -46, 12), (142, -37, 12), (141, 6, 13), (139, 46, 13), (127, 59, 13), (121, 70, 13), (122, 100, 14), (176, 98, 16), (208, 105, 18), (232, 112, 20), (240, 122, 21), (227, 144, 20), (195, 168, 20), (171, 191, 21), (121, 210, 22), (86, 223, 22), (42, 221, 23), (26, 220, 23), (11, 234, 23), (0, 243, 24), (-30, 232, 25), (-74, 210, 26), (-99, 204, 27), (-124, 192, 27), (-159, 190, 27), (-184, 166, 27), (-218, 139, 25), (-218, 100, 23), (-223, 74, 20), (-249, 25, 18), (-262, 14, 18), (-242, -20, 20), (-214, -68, 21), (-208, -72, 22)],
]


def ground(x, z):
    c, r = clamp((x + 300) / 10, 0, len(GROUND[0]) - 1.001), clamp((z + 250) / 10, 0, len(GROUND) - 1.001)
    i, j = int(c), int(r)
    f, t = c - i, r - j
    return max(-1.0, mix(mix(GROUND[j][i], GROUND[j][i + 1], f), mix(GROUND[j + 1][i], GROUND[j + 1][i + 1], f), t))


def sunny(ring):
    """The ring turned the way edges() wants it: facing out."""
    area = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(ring, ring[1:] + ring[:1]))
    return ring if area > 0 else ring[::-1]


def dubrovnik():
    # x runs east, z south; y is over the sea.
    k = Kit()
    wall, base, top = mat("db_wall", 0xCDBFA3, 0.95), mat("db_base", 0xB3A488, 0.97), mat("db_walk", 0xBDB199, 0.96)
    rock, dark, lime = mat("db_rock", 0x9B8B73, 0.99), mat("db_dark", 0x3A362F, 0.95), mat("db_lime", 0xE2D8C2, 0.9)
    clay, lead, glass = mat("db_clay", 0xB9603A, 0.93), mat("db_lead", 0x76827F, 0.75, 0.2), mat("db_glass", 0x2C343C, 0.35, 0.2)
    gold, bronze, red = mat("db_gold", 0xC9A14A, 0.4, 0.5), mat("db_bronze", 0x5E6E58, 0.6, 0.4), mat("db_red", 0xB3322B, 0.8)
    rnd = random.Random(8)

    def crenels(F, half, y, m=wall, step=3.4, high=0.9, thick=0.6, d=-0.35):
        """A parapet, its teeth on it."""
        k.box(m, (2 * half, 1.0, thick), (0, y, d), F)
        for s in spread(-half, half, step):
            k.box(m, (step * 0.62, high, thick), (s, y + 1.0, d), F)

    def bastion(name, y, foot=None, batter=1.2, teeth=True, grow=0.0, m=wall, slits=1):
        """A tower raised from its outline: leaning walls below a string course, straight above, a floor, a toothed parapet."""
        ring = sunny(TOWERS[name] if isinstance(name, str) else name)
        if grow:
            ring = inward(ring, -grow)
        low = [ground(x, z) for x, z in ring]
        belt = y - min(5.0, (y - max(low)) * 0.35)
        under = inward(ring, -batter)
        k.grid(m, [[(p[0], (foot if foot is not None else g - 3), p[1]) for p, g in zip(under, low)], [(p[0], belt, p[1]) for p in ring], [(p[0], y, p[1]) for p in ring]], True, 25)
        k.grid(lime, [[(p[0], belt - 0.25, p[1]) for p in ring], [(p[0], belt, p[1]) for p in inward(ring, -0.35)], [(p[0], belt + 0.4, p[1]) for p in inward(ring, -0.35)], [(p[0], belt + 0.5, p[1]) for p in ring]], True, 30)
        k.poly(top, *[(p[0], y, p[1]) for p in ring[::-1]])
        for F, half in edges(ring):
            if half > 0.5:
                if teeth:
                    n = max(1, round(2 * half / 3.4))
                    crenels(F, half, y, m, 2 * half / n)
                if slits and half > 2.2:
                    for s in spread(-half, half, 7.0):
                        k.box(dark, (0.7, 1.0, 0.2), (s, y - 2.6, 0.0), F)
        return y

    # --- the walls themselves
    for chain in WALK:
        pts = []
        for a, b in zip(chain, chain[1:]):
            n = max(1, round(math.hypot(b[0] - a[0], b[1] - a[1]) / 5))
            pts += [tuple(mix(a[i], b[i], t / n) for i in range(3)) for t in range(n)]
        pts.append(chain[-1])
        rows = [[] for _ in range(9)]
        frames = []
        sums = []
        for i, p in enumerate(pts):
            a, b = pts[max(0, i - 1)], pts[min(len(pts) - 1, i + 1)]
            dx, dz = b[0] - a[0], b[2 - 1] - a[1]
            long = math.hypot(dx, dz)
            n = (dz / long, -dx / long)      # out of the town, on the left hand of one who walks it this way round
            sums.append((p, n))
        for i, (p, n) in enumerate(sums):
            at = lambda d: (p[0] + n[0] * d, p[1] + n[1] * d)
            out, inn = min(ground(*at(4)), ground(*at(8))), ground(*at(-5))
            y = max(p[2], ground(*at(3)) + 6.0)
            foot = out - 3
            for r, (d, h) in zip(rows, ((3.6, foot), (2.7, mix(out, y, 0.4)), (2.3, y), (2.3, y + 1.5), (1.7, y + 1.5), (1.7, y), (-1.7, y), (-1.9, mix(y, min(inn, y - 2) - 3, 0.5)), (-2.1, min(inn, y - 2) - 3))):
                q = at(d)
                r.append((q[0], h, q[1]))
            frames.append((at(2.0), n, y))
        k.grid(wall, rows[:6], False, 30)
        k.grid(top, rows[5:7], False, 30)
        k.grid(wall, rows[6:], False, 30)
        for e in (0, -1):
            k.poly(wall, *[r[e] for r in rows])
        for (a, na, ya), (b, nb, yb) in zip(frames, frames[1:]):      # teeth, and a slit between
            x, z, y = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (ya + yb) / 2
            F = facing(x, z, na[0], na[1])
            k.box(wall, (1.9, 0.85, 0.6), (-1.0, y + 1.45, 0), F)
            k.box(dark, (0.5, 0.7, 0.14), (1.6, y - 1.6, 0.36), F)
    # The cliffs under them, on the side of the open sea.
    sea = WALK[1][15:34]
    pts = []
    for a, b in zip(sea, sea[1:]):
        n = max(1, round(math.hypot(b[0] - a[0], b[1] - a[1]) / 5))
        pts += [tuple(mix(a[i], b[i], t / n) for i in range(3)) for t in range(n)]
    pts.append(sea[-1])
    rows = [[] for _ in range(7)]
    lump = [rnd.uniform(-1, 1) for _ in range(len(pts) + 4)]
    for i, p in enumerate(pts):
        a, b = pts[max(0, i - 2)], pts[min(len(pts) - 1, i + 2)]
        dx, dz = b[0] - a[0], b[1] - a[1]
        long = math.hypot(dx, dz)
        n = (dz / long, -dx / long)
        high = p[2] - 7.5 + lump[i] * 1.6
        jut = 1 + 0.35 * lump[i + 1] + 0.3 * math.sin(i * 0.7)
        for r, (d, h) in zip(rows, ((-3, high + 1.5), (2.4, high), (4.5 + 1.5 * jut, high * 0.86), (6 + 3 * jut, high * 0.55), (7 + 6 * jut, high * 0.3), (10 + 8 * jut, 1.6 + lump[i + 2]), (15 + 9 * jut, -3))):
            q = d + rnd.uniform(-0.9, 0.9)
            r.append((p[0] + n[0] * q, h + (rnd.uniform(-1.1, 1.1) if 0 < h < high else 0), p[1] + n[1] * q))
    k.grid(rock, rows, False, 14)
    for _ in range(34):      # rocks awash at their foot
        i = rnd.randrange(3, len(pts) - 3)
        a, b, p = pts[i - 1], pts[i + 1], pts[i]
        long = math.hypot(b[0] - a[0], b[1] - a[1])
        n, d = ((b[1] - a[1]) / long, -(b[0] - a[0]) / long), rnd.uniform(18, 34)
        k.ball(rock, rnd.uniform(1.4, 3.8), (p[0] + n[0] * d, 0.1, p[1] + n[1] * d), (rnd.uniform(0.8, 1.6), rnd.uniform(0.5, 0.9), rnd.uniform(0.8, 1.5)), 7, 5, 12)

    # --- the towers on them
    for name, y in (("barbara", 51.5), ("lucija", 49), ("vid", 44), ("drezvenik", 39), ("jakov", 33), ("asimon", 23), ("luke", 14.5), ("stephen", 23.5), ("saviour", 22.5), ("margaret", 25), ("peter", 28), ("puncjela", 22.5)):
        bastion(name, y)
    bastion("john", 21.5, -2, 1.4)
    bastion("bokar", 16.0, -2, 0.8, False)
    bastion(inward(sunny(TOWERS["bokar"]), 3.0), 21.0, 14, 0.2)
    # Minceta: a huge round base, a gallery on arches, teeth like little gables, its turret over all.
    y = 60.0
    ring = [(-87 + 16.6 * math.cos(TAU * i / 32), -220.4 + 16.6 * math.sin(TAU * i / 32)) for i in range(32)]
    low = [ground(x, z) - 3 for x, z in ring]
    k.grid(wall, [[(mix(-87, p[0], 1.1), g, mix(-220.4, p[1], 1.1)) for p, g in zip(ring, low)], [(p[0], 51, p[1]) for p in ring], [(p[0], y - 2.4, p[1]) for p in ring]], True, 40)
    k.turned(wall, [(16.6, y - 2.4), (17.0, y - 1.5), (18.0, y - 0.2), (18.0, y + 1.4), (17.3, y + 1.4), (17.3, y + 0.2), (0.1, y + 0.2)], 32, (-87, 0, -220.4), angle=35)
    k.turned(lime, [(16.6, 50.7), (17.05, 51.0), (17.05, 51.6), (16.6, 51.8)], 32, (-87, 0, -220.4), angle=35)
    for i in range(44):
        F = around(TAU * i / 44, 17.4, 0, -87, -220.4)
        k.poly(dark, F(-0.75, y - 1.9, -0.55), F(0.75, y - 1.9, -0.55), F(0.75, y - 0.9, 0.12), F(0, y - 0.3, 0.6), F(-0.75, y - 0.9, 0.12))
    for i in range(36):
        F = around(TAU * i / 36, 17.65, 0, -87, -220.4)
        k.add(wall, [F(-0.95, y + 1.4, -0.32), F(0.95, y + 1.4, -0.32), F(0.95, y + 1.4, 0.32), F(-0.95, y + 1.4, 0.32), F(-0.95, y + 2.6, -0.32), F(0.95, y + 2.6, -0.32), F(0.95, y + 2.6, 0.32), F(-0.95, y + 2.6, 0.32), F(0, y + 3.5, -0.32), F(0, y + 3.5, 0.32)],
              [(0, 1, 5, 8, 4), (3, 7, 9, 6, 2), (1, 2, 6, 5), (0, 4, 7, 3), (4, 8, 9, 7), (5, 6, 9, 8)], 20)
    k.turned(wall, [(6.6, y), (6.4, y + 6.2), (6.9, y + 7.0), (7.3, y + 7.9), (7.3, y + 9.0), (6.7, y + 9.0), (6.7, y + 7.9), (0.1, y + 7.9)], 22, (-87, 0, -220.4), angle=35)
    for i in range(14):
        F = around(TAU * i / 14, 7.0, 0, -87, -220.4)
        k.box(wall, (1.8, 1.2, 0.55), (0, y + 9.0, 0), F)
        if i % 3 == 0:
            k.box(dark, (0.7, 1.4, 0.2), (0, y + 3.0, -0.5), F)
    for x, z, r in ((-87, -220.4, y + 8), (246, 100, 21.5)):      # the city's flag
        k.pipe(lime, [(x, r, z), (x, r + 8, z)], 0.09, 5)
        for i, m in enumerate((red, lime, bronze)):
            k.poly(m, (x + 0.1, r + 7.8 - i * 0.7, z), (x + 3.6, r + 7.6 - i * 0.7, z + 0.5), (x + 3.6, r + 6.9 - i * 0.7, z + 0.5), (x + 0.1, r + 7.1 - i * 0.7, z))

    def gateway(x, z, along, y, w=2.6, deep=6.0, g=None, saint=True):
        """An arch through the wall, wide enough for a car: a block with its opening, the saint in his niche over it."""
        F = facing(x, z, math.sin(along), math.cos(along))
        g = ground(x, z) if g is None else g
        n = 8
        half = w + 3.2
        spring = g + 3.4
        for d in (deep / 2, -deep / 2):
            for e in (-1, 1):
                k.poly(wall, F(e * w, g - 2, d), F(e * half, g - 2, d), F(e * half, y, d), F(e * w, y, d))
            arc = [(w * math.cos(math.pi * i / n), spring + w * 0.8 * math.sin(math.pi * i / n)) for i in range(n + 1)]
            for (a0, b0), (a1, b1) in zip(arc, arc[1:]):
                k.poly(wall, F(a0, b0, d), F(a1, b1, d), F(a1, y, d), F(a0, y, d))
            ed = d + math.copysign(0.12, d)
            for (a0, b0), (a1, b1) in zip(arc, arc[1:]):
                k.poly(lime, F(a0, b0, ed), F(a1, b1, ed), F(a1 * 1.2, spring + (b1 - spring) * 1.24, ed), F(a0 * 1.2, spring + (b0 - spring) * 1.24, ed))
        k.grid(base, [[F(e, h, d) for e, h in [(w, g - 2)] + [(w * math.cos(math.pi * i / n), spring + w * 0.8 * math.sin(math.pi * i / n)) for i in range(n + 1)] + [(-w, g - 2)]] for d in (-deep / 2, deep / 2)], False, 40)
        for e in (-1, 1):
            k.box(wall, (0.1, y - g + 2, deep), (e * half, g - 2, 0), F)
        k.poly(top, F(-half, y, -deep / 2), F(half, y, -deep / 2), F(half, y, deep / 2), F(-half, y, deep / 2))
        for d in (deep / 2, -deep / 2):
            G = off(F, d - 0.3)
            k.box(wall, (2 * half, 1.0, 0.6), (0, y, 0), G)
            for s in spread(-half, half, 3.0):
                k.box(wall, (1.8, 0.9, 0.6), (s, y + 1, 0), G)
        if saint:
            G = off(F, deep / 2)
            k.box(lime, (2.0, 3.2, 0.3), (0, spring + w * 0.8 + 0.9, 0.05), G)
            k.box(dark, (1.3, 2.4, 0.1), (0, spring + w * 0.8 + 1.2, 0.2), G)
            q = G(0, 0, 0.4)
            h = spring + w * 0.8 + 1.2
            k.turned(lime, [(0.34, h), (0.4, h + 0.9), (0.26, h + 1.5), (0.16, h + 1.65), (0.2, h + 1.9), (0.02, h + 2.15)], 7, (q[0], 0, q[2]), angle=50)

    gateway(-203, -70.5, -math.pi / 2 - 0.28, 23)
    gateway(182, -107, math.pi / 2 - 0.5, 20)

    # --- over the roofs: bell towers, the cathedral, Saint Blaise's church
    def belfry(x, z, w, y0, y1, turn, tiers, m=wall):
        """A square tower with open arches under an eight-sided lantern and a stone cap."""
        F0 = facing(x, z, math.cos(turn), math.sin(turn))
        c, s = math.cos(turn), math.sin(turn)
        at = lambda a, y, b: (x + a * c - b * s, y, z + a * s + b * c)
        k.grid(m, [[at(a * w / 2, y, b * w / 2) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for y in (y0, mix(y0, y1, 0.5), y1)], True, 20)
        for y in tiers + [y1]:
            k.grid(lime, [[at(a * (w / 2 + d), y + h, b * (w / 2 + d)) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for d, h in ((0, -0.4), (0.4, -0.1), (0.4, 0.25), (0, 0.4))], True, 25)
        for i in range(4):
            a = turn + i * TAU / 4
            F = facing(x + math.cos(a) * w / 2, z + math.sin(a) * w / 2, math.cos(a), math.sin(a))
            for y, high, half in ((y1 - 4.6, 3.6, w * 0.2), (y1 - 10.5, 3.2, w * 0.17)):
                bowed(k, dark, lime, F, 0, y, y + high, half, 0.26, False, 8)
        r = w * 0.44
        k.turned(m, [(r, y1 + 0.3), (r, y1 + 4.4), (r + 0.35, y1 + 4.6), (r + 0.35, y1 + 5.0), (r - 0.1, y1 + 5.1)], 8, (x, 0, z), turn=turn + TAU / 16, angle=25)
        for i in range(8):
            F = around(turn + TAU * i / 8, r * math.cos(math.pi / 8), 0, x, z)
            bowed(k, dark, None, F, 0, y1 + 1.0, y1 + 3.9, r * 0.24, 0.1, False, 6)
        k.turned(lead, [((r - 0.1) * math.cos(math.pi / 2 * i / 6), y1 + 5.1 + r * 1.15 * math.sin(math.pi / 2 * i / 6)) for i in range(7)], 16, (x, 0, z), angle=60)
        k.pipe(gold, [(x, y1 + 5 + r * 1.1, z), (x, y1 + 7.4 + r * 1.1, z)], 0.08, 4)
        k.ball(gold, 0.28, (x, y1 + 5.5 + r * 1.15, z), segs=6, rings=4)
        return F0

    belfry(-124.5, -77.5, 6.0, 10, 34, 0.24, [18, 25])      # the Franciscans', at the head of the Stradun
    belfry(112, -84, 6.0, 9, 35, 0.1, [17, 26])      # the Dominicans'
    F = belfry(103.5, -7.5, 5.4, 6, 33, math.pi + 0.1, [15, 24.5], lime)      # the city's own, its moon clock over the square
    clockface(k, dark, gold, gold, off(F, 2.75), 19.0, 1.5, 0.1)
    k.box(lime, (3.0, 1.1, 0.3), (0, 15.6, 2.72), F)
    k.box(dark, (2.4, 0.7, 0.1), (0, 15.8, 2.9), F)
    k.ball(gold, 0.45, F(0, 13.6, 2.8), segs=8, rings=6)

    def church(x, z, long, wide, turn, high, r, drum, y0, door=1):
        """A baroque church: two orders on its front, a tiled roof, a ribbed dome on its drum."""
        c, s = math.cos(turn), math.sin(turn)
        at = lambda a, y, b: (x + a * c - b * s, y, z + a * s + b * c)
        L, W = long / 2, wide / 2
        def side(a, b, na, nb):
            q = at(a, 0, b)
            return facing(q[0], q[2], na * c - nb * s, na * s + nb * c)
        for (F, half) in ((side(L, 0, 1, 0), W), (side(-L, 0, -1, 0), W), (side(0, W, 0, 1), L), (side(0, -W, 0, -1), L)):
            k.grid(lime, [[F(mix(-half, half, i / 6), y, 0) for i in range(7)] for y in (y0 - 3, mix(y0, high, 0.5), high)], False, 20)
            for y, d in ((mix(y0, high, 0.52), 0.45), (high - 0.7, 0.8)):
                k.cornice(lime, F, -half - d, half + d, [(0, y - 0.3), (d, y), (d, y + 0.6), (0, y + 0.8)], False)
            n = max(3, round(2 * half / 5.2))
            for i in range(n + 1):
                e = mix(-half + 0.5, half - 0.5, i / n)
                k.box(lime, (0.9, high - y0 - 1, 0.35), (e, y0, 0.1), F)
            for i in range(n):
                e = mix(-half + 0.5, half - 0.5, (i + 0.5) / n)
                if abs(half - W) < 0.1 and i == n // 2 and n % 2:
                    bowed(k, dark, lime, F, e, y0 + 0.2, y0 + 5.4, 1.2, 0.4, False, 8)
                else:
                    bowed(k, glass, lime, F, e, y0 + 2.0, y0 + 5.4, 0.75, 0.3, False, 6)
                bowed(k, glass, lime, F, e, mix(y0, high, 0.6), mix(y0, high, 0.6) + 3.4, 0.75, 0.3, False, 6)
        # Its pediment over the door's end, a saint at each corner; its roof.
        F = side(door * L, 0, door, 0)
        k.add(lime, [F(-W * 0.62, high, 0.3), F(W * 0.62, high, 0.3), F(0, high + W * 0.34, 0.3), F(-W * 0.62, high, -1.2), F(W * 0.62, high, -1.2), F(0, high + W * 0.34, -1.2)], [(0, 1, 2), (0, 2, 5, 3), (1, 4, 5, 2)], 20)
        for e in (-W * 0.9, -W * 0.62, 0, W * 0.62, W * 0.9):
            q, h = F(e, 0, -0.2), high + (W * 0.36 if e == 0 else 0.2)
            k.turned(lime, [(0.34, h), (0.42, h + 1.0), (0.26, h + 1.8), (0.16, h + 2.0), (0.2, h + 2.3), (0.02, h + 2.6)], 6, (q[0], 0, q[2]), angle=50)
        k.add(clay, [at(-L, high, -W), at(L, high, -W), at(L, high, W), at(-L, high, W), at(-L + W * 0.7, high + W * 0.4, 0), at(L - W * 0.7, high + W * 0.4, 0)], [(0, 1, 5, 4), (2, 3, 4, 5), (1, 2, 5), (3, 0, 4)], 20)
        k.turned(lime, [(r, high), (r, high + drum), (r + 0.5, high + drum + 0.2), (r + 0.5, high + drum + 0.8), (r, high + drum + 0.9)], 24, (x, 0, z), angle=35)
        for i in range(8):
            F = around(TAU * (i + 0.5) / 8, r + 0.02, 0, x, z)
            bowed(k, glass, lime, F, 0, high + 1.6, high + drum - 0.6, 0.8, 0.3, False, 6)
            for e in (-1.7, 1.7):
                k.box(lime, (0.6, drum - 0.2, 0.5), (e, high + 0.2, 0.05), F)
        k.turned(lead, [(r * math.cos(math.pi / 2 * i / 9) + 0.02, high + drum + 0.9 + r * 1.12 * math.sin(math.pi / 2 * i / 9)) for i in range(9)] + [(1.3, high + drum + 0.9 + r * 1.12)], 24, (x, 0, z), angle=60)
        for i in range(12):
            a = TAU * i / 12
            k.pipe(lead, [(x + math.cos(a) * r * math.cos(math.pi / 2 * j / 7), high + drum + 0.95 + r * 1.12 * math.sin(math.pi / 2 * j / 7), z + math.sin(a) * r * math.cos(math.pi / 2 * j / 7)) for j in range(7)], 0.16, 4)
        h = high + drum + 0.8 + r * 1.12
        k.turned(lime, [(1.3, h), (1.3, h + 2.6), (1.55, h + 2.8), (1.5, h + 3.1)], 10, (x, 0, z), angle=30)
        k.turned(lead, [(1.5, h + 3.1), (0.9, h + 4.3), (0.05, h + 5.0)], 10, (x, 0, z), angle=50)
        k.pipe(gold, [(x, h + 4.8, z), (x, h + 6.8, z)], 0.07, 4)

    church(75.3, 121.7, 40, 23.5, math.radians(-6), 25, 6.0, 6.2, 9.5, -1)
    church(63.5, 33.6, 25.5, 17.6, math.radians(103), 20.5, 4.4, 4.0, 8.6, -1)
    # Onofrio's great fountain: sixteen sides, a mask spouting on each, a plain brick dome.
    x, z, g = -179.8, -61.1, ground(-179.8, -61.1)
    k.turned(lime, [(5.6, g - 1), (5.6, g + 0.35), (5.0, g + 0.35), (5.0, g + 0.75), (4.7, g + 0.85), (4.7, g + 0.3), (3.9, g + 0.3), (3.8, g + 3.6), (4.2, g + 3.8), (4.2, g + 4.2), (3.6, g + 4.3)], 16, (x, 0, z), angle=25)
    k.turned(clay, [(3.6 * math.cos(math.pi / 2 * i / 7), g + 4.3 + 2.7 * math.sin(math.pi / 2 * i / 7)) for i in range(8)], 16, (x, 0, z), angle=60)
    for i in range(16):
        F = around(TAU * (i + 0.5) / 16, 3.84, 0, x, z)
        k.box(lime, (0.3, 3.0, 0.3), (0.75, g + 0.5, 0), F)
        k.ball(lime, 0.2, F(0, g + 1.7, 0.05), segs=6, rings=4)
    # The arsenal's arches on the harbour.
    for i in range(3):
        F = facing(143.4, 14 + i * 10.5, 1, 0)
        bowed(k, dark, lime, F, 0, 0.6, 8.4, 3.9, 0.5, False, 10)
    return k.node("dubrovnik", 7.0, 0.5, 10, broad=True)


def lovrijenac():
    # The fort on its own rock over the Pile bay; y is over the sea, x east, z south, 0 the middle of its court.
    k = Kit()
    wall, top, rock = mat("db_wall", 0xCDBFA3, 0.95), mat("db_walk", 0xBDB199, 0.96), mat("db_rock", 0x9B8B73, 0.99)
    dark, lime, leaf = mat("db_dark", 0x3A362F, 0.95), mat("db_lime", 0xE2D8C2, 0.9), mat("db_leaf", 0x56693C, 0.95)
    red, bronze = mat("db_red", 0xB3322B, 0.8), mat("db_bronze", 0x5E6E58, 0.6, 0.4)
    rnd = random.Random(3)
    cx, cz = -426.0, 24.0
    ring = [(x - cx, z - cz) for x, z in sunny(TOWERS["lovrijenac"])]
    Y = 27.0
    # The rock: from the fort's foot down to the water, rough all round.
    fine = []
    for a, b in zip(ring, ring[1:] + ring[:1]):
        n = max(1, round(math.hypot(b[0] - a[0], b[1] - a[1]) / 4))
        fine += [(mix(a[0], b[0], i / n), mix(a[1], b[1], i / n)) for i in range(n)]
    n = len(fine)
    lump = [rnd.uniform(-1, 1) for _ in range(n)]
    rows = []
    for grow, y in ((-2, Y + 1.0), (1.5, Y - 0.5), (4, Y - 4), (6.5, Y - 10), (9, Y - 16), (13, 5), (17, 1.0), (22, -4)):
        out = inward(fine, -grow) if grow > 0 else fine
        rows.append([(p[0] + rnd.uniform(-1, 1) * min(1.5, max(0, grow) * 0.3) + lump[i] * max(0, grow - 2) * 0.12, y + (rnd.uniform(-1.6, 1.6) if 0 < y < Y - 2 else 0), p[1] + rnd.uniform(-1, 1) * min(1.5, max(0, grow) * 0.3)) for i, p in enumerate(out)])
    k.grid(rock, rows, True, 14)
    for _ in range(46):
        i, r = rnd.randrange(n), rnd.randrange(1, 5)
        p = rows[r][i]
        k.ball(leaf, rnd.uniform(0.8, 1.9), (p[0], p[1] + 0.3, p[2]), (1.3, 0.7, 1.2), 6, 4, 20)
    # Its walls: high towards the sea, stepping down by the town.
    def body(r, y0, y1, step=3.4):
        k.grid(wall, [[(p[0], y0, p[1]) for p in inward(r, -1.0)], [(p[0], mix(y0, y1, 0.55), p[1]) for p in r], [(p[0], y1, p[1]) for p in r]], True, 25)
        k.poly(top, *[(p[0], y1, p[1]) for p in r[::-1]])
        for F, half in edges(r):
            if half < 0.6:
                continue
            k.box(wall, (2 * half, 1.1, 0.8), (0, y1, -0.4), F)
            for s in spread(-half, half, step):
                k.box(wall, (step * 0.62, 0.9, 0.8), (s, y1 + 1.1, -0.4), F)
            for s in spread(-half, half, 6.5):
                if half > 3:
                    k.box(dark, (0.9, 1.1, 0.2), (s, y1 - 3.0, 0.02), F)
    body(ring, Y - 3, Y + 11)
    west = [p for p in ring if p[0] < -6]
    west = sunny(west + [(-7, max(p[1] for p in west) - 4), (-7, min(p[1] for p in west) + 6)] if len(west) > 2 else ring)
    hull = sorted(set(west), key=lambda p: math.atan2(p[1] - sum(q[1] for q in west) / len(west), p[0] - sum(q[0] for q in west) / len(west)))
    body(sunny(hull), Y + 9, Y + 17)
    k.pipe(lime, [(-14, Y + 17, -8), (-14, Y + 25, -8)], 0.1, 5)
    k.poly(red, (-13.9, Y + 24.8, -8), (-10, Y + 24.5, -7.6), (-10, Y + 22.6, -7.6), (-13.9, Y + 22.9, -8))
    return k.node("lovrijenac", 6.0, 0.5, 12, broad=True)


BUILD = {"dubrovnik": dubrovnik, "lovrijenac": lovrijenac}


if __name__ == "__main__":
    import lib
    out = sys.argv[1]
    for name in sys.argv[2:] or BUILD:
        reset()
        lib._mats.clear()
        node = BUILD[name]()
        export(os.path.join(out, f"{name}.glb"), [node])
        print("made", name)
