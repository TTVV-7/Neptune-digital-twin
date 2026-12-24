"""The lit signs of Hong Kong, Seoul, Singapore and Dubai (src/drive-app/city/asia-signs.js), laid out as Tokyo's are
(scripts/tokyo/signs.py): 64 upright blades, 16 long boards. Ordinary words for ordinary businesses, and shop names we made up.

    python3 scripts/asia/signs.py FONTS_FOLDER [hk,seoul,sg,dubai]

Fonts (all under the Open Font Licence, from npm's @expo-google-fonts packages, not kept here): Noto Sans TC, Noto Serif TC,
Noto Sans KR, Black Han Sans, Do Hyeon, Jua, Noto Kufi Arabic, Cairo, Lalezar, Bebas Neue, Righteous, Pacifico, Poppins.
Writes drive/public/cities/kit/<city>-signs.webp, and a small one of each for phones.
"""
import glob
import os
import sys

from PIL import Image, ImageDraw, ImageFont

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'drive', 'public', 'cities', 'kit')
FONTS = {}
W, H, BW, BH = 128, 384, 512, 128


def font(name, size):
	path = FONTS.setdefault(name, next(iter(glob.glob(os.path.join(sys.argv[1], '**', name + '.ttf'), recursive=True))))
	return ImageFont.truetype(path, size)


TC, TCH, SERIF = 'NotoSansTC_700Bold', 'NotoSansTC_900Black', 'NotoSerifTC_900Black'
KR, HAN, DO, JUA = 'NotoSansKR_900Black', 'BlackHanSans_400Regular', 'DoHyeon_400Regular', 'Jua_400Regular'
KUFI, CAIRO, LALE = 'NotoKufiArabic_700Bold', 'Cairo_900Black', 'Lalezar_400Regular'
BEBAS, ROUND, HAND, POP = 'BebasNeue_400Regular', 'Righteous_400Regular', 'Pacifico_400Regular', 'Poppins_700Bold'

# paper, ink, how it's dressed ( tokyo's: a rim, a row of lamps, a band at its foot, stripes; neon: tubes on black )
HK = [('#c4161c', '#ffe45c', 'rim'), ('#ffffff', '#c4161c', 'band'), ('#0c1016', '#ff3b52', 'neon'), ('#0f7a46', '#ffffff', 'rim'), ('#ffd21f', '#b3140f', 'stripe'), ('#0c1016', '#37f0b0', 'neon'), ('#123f8c', '#ffffff', 'band'), ('#0c1016', '#ffc43a', 'neon'),
	('#8c1216', '#f7d98a', 'lamp'), ('#ffffff', '#0b7a3e', 'band'), ('#0c1016', '#4cb8ff', 'neon'), ('#f4efe2', '#1c1a18', 'rim'), ('#e0561a', '#ffffff', ''), ('#0c1016', '#ff6ad0', 'neon'), ('#5a2a86', '#ffe9ff', 'rim')]
SEOUL = [('#ffffff', '#1a1a1a', ''), ('#e5322a', '#ffffff', ''), ('#ffd400', '#20180c', ''), ('#1f5fd0', '#ffffff', ''), ('#ffffff', '#d3202a', 'band'), ('#141518', '#ffffff', 'rim'), ('#12904e', '#ffffff', ''), ('#ffffff', '#1f5fd0', 'band'),
	('#ff7a1a', '#ffffff', ''), ('#141518', '#ffd23a', 'neon'), ('#f3e9d6', '#5a3420', ''), ('#7a2ad0', '#ffffff', ''), ('#ffffff', '#12904e', 'band'), ('#141518', '#ff5a8a', 'neon'), ('#ff4f8f', '#ffffff', '')]
SG = [('#f7f3e8', '#a3211c', 'rim'), ('#7a1512', '#f4d487', 'rim'), ('#0f5a4a', '#ffffff', ''), ('#ffffff', '#1b4c9c', 'band'), ('#f2b632', '#3a2410', ''), ('#1c2f4c', '#f3e4c0', 'rim'), ('#d8402c', '#ffffff', 'band'), ('#ffffff', '#0c7a50', 'band'), ('#20120c', '#e9c57a', 'lamp'),
	('#2a8a94', '#ffffff', ''), ('#f6d9c9', '#7a2a30', ''), ('#ffffff', '#d3202a', 'stripe'), ('#111418', '#ffd23a', 'neon')]
