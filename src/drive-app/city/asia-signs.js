import { sheetMaterial } from './tokyo-signs.js';

// The lit signs of Hong Kong, Seoul, Singapore and Dubai: a sheet each, laid out as Tokyo's is (tokyo-signs.js), of words
// for ordinary businesses and names we made up (scripts/asia/signs.py). fronts-asia.js and fronts-tokyo.js hang them.
const GLOW = { 'hk-signs': '0.22 + signDark * 1.25', 'seoul-signs': '0.24 + signDark * 1.1', 'sg-signs': '0.08 + signDark * 0.8', 'dubai-signs': '0.12 + signDark * 0.95' };
export const ASIA_SHEETS = Object.keys( GLOW );
const made = {};
export const ASIA_SIGNS = Object.fromEntries( ASIA_SHEETS.map( name => [ name, () => made[ name ] ??= sheetMaterial( name, GLOW[ name ] ) ] ) );
