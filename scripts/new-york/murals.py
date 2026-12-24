"""The painted walls of Bushwick and New York's other mural streets (src/drive-app/city/painted-walls.js): fifteen pictures and
one plain painted wall, 4 by 4 on a sheet. Pictures of our own, about New York: nobody's art, nobody's face, nobody's name.

    python3 scripts/new-york/murals.py FONTS_FOLDER

Fonts (Open Font Licence, from npm's @expo-google-fonts packages, not kept here): Sedgwick Ave Display, Rubik Bubbles, Permanent
Marker, Bungee. Writes drive/public/cities/kit/ny-murals.webp, and a small one for phones.
"""
import glob
import math
import os
import random
import sys

from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'drive', 'public', 'cities', 'kit')
N, TAU = 1400, math.tau
FONTS = {}


def font(name, size):
	path = FONTS.setdefault(name, next(iter(glob.glob(os.path.join(sys.argv[1], '**', name + '_400Regular.ttf'), recursive=True))))
	return ImageFont.truetype(path, size)


HAND, BUBBLE, PEN, BLOCK = 'SedgwickAveDisplay', 'RubikBubbles', 'PermanentMarker', 'Bungee'


def rgb(c):
	return tuple(bytes.fromhex(c[1:])) if isinstance(c, str) else c


def mix(a, b, t):
	return tuple(int(x + (y - x) * t) for x, y in zip(rgb(a), rgb(b)))


class Wall:
	"""A wall being painted: flat shapes with clean edges, and soft ones from a can."""

	def __init__(self, base, seed):
		self.im, self.rnd = Image.new('RGB', (N, N), base), random.Random(seed)

	@property
	def d(self):
		return ImageDraw.Draw(self.im)

	def fade(self, *stops, box=None):
		x0, y0, x1, y1 = box or (0, 0, N, N)
		d, many = self.d, len(stops) - 1
		for y in range(int(y0), int(y1)):
			t = (y - y0) / (y1 - y0) * many
			i = min(many - 1, int(t))
			d.line([x0, y, x1, y], fill=mix(stops[i], stops[i + 1], t - i))

	def spray(self, x, y, r, colour, much=0.8, inside=None):
		"""A puff from a can, only within a mask if there's one."""
		m = Image.new('L', (N, N), 0)
		ImageDraw.Draw(m).ellipse([x - r * 0.62, y - r * 0.62, x + r * 0.62, y + r * 0.62], fill=int(255 * much))
		m = m.filter(ImageFilter.GaussianBlur(r * 0.3))
		if inside is not None:
			m = ImageChops.multiply(m, inside)
		self.im.paste(rgb(colour), (0, 0, N, N), m)

	def mask(self, *shapes):
		m = Image.new('L', (N, N), 0)
		d = ImageDraw.Draw(m)
		for s in shapes:
			if len(s) == 4 and not isinstance(s[0], tuple):
				d.ellipse(s, fill=255)
			else:
				d.polygon(s, fill=255)
		return m

	def shape(self, pts, fill, line=None, wide=12):
		self.d.polygon(pts, fill=fill)
		if line:
			self.rope(list(pts) + [pts[0], pts[1]], line, wide)

	def rope(self, pts, fill, wide, thin=None):
		d, many = self.d, max(1, len(pts) - 1)
		for i in range(many):
			w = wide if thin is None else wide + (thin - wide) * i / many
			d.line([pts[i], pts[i + 1]], fill=fill, width=max(1, int(w)))
			for x, y in (pts[i], pts[i + 1]):
				d.ellipse([x - w / 2, y - w / 2, x + w / 2, y + w / 2], fill=fill)

	def disc(self, x, y, r, fill, line=None, wide=12, ry=None):
		ry = ry or r
		if line:
			self.d.ellipse([x - r - wide, y - ry - wide, x + r + wide, y + ry + wide], fill=line)
		self.d.ellipse([x - r, y - ry, x + r, y + ry], fill=fill)

	def drips(self, colour, spots, wide=9):
		for x, y, long in spots:
			self.rope([(x, y), (x, y + long)], colour, wide, wide * 0.6)
			self.disc(x, y + long, wide * 0.7, colour)

	def specks(self, colour, many, big=9, box=(0, 0, N, N)):
		for _ in range(many):
			r = self.rnd.random() ** 3 * big + 1.5
			self.disc(self.rnd.uniform(box[0], box[2]), self.rnd.uniform(box[1], box[3]), r, colour)

	def word(self, text, face, size, x, y, fill, line=None, wide=0, turn=0, fades=None, block=None, shine=None):
		"""Letters: an outline, a block of shadow behind them, and a fill that can fade from one colour to another."""
		f = font(face, size)
		m, o = Image.new('L', (N, N), 0), Image.new('L', (N, N), 0)
		ImageDraw.Draw(m).text((x, y), text, font=f, fill=255, anchor='mm')
		ImageDraw.Draw(o).text((x, y), text, font=f, fill=255, anchor='mm', stroke_width=wide)
		if turn:
			m, o = (q.rotate(turn, Image.BICUBIC, center=(x, y)) for q in (m, o))
		if block:
			colour, dx, dy = block
			for i in range(max(abs(dx), abs(dy)), 0, -3):
				t = i / max(abs(dx), abs(dy))
				self.im.paste(rgb(colour), (0, 0, N, N), ImageChops.offset(o, int(dx * t), int(dy * t)))
		if line:
			self.im.paste(rgb(line), (0, 0, N, N), o)
		if fades:
			layer = Wall(fill, 0)
			top, bottom = m.getbbox()[1], m.getbbox()[3]
			layer.fade(*fades, box=(0, top, N, bottom))
			self.im.paste(layer.im, (0, 0), m)
		else:
			self.im.paste(rgb(fill), (0, 0, N, N), m)
		if shine:
			edge = ImageChops.subtract(m, ImageChops.offset(m, 12, 14)).filter(ImageFilter.GaussianBlur(2))
			inner = m.filter(ImageFilter.MinFilter(9))
			self.im.paste(rgb(shine), (0, 0, N, N), ImageChops.multiply(edge, inner))
		return m


