import { BufferAttribute, BufferGeometry, Color, Group, Mesh, MeshLambertMaterial } from 'three';

// Stadiums and grandstands (stands-plan.js says where their seats go): stepped rows in blocks with stairs between, a break for the
// way in half way up the deep ones, outside walls with their open landings, a roof held from behind, a scoreboard.

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
const CONCRETE = 0xb9b7b0, PALE = 0xd2d1cb, STEP = 0x9c9b96, SHADE = 0x59626b, GLASS = 0x5f7482, ROOF = 0xc4cace, UNDER = 0xb4babf, STEEL = 0xa9b0b6, BOARD = 0x15191e;
const FAR = 2600;

// One mesh's faces: each flat, its corners given in the map's east, up and north, facing the way hinted.
function faces() {

	const position = [], normal = [], colour = [], tint = new Color(), cache = new Map();
	const paint = hex => { let c = cache.get( hex ); if ( ! c ) { tint.setHex( hex ); cache.set( hex, c = [ Math.round( tint.r * 255 ), Math.round( tint.g * 255 ), Math.round( tint.b * 255 ) ] ); } return c; };
	const tri = ( a, b, c, n, rgb ) => { for ( const p of [ a, b, c ] ) { position.push( - p[ 0 ], p[ 1 ], p[ 2 ] ); normal.push( n[ 0 ], n[ 1 ], n[ 2 ] ); colour.push( ...rgb ); } };
	return {
		quad( a, b, c, d, hex, hx, hy, hz ) {

			// (Across its corners, so one with two corners in one place still has a way it faces.)
			const ux = - c[ 0 ] + a[ 0 ], uy = c[ 1 ] - a[ 1 ], uz = c[ 2 ] - a[ 2 ], vx = - d[ 0 ] + b[ 0 ], vy = d[ 1 ] - b[ 1 ], vz = d[ 2 ] - b[ 2 ];
			let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
			const l = Math.hypot( x, y, z );
			if ( l < 1e-4 ) return;
			const turned = x * - hx + y * hy + z * hz < 0, k = ( turned ? - 127 : 127 ) / l, n = [ Math.round( x * k ), Math.round( y * k ), Math.round( z * k ) ], rgb = paint( hex );
			if ( turned ) { tri( a, c, b, n, rgb ); tri( a, d, c, n, rgb ); } else { tri( a, b, c, n, rgb ); tri( a, c, d, n, rgb ); }

		},
		count: () => position.length / 9,
		build( ox, oy, oz ) {

			const p = new Float32Array( position );
			for ( let i = 0; i < p.length; i += 3 ) { p[ i ] -= ox; p[ i + 1 ] -= oy; p[ i + 2 ] -= oz; }
			const g = new BufferGeometry();
			g.setAttribute( 'position', new BufferAttribute( p, 3 ) );
			g.setAttribute( 'normal', new BufferAttribute( new Int8Array( normal ), 3, true ) );
			g.setAttribute( 'color', new BufferAttribute( new Uint8Array( colour ), 3, true ) );
			g.computeBoundingSphere();
			return g;

		},
	};

}

const mixed = ( hex, to, share ) => new Color( hex ).lerp( new Color( to ), share ).getHex();
const lerp = ( a, b, t ) => a + ( b - a ) * t;

