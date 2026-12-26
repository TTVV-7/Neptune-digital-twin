import { BufferGeometry, CylinderGeometry, DoubleSide, Float32BufferAttribute, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial, Color } from 'three';

// Stunt spots: kicker ramps to find and jump, one or so to a neighbourhood, wherever the city has
// room for a run at one: on the grass of a park, on a beach, in a car park, and at the seaward end
// of a pier (that one lands in the water). Each has a beam of light over it to be seen from afar,
// yellow till it's been jumped and green after. Made from what any city's map has, nothing by hand.
// The ramps are solid (they go in the colliders); jumped() says when the car has taken one.

export const LENGTH = 7.5, WIDTH = 4.4;
export const HEIGHT = 2.1;
const STEPS = 7;
// A neighbourhood, m: one spot in each square of the city that has room for one.
const SQUARE = 650;
const RUN = 30, LAND = 38;
const hash = ( a, b ) => { const s = Math.sin( a * 127.1 + b * 311.7 ) * 43758.5453; return s - Math.floor( s ); };

// The ramp's own shape: a curve up to its lip (x across, y up, z along), its sides and its back.
export function rampShape( light = 0xffc21a, dark = 0x2b2f36 ) {

	const position = [], color = [];
	const quad = ( a, b, c, d, hex ) => {

		const tint = new Color( hex );
		for ( const v of [ a, b, c, a, c, d ] ) position.push( ...v ), color.push( tint.r, tint.g, tint.b );

	};

	const rise = t => HEIGHT * t * t;
	const w = WIDTH / 2;
	for ( let i = 0; i < STEPS; i ++ ) {

		const t0 = i / STEPS, t1 = ( i + 1 ) / STEPS, z0 = t0 * LENGTH, z1 = t1 * LENGTH, y0 = rise( t0 ), y1 = rise( t1 );
		// (Stripes up it: yellow and dark, as a works ramp.)
		quad( [ - w, y0, z0 ], [ w, y0, z0 ], [ w, y1, z1 ], [ - w, y1, z1 ], i % 2 ? dark : light );
		for ( const s of [ - 1, 1 ] ) quad( [ s * w, - 0.6, z0 ], [ s * w, y0, z0 ], [ s * w, y1, z1 ], [ s * w, - 0.6, z1 ], 0x8a5a1c );

	}

	quad( [ - w, - 0.6, LENGTH ], [ w, - 0.6, LENGTH ], [ w, HEIGHT, LENGTH ], [ - w, HEIGHT, LENGTH ], 0x6f4816 );
	return { position, color };

}

/**
 * @param at ( east, north ) => the ground's height
 * @param options.built ( east, north, but, margin ) => in a building
 * @param options.roadsNear ( east, north, margin ) => on a road
 * @param options.kindAt ( east, north ) => 'land', 'sea', 'green', 'sand' or 'lake'
 * @param options.skip ( east, north ) => taken by something else (a pitch, a pool)
 * @param options.found the keys of the spots jumped before
 */
