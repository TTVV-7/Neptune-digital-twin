import { sheetMaterial } from './tokyo-signs.js';

// The boards on Shanghai's and Beijing's, Bangkok's and Cairo's shops, hung by fronts-east.js; a square's are one mesh with one
// picture (scripts/east/signs.mjs), lit after dark. Each sheet is laid out as India's is.
export { BLADES, blade, BOARDS, board, BOX, HOARDINGS, hoarding } from './india-signs.js';

const made = {}, sheet = ( name, glow ) => () => made[ name ] ??= sheetMaterial( name, glow );
export const chinaSigns = sheet( 'china-signs', '0.16 + signDark * 0.95' ), thaiSigns = sheet( 'thai-signs', '0.12 + signDark * 0.9' ), cairoSigns = sheet( 'cairo-signs', '0.08 + signDark * 0.8' );