def curve(pts, n=16, closed=False):
	"""A smooth line through points (Catmull-Rom)."""
	p = [pts[-1], *pts, pts[0], pts[1]] if closed else [pts[0], *pts, pts[-1]]
	out = []
	for i in range(1, len(p) - 2):
		for k in range(n):
			t = k / n
			out.append(tuple(0.5 * (2 * p[i][a] + (p[i + 1][a] - p[i - 1][a]) * t + (2 * p[i - 1][a] - 5 * p[i][a] + 4 * p[i + 1][a] - p[i + 2][a]) * t * t + (3 * p[i][a] - p[i - 1][a] - 3 * p[i + 1][a] + p[i + 2][a]) * t ** 3) for a in (0, 1)))
	return out if closed else out + [pts[-1]]


def leaf(x, y, long, a, fat=0.22):
	side = [(math.cos(a) * long * t - math.sin(a) * long * fat * math.sin(math.pi * t ** 0.8) * s, math.sin(a) * long * t + math.cos(a) * long * fat * math.sin(math.pi * t ** 0.8) * s) for s in (1, -1) for t in ([i / 18 for i in range(19)] if s > 0 else [1 - i / 18 for i in range(19)])]
	return [(x + dx, y + dy) for dx, dy in side]


def leaves(w, spots, colours, line='#0c1220'):
	for x, y, long, a in spots:
		c = w.rnd.choice(colours)
		w.shape(leaf(x, y, long, a), c, line, 7)
		m = w.mask(leaf(x, y, long, a))
		w.spray(x + math.cos(a) * long * 0.25, y + math.sin(a) * long * 0.25, long * 0.3, mix(c, '#000000', 0.45), 0.8, m)
		w.rope([(x, y), (x + math.cos(a) * long * 0.92, y + math.sin(a) * long * 0.92)], line, 6)


def rose(w, x, y, r, colour, line='#0c1220'):
	dark, pale = mix(colour, '#200018', 0.5), mix(colour, '#ffffff', 0.45)
	for ring, (many, out, size) in enumerate(((7, 0.72, 0.52), (5, 0.42, 0.42), (3, 0.17, 0.3))):
		for i in range(many):
			a = TAU * (i + ring * 0.37) / many
			px, py, pr = x + math.cos(a) * r * out, y + math.sin(a) * r * out, r * size
			w.disc(px, py, pr, mix(colour, '#ffffff', ring * 0.08), line, 6)
			m = w.mask((px - pr, py - pr, px + pr, py + pr))
			w.spray(px - math.cos(a) * pr * 0.8, py - math.sin(a) * pr * 0.8, pr * 0.95, dark, 0.85, m)
			w.spray(px + math.cos(a) * pr * 0.7, py + math.sin(a) * pr * 0.7, pr * 0.5, pale, 0.8, m)
	w.disc(x, y, r * 0.1, dark)


def skyline(w, foot, tall, colour, lit=None, seed=3, x0=0, x1=N, spire=True):
	"""New York along the bottom of a picture: blocks and setbacks, one with a spire."""
	rnd, x = random.Random(seed), x0
	while x < x1:
		wide, high = rnd.uniform(60, 130), tall * rnd.uniform(0.35, 0.85)
		steps = rnd.choice((1, 2, 3))
		for i in range(steps):
			pad, up = wide * 0.14 * i, high * (1 + 0.16 * i)
			if x + pad < x1:
				w.d.rectangle([x + pad, foot - up, min(x1, x + wide - pad), foot], fill=colour)
		if lit:
			for yy in range(int(foot - high) + 14, int(foot) - 8, 26):
				for xx in range(int(x) + 12, int(min(x1, x + wide)) - 14, 22):
					if rnd.random() < 0.42:
						w.d.rectangle([xx, yy, xx + 9, yy + 13], fill=lit)
		x += wide + rnd.uniform(-6, 14)
	if spire:
		m = (x0 + x1) / 2 + (x1 - x0) * 0.12
		for i, (half, up) in enumerate(((70, 0.86), (52, 1.02), (34, 1.14), (14, 1.26), (4, 1.5))):
			w.d.rectangle([m - half, foot - tall * up, m + half, foot], fill=colour)
		if lit:
			for yy in range(int(foot - tall * 1.1), int(foot) - 8, 24):
				for xx in range(int(m) - 28, int(m) + 24, 18):
					if rnd.random() < 0.6:
						w.d.rectangle([xx, yy, xx + 7, yy + 12], fill=lit)


# --- the pictures


