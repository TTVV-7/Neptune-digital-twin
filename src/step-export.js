// STEP (ISO 10303-21, AP214) of solids, for CAD (SolidWorks, Inventor, Fusion, FreeCAD, Rhino):
// each a faceted B-rep, its flat faces whole (the triangles of one face of the solid joined into one
// polygon, with its holes), in millimetres or inches, east, north and up from the site point (or on
// the survey grid). No scene and no DOM: the editor (solids.js) and the tests use it.
//
// A body: { name, mesh: { numProp, vertProperties, triVerts } } in metres (Manifold's getMesh()),
// east, north and up.

const UNITS = {
	mm: { scale: 1000, unit: 'mm' },
	in: { scale: 1 / 0.0254, unit: 'in' },
};

// A solid's faces: [ { normal, loops: [ [ vertex index ] ] } ], the outer loop first. Triangles of
// one face (on one plane, sharing edges) joined: the edges they don't share are its outline.
export function facesOf( mesh ) {

	const { numProp, vertProperties: vp, triVerts: tv } = mesh;
	const count = tv.length / 3;
	const p = i => [ vp[ i * numProp ], vp[ i * numProp + 1 ], vp[ i * numProp + 2 ] ];
	const normalOf = ( a, b, c ) => {

		const [ A, B, C ] = [ p( a ), p( b ), p( c ) ];
		const u = [ B[ 0 ] - A[ 0 ], B[ 1 ] - A[ 1 ], B[ 2 ] - A[ 2 ] ], v = [ C[ 0 ] - A[ 0 ], C[ 1 ] - A[ 1 ], C[ 2 ] - A[ 2 ] ];
		const n = [ u[ 1 ] * v[ 2 ] - u[ 2 ] * v[ 1 ], u[ 2 ] * v[ 0 ] - u[ 0 ] * v[ 2 ], u[ 0 ] * v[ 1 ] - u[ 1 ] * v[ 0 ] ];
		const l = Math.hypot( ...n );
		return l > 0 ? n.map( c => c / l ) : null;

	};
	// Grouped by plane (its normal and where it is along it), then into patches that share edges: each
	// patch one face.
	const planes = new Map();
	for ( let t = 0; t < count; t ++ ) {

		const [ a, b, c ] = [ tv[ t * 3 ], tv[ t * 3 + 1 ], tv[ t * 3 + 2 ] ];
		const n = normalOf( a, b, c );
		if ( ! n ) continue;
		const A = p( a );
		const d = n[ 0 ] * A[ 0 ] + n[ 1 ] * A[ 1 ] + n[ 2 ] * A[ 2 ];
		const key = `${ n.map( v => Math.round( v * 1e5 ) ).join( ',' ) }|${ Math.round( d * 1e5 ) }`;
		if ( ! planes.has( key ) ) planes.set( key, { normal: n, tris: [] } );
		planes.get( key ).tris.push( [ a, b, c ] );

	}

	const groups = [];
	for ( const { normal, tris } of planes.values() ) {

		const parent = tris.map( ( _, i ) => i );
		const find = i => parent[ i ] === i ? i : ( parent[ i ] = find( parent[ i ] ) );
		const byEdge = new Map();
		tris.forEach( ( [ a, b, c ], i ) => {

			for ( const [ x, y ] of [ [ a, b ], [ b, c ], [ c, a ] ] ) {

				const key = x < y ? `${ x },${ y }` : `${ y },${ x }`;
				if ( byEdge.has( key ) ) parent[ find( i ) ] = find( byEdge.get( key ) );
				else byEdge.set( key, i );

			}

		} );
		const patches = new Map();
		tris.forEach( ( tri, i ) => {

			const root = find( i );
			if ( ! patches.has( root ) ) patches.set( root, [] );
			patches.get( root ).push( tri );

		} );
		for ( const patch of patches.values() ) groups.push( { normal, tris: patch } );

	}

	const faces = [];
	for ( const { normal, tris } of groups ) {

		const loops = loopsOf( tris );
		if ( ! loops ) {

			// (Couldn't be joined: its triangles each a face of their own.)
			for ( const tri of tris ) faces.push( { normal, loops: [ tri ] } );
			continue;

		}

		// The outer loop first: the largest, measured across the face's plane.
		const area = loop => {

			let s = [ 0, 0, 0 ];
			for ( let i = 0; i < loop.length; i ++ ) {

				const [ a, b ] = [ p( loop[ i ] ), p( loop[ ( i + 1 ) % loop.length ] ) ];
				s = [ s[ 0 ] + a[ 1 ] * b[ 2 ] - a[ 2 ] * b[ 1 ], s[ 1 ] + a[ 2 ] * b[ 0 ] - a[ 0 ] * b[ 2 ], s[ 2 ] + a[ 0 ] * b[ 1 ] - a[ 1 ] * b[ 0 ] ];

			}

			return Math.abs( s[ 0 ] * normal[ 0 ] + s[ 1 ] * normal[ 1 ] + s[ 2 ] * normal[ 2 ] );

		};
		loops.sort( ( x, y ) => area( y ) - area( x ) );
		faces.push( { normal, loops } );

	}

	return faces;

}

