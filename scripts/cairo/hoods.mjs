// What each part of Cairo is built of (see ../shanghai/hoods.mjs for how this list goes).
// CITY_LOOKS=cairo node scripts/make-looks.mjs puts these in the game's file.

const brick = { towers: [ 'cairo_brick' ], mid: [ 'cairo_brick', 'cairo_brick', 'cairo_flats' ], low: [ 'cairo_brick' ], shop: [ 'cairo_brick' ], house: [ 'cairo_brick' ] };
const old = { shops: true, mid: [ 'cairo_flats', 'cairo_brick' ], low: [ 'cairo_old', 'cairo_flats', 'cairo_old', 'cairo_brick' ], shop: [ 'cairo_old' ], house: [ 'cairo_old', 'cairo_brick' ] };

export default [
	// The khedives' Paris: Talaat Harb, Kasr el-Nil, Opera Square.
	{ name: 'Downtown', ring: [ [ 30.0580, 31.2360 ], [ 30.0580, 31.2490 ], [ 30.0520, 31.2520 ], [ 30.0410, 31.2490 ], [ 30.0410, 31.2360 ], [ 30.0455, 31.2350 ], [ 30.0500, 31.2340 ] ], look: { shops: true, busy: true, typical: 23, towers: [ 'khedivial', 'cairo_flats' ], mid: [ 'khedivial', 'khedivial', 'cairo_flats' ], low: [ 'khedivial' ], shop: [ 'khedivial' ], house: [ 'khedivial' ] } },
	{ name: 'Tahrir and Garden City', ring: [ [ 30.0500, 31.2300 ], [ 30.0500, 31.2350 ], [ 30.0410, 31.2370 ], [ 30.0290, 31.2360 ], [ 30.0290, 31.2290 ], [ 30.0410, 31.2300 ] ], look: { typical: 26, mid: [ 'cairo_flats', 'khedivial', 'deco' ], low: [ 'khedivial', 'cairo_flats' ], house: [ 'khedivial' ] } },
	// Inside the Fatimid walls, and down to the Citadel.
	{ name: 'Khan el-Khalili and al-Muizz', ring: [ [ 30.0560, 31.2590 ], [ 30.0560, 31.2670 ], [ 30.0440, 31.2660 ], [ 30.0440, 31.2570 ] ], look: { ...old, busy: true, typical: 10.5, mid: [ 'cairo_old', 'cairo_flats' ], low: [ 'cairo_old', 'cairo_old', 'cairo_brick' ] } },
	{ name: 'Islamic Cairo', ring: [ [ 30.0580, 31.2520 ], [ 30.0570, 31.2690 ], [ 30.0360, 31.2650 ], [ 30.0270, 31.2590 ], [ 30.0270, 31.2470 ], [ 30.0400, 31.2520 ] ], look: { ...old, typical: 13 } },
	{ name: 'The Citadel', ring: [ [ 30.0330, 31.2580 ], [ 30.0330, 31.2660 ], [ 30.0250, 31.2660 ], [ 30.0250, 31.2580 ] ], look: { homes: false, shops: false, typical: 8, mid: [ 'cairo_old' ], low: [ 'cairo_old' ], shop: [ 'cairo_old' ], house: [ 'cairo_old' ] } },
	{ name: 'The City of the Dead', ring: [ [ 30.0560, 31.2690 ], [ 30.0560, 31.2850 ], [ 30.0360, 31.2800 ], [ 30.0360, 31.2680 ] ], look: { homes: false, shops: false, typical: 4.5, mid: [ 'cairo_brick' ], low: [ 'cairo_old' ], shop: [ 'cairo_old' ], house: [ 'cairo_old' ] } },
	// The island: villas and thirties flats, embassies.
	{ name: 'Zamalek', ring: [ [ 30.0760, 31.2130 ], [ 30.0760, 31.2260 ], [ 30.0550, 31.2290 ], [ 30.0350, 31.2270 ], [ 30.0350, 31.2190 ], [ 30.0550, 31.2150 ] ], look: { typical: 25, towers: [ 'cairo_flats', 'deco' ], mid: [ 'cairo_flats', 'deco' ], low: [ 'khedivial', 'cairo_flats' ], house: [ 'khedivial' ] } },
	{ name: 'Bulaq', ring: [ [ 30.0720, 31.2280 ], [ 30.0720, 31.2440 ], [ 30.0580, 31.2440 ], [ 30.0530, 31.2330 ] ], look: { ...brick, shops: true, typical: 13 } },
	{ name: 'Imbaba', ring: [ [ 30.0900, 31.1950 ], [ 30.0900, 31.2170 ], [ 30.0640, 31.2140 ], [ 30.0640, 31.1950 ] ], look: { ...brick, typical: 21 } },
	{ name: 'Mohandessin and Dokki', ring: [ [ 30.0640, 31.1900 ], [ 30.0640, 31.2140 ], [ 30.0290, 31.2170 ], [ 30.0290, 31.2000 ] ], look: { typical: 29, towers: [ 'cairo_flats' ], mid: [ 'cairo_flats' ], low: [ 'cairo_flats' ], shop: [ 'cairo_flats' ], house: [ 'cairo_flats' ] } },
	{ name: 'Bulaq el-Dakrour', ring: [ [ 30.0560, 31.1700 ], [ 30.0560, 31.1900 ], [ 30.0200, 31.1950 ], [ 30.0200, 31.1700 ] ], look: { ...brick, typical: 27 } },
	{ name: 'Manshiyat Naser', ring: [ [ 30.0420, 31.2700 ], [ 30.0420, 31.2950 ], [ 30.0250, 31.2950 ], [ 30.0290, 31.2700 ] ], look: { ...brick, typical: 20 } },
];
