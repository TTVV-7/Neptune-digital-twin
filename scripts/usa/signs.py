"""What's painted and lit on Chicago's, Los Angeles's and Las Vegas's walls (src/drive-app/city/usa-signs.js): blade signs, boards over
the shops, painted walls, posters and screens. Made-up names and pictures of our own: no real shop's, show's, team's or painter's.

    python3 scripts/usa/signs.py FONTS_FOLDER [chicago|losangeles|vegas ...]

Fonts and the drawing of neon: scripts/miami/signs.py. Writes drive/public/cities/kit/<city>-signs.webp, and a small one for phones.
The picture is laid out as Miami's: 16 upright signs, 16 boards, 8 square pictures.
"""
import importlib.util
import math
import os
import random
import sys

from PIL import Image, ImageChops, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('miami_signs', os.path.join(HERE, '..', 'miami', 'signs.py'))
M = importlib.util.module_from_spec(spec)
spec.loader.exec_module(M)
ROUND, SHOW, LINES, HAND, TALL, font = M.ROUND, M.SHOW, M.LINES, M.HAND, M.TALL, M.font
PINK, CYAN, BLUE, GREEN, RED, AMBER, VIOLET, WHITE = M.TUBES


def fit(word, face, size, wide):
	while font(face, size).getlength(word) > wide:
		size -= 3
	return font(face, size)


def say(d, y, word, face, size, ink, wide=940, x=512, **kw):
	d.text((x, y), word, font=fit(word, face, size, wide), fill=ink, anchor='mm', **kw)


# --- Chicago: names painted on brick a hundred years ago, and new murals

def ghost(paper, ink, second, lines):
	def make(d, rng):
		im = d._image
		d.rectangle([0, 0, 1024, 1024], fill='#8a4a3a')
		d.rectangle([24, 24, 1000, 1000], fill=paper)
		d.rectangle([52, 52, 972, 972], outline=second, width=12)
		for y, word, face, size, c in lines:
			say(d, y, word, face, size, ink if c == 0 else second, 860)
		# The brick showing through where the paint has gone.
		brick, mask = Image.new('RGB', (1024, 1024), '#8f4d3b'), Image.new('L', (256, 256))
		q = ImageDraw.Draw(brick)
		for j in range(52):
			for i in range(-1, 18):
				t = rng.random()
				q.rectangle([i * 62 + (j % 2) * 31, j * 20, i * 62 + (j % 2) * 31 + 58, j * 20 + 16], fill=(int(130 + t * 34), int(66 + t * 26), int(50 + t * 22)))
		mask.putdata([rng.randrange(256) for _ in range(256 * 256)])
		mask = mask.resize((64, 64), Image.BOX).resize((1024, 1024), Image.BICUBIC).point(lambda a: max(0, min(170, int((a - 136) * 8 + 44))))
		im.paste(brick, (0, 0), mask)
	return make


def stripes(d, rng):
	d.rectangle([0, 0, 1024, 1024], fill='#f3efe4')
	for k, c in enumerate(('#7fb9dc', '#7fb9dc')):
		d.rectangle([0, 150 + k * 540, 1024, 330 + k * 540], fill=c)
	for i in range(3):
		x, y = 230 + i * 282, 512
		d.polygon([(x + math.cos(a * math.pi / 5 - math.pi / 2) * (110 if a % 2 == 0 else 46), y + math.sin(a * math.pi / 5 - math.pi / 2) * (110 if a % 2 == 0 else 46)) for a in range(10)], fill='#c8323a')


def herons(d, rng):
	d.rectangle([0, 0, 1024, 1024], fill='#1b4f72')
	for i in range(9):
		M.stroke(d, [(-40, 200 + i * 100), (300, 150 + i * 100), (680, 240 + i * 100), (1060, 170 + i * 100)], 26, 18, ('#2f86a8', '#63b7c9', '#f0c35a')[i % 3])
	for x, s in ((330, 1), (720, 0.8)):
		d.ellipse([x - 150 * s, 420, x + 150 * s, 420 + 230 * s], fill='#e9edf0')
		M.stroke(d, [(x + 90 * s, 470), (x + 190 * s, 330), (x + 90 * s, 210), (x + 170 * s, 130)], 60 * s, 34 * s, '#e9edf0')
		d.polygon([(x + 170 * s, 110), (x + 330 * s, 140), (x + 170 * s, 160)], fill='#f0a13a')
		for q in (-40, 40):
			d.line([(x + q * s, 640), (x + q * s, 940)], fill='#f0a13a', width=12)


