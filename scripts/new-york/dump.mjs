// Every building the open map has round a spot, whole, with its parts (their rings in metres from the spot), as look.mjs and outline.mjs want them:
//   node scripts/new-york/dump.mjs 40.745,-73.985 4500 [out.json]     (default: buildings.json in CITY_NEW_YORK, ~/.cache/new-york)
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
const require = createRequire( import.meta.url );
const { PMTiles } = await import( require.resolve( 'pmtiles' ).replace( /dist\/.*/, 'dist/esm/index.js' ) );
const { VectorTile } = await import( require.resolve( '@mapbox/vector-tile' ) );
const Pbf = ( await import( require.resolve( 'pbf' ) ) ).default;
const [ at = '40.745,-73.985', half_ = 4500, out = join( process.env.CITY_NEW_YORK ?? join( homedir(), '.cache/new-york' ), 'buildings.json' ) ] = process.argv.slice( 2 ), [ lat, lon ] = at.split( ',' ).map( Number ), half = + half_, R = 6371008.8, cos = Math.cos( lat * Math.PI / 180 );
const a = new PMTiles( 'https://overturemaps-extras-us-west-2.s3.us-west-2.amazonaws.com/tiles/2026-12-16.0/buildings.pmtiles' );
const z = 14, tx = lo => ( lo + 180 ) / 360 * 2 ** z, ty = la => ( 1 - Math.asinh( Math.tan( la * Math.PI / 180 ) ) / Math.PI ) / 2 * 2 ** z;
const dLat = half / R * 180 / Math.PI, dLon = dLat / cos;
const seen = new Map(), parts = new Map();
for ( let x = Math.floor( tx( lon - dLon ) ); x <= Math.floor( tx( lon + dLon ) ); x ++ ) for ( let y = Math.floor( ty( lat + dLat ) ); y <= Math.floor( ty( lat - dLat ) ); y ++ ) {
	const t = await a.getZxy( z, x, y ); if ( ! t ) continue;
	const vt = new VectorTile( new Pbf( new Uint8Array( t.data ) ) );
	for ( const name of [ 'building', 'building_part' ] ) { const L = vt.layers[ name ]; if ( ! L ) continue;
		for ( let i = 0; i < L.length; i ++ ) { const f = L.feature( i ), ring = f.loadGeometry()[ 0 ].slice( 0, - 1 ).map( p => { const X = x + p.x / L.extent, Y = y + p.y / L.extent; return [ X / 2 ** z * 360 - 180, Math.atan( Math.sinh( Math.PI * ( 1 - 2 * Y / 2 ** z ) ) ) * 180 / Math.PI ]; } );
			const m = ring.map( ( [ lo, la ] ) => [ + ( ( lo - lon ) * Math.PI / 180 * R * cos ).toFixed( 1 ), + ( ( la - lat ) * Math.PI / 180 * R ).toFixed( 1 ) ] );
			let A = 0, cx = 0, cy = 0; m.forEach( ( p, k ) => { const q = m[ ( k + 1 ) % m.length ], c = p[ 0 ] * q[ 1 ] - q[ 0 ] * p[ 1 ]; A += c; cx += ( p[ 0 ] + q[ 0 ] ) * c; cy += ( p[ 1 ] + q[ 1 ] ) * c; } );
			if ( ! A ) continue; cx /= 3 * A; cy /= 3 * A; const p = f.properties;
			if ( Math.abs( cx ) > half || Math.abs( cy ) > half ) continue;
			const rec = { id: p.id, building: p.building_id, name: ( () => { try { return JSON.parse( p.names ).primary; } catch { return undefined; } } )(), e: + cx.toFixed( 1 ), n: + cy.toFixed( 1 ), lat: + ( lat + cy / R * 180 / Math.PI ).toFixed( 6 ), lon: + ( lon + cx / ( R * cos ) * 180 / Math.PI ).toFixed( 6 ), area: Math.round( Math.abs( A ) / 2 ), h: p.height, floors: p.num_floors, min: p.min_height, cls: p.class, mat: p.facade_material, col: p.facade_color, roof: p.roof_shape, roofCol: p.roof_color, hasParts: p.has_parts, ...p.is_underground && { under: true }, ring: m };
			if ( name === 'building' ) { const was = seen.get( p.id ); if ( ! was || was.area < rec.area ) seen.set( p.id, rec ); } else { if ( ! parts.has( p.building_id ) ) parts.set( p.building_id, new Map() ); const was = parts.get( p.building_id ).get( p.id ); if ( ! was || was.area < rec.area ) parts.get( p.building_id ).set( p.id, rec ); }
		} }
}
const list = [ ...seen.values() ]; for ( const b of list ) { const p = parts.get( b.id ); if ( p ) { b.parts = [ ...p.values() ]; b.top = Math.max( b.h ?? 0, ...b.parts.map( q => q.h ?? 0 ) ); } else b.top = b.h; }
mkdirSync( join( out, '..' ), { recursive: true } );
writeFileSync( out, JSON.stringify( list ) );
console.log( list.length, 'buildings,', list.filter( b => b.name ).length, 'named,', list.filter( b => b.parts ).length, 'with parts,', list.filter( b => b.top > 100 ).length, 'over 100 m,', list.filter( b => b.mat ).length, 'material', list.filter( b => b.col ).length, 'colour' );
