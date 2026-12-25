import { sheetMaterial } from './tokyo-signs.js';

// The boards on Kuala Lumpur's, Jakarta's and Manila's shops: a sheet each (scripts/southeast/signs.mjs), lit after dark. fronts-asia.js
// hangs the first on its shophouses, fronts-east.js the other two.
const GLOW = { 'malay-signs': '0.1 + signDark * 0.85', 'jakarta-signs': '0.1 + signDark * 0.85', 'manila-signs': '0.1 + signDark * 0.85' }, made = {};
export const SOUTHEAST_SIGNS = Object.fromEntries( Object.entries( GLOW ).map( ( [ name, glow ] ) => [ name, () => made[ name ] ??= sheetMaterial( name, glow ) ] ) );