def blues(d, rng):
	d.rectangle([0, 0, 1024, 1024], fill='#13294b')
	for i in range(14):
		d.pieslice([-300 + i * 10, 200 + i * 10, 1324 - i * 10, 1824 - i * 10], 180 + i * 13, 188 + i * 13, fill=M.HOT[i % 6])
	d.ellipse([330, 560, 700, 960], fill='#e0912f')
	d.ellipse([390, 360, 640, 640], fill='#e0912f')
	d.ellipse([455, 600, 575, 720], fill='#13294b')
	d.rectangle([485, 60, 545, 520], fill='#5a2e1c')
	for i in range(5):
		d.line([(493 + i * 11, 70), (493 + i * 11, 850)], fill='#f6ead0', width=3)
	say(d, 960, 'SOUTH SIDE SOUND', TALL, 130, '#f6ead0')


CHICAGO = dict(
	blades=[('TAVERN', TALL, '#1d2c22', AMBER), ('PIZZA', SHOW, '#7a1f1a', WHITE), ('BAR', TALL, '#1c1a24', RED), ('DRUGS', SHOW, '#1f4a3a', WHITE), ('BLUES', LINES, '#101a34', BLUE), ('HOTEL', TALL, '#33201a', RED),
		('SHOES', ROUND, '#e8dcc0', RED), ('GRILL', TALL, '#26221e', AMBER), ('BEEF', ROUND, '#f0d9a0', RED), ('PARK', TALL, '#1a3a6a', WHITE), ('JAZZ', SHOW, '#2a1430', VIOLET), ('DINER', ROUND, '#d9e4e0', RED),
		('LOANS', TALL, '#4a1f1a', AMBER), ('RECORDS', TALL, '#201d1a', CYAN), ('THEATRE', TALL, '#8a1f1f', AMBER)],
	boards=[('DEEP DISH PIZZA', SHOW, '#7a1f1a', WHITE), ('ITALIAN BEEF', ROUND, '#e9c95a', '#222222'), ('RED HOTS', ROUND, '#2a2018', RED), ('CORNER TAP', TALL, '#1d2c22', AMBER), ('Lakeview Bakery', HAND, '#dfe8ea', '#222222'), ('HARDWARE', TALL, '#234a7a', WHITE),
		('BLUES CLUB', LINES, '#101a34', BLUE), ('PIEROGI', SHOW, '#b0322c', WHITE), ('TAQUERIA', ROUND, '#2f7a4a', AMBER), ('RECORDS & TAPES', TALL, '#23201c', CYAN), ('CURRENCY EXCHANGE', TALL, '#e3b93a', '#222222'), ('LAUNDROMAT', TALL, '#14304a', CYAN),
		('Prairie Coffee', HAND, '#3a2a20', WHITE), ('BOOK CELLAR', SHOW, '#22382c', WHITE), ('POPCORN', ROUND, '#c8323a', AMBER), ('GYROS', ROUND, '#2a5aa0', WHITE)],
	squares=[ghost('#e6dcc2', '#23303c', '#9a3a2c', [(230, 'PRAIRIE', SHOW, 210, 0), (450, 'FLOUR', TALL, 330, 1), (680, 'MILLED ON THE RIVER', TALL, 120, 0), (850, '5¢ A SACK', SHOW, 130, 1)]),
		ghost('#1f3a4a', '#f0e6cc', '#e0b04a', [(250, 'LINDGREN', SHOW, 190, 1), (450, 'PIANOS', TALL, 320, 0), (690, '6 FLOORS', TALL, 170, 1), (850, 'EASY TERMS', TALL, 120, 0)]),
		stripes, herons, blues, M.arcs, M.triangles,
		ghost('#d9b25a', '#2a2018', '#8a2f22', [(240, 'LAKE STREET', TALL, 170, 0), (460, 'COLD STORAGE', TALL, 230, 1), (680, 'FURS', SHOW, 240, 0), (870, 'SINCE 1891', TALL, 110, 1)])])


# --- Los Angeles: posters for films nobody made, and Venice's and Echo Park's walls

