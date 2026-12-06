// The close-up ground's tiles (body.js's grit): four kinds of ground in one seamless RGBA tile, made
// once in the page (docs/world-drive.md, "The Moon", "Ground up close"). groundTile is the Moon's
// (Vesta and Ceres use it too: airless dust like the Moon's); marsTile, below, Mars's. R is the grit every world
// has always had (small stones and their shadows on fine dust); the Moon also has G, B and A, mixed
// in body.js's shader by what the ground is where it's drawn:
// - G, mare: the dark lava plains' fine, even dust, a few tiny pebbles and small soft dimples.
// - B, highland: the bright old ground's coarser, lumpier regolith, strewn with more and bigger stones.
// - A, blocks: broken rock on steep crater walls and slopes, angular blocks lit on top and shadowed
//   below, gravel between.
// Each of G, B and A is evened out to a middle of 0.5 and its own spread (SPREAD), so a mix of them
// never makes the ground lighter or darker on the whole: only rougher or smoother.

export const GROUND_TEXELS = 256;
// How far each kind's texels spread round their middle (their standard deviation, of 0..1).
export const SPREAD = { mare: 0.1, highland: 0.19, blocks: 0.24 };

function randomFrom( start ) {

	let seed = start;
	return () => ( ( seed = Math.imul( seed ^ ( seed >>> 15 ), 0x2c1b3c6d ) + 0x6d2b79f5 | 0 ) >>> 0 ) / 0x100000000;

}

// Seamless value noise, `octaves` of it from `cells` across, each half the last; added into `field`.
function addNoise( field, size, random, { cells = 4, octaves = 4, amount = 0.53 } = {} ) {

	for ( let octave = 0; octave < octaves; octave ++ ) {

		const n = cells << octave;
		const values = Array.from( { length: n * n }, random );
		for ( let y = 0; y < size; y ++ ) {

			const fy = y / size * n;
			const iy = Math.floor( fy );
			const ty = fy - iy;
			const sy = ty * ty * ( 3 - 2 * ty );
			for ( let x = 0; x < size; x ++ ) {

				const fx = x / size * n;
				const ix = Math.floor( fx );
				const tx = fx - ix;
				const sx = tx * tx * ( 3 - 2 * tx );
				const v = ( i, j ) => values[ ( ( iy + j ) % n ) * n + ( ix + i ) % n ];
				const value = ( v( 0, 0 ) * ( 1 - sx ) + v( 1, 0 ) * sx ) * ( 1 - sy ) + ( v( 0, 1 ) * ( 1 - sx ) + v( 1, 1 ) * sx ) * sy;
				field[ y * size + x ] += value / ( 2 ** octave ) * amount;

			}

		}

	}

}

// Each texel within `reach` of ( cx, cy ), wrapped round the tile: ( index, dx, dy ).
function around( size, cx, cy, reach, each ) {

	for ( let y = Math.floor( cy - reach ); y <= cy + reach; y ++ ) {

		for ( let x = Math.floor( cx - reach ); x <= cx + reach; x ++ ) {

			each( ( ( y % size + size ) % size ) * size + ( x % size + size ) % size, x - cx, y - cy );

		}

	}

}

// Stones: `count` of them, `least` to `least + more` texels round (most small), each a bright top and
// a dark shadow below (the light from up the tile), `bright` and `dark` strong.
function addStones( field, size, random, { count, least, more, bright = 0.35, dark = 0.18, clip = false } ) {

	for ( let i = 0; i < count; i ++ ) {

		const cx = random() * size;
		const cy = random() * size;
		const r = least + random() ** 3 * more;
		// (`clip`: only r + 2 texels round, as the grit's always were, so it's the same tile.)
		around( size, cx, cy, clip ? r + 2 : r * 1.6 + 1, ( k, dx, dy ) => {

			const d = Math.hypot( dx, dy ) / r;
			if ( d < 1 ) field[ k ] += bright * ( 1 - d * d ) * ( 1 - 0.6 * dy / r );
			else if ( d < 1.6 && dy > 0 ) field[ k ] -= dark * ( 1.6 - d );

		} );

	}

}

