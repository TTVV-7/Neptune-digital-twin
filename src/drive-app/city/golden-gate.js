// The Golden Gate Bridge, in its own shapes: the stepped towers with their fluted struts, the deck's trusses with the
// floor beams between them, the cables with their pairs of ropes, the concrete pylons, the arch over Fort Point, the walks'
// railings and the lamp posts. From drawings' measures (m): the towers 1,280 apart and 227 high, 27.4 from cable to cable.
// place.js's trueUp() makes its record: where its towers stand, and its road level from end to end.
import { BufferAttribute, BufferGeometry, Color, DataTexture, DoubleSide, Group, LinearFilter, LinearMipmapLinearFilter, Mesh, MeshStandardMaterial, RepeatWrapping, SRGBColorSpace, Vector3 } from 'three';

const ORANGE = 0xc8452c, SHADE = 0xb63d28, CONCRETE = 0xb9b2a4, SLAB = 0x8d8b86, LAMP = 0xffd9a0;
const HALF = 13.7;		// from the middle to a cable, a truss and a tower's leg
const PANEL = 7.62;		// a truss's
const DEEP = 7.6;
const PIECE = 330;		// how much of it is in one mesh (m)

// A tower's leg, stage by stage: from `y0` to `y1` ( null: the deck's height ), `wide` across the bridge and `long` along it.
const STAGES = [ [ 13, null, 10, 16.4 ], [ null, 124, 8, 14 ], [ 124, 160.5, 6.8, 12 ], [ 160.5, 191, 5.6, 10.2 ], [ 191, 224, 4.6, 8.6 ] ];
// The struts between the legs over the road: from, to.
const STRUTS = [ [ 113, 123.5 ], [ 150.5, 160 ], [ 182, 190.5 ], [ 211.5, 220.5 ] ];

// On a clear day a thing as big as this shows through the haze that ends the streets (its far tower is a mile off); in fog it's gone like the rest.
const SEEN_FAR = /* glsl */`
#if defined( USE_FOG ) && ! defined( FOG_EXP2 )
	vec3 unhazed = gl_FragColor.rgb;
	#include <fog_fragment>
	gl_FragColor.rgb = mix( gl_FragColor.rgb, unhazed, 0.62 * smoothstep( 700.0, 1050.0, fogFar ) );
#else
	#include <fog_fragment>
#endif`;

// What's drawn, in the bridge's own measures ( along it, up, to its left ), in one mesh per PIECE along.
class Parts {

	constructor( place ) {

		this.place = place;
		this.pieces = new Map();

	}

	quad( a, b, c, d, out, hex ) {

		const key = Math.floor( ( a[ 0 ] + b[ 0 ] + c[ 0 ] + d[ 0 ] ) / 4 / PIECE );
		let piece = this.pieces.get( key );
		if ( ! piece ) this.pieces.set( key, piece = { position: [], normal: [], color: [] } );
		const [ p, q, r, s ] = [ a, b, c, d ].map( this.place );
		const n = q.clone().sub( p ).cross( s.clone().sub( p ) );
		if ( n.lengthSq() < 1e-9 ) n.copy( r ).sub( q ).cross( s.clone().sub( q ) );
		n.normalize();
		const [ zero, tip ] = [ this.place( a ), this.place( [ a[ 0 ] + out[ 0 ], a[ 1 ] + out[ 1 ], a[ 2 ] + out[ 2 ] ] ) ];
		const round = n.dot( tip.sub( zero ) ) < 0;
		if ( round ) n.negate();
		const colour = tint( hex );
		for ( const v of round ? [ p, r, q, p, s, r ] : [ p, q, r, p, r, s ] ) {

			piece.position.push( v.x, v.y, v.z );
			piece.normal.push( n.x, n.y, n.z );
			piece.color.push( ...colour );

		}

	}

	// A block: from and to along, up and across.
	box( d0, d1, y0, y1, s0, s1, hex, { under = true } = {} ) {

		this.quad( [ d0, y0, s1 ], [ d1, y0, s1 ], [ d1, y1, s1 ], [ d0, y1, s1 ], [ 0, 0, 1 ], hex );
		this.quad( [ d0, y0, s0 ], [ d1, y0, s0 ], [ d1, y1, s0 ], [ d0, y1, s0 ], [ 0, 0, - 1 ], hex );
		this.quad( [ d0, y0, s0 ], [ d0, y0, s1 ], [ d0, y1, s1 ], [ d0, y1, s0 ], [ - 1, 0, 0 ], hex );
		this.quad( [ d1, y0, s0 ], [ d1, y0, s1 ], [ d1, y1, s1 ], [ d1, y1, s0 ], [ 1, 0, 0 ], hex );
		this.quad( [ d0, y1, s0 ], [ d1, y1, s0 ], [ d1, y1, s1 ], [ d0, y1, s1 ], [ 0, 1, 0 ], hex );
		if ( under ) this.quad( [ d0, y0, s0 ], [ d1, y0, s0 ], [ d1, y0, s1 ], [ d0, y0, s1 ], [ 0, - 1, 0 ], hex );

	}