def pigeon(w):
	w.fade('#ff5f8f', '#ffb347', '#ffd98a')
	for i in range(14):
		a = i * TAU / 14 + 0.1
		w.shape([(700, 660), (700 + math.cos(a) * 1500, 660 + math.sin(a) * 1500), (700 + math.cos(a + 0.2) * 1500, 660 + math.sin(a + 0.2) * 1500)], mix('#ff7f7a', '#ffc85a', (i % 3) / 2))
	line = '#141a33'
	body = curve([(560, 330), (640, 300), (700, 360), (720, 470), (800, 600), (960, 760), (1090, 900), (1290, 1050), (1120, 1080), (900, 1120), (680, 1130), (500, 1010), (440, 840), (470, 640), (510, 480)], closed=True)
	w.shape(body, '#7d8bb0', line, 20)
	m = w.mask(body)
	for x, y, r, c in ((520, 900, 330, '#b8c3e0'), (760, 1080, 260, '#59648c'), (560, 560, 210, '#1fb59a'), (520, 660, 160, '#8f4fd0'), (650, 640, 160, '#d24fb0'), (600, 380, 150, '#5b6794'), (640, 520, 90, '#5ff0b8')):
		w.spray(x, y, r, c, 0.9, m)
	wing = curve([(640, 760), (820, 700), (1000, 860), (1210, 1030), (1000, 1040), (800, 1020), (660, 920)], closed=True)
	w.shape(wing, '#99a6cc', line, 14)
	for i in range(2):
		w.rope(curve([(700 + i * 130, 760 + i * 30), (740 + i * 130, 860 + i * 30), (700 + i * 130, 980 + i * 10)]), line, 46)
	w.disc(590, 400, 34, '#ff7a1f', line, 10)
	w.disc(590, 400, 14, line)
	w.shape([(530, 420), (400, 480), (520, 490)], '#ffd23f', line, 12)
	w.disc(520, 432, 24, '#ffffff', line, 6)
	for x in (640, 780):
		w.rope([(x, 1120), (x - 20, 1260)], '#ff5a4a', 28)
		for dx in (-90, -30, 60):
			w.rope([(x - 20, 1260), (x - 20 + dx, 1300)], '#ff5a4a', 20)
	for i in range(13):		# (A chain of gold round its neck.)
		t = i / 12
		w.disc(478 + t * 262, 690 + math.sin(t * math.pi) * 130, 25, '#ffcf33', line, 7)
		w.disc(472 + t * 262, 684 + math.sin(t * math.pi) * 130, 8, '#fff3b8')
	w.specks('#fff3d6', 60, 10)


def bubble_word(w):
	w.fade('#35b8e8', '#8fe3ff', '#d9f7ff')
	for x, y, r in ((200, 230, 170), (420, 170, 130), (1130, 1180, 190), (930, 1250, 150), (1240, 270, 120)):
		w.spray(x, y, r * 1.5, '#ffffff', 0.75)
	for i in range(26):
		w.disc(w.rnd.random() * N, w.rnd.random() * N, 12 + w.rnd.random() * 34, w.rnd.choice(['#ffe14d', '#ff5fae', '#2b6cff', '#ffffff']))
	w.word('BK', BUBBLE, 760, 690, 470, '#ff3f8f', '#141a33', 34, 7, ('#ffe14d', '#ff5fae', '#c22bd6'), ('#141a33', 60, 70), '#ffffff')
	w.word('LYN', BUBBLE, 560, 720, 1000, '#ff3f8f', '#141a33', 30, 4, ('#ffd23f', '#ff7a2f', '#ff2f6c'), ('#141a33', 52, 62), '#ffffff')
	for x, y, r in ((230, 850, 60), (1230, 640, 76), (330, 180, 48)):
		for a in range(4):
			c, s = math.cos(a * math.pi / 2), math.sin(a * math.pi / 2)
			w.shape([(x + c * r, y + s * r), (x - s * r * 0.16, y + c * r * 0.16), (x + s * r * 0.16, y - c * r * 0.16)], '#ffffff')


def skyline_hair(w):
	w.fade('#2a1a6b', '#7a2bd6', '#ff5f8f')
	w.disc(1080, 330, 190, '#ffe08a')
	w.spray(1080, 330, 330, '#ffb86b', 0.35)
	w.specks('#ffffff', 90, 7, (0, 0, N, 700))
	skin, shade, line = '#c97b4a', '#8a3f3a', '#120d2b'
	hair = curve([(420, 330), (620, 170), (860, 160), (1010, 330), (1090, 560), (1210, 800), (1420, 960), (1420, 1420), (820, 1420), (700, 900)], closed=True)
	w.shape(hair, '#16204f', line, 16)
	m = w.mask(hair)
	town = Wall('#16204f', 1)
	town.fade('#101a44', '#24408f', '#3f6fd6')
	for foot, tall, c, seed in ((760, 420, '#0d1435', 5), (1090, 480, '#141f52', 8), (1400, 420, '#0a102b', 2)):
		skyline(town, foot, tall, c, '#ffd76b', seed, 500, N)
	w.im.paste(town.im, (0, 0), m)
	w.rope(hair + hair[:2], line, 16)
	face = curve([(560, 330), (500, 400), (450, 520), (440, 600), (360, 730), (350, 770), (420, 800), (400, 850), (420, 880), (400, 930), (440, 980), (450, 1060), (560, 1090), (680, 1060), (720, 1200), (700, 1420), (980, 1420), (930, 1100), (900, 800), (840, 500), (700, 340)], closed=True)
	w.shape(face, skin, line, 14)
	m = w.mask(face)
	for x, y, r, c in ((820, 1000, 260, shade), (760, 1300, 260, shade), (520, 620, 150, '#f2b27a'), (560, 820, 140, '#ff7f7a'), (500, 440, 130, '#f2b27a'), (470, 1040, 90, shade)):
		w.spray(x, y, r, c, 0.75, m)
	w.shape(curve([(398, 850), (440, 862), (520, 880), (440, 898), (404, 930), (380, 900), (396, 880), (376, 862)], closed=True), '#e0245e', line, 6)
	w.shape(curve([(470, 610), (540, 570), (640, 610), (560, 640)], closed=True), '#ffffff', line, 10)
	w.disc(530, 606, 28, '#1fb5c9', line, 6)
	w.disc(530, 606, 12, line)
	w.rope(curve([(450, 520), (540, 480), (660, 530)]), line, 26, 8)
	for i in range(5):
		w.rope([(480 + i * 34, 588 - math.sin(i / 4 * math.pi) * 18), (455 + i * 34, 545 - math.sin(i / 4 * math.pi) * 18)], line, 8)
	w.disc(800, 830, 58, '#ffcf33', line, 10)
	w.disc(800, 830, 34, shade)


