// Rows of trees (the open map's `tree_row`: an avenue, a canal's bank, a field's edge): where each tree in one stands. A row is of one kind, as it was
// planted: what the map says of it, or else one of the town's own (props.js picks it). Trees the map has one by one stand as they are, and a row they
// already make isn't planted again.

// How far apart (m) a row's trees are: a broadleaf's, a slim conifer's.
const STEP = 8, SLIM = 3.4;
const GENUS = [ [ /platanus|plane|platane/i, 'plane' ], [ /tilia|linden|tilleul|linde\b/i, 'linden' ], [ /quercus|\boak/i, 'oak' ], [ /betula|birch/i, 'birch' ], [ /populus|poplar|peuplier/i, 'aspen' ], [ /prunus|cherry/i, 'cherry' ],
	[ /cupressus|cypress|cypr/i, 'cypress' ], [ /thuja/i, 'cedar' ], [ /picea|spruce|abies/i, 'spruce' ], [ /pinus|\bpine/i, 'pine' ], [ /ginkgo/i, 'ginkgo' ], [ /zelkova/i, 'zelkova' ], [ /acer\b|maple/i, 'maple' ], [ /phoenix|washingtonia|palm/i, 'palm' ] ];
const SMALL = new Set( [ 'cypress', 'cedar', 'spruce' ] );
const hash = text => { let h = 2166136261; for ( let i = 0; i < text.length; i ++ ) h = Math.imul( h ^ text.charCodeAt( i ), 16777619 ); return h >>> 0; };

/** What a row's trees are: a kind of props.js's, or null for the town's own. `south`: in a country of cypresses. */
export function kindOfRow( tags = '', { south = false, cypresses = false } = {} ) {

	const of = name => new RegExp( `"${ name }\\\\?":\\s*\\\\?"([^"\\\\]*)` ).exec( tags )?.[ 1 ] ?? '';
	const said = `${ of( 'genus' ) } ${ of( 'species' ) } ${ of( 'taxon' ) } ${ of( 'genus:en' ) } ${ of( 'species:en' ) }`;
	const known = GENUS.find( ( [ re ] ) => re.test( said ) )?.[ 1 ];
	if ( known ) return known;
	const leaf = of( 'leaf_type' );
	if ( leaf === 'palm' ) return 'palm';
	if ( leaf === 'needleleaved' ) return south ? 'cypress' : 'spruce';
	return ! leaf && cypresses ? 'cypress' : null;

}

/**
 * @param features the map's land: [ type (2 a line), points (m), properties ]
 * @param single the trees the map has one by one, [ e, n, ... ] in dm
 * @param free whether a tree can stand at a spot (m)
 * @returns [ { kind, pick (0..1, which of the town's own it is), at: [ e, n, ... ] in dm } ]
 */
export function planRows( features, { single = [], free = () => true, south = false, cypresses = false } = {} ) {

	const cells = new Map(), key = ( x, y ) => Math.floor( x / 5 ) * 65536 + Math.floor( y / 5 );
	const add = ( x, y ) => { const k = key( x, y ), list = cells.get( k ); if ( list ) list.push( x, y ); else cells.set( k, [ x, y ] ); };
	const near = ( x, y, by ) => { for ( let i = - 5; i <= 5; i += 5 ) for ( let j = - 5; j <= 5; j += 5 ) { const list = cells.get( key( x + i, y + j ) ) ?? []; for ( let k = 0; k < list.length; k += 2 ) if ( Math.hypot( list[ k ] - x, list[ k + 1 ] - y ) < by ) return true; } return false; };
	for ( let i = 0; i + 1 < single.length; i += 2 ) add( single[ i ] / 10, single[ i + 1 ] / 10 );
	const rows = [];
	for ( const [ type, line, p ] of features ) {

		if ( type !== 2 || p.class !== 'tree_row' || line.length < 2 ) continue;
		const kind = kindOfRow( p.source_tags ?? '', { south, cypresses } ), slim = SMALL.has( kind ), step = slim ? SLIM : STEP;
		let long = 0;
		for ( let i = 1; i < line.length; i ++ ) long += Math.hypot( line[ i ][ 0 ] - line[ i - 1 ][ 0 ], line[ i ][ 1 ] - line[ i - 1 ][ 1 ] );
		if ( long < 3 ) continue;
		// (Both its ends have a tree, and the rest are even between them.)
		const gaps = Math.max( 1, Math.round( long / step ) ), gap = long / gaps, at = [];
		for ( let i = 1, d = 0, next = 0; i < line.length; i ++ ) {

			const [ ax, ay ] = line[ i - 1 ], [ bx, by ] = line[ i ], length = Math.hypot( bx - ax, by - ay );
			for ( ; next <= d + length + 1e-6; next += gap ) {

				const t = length ? ( next - d ) / length : 0, x = ax + ( bx - ax ) * t, y = ay + ( by - ay ) * t;
				if ( near( x, y, gap * 0.55 ) || ! free( x, y ) ) continue;
				at.push( Math.round( x * 10 ), Math.round( y * 10 ) );
				add( x, y );

			}
			d += length;

		}
		if ( at.length ) rows.push( { kind, pick: hash( p.id ?? `${ Math.round( line[ 0 ][ 0 ] ) },${ Math.round( line[ 0 ][ 1 ] ) }` ) % 1000 / 1000, at } );

	}
	return rows;

}