	// A beam from p to q, `w` thick one way and `t` the other, with no ends.
	beam( p, q, w, t, hex ) {

		const axis = new Vector3( q[ 0 ] - p[ 0 ], q[ 1 ] - p[ 1 ], q[ 2 ] - p[ 2 ] ).normalize();
		const u = Math.abs( axis.z ) > 0.5 ? new Vector3( 1, 0, 0 ) : new Vector3( 0, 0, 1 );
		u.addScaledVector( axis, - u.dot( axis ) ).normalize();
		const v = u.clone().cross( axis ).normalize();
		const corner = ( o, i, j ) => [ o[ 0 ] + u.x * i * w / 2 + v.x * j * t / 2, o[ 1 ] + u.y * i * w / 2 + v.y * j * t / 2, o[ 2 ] + u.z * i * w / 2 + v.z * j * t / 2 ];
		for ( const [ i0, j0, i1, j1 ] of [ [ 1, - 1, 1, 1 ], [ - 1, - 1, - 1, 1 ], [ - 1, 1, 1, 1 ], [ - 1, - 1, 1, - 1 ] ] ) {

			const i = ( i0 + i1 ) / 2, j = ( j0 + j1 ) / 2;
			this.quad( corner( p, i0, j0 ), corner( q, i0, j0 ), corner( q, i1, j1 ), corner( p, i1, j1 ), [ u.x * i + v.x * j, u.y * i + v.y * j, u.z * i + v.z * j ], hex );

		}

	}

	// A round pipe through points, `sides` round.
	pipe( points, r, sides, hex ) {

		const ring = i => {

			const a = points[ Math.max( 0, i - 1 ) ], b = points[ Math.min( points.length - 1, i + 1 ) ], l = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] );
			const up = [ - ( b[ 1 ] - a[ 1 ] ) / l, ( b[ 0 ] - a[ 0 ] ) / l ];
			return Array.from( { length: sides }, ( _, k ) => { const t = k / sides * Math.PI * 2, c = Math.cos( t ) * r, s = Math.sin( t ) * r; return [ points[ i ][ 0 ] + up[ 0 ] * c, points[ i ][ 1 ] + up[ 1 ] * c, points[ i ][ 2 ] + s, up[ 0 ] * c, up[ 1 ] * c, s ]; } );

		};
		let last = ring( 0 );
		for ( let i = 1; i < points.length; i ++ ) {

			const next = ring( i );
			for ( let k = 0; k < sides; k ++ ) {

				const m = ( k + 1 ) % sides, a = last[ k ], b = last[ m ];
				this.quad( a, next[ k ], next[ m ], b, [ a[ 3 ] + b[ 3 ], a[ 4 ] + b[ 4 ], a[ 5 ] + b[ 5 ] ], hex );

			}

			last = next;

		}

	}

	// An upright shape: its outline ([ along, across ], ... ) from y0 to y1, and its top.
	upright( outline, y0, y1, hex, top = true ) {

		const n = outline.length, mid = outline.reduce( ( m, p ) => [ m[ 0 ] + p[ 0 ] / n, m[ 1 ] + p[ 1 ] / n ], [ 0, 0 ] );
		let turn = 0;
		outline.forEach( ( p, i ) => { const q = outline[ ( i + 1 ) % n ]; turn += p[ 0 ] * q[ 1 ] - q[ 0 ] * p[ 1 ]; } );
		outline.forEach( ( p, i ) => {

			const q = outline[ ( i + 1 ) % n ], out = turn > 0 ? [ q[ 1 ] - p[ 1 ], 0, p[ 0 ] - q[ 0 ] ] : [ p[ 1 ] - q[ 1 ], 0, q[ 0 ] - p[ 0 ] ];
			this.quad( [ p[ 0 ], y0, p[ 1 ] ], [ q[ 0 ], y0, q[ 1 ] ], [ q[ 0 ], y1, q[ 1 ] ], [ p[ 0 ], y1, p[ 1 ] ], out, hex );
			if ( top ) this.quad( [ p[ 0 ], y1, p[ 1 ] ], [ q[ 0 ], y1, q[ 1 ] ], [ mid[ 0 ], y1, mid[ 1 ] ], [ mid[ 0 ], y1, mid[ 1 ] ], [ 0, 1, 0 ], hex );

		} );

	}

	meshes( material, name ) {

		return [ ...this.pieces.values() ].map( ( { position, normal, color } ) => {

			const geometry = new BufferGeometry();
			geometry.setAttribute( 'position', new BufferAttribute( new Float32Array( position ), 3 ) );
			geometry.setAttribute( 'normal', new BufferAttribute( new Float32Array( normal ), 3 ) );
			geometry.setAttribute( 'color', new BufferAttribute( new Float32Array( color ), 3 ) );
			return Object.assign( new Mesh( geometry, material ), { name } );

		} );

	}

}

