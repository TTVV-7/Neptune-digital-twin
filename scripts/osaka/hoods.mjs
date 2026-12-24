// What each part of Osaka is built of, for all the buildings nothing else is known of (scripts/tokyo/hoods.mjs says how
// these are read; how high they are and what they're for is on record, scripts/japan/). CITY_LOOKS=osaka node scripts/make-looks.mjs puts them in the game's file.

const PALE = [ '#ebe6dc', '#dcd8d0', '#e0d7c6', '#cfc6b8', '#c9c4ba', '#f0ece3' ], WARM = [ '#a56a50', '#8a5f4c', '#b9a893', '#7d6456', '#c9a98c', '#9c7f6a' ];
const LIVELY = [ '#ebe6dc', '#d9b48a', '#c9c4ba', '#8a4a38', '#e8d3a8', '#a9745c', '#6e6c6b', '#f0ece3', '#c99a6a', '#4c4a49', '#c7a08a' ];
const flats = { mid: [ 'japan_flats', 'japan_flats', 'japan_flats', 'tokyo_office' ], low: [ 'japan_flats', 'japan_flats', 'tokyo_office', 'japan_flats' ] };
const lit = { shops: true, busy: true, homes: false, mid: [ 'tokyo_office', 'tokyo_office', 'tokyo_office', 'concrete_office' ], low: [ 'tokyo_office' ], shop: [ 'tokyo_office' ], brick: [ 'tokyo_office' ], stone: [ 'tokyo_office' ], paint: { tokyo_office: LIVELY } };
const office = { homes: false, offices: [ 'glass_fins', 'concrete_office', 'glass_banded', 'glass_blue' ], towers: [ 'glass_fins', 'concrete_office', 'japan_flats' ], mid: [ 'concrete_office', 'tokyo_office', 'glass_banded', 'concrete_office' ], low: [ 'tokyo_office', 'concrete_office' ], shop: [ 'tokyo_office' ], brick: [ 'tokyo_office' ], paint: { concrete_office: [ '#d9d1c2', '#c4b8a4', '#a99680', '#e3dccf', '#b9ab98' ], tokyo_office: [ ...PALE, '#8f8c88', '#a98f78' ] } };
const old = { low: [ 'machiya', 'tokyo_office', 'japan_flats' ], shop: [ 'machiya', 'tokyo_office' ], house: [ 'machiya', 'house_japan', 'machiya' ] };
const works = { works: [ 'industrial', 'industrial', 'tokyo_office' ] };

