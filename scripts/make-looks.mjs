// New York's real buildings (scripts/new-york/: hoods.mjs, looks/*.json, shapes/*.mjs, all worked out
// from photos) put into the one file the game reads, src/drive-app/city/looks/new-york.js (real-looks.js has what's in it):
//   node scripts/make-looks.mjs
// Another city: its folder under scripts/ and its part of regions.js in CITIES below, then CITY_LOOKS=<folder> for this and scripts/new-york/'s tools.
// Says what's wrong with any that can't be used, and leaves those out.
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { regionStyles } from '../src/drive-app/city/regions.js';
import { FINISH, GLASSES } from '../src/drive-app/city/walls-names.js';

const CITIES = { montreal: 'montreal', philadelphia: 'philadelphia', honolulu: 'honolulu', 'san-diego': 'sandiego', 'sao-paulo': 'saopaulo', melbourne: 'melbourne', 'cape-town': 'capetown', 'new-york': 'nyc', 'san-francisco': 'sanfrancisco', vancouver: 'vancouver', tokyo: 'tokyo', osaka: 'osaka', kyoto: 'kyoto', miami: 'miami', london: 'london', sydney: 'sydney', rome: 'rome', mumbai: 'mumbai', delhi: 'delhi', washington: 'washington', boston: 'boston', seattle: 'seattle', 'new-orleans': 'neworleans', rio: 'rio', toronto: 'toronto', mexico: 'mexico', 'buenos-aires': 'buenosaires', dubai: 'dubai', 'hong-kong': 'hongkong', singapore: 'singapore', seoul: 'seoul', shanghai: 'shanghai', beijing: 'beijing', bangkok: 'bangkok', cairo: 'cairo', 'kuala-lumpur': 'kualalumpur', jakarta: 'jakarta', manila: 'manila', chicago: 'chicago', 'los-angeles': 'losangeles', 'las-vegas': 'vegas' }, CITY = process.env.CITY_LOOKS ?? 'new-york';
export const HERE = join( import.meta.dirname, CITY );
const HEX = /^#[0-9a-f]{6}$/i;
// The styles it loads (every place's are its region's).
export const STYLES = regionStyles( CITIES[ CITY ] );
const glassOf = name => name ? Object.keys( GLASSES ).indexOf( name ) + 1 : 0;

