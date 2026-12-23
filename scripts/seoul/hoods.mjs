// What each part of Seoul is built of, for all the buildings nothing else is known of (scripts/tokyo/hoods.mjs says how
// these are read). CITY_LOOKS=seoul node scripts/make-looks.mjs puts them in the game's file.

const TILED = [ '#4d5257', '#5a6068', '#474c50', '#565a5c' ];
const LIVELY = [ '#dedbd5', '#a9745c', '#c9cbca', '#7d6a5e', '#ebe8e2', '#8a5a48', '#93979a', '#e8d9b8', '#6e7377', '#b9a48c' ];
const lit = { shops: true, busy: true, homes: false, mid: [ 'tokyo_office', 'tokyo_office', 'concrete_office' ], low: [ 'tokyo_office' ], shop: [ 'tokyo_office' ], brick: [ 'tokyo_office' ], paint: { tokyo_office: LIVELY } };
const hanok = { homes: false, typical: 4.6, broad: 1, low: [ 'house_japan' ], shop: [ 'house_japan' ], house: [ 'house_japan' ], roof: { low: [ 10, 'hipped', 0.62, TILED ], house: [ 10, 'hipped', 0.62, TILED ] } };
const villas = { low: [ 'seoul_villa', 'seoul_villa', 'seoul_villa', 'tokyo_office' ], mid: [ 'tokyo_office', 'seoul_flats' ] };
const slabs = { typical: 12, broad: 3.4, mid: [ 'seoul_flats' ], towers: [ 'seoul_flats' ] };

