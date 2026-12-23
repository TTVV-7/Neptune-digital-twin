"""What's painted and lit on Miami's walls (src/drive-app/city/miami-signs.js): neon names for South Beach's hotels, upright and
across, plain neon tube in eight colours, and Wynwood's murals. Made-up names and pictures of our own: nobody's hotel, nobody's art.

    python3 scripts/miami/signs.py FONTS_FOLDER

Fonts (Open Font Licence, from npm's @expo-google-fonts packages, not kept here): Righteous, Limelight, Monoton, Pacifico, Bebas Neue.
Writes drive/public/cities/kit/miami-signs.webp, and a small one for phones.
"""
import glob
import math
import os
import random
import sys

from PIL import Image, ImageDraw, ImageFilter, ImageFont

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'drive', 'public', 'cities', 'kit')
FONTS = {}


def font(name, size):
	path = FONTS.setdefault(name, next(iter(glob.glob(os.path.join(sys.argv[1], '**', name + '.ttf'), recursive=True))))
	return ImageFont.truetype(path, size)


ROUND, SHOW, LINES, HAND, TALL = 'Righteous_400Regular', 'Limelight_400Regular', 'Monoton_400Regular', 'Pacifico_400Regular', 'BebasNeue_400Regular'
PINK, CYAN, BLUE, GREEN, RED, AMBER, VIOLET, WHITE = '#ff4fb4', '#3df0f0', '#4a8cff', '#58ffa0', '#ff4a3d', '#ffb43a', '#b56bff', '#fff3e0'
TUBES = [PINK, CYAN, BLUE, GREEN, RED, AMBER, VIOLET, WHITE]
BLADES = [('CORAL', ROUND, '#1d5b66', PINK), ('OCEAN', SHOW, '#f4efe4', BLUE), ('PALMS', ROUND, '#f7c9b8', GREEN), ('BREEZE', TALL, '#243a5e', CYAN), ('TIDE', SHOW, '#bfe3dc', RED), ('HOTEL', TALL, '#2b2233', PINK),
	('LANAI', ROUND, '#f6e3a8', RED), ('SURF', SHOW, '#174a63', AMBER), ('HOTEL', ROUND, '#efe9dc', CYAN), ('DUNES', TALL, '#c96f5a', WHITE), ('PEARL', SHOW, '#31415c', WHITE), ('BAR', TALL, '#1c1a24', AMBER),
	('MOTEL', ROUND, '#d9f0ec', PINK), ('HOTEL', SHOW, '#5b2b4a', AMBER), ('CAFE', TALL, '#174f45', GREEN)]
BOARDS = [('Coral Terrace', HAND, '#1d5b66', PINK), ('THE OCEANA', SHOW, '#f4efe4', BLUE), ('SEA BREEZE', ROUND, '#f7c9b8', GREEN), ('FLAMINGO', LINES, '#1b2036', PINK), ('Cafe Cubano', HAND, '#7a1f1a', AMBER), ('MOJITO BAR', ROUND, '#10352f', GREEN),
	('THE PALMERA', SHOW, '#bfe3dc', RED), ('HOTEL', LINES, '#201b2c', CYAN), ('Pizza & Gelato', HAND, '#f6f1e4', RED), ('SURF SHOP', TALL, '#1a6f86', WHITE), ('BIKINIS', ROUND, '#ffd9e8', PINK), ('STONE CRAB', SHOW, '#22385c', AMBER),
	('CEVICHE', TALL, '#f2c14a', RED), ('MARGARITAS', ROUND, '#163a2b', GREEN), ('GALLERY', TALL, '#f3f2ee', '#222222'), ('PANADERIA', SHOW, '#8c2f22', WHITE)]


def tube(im, xy, word, f, ink, anchor='mm'):
	"""Neon: a glow round it, the letters in their colour, and a pale line up their middle."""
	halo = Image.new('RGBA', im.size, (0, 0, 0, 0))
	ImageDraw.Draw(halo).text(xy, word, font=f, fill=ink, anchor=anchor, stroke_width=5, stroke_fill=ink)
	halo = halo.filter(ImageFilter.GaussianBlur(7))
	halo.putalpha(halo.getchannel('A').point(lambda a: int(a * 0.62)))
	im.paste(halo, (0, 0), halo)
	d = ImageDraw.Draw(im)
	d.text(xy, word, font=f, fill=ink, anchor=anchor, stroke_width=1, stroke_fill=ink)
	core = tuple(int(c + (255 - c) * 0.55) for c in bytes.fromhex(ink[1:]))
	d.text(xy, word, font=f, fill=core if ink != '#222222' else ink, anchor=anchor)


