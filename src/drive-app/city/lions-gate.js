import { Group, Vector3 } from 'three';
import { Parts, hangers, steelPaint } from './bridge-parts.js';
import { glows } from './lighting.js';

// The Lions Gate Bridge, from photographs: its two green towers (the model), the cables with their string of lights, the
// deck's truss, the steel legs under the long north approach, the lamps, the lane signals on their green arches, and the
// two stone lions at the Stanley Park end. Measures are along the bridge from that end, up, and to the left.

const GREEN = 0x5f8f76, PALE = 0x8fb09c, DARK = 0x47705a, CABLE = 0x9db5a6, ROPE = 0xc2cdc4;
const STONE = 0xbfb199, STONE_DARK = 0x9d907a, FOOT = 0x9b988f, HEAD = 0xf1ead2, BLACK = 0x24272a, GO = 0x35d46a, STOP = 0xe0453a;

/** @param bridge place.js's (or the listed city's): { line, deck, towers, tower_top, wide }; tower: the model; at: the ground's height */
export function lionsGate( bridge, tower, { at } ) {

	const [ e0, n0, e1, n1 ] = bridge.line, length = Math.hypot( e1 - e0, n1 - n0 ), ux = ( e1 - e0 ) / length, uy = ( n1 - n0 ) / length;
	const spot = ( d, s ) => [ e0 + ux * d - uy * s, n0 + uy * d + ux * s ];
	const place = ( [ d, y, s ] ) => { const [ e, n ] = spot( d, s ); return new Vector3( - e, y, n ); };
	const road = d => {

		const i = Math.min( Math.max( d / 10, 0 ), bridge.deck.length - 1.001 ), k = Math.floor( i );
		return bridge.deck[ k ][ 1 ] * ( 1 - i + k ) + bridge.deck[ k + 1 ][ 1 ] * ( i - k );

	};
	const ground = ( d, s ) => Math.max( 0, at( ...spot( d, s ) ) );
	const group = new Group(), parts = new Parts( place ), ropes = [], lights = [];
	group.name = bridge.id;
	const wide = bridge.wide ?? 8.5, top = bridge.tower_top, [ t0, t1 ] = bridge.towers;
	// (The hung part ends as far past the second tower as the first is from the start.)
	const end = Math.min( t1 + t0, length );

	if ( tower ) for ( const d of bridge.towers ) {

		const copy = tower.clone(), [ e, n ] = spot( d, 0 );
		copy.position.set( - e, ground( d, 0 ) - 2, n );
		copy.rotation.y = Math.PI + Math.atan2( uy, ux );
		group.add( copy );
		// A red light on each head, and the legs washed with light after dark.
		for ( const s of [ - 9.5, 9.5 ] ) {

			lights.push( [ d, top + 6, s, [ 1, 0.16, 0.1 ], 2.4 ] );
			for ( let y = road( d ) + 12; y < top - 4; y += 11 ) lights.push( [ d, y, s * 0.98, [ 0.16, 0.6, 0.5 ], 1 ] );

		}

	}

	const cable = d => {

		if ( d <= t0 ) return road( 0 ) + 3 + ( top - road( 0 ) - 3 ) * ( d / t0 ) ** 1.6;
		if ( d >= t1 ) return road( end ) + 3 + ( top - road( end ) - 3 ) * ( ( end - d ) / ( end - t1 ) ) ** 1.6;
		const m = ( t0 + t1 ) / 2, low = road( m ) + 2.5;
		return low + ( top - low ) * ( ( d - m ) / ( t1 - m ) ) ** 2;

	};

	for ( const s of [ - wide, wide ] ) {

		const points = [];
		for ( let d = 0; d < end; d += 6 ) points.push( [ d, cable( d ), s ] );
		points.push( [ end, cable( end ), s ] );
		parts.pipe( points, 0.4, 6, CABLE );
		for ( let d = 10; d < end - 5; d += 10 ) if ( Math.abs( d - t0 ) > 5 && Math.abs( d - t1 ) > 5 ) ropes.push( [ [ d, cable( d ), s ], [ d, road( d ), s ] ] );
		// (The string of white lights along each cable.)
		for ( let d = 6; d < end; d += 9 ) lights.push( [ d, cable( d ) + 0.6, s, [ 1, 0.93, 0.78 ], 2.2 ] );

	}

	// The truss under each edge of the deck, and the beams across it: open, so the water shows through.
	const edge = wide - 0.6, DEEP = 4.2;
	for ( let a = 0, i = 0; a < length - 1; a += 8, i ++ ) {

		const c = Math.min( a + 8, length ), ya = road( a ), yc = road( c ), hung = c <= end;
		const low = hung ? DEEP : 2.2;
		for ( const s of [ - edge, edge ] ) {

			parts.beam( [ a, ya - 0.35, s ], [ c, yc - 0.35, s ], 0.55, 0.55, GREEN );
			parts.beam( [ a, ya - low, s ], [ c, yc - low, s ], 0.55, 0.55, GREEN );
			parts.beam( [ a, ya - low, s ], [ a, ya - 0.35, s ], 0.3, 0.3, DARK );
			if ( i % 2 ) parts.beam( [ a, ya - 0.35, s ], [ c, yc - low, s ], 0.3, 0.25, GREEN );
			else parts.beam( [ a, ya - low, s ], [ c, yc - 0.35, s ], 0.3, 0.25, GREEN );

		}

		parts.box( a - 0.2, a + 0.2, ya - 1.3, ya - 0.6, - edge, edge, DARK );
		parts.beam( [ a, ya - low, - edge ], [ a, ya - low, edge ], 0.3, 0.3, DARK );

	}

	// The north approach's legs: pairs of steel posts, braced, on concrete feet.
	for ( let d = end + 14; d < length - 12; d += 38 ) {

		const head = road( d ) - 2.2, foot = Math.min( ground( d, - 6 ), ground( d, 6 ) );
		if ( head - foot < 5 ) continue;
		for ( const s of [ - 1, 1 ] ) {

			parts.box( d - 2, d + 2, foot - 1.5, foot + 1.6, s * 7 - 2, s * 7 + 2, FOOT );
			parts.beam( [ d - 1.6, foot + 1.5, s * 7 ], [ d, head, s * 6 ], 0.9, 0.9, GREEN );
			parts.beam( [ d + 1.6, foot + 1.5, s * 7 ], [ d, head, s * 6 ], 0.9, 0.9, GREEN );

		}

		parts.box( d - 0.6, d + 0.6, head - 0.8, head, - edge, edge, GREEN );
		for ( let y = foot + 2; y < head - 3; y += 12 ) {

			const up = Math.min( y + 12, head - 1 );
			parts.beam( [ d, y, - 6.8 ], [ d, up, 6.2 ], 0.35, 0.35, DARK );
			parts.beam( [ d, y, 6.8 ], [ d, up, - 6.2 ], 0.35, 0.35, DARK );
			parts.beam( [ d, up, - 6.5 ], [ d, up, 6.5 ], 0.4, 0.4, GREEN );

		}

	}

	// Green lamps along both edges, their heads over the road.
	for ( let d = 24; d < length - 10; d += 36 ) for ( const side of [ - 1, 1 ] ) {

		const s = side * ( wide - 0.35 ), y = road( d );
		parts.beam( [ d, y, s ], [ d, y + 7.4, s ], 0.24, 0.24, GREEN );
		parts.beam( [ d, y + 7.4, s ], [ d, y + 8.3, s - side * 0.7 ], 0.18, 0.18, GREEN );
		parts.beam( [ d, y + 8.3, s - side * 0.7 ], [ d, y + 8.4, s - side * 2.4 ], 0.16, 0.16, GREEN );
		parts.box( d - 0.3, d + 0.3, y + 8.1, y + 8.45, s - side * 2.5 - 0.35, s - side * 2.5 + 0.35, HEAD );
		lights.push( [ d, y + 8, s - side * 2.5, [ 1, 0.76, 0.46 ], 1.5 ] );

	}

	// The lane signals: a green arch over the road, a light over each of its three lanes (the middle one changes way).
	for ( let d = 60; d < end; d += 170 ) {

		if ( Math.abs( d - t0 ) < 25 || Math.abs( d - t1 ) < 25 ) continue;
		const y = road( d ), s = wide - 0.45;
		for ( const side of [ - 1, 1 ] ) parts.beam( [ d, y, side * s ], [ d, y + 6, side * s ], 0.35, 0.35, PALE );
		// (Beams, not pipes: a pipe can't run straight across the bridge.)
		const arch = h => Array.from( { length: 9 }, ( _, i ) => { const f = i / 4 - 1; return [ d, y + h + 0.7 * ( 1 - f * f ), f * s ]; } );
		const under = arch( 5.9 ), over = arch( 6.7 );
		for ( let i = 1; i < 9; i ++ ) {

			parts.beam( under[ i - 1 ], under[ i ], 0.22, 0.22, PALE );
			parts.beam( over[ i - 1 ], over[ i ], 0.22, 0.22, PALE );
			parts.beam( under[ i - 1 ], over[ i ], 0.1, 0.1, PALE );

		}

		for ( const [ lane, way ] of [ [ - 3.5, - 1 ], [ 0, 1 ], [ 3.5, 1 ] ] ) {

			parts.box( d - 0.22, d + 0.22, y + 5.5, y + 6.4, lane - 0.45, lane + 0.45, BLACK );
			for ( const face of [ - 1, 1 ] ) {

				const go = face * way < 0;
				parts.box( d + face * 0.23 - 0.02, d + face * 0.23 + 0.02, y + 5.7, y + 6.2, lane - 0.25, lane + 0.25, go ? GO : STOP );
				lights.push( [ d + face * 0.4, y + 5.95, lane, go ? [ 0.15, 1, 0.4 ] : [ 1, 0.14, 0.08 ], 0.7 ] );

			}

		}

	}

	// The two lions, lying on their stone plinths either side of the way on from Stanley Park, looking down the road.
	for ( const side of [ - 1, 1 ] ) lion( parts, side * ( wide + 2.6 ), 2, ground( 2, side * ( wide + 2.6 ) ), road( 2 ) );

	group.add( ...parts.meshes( steelPaint(), 'lions-gate' ) );
	group.add( hangers( ropes.map( ends => ends.map( place ) ), { colour: ROPE, thick: 0.06, name: 'lions-gate-ropes' } ) );
	group.add( nightLights( lights, place ) );
	return group;

}

