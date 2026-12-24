// What the bridges in shapes of their own are put together from (new-york-bridges.js, east-river-bridges.js): one's measures as a
// drawing has them, its cables, roadways, trusses and floors, and the blocks its cables end in.
import { Group, MeshStandardMaterial, Vector3 } from 'three';
import { Parts, hangers, steelPaint } from './bridge-parts.js';
import { lay } from './icon-art.js';
import { OWN_BRIDGES } from './own-bridges.js';

const SLAB = 0x86847e, UNDER = 0x5c5a55;

// What every one of them is drawn with: its measures, and the parts of it that are in this square.
export function measured( bridge, at ) {

	const [ e0, n0, e1, n1 ] = bridge.line, length = Math.hypot( e1 - e0, n1 - n0 ), ux = ( e1 - e0 ) / length, uy = ( n1 - n0 ) / length;
	const spot = ( d, s ) => [ e0 + ux * d - uy * s, n0 + uy * d + ux * s ];
	const place = ( [ d, y, s ] ) => { const [ e, n ] = spot( d, s ); return new Vector3( - e, y, n ); };
	const [ first, last ] = bridge.part, group = new Group(), entry = OWN_BRIDGES.find( o => o.own === bridge.own );
	const road = d => {

		const i = Math.min( Math.max( d / 10, 0 ), bridge.deck.length - 1.001 ), k = Math.floor( i );
		return bridge.deck[ k ][ 1 ] * ( 1 - i + k ) + bridge.deck[ k + 1 ][ 1 ] * ( i - k );

	};
	const [ t0, t1 ] = bridge.towers;
	return { group, place, road, length, t0, t1, top: bridge.tower_top, first, last, fall: bridge.fall ?? [], name: bridge.own, piers: [ t0, ...( entry.piers ?? [] ).map( d => t0 + d ), t1 ], heading: Math.PI + Math.atan2( uy, ux ),
		ground: ( d, s ) => Math.max( 0, at( ...spot( d, s ) ) ), here: d => d >= first && d < last, parts: new Parts( place ), ropes: [], thin: [],
		// The panels of a truss that are in this square: from, to and which.
		panels: function* ( size, from = 0, to = length ) {

			const n = Math.max( 1, Math.round( ( to - from ) / size ) );
			for ( let i = 0; i < n; i ++ ) { const a = from + ( to - from ) * i / n, c = from + ( to - from ) * ( i + 1 ) / n; if ( ( a + c ) / 2 >= first && ( a + c ) / 2 < last ) yield [ a, c, i ]; }

		},
		// A line along it at some distance out, in this square: for railings.
		line: ( side, high = road, { from = 0, to = length, step = 6 } = {} ) => {

			const a = Math.max( from, first ), z = Math.min( to, last ), points = [];
			for ( let d = a; d < z; d += step ) points.push( [ d, typeof side === 'function' ? side( d ) : side, high( d ) ] );
			if ( z > a ) points.push( [ z, typeof side === 'function' ? side( z ) : side, high( z ) ] );
			return points;

		} };

}

// Its parts made into meshes, and its ropes.
export function finish( b, { rope = 0x8b8a84 } = {} ) {

	b.group.add( ...b.parts.meshes( steelPaint(), b.name ) );
	if ( b.ropes.length ) b.group.add( hangers( b.ropes.map( ends => ends.map( b.place ) ), { colour: rope, thick: 0.09, name: `${ b.name }-ropes` } ) );
	if ( b.thin.length ) b.group.add( hangers( b.thin.map( ends => ends.map( b.place ) ), { colour: rope, thick: 0.05, name: `${ b.name }-stays` } ) );

}