const tints = new Map();
const tint = hex => { if ( ! tints.has( hex ) ) tints.set( hex, new Color( hex ).toArray() ); return tints.get( hex ); };

export function goldenGate( bridge, { at } ) {

	const group = new Group();
	group.name = bridge.id;
	const [ e0, n0, e1, n1 ] = bridge.line, length = Math.hypot( e1 - e0, n1 - n0 ), ux = ( e1 - e0 ) / length, uy = ( n1 - n0 ) / length;
	const spot = ( d, s ) => [ e0 + ux * d - uy * s, n0 + uy * d + ux * s ];
	const place = ( [ d, y, s ] ) => { const [ e, n ] = spot( d, s ); return new Vector3( - e, y, n ); };
	const parts = new Parts( place );
	const deck = d => {

		const i = Math.min( Math.max( d / 10, 0 ), bridge.deck.length - 1.001 ), k = Math.floor( i );
		return bridge.deck[ k ][ 1 ] * ( 1 - i + k ) + bridge.deck[ k + 1 ][ 1 ] * ( i - k );

	};
	const ground = ( d, s ) => Math.max( 0, at( ...spot( d, s ) ) );
	const [ t0, t1 ] = bridge.towers, from = t0 - bridge.side, to = t1 + bridge.side, top = bridge.tower_top;
	// (Each square draws what's in it.)
	const [ first, last ] = bridge.part, here = d => d >= first && d < last, towers = [ t0, t1 ].filter( here );

	for ( const t of towers ) tower( parts, t, deck( t ), top, ground, t === t0 );

	// The cables: up from each end of the side spans, over the towers, and down to 3 m over the road at the middle.
	const middle = ( t0 + t1 ) / 2, low = deck( middle ) + 3, peak = top - 1.2;
	const cable = d => {

		if ( d >= t0 && d <= t1 ) return low + ( peak - low ) * ( ( d - middle ) / ( t1 - middle ) ) ** 2;
		const [ foot, head ] = d < t0 ? [ from, t0 ] : [ to, t1 ], base = deck( foot ) + 4;
		const f = ( d - foot ) / ( head - foot );
		return f < 0 ? base + f * 30 : base + ( peak - base ) * f - 41 * f * ( 1 - f );

	};
	const ropes = [];
	for ( const side of [ - HALF, HALF ] ) {

		const start = Math.max( first, from - 60 ), end = Math.min( last, to ), points = [ start, end, ...towers ];
		for ( let d = Math.ceil( start / 12 ) * 12; d < end; d += 12 ) points.push( d );
		if ( end - start > 1 ) parts.pipe( [ ...new Set( points ) ].sort( ( a, b ) => a - b ).map( d => [ d, cable( d ), side ] ), 0.52, 8, ORANGE );
		// Its ropes, in pairs, down to the truss.
		for ( const [ a, b ] of [ [ from, t0 ], [ t0, t1 ], [ t1, to ] ] ) {

			const n = Math.round( ( b - a ) / 15.24 );
			for ( let i = 1; i < n; i ++ ) {

				const d = a + ( b - a ) * i / n, y = cable( d );
				if ( ! here( d ) || y < deck( d ) + 1.5 ) continue;
				for ( const x of [ - 0.35, 0.35 ] ) ropes.push( [ [ d + x, deck( d ) - 0.6, side ], [ d + x, y, side ] ] );
				parts.box( d - 0.6, d + 0.6, y - 0.72, y + 0.62, side - 0.66, side + 0.66, ORANGE );

			}

		}

	}

	deckOf( parts, deck, first, Math.min( last, to ), towers );
	for ( const d of [ from, from - 92, to - 8 ] ) if ( here( d ) ) pylon( parts, d, deck( d ), ground );
	if ( here( from - 46 ) ) arch( parts, from - 92, from, deck, ground );

	const paint = new MeshStandardMaterial( { vertexColors: true, roughness: 0.62, metalness: 0 } );
	paint.onBeforeCompile = shader => { shader.fragmentShader = shader.fragmentShader.replace( '#include <fog_fragment>', SEEN_FAR ); };
	paint.customProgramCacheKey = () => 'golden-gate';
	group.add( ...parts.meshes( paint, 'golden-gate' ) );
	if ( ropes.length ) group.add( hangers( ropes.map( ends => ends.map( place ) ) ) );
	railings( group, place, deck, first, Math.min( last, to ), towers );
	lamps( group, place, deck, from, to, [ t0, t1 ], here );
	return group;

}

