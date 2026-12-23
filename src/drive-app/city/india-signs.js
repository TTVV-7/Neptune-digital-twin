import { sheetMaterial } from './tokyo-signs.js';

// The boards on India's shops and houses, hung by fronts-india.js; a square's are one mesh with one picture
// (scripts/india/signs.mjs), lit after dark.
//
// The picture: 4 across and 8 down of boards (4 to 1); 16 across of upright ones (1 wide to 4 tall), the last of them
// plain cloth in eight colours; 4 hoardings (square).
const EDGE = 0.0012;
export const BLADES = 15, BOARDS = 32, HOARDINGS = 4;
export const board = n => { const x = n % 4 / 4, y = 1 - ( Math.floor( n / 4 ) + 1 ) / 16; return [ x + EDGE, y + EDGE, x + 0.25 - EDGE, y + 1 / 16 - EDGE ]; };
export const blade = n => [ n / 16 + EDGE, 0.25 + EDGE, ( n + 1 ) / 16 - EDGE, 0.5 - EDGE ];
export const hoarding = n => [ n / 4 + EDGE, EDGE, n / 4 + 0.25 - EDGE, 0.25 - EDGE ];
// (A pale bit of it, for a sign's own box: the white cloth.)
const PALE = [ 15.5 / 16, 0.5 - 1.5 / 32 ];
export const BOX = [ PALE, PALE, PALE, PALE ];

let material = null;
export const signsMaterial = () => material ??= sheetMaterial( 'india-signs', '0.08 + signDark * 0.75' );
