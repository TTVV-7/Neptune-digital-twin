// Stadiums and grandstands from the open map, which has each as a plain outline, often with the pitch under it: rows of seats set out
// between the pitch and the outline's far side, for stands.js to build. All in metres, east and north.

import { groundsTest } from './grounds-plan.js';
import { boxRound } from './sports-plan.js';

const FIELDS = /^(soccer|field|rugby|american_football|baseball|softball|cricket|track|field_hockey|gaelic_games|australian_football|multi|canadian_football|lacrosse|rugby_union)$/;
const area2 = ring => { let sum = 0; for ( let i = 0, j = ring.length - 1; i < ring.length; j = i ++ ) sum += ring[ j ][ 0 ] * ring[ i ][ 1 ] - ring[ i ][ 0 ] * ring[ j ][ 1 ]; return sum / 2; };
const inside = ( ring, x, y ) => { let is = false; for ( let i = 0, j = ring.length - 1; i < ring.length; j = i ++ ) if ( ring[ i ][ 1 ] > y !== ring[ j ][ 1 ] > y && x < ( ring[ j ][ 0 ] - ring[ i ][ 0 ] ) * ( y - ring[ i ][ 1 ] ) / ( ring[ j ][ 1 ] - ring[ i ][ 1 ] ) + ring[ i ][ 0 ] ) is = ! is; return is; };
const clamp = ( v, a, b ) => Math.max( a, Math.min( b, v ) );

// Where a line from (x, y) goes in and out of an outline: how far along, in order.
function crossings( ring, x, y, dx, dy ) {

	const out = [];
	for ( let i = 0, j = ring.length - 1; i < ring.length; j = i ++ ) {

		const ax = ring[ j ][ 0 ] - x, ay = ring[ j ][ 1 ] - y, bx = ring[ i ][ 0 ] - x, by = ring[ i ][ 1 ] - y, a = ax * dy - ay * dx, b = bx * dy - by * dx;
		if ( a > 0 === b > 0 ) continue;
		const t = a / ( a - b );
		out.push( ( ax + ( bx - ax ) * t ) * dx + ( ay + ( by - ay ) * t ) * dy );

	}

	return out.sort( ( a, b ) => a - b );

}

const pitchOf = ( [ x, y, long, wide, turn, sport ] ) => ( { x: x / 10, y: y / 10, long, wide, dx: Math.sin( turn / 100 ), dy: Math.cos( turn / 100 ), sport } );
// How far a spot is from a pitch's edge.
const offPitch = ( f, x, y ) => Math.hypot( Math.max( 0, Math.abs( ( x - f.x ) * f.dx + ( y - f.y ) * f.dy ) - f.long ), Math.max( 0, Math.abs( ( x - f.x ) * f.dy - ( y - f.y ) * f.dx ) - f.wide ) );

const SECTION = 9, AISLE = 1.3;
// Blocks of seats and the stairs between, along something `long` m: [ from, to, whether it's stairs ], as shares of it.
function blocks( long ) {

	const n = Math.max( 1, Math.round( ( long - AISLE ) / ( SECTION + AISLE ) ) ), aisle = n > 1 || long > 8 ? Math.min( AISLE, long * 0.12 ) : 0, seat = ( long - aisle * ( n + 1 ) ) / n, out = [];
	let at = 0;
	for ( let i = 0; i <= n; i ++ ) { if ( aisle ) { out.push( [ at / long, ( at + aisle ) / long, 1 ] ); at += aisle; } if ( i < n ) { out.push( [ at / long, ( at + seat ) / long, 0 ] ); at += seat; } }
	return out;

}

// How high it goes, and its roof. (`high`: the map's own height for it, roof and all.)
function rise( depth, high, roofed ) {

	const seats = high ? high - ( roofed ? 5 : 1 ) : 1 + depth * 0.52;
	return clamp( seats, 1.2 + depth * 0.3, 1.2 + depth * 0.72 );

}

