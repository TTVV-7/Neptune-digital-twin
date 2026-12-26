// How every farm but corn, wheat and what flowers like them (crop-art.js) is drawn: row crops, vines, fruit trees, palms, and
// a farm's bales, bins and glasshouses, from pictures of plants modelled in Blender (scripts/blender/city-farms.py). The
// same three ways: by itself right beside the camera, cards of its picture round about, and a few of those further off.
import { CELLS, Points, card, grey, lid, random, uvAt } from './crop-art.js';

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
// How far round the camera (m) plants stand one by one, and trees.
const BESIDE = TOUCH ? 8 : 13, TREES = TOUCH ? 15 : 28;
// Nothing tall stands so near the camera (m) that it's all you'd see.
const CLOSE = 3;
const ROWS = 'farm-rows', WOODS = 'farm-trees';

// The row crops. lanes: rows to a strip; wide: a plant's width (m); closed: they meet, and hide the ground; turn: how far its
// plants are turned, where they all face one way; wall: a hedge or a trellis, the same from beside (clipped: its top's flat); foot: the shade at its foot;
// low: seen from over it even close by, so its laid top's there too; top: how far up its laid tops are, and shine: how light; mixed: its plants aren't all one kind, and the picture of some by themselves has them all.
const LANES = {
	field: { cell: 'field', lanes: 6, wide: 0.6, every: 0.32, closed: true, foot: 0.5, top: 0.62 },
	soybeans: { cell: 'soy', lanes: 3, wide: 0.75, every: 0.3, closed: true, foot: 0.4 },
	pulses: { cell: 'pulse', lanes: 4, wide: 0.6, every: 0.28, closed: true, foot: 0.45 },
	potatoes: { cell: 'potato', lanes: 3, wide: 0.75, every: 0.3, foot: 0.45 },
	rice: { cell: 'rice', lanes: 5, wide: 0.5, every: 0.27, closed: true, foot: 0.72, shine: 0.84 },
	vegetables: { cell: 'lettuce', lanes: 3, wide: 0.42, every: 0.35, foot: 0.7, low: true },
	lavender: { cell: 'lavender', lanes: 2, wide: 1.1, every: 0.5, foot: 0.7, top: 0.52 },
	cotton: { cell: 'cotton', lanes: 2, wide: 0.86, every: 0.34, foot: 0.6 },
	berries: { cell: 'berry', lanes: 1, wide: 1.3, every: 0.8, foot: 0.6 },
	coffee: { cell: 'coffee', lanes: 1, wide: 1.55, every: 1.1, foot: 0.55 },
	nursery: { cell: 'nursery', lanes: 2, wide: 0.78, every: 0.78, mixed: true, foot: 0.7 },
	sunflowers: { cell: 'sunflower', lanes: 3, wide: 0.5, every: 0.25, turn: 0.5, foot: 0.5, top: 0.62 },
	tea: { cell: 'tea', lanes: 1, wide: 1.15, wall: true, clipped: true, foot: 0.4 },
	vineyard: { cell: 'vine', lanes: 1, wide: 0.55, wall: true, stiff: 0.55, foot: 0.7 },
	hops: { cell: 'hop', lanes: 1, wide: 0.8, wall: true, stiff: 0.55, foot: 0.6 },
};
// The trees: their crown's middle and half its size ( m ).
const CROWNS = {
	orchard: { cell: 'orchard', mid: 2.15, up: 1.3, out: 1.6 }, apples: { cell: 'apple', mid: 2.0, up: 1.2, out: 1.35 }, cherries: { cell: 'cherry', mid: 2.2, up: 1.4, out: 1.6 },
	citrus: { cell: 'citrus', mid: 1.8, up: 1.25, out: 1.5 }, olives: { cell: 'olive', mid: 2.2, up: 1.35, out: 1.7 }, nuts: { cell: 'nut', mid: 2.35, up: 1.5, out: 1.7 },
	palms: { cell: 'palm', fronds: 24, long: 2.8, wide: 1.2, at: 5.0, thick: 0.19, droop: 1.6 }, bananas: { cell: 'banana', fronds: 11, long: 2.1, wide: 0.9, at: 1.6, thick: 0.12, droop: 1.3 },
};
// What stands on a farm, by farms.js's names for it.
const THINGS = { bale: 'bale', silo: 'silo', stack: 'stack', house: 'house' };

