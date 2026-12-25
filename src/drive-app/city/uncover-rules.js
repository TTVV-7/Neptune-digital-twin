// Uncover the Earth: every street you drive, jump or fly over stays lit for good. These are its rules, with no picture
// and no page in them (uncover.js draws it; npm run test:city-uncover checks it in node).
//
// A square's streets are cut into short pieces. What's remembered isn't the pieces but where on
// Earth they lie: the cell (about 11 m) a piece's middle is in, and which way it runs. So a street lit
// in one built square is lit in every other that has it, however the map was cut up.

const PIECE = 16; // m, the longest a piece gets
const NEAR = 16; // m, the grid the pieces are looked for in
const RAD = Math.PI / 180;
// Narrower than this (m) it's a back lane: lit like the rest, but it's no part of a percent.
export const STREET = 6;
// Lit this much of a neighbourhood and it's called done: the last bits are ends nobody can turn in.
export const DONE = 0.97;
// The shares worth a word, and what each pays.
export const MILESTONES = [ [ 0.25, 500 ], [ 0.5, 1000 ], [ 0.75, 1500 ], [ 1, 5000 ] ];

// --- where on Earth ------------------------------------------------------------------------------

const BLOCK = 256; // cells along a block's side

// The cell a spot's in by its row and column on Earth, and which way (0 to 3) it runs.
export function gridAt( lat, lon, heading ) {

	return {
		y: Math.floor( ( lat + 90 ) * 1e4 ),
		// (A cell as wide as it's tall: degrees of longitude shrink toward the poles, a degree's band at a time.)
		x: Math.floor( ( lon + 180 ) * 1e4 * Math.cos( ( Math.floor( lat ) + 0.5 ) * RAD ) ),
		way: Math.round( ( ( heading % 180 ) + 180 ) % 180 / 45 ) % 4,
	};

}

// The same as { block: its block's name, cell: its number in it }; and back.
const inBlock = ( { y, x, way } ) => ( { block: `${ Math.floor( y / BLOCK ) }.${ Math.floor( x / BLOCK ) }`, cell: ( ( y % BLOCK ) * BLOCK + x % BLOCK ) * 4 + way } );
export const cellAt = ( lat, lon, heading ) => inBlock( gridAt( lat, lon, heading ) );
export function gridOf( { block, cell } ) {

	const [ row, column ] = block.split( '.' ).map( Number ), at = Math.floor( cell / 4 );
	return { y: row * BLOCK + Math.floor( at / BLOCK ), x: column * BLOCK + at % BLOCK, way: cell % 4 };

}

// A block's cells as a short text: how far each is from the one before, in 36s; and back.
export const pack = cells => {

	let last = 0;
	return [ ...cells ].sort( ( a, b ) => a - b ).map( cell => { const step = cell - last; last = cell; return step.toString( 36 ); } ).join( ' ' );

};
export const unpack = text => {

	const cells = new Set();
	let at = 0;
	for ( const step of String( text ?? '' ).split( ' ' ) ) {

		const n = parseInt( step, 36 );
		if ( ! Number.isFinite( n ) || n < 0 ) continue;
		at += n;
		if ( at < BLOCK * BLOCK * 4 ) cells.add( at );

	}

	return cells;

};