// A stepped plan, as the towers' legs have at every corner.
function stepped( d, s, long, wide ) {

	const quarter = [ [ 0.5, 0.21 ], [ 0.4, 0.21 ], [ 0.4, 0.36 ], [ 0.28, 0.36 ], [ 0.28, 0.5 ] ];
	const round = [];
	for ( const [ a, b, back ] of [ [ 1, 1, false ], [ - 1, 1, true ], [ - 1, - 1, false ], [ 1, - 1, true ] ] ) for ( const [ x, y ] of back ? [ ...quarter ].reverse() : quarter ) round.push( [ d + a * x * long, s + b * y * wide ] );
	return round;

}

function tower( parts, d, road, top, ground, offshore ) {

	// Its pier, and round the one in the open water the oval wall that keeps ships off.
	const floor = Math.min( - 5, ...[ - 1, 0, 1 ].flatMap( i => [ - 1, 0, 1 ].map( j => ground( d + i * 12, j * 24 ) - 4 ) ) );
	const oval = ( a, b, n = 28 ) => Array.from( { length: n }, ( _, i ) => { const t = i / n * Math.PI * 2; return [ d + Math.sign( Math.cos( t ) ) * Math.abs( Math.cos( t ) ) ** 0.8 * a, Math.sign( Math.sin( t ) ) * Math.abs( Math.sin( t ) ) ** 0.8 * b ]; } );
	parts.upright( oval( 15, 29 ), floor, 8, CONCRETE );
	parts.upright( oval( 13, 26 ), 8, 13, CONCRETE );
	if ( offshore ) {

		const outer = oval( 28, 47, 36 ), inner = oval( 22, 40, 36 );
		parts.upright( outer, - 6, 4.6, CONCRETE, false );
		outer.forEach( ( p, i ) => {

			const j = ( i + 1 ) % outer.length, q = outer[ j ], a = inner[ i ], b = inner[ j ];
			parts.quad( [ p[ 0 ], 4.6, p[ 1 ] ], [ q[ 0 ], 4.6, q[ 1 ] ], [ b[ 0 ], 4.6, b[ 1 ] ], [ a[ 0 ], 4.6, a[ 1 ] ], [ 0, 1, 0 ], CONCRETE );
			parts.quad( [ a[ 0 ], - 6, a[ 1 ] ], [ b[ 0 ], - 6, b[ 1 ] ], [ b[ 0 ], 4.6, b[ 1 ] ], [ a[ 0 ], 4.6, a[ 1 ] ], [ d - a[ 0 ], 0, - a[ 1 ] ], CONCRETE );

		} );

	}

	for ( const side of [ - 1, 1 ] ) {

		const s = side * HALF;
		for ( const [ y0, y1, wide, long ] of STAGES ) {

			const a = y0 ?? road - 1, b = y1 ?? road - 1;
			parts.upright( stepped( d, s, long, wide ), a, b, ORANGE );
			// (The step in at each stage's foot, and its ribs.)
			if ( a > 13 ) parts.upright( stepped( d, s, long * 1.07, wide * 1.09 ), a - 0.4, a + 1.6, ORANGE );
			for ( const f of [ - 1, 1 ] ) {

				parts.box( d + f * long * 0.5 - 0.16, d + f * long * 0.5 + 0.16, a, b - 1.4, s - wide * 0.07, s + wide * 0.07, SHADE, { under: false } );
				for ( const x of [ - 0.17, 0, 0.17 ] ) parts.box( d + ( x - 0.035 ) * long, d + ( x + 0.035 ) * long, a, b - 1.4, s + f * wide * 0.5 - 0.14, s + f * wide * 0.5 + 0.14, SHADE, { under: false } );

			}

		}

		// The cable's saddle on its head, and the light over it.
		parts.box( d - 3.2, d + 3.2, 224, top - 0.6, s - 1.7, s + 1.7, ORANGE );
		parts.box( d - 1.6, d + 1.6, top - 0.6, top + 0.8, s - 1.1, s + 1.1, ORANGE );
		parts.box( d - 0.35, d + 0.35, top + 0.8, top + 2.2, s - 0.35, s + 0.35, 0xd8261a );

	}

	const legAt = y => STAGES.find( ( [ , b ] ) => y < ( b ?? road - 1 ) ) ?? STAGES[ STAGES.length - 1 ];
	// Over the road: struts with upright flutes on each face, stepped where they meet the legs.
	for ( const [ y0, y1 ] of STRUTS ) {

		const [ , , wide, long ] = legAt( y0 ), inner = HALF - wide / 2, thick = long * 0.31;
		parts.box( d - thick, d + thick, y0, y1, - inner, inner, ORANGE );
		parts.box( d - thick - 0.35, d + thick + 0.35, y1 - 1.1, y1 + 0.5, - inner, inner, ORANGE );
		parts.box( d - thick - 0.35, d + thick + 0.35, y0, y0 + 0.9, - inner, inner, ORANGE );
		const n = Math.round( inner * 2 / 1.55 );
		for ( let i = 0; i < n; i ++ ) {

			const s = - inner + inner * 2 * ( i + 0.5 ) / n, tall = 0.62 + 0.38 * Math.abs( s ) / inner;
			for ( const f of [ - 1, 1 ] ) parts.box( d + f * thick - 0.28, d + f * thick + 0.28, y0 + 0.9 + ( 1 - tall ) * ( y1 - y0 - 2 ) * 0.5, y1 - 1.1 - ( 1 - tall ) * ( y1 - y0 - 2 ) * 0.5, s - 0.36, s + 0.36, SHADE, { under: false } );

		}

		for ( const side of [ - 1, 1 ] ) for ( const [ out, drop ] of [ [ 3.6, 1.2 ], [ 2.5, 2.8 ], [ 1.5, 5 ], [ 0.7, 8 ] ] ) {

			const a = side * inner, b = side * ( inner - out );
			parts.box( d - thick * 0.86, d + thick * 0.86, y0 - drop, y0, Math.min( a, b ), Math.max( a, b ), ORANGE );

		}

	}

	// Under it: a strut beneath the trusses, one half way down, and crosses between.
	const under = road - DEEP - 3.4, half = ( 13 + under ) / 2, [ , , wide, long ] = STAGES[ 0 ], inner = HALF - wide / 2;
	for ( const y of [ under, half ] ) for ( const f of [ - 0.3, 0.3 ] ) parts.box( d + f * long - 1.1, d + f * long + 1.1, y - 1.7, y + 1.7, - inner, inner, ORANGE );
	for ( const [ y0, y1 ] of [ [ 13.5, half - 1.7 ], [ half + 1.7, under - 1.7 ] ] ) for ( const f of [ - 0.3, 0.3 ] ) {

		parts.beam( [ d + f * long, y0, - inner ], [ d + f * long, y1, inner ], 1.6, 2, ORANGE );
		parts.beam( [ d + f * long, y0, inner ], [ d + f * long, y1, - inner ], 1.6, 2, ORANGE );

	}

}

