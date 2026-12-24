import { DataTexture, LinearFilter, LinearMipmapLinearFilter, NoColorSpace, RGBAFormat, UnsignedByteType } from 'three';
import { SHADE_GLSL, createBaseGround, fill, groundUniforms, stroke } from './base-ground.js';
import { DISTRICTS, GRID, HQ, QUARRY, cellMiddle } from './colony-rules.js';
import { curve } from './base-layout.js';

// The ground of your Mars colony (docs/world-drive.md, "The Mars colony's look"; Tom, 2026-12-23: "you
// could do a lot better with those 3 minigames. Even just the graphics"). Before, it was one flat dark
// brown, with the ice lying on it like cut paper, craters drawn as glowing outlines and brown strips
// for roads, and nothing threw a shadow.
//
// Done the Moon base's way (base-ground.js): pictures seen from above, looked up by the ground's own
// material (body.js, Mars's), and one depth picture of the buildings from the sun.
//   paint   red: sintered paving, green: graded ground (over 0.7: the wheels' ruts in it), blue: lines
//   land    red, green: which way the ground's made to lean (craters, ridges, ripples: the plain itself
//           is nearly flat, and stays so to drive on), blue: buried ice showing, alpha: an ore vein
// Round it for a couple of kilometres the plain is dusted ochre, as most of Mars is.

export const COLONY_AREA = { east: 0, north: 0, half: 218 };
const SIZES = { full: { paint: 2048, land: 1024, shadow: 4096 }, phone: { paint: 2048, land: 512, shadow: 2048 } };
// The steepest lean a picture holds.
const LEAN = 1.2;

export const colonyGroundUniforms = { ...groundUniforms( COLONY_AREA ), bgLand: { value: null } };

