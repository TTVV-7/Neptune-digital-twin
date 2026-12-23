"""The lit signs of Tokyo's streets (src/drive-app/city/tokyo-signs.js): blades, a storey each, that stack up the edge of a
building, and long boards that lie across one. Ordinary words for ordinary businesses (ramen, karaoke, dentist): nobody's name.

    python3 scripts/tokyo/signs.py FONTS_FOLDER

Fonts (all under the Open Font Licence, from npm's @expo-google-fonts packages, not kept here): Noto Sans JP, Dela Gothic One,
Mochiy Pop One, Reggae One, Yuji Boku. Writes drive/public/cities/kit/tokyo-signs.webp, and a small one for phones.
"""
import glob
import os
import random
import sys

from PIL import Image, ImageDraw, ImageFont

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'drive', 'public', 'cities', 'kit')
FONTS = {}


def font(name, size):
	path = FONTS.setdefault(name, next(iter(glob.glob(os.path.join(sys.argv[1], '**', name + '.ttf'), recursive=True))))
	return ImageFont.truetype(path, size)


GOTHIC, HEAVY, POP, ROUGH, BRUSH = 'NotoSansJP_700Bold', 'DelaGothicOne_400Regular', 'MochiyPopOne_400Regular', 'ReggaeOne_400Regular', 'YujiBoku_400Regular'
W, H, BW, BH = 128, 384, 512, 128

