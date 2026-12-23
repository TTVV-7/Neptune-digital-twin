// The ground from above, painted: yards, lots, parks, streets with their lines and crossings, tracks,
// pitches, parking stalls, and the shadows buildings and trees throw (the editor's sun never moves:
// world.js addLights). Drawn on a canvas a piece at a time, as fine as how near it is calls for, and
// laid over the ground's mesh (ground.js).

import { GROUND, PATHS, ROADS, points } from './tile-data.js';
import { chance } from './mesh-builder.js';

const KIND = Object.fromEntries( GROUND.map( ( name, k ) => [ name, k ] ) );
const ROAD = Object.fromEntries( ROADS.map( ( name, k ) => [ name, k ] ) );
const PATH = Object.fromEntries( PATHS.map( ( name, k ) => [ name, k ] ) );

const VERGE = '#87915f';
const CONCRETE = '#a9a69d';
const FILL = {
	homes: '#8b9263', works: '#99978f', rail: '#8a8279', grass: '#7c9553', scrub: '#6f7d4b', forest: '#4f5d38', rock: '#8c8a85', mud: '#8d8068',
	sand: '#cfbf98', build: '#a08d73', parking: '#6d6e70', plaza: '#b1aca1', play: '#b99a72', pitch: '#6f9a55', pool: '#5fb2c4', water: '#5a6a5c', pier: '#8f8371',
};
// Asphalt by class: newer and darker on the big roads.
const ASPHALT = [ '#5c5d60', '#5f6063', '#626366', '#646568', '#67686a', '#6b6c6d', '#737372', '#7b7a77', '#a5a29a', '#6f7071', '#b2ada2', '#93886f' ];
const SURFACES = { gravel: '#9b9484', fine_gravel: '#a39b89', dirt: '#8f7d61', ground: '#8f7d61', unpaved: '#9b8f79', compacted: '#9d9580', concrete: '#a8a59c', paving_stones: '#aea294', wood: '#8d7558', grass: '#7c9553', sand: '#cfbf98', cobblestone: '#8d8780', brick: '#9a6a56' };
const YELLOW = '#d8b23e';
const WHITE = '#e9e8e2';

// The sun's shadow: metres east and north a metre of height throws (sun at 300 west, 600 south, 800 up).
const CAST = [ 300 / 800, 600 / 800 ];
const SHADE = 0.42;

const lines = new WeakMap();
// A line or ring's points, worked out once.
export function pointsOf( flat ) {

	if ( ! lines.has( flat ) ) lines.set( flat, points( flat ) );
	return lines.get( flat );

}

function trace( ctx, p, close = false ) {

	ctx.moveTo( p[ 0 ], p[ 1 ] );
	for ( let k = 2; k < p.length; k += 2 ) ctx.lineTo( p[ k ], p[ k + 1 ] );
	if ( close ) ctx.closePath();

}

function fillRings( ctx, rings, colour ) {

	ctx.beginPath();
	for ( const ring of rings ) trace( ctx, pointsOf( ring ), true );
	ctx.fillStyle = colour;
	ctx.fill( 'evenodd' );

}

function stroke( ctx, p, width, colour, dash = null, cap = 'butt' ) {

	ctx.beginPath();
	trace( ctx, p );
	ctx.lineWidth = width;
	ctx.strokeStyle = colour;
	ctx.lineCap = cap;
	ctx.setLineDash( dash ?? [] );
	ctx.stroke();

}

// A line moved `d` to its left.
export function beside( p, d ) {

	const out = [];
	const n = p.length / 2;
	for ( let k = 0; k < n; k ++ ) {

		const a = Math.max( 0, k - 1 ), b = Math.min( n - 1, k + 1 );
		let ax = p[ k * 2 ] - p[ a * 2 ], ay = p[ k * 2 + 1 ] - p[ a * 2 + 1 ], bx = p[ b * 2 ] - p[ k * 2 ], by = p[ b * 2 + 1 ] - p[ k * 2 + 1 ];
		const la = Math.hypot( ax, ay ), lb = Math.hypot( bx, by );
		if ( la ) [ ax, ay ] = [ ax / la, ay / la ];
		if ( lb ) [ bx, by ] = [ bx / lb, by / lb ];
		const mx = ax + bx, my = ay + by, m = Math.hypot( mx, my ) || 1;
		const reach = la && lb ? Math.min( 2, 2 / m ) : 1;
		out.push( p[ k * 2 ] - my / m * d * reach, p[ k * 2 + 1 ] + mx / m * d * reach );

	}

	return out;

}

