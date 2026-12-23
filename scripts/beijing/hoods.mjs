// What each part of Beijing is built of (see ../shanghai/hoods.mjs for how this list goes).
// CITY_LOOKS=beijing node scripts/make-looks.mjs puts these in the game's file.

const TILES = [ '#66696a', '#5c5f61', '#707372', '#61605c' ], GILT = [ '#c9953a', '#bf8a32', '#d2a045' ];
const GREY = [ '#8f9190', '#999b99', '#84888a', '#a09f9a', '#8b8d8a' ];
const lanes = { low: [ 'hutong', 'hutong', 'hutong', 'china_flats' ], mid: [ 'china_flats' ], shop: [ 'hutong' ], house: [ 'hutong' ], paint: { hutong: GREY }, roof: { house: [ 10, 'gabled', 0.62, TILES ], low: [ 9, 'gabled', 0.6, TILES ] }, typical: 4.3 };
// The emperors' own: red walls, yellow tiles.
const palace = { homes: false, shops: false, typical: 6, mid: [ 'hutong' ], low: [ 'hutong' ], shop: [ 'hutong' ], house: [ 'hutong' ], paint: { hutong: [ '#a8382c', '#9c3429', '#b04234' ] }, roof: { house: [ 10, 'hipped', 0.7, GILT ], low: [ 10, 'hipped', 0.7, GILT ], mid: [ 10, 'hipped', 0.7, GILT ] } };

export default [
	{ name: 'The Forbidden City', ring: [ [ 39.9232, 116.3850 ], [ 39.9232, 116.3970 ], [ 39.9122, 116.3970 ], [ 39.9075, 116.3930 ], [ 39.9075, 116.3892 ], [ 39.9122, 116.3850 ] ], look: palace },
	{ name: 'Tiananmen Square', ring: [ [ 39.9075, 116.3835 ], [ 39.9075, 116.3985 ], [ 39.9000, 116.3985 ], [ 39.9000, 116.3835 ] ], look: { homes: false, shops: false, typical: 24, mid: [ 'heritage_stone', 'concrete_office' ], low: [ 'heritage_stone' ], roof: {} } },
	{ name: 'Temple of Heaven', ring: [ [ 39.8905, 116.3990 ], [ 39.8905, 116.4165 ], [ 39.8740, 116.4165 ], [ 39.8740, 116.3990 ] ], look: { ...palace, typical: 5, paint: { hutong: [ '#a8382c', '#8f9190' ] }, roof: { house: [ 10, 'hipped', 0.7, [ '#2f5a7a', '#2f6a5a' ] ], low: [ 10, 'hipped', 0.7, [ '#2f5a7a', '#2f6a5a' ] ] } } },
	{ name: 'Lama Temple', ring: [ [ 39.9505, 116.4095 ], [ 39.9505, 116.4140 ], [ 39.9438, 116.4140 ], [ 39.9438, 116.4095 ] ], look: palace },
	// Shopping streets of the old city.
	{ name: 'Wangfujing', ring: [ [ 39.9190, 116.4030 ], [ 39.9190, 116.4180 ], [ 39.9040, 116.4180 ], [ 39.9040, 116.4030 ] ], look: { homes: false, shops: true, busy: true, typical: 22, mid: [ 'concrete_office', 'glass_banded', 'china_flats' ], low: [ 'concrete_office', 'hutong' ] } },
	{ name: 'Qianmen and Dashilan', ring: [ [ 39.8995, 116.3800 ], [ 39.8995, 116.4080 ], [ 39.8870, 116.4080 ], [ 39.8870, 116.3800 ] ], look: { ...lanes, low: [ 'hutong' ], shops: true, busy: true, typical: 6.5 } },
	{ name: 'Nanluoguxiang and Houhai', ring: [ [ 39.9490, 116.3780 ], [ 39.9490, 116.4060 ], [ 39.9330, 116.4060 ], [ 39.9330, 116.3780 ] ], look: { ...lanes, low: [ 'hutong' ], shops: true } },
	{ name: 'The old city, east', ring: [ [ 39.9490, 116.4060 ], [ 39.9490, 116.4320 ], [ 39.9190, 116.4320 ], [ 39.9190, 116.4030 ], [ 39.9330, 116.4030 ] ], look: { ...lanes, typical: 4.8 } },
	{ name: 'The old city, west', ring: [ [ 39.9490, 116.3560 ], [ 39.9490, 116.3780 ], [ 39.9330, 116.3870 ], [ 39.9075, 116.3850 ], [ 39.9075, 116.3560 ] ], look: { ...lanes, typical: 5 } },
	{ name: 'The south city', ring: [ [ 39.8995, 116.3560 ], [ 39.8995, 116.4320 ], [ 39.8800, 116.4320 ], [ 39.8800, 116.3560 ] ], look: { typical: 12, house: [ 'hutong' ], shop: [ 'hutong', 'china_flats' ] } },
	// Glass, east of the Third Ring.
	{ name: 'The business district', ring: [ [ 39.9270, 116.4420 ], [ 39.9270, 116.4800 ], [ 39.8980, 116.4800 ], [ 39.8980, 116.4420 ] ], look: { typical: 30, towers: [ 'glass_blue', 'point_tower', 'glass_fins' ], mid: [ 'glass_banded', 'china_flats', 'concrete_office' ], low: [ 'china_flats', 'concrete_office' ] } },
	{ name: 'Sanlitun', ring: [ [ 39.9450, 116.4380 ], [ 39.9450, 116.4620 ], [ 39.9270, 116.4620 ], [ 39.9270, 116.4380 ] ], look: { shops: true, busy: true, typical: 16, mid: [ 'glass_banded', 'china_flats' ] } },
	{ name: 'Olympic Green', ring: [ [ 40.0150, 116.3700 ], [ 40.0150, 116.4030 ], [ 39.9800, 116.4030 ], [ 39.9800, 116.3700 ] ], look: { typical: 18, mid: [ 'glass_banded', 'concrete_office' ], low: [ 'concrete_office', 'china_flats' ] } },
];