// How a farm's named shape is drawn: { kind, sheet, beside, ... } for farms.js, or null: not here.
export function farmKind( type, name = type?.shape ) {

	if ( THINGS[ name ] ) return { kind: THINGS[ name ], sheet: WOODS, scale: 1, tint: 0xffffff, beside: 0, still: true };
	if ( ! type || name !== type.shape ) return null;
	const row = LANES[ type.id ], crown = CROWNS[ type.id ];
	if ( row ) return { kind: 'row', id: type.id, sheet: ROWS, scale: 1, tint: 0xffffff, beside: row.wall ? 0 : BESIDE };
	if ( crown ) return { kind: crown.fronds ? 'palm' : 'tree', id: type.id, sheet: WOODS, scale: 1, tint: 0xffffff, beside: TREES, tree: true, close: 2.6 };
	return null;

}

// A length of rows, `step` along x and `gap` across.
function rowShape( { id }, { step, gap }, level, sparse ) {

	const { cell, lanes, wide, every, closed, turn, mixed, wall, clipped, stiff = 0, foot, low, top: top_, shine = 1.12 } = LANES[ id ], sides = mixed ? `${ cell }One` : cell, side = CELLS[ sides ], top = CELLS[ `${ cell }Top` ];
	// (By themselves, where there's a picture of that.)
	const alone = CELLS[ `${ cell }One` ] ? `${ cell }One` : cell, own = CELLS[ alone ];
	const p = new Points( [ 0, level === 'near' ? ( ! wall ? BESIDE : clipped ? 0 : CLOSE ) / 255 : 0, stiff ] ), roll = random( 77 ), look = { foot, scale: 1 }, share = step / side.long;
	const laneAt = r => ( ( r + 0.5 ) / lanes - 0.5 ) * gap;
	if ( level === 'far' ) {

		if ( closed ) {

			// (Its closed top, and its sides to the ground.)
			const y = side.tall * 0.84, x = step / 2, z = gap / 2, edge = { foot, scale: 1, solid: 1, tall: y };
			lid( p, `${ cell }Top`, - x, - z, x, z, y, Math.min( 1, shine + 0.08 ), 1 );
			card( p, sides, - x, z, x, z, 0, 1, edge ); card( p, sides, x, - z, - x, - z, 0, 1, edge );
			card( p, sides, x, z, x, - z, 0, 0.8, edge ); card( p, sides, - x, - z, - x, z, 0.1, 0.9, edge );
			return p;

		}

		for ( let r = 0; r < lanes; r ++ ) if ( lanes < 3 || turn || r % 2 === 0 ) card( p, sides, - step / 2, laneAt( r ), step / 2, laneAt( r ), 0, 1, look );
		// (Flowers that all face one way: some across as well, or it's all green looked at along the rows.)
		if ( turn ) for ( const x of [ - 0.25, 0.25 ] ) card( p, cell, x * step, - gap / 2, x * step, gap / 2, 0, 1, look );
		lid( p, `${ cell }Top`, - step / 2, - gap / 2, step / 2, gap / 2, side.tall * ( wall ? 0.88 : top_ ?? 0.72 ), 1 );
		if ( wall ) card( p, sides, 0, - wide / 2, 0, wide / 2, 0.1, 0.1 + wide / side.long, look );
		return p;

	}

	if ( level === 'near' ) {

		const bits = Math.ceil( share - 0.02 ), long = step / bits;
		for ( let r = 0; r < lanes; r ++ ) {

			const z = laneAt( r ), two = lanes < 5 && ! turn;
			for ( let i = 0; i < bits; i ++ ) for ( const s of two ? [ - 1, 1 ] : [ 0 ] ) {

				// (A pair to a row, leaning apart, one the other way round.)
				const x0 = - step / 2 + i * long, off = s * wide * ( wall ? 0.3 : 0.16 ), u = Math.min( 1, long / side.long );
				card( p, sides, x0, z + off, x0 + long, z + off, ...s > 0 ? [ u, 0 ] : [ 0, u ], { ...look, lean: [ 0, s * wide * ( wall ? 0.04 : 0.14 ) ] } );

			}

			const across = Math.max( 2, Math.round( step / ( wall ? 0.62 : closed ? 1.2 : Math.max( 0.7, wide ) ) ) );
			for ( let i = 0; i < across; i ++ ) {

				const x = ( ( i + 0.5 ) / across - 0.5 ) * step, w = Math.min( wide * ( wall ? 0.92 : 1.05 ), own.long, own.every && alone !== cell ? wide : 9 ), half = w / 2, u0 = slot( own, w, roll ), skew = ( roll() - 0.5 ) * wide * 0.6;
				card( p, alone, x - skew, z - half, x + skew, z + half, u0, u0 + w / own.long, clipped ? { ...look, tall: side.tall * 0.9 } : look );

			}

		}

		const n = Math.max( 1, Math.round( step / top.long ) ), m = closed ? Math.max( 1, Math.round( gap / top.across ) ) : 1;
		for ( let i = 0; i < n; i ++ ) for ( let r = 0; r < m; r ++ ) for ( const y of wall ? [ 0.93, 0.76 ] : [ top_ ?? ( closed ? 0.8 : 0.7 ) ] ) lid( p, `${ cell }Top`, ( i / n - 0.5 ) * step, ( r / m - 0.5 ) * gap, ( ( i + 1 ) / n - 0.5 ) * step, ( ( r + 1 ) / m - 0.5 ) * gap, side.tall * y, y < 0.77 && wall ? 0.7 : closed ? shine : 1 );
		return p;

	}

	// Plant by plant: a few cards each, every way round, or as they face.
	if ( low ) for ( let i = 0; i < 2; i ++ ) lid( p, `${ cell }Top`, ( i / 2 - 0.5 ) * step, - gap / 2, i / 2 * step, gap / 2, side.tall * 0.6, 1 );
	const n = Math.max( 1, Math.round( step / ( every * ( sparse ? 1.35 : 1 ) ) ) ), cards = closed ? 2 : 3;
	for ( let r = 0; r < lanes; r ++ ) for ( let i = 0; i < n; i ++ ) {

		const x = ( ( i + 0.5 ) / n - 0.5 ) * step + ( roll() - 0.5 ) * every * 0.25, z = laneAt( r ) + ( roll() - 0.5 ) * wide * 0.12, first = turn ? ( roll() - 0.5 ) * turn : roll() * Math.PI, scale = 0.92 + roll() * 0.16, u0 = slot( own, wide, roll ), light = 0.9 + roll() * 0.12;
		for ( let k = 0; k < cards; k ++ ) {

			const a = first + ( turn && k ? ( k === 1 ? Math.PI / 2 : 0.35 ) : k * Math.PI / cards ), dx = Math.cos( a ) * wide / 2 * scale, dz = Math.sin( a ) * wide / 2 * scale, tip = ( roll() - 0.5 ) * 0.12 * side.tall;
			// (One across what faces one way has its leaves, not its face.)
			card( p, alone, x - dx, z - dz, x + dx, z + dz, u0, u0 + wide / own.long, { foot, scale, light, root: [ x, z ], lean: [ - Math.sin( a ) * tip, Math.cos( a ) * tip ], ...turn && k === 1 ? { tall: side.tall * 0.74 } : {} } );

		}

	}

	return p;

}