export const COLONY_GROUND_GLSL = /* glsl */ `
	${ SHADE_GLSL }
	uniform mat4 bgMatrix;
	uniform vec4 bgArea;
	uniform sampler2D bgPaint;
	uniform sampler2D bgLand;
	// How smooth it's been made, how much of it is ice and ore, and what's added to the ground's normal.
	struct ColonyGround { float smoothed; float ice; float ore; vec3 tip; };
	float cgHash( vec2 p ) { p = fract( p * vec2( 0.1031, 0.1137 ) ); p += dot( p, p.yx + 33.33 ); return fract( ( p.x + p.y ) * p.x * 7.3 ); }
	float cgNoise( vec2 p ) {
		vec2 i = floor( p ), f = fract( p );
		f = f * f * ( 3.0 - 2.0 * f );
		return mix( mix( cgHash( i ), cgHash( i + vec2( 1.0, 0.0 ) ), f.x ), mix( cgHash( i + vec2( 0.0, 1.0 ) ), cgHash( i + 1.0 ), f.x ), f.y );
	}
	// How near the edge between two plates (0 on it): cracked ice.
	float cgCrack( vec2 p ) {
		vec2 i = floor( p ), f = fract( p );
		float a = 9.0, b = 9.0;
		for ( int y = - 1; y <= 1; y ++ ) for ( int x = - 1; x <= 1; x ++ ) {
			vec2 g = vec2( float( x ), float( y ) );
			vec2 r = g + 0.15 + 0.7 * vec2( cgHash( i + g ), cgHash( i + g + 57.3 ) ) - f;
			float d = length( r );
			if ( d < a ) { b = a; a = d; } else if ( d < b ) b = d;
		}
		return b - a;
	}
	float cgSeam( vec2 q, float gap, float w ) {
		vec2 f = abs( fract( q / gap + 0.5 ) - 0.5 ) * gap;
		vec2 aa = fwidth( q ) + 0.01;
		vec2 l = 1.0 - smoothstep( vec2( w ), vec2( w ) + aa, f );
		return max( l.x, l.y ) * ( 1.0 - smoothstep( 0.6, 1.8, max( aa.x, aa.y ) ) );
	}
	ColonyGround colonyGround( vec3 world, float grit, inout vec3 albedo ) {
		ColonyGround g = ColonyGround( 0.0, 0.0, 0.0, vec3( 0.0 ) );
		vec3 q = ( bgMatrix * vec4( world, 1.0 ) ).xyz;
		vec2 at = vec2( q.x, - q.z );
		float off = length( at );
		float dusty = 1.0 - smoothstep( 900.0, 3400.0, off );
		if ( dusty <= 0.0 ) return g;
		// The plain: ochre dust, with darker sand showing through in drifts.
		float broad = cgNoise( at / 71.0 ) * 0.6 + cgNoise( at / 23.0 + 7.0 ) * 0.4;
		float drift = smoothstep( 0.34, 0.68, broad + ( grit - 0.5 ) * 0.25 );
		vec3 dust = mix( vec3( 0.235, 0.098, 0.043 ), vec3( 0.43, 0.205, 0.092 ), drift );
		dust *= 0.86 + 0.28 * cgNoise( at / 5.5 );
		albedo = mix( albedo, dust, dusty );
		// The quarry: dug-over dark rock inside a bank.
		vec2 pit = at - vec2( ${ QUARRY.east.toFixed( 1 ) }, ${ QUARRY.north.toFixed( 1 ) } );
		float far = length( pit );
		if ( far < 140.0 ) {
			float edge = far + ( cgNoise( at / 17.0 ) - 0.5 ) * 14.0;
			float dug = 1.0 - smoothstep( 96.0, 112.0, edge );
			albedo = mix( albedo, vec3( 0.2, 0.082, 0.042 ) * ( 0.7 + 0.6 * cgNoise( at / 4.0 ) ), dug * 0.8 );
			float bank = ( smoothstep( 98.0, 108.0, edge ) - smoothstep( 108.0, 128.0, edge ) );
			float lean = ( edge < 108.0 ? - 0.42 : 0.24 ) * bank * ( 1.0 - bank ) * 4.0;
			vec2 out2 = pit / max( far, 1.0 ) * lean;
			g.tip = vec3( out2.x, 0.0, - out2.y );
		}
		vec2 uv = ( at - bgArea.xy ) / bgArea.z * 0.5 + 0.5;
		if ( min( uv.x, uv.y ) <= 0.0 || max( uv.x, uv.y ) >= 1.0 ) {
			g.tip = g.tip * mat3( bgMatrix );
			return g;
		}
		float border = smoothstep( 0.0, 0.05, min( min( uv.x, uv.y ), min( 1.0 - uv.x, 1.0 - uv.y ) ) );
		vec3 p = texture2D( bgPaint, uv ).rgb * border;
		vec4 land = texture2D( bgLand, uv );
		float rough = grit - 0.5;
		float paved = smoothstep( 0.38, 0.62, p.r + rough * 0.4 );
		float graded = smoothstep( 0.18, 0.5, p.g + rough * 0.3 ) * ( 1.0 - paved );
		float rut = smoothstep( 0.66, 0.95, p.g + rough * 0.12 ) * ( 1.0 - paved );
		vec2 lean = ( land.rg * 2.0 - 1.0 ) * ${ LEAN.toFixed( 2 ) } * border;
		// A bank catches the light dust on one side of it; a hollow keeps the dark sand.
		albedo *= 1.0 + 0.35 * clamp( length( lean ) - 0.12, 0.0, 0.6 );
		lean *= 1.0 - max( paved, graded * 0.75 );
		// Graded: rolled flat, paler; the ruts pressed dark into it.
		vec3 rolled = vec3( 0.47, 0.262, 0.142 ) * ( 0.8 + 0.4 * grit );
		albedo = mix( albedo, rolled, graded * 0.72 );
		albedo *= 1.0 - 0.42 * rut;
		// Paving: slabs melted out of the soil, dust blown over them.
		vec2 cell = floor( at / 3.5 + 0.5 );
		vec3 slab = mix( vec3( 0.27, 0.205, 0.165 ), vec3( 0.335, 0.262, 0.215 ), cgHash( cell ) ) * ( 0.84 + 0.36 * grit );
		slab *= 1.0 - 0.55 * cgSeam( at + 1.75, 3.5, 0.035 );
		float line = smoothstep( 0.28, 0.72, p.b + rough * 0.2 );
		slab = mix( slab, vec3( 0.85, 0.82, 0.76 ) * ( 0.55 + 0.6 * grit ), line );
		float blown = smoothstep( 0.4, 1.0, grit * 0.85 + ( 1.0 - p.r ) * 0.7 ) * 0.6;
		albedo = mix( albedo, mix( slab, albedo, blown ), paved );
		g.smoothed = max( paved, graded * 0.6 );
		float open = 1.0 - max( paved, graded );
		// Ice: clear blue plates over the dark, white along the cracks, dusted over at its edge.
		if ( land.b > 0.02 && open > 0.0 ) {
			float edge = land.b + ( cgNoise( at / 2.6 ) - 0.5 ) * 0.34 + rough * 0.1;
			float ice = smoothstep( 0.4, 0.52, edge ) * open;
			if ( ice > 0.0 ) {
				vec2 bent = at + vec2( cgNoise( at / 3.0 ), cgNoise( at / 3.0 + 31.0 ) ) * 2.4;
				float wide = cgCrack( bent / 5.2 ), fine = cgCrack( bent / 1.7 );
				float crack = max( 1.0 - smoothstep( 0.0, 0.07, wide ), 0.55 * ( 1.0 - smoothstep( 0.0, 0.09, fine ) ) );
				// (From high up the lines would mesh into white.)
				float apart = 1.0 - smoothstep( 0.12, 0.6, fwidth( at.x ) + fwidth( at.y ) );
				crack *= 0.35 + 0.65 * apart;
				float deep = smoothstep( 0.5, 0.95, edge );
				vec3 clear = mix( vec3( 0.4, 0.6, 0.7 ), vec3( 0.07, 0.27, 0.42 ), deep * ( 0.5 + 0.5 * smoothstep( 0.05, 0.5, wide ) ) );
				clear = mix( clear, vec3( 0.86, 0.93, 0.97 ), crack * 0.6 );
				float frost = smoothstep( 0.6, 0.9, cgNoise( at / 4.4 + 11.0 ) + rough * 0.5 ) * 0.55;
				clear = mix( clear, vec3( 0.78, 0.86, 0.9 ), frost );
				albedo = mix( albedo, clear, ice );
				g.ice = ice * ( 1.0 - frost ) * ( 1.0 - crack * 0.6 );
				g.smoothed = max( g.smoothed, ice );
				lean = mix( lean, vec2( cgNoise( at / 1.9 ) - 0.5, cgNoise( at / 1.9 + 17.0 ) - 0.5 ) * 0.07, ice );
				// (A lip of soil round it.)
				albedo *= 1.0 - 0.45 * smoothstep( 0.3, 0.4, edge ) * ( 1.0 - ice );
			}
		}
		// Ore: a dark vein, banded with rust, that glints.
		if ( land.a > 0.02 && open > 0.0 ) {
			float edge = land.a + ( cgNoise( at / 3.1 + 5.0 ) - 0.5 ) * 0.5 + rough * 0.3;
			float ore = smoothstep( 0.4, 0.62, edge ) * open;
			float band = cgNoise( vec2( dot( at, vec2( 0.8, 0.6 ) ) / 1.3, dot( at, vec2( - 0.6, 0.8 ) ) / 9.0 ) );
			vec3 vein = mix( vec3( 0.075, 0.042, 0.04 ), vec3( 0.42, 0.13, 0.035 ), smoothstep( 0.48, 0.72, band ) );
			vein *= 0.7 + 0.6 * grit;
			albedo = mix( albedo, vein, ore * 0.9 );
			float speck = cgHash( floor( at * 2.6 ) );
			g.ore = ore * step( 0.93, speck ) * ( 1.0 - smoothstep( 0.12, 0.5, fwidth( at.x ) ) );
		}
		// (Out of the base's frame, into the scene's.)
		g.tip = vec3( lean.x, 0.0, - lean.y ) * mat3( bgMatrix );
		return g;
	}
	// The sun and the sky off the ice, and off the specks of metal in the ore.
	vec3 colonyShine( ColonyGround g, vec3 n, vec3 view, vec3 sun, vec3 sky, float lit ) {
		vec3 h = normalize( view + sun );
		float facing = max( dot( n, view ), 0.0 );
		float rim = 0.03 + 0.97 * pow( 1.0 - facing, 5.0 );
		float spot = pow( max( dot( n, h ), 0.0 ), 220.0 ) * 5.0 + pow( max( dot( n, h ), 0.0 ), 24.0 ) * 0.22;
		return g.ice * ( sky * rim * 0.9 + vec3( 1.0, 0.93, 0.84 ) * spot * lit ) + g.ore * vec3( 1.0, 0.62, 0.22 ) * ( 0.25 + 0.75 * lit );
	}
`;