DUBAI = [('#ffffff', '#b8141c', 'band'), ('#0c6b46', '#ffffff', ''), ('#c4161c', '#ffffff', ''), ('#f4e8cf', '#5a3218', 'rim'), ('#133a7c', '#ffffff', 'band'), ('#ffd12a', '#1c1a18', ''), ('#1a1512', '#f0c868', 'lamp'), ('#ffffff', '#0c6b46', 'band'), ('#e3681c', '#ffffff', ''),
	('#0d1420', '#4cd8ff', 'neon'), ('#6a1a3c', '#f7dfa8', 'rim'), ('#ffffff', '#133a7c', 'stripe'), ('#0d1420', '#ff4a5c', 'neon')]

CITIES = {
	'hk': dict(looks=HK, faces=[TCH, SERIF, TC], blades='大押 茶餐廳 海鮮酒家 藥房 麻雀 桑拿 燒臘 雲吞麵 金行 眼鏡 牙醫 跌打 雀館 粥麵 火鍋 糖水 餅店 涼茶 時裝 鐘錶 髮廊 酒樓 補習社 夜總會 按摩 理髮 書局 電器 五金 地產 當舖 珠寶 影音 冰室 魚蛋 點心 診所 花店 印刷 裁縫 洗衣 旅館 賓館 遊戲機 手機 皮鞋 公仔 參茸 海味 米舖 士多 酒吧 咖啡 健身 美容 足浴 甜品 壽司 串燒 琴行 模型 中醫 車行 平'.split(),
		boards=['金龍海鮮酒家', '永發大押', '大昌藥房 PHARMACY', '好運茶餐廳', '龍鳳金行 GOLD', '新興燒臘飯店', '星光夜總會', '百樂麻雀', '明珠冰室 CAFE', '九龍電器', '福記雲吞麵', '東方桑拿 SAUNA', '時代鐘錶 WATCHES', '海天火鍋', '周記跌打', '萬利找換 EXCHANGE']),
	'seoul': dict(looks=SEOUL, faces=[HAN, KR, DO, JUA], blades='노래방 치킨 호프 삼겹살 당구장 PC방 약국 치과 내과 미용실 김밥 국밥 냉면 족발 보쌈 카페 학원 부동산 안경 찜질방 만화방 분식 떡볶이 갈비 곱창 횟집 헬스 필라테스 네일 피부과 한의원 안과 소아과 모텔 편의점 세탁 꽃집 서점 문구 수학 영어 피아노 태권도 미술 막걸리 소주방 포차 칼국수 순대국 감자탕 해장국 부대찌개 닭갈비 마라탕 초밥 돈까스 빵집 타로 사진관 노래 24시 술집 커피 바둑'.split(),
		boards=['행복 치킨 & 호프', '한마음 약국', '달빛 노래방', '24시 해장국', '우리 부동산', '별빛 PC방', '왕 족발 보쌈', '은하 안경', '푸른 내과의원', '미소 치과', '고향 칼국수', '화장품 COSMETICS', '마포 숯불갈비', '모닝 커피 COFFEE', '바른 영어학원', '떡볶이 튀김 순대']),
	'sg': dict(looks=SG, faces=[TCH, SERIF], blades='茶室 KOPI 海南雞飯 肉骨茶 LAKSA 金庄 中药行 RATTAN 香燭 BATIK 眼鏡店 餅家 SATAY 粥 裁縫 TAILOR 海鮮 BAKERY 茶庄 ANTIQUES 咖啡店 BARBER 五金 PRATA 花店 BOOKS 钟表 CAFE 素食 HOSTEL 糖水 CLINIC 豆花 ROJAK 药房 SPICES 画廊 YOGA 米粉 BISTRO 布庄 TEA 書局 SILK 炒粿条 NOODLES 鱼头炉 GOLD 冰店 DENTAL 會館 GALLERY 相館 MURTABAK 旅店 BAR 煮炒 OPTICS 理发 POPIAH 点心 SALON 酒家 DURIAN'.split(),
		boards=['Lim Bros Trading 林', 'Kopi & Toast 咖啡', 'Golden Orchid 金蘭', 'Katong Curry House', 'Hock Seng Goldsmith', 'Rasa Mama Eating House', 'Emerald Tailors', 'Tiong Medical Hall', 'Sri Lotus Textiles', 'Bamboo Tea House 竹', 'Nonya Kitchen', 'Jade Moon 玉月', 'Pasir Bicycles', 'Heng Heng Hardware', 'Spice Garden', 'The Five Foot Bar']),
	'dubai': dict(looks=DUBAI, faces=[KUFI, CAIRO, LALE], blades=[f'{a}|{e}' for a, e in (('ذهب', 'GOLD'), ('عطور', 'PERFUME'), ('شاي', 'KARAK'), ('مطعم', 'GRILL'), ('صيدلية', 'PHARMACY'), ('خياط', 'TAILOR'), ('كافيه', 'CAFE'), ('بهارات', 'SPICES'), ('مخبز', 'BAKERY'), ('حلاق', 'SALON'), ('هواتف', 'MOBILES'), ('ساعات', 'WATCHES'), ('عصير', 'JUICE'), ('شاورما', 'SHAWARMA'), ('فندق', 'HOTEL'), ('صرافة', 'EXCHANGE'),
			('سجاد', 'CARPETS'), ('نظارات', 'OPTICS'), ('تمور', 'DATES'), ('أسنان', 'DENTAL'), ('مغسلة', 'LAUNDRY'), ('عبايات', 'ABAYA'), ('سمك', 'SEAFOOD'), ('بقالة', 'GROCERY'), ('عيادة', 'CLINIC'), ('كتب', 'BOOKS'), ('أقمشة', 'TEXTILES'), ('حلويات', 'SWEETS'), ('سفر', 'TRAVEL'), ('ورود', 'FLOWERS'), ('إلكترونيات', 'DIGITAL'), ('نادي', 'GYM'))] * 2,
		boards=['Al Noor Grill|مشاوي النور', 'Pearl Perfumes|عطور اللؤلؤ', 'Creek Pharmacy|صيدلية الخور', 'Desert Rose Cafe|كافيه وردة الصحراء', 'Golden Dhow|الذهب', 'Karak Corner|ركن الكرك', 'Falcon Mobiles|هواتف الصقر', 'Silk Road Textiles|أقمشة الحرير', 'Oasis Supermarket|سوبرماركت الواحة', 'Saffron House|بيت الزعفران', 'Star Tailors|خياط النجمة', 'Marhaba Exchange|صرافة مرحبا', 'Palm Bakery|مخبز النخلة', 'Blue Wave Seafood|أسماك الموج', 'Royal Watches|ساعات', 'Sunrise Travel|سفريات الشروق']),
}
LATIN = lambda s: all(ord(c) < 0x250 for c in s)