def tiger(w):
	w.fade('#0b5b5e', '#0e8f7e', '#14b88f')
	leaves(w, [(w.rnd.random() * N, w.rnd.random() * N, 330 + w.rnd.random() * 220, w.rnd.random() * TAU) for _ in range(34)], ['#0f7a5a', '#1fae6a', '#8be04e', '#0b5b5e', '#ff5fae'])
	line = '#17102b'
	both = lambda pts: [(1400 - x, y) for x, y in pts]
	for s in (1, -1):
		ear = [(330, 420), (270, 210), (330, 160), (480, 190), (580, 330)]
		inner = [(360, 380), (330, 250), (380, 220), (480, 260), (520, 340)]
		q = (lambda p: p) if s > 0 else both
		w.shape(curve(q(ear), closed=True), '#ff8a1f', line, 18)
		w.shape(curve(q(inner), closed=True), '#ffd9c2', line, 8)
	head = curve([(700, 250), (930, 280), (1090, 420), (1140, 640), (1120, 830), (1010, 1010), (870, 1160), (700, 1210), (530, 1160), (390, 1010), (280, 830), (260, 640), (310, 420), (470, 280)], closed=True)
	w.shape(head, '#ff8a1f', line, 22)
	m = w.mask(head)
	for x, y, r, c in ((700, 330, 260, '#ffc23f'), (330, 760, 180, '#ff4f3f'), (1070, 760, 180, '#ff4f3f'), (700, 700, 200, '#ffb347'), (420, 960, 190, '#fff2dc'), (980, 960, 190, '#fff2dc'), (700, 1080, 220, '#fff2dc')):
		w.spray(x, y, r, c, 0.85, m)
	for q in ((lambda p: p), both):
		for a, b, c in (((700, 300), (640, 330), (600, 440)), ((560, 300), (540, 370), (500, 420)), ((290, 560), (380, 580), (450, 560)), ((276, 700), (370, 700), (430, 730)), ((300, 850), (390, 830), (450, 860)), ((380, 990), (450, 950), (500, 960)), ((700, 420), (670, 480), (640, 530))):
			w.rope(curve(q([a, b, c])), line, 46, 6)
		w.shape(curve(q([(430, 660), (520, 600), (620, 680), (530, 720)]), closed=True), '#d8ff4a', line, 16)
		x, y = q([(530, 662)])[0]
		w.disc(x, y, 22, line, ry=40)
		w.disc(x - 8, y - 18, 8, '#ffffff')
		w.shape(curve(q([(700, 990), (610, 960), (500, 1000), (540, 1110), (690, 1080)]), closed=True), '#fff7ea', line, 12)
		for i in range(3):
			w.rope(curve(q([(560, 1020 + i * 26), (400, 990 + i * 46), (230, 1000 + i * 80)])), '#ffffff', 9, 3)
	w.shape(curve([(610, 880), (700, 862), (790, 880), (760, 950), (700, 985), (640, 950)], closed=True), '#ff5f8f', line, 14)
	w.shape(curve([(620, 1098), (700, 1084), (780, 1098), (760, 1180), (700, 1210), (640, 1180)], closed=True), '#c21f4a', line, 12)


def subway(w):
	w.fade('#ffd23f', '#ff8f3f')
	skyline(w, 640, 470, '#e0642f', None, 11)
	line = '#15182b'
	for x in (120, 470, 820, 1170):		# the elevated line's posts
		w.d.rectangle([x, 1150, x + 60, N], fill='#1f5b4a')
		w.shape([(x - 90, 1150), (x + 150, 1150), (x + 60, 1240), (x, 1240)], '#1f5b4a')
	w.d.rectangle([0, 1090, N, 1160], fill='#174536')
	for x in range(0, N, 90):
		w.disc(x + 45, 1125, 9, '#2c7a62')
	w.d.rounded_rectangle([60, 420, 1500, 1080], 60, fill='#c9d3dc', outline=line, width=18)
	for y in range(860, 1060, 34):
		w.d.line([75, y, N, y], fill='#98a6b4', width=8)
	letters = w.word('UPTOWN', BUBBLE, 296, 770, 850, '#ff3f8f', line, 26, 0, ('#4affd2', '#2b8cff', '#a32bff'), ('#ff2f6c', 36, 42), '#ffffff')
	for x in (150, 520, 890, 1260):
		w.d.rounded_rectangle([x, 490, x + 250, 700], 26, fill='#16243f', outline=line, width=14)
		w.shape([(x + 30, 680), (x + 110, 510), (x + 160, 510), (x + 80, 680)], '#35538a')
	for x, c in ((300, '#ffb347'), (640, '#8a4f3a'), (1010, '#e8b48a')):
		w.disc(x, 625, 42, c, line, 8)
		w.d.chord([x - 70, 660, x + 70, 800], 180, 360, fill='#ff5a4a')
	for x in (260, 420, 1000, 1160):
		w.disc(x, 1085, 58, '#39435a', line, 12)
		w.disc(x, 1085, 20, '#98a6b4')
	w.disc(110, 780, 24, '#fff6c2', line, 8)
	w.drips('#2b8cff', [(420, 990, 70), (700, 1000, 110), (1010, 985, 60)], 14)