// The same everywhere, every time.
const hash = ( x, y ) => {

	let h = Math.imul( x * 374761393 + y * 668265263 ^ 0x5bf03635, 0x27d4eb2d );
	h = Math.imul( h ^ h >>> 15, 0x2c1b3c6d );
	return ( ( h ^ h >>> 12 ) >>> 0 ) / 0x100000000;

};
const noise = ( x, y ) => {

	const i = Math.floor( x ), j = Math.floor( y );
	let u = x - i, v = y - j;
	u = u * u * ( 3 - 2 * u );
	v = v * v * ( 3 - 2 * v );
	const a = hash( i, j ), b = hash( i + 1, j ), c = hash( i, j + 1 ), d = hash( i + 1, j + 1 );
	return a + ( b - a ) * u + ( c - a ) * v + ( a - b - c + d ) * u * v;

};

// How high the ground's made to look (m) by a crater or bank: k from its middle (0) over its crest (1).
const bowl = ( k, deep, high ) => k < 1 ? - deep * ( 1 - k * k ) ** 1.5 + high * k ** 8 : high * Math.exp( - ( k - 1 ) * 5.5 );

// Where the craters and banks are: the named places' (colony-rules.js's DISTRICTS), whether they've been
// found or not, and small old ones all over the plain.
export function landscape() {

	const out = [];
	const lander = cellMiddle( HQ.x + HQ.w / 2 - 0.5, HQ.y + HQ.h / 2 - 0.5 );
	for ( const one of DISTRICTS ) {

		const at = cellMiddle( one.x, one.y ), r = one.r * GRID.cell;
		const out2 = Math.atan2( at.east - lander.east, at.north - lander.north );
		if ( one.land === 'crater' ) out.push( { ...at, r, deep: 3.4, high: 2.6 } );
		else if ( one.land === 'basin' ) out.push( { ...at, r, deep: 2.2, high: 1.5 } );
		// (A ridge or a scarp: only the side away from the lander.)
		else if ( one.land === 'ridge' ) out.push( { ...at, r, deep: 0, high: 3, facing: out2, arc: 1.25 } );
		else if ( one.land === 'scarp' ) out.push( { ...at, r, deep: 0, high: 2.6, facing: out2, arc: 1.05 } );

	}

	for ( let i = 0; i < 90; i ++ ) {

		const r = 1.6 + 13 * hash( i, 3 ) ** 3.2;
		out.push( { east: ( hash( i, 1 ) * 2 - 1 ) * 205, north: ( hash( i, 2 ) * 2 - 1 ) * 205, r, deep: r * 0.13, high: r * 0.075 } );

	}

	return out;

}