// Small craters: a dark floor shadowed on the lit side, a bright far wall and a faint raised rim.
function addDimples( field, size, random, { count, least, more, depth = 0.16 } ) {

	for ( let i = 0; i < count; i ++ ) {

		const cx = random() * size;
		const cy = random() * size;
		const r = least + random() ** 2 * more;
		around( size, cx, cy, r * 1.4 + 1, ( k, dx, dy ) => {

			const d = Math.hypot( dx, dy ) / r;
			if ( d < 1 ) field[ k ] += depth * ( - 0.6 * ( 1 - d * d ) + 0.9 * ( dy / r ) * d );
			else if ( d < 1.4 ) field[ k ] += depth * 0.35 * ( 1.4 - d ) / 0.4;

		} );

	}

}

// Angular blocks: the tile split into cells round `count` points (wrapped), each cell a slab of its
// own brightness, lit along its edges facing up the tile and shadowed along those facing down, with
// cracks between; `fill` of the cells are blocks, the rest gravelly dust.
function addBlocks( field, size, random, { count, fill = 0.6 } ) {

	const points = Array.from( { length: count }, () => ( { x: random() * size, y: random() * size, shade: random(), block: random() < fill } ) );
	for ( let y = 0; y < size; y ++ ) {

		for ( let x = 0; x < size; x ++ ) {

			let first = Infinity, second = Infinity, nearest = null, toward = 0;
			for ( const p of points ) {

				let dx = x - p.x, dy = y - p.y;
				dx -= size * Math.round( dx / size );
				dy -= size * Math.round( dy / size );
				const d = Math.hypot( dx, dy );
				if ( d < first ) {

					second = first;
					first = d;
					nearest = p;
					toward = dy;

				} else if ( d < second ) second = d;

			}

			const k = y * size + x;
			const edge = second - first;
			if ( ! nearest.block ) {

				field[ k ] -= 0.05;
				continue;

			}

			// The slab, and its rim: bright where its edge faces the light (up the tile, toward the
			// top of the cell), dark where it faces away, a crack right at the edge.
			field[ k ] += ( nearest.shade - 0.5 ) * 0.45;
			if ( edge < 3 ) field[ k ] += ( toward < 0 ? 0.3 : - 0.42 ) * ( 1 - edge / 3 );
			if ( edge < 0.9 ) field[ k ] -= 0.35;

		}

	}

}

// The field evened out to a middle of 0.5 and a spread of `spread`, as bytes.
function toBytes( field, spread, data, channel ) {

	let sum = 0, square = 0;
	for ( const v of field ) {

		sum += v;
		square += v * v;

	}

	const mean = sum / field.length;
	const deviation = Math.sqrt( Math.max( 1e-9, square / field.length - mean * mean ) );
	for ( let i = 0; i < field.length; i ++ ) {

		const v = 0.5 + ( field[ i ] - mean ) / deviation * spread;
		data[ i * 4 + channel ] = Math.max( 0, Math.min( 255, Math.round( v * 255 ) ) );

	}

}

// The tile: `size` × `size` texels of RGBA bytes.
export function groundTile( size = GROUND_TEXELS ) {

	const data = new Uint8Array( size * size * 4 );
	// R: the grit, exactly as it always was (Mars, Vesta and Ceres still have only it).
	{

		const random = randomFrom( 12345 );
		const field = new Float32Array( size * size );
		addNoise( field, size, random );
		addStones( field, size, random, { count: 900, least: 0.8, more: 3.5, clip: true } );
		for ( let i = 0; i < field.length; i ++ ) data[ i * 4 ] = Math.max( 0, Math.min( 255, Math.round( field[ i ] * 170 ) ) );

	}

	// G: mare.
	{

		const random = randomFrom( 777 );
		const field = new Float32Array( size * size );
		addNoise( field, size, random, { cells: 8, octaves: 4, amount: 0.4 } );
		addDimples( field, size, random, { count: 70, least: 2, more: 9, depth: 0.22 } );
		addStones( field, size, random, { count: 260, least: 0.6, more: 1.2, bright: 0.28, dark: 0.14 } );
		toBytes( field, SPREAD.mare, data, 1 );

	}

	// B: highland.
	{

		const random = randomFrom( 4242 );
		const field = new Float32Array( size * size );
		addNoise( field, size, random, { cells: 4, octaves: 5, amount: 0.7 } );
		addDimples( field, size, random, { count: 25, least: 3, more: 12, depth: 0.2 } );
		addStones( field, size, random, { count: 1700, least: 0.8, more: 4.5, bright: 0.42, dark: 0.24 } );
		toBytes( field, SPREAD.highland, data, 2 );

	}

	// A: blocks.
	{

		const random = randomFrom( 9001 );
		const field = new Float32Array( size * size );
		addNoise( field, size, random, { cells: 8, octaves: 3, amount: 0.25 } );
		addBlocks( field, size, random, { count: 46 } );
		addStones( field, size, random, { count: 900, least: 0.6, more: 2.2, bright: 0.3, dark: 0.2 } );
		toBytes( field, SPREAD.blocks, data, 3 );

	}

	return data;

}