def fit(name, text, wide, tall, most):
	size = most
	while size > 10:
		x0, y0, x1, y1 = font(name, size).getbbox(text)
		if x1 - x0 <= wide and y1 - y0 <= tall:
			break
		size -= 2
	return font(name, size)


def dress(d, w, h, ink, how, paper):
	m = 7
	if how in ('rim', 'neon'):
		d.rounded_rectangle([m, m, w - m - 1, h - m - 1], 14 if how == 'neon' else 0, outline=ink, width=4 if how == 'neon' else 3)
	elif how == 'lamp':
		for i in range(0, w, 16):
			for y in (7, h - 7):
				d.ellipse([i + 5, y - 3, i + 11, y + 3], fill='#fff2b8')
		for j in range(16, h - 8, 16):
			for x in (7, w - 7):
				d.ellipse([x - 3, j + 5, x + 3, j + 11], fill='#fff2b8')
	elif how == 'band':
		if h > w:
			d.rectangle([0, h - 34, w, h], fill=ink)
		else:
			d.rectangle([0, h - 13, w, h], fill=ink)
	elif how == 'stripe':
		for y in (0, h - 16):
			d.rectangle([0, y, w, y + 16], fill=ink)


def write(im, xy, text, face, ink, how):
	"""Its letters; as neon, a glow round them and a pale line up their middle."""
	d = ImageDraw.Draw(im)
	if how == 'neon':
		dim = tuple(int(c * 0.42) for c in bytes.fromhex(ink[1:]))
		d.text(xy, text, font=face, fill=dim, anchor='mm', stroke_width=5, stroke_fill=dim)
		d.text(xy, text, font=face, fill=ink, anchor='mm', stroke_width=1, stroke_fill=ink)
		d.text(xy, text, font=face, fill=tuple(int(c + (255 - c) * 0.6) for c in bytes.fromhex(ink[1:])), anchor='mm')
	else:
		d.text(xy, text, font=face, fill=ink, anchor='mm')


