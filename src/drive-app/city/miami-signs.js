import { sheetMaterial } from './tokyo-signs.js';

// The neon and the murals on Miami's walls, hung by fronts-miami.js; a square's are one mesh with one picture
// (scripts/miami/signs.py). Its upper half lights up after dark; the murals, in the lower, don't.
//
// The picture: 16 across of blades (1 wide to 4 tall), the last of them neon tube in eight colours; 4 by 4 of boards (4 to 1);
// 4 by 2 of murals (square).
const EDGE = 0.0012;
export const BLADES = 15, BOARDS = 16, MURALS = 8;
export const blade = n => [ n / 16 + EDGE, 0.75 + EDGE, ( n + 1 ) / 16 - EDGE, 1 - EDGE ];
export const tube = n => { const y = 1 - ( n + 0.5 ) / 32; return [ 15.3 / 16, y - 0.004, 15.7 / 16, y + 0.004 ]; };
export const board = n => { const x = n % 4 / 4, y = 0.75 - ( Math.floor( n / 4 ) + 1 ) / 16; return [ x + EDGE, y + EDGE, x + 0.25 - EDGE, y + 1 / 16 - EDGE ]; };
export const mural = n => { const x = n % 4 / 4, y = 0.25 - Math.floor( n / 4 ) / 4; return [ x + EDGE, y + EDGE, x + 0.25 - EDGE, y + 0.25 - EDGE ]; };
// (A pale bit of it, for a sign's own box: the white tube's.)
const PALE = [ 15.5 / 16, 1 - 7.5 / 32 ];
export const BOX = [ PALE, PALE, PALE, PALE ];

let material = null;
export const signsMaterial = () => material ??= sheetMaterial( 'miami-signs', '( 0.12 + signDark * 1.3 ) * step( 0.5, vMapUv.y )' );
