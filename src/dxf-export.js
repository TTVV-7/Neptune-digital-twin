// A plan as an AutoCAD DXF (R12, ASCII: what every CAD program opens): outlines as polylines, round
// things as circles (and arcs) and names as text, on layers. Pure: the drawing is given as
// { polylines: [ { layer, points: [ [ x, y ] ], closed } ], circles: [ { layer, centre: [ x, y ],
// radius } ], arcs: [ { layer, centre, radius, start, end } ] (degrees anticlockwise from east, as
// AutoCAD draws them, start to end), texts: [ { layer, at: [ x, y ], text, height } ] } in drawing
// units, and layers as
// [ { name, colour (ACI 1-255) } ]. units: 'm' (INSUNITS 6), 'ft' (2) or 'mm' (4).

const INSUNITS = { mm: 4, m: 6, ft: 2, in: 1 };

export function dxfOf( { polylines = [], circles = [], arcs = [], texts = [] }, { layers = [], units = 'm' } = {} ) {

	const out = [];
	const put = ( code, value ) => out.push( String( code ), String( value ) );
	const num = v => {

		const s = ( Math.round( v * 1e6 ) / 1e6 ).toString();
		return s === '-0' ? '0' : s;

	};

	// The layers used, each once (a given colour, else white).
	const colourOf = new Map( layers.map( l => [ l.name, l.colour ] ) );
	const used = [ ...new Set( [ '0', ...polylines, ...circles, ...arcs, ...texts ].map( x => typeof x === 'string' ? x : layerName( x.layer ) ) ) ];
	const all = [ ...polylines.map( p => p.points ).flat(), ...circles.map( c => c.centre ), ...arcs.map( a => a.centre ), ...texts.map( t => t.at ) ];
	// A loop, not Math.min( ...spread ): a traced scan has too many points to spread.
	let [ x0, y0, x1, y1 ] = all.length ? [ Infinity, Infinity, - Infinity, - Infinity ] : [ 0, 0, 0, 0 ];
	for ( const [ x, y ] of all ) {

		if ( x < x0 ) x0 = x;
		if ( y < y0 ) y0 = y;
		if ( x > x1 ) x1 = x;
		if ( y > y1 ) y1 = y;

	}

	put( 0, 'SECTION' ); put( 2, 'HEADER' );
	put( 9, '$ACADVER' ); put( 1, 'AC1009' );
	put( 9, '$INSUNITS' ); put( 70, INSUNITS[ units ] ?? 6 );
	put( 9, '$EXTMIN' ); put( 10, num( x0 ) ); put( 20, num( y0 ) ); put( 30, 0 );
	put( 9, '$EXTMAX' ); put( 10, num( x1 ) ); put( 20, num( y1 ) ); put( 30, 0 );
	put( 0, 'ENDSEC' );

	put( 0, 'SECTION' ); put( 2, 'TABLES' );
	put( 0, 'TABLE' ); put( 2, 'LTYPE' ); put( 70, 1 );
	put( 0, 'LTYPE' ); put( 2, 'CONTINUOUS' ); put( 70, 0 ); put( 3, 'Solid line' ); put( 72, 65 ); put( 73, 0 ); put( 40, 0 );
	put( 0, 'ENDTAB' );
	put( 0, 'TABLE' ); put( 2, 'LAYER' ); put( 70, used.length );
	for ( const name of used ) {

		put( 0, 'LAYER' ); put( 2, name ); put( 70, 0 ); put( 62, colourOf.get( name ) ?? 7 ); put( 6, 'CONTINUOUS' );

	}

	put( 0, 'ENDTAB' );
	put( 0, 'ENDSEC' );

	put( 0, 'SECTION' ); put( 2, 'ENTITIES' );
	for ( const line of polylines ) {

		if ( line.points.length < 2 ) continue;
		put( 0, 'POLYLINE' ); put( 8, layerName( line.layer ) ); put( 66, 1 ); put( 10, 0 ); put( 20, 0 ); put( 30, 0 ); put( 70, line.closed ? 1 : 0 );
		for ( const [ x, y ] of line.points ) {

			put( 0, 'VERTEX' ); put( 8, layerName( line.layer ) ); put( 10, num( x ) ); put( 20, num( y ) ); put( 30, 0 );

		}

		put( 0, 'SEQEND' ); put( 8, layerName( line.layer ) );

	}

	for ( const circle of circles ) {

		if ( ! ( circle.radius > 0 ) ) continue;
		put( 0, 'CIRCLE' ); put( 8, layerName( circle.layer ) ); put( 10, num( circle.centre[ 0 ] ) ); put( 20, num( circle.centre[ 1 ] ) ); put( 30, 0 ); put( 40, num( circle.radius ) );

	}

	for ( const arc of arcs ) {

		if ( ! ( arc.radius > 0 ) ) continue;
		put( 0, 'ARC' ); put( 8, layerName( arc.layer ) ); put( 10, num( arc.centre[ 0 ] ) ); put( 20, num( arc.centre[ 1 ] ) ); put( 30, 0 ); put( 40, num( arc.radius ) ); put( 50, num( arc.start ) ); put( 51, num( arc.end ) );

	}

	for ( const t of texts ) {

		const text = String( t.text ?? '' ).replace( /[\r\n]+/g, ' ' ).trim();
		if ( ! text ) continue;
		// Centred on its point (72 1, 73 2: middle-centre, with the second point the same).
		put( 0, 'TEXT' ); put( 8, layerName( t.layer ) ); put( 10, num( t.at[ 0 ] ) ); put( 20, num( t.at[ 1 ] ) ); put( 30, 0 ); put( 40, num( t.height ?? 0.25 ) ); put( 1, text ); put( 72, 1 ); put( 11, num( t.at[ 0 ] ) ); put( 21, num( t.at[ 1 ] ) ); put( 31, 0 ); put( 73, 2 );

	}

	put( 0, 'ENDSEC' );
	put( 0, 'EOF' );
	return `${ out.join( '\r\n' ) }\r\n`;

}