export default [
	{ name: 'Bukchon', ring: [ [ 37.5870, 126.9810 ], [ 37.5870, 126.9890 ], [ 37.5785, 126.9885 ], [ 37.5785, 126.9810 ] ], look: { ...hanok, low: [ 'house_japan', 'house_japan', 'house_japan', 'seoul_villa' ] } },
	{ name: 'Ikseon-dong', ring: [ [ 37.5755, 126.9880 ], [ 37.5755, 126.9910 ], [ 37.5725, 126.9910 ], [ 37.5725, 126.9880 ] ], look: { ...hanok, shops: true } },
	{ name: 'Seochon', ring: [ [ 37.5850, 126.9660 ], [ 37.5850, 126.9740 ], [ 37.5765, 126.9740 ], [ 37.5765, 126.9660 ] ], look: { typical: 8, low: [ 'house_japan', 'seoul_villa' ], shop: [ 'tokyo_office' ], roof: { low: [ 4, 'hipped', 0.55, TILED ] } } },
	{ name: 'The palaces and Jongmyo', ring: [ [ 37.5900, 126.9740 ], [ 37.5900, 126.9990 ], [ 37.5735, 126.9970 ], [ 37.5755, 126.9910 ], [ 37.5785, 126.9890 ], [ 37.5785, 126.9810 ], [ 37.5758, 126.9800 ], [ 37.5758, 126.9740 ] ], look: { ...hanok, typical: 6.5, broad: 1.3 } },
	{ name: 'Myeongdong', ring: [ [ 37.5665, 126.9810 ], [ 37.5665, 126.9880 ], [ 37.5600, 126.9880 ], [ 37.5600, 126.9810 ] ], look: { ...lit, typical: 19, broad: 1.4 } },
	{ name: 'Insadong and Jongno', ring: [ [ 37.5785, 126.9800 ], [ 37.5740, 127.0100 ], [ 37.5680, 127.0100 ], [ 37.5690, 126.9800 ] ], look: { ...lit, typical: 14, broad: 1.4 } },
	// (Its lift houses and stair heads are small, and nothing says how low they are.)
	{ name: 'Gwanghwamun Square', ring: [ [ 37.5757, 126.9766 ], [ 37.5757, 126.9773 ], [ 37.5703, 126.9773 ], [ 37.5703, 126.9766 ] ], look: { homes: false, typical: 4, broad: 1 } },
	{ name: 'Gwanghwamun, City Hall and Euljiro', ring: [ [ 37.5758, 126.9700 ], [ 37.5740, 126.9830 ], [ 37.5690, 126.9930 ], [ 37.5640, 126.9930 ], [ 37.5560, 126.9780 ], [ 37.5560, 126.9700 ] ], look: { homes: false, typical: 26, broad: 2, offices: [ 'glass_blue', 'glass_fins', 'glass_banded', 'concrete_office' ], towers: [ 'glass_banded', 'concrete_office', 'glass_fins' ], mid: [ 'concrete_office', 'tokyo_office', 'glass_banded' ], low: [ 'tokyo_office' ] } },
	{ name: 'Dongdaemun', ring: [ [ 37.5740, 126.9930 ], [ 37.5740, 127.0160 ], [ 37.5620, 127.0160 ], [ 37.5620, 126.9930 ] ], look: { ...lit, typical: 15, broad: 1.7 } },
	{ name: 'Itaewon and Haebangchon', ring: [ [ 37.5470, 126.9830 ], [ 37.5430, 127.0060 ], [ 37.5310, 127.0060 ], [ 37.5310, 126.9850 ] ], look: { shops: true, typical: 11.5, broad: 1.4, ...villas } },
	{ name: 'Hongdae and Sinchon', ring: [ [ 37.5610, 126.9150 ], [ 37.5610, 126.9440 ], [ 37.5470, 126.9400 ], [ 37.5470, 126.9150 ] ], look: { ...lit, typical: 14, broad: 1.6, low: [ 'tokyo_office', 'seoul_villa', 'tokyo_office' ] } },
	{ name: 'Yeouido', ring: [ [ 37.5360, 126.9120 ], [ 37.5300, 126.9450 ], [ 37.5150, 126.9420 ], [ 37.5230, 126.9120 ] ], look: { homes: false, typical: 34, broad: 1.4, offices: [ 'glass_blue', 'glass_fins', 'glass_banded', 'glass_dark' ], towers: [ 'glass_blue', 'seoul_flats', 'glass_banded' ], mid: [ 'concrete_office', 'seoul_flats' ], low: [ 'concrete_office', 'tokyo_office' ] } },
	// South of the river: glass and signs along the avenues, white slabs in rows behind.
	{ name: 'Gangnam and Seocho', ring: [ [ 37.5080, 127.0180 ], [ 37.5080, 127.0420 ], [ 37.4920, 127.0420 ], [ 37.4920, 127.0180 ] ], look: { ...lit, typical: 20, broad: 1.7, offices: [ 'glass_blue', 'glass_fins', 'glass_banded', 'glass_dark' ], towers: [ 'glass_banded', 'glass_blue', 'seoul_flats' ], mid: [ 'tokyo_office', 'glass_banded', 'concrete_office' ] } },
	{ name: 'Sinsa, Apgujeong and Cheongdam', ring: [ [ 37.5300, 127.0170 ], [ 37.5300, 127.0560 ], [ 37.5170, 127.0560 ], [ 37.5150, 127.0170 ] ], look: { shops: true, typical: 15, broad: 1.9, mid: [ 'tokyo_office', 'glass_banded', 'seoul_flats' ], low: [ 'tokyo_office', 'concrete_office', 'seoul_villa' ], shop: [ 'tokyo_office', 'glass_banded' ] } },
	{ name: 'Teheran-ro and Samseong', ring: [ [ 37.5170, 127.0420 ], [ 37.5150, 127.0660 ], [ 37.4980, 127.0620 ], [ 37.4980, 127.0420 ] ], look: { typical: 18, broad: 1.9, offices: [ 'glass_blue', 'glass_fins', 'glass_banded', 'glass_dark' ], mid: [ 'tokyo_office', 'concrete_office', 'glass_banded' ], ...{ low: villas.low } } },
	{ name: 'Jamsil', ring: [ [ 37.5220, 127.0660 ], [ 37.5220, 127.1200 ], [ 37.5000, 127.1200 ], [ 37.5000, 127.0660 ] ], look: { ...slabs, low: villas.low } },
	{ name: 'Banpo, Jamwon and Ichon', ring: [ [ 37.5270, 126.9600 ], [ 37.5200, 127.0180 ], [ 37.5000, 127.0180 ], [ 37.5000, 126.9850 ], [ 37.5150, 126.9600 ] ], look: { ...slabs, low: villas.low } },
	{ name: 'Seongsu', ring: [ [ 37.5510, 127.0400 ], [ 37.5510, 127.0680 ], [ 37.5370, 127.0680 ], [ 37.5370, 127.0400 ] ], look: { shops: true, typical: 12, broad: 1.5, low: [ 'seoul_villa', 'tokyo_office', 'seoul_villa' ], works: [ 'seoul_villa' ] } },
];
