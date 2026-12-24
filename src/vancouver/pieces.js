// What a tile is drawn as, a piece at a time: its ground near or from further off, a finer picture
// for a square of it, its buildings, its trees, what's in its streets, what's buried, every street's
// class, and the whole country from afar. Run by tile-worker.js.

import { TILE } from './frame.js';
import { groundOf } from './tile-data.js';
import { groundMesh, waterMesh } from './ground.js';
import { paintGround, pointsOf } from './paint.js';
import { buildingsOf } from './buildings.js';
import { treesOf } from './trees.js';
import { decksOf, furnitureOf, wiresOf } from './street.js';
import { classLinesOf, utilitiesOf } from './utility-shapes.js';
import { farOf } from './far-shapes.js';

// The square cells a near tile's ground is drawn in, a side.
export const CELLS = 2;
export const CELL = TILE / CELLS;

export async function makePiece( ask, { read, makeCanvas } ) {

	const { what, base, i, j } = ask;
	const get = ( a, b, end = 'gz' ) => read( `${ base }${ a }_${ b }.${ end }` );
	const picture = canvas => canvas.transferToImageBitmap ? canvas.transferToImageBitmap() : canvas;
	// The tiles whose shadows fall on this one: west, south and south-west of it (paint.js's sun).
	const shaders = () => Promise.all( [ [ - 1, 0 ], [ 0, - 1 ], [ - 1, - 1 ] ].map( ( [ a, b ] ) => get( i + a, j + b ).then( data => ( { data, x: a * TILE, y: b * TILE } ), () => null ) ) ).then( all => all.filter( Boolean ) );
	switch ( what ) {

		case 'ground': {

			const data = await get( i, j );
			const at = groundOf( data );
			return { mesh: groundMesh( data, { x0: 0, y0: 0, span: TILE, step: 10 } ), picture: picture( paintGround( data, { x0: 0, y0: 0, span: TILE, size: ask.size, makeCanvas, neighbours: await shaders() } ) ), water: waterMesh( data ), level: at( TILE / 2, TILE / 2 ) };

		}

		case 'near-ground': {

			const data = await get( i, j );
			const neighbours = await shaders();
			const cells = [];
			for ( let b = 0; b < CELLS; b ++ ) for ( let a = 0; a < CELLS; a ++ ) cells.push( {
				a, b,
				mesh: groundMesh( data, { x0: a * CELL, y0: b * CELL, span: CELL, step: 2 } ),
				picture: picture( paintGround( data, { x0: a * CELL, y0: b * CELL, span: CELL, size: ask.size, makeCanvas, neighbours } ) ),
			} );
			return { cells, water: waterMesh( data ) };

		}

		// A square of ground painted again, finer or coarser.
		case 'paint': {

			const data = await get( i, j );
			return { picture: picture( paintGround( data, { x0: ask.x0, y0: ask.y0, span: ask.span, size: ask.size, makeCanvas, neighbours: await shaders() } ) ) };

		}

		case 'buildings': {

			const data = await get( i, j );
			return { meshes: buildingsOf( data ), decks: decksOf( data ) };

		}

		case 'trees': return { meshes: treesOf( await get( i, j ), false ) };
		case 'near-trees': return { meshes: treesOf( await get( i, j ), true ) };
		case 'street': {

			const data = await get( i, j );
			return { mesh: furnitureOf( data ), wires: wiresOf( data ) };

		}

		case 'utilities': {

			const [ data, buried ] = await Promise.all( [ get( i, j ), get( i, j, 'u.gz' ) ] );
			return utilitiesOf( data, buried );

		}

		// Every street and its class (road-index.js); a tile's painted by class; and where its asphalt is.
		case 'roads': return await read( `${ base }roads.gz` );
		case 'classes': return { mesh: classLinesOf( await get( i, j ), ask.lines ) };
		case 'paved': {

			const { roads } = await get( i, j );
			// Not gravel, paving stones and the like (a street's last item says when it's one).
			const asphalt = roads.filter( ( [ , , , , , , , surface ] ) => ! surface || surface === 'asphalt' );
			return { streets: asphalt.map( ( [ , flat, width ] ) => {

				const line = pointsOf( flat );
				const xs = line.filter( ( v, k ) => k % 2 === 0 ), ys = line.filter( ( v, k ) => k % 2 );
				return { width, line, box: [ Math.min( ...xs ) - width / 2, Math.min( ...ys ) - width / 2, Math.max( ...xs ) + width / 2, Math.max( ...ys ) + width / 2 ] };

			} ) };

		}

		// A tile's ground as it's kept (buried.js).
		case 'heights': {

			const data = await get( i, j );
			groundOf( data );
			return { heights: data.heights.slice() };

		}

		case 'level': return { level: groundOf( await get( i, j ) )( ask.x, ask.y ) };
		case 'far': return farOf( await read( `${ base }far.gz` ) );
		default: throw new Error( `No piece called ${ what }` );

	}

}
