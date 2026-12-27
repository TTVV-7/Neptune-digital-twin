// What City Drive's tyres are on, for the tracks they leave (drive.js's `tyreGround`): rubber on a
// street, only as they scrub; pressed into grass, sand and snow wherever they roll, with the loose
// ones thrown up behind; and nothing on the water. Whole answers made once, as it's asked each frame.

const NONE = { none: true };
const PRESSED = { soft: true, dust: null };
const SNOW = { soft: true, dust: 0xe8eef3 };
// The city's kinds of ground (place.js's KINDS) that take a track, by the colour of what flies off them.
const KINDS = {
	green: PRESSED, meadow: PRESSED, forest: PRESSED, marsh: PRESSED, tundra: PRESSED,
	sand: { soft: true, dust: 0xd8c49a }, gravel: { soft: true, dust: 0xb5a58a }, bare: { soft: true, dust: 0xb39c7c }, scrub: { soft: true, dust: 0xb5a283 }, crop: { soft: true, dust: 0x9c8262 },
	snow: SNOW, frost: SNOW,
};
// Snow lies on the street itself once it's this white (weather.js, 0 to 1).
const WHITE = 0.35;

// afloat: on the water; above: how far (m) over the city's ground (a bridge, a roof); kind: the
// ground's, null on a street; white: how much snow the weather has laid.
export function tyreGround( { afloat = false, above = 0, kind = null, white = 0 } ) {

	if ( afloat ) return NONE;
	if ( white >= WHITE ) return SNOW;
	return kind && above < 1 ? KINDS[ kind ] ?? null : null;

}
