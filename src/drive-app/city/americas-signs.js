import { sheetMaterial } from './tokyo-signs.js';

// The boards over the shops of Rio de Janeiro, Toronto, Mexico City and Buenos Aires, hung by fronts-americas.js; a square's are
// one mesh with one picture (scripts/americas/signs.mjs), lit after dark. The picture's laid out as India's (india-signs.js).
export { BLADES, blade, BOARDS, board, BOX, HOARDINGS as MURALS, hoarding as mural } from './india-signs.js';

const made = new Map();
const of = name => () => { if ( ! made.has( name ) ) made.set( name, sheetMaterial( name, '( 0.06 + signDark * 0.7 ) * step( 0.25, vMapUv.y )' ) ); return made.get( name ); };
export const AMERICAS_SIGNS = Object.fromEntries( [ 'rio-signs', 'toronto-signs', 'mexico-signs', 'buenosaires-signs', 'saopaulo-signs' ].map( name => [ name, of( name ) ] ) );