// Where on its picture a card so wide is cut from: a plant's middle at its own.
function slot( { long, every }, wide, roll ) {

	const n = Math.round( long / every ), u = ( ( Math.floor( roll() * n ) + 0.5 ) * every - wide / 2 ) / long;
	return Math.max( 0, Math.min( 1 - wide / long, u ) );

}

// A tube up from the ground in the bark's picture.
function trunk( p, from, to, r0, r1, sides = 6, light = 1, name = 'bark' ) {

	const first = p.position.length / 3;
	for ( let k = 0; k <= sides; k ++ ) { const a = k / sides * Math.PI * 2, c = Math.cos( a ), s = Math.sin( a ); for ( const [ at, r, v ] of [ [ from, r0, 0 ], [ to, r1, 1 ] ] ) p.add( at[ 0 ] + c * r, at[ 1 ], at[ 2 ] + s * r, ...uvAt( name, k / sides, v ), grey( light * ( v ? 1 : 0.75 ) ), 0, 0, 0, [ c * 0.8, 0.6, s * 0.8 ] ); }
	for ( let k = 0; k < sides; k ++ ) { const a = first + k * 2; p.quad( a, a + 2, a + 3, a + 1 ); }

}

// Pictures of a whole tree standing across each other, and from above.
function cross( p, cell, turns, lids ) {

	const { long, tall } = CELLS[ cell ], h = long / 2;
	for ( let i = 0; i < turns; i ++ ) { const a = i * Math.PI / turns + 0.3, c = Math.cos( a ) * h, s = Math.sin( a ) * h; card( p, cell, - c, - s, c, s, 0, 1, { foot: 0.8, scale: 1, root: [ 0, 0 ] } ); }
	// (No wider than the crown is that high up, or from the road it's a tray in the tree.)
	for ( const [ y, wide ] of lids ) lid( p, `${ cell }Top`, - h * wide, - h * wide, h * wide, h * wide, y * tall, 0.94 );

}