// The deck: its slab, the trusses down each side, and what's between them, seen from below.
function deckOf( parts, deck, from, to, towers ) {

	for ( let i = Math.floor( from / PANEL ); i * PANEL < to; i ++ ) {

		const a = Math.max( 0, i * PANEL ), b = ( i + 1 ) * PANEL, y0 = deck( a ), y1 = deck( b ), m = ( a + b ) / 2, ym = ( y0 + y1 ) / 2;
		const edge = HALF - 0.3;
		parts.quad( [ a, y0 + 0.04, - edge ], [ b, y1 + 0.04, - edge ], [ b, y1 + 0.04, edge ], [ a, y0 + 0.04, edge ], [ 0, 1, 0 ], SLAB );
		parts.quad( [ a, y0 - 0.7, - edge ], [ b, y1 - 0.7, - edge ], [ b, y1 - 0.7, edge ], [ a, y0 - 0.7, edge ], [ 0, - 1, 0 ], 0x77746d );
		for ( const s of [ - HALF, HALF ] ) {

			parts.beam( [ a, y0 - 0.45, s ], [ b, y1 - 0.45, s ], 0.8, 1.1, ORANGE );
			parts.beam( [ a, y0 - DEEP, s ], [ b, y1 - DEEP, s ], 0.8, 0.8, ORANGE );
			parts.beam( [ a, y0 - DEEP, s ], [ a, y0 - 0.5, s ], 0.5, 0.45, SHADE );
			// (Leaning one way, then the other.)
			if ( i % 2 ) parts.beam( [ a, y0 - 0.6, s ], [ b, y1 - DEEP, s ], 0.5, 0.6, ORANGE );
			else parts.beam( [ a, y0 - DEEP, s ], [ b, y1 - 0.6, s ], 0.5, 0.6, ORANGE );

		}

		parts.box( a - 0.22, a + 0.22, y0 - 2.5, y0 - 0.7, - HALF, HALF, SHADE );
		parts.beam( [ a, y0 - DEEP, - HALF ], [ a, y0 - DEEP, HALF ], 0.5, 0.5, SHADE );
		parts.beam( [ a, y0 - DEEP, - HALF ], [ m, ym - DEEP, 0 ], 0.4, 0.4, SHADE );
		parts.beam( [ a, y0 - DEEP, HALF ], [ m, ym - DEEP, 0 ], 0.4, 0.4, SHADE );
		parts.beam( [ m, ym - DEEP, 0 ], [ b, y1 - DEEP, - HALF ], 0.4, 0.4, SHADE );
		parts.beam( [ m, ym - DEEP, 0 ], [ b, y1 - DEEP, HALF ], 0.4, 0.4, SHADE );

	}

	// (The walks go round the outside of the towers' legs.)
	for ( const t of towers ) for ( const side of [ - 1, 1 ] ) {

		const y = deck( t ) + 0.04, outline = AROUND.map( ( [ d, s ] ) => [ t + d, side * s ] );
		parts.upright( outline, y - 1.2, y, SLAB );

	}

}

