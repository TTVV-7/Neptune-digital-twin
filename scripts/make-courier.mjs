// The daily courier race's courses (/courier/, docs/world-drive.md): a few blocks each, cut out of City Drive's own
// Vancouver, into drive/public/courier/<id>.json (streets, buildings, the lanes cars keep to and the lights), and
// the list of them (start and drop-offs, which the Worker checks runs against) into src/drive-app/courier/courses.js.
// Run again after anything that remakes Vancouver: node scripts/make-courier.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { buildNet } from '../src/drive-app/city/roadnet.js';

const read = name => JSON.parse( readFileSync( new URL( `../drive/public/cities/${ name }`, import.meta.url ) ) );
const city = read( 'vancouver.json' ), net = buildNet( city, read( 'vancouver.crossings.json' ) );

// Where each is, [ lat, lon ]: one a day, in turn.
const AREAS = [
	[ 'gastown', 'Gastown', 49.2838, - 123.1083 ],
	[ 'yaletown', 'Yaletown', 49.2758, - 123.1205 ],
	[ 'robson', 'Robson Street', 49.2838, - 123.1225 ],
	[ 'west-end', 'the West End', 49.2852, - 123.1362 ],
	[ 'chinatown', 'Chinatown', 49.2793, - 123.1002 ],
	[ 'granville', 'Granville Street', 49.2806, - 123.1188 ],
	[ 'coal-harbour', 'Coal Harbour', 49.2887, - 123.1225 ],
	[ 'davie', 'Davie Village', 49.2815, - 123.1335 ],
];
const WIDE = 210, TALL = 280;	// half the course's size (m)
const R = 6371008.8, [ lat0, lon0 ] = city.origin;
const r1 = v => Math.round( v * 10 ) / 10;

function segmentDistance( x, y, ax, ay, bx, by ) {

	const dx = bx - ax, dy = by - ay, t = Math.max( 0, Math.min( 1, ( ( x - ax ) * dx + ( y - ay ) * dy ) / ( dx * dx + dy * dy || 1 ) ) );
	return Math.hypot( x - ax - dx * t, y - ay - dy * t );

}

