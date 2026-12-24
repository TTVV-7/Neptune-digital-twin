import { sheetMaterial } from './tokyo-signs.js';

// What hangs and is painted on the walls of Chicago, Los Angeles and Las Vegas: a sheet of signs to a city (scripts/usa/signs.py),
// each laid out as Miami's (miami-signs.js has where everything is on it): 15 upright signs, neon tube in eight colours, 16 boards,
// 8 square pictures (Chicago's painted walls, Los Angeles's posters, Las Vegas's screens). The upper half lights up after dark; Los
// Angeles's posters have lamps on them, and Las Vegas's screens are lit day and night.
const made = {};
const LOW = { chicago: '0.04', losangeles: '0.03 + signDark * 0.55', vegas: '0.5 + signDark * 0.75' };
export const usaSigns = city => () => made[ city ] ??= sheetMaterial( `${ city }-signs`, `mix( ${ LOW[ city ] }, 0.12 + signDark * 1.3, step( 0.5, vMapUv.y ) )` );
export { BLADES, blade, BOARDS, board, BOX, mural as square, MURALS as SQUARES, tube } from './miami-signs.js';