// Seats all round, seen from the pitch's middle: what's outside a rounded box round the pitch, or an outline that only goes part of the way.
function bowl( ring, f, high, zone ) {

	const track = f.sport === 'track', gap = track ? 5 : /ball$/.test( f.sport ) && f.sport !== 'american_football' ? 5 : 8, a = f.long + gap, b = f.wide + gap, n = track ? 2.6 : 8, middle = inside( ring, f.x, f.y );
	const STEPS = 720, inner = [], along = [ 0 ];
	for ( let i = 0; i <= STEPS; i ++ ) {

		const t = i / STEPS * Math.PI * 2, c = Math.cos( t ), s = Math.sin( t ), r = 1 / Math.pow( Math.pow( Math.abs( c / a ), n ) + Math.pow( Math.abs( s / b ), n ), 1 / n );
		// (Along the pitch: c; to the right of that: s.)
		const dx = f.dx * c + f.dy * s, dy = f.dy * c - f.dx * s, cuts = crossings( ring, f.x, f.y, dx, dy ).filter( d => d > 0 );
		// (Inside its outline: out to where that ends. Outside: the first of it that's met beyond the grass.)
		let from = r, to = 0;
		if ( middle ) to = cuts[ 0 ] ?? 0; else for ( let k = 0; k + 1 < cuts.length; k += 2 ) if ( cuts[ k + 1 ] > r * 0.98 + 4 ) { from = Math.max( r * 0.9, cuts[ k ] ); to = cuts[ k + 1 ]; break; }
		inner.push( [ dx, dy, from, to - from > 4 ? to : 0 ] );
		if ( i ) { const p = inner[ i - 1 ], q = inner[ i ], m = p[ 3 ] && q[ 3 ] ? 0.5 : 0; along.push( along[ i - 1 ] + Math.hypot( q[ 0 ] * ( q[ 2 ] + ( q[ 3 ] - q[ 2 ] ) * m ) - p[ 0 ] * ( p[ 2 ] + ( p[ 3 ] - p[ 2 ] ) * m ), q[ 1 ] * ( q[ 2 ] + ( q[ 3 ] - q[ 2 ] ) * m ) - p[ 1 ] * ( p[ 2 ] + ( p[ 3 ] - p[ 2 ] ) * m ) ) ); }

	}

	const spot = share => { const want = share * along[ STEPS ]; let i = 1; while ( i < STEPS && along[ i ] < want ) i ++; const k = ( want - along[ i - 1 ] ) / ( along[ i ] - along[ i - 1 ] || 1 ), p = inner[ i - 1 ], q = inner[ i ]; if ( ! p[ 3 ] || ! q[ 3 ] ) return null; const mix = j => p[ j ] + ( q[ j ] - p[ j ] ) * k, from = mix( 2 ), to = mix( 3 ); return [ f.x + mix( 0 ) * from, f.y + mix( 1 ) * from, f.x + mix( 0 ) * to, f.y + mix( 1 ) * to, to - from ]; };
	const cuts = blocks( along[ STEPS ] ).slice( 0, - 1 ), last = cuts.at( - 1 )[ 1 ], columns = [];
	let sum = 0, seen = 0, short = Infinity, most = 0;
	for ( const [ p, q, stairs ] of cuts ) {

		const l = spot( p / last ), r = spot( Math.min( 1, q / last ) );
		if ( ! l || ! r ) { columns.push( null ); continue; }
		const deep = ( l[ 4 ] + r[ 4 ] ) / 2;
		seen ++; sum += deep; short = Math.min( short, deep ); most = Math.max( most, deep );
		columns.push( [ ...l.slice( 0, 4 ), ...r.slice( 0, 4 ), stairs ] );

	}

	if ( seen < 6 ) return null;
	const depth = sum / seen, roofed = zone.roofs && ! /ball$/.test( f.sport ) && f.sport !== 'cricket' && depth > 9;
	return { columns, depth, high: rise( depth, high, roofed ), roof: roofed ? track ? 0.55 : 0.8 : 0, round: columns.every( Boolean ) };

}

