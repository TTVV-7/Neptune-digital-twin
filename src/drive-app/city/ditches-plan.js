// The open map's narrow running water: ditches and drains (ditches.js: still water between two
// banks, with reeds) and creeks (streams.js's rocky beds). Each as [ line (tenths of a metre), width ],
// as scripts/make-streams.py lists a ready-made city's. The wider rivers and canals are place.js's.
// Left out: what's under a street or the ground, what's dry part of the year, and what runs through a landmark.

const WIDTHS = { ditch: 1.4, drain: 1.4, stream: 2.6 };
const STEP = 8;
// (No more of it than this in a square, metres: fen country has more than anyone would see.)
const MOST = 24000;

// (The map's own tags, for what its columns don't say.)
const tagsOf = p => { try { return typeof p.source_tags === 'string' ? JSON.parse( p.source_tags ) : p.source_tags ?? {}; } catch { return {}; } };

// ( waters: base.layers.water; half: the square's half side; free: ( x, y ) => no landmark's model there. )
export function planDitches( waters = [], { half, free = () => true } ) {

	const ditches = [], creeks = [], seen = new Set();
	const inside = ( x, y ) => Math.abs( x ) <= half && Math.abs( y ) <= half && free( x, y );
	let metres = 0;
	// (The nearest the start first, for when there's too much of it.)
	const lines = waters.filter( ( [ type, line, p ] ) => type === 2 && WIDTHS[ p.class ] && line.length > 1 ).map( entry => [ Math.min( ...entry[ 1 ].map( ( [ x, y ] ) => Math.hypot( x, y ) ) ), entry ] ).sort( ( a, b ) => a[ 0 ] - b[ 0 ] );
	for ( const [ , [ , line, p ] ] of lines ) {

		const tags = tagsOf( p );
		if ( p.level < 0 || p.is_intermittent || tags.tunnel && tags.tunnel !== 'no' || tags.intermittent === 'yes' || tags.covered === 'yes' ) continue;
		// (A tile's edge gives a piece twice over.)
		const key = `${ Math.round( line[ 0 ][ 0 ] ) },${ Math.round( line[ 0 ][ 1 ] ) },${ Math.round( line.at( - 1 )[ 0 ] ) },${ Math.round( line.at( - 1 )[ 1 ] ) }`;
		if ( seen.has( key ) ) continue;
		seen.add( key );
		const said = parseFloat( tags.width ), width = said > 0 ? Math.max( 0.8, Math.min( 6, said ) ) : WIDTHS[ p.class ];
		const into = p.class === 'stream' ? creeks : ditches;
		let run = [];
		const done = () => {

			if ( run.length > 1 && metres < MOST ) {

				into.push( [ run.flatMap( ( [ x, y ] ) => [ Math.round( x * 10 ), Math.round( y * 10 ) ] ), width ] );
				metres += run.reduce( ( sum, [ x, y ], i ) => i ? sum + Math.hypot( x - run[ i - 1 ][ 0 ], y - run[ i - 1 ][ 1 ] ) : 0, 0 );

			}

			run = [];

		};

		for ( let i = 1; i < line.length; i ++ ) {

			const [ ax, ay ] = line[ i - 1 ], [ bx, by ] = line[ i ], steps = Math.max( 1, Math.ceil( Math.hypot( bx - ax, by - ay ) / STEP ) );
			for ( let k = i === 1 ? 0 : 1; k <= steps; k ++ ) {

				const x = ax + ( bx - ax ) * k / steps, y = ay + ( by - ay ) * k / steps;
				if ( inside( x, y ) ) run.push( [ x, y ] ); else done();

			}

		}

		done();

	}

	return { ditches, creeks };

}