def pizza_rat(w):
	w.im.paste('#1d1540', (0, 0, N, N))
	for x, y, r, c in ((300, 300, 460, '#5b2bd6'), (1150, 420, 420, '#d62b9a'), (700, 1200, 520, '#2b4cd6')):
		w.spray(x, y, r, c, 0.6)
	line = '#0c0a1c'
	for i in range(6):		# the subway's steps
		w.d.rectangle([i * 170 - 60, 1360 - i * 0, N, N], fill='#3a3560')
	w.d.rectangle([0, 1180, N, N], fill='#4a4570')
	w.d.rectangle([0, 1180, N, 1200], fill='#ffd23f')
	w.rope(curve([(1010, 1040), (1190, 1090), (1330, 960), (1290, 760), (1160, 720), (1140, 830)]), line, 54, 30)
	w.rope(curve([(1010, 1040), (1190, 1090), (1330, 960), (1290, 760), (1160, 720), (1140, 830)]), '#ff9fb0', 32, 14)
	body = curve([(420, 600), (560, 480), (760, 500), (960, 680), (1080, 900), (1060, 1120), (900, 1180), (640, 1180), (520, 1060), (500, 860), (330, 820), (230, 760), (280, 690)], closed=True)
	w.shape(body, '#8c93a8', line, 20)
	m = w.mask(body)
	for x, y, r, c in ((820, 1080, 240, '#4d5470'), (640, 600, 170, '#b9c0d4'), (980, 820, 200, '#a7aec4'), (600, 1050, 160, '#d9dcea'), (330, 760, 90, '#c5cbdc')):
		w.spray(x, y, r, c, 0.8, m)
	for x, y in ((620, 430), (780, 470)):
		w.disc(x, y, 96, '#8c93a8', line, 16)
		w.disc(x, y, 58, '#ff9fb0')
	w.disc(470, 660, 36, '#ffffff', line, 10)
	w.disc(460, 664, 18, line)
	w.disc(236, 748, 34, '#ff7f9a', line, 10)
	for i in range(3):
		w.rope(curve([(330, 770 + i * 14), (420, 790 + i * 30), (560, 780 + i * 46)]), '#ffffff', 7, 2)
	slice_ = [(60, 900), (560, 880), (360, 1310)]
	w.shape(slice_, '#ffcf4a', line, 20)
	m = w.mask(slice_)
	w.spray(300, 1040, 220, '#ff9a2f', 0.6, m)
	w.rope([(50, 900), (570, 878)], line, 84)
	w.rope([(54, 900), (566, 878)], '#d98a3a', 58)
	for x, y in ((210, 990), (400, 975), (330, 1110)):
		w.disc(x, y, 46, '#e0342f', '#8a1a1f', 8)
		w.disc(x - 12, y - 12, 9, '#ff8a7a')
	for x, y, long in ((180, 1090, 90), (290, 1220, 110), (440, 1110, 70)):
		w.rope([(x, y), (x, y + long)], '#ffcf4a', 26, 14)
	for x, y in ((500, 960), (560, 1010)):
		w.rope([(620, 900), (x, y)], '#ff9fb0', 34)
		w.disc(x, y, 24, '#ff9fb0', line, 7)
	w.specks('#ffe14d', 40, 9, (0, 0, N, 420))


def water_towers(w):
	w.fade('#0b2a6b', '#2b6cd6', '#ff8f6b', '#ffd98a')
	for i in range(9):
		w.d.rectangle([0, 160 + i * 118, N, 160 + i * 118 + 10 + i * 7], fill=mix('#ff5f8f', '#ffe14d', i / 9))
	w.disc(980, 560, 250, '#fff0b8')
	skyline(w, 1400, 380, '#122046', '#ffd76b', 6)
	line = '#0d1230'
	for x, foot, s, a, b in ((470, 1330, 1.0, '#d9643a', '#8a2f2a'), (1080, 1380, 0.62, '#2fa39a', '#145a66')):
		p = lambda dx, dy: (x + dx * s, foot - dy * s)
		for dx in (-210, -70, 70, 210):
			w.rope([p(dx, 0), p(dx * 0.9, 420)], line, 26 * s)
		for dx in (-210, -70, 70):
			w.rope([p(dx, 40), p((dx + 140) * 0.9, 400)], line, 10 * s)
			w.rope([p(dx + 140, 40), p(dx * 0.9, 400)], line, 10 * s)
		tank = [p(-250, 420), p(250, 420), p(235, 960), p(-235, 960)]
		w.shape(tank, a, line, 18 * s)
		m = w.mask(tank)
		w.spray(*p(190, 640), 260 * s, b, 0.9, m)
		w.spray(*p(-120, 760), 200 * s, mix(a, '#ffffff', 0.5), 0.6, m)
		for i in range(-5, 6):
			w.rope([p(i * 45, 425), p(i * 43, 955)], b, 6 * s)
		for h in (480, 600, 740, 890):
			w.rope([p(-250, h), p(250, h)], line, 12 * s)
		w.shape([p(-280, 950), p(280, 950), p(0, 1210)], '#39324f', line, 18 * s)
		w.shape([p(-280, 950), p(-90, 950), p(0, 1210)], '#6a5f8a')
	w.specks('#ffffff', 70, 7, (0, 0, N, 260))


def big_eye(w):
	w.im.paste('#120b26', (0, 0, N, N))
	for i in range(28):
		a = TAU * i / 28
		c = ['#ff2f8f', '#ff8f2f', '#ffe14d', '#2fe0c0', '#2b8cff', '#a32bff'][i % 6]
		w.shape([(700 + math.cos(a) * 420, 700 + math.sin(a) * 300), (700 + math.cos(a + 0.1) * 1200, 700 + math.sin(a + 0.1) * 1200), (700 + math.cos(a + 0.22) * 420, 700 + math.sin(a + 0.22) * 300)], c)
	line = '#0a0718'
	shape = curve([(110, 720), (400, 440), (700, 350), (1010, 440), (1290, 700), (1000, 950), (700, 1040), (390, 960)], closed=True)
	w.shape(shape, '#f6f0ff', line, 40)
	m = w.mask(shape)
	for x, y, r, c in ((180, 720, 220, '#ff7fb0'), (1230, 720, 220, '#ff7fb0'), (700, 360, 330, '#9a8fd0')):
		w.spray(x, y, r, c, 0.7, m)
	w.disc(700, 690, 312, '#1f7fd6', line, 20)
	iris = w.mask((388, 378, 1012, 1002))
	for i in range(60):
		a = TAU * i / 60
		w.rope([(700 + math.cos(a) * 140, 690 + math.sin(a) * 140), (700 + math.cos(a) * 300, 690 + math.sin(a) * 300)], mix('#2fe0c0', '#0b3a9a', w.rnd.random()), 15, 5)
	town = Wall('#ff8f5f', 2)
	town.fade('#4a2bd6', '#ff5f8f', '#ffd23f', box=(0, 480, N, 880))
	skyline(town, 860, 250, '#0a0718', '#ffe14d', 4, 460, 940)
	w.im.paste(town.im, (0, 0), w.mask((520, 510, 880, 870)))
	w.d.ellipse([514, 504, 886, 876], outline=line, width=16)
	w.disc(830, 540, 56, '#ffffff')
	w.disc(570, 830, 24, '#ffffff')
	for i in range(9):
		t = i / 8
		x, y = 230 + t * 940, 590 - math.sin(t * math.pi) * 250
		w.rope(curve([(x, y), (x + (t - 0.5) * 120, y - 100), (x + (t - 0.5) * 300, y - 180)]), line, 34, 5)
	w.drips('#2fe0c0', [(620, 1040, 190), (760, 1040, 120), (850, 1020, 240)], 18)