// The parts of a line further than `r( place )` along it from each of the places `at` it meets others.
function between( p, stops ) {

	const parts = [];
	let part = [], along = 0;
	const n = p.length / 2;
	const shut = d => stops.some( ( [ a, r ] ) => Math.abs( d - a ) < r );
	for ( let k = 0; k < n - 1; k ++ ) {

		const x = p[ k * 2 ], y = p[ k * 2 + 1 ], dx = p[ k * 2 + 2 ] - x, dy = p[ k * 2 + 3 ] - y, l = Math.hypot( dx, dy );
		const cuts = [ 0, l, ...stops.flatMap( ( [ a, r ] ) => [ a - r - along, a + r - along ] ).filter( d => d > 0 && d < l ) ].sort( ( a, b ) => a - b );
		for ( let c = 0; c + 1 < cuts.length; c ++ ) {

			const [ a, b ] = [ cuts[ c ], cuts[ c + 1 ] ];
			if ( b - a < 1e-6 ) continue;
			if ( shut( along + ( a + b ) / 2 ) ) {

				if ( part.length > 2 ) parts.push( part );
				part = [];
				continue;

			}

			if ( ! part.length ) part.push( x + dx * a / l, y + dy * a / l );
			part.push( x + dx * b / l, y + dy * b / l );

		}

		along += l;

	}

	if ( part.length > 2 ) parts.push( part );
	return parts;

}

// Where each street meets others: road -> [ [ metres along it, how far its lines stop short ] ].
function meetings( data ) {

	if ( data.meetings ) return data.meetings;
	const met = new Map();
	const streets = data.roads.filter( r => r[ 0 ] <= ROAD.residential );
	const key = ( x, y ) => Math.round( x * 5 ) * 100003 + Math.round( y * 5 );
	for ( const road of streets ) {

		const p = pointsOf( road[ 1 ] );
		for ( let k = 0; k < p.length; k += 2 ) {

			const id = key( p[ k ], p[ k + 1 ] );
			const at = met.get( id ) ?? met.set( id, { ways: 0, names: new Set(), width: 0 } ).get( id );
			at.ways += k === 0 || k === p.length - 2 ? 1 : 2;
			at.width = Math.max( at.width, road[ 2 ] );
			at.names.add( road[ 5 ] );

		}

	}

	data.meetings = new Map( streets.map( road => {

		const p = pointsOf( road[ 1 ] );
		const stops = [];
		for ( let k = 0, along = 0; k < p.length; k += 2 ) {

			if ( k ) along += Math.hypot( p[ k ] - p[ k - 2 ], p[ k + 1 ] - p[ k - 1 ] );
			const at = met.get( key( p[ k ], p[ k + 1 ] ) );
			if ( at.ways > 2 && at.names.size > 1 ) stops.push( [ along, at.width / 2 + 5 ] );

		}

		return [ road, stops ];

	} ) );
	return data.meetings;

}

// Lane lines down one street: a yellow line between the two ways, white dashes between lanes.
function markStreet( ctx, road, stops ) {

	const [ kind, flat, width, lanes, oneway, , link ] = road;
	if ( kind > ROAD.tertiary && ! ( kind === ROAD.residential && lanes > 2 ) || link ) return;
	const n = Math.max( 1, Math.round( lanes || ( oneway ? 2 : kind === ROAD.tertiary ? 2 : Math.round( width / 3.4 ) ) ) );
	const lane = Math.min( width / n, 3.6 );
	for ( const p of between( pointsOf( flat ), stops ) ) {

		if ( ! oneway ) {

			if ( kind <= ROAD.secondary || n > 2 ) for ( const d of [ - 0.14, 0.14 ] ) stroke( ctx, beside( p, d ), 0.12, YELLOW );
			else stroke( ctx, p, 0.12, YELLOW, [ 3, 6 ] );

		}

		for ( let k = 1; k < n; k ++ ) {

			const d = ( k - n / 2 ) * lane;
			if ( ! oneway && Math.abs( d ) < 0.6 ) continue;
			stroke( ctx, beside( p, d ), 0.12, WHITE, [ 3, 6 ] );

		}

		if ( kind <= ROAD.trunk ) for ( const d of [ - 1, 1 ] ) stroke( ctx, beside( p, d * n * lane / 2 ), 0.14, oneway && d > 0 ? YELLOW : WHITE );

	}

}