// The outline loops of a patch of triangles (each [ a, b, c ], wound one way): its edges that no
// other triangle of it has backwards, chained. null if they don't chain (a pinched patch).
function loopsOf( tris ) {

	const directed = new Set();
	for ( const [ a, b, c ] of tris ) for ( const [ x, y ] of [ [ a, b ], [ b, c ], [ c, a ] ] ) directed.add( `${ x },${ y }` );
	const next = new Map();
	for ( const [ a, b, c ] of tris ) for ( const [ x, y ] of [ [ a, b ], [ b, c ], [ c, a ] ] ) {

		if ( directed.has( `${ y },${ x }` ) ) continue;
		if ( next.has( x ) ) return null;
		next.set( x, y );

	}

	const loops = [];
	const seen = new Set();
	for ( const start of next.keys() ) {

		if ( seen.has( start ) ) continue;
		const loop = [];
		let at = start;
		while ( ! seen.has( at ) ) {

			seen.add( at );
			loop.push( at );
			at = next.get( at );
			if ( at === undefined ) return null;

		}

		if ( at !== start || loop.length < 3 ) return null;
		loops.push( loop );

	}

	return loops.length ? loops : null;

}

const real = v => {

	const s = ( Math.abs( v ) < 1e-12 ? 0 : v ).toPrecision( 12 );
	const n = String( Number( s ) );
	return n.includes( '.' ) || n.includes( 'e' ) ? n.replace( 'e', 'E' ).replace( /^(-?\d+)E/, '$1.E' ) : `${ n }.`;

};
const text = s => `'${ String( s ?? '' ).replace( /[^\x20-\x7e]/g, '?' ).replace( /\\/g, '\\\\' ).replace( /'/g, '\'\'' ) }'`;