// A cable's height: hung between the towers from `peak` down to `low`, and straight-ish down to each end.
export function hung( b, peak, low, foot, sag ) {

	const mid = ( b.t0 + b.t1 ) / 2;
	return d => {

		if ( d >= b.t0 && d <= b.t1 ) return low + ( peak - low ) * ( ( d - mid ) / ( b.t1 - mid ) ) ** 2;
		const [ end, head ] = d < b.t0 ? [ 0, b.t0 ] : [ b.length, b.t1 ], f = ( d - end ) / ( head - end ), base = b.road( end ) + foot;
		return base + ( peak - base ) * f - 4 * sag * f * ( 1 - f );

	};

}

export function cables( b, cable, sides, r, hex, { step = 9, from = 0, to = b.length, sides6 = 7 } = {} ) {

	const start = Math.max( b.first, from ), end = Math.min( b.last, to );
	if ( end - start < 1 ) return;
	const points = [ start, end, ...[ b.t0, b.t1 ].filter( t => t > start && t < end ) ];
	for ( let d = Math.ceil( start / step ) * step; d < end; d += step ) points.push( d );
	for ( const s of sides ) b.parts.pipe( [ ...new Set( points ) ].sort( ( p, q ) => p - q ).map( d => [ d, cable( d ), s ] ), r, sides6, hex );

}

// A roadway: its slab from side to side, `deep` thick, at its height.
export function slab( b, high, s0, s1, { deep = 0.5, hex = SLAB, under = UNDER, from = 0, to = b.length, step = 9 } = {} ) {

	for ( const [ a, c ] of b.panels( step, from, to ) ) {

		const y0 = high( a ), y1 = high( c );
		b.parts.quad( [ a, y0 + 0.03, s0 ], [ c, y1 + 0.03, s0 ], [ c, y1 + 0.03, s1 ], [ a, y0 + 0.03, s1 ], [ 0, 1, 0 ], hex );
		b.parts.quad( [ a, y0 - deep, s0 ], [ c, y1 - deep, s0 ], [ c, y1 - deep, s1 ], [ a, y0 - deep, s1 ], [ 0, - 1, 0 ], under );
		b.parts.quad( [ a, y0 - deep, s0 ], [ c, y1 - deep, s0 ], [ c, y1 + 0.03, s0 ], [ a, y0 + 0.03, s0 ], [ 0, 0, - 1 ], under );
		b.parts.quad( [ a, y0 - deep, s1 ], [ c, y1 - deep, s1 ], [ c, y1 + 0.03, s1 ], [ a, y0 + 0.03, s1 ], [ 0, 0, 1 ], under );

	}

}

// A truss down one side: its chords `low` and `high` from the road, an upright and a slope or two to a panel.
export function truss( b, s, low, high, size, hex, { chord = 0.55, web = 0.32, cross = false, skip = () => false, shade = hex, from = 0, to = b.length } = {} ) {

	const top = typeof high === 'function' ? high : () => high;
	for ( const [ a, c, i ] of b.panels( size, from, to ) ) {

		if ( skip( a, c ) ) continue;
		const y0 = b.road( a ), y1 = b.road( c ), h0 = y0 + top( a ), h1 = y1 + top( c );
		b.parts.beam( [ a, h0, s ], [ c, h1, s ], chord, chord, hex );
		b.parts.beam( [ a, y0 + low, s ], [ c, y1 + low, s ], chord, chord, hex );
		b.parts.beam( [ a, y0 + low, s ], [ a, h0, s ], web, web, shade );
		if ( cross || i % 2 ) b.parts.beam( [ a, h0, s ], [ c, y1 + low, s ], web, web * 0.8, shade );
		if ( cross || ! ( i % 2 ) ) b.parts.beam( [ a, y0 + low, s ], [ c, h1, s ], web, web * 0.8, shade );

	}

}

// The beams across under a road, and the long ones they carry.
export function floor( b, size, half, deep, hex, sides = [] ) {

	for ( const [ a, c ] of b.panels( size ) ) {

		const y0 = b.road( a ), y1 = b.road( c );
		b.parts.box( a - 0.2, a + 0.2, y0 - deep, y0 - 0.5, - half, half, hex );
		for ( const s of sides ) b.parts.beam( [ a, y0 - 0.85, s ], [ c, y1 - 0.85, s ], 0.3, 0.6, hex );

	}

}