// What's been lit, kept in `store` ({ get( key ), set( key, text ) }) a block at a time.
export function createLit( store ) {

	const blocks = new Map(), changed = new Set();
	let recent = {};
	let metres = Number( store.get( 'm' ) ) || 0, counted = 0;
	const block = name => {

		let cells = blocks.get( name );
		if ( ! cells ) blocks.set( name, cells = unpack( store.get( name ) ) );
		return cells;

	};
	return {
		has: ( { block: name, cell } ) => block( name ).has( cell ),
		hasAt: ( y, x, way ) => {

			const row = Math.floor( y / BLOCK ), column = Math.floor( x / BLOCK );
			// (Asked thousands of times running for one block: its name's made once.)
			if ( row !== recent.row || column !== recent.column ) recent = { row, column, cells: block( `${ row }.${ column }` ) };
			return recent.cells.has( ( ( y % BLOCK ) * BLOCK + x % BLOCK ) * 4 + way );

		},
		add( { block: name, cell } ) {

			const cells = block( name );
			if ( cells.has( cell ) ) return false;
			cells.add( cell );
			changed.add( name );
			return true;

		},
		// Everything, forgotten, here and in the store.
		clear() {

			blocks.clear();
			changed.clear();
			recent = {};
			metres = counted = 0;
			store.clear?.();

		},
		count( length ) { metres += length; counted += length; },
		get metres() { return metres; },
		// (Another tab may have been driving too: what it kept is kept.)
		save() {

			if ( ! changed.size && ! counted ) return;
			for ( const name of changed ) {

				const cells = block( name );
				for ( const cell of unpack( store.get( name ) ) ) cells.add( cell );
				store.set( name, pack( cells ) );

			}

			metres = ( Number( store.get( 'm' ) ) || 0 ) + counted;
			if ( ! store.set( 'm', String( Math.round( metres ) ) ) ) return;
			counted = 0;
			changed.clear();

		},
	};

}

// --- the streets ---------------------------------------------------------------------------------