def keep_going(w):
	w.im.paste('#14161c', (0, 0, N, N))
	for x, y, r, c in ((250, 1100, 420, '#ff3f6c'), (1150, 300, 420, '#2b6cff'), (700, 760, 380, '#7a2bd6')):
		w.spray(x, y, r, c, 0.45)
	for text, y, size, c in (('KEEP', 400, 560, '#fff6e0'), ('GOING', 880, 500, '#ffe14d')):
		w.word(text, HAND, size, 700, y, c, '#0a0b10', 16, 6, None, ('#ff2f6c', 22, 26))
	w.rope(curve([(200, 1150), (560, 1090), (900, 1120), (1220, 1050)]), '#ff2f6c', 44, 10)
	w.drips('#fff6e0', [(330, 590, 150), (610, 600, 90), (980, 560, 190)], 13)
	w.drips('#ffe14d', [(300, 1060, 130), (760, 1050, 170), (1110, 1010, 110)], 13)
	w.specks('#fff6e0', 90, 9)


def taxi_garden(w):
	w.fade('#8fe3d6', '#d9f7c2')
	line = '#1a1530'
	leaves(w, [(w.rnd.uniform(150, 1250), 640, 260 + w.rnd.random() * 230, -math.pi / 2 + w.rnd.uniform(-1.1, 1.1)) for _ in range(26)], ['#1fae6a', '#0f7a5a', '#8be04e'], line)
	for x, y, r, c in ((420, 330, 150, '#ff3f6c'), (760, 230, 170, '#ff8f2f'), (1040, 380, 140, '#c22bd6'), (240, 520, 105, '#ff7fb0'), (1200, 560, 100, '#ff5a4a'), (600, 500, 120, '#ffffff'), (890, 520, 110, '#ffd23f')):
		rose(w, x, y, r, c, line)
	w.d.rectangle([0, 1180, N, N], fill='#4a4f63')
	for x in range(40, N, 260):
		w.d.rectangle([x, 1290, x + 150, 1312], fill='#fff6e0')
	top = curve([(300, 850), (430, 640), (560, 600), (860, 600), (980, 650), (1090, 850)])
	w.shape(top + [(1090, 900), (300, 900)], '#ffc91f', line, 20)
	for q in ([(400, 840), (480, 690), (670, 680), (670, 840)], [(720, 840), (720, 680), (900, 690), (1000, 840)]):
		w.shape(q, '#25314f', line, 12)
		x, y = q[1]
		w.shape([(x + 30, 830), (x + 90, 700), (x + 130, 700), (x + 70, 830)], '#5f7fb0')
	body = curve([(100, 960), (140, 860), (320, 840), (1080, 840), (1260, 880), (1310, 1000), (1300, 1130), (1200, 1160), (200, 1160), (100, 1120)], closed=True)
	w.shape(body, '#ffc91f', line, 22)
	m = w.mask(body)
	w.spray(700, 1160, 300, '#ff8f1f', 0.7, m)
	w.spray(300, 870, 170, '#fff3a8', 0.7, m)
	for i in range(30):
		for j in range(2):
			if (i + j) % 2 == 0:
				w.d.rectangle([130 + i * 38, 960 + j * 34, 168 + i * 38, 994 + j * 34], fill=line)
	for x in (360, 1040):
		w.disc(x, 1160, 122, '#23252f', line, 12)
		w.disc(x, 1160, 62, '#d5dbe6')
		w.disc(x, 1160, 22, line)
	w.disc(1270, 960, 34, '#fff6c2', line, 10)
	w.disc(130, 960, 26, '#ff3f3f', line, 10)
	w.d.rounded_rectangle([590, 540, 810, 610], 16, fill='#fff6e0', outline=line, width=12)
	w.word('TAXI', BLOCK, 56, 700, 574, line)