export async function compileLooks( { folder = HERE, warn = console.warn } = {} ) {

	const styles = [], styleOf = name => { const i = styles.indexOf( name ); return i < 0 ? styles.push( name ) - 1 : i; };
	const list = sub => { try { return readdirSync( join( folder, sub ) ).sort(); } catch { return []; } };
	const bad = ( what, why ) => warn( `left out ${ what }: ${ why }` );
	const wrong = r => ! STYLES.includes( r.style ) ? `no style ${ r.style }` : [ r.wall, r.roof ].some( c => c && ! HEX.test( c ) ) ? `colour ${ r.wall } ${ r.roof }` : r.glass && ! glassOf( r.glass ) ? `glass ${ r.glass }` : null;
	const looks = [], colours = [], seen = new Set();
	for ( const file of list( 'looks' ).filter( f => f.endsWith( '.json' ) ) ) {

		let records = [];
		try { records = JSON.parse( readFileSync( join( folder, 'looks', file ) ) ); } catch ( err ) { bad( file, err.message ); }
		for ( const r of records ) {

			if ( ! r.style && r.wall && Array.isArray( r.at ) && HEX.test( r.wall ) ) { colours.push( [ + r.at[ 0 ].toFixed( 6 ), + r.at[ 1 ].toFixed( 6 ), r.wall.toLowerCase() ] ); continue; }
			const why = ! Array.isArray( r.at ) || ! Number.isFinite( r.at[ 0 ] ) ? 'no place' : wrong( r ) ?? null;
			if ( why ) { bad( `${ file } ${ r.name ?? r.id }`, why ); continue; }
			// (The first file that has a building wins: famous-*.json before seen.json.)
			if ( seen.has( r.id ) ) continue;
			if ( r.id ) seen.add( r.id );
			const entry = [ + r.at[ 0 ].toFixed( 6 ), + r.at[ 1 ].toFixed( 6 ), styleOf( r.style ), ( r.wall ?? '#d8d4cc' ).toLowerCase(), glassOf( r.glass ), Math.round( ( r.floor ?? 0 ) * 10 ), Math.round( ( r.bay ?? 0 ) * 10 ) ];
			if ( r.tiers?.length > 1 || r.roof || r.high ) entry.push( r.tiers ?? 0 );
			if ( r.roof || r.high ) entry.push( r.roof?.toLowerCase() ?? 0 );
			if ( r.high ) entry.push( r.high );
			looks.push( entry );

		}

	}

	const shapes = [];
	for ( const file of list( 'shapes' ).filter( f => f.endsWith( '.mjs' ) ) ) {

		let shape;
		try { shape = ( await import( `${ pathToFileURL( join( folder, 'shapes', file ) ).href }?${ process.hrtime.bigint() }` ) ).default; } catch ( err ) { bad( file, err.message ); continue; }
		for ( const one of [ shape ].flat() ) try { shapes.push( shapeOf( one ) ); } catch ( err ) { bad( `${ file } ${ one?.id ?? '' }`, err.message ); }

	}

	const hoods = [];
	// (A list it hands on: New York's kinds.mjs is records.mjs's own, and hands on none.)
	const own = async file => ( existsSync( join( folder, file ) ) ? ( await import( pathToFileURL( join( folder, file ) ).href ) ).default : null ) ?? [];
	const lists = [ 'offices', 'towers', 'mid', 'low', 'shop', 'house', 'brick', 'stone', 'glass', 'works' ];
	const right = ( name, look ) => {

		const odd = [ ...lists.flatMap( k => look[ k ] ?? [] ), ...Object.keys( look.paint ?? {} ) ].filter( s => ! STYLES.includes( s ) ), other = Object.keys( look ).filter( k => ! [ ...lists, 'paint', 'homes', 'roof', 'typical', 'broad', 'sheen', 'gables', 'halls', 'shops', 'busy', 'quiet' ].includes( k ) );
		if ( odd.length || other.length ) bad( name, `no ${ [ ...odd, ...other ].join( ', ' ) }` );
		return ! odd.length && ! other.length;

	};

	for ( const { name, ring, look } of await own( 'hoods.mjs' ) ) if ( right( name, look ) ) hoods.push( { ring: ring.flat().map( v => + v.toFixed( 5 ) ), look } );
	// (Kinds of building, for a city whose records say what each one is. Their numbers count, so a wrong one is left empty.)
	const kinds = ( await own( 'kinds.mjs' ) ).map( kind => kind && right( kind.name, kind.look ) ? kind.look : null );

	// (And which squares of the map have those records.)
	const squares = {};
	if ( kinds.length ) for ( const [ , row, column ] of readdirSync( join( import.meta.dirname, '../drive/public/cities/records', CITY ) ).sort().map( f => /^(-?\d+)_(-?\d+)\.bin$/.exec( f ) ).filter( Boolean ) ) ( squares[ row ] ??= [] ).push( Number( column ) );
	return { styles, hoods, looks, colours, shapes, ...kinds.length && { kinds, squares } };

}