// The STEP file of bodies: { name, mesh } as above. { name (the product), units: 'mm' | 'in', at
// ( x, y, z ) -> [ x, y, z ] metres (the survey grid, else as they are), date (an ISO string) }.
export function stepOf( bodies, { name = 'World Drive Build', units = 'mm', at = ( x, y, z ) => [ x, y, z ], date = new Date().toISOString().slice( 0, 19 ) } = {} ) {

	const { scale } = UNITS[ units ] ?? UNITS.mm;
	const lines = [];
	let n = 0;
	const add = body => {

		n += 1;
		lines.push( `#${ n }=${ body };` );
		return `#${ n }`;

	};
	const dir = v => add( `DIRECTION('',(${ v.map( real ).join( ',' ) }))` );

	// Units and the context everything is in.
	const mm = add( '( LENGTH_UNIT() NAMED_UNIT(*) SI_UNIT(.MILLI.,.METRE.) )' );
	let length = mm;
	if ( units === 'in' ) {

		const dims = add( 'DIMENSIONAL_EXPONENTS(1.,0.,0.,0.,0.,0.,0.)' );
		const inch = add( `LENGTH_MEASURE_WITH_UNIT(LENGTH_MEASURE(25.4),${ mm })` );
		length = add( `( CONVERSION_BASED_UNIT('INCH',${ inch }) LENGTH_UNIT() NAMED_UNIT(${ dims }) )` );

	}

	const angle = add( '( NAMED_UNIT(*) PLANE_ANGLE_UNIT() SI_UNIT($,.RADIAN.) )' );
	const solidAngle = add( '( NAMED_UNIT(*) SI_UNIT($,.STERADIAN.) SOLID_ANGLE_UNIT() )' );
	const uncertainty = add( `UNCERTAINTY_MEASURE_WITH_UNIT(LENGTH_MEASURE(${ real( units === 'in' ? 1e-4 : 1e-3 ) }),${ length },'distance_accuracy_value','confusion accuracy')` );
	const context = add( `( GEOMETRIC_REPRESENTATION_CONTEXT(3) GLOBAL_UNCERTAINTY_ASSIGNED_CONTEXT((${ uncertainty })) GLOBAL_UNIT_ASSIGNED_CONTEXT((${ length },${ angle },${ solidAngle })) REPRESENTATION_CONTEXT('Context #1','3D Context with UNIT and UNCERTAINTY') )` );

	const origin = add( 'CARTESIAN_POINT(\'\',(0.,0.,0.))' );
	const world = add( `AXIS2_PLACEMENT_3D('',${ origin },${ dir( [ 0, 0, 1 ] ) },${ dir( [ 1, 0, 0 ] ) })` );
	const breps = [];
	for ( const body of bodies ) {

		const { mesh } = body;
		const points = new Map();
		const point = i => {

			if ( ! points.has( i ) ) {

				const k = i * mesh.numProp;
				const xyz = at( mesh.vertProperties[ k ], mesh.vertProperties[ k + 1 ], mesh.vertProperties[ k + 2 ] ).map( v => v * scale );
				points.set( i, { ref: add( `CARTESIAN_POINT('',(${ xyz.map( real ).join( ',' ) }))` ), xyz } );

			}

			return points.get( i );

		};
		const faces = [];
		for ( const face of facesOf( mesh ) ) {

			const bounds = face.loops.map( ( loop, i ) => {

				const poly = add( `POLY_LOOP('',(${ loop.map( v => point( v ).ref ).join( ',' ) }))` );
				return add( `${ i === 0 ? 'FACE_OUTER_BOUND' : 'FACE_BOUND' }('',${ poly },.T.)` );

			} );
			const [ a, b ] = face.loops[ 0 ].map( v => point( v ).xyz );
			const edge = [ b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ], b[ 2 ] - a[ 2 ] ];
			const len = Math.hypot( ...edge ) || 1;
			// (Its normal as placed: a grid's turn moves it with the points.)
			const normal = placedNormal( face.normal, mesh, face.loops[ 0 ], at );
			const axis = add( `AXIS2_PLACEMENT_3D('',${ point( face.loops[ 0 ][ 0 ] ).ref },${ dir( normal ) },${ dir( edge.map( c => c / len ) ) })` );
			const plane = add( `PLANE('',${ axis })` );
			faces.push( add( `FACE_SURFACE('',(${ bounds.join( ',' ) }),${ plane },.T.)` ) );

		}

		const shell = add( `CLOSED_SHELL('',(${ faces.join( ',' ) }))` );
		breps.push( add( `FACETED_BREP(${ text( body.name ) },${ shell })` ) );

	}

	const shape = add( `FACETED_BREP_SHAPE_REPRESENTATION(${ text( name ) },(${ [ ...breps, world ].join( ',' ) }),${ context })` );
	const app = add( 'APPLICATION_CONTEXT(\'core data for automotive mechanical design processes\')' );
	add( `APPLICATION_PROTOCOL_DEFINITION('international standard','automotive_design',2000,${ app })` );
	const productContext = add( `PRODUCT_CONTEXT('',${ app },'mechanical')` );
	const product = add( `PRODUCT(${ text( name ) },${ text( name ) },'',(${ productContext }))` );
	const formation = add( `PRODUCT_DEFINITION_FORMATION('','',${ product })` );
	const definitionContext = add( `PRODUCT_DEFINITION_CONTEXT('part definition',${ app },'design')` );
	const definition = add( `PRODUCT_DEFINITION('design','',${ formation },${ definitionContext })` );
	const definitionShape = add( `PRODUCT_DEFINITION_SHAPE('','',${ definition })` );
	add( `SHAPE_DEFINITION_REPRESENTATION(${ definitionShape },${ shape })` );

	return [
		'ISO-10303-21;',
		'HEADER;',
		`FILE_DESCRIPTION(('World Drive Build solids'),'2;1');`,
		`FILE_NAME(${ text( name ) },${ text( date ) },(''),(''),'World Drive Build','World Drive Build','');`,
		`FILE_SCHEMA(('AUTOMOTIVE_DESIGN { 1 0 10303 214 1 1 1 1 }'));`,
		'ENDSEC;',
		'DATA;',
		...lines,
		'ENDSEC;',
		'END-ISO-10303-21;',
		'',
	].join( '\n' );

}

// A face's normal once its points are placed (on a grid that turns them a little), from its outline.
function placedNormal( normal, mesh, loop, at ) {

	const p = i => at( mesh.vertProperties[ i * mesh.numProp ], mesh.vertProperties[ i * mesh.numProp + 1 ], mesh.vertProperties[ i * mesh.numProp + 2 ] );
	let s = [ 0, 0, 0 ];
	for ( let i = 0; i < loop.length; i ++ ) {

		const [ a, b ] = [ p( loop[ i ] ), p( loop[ ( i + 1 ) % loop.length ] ) ];
		s = [ s[ 0 ] + ( a[ 1 ] - b[ 1 ] ) * ( a[ 2 ] + b[ 2 ] ), s[ 1 ] + ( a[ 2 ] - b[ 2 ] ) * ( a[ 0 ] + b[ 0 ] ), s[ 2 ] + ( a[ 0 ] - b[ 0 ] ) * ( a[ 1 ] + b[ 1 ] ) ];

	}

	const l = Math.hypot( ...s );
	return l > 0 ? s.map( c => c / l ) : normal;

}