function treeShape( { id }, level, sparse ) {

	const { cell, mid, up, out } = CROWNS[ id ], p = new Points( [ 0, level === 'near' ? TREES / 255 : 0, 0.45 ] ), roll = random( 31 );
	if ( level !== 'beside' ) { cross( p, cell, level === 'near' ? 3 : 2, level === 'near' ? [ [ 0.5, 0.9 ], [ 0.72, 0.6 ] ] : [ [ 0.6, 0.85 ] ] ); return p; }
	const fork = mid - up * 0.85;
	trunk( p, [ 0, 0, 0 ], [ 0, fork, 0 ], 0.14, 0.1 );
	for ( let i = 0; i < 5; i ++ ) { const a = i * 2.4; trunk( p, [ 0, fork - 0.05, 0 ], [ Math.cos( a ) * out * 0.55, mid + up * 0.2 * ( i % 2 ), Math.sin( a ) * out * 0.55 ], 0.055, 0.018, 3, 0.8 ); }
	// Its boughs: sprays of leaves over the crown, most of them facing out, darker low down and within.
	const n = sparse ? 44 : 84;
	for ( let i = 0; i < n; i ++ ) {

		const inner = i % 5 === 4, f = ( i + 0.5 ) / n, lift = 1 - 1.72 * f, a = i * 2.39996, ring = Math.sqrt( Math.max( 0, 1 - lift * lift ) ), k = inner ? 0.45 : 0.8 + roll() * 0.12;
		const n0 = [ Math.cos( a ) * ring, lift, Math.sin( a ) * ring ], c = [ n0[ 0 ] * out * k, mid + n0[ 1 ] * up * k, n0[ 2 ] * out * k ];
		const f0 = [ n0[ 0 ] + ( roll() - 0.5 ) * 0.9, n0[ 1 ] + 0.15 + ( roll() - 0.5 ) * 0.9, n0[ 2 ] + ( roll() - 0.5 ) * 0.9 ], fl = Math.hypot( ...f0 ) || 1, face = f0.map( x => x / fl );
		// (Two ways across what it faces.)
		const ul = Math.hypot( face[ 2 ], face[ 0 ] ) || 1, u = [ face[ 2 ] / ul, 0, - face[ 0 ] / ul ], v = [ face[ 1 ] * u[ 2 ] - 0, face[ 2 ] * u[ 0 ] - face[ 0 ] * u[ 2 ], - face[ 1 ] * u[ 0 ] ];
		const spin = roll() * Math.PI * 2, cs = Math.cos( spin ), sn = Math.sin( spin ), half = ( sparse ? 0.62 : 0.5 ) * ( 0.85 + roll() * 0.35 ) * out / 1.6;
		const light = ( inner ? 0.5 : 0.62 + 0.42 * ( lift * 0.5 + 0.5 ) ) * ( 0.92 + roll() * 0.16 ), nl = Math.hypot( n0[ 0 ], n0[ 1 ] + 0.7, n0[ 2 ] ), normal = [ n0[ 0 ] / nl, ( n0[ 1 ] + 0.7 ) / nl, n0[ 2 ] / nl ];
		p.quad( ...[ [ - 1, - 1 ], [ 1, - 1 ], [ 1, 1 ], [ - 1, 1 ] ].map( ( [ x, y ] ) => { const s = ( x * cs - y * sn ) * half, t = ( x * sn + y * cs ) * half; return p.add( ...c.map( ( q, j ) => q + u[ j ] * s + v[ j ] * t ), ...uvAt( `${ cell }Bough`, x / 2 + 0.5, y / 2 + 0.5 ), grey( light ), 0, 0, 0, normal ); } ) );

	}

	return p;

}

