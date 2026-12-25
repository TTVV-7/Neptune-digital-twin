// The colours a tower's floodlights are on a day of the year, as New York's best-known one changes its own: the wings of its
// top ( a ), the middle between them ( b ), its mast ( c ) and the glass in that ( d ). No imports, for the tests.
const WHITE = 0xfff0d6;
// [ from, to ] a month and a day each (1220: December 20th), over New Year's when `to` is the earlier.
export const LIT_DAYS = [
	{ name: 'new year', days: [ 1231, 101 ], a: 0xffc24a, b: WHITE, c: 0xffc24a, d: WHITE },
	{ name: 'christmas', days: [ 1218, 1230 ], a: 0x12c83c, b: 0xff2413, c: 0xff3a26, d: WHITE },
	{ name: 'valentine', days: [ 214, 214 ], a: 0xff2a4a, b: 0xff8fb0, c: 0xff2a4a, d: 0xffd0dc },
	{ name: 'st patrick', days: [ 317, 317 ], a: 0x18c840, b: 0x18c840, c: 0x18c840, d: WHITE },
	{ name: 'independence', days: [ 703, 705 ], a: 0x2a5cff, b: WHITE, c: 0xff2a1e, d: WHITE },
	{ name: 'halloween', days: [ 1030, 1031 ], a: 0xff7a12, b: 0xff7a12, c: 0xff7a12, d: 0xffb45a },
	{ name: 'autumn', days: [ 1123, 1129 ], a: 0xff8a1e, b: 0xff3a14, c: 0xffc02a, d: 0xffd98a },
];
const PLAIN = { name: 'white', a: WHITE, b: WHITE, c: WHITE, d: WHITE };

export function towerLights( date = new Date() ) {

	const day = ( date.getMonth() + 1 ) * 100 + date.getDate();
	return LIT_DAYS.find( ( { days: [ from, to ] } ) => from <= to ? day >= from && day <= to : day >= from || day <= to ) ?? PLAIN;

}
