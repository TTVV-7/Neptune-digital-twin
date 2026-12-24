// The boards on Shanghai's and Beijing's, Bangkok's and Cairo's shops (src/drive-app/city/east-signs.js hangs them): a sheet
// each, laid out as India's is (../india/signs.mjs). Made-up names and pictures of our own.
//
//   node scripts/east/signs.mjs FONTS_FOLDER [china|thai|cairo ...]
//
// Drawn by a browser, which joins Arabic's letters and stacks Thai's marks as they should be. Fonts (Open Font Licence, from npm's
// @expo-google-fonts packages, not kept here): Noto Sans SC, ZCOOL KuaiLe, ZCOOL XiaoWei, Ma Shan Zheng, Zhi Mang Xing; Kanit,
// Mitr, Charm, Sriracha, Pridi; Cairo, Lalezar, Aref Ruqaa, Reem Kufi, Rakkas; Teko.
// Writes drive/public/cities/kit/<name>-signs.webp, and a small one of each for phones.
import { createRequire } from 'node:module';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';

const { chromium } = createRequire( import.meta.url )( 'playwright' );
const OUT = join( import.meta.dirname, '../../drive/public/cities/kit' );
const files = readdirSync( process.argv[ 2 ], { recursive: true } );
const face = ( [ name, file ] ) => `@font-face{font-family:${ name };src:url(data:font/ttf;base64,${ readFileSync( join( process.argv[ 2 ], files.find( f => f.endsWith( `${ file }.ttf` ) ) ) ).toString( 'base64' ) })}`;
const R = '#b3161b', G = '#ffd766', W = '#ffffff', K = '#15161a', Y = '#ffe34d', B = '#0f4fa8', N = '#0a7a3c';