// The walk's edge round a tower's leg: along from its middle, across from the bridge's.
const AROUND = [ [ - 17, HALF - 0.4 ], [ - 12, 21.6 ], [ 12, 21.6 ], [ 17, HALF - 0.4 ] ];

// A pair of concrete towers either side of the road, stepped at the head.
function pylon( parts, d, road, ground ) {

	for ( const side of [ - 1, 1 ] ) {

		const s = side * 18.4, foot = Math.min( ground( d, s ), ground( d - 7, s ), ground( d + 7, s ) ) - 2;
		parts.box( d - 7, d + 7, foot, road - 3, s - 4.4, s + 4.4, CONCRETE, { under: false } );
		parts.box( d - 6, d + 6, road - 3, road + 3.4, s - 3.7, s + 3.7, CONCRETE, { under: false } );
		parts.box( d - 4.6, d + 4.6, road + 3.4, road + 5.2, s - 2.8, s + 2.8, CONCRETE, { under: false } );
		if ( road - foot > 22 ) for ( const x of [ - 3.6, 0, 3.6 ] ) parts.box( d + x - 0.9, d + x + 0.9, foot, road - 5, s + side * 4.4 - 0.4, s + side * 4.4 + 0.4, CONCRETE, { under: false } );

	}

	const foot = ground( d, 0 );
	if ( road - foot > 22 ) parts.box( d - 4, d + 4, road - DEEP - 6, road - DEEP - 1, - 14, 14, CONCRETE );

}