// One stand along a side of the pitch: seats from the edge that faces it back to the other.
function stand( ring, f, high, zone ) {

	const box = boxRound( ring );
	if ( ! box ) return null;
	// (Across it: its short way, or the way to the pitch where it's near square; from the pitch outwards.)
	let u = box.dir, w = box.long, d = box.wide;
	const toward = ( [ x, y ] ) => { const px = ( box.x - f.x ), py = ( box.y - f.y ), l = Math.hypot( px, py ) || 1; return Math.abs( px * y - py * x ) / l; };
	if ( box.long < box.wide * 1.6 && toward( [ u[ 1 ], - u[ 0 ] ] ) > toward( u ) + 0.2 ) { u = [ u[ 1 ], - u[ 0 ] ]; [ w, d ] = [ d, w ]; }
	const near = [ [ u[ 1 ], - u[ 0 ] ], [ - u[ 1 ], u[ 0 ] ] ].sort( ( p, q ) => offPitch( f, box.x + q[ 0 ] * d, box.y + q[ 1 ] * d ) - offPitch( f, box.x + p[ 0 ] * d, box.y + p[ 1 ] * d ) )[ 0 ];
	// (`near` points away from the pitch; `along` to its right, seen from there: the seats go round as a bowl's do.)
	const along = [ near[ 1 ], - near[ 0 ] ], ox = box.x - near[ 0 ] * ( d + 1 ), oy = box.y - near[ 1 ] * ( d + 1 );
	const at = s => { const v = clamp( s * 2 - 1, - 0.995, 0.995 ) * w, x = ox + along[ 0 ] * v, y = oy + along[ 1 ] * v, c = crossings( ring, x, y, near[ 0 ], near[ 1 ] ); if ( c.length < 2 ) return null; const p = c[ 0 ], q = c.at( - 1 ); return q - p < 1.5 ? null : [ x + near[ 0 ] * p, y + near[ 1 ] * p, x + near[ 0 ] * q, y + near[ 1 ] * q, q - p ]; };
	let sum = 0, seen = 0;
	const columns = blocks( w * 2 ).map( ( [ p, q, stairs ] ) => { const l = at( p ), r = at( q ); if ( ! l || ! r ) return null; sum += ( l[ 4 ] + r[ 4 ] ) / 2; seen ++; return [ ...l.slice( 0, 4 ), ...r.slice( 0, 4 ), stairs ]; } );
	if ( ! seen ) return null;
	const depth = sum / seen, roofed = depth > 7 && zone.stands;
	return { columns, depth, high: rise( depth, high, roofed ), roof: roofed ? 0.95 : 0, round: false };

}

// Seats' colours: a club's own, one for the whole ground.
const SEATS = [ 0x2456a6, 0xb3282d, 0x1f7a4d, 0x46586f, 0x2456a6, 0xb3282d, 0xd9a21b, 0x7d8791, 0x5b2d82, 0xc75a1c ];
// (Grounds whose seats everyone knows: latitude, longitude, colour.)
const KNOWN_SEATS = [
	[ 53.4308, - 2.9608, 0xb51f2a ], [ 53.4388, - 2.9664, 0x1f4fa8 ], [ 53.4631, - 2.2913, 0xb51f2a ], [ 53.4831, - 2.2004, 0x6fa9d8 ], [ 51.5549, - 0.1084, 0xb51f2a ], [ 51.4817, - 0.191, 0x1f4fa8 ],
	[ 51.6043, - 0.0662, 0x24304a ], [ 54.9756, - 1.6217, 0x3c4046 ], [ 52.5091, - 1.8848, 0x7a2338 ], [ 53.7778, - 1.5721, 0x2a5cb0 ], [ 55.8497, - 4.2055, 0x1f7a4d ], [ 55.8532, - 4.3093, 0x1f4fa8 ],
	[ 41.3809, 2.1228, 0x23408e ], [ 40.453, - 3.6883, 0x2a4f9e ], [ 51.4926, 7.4519, 0xe0b81e ], [ 60.3668, 5.3576, 0xb3282d ], [ 52.3143, 4.9419, 0xb3282d ], [ 38.7527, - 9.1847, 0xb3282d ], [ 41.1618, - 8.5839, 0x2456a6 ],
	[ 38.7612, - 9.1608, 0x1f7a4d ], [ 42.2658, - 83.7487, 0x24407a ], [ 40.0017, - 83.0197, 0xa8242c ], [ 44.5013, - 88.0622, 0x2a5a3c ], [ 39.0489, - 94.4839, 0xb3282d ], [ - 33.4644, - 70.6106, 0xb3282d ],
];
/** Where stands have roofs: not over most of North America's, or a warm country's bowls. */
export function standZone( lat, lon ) {

	const america = lon < - 52 && lat > 15, europe = lat > 35 && lon > - 12 && lon < 60, east = lat > 20 && lon > 95 && lon < 150;
	// (`seats`: the colour of the ground x, y metres east and north of here, if it's a known one.)
	const known = KNOWN_SEATS.map( ( [ la, lo, rgb ] ) => [ ( lo - lon ) * 111320 * Math.cos( lat * Math.PI / 180 ), ( la - lat ) * 110900, rgb ] ).filter( ( [ x, y ] ) => Math.hypot( x, y ) < 9000 );
	return { roofs: europe || east, stands: ! america, seats: ( x, y ) => known.find( k => Math.hypot( k[ 0 ] - x, k[ 1 ] - y ) < 300 )?.[ 2 ] };

}