def upright(word, face, latin, look):
	paper, ink, how = look
	im = Image.new('RGB', (W, H), paper)
	dress(ImageDraw.Draw(im), W, H, ink, how, paper)
	if '|' in word:
		# (Arabic isn't stacked: its word across the top, the English up the rest of it.)
		a, e = word.split('|')
		write(im, (W / 2, 74), a, fit(face, a, 100, 70, 72), ink, how)
		ImageDraw.Draw(im).line([26, 128, 102, 128], fill=ink, width=3)
		t = Image.new('RGB', (212, 104), paper)
		write(t, (106, 50), e, fit(latin, e, 200, 78, 88), ink, how)
		im.paste(t.rotate(-90, expand=True), (12, 134))
		return im
	top, foot = 24, 46 if how == 'band' else 24
	n, name = len(word), latin if LATIN(word) else face
	size = min(100, (H - top - foot) // max(n, 2))
	f = fit(name, max(word, key=lambda c: font(name, 60).getlength(c)), 98, 200, int(size * (1.12 if name == latin else 0.94)))
	y0 = top + (H - top - foot - size * n) / 2
	for i, ch in enumerate(word):
		write(im, (W / 2, y0 + size * (i + 0.5)), ch, f, ink, how)
	return im


def across(word, face, latin, look):
	paper, ink, how = look
	im = Image.new('RGB', (BW, BH), paper)
	dress(ImageDraw.Draw(im), BW, BH, ink, how, paper)
	y = BH / 2 - (6 if how == 'band' else 0)
	if '|' in word:
		e, a = word.split('|')
		write(im, (BW / 2, y + 27), e, fit(latin, e, 440, 40, 46), ink, how)
		write(im, (BW / 2, y - 24), a, fit(face, a, 400, 50, 50), ink, how)
	else:
		name = latin if LATIN(word) else face
		write(im, (BW / 2, y), word, fit(name, word, 452, 84, 84), ink, how)
	return im


if __name__ == '__main__':
	for city in (sys.argv[2].split(',') if len(sys.argv) > 2 else CITIES):
		c = CITIES[city]
		blades, boards, looks, faces = c['blades'], c['boards'], c['looks'], c['faces']
		assert len(blades) == 64 and len(boards) == 16, (city, len(blades), len(boards))
		latin = [BEBAS, ROUND, POP] if city != 'dubai' else [BEBAS, POP]
		sheet = Image.new('RGB', (2048, 2048), '#222222')
		for i, b in enumerate(blades):
			# (The seventh is white: every sign's box takes its colour from its corner, tokyo-signs.js.)
			look = ('#ffffff', '#c4161c', 'band') if i == 6 else looks[(i * 7 + i // 11) % len(looks)]
			sheet.paste(upright(b, faces[(i * 5 + i // 7) % len(faces)], latin[i % len(latin)], look), (i % 16 * W, i // 16 * H))
		for i, b in enumerate(boards):
			sheet.paste(across(b, faces[i % len(faces)], ([POP, HAND, BEBAS, ROUND] if city == 'sg' else [POP, BEBAS])[i % (4 if city == 'sg' else 2)], looks[(i * 4 + 1) % len(looks)]), (i % 4 * BW, 1536 + i // 4 * BH))
		sheet.save(os.path.join(OUT, f'{city}-signs.webp'), quality=80, method=6)
		sheet.resize((1024, 1024), Image.LANCZOS).save(os.path.join(OUT, f'{city}-signs-small.webp'), quality=78, method=6)
		print(city, *[os.path.getsize(os.path.join(OUT, f'{city}-signs{s}.webp')) for s in ('', '-small')])
