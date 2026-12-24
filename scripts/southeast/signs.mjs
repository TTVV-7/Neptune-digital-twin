// The boards on Kuala Lumpur's, Jakarta's and Manila's shops (src/drive-app/city/southeast-signs.js). Kuala Lumpur's sheet is laid
// out as Tokyo's is (../tokyo/signs.py: 64 upright ones, 16 boards), because its shophouses are fronts-asia.js's; Jakarta's and Manila's as
// India's (../india/signs.mjs), for fronts-east.js. Made-up names and pictures of our own.
//
//   node scripts/southeast/signs.mjs FONTS_FOLDER [malay|jakarta|manila ...]
//
// Drawn by a browser, which joins Tamil's letters as they should be. Fonts (Open Font Licence, from npm's @expo-google-fonts
// packages, not kept here): Noto Sans SC, Noto Serif TC, Noto Sans Tamil, Baloo 2, Poppins, Bebas Neue, Anton, Righteous, Pacifico, Lobster, Oswald.
// Writes drive/public/cities/kit/<name>-signs.webp, and a small one of each for phones.
import { createRequire } from 'node:module';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';

const { chromium } = createRequire( import.meta.url )( 'playwright' );
const OUT = join( import.meta.dirname, '../../drive/public/cities/kit' );
const files = readdirSync( process.argv[ 2 ], { recursive: true } );
const face = ( [ name, file ] ) => `@font-face{font-family:${ name };src:url(data:font/ttf;base64,${ readFileSync( join( process.argv[ 2 ], files.find( f => f.endsWith( `${ file }.ttf` ) ) ) ).toString( 'base64' ) })}`;
const R = '#b8161b', G = '#ffd766', W = '#ffffff', K = '#15161a', Y = '#ffe34d', B = '#0f4fa8', N = '#0a7a3c', C = '#f4ecd8';
const LATIN = [ [ 'sans', 'Poppins_700Bold' ], [ 'round', 'Baloo2_800ExtraBold' ], [ 'tall', 'BebasNeue_400Regular' ], [ 'fat', 'Anton_400Regular' ], [ 'deco', 'Righteous_400Regular' ], [ 'hand', 'Pacifico_400Regular' ], [ 'script', 'Lobster_400Regular' ], [ 'poster', 'Oswald_700Bold' ], [ 'small', 'Poppins_600SemiBold' ], [ 'han', 'NotoSansSC_900Black' ] ];