// roads: a square's ([ flat points in 0.1 m, width, kind, heights? ]); whereIs( east, north ): { lat,
// lon }; lit: createLit's; areaOf( lat, lon ): the neighbourhood's name. driven: another of createLit's,
// for the ones driven, not only flown over; onDriven( pieces ): some are, for the first time (back lanes left out,
// as they are of a percent).
export function createStreets( { roads, whereIs, lit, areaOf, driven = null, onDriven = () => {} } ) {

	const pieces = [], grid = new Map(), areas = new Map(), byCell = new Map(), blocks = new Map();
	const key = ( i, j ) => ( i + 32768 ) * 65536 + j + 32768;
	// (A block's name said once however many pieces are in it: a phone's memory is short.)
	const cellKey = ( { block, cell } ) => blocks.get( block ).n * BLOCK * BLOCK * 4 + cell;
	for ( const [ flat, width, kind, heights ] of roads ) {

		if ( kind === 'path' || width < 3 ) continue;
		for ( let i = 0; i + 3 < flat.length; i += 2 ) {

			const ax = flat[ i ] / 10, ay = flat[ i + 1 ] / 10, dx = flat[ i + 2 ] / 10 - ax, dy = flat[ i + 3 ] / 10 - ay;
			const whole = Math.hypot( dx, dy );
			if ( whole < 0.05 ) continue;
			const n = Math.ceil( whole / PIECE ), heading = Math.atan2( dx, dy ) / RAD;
			const deck = heights ? [ heights[ i / 2 ] / 10, heights[ i / 2 + 1 ] / 10 ] : null;
			for ( let k = 0; k < n; k ++ ) {

				const piece = { ax: ax + dx * k / n, ay: ay + dy * k / n, bx: ax + dx * ( k + 1 ) / n, by: ay + dy * ( k + 1 ) / n, length: whole / n, width, heading, area: null, block: null, cell: 0, on: false, y: null };
				const x = ( piece.ax + piece.bx ) / 2, y = ( piece.ay + piece.by ) / 2, { lat, lon } = whereIs( x, y );
				if ( deck && Number.isFinite( deck[ 0 ] + deck[ 1 ] ) ) piece.y = deck[ 0 ] + ( deck[ 1 ] - deck[ 0 ] ) * ( k + 0.5 ) / n;
				const { block, cell } = cellAt( lat, lon, heading );
				if ( ! blocks.has( block ) ) blocks.set( block, { block, n: blocks.size } );
				piece.block = blocks.get( block ).block;
				piece.cell = cell;
				piece.on = lit.has( piece );
				piece.area = areaOf( lat, lon );
				pieces.push( piece );
				const c = cellKey( piece ), same = byCell.get( c );
				if ( same ) same.push( piece );
				else byCell.set( c, [ piece ] );
				const g = key( Math.floor( x / NEAR ), Math.floor( y / NEAR ) ), list = grid.get( g );
				if ( list ) list.push( piece );
				else grid.set( g, [ piece ] );

			}

		}

	}

	const counts = pieces.some( piece => piece.width >= STREET ) ? piece => piece.width >= STREET : () => true;
	const all = { name: '', lit: 0, total: 0 };
	function tally() {

		areas.clear();
		all.lit = all.total = 0;
		for ( const piece of pieces ) if ( counts( piece ) ) {

			let area = areas.get( piece.area );
			if ( ! area ) areas.set( piece.area, area = { name: piece.area, lit: 0, total: 0 } );
			area.total += piece.length;
			all.total += piece.length;
			if ( piece.on ) { area.lit += piece.length; all.lit += piece.length; }

		}

	}

	tally();

	// The pieces in the grid's squares round a spot, `r` of them each way.
	function round( east, north, r ) {

		const found = [], i0 = Math.floor( east / NEAR ), j0 = Math.floor( north / NEAR );
		for ( let i = i0 - r; i <= i0 + r; i ++ ) for ( let j = j0 - r; j <= j0 + r; j ++ ) for ( const piece of grid.get( key( i, j ) ) ?? [] ) found.push( piece );
		return found;

	}

	// How far (m) a spot is from a piece's middle line.
	function awayFrom( piece, east, north ) {

		const dx = piece.bx - piece.ax, dy = piece.by - piece.ay;
		const s = Math.min( 1, Math.max( 0, ( ( east - piece.ax ) * dx + ( north - piece.ay ) * dy ) / ( piece.length * piece.length ) ) );
		return Math.hypot( piece.ax + dx * s - east, piece.ay + dy * s - north );

	}

	function light( under ) {

		const lighted = [];
		for ( const piece of under ) {

			if ( piece.on || ! lit.add( piece ) ) continue;
			for ( const same of byCell.get( cellKey( piece ) ) ) {

				same.on = true;
				lighted.push( same );
				if ( ! counts( same ) ) continue;
				areas.get( same.area ).lit += same.length;
				all.lit += same.length;

			}

		}

		return lighted;

	}

	return {
		pieces, areas, all,
		// The areas' names are known now (names: each piece's, in their order), or more is lit (on another
		// device, and read just now): the newly lit pieces.
		again( names = null ) {

			const lighted = [];
			for ( const [ i, piece ] of pieces.entries() ) {

				if ( names ) piece.area = names[ i ];
				if ( ! piece.on && lit.has( piece ) ) { piece.on = true; lighted.push( piece ); }

			}

			tally();
			return lighted;

		},
		get blocks() { return [ ...blocks.keys() ]; },
		// Driven over ( east, north ) facing `heading` (°) at height y (m, or null), or jumped over with
		// the ground at `floor`: the pieces that lights, new ones only.
		drive( east, north, heading, y = null, floor = null ) {

			const under = [];
			for ( const piece of round( east, north, 2 ) ) {

				// (A street over or under the one you're on isn't driven. In the air there's no such one:
				// every street from you down to the ground is, but no tunnel under that.)
				if ( piece.y !== null && ( y !== null && piece.y > y + 6 || ( floor !== null ? piece.y < floor - 4 : y !== null && piece.y < y - 6 ) ) ) continue;
				const off = Math.abs( ( ( heading - piece.heading ) % 180 + 270 ) % 180 - 90 );
				if ( off > 50 ) continue;
				if ( awayFrom( piece, east, north ) <= piece.width / 2 + 2 ) under.push( piece );

			}

			if ( driven ) {

				const first = under.filter( piece => driven.add( piece ) ).flatMap( piece => byCell.get( cellKey( piece ) ) ).filter( counts );
				if ( first.length ) onDriven( first );

			}

			return light( under );

		},
		// Flown over ( east, north ), at height y with the ground at `floor` (m): the pieces within `reach`
		// m that lights, whichever way they run, new ones only.
		fly( east, north, reach, y, floor ) {

			return light( round( east, north, Math.ceil( ( reach + PIECE / 2 ) / NEAR ) ).filter( piece => ! ( piece.y !== null && ( piece.y > y + 6 || piece.y < floor - 4 ) ) && awayFrom( piece, east, north ) <= reach ) );

		},
		// The pieces by the spot's grid within `reach` m.
		near( east, north, reach ) {

			const r = Math.ceil( reach / NEAR );
			if ( r * r * 4 > grid.size ) return pieces.filter( p => Math.abs( p.ax - east ) < reach && Math.abs( p.ay - north ) < reach );
			return round( east, north, r );

		},
	};

}