export const GRIT = new MeshStandardMaterial( { name: 'granite', color: 0xffffff, vertexColors: true, roughness: 0.92, metalness: 0 } );

// The block of masonry a cable's end is held in, `long` m of it off the bridge's near end ( 0 ) or its far one ( 1 ), with tall blind
// arches down its sides. The road goes over it on its way down into town, so its top slopes as that does; and where a walk goes
// down between the roads, steeper than they do, there's a slot for it.
export function anchorage( b, end, long, half, hex, { over = 1.4, arches = 3 } = {} ) {

	const from = end ? b.length : 0, a = end ? from : - long, c = end ? from + long : 0;
	if ( ! b.here( end ? b.length - 0.1 : 0 ) ) return;
	const stone = new Parts( b.place ), shade = mix( hex, 0x3b3a38, 0.35 ), foot = Math.min( ...[ a, ( a + c ) / 2, c ].flatMap( d => [ - half, 0, half ].map( s => b.ground( d, s ) ) ) ) - 1.5;
	const [ fall, dip = 0, off = 0 ] = b.fall[ end ] ?? [ 0.06 ], high = b.road( from ) - over;
	const top = d => high - Math.abs( d - from ) * fall, low = d => Math.min( top( d ), high + 0.2 - Math.abs( d - from ) * dip );
	const slot = dip > fall + 0.02 ? [ off - 1.7, off + 1.7 ] : null, bands = slot ? [ [ - half, slot[ 0 ] ], [ slot[ 1 ], half ] ] : [ [ - half, half ] ];
	const level = ( y, s0, s1 ) => stone.quad( [ a, y( a ), s0 ], [ c, y( c ), s0 ], [ c, y( c ), s1 ], [ a, y( a ), s1 ], [ 0, 1, 0 ], hex );
	const wall = ( under, y, s, out ) => stone.quad( [ a, under( a ), s ], [ c, under( c ), s ], [ c, y( c ), s ], [ a, y( a ), s ], [ 0, 0, out ], hex );
	const face = ( y, s0, s1 ) => { for ( const [ d, out ] of [ [ a, - 1 ], [ c, 1 ] ] ) stone.quad( [ d, foot, s0 ], [ d, foot, s1 ], [ d, y( d ), s1 ], [ d, y( d ), s0 ], [ out, 0, 0 ], hex ); };
	for ( const [ s0, s1 ] of bands ) { level( top, s0, s1 ); face( top, s0, s1 ); }
	if ( slot ) { level( low, ...slot ); face( low, ...slot ); wall( low, top, slot[ 0 ], 1 ); wall( low, top, slot[ 1 ], - 1 ); }
	for ( const side of [ - 1, 1 ] ) {

		wall( () => foot, top, side * half, side );
		// Its cornice, down the side and round the ends.
		stone.beam( [ a, top( a ) - 1.15, side * half ], [ c, top( c ) - 1.15, side * half ], 2, 0.9, hex );
		stone.beam( [ a, top( a ) - 0.35, side * half ], [ c, top( c ) - 0.35, side * half ], 0.5, 0.7, hex );

	}

	for ( const d of [ a, c ] ) bands.forEach( ( [ s0, s1 ] ) => stone.box( d - 0.6, d + 0.6, top( d ) - 1.6, top( d ) - 0.7, s0 === - half ? s0 - 1 : s0, s1 === half ? s1 + 1 : s1, hex ) );
	stone.box( a - 0.6, c + 0.6, foot, foot + 4, - half - 0.6, half + 0.6, hex, { under: false } );
	// The piers between its arches stand out from it.
	const n = arches && arches + 1, bay = ( c - a ) / ( arches + 0.5 );
	for ( const side of [ - 1, 1 ] ) for ( let i = 0; i < n; i ++ ) {

		const d = a + ( c - a ) * i / arches, s = side * half, d0 = Math.max( a - 0.4, d - bay * 0.16 ), d1 = Math.min( c + 0.4, d + bay * 0.16 );
		stone.box( d0, d1, foot, Math.min( top( d0 ), top( d1 ) ) - 1.4, Math.min( s, s + side * 0.9 ), Math.max( s, s + side * 0.9 ), hex, { under: false } );
		if ( i === arches ) continue;
		const mid = d + ( c - a ) / arches / 2, wide = ( c - a ) / arches - bay * 0.32, spring = Math.min( top( mid - wide / 2 ), top( mid + wide / 2 ) ) - 3.2 - wide / 2, to = x => top( x ) - 1.4;
		let last = null;
		for ( let k = 0; k <= 10; k ++ ) { const t = Math.PI * k / 10, p = [ mid - Math.cos( t ) * wide / 2, spring + Math.sin( t ) * wide / 2 ]; if ( last ) stone.quad( [ last[ 0 ], last[ 1 ], s + side * 0.9 ], [ p[ 0 ], p[ 1 ], s + side * 0.9 ], [ p[ 0 ], to( p[ 0 ] ), s + side * 0.9 ], [ last[ 0 ], to( last[ 0 ] ), s + side * 0.9 ], [ 0, 0, side ], hex ); last = p; }
		stone.quad( [ mid - wide / 2, foot, s + side * 0.03 ], [ mid + wide / 2, foot, s + side * 0.03 ], [ mid + wide / 2, spring + wide * 0.42, s + side * 0.03 ], [ mid - wide / 2, spring + wide * 0.42, s + side * 0.03 ], [ 0, 0, side ], shade );

	}

	b.group.add( ...stone.meshes( lay( GRIT ), `${ b.name }-anchorage${ end }` ) );

}