// A ring's own box, turned: { x, y, cos, sin, hu, hv } (hu its long side's half).
export function turnedBox( p ) {

	let best = null;
	const n = p.length;
	for ( let k = 0; k < n; k += 2 ) {

		const dx = p[ ( k + 2 ) % n ] - p[ k ], dy = p[ ( k + 3 ) % n ] - p[ k + 1 ], l = Math.hypot( dx, dy );
		if ( l < 1 ) continue;
		const c = dx / l, s = dy / l;
		let [ u0, u1, v0, v1 ] = [ Infinity, - Infinity, Infinity, - Infinity ];
		for ( let j = 0; j < n; j += 2 ) {

			const u = p[ j ] * c + p[ j + 1 ] * s, v = - p[ j ] * s + p[ j + 1 ] * c;
			u0 = Math.min( u0, u );
			u1 = Math.max( u1, u );
			v0 = Math.min( v0, v );
			v1 = Math.max( v1, v );

		}

		const size = ( u1 - u0 ) * ( v1 - v0 );
		if ( best && size >= best.size ) continue;
		const u = ( u0 + u1 ) / 2, v = ( v0 + v1 ) / 2;
		best = { size, x: u * c - v * s, y: u * s + v * c, cos: c, sin: s, hu: ( u1 - u0 ) / 2, hv: ( v1 - v0 ) / 2 };

	}

	if ( best && best.hv > best.hu ) best = { ...best, cos: - best.sin, sin: best.cos, hu: best.hv, hv: best.hu };
	return best;

}

function markPitch( ctx, rings, sport ) {

	const box = turnedBox( pointsOf( rings[ 0 ] ) );
	if ( ! box ) return;
	const { x, y, cos, sin, hu, hv } = box;
	ctx.save();
	ctx.transform( cos, sin, - sin, cos, x, y );
	ctx.strokeStyle = 'rgba( 240, 240, 235, 0.8 )';
	ctx.setLineDash( [] );
	const rect = ( u, v, a, b ) => ctx.strokeRect( u - a, v - b, a * 2, b * 2 );
	const circle = ( u, v, r, a = 0, b = Math.PI * 2 ) => {

		ctx.beginPath();
		ctx.arc( u, v, r, a, b );
		ctx.stroke();

	};
	if ( /tennis|pickleball|badminton/.test( sport ) ) {

		// As many courts side by side as fit.
		const [ long, wide ] = /tennis/.test( sport ) ? [ 23.8, 11 ] : [ 13.4, 6.1 ];
		const along = hv * 2 >= long + 2;
		const [ a, b ] = along ? [ hu, hv ] : [ hv, hu ];
		const n = Math.max( 1, Math.floor( a * 2 / ( wide + 4 ) ) );
		ctx.lineWidth = 0.1;
		if ( ! along ) ctx.rotate( Math.PI / 2 );
		for ( let k = 0; k < n && b * 2 > long * 0.8; k ++ ) {

			const u = ( k + 0.5 - n / 2 ) * a * 2 / n;
			ctx.fillStyle = '#4f7f6a';
			ctx.fillRect( u - wide / 2, - long / 2, wide, long );
			rect( u, 0, wide / 2, long / 2 );
			rect( u, 0, wide * 0.375, long / 2 );
			rect( u, 0, wide * 0.375, long * 0.27 );
			ctx.beginPath();
			ctx.moveTo( u, - long * 0.27 );
			ctx.lineTo( u, long * 0.27 );
			ctx.moveTo( u - wide / 2 - 0.9, 0 );
			ctx.lineTo( u + wide / 2 + 0.9, 0 );
			ctx.stroke();

		}

	} else if ( /basketball|ball_hockey/.test( sport ) ) {

		ctx.lineWidth = 0.1;
		rect( 0, 0, hu * 0.94, hv * 0.92 );
		circle( 0, 0, 1.8 );
		for ( const s of [ - 1, 1 ] ) {

			rect( s * ( hu * 0.94 - 2.9 ), 0, 2.9, 2.45 );
			circle( s * ( hu * 0.94 - 1.6 ), 0, Math.min( 6.7, hv * 0.85 ), s > 0 ? Math.PI / 2 : - Math.PI / 2, s > 0 ? Math.PI * 1.5 : Math.PI / 2 );

		}

	} else if ( /soccer|football|rugby|field_hockey|multi/.test( sport ) && hu > 20 ) {

		const [ a, b ] = [ hu * 0.93, hv * 0.92 ];
		ctx.lineWidth = 0.14;
		rect( 0, 0, a, b );
		circle( 0, 0, Math.min( 9.15, b * 0.27 ) );
		ctx.beginPath();
		ctx.moveTo( 0, - b );
		ctx.lineTo( 0, b );
		ctx.stroke();
		for ( const s of [ - 1, 1 ] ) {

			rect( s * ( a - a * 0.157 ), 0, a * 0.157, b * 0.59 );
			rect( s * ( a - a * 0.052 ), 0, a * 0.052, b * 0.27 );

		}

	}

	ctx.restore();
	if ( /baseball|softball/.test( sport ) ) markDiamond( ctx, pointsOf( rings[ 0 ] ) );

}