// How much of an area's lit, 0 to 1: 1 once it's as good as done.
export const shareOf = area => area.total ? ( area.lit / area.total >= DONE ? 1 : area.lit / area.total ) : 0;

// "12%", "0.4%" (a first street isn't nothing).
export function percent( share ) {

	const p = share * 100;
	return p >= 100 ? '100%' : p >= 10 ? `${ Math.floor( p ) }%` : p > 0 ? `${ Math.max( 0.1, Math.floor( p * 10 ) / 10 ).toFixed( 1 ) }%` : '0%';

}

// The highest milestone passed going from one share to another, or null.
export const passed = ( from, to ) => MILESTONES.findLast( ( [ at ] ) => from < at && to >= at ) ?? null;

export const kmText = metres => metres < 10000 ? `${ ( metres / 1000 ).toFixed( 1 ) } km` : `${ Math.round( metres / 1000 ).toLocaleString( 'en-CA' ) } km`;

// --- neighbourhoods ------------------------------------------------------------------------------

// Vancouver's middle and the North Shore's, by the middle of each: a street's in the one it's nearest to.
const VANCOUVER = [
	[ 'Gastown', 49.2835, - 123.1065 ], [ 'Coal Harbour', 49.2885, - 123.1235 ], [ 'West End', 49.2850, - 123.1350 ], [ 'Yaletown', 49.2745, - 123.1205 ],
	[ 'Chinatown', 49.2797, - 123.0990 ], [ 'Downtown', 49.2825, - 123.1180 ], [ 'Stanley Park', 49.3020, - 123.1420 ], [ 'Olympic Village', 49.2715, - 123.1060 ],
	[ 'Strathcona', 49.2785, - 123.0880 ], [ 'Lower Lonsdale', 49.3130, - 123.0790 ], [ 'Central Lonsdale', 49.3220, - 123.0720 ], [ 'Norgate', 49.3190, - 123.1080 ],
	[ 'Park Royal', 49.3265, - 123.1400 ], [ 'Lynnmour', 49.3120, - 123.0350 ], [ 'Moodyville', 49.3060, - 123.0500 ], [ 'Grandview', 49.2750, - 123.0670 ],
	[ 'Hastings-Sunrise', 49.2810, - 123.0400 ],
];

// Which area a spot's in while the map's own names aren't read: Vancouver's neighbourhoods, and any other
// place all of itself.
export function areasOf( id, name ) {

	if ( id !== 'vancouver' ) return () => name;
	const cos = Math.cos( 49.3 * RAD );
	return ( lat, lon ) => {

		let best = '', least = Infinity;
		for ( const [ area, a, b ] of VANCOUVER ) {

			const d = ( lat - a ) ** 2 + ( ( lon - b ) * cos ) ** 2;
			if ( d < least ) { least = d; best = area; }

		}

		return best;

	};

}
