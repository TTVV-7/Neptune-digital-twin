// The pavement in the sides of anything dug through a street of our own Vancouver: its asphalt, base
// and subbase, as thick as the street's city asks for (road-specs.js), laid on the dug face from the
// ground down. Cut out of the earthworks' own triangles by how deep each is, so it sits on a sloped,
// stepped, shored or hand dug face alike. And how much of each has come out.

import { BufferAttribute, BufferGeometry, Mesh, MeshLambertMaterial } from 'three';
import { TILE, tileOf } from './frame.js';
import { specOf, thickness } from './road-specs.js';

const COLOURS = { asphalt: [ [ 0.022, 0.023, 0.026 ], [ 0.05, 0.051, 0.055 ] ], base: [ [ 0.42, 0.42, 0.40 ] ], subbase: [ [ 0.17, 0.155, 0.135 ] ] };
const WAIT = 0.25; // s after the last change
const TOP = 0.002; // m: shallower is the street itself

// Part of a triangle between two depths. corners: [ x, y, z, depth ]; and none of it outside the cut's edge (corners' fifth, where they have one).
export function slice( corners, from, to ) {

	const cut = ( shape, d, keep, by = 3 ) => shape.flatMap( ( p, k ) => {

		const q = shape[ ( k + 1 ) % shape.length ];
		const a = ( p[ by ] - d ) * keep, b = ( q[ by ] - d ) * keep;
		const out = a >= 0 ? [ p ] : [];
		if ( a >= 0 !== b >= 0 ) out.push( p.map( ( v, n ) => v + ( q[ n ] - v ) * a / ( a - b ) ) );
		return out;

	} );
	const kept = corners[ 0 ].length > 4 ? cut( corners, 0, 1, 4 ) : corners;
	return cut( cut( kept, from, 1 ), to, - 1 );

}

// How much is dug out down to a depth, by kind, of these layers: { asphalt, base, subbase } in m.
export function dugOf( layers, depth ) {

	const out = { asphalt: 0, base: 0, subbase: 0 };
	let from = 0;
	for ( const [ kind, mm ] of layers ) {

		out[ kind ] += Math.min( mm / 1000, Math.max( 0, depth - from ) );
		from += mm / 1000;

	}

	return out;

}