// A ball diamond: the infield at the outline's sharpest corner.
function markDiamond( ctx, p ) {

	const n = p.length;
	let best = null;
	for ( let k = 0; k < n; k += 2 ) {

		// Looking 12 m each way along the outline from the corner.
		const reach = dir => {

			let [ x, y, left, i ] = [ p[ k ], p[ k + 1 ], 12, k ];
			for ( let t = 0; t < n; t += 2 ) {

				const j = ( i + dir * 2 + n ) % n;
				const l = Math.hypot( p[ j ] - x, p[ j + 1 ] - y );
				if ( l >= left ) return [ x + ( p[ j ] - x ) * left / l, y + ( p[ j + 1 ] - y ) * left / l ];
				left -= l;
				[ x, y, i ] = [ p[ j ], p[ j + 1 ], j ];

			}

			return [ x, y ];

		};
		const a = reach( - 1 ), b = reach( 1 );
		const gap = Math.hypot( a[ 0 ] - b[ 0 ], a[ 1 ] - b[ 1 ] );
		if ( ! best || gap < best.gap ) best = { gap, x: p[ k ], y: p[ k + 1 ], dx: ( a[ 0 ] + b[ 0 ] ) / 2 - p[ k ], dy: ( a[ 1 ] + b[ 1 ] ) / 2 - p[ k + 1 ] };

	}

	if ( ! best ) return;
	const l = Math.hypot( best.dx, best.dy ) || 1;
	ctx.save();
	ctx.beginPath();
	trace( ctx, p, true );
	ctx.clip();
	ctx.transform( best.dx / l, best.dy / l, - best.dy / l, best.dx / l, best.x, best.y );
	ctx.translate( 3, 0 );
	ctx.fillStyle = '#b08a5e';
	ctx.beginPath();
	ctx.moveTo( 0, 0 );
	ctx.arc( 0, 0, 29, - Math.PI / 4 - 0.06, Math.PI / 4 + 0.06 );
	ctx.fill();
	ctx.beginPath();
	ctx.arc( 0, 0, 4, 0, Math.PI * 2 );
	ctx.fill();
	ctx.fillStyle = '#73995a';
	ctx.rotate( - Math.PI / 4 );
	ctx.fillRect( 2.5, 2.5, 15, 15 );
	ctx.restore();

}

// Parking stalls either side of an aisle, kept to its lot.
function markStalls( ctx, aisle ) {

	const p = pointsOf( aisle[ 1 ] );
	for ( const d of [ - 1, 1 ] ) {

		for ( let k = 0; k + 3 < p.length; k += 2 ) {

			const dx = p[ k + 2 ] - p[ k ], dy = p[ k + 3 ] - p[ k + 1 ], l = Math.hypot( dx, dy );
			const n = Math.floor( ( l - 4 ) / 2.6 );
			if ( n < 2 ) continue;
			const [ ux, uy ] = [ dx / l, dy / l ], [ vx, vy ] = [ - uy * d, ux * d ];
			ctx.beginPath();
			for ( let s = 0; s <= n; s ++ ) {

				const at = ( l - n * 2.6 ) / 2 + s * 2.6;
				ctx.moveTo( p[ k ] + ux * at + vx * 3.1, p[ k + 1 ] + uy * at + vy * 3.1 );
				ctx.lineTo( p[ k ] + ux * at + vx * 8.2, p[ k + 1 ] + uy * at + vy * 8.2 );

			}

			ctx.lineWidth = 0.1;
			ctx.strokeStyle = 'rgba( 235, 235, 230, 0.75 )';
			ctx.setLineDash( [] );
			ctx.stroke();

		}

	}

}