// A layer name AutoCAD takes: letters, digits, - and _ (others to _), upper case, at most 31.
export function layerName( name ) {

	const clean = String( name ?? '0' ).trim().toUpperCase().replace( /[^A-Z0-9_-]+/g, '_' ).slice( 0, 31 );
	return clean || '0';

}

// What layer an item of a kind goes on, and its colour (ACI).
export const PLAN_LAYERS = {
	concrete: { name: 'CONCRETE', colour: 8 },
	existing: { name: 'EXISTING', colour: 9 },
	excavation: { name: 'EXCAVATION', colour: 30 },
	floor: { name: 'EXCAVATION-FLOOR', colour: 32 },
	trench: { name: 'TRENCH', colour: 30 },
	manhole: { name: 'MANHOLE', colour: 252 },
	flatten: { name: 'GRADING', colour: 4 },
	laydown: { name: 'LAYDOWN', colour: 3 },
	stockpile: { name: 'STOCKPILE', colour: 40 },
	embed: { name: 'ANCHOR-RODS', colour: 1 },
	section: { name: 'SECTIONS', colour: 1 },
	markup: { name: 'MARKUP', colour: 2 },
	equipment: { name: 'EQUIPMENT', colour: 50 },
	text: { name: 'TEXT', colour: 7 },
	other: { name: 'SITE', colour: 7 },
};

const KIND_LAYER = {
	footing: 'concrete', 'concrete-wall': 'concrete', slab: 'concrete', column: 'concrete', extrude: 'concrete',
	'existing-structure': 'existing', excavation: 'excavation', trench: 'trench', manhole: 'manhole',
	'flatten-zone': 'flatten', laydown: 'laydown', stockpile: 'stockpile', embed: 'embed', section: 'section', markup: 'markup',
};

// The plan layer for an item's kind (null: a library model, equipment).
export function planLayerOf( kind, { floor = false } = {} ) {

	if ( floor ) return PLAN_LAYERS.floor;
	if ( ! kind ) return PLAN_LAYERS.equipment;
	return PLAN_LAYERS[ KIND_LAYER[ kind ] ] ?? PLAN_LAYERS.other;

}
