import { frame, readTile } from './town.js';

// The map's reading and drawing, off the page's own thread: { kind: 'start', lat, lon }, then { kind: 'tile', tx, ty }
// for a map tile and { kind: 'cell', tx, ty, i, j } for each cell of it as it's wanted.

let at = null;
const tiles = new Map();

self.onmessage = async ( { data: q } ) => {

	if ( q.kind === 'start' ) { at = frame( q.lat, q.lon ); tiles.clear(); return; }
	const key = `${ q.tx },${ q.ty }`;
	try {

		if ( q.kind === 'drop' ) { tiles.delete( key ); return; }
		if ( q.kind === 'tile' ) {

			const tile = await readTile( at, q.tx, q.ty );
			tiles.set( key, tile );
			const { box, cw, ch, grid, gw, gh, names, net } = tile;
			self.postMessage( { kind: 'tile', run: q.run, tx: q.tx, ty: q.ty, box, cw, ch, grid, gw, gh, names, net } );
			return;

		}

		const cell = tiles.get( key )?.cell( q.i, q.j );
		if ( ! cell ) return;
		const parts = [ cell.edges, cell.trees, cell.props, cell.parked, cell.shade, ...[ cell.ground, cell.walls, cell.open ].flatMap( t => [ t.pos, t.col, t.uv ] ) ];
		self.postMessage( { kind: 'cell', run: q.run, tx: q.tx, ty: q.ty, ...cell }, [ ...new Set( parts.map( a => a.buffer ) ) ] );

	} catch ( err ) { self.postMessage( { kind: 'failed', run: q.run, tx: q.tx, ty: q.ty, why: String( err?.message ?? err ) } ); }

};