// Shadows of a tile's buildings and trees, black on clear, where ctx's metres are the tile's own.
function castShadows( ctx, data, near ) {

	ctx.fillStyle = '#000';
	for ( const [ , ground, parts ] of data.buildings ) {

		for ( const part of parts ) {

			const pitch = part[ 3 ] === 1 || part[ 3 ] === 2 ? part[ 4 ][ 5 ] * 0.45 : 0;
			const h = ( part[ 2 ] + pitch - ground ) / 10;
			if ( h < 1 ) continue;
			let p;
			if ( part[ 0 ].length ) p = pointsOf( part[ 0 ][ 0 ] );
			else {

				p = [];
				for ( let k = 0; k < part[ 6 ]; k ++ ) p.push( part[ 4 ][ k * 3 ] / 10, part[ 4 ][ k * 3 + 1 ] / 10 );

			}

			const [ dx, dy ] = [ CAST[ 0 ] * h, CAST[ 1 ] * h ];
			ctx.beginPath();
			trace( ctx, p.map( ( v, k ) => v + ( k % 2 ? dy : dx ) ), true );
			ctx.fill();
			for ( let k = 0, n = p.length; k < n; k += 2 ) {

				const [ ax, ay, bx, by ] = [ p[ k ], p[ k + 1 ], p[ ( k + 2 ) % n ], p[ ( k + 3 ) % n ] ];
				ctx.beginPath();
				ctx.moveTo( ax, ay );
				ctx.lineTo( bx, by );
				ctx.lineTo( bx + dx, by + dy );
				ctx.lineTo( ax + dx, ay + dy );
				ctx.closePath();
				ctx.fill();

			}

		}

	}

	const t = data.trees;
	for ( let k = 0; k < t.length; k += 4 ) {

		const h = t[ k + 2 ] / 10, r = ( t[ k + 3 ] & 255 ) / 10;
		if ( ! near && r < 1.5 ) continue;
		const conifer = t[ k + 3 ] >> 8 === 2;
		const x = t[ k ] / 10, y = t[ k + 1 ] / 10;
		const reach = conifer ? h : h * 0.62;
		ctx.beginPath();
		if ( conifer ) {

			// A cone's: its foot, drawn to a point.
			ctx.arc( x, y, r, 0, Math.PI * 2 );
			const l = Math.hypot( ...CAST );
			const [ nx, ny ] = [ - CAST[ 1 ] / l * r, CAST[ 0 ] / l * r ];
			ctx.moveTo( x + nx, y + ny );
			ctx.lineTo( x + CAST[ 0 ] * reach, y + CAST[ 1 ] * reach );
			ctx.lineTo( x - nx, y - ny );

		} else ctx.ellipse( x + CAST[ 0 ] * reach, y + CAST[ 1 ] * reach, r, r * 1.25, - Math.atan2( CAST[ 0 ], CAST[ 1 ] ), 0, Math.PI * 2 );
		ctx.fill();

	}

	for ( const [ , flat, tops, grounds, width ] of data.decks ) {

		const p = pointsOf( flat );
		for ( let k = 0; k + 3 < p.length; k += 2 ) {

			const h0 = Math.max( 0, tops[ k / 2 ] - grounds[ k / 2 ] ) / 10, h1 = Math.max( 0, tops[ k / 2 + 1 ] - grounds[ k / 2 + 1 ] ) / 10;
			if ( Math.max( h0, h1 ) < 1.5 ) continue;
			ctx.beginPath();
			ctx.moveTo( p[ k ] + CAST[ 0 ] * h0, p[ k + 1 ] + CAST[ 1 ] * h0 );
			ctx.lineTo( p[ k + 2 ] + CAST[ 0 ] * h1, p[ k + 3 ] + CAST[ 1 ] * h1 );
			ctx.lineWidth = width;
			ctx.lineCap = 'round';
			ctx.setLineDash( [] );
			ctx.strokeStyle = '#000';
			ctx.stroke();

		}

	}

}

