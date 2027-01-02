// What City Drive's tyres are on, for the tracks they leave (drive.js's `tyreGround`): rubber on a
// street, only as they scrub; pressed into snow, sod and dirt wherever they roll, each its own way
// (drive-tracks.js's `ground`; what's thrown up behind is ground-spray.js's); and nothing on the
// water. Whole answers made once, as it's asked each frame.
import { familyOf, WHITE } from './gravel.js';

const NONE = { none: true };
const PRESSED = { snow: { soft: true, dust: null, ground: 'snow' }, sod: { soft: true, dust: null, ground: 'sod' }, dirt: { soft: true, dust: null, ground: 'dirt' } };
// The city's kinds of ground (place.js's KINDS) that take no track: bare rock. (And plain town land, which isn't told from a paved yard.)
const HARD = new Set( [ 'rock' ] );

// afloat: on the water; above: how far (m) over the city's ground (a bridge, a roof); kind: the
// ground's, null on a street; white: how much snow the weather has laid.
export function tyreGround( { afloat = false, above = 0, kind = null, white = 0 } ) {

	if ( afloat ) return NONE;
	// (Laid by the weather, it's on the streets and bridges too.)
	if ( white >= WHITE ) return PRESSED.snow;
	return kind && above < 1 && ! HARD.has( kind ) ? PRESSED[ familyOf( kind ) ] : null;

}
