// The wooden, steel and concrete poles along the streets and lanes where the open map has them, and the wires from one to the next:
// along the lines it has, and between poles it has no line for as a run of them would be strung (wires.js). poles.js draws them.
import { planWires } from './wires.js';

// What a pole's of: a wooden one with arms across it (the Americas, Australia, Japan), or one with a single thick cable (Europe).
export const TIMBER = 0, WOOD = 1, CONCRETE = 2, STEEL = 3;
const MOST = 1100, OFF = 1.6;
const tagsOf = p => { try { return { ...JSON.parse( p.source_tags ?? '{}' ), ...p }; } catch { return p; } };
const key = ( e10, n10 ) => e10 * 100003 + n10;

/** What the map's pole is: a style above, or null for one that isn't a street's. */
export function poleOf( p, { crossed = false } = {} ) {

	if ( p.class !== 'power_pole' && p.class !== 'utility_pole' ) return null;
	const tags = tagsOf( p ), of = `${ tags.material ?? '' }`;
	// (A street lamp's or a flag's isn't one, nor a telephone cabinet's.)
	if ( /^street_lighting$/.test( tags.utility ?? '' ) || tags.location === 'underground' ) return null;
	if ( crossed ) return /concrete/.test( of ) ? CONCRETE : /steel|metal/.test( of ) ? STEEL : TIMBER;
	return /wood/.test( of ) ? WOOD : /steel|metal|aluminium/.test( of ) ? STEEL : CONCRETE;

}

/** A line's corners with the poles it passes put in, less an end no pole stands at (cut at a tile's edge, or on a house's wall). */
export function throughPoles( line, poles ) {

	const out = [], put = q => { const last = out.at( - 1 ); if ( ! last || Math.hypot( last[ 0 ] - q[ 0 ], last[ 1 ] - q[ 1 ] ) > OFF ) out.push( q ); };
	const nearest = q => { let best = null, far = OFF; for ( const pole of poles ) { const d = Math.hypot( pole[ 0 ] - q[ 0 ], pole[ 1 ] - q[ 1 ] ); if ( d <= far ) { far = d; best = pole; } } return best; };
	for ( let i = 0; i < line.length; i ++ ) {

		const a = line[ i ], b = line[ i + 1 ], stands = nearest( a );
		if ( stands ) put( stands ); else if ( i && b ) put( a );
		if ( ! b ) break;
		const l = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ) || 1, ux = ( b[ 0 ] - a[ 0 ] ) / l, uy = ( b[ 1 ] - a[ 1 ] ) / l;
		const by = [];
		for ( const pole of poles ) { const x = pole[ 0 ] - a[ 0 ], y = pole[ 1 ] - a[ 1 ], s = x * ux + y * uy; if ( s > OFF && s < l - OFF && Math.abs( x * uy - y * ux ) < OFF ) by.push( [ s, pole ] ); }
		for ( const [ , pole ] of by.sort( ( p, q ) => p[ 0 ] - q[ 0 ] ) ) put( pole );

	}
	return out;

}

/**
 * @param things the map's infrastructure: [ type (1 a spot, 2 a line), point or line (m), properties ]
 * @param free( x, y ) whether a pole can stand there: out of the buildings and the water, off the carriageway
 * @param crossed whether a pole here has arms across it
 * @returns { poles: [ x, y (dm), turn (hundredths), style, ... ], spans: [ pole, pole, ... ] }, or null
 */
export function planPoles( things, { half = Infinity, free = () => true, crossed = false } = {} ) {

	const r = Math.round, inside = ( x, y ) => Math.abs( x ) < half && Math.abs( y ) < half, spots = [], lines = [];
	for ( const [ type, shape, p ] of things ) {

		if ( type === 1 ) { const style = poleOf( p, { crossed } ), [ x, y ] = Array.isArray( shape[ 0 ] ) ? shape[ 0 ] : shape; if ( style !== null && inside( x, y ) ) spots.push( [ x, y, style ] ); }
		else if ( type === 2 && p.class === 'minor_line' && ! /underground/.test( tagsOf( p ).location ?? '' ) ) lines.push( shape );

	}
	if ( ! spots.length ) return null;
	// (Nothing's gained by asking every pole about every line: a line's own few hundred metres of them.)
	const usual = spots.reduce( ( n, [ , , s ] ) => { n[ s ] ++; return n; }, [ 0, 0, 0, 0 ] ), most = usual.indexOf( Math.max( ...usual ) );
	const strung = lines.map( line => {

		const xs = line.map( q => q[ 0 ] ), ys = line.map( q => q[ 1 ] ), box = [ Math.min( ...xs ) - 2, Math.max( ...xs ) + 2, Math.min( ...ys ) - 2, Math.max( ...ys ) + 2 ];
		return throughPoles( line, spots.filter( ( [ x, y ] ) => x > box[ 0 ] && x < box[ 1 ] && y > box[ 2 ] && y < box[ 3 ] ) ).filter( ( [ x, y ] ) => inside( x, y ) );

	} ).filter( line => line.length > 1 );
	const plan = planWires( { lines: strung.map( line => [ 0, line.flatMap( ( [ x, y ] ) => [ r( x * 10 ), r( y * 10 ) ] ) ] ) }, spots.map( ( [ x, y ] ) => [ r( x * 10 ), r( y * 10 ) ] ) );
	const poles = [], at = new Map();
	for ( const [ e10, n10, style ] of [ ...spots.map( ( [ x, y, s ] ) => [ r( x * 10 ), r( y * 10 ), s ] ), ...plan.unmapped.map( ( [ e, n ] ) => [ e, n, most ] ) ] ) {

		const k = key( e10, n10 );
		if ( at.has( k ) || poles.length >= MOST * 4 ) continue;
		// (The map's a metre or two out, and so are the kerbs: off the carriageway to whichever side's nearer.)
		const x = e10 / 10, y = n10 / 10, turn = plan.turn( e10, n10 ) ?? 0;
		let to = null;
		for ( const d of [ 0, 0.8, 1.6, 2.4 ] ) { for ( let i = 0; i < ( d ? 8 : 1 ) && ! to; i ++ ) { const q = [ x + Math.sin( i * Math.PI / 4 ) * d, y + Math.cos( i * Math.PI / 4 ) * d ]; if ( free( ...q ) ) to = q; } if ( to ) break; }
		if ( ! to ) continue;
		at.set( k, poles.length / 4 );
		poles.push( r( to[ 0 ] * 10 ), r( to[ 1 ] * 10 ), r( turn * 100 ), style );

	}
	const spans = [];
	for ( const [ ae, an, , , be, bn ] of plan.spans ) { const a = at.get( key( r( ae * 10 ), r( an * 10 ) ) ), b = at.get( key( r( be * 10 ), r( bn * 10 ) ) ); if ( a !== undefined && b !== undefined && a !== b ) spans.push( a, b ); }
	return poles.length ? { poles, spans } : null;

}
