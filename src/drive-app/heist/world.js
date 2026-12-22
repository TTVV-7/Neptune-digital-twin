import { CELLS, frame, GRID } from './town.js';
import { BIT } from './look.js';

// The town round the car, brought in as it's reached: map tiles read in the Worker (town-worker.js),
// their cells drawn when near and let go when far. And what's asked of it: what's at a spot, the
// walls near one, the streets as a net.

const NEAR = 230, FAR = 420, H = 12;

export function createWorld( { view, onCell = () => {}, onDrop = () => {}, onFail = () => {} } ) {

	const worker = new Worker( new URL( './town-worker.js', import.meta.url ), { type: 'module' } );
	let at = null, run = 0, tiles = new Map(), cells = new Map(), walls = new Map(), nodes = new Map(), busy = 0;

	worker.onmessage = ( { data: d } ) => {

		if ( d.run !== run ) return;
		const key = `${ d.tx },${ d.ty }`;
		if ( d.kind === 'failed' ) { if ( tiles.get( key )?.box ) { busy --; return; } tiles.set( key, { failed: performance.now() } ); onFail( d.why ); return; }
		if ( d.kind === 'tile' ) { tiles.set( key, d ); knit( d ); return; }
		busy --;
		const id = `${ key },${ d.i },${ d.j }`;
		if ( ! cells.has( id ) ) return;
		const cell = { ...d, id, drawn: view.add( d ), gone: new Set() };
		cells.set( id, cell );
		for ( let i = 0; i < d.edges.length; i += 4 ) {

			const [ ax, ay, bx, by ] = d.edges.subarray( i, i + 4 );
			for ( let p = Math.floor( Math.min( ax, bx ) / H ); p <= Math.floor( Math.max( ax, bx ) / H ); p ++ ) for ( let q = Math.floor( Math.min( ay, by ) / H ); q <= Math.floor( Math.max( ay, by ) / H ); q ++ ) {

				const k = p * 100003 + q;
				let list = walls.get( k );
				if ( ! list ) walls.set( k, list = [] );
				list.push( { ax, ay, bx, by, id } );

			}

		}

		onCell( cell );

	};

	// The streets' pieces joined where they meet, both ways along each (one way on a one-way street).
	function knit( tile ) {

		const node = ( x, y ) => { const k = `${ Math.round( x ) },${ Math.round( y ) }`; let n = nodes.get( k ); if ( ! n ) nodes.set( k, n = { x, y, to: [], tile } ); return n; };
		tile.nodes = [];
		for ( let i = 0; i < tile.net.length; i += 7 ) {

			const [ ax, ay, bx, by, half, name, flags ] = tile.net.subarray( i, i + 7 ), a = node( ax, ay ), b = node( bx, by );
			if ( a === b ) continue;
			const street = { half, name: name < 0 ? '' : tile.names[ name ], service: !! ( flags & 2 ) };
			a.to.push( { n: b, street } );
			if ( ! ( flags & 1 ) ) b.to.push( { n: a, street } );
			tile.nodes.push( { a, b, street } );

		}

	}

	const tileAt = ( x, y ) => { const [ tx, ty ] = at.toMap( x, y ); return tiles.get( `${ Math.floor( tx ) },${ Math.floor( ty ) }` ); };

	return {
		get at() { return at; },
		start( lat, lon ) {

			run ++; busy = 0;
			for ( const c of cells.values() ) { c.drawn?.dispose(); if ( c.drawn ) onDrop( c ); }
			at = frame( lat, lon ); tiles = new Map(); cells = new Map(); walls = new Map(); nodes = new Map();
			worker.postMessage( { kind: 'start', lat, lon } );

		},
		// What's wanted round x, y: true once everything near is drawn.
		reach( x, y ) {

			const [ mx, my ] = at.toMap( x, y ), [ ex ] = at.toMap( x + NEAR, y ), [ , ny ] = at.toMap( x, y + NEAR );
			const rx = ex - mx, ry = my - ny;
			let whole = true;
			for ( let tx = Math.floor( mx - rx ); tx <= Math.floor( mx + rx ); tx ++ ) for ( let ty = Math.floor( my - ry ); ty <= Math.floor( my + ry ); ty ++ ) {

				const key = `${ tx },${ ty }`, tile = tiles.get( key );
				if ( ! tile || tile.failed && performance.now() - tile.failed > 4000 ) { tiles.set( key, { waiting: true } ); worker.postMessage( { kind: 'tile', run, tx, ty } ); }
				if ( ! tile?.box ) { whole = false; continue; }
				const want = [];
				for ( let i = 0; i < CELLS; i ++ ) for ( let j = 0; j < CELLS; j ++ ) {

					const cx = tile.box[ 0 ] + ( i + 0.5 ) * tile.cw, cy = tile.box[ 1 ] + ( j + 0.5 ) * tile.ch, d = Math.hypot( Math.max( 0, Math.abs( cx - x ) - tile.cw / 2 ), Math.max( 0, Math.abs( cy - y ) - tile.ch / 2 ) ), id = `${ key },${ i },${ j }`;
					if ( d > NEAR ) continue;
					const have = cells.get( id );
					if ( ! have ) want.push( { d, id, i, j } );
					if ( ! have?.drawn && d < 130 ) whole = false;

				}

				want.sort( ( a, b ) => a.d - b.d );
				for ( const w of want ) { if ( busy >= 4 ) break; busy ++; cells.set( w.id, {} ); worker.postMessage( { kind: 'cell', run, tx, ty, i: w.i, j: w.j } ); }

			}

			for ( const [ id, c ] of cells ) {

				if ( ! c.drawn ) continue;
				const d = Math.hypot( Math.max( 0, c.box[ 0 ] - x, x - c.box[ 2 ] ), Math.max( 0, c.box[ 1 ] - y, y - c.box[ 3 ] ) );
				if ( d < FAR ) continue;
				c.drawn.dispose(); cells.delete( id ); onDrop( c );
				for ( const [ k, list ] of walls ) { const left = list.filter( w => w.id !== id ); if ( left.length !== list.length ) { if ( left.length ) walls.set( k, left ); else walls.delete( k ); } }

			}

			return whole;

		},
		bits( x, y ) { const t = tileAt( x, y ); if ( ! t?.box ) return 0; const i = Math.floor( ( x - t.box[ 0 ] ) / GRID ), j = Math.floor( ( y - t.box[ 1 ] ) / GRID ); return t.grid[ Math.min( t.gh - 1, Math.max( 0, j ) ) * t.gw + Math.min( t.gw - 1, Math.max( 0, i ) ) ]; },
		open( x, y ) { const b = this.bits( x, y ); return ! ( b & BIT.building ) && ( ! ( b & BIT.water ) || !! ( b & BIT.road ) ); },
		// Each wall within reach of a circle, once.
		wallsNear( x, y, r, each ) { for ( let p = Math.floor( ( x - r ) / H ); p <= Math.floor( ( x + r ) / H ); p ++ ) for ( let q = Math.floor( ( y - r ) / H ); q <= Math.floor( ( y + r ) / H ); q ++ ) for ( const w of walls.get( p * 100003 + q ) ?? [] ) each( w ); },
		// A piece of street between `near` and `far` metres off, by chance: { x, y, a, b, street }.
		someStreet( x, y, near, far, { service = false, tries = 60 } = {} ) {

			const all = [ ...tiles.values() ].filter( t => t.nodes?.length );
			for ( let n = 0; n < tries && all.length; n ++ ) {

				const t = all[ Math.floor( Math.random() * all.length ) ], e = t.nodes[ Math.floor( Math.random() * t.nodes.length ) ], k = Math.random(), px = e.a.x + ( e.b.x - e.a.x ) * k, py = e.a.y + ( e.b.y - e.a.y ) * k, d = Math.hypot( px - x, py - y );
				if ( d < near || d > far || e.street.service && ! service || ! this.open( px, py ) ) continue;
				return { x: px, y: py, a: e.a, b: e.b, street: e.street };

			}

			return null;

		},
		// The street nearest a spot.
		streetAt( x, y, most = 60 ) {

			let best = null, d = most;
			for ( const t of tiles.values() ) for ( const e of t.nodes ?? [] ) {

				const { a, b } = e, dx = b.x - a.x, dy = b.y - a.y, k = Math.max( 0, Math.min( 1, ( ( x - a.x ) * dx + ( y - a.y ) * dy ) / ( dx * dx + dy * dy || 1 ) ) ), l = Math.hypot( a.x + dx * k - x, a.y + dy * k - y ) + ( e.street.service ? 12 : 0 );
				if ( l < d ) { d = l; best = { x: a.x + dx * k, y: a.y + dy * k, a, b, street: e.street, d: l }; }

			}

			return best;

		},
		stats: () => ( { tiles: tiles.size, cells: [ ...cells.values() ].filter( c => c.drawn ).length, busy } ),
	};

}
