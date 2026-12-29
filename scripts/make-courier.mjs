// The daily courier race's courses (/courier/, docs/world-drive.md): a few blocks each, cut out of City Drive's own
// Vancouver, into drive/public/courier/<id>.json (streets, buildings, the route ridden and its lights), and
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

	// The route: along the cars' streets from one corner through each drop-off, far apart, the shortest way (and not
	// straight back the way it came). The rider keeps to it: the game is the traffic on it, not finding the way.
	const reach = new Map();
	for ( const edge of net.edges ) {

		if ( edge.highway || ! inside( edge.a.e, edge.a.n ) || ! inside( edge.b.e, edge.b.n ) || edge.width < 7 ) continue;
		const { p } = edge.middle, points = [];
		for ( let i = 0; i < p.length; i += 2 ) points.push( [ p[ i ] - cx, p[ i + 1 ] - cy ] );
		const long = points.reduce( ( sum, q, i ) => sum + ( i ? Math.hypot( q[ 0 ] - points[ i - 1 ][ 0 ], q[ 1 ] - points[ i - 1 ][ 1 ] ) : 0 ), 0 );
		for ( const [ from, to, line ] of [ [ edge.a, edge.b, points ], [ edge.b, edge.a, [ ...points ].reverse() ] ] ) {

			if ( ! reach.has( from ) ) reach.set( from, [] );
			reach.get( from ).push( { from, to, edge, line, long, half: Math.min( 6, Math.max( 3.6, edge.width / 2 ) ) } );

		}

	}

	const spot = node => [ node.e - cx, node.n - cy ], apart = ( a, b ) => Math.hypot( a[ 0 ] - b[ 0 ], a[ 1 ] - b[ 1 ] );
	const heading = ( a, b ) => Math.atan2( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] );
	const turnOf = ( x, y ) => Math.abs( Math.atan2( Math.sin( y - x ), Math.cos( y - x ) ) );
	// Shortest ways from a node (arriving by `came`), over ways in rather than nodes, so a turn can be weighed.
	const ways = ( node, came ) => {

		const best = new Map(), open = [ { cost: 0, way: came, node, path: [] } ], out = new Map();
		while ( open.length ) {

			open.sort( ( a, b ) => b.cost - a.cost );
			const at = open.pop();
			if ( ! out.has( at.node ) && at.path.length ) out.set( at.node, at );
			for ( const way of reach.get( at.node ) ?? [] ) {

				const turn = at.way ? turnOf( heading( at.way.line.at( - 2 ), at.way.line.at( - 1 ) ), heading( way.line[ 0 ], way.line[ 1 ] ) ) : 0;
				// (No going back, nor anything near it; a corner costs a little, so it runs down streets.)
				if ( ( at.way && way.edge === at.way.edge ) || turn > 2.1 ) continue;
				const cost = at.cost + way.long + turn * 25;
				if ( cost >= ( best.get( way ) ?? Infinity ) ) continue;
				best.set( way, cost );
				open.push( { cost, way, node: way.to, path: [ ...at.path, way ] } );

			}

		}

		return out;

	};
	const corners = [ ...reach.keys() ].filter( n => reach.get( n ).length >= 3 && Math.abs( n.e - cx ) < WIDE - 30 && Math.abs( n.n - cy ) < TALL - 30 ).sort( ( a, b ) => a.e + a.n - b.e - b.n || a.e - b.e );
	let chosen = null;
	for ( const first of corners.slice( 0, 12 ) ) {

		let node = first, came = null;
		const legs = [], seen = [ spot( first ) ], used = new Set();
		while ( legs.length < 3 && legs.reduce( ( sum, l ) => sum + l.long, 0 ) < 520 ) {

			const found = ways( node, came );
			const options = corners.filter( c => found.has( c ) ).map( c => {

				const way = found.get( c ), long = way.path.reduce( ( sum, w ) => sum + w.long, 0 );
				const again = way.path.reduce( ( sum, w ) => sum + ( used.has( w.edge ) ? w.long : 0 ), 0 );
				return { c, way, long, score: Math.min( ...seen.map( p => apart( p, spot( c ) ) ) ) - again * 2 - Math.abs( long - 270 ) };

			} ).filter( o => o.long > 150 && o.long < 420 ).sort( ( a, b ) => b.score - a.score );
			if ( ! options.length ) break;
			const { c, way, long } = options[ 0 ];
			legs.push( { path: way.path, long } );
			way.path.forEach( w => used.add( w.edge ) );
			seen.push( spot( c ) );
			node = c; came = way.way;

		}

		const long = legs.reduce( ( sum, l ) => sum + l.long, 0 );
		if ( legs.length >= 2 && ( ! chosen || Math.abs( long - 600 ) < Math.abs( chosen.long - 600 ) ) ) chosen = { legs, long };

	}

	if ( ! chosen ) throw new Error( `${ id }: no route` );

	// The legs' lines joined, a point every 2 m, their corners rounded.
	const STEP = 2, rough = [], ends = [], nodesPassed = [];
	let walked = 0, over = 0;
	for ( const leg of chosen.legs ) {

		for ( const way of leg.path ) {

			for ( let i = 1; i < way.line.length; i ++ ) {

				const a = way.line[ i - 1 ], b = way.line[ i ], long = apart( a, b );
				for ( ; over < long; over += STEP ) rough.push( [ a[ 0 ] + ( b[ 0 ] - a[ 0 ] ) * over / long, a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * over / long, way.half ] );
				over -= long;

			}

			walked += way.long;
			nodesPassed.push( { s: walked, node: way.to } );

		}

		ends.push( walked );

	}

	const smooth = rough.map( ( p, i ) => {

		const k = Math.min( 5, i, rough.length - 1 - i ), near = rough.slice( i - k, i + k + 1 );
		return [ 0, 1, 2 ].map( j => near.reduce( ( sum, q ) => sum + q[ j ], 0 ) / near.length );

	} );
	// (Measured along the rounded line, which cuts the corners.)
	const run = [ 0 ];
	for ( let i = 1; i < smooth.length; i ++ ) run.push( run[ i - 1 ] + apart( smooth[ i - 1 ], smooth[ i ] ) );
	const onSmooth = s => run[ Math.min( smooth.length - 1, Math.round( s / STEP ) ) ];
	const total = run.at( - 1 );
	const dropAt = ends.map( ( s, i ) => ( i === ends.length - 1 ? total : onSmooth( s ) ) );
	const pointAt = s => smooth[ Math.max( 0, run.findIndex( r => r >= s - 1e-6 ) ) ];

	// The route's lights: where to stop for each, before the junction.
	const stops = [];
	for ( const passed of nodesPassed ) {

		const { s } = passed, node = net.junctions.find( j => j.control === 'signal' && Math.hypot( j.e - passed.node.e, j.n - passed.node.n ) < 14 );
		if ( ! node ) continue;
		const r = Math.min( 13, Math.max( 6, node.width / 2 + 2 ) ), at = onSmooth( s ) - r;
		if ( at < 30 || at > total - 25 || ( stops.length && at - stops.at( - 1 ).s < 30 ) ) continue;
		stops.push( { s: r1( at ), r: r1( r ) } );

	}

	const [ start, ...drops ] = [ 0, ...dropAt ].map( s => pointAt( s ).slice( 0, 2 ).map( r1 ) );
	list.push( { id, name, size: [ WIDE, TALL ], start, drops } );
	writeFileSync( new URL( `../drive/public/courier/${ id }.json`, import.meta.url ), JSON.stringify( { id, streets, buildings, route: smooth.flat().map( r1 ), marks: dropAt.map( r1 ), stops } ) );
	console.log( id, streets.length, 'streets', buildings.length, 'buildings', stops.length, 'lights', drops.length, 'drops', Math.round( total ), 'm' );

}

writeFileSync( new URL( '../src/drive-app/courier/courses.js', import.meta.url ), `// Made by scripts/make-courier.mjs: don't edit. Metres east and north of each course's middle.
export const COURSES = ${ JSON.stringify( list, null, '\t' ) };
` );