// Paint the square of a tile from (x0, y0), `span` metres a side, on a canvas of `size` pixels.
// makeCanvas( w, h ): one to draw on. beside: the tiles west, south and south-west of it, whose
// shadows reach in ( [ { data, x, y } ] ), x, y their corner from this one's.
export function paintGround( data, { x0, y0, span, size, makeCanvas, neighbours = [] } ) {

	const canvas = makeCanvas( size, size );
	const ctx = canvas.getContext( '2d', { alpha: false } );
	const px = size / span;
	const near = px > 3; // lines and small things drawn
	const metres = c => c.setTransform( px, 0, 0, - px, - x0 * px, ( y0 + span ) * px );
	ctx.fillStyle = VERGE;
	ctx.fillRect( 0, 0, size, size );
	metres( ctx );
	ctx.lineJoin = 'round';

	const areas = data.areas;
	const of = ( ...kinds ) => areas.filter( a => kinds.includes( a[ 0 ] ) );
	for ( const [ kind, rings ] of of( KIND.homes, KIND.works, KIND.rail ) ) fillRings( ctx, rings, FILL[ GROUND[ kind ] ] );

	// Lots: a paved one's walks, a yard's verge, and then the lot itself, each a little its own colour.
	for ( const [ paved, flat ] of data.lots ) {

		if ( ! paved ) continue;
		ctx.beginPath();
		trace( ctx, pointsOf( flat ), true );
		ctx.lineWidth = 9;
		ctx.strokeStyle = CONCRETE;
		ctx.setLineDash( [] );
		ctx.stroke();

	}

	for ( const [ paved, flat ] of data.lots ) {

		const s = chance( flat[ 0 ], flat[ 1 ] );
		ctx.beginPath();
		trace( ctx, pointsOf( flat ), true );
		ctx.fillStyle = paved ? `hsl( 40 5% ${ 57 + s * 8 }% )` : `hsl( ${ 66 + s * 22 } ${ 20 + s * 10 }% ${ 42 + chance( flat[ 1 ], flat[ 0 ] ) * 9 }% )`;
		ctx.fill();
		if ( near && ! paved ) {

			// The fence or hedge along it.
			ctx.lineWidth = 0.35;
			ctx.strokeStyle = 'rgba( 60, 66, 40, 0.35 )';
			ctx.stroke();

		}

	}

	for ( const [ kind, rings, more ] of areas ) {

		if ( kind <= KIND.rail ) continue;
		const plain = GROUND[ kind ];
		fillRings( ctx, rings, ( plain === 'plaza' || plain === 'parking' ) && SURFACES[ more ] || ( plain === 'pitch' && /tennis|basketball|pickleball|hockey/.test( more ) && ! /field/.test( more ) ? '#6b7f78' : FILL[ plain ] ) );
		if ( near && plain === 'pitch' ) markPitch( ctx, rings, more ?? '' );
		if ( near && plain === 'parking' ) {

			ctx.lineWidth = 0.3;
			ctx.strokeStyle = '#b5b2a8';
			ctx.setLineDash( [] );
			ctx.stroke();

		}

	}

	for ( const rings of data.sea ) fillRings( ctx, rings, '#5d6a58' );

	// Under each building, bare.
	for ( const [ , , parts ] of data.buildings ) if ( parts[ 0 ]?.[ 0 ].length ) fillRings( ctx, [ parts[ 0 ][ 0 ][ 0 ] ], '#77746c' );

	for ( const [ flat, kind ] of data.rails ) {

		const p = pointsOf( flat );
		stroke( ctx, p, kind === 'rail' ? 4.2 : 3.4, '#7d756b' );
		if ( near ) stroke( ctx, p, 2.5, '#5c4f43', [ 0.24, 0.36 ] );
		if ( px > 1.5 ) for ( const d of [ - 0.75, 0.75 ] ) stroke( ctx, beside( p, d ), Math.max( 0.13, 0.7 / px ), '#a39c94' );

	}

	const walk = ( [ kind, flat, width, more ] ) => {

		if ( kind === PATH.crossing ) return;
		const colour = SURFACES[ more ] ?? ( kind === PATH.cycleway || more === 'asphalt' ? '#77787a' : kind === PATH.path ? '#a08f6f' : '#b5b2a8' );
		stroke( ctx, pointsOf( flat ), Math.max( width, 1 / px ), colour, null, 'round' );
		if ( near && kind === PATH.sidewalk ) stroke( ctx, pointsOf( flat ), width, 'rgba( 90, 88, 80, 0.35 )', [ 0.06, 1.44 ] );
		if ( near && kind === PATH.steps ) stroke( ctx, pointsOf( flat ), width, 'rgba( 70, 70, 66, 0.6 )', [ 0.08, 0.26 ] );

	};
	data.paths.forEach( walk );

	// Streets: small ones first, so a main street runs over a side one; each's kerbs, then its asphalt.
	const roads = [ ...data.roads ].sort( ( a, b ) => b[ 0 ] - a[ 0 ] );
	const minor = roads.filter( r => r[ 0 ] > ROAD.residential ), major = roads.filter( r => r[ 0 ] <= ROAD.residential );
	for ( const [ kind, flat, width, , , , , surface ] of minor ) stroke( ctx, pointsOf( flat ), width, SURFACES[ surface ] ?? ASPHALT[ kind ], null, 'round' );
	for ( const [ , flat, width ] of major ) stroke( ctx, pointsOf( flat ), width + 0.7, '#b9b6ac', null, 'round' );
	for ( const [ kind, flat, width, , , , , surface ] of major ) stroke( ctx, pointsOf( flat ), width, SURFACES[ surface ] ?? ASPHALT[ kind ], null, 'round' );
	if ( px > 0.9 ) for ( const [ road, stops ] of meetings( data ) ) markStreet( ctx, road, stops );
	if ( near ) {

		for ( const road of minor ) if ( road[ 0 ] === ROAD.aisle ) markStalls( ctx, road );
		for ( const [ kind, flat, , marks ] of data.paths ) {

			if ( kind !== PATH.crossing ) continue;
			const p = pointsOf( flat );
			if ( /zebra|ladder|continental/.test( marks ) ) stroke( ctx, p, 2.9, WHITE, [ 0.55, 0.65 ] );
			else if ( /lines|marked|traffic_signals|surface/.test( marks ) && ! /unmarked/.test( marks ) ) for ( const d of [ - 1.4, 1.4 ] ) stroke( ctx, beside( p, d ), 0.25, WHITE );

		}

		paintCovers( ctx, data );

	}

	// Shadows, drawn half as fine and laid over, so where two fall together it's no darker.
	const fine = Math.min( 1024, size / 2 );
	const shadows = makeCanvas( fine, fine );
	const under = shadows.getContext( '2d' );
	const q = fine / span;
	for ( const { data: other, x, y } of [ { data, x: 0, y: 0 }, ...neighbours ] ) {

		under.setTransform( q, 0, 0, - q, ( x - x0 ) * q, ( y0 + span - y ) * q );
		castShadows( under, other, near );

	}

	ctx.setTransform( 1, 0, 0, 1, 0, 0 );
	ctx.globalAlpha = SHADE;
	ctx.imageSmoothingEnabled = true;
	ctx.imageSmoothingQuality = 'high';
	ctx.drawImage( shadows, 0, 0, size, size );
	ctx.globalAlpha = 1;
	return canvas;

}

// Manhole covers, catch basins, valve boxes and junction boxes, set in the ground.
function paintCovers( ctx, { things } ) {

	const dot = ( list, r, colour, rim ) => {

		for ( const [ x, y ] of list ?? [] ) {

			ctx.beginPath();
			ctx.arc( x / 10, y / 10, r, 0, Math.PI * 2 );
			ctx.fillStyle = colour;
			ctx.fill();
			ctx.lineWidth = 0.06;
			ctx.strokeStyle = rim;
			ctx.setLineDash( [] );
			ctx.stroke();

		}

	};
	dot( things.manhole, 0.38, '#4a4845', '#2f2e2c' );
	dot( things.valve, 0.13, '#3f4a55', '#2b2f33' );
	const square = ( list, w, h, colour ) => {

		ctx.fillStyle = colour;
		for ( const [ x, y ] of list ?? [] ) ctx.fillRect( x / 10 - w / 2, y / 10 - h / 2, w, h );

	};
	square( things.basin, 0.7, 0.55, '#3b3a38' );
	square( things.box, 0.6, 0.4, '#8b887f' );

}