def sunset(top, mid, low, sun, sea=False):
	def make(d, rng):
		a, b, c = (bytes.fromhex(v[1:]) for v in (top, mid, low))
		for y in range(1024):
			t = y / 1023 * 2
			p, q, t = (a, b, t) if t < 1 else (b, c, t - 1)
			d.line([(0, y), (1024, y)], fill=tuple(int(p[i] + (q[i] - p[i]) * t) for i in range(3)))
		d.ellipse([330, 420, 694, 784], fill=sun)
		if sea:
			for i in range(11):
				d.rectangle([330 - i * 9, 640 + i * 34, 694 + i * 9, 650 + i * 34], fill=low)
		for x, h in ((130, 700), (270, 560), (800, 760), (930, 600)):
			M.stroke(d, [(x, 1040), (x + 14, 1024 - h / 2), (x - 6, 1024 - h)], 26, 14, '#1a1026')
			for k in range(11):
				M.leaf(d, x - 6, 1024 - h, 150 + rng.random() * 40, k * 0.571 + 0.2, '#1a1026', '#1a1026')
	return make


def poster(paper, ink, second, title, small, draw):
	def make(d, rng):
		d.rectangle([0, 0, 1024, 1024], fill=paper)
		draw(d, rng, ink, second)
		say(d, 820, title, SHOW if len(title) < 12 else TALL, 230, ink, 960)
		say(d, 955, small, TALL, 74, second, 900)
	return make


def rocket(d, rng, ink, second):
	for i in range(90):
		x, y = rng.random() * 1024, rng.random() * 760
		d.ellipse([x, y, x + 6, y + 6], fill=ink)
	d.ellipse([560, 90, 900, 430], fill=second)
	d.polygon(M.bend([(300, 700), (330, 420), (440, 190), (550, 420), (580, 700)]), fill=ink)
	d.ellipse([395, 370, 485, 460], fill='#101428')
	d.polygon([(300, 540), (200, 720), (320, 700)], fill=second)
	d.polygon([(580, 540), (680, 720), (560, 700)], fill=second)


def driver(d, rng, ink, second):
	d.ellipse([220, 80, 800, 660], fill=second)
	d.polygon([(0, 720), (1024, 720), (620, 420), (404, 420)], fill='#20242c')
	for i in range(5):
		y = 440 + i * i * 13
		d.polygon([(512 - 4 - i * 4, y), (512 + 4 + i * 4, y), (516 + 6 + i * 6, y + 14 + i * 9), (508 - 6 - i * 6, y + 14 + i * 9)], fill=ink)
	d.rounded_rectangle([350, 560, 674, 700], 44, fill='#d8323a')
	d.rounded_rectangle([410, 490, 614, 590], 36, fill='#a81f2a')
	for x in (372, 602):
		d.ellipse([x, 600, x + 50, 640], fill='#fff4c0')


def masks(d, rng, ink, second):
	for x, up, c in ((330, 1, ink), (700, -1, second)):
		d.polygon(M.bend([(x - 180, 160), (x, 120), (x + 180, 160), (x + 160, 460), (x, 640), (x - 160, 460), (x - 180, 160)]), fill=c)
		for q in (-75, 75):
			d.ellipse([x + q - 38, 270, x + q + 38, 330], fill='#141018')
		d.arc([x - 90, 370 if up > 0 else 440, x + 90, 520 if up > 0 else 590], 20 if up > 0 else 200, 160 if up > 0 else 340, fill='#141018', width=26)


def wings(d, rng):
	d.rectangle([0, 0, 1024, 1024], fill='#f2ede2')
	for side in (-1, 1):
		for r in range(4):
			for k in range(9):
				a = -math.pi / 2 + side * (0.15 + k * 0.23)
				M.leaf(d, 512 + side * 40, 560, 470 - r * 95, a, ('#2f6fa8', '#59b7c0', '#f0b23a', '#e2604a')[r], '#f2ede2')


def poppies(d, rng):
	d.rectangle([0, 0, 1024, 1024], fill='#2a6f9a')
	d.polygon(M.bend([(0, 620), (250, 430), (520, 600), (800, 420), (1024, 580)]) + [(1024, 1024), (0, 1024)], fill='#6a4a8a')
	d.polygon(M.bend([(0, 760), (300, 640), (640, 780), (1024, 660)]) + [(1024, 1024), (0, 1024)], fill='#3f7a3a')
	for i in range(80):
		x, y = rng.random() * 1024, 740 + rng.random() * 270
		r = 14 + (y - 700) * 0.13
		for k in range(4):
			a = k * math.pi / 2 + rng.random()
			d.ellipse([x + math.cos(a) * r * 0.6 - r * 0.7, y + math.sin(a) * r * 0.5 - r * 0.6, x + math.cos(a) * r * 0.6 + r * 0.7, y + math.sin(a) * r * 0.5 + r * 0.6], fill='#f58a1f' if k % 2 else '#ffb03a')


