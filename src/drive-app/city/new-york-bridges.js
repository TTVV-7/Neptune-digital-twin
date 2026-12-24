// New York's big bridges in their own shapes, over the roads own-bridges.js lays: the Brooklyn's stone towers, its net of ropes and
// the wooden walk above its lanes; the Manhattan's blue steel with the subway down both sides; the Williamsburg's lattice towers and
// deep trusses; the Queensboro, which holds itself up; the George Washington's bare lattice and the Verrazzano's smooth legs, two
// floors of road each. Measures (m) are from their drawings and from photos (docs/world-drive.md).
import { DataTexture, DoubleSide, Group, LinearFilter, LinearMipmapLinearFilter, Mesh, MeshStandardMaterial, RepeatWrapping, SRGBColorSpace, Vector3 } from 'three';
import { Parts, bars, barred, flat, hangers, railing, rails, steelPaint } from './bridge-parts.js';
import { lay } from './icon-art.js';
import { OWN_BRIDGES, PROMENADE, climbing, roundPier } from './own-bridges.js';

const SLAB = 0x86847e, UNDER = 0x5c5a55, TRACK = 0x4a4540, RAIL = 0x8d8278;

export function newYorkBridge( bridge, models, { at } ) {

	const b = measured( bridge, at );
	b.group.name = bridge.id;
	KINDS[ bridge.own ]( b, models );
	return b.group;

}