export function buildStunts( extras, at, size, { built = () => false, roadsNear = () => false, kindAt = () => 'land', skip = () => false, found = [] } = {} ) {

	const spots = [];
	const wet = ( e, n ) => { const kind = kindAt( e, n ); return kind === 'sea' || kind === 'lake'; };
	// Room for a run at it and a landing beyond: no building, no water or wall of ground on the way
	// in, nothing higher than the lip beyond.
	const room = ( e, n, heading ) => {

		const sin = Math.sin( heading ), cos = Math.cos( heading ), y = at( e, n );
		if ( y < 0.6 ) return false;
		for ( let d = - RUN; d <= LAND; d += 3 ) {

			const x = e + sin * d, z = n + cos * d;
			for ( const side of [ - 3, 0, 3 ] ) if ( built( x + cos * side, z - sin * side, null, 1.5 ) ) return false;
			const ground = at( x, z );
			if ( d <= LENGTH ) {

				if ( wet( x, z ) || Math.abs( ground - y ) > 1.1 || skip( x, z ) ) return false;
				if ( d > - 4 && roadsNear( x, z, 2.5 ) ) return false;

			} else if ( ground > y + 1.2 ) return false;

		}

		return true;

	};

	// --- on open ground, a square at a time -----------------------------------------------
	const [ w, h ] = size;
	const lots = ( extras?.lots ?? [] ).map( ring => {

		let e = 0, n = 0;
		for ( let i = 0; i < ring.length; i += 2 ) e += ring[ i ] / 10, n += ring[ i + 1 ] / 10;
		return [ e / ( ring.length / 2 ), n / ( ring.length / 2 ) ];

	} );
	for ( let cx = Math.floor( - w / 2 / SQUARE ); cx <= Math.floor( w / 2 / SQUARE ); cx ++ ) for ( let cy = Math.floor( - h / 2 / SQUARE ); cy <= Math.floor( h / 2 / SQUARE ); cy ++ ) {

		const tries = [];
		for ( const [ e, n ] of lots ) if ( Math.floor( e / SQUARE ) === cx && Math.floor( n / SQUARE ) === cy ) tries.push( [ e, n, 'car park' ] );
		for ( let i = 0; i < 26; i ++ ) {

			const e = ( cx + hash( cx * 7 + i, cy ) ) * SQUARE, n = ( cy + hash( cx, cy * 5 + i ) ) * SQUARE;
			const kind = kindAt( e, n );
			if ( kind === 'green' || kind === 'sand' ) tries.push( [ e, n, kind === 'sand' ? 'beach' : 'park' ] );

		}

		search: for ( const [ e, n, where ] of tries ) for ( let k = 0; k < 8; k ++ ) {

			const heading = ( Math.floor( hash( e, n ) * 8 ) + k ) * Math.PI / 4;
			if ( ! room( e, n, heading ) ) continue;
			spots.push( { e, n, y: at( e, n ), heading, where } );
			break search;

		}

	}

	// --- off the end of a pier --------------------------------------------------------------
	let piers = 0;
	for ( const [ line, width ] of extras?.pier_lines ?? [] ) {

		if ( width < 3.4 || line.length < 4 ) continue;
		const a = [ line[ line.length - 4 ] / 10, line[ line.length - 3 ] / 10 ], b = [ line[ line.length - 2 ] / 10, line[ line.length - 1 ] / 10 ];
		const first = [ line[ 0 ] / 10, line[ 1 ] / 10 ];
		const length = Math.hypot( b[ 0 ] - first[ 0 ], b[ 1 ] - first[ 1 ] ), last = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] );
		if ( length < 40 || last < LENGTH + 10 ) continue;
		const sin = ( b[ 0 ] - a[ 0 ] ) / last, cos = ( b[ 1 ] - a[ 1 ] ) / last;
		// (Its far end over open water, its near end by the land; not two close together.)
		if ( ! wet( b[ 0 ] + sin * 25, b[ 1 ] + cos * 25 ) || ! wet( b[ 0 ] + sin * 50, b[ 1 ] + cos * 50 ) || built( b[ 0 ] + sin * 20, b[ 1 ] + cos * 20, null, 6 ) ) continue;
		const e = b[ 0 ] - sin * ( LENGTH + 1 ), n = b[ 1 ] - cos * ( LENGTH + 1 );
		if ( built( e, n, null, 3 ) || spots.some( spot => Math.hypot( spot.e - e, spot.n - n ) < 250 ) ) continue;
		// (A narrow pier's ramp is as narrow.)
		spots.push( { e, n, y: 0.8, heading: Math.atan2( sin, cos ), where: 'pier', wide: Math.min( 1, ( width - 0.3 ) / WIDTH ) } );
		if ( ++ piers >= 12 ) break;

	}

	// --- drawn ----------------------------------------------------------------------------
	const group = new Group(), colliders = new Group();
	group.name = 'stunts';
	colliders.name = 'stunts';
	const shape = rampShape(), position = [], color = [];
	for ( const spot of spots ) {

		spot.key = `${ Math.round( spot.e ) },${ Math.round( spot.n ) }`;
		spot.found = found.includes( spot.key );
		const sin = Math.sin( spot.heading ), cos = Math.cos( spot.heading );
		for ( let i = 0; i < shape.position.length; i += 3 ) {

			const x = shape.position[ i ] * ( spot.wide ?? 1 ), y = shape.position[ i + 1 ], z = shape.position[ i + 2 ];
			const e = spot.e + sin * z + cos * x, n = spot.n + cos * z - sin * x;
			// (It sits on the ground it's on, a slope too.)
			position.push( - e, ( spot.where === 'pier' ? spot.y : Math.max( spot.y, at( e, n ) ) ) + y, n );

		}

		color.push( ...shape.color );

	}

	if ( spots.length ) {

		const geometry = new BufferGeometry();
		geometry.setAttribute( 'position', new Float32BufferAttribute( position, 3 ) );
		geometry.setAttribute( 'color', new Float32BufferAttribute( color, 3 ) );
		geometry.computeVertexNormals();
		const ramps = new Mesh( geometry, new MeshLambertMaterial( { vertexColors: true, side: DoubleSide } ) );
		ramps.name = 'stunt-ramps';
		ramps.castShadow = true;
		ramps.receiveShadow = true;
		colliders.add( ramps );

	}

	// The beams: one mesh, a colour each.
	const beams = new InstancedMesh( new CylinderGeometry( 0.7, 0.7, 60, 10, 1, true ).translate( 0, 30, 0 ), new MeshBasicMaterial( { transparent: true, opacity: 0.32, depthWrite: false, side: DoubleSide, fog: false } ), Math.max( 1, spots.length ) );
	beams.count = spots.length;
	beams.name = 'stunt-beams';
	beams.frustumCulled = false;
	const m = new Matrix4(), tint = new Color();
	const paint = ( spot, i ) => beams.setColorAt( i, tint.setHex( spot.found ? 0x35d07f : 0xffd60a ) );
	spots.forEach( ( spot, i ) => {

		beams.setMatrixAt( i, m.makeTranslation( - ( spot.e + Math.sin( spot.heading ) * LENGTH ), spot.y + HEIGHT, spot.n + Math.cos( spot.heading ) * LENGTH ) );
		paint( spot, i );

	} );
	group.add( beams );

	// --- jumped ---------------------------------------------------------------------------
	const jumped = watchJumps( spots );
	function update( car ) {

		const jump = jumped( car );
		if ( ! jump ) return null;
		const { spot, seconds } = jump, first = ! spot.found;
		spot.found = true;
		paint( spot, spots.indexOf( spot ) );
		beams.instanceColor.needsUpdate = true;
		return { spot, first, seconds, found: spots.filter( spot => spot.found ).length, of: spots.length };

	}

	const count = { spots: spots.length };
	for ( const spot of spots ) count[ spot.where ] = ( count[ spot.where ] ?? 0 ) + 1;
	return { group, colliders, spots, update, count, keys: () => spots.filter( spot => spot.found ).map( spot => spot.key ) };

}