const list = [];
for ( const [ id, name, lat, lon ] of AREAS ) {

	const cx = ( lon - lon0 ) * Math.PI / 180 * R * Math.cos( lat0 * Math.PI / 180 ), cy = ( lat - lat0 ) * Math.PI / 180 * R;
	const inside = ( x, y, more = 0 ) => Math.abs( x - cx ) <= WIDE + more && Math.abs( y - cy ) <= TALL + more;
	const at = ( x, y ) => [ r1( x - cx ), r1( y - cy ) ];

	// Everywhere a bike may ride: every street, lane and path on the ground.
	const streets = [];
	for ( const [ line, width, kind, , , ramp, tunnel, highway ] of city.roads ) {

		if ( tunnel || highway || ramp ) continue;
		const points = [];
		for ( let i = 0; i < line.length; i += 2 ) points.push( [ line[ i ] / 10, line[ i + 1 ] / 10 ] );
		if ( ! points.some( ( p, i ) => i && segmentDistance( cx, cy, ...points[ i - 1 ], ...p ) < Math.hypot( WIDE, TALL ) && ( inside( ...p, 60 ) || inside( ...points[ i - 1 ], 60 ) ) ) ) continue;
		streets.push( { w: r1( Math.max( 3, width ) ), k: kind === 'path' ? 0 : width >= 11 ? 2 : 1, p: points.flatMap( p => at( ...p ) ) } );

	}

	const buildings = [];
	for ( const [ flat, , top, colour ] of city.buildings ) {

		const points = [];
		for ( let i = 0; i < flat.length; i += 2 ) points.push( [ flat[ i ] / 10, flat[ i + 1 ] / 10 ] );
		if ( ! points.some( p => inside( ...p, 30 ) ) ) continue;
		// (A corner every couple of metres is plenty from above.)
		const kept = points.filter( ( p, i ) => ! i || Math.hypot( p[ 0 ] - points[ i - 1 ][ 0 ], p[ 1 ] - points[ i - 1 ][ 1 ] ) > 2 );
		if ( kept.length > 2 ) buildings.push( [ Math.round( ( top ?? 90 ) / 10 ), colour || '#bdb6aa', kept.flatMap( p => at( ...p ) ).map( Math.round ) ] );

	}

	// The cars' streets: the net's stretches, by the nodes at their ends.
	const nodes = [], numbered = new Map(), lights = [];
	const lit = new Map();
	const nodeAt = node => {

		let i = numbered.get( node );
		if ( i === undefined ) { numbered.set( node, i = nodes.length ); nodes.push( at( node.e, node.n ) ); }
		return i;

	};
	const lanes = [];
	for ( const edge of net.edges ) {

		if ( edge.highway || ! inside( edge.a.e, edge.a.n ) || ! inside( edge.b.e, edge.b.n ) ) continue;
		const flat = [], { p } = edge.middle;
		for ( let i = 0; i < p.length; i += 2 ) flat.push( ...at( p[ i ], p[ i + 1 ] ) );
		// (ahead, back: whether cars drive it from a to b, and b to a.)
		lanes.push( { a: nodeAt( edge.a ), b: nodeAt( edge.b ), w: r1( edge.width ), ahead: edge.lanes[ 0 ].length ? 1 : 0, back: edge.lanes[ 1 ].length ? 1 : 0, p: flat } );

	}

	for ( const junction of net.junctions ) {

		if ( junction.control !== 'signal' || ! inside( junction.e, junction.n, - 6 ) ) continue;
		if ( lights.some( o => Math.hypot( o.at[ 0 ] + cx - junction.e, o.at[ 1 ] + cy - junction.n ) < 25 ) ) continue;
		lit.set( junction, lights.length );
		// (axis: the heading, degrees clockwise from north, of the street in the first light group.)
		lights.push( { at: at( junction.e, junction.n ), r: r1( Math.min( 13, Math.max( 6, junction.width / 2 + 2 ) ) ), axis: Math.round( junction.axis * 180 / Math.PI ) } );

	}

	// Drop-offs: street corners far apart, each with both its streets' names, in the biggest connected piece.
	const corners = net.junctions.filter( j => j.approaches.length >= 3 && inside( j.e, j.n ) ).map( j => at( j.e, j.n ) ).filter( ( [ x, y ] ) => Math.abs( x ) < WIDE - 30 && Math.abs( y ) < TALL - 30 );
	const far = ( from, not ) => corners.filter( c => ! not.includes( c ) ).map( c => [ c, Math.min( ...not.map( o => Math.hypot( o[ 0 ] - c[ 0 ], o[ 1 ] - c[ 1 ] ) ) ), Math.hypot( from[ 0 ] - c[ 0 ], from[ 1 ] - c[ 1 ] ) ] ).sort( ( a, b ) => Math.min( b[ 2 ], 330 ) + b[ 1 ] - Math.min( a[ 2 ], 330 ) - a[ 1 ] )[ 0 ][ 0 ];
	const start = corners.reduce( ( best, c ) => ( c[ 0 ] + c[ 1 ] < best[ 0 ] + best[ 1 ] ? c : best ) );
	const route = [ start ];
	while ( route.length < 3 ) route.push( far( route[ route.length - 1 ], route ) );

	list.push( { id, name, size: [ WIDE, TALL ], start: route[ 0 ], drops: route.slice( 1 ) } );
	writeFileSync( new URL( `../drive/public/courier/${ id }.json`, import.meta.url ), JSON.stringify( { id, streets, buildings, lanes, nodes, lights } ) );
	console.log( id, streets.length, 'streets', buildings.length, 'buildings', lanes.length, 'lanes', lights.length, 'lights', Math.round( route.reduce( ( s, p, i ) => s + ( i ? Math.hypot( p[ 0 ] - route[ i - 1 ][ 0 ], p[ 1 ] - route[ i - 1 ][ 1 ] ) : 0 ), 0 ) ), 'm' );

}

writeFileSync( new URL( '../src/drive-app/courier/courses.js', import.meta.url ), `// Made by scripts/make-courier.mjs: don't edit. Metres east and north of each course's middle.
export const COURSES = ${ JSON.stringify( list, null, '\t' ) };
` );