// The steel arch over the fort at its south end, a rib each side with posts up to the deck.
function arch( parts, a, b, deck, ground ) {

	const n = 14, x0 = a + 7, x1 = b - 7, foot = Math.max( 14, ground( ( a + b ) / 2, 0 ) + 6 ), crown = deck( ( a + b ) / 2 ) - DEEP - 2.4;
	const low = i => foot + ( crown - 4 - foot ) * ( 1 - ( 2 * i / n - 1 ) ** 2 ), high = i => Math.min( crown, low( i ) + 4 + 5 * Math.abs( 2 * i / n - 1 ) );
	for ( const s of [ - HALF + 1, HALF - 1 ] ) for ( let i = 0; i < n; i ++ ) {

		const d0 = x0 + ( x1 - x0 ) * i / n, d1 = x0 + ( x1 - x0 ) * ( i + 1 ) / n;
		parts.beam( [ d0, low( i ), s ], [ d1, low( i + 1 ), s ], 1, 1.1, ORANGE );
		parts.beam( [ d0, high( i ), s ], [ d1, high( i + 1 ), s ], 1, 0.9, ORANGE );
		parts.beam( [ d0, low( i ), s ], [ d0, deck( d0 ) - DEEP, s ], 0.6, 0.6, SHADE );
		if ( i % 2 ) parts.beam( [ d0, high( i ), s ], [ d1, low( i + 1 ), s ], 0.5, 0.5, SHADE );
		else parts.beam( [ d0, low( i ), s ], [ d1, high( i + 1 ), s ], 0.5, 0.5, SHADE );
		if ( s < 0 && i ) parts.beam( [ d0, low( i ), s ], [ d0, low( i ), - s ], 0.6, 0.6, SHADE );

	}

}

// The railings: a row of upright bars outside the walks, and the rails that keep cars off them.
function railings( group, place, deck, from, to, towers ) {

	const strip = ( lines, tall, material, name ) => {

		const position = [], uv = [], index = [];
		for ( const line of lines ) {

			let along = 0;
			line.forEach( ( [ d, s ], i ) => {

				if ( i ) along += Math.hypot( d - line[ i - 1 ][ 0 ], s - line[ i - 1 ][ 1 ] );
				const y = deck( d ), k = position.length / 3;
				for ( const v of [ 0, 1 ] ) { const p = place( [ d, y + v * tall, s ] ); position.push( p.x, p.y, p.z ); uv.push( along / 2, v ); }
				if ( i ) index.push( k - 2, k, k + 1, k - 2, k + 1, k - 1 );

			} );

		}

		const geometry = new BufferGeometry();
		geometry.setAttribute( 'position', new BufferAttribute( new Float32Array( position ), 3 ) );
		geometry.setAttribute( 'uv', new BufferAttribute( new Float32Array( uv ), 2 ) );
		geometry.setIndex( index );
		geometry.computeVertexNormals();
		group.add( Object.assign( new Mesh( geometry, material ), { name } ) );

	};
	const every = side => { const line = []; for ( let d = from; d < to; d += 10 ) line.push( [ d, side ] ); line.push( [ to, side ] ); return line; };
	const outer = [ - 1, 1 ].map( side => {

		const line = every( side * ( HALF - 0.45 ) ).filter( ( [ d ] ) => towers.every( t => Math.abs( d - t ) > 17 ) );
		for ( const t of towers ) line.push( ...AROUND.map( ( [ d, s ] ) => [ t + d, side * ( s - 0.05 ) ] ) );
		return line.sort( ( a, b ) => a[ 0 ] - b[ 0 ] );

	} );
	strip( outer, 1.3, barred( bars ), 'golden-gate-railing' );
	strip( [ every( - 9.45 ), every( 9.45 ) ], 1.25, barred( rails ), 'golden-gate-railing' );

}

// The ropes the deck hangs from, 11 cm thick: each a strip turned to the camera, never drawn thinner than a dot (far off they'd
// break up into dashes) but so much the fainter.
const dot = { value: 0.001 };
function hangers( ropes ) {

	const position = [], normal = [], side = [], index = [];
	for ( const [ a, b ] of ropes ) {

		const k = position.length / 3;
		for ( const p of [ a, b ] ) for ( const s of [ - 1, 1 ] ) { position.push( p.x, p.y, p.z ); normal.push( 0.7, 0.3, 0.65 ); side.push( s ); }
		index.push( k, k + 1, k + 3, k, k + 3, k + 2 );

	}

	const geometry = new BufferGeometry();
	geometry.setAttribute( 'position', new BufferAttribute( new Float32Array( position ), 3 ) );
	geometry.setAttribute( 'normal', new BufferAttribute( new Float32Array( normal ), 3 ) );
	geometry.setAttribute( 'side', new BufferAttribute( new Float32Array( side ), 1 ) );
	geometry.setIndex( index );
	const material = new MeshStandardMaterial( { color: SHADE, roughness: 0.7, metalness: 0, side: DoubleSide, transparent: true, depthWrite: false } );
	material.onBeforeCompile = shader => {

		shader.uniforms.dot_ = dot;
		shader.vertexShader = shader.vertexShader.replace( '#include <common>', '#include <common>\nattribute float side;\nuniform float dot_;\nvarying float vShare;' )
			.replace( '#include <project_vertex>', '#include <project_vertex>\n{ float wide = max( 0.11, 1.2 * dot_ * - mvPosition.z ); vShare = 0.11 / wide; mvPosition.x += side * wide * 0.5; gl_Position = projectionMatrix * mvPosition; }' );
		shader.fragmentShader = shader.fragmentShader.replace( '#include <common>', '#include <common>\nvarying float vShare;' )
			.replace( '#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a *= vShare;' ).replace( '#include <fog_fragment>', SEEN_FAR );

	};
	material.customProgramCacheKey = () => 'golden-gate-ropes';
	const mesh = Object.assign( new Mesh( geometry, material ), { name: 'golden-gate-ropes' } );
	mesh.onBeforeRender = ( renderer, scene, camera ) => { const tall = renderer.getRenderTarget()?.height ?? renderer.domElement.height; if ( camera.isPerspectiveCamera ) dot.value = 2 / camera.projectionMatrix.elements[ 5 ] / tall; };
	return mesh;

}