LOS_ANGELES = dict(
	blades=[('MOTEL', ROUND, '#1f5a66', AMBER), ('LIQUOR', TALL, '#b8262a', WHITE), ('TACOS', ROUND, '#f2c23a', '#222222'), ('DONUTS', ROUND, '#f7b8cc', WHITE), ('PHARMACY', TALL, '#1f5a3a', WHITE), ('RECORDS', TALL, '#e9d23a', '#222222'),
		('TATTOO', SHOW, '#17141c', RED), ('HOTEL', LINES, '#2a1a30', PINK), ('SURF', ROUND, '#e8f0ea', BLUE), ('BAR', SHOW, '#1a1a1e', GREEN), ('THEATRE', TALL, '#173a6a', AMBER), ('JOYERIA', TALL, '#d9a93a', '#222222'),
		('CAFE', SHOW, '#33231a', AMBER), ('STUDIO', TALL, '#efe9dc', '#222222'), ('LOUNGE', TALL, '#3a1430', PINK)],
	boards=[('TACOS EL SOL', ROUND, '#f2c23a', '#222222'), ('DONUTS', ROUND, '#f7b8cc', WHITE), ('LIQUOR MARKET', TALL, '#b8262a', WHITE), ('CAR WASH', ROUND, '#2a6fc0', WHITE), ('Sunset Lounge', HAND, '#2a1a30', PINK), ('SMOG CHECK', TALL, '#1f6a3a', WHITE),
		('NOVIAS Y XV', SHOW, '#5a1f3a', PINK), ('COIN LAUNDRY', TALL, '#14304a', CYAN), ('Juice & Acai', HAND, '#6fae4a', WHITE), ('SKATE SHOP', TALL, '#17181c', CYAN), ('GUITARS', ROUND, '#7a2a1a', AMBER), ('PANADERIA', SHOW, '#8a3a22', WHITE),
		('THAI TOWN GRILL', TALL, '#d9a02a', '#222222'), ('KOREAN BBQ', ROUND, '#1c1c20', RED), ('VINTAGE', LINES, '#2a2018', RED), ('MARISCOS', SHOW, '#1f7a92', WHITE)],
	squares=[poster('#101a3a', '#f6ead0', '#ff7a3a', 'LAST STOP: VENUS', 'ONLY IN THEATERS', rocket), poster('#f29a3a', '#fff4dc', '#ffd35a', 'NIGHT MILES', 'THIS SUMMER  DRIVE FAST', driver), poster('#6a1f3a', '#ffe0b0', '#e06a8a', 'THE UNDERSTUDY', 'A NEW SERIES  FRIDAYS', masks),
		sunset('#3a1a5a', '#f0607a', '#ffb84a', '#fff0b8', True), wings, poppies, sunset('#0f7f8a', '#7ad0c0', '#ffe6a8', '#ff7a5a'), M.jungle])


# --- Las Vegas: bulbs, and screens as big as houses

def bulbs(d, x0, y0, x1, y1, step=32, ink='#ffe9a8'):
	n, m = round((x1 - x0) / step), round((y1 - y0) / step)
	for i in range(n + 1):
		for y in (y0, y1):
			x = x0 + (x1 - x0) * i / n
			d.ellipse([x - 8, y - 8, x + 8, y + 8], fill=ink if i % 2 else '#fff8e0')
	for j in range(m + 1):
		for x in (x0, x1):
			y = y0 + (y1 - y0) * j / m
			d.ellipse([x - 8, y - 8, x + 8, y + 8], fill=ink if j % 2 else '#fff8e0')


def screen(top, low, title, small, ink, draw=None, face=SHOW):
	def make(d, rng):
		a, b = bytes.fromhex(top[1:]), bytes.fromhex(low[1:])
		for y in range(1024):
			d.line([(0, y), (1024, y)], fill=tuple(int(a[i] + (b[i] - a[i]) * y / 1023) for i in range(3)))
		if draw:
			draw(d, rng)
		im = d._image
		halo = Image.new('RGB', im.size)
		say(ImageDraw.Draw(halo), 760, title, face, 260, ink, 920)
		im.paste(ImageChops.screen(im, halo.filter(ImageFilter.GaussianBlur(26))))
		say(d, 760, title, face, 260, '#fff8ec', 920)
		say(d, 910, small, TALL, 96, ink, 900)
	return make