/**
 * @param shapes the map's buildings: [ { ring, id, kind, high, parted, dome } ]
 * @param pitches planSports' pitches
 * @return [ { index (in shapes), ring, columns: [ [ front left x, y, back left x, y, front right x, y, back right x, y, stairs ] or null ], high, roof (share of its depth), round, colour, middle: [ x, y ] } ]
 */
export function planStands( shapes, pitches, zone ) {

	const fields = ( pitches ?? [] ).map( pitchOf ).filter( f => FIELDS.test( f.sport ) && f.long > 22 && f.wide > 14 ), out = [];
	if ( ! fields.length ) return out;
	shapes.forEach( ( { ring, id = 0, kind = '', high = null, dome = false }, index ) => {

		const named = /^(stadium|grandstand|bleachers)$/.test( kind ), area = Math.abs( area2( ring ) );
		if ( dome || area < 60 || ! named && ( kind || area < 9000 ) ) return;
		let x = 0, y = 0;
		for ( const q of ring ) { x += q[ 0 ] / ring.length; y += q[ 1 ] / ring.length; }
		// (The biggest pitch it goes round, a running track before the grass in it; or the nearest by its side.)
		const around = fields.filter( f => f.long > 40 && Math.hypot( f.x - x, f.y - y ) < 120 && inside( ring, f.x, f.y ) && area > f.long * f.wide * 4 * 1.25 ).sort( ( p, q ) => q.long * q.wide - p.long * p.wide )[ 0 ];
		let made = null, field = around, round = !! around;
		if ( around ) made = bowl( ring, around, high, zone );
		else if ( named ) {

			const off = f => Math.min( ...ring.map( ( q, i ) => { const r = ring[ ( i + 1 ) % ring.length ]; return Math.min( offPitch( f, ...q ), offPitch( f, ( q[ 0 ] + r[ 0 ] ) / 2, ( q[ 1 ] + r[ 1 ] ) / 2 ) ); } ) );
			const next = fields.filter( f => Math.hypot( f.x - x, f.y - y ) < 220 ).map( f => [ off( f ), f ] ).filter( ( [ d ] ) => d < 24 ).sort( ( p, q ) => p[ 0 ] - q[ 0 ] || q[ 1 ].long - p[ 1 ].long )[ 0 ];
			if ( ! next ) return;
			field = next[ 1 ];
			// (A horseshoe goes three sides round its pitch.)
			const box = boxRound( ring ), hollow = box ? area / ( box.long * box.wide * 4 ) : 1;
			made = field.long > 40 && hollow < 0.62 && Math.abs( ( field.x - box.x ) * box.dir[ 0 ] + ( field.y - box.y ) * box.dir[ 1 ] ) < box.long && Math.abs( ( field.x - box.x ) * box.dir[ 1 ] - ( field.y - box.y ) * box.dir[ 0 ] ) < box.wide ? ( round = true, bowl( ring, field, high, zone ) ) : area < 16000 ? stand( ring, field, high, zone ) : null;

		}

		if ( ! made ) return;
		// (One colour round one pitch.)
		const pick = Math.abs( Math.round( field.x * 7 + field.y * 13 ) );
		out.push( { index, ring, ...made, colour: zone.seats?.( field.x, field.y ) ?? SEATS[ pick % SEATS.length ], id, middle: [ field.x, field.y ], ground: round ? [ field.x, field.y ] : null } );

	} );
	return out;

}

/** Whether a spot is in a ground: on its stands, or on the grass a long row of seats goes round. No trees, benches or deer there. */
export function standsTest( stands ) {

	const inner = ( stands?.list ?? [] ).map( one => one.columns.filter( Boolean ) ).filter( list => list.length > 14 ).map( list => list.flatMap( c => [ c[ 0 ], c[ 1 ], c[ 4 ], c[ 5 ] ] ) );
	return groundsTest( stands && { rings: [ ...stands.rings ?? [], ...inner ] } );

}