// boards: [ big line, small line, ground, ink, second ink, font, style ]; blades: [ word, ground, ink ].
const SHEETS = {
	malay: {
		tokyo: true, fonts: [ ...LATIN, [ 'song', 'NotoSerifTC_900Black' ], [ 'tamil', 'NotoSansTamil_900Black' ] ], size: 62,
		boards: [
			[ '福来茶餐室', 'KEDAI KOPI FOOK LOI', C, R, '#1c3f94', 'song', 'frame' ], [ 'KEDAI EMAS MELUR', '金铺 · GOLDSMITH', '#8a0f16', G, W, 'sans', 'gold' ], [ 'NASI KANDAR BAYU', 'BUKA 24 JAM · ROTI CANAI', N, Y, W, 'round', 'stripe' ], [ 'ஸ்ரீ மலர் புடவை', 'SRI MALAR TEXTILES · SAREES', '#8a1f6a', W, G, 'tamil', 'frame' ],
			[ '永兴五金', 'KEDAI PERKAKASAN ENG HIN', '#1c4fa0', W, Y, 'han', 'plain' ], [ 'FARMASI SERI PAGI', 'UBAT · 药房 · மருந்து', W, N, R, 'sans', 'cross' ], [ 'RESTORAN DAUN HIJAU', 'BANANA LEAF RICE · KARI', '#f4c20d', '#0b5a2a', '#8a1210', 'round', 'split' ], [ 'KEDAI KAIN KENANGA', 'BATIK · SONGKET · TUDUNG', '#0b6a7a', W, G, 'script', 'frame' ],
			[ '东方酒家', 'EAST MOON RESTAURANT', R, G, W, 'song', 'gold' ], [ 'KLINIK KELUARGA', 'BUKA SETIAP HARI · 诊所', W, B, R, 'sans', 'stripe' ], [ 'TELEFON BIMBIT CITA', 'REPAIR · PREPAID · TOP UP', '#e4202c', W, Y, 'sans', 'split' ], [ 'மலர் மாலை', 'FLOWER GARLANDS · BUNGA', '#e07a12', W, '#fff3b0', 'tamil', 'plain' ],
			[ 'CENDOL PAK LANG', 'AIS KACANG · ROJAK', '#d9f0d2', '#0b6a3a', R, 'script', 'plain' ], [ 'MAKMUR TAILORS', '洋服 · TUKANG JAHIT', K, '#e7c66a', W, 'deco', 'frame' ], [ '老街海南鸡饭', 'CHICKEN RICE · SINCE 1958', '#f7f3e8', '#a3211c', '#a3211c', 'han', 'stripe' ], [ 'PASAR MINI SENTOSA', 'RUNCIT · GROCERY · 杂货', '#0f7a46', W, Y, 'sans', 'stripe' ],
		],
		words: 'KOPI 金行 HOTEL 中药 BATIK 酒家 KLINIK 茶室 SATAY 海鲜 EMAS 当铺 FARMASI 粥 ROTI 眼镜 GIGI 五金 KAIN 饼家 BUNGA 肉骨茶 MAKAN 旅店 BUKU 理发 CENDOL 茶庄 JAHIT 布庄 LAKSA 影印 GUNTING 烧腊 SALUN 云吞面 KASUT 煲仔饭 DURIAN 凉茶 URUT 香烛 TEH 钟表 NASI 书局 HOSTEL 点心 OPTIK 药行 MAMAK 花店 PAJAK 豆花 BAR 鱼头米粉 CAFE 素食 RUNCIT 海南鸡饭 KUIH 甜品 ROJAK 相馆'.split( ' ' ),
		looks: [ [ '#f7f3e8', '#a3211c' ], [ R, G ], [ '#0f5a4a', W ], [ W, '#1b4c9c' ], [ '#f2b632', '#3a2410' ], [ '#1c2f4c', '#f3e4c0' ], [ W, '#c4161c' ], [ W, '#0c7a50' ], [ '#20120c', '#e9c57a' ], [ '#2a8a94', W ], [ '#d8402c', W ], [ Y, R ], [ '#7a2a6a', '#ffe0f4' ] ],
	},
	jakarta: {
		fonts: LATIN, size: 60,
		boards: [
			[ 'WARUNG MAKAN BU SARI', 'NASI RAMES · SOTO · PECEL', '#0f8a4a', W, Y, 'round', 'stripe' ], [ 'TOKO EMAS CEMPAKA', '金行 · JUAL BELI', '#9a0f16', G, W, 'sans', 'gold' ], [ 'APOTEK SEHATI', '24 JAM · RESEP DOKTER', W, N, R, 'sans', 'cross' ], [ 'BAKSO MAS JOKO', 'MIE AYAM · ES TEH', Y, R, N, 'fat', 'plain' ],
			[ 'SATE MADURA CAK ALI', 'AYAM · KAMBING · LONTONG', '#d42a1c', Y, W, 'poster', 'burst' ], [ 'BENGKEL MOTOR JAYA', 'SERVIS · OLI · TAMBAL BAN', '#1b1f2a', '#ff8a1f', W, 'fat', 'split' ], [ 'PULSA & AKSESORIS', 'KUOTA · SERVIS HP', '#1f6fe0', W, Y, 'sans', 'split' ], [ 'KOPI TUA', 'KOPI TUBRUK · ROTI BAKAR', '#3a2218', '#ffcf8a', W, 'script', 'frame' ],
			[ 'RUMAH MAKAN MINANG', 'RENDANG · GULAI · SAMBAL', '#e8a313', '#7a0f12', '#0b5a2a', 'poster', 'burst' ], [ 'TOKO BATIK KENCANA', 'KAIN · KEMEJA · KEBAYA', '#4a1a12', G, W, 'script', 'frame' ], [ 'MARTABAK BULAN', 'MANIS · TELOR · SPESIAL', '#f7c21a', '#a3161c', '#a3161c', 'round', 'split' ], [ 'LAUNDRY KILAT', 'CUCI SETRIKA · 5 KG', '#2a9fd8', W, Y, 'round', 'plain' ],
			[ '老街茶庄', 'TOKO TEH LAUTAN', '#173a2a', G, W, 'han', 'gold' ], [ 'PECEL LELE LESTARI', 'AYAM GORENG · BEBEK', '#0c6ad0', Y, W, 'fat', 'burst' ], [ 'TOKO BANGUNAN MAJU', 'SEMEN · CAT · PIPA', '#d9480f', W, Y, 'sans', 'plain' ], [ 'SALON MELATI', 'POTONG · CREAMBATH', '#f6c1d6', '#8a1f5a', '#5a1a4a', 'hand', 'plain' ],
			[ 'FOTOKOPI PRINT', 'JILID · LAMINATING · ATK', W, '#e4202c', B, 'sans', 'split' ], [ 'TOKO OBAT 仁和', 'SINSE · JAMU · HERBAL', '#7a0f12', G, W, 'han', 'frame' ], [ 'ES CENDOL SEGAR', 'DAWET · ES CAMPUR', '#d9f0d2', '#0b6a3a', '#a3401c', 'hand', 'plain' ], [ 'GRIYA PIJAT', 'REFLEKSI · LULUR', '#5a2a6a', '#ffe0a0', W, 'script', 'frame' ],
			[ 'OPTIK CERAH', 'KACAMATA · LENSA', W, K, B, 'sans', 'frame' ], [ 'TOKO ELEKTRONIK SINAR', 'TV · AC · KULKAS', '#e4202c', W, Y, 'poster', 'stripe' ], [ 'NASI GORENG GILA', 'BUKA MALAM · PEDAS', '#12061e', '#ff7a3a', Y, 'fat', 'burst' ], [ 'BUAH SEGAR BERKAH', 'MANGGA · SALAK · JERUK', '#2f8a3a', Y, W, 'round', 'split' ],
			[ 'KLINIK PRATAMA ASRI', 'UMUM · GIGI', W, '#0b6fb0', '#0b9a8a', 'sans', 'stripe' ], [ 'SEPATU MURAH', 'SANDAL · TAS · KOPER', '#ffe34d', '#c01818', B, 'fat', 'plain' ], [ 'PERCETAKAN MITRA', 'SPANDUK · UNDANGAN', '#1c3f94', W, Y, 'poster', 'split' ], [ 'KUE BASAH NYONYA', 'ONDE-ONDE · LUMPIA · LAPIS', '#fbe9ef', '#a3265a', '#0b6a3a', 'hand', 'stripe' ],
			[ 'HOTEL MERANTI', 'KAMAR AC · WIFI', '#101a4a', G, W, 'deco', 'gold' ], [ 'TOKO KAIN PASAR BARU', 'TEKSTIL · GORDEN', '#0b6a7a', W, Y, 'poster', 'plain' ], [ 'KARAOKE BINTANG TIMUR', 'KELUARGA · ROOM', '#1a0626', '#ff5fd0', '#6ff0ff', 'deco', 'burst' ], [ 'MINIMARKET RUKUN', 'BUKA 24 JAM', '#1f5fd0', W, '#ff8a1f', 'sans', 'stripe' ],
		],
		blades: [ [ 'APOTEK', W, N ], [ 'HOTEL', '#101a4a', Y ], [ 'EMAS', '#9a0f16', G ], [ 'KOPI', '#3a2218', '#ffcf8a' ], [ 'SATE', '#d42a1c', Y ], [ '茶莊', '#173a2a', G ], [ 'SALON', '#f6c1d6', '#8a1f5a' ], [ 'DOKTER GIGI', W, '#0b6fb0' ], [ 'BATIK', '#4a1a12', G ], [ 'OPTIK', '#e8f4fb', B ], [ 'KARAOKE', '#1a0626', '#ff5fd0' ], [ 'PIJAT', '#5a2a6a', '#ffe0a0' ], [ 'SERVIS HP', '#1f6fe0', W ], [ 'NOTARIS', '#e9e0cc', K ], [ 'KOST', Y, R ] ],
		cloths: [ '#1f6fc0', '#f0ebe0', '#d9341c', '#2f8a4a', '#f0b323', '#5a5f66', '#8a4a24', '#e07a1a' ],
		hoardings: [
			[ 'linear-gradient(#ffb35a,#ffe3a8 55%,#2f8a6a 55%)', [ [ 70, 180, 370, 110, '0', 'conic-gradient(from 122deg at 50% 0,#4a5a7a 0 58deg,#33405a 58deg 116deg,#0000 116deg)' ], [ 340, 60, 90, 90, '50%', '#fff3b0' ] ], [ 'Pesona Pulau', 100, 392, W, 'script' ], [ 'TERBANG MULAI 499RB', 42, 470, Y, 'small' ] ],
			[ 'radial-gradient(circle at 50% 38%,#fff3b0,#f29a1f 55%,#b3401c)', [ [ 146, 70, 220, 220, '50%', 'radial-gradient(circle,#ffe9c0 26%,#c8451e 28% 56%,#fff 58%)' ] ], [ 'PEDASNYA NENDANG', 74, 384, '#7a0f12', 'fat' ], [ 'Sambal Nona Rawit', 46, 462, W, 'small' ] ],
			[ 'linear-gradient(#cfe8f6 60%,#2f8a4a 60%)', [ [ 70, 70, 90, 250, '6px', 'repeating-linear-gradient(#fff 0 12px,#7aa6bd 12px 24px)' ], [ 190, 30, 100, 290, '6px', 'repeating-linear-gradient(#fff 0 12px,#7aa6bd 12px 24px)' ], [ 320, 100, 120, 220, '6px', 'repeating-linear-gradient(#fff 0 12px,#7aa6bd 12px 24px)' ] ], [ 'GRIYA CENDANA', 82, 388, W, 'poster' ], [ 'DP RINGAN · DEKAT MRT', 42, 466, Y, 'small' ] ],
			[ 'linear-gradient(130deg,#6a1fc0 52%,#ff9a1f 52%)', [ [ 306, 60, 130, 250, '24px', 'linear-gradient(#16181c 0 6%,#9fe8ff 6% 92%,#16181c 92%)' ] ], [ 'KUOTA 50 GB', 92, 388, W, 'fat' ], [ 'internet tanpa putus', 44, 466, W, 'small' ] ],
		],
	},
	manila: {
		fonts: LATIN, size: 60,
		boards: [
			[ "ALING NENA'S", 'SARI-SARI STORE', '#e4202c', W, Y, 'round', 'stripe' ], [ 'KARINDERYA NI KA BERT', 'LUTONG BAHAY · SILOG', Y, R, N, 'fat', 'plain' ], [ 'BOTIKA MABUHAY', 'PHARMACY · GENERICS', W, N, R, 'sans', 'cross' ], [ 'PANADERIA DE LUNA', 'HOT PANDESAL · ENSAYMADA', '#f7e6cc', '#8a4a1c', R, 'script', 'plain' ],
			[ 'GOLDEN CARABAO PAWNSHOP', 'JEWELRY · REMITTANCE', '#0b3a8a', G, W, 'sans', 'gold' ], [ 'LECHON NI TATANG', 'CEBU STYLE · BELLY', '#8a1a12', Y, W, 'poster', 'burst' ], [ 'VULCANIZING SHOP', 'TIRES · 24 HRS', K, Y, W, 'fat', 'split' ], [ 'LOAD & E-WALLET HERE', 'PRINT · XEROX · LAMINATE', '#1f6fe0', W, Y, 'sans', 'split' ],
			[ '金龍大酒樓', 'GOLDEN DRAGON SEAFOOD', R, G, W, 'han', 'gold' ], [ 'ILOCOS EMPANADAHAN', 'MAINIT · MALUTONG', '#e07a12', W, Y, 'round', 'burst' ], [ 'BARBERO SA KANTO', 'BARBER SHOP · ₱80', W, B, R, 'deco', 'stripe' ], [ 'HALO-HALO CORNER', 'ICE CREAM · LECHE FLAN', '#7a2ab0', W, Y, 'hand', 'plain' ],
			[ 'UKAY-UKAY', '₱35 UP · NEW ARRIVALS', '#ff5f9a', W, Y, 'fat', 'burst' ], [ 'TAPSIHAN 24/7', 'TAPSILOG · LONGSILOG', '#f29a1f', '#5a1410', '#5a1410', 'round', 'split' ], [ 'SAN ROQUE DENTAL', 'BRACES · CLEANING', W, '#0b6fb0', '#0b9a8a', 'sans', 'stripe' ], [ 'HARDWARE NG BAYAN', 'YERO · SEMENTO · PINTURA', '#d9480f', W, Y, 'poster', 'plain' ],
			[ 'LUGAW & GOTO QUEEN', 'TOKWA · BABOY', '#0c7a5a', Y, W, 'round', 'split' ], [ '福興餅家', 'HOPIA · TIKOY', '#7a0f12', G, W, 'han', 'gold' ], [ 'BAYANI TAILORING', 'BARONG · UNIFORMS', '#22386a', '#ffe9b0', W, 'deco', 'frame' ], [ 'WATER REFILLING', 'PURIFIED · DELIVERY', '#8fd0f0', '#0b3a8a', '#0b3a8a', 'sans', 'stripe' ],
			[ 'VIDEOKE NI MARIA', 'BEER · SISIG · PULUTAN', '#12061e', '#ff5fd0', '#6ff0ff', 'hand', 'burst' ], [ 'PERLAS OPTICAL', 'FREE EYE CHECK-UP', W, K, B, 'sans', 'frame' ], [ 'KAPENG BARAKO', 'BATANGAS COFFEE', '#2f1c12', '#ffcf8a', W, 'script', 'frame' ], [ 'DALISAY FUNERAL HOMES', 'OPEN 24 HOURS', '#e9e0cc', '#3a2a22', '#3a2a22', 'deco', 'frame' ],
			[ 'MANG TINO CHICKEN', 'UNLI RICE · INASAL STYLE', '#0b7a3a', Y, W, 'fat', 'stripe' ], [ 'SUNSET TRAVEL & TOURS', 'TICKETS · VISA', '#ffb300', '#1c2f6a', R, 'sans', 'stripe' ], [ 'COMPUTER SHOP', 'GAMES · ₱20/HOUR', '#101a4a', '#7fe4ff', W, 'poster', 'split' ], [ 'FLORES DE MAYO', 'FLOWERS · SAMPAGUITA', '#fff3e0', '#b3265a', N, 'hand', 'plain' ],
			[ 'MONEY CHANGER', 'BEST RATE · USD · JPY', N, W, Y, 'sans', 'gold' ], [ 'TRANSIENT ROOMS', 'AIRCON · WIFI · DAILY', '#0b5a6a', W, Y, 'poster', 'plain' ], [ 'PUTO BUMBONG AT BIBINGKA', 'SIMBANG GABI', '#5a2a6a', '#ffe0a0', W, 'script', 'frame' ], [ 'SUPER TIPID MART', 'GROCERY · FROZEN', '#e4202c', Y, W, 'fat', 'stripe' ],
		],
		blades: [ [ 'BOTIKA', W, N ], [ 'HOTEL', '#7a0f1c', G ], [ 'PAWNSHOP', '#0b3a8a', G ], [ '酒樓', R, G ], [ 'DENTIST', W, '#0b6fb0' ], [ 'VIDEOKE', '#1a0626', '#ff5fd0' ], [ '藥房', W, R ], [ 'SPA', '#0c6a5a', '#e8ffe0' ], [ 'BAR', '#101820', '#7fe4ff' ], [ 'BANK', '#0a5a3a', W ], [ 'PANCITERIA', '#f4c20d', '#8a1210' ], [ 'NOTARY', '#e9e0cc', K ], [ 'ROOMS', '#1f6fe0', W ], [ 'BAKERY', '#f7e6cc', '#8a4a1c' ], [ 'FOR RENT', Y, R ] ],
		cloths: [ '#2f7fd0', '#f0ebe0', '#d9341c', '#f0b323', '#2f8a4a', '#7a4ab0', '#5a5f66', '#e07a1a' ],
		hoardings: [
			[ 'linear-gradient(#36b0e0,#bfeaf7 58%,#fff0c8 58%)', [ [ 60, 60, 100, 100, '50%', '#fff3b0' ], [ 290, 90, 100, 220, '50% 50% 8px 8px', 'linear-gradient(#2f8a3a 0 40%,#7a4a24 40%)' ] ], [ 'Isla Tayo!', 116, 392, '#0b4a6a', 'hand' ], [ 'SEAT SALE · ₱799', 48, 474, R, 'small' ] ],
			[ 'radial-gradient(circle at 50% 38%,#fff6d0,#ffd22a 55%,#e4202c)', [ [ 166, 60, 180, 250, '30px 30px 50px 50px', 'linear-gradient(#e4202c 0 26%,#fff8e0 26% 48%,#8a1210 48%)' ] ], [ 'SARAP TO THE BONE', 72, 390, '#7a0f12', 'fat' ], [ "Lola Ising's Gravy", 46, 466, W, 'small' ] ],
			[ 'linear-gradient(#2a3a6a,#e8806a 62%,#1b1f2a 62%)', [ [ 80, 60, 90, 260, '6px', 'repeating-linear-gradient(#ffe9a0 0 8px,#26314a 8px 18px)' ], [ 200, 20, 100, 300, '6px', 'repeating-linear-gradient(#ffe9a0 0 8px,#26314a 8px 18px)' ], [ 330, 110, 110, 210, '6px', 'repeating-linear-gradient(#ffe9a0 0 8px,#26314a 8px 18px)' ] ], [ 'THE NARRA TOWERS', 74, 390, W, 'deco' ], [ 'STUDIO & 1BR · PRE-SELLING', 38, 466, G, 'small' ] ],
			[ 'linear-gradient(130deg,#ff7a1f 50%,#1f2f8a 50%)', [ [ 300, 60, 150, 150, '50%', 'radial-gradient(circle at 35% 30%,#fff,#c9cdd2)' ] ], [ 'UNLI DATA', 112, 380, W, 'fat' ], [ '₱99 FOR 7 DAYS', 52, 466, Y, 'small' ] ],
		],
	},
};