def rays(d, rng):
	for i in range(24):
		if i % 2:
			a0, a1 = i * math.pi / 12, (i + 1) * math.pi / 12
			d.polygon([(512, 360), (512 + math.cos(a0) * 1400, 360 + math.sin(a0) * 1400), (512 + math.cos(a1) * 1400, 360 + math.sin(a1) * 1400)], fill='#c8202a')
	for k, x in enumerate((262, 512, 762)):
		d.rounded_rectangle([x - 110, 180, x + 110, 540], 26, fill='#fff6e0', outline='#e0a52a', width=12)
		say(d, 360, '7', SHOW, 330, '#d0202a', 300, x)


def cards(d, rng):
	for i in range(5):
		im = Image.new('RGBA', (300, 420))
		q = ImageDraw.Draw(im)
		q.rounded_rectangle([2, 2, 297, 417], 28, fill='#fbf7ee', outline='#30303a', width=4)
		q.text((150, 210), '10JQKA'[0:2] if i == 0 else 'JQKA'[i - 1], font=font(SHOW, 190), fill='#c8202a' if i % 2 else '#18181e', anchor='mm')
		im = im.rotate(24 - i * 12, expand=True, resample=Image.BICUBIC)
		d._image.paste(im, (int(120 + i * 135), int(120 + abs(i - 2) * 26)), im)


def dancers(d, rng):
	for i in range(3):
		x = 230 + i * 282
		for k in range(13):
			M.leaf(d, x, 330, 290 - abs(k - 6) * 9, -math.pi / 2 + (k - 6) * 0.24, ('#ff4fb4', '#ff8ad0', '#ffb43a')[(k + i) % 3], '#7a1f6a')
		d.ellipse([x - 42, 290, x + 42, 380], fill='#ffd9b8')
		d.polygon([(x - 60, 380), (x + 60, 380), (x + 30, 600), (x - 30, 600)], fill='#fff0c0')


def aces(d, rng):
	for i in range(60):
		x, y, r = rng.random() * 1024, rng.random() * 640, 6 + rng.random() * 40
		d.ellipse([x - r, y - r, x + r, y + r], outline=rng.choice(('#3df0f0', '#ff4fb4', '#b56bff', '#fff3e0')), width=6)
	d.ellipse([332, 130, 692, 490], fill='#b56bff')
	d.ellipse([392, 190, 632, 430], fill='#3df0f0')
	d.ellipse([452, 250, 572, 370], fill='#fff3e0')


def fountain(d, rng):
	for i in range(17):
		x = 80 + i * 54
		h = 220 + 260 * abs(math.sin(i * 0.7))
		for k in range(16):
			t = k / 15
			d.ellipse([x - 8 - t * 14, 600 - h * t, x + 8 + t * 14, 622 - h * t + 20], fill=('#8fe0ff', '#d8f6ff')[k % 2])


def steak(d, rng):
	d.ellipse([212, 100, 812, 620], fill='#f8f4ea')
	d.ellipse([262, 145, 762, 575], outline='#d0c8b0', width=6)
	d.polygon(M.bend([(340, 330), (460, 220), (640, 260), (690, 390), (560, 500), (390, 470), (340, 330)]), fill='#8a3a22')
	for i in range(4):
		d.line([(400 + i * 60, 440), (470 + i * 60, 280)], fill='#4a1a10', width=14)
	d.ellipse([560, 420, 690, 520], fill='#ffb43a')