// The leans of all that, as bytes [ east, north ], N x N over the area.
function leans( N ) {

	const { half } = COLONY_AREA;
	const step = 2 * half / N;
	const high = new Float32Array( N * N );
	const place = i => ( i + 0.5 ) * step - half;
	for ( let j = 0; j < N; j ++ ) {

		const n = place( j );
		for ( let i = 0; i < N; i ++ ) {

			const e = place( i );
			// Low swells; and ripples the wind has made, in patches.
			const patch = Math.max( 0, noise( e / 46 + 9, n / 46 ) - 0.46 ) * 2.6;
			const wind = ( e * 0.83 + n * 0.55 ) / 4.6 + noise( e / 19, n / 19 ) * 3.1;
			high[ j * N + i ] = noise( e / 34, n / 34 + 40 ) * 1.5 + noise( e / 11, n / 11 ) * 0.4 + ( patch > 0 ? patch * 0.2 * Math.abs( Math.sin( wind ) ) : 0 );

		}

	}

	for ( const one of landscape() ) {

		const reach = one.r * 1.9;
		const lo = v => Math.max( 0, Math.floor( ( v - reach + half ) / step ) ), hi = v => Math.min( N - 1, Math.ceil( ( v + reach + half ) / step ) );
		for ( let j = lo( one.north ); j <= hi( one.north ); j ++ ) for ( let i = lo( one.east ); i <= hi( one.east ); i ++ ) {

			const de = place( i ) - one.east, dn = place( j ) - one.north;
			const a = Math.atan2( de, dn );
			// (Never a drawn circle: its edge wanders.)
			const k = Math.hypot( de, dn ) / ( one.r * ( 1 + 0.07 * Math.sin( a * 3 + one.east ) + 0.045 * Math.sin( a * 7 + one.north ) + ( noise( de / one.r * 4 + 50, dn / one.r * 4 ) - 0.5 ) * 0.16 ) );
			if ( k > 1.9 ) continue;
			let part = 1;
			if ( one.arc ) {

				const turn = Math.abs( Math.atan2( Math.sin( a - one.facing ), Math.cos( a - one.facing ) ) );
				part = Math.max( 0, 1 - ( turn / one.arc ) ** 2 );

			}
			// (A bank's inside is steep and its outside long.)
			high[ j * N + i ] += part * bowl( k, one.deep, one.high * ( 0.75 + 0.5 * noise( a * 2.2 + 20, one.r ) ) );

		}

	}

	const out = new Uint8Array( N * N * 4 );
	const byte = slope => Math.max( 0, Math.min( 255, Math.round( ( - slope / LEAN * 0.5 + 0.5 ) * 255 ) ) );
	for ( let j = 0; j < N; j ++ ) for ( let i = 0; i < N; i ++ ) {

		const w = high[ j * N + Math.max( 0, i - 1 ) ], e = high[ j * N + Math.min( N - 1, i + 1 ) ];
		const s = high[ Math.max( 0, j - 1 ) * N + i ], n = high[ Math.min( N - 1, j + 1 ) * N + i ];
		out[ ( j * N + i ) * 4 ] = byte( ( e - w ) / ( 2 * step ) );
		out[ ( j * N + i ) * 4 + 1 ] = byte( ( n - s ) / ( 2 * step ) );

	}

	return out;

}

