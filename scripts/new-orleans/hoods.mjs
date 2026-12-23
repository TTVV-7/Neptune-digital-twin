// What each part of New Orleans is built of (as scripts/washington/hoods.mjs). CITY_LOOKS=new-orleans node scripts/make-looks.mjs puts these in the game's file.

const RED = [ '#a4573f', '#96503c', '#8a4a3a', '#9c4f3a', '#a35f4a' ];
const WHITES = [ '#f4f1e8', '#efeadd', '#f6f3ec', '#e9e4d6', '#e6dcc4', '#dfe3dc' ];
const quarter = { homes: false, offices: [ 'loft', 'creole' ], towers: [ 'loft' ], mid: [ 'loft', 'creole' ], low: [ 'creole' ], shop: [ 'creole' ], house: [ 'creole' ], brick: [ 'creole' ], stone: [ 'creole' ] };
const long = { mid: [ 'loft' ], low: [ 'shotgun', 'shotgun', 'creole', 'shotgun' ], shop: [ 'creole', 'loft' ], house: [ 'shotgun' ] };

export default [
	{ name: 'French Quarter, Bourbon to the river', ring: [ [ 29.9560, - 90.0705 ], [ 29.9635, - 90.0595 ], [ 29.9600, - 90.0560 ], [ 29.9515, - 90.0645 ] ], look: { ...quarter, shops: true } },
	{ name: 'French Quarter, back to Rampart', ring: [ [ 29.9585, - 90.0735 ], [ 29.9665, - 90.0625 ], [ 29.9635, - 90.0595 ], [ 29.9560, - 90.0705 ] ], look: { ...quarter, house: [ 'creole', 'creole', 'shotgun' ] } },
	{ name: 'Warehouse District', ring: [ [ 29.9490, - 90.0725 ], [ 29.9490, - 90.0640 ], [ 29.9360, - 90.0600 ], [ 29.9390, - 90.0745 ] ], look: { homes: false, mid: [ 'loft' ], low: [ 'loft', 'loft', 'creole' ], shop: [ 'loft', 'creole' ], brick: [ 'loft' ], shops: true, paint: { loft: [ ...RED, ...RED, '#d9cbb0', '#c9ab84' ] } } },
	{ name: 'Central Business District', ring: [ [ 29.9585, - 90.0740 ], [ 29.9515, - 90.0640 ], [ 29.9460, - 90.0630 ], [ 29.9430, - 90.0745 ], [ 29.9510, - 90.0830 ], [ 29.9590, - 90.0800 ] ], look: { homes: false, mid: [ 'loft', 'deco', 'ribbon', 'loft', 'concrete_office' ], low: [ 'loft', 'creole' ], shop: [ 'creole', 'loft' ], shops: true } },
	{ name: 'Marigny and Bywater', ring: [ [ 29.9760, - 90.0600 ], [ 29.9700, - 90.0270 ], [ 29.9560, - 90.0350 ], [ 29.9600, - 90.0560 ], [ 29.9665, - 90.0625 ] ], look: long },
	{ name: 'Treme', ring: [ [ 29.9720, - 90.0790 ], [ 29.9760, - 90.0600 ], [ 29.9665, - 90.0625 ], [ 29.9585, - 90.0735 ] ], look: long },
	{ name: 'Garden District', ring: [ [ 29.9365, - 90.0830 ], [ 29.9290, - 90.0760 ], [ 29.9205, - 90.0880 ], [ 29.9290, - 90.0965 ] ], look: { mid: [ 'loft' ], low: [ 'creole', 'creole', 'shotgun' ], shop: [ 'creole' ], house: [ 'creole', 'creole', 'shotgun' ], paint: { creole: WHITES, shotgun: WHITES }, roof: { house: [ 8, 'hipped', 0.55, [ '#5f6164', '#535558', '#5a5651' ] ] } } },
	{ name: 'St Charles Avenue, uptown', ring: [ [ 29.9320, - 90.0990 ], [ 29.9260, - 90.0950 ], [ 29.9180, - 90.1250 ], [ 29.9330, - 90.1330 ] ], look: { mid: [ 'loft' ], low: [ 'creole', 'shotgun' ], shop: [ 'creole' ], house: [ 'creole', 'shotgun', 'shotgun' ], paint: { creole: WHITES } } },
	{ name: 'All round', ring: [ [ 30.0700, - 90.2200 ], [ 30.0700, - 89.9300 ], [ 29.8400, - 89.9300 ], [ 29.8400, - 90.2200 ] ], look: long },
];