const fit = 'white-space:nowrap;line-height:1;transform-origin:center';
const board = size => ( [ big, small, ground, ink, second, font, style ] ) => {

	const under = { gold: `linear-gradient(#0000,#0005),repeating-linear-gradient(90deg,${ ground } 0 6px,#0002 6px 7px),${ ground }`, burst: `radial-gradient(circle at 12% 50%,#ffffff55,#0000 30%),linear-gradient(100deg,${ ground },${ ground } 55%,#0006),${ ground }`, split: `linear-gradient(${ ground } 0 66%,${ ink } 66%)`, stripe: `linear-gradient(${ ground } 0 88%,${ second } 88%)` }[ style ] ?? ground;
	const mark = style === 'cross' ? `<i style="position:absolute;left:16px;top:26px;width:76px;height:76px;background:linear-gradient(90deg,#0000 32%,${ second } 32% 68%,#0000 68%),linear-gradient(#0000 32%,${ second } 32% 68%,#0000 68%)"></i>` : '';
	const rim = style === 'frame' || style === 'gold' ? `box-shadow:inset 0 0 0 5px ${ second }` : 'box-shadow:inset 0 0 0 3px #0003', x = mark ? 296 : 256, w = mark ? 380 : 470;
	return `<div class="b" style="background:${ under };${ rim }">${ mark }<span class="fit" data-w="${ w }" style="left:${ x }px;top:46px;font:${ size }px ${ font },han;color:${ ink };${ style === 'gold' ? 'text-shadow:0 3px 0 #0007' : '' };${ fit }">${ big }</span><span class="fit" data-w="${ w }" style="left:${ x }px;top:${ style === 'stripe' ? 95 : 106 }px;font:27px small,han,tamil;color:${ style === 'split' ? ground : second };${ fit }">${ small }</span></div>`;

};
// An upright sign, `high` tall: Chinese reads down it, the rest is turned on its side.
const blade = ( [ word, ground, ink ], high = 512, font = 'sans' ) => {

	const down = /^[\u4e00-\u9fff]+$/.test( word ), box = `background:linear-gradient(90deg,#0002,#0000 20% 80%,#0002),${ ground };box-shadow:inset 0 0 0 5px ${ ink };height:${ high }px`, room = high - 60;
	if ( ! down ) return `<div class="v" style="${ box }"><span class="fit" data-turn="90" data-w="${ room }" style="left:64px;top:${ high / 2 }px;font:84px ${ font },han;color:${ ink };${ fit }">${ word }</span></div>`;
	const step = room / Math.max( 2, word.length );
	return `<div class="v" style="${ box }">${ [ ...word ].map( ( c, i ) => `<span class="fit" data-w="104" style="left:64px;top:${ high / 2 + ( i - ( word.length - 1 ) / 2 ) * step }px;font:${ Math.min( 104, step * 0.92 ) }px han;color:${ ink };${ fit }">${ c }</span>` ).join( '' ) }</div>`;

};
const hoarding = ( [ ground, things, [ big, size, y, ink, font ], [ small, size2, y2, ink2, font2 ] ] ) => `<div class="h" style="background:${ ground }">${ things.map( ( [ x, top, w, h, round, fill ] ) => `<b style="left:${ x }px;top:${ top }px;width:${ w }px;height:${ h }px;border-radius:${ round };background:${ fill }"></b>` ).join( '' ) }<span class="fit" data-w="480" style="left:256px;top:${ y }px;font:${ size }px ${ font };color:${ ink };text-shadow:0 4px 0 #0003;${ fit }">${ big }</span><span class="fit" data-w="470" style="left:256px;top:${ y2 }px;font:${ size2 }px ${ font2 };color:${ ink2 };${ fit }">${ small }</span></div>`;