export function createColonyGround( { phone = false } = {} ) {

	const u = colonyGroundUniforms;
	const ground = createBaseGround( { phone, uniforms: u, area: COLONY_AREA, sizes: SIZES, tall: 40 } );
	const N = SIZES[ phone ? 'phone' : 'full' ].land;
	let land = null;

	// The ice and the ore found so far ( cells: [ [ x, y ] ] each ), into the land picture.
	function deposits( ice, ore ) {

		const { half } = COLONY_AREA, step = 2 * half / N;
		const data = land.image.data;
		for ( let k = 0; k < N * N; k ++ ) data[ k * 4 + 2 ] = data[ k * 4 + 3 ] = 0;
		for ( const [ cells, channel ] of [ [ ice, 2 ], [ ore, 3 ] ] ) for ( const [ x, y ] of cells ) {

			const { east, north } = cellMiddle( x, y ), reach = GRID.cell * 1.15;
			const lo = v => Math.max( 0, Math.floor( ( v - reach + half ) / step ) ), hi = v => Math.min( N - 1, Math.ceil( ( v + reach + half ) / step ) );
			for ( let j = lo( north ); j <= hi( north ); j ++ ) for ( let i = lo( east ); i <= hi( east ); i ++ ) {

				const d = Math.hypot( ( i + 0.5 ) * step - half - east, ( j + 0.5 ) * step - half - north ) / reach;
				if ( d >= 1 ) continue;
				const at = ( j * N + i ) * 4 + channel;
				data[ at ] = Math.min( 255, data[ at ] + 215 * ( 1 - d * d ) ** 1.3 );

			}

		}
		land.needsUpdate = true;

	}

	return {
		anchor: ground.anchor,
		touch: ground.touch,
		// ice, ore: the cells of the deposits found; layout: colonyLayout's.
		draw( { ice, ore, graded, ruts, paving, lines } ) {

			if ( ! land ) {

				land = new DataTexture( leans( N ), N, N, RGBAFormat, UnsignedByteType );
				land.colorSpace = NoColorSpace;
				land.generateMipmaps = true;
				land.minFilter = LinearMipmapLinearFilter;
				land.magFilter = LinearFilter;
				land.anisotropy = 4;
				u.bgLand.value = land;

			}

			deposits( ice, ore );
			const ctx = ground.canvasOf( 'paint', NoColorSpace );
			ctx.globalCompositeOperation = 'lighten';
			ctx.fillStyle = ctx.strokeStyle = 'rgb( 0, 140, 0 )';
			// (Soft at its edge: a road wears away into the plain.)
			ctx.filter = 'blur( 2px )';
			for ( const shape of graded ) fill( ctx, shape );
			ctx.filter = 'none';
			ctx.strokeStyle = 'rgb( 0, 255, 0 )';
			for ( const { points, twin, width } of ruts ) for ( const side of [ - twin / 2, twin / 2 ] ) stroke( ctx, points, width, side );
			ctx.fillStyle = ctx.strokeStyle = '#ff0000';
			for ( const shape of paving ) fill( ctx, shape );
			ctx.globalCompositeOperation = 'lighter';
			ctx.fillStyle = ctx.strokeStyle = '#0000ff';
			for ( const shape of lines ) {

				ctx.setLineDash( shape.dash ?? [] );
				ctx.lineCap = 'butt';
				fill( ctx, shape );

			}
			ctx.setLineDash( [] );
			ground.show( 'paint', 'bgPaint' );

		},
		update: ground.update,
		dispose() {

			ground.dispose();
			land?.dispose();
			land = null;
			u.bgLand.value = null;

		},
	};

}