// boards: [ big line, small line, ground, ink, second ink, font, style ]; blades: [ word, ground, ink ].
const SHEETS = {
	china: {
		fonts: [ [ 'sans', 'NotoSansSC_900Black' ], [ 'round', 'ZCOOLKuaiLe_400Regular' ], [ 'song', 'ZCOOLXiaoWei_400Regular' ], [ 'brush', 'MaShanZheng_400Regular' ], [ 'quick', 'ZhiMangXing_400Regular' ], [ 'small', 'NotoSansSC_600SemiBold' ] ],
		size: 74,
		boards: [
			[ '老弄堂面馆', '手工拉面 · 小笼 · 生煎', '#5a1410', G, '#fff1c4', 'brush', 'gold' ], [ '福满楼', 'FU MAN LOU RESTAURANT', R, G, W, 'brush', 'gold' ], [ '好邻里便利', '24 小时 · 24 HOURS', '#0f8a5a', W, Y, 'sans', 'stripe' ], [ '安康大药房', '中药 · 西药 · 参茸', W, N, R, 'sans', 'cross' ],
			[ '云上茶铺', '奶茶 · 鲜果茶 · 冰沙', '#f7c9d2', '#7a1f3d', '#b3161b', 'round', 'plain' ], [ '三味书屋', '图书 · 文具 · 咖啡', '#22382f', '#f0e6cc', '#d9b86a', 'song', 'frame' ], [ '阿婆生煎', '老味道 · 现做现卖', '#f4c20d', '#7a0f12', '#7a0f12', 'round', 'split' ], [ '鑫源五金', '水电 · 锁具 · 油漆', '#1c4fa0', W, Y, 'sans', 'plain' ],
			[ '兰州拉面', '牛肉面 · 大盘鸡 · 清真', '#0c7a6a', W, Y, 'sans', 'stripe' ], [ '小城裁缝', '旗袍 · 西服 · 改衣', '#2a1c1a', '#e6c88a', W, 'song', 'frame' ], [ '天天水果', '新鲜 · 产地直送', '#f07d1a', W, '#fff3b0', 'round', 'split' ], [ '宏达手机', '维修 · 贴膜 · 充值', '#e4202c', W, Y, 'sans', 'stripe' ],
			[ '京味烤鸭店', 'ROAST DUCK · 百年手艺', '#6a0f12', G, '#fff1c4', 'brush', 'gold' ], [ '四季火锅', '涮羊肉 · 麻辣锅底', '#c4231c', W, G, 'quick', 'burst' ], [ '丽人美发', 'HAIR SALON · 剪烫染', K, '#ff6aa8', '#9fe8ff', 'sans', 'burst' ], [ '明亮眼镜', '验光 · 配镜 · OPTICAL', W, B, R, 'sans', 'stripe' ],
			[ '东来杂货', '烟酒 · 饮料 · 零食', '#a3161c', W, Y, 'sans', 'plain' ], [ '和平照相馆', 'PHOTO STUDIO', '#e9e0cc', '#3a2a22', '#8a3a24', 'song', 'frame' ], [ '老街糕点', '绿豆糕 · 桂花糕 · 青团', '#e8f0dc', '#2f6a3a', '#a3401c', 'brush', 'plain' ], [ '旺角茶餐厅', '烧腊 · 奶茶 · 菠萝油', '#ffe08a', '#b3161b', '#1c5a34', 'round', 'split' ],
			[ '永盛茶庄', '龙井 · 普洱 · 铁观音', '#173a2a', G, '#e8f0dc', 'brush', 'gold' ], [ '快印图文', '打印 · 复印 · 名片', W, '#e4202c', B, 'sans', 'split' ], [ '花间花店', 'FLOWERS · 鲜花 · 绿植', '#f3ece4', '#8a3a5a', '#4a7a4c', 'quick', 'plain' ], [ '大众浴室', '汗蒸 · 搓澡 · 足疗', '#123a6a', '#9fe0ff', W, 'sans', 'burst' ],
			[ '川湘小厨', '家常菜 · 水煮鱼', '#d9341c', '#fff1c4', G, 'quick', 'burst' ], [ '童趣玩具', 'TOYS · 文具 · 书包', '#2aa0d8', W, Y, 'round', 'split' ], [ '江南丝绸', 'SILK · 丝巾 · 旗袍', '#4a1030', G, W, 'song', 'frame' ], [ '胡同小馆', '炸酱面 · 爆肚 · 豆汁', '#3b3f3d', '#f0e2c0', '#d98a3a', 'brush', 'frame' ],
			[ '修车打气', '自行车 · 电动车 · 配钥匙', Y, K, R, 'sans', 'plain' ], [ '晨光早点', '豆浆 · 油条 · 包子', W, '#d9480f', '#7a4a1c', 'round', 'stripe' ], [ '海鲜大排档', '小龙虾 · 烧烤 · 啤酒', '#0b2f5a', Y, '#ff7a5a', 'quick', 'burst' ], [ '房产中介', '租房 · 买房 · 二手房', N, W, Y, 'sans', 'stripe' ],
		],
		blades: [ [ '酒家', R, G ], [ '药', W, N ], [ '火锅', '#7a0f12', G ], [ '宾馆', '#10265a', Y ], [ '茶', '#173a2a', G ], [ '足浴', '#5a1a5a', '#ffb0e0' ], [ '面馆', '#e8a313', '#5a1a0c' ], [ '网吧', '#0b1f4a', '#7fe4ff' ], [ '当铺', '#1b1b1b', G ], [ '牙科', W, '#0b6fb0' ], [ '超市', '#e4202c', W ], [ '理发', '#f3ece4', R ], [ '书店', '#22382f', '#f0e6cc' ], [ '烧烤', '#d9480f', W ], [ '饺子', W, R ] ],
		cloths: [ '#b3231c', '#1f5a8a', '#d9b04a', '#f0ebe0', '#2f6a4a', '#5a5f66', '#8a2f3a', '#e57f3a' ],
		hoardings: [
			[ 'linear-gradient(160deg,#ffecd2,#f7a48a 60%,#c8453a)', [ [ 150, 150, 210, 210, '50%', '#fff8' ], [ 196, 118, 120, 250, '40px 40px 60px 60px', 'linear-gradient(#5a2a1c 0 22%,#d9965a 22% 60%,#8a4a24 60%)' ] ], [ '桂花乌龙', 118, 412, '#6a1410', 'brush' ], [ '第二杯半价', 52, 478, '#fff', 'small' ] ],
			[ 'linear-gradient(#0a1a3a,#24508a 55%,#e8a05a)', [ [ 60, 150, 90, 200, '6px', 'repeating-linear-gradient(#ffe9a0 0 8px,#16305a 8px 18px)' ], [ 180, 80, 80, 270, '6px 40px 0 0', 'repeating-linear-gradient(#ffe9a0 0 8px,#16305a 8px 18px)' ], [ 300, 180, 120, 170, '6px', 'repeating-linear-gradient(#ffe9a0 0 8px,#16305a 8px 18px)' ] ], [ '江景新居', 110, 405, '#ffffff', 'sans' ], [ '85-140 平米 · 即将开盘', 42, 476, '#ffe34d', 'small' ] ],
			[ 'radial-gradient(circle at 50% 40%,#ff5a3a,#a3101a 70%)', [ [ 166, 60, 180, 220, '50%', 'radial-gradient(circle at 40% 30%,#ffd24a,#e8501e)' ], [ 246, 280, 20, 60, '4px', '#ffd766' ] ], [ '新春大集', 120, 410, '#ffe9a0', 'brush' ], [ '年货 · 灯会 · 庙会', 46, 480, '#ffffff', 'small' ] ],
			[ 'linear-gradient(120deg,#e8f7f2 55%,#2aa88a 55%)', [ [ 300, 70, 140, 270, '26px', 'linear-gradient(#1b1f24 0 6%,#5fd0ff 6% 90%,#1b1f24 90%)' ] ], [ '智慧生活', 104, 400, '#0b3a30', 'sans' ], [ '新品上市 限时八折', 46, 474, '#ffffff', 'small' ] ],
		],
	},
	thai: {
		fonts: [ [ 'sans', 'Kanit_800ExtraBold' ], [ 'round', 'Mitr_700Bold' ], [ 'fancy', 'Charm_700Bold' ], [ 'hand', 'Sriracha_400Regular' ], [ 'serif', 'Pridi_700Bold' ], [ 'small', 'Kanit_600SemiBold' ], [ 'han', 'NotoSansSC_900Black' ] ],
		size: 66,
		boards: [
			[ 'ร้านทองฮั้วเส็ง', '金行 · GOLD SHOP', '#c4161c', G, '#fff1c4', 'serif', 'gold' ], [ 'ก๋วยเตี๋ยวเรือ', 'BOAT NOODLES · เนื้อ · หมู', '#f4c20d', '#8a1210', '#1c3f94', 'round', 'plain' ], [ 'ยาไทยโอสถ', 'ร้านขายยา · PHARMACY', W, N, R, 'sans', 'cross' ], [ 'ซักอบรีด', 'LAUNDRY · รับ-ส่งถึงบ้าน', '#2a7fd0', W, Y, 'round', 'split' ],
			[ 'นวดแผนไทย', 'THAI MASSAGE · FOOT · OIL', '#5a2a6a', '#ffe0a0', W, 'fancy', 'frame' ], [ 'ข้าวมันไก่เจ๊หมวย', 'ข้าวหมูแดง · หมูกรอบ', '#e8501e', W, Y, 'round', 'stripe' ], [ 'มือถือเซ็นเตอร์', 'MOBILE · ซ่อม · เติมเงิน', '#e4202c', W, Y, 'sans', 'split' ], [ 'ร้านเสริมสวยวันดี', 'ตัด · ดัด · ทำสี', '#f6c1d6', '#8a1f5a', '#5a1a4a', 'hand', 'plain' ],
			[ '泰興茶行', 'ไท่เฮงใบชา · TEA', '#7a0f12', G, W, 'han', 'gold' ], [ 'ผัดไทยประตูเก่า', 'PAD THAI · หอยทอด', '#0c6a4a', W, Y, 'round', 'stripe' ], [ 'การไฟฟ้าอุปกรณ์', 'สายไฟ · หลอดไฟ · ปลั๊ก', '#1c3f94', W, Y, 'sans', 'plain' ], [ 'กาแฟโบราณ', 'OLD-STYLE COFFEE · ชาเย็น', '#4a2a18', '#ffcf8a', W, 'hand', 'frame' ],
			[ 'ตลาดผลไม้', 'ทุเรียน · มะม่วง · มังคุด', '#2f8a3a', Y, W, 'round', 'split' ], [ 'SMILE DENTAL', 'คลินิกทันตกรรม', W, '#0b6fb0', '#0b9a8a', 'sans', 'stripe' ], [ 'เอเชียทราเวล', 'TOURS · VISA · TICKETS', '#ffb300', '#1c2f6a', '#a3161c', 'sans', 'stripe' ], [ 'หูฉลามเยาวราช', '海鮮 · SEAFOOD', '#a80f16', Y, W, 'serif', 'burst' ],
			[ 'ตัดสูทราชา', 'RAJA TAILORS · 24 HOURS', K, '#e7c66a', W, 'serif', 'frame' ], [ 'เซ่งฮวดฮาร์ดแวร์', 'เครื่องมือช่าง · สี · ปูน', '#d9480f', W, Y, 'sans', 'split' ], [ 'ร้านดอกไม้มาลี', 'FLOWERS · พวงมาลัย', '#fff3e0', '#b3265a', '#2f7a3a', 'fancy', 'plain' ], [ 'ส้มตำแซ่บนัว', 'ไก่ย่าง · ลาบ · น้ำตก', '#d42a1c', Y, W, 'hand', 'burst' ],
			[ 'รองเท้าโชคดี', 'SHOES · กระเป๋า', '#ffe34d', '#c01818', B, 'round', 'plain' ], [ 'แว่นตาชัดใส', 'OPTICAL · ตรวจตาฟรี', W, K, B, 'sans', 'frame' ], [ 'เบเกอรี่คุณย่า', 'CAKES · ขนมปัง · คุกกี้', '#f7e6cc', '#8a4a1c', '#b3265a', 'hand', 'stripe' ], [ 'GUEST HOUSE', 'ห้องพักรายวัน · A/C · WIFI', '#0b5a6a', W, Y, 'sans', 'plain' ],
			[ '永發參茸', 'ยาจีน · 藥行', '#173a2a', G, W, 'han', 'gold' ], [ 'มอเตอร์ไซค์สมชาย', 'ปะยาง · น้ำมันเครื่อง', '#1b1f2a', '#ff8a1f', W, 'sans', 'split' ], [ 'น้ำผลไม้ปั่น', 'FRUIT SHAKE · ฿40', '#ff9a1f', W, '#0b5a2a', 'round', 'burst' ], [ 'ร้านหนังสือดวงดาว', 'BOOKS · เครื่องเขียน', '#22386a', '#ffe9b0', W, 'serif', 'stripe' ],
			[ 'ผ้าไหมสยามศิลป์', 'THAI SILK · ผ้าฝ้าย', '#6a0f3a', G, W, 'fancy', 'frame' ], [ 'บ้านพระเครื่อง', 'AMULETS · ของเก่า', '#7a4a12', Y, W, 'serif', 'gold' ], [ 'คาราโอเกะ', 'BAR · LIVE MUSIC', '#12061e', '#ff5fd0', '#6ff0ff', 'hand', 'burst' ], [ 'ซุปเปอร์ดีพลัส', 'มินิมาร์ท · 24 ชม.', '#128a4a', W, '#ff8a1f', 'sans', 'stripe' ],
		],
		blades: [ [ '金行', '#c4161c', G ], [ 'ยา', W, N ], [ 'โรงแรม', '#101a4a', Y ], [ '大酒樓', '#8a0f12', G ], [ 'นวด', '#5a2a6a', '#ffe0a0' ], [ '魚翅', '#a80f16', Y ], [ 'HOTEL', '#0b3a5a', W ], [ 'คลินิก', W, '#0b6fb0' ], [ '茶莊', '#173a2a', G ], [ 'BAR', '#1a0626', '#ff5fd0' ], [ 'ทองคำ', '#d9a01a', '#8a0f12' ], [ 'จำนำ', '#1b1b1b', Y ], [ '海鮮', '#0b4a8a', W ], [ 'สปา', '#0c6a5a', '#e8ffe0' ], [ 'เช่า', Y, R ] ],
		cloths: [ '#d9341c', '#f0ebe0', '#2f7fd0', '#f0b323', '#2f8a4a', '#e0609a', '#5a5f66', '#f07d1a' ],
		hoardings: [
			[ 'linear-gradient(#36b0e0,#bfeaf7 60%,#f2dca0 60%)', [ [ 60, 60, 110, 110, '50%', '#fff3b0' ], [ 300, 110, 90, 200, '50% 50% 8px 8px', 'linear-gradient(#2f8a3a 0 40%,#7a4a24 40%)' ] ], [ 'ทะเลใต้', 128, 402, '#0b4a6a', 'round' ], [ 'เริ่มต้น ฿990 · บินทุกวัน', 42, 478, '#a3401c', 'small' ] ],
			[ 'radial-gradient(circle at 50% 40%,#fff3b0,#f29a1f 55%,#b3401c)', [ [ 150, 90, 212, 212, '50%', 'radial-gradient(circle,#ffe9c0 30%,#c8451e 32% 58%,#fff 60%)' ] ], [ 'อร่อยทุกคำ', 104, 392, '#7a0f12', 'hand' ], [ 'ซอสพริกตราช้างน้อย', 44, 470, '#ffffff', 'small' ] ],
			[ 'linear-gradient(150deg,#1a0a3a,#6a1f8a 60%,#ff5f9a)', [ [ 190, 60, 130, 250, '60px', 'linear-gradient(#ffcf8a 0 34%,#14102a 34%)' ] ], [ 'คืนพระจันทร์สีชมพู', 78, 398, '#fff', 'fancy' ], [ 'ทุกโรงภาพยนตร์', 46, 474, '#ffe34d', 'small' ] ],
			[ 'linear-gradient(#dff3e4 62%,#2f8a4a 62%)', [ [ 70, 80, 90, 240, '6px', 'repeating-linear-gradient(#fff 0 12px,#7aa6bd 12px 24px)' ], [ 190, 40, 90, 280, '6px', 'repeating-linear-gradient(#fff 0 12px,#7aa6bd 12px 24px)' ], [ 310, 110, 120, 210, '6px', 'repeating-linear-gradient(#fff 0 12px,#7aa6bd 12px 24px)' ] ], [ 'คอนโดติดรถไฟฟ้า', 74, 392, '#ffffff', 'sans' ], [ 'เริ่ม 2.9 ล้าน', 56, 468, '#ffe34d', 'small' ] ],
		],
	},
	cairo: {
		fonts: [ [ 'sans', 'Cairo_900Black' ], [ 'poster', 'Lalezar_400Regular' ], [ 'ruqaa', 'ArefRuqaa_700Bold' ], [ 'kufi', 'ReemKufi_700Bold' ], [ 'thick', 'Rakkas_400Regular' ], [ 'small', 'Cairo_700Bold' ] ],
		size: 66,
		boards: [
			[ 'كشري السلطان', 'KOSHARY · طبق كبير', '#c4231c', W, Y, 'poster', 'burst' ], [ 'صيدلية النور', 'PHARMACY · ٢٤ ساعة', W, N, R, 'sans', 'cross' ], [ 'قهوة الفيشار', 'شاي · قهوة · شيشة', '#4a2a18', '#ffcf8a', W, 'ruqaa', 'frame' ], [ 'مكتبة الأمل', 'كتب · أدوات مدرسية', '#1c3f94', W, Y, 'sans', 'stripe' ],
			[ 'عصير القصب', 'FRESH JUICE · مانجو · جوافة', '#2f8a3a', W, Y, 'poster', 'split' ], [ 'ذهب المعز', 'GOLD & SILVER', '#6a0f1c', G, W, 'thick', 'gold' ], [ 'مخبز البركة', 'عيش بلدي · فينو', '#f3dfb0', '#7a3a12', '#a3161c', 'poster', 'plain' ], [ 'موبايل سنتر', 'صيانة · شحن · إكسسوار', '#e4202c', W, Y, 'sans', 'split' ],
			[ 'فول وطعمية', 'أبو سمرة · FALAFEL', '#0c7a5a', Y, W, 'poster', 'stripe' ], [ 'عطور الشرق', 'PERFUMES · ESSENCE', '#1b1530', G, '#d9b0ff', 'ruqaa', 'frame' ], [ 'ملابس الأناقة', 'أزياء · رجالي · حريمي', '#8a1f5a', W, '#ffe0a0', 'kufi', 'burst' ], [ 'الأمانة للأدوات', 'كهرباء · سباكة · دهانات', '#d9480f', W, Y, 'sans', 'plain' ],
			[ 'بازار خان الجمال', 'BAZAAR · PAPYRUS · LAMPS', '#7a4a12', Y, W, 'thick', 'gold' ], [ 'حلواني القاهرة', 'كنافة · بسبوسة · قطايف', '#fbe9ef', '#a3265a', '#7a3a12', 'ruqaa', 'plain' ], [ 'أحذية النيل', 'SHOES · شنط', '#ffe34d', '#c01818', B, 'poster', 'plain' ], [ 'بصريات الهرم', 'OPTICS · نظارات', W, K, B, 'sans', 'frame' ],
			[ 'مشويات الحاتي', 'كباب · كفتة · ريش', '#5a0f12', '#ffcf5a', W, 'thick', 'burst' ], [ 'أسماك إسكندرية', 'FISH · جمبري · سبيط', '#0b5fa5', W, '#9fe8ff', 'poster', 'split' ], [ 'سوبر ماركت المدينة', 'بقالة · ألبان · منظفات', '#0f8a4a', W, Y, 'sans', 'stripe' ], [ 'نحاس الجمالية', 'COPPER · صواني · فوانيس', '#2a1c14', '#e8944a', W, 'ruqaa', 'frame' ],
			[ 'استوديو الأهرام', 'PHOTO · صور فورية', '#2a2f7a', W, '#ffb300', 'kufi', 'stripe' ], [ 'حلاق الشباب', 'BARBER · قص · ذقن', '#101820', '#7fe4ff', '#ff5f6a', 'poster', 'burst' ], [ 'عطارة الحسين', 'SPICES · أعشاب · بهارات', '#8a2f12', '#ffe0a0', W, 'thick', 'frame' ], [ 'أقمشة الموسكي', 'TEXTILES · قطن مصري', '#0b6a7a', W, Y, 'kufi', 'plain' ],
			[ 'فندق النيل الصغير', 'HOTEL · ROOMS', '#101a4a', G, W, 'sans', 'gold' ], [ 'بنك الادخار', 'SAVINGS BANK', W, '#0d3f8a', '#c79a3e', 'kufi', 'stripe' ], [ 'سفريات الواحة', 'TRAVEL · عمرة · سياحة', '#1c7fd6', W, Y, 'sans', 'split' ], [ 'كبدة إسكندراني', 'سجق · حواوشي', '#e8a313', '#7a0f12', '#7a0f12', 'poster', 'plain' ],
			[ 'فرارجي المدينة', 'دواجن طازجة', W, R, N, 'poster', 'stripe' ], [ 'مفروشات الريم', 'سجاد · ستائر', '#4a1a5a', '#ffd766', W, 'ruqaa', 'frame' ], [ 'كافيه الزمالك', 'CAFE · COFFEE · CAKE', '#22382f', '#f0e6cc', '#d9b86a', 'kufi', 'frame' ], [ 'قطع غيار سيارات', 'AUTO PARTS · زيوت', K, '#ffb300', W, 'sans', 'split' ],
		],
		blades: [ [ 'فندق', '#101a4a', Y ], [ 'صيدلية', W, N ], [ 'HOTEL', '#7a0f1c', G ], [ 'مطعم', '#c4231c', W ], [ 'طبيب', W, B ], [ 'ذهب', '#6a0f1c', G ], [ 'سينما', '#1b1b1b', '#ff5f6a' ], [ 'بنك', '#0d3f8a', W ], [ 'محاسب', '#e9e0cc', K ], [ 'ملابس', '#8a1f5a', W ], [ 'محامي', '#e9e0cc', '#7a0f12' ], [ 'قهوة', '#4a2a18', '#ffcf8a' ], [ 'BANK', '#0a5a3a', W ], [ 'معمل', W, '#0b8a9a' ], [ 'عيادة', '#e8f4fb', '#0b6fb0' ] ],
		cloths: [ '#b3401c', '#e9dcc0', '#2f6a4a', '#d9b04a', '#2f5f8a', '#7a2f3a', '#8a8576', '#f0ebe0' ],
		hoardings: [
			[ 'linear-gradient(#ff9a4a,#ffd98a 60%,#c98a4a 60%)', [ [ 60, 170, 190, 140, '0', 'conic-gradient(from 146deg at 50% 0,#a8713c 0 34deg,#8a5a2c 34deg 68deg,#0000 68deg)' ], [ 220, 110, 270, 200, '0', 'conic-gradient(from 146deg at 50% 0,#c98f52 0 34deg,#9a6432 34deg 68deg,#0000 68deg)' ] ], [ 'ليالي الجيزة', 104, 400, '#5a1410', 'ruqaa' ], [ 'مسلسل رمضان', 50, 478, '#ffffff', 'small' ] ],
			[ 'radial-gradient(circle at 60% 40%,#fff6d0,#e8a313 60%,#8a3a12)', [ [ 190, 80, 130, 230, '20px 20px 50px 50px', 'linear-gradient(#c4231c 0 18%,#fff8e0 18% 34%,#c4231c 34%)' ] ], [ 'شاي الصباح', 110, 400, '#7a0f12', 'poster' ], [ 'طعم زمان', 56, 476, '#ffffff', 'small' ] ],
			[ 'linear-gradient(#8fd0f0,#e6f6fb 62%,#d9c08a 62%)', [ [ 70, 110, 100, 210, '6px', 'repeating-linear-gradient(#fff6e6 0 12px,#8a9aa6 12px 24px)' ], [ 200, 70, 100, 250, '6px', 'repeating-linear-gradient(#fff6e6 0 12px,#8a9aa6 12px 24px)' ], [ 330, 140, 100, 180, '6px', 'repeating-linear-gradient(#fff6e6 0 12px,#8a9aa6 12px 24px)' ] ], [ 'شقق للبيع', 110, 396, '#7a3a12', 'sans' ], [ 'القاهرة الجديدة · تقسيط', 44, 474, '#1c3f94', 'small' ] ],
			[ 'linear-gradient(135deg,#0b3a6a 50%,#e4202c 50%)', [ [ 300, 60, 150, 150, '50%', 'radial-gradient(circle at 35% 30%,#fff,#c9cdd2)' ] ], [ 'خصم ٥٠٪', 130, 380, '#ffffff', 'poster' ], [ 'أجهزة منزلية', 56, 470, '#ffe34d', 'small' ] ],
		],
	},
};