function palmShape( { id }, level, sparse ) {

	const { cell, fronds, long, wide, at, thick, droop } = CROWNS[ id ], p = new Points( [ 0, level === 'near' ? TREES / 255 : 0, 0.45 ] ), roll = random( 13 );
	if ( level !== 'beside' ) { cross( p, cell, level === 'near' ? 3 : 2, [ [ id === 'palms' ? 0.76 : 0.55, 0.8 ] ] ); return p; }
	trunk( p, [ 0, 0, 0 ], [ 0, at, 0 ], thick, thick * 0.72, 7 );
	const n = sparse ? Math.round( fronds * 0.7 ) : fronds, bits = 5;
	for ( let i = 0; i < n; i ++ ) {

		// (The lowest hang, the newest stand; each a strip bent over, folded a little along its rib.)
		const f = i / ( n - 1 ), a = i * 2.4 + roll() * 0.3, c = Math.cos( a ), s = Math.sin( a ), size = 1 - 0.2 * f + ( roll() - 0.5 ) * 0.1;
		let r = 0.05, y = at + f * 0.2, tilt = - 0.2 + f * 1.45;
		const light = 0.72 + 0.34 * f, rows = [];
		for ( let k = 0; k <= bits; k ++ ) {

			const t = k / bits, nx = - Math.sin( tilt ), ny = Math.cos( tilt ), half = wide / 2 * size, normal = [ c * nx * 0.6, Math.max( 0.35, Math.abs( ny ) ), s * nx * 0.6 ];
			rows.push( [ - 1, 0, 1 ].map( q => p.add( c * r - s * q * half * 0.96, y - Math.abs( q ) * half * 0.28, s * r + c * q * half * 0.96, ...uvAt( `${ cell }Leaf`, 0.02 + t * 0.96, 0.5 + q * 0.5 ), grey( light * ( q ? 0.92 : 1.05 ) ), 0, 0, 0, normal ) ) );
			r += Math.cos( tilt ) * long * size / bits; y += Math.sin( tilt ) * long * size / bits; tilt -= droop / bits * ( 0.5 + 1.1 * t );

		}

		for ( let k = 0; k < bits; k ++ ) for ( let q = 0; q < 2; q ++ ) p.quad( rows[ k ][ q ], rows[ k + 1 ][ q ], rows[ k + 1 ][ q + 1 ], rows[ k ][ q + 1 ] );

	}

	return p;

}