def octopus(w):
	w.fade('#04305c', '#0668a0', '#10b0c0')
	for i in range(22):
		x, y, r = w.rnd.random() * N, w.rnd.random() * N, 14 + w.rnd.random() * 40
		w.d.ellipse([x - r, y - r, x + r, y + r], outline='#9ff0f0', width=7)
	line, skin = '#1c0a33', '#ff5a5f'
	cans = ['#ffe14d', '#2fe0c0', '#ff8f2f', '#c86bff', '#8be04e', '#ffffff']
	arms = [[(560, 860), (380, 940), (200, 860), (150, 660), (270, 560)], [(600, 920), (460, 1120), (240, 1180), (110, 1080)], [(660, 940), (620, 1160), (440, 1300), (300, 1320)],
		[(840, 860), (1020, 940), (1200, 860), (1250, 660), (1130, 560)], [(800, 920), (940, 1120), (1160, 1180), (1290, 1080)], [(740, 940), (780, 1160), (960, 1300), (1100, 1320)]]
	for i, a in enumerate(arms):
		pts = curve(a)
		w.rope(pts, line, 150, 62)
		w.rope(pts, skin, 118, 34)
		w.rope([(x, y + 10) for x, y in pts], '#ff8f8a', 34, 8)
		for q in range(6, len(pts) - 4, 6):
			w.disc(pts[q][0], pts[q][1] + 26 * (1 - q / len(pts)), 15 * (1 - q / len(pts)) + 5, '#ffd6c8', '#a32a4a', 5)
		x, y = a[-1]
		c = cans[i]
		w.d.rounded_rectangle([x - 48, y - 110, x + 48, y + 60], 14, fill=c, outline=line, width=12)
		w.d.rectangle([x - 28, y - 142, x + 28, y - 110], fill='#e5e9f2', outline=line, width=8)
		w.spray(x + (150 if x < 700 else -150), y - 150, 150, c, 0.7)
	head = curve([(700, 180), (930, 250), (1000, 480), (930, 700), (900, 900), (700, 980), (500, 900), (470, 700), (400, 480), (470, 250)], closed=True)
	w.shape(head, skin, line, 22)
	m = w.mask(head)
	for x, y, r, c in ((560, 330, 210, '#ffb3a0'), (900, 620, 220, '#c2255c'), (700, 960, 200, '#a31f5a')):
		w.spray(x, y, r, c, 0.75, m)
	for x in (590, 810):
		w.disc(x, 640, 84, '#fff6e0', line, 14)
		w.disc(x + 8, 652, 44, line)
		w.disc(x - 12, 628, 16, '#ffffff')
	w.rope(curve([(610, 810), (700, 860), (790, 810)]), line, 20)
	for x, y, r in ((640, 300, 34), (780, 360, 46), (560, 440, 26), (850, 470, 24)):
		w.disc(x, y, r, '#ffc2b0')


def shards(w):
	n = 6
	g = [[((i + (w.rnd.random() - 0.5) * 0.66 * (0 < i < n)) * N / n, (j + (w.rnd.random() - 0.5) * 0.66 * (0 < j < n)) * N / n) for i in range(n + 1)] for j in range(n + 1)]
	hot = ['#ff3f6c', '#ff8f2f', '#ffd23f', '#2fe0c0', '#2b6cff', '#6a2bd6', '#f6f0ff', '#141a33']
	for j in range(n):
		for i in range(n):
			a, b, c, e = g[j][i], g[j][i + 1], g[j + 1][i], g[j + 1][i + 1]
			for t in ((a, b, c), (b, e, c)):
				k = w.rnd.choice(hot)
				w.shape(t, k)
				m = w.mask(t)
				w.spray(t[0][0], t[0][1], 190, mix(k, '#000000' if w.rnd.random() < 0.5 else '#ffffff', 0.55), 0.8, m)
	for j in range(n + 1):
		w.rope(g[j], '#0c1020', 10)
		w.rope([g[i][j] for i in range(n + 1)], '#0c1020', 10)
	for j in range(n):
		for i in range(n):
			w.rope([g[j][i + 1], g[j + 1][i]], '#0c1020', 10)


def boombox(w):
	w.fade('#ff2f6c', '#ff8f2f')
	for i in range(9):
		r = 1200 - i * 125
		w.disc(700, 760, r, ['#ff2f6c', '#ffd23f', '#2fc6d6'][i % 3])
	line = '#15122b'
	w.rope([(260, 470), (260, 260), (1140, 260), (1140, 470)], line, 86)
	w.rope([(260, 470), (260, 260), (1140, 260), (1140, 470)], '#c9d3dc', 50)
	w.d.rounded_rectangle([90, 420, 1310, 1130], 60, fill='#2a2f45', outline=line, width=24)
	w.d.rounded_rectangle([130, 460, 1270, 610], 24, fill='#c9d3dc')
	w.d.rounded_rectangle([170, 490, 700, 580], 10, fill='#fff6d6')
	for i in range(14):
		w.d.line([190 + i * 36, 505, 190 + i * 36, 535 + (i % 2) * 14], fill=line, width=6)
	w.d.line([470, 492, 470, 578], fill='#ff2f3f', width=10)
	for i in range(4):
		w.disc(790 + i * 120, 535, 40, '#3a4360', line, 8)
		w.d.line([790 + i * 120, 535, 790 + i * 120 + 20, 505], fill='#ffffff', width=8)
	for x in (340, 1060):
		w.disc(x, 860, 220, '#11131f', '#c9d3dc', 18)
		for r, c in ((170, '#2c3350'), (120, '#1a1f35'), (62, '#ffd23f')):
			w.disc(x, 860, r, c)
		w.spray(x - 60, 800, 110, '#7f8fc0', 0.5, w.mask((x - 170, 690, x + 170, 1030)))
	w.d.rounded_rectangle([580, 720, 820, 900], 14, fill='#c9d3dc', outline=line, width=12)
	w.d.rounded_rectangle([606, 750, 794, 862], 8, fill='#ff5fae')
	for x in (655, 745):
		w.disc(x, 806, 28, '#ffffff', line, 8)
	for i in range(5):
		w.d.rounded_rectangle([574 + i * 52, 950, 616 + i * 52, 1050], 6, fill=['#ff3f3f', '#fff6e0', '#fff6e0', '#2fe0c0', '#fff6e0'][i], outline=line, width=6)
	for x, y, s in ((180, 230, 1), (1240, 200, 0.8), (1200, 1280, 1.1), (230, 1290, 0.9)):
		w.disc(x, y, 44 * s, line, ry=34 * s)
		w.rope([(x + 38 * s, y), (x + 38 * s, y - 170 * s), (x + 120 * s, y - 130 * s)], line, 16 * s)