VEGAS = dict(
	blades=[('CASINO', TALL, '#7a1018', AMBER), ('SLOTS', ROUND, '#1a1030', PINK), ('LUCKY', SHOW, '#c8202a', AMBER), ('KENO', ROUND, '#0f3a4a', CYAN), ('MOTEL', ROUND, '#e8583a', WHITE), ('POKER', SHOW, '#0f2f1c', GREEN), ('JACKPOT', TALL, '#2a0f3a', AMBER), ('LOUNGE', TALL, '#14142a', VIOLET),
		('BINGO', ROUND, '#1f3a8a', AMBER), ('CHAPEL', SHOW, '#3a1030', PINK), ('LOANS', TALL, '#d9a92a', '#222222'), ('BUFFET', TALL, '#8a2f10', AMBER), ('SHOW', LINES, '#120f20', PINK), ('STARS', ROUND, '#101a44', CYAN), ('GOLD', SHOW, '#5a3a08', AMBER)],
	boards=[('SILVER SPUR', SHOW, '#1a1030', PINK), ('LUCKY CACTUS', ROUND, '#0f3a2a', GREEN), ('GOLDEN MULE', SHOW, '#6a1018', AMBER), ('24 HR CHAPEL', HAND, '#3a1030', PINK), ('LOOSE SLOTS', TALL, '#c8202a', AMBER), ('PRIME RIB 9.99', TALL, '#14142a', RED),
		('GIFTS & T-SHIRTS', TALL, '#e3b93a', '#222222'), ('Desert Rose Motel', HAND, '#1f5a66', PINK), ('PAWN', LINES, '#101a44', AMBER), ('ALL YOU CAN EAT', TALL, '#8a2f10', AMBER), ('NICKEL PALACE', SHOW, '#33104a', CYAN), ('BLACKJACK 3:2', TALL, '#0f2f1c', WHITE),
		('MAGIC NIGHTLY', ROUND, '#120f20', VIOLET), ('COCKTAILS', LINES, '#0f2438', CYAN), ('LIQUOR & ICE', TALL, '#d8262a', WHITE), ('THE SAND DOLLAR', SHOW, '#3a1a10', AMBER)],
	squares=[screen('#5a0a14', '#e8462a', 'LUCKY 7s', 'PAYS ALL NIGHT', '#ffd35a', rays), screen('#0a2a18', '#1f8a4a', 'HIGH ROLLERS', 'POKER ROOM OPEN 24 HOURS', '#a8ffb8', cards), screen('#2a0a4a', '#d0308a', 'FEATHERS!', 'TWO SHOWS NIGHTLY', '#ffb0e0', dancers), screen('#0a0a2a', '#3a1a8a', 'AFTER DARK', 'LIVE ON STAGE', '#8af0ff', aces, ROUND),
		screen('#06203a', '#1a6fa8', 'WATERWORKS', 'EVERY HALF HOUR', '#b8f0ff', fountain), screen('#3a1408', '#a8481a', 'STEAKHOUSE', 'RESERVE TONIGHT', '#ffcf8a', steak), screen('#101428', '#ff6b2c', 'DESERT NIGHTS', 'POOL PARTY SATURDAY', '#ffd9a0', lambda d, r: sunset('#2a1048', '#d0407a', '#ffa04a', '#ffe9a0')(d, r), ROUND), M.sunrise])
CITIES = {'chicago': CHICAGO, 'losangeles': LOS_ANGELES, 'vegas': VEGAS}


def main():
	for city in sys.argv[2:] or CITIES:
		what, big = CITIES[city], Image.new('RGB', (2048, 2048))
		d = ImageDraw.Draw(big)
		for i, b in enumerate(what['blades']):
			im = M.blade(*b)
			if city == 'vegas':
				bulbs(ImageDraw.Draw(im), 12, 12, 116, 500, 26)
			big.paste(im, (i * 128, 0))
		for i, c in enumerate(M.TUBES):
			d.rectangle([1920, i * 64, 2047, i * 64 + 63], fill=tuple(int(v + (255 - v) * 0.25) for v in bytes.fromhex(c[1:])))
		for i, b in enumerate(what['boards']):
			big.paste(M.board(*b), (i % 4 * 512, 512 + i // 4 * 128))
		for i, make in enumerate(what['squares']):
			im = Image.new('RGB', (1024, 1024))
			d = ImageDraw.Draw(im)
			make(d, random.Random(i + 3))
			big.paste(im.resize((512, 512), Image.LANCZOS), (i % 4 * 512, 1024 + i // 4 * 512))
		for name, size, quality in ((city + '-signs', 2048, 76), (city + '-signs-small', 1024, 72)):
			path = os.path.join(M.OUT, name + '.webp')
			big.resize((size, size), Image.LANCZOS).save(path, 'WEBP', quality=quality, method=6)
			print(path, os.path.getsize(path))
		if os.environ.get('SHOW'):
			big.resize((1024, 1024), Image.LANCZOS).save(os.path.join(os.environ['SHOW'], city + '-signs.png'))


if __name__ == '__main__':
	main()