export const mix = ( p, q, t ) => [ 16, 8, 0 ].reduce( ( hex, k ) => hex | Math.round( ( p >> k & 255 ) * ( 1 - t ) + ( q >> k & 255 ) * t ) << k, 0 );

// What's left of a panel when a round arch is cut out of it: hung under `head`, `half` either side of `s`.
export function arched( b, d, s, half, head, rise, thick, hex ) {

	const n = 12;
	for ( let k = 0; k < n; k ++ ) {

		const p = [ k, k + 1 ].map( i => { const t = Math.PI * i / n; return [ - Math.cos( t ) * half, head - rise + Math.sin( t ) * rise * 0.94 ]; } );
		for ( const e of [ - 1, 1 ] ) b.parts.quad( [ d + e * thick, p[ 0 ][ 1 ], s + p[ 0 ][ 0 ] ], [ d + e * thick, p[ 1 ][ 1 ], s + p[ 1 ][ 0 ] ], [ d + e * thick, head, s + p[ 1 ][ 0 ] ], [ d + e * thick, head, s + p[ 0 ][ 0 ] ], [ e, 0, 0 ], hex );
		b.parts.quad( [ d - thick, p[ 0 ][ 1 ], s + p[ 0 ][ 0 ] ], [ d + thick, p[ 0 ][ 1 ], s + p[ 0 ][ 0 ] ], [ d + thick, p[ 1 ][ 1 ], s + p[ 1 ][ 0 ] ], [ d - thick, p[ 1 ][ 1 ], s + p[ 1 ][ 0 ] ], [ 0, - 1, - ( p[ 0 ][ 0 ] + p[ 1 ][ 0 ] ) / half ], hex );

	}

}

export const GLOW = new MeshStandardMaterial( { vertexColors: true, roughness: 0.4, metalness: 0, emissive: 0xffd9a0, emissiveIntensity: 0.35 } );