// Which ramp's been jumped: on it, going up it, then off the ground for a moment or more. Asked each
// frame with the ride: { spot, seconds } as it lands, else null. spots: [ { e, n, heading, wide } ].
// (The real 3D Earth's ramps, earth-stunts.js, go by it too.)
export function watchJumps( spots ) {

	let on = null, air = null;
	return car => {

		if ( ! car.active ) { on = air = null; return null; }
		if ( car.grounded ) {

			const flown = air && car.clock - air.left;
			const done = air && flown > 0.55 ? { spot: air.spot, seconds: flown } : null;
			air = null;
			on = null;
			for ( const spot of spots ) {

				const de = car.east - spot.e, dn = car.north - spot.n;
				if ( Math.abs( de ) > 12 || Math.abs( dn ) > 12 ) continue;
				const sin = Math.sin( spot.heading ), cos = Math.cos( spot.heading );
				const along = de * sin + dn * cos, across = de * cos - dn * sin;
				if ( along > - 1 && along < LENGTH + 1.5 && Math.abs( across ) < WIDTH / 2 * ( spot.wide ?? 1 ) + 0.6 && car.speed * ( Math.cos( car.course * Math.PI / 180 - spot.heading ) ) > 4 ) on = { spot, at: car.clock };

			}

			return done;

		}

		if ( on && ! air && car.clock - on.at < 0.6 ) air = { spot: on.spot, left: car.clock };
		return null;

	};

}