def owl(w):
	w.fade('#1a1147', '#3b1f8a', '#c23b9a')
	w.disc(700, 520, 520, '#ffe6a0')
	w.spray(700, 520, 760, '#ffb86b', 0.25)
	line = '#120d2b'
	for s in (-1, 1):
		for i in range(7):
			w.shape(leaf(700 + s * 210, 760 + i * 60, 520 - i * 36, (0.25 + i * 0.16) if s > 0 else math.pi - 0.25 - i * 0.16, 0.16), ['#2fc6d6', '#2b6cff', '#6a2bd6', '#ff5fae'][i % 4], line, 10)
	body = curve([(700, 330), (930, 420), (990, 700), (930, 1050), (700, 1220), (470, 1050), (410, 700), (470, 420)], closed=True)
	w.shape(body, '#5b3a8f', line, 20)
	for j in range(7):
		for i in range(-3, 4):
			x, y = 700 + (i + (j % 2) * 0.5) * 92, 800 + j * 58
			if abs(x - 700) < 235 - j * 22:
				w.shape(curve([(x - 46, y - 30), (x + 46, y - 30), (x + 34, y + 36), (x, y + 64), (x - 34, y + 36)], closed=True, n=6), ['#ff8f2f', '#ffd23f', '#ff5f8f', '#2fe0c0'][(i + j) % 4], line, 8)
	for s in (-1, 1):
		w.shape([(700 + s * 110, 430), (700 + s * 330, 250), (700 + s * 290, 520)], '#8f5fd0', line, 14)
		w.disc(700 + s * 135, 580, 150, '#ff8f2f', line, 16)
		for i in range(20):
			a = TAU * i / 20
			w.rope([(700 + s * 135 + math.cos(a) * 100, 580 + math.sin(a) * 100), (700 + s * 135 + math.cos(a) * 146, 580 + math.sin(a) * 146)], '#ffe14d', 10)
		w.disc(700 + s * 135, 580, 92, '#fff6d6', line, 10)
		w.disc(700 + s * 128, 584, 54, line)
		w.disc(700 + s * 128 - 18, 560, 18, '#ffffff')
	w.shape([(655, 640), (745, 640), (700, 750)], '#ffd23f', line, 12)
	w.rope(curve([(100, 1270), (450, 1230), (800, 1260), (1320, 1200)]), line, 74)
	w.rope(curve([(100, 1270), (450, 1230), (800, 1260), (1320, 1200)]), '#7a4a2f', 46)
	for x in (590, 620, 650, 750, 780, 810):
		w.rope([(x, 1190), (x, 1262)], '#ffd23f', 24)
	leaves(w, [(180, 1250, 190, -0.9), (300, 1240, 170, -2.0), (1150, 1220, 200, -1.1), (1260, 1210, 170, -2.2), (1040, 1250, 160, 0.8)], ['#1fae6a', '#8be04e'], line)
	w.specks('#ffffff', 60, 7, (0, 0, N, 300))


def roses(w):
	w.im.paste('#101a2b', (0, 0, N, N))
	leaves(w, [(w.rnd.random() * N, w.rnd.random() * N, 260 + w.rnd.random() * 160, w.rnd.random() * TAU) for _ in range(46)], ['#1fae8a', '#0f7a6a', '#6ad08a', '#2b8cb0'])
	for x, y, r, c in ((330, 330, 270, '#ff3f6c'), (980, 290, 230, '#ff9a5f'), (690, 760, 310, '#ff5fae'), (210, 930, 210, '#ffd23f'), (1190, 830, 240, '#e0245e'), (460, 1230, 220, '#ff8f7a'), (980, 1230, 230, '#c86bff'), (640, 170, 120, '#fff0f0'), (1330, 520, 110, '#ffe6a0')):
		rose(w, x, y, r, c)


def plain(w):
	"""A wall of painted blocks, white, for any colour: older paint under it, and names nobody can read."""
	w.im.paste('#f2f2f2', (0, 0, N, N))
	for _ in range(26):
		w.spray(w.rnd.random() * N, w.rnd.random() * N, 120 + w.rnd.random() * 220, w.rnd.choice(['#ffffff', '#dcdcdc', '#e6e6e6', '#cfcfcf']), 0.5)
	for _ in range(7):		# (Tags: loops of a pen, low down.)
		x, y, s = w.rnd.random() * N, w.rnd.uniform(820, 1280), w.rnd.uniform(40, 90)
		pts, a = [(x, y)], w.rnd.random() * TAU
		for i in range(9):
			a += w.rnd.uniform(1.2, 2.8)
			pts.append((x + i * s * 0.55 + math.cos(a) * s * 0.6, y + math.sin(a) * s))
		w.rope(curve(pts), w.rnd.choice(['#8a8a8a', '#a8a8a8', '#6f6f6f']), 9, 5)


PICTURES = [pigeon, bubble_word, skyline_hair, tiger, subway, pizza_rat, water_towers, big_eye, keep_going, taxi_garden, octopus, shards, boombox, owl, roses, plain]


def blocks(im):
	"""The wall under the paint: courses of blocks, so faint that it's only there up close."""
	m = Image.new('L', im.size, 0)
	d, high = ImageDraw.Draw(m), N / 28
	for j in range(29):
		d.line([0, j * high, N, j * high], fill=46, width=5)
		for i in range(-1, 15):
			x = (i + (j % 2) * 0.5) * high * 2
			d.line([x, j * high, x, (j + 1) * high], fill=38, width=5)
	im.paste((20, 16, 24), (0, 0, *im.size), m)
	return im


def main():
	sheet = Image.new('RGB', (2048, 2048))
	for k, paint in enumerate(PICTURES):
		w = Wall('#ffffff', k + 1)
		paint(w)
		sheet.paste(blocks(w.im).resize((512, 512), Image.LANCZOS), (k % 4 * 512, k // 4 * 512))
	sheet.save(os.path.join(OUT, 'ny-murals.webp'), quality=82, method=6)
	sheet.resize((1024, 1024), Image.LANCZOS).save(os.path.join(OUT, 'ny-murals-small.webp'), quality=78, method=6)
	for n in ('ny-murals', 'ny-murals-small'):
		print(n, os.path.getsize(os.path.join(OUT, n + '.webp')))


if __name__ == '__main__':
	main()