// Two metres of railing as a picture: where there's steel, of 64 by 32 dots.
const bars = ( x, y ) => y > 28 || y < 3 || x % 64 < 4 || x % 4 === 0 || y > 22 && y < 24;
const rails = ( x, y ) => x < 5 || y > 26 || y > 16 && y < 21 || y > 6 && y < 11;
const pictures = new Map();
function barred( steel ) {

	if ( ! pictures.has( steel ) ) {

		const data = new Uint8Array( 64 * 32 * 4 ), [ r, g, b ] = [ ORANGE >> 16, ORANGE >> 8 & 255, ORANGE & 255 ];
		for ( let y = 0; y < 32; y ++ ) for ( let x = 0; x < 64; x ++ ) data.set( [ r, g, b, steel( x, y ) ? 255 : 0 ], ( y * 64 + x ) * 4 );
		const map = new DataTexture( data, 64, 32 );
		Object.assign( map, { wrapS: RepeatWrapping, magFilter: LinearFilter, minFilter: LinearMipmapLinearFilter, generateMipmaps: true, anisotropy: 8, colorSpace: SRGBColorSpace, needsUpdate: true } );
		// (Cut at less than the share of it that's steel: far off, where the bars run together, it stays.)
		pictures.set( steel, new MeshStandardMaterial( { map, alphaTest: 0.28, side: DoubleSide, roughness: 0.62, metalness: 0 } ) );

	}

	return pictures.get( steel );

}

// The lamp posts down both sides of the road, turned in over it, with their amber lanterns.
function lamps( group, place, deck, from, to, towers, here ) {

	const posts = new Parts( place ), glass = new Parts( place );
	for ( let d = from + 22; d < to; d += 45.72 ) for ( const side of [ - 1, 1 ] ) {

		if ( ! here( d ) || towers.some( t => Math.abs( d - t ) < 14 ) ) continue;
		const y = deck( d ), s = side * 9.9;
		posts.box( d - 0.24, d + 0.24, y, y + 1.4, s - 0.24, s + 0.24, ORANGE );
		posts.box( d - 0.13, d + 0.13, y + 1.4, y + 8.6, s - 0.13, s + 0.13, ORANGE );
		posts.beam( [ d, y + 7.4, s ], [ d, y + 8.8, s - side * 1.7 ], 0.12, 0.14, ORANGE );
		posts.beam( [ d, y + 8.8, s - side * 0.1 ], [ d, y + 8.8, s - side * 2 ], 0.12, 0.14, ORANGE );
		const a = s - side * 1.45, b = s - side * 2.05;
		posts.box( d - 0.34, d + 0.34, y + 8.7, y + 8.86, Math.min( a, b ) - 0.05, Math.max( a, b ) + 0.05, ORANGE );
		glass.box( d - 0.28, d + 0.28, y + 8.05, y + 8.7, Math.min( a, b ), Math.max( a, b ), LAMP );

	}

	group.add( ...posts.meshes( new MeshStandardMaterial( { vertexColors: true, roughness: 0.62, metalness: 0 } ), 'golden-gate-lamps' ) );
	group.add( ...glass.meshes( new MeshStandardMaterial( { vertexColors: true, roughness: 0.4, metalness: 0, emissive: LAMP, emissiveIntensity: 0.35 } ), 'golden-gate-lamps' ) );

}