// What every one of them is drawn with: its measures, and the parts of it that are in this square.
function measured( bridge, at ) {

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
function finish( b, { rope = 0x8b8a84 } = {} ) {

	b.group.add( ...b.parts.meshes( steelPaint(), b.name ) );
	if ( b.ropes.length ) b.group.add( hangers( b.ropes.map( ends => ends.map( b.place ) ), { colour: rope, thick: 0.09, name: `${ b.name }-ropes` } ) );
	if ( b.thin.length ) b.group.add( hangers( b.thin.map( ends => ends.map( b.place ) ), { colour: rope, thick: 0.05, name: `${ b.name }-stays` } ) );

}

// A cable's height: hung between the towers from `peak` down to `low`, and straight-ish down to each end.
function hung( b, peak, low, foot, sag ) {

	const mid = ( b.t0 + b.t1 ) / 2;
	return d => {

		if ( d >= b.t0 && d <= b.t1 ) return low + ( peak - low ) * ( ( d - mid ) / ( b.t1 - mid ) ) ** 2;
		const [ end, head ] = d < b.t0 ? [ 0, b.t0 ] : [ b.length, b.t1 ], f = ( d - end ) / ( head - end ), base = b.road( end ) + foot;
		return base + ( peak - base ) * f - 4 * sag * f * ( 1 - f );

	};

}

function cables( b, cable, sides, r, hex, { step = 9, from = 0, to = b.length, sides6 = 7 } = {} ) {

	const start = Math.max( b.first, from ), end = Math.min( b.last, to );
	if ( end - start < 1 ) return;
	const points = [ start, end, ...[ b.t0, b.t1 ].filter( t => t > start && t < end ) ];
	for ( let d = Math.ceil( start / step ) * step; d < end; d += step ) points.push( d );
	for ( const s of sides ) b.parts.pipe( [ ...new Set( points ) ].sort( ( p, q ) => p - q ).map( d => [ d, cable( d ), s ] ), r, sides6, hex );

}

// A roadway: its slab from side to side, `deep` thick, at its height.
function slab( b, high, s0, s1, { deep = 0.5, hex = SLAB, under = UNDER, from = 0, to = b.length, step = 9 } = {} ) {

	for ( const [ a, c ] of b.panels( step, from, to ) ) {

		const y0 = high( a ), y1 = high( c );
		b.parts.quad( [ a, y0 + 0.03, s0 ], [ c, y1 + 0.03, s0 ], [ c, y1 + 0.03, s1 ], [ a, y0 + 0.03, s1 ], [ 0, 1, 0 ], hex );
		b.parts.quad( [ a, y0 - deep, s0 ], [ c, y1 - deep, s0 ], [ c, y1 - deep, s1 ], [ a, y0 - deep, s1 ], [ 0, - 1, 0 ], under );
		b.parts.quad( [ a, y0 - deep, s0 ], [ c, y1 - deep, s0 ], [ c, y1 + 0.03, s0 ], [ a, y0 + 0.03, s0 ], [ 0, 0, - 1 ], under );
		b.parts.quad( [ a, y0 - deep, s1 ], [ c, y1 - deep, s1 ], [ c, y1 + 0.03, s1 ], [ a, y0 + 0.03, s1 ], [ 0, 0, 1 ], under );

	}

}

// A truss down one side: its chords `low` and `high` from the road, an upright and a slope or two to a panel.
function truss( b, s, low, high, size, hex, { chord = 0.55, web = 0.32, cross = false, skip = () => false, shade = hex, from = 0, to = b.length } = {} ) {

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
function floor( b, size, half, deep, hex, sides = [] ) {

	for ( const [ a, c ] of b.panels( size ) ) {

		const y0 = b.road( a ), y1 = b.road( c );
		b.parts.box( a - 0.2, a + 0.2, y0 - deep, y0 - 0.5, - half, half, hex );
		for ( const s of sides ) b.parts.beam( [ a, y0 - 0.85, s ], [ c, y1 - 0.85, s ], 0.3, 0.6, hex );

	}

}

// A pair of subway rails on their ties.
function tracks( b, s, high, from, to ) {

	for ( const [ a, c ] of b.panels( 12, from, to ) ) {

		const y0 = high( a ), y1 = high( c );
		b.parts.quad( [ a, y0 + 0.08, s - 1.35 ], [ c, y1 + 0.08, s - 1.35 ], [ c, y1 + 0.08, s + 1.35 ], [ a, y0 + 0.08, s + 1.35 ], [ 0, 1, 0 ], TRACK );
		for ( const r of [ - 0.72, 0.72 ] ) b.parts.quad( [ a, y0 + 0.24, s + r - 0.06 ], [ c, y1 + 0.24, s + r - 0.06 ], [ c, y1 + 0.24, s + r + 0.06 ], [ a, y0 + 0.24, s + r + 0.06 ], [ 0, 1, 0 ], RAIL );

	}

}

const STONE = new MeshStandardMaterial( { name: 'granite', color: 0xffffff, vertexColors: true, roughness: 0.92, metalness: 0 } );

// The block of masonry a cable's end is held in, `long` m of it off the bridge's near end ( 0 ) or its far one ( 1 ), with tall blind
// arches down its sides. The road goes over it on its way down into town, so its top slopes as that does; and where a walk goes
// down between the roads, steeper than they do, there's a slot for it.
function anchorage( b, end, long, half, hex, { over = 1.4, arches = 3 } = {} ) {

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

	b.group.add( ...stone.meshes( lay( STONE ), `${ b.name }-anchorage${ end }` ) );

}

const mix = ( p, q, t ) => [ 16, 8, 0 ].reduce( ( hex, k ) => hex | Math.round( ( p >> k & 255 ) * ( 1 - t ) + ( q >> k & 255 ) * t ) << k, 0 );

// Planks laid across a walk: two metres of them, along and across.
let boards = null;
function planks() {

	if ( boards ) return boards;
	const data = new Uint8Array( 64 * 64 * 4 );
	for ( let y = 0; y < 64; y ++ ) for ( let x = 0; x < 64; x ++ ) {

		const plank = Math.floor( x / 5.34 ), tone = 0.82 + 0.3 * ( ( Math.sin( plank * 91.7 ) * 43758.5 % 1 + 1 ) % 1 ), gap = x % 5.34 < 0.9 ? 0.42 : 1, grain = 0.94 + 0.12 * ( ( Math.sin( plank * 17 + Math.floor( y / 9 ) * 7.3 ) * 9631.7 % 1 + 1 ) % 1 );
		data.set( [ 0x8d, 0x7c, 0x68 ].map( v => Math.min( 255, v * tone * gap * grain ) ).concat( 255 ), ( y * 64 + x ) * 4 );

	}

	const map = Object.assign( new DataTexture( data, 64, 64 ), { wrapS: RepeatWrapping, wrapT: RepeatWrapping, magFilter: LinearFilter, minFilter: LinearMipmapLinearFilter, generateMipmaps: true, anisotropy: 8, colorSpace: SRGBColorSpace, needsUpdate: true } );
	return boards = new MeshStandardMaterial( { map, roughness: 0.9, metalness: 0, side: DoubleSide } );

}

// ---------------------------------------------------------------------------------------------------- Brooklyn

const BUFF = 0xa8957a, BUFFSHADE = 0x8f7f68, GRANITE = 0xb7a88f;

function brooklyn( b, models ) {

	const { parts, road, t0, t1 } = b, near = d => Math.min( Math.abs( d - t0 ), Math.abs( d - t1 ) );
	const OUTER = 13, INNER = 3.25, PANEL = 6.1, HIGH = 5;
	for ( const t of [ t0, t1 ] ) if ( b.here( t ) ) stand( b, models[ 'brooklyn-tower' ], t );
	// Four cables from tower to tower, and the ropes: straight down to the trusses, and out from each tower like a fan.
	const saddle = b.top - 4.2, cable = hung( b, saddle, road( ( t0 + t1 ) / 2 ) + 2.2, 1, 12.5 ), sides = [ - OUTER, - INNER, INNER, OUTER ];
	cables( b, cable, sides, 0.24, 0xb0a792 );
	for ( const s of sides ) {

		for ( let i = 1; i < b.length / 4.6; i ++ ) { const d = i * 4.6, y = cable( d ); if ( b.here( d ) && near( d ) > ( Math.abs( s ) < 5 ? 14.5 : 7.5 ) && y > road( d ) + 2 ) b.thin.push( [ [ d, road( d ) + 0.2, s ], [ d, y, s ] ] ); }
		for ( const t of [ t0, t1 ] ) for ( const way of [ - 1, 1 ] ) for ( let i = 1; i <= 15; i ++ ) {

			const d = t + way * ( 9 + i * 7.6 );
			if ( b.here( t ) ) b.thin.push( [ [ d, road( d ) + 0.4, s ], [ t + way * 5.4, saddle - 1.2 - i * 0.05, s ] ] );

		}

	}

	// The deck: a truss down each side and one either side of the promenade, beams over the lanes at its height.
	slab( b, road, - OUTER, OUTER );
	floor( b, PANEL, OUTER, 1.3, BUFFSHADE, [ - 9.5, - 6, 6, 9.5 ] );
	const through = ( a, c ) => near( ( a + c ) / 2 ) < 8.4;
	for ( const s of [ - OUTER, OUTER ] ) truss( b, s, - 0.7, HIGH, PANEL, BUFF, { shade: BUFFSHADE, cross: true, chord: 0.5, web: 0.26 } );
	for ( const s of [ - INNER, INNER ] ) truss( b, s, 0, HIGH, PANEL, BUFF, { shade: BUFFSHADE, cross: true, chord: 0.42, web: 0.24, skip: through } );
	const walk = d => road( d ) + PROMENADE.up * climbing( Math.min( d, b.length - d ) / PROMENADE.climb );
	for ( const [ a ] of b.panels( PANEL * 1.5 ) ) if ( near( a ) > 8.6 ) for ( const side of [ - 1, 1 ] ) parts.box( a - 0.16, a + 0.16, road( a ) + HIGH - 0.12, road( a ) + HIGH + 0.28, Math.min( side * INNER, side * OUTER ), Math.max( side * INNER, side * OUTER ), BUFF );
	// The promenade: boards between two railings, going round the pier in the middle of each tower.
	const bridge = { t0, t1 }, inner = d => roundPier( d, bridge ) * ( PROMENADE.round - 1.5 ), outer = d => 2.3 + roundPier( d, bridge ) * ( PROMENADE.round + 1.5 - 2.3 );
	const wood = new WalkStrip( b ), step = 3.05;
	for ( const [ a, c ] of b.panels( step ) ) for ( const side of [ - 1, 1 ] ) {

		wood.strip( a, c, walk( a ) + 0.2, walk( c ) + 0.2, side * inner( a ), side * outer( a ), side * inner( c ), side * outer( c ) );
		parts.beam( [ a, walk( a ) - 0.12, side * outer( a ) ], [ c, walk( c ) - 0.12, side * outer( c ) ], 0.16, 0.5, BUFFSHADE );
		if ( inner( ( a + c ) / 2 ) > 0.05 ) parts.beam( [ a, walk( a ) - 0.12, side * inner( a ) ], [ c, walk( c ) - 0.12, side * inner( c ) ], 0.16, 0.5, BUFFSHADE );

	}

	b.group.add( ...wood.meshes( planks(), 'brooklyn-boards' ) );
	for ( const [ a ] of b.panels( PANEL ) ) if ( near( a ) > 14 ) parts.box( a - 0.12, a + 0.12, walk( a ) - 0.45, walk( a ) - 0.05, - INNER, INNER, BUFFSHADE );
	const rail = d => walk( d ) + 0.2, lines = [ - 1, 1 ].map( side => b.line( d => side * outer( d ), rail, { step: 3 } ) );
	for ( const t of [ t0, t1 ] ) for ( const side of [ - 1, 1 ] ) lines.push( b.line( d => side * inner( d ), rail, { from: t - 13.9, to: t + 13.9, step: 1.5 } ) );
	b.group.add( railing( b.place, road, lines.filter( line => line.length > 1 ), 1.15, barred( bars, 0x7d7263 ), 'brooklyn-railing' ) );
	lamps( b, walk, [ - 1, 1 ].map( side => d => side * ( outer( d ) + 0.1 ) ), 27.5 );
	// Its ends: a block of granite each, the road on its back.
	for ( const end of [ 0, 1 ] ) anchorage( b, end, 42, 17.2, GRANITE );
	finish( b, { rope: 0xa7a294 } );

}

// A strip of ground laid along a bridge, its boards across it.
class WalkStrip {

	constructor( b ) { this.place = b.place; this.position = []; this.normal = []; this.uv = []; }

	strip( a, c, y0, y1, i0, o0, i1, o1 ) {

		if ( Math.abs( o0 - i0 ) < 0.02 && Math.abs( o1 - i1 ) < 0.02 ) return;
		const corners = [ [ a, y0, i0 ], [ c, y1, i1 ], [ c, y1, o1 ], [ a, y0, o0 ] ], turn = ( o0 + o1 - i0 - i1 ) > 0 ? [ 0, 1, 2, 0, 2, 3 ] : [ 0, 2, 1, 0, 3, 2 ];
		for ( const k of turn ) { const p = this.place( corners[ k ] ); this.position.push( p.x, p.y, p.z ); this.normal.push( 0, 1, 0 ); this.uv.push( corners[ k ][ 0 ] / 2, corners[ k ][ 2 ] / 2 ); }

	}

	meshes( material, name ) {

		if ( ! this.position.length ) return [];
		return [ Object.assign( new Mesh( flat( this ), material ), { name } ) ];

	}

}

// The lamp posts of a walk: a slender post with a pair of globes.
function lamps( b, high, sides, gap ) {

	const glass = new Parts( b.place );
	for ( let i = 0; i * gap < b.length; i ++ ) for ( const [ k, side ] of sides.entries() ) {

		const d = ( i + ( k ? 0.5 : 0 ) ) * gap + 6, s = side( d );
		if ( ! b.here( d ) || Math.min( Math.abs( d - b.t0 ), Math.abs( d - b.t1 ) ) < 16 ) continue;
		const y = high( d );
		b.parts.box( d - 0.07, d + 0.07, y, y + 4.1, s - 0.07, s + 0.07, 0x3d4a42 );
		b.parts.box( d - 0.55, d + 0.55, y + 3.9, y + 4, s - 0.05, s + 0.05, 0x3d4a42 );
		for ( const e of [ - 0.5, 0.5 ] ) glass.box( d + e - 0.17, d + e + 0.17, y + 4, y + 4.38, s - 0.17, s + 0.17, 0xffe6bd );

	}

	b.group.add( ...glass.meshes( GLOW, `${ b.name }-lamps` ) );

}

const GLOW = new MeshStandardMaterial( { vertexColors: true, roughness: 0.4, metalness: 0, emissive: 0xffd9a0, emissiveIntensity: 0.35 } );

// A model stood on the bridge's line, facing along it.
function stand( b, model, d, { y = 0, turn = 0 } = {} ) {

	if ( ! model ) return;
	const copy = model.clone();
	copy.position.copy( b.place( [ d, y, 0 ] ) );
	copy.rotation.y = b.heading + turn;
	b.group.add( copy );

}

// ---------------------------------------------------------------------------------------------------- Manhattan

const BLUE = 0x7f98a8, BLUESHADE = 0x6a8293;

function manhattan( b ) {

	const { parts, road, t0, t1 } = b, near = d => Math.min( Math.abs( d - t0 ), Math.abs( d - t1 ) );
	const SIDES = [ - 14.6, - 6.1, 6.1, 14.6 ], PANEL = 5.55, HIGH = 7.2;
	for ( const t of [ t0, t1 ] ) if ( b.here( t ) ) manhattanTower( b, t );
	const cable = hung( b, b.top - 4.4, road( ( t0 + t1 ) / 2 ) + 9.5, 8.5, 9 );
	cables( b, cable, SIDES, 0.3, BLUE );
	for ( const s of SIDES ) for ( const [ d ] of b.panels( PANEL ) ) { const y = cable( d ); if ( near( d ) > 5 && y > road( d ) + HIGH + 0.8 ) for ( const e of [ - 0.3, 0.3 ] ) b.ropes.push( [ [ d + e, road( d ) + HIGH, s ], [ d + e, y, s ] ] ); }
	// Four trusses, as deep as the space between its two floors.
	const through = ( a, c ) => near( ( a + c ) / 2 ) < 2.6;
	for ( const s of SIDES ) truss( b, s, - 0.7, HIGH, PANEL, BLUE, { shade: BLUESHADE, chord: 0.62, web: 0.36, skip: through } );
	slab( b, road, - 15, 15 );
	floor( b, PANEL, 18.3, 1.6, BLUESHADE, [ - 10.3, - 3, 3, 10.3 ] );
	// The upper roads, up off the lower floor over the first of it; under them, where there's room, the subway.
	const up = d => 5.6 * climbing( Math.min( d, b.length - d ) / 170 ), high = d => road( d ) + up( d );
	for ( const side of [ - 1, 1 ] ) {

		const [ a, c ] = [ side * 6.5, side * 14.2 ].sort( ( p, q ) => p - q );
		slab( b, high, a, c, { deep: 0.45, from: 14, to: b.length - 14 } );
		for ( const [ d ] of b.panels( PANEL ) ) if ( up( d ) > 1.2 ) parts.box( d - 0.18, d + 0.18, high( d ) - 1, high( d ) - 0.45, a, c, BLUESHADE );
		for ( const s of [ 8.4, 12.2 ] ) tracks( b, side * s, road, 128, b.length - 128 );
		// The walk outside, round the towers' legs.
		const out = d => side * ( 18.3 + 2.5 * climbing( 2 - near( d ) / 9 ) ), within = d => side * ( 15 + 2.4 * climbing( 2 - near( d ) / 9 ) );
		for ( const [ d, e ] of b.panels( 4.5 ) ) {

			parts.quad( [ d, road( d ) + 0.03, within( d ) ], [ e, road( e ) + 0.03, within( e ) ], [ e, road( e ) + 0.03, out( e ) ], [ d, road( d ) + 0.03, out( d ) ], [ 0, 1, 0 ], SLAB );
			parts.quad( [ d, road( d ) - 0.4, within( d ) ], [ e, road( e ) - 0.4, within( e ) ], [ e, road( e ) - 0.4, out( e ) ], [ d, road( d ) - 0.4, out( d ) ], [ 0, - 1, 0 ], UNDER );
			parts.beam( [ d, road( d ) - 0.2, out( d ) ], [ e, road( e ) - 0.2, out( e ) ], 0.2, 0.5, BLUESHADE );

		}

		b.group.add( railing( b.place, road, [ b.line( out ) ], 2.3, barred( bars, BLUE ), 'manhattan-railing' ), railing( b.place, road, [ b.line( d => side * 5.75 ), b.line( side * 6.85, high, { from: 14, to: b.length - 14 } ), b.line( side * 13.95, high, { from: 14, to: b.length - 14 } ) ], 0.95, barred( rails, BLUESHADE ), 'manhattan-railing' ) );

	}

	// Its ends: the great granite blocks, with a tall arch through each for the street beneath.
	for ( const end of [ 0, 1 ] ) anchorage( b, end, 58, 18.6, 0xb9b1a2 );
	finish( b, { rope: 0x8397a4 } );

}

// Two steel frames of four legs in a line across, crossed between the outer pairs, with an arch over the middle road.
function manhattanTower( b, d ) {

	const { parts, road } = b, y = road( d ), top = b.top, C = BLUE, D = BLUESHADE;
	const foot = Math.min( 0, ...[ - 14, 0, 14 ].map( s => b.ground( d, s ) ) ) - 5, base = Math.max( 7, Math.max( ...[ - 14, 0, 14 ].map( s => b.ground( d, s ) ) ) + 3 );
	parts.box( d - 11.5, d + 11.5, foot, base - 1.4, - 21.5, 21.5, 0xa9a294 );
	parts.box( d - 10.6, d + 10.6, base - 1.4, base, - 20.6, 20.6, 0xb6ae9f );
	const deep = h => 2.15 + 2.6 * ( ( top - 9 - Math.min( h, top - 9 ) ) / ( top - 9 - base ) ) ** 1.7;	// (Half a leg's length along the bridge: wide at the foot.)
	const levels = [ base, base + 9, y - 9.5, y + HEAD, y + 25, y + 37, top - 9 ];
	for ( const s of [ - 14.6, - 6.1, 6.1, 14.6 ] ) {

		const w = 1.05;
		for ( let i = 1; i < 9; i ++ ) {

			const h0 = base + ( top - 9 - base ) * ( i - 1 ) / 8, h1 = base + ( top - 9 - base ) * i / 8, a0 = deep( h0 ), a1 = deep( h1 );
			for ( const e of [ - 1, 1 ] ) {

				parts.quad( [ d + e * a0, h0, s - w ], [ d + e * a0, h0, s + w ], [ d + e * a1, h1, s + w ], [ d + e * a1, h1, s - w ], [ e, 0.1, 0 ], C );
				parts.quad( [ d - a0, h0, s + e * w ], [ d + a0, h0, s + e * w ], [ d + a1, h1, s + e * w ], [ d - a1, h1, s + e * w ], [ 0, 0, e ], C );
				// (A rib up each corner of the face.)
				for ( const f of [ - 1, 1 ] ) parts.beam( [ d + e * ( a0 + 0.1 ), h0, s + f * w * 0.82 ], [ d + e * ( a1 + 0.1 ), h1, s + f * w * 0.82 ], 0.34, 0.34, D );

			}

			parts.box( d - a1 - 0.18, d + a1 + 0.18, h1 - 0.3, h1 + 0.3, s - w - 0.16, s + w + 0.16, D );

		}

		// Its head: the cable's saddle in a little house, and a ball on a spike over it.
		parts.box( d - 2.7, d + 2.7, top - 9, top - 7.6, s - 1.6, s + 1.6, C );
		parts.box( d - 2.1, d + 2.1, top - 7.6, top - 3.4, s - 1.25, s + 1.25, C );
		parts.box( d - 2.5, d + 2.5, top - 3.4, top - 2.7, s - 1.6, s + 1.6, D );
		const ring = Array.from( { length: 8 }, ( _, i ) => [ Math.cos( i * Math.PI / 4 ), Math.sin( i * Math.PI / 4 ) ] );
		for ( const [ r0, r1, h0, h1 ] of [ [ 1.2, 0.7, - 2.7, - 1.6 ], [ 0.55, 1.15, - 1.6, - 0.8 ], [ 1.15, 1.15, - 0.8, 0 ], [ 1.15, 0.5, 0, 0.85 ], [ 0.2, 0.05, 0.85, 3 ] ] ) ring.forEach( ( [ x, z ], i ) => { const [ u, v ] = ring[ ( i + 1 ) % 8 ]; parts.quad( [ d + x * r0, top + h0, s + z * r0 ], [ d + u * r0, top + h0, s + v * r0 ], [ d + u * r1, top + h1, s + v * r1 ], [ d + x * r1, top + h1, s + z * r1 ], [ x + u, 0.3, z + v ], 0x6f8f86 ); } );

	}

	// The side bays: struts across and a cross in each panel, on both faces.
	for ( const side of [ - 1, 1 ] ) for ( const e of [ - 1, 1 ] ) for ( let i = 1; i < levels.length; i ++ ) {

		const h0 = levels[ i - 1 ], h1 = levels[ i ], a = d + e * deep( ( h0 + h1 ) / 2 ) * 0.86, s0 = side * 7.1, s1 = side * 13.6, [ p, q ] = [ s0, s1 ].sort( ( u, v ) => u - v );
		parts.box( a - 0.35, a + 0.35, h1 - 0.9, h1 + 0.5, p, q, C );
		// (Open where the subway and the upper road go through.)
		if ( i === 3 ) { arched( b, a, side * 10.35, 3.25, h1 - 0.9, 3, 0.35, D ); continue; }
		parts.beam( [ a, h0 + 0.4, s0 ], [ a, h1 - 0.8, s1 ], 0.62, 0.5, D );
		parts.beam( [ a, h0 + 0.4, s1 ], [ a, h1 - 0.8, s0 ], 0.62, 0.5, D );

	}

	// The middle bay: open right up, but for a strut under the road, one with an arch in it high over that, and the arch at the head.
	for ( const e of [ - 1, 1 ] ) {

		const a = h => d + e * deep( h ) * 0.86;
		parts.box( a( y - 5 ) - 0.4, a( y - 5 ) + 0.4, y - 9.9, y - 1.4, - 5.1, 5.1, C );
		parts.box( a( top ) - 0.45, a( top ) + 0.45, top - 14.5, top - 9.2, - 5.1, 5.1, C );
		arched( b, a( top ), 0, 5.05, top - 14.5, 5.05, 0.45, C );
		parts.box( a( y ) - 0.4, a( y ) + 0.4, y + 25, y + 27.4, - 5.1, 5.1, C );
		arched( b, a( y ), 0, 5.05, y + 25, 5.05, 0.4, D );

	}

	parts.box( d - 2.6, d + 2.6, top - 9.4, top - 8.6, - 16.6, 16.6, C );
	parts.box( d - 3.1, d + 3.1, top - 8.6, top - 8, - 17.1, 17.1, D );

}

const HEAD = 15.5;		// how high over the Manhattan's road its towers' side bays are open

// What's left of a panel when a round arch is cut out of it: hung under `head`, `half` either side of `s`.
function arched( b, d, s, half, head, rise, thick, hex ) {

	const n = 12;
	for ( let k = 0; k < n; k ++ ) {

		const p = [ k, k + 1 ].map( i => { const t = Math.PI * i / n; return [ - Math.cos( t ) * half, head - rise + Math.sin( t ) * rise * 0.94 ]; } );
		for ( const e of [ - 1, 1 ] ) b.parts.quad( [ d + e * thick, p[ 0 ][ 1 ], s + p[ 0 ][ 0 ] ], [ d + e * thick, p[ 1 ][ 1 ], s + p[ 1 ][ 0 ] ], [ d + e * thick, head, s + p[ 1 ][ 0 ] ], [ d + e * thick, head, s + p[ 0 ][ 0 ] ], [ e, 0, 0 ], hex );
		b.parts.quad( [ d - thick, p[ 0 ][ 1 ], s + p[ 0 ][ 0 ] ], [ d + thick, p[ 0 ][ 1 ], s + p[ 0 ][ 0 ] ], [ d + thick, p[ 1 ][ 1 ], s + p[ 1 ][ 0 ] ], [ d - thick, p[ 1 ][ 1 ], s + p[ 1 ][ 0 ] ], [ 0, - 1, - ( p[ 0 ][ 0 ] + p[ 1 ][ 0 ] ) / half ], hex );

	}

}

// ---------------------------------------------------------------------------------------------------- Williamsburg

const GREY = 0x9a9793, GREYSHADE = 0x827f7b;

function williamsburg( b ) {

	const { parts, road, t0, t1 } = b, near = d => Math.min( Math.abs( d - t0 ), Math.abs( d - t1 ) );
	const TRUSS = 11.3, PANEL = 6.1, HIGH = 10.6;
	for ( const t of [ t0, t1 ] ) if ( b.here( t ) ) williamsburgTower( b, t );
	const cable = hung( b, b.top - 1.6, road( ( t0 + t1 ) / 2 ) + HIGH + 1.5, HIGH + 1, 1.2 ), sides = [ - TRUSS - 0.8, - TRUSS + 0.8, TRUSS - 0.8, TRUSS + 0.8 ];
	cables( b, cable, sides, 0.27, 0x8d8a85 );
	// (Hung only between its towers: the ends hold themselves up.)
	for ( const s of sides ) for ( const [ d ] of b.panels( PANEL, t0, t1 ) ) { const y = cable( d ); if ( near( d ) > 6 && y > road( d ) + HIGH + 0.5 ) b.ropes.push( [ [ d, road( d ) + HIGH, s ], [ d, y, s ] ] ); }
	slab( b, road, - 17.8, 17.8 );
	floor( b, PANEL, 17.8, 1.7, GREYSHADE, [ - 14.7, - 8, - 3, 3, 8, 14.7 ] );
	for ( const s of [ - TRUSS, TRUSS ] ) truss( b, s, - 1.2, HIGH, PANEL, GREY, { shade: GREYSHADE, cross: true, chord: 0.8, web: 0.42 } );
	// Over the inner roads: beams from truss to truss, a cross between each two, and the walks hung from them over the tracks.
	const walk = d => road( d ) + 6.4;
	for ( const [ a, c, i ] of b.panels( PANEL ) ) {

		const y0 = road( a ) + HIGH, y1 = road( c ) + HIGH;
		parts.box( a - 0.22, a + 0.22, y0 - 0.5, y0 + 0.2, - TRUSS, TRUSS, GREYSHADE );
		if ( i % 2 ) { parts.beam( [ a, y0, - TRUSS ], [ c, y1, TRUSS ], 0.24, 0.24, GREYSHADE ); parts.beam( [ a, y0, TRUSS ], [ c, y1, - TRUSS ], 0.24, 0.24, GREYSHADE ); }
		parts.box( a - 0.18, a + 0.18, walk( a ) - 0.6, walk( a ) - 0.12, - TRUSS, TRUSS, GREYSHADE );

	}

	slab( b, walk, - 4.5, 4.5, { deep: 0.2, hex: 0x8a5a52 } );
	b.group.add( railing( b.place, walk, [ - 4.45, - 0.45, 0.45, 4.45 ].map( s => b.line( s, walk ) ), 1.5, barred( bars, 0xa5625c ), 'williamsburg-railing' ) );
	b.group.add( railing( b.place, road, [ - 17.7, - 10.95, - 4.6, 4.6, 10.95, 17.7 ].map( s => b.line( s ) ), 1.05, barred( rails, GREYSHADE ), 'williamsburg-railing' ) );
	for ( const s of [ - 2.1, 2.1 ] ) tracks( b, s, road, 0, b.length );
	// The steel legs under its ends, half way to the shore.
	for ( const d of [ t0 - 92, t1 + 92 ] ) if ( b.here( d ) ) for ( const s of [ - TRUSS, TRUSS ] ) {

		const foot = b.ground( d, s ) - 1, y = road( d ) - 1.6;
		for ( const e of [ - 1, 1 ] ) parts.beam( [ d + e * 5, foot, s ], [ d + e * 1.2, y, s ], 1.2, 1.2, GREY );
		for ( const f of [ 0.3, 0.62 ] ) parts.beam( [ d - 5 + 3.8 * f, foot + ( y - foot ) * f, s ], [ d + 5 - 3.8 * f, foot + ( y - foot ) * f, s ], 0.6, 0.6, GREYSHADE );
		if ( s < 0 ) parts.beam( [ d, y - 1, - TRUSS ], [ d, y - 1, TRUSS ], 1, 1.4, GREY );

	}

	for ( const end of [ 0, 1 ] ) anchorage( b, end, 36, 18.4, 0xb3a892, { arches: 2 } );
	finish( b );

}

// Two open legs of lattice, wide at the foot along the bridge, leaning in a little to a deep portal at the head.
function williamsburgTower( b, d ) {

	const { parts, road } = b, y = road( d ), top = b.top;
	const foot = Math.min( 0, ...[ - 12, 12 ].map( s => b.ground( d, s ) ) ) - 5, base = Math.max( 6, Math.max( ...[ - 12, 12 ].map( s => b.ground( d, s ) ) ) + 2.5 );
	for ( const s of [ - 15, 15 ] ) { parts.box( d - 13, d + 13, foot, base - 1, s - 8.5, s + 8.5, 0xa8a090 ); parts.box( d - 12.2, d + 12.2, base - 1, base, s - 7.7, s + 7.7, 0xb4ab9a ); }
	// (Half its length along the bridge, and how far out its leg's middle is, by height.)
	const long = h => h < y ? 5 + 6 * ( ( y - h ) / ( y - base ) ) : 5 - 2.4 * ( h - y ) / ( top - y ), out = h => 20.7 - 8.7 * Math.max( 0, ( h - y - 6 ) / ( top - y - 6 ) ), W = 2;
	const levels = [ base, base + ( y - base ) * 0.36, base + ( y - base ) * 0.72, y + 1, y + 13, y + 25, y + 37, y + 48, top - 1 ];
	for ( const side of [ - 1, 1 ] ) {

		for ( let i = 1; i < levels.length; i ++ ) {

			const h0 = levels[ i - 1 ], h1 = levels[ i ], c = h => [ [ - 1, - 1 ], [ 1, - 1 ], [ 1, 1 ], [ - 1, 1 ] ].map( ( [ e, f ] ) => [ d + e * long( h ), h, side * out( h ) + f * W ] ), p = c( h0 ), q = c( h1 );
			for ( let k = 0; k < 4; k ++ ) {

				const m = ( k + 1 ) % 4;
				parts.beam( p[ k ], q[ k ], 0.95, 0.95, GREY );
				parts.beam( q[ k ], q[ m ], 0.6, 0.6, GREY );
				parts.beam( p[ k ], q[ m ], 0.4, 0.4, GREYSHADE );
				parts.beam( p[ m ], q[ k ], 0.4, 0.4, GREYSHADE );

			}

		}

		parts.box( d - 4, d + 4, top - 1, top + 0.8, side * out( top ) - 3, side * out( top ) + 3, GREY );

	}

	// Between them: great crosses over the road and under it, struts at the ends of each.
	for ( const e of [ - 1, 1 ] ) for ( const [ h0, h1 ] of [ [ base + 3, y - 5 ], [ y + 15, y + 34 ], [ y + 34, top - 4 ] ] ) {

		const s = h => out( h ) - W, a = h => d + e * long( h );
		parts.beam( [ a( h0 ), h0, - s( h0 ) ], [ a( h1 ), h1, s( h1 ) ], 0.85, 0.85, GREY );
		parts.beam( [ a( h0 ), h0, s( h0 ) ], [ a( h1 ), h1, - s( h1 ) ], 0.85, 0.85, GREY );
		for ( const h of [ h0, h1 ] ) { parts.beam( [ a( h ), h - 1.2, - s( h ) ], [ a( h ), h - 1.2, s( h ) ], 0.6, 0.6, GREY ); parts.beam( [ a( h ), h + 1.2, - s( h ) ], [ a( h ), h + 1.2, s( h ) ], 0.6, 0.6, GREY ); }

	}

}

// ---------------------------------------------------------------------------------------------------- Queensboro

const TAN = 0x9c8468, TANSHADE = 0x857058;

function queensboro( b ) {

	const { parts, road, piers } = b, SIDE = 9.15, PANEL = 12.3, FLOOR = 7.4;
	// Its height over the road: up in a curve to a peak at each pier, low half way across and at its ends.
	const PEAK = 40, LOW = 13.5, stops = [ 0, ...piers, b.length ];
	const high = d => {

		let i = 1;
		while ( i < stops.length - 1 && d > stops[ i ] ) i ++;
		const [ a, c ] = [ stops[ i - 1 ], stops[ i ] ], t = ( d - a ) / ( c - a ), end = i === 1 ? 1 - t : i === stops.length - 1 ? t : Math.abs( t - 0.5 ) < 1e-6 ? 1 : 1 - Math.abs( 2 * t - 1 );
		// (`end`: 0 at a pier, 1 where it's lowest.)
		return LOW + ( PEAK - LOW ) * ( 1 - end ) ** ( c - a > 250 ? 3.1 : 2 );

	};
	for ( const d of piers ) if ( b.here( d ) ) queensboroPier( b, d, high( d ), SIDE );
	slab( b, road, - 14.4, 14.4 );
	slab( b, d => road( d ) + FLOOR, - 8.7, 8.7, { deep: 0.5 } );
	floor( b, PANEL / 2, 14.4, 1.6, TANSHADE, [ - 12.4, - 4.5, 0, 4.5, 12.4 ] );
	for ( let k = 1; k < stops.length; k ++ ) for ( const [ a, c, i ] of b.panels( PANEL, stops[ k - 1 ], stops[ k ] ) ) {

		const y0 = road( a ), y1 = road( c ), h0 = y0 + high( a ), h1 = y1 + high( c ), n = Math.round( ( stops[ k ] - stops[ k - 1 ] ) / PANEL ), up = k === 1 ? true : k === stops.length - 1 ? false : i >= n / 2;
		for ( const s of [ - SIDE, SIDE ] ) {

			parts.beam( [ a, h0, s ], [ c, h1, s ], 1, 1.1, TAN );
			parts.beam( [ a, y0 - 1, s ], [ c, y1 - 1, s ], 1, 1.2, TAN );
			parts.beam( [ a, y0 - 1, s ], [ a, h0, s ], 0.7, 0.6, TANSHADE );
			parts.beam( [ a, y0 + FLOOR - 0.6, s ], [ c, y1 + FLOOR - 0.6, s ], 0.6, 0.8, TAN );
			// (Sloping down away from the nearer pier; a second slope half way where it's tall.)
			const [ p, q ] = up ? [ [ c, y1, h1 ], [ a, y0 ] ] : [ [ a, y0, h0 ], [ c, y1 ] ];
			parts.beam( [ p[ 0 ], p[ 2 ], s ], [ q[ 0 ], q[ 1 ] - 1, s ], 0.75, 0.6, TANSHADE );
			if ( h0 - y0 > 19 ) { const m = ( a + c ) / 2, ym = ( p[ 2 ] + q[ 1 ] - 1 ) / 2; parts.beam( [ m, ym, s ], [ m, road( m ) - 1, s ], 0.45, 0.45, TANSHADE ); parts.beam( [ m, ym, s ], [ p[ 0 ], p[ 1 ] - 1, s ], 0.45, 0.45, TANSHADE ); }

		}

		parts.box( a - 0.3, a + 0.3, h0 - 0.8, h0 + 0.2, - SIDE, SIDE, TANSHADE );
		parts.box( a - 0.3, a + 0.3, y0 + FLOOR - 1.3, y0 + FLOOR - 0.5, - SIDE, SIDE, TANSHADE );
		if ( high( a ) > 16 ) parts.box( a - 0.25, a + 0.25, y0 + FLOOR + 6.2, y0 + FLOOR + 6.8, - SIDE, SIDE, TANSHADE );
		parts.beam( [ a, h0, - SIDE ], [ c, h1, SIDE ], 0.34, 0.34, TANSHADE );
		parts.beam( [ a, h0, SIDE ], [ c, h1, - SIDE ], 0.34, 0.34, TANSHADE );

	}

	const deck = d => road( d ) + FLOOR;
	b.group.add( railing( b.place, road, [ - 14.3, 14.3 ].map( s => b.line( s ) ), 1.4, barred( bars, TANSHADE ), 'queensboro-railing' ),
		railing( b.place, road, [ ...[ - 10, - 8.85, 8.85, 10 ].map( s => b.line( s ) ), ...[ - 8.4, 8.4 ].map( s => b.line( s, deck ) ) ], 1.05, barred( rails, TANSHADE ), 'queensboro-railing' ) );
	parts.box( Math.max( b.first, 0 ), Math.min( b.last, b.length ), - 60, - 59.5, 0, 0.1, TAN );	// (Far under the river: nothing to see. It keeps an empty square's bridge from having no mesh at all.)
	finish( b );

}

// A pier of stone, a frame of steel over it, and the spires on its head.
function queensboroPier( b, d, high, side ) {

	const { parts, road } = b, y = road( d ), foot = Math.min( 0, b.ground( d, 0 ) ) - 5, head = y + high;
	const stone = new Parts( b.place );
	for ( const s of [ - side, side ] ) {

		stone.box( d - 4.6, d + 4.6, foot, y - 5, s - 4.4, s + 4.4, 0xb9ad97 );
		stone.box( d - 5.1, d + 5.1, y - 5, y - 3.6, s - 4.9, s + 4.9, 0xc2b69f );

	}

	stone.box( d - 3.6, d + 3.6, y - 13, y - 5, - side, side, 0xb9ad97 );
	b.group.add( ...stone.meshes( lay( STONE ), 'queensboro-piers' ) );
	for ( const s of [ - side, side ] ) {

		parts.box( d - 1.5, d + 1.5, y - 3.6, head + 1, s - 0.95, s + 0.95, TAN );
		for ( const h of [ y + 14, y + 26, head ] ) parts.box( d - 2, d + 2, h, h + 1, s - 1.4, s + 1.4, TANSHADE );
		// The spire: a little crown, narrowing to a ball and a point.
		for ( const [ w, h0, h1 ] of [ [ 1.5, 1, 3.6 ], [ 1.1, 3.6, 5.6 ], [ 0.7, 5.6, 8.4 ], [ 0.95, 8.4, 9.4 ], [ 0.3, 9.4, 13.6 ] ] ) parts.box( d - w, d + w, head + h0, head + h1, s - w, s + w, h0 === 8.4 ? TANSHADE : TAN );

	}

	for ( const [ h0, h1 ] of [ [ y + 15, y + 26 ], [ y + 26, head ] ] ) { parts.beam( [ d, h0, - side ], [ d, h1, side ], 0.8, 0.8, TANSHADE ); parts.beam( [ d, h0, side ], [ d, h1, - side ], 0.8, 0.8, TANSHADE ); }
	parts.box( d - 0.7, d + 0.7, y + 13.6, y + 15, - side, side, TAN );
	parts.box( d - 0.9, d + 0.9, head - 1.4, head + 0.6, - side, side, TAN );

}

// ---------------------------------------------------------------------------------------------------- George Washington

const SILVER = 0xa9aeae, SILVERSHADE = 0x8b9192, CONCRETE = 0xb2ada2;

function georgeWashington( b ) {

	const { parts, road, t0, t1 } = b, near = d => Math.min( Math.abs( d - t0 ), Math.abs( d - t1 ) );
	const SIDES = [ - 17.5, - 14.8, 14.8, 17.5 ], TRUSS = 16.15, PANEL = 9.15, LOW = - 8.7;
	for ( const t of [ t0, t1 ] ) if ( b.here( t ) ) georgeWashingtonTower( b, t );
	const cable = hung( b, b.top - 1.2, road( ( t0 + t1 ) / 2 ) + 4.6, 3, 5 );
	cables( b, cable, SIDES, 0.46, SILVER, { sides6: 8 } );
	// (Its ropes in fours, a pair of trusses' panels apart; and on the outer cables, the necklace of lamps.)
	const beads = new Parts( b.place );
	for ( const s of SIDES ) for ( const [ d ] of b.panels( PANEL * 2 ) ) {

		const y = cable( d );
		if ( near( d ) < 9 || y < road( d ) + 1.6 ) continue;
		for ( const e of [ - 0.34, 0.34 ] ) b.ropes.push( [ [ d + e, road( d ) - 0.6, s ], [ d + e, y, s ] ] );
		if ( Math.abs( s ) > 16 ) beads.box( d - 0.22, d + 0.22, y + 0.5, y + 0.95, s - 0.22, s + 0.22, 0xfff2d8 );

	}

	// Its two floors, hung in one deep truss down each side: the lower within them, the upper on their backs.
	const lower = d => road( d ) + LOW;
	slab( b, road, - 14.3, 14.3, { deep: 0.6 } );
	slab( b, lower, - 12.6, 12.6, { deep: 0.6 } );
	for ( const s of [ - TRUSS, TRUSS ] ) truss( b, s, LOW - 1, - 1.1, PANEL, SILVER, { shade: SILVERSHADE, chord: 0.8, web: 0.46 } );
	for ( const [ a, c ] of b.panels( PANEL ) ) {

		const y = road( a );
		parts.box( a - 0.22, a + 0.22, y - 2.1, y - 0.55, - 17.9, 17.9, SILVERSHADE );
		parts.box( a - 0.22, a + 0.22, y + LOW - 1.6, y + LOW - 0.6, - TRUSS, TRUSS, SILVERSHADE );
		for ( const s of [ - 10, - 5, 5, 10 ] ) for ( const h of [ - 1, LOW - 0.95 ] ) parts.beam( [ a, y + h, s ], [ c, road( c ) + h, s ], 0.3, 0.7, SILVERSHADE );

	}

	// Kerbs of concrete: down the middle of the upper road and along both its sides, and the same on the lower.
	const kerb = ( high, s, w, h ) => { for ( const [ a, c ] of b.panels( 18.3 ) ) for ( const [ s0, s1, up, out ] of [ [ s - w, s + w, true ], [ s - w, s - w, false, - 1 ], [ s + w, s + w, false, 1 ] ] ) {

		const y0 = high( a ), y1 = high( c );
		if ( up ) parts.quad( [ a, y0 + h, s0 ], [ c, y1 + h, s0 ], [ c, y1 + h, s1 ], [ a, y0 + h, s1 ], [ 0, 1, 0 ], CONCRETE );
		else parts.quad( [ a, y0, s0 ], [ c, y1, s0 ], [ c, y1 + h, s0 ], [ a, y0 + h, s0 ], [ 0, 0, out ], CONCRETE );

	} };
	kerb( road, 0, 0.25, 0.95 );
	for ( const s of [ - 14, 14 ] ) kerb( road, s, 0.22, 1 );
	for ( const s of [ - 12.3, 12.3 ] ) kerb( lower, s, 0.22, 0.95 );
	for ( const s of [ - 0.45, 0.45 ] ) kerb( lower, s, 0.12, 0.95 );
	// The walks, between each pair of cables and out through the towers' legs.
	const swing = d => 5.9 * climbing( 2.2 - near( d ) / 13 );
	for ( const side of [ - 1, 1 ] ) {

		const within = d => side * ( 15.05 + swing( d ) ), out = d => side * ( 17.25 + swing( d ) );
		for ( const [ d, e ] of b.panels( 4.6 ) ) {

			parts.quad( [ d, road( d ) + 0.03, within( d ) ], [ e, road( e ) + 0.03, within( e ) ], [ e, road( e ) + 0.03, out( e ) ], [ d, road( d ) + 0.03, out( d ) ], [ 0, 1, 0 ], SLAB );
			parts.quad( [ d, road( d ) - 0.4, within( d ) ], [ e, road( e ) - 0.4, within( e ) ], [ e, road( e ) - 0.4, out( e ) ], [ d, road( d ) - 0.4, out( d ) ], [ 0, - 1, 0 ], UNDER );
			for ( const [ line, w ] of [ [ out, 0.2 ], [ within, 0.16 ] ] ) parts.beam( [ d, road( d ) - 0.2, line( d ) ], [ e, road( e ) - 0.2, line( e ) ], w, 0.5, SILVERSHADE );

		}

		b.group.add( railing( b.place, road, [ b.line( out ), b.line( within ) ], 2.4, barred( bars, SILVERSHADE ), 'george-washington-railing' ) );

	}

	// The road's own lamps, on the kerbs at its sides.
	for ( let i = 0; i * 45.75 < b.length; i ++ ) for ( const side of [ - 1, 1 ] ) {

		const d = ( i + ( side > 0 ? 0.5 : 0 ) ) * 45.75 + 8, s = side * 14;
		if ( ! b.here( d ) || near( d ) < 12 ) continue;
		const y = road( d );
		parts.box( d - 0.09, d + 0.09, y + 1, y + 9.6, s - 0.09, s + 0.09, SILVERSHADE );
		parts.beam( [ d, y + 9.5, s ], [ d, y + 10.1, s - side * 2.4 ], 0.12, 0.12, SILVERSHADE );
		beads.box( d - 0.18, d + 0.18, y + 9.94, y + 10.12, Math.min( s - side * 2, s - side * 3 ), Math.max( s - side * 2, s - side * 3 ), 0xffe9c4 );

	}

	b.group.add( ...beads.meshes( GLOW, 'george-washington-lamps' ) );
	// (Under the lower road's height, that goes on past its end too.)
	anchorage( b, 1, 78, 30, CONCRETE, { over: 1.4 - LOW + 0.4, arches: 4 } );
	finish( b, { rope: 0x9da2a3 } );

}

// Bare steel, as it was left when the stone it was to be dressed in was never paid for: two legs of lattice, a great round arch
// between them over the road and another under it.
function georgeWashingtonTower( b, d ) {

	const { parts, road } = b, top = b.top, y = road( d ), C = SILVER, D = SILVERSHADE, IN = 16.9, OUT = 27.9;
	const low = [ - 24, 0, 24 ].flatMap( s => [ - 9, 9 ].map( e => b.ground( d + e, s ) ) ), foot = Math.min( 0, ...low ) - 5, base = Math.max( 4.5, Math.max( ...low ) + 1.6 );
	for ( const side of [ - 1, 1 ] ) { const [ s0, s1 ] = [ side * 12.6, side * 32 ].sort( ( p, q ) => p - q ); parts.box( d - 14, d + 14, foot, base, s0, s1, CONCRETE ); parts.box( d - 12.4, d + 12.4, base, base + 1.2, s0 + 1.4, s1 - 1.4, 0xbfbab0 ); }
	const from = base + 1.2, deep = h => 6 + 2.9 * ( Math.max( 0, 174 - h ) / 168 ) ** 1.5;		// (Half its length along the bridge.)
	const DECK = [ y - 7.6, y + 6.4 ];		// (Where the walk goes through a leg: the panel without its cross.)
	const levels = [ from, ...[ 0.24, 0.47, 0.72 ].map( t => from + ( DECK[ 0 ] - 13.4 - from ) * t / 0.72 ), DECK[ 0 ], DECK[ 1 ], ...[ 1, 2, 3, 4, 5, 6 ].map( i => DECK[ 1 ] + ( 174 - DECK[ 1 ] ) * i / 7 ), 174 ];
	const across = ( h, e, s0, s1, tall, hex = C, thick = 0.5 ) => { const a = d + e * deep( h ); parts.box( a - thick, a + thick, h - tall / 2, h + tall / 2, Math.min( s0, s1 ), Math.max( s0, s1 ), hex ); };
	const slope = ( p, q, w = 1.15, t = 0.7, hex = D ) => parts.beam( p, q, w, t, hex );
	for ( const side of [ - 1, 1 ] ) for ( let i = 1; i < levels.length; i ++ ) {

		const h0 = levels[ i - 1 ], h1 = levels[ i ], a0 = deep( h0 ), a1 = deep( h1 ), open = h0 === DECK[ 0 ];
		for ( const e of [ - 1, 1 ] ) {

			for ( const s of [ IN, OUT ] ) parts.beam( [ d + e * a0, h0, side * s ], [ d + e * a1, h1, side * s ], 1.9, 1.7, C );
			// (A thinner one up the middle of each face, but where the walk goes through.)
			if ( ! open ) {

				parts.beam( [ d + e * a0, h0, side * ( IN + OUT ) / 2 ], [ d + e * a1, h1, side * ( IN + OUT ) / 2 ], 0.9, 0.8, D );
				slope( [ d + e * a0, h0, side * IN ], [ d + e * a1, h1, side * OUT ] );
				slope( [ d + e * a0, h0, side * OUT ], [ d + e * a1, h1, side * IN ] );

			} else for ( const [ s, t ] of [ [ IN, 1 ], [ OUT, - 1 ] ] ) slope( [ d + e * a1, h1 - 5, side * s ], [ d + e * a1, h1, side * ( s + t * 3.4 ) ] );
			across( h1, e, side * ( IN - 0.9 ), side * ( OUT + 0.9 ), 1.7 );

		}

		for ( const s of [ IN, OUT ] ) {

			slope( [ d - a0, h0, side * s ], [ d + a1, h1, side * s ] );
			slope( [ d + a0, h0, side * s ], [ d - a1, h1, side * s ] );
			parts.box( d - a1, d + a1, h1 - 0.8, h1 + 0.8, side * s - 0.6, side * s + 0.6, C );
			parts.beam( [ d, h0, side * s ], [ d, h1, side * s ], 0.8, 0.8, D );

		}

	}

	// An arch between the legs: its ring on both faces, ribs from one to the other, and the lattice from it up to `heads`.
	const HALF = IN - 0.9, arch = ( spring, crown, heads ) => {

		const n = 18, points = Array.from( { length: n + 1 }, ( _, k ) => { const t = Math.PI * k / n; return [ - Math.cos( t ) * HALF, spring + Math.sin( t ) * ( crown - spring ), - Math.cos( t ), Math.sin( t ) ]; } );
		const rim = s => spring + ( crown - spring ) * Math.sqrt( Math.max( 0, 1 - ( s / HALF ) ** 2 ) ), RING = 1.7;
		for ( let k = 0; k <= n; k ++ ) {

			const [ s, h, u, v ] = points[ k ], a = deep( h );
			if ( k ) {

				const [ s0, h0, u0, v0 ] = points[ k - 1 ], a0 = deep( h0 );
				for ( const e of [ - 1, 1 ] ) parts.quad( [ d + e * ( a0 + 0.6 ), h0, s0 ], [ d + e * ( a + 0.6 ), h, s ], [ d + e * ( a + 0.6 ), h + v * RING, s + u * RING ], [ d + e * ( a0 + 0.6 ), h0 + v0 * RING, s0 + u0 * RING ], [ e, 0, 0 ], C );
				// (The ring's underside at each face, and a web of slopes across between them.)
				for ( const e of [ - 1, 1 ] ) parts.quad( [ d + e * ( a0 + 0.6 ), h0, s0 ], [ d + e * ( a + 0.6 ), h, s ], [ d + e * ( a - 1.2 ), h, s ], [ d + e * ( a0 - 1.2 ), h0, s0 ], [ 0, - v - v0, - u - u0 ], D );
				slope( [ d - a0, h0 + v0 * 0.4, s0 + u0 * 0.4 ], [ d + a, h + v * 0.4, s + u * 0.4 ], 0.5, 0.5 );
				slope( [ d + a0, h0 + v0 * 0.4, s0 + u0 * 0.4 ], [ d - a, h + v * 0.4, s + u * 0.4 ], 0.5, 0.5 );

			}

			parts.beam( [ d - a, h + v * 0.5, s + u * 0.5 ], [ d + a, h + v * 0.5, s + u * 0.5 ], 0.7, 0.7, D );

		}

		const posts = [ - 1, - 2 / 3, - 1 / 3, 0, 1 / 3, 2 / 3, 1 ].map( t => t * HALF );
		for ( const e of [ - 1, 1 ] ) for ( const [ j, head ] of heads.entries() ) {

			across( head, e, - HALF, HALF, j === heads.length - 1 ? 2.2 : 1.5 );
			for ( let i = 0; i < posts.length; i ++ ) {

				const s = posts[ i ], from = j ? heads[ j - 1 ] : Math.min( head, rim( s ) + ( Math.abs( s ) === HALF ? 0 : RING ) ), a = [ d + e * deep( from ), from, s ];
				if ( Math.abs( s ) < HALF ) parts.beam( a, [ d + e * deep( head ), head, s ], 1, 0.8, C );
				if ( ! i ) continue;
				const r = posts[ i - 1 ], under = j ? heads[ j - 1 ] : Math.min( head, rim( r ) + ( Math.abs( r ) === HALF ? 0 : RING ) );
				slope( [ d + e * deep( under ), under, r ], [ d + e * deep( head ), head, s ], 0.8, 0.6 );
				slope( a, [ d + e * deep( head ), head, r ], 0.8, 0.6 );

			}

		}

	};
	arch( y + 47, y + 65, [ y + 74, y + 86, 174 ] );
	arch( y - 47, y - 33, [ y - 31, y - 21.4 ] );
	for ( const s of [ - 1, 1 ] ) for ( const h of [ y + 74, y + 86, 174, y - 21.4 ] ) parts.box( d - deep( h ), d + deep( h ), h - 0.9, h + 0.9, s * 5.4 - 0.4, s * 5.4 + 0.4, D );
	// Its head: a band of openings right round, a flat top, and the houses the cables go over it in.
	const R = 7, W = 29.4;
	parts.box( d - R, d + R, 174, 175.6, - W, W, C );
	for ( let i = 0; i <= 20; i ++ ) { const s = - W + 0.5 + ( W * 2 - 1 ) * i / 20; for ( const e of [ - 1, 1 ] ) parts.box( d + e * ( R - 0.4 ) - 0.4, d + e * ( R - 0.4 ) + 0.4, 175.6, 181.4, s - ( i % 2 ? 0.35 : 0.7 ), s + ( i % 2 ? 0.35 : 0.7 ), C ); }
	for ( const s of [ - W + 0.5, W - 0.5 ] ) for ( const e of [ - 0.5, 0, 0.5 ] ) parts.box( d + e * R - 0.5, d + e * R + 0.5, 175.6, 181.4, s - 0.5, s + 0.5, C );
	parts.box( d - R + 1.4, d + R - 1.4, 175.6, 181.4, - W + 1.6, W - 1.6, 0x5f6566 );
	parts.box( d - R - 0.4, d + R + 0.4, 181.4, top - 1, - W - 0.4, W + 0.4, C );
	for ( const s of [ - 16.15, 16.15 ] ) parts.box( d - 4, d + 4, top - 1, top + 1, s - 2.6, s + 2.6, D );
	parts.box( d - 0.15, d + 0.15, top + 0.6, top + 7, - 0.15, 0.15, 0xb5483a );

}

// ---------------------------------------------------------------------------------------------------- Verrazzano

const SEA = 0x93a6a6, SEASHADE = 0x7b8f90;

function verrazzano( b ) {

	const { parts, road, t0, t1 } = b, near = d => Math.min( Math.abs( d - t0 ), Math.abs( d - t1 ) );
	const SIDES = [ - 17, - 14.4, 14.4, 17 ], TRUSS = 15.7, PANEL = 7.55, LOW = - 6.8;
	for ( const t of [ t0, t1 ] ) if ( b.here( t ) ) verrazzanoTower( b, t );
	const cable = hung( b, b.top - 1.6, road( ( t0 + t1 ) / 2 ) + 3.6, 2, 13 );
	cables( b, cable, SIDES, 0.46, SEA, { sides6: 8 } );
	const beads = new Parts( b.place );
	for ( const s of SIDES ) for ( const [ d ] of b.panels( PANEL * 2 ) ) {

		const y = cable( d );
		if ( near( d ) < 9 || y < road( d ) + 1.4 ) continue;
		for ( const e of [ - 0.3, 0.3 ] ) b.ropes.push( [ [ d + e, road( d ) - 0.4, s ], [ d + e, y, s ] ] );
		if ( Math.abs( s ) > 16 ) beads.box( d - 0.22, d + 0.22, y + 0.5, y + 0.95, s - 0.22, s + 0.22, 0xe9f3ff );

	}

	const lower = d => road( d ) + LOW;
	slab( b, road, - 14, 14, { deep: 0.5 } );
	slab( b, lower, - 13, 13, { deep: 0.5 } );
	for ( const s of [ - TRUSS, TRUSS ] ) truss( b, s, LOW - 0.6, - 0.5, PANEL, SEA, { shade: SEASHADE, chord: 0.85, web: 0.44 } );
	for ( const [ a, c ] of b.panels( PANEL ) ) {

		const y = road( a );
		parts.box( a - 0.2, a + 0.2, y - 1.5, y - 0.45, - 16.9, 16.9, SEASHADE );
		parts.box( a - 0.2, a + 0.2, y + LOW - 1.3, y + LOW - 0.45, - TRUSS, TRUSS, SEASHADE );
		for ( const s of [ - 9, 0, 9 ] ) for ( const h of [ - 0.85, LOW - 0.8 ] ) parts.beam( [ a, y + h, s ], [ c, road( c ) + h, s ], 0.3, 0.6, SEASHADE );

	}

	// Low walls of concrete at the sides of both its roads and either side of the middle, with rails on the outer ones.
	const wall = ( high, s, w, h ) => { for ( const [ a, c ] of b.panels( 15.1 ) ) {

		const y0 = high( a ), y1 = high( c );
		parts.quad( [ a, y0 + h, s - w ], [ c, y1 + h, s - w ], [ c, y1 + h, s + w ], [ a, y0 + h, s + w ], [ 0, 1, 0 ], CONCRETE );
		for ( const e of [ - 1, 1 ] ) parts.quad( [ a, y0, s + e * w ], [ c, y1, s + e * w ], [ c, y1 + h, s + e * w ], [ a, y0 + h, s + e * w ], [ 0, 0, e ], CONCRETE );

	} };
	for ( const s of [ - 12.2, 12.2 ] ) wall( road, s, 0.2, 0.9 );
	for ( const s of [ - 1.76, 1.76 ] ) wall( road, s, 0.1, 0.8 );
	for ( const s of [ - 11.9, 0, 11.9 ] ) wall( lower, s, 0.2, 0.9 );
	b.group.add( railing( b.place, d => road( d ), [ - 1, 1 ].map( side => b.line( side * 13.85 ) ), 2.2, barred( rails, SEASHADE ), 'verrazzano-railing' ) );
	for ( let i = 0; i * 47 < b.length; i ++ ) for ( const side of [ - 1, 1 ] ) {

		const d = ( i + ( side > 0 ? 0.5 : 0 ) ) * 47 + 8, s = side * 13.9;
		if ( ! b.here( d ) || near( d ) < 12 ) continue;
		const y = road( d );
		parts.box( d - 0.09, d + 0.09, y + 0.9, y + 9.6, s - 0.09, s + 0.09, SEASHADE );
		parts.beam( [ d, y + 9.5, s ], [ d, y + 10.2, s - side * 2.6 ], 0.12, 0.12, SEASHADE );
		beads.box( d - 0.18, d + 0.18, y + 10.04, y + 10.22, Math.min( s - side * 2.2, s - side * 3.2 ), Math.max( s - side * 2.2, s - side * 3.2 ), 0xffe9c4 );

	}

	b.group.add( ...beads.meshes( GLOW, 'verrazzano-lamps' ) );
	for ( const end of [ 0, 1 ] ) anchorage( b, end, 88, 20, CONCRETE, { over: 1.4 - LOW, arches: 0 } );
	finish( b, { rope: 0x8b9c9d } );

}

// Two smooth legs, a shade thinner toward the top, with a panel between them up there that an arch is cut out of, and a plain
// strut under the road.
function verrazzanoTower( b, d ) {

	const { parts, road } = b, top = b.top, y = road( d ), C = SEA, D = SEASHADE;
	const low = [ - 20, 0, 20 ].flatMap( s => [ - 9, 9 ].map( e => b.ground( d + e, s ) ) ), foot = Math.min( 0, ...low ) - 5, base = Math.max( 6, Math.max( ...low ) + 1.6 );
	for ( const side of [ - 1, 1 ] ) { const [ s0, s1 ] = [ side * 9.6, side * 24 ].sort( ( p, q ) => p - q ); parts.box( d - 12, d + 12, foot, base, s0, s1, CONCRETE ); parts.box( d - 10, d + 10, base, base + 1, s0 + 1.6, s1 - 1.6, 0xbfbab0 ); }
	const from = base + 1, shaft = top - 7, t = h => ( h - from ) / ( shaft - from ), deep = h => 7 - 1.6 * t( h ), out = h => 20.4 - 0.9 * t( h ), IN = 12.5, inner = h => IN - 0.4 * ( 1 - t( h ) );
	const n = 9;
	for ( const side of [ - 1, 1 ] ) for ( let i = 1; i <= n; i ++ ) {

		const h0 = from + ( shaft - from ) * ( i - 1 ) / n, h1 = from + ( shaft - from ) * i / n, a0 = deep( h0 ), a1 = deep( h1 ), o0 = side * out( h0 ), o1 = side * out( h1 ), i0 = side * inner( h0 ), i1 = side * inner( h1 );
		for ( const e of [ - 1, 1 ] ) {

			parts.quad( [ d + e * a0, h0, i0 ], [ d + e * a0, h0, o0 ], [ d + e * a1, h1, o1 ], [ d + e * a1, h1, i1 ], [ e, 0, 0 ], C );
			// (The ribs up each face where its plates meet.)
			for ( const f of [ 0.03, 0.34, 0.66, 0.97 ] ) parts.beam( [ d + e * ( a0 + 0.08 ), h0, i0 + ( o0 - i0 ) * f ], [ d + e * ( a1 + 0.08 ), h1, i1 + ( o1 - i1 ) * f ], 0.34, 0.3, D );

		}

		parts.quad( [ d - a0, h0, o0 ], [ d + a0, h0, o0 ], [ d + a1, h1, o1 ], [ d - a1, h1, o1 ], [ 0, 0, side ], C );
		parts.quad( [ d - a0, h0, i0 ], [ d + a0, h0, i0 ], [ d + a1, h1, i1 ], [ d - a1, h1, i1 ], [ 0, 0, - side ], C );
		for ( const f of [ - 0.94, - 0.33, 0.33, 0.94 ] ) parts.beam( [ d + a0 * f, h0, o0 + side * 0.08 ], [ d + a1 * f, h1, o1 + side * 0.08 ], 0.3, 0.34, D );

	}

	// The panel at the head, its round arch as wide as the road's; its face set back from the legs'.
	const thick = 3.6, ARCH = top - 25, RISE = 12.8, rim = s => ARCH - RISE + RISE * 0.94 * Math.sqrt( 1 - ( s / IN ) ** 2 );
	arched( b, d, 0, IN, ARCH, RISE, thick, C );
	parts.box( d - thick, d + thick, ARCH, top - 7, - IN, IN, C, { under: false } );
	for ( const e of [ - 1, 1 ] ) for ( let i = 1; i < 10; i ++ ) { const s = - IN + IN * 2 * i / 10; parts.box( d + e * thick - 0.12, d + e * thick + 0.12, rim( s ) + 0.4, top - 7, s - 0.13, s + 0.13, D ); }
	parts.box( d - 6, d + 6, top - 7, top - 5.6, - 20.2, 20.2, D );
	parts.box( d - 5.2, d + 5.2, top - 5.6, top - 1, - 19.6, 19.6, C );
	for ( const s of [ - 15.7, 15.7 ] ) parts.box( d - 3.6, d + 3.6, top - 1, top + 0.8, s - 2.4, s + 2.4, D );
	parts.box( d - 0.15, d + 0.15, top - 1, top + 6, - 0.15, 0.15, 0xb5483a );
	// The strut the roads go over.
	const strut = y - 11;
	parts.box( d - 4.6, d + 4.6, strut - 9, strut, - IN, IN, C );
	for ( const e of [ - 1, 1 ] ) for ( const h of [ strut - 9, strut - 0.6 ] ) parts.box( d + e * 4.6 - 0.2, d + e * 4.6 + 0.2, h, h + 0.6, - IN, IN, D );

}

const KINDS = { brooklyn, manhattan, williamsburg, queensboro, 'george-washington': georgeWashington, verrazzano };