// A flat piece of a building or a bale: its corners round from bottom left, a picture ( or part of it ) on it.
function pane( p, name, corners, normal, light = 1, [ u0, v0, u1, v1 ] = [ 0, 0, 1, 1 ] ) {

	const uv = [ [ u0, v0 ], [ u1, v0 ], [ u1, v1 ], [ u0, v1 ] ];
	p.quad( ...corners.map( ( at, i ) => p.add( ...at, ...uvAt( name, ...uv[ i ] ), grey( light ), ...uvAt( name, 0.5, 0.5 ), 1, normal ) ) );

}

// Round it, sides many: from y0 to y1, r0 to r1; tipped: lying along z.
function drum( p, name, sides, r0, y0, r1, y1, round, rows, { tipped = 0, lean = 0, light = 1 } = {} ) {

	const put = ( a, r, y ) => tipped ? [ Math.cos( a ) * r, tipped + Math.sin( a ) * r, y ] : [ Math.cos( a ) * r, y, Math.sin( a ) * r ];
	for ( let k = 0; k < sides; k ++ ) {

		const a = k / sides * Math.PI * 2, b = ( k + 1 ) / sides * Math.PI * 2, m = ( a + b ) / 2, flat = Math.cos( lean ), n = tipped ? [ Math.cos( m ), Math.sin( m ), 0 ] : [ Math.cos( m ) * flat, Math.sin( lean ), Math.sin( m ) * flat ];
		const u0 = k * round / sides % 1;
		pane( p, name, [ put( a, r0, y0 ), put( b, r0, y0 ), put( b, r1, y1 ), put( a, r1, y1 ) ], n, light, [ u0, 0, u0 + round / sides, rows ] );

	}

}