// One shape (shape.mjs's pieces) in dm east and north of its spot.
function shapeOf( { id, at, heading = 0, own = false, over = [], pieces } ) {

	if ( ! Array.isArray( at ) || ! pieces?.length ) throw new Error( 'no place or no pieces' );
	const a = heading * Math.PI / 180, sin = Math.sin( a ), cos = Math.cos( a );
	const turn = ( [ x, z ] ) => [ x * sin + z * cos, x * cos - z * sin ];
	const flat = ring => ring.map( turn ).flatMap( ( [ e, n ] ) => [ Math.round( e * 10 ), Math.round( n * 10 ) ] );
	const ground = pieces.filter( p => ! ( p.y[ 0 ] > 0 ) );
	return { at: at.map( v => + v.toFixed( 6 ) ), ...own && { own: 1 }, ...over.length && { over: over.map( q => turn( q ).map( v => + v.toFixed( 1 ) ) ) }, pieces: pieces.map( ( p, i ) => {

		const { ring, top, y, style, wall = '#d8d4cc', glass, floor = 0, bay = 0, finish } = p, name = `${ id } piece ${ i }`;
		if ( ! ring || ring.length < 3 || ring.flat().some( v => ! Number.isFinite( v ) ) ) throw new Error( `${ name }: its ring` );
		if ( top && top.length !== ring.length ) throw new Error( `${ name }: ${ ring.length } points at the foot, ${ top.length } at the top` );
		if ( ! ( y?.[ 1 ] > y[ 0 ] ) ) throw new Error( `${ name }: its heights ${ y }` );
		if ( ! HEX.test( wall ) ) throw new Error( `${ name }: wall ${ wall }` );
		if ( glass && ! glassOf( glass ) ) throw new Error( `${ name }: glass ${ glass }` );
		if ( finish ? ! FINISH[ finish ] : ! STYLES.includes( style ) ) throw new Error( `${ name }: no ${ finish ? `finish ${ finish }` : `style ${ style }` }` );
		// (A piece off the ground stands on what's under its middle: with nothing there it would be drawn down to the street.)
		if ( y[ 0 ] > 0 && ! own && ! p.hang ) {

			const x = ring.reduce( ( s, q ) => s + q[ 0 ], 0 ) / ring.length, z = ring.reduce( ( s, q ) => s + q[ 1 ], 0 ) / ring.length;
			if ( ! ground.some( g => inside( g.ring, x, z ) ) ) throw new Error( `${ name }: nothing on the ground under its middle (${ x.toFixed( 1 ) }, ${ z.toFixed( 1 ) })` );

		}

		const out = [ flat( ring ), Math.round( y[ 0 ] * 10 ), Math.round( y[ 1 ] * 10 ), wall.toLowerCase(), finish ? 'metal_panel' : style, glassOf( glass ), Math.round( floor * 10 ), Math.round( bay * 10 ), finish ? FINISH[ finish ] : 0 ];
		if ( top || p.hang || p.road ) out.push( top ? flat( top ) : 0 );
		if ( p.hang || p.road ) out.push( p.hang ? 1 : 0 );
		if ( p.road ) out.push( 1 );
		return out;

	} ) };

}

function inside( ring, x, y ) {

	let hit = false;
	for ( let i = 0, j = ring.length - 1; i < ring.length; j = i ++ ) if ( ( ring[ i ][ 1 ] > y ) !== ( ring[ j ][ 1 ] > y ) && x < ( ring[ j ][ 0 ] - ring[ i ][ 0 ] ) * ( y - ring[ i ][ 1 ] ) / ( ring[ j ][ 1 ] - ring[ i ][ 1 ] ) + ring[ i ][ 0 ] ) hit = ! hit;
	return hit;

}

if ( import.meta.url === pathToFileURL( process.argv[ 1 ] ?? '' ).href ) {

	const made = await compileLooks();
	const lines = list => list.map( v => `\t\t${ JSON.stringify( v ) },` ).join( '\n' );
	const text = `// Made by scripts/make-looks.mjs from scripts/${ CITY }/: change those and run it again. What's in here: ../real-looks.js.\nexport default {\n\tstyles: ${ JSON.stringify( made.styles ) },\n\thoods: [\n${ lines( made.hoods ) }\n\t],\n${ made.kinds ? `\tkinds: [\n${ lines( made.kinds ) }\n\t],\n\tsquares: ${ JSON.stringify( made.squares ) },\n` : '' }\tlooks: [\n${ lines( made.looks ) }\n\t],\n\tcolours: [\n${ lines( made.colours ) }\n\t],\n\tshapes: [\n${ lines( made.shapes ) }\n\t],\n};\n`;
	writeFileSync( join( import.meta.dirname, `../src/drive-app/city/looks/${ CITY }.js` ), text );
	console.log( `${ made.looks.length } buildings, ${ made.colours.length } known by colour alone, ${ made.shapes.length } shapes (${ made.shapes.reduce( ( s, v ) => s + v.pieces.length, 0 ) } pieces), ${ made.hoods.length } neighbourhoods, ${ Math.round( text.length / 1024 ) } KB` );

}