export default [
	// Where the signs are thickest.
	{ name: 'Dotonbori and Shinsaibashi', ring: [ [ 34.6750, 135.4990 ], [ 34.6750, 135.5070 ], [ 34.6655, 135.5075 ], [ 34.6655, 135.4990 ] ], look: { ...lit, typical: 20 } },
	{ name: 'Namba', ring: [ [ 34.6655, 135.4960 ], [ 34.6655, 135.5075 ], [ 34.6615, 135.5075 ], [ 34.6610, 135.4960 ] ], look: { ...lit, typical: 24, offices: [ 'glass_fins', 'glass_banded', 'concrete_office' ] } },
	{ name: 'Nipponbashi', ring: [ [ 34.6615, 135.5030 ], [ 34.6615, 135.5090 ], [ 34.6545, 135.5080 ], [ 34.6545, 135.5030 ] ], look: { ...lit, typical: 20 } },
	{ name: 'Shinsekai', ring: [ [ 34.6545, 135.5030 ], [ 34.6545, 135.5085 ], [ 34.6480, 135.5085 ], [ 34.6480, 135.5030 ] ], look: { ...lit, typical: 11, paint: { tokyo_office: [ '#e8c65a', '#c2452e', '#ebe6dc', '#d98a3a', '#8a4a38', '#e8d3a8', '#3e6a8a' ] } } },
	{ name: 'East Umeda, Sonezaki and Chayamachi', ring: [ [ 34.7100, 135.4975 ], [ 34.7090, 135.5080 ], [ 34.6965, 135.5080 ], [ 34.6965, 135.4985 ] ], look: { ...lit, typical: 27, offices: [ 'glass_fins', 'glass_banded', 'glass_blue', 'concrete_office' ] } },
	{ name: 'Tennoji and Abeno', ring: [ [ 34.6500, 135.5105 ], [ 34.6500, 135.5190 ], [ 34.6415, 135.5180 ], [ 34.6415, 135.5095 ] ], look: { ...lit, typical: 24 } },
	{ name: 'Kyobashi', ring: [ [ 34.6990, 135.5300 ], [ 34.6990, 135.5370 ], [ 34.6935, 135.5370 ], [ 34.6935, 135.5300 ] ], look: { ...lit, typical: 17 } },
	{ name: 'Tsuruhashi', ring: [ [ 34.6690, 135.5280 ], [ 34.6690, 135.5330 ], [ 34.6630, 135.5330 ], [ 34.6630, 135.5280 ] ], look: { ...lit, typical: 9 } },
	{ name: 'Amerikamura and Horie', ring: [ [ 34.6750, 135.4900 ], [ 34.6750, 135.4990 ], [ 34.6695, 135.4990 ], [ 34.6695, 135.4900 ] ], look: { shops: true, homes: false, typical: 18, mid: [ 'tokyo_office', 'japan_flats', 'concrete_office' ], low: [ 'tokyo_office', 'concrete_office', 'tokyo_office' ], shop: [ 'tokyo_office', 'concrete_office' ], paint: { tokyo_office: LIVELY } } },
	// The castle's own: towers and guardhouses of white plaster under grey tiles.
	{ name: 'Osaka Castle', ring: [ [ 34.6915, 135.5205 ], [ 34.6905, 135.5315 ], [ 34.6825, 135.5310 ], [ 34.6825, 135.5205 ] ], look: { halls: true, homes: false, typical: 7, gables: {}, low: [ 'house_japan' ], mid: [ 'house_japan' ], shop: [ 'house_japan' ], paint: { house_japan: [ '#efece4', '#e8e4da' ] }, roof: { low: [ 10, 'hipped', 0.6, [ '#5b6064', '#4d5155' ] ], mid: [ 10, 'hipped', 0.6, [ '#5b6064' ] ] } } },
	{ name: 'Shitennoji', ring: [ [ 34.6562, 135.5143 ], [ 34.6562, 135.5182 ], [ 34.6522, 135.5182 ], [ 34.6522, 135.5143 ] ], look: { halls: true, homes: false, typical: 7, gables: {}, low: [ 'machiya' ], mid: [ 'machiya' ], shop: [ 'machiya' ], paint: { machiya: [ '#ece5d6', '#e4dac6' ] }, roof: { low: [ 10, 'hipped', 0.6, [ '#565b60', '#4a4e52' ] ], mid: [ 10, 'hipped', 0.6, [ '#565b60' ] ] } } },
	{ name: 'Sumiyoshi Taisha', ring: [ [ 34.6148, 135.4915 ], [ 34.6148, 135.4960 ], [ 34.6105, 135.4960 ], [ 34.6105, 135.4908 ] ], look: { halls: true, homes: false, typical: 7, gables: {}, low: [ 'machiya' ], mid: [ 'machiya' ], shop: [ 'machiya' ], paint: { machiya: [ '#ece5d6', '#e4dac6' ] }, roof: { low: [ 10, 'hipped', 0.6, [ '#565b60', '#4a4e52' ] ], mid: [ 10, 'hipped', 0.6, [ '#565b60' ] ] } } },
	// Towers of glass and stone.
	{ name: 'West and north Umeda', ring: [ [ 34.7110, 135.4850 ], [ 34.7100, 135.4985 ], [ 34.6955, 135.4985 ], [ 34.6955, 135.4870 ] ], look: { ...office, typical: 34 } },
	{ name: 'Nakanoshima, Dojima and Yodoyabashi', ring: [ [ 34.6965, 135.4830 ], [ 34.6965, 135.5090 ], [ 34.6890, 135.5110 ], [ 34.6890, 135.4830 ] ], look: { ...office, typical: 32 } },
	{ name: 'Osaka Business Park', ring: [ [ 34.6950, 135.5270 ], [ 34.6945, 135.5360 ], [ 34.6895, 135.5360 ], [ 34.6905, 135.5270 ] ], look: { ...office, typical: 60, towers: [ 'glass_blue', 'glass_fins' ] } },
	{ name: 'Honmachi, Semba and Kitahama', ring: [ [ 34.6895, 135.4940 ], [ 34.6895, 135.5110 ], [ 34.6750, 135.5110 ], [ 34.6750, 135.4940 ] ], look: { ...office, typical: 28 } },
	{ name: 'Tanimachi and Uehonmachi', ring: [ [ 34.6895, 135.5110 ], [ 34.6825, 135.5210 ], [ 34.6620, 135.5250 ], [ 34.6620, 135.5110 ] ], look: { typical: 18, ...flats, shop: [ 'tokyo_office' ] } },
	// Old streets the war left standing.
	{ name: 'Nakazakicho', ring: [ [ 34.7110, 135.5045 ], [ 34.7110, 135.5105 ], [ 34.7055, 135.5105 ], [ 34.7055, 135.5045 ] ], look: { typical: 7, ...old } },
	{ name: 'Karahori', ring: [ [ 34.6770, 135.5110 ], [ 34.6770, 135.5200 ], [ 34.6710, 135.5200 ], [ 34.6710, 135.5110 ] ], look: { typical: 9, ...old, mid: flats.mid } },
	{ name: 'Tenma and Tenjinbashi', ring: [ [ 34.7120, 135.5090 ], [ 34.7120, 135.5190 ], [ 34.6920, 135.5170 ], [ 34.6920, 135.5090 ] ], look: { shops: true, typical: 15, ...flats, shop: [ 'tokyo_office' ] } },
	{ name: 'Fukushima and Noda', ring: [ [ 34.7020, 135.4700 ], [ 34.7010, 135.4870 ], [ 34.6890, 135.4850 ], [ 34.6870, 135.4700 ] ], look: { typical: 13, ...flats, house: [ 'house_japan', 'machiya' ] } },
	{ name: 'Sumiyoshi', ring: [ [ 34.6220, 135.4880 ], [ 34.6220, 135.5080 ], [ 34.6020, 135.5080 ], [ 34.6020, 135.4880 ] ], look: { typical: 7, house: [ 'house_japan', 'machiya', 'house_japan' ] } },
	// The bay: sheds and works, white blocks of flats between.
	{ name: 'The bay', ring: [ [ 34.7050, 135.3900 ], [ 34.6900, 135.4550 ], [ 34.6600, 135.4600 ], [ 34.6200, 135.4720 ], [ 34.6000, 135.4600 ], [ 34.6100, 135.3800 ] ], look: { typical: 10, ...works, paint: { japan_flats: [ ...PALE, ...WARM ] } } },
	{ name: 'Nishi, Naniwa and Taisho', ring: [ [ 34.6890, 135.4700 ], [ 34.6895, 135.4940 ], [ 34.6610, 135.4960 ], [ 34.6400, 135.4900 ], [ 34.6400, 135.4650 ] ], look: { typical: 16, ...flats, ...works, shop: [ 'tokyo_office' ] } },
];