// One, facing back along the bridge (towards -d): the plinth from the ground, then the lion, on the road's height.
function lion( parts, s, d, foot, road ) {

	const y = road + 3.4, box = ( d0, d1, y0, y1, half, hex = STONE ) => parts.box( d + d0, d + d1, y + y0, y + y1, s - half, s + half, hex );
	parts.box( d - 2.6, d + 2.6, foot - 1, road + 0.6, s - 1.8, s + 1.8, STONE_DARK );
	parts.box( d - 2.1, d + 2.1, road + 0.6, y - 0.45, s - 1.35, s + 1.35, STONE );
	box( - 2.35, 2.35, - 0.45, 0, 1.55, STONE_DARK );
	// (Haunches, back and chest; forelegs out in front.)
	box( 0.3, 1.9, 0, 1.45, 0.82 );
	box( - 0.7, 0.3, 0, 1.25, 0.68 );
	box( - 1.15, - 0.45, 0, 2.1, 0.75 );
	for ( const side of [ - 0.45, 0.45 ] ) {

		parts.box( d - 2.2, d - 1.0, y, y + 0.34, s + side - 0.2, s + side + 0.2, STONE );
		parts.box( d + 0.4, d + 1.5, y, y + 0.4, s + side * 2 - 0.22, s + side * 2 + 0.22, STONE );

	}

	// (The mane round the head, the head and its muzzle, the ears.)
	box( - 1.35, - 0.55, 1.55, 3.05, 0.82, STONE_DARK );
	box( - 1.85, - 1.0, 1.95, 2.95, 0.5 );
	box( - 2.2, - 1.8, 2.0, 2.45, 0.3 );
	for ( const side of [ - 0.45, 0.45 ] ) parts.box( d - 1.3, d - 1.05, y + 3.0, y + 3.3, s + side - 0.14, s + side + 0.14, STONE );
	// (The tail along the plinth.)
	box( 1.9, 2.2, 0, 0.3, 0.14, STONE_DARK );

}

// The lamps that show after dark: [ along, up, across, colour, how big ].
function nightLights( list, place ) {

	const points = glows( list.length, 3.2 ), { position, tint, shine } = points.geometry.attributes;
	list.forEach( ( [ d, y, s, colour, big ], i ) => {

		const p = place( [ d, y, s ] );
		position.setXYZ( i, p.x, p.y, p.z );
		tint.setXYZ( i, colour[ 0 ] * big, colour[ 1 ] * big, colour[ 2 ] * big );
		shine.setX( i, 1 );

	} );
	points.name = 'lions-gate-lights';
	return points;

}