# word, font, paper, ink, and how it's dressed.
BLADES = [
	('ラーメン', ROUGH, '#c81e1e', '#fff3c9', 'rim'), ('居酒屋', BRUSH, '#1a1512', '#f7d98a', 'lamp'), ('カラオケ', POP, '#f2348b', '#ffffff', 'stripe'), ('焼鳥', BRUSH, '#8c1d18', '#ffffff', 'rim'),
	('寿司', BRUSH, '#f4efe2', '#1c1a18', 'dot'), ('喫茶', GOTHIC, '#4b2f20', '#f5e6c8', 'rim'), ('歯科', GOTHIC, '#ffffff', '#1767b5', 'band'), ('薬', GOTHIC, '#ffffff', '#d7261e', 'band'),
	('珈琲', BRUSH, '#2c1d14', '#e9d2a4', ''), ('麻雀', HEAVY, '#0f7a4a', '#ffffff', 'rim'), ('酒場', HEAVY, '#ffcf1a', '#20180c', 'stripe'), ('英会話', GOTHIC, '#1559c4', '#ffffff', 'band'),
	('不動産', GOTHIC, '#ffffff', '#0b8a4b', 'band'), ('美容室', GOTHIC, '#ece7e1', '#3a3431', ''), ('中華', HEAVY, '#d5281c', '#ffe45c', 'rim'), ('焼肉', ROUGH, '#16110f', '#ff5a2a', 'lamp'),
	('そば', BRUSH, '#1f3b57', '#ffffff', ''), ('うどん', BRUSH, '#f5efdd', '#1d2a4a', 'rim'), ('天ぷら', BRUSH, '#e8d6a8', '#3a2412', ''), ('書店', GOTHIC, '#0d5c8c', '#ffffff', 'band'),
	('眼科', GOTHIC, '#ffffff', '#16827a', 'band'), ('内科', GOTHIC, '#ffffff', '#1d5fb0', 'band'), ('整体', HEAVY, '#1e8f5a', '#ffffff', ''), ('ホテル', GOTHIC, '#1b1f4b', '#ffe08a', 'lamp'),
	('占い', POP, '#5a2a86', '#ffd8f4', 'dot'), ('古着', HEAVY, '#f07a1a', '#1b1208', 'stripe'), ('ゲーム', POP, '#111a5c', '#4dfcff', 'stripe'), ('学習塾', GOTHIC, '#ffd400', '#c01818', 'band'),
	('質', HEAVY, '#ffffff', '#c01818', 'ring'), ('鍼灸', BRUSH, '#ffffff', '#1c1a18', 'rim'), ('串カツ', ROUGH, '#f7b500', '#b3160f', 'stripe'), ('立呑み', BRUSH, '#b3231b', '#ffffff', 'lamp'),
	('個室', GOTHIC, '#26201c', '#e8c16a', ''), ('時計', GOTHIC, '#122e24', '#e9d9a8', 'rim'), ('写真', GOTHIC, '#0a57a8', '#ffffff', 'dot'), ('空室', HEAVY, '#e4f4ff', '#1a4fa0', 'band'),
	('お好み焼', POP, '#a51e14', '#ffe9a8', 'rim'), ('ネイル', POP, '#ffd3e4', '#b0326e', 'dot'), ('マンガ', POP, '#ffe600', '#d3202a', 'stripe'), ('パスタ', POP, '#0f6b3a', '#ffffff', 'rim'),
	('とんかつ', BRUSH, '#33241a', '#ffffff', ''), ('もつ鍋', BRUSH, '#701510', '#ffe0a4', 'lamp'), ('地酒', BRUSH, '#0e2f5a', '#ffffff', 'rim'), ('魚', BRUSH, '#0b3c78', '#ffffff', 'ring'),
	('楽器', GOTHIC, '#e2e2de', '#7a1420', 'band'), ('電気', HEAVY, '#ffffff', '#e2231a', 'stripe'), ('模型', HEAVY, '#1a56b0', '#ffee58', 'stripe'), ('カメラ', HEAVY, '#d9151c', '#ffffff', 'stripe'),
	('法律', GOTHIC, '#f3f1ea', '#23304e', 'band'), ('税理士', GOTHIC, '#ffffff', '#33415c', 'band'), ('ダンス', POP, '#19103a', '#ff59c8', 'lamp'), ('ジム', HEAVY, '#101113', '#c8ff2e', 'stripe'),
	('サウナ', HEAVY, '#e0591a', '#ffffff', 'rim'), ('銭湯', BRUSH, '#1a4c86', '#ffffff', 'ring'), ('花', BRUSH, '#f3f7e9', '#d0427c', 'ring'), ('茶', BRUSH, '#2d5a2c', '#f2f2d8', 'ring'),
	('２Ｆ', HEAVY, '#ffffff', '#1a1a1a', 'stripe'), ('Ｂ１', HEAVY, '#1a1a1a', '#ffce3a', 'stripe'), ('営業中', HEAVY, '#d81f1f', '#ffffff', 'rim'), ('年中無休', HEAVY, '#ffd91a', '#141414', ''),
	('カフェ', POP, '#f4ead8', '#6b3f22', ''), ('バー', GOTHIC, '#0c0f1a', '#8fd3ff', 'lamp'), ('スナック', GOTHIC, '#6a1a5c', '#ffd9f2', 'lamp'), ('食堂', BRUSH, '#f8f3e4', '#b0201a', 'rim'),
]
BOARDS = [
	('大衆酒場', BRUSH, '#b01e16', '#ffffff', 'rim'), ('カラオケ館内４０室', POP, '#ec2f86', '#ffff66', 'stripe'), ('ラーメン・餃子', ROUGH, '#f6b400', '#a8140c', 'rim'), ('お食事処', BRUSH, '#f5eeda', '#2a1c14', 'dot'),
	('ドラッグ・化粧品', HEAVY, '#ffe100', '#d01a1a', 'stripe'), ('免税 TAX FREE', GOTHIC, '#ffffff', '#d2181c', 'band'), ('ゲームセンター', POP, '#1b2a8c', '#5affff', 'stripe'), ('二十四時間営業', HEAVY, '#0f8a48', '#ffffff', 'band'),
	('買取専門', HEAVY, '#d4191c', '#ffe83d', 'stripe'), ('古書・まんが', GOTHIC, '#103c78', '#ffffff', 'band'), ('家電・カメラ', HEAVY, '#ffffff', '#e01b1b', 'stripe'), ('貸会議室', GOTHIC, '#f0f0ec', '#1c4a8c', 'band'),
	('炭火焼肉', ROUGH, '#17110f', '#ff6a2c', 'lamp'), ('銘茶・和菓子', BRUSH, '#33552f', '#f5f0d6', 'rim'), ('テナント募集', HEAVY, '#ffffff', '#1a5cc0', 'band'), ('居酒屋 ２階へどうぞ', BRUSH, '#241814', '#f7d98a', 'lamp'),
]