def blade(word, face, paper, ink):
	im = Image.new('RGB', (128, 512), paper)
	d = ImageDraw.Draw(im)
	d.rounded_rectangle([7, 7, 120, 504], 22, outline=ink, width=4)
	size = min(96, 440 // len(word))
	for i, ch in enumerate(word):
		tube(im, (64, 256 + (i - (len(word) - 1) / 2) * size), ch, font(face, int(size * 0.92)), ink)
	return im


def board(word, face, paper, ink):
	im = Image.new('RGB', (512, 128), paper)
	size = 100
	while font(face, size).getlength(word) > 450:
		size -= 2
	d = ImageDraw.Draw(im)
	d.line([20, 112, 492, 112], fill=ink, width=4)
	d.line([20, 16, 492, 16], fill=ink, width=4)
	tube(im, (256, 62), word, font(face, size), ink)
	return im


# --- murals, 1024 square and brought down

HOT = ['#ff3d7f', '#ffb400', '#00c2b8', '#2b4cff', '#ff6b2c', '#7a2bd6', '#fff4dc', '#101428', '#8be04e']


def bend(pts, n=40):
	"""A smooth line through points (Catmull-Rom)."""
	out = []
	p = [pts[0], *pts, pts[-1]]
	for i in range(1, len(p) - 2):
		for k in range(n):
			t = k / n
			out.append(tuple(0.5 * (2 * p[i][a] + (p[i + 1][a] - p[i - 1][a]) * t + (2 * p[i - 1][a] - 5 * p[i][a] + 4 * p[i + 1][a] - p[i + 2][a]) * t * t + (3 * p[i][a] - p[i - 1][a] - 3 * p[i + 1][a] + p[i + 2][a]) * t ** 3) for a in (0, 1)))
	return out + [pts[-1]]


def stroke(d, pts, w0, w1, fill):
	line = bend(pts)
	for i, (x, y) in enumerate(line):
		r = (w0 + (w1 - w0) * i / len(line)) / 2
		d.ellipse([x - r, y - r, x + r, y + r], fill=fill)


def leaf(d, x, y, long, a, fill, vein):
	pts = []
	for s in (1, -1):
		for i in range(21):
			t = i / 20 if s == 1 else 1 - i / 20
			w = long * 0.2 * math.sin(math.pi * t ** 0.8) * s
			pts.append((x + math.cos(a) * long * t - math.sin(a) * w, y + math.sin(a) * long * t + math.cos(a) * w))
	d.polygon(pts, fill=fill)
	d.line([(x, y), (x + math.cos(a) * long * 0.95, y + math.sin(a) * long * 0.95)], fill=vein, width=7)


def jungle(d, rng):
	d.rectangle([0, 0, 1024, 1024], fill='#0f2f3f')
	for i in range(70):
		c = rng.choice(['#00a088', '#0a6f62', '#8be04e', '#1fc6a6', '#ff3d7f', '#ffb400'])
		leaf(d, rng.random() * 1024, rng.random() * 1024, 200 + rng.random() * 240, rng.random() * 6.28, c, '#0f2f3f')
	for x, y, r, c in ((270, 380, 130, '#ff3d7f'), (760, 640, 160, '#ffb400'), (620, 200, 100, '#ff6b2c')):
		for k in range(8):
			a = k * math.pi / 4
			d.ellipse([x + math.cos(a) * r * 0.7 - r * 0.45, y + math.sin(a) * r * 0.7 - r * 0.45, x + math.cos(a) * r * 0.7 + r * 0.45, y + math.sin(a) * r * 0.7 + r * 0.45], fill=c)
		d.ellipse([x - r * 0.4, y - r * 0.4, x + r * 0.4, y + r * 0.4], fill='#fff4dc')


def flamingos(d, rng):
	d.rectangle([0, 0, 1024, 1024], fill='#22c0c4')
	d.ellipse([560, 90, 960, 490], fill='#ffcf4a')
	for i in range(6):
		d.rectangle([0, 760 + i * 46, 1024, 780 + i * 46], fill='#1590a6')
	for x, s, c in ((300, 1.0, '#ff4f8f'), (720, 0.82, '#ff7aa8')):
		p = lambda *q: [(x + a * s, 860 + b * s) for a, b in q]
		for dx in (-20, 40):
			d.line(p((dx, -260), (dx + 8, 90)), fill='#d92f6c', width=int(14 * s))
		d.ellipse([x - 170 * s, 860 - 460 * s, x + 150 * s, 860 - 230 * s], fill=c)
		leaf(d, x + 110 * s, 860 - 360 * s, -330 * s, -0.25, '#d92f6c', c)
		stroke(d, p((110, -360), (200, -480), (110, -590), (90, -690), (170, -730), (215, -690)), 66 * s, 44 * s, c)
		d.polygon(p((205, -730), (285, -665), (240, -640), (200, -672)), fill='#101428')
		d.ellipse([x + 160 * s, 860 - 726 * s, x + 178 * s, 860 - 708 * s], fill='#101428')


def triangles(d, rng):
	n = 6
	g = [[((i + (rng.random() - 0.5) * 0.6 * (0 < i < n)) * 1024 / n, (j + (rng.random() - 0.5) * 0.6 * (0 < j < n)) * 1024 / n) for i in range(n + 1)] for j in range(n + 1)]
	for j in range(n):
		for i in range(n):
			a, b, c, e = g[j][i], g[j][i + 1], g[j + 1][i], g[j + 1][i + 1]
			for t in ((a, b, c), (b, e, c)):
				d.polygon(t, fill=rng.choice(HOT), outline='#101428')
				d.line([*t, t[0]], fill='#101428', width=9)


def sunrise(d, rng):
	d.rectangle([0, 0, 1024, 1024], fill='#ff6b2c')
	for i in range(18):
		a0, a1 = math.pi + i * math.pi / 18, math.pi + (i + 1) * math.pi / 18
		d.polygon([(512, 640), (512 + math.cos(a0) * 1200, 640 + math.sin(a0) * 1200), (512 + math.cos(a1) * 1200, 640 + math.sin(a1) * 1200)], fill='#ffb400' if i % 2 else '#ff3d7f')
	d.ellipse([292, 420, 732, 860], fill='#fff4dc')
	for k, c in enumerate(('#2b4cff', '#00c2b8', '#7a2bd6', '#101428')):
		y = 640 + k * 100
		d.polygon([(0, 1024), *[(x, y + math.sin(x / 88 + k * 1.7) * 34) for x in range(0, 1040, 8)], (1024, 1024)], fill=c)


def face(d, rng):
	d.rectangle([0, 0, 1024, 1024], fill='#7a2bd6')
	for i in range(26):
		stroke(d, [(520 + 18 * i, 120 + i * 6), (700 + 16 * i, 380), (620 + 20 * i, 700), (760 + 16 * i, 1040)], 26, 26, HOT[i % 6])
	d.polygon(bend([(560, 90), (380, 150), (330, 330), (330, 430), (250, 560), (330, 600), (310, 660), (350, 700), (320, 760), (370, 860), (520, 860), (560, 1060), (820, 1060), (760, 760), (700, 300), (560, 90)]), fill='#ffb48a')
	d.polygon(bend([(560, 90), (380, 150), (330, 330), (420, 300), (520, 420), (600, 640), (560, 860), (560, 1060), (820, 1060), (760, 700), (700, 300), (560, 90)]), fill='#ff6b2c')
	d.polygon(bend([(350, 430), (420, 390), (500, 440), (420, 470), (350, 430)]), fill='#fff4dc')
	d.ellipse([385, 400, 445, 462], fill='#00c2b8')
	d.ellipse([402, 418, 428, 444], fill='#101428')
	stroke(d, [(340, 370), (420, 330), (520, 370)], 26, 12, '#101428')
	d.polygon(bend([(315, 655), (370, 640), (440, 690), (370, 740), (318, 750), (345, 700), (315, 655)]), fill='#ff3d7f')


def letters(d, rng):
	d.rectangle([0, 0, 1024, 1024], fill='#101428')
	for i in range(60):
		x, y, r = rng.random() * 1024, rng.random() * 1024, 20 + rng.random() * 90
		d.ellipse([x - r, y - r, x + r, y + r], fill=rng.choice(HOT))
	for j, (word, c) in enumerate((('SOL', '#ff3d7f'), ('MAR Y', '#ffb400'), ('CIELO', '#00c2b8'))):
		size = 360
		while font(ROUND, size).getlength(word) > 960:
			size -= 5
		for k in range(16, 0, -2):
			d.text((512 + k, 190 + j * 325 + k), word, font=font(ROUND, size), fill='#101428', anchor='mm', stroke_width=14, stroke_fill='#101428')
		d.text((512, 190 + j * 325), word, font=font(ROUND, size), fill=c, anchor='mm', stroke_width=12, stroke_fill='#fff4dc')


def arcs(d, rng):
	d.rectangle([0, 0, 1024, 1024], fill='#fff4dc')
	for j in range(4):
		for i in range(4):
			x, y, k, cs = i * 256, j * 256, rng.randrange(4), rng.sample(HOT, 5)
			d.rectangle([x, y, x + 256, y + 256], fill=cs[4])
			cx, cy = x + 256 * (k % 2), y + 256 * (k // 2)
			im = Image.new('L', (256, 256), 0)
			for n, r in enumerate((250, 190, 130, 70)):
				q = ImageDraw.Draw(im)
				im.paste(0, [0, 0, 256, 256])
				q.ellipse([cx - x - r, cy - y - r, cx - x + r, cy - y + r], fill=255)
				d._image.paste(cs[n], (x, y), im)


def parrot(d, rng):
	d.rectangle([0, 0, 1024, 1024], fill='#ffcf4a')
	for i in range(16):
		leaf(d, rng.choice((0, 1024)), i * 66, 420, rng.random() * 6.28, rng.choice(('#00a088', '#0a6f62', '#8be04e')), '#ffcf4a')
	d.polygon(bend([(420, 180), (300, 330), (330, 560), (430, 760), (520, 1010), (600, 1010), (640, 700), (690, 480), (640, 230), (520, 140), (420, 180)]), fill='#e8322c')
	for i, c in enumerate(('#ffb400', '#8be04e', '#2b4cff', '#1b2fa8')):
		leaf(d, 620 - i * 14, 430 + i * 60, 480 - i * 40, 1.75 - i * 0.05, c, '#101428')
	d.ellipse([400, 210, 560, 390], fill='#fff4dc')
	d.ellipse([462, 262, 514, 314], fill='#101428')
	d.ellipse([478, 272, 494, 288], fill='#fff4dc')
	d.polygon(bend([(410, 250), (300, 270), (250, 380), (290, 460), (330, 390), (410, 380), (410, 250)]), fill='#101428')


def main():
	big = Image.new('RGB', (2048, 2048))
	for i, b in enumerate(BLADES):
		big.paste(blade(*b), (i * 128, 0))
	d = ImageDraw.Draw(big)
	for i, c in enumerate(TUBES):
		d.rectangle([1920, i * 64, 2047, i * 64 + 63], fill=tuple(int(v + (255 - v) * 0.25) for v in bytes.fromhex(c[1:])))
	for i, b in enumerate(BOARDS):
		big.paste(board(*b), (i % 4 * 512, 512 + i // 4 * 128))
	for i, make in enumerate((jungle, flamingos, triangles, sunrise, face, letters, arcs, parrot)):
		im = Image.new('RGB', (1024, 1024))
		d = ImageDraw.Draw(im)
		make(d, random.Random(i + 3))
		big.paste(im.resize((512, 512), Image.LANCZOS), (i % 4 * 512, 1024 + i // 4 * 512))
	for name, size, quality in (('miami-signs', 2048, 76), ('miami-signs-small', 1024, 72)):
		path = os.path.join(OUT, name + '.webp')
		big.resize((size, size), Image.LANCZOS).save(path, 'WEBP', quality=quality, method=6)
		print(path, os.path.getsize(path))


if __name__ == '__main__':
	main()