export function setUpPavement( { tiles, scene, terrain, getRoads, onUpdate } ) {

	if ( ! terrain ) return null;
	const material = new MeshLambertMaterial( { vertexColors: true, name: 'pavement layers', polygonOffset: true, polygonOffsetFactor: - 2, polygonOffsetUnits: - 6 } );
	const mesh = new Mesh( new BufferGeometry(), material );
	mesh.name = 'pavement layers';
	mesh.raycast = () => {};
	mesh.frustumCulled = false;
	mesh.visible = false;
	scene.add( mesh );
	const paved = new Map(); // tile -> its painted streets [ { width, line } ], or null while they're fetched
	let wait = 0;
	let totals = new Map(); // road id -> { road, area, asphalt, base, subbase }
	terrain.addEventListener( 'change', () => wait = WAIT );

	// Whether a place in the map's frame is on a street's asphalt; null while that isn't known.
	function onAsphalt( x, y ) {

		const [ i, j ] = tileOf( x, y );
		const key = `${ i }_${ j }`;
		if ( ! paved.has( key ) ) {

			paved.set( key, null );
			if ( ! tiles.known?.has( key ) ) paved.set( key, [] );
			else tiles.ask( { what: 'paved', i, j }, 50 ).then( ( { streets } ) => {

				paved.set( key, streets );
				wait = WAIT;

			}, () => setTimeout( () => {

				paved.delete( key );
				wait = WAIT;

			}, 5000 ) );

		}

		const streets = paved.get( key );
		if ( ! streets ) return null;
		const px = x - i * TILE, py = y - j * TILE;
		return streets.some( ( { width, box, line } ) => {

			if ( px < box[ 0 ] || py < box[ 1 ] || px > box[ 2 ] || py > box[ 3 ] ) return false;
			for ( let k = 0; k + 3 < line.length; k += 2 ) {

				const ax = line[ k ], ay = line[ k + 1 ], dx = line[ k + 2 ] - ax, dy = line[ k + 3 ] - ay;
				const s = Math.min( 1, Math.max( 0, ( ( px - ax ) * dx + ( py - ay ) * dy ) / ( dx * dx + dy * dy || 1 ) ) );
				if ( Math.hypot( ax + dx * s - px, ay + dy * s - py ) <= width / 2 ) return true;

			}

			return false;

		} );

	}

	function build( roads ) {

		const position = [], normal = [], colour = [];
		totals = new Map();
		for ( const chunk of terrain.chunks.values() ) {

			if ( ! chunk.ready ) continue;
			// From the ground as it was: a flatten area's floor may be under the street already. (Clipped
			// to the cut's edge only where it's cut clean along it.)
			const { h0: base, surface, drawn, flip } = chunk;
			const cells = Math.sqrt( flip.length ), nodes = cells + 1;
			const corner = k => [ chunk.x( k ), drawn?.[ k ] ?? surface[ k ], chunk.z( k ), Math.max( 0, base[ k ] - surface[ k ] ), terrain.isClean( chunk, k ) ? terrain.insideNode( chunk, k ) : 5 ];
			for ( let lj = 0; lj < cells; lj ++ ) for ( let li = 0; li < cells; li ++ ) {

				const k = lj * nodes + li;
				if ( Math.max( base[ k ] - surface[ k ], base[ k + 1 ] - surface[ k + 1 ], base[ k + nodes ] - surface[ k + nodes ], base[ k + nodes + 1 ] - surface[ k + nodes + 1 ] ) < TOP ) continue;
				const c = [ corner( k ), corner( k + 1 ), corner( k + nodes ), corner( k + nodes + 1 ) ];
				const size = c[ 1 ][ 0 ] - c[ 0 ][ 0 ];
				const x = tiles.site.x - c[ 0 ][ 0 ] - size / 2, y = tiles.site.y + c[ 0 ][ 2 ] + size / 2;
				const found = roads.near( x, y );
				if ( ! found || ! onAsphalt( x, y ) ) continue;
				const spec = specOf( found.road.city, found.road.key );
				if ( ! spec ) continue;
				const mean = ( c[ 0 ][ 3 ] + c[ 1 ][ 3 ] + c[ 2 ][ 3 ] + c[ 3 ][ 3 ] ) / 4;
				if ( ! totals.has( found.road.id ) ) totals.set( found.road.id, { road: found.road, area: 0, asphalt: 0, base: 0, subbase: 0 } );
				const total = totals.get( found.road.id );
				const out = dugOf( spec.layers, mean );
				total.area += size * size * Math.min( 1, mean / ( spec.layers[ 0 ][ 1 ] / 1000 ) );
				for ( const kind in out ) total[ kind ] += out[ kind ] * size * size;
				if ( Math.min( c[ 0 ][ 3 ], c[ 1 ][ 3 ], c[ 2 ][ 3 ], c[ 3 ][ 3 ] ) > thickness( spec.layers ) / 1000 ) continue;
				// The two triangles as the ground's own mesh splits the cell (terrain.js writeCell).
				for ( const [ p, q, r ] of flip[ lj * cells + li ] ? [ [ 0, 2, 3 ], [ 0, 3, 1 ] ] : [ [ 0, 2, 1 ], [ 1, 2, 3 ] ] ) face( [ c[ p ], c[ q ], c[ r ] ], spec.layers );

			}

		}

		// And down the cut's edge itself, which is straight down (terrain.js cleanEdges).
		for ( const { a, b } of terrain.rims ) {

			const x = tiles.site.x - ( a.x + b.x ) / 2, y = tiles.site.y + ( a.z + b.z ) / 2;
			const road = roads.near( x, y )?.road;
			const spec = road && onAsphalt( x, y ) ? specOf( road.city, road.key ) : null;
			if ( ! spec ) continue;
			const [ p, q, r, s ] = [ [ a.x, a.top, a.z, 0 ], [ b.x, b.top, b.z, 0 ], [ a.x, a.floor, a.z, Math.max( 0, a.top - a.floor ) ], [ b.x, b.floor, b.z, Math.max( 0, b.top - b.floor ) ] ];
			// Facing into the cut: seen from both sides, so either will do for all but the light.
			for ( const corners of [ [ p, r, q ], [ q, r, s ], [ p, q, r ], [ q, s, r ] ] ) face( corners, spec.layers );

		}

		function face( corners, layers ) {

			const [ a, b, d ] = corners;
			const u = [ b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ], b[ 2 ] - a[ 2 ] ], v = [ d[ 0 ] - a[ 0 ], d[ 1 ] - a[ 1 ], d[ 2 ] - a[ 2 ] ];
			const n = [ u[ 1 ] * v[ 2 ] - u[ 2 ] * v[ 1 ], u[ 2 ] * v[ 0 ] - u[ 0 ] * v[ 2 ], u[ 0 ] * v[ 1 ] - u[ 1 ] * v[ 0 ] ];
			const l = Math.hypot( ...n ) || 1;
			let from = TOP, course = 0;
			let at = 0;
			for ( const [ kind, mm ] of layers ) {

				at += mm / 1000;
				const shape = slice( corners, from, at );
				const shades = COLOURS[ kind ];
				const shade = shades[ Math.min( course, shades.length - 1 ) ];
				course = kind === 'asphalt' ? course + 1 : 0;
				from = at;
				for ( let k = 1; k + 1 < shape.length; k ++ ) for ( const p of [ shape[ 0 ], shape[ k ], shape[ k + 1 ] ] ) {

					position.push( p[ 0 ] + n[ 0 ] / l * 0.015, p[ 1 ] + n[ 1 ] / l * 0.015, p[ 2 ] + n[ 2 ] / l * 0.015 );
					normal.push( n[ 0 ] / l, n[ 1 ] / l, n[ 2 ] / l );
					colour.push( ...shade );

				}

			}

		}

		mesh.geometry.dispose();
		mesh.geometry = new BufferGeometry();
		for ( const [ name, list ] of [ [ 'position', position ], [ 'normal', normal ], [ 'color', colour ] ] ) mesh.geometry.setAttribute( name, new BufferAttribute( new Float32Array( list ), 3 ) );
		mesh.visible = position.length > 0;

	}

	onUpdate( dt => {

		if ( wait <= 0 ) return;
		wait -= dt;
		if ( wait > 0 || ! tiles.known ) return;
		// Nothing dug, nothing fetched.
		if ( ! mesh.visible && ! terrain.hasCuts() ) return;
		getRoads().then( build, () => {} );

	} );

	return {

		mesh,
		// What's been dug out of a street's pavement on this site, or null.
		out: road => totals.get( road.id ) ?? null,

	};

}