/** One ground's faces, or null. `at( east, north )`: how high the ground is (m). */
export function standFaces( { columns, high, depth, roof, colour, middle, ground, round }, at, { rows: most = 26 } = {} ) {

	const real = columns.filter( Boolean );
	if ( ! real.length ) return null;
	const f = faces(), floor = ground ? at( ...ground ) : real.reduce( ( s, c ) => s + at( c[ 0 ], c[ 1 ] ), 0 ) / real.length;
	const rows = Math.max( 3, Math.min( most, Math.round( depth / ( depth > 20 ? 1.55 : 0.95 ) ) ) ), low = high > 6 ? 1.3 : 0.6, tier = depth > 24 && high > 13 ? Math.round( rows * 0.46 ) : 0, jump = tier ? Math.min( 3, high * 0.14 ) : 0;
	const level = i => { const t = i / ( rows - 1 ); return floor + low + ( high - low - jump ) * ( t * 0.78 + t * t * 0.22 ) + ( tier && i >= tier ? jump : 0 ); };
	const rim = floor + high + 1.1, tall = high > 5.5, canopy = roof ? rim + ( tall ? Math.min( 5, 2.4 + depth * 0.06 ) : 2.2 ) : 0, tip = canopy + depth * roof * 0.055;
	const plain = mixed( colour, 0xffffff, 0.75 ), dark = mixed( colour, 0x000000, 0.12 );
	const ends = ( c, side ) => {

		// The wall where the seats stop: `side` 0 at a block's left, 4 at its right.
		const fx = c[ side ], fy = c[ side + 1 ], bx = c[ side + 2 ], by = c[ side + 3 ], o = side ? 0 : 4, hx = fx + bx - c[ o ] - c[ o + 2 ], hy = fy + by - c[ o + 1 ] - c[ o + 3 ], foot = Math.min( floor, at( fx, fy ), at( bx, by ) ) - 1;
		for ( let i = 0; i < rows; i ++ ) { const p = i / rows, q = ( i + 1 ) / rows, h = level( i ) + 0.9, a = [ lerp( fx, bx, p ), foot, lerp( fy, by, p ) ], b = [ lerp( fx, bx, q ), foot, lerp( fy, by, q ) ]; for ( const s of [ 1, - 1 ] ) f.quad( a, b, [ b[ 0 ], h, b[ 2 ] ], [ a[ 0 ], h, a[ 2 ] ], CONCRETE, hx * s, 0, hy * s ); }

	};

	columns.forEach( ( c, k ) => {

		if ( ! c ) return;
		const [ flx, fly, blx, bly, frx, fry, brx, bry, stairs ] = c, ox = ( blx + brx - flx - frx ), oy = ( bly + bry - fly - fry ), l = Math.hypot( ox, oy ) || 1, out = [ ox / l, oy / l ];
		const L = ( t, h ) => [ lerp( flx, blx, t ), h, lerp( fly, bly, t ) ], R = ( t, h ) => [ lerp( frx, brx, t ), h, lerp( fry, bry, t ) ];
		const across = ( t, h0, h1, hex, s ) => f.quad( L( t, h0 ), R( t, h0 ), R( t, h1 ), L( t, h1 ), hex, out[ 0 ] * s, 0, out[ 1 ] * s );
		// The rows. (A few blocks pale, so it isn't one flat colour.)
		const seat = stairs ? STEP : k % 14 === 5 ? plain : mixed( colour, k % 4 === 1 ? 0xffffff : 0x000000, 0.05 ), back = stairs ? CONCRETE : k % 14 === 5 ? mixed( plain, 0, 0.12 ) : dark, shade = mixed( back, 0, stairs ? 0.1 : 0.3 );
		across( 0, Math.min( floor, at( ( flx + frx ) / 2, ( fly + fry ) / 2 ) ) - 0.8, level( 0 ) + 0.9, PALE, - 1 );
		across( 0.004, level( 0 ), level( 0 ) + 0.9, CONCRETE, 1 );
		for ( let i = 0; i < rows; i ++ ) {

			const h = level( i );
			f.quad( L( i / rows, h ), R( i / rows, h ), R( ( i + 1 ) / rows, h ), L( ( i + 1 ) / rows, h ), seat, 0, 1, 0 );
			if ( ! i ) continue;
			if ( i === tier ) { across( i / rows, level( i - 1 ), h - 1.1, stairs ? CONCRETE : SHADE, - 1 ); across( i / rows, h - 1.1, h + 0.8, PALE, - 1 ); across( i / rows + 0.004, h, h + 0.8, CONCRETE, 1 ); }
			// (Row about, a little darker, so they're told apart from the grass.)
			else across( i / rows, level( i - 1 ), h, i % 2 ? back : shade, - 1 );

		}

		// The outside: open landings one over another between bands of concrete, glass at the street.
		across( 1, level( rows - 1 ), rim, CONCRETE, - 1 );
		const foot = Math.min( floor, at( blx, bly ), at( brx, bry ) ) - 1;
		if ( ! tall ) across( 1, foot, rim, mixed( CONCRETE, colour, 0.18 ), 1 );
		else {

			const floors = Math.max( 1, Math.round( ( high - 1 ) / 4.6 ) ), each = ( rim - floor ) / floors;
			across( 1, foot, floor + 0.5, CONCRETE, 1 );
			for ( let i = 0; i < floors; i ++ ) {

				const y = floor + each * i, top = y + each;
				across( 1, i ? y : y + 0.5, top - 1.9, i ? SHADE : k % 5 === 1 ? mixed( colour, 0, 0.3 ) : GLASS, 1 );
				across( 1, top - 1.9, top, i === floors - 1 ? mixed( PALE, colour, 0.3 ) : PALE, 1 );

			}

			// (A pillar at each stair.)
			if ( stairs ) {

				const w = [ - out[ 1 ] * 0.45, out[ 0 ] * 0.45 ], mx = ( blx + brx ) / 2, my = ( bly + bry ) / 2, up = roof ? canopy : rim, p = ( side, d, h ) => [ mx + w[ 0 ] * side + out[ 0 ] * d, h, my + w[ 1 ] * side + out[ 1 ] * d ];
				f.quad( p( - 1, 0.9, foot ), p( 1, 0.9, foot ), p( 1, 0.6, up ), p( - 1, 0.6, up ), STEEL, out[ 0 ], 0, out[ 1 ] );
				for ( const s of [ - 1, 1 ] ) f.quad( p( s, - 0.2, foot ), p( s, 0.9, foot ), p( s, 0.6, up ), p( s, - 0.2, up ), STEEL, w[ 0 ] * s, 0, w[ 1 ] * s );
				if ( roof ) f.quad( p( - 1, - 0.2, rim ), p( 1, - 0.2, rim ), p( 1, - 0.2, up ), p( - 1, - 0.2, up ), STEEL, - out[ 0 ], 0, - out[ 1 ] );
				// (And the beam it holds the roof up by.)
				if ( roof ) { const n = depth * roof * 0.72; for ( const s of [ - 1, 1 ] ) f.quad( p( s * 0.4, 0, up - 1.5 ), p( s * 0.4, 0, up ), p( s * 0.4, - n, lerp( canopy, tip, 0.72 ) ), p( s * 0.4, - n, lerp( canopy, tip, 0.72 ) - 0.1 ), STEEL, w[ 0 ] * s, 0, w[ 1 ] * s ); }

			}

		}

		if ( roof ) {

			const e = 1 - roof, b = 1 + 1.2 / depth, thick = tall ? 0.55 : 0.25;
			if ( ! tall ) { across( 1, rim, canopy, CONCRETE, - 1 ); across( 1.002, rim, canopy, mixed( CONCRETE, colour, 0.18 ), 1 ); }
			f.quad( L( e, tip + thick ), R( e, tip + thick ), R( b, canopy + thick ), L( b, canopy + thick ), ROOF, 0, 1, 0 );
			f.quad( L( e, tip ), R( e, tip ), R( b, canopy ), L( b, canopy ), UNDER, 0, - 1, 0 );
			across( e, tip - ( tall ? 0.7 : 0.1 ), tip + thick, tall ? colour : ROOF, - 1 );
			if ( tall ) across( e + 0.004, tip - 0.7, tip, UNDER, 1 );
			across( b, canopy - 0.2, canopy + thick, PALE, 1 );
			for ( const [ side, S, other ] of [ [ - 1, L, columns[ k - 1 ] ?? ( round ? 1 : 0 ) ], [ 1, R, columns[ k + 1 ] ?? ( round ? 1 : 0 ) ] ] ) if ( ! other ) f.quad( S( e, tip ), S( b, canopy ), S( b, canopy + thick ), S( e, tip + thick ), PALE, - out[ 1 ] * - side, 0, out[ 0 ] * - side );

		}

		if ( ! ( columns[ k - 1 ] ?? round ) ) ends( c, 0 );
		if ( ! ( columns[ k + 1 ] ?? round ) ) ends( c, 4 );

	} );

	// A scoreboard over the seats furthest off, where there's no roof in its way.
	if ( ground && ! roof && high > 9 ) {

		const c = real.reduce( ( best, q ) => Math.hypot( ( q[ 0 ] + q[ 4 ] ) / 2 - middle[ 0 ], ( q[ 1 ] + q[ 5 ] ) / 2 - middle[ 1 ] ) > Math.hypot( ( best[ 0 ] + best[ 4 ] ) / 2 - middle[ 0 ], ( best[ 1 ] + best[ 5 ] ) / 2 - middle[ 1 ] ) + 0.5 ? q : best );
		const x = ( c[ 2 ] + c[ 6 ] ) / 2, y = ( c[ 3 ] + c[ 7 ] ) / 2, l = Math.hypot( x - middle[ 0 ], y - middle[ 1 ] ) || 1, o = [ ( x - middle[ 0 ] ) / l, ( y - middle[ 1 ] ) / l ], p = ( s, d, h ) => [ x - o[ 1 ] * s + o[ 0 ] * d, h, y + o[ 0 ] * s + o[ 1 ] * d ];
		const box = ( s0, s1, d0, d1, h0, h1, front, rest ) => {

			f.quad( p( s0, d0, h0 ), p( s1, d0, h0 ), p( s1, d0, h1 ), p( s0, d0, h1 ), front, - o[ 0 ], 0, - o[ 1 ] ); f.quad( p( s0, d1, h0 ), p( s1, d1, h0 ), p( s1, d1, h1 ), p( s0, d1, h1 ), rest, ...[ o[ 0 ], 0, o[ 1 ] ] );
			for ( const [ s, k ] of [ [ s0, - 1 ], [ s1, 1 ] ] ) f.quad( p( s, d0, h0 ), p( s, d1, h0 ), p( s, d1, h1 ), p( s, d0, h1 ), rest, - o[ 1 ] * k, 0, o[ 0 ] * k );
			f.quad( p( s0, d0, h1 ), p( s1, d0, h1 ), p( s1, d1, h1 ), p( s0, d1, h1 ), rest, 0, 1, 0 ); f.quad( p( s0, d0, h0 ), p( s1, d0, h0 ), p( s1, d1, h0 ), p( s0, d1, h0 ), rest, 0, - 1, 0 );

		};
		const w = Math.min( 11, 4 + high * 0.28 ), h = w * 0.85, y0 = rim + 2.2;
		box( - w, w, - 1.2, 0.4, y0, y0 + h, BOARD, STEEL );
		box( - w, w, - 1.25, - 1.2, y0 + h, y0 + h + 1.3, colour, STEEL );
		for ( const s of [ - w * 0.7, w * 0.7 ] ) box( s - 0.4, s + 0.4, - 0.8, 0, level( rows - 1 ) - 1, y0, STEEL, STEEL );
		// (Its two scores and its clock, lit.)
		for ( const [ s0, s1, a, b, hex ] of [ [ - 0.86, - 0.36, 0.42, 0.86, 0x2c3a46 ], [ 0.36, 0.86, 0.42, 0.86, 0x2c3a46 ], [ - 0.24, 0.24, 0.5, 0.84, 0xe8a33a ], [ - 0.72, - 0.5, 0.5, 0.78, 0xf2c94c ], [ 0.5, 0.72, 0.5, 0.78, 0xf2c94c ], [ - 0.86, 0.86, 0.12, 0.3, 0x3a4856 ] ] ) f.quad( p( w * s0, - 1.24 - ( hex === 0xf2c94c ? 0.03 : 0 ), y0 + h * a ), p( w * s1, - 1.24 - ( hex === 0xf2c94c ? 0.03 : 0 ), y0 + h * a ), p( w * s1, - 1.24 - ( hex === 0xf2c94c ? 0.03 : 0 ), y0 + h * b ), p( w * s0, - 1.24 - ( hex === 0xf2c94c ? 0.03 : 0 ), y0 + h * b ), hex, - o[ 0 ], 0, - o[ 1 ] );

	}

	return f;

}