const fit = 'white-space:nowrap;line-height:1;transform-origin:center';
const board = size => ( [ big, small, ground, ink, second, font, style ] ) => {

	const under = { gold: `linear-gradient(#0000,#0005),repeating-linear-gradient(90deg,${ ground } 0 6px,#0002 6px 7px),${ ground }`, burst: `radial-gradient(circle at 12% 50%,#ffffff55,#0000 30%),linear-gradient(100deg,${ ground },${ ground } 55%,#0006),${ ground }`, split: `linear-gradient(${ ground } 0 66%,${ ink } 66%)`, stripe: `linear-gradient(${ ground } 0 88%,${ second } 88%)` }[ style ] ?? ground;
	const mark = style === 'cross' ? `<i style="position:absolute;left:16px;top:26px;width:76px;height:76px;background:linear-gradient(90deg,#0000 32%,${ second } 32% 68%,#0000 68%),linear-gradient(#0000 32%,${ second } 32% 68%,#0000 68%)"></i>` : '';
	const rim = style === 'frame' || style === 'gold' ? `box-shadow:inset 0 0 0 5px ${ second }` : 'box-shadow:inset 0 0 0 3px #0003', x = mark ? 296 : 256, w = mark ? 380 : 470;
	return `<div class="b" style="background:${ under };${ rim }">${ mark }<span class="fit" data-w="${ w }" style="left:${ x }px;top:46px;font:${ size }px ${ font };color:${ ink };${ style === 'gold' ? 'text-shadow:0 3px 0 #0007' : '' };${ fit }">${ big }</span><span class="fit" data-w="${ w }" style="left:${ x }px;top:${ style === 'stripe' ? 95 : 106 }px;font:27px small;color:${ style === 'split' ? ground : second };${ fit }">${ small }</span></div>`;

};
// (Chinese reads down an upright sign, a letter under the last; the rest are turned on their side.)
const blade = ( [ word, ground, ink ] ) => {

	const down = /^[\u4e00-\u9fff]+$/.test( word ), box = `background:linear-gradient(90deg,#0002,#0000 20% 80%,#0002),${ ground };box-shadow:inset 0 0 0 5px ${ ink }`;
	if ( ! down ) return `<div class="v" style="${ box }"><span class="fit" data-turn="90" data-w="440" style="left:64px;top:256px;font:84px sans,han;color:${ ink };${ fit }">${ word }</span></div>`;
	const step = 460 / Math.max( 2, word.length );
	return `<div class="v" style="${ box }">${ [ ...word ].map( ( c, i ) => `<span class="fit" data-w="112" style="left:64px;top:${ 256 + ( i - ( word.length - 1 ) / 2 ) * step }px;font:${ Math.min( 108, step * 0.92 ) }px sans,han;color:${ ink };${ fit }">${ c }</span>` ).join( '' ) }</div>`;

};
const hoarding = ( [ ground, things, [ big, size, y, ink, font ], [ small, size2, y2, ink2, font2 ] ] ) => `<div class="h" style="background:${ ground }">${ things.map( ( [ x, top, w, h, round, fill ] ) => `<b style="left:${ x }px;top:${ top }px;width:${ w }px;height:${ h }px;border-radius:${ round };background:${ fill }"></b>` ).join( '' ) }<span class="fit" data-w="480" style="left:256px;top:${ y }px;font:${ size }px ${ font };color:${ ink };text-shadow:0 4px 0 #0003;${ fit }">${ big }</span><span class="fit" data-w="470" style="left:256px;top:${ y2 }px;font:${ size2 }px ${ font2 };color:${ ink2 };${ fit }">${ small }</span></div>`;