function thingShape( { kind }, { step }, level ) {

	const p = new Points( [ 0, 0, 1 ] ), fine = level !== 'far';
	if ( kind === 'bale' ) {

		const sides = fine ? 18 : 8, r = 0.76, half = 0.62;
		drum( p, 'baleSide', sides, r, - half, r, half, 2, 1, { tipped: r - 0.03 } );
		for ( const s of [ - 1, 1 ] ) for ( let k = 0; k < sides; k += 2 ) {

			// (Its end, in wedges.)
			const at = a => [ Math.cos( a ), Math.sin( a ) ], corners = [ [ 0, 0 ], at( k / sides * Math.PI * 2 ), at( ( k + 1 ) / sides * Math.PI * 2 ), at( ( k + 2 ) / sides * Math.PI * 2 ) ];
			p.quad( ...corners.map( ( [ x, y ] ) => p.add( x * r, r - 0.03 + y * r, s * half, ...uvAt( 'baleEnd', 0.5 + x * 0.49, 0.5 + y * 0.49 ), grey( 1 ), ...uvAt( 'baleEnd', 0.5, 0.5 ), 1, [ 0, 0.3, s * 0.95 ] ) ) );

		}

	} else if ( kind === 'silo' ) {

		const sides = fine ? 24 : 10;
		drum( p, 'steel', sides, 2.35, 0, 2.35, 6.4, 2, 1 );
		drum( p, 'steel', sides, 2.5, 6.35, 0.35, 7.75, 2, 0.25, { lean: 1.0, light: 1.05 } );
		drum( p, 'steel', 8, 0.35, 7.7, 0.35, 7.95, 1, 0.1 ); drum( p, 'steel', 8, 0.38, 7.95, 0.02, 8.08, 1, 0.1, { lean: 1.2 } );
		if ( fine ) {

			// Its door, and the ladder up it.
			pane( p, 'steel', [ [ - 0.45, 0.1, 2.4 ], [ 0.45, 0.1, 2.4 ], [ 0.45, 1.9, 2.4 ], [ - 0.45, 1.9, 2.4 ] ], [ 0, 0, 1 ], 0.62, [ 0.05, 0.02, 0.2, 0.1 ] );
			for ( const x of [ 0.95, 1.35 ] ) pane( p, 'steel', [ [ x, 0.5, 2.3 ], [ x + 0.05, 0.5, 2.3 ], [ x + 0.05, 6.5, 2.3 ], [ x, 6.5, 2.3 ] ], [ 0, 0, 1 ], 0.5, [ 0.05, 0.02, 0.08, 0.1 ] );
			for ( let y = 0.7; y < 6.4; y += 0.38 ) pane( p, 'steel', [ [ 0.95, y, 2.31 ], [ 1.4, y, 2.31 ], [ 1.4, y + 0.04, 2.31 ], [ 0.95, y + 0.04, 2.31 ] ], [ 0, 0, 1 ], 0.5, [ 0.05, 0.02, 0.08, 0.04 ] );

		}

	} else if ( kind === 'stack' ) {

		// Square bales, stacked: a long one three high, and a lower step at its end.
		for ( const [ x0, x1, y1, z ] of [ [ - 2.2, 1.0, 2.4, 1.2 ], [ 1.0, 2.6, 1.6, 1.15 ] ] ) {

			const v = y1 / 2.4, u = ( x1 - x0 ) / 3.2;
			for ( const s of [ - 1, 1 ] ) {

				pane( p, 'stack', [ [ x0, 0, s * z ], [ x1, 0, s * z ], [ x1, y1, s * z ], [ x0, y1, s * z ] ], [ 0, 0.1, s ], 1, [ 0, 0, u, v ] );
				const x = s < 0 ? x0 : x1; pane( p, 'stack', [ [ x, 0, - z ], [ x, 0, z ], [ x, y1, z ], [ x, y1, - z ] ], [ s, 0.1, 0 ], 0.95, [ 0.1, 0, 0.85, v ] );

			}

			pane( p, 'stack', [ [ x0, y1, - z ], [ x1, y1, - z ], [ x1, y1, z ], [ x0, y1, z ] ], [ 0, 1, 0 ], 1.05, [ 0, 0, u, 0.99 ] );

		}

	} else {

		// A bay of glasshouse: its walls, the two slopes of its roof, and its gable ends ( hidden but at the end of the row ).
		const wide = 3.7, wall = 2.6, ridge = 4.3, x = step / 2, bays = fine ? 2 : 1, slope = Math.hypot( wide, ridge - wall ), n = [ ( ridge - wall ) / slope, wide / slope ];
		for ( let i = 0; i < bays; i ++ ) for ( const s of [ - 1, 1 ] ) {

			const a = - x + i * step / bays, b = a + step / bays;
			pane( p, 'glass', [ [ a, 0, s * wide ], [ b, 0, s * wide ], [ b, wall, s * wide ], [ a, wall, s * wide ] ], [ 0, 0.15, s ], 1 );
			pane( p, 'glassRoof', [ [ a, wall, s * wide ], [ b, wall, s * wide ], [ b, ridge, 0 ], [ a, ridge, 0 ] ], [ 0, n[ 1 ], s * n[ 0 ] ], 1 );

		}

		for ( const s of [ - 1, 1 ] ) {

			for ( const [ a, b ] of [ [ - wide, 0 ], [ 0, wide ] ] ) pane( p, 'glass', [ [ s * x, 0, a ], [ s * x, 0, b ], [ s * x, wall, b ], [ s * x, wall, a ] ], [ s, 0.15, 0 ], 1 );
			pane( p, 'glassRoof', [ [ s * x, wall, - wide ], [ s * x, wall, wide ], [ s * x, ridge, 0 ], [ s * x, ridge, 0 ] ], [ s, 0.15, 0 ], 1 );

		}

	}

	return p;

}

// The shape at a level: 'beside', 'near' or 'far'.
export function farmShape( kind, size, level, sparse = TOUCH ) {

	const make = { row: () => rowShape( kind, size, level, sparse ), tree: () => treeShape( kind, level, sparse ), palm: () => palmShape( kind, level, sparse ) }[ kind.kind ] ?? ( () => thingShape( kind, size, level ) );
	return make().done();

}