const wanted = process.argv.slice( 3 ), browser = await chromium.launch();
for ( const [ name, { fonts, size, boards, blades, cloths, hoardings, tokyo, words, looks } ] of Object.entries( SHEETS ) ) {

	if ( wanted.length && ! wanted.includes( name ) ) continue;
	const flat = boards.map( board( size ) ).join( '' );
	if ( tokyo && ( words.length !== 64 || boards.length !== 16 ) || ! tokyo && ( boards.length !== 32 || blades.length !== 15 || hoardings.length !== 4 ) ) throw new Error( `${ name }: ${ words?.length ?? blades.length } upright, ${ boards.length } boards` );
	// (Of Tokyo's 64 the seventh is white: every sign's box takes its colour from its corner, tokyo-signs.js.)
	const body = tokyo ? words.map( ( w, i ) => blade( [ w, ...( i === 6 ? [ W, R ] : looks[ ( i * 7 + Math.floor( i / 11 ) ) % looks.length ] ) ], 384, [ 'sans', 'tall', 'round', 'deco' ][ i % 4 ] ) ).join( '' ) + flat
		: `${ flat }${ blades.map( b => blade( b ) ).join( '' ) }<div class="v" style="height:512px;background:linear-gradient(${ cloths.map( ( c, i ) => `${ c } ${ i * 12.5 }% ${ i * 12.5 + 12.5 }%` ).join() })"></div>${ hoardings.map( hoarding ).join( '' ) }`;
	const html = `<style>${ fonts.map( face ).join( '' ) }
body{margin:0;width:2048px;height:2048px;display:flex;flex-wrap:wrap;align-content:flex-start}div{position:relative;overflow:hidden}.b{width:512px;height:128px}.v{width:128px}.h{width:512px;height:512px}b,span{position:absolute;display:block}</style>${ body }`;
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