// What the ground's drawn from: `places` [ { k, east, north } ] what's built, `roads` [ { points: [ [ east,
// north ] ], wide } ] the streets (makeTraffic's), wide the ones that lead on to several buildings, `pad`
// { east, north, r } the cargo ship's.
const FLOOR = { solar: 0, beacon: 5, drill: 0, digger: 0 };
export function colonyLayout( places, roads, pad = null ) {

	const graded = [], ruts = [], paving = [], lines = [], lamps = [];
	// The lander's yard: paved, a line round where the ore comes off, and a landing mark's four ticks.
	paving.push( { at: [ 0, 0 ], r: HQ.reach + 1.5 } );
	graded.push( { at: [ 0, 0 ], r: HQ.reach + 7 } );
	lines.push( { at: [ 0, 0 ], r: HQ.reach - 0.7, ring: 0.5 }, { at: [ 0, 0 ], r: HQ.reach - 2.6, ring: 0.9, dash: [ 2.2, 2.2 ] } );
	for ( const { points, wide } of roads ) {

		if ( points.length < 2 ) continue;
		const way = curve( points, undefined, 6 );
		graded.push( { points: way, width: wide ? 8.5 : 5.6 } );
		if ( wide ) paving.push( { points: way, width: 5 } );
		else ruts.push( { points: way, twin: 2.1, width: 0.6 } );
		// Lamps down the streets, on the one side.
		if ( ! wide ) continue;
		let since = 12;
		for ( let i = 1; i < way.length; i ++ ) {

			const [ ax, an ] = way[ i - 1 ], [ bx, bn ] = way[ i ];
			const l = Math.hypot( bx - ax, bn - an );
			since += l;
			if ( since < 24 || Math.hypot( bx, bn ) < HQ.reach + 4 ) continue;
			since = 0;
			const e = bx + ( bn - an ) / l * 3.6, n = bn - ( bx - ax ) / l * 3.6;
			if ( places.some( one => Math.hypot( one.east - e, one.north - n ) < 6.8 ) ) continue;
			lamps.push( { at: [ e, n ], heading: ( Math.atan2( bx - e, bn - n ) * 180 / Math.PI + 360 ) % 360 } );

		}

	}

	for ( const { k, east, north } of places ) {

		const r = FLOOR[ k ] ?? 7.6;
		if ( r ) paving.push( { at: [ east, north ], r } );
		if ( k !== 'drill' && k !== 'digger' ) graded.push( { at: [ east, north ], r: 9 } );

	}

	// The cargo ship's pad, scorched and marked, and a lane from it to the nearest street.
	let lane = null;
	if ( pad ) {

		const at = [ pad.east, pad.north ];
		paving.push( { at, r: pad.r } );
		graded.push( { at, r: pad.r + 7 } );
		lines.push( { at, r: pad.r - 1.4, ring: 0.55 }, { at, r: 4.6, ring: 0.7, dash: [ 3.61, 3.61 ] } );
		let near = [ 0, 0 ], least = Math.hypot( ...at );
		for ( const { points } of roads ) for ( const p of points ) {

			const d = Math.hypot( p[ 0 ] - at[ 0 ], p[ 1 ] - at[ 1 ] );
			if ( d < least ) [ near, least ] = [ p, d ];

		}
		lane = { points: [ at, near ] };
		graded.push( { points: [ at, near ], width: 5.6 } );
		ruts.push( { points: [ at, near ], twin: 2.1, width: 0.6 } );

	}

	return { graded, ruts, paving, lines, lamps, lane };

}