const wanted = process.argv.slice( 3 ), browser = await chromium.launch();
for ( const [ name, { fonts, size, boards, blades, cloths, hoardings } ] of Object.entries( SHEETS ) ) {

	if ( wanted.length && ! wanted.includes( name ) ) continue;
	if ( boards.length !== 32 || blades.length !== 15 || hoardings.length !== 4 ) throw new Error( `${ name }: ${ boards.length } boards, ${ blades.length } blades, ${ hoardings.length } hoardings` );
	const html = `<style>${ fonts.map( face ).join( '' ) }
body{margin:0;width:2048px;height:2048px;display:flex;flex-wrap:wrap;align-content:flex-start}div{position:relative;overflow:hidden}.b{width:512px;height:128px}.v{width:128px;height:512px}.h{width:512px;height:512px}b,span{position:absolute;display:block}</style>
${ boards.map( board( size ) ).join( '' ) }${ blades.map( blade ).join( '' ) }<div class="v" style="background:linear-gradient(${ cloths.map( ( c, i ) => `${ c } ${ i * 12.5 }% ${ i * 12.5 + 12.5 }%` ).join() })"></div>${ hoardings.map( hoarding ).join( '' ) }`;
	const page = await browser.newPage( { viewport: { width: 2048, height: 2048 } } );
	await page.setContent( html );
	await page.evaluate( async () => {

		await document.fonts.ready;
		for ( const s of document.querySelectorAll( '.fit' ) ) s.style.transform = `translate(-50%,-50%) rotate(${ s.dataset.turn ?? 0 }deg) scale(${ Math.min( 1, s.dataset.w / s.offsetWidth ) })`;

	} );
	const shot = await page.screenshot();
	await page.close();
	for ( const [ file, wide, quality ] of [ [ `${ name }-signs`, 2048, 74 ], [ `${ name }-signs-small`, 1024, 70 ] ] ) {

		const path = join( OUT, `${ file }.webp` );
		await sharp( shot ).resize( wide, wide ).webp( { quality, effort: 6 } ).toFile( path );
		console.log( path, statSync( path ).size );

	}

}
await browser.close();