let material = null;

/**
 * @param stands the planner's list, as place.js keeps it: [ [ columns, high, depth, roof, colour, middle, ground, round ] ]
 * @param at( east, north ) how high the ground is (m)
 * @return { group, solid (what a car runs into), count, update( camera ) }
 */
export function buildStands( stands, at ) {

	const group = new Group(), solid = new Group(), cells = [];
	group.name = 'stands'; solid.name = 'stands to run into';
	for ( const stand of stands?.list ?? [] ) {

		const d = v => v / 10, one = { ...stand, columns: stand.columns.map( c => c && [ ...c.slice( 0, 8 ).map( d ), c[ 8 ] ] ), middle: stand.middle.map( d ), ground: stand.ground?.map( d ) }, made = standFaces( one, at, { rows: TOUCH ? 15 : 26 } );
		if ( ! made ) continue;
		const x = - one.middle[ 0 ], y = at( ...one.middle ), z = one.middle[ 1 ], geometry = made.build( x, y, z ), mesh = new Mesh( geometry, material ??= new MeshLambertMaterial( { vertexColors: true } ) ), hard = new Mesh( geometry, material );
		mesh.name = 'stand'; mesh.position.set( x, y, z ); mesh.castShadow = mesh.receiveShadow = true;
		hard.name = 'stand'; hard.position.copy( mesh.position ); hard.visible = false;
		group.add( mesh ); solid.add( hard );
		cells.push( { mesh, x, z } );

	}

	return { group, solid: cells.length ? solid : null, count: cells.length, update( camera ) { for ( const cell of cells ) cell.mesh.visible = Math.hypot( cell.x - camera.x, cell.z - camera.z ) < FAR; } };

}