def dress(d, w, h, ink, how, paper):
	m = 7
	if how == 'rim':
		d.rectangle([m, m, w - m - 1, h - m - 1], outline=ink, width=3)
	elif how == 'lamp':
		for i in range(0, w, 16):
			for y in (7, h - 7):
				d.ellipse([i + 5, y - 3, i + 11, y + 3], fill='#fff2b8')
		for j in range(16, h - 8, 16):
			for x in (7, w - 7):
				d.ellipse([x - 3, j + 5, x + 3, j + 11], fill='#fff2b8')
	elif how == 'band':
		if h > w:
			d.rectangle([0, h - 40, w, h], fill=ink)
			d.rectangle([22, h - 25, w - 22, h - 16], fill=paper)
		else:
			d.rectangle([0, h - 14, w, h], fill=ink)
	elif how == 'stripe':
		for y in (0, h - 16):
			d.rectangle([0, y, w, y + 16], fill=ink)
	elif how == 'dot':
		d.ellipse([w / 2 - 15, 12, w / 2 + 15, 42], fill='#cf2a1e') if h > w else d.ellipse([18, h / 2 - 20, 58, h / 2 + 20], fill='#cf2a1e')


def upright(word, face, paper, ink, how):
	im = Image.new('RGB', (W, H), paper)
	d = ImageDraw.Draw(im)
	dress(d, W, H, ink, how, paper)
	top, foot = (46 if how == 'dot' else 24), (48 if how == 'band' else 24)
	n = len(word)
	size = min(104, (H - top - foot) // max(n, 2))
	size = min(size, 100)
	f = font(face, int(size * 0.94))
	y0 = top + (H - top - foot - size * n) / 2
	for i, ch in enumerate(word):
		x, y = W / 2, y0 + size * (i + 0.5)
		if ch == 'ー':
			# (A long vowel stands upright in a column.)
			t = Image.new('L', (W, W), 0)
			ImageDraw.Draw(t).text((W / 2, W / 2), ch, font=f, fill=255, anchor='mm')
			t = t.rotate(-90).transpose(Image.FLIP_LEFT_RIGHT)
			im.paste(Image.new('RGB', t.size, ink), (0, int(y - W / 2)), t)
			continue
		if how == 'ring' and n == 1:
			d.ellipse([10, y - 54, W - 10, y + 54], outline=ink, width=5)
		d.text((x, y), ch, font=font(face, 78) if how == 'ring' else f, fill=ink, anchor='mm')
	return im


def across(word, face, paper, ink, how):
	im = Image.new('RGB', (BW, BH), paper)
	d = ImageDraw.Draw(im)
	dress(d, BW, BH, ink, how, paper)
	size = 84
	while d.textlength(word, font=font(face, size)) > BW - (110 if how == 'dot' else 50):
		size -= 2
	d.text((BW / 2 + (26 if how == 'dot' else 0), BH / 2 - (5 if how == 'band' else 0)), word, font=font(face, size), fill=ink, anchor='mm')
	return im


if __name__ == '__main__':
	assert len(BLADES) == 64 and len(BOARDS) == 16, (len(BLADES), len(BOARDS))
	sheet = Image.new('RGB', (2048, 2048), '#222222')
	for i, b in enumerate(BLADES):
		sheet.paste(upright(*b), (i % 16 * W, i // 16 * H))
	for i, b in enumerate(BOARDS):
		sheet.paste(across(*b), (i % 4 * BW, 1536 + i // 4 * BH))
	sheet.save(os.path.join(OUT, 'tokyo-signs.webp'), quality=82, method=6)
	sheet.resize((1024, 1024), Image.LANCZOS).save(os.path.join(OUT, 'tokyo-signs-small.webp'), quality=80, method=6)
	print(*[os.path.getsize(os.path.join(OUT, f)) for f in ('tokyo-signs.webp', 'tokyo-signs-small.webp')])