// Mars's tile, read the same way (body.js: G where its ground is dark, B where it's bright, A on
// slopes), with the same R:
// - G, dark ground: basalt sand and rock, a rocky plain strewn with stones and a few flat slabs.
// - B, bright ground: the dust, smooth, with wind ripples across it.
// - A, slopes: layered rock, bands of harder and softer beds, stones fallen from them.
export function marsTile( size = GROUND_TEXELS ) {

	const data = groundTile( size );
	// G: rocky plain.
	{

		const random = randomFrom( 31 );
		const field = new Float32Array( size * size );
		addNoise( field, size, random, { cells: 4, octaves: 5, amount: 0.6 } );
		addBlocks( field, size, random, { count: 18, fill: 0.3 } );
		addStones( field, size, random, { count: 1400, least: 0.7, more: 4, bright: 0.38, dark: 0.26 } );
		toBytes( field, SPREAD.highland, data, 1 );

	}

	// B: dust with ripples, crests wavy, 16 to the tile.
	{

		const random = randomFrom( 32 );
		const warp = new Float32Array( size * size );
		addNoise( warp, size, random, { cells: 2, octaves: 4, amount: 1 } );
		const field = new Float32Array( size * size );
		addNoise( field, size, random, { cells: 8, octaves: 3, amount: 0.3 } );
		for ( let y = 0; y < size; y ++ ) {

			for ( let x = 0; x < size; x ++ ) {

				const k = y * size + x;
				const phase = 2 * Math.PI * ( 16 * x / size + 2 * y / size ) + warp[ k ] * 14;
				// Steep on the lee side, gentle on the windward: a sawtooth softened.
				const s = Math.sin( phase );
				field[ k ] += 0.35 * ( s + 0.35 * Math.sin( 2 * phase ) );

			}

		}

		addStones( field, size, random, { count: 120, least: 0.6, more: 1.4, bright: 0.25, dark: 0.15 } );
		toBytes( field, SPREAD.mare, data, 2 );

	}

	// A: layered rock, 12 beds to the tile, gently warped.
	{

		const random = randomFrom( 33 );
		const warp = new Float32Array( size * size );
		addNoise( warp, size, random, { cells: 2, octaves: 2, amount: 1 } );
		const field = new Float32Array( size * size );
		addNoise( field, size, random, { cells: 8, octaves: 4, amount: 0.35 } );
		for ( let y = 0; y < size; y ++ ) {

			for ( let x = 0; x < size; x ++ ) {

				const k = y * size + x;
				const bed = 12 * y / size + warp[ k ] * 3;
				const f = bed - Math.floor( bed );
				// Each bed's hard top lit, its foot in shadow.
				field[ k ] += f < 0.15 ? 0.35 : f > 0.85 ? - 0.4 : ( f - 0.5 ) * - 0.3;

			}

		}

		addStones( field, size, random, { count: 500, least: 0.7, more: 2.5, bright: 0.32, dark: 0.22 } );
		toBytes( field, SPREAD.blocks, data, 3 );

	}

	return data;

}
