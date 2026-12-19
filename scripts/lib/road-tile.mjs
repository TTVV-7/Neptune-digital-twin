// Writes a vector tile (Mapbox Vector Tile, OpenMapTiles' schema) holding road lines in its
// "transportation" layer, as OpenFreeMap serves them: for the made-up traffic's tests
// (test-drive-traffic.mjs) and pictures (shots-traffic.mjs). roads: [ { kind (OpenMapTiles' class),
// oneway (0, 1 or -1), brunnel (optional), points: [ [ lat, lon ] ] } ]; tile: { x, y, z }.

import Pbf from 'pbf';

const EXTENT = 4096;
const DEG = Math.PI / 180;

export function roadTile( roads, { x, y, z } ) {

	const n = 2 ** z;
	const keys = [ 'class', 'oneway', 'brunnel' ];
	const values = [];
	const valueId = value => {

		let i = values.indexOf( value );
		if ( i < 0 ) i = values.push( value ) - 1;
		return i;

	};
	const features = roads.map( road => {

		const tags = [ 0, valueId( road.kind ), 1, valueId( road.oneway ?? 0 ) ];
		if ( road.brunnel ) tags.push( 2, valueId( road.brunnel ) );
		const geometry = [];
		let cx = 0, cy = 0;
		road.points.forEach( ( [ lat, lon ], i ) => {

			const px = Math.round( ( ( lon + 180 ) / 360 * n - x ) * EXTENT );
			const py = Math.round( ( ( 1 - Math.log( Math.tan( lat * DEG ) + 1 / Math.cos( lat * DEG ) ) / Math.PI ) / 2 * n - y ) * EXTENT );
			if ( i === 0 ) geometry.push( ( 1 & 7 ) | ( 1 << 3 ) );
			if ( i === 1 ) geometry.push( ( 2 & 7 ) | ( ( road.points.length - 1 ) << 3 ) );
			const zig = v => ( v << 1 ) ^ ( v >> 31 );
			geometry.push( zig( px - cx ), zig( py - cy ) );
			cx = px;
			cy = py;

		} );
		return { tags, geometry };

	} );
	const pbf = new Pbf();
	pbf.writeMessage( 3, ( _, p ) => {

		p.writeVarintField( 15, 2 );
		p.writeStringField( 1, 'transportation' );
		for ( const feature of features ) {

			p.writeMessage( 2, ( f, q ) => {

				q.writePackedVarint( 2, f.tags );
				q.writeVarintField( 3, 2 );
				q.writePackedVarint( 4, f.geometry );

			}, feature );

		}

		for ( const key of keys ) p.writeStringField( 3, key );
		for ( const value of values ) {

			p.writeMessage( 4, ( v, q ) => {

				if ( typeof v === 'string' ) q.writeStringField( 1, v );
				else q.writeSVarintField( 6, v );

			}, value );

		}

		p.writeVarintField( 5, EXTENT );

	}, null );
	return pbf.finish();

}
