// Where City Drive's bridge decks are open or stepped, from the map as place.js makes it (no browser):
//   node scripts/bridge-holes.mjs [name@lat:lon ...]     (HALF=480, LIST=1 to list each fault)
// Joints are where two pieces of road meet end to end, one of them a deck. For each it says:
// wedge: the triangle the pieces' own ends leave at the outside of a bend (m2); open: how many of those
// are open in the shapes the game draws (spots of them with no road at the deck's height); pinch: one piece narrower than the next;
// step: they meet at different heights; loose: a deck's end up in the air that nothing meets;
// wall, edge: a building's wall across the middle of a deck, or only at its edge.
import sharp from 'sharp';
import { buildCity, groundHeight } from '../src/drive-app/city/build.js';
import { buildPlace } from '../src/drive-app/city/place.js';
import { site } from './site-files.mjs';

const SPOTS = {
	brooklyn: '40.7061:-73.9969', manhattan: '40.7075:-73.9908', williamsburg: '40.7135:-73.9725', queensboro: '40.7570:-73.9545', bayonne: '40.6418:-74.1423', washington: '40.8465:-73.9273', highbridge: '40.8423:-73.9295', gwb: '40.8517:-73.9527', verrazzano: '40.6066:-74.0447',
	lionsgate: '49.3150:-123.1390', granville: '49.2716:-123.1340', burrard: '49.2755:-123.1367', ironworkers: '49.2960:-123.0270',
	goldengate: '37.8199:-122.4783', baybridge: '37.7983:-122.3778', sydney: '-33.8523:151.2108', tower: '51.5055:-0.0754', westminster: '51.5009:-0.1219',
	alma: '48.8635:2.3015', neuf: '48.8570:2.3415', charles: '50.0865:14.4114', rainbow: '35.6365:139.7630', chicago: '41.8890:-87.6245', seattle: '47.6475:-122.3047',
	bosphorus: '41.0455:29.0340', lisbon: '38.6895:-9.1773', stackLA: '34.0625:-118.2490', pittsburgh: '40.4460:-80.0030', portland: '45.5230:-122.6680', budapest: '47.4990:19.0437',
};
const decodeElevation = async url => {

	const res = await fetch( url );
	if ( ! res.ok ) throw new Error( `elevation ${ res.status }` );
	const { data, info } = await sharp( Buffer.from( await res.arrayBuffer() ) ).ensureAlpha().raw().toBuffer( { resolveWithObject: true } );
	return { width: info.width, height: info.height, data, bytes: data.length };

};

// Whether a road's middle runs within half its width of a spot, at about that height.
const meets = ( { line, width, heights }, x, y, h ) => {

	for ( let k = 0; k + 3 < line.length; k += 2 ) {

		const ax = line[ k ] / 10, ay = line[ k + 1 ] / 10, ex = line[ k + 2 ] / 10 - ax, ey = line[ k + 3 ] / 10 - ay, t = Math.max( 0, Math.min( 1, ( ( x - ax ) * ex + ( y - ay ) * ey ) / ( ex * ex + ey * ey || 1 ) ) );
		if ( Math.hypot( ax + ex * t - x, ay + ey * t - y ) < width / 2 && Math.abs( ( heights[ k / 2 ] + ( heights[ k / 2 + 1 ] - heights[ k / 2 ] ) * t ) / 10 - h ) < 1 ) return true;

	}

	return false;

};

// The game's own shapes of the streets, as ( x, y, h ) => whether there's road there within 0.4 m of height h.
export function drawn( city ) {

	const cells = new Map(), S = 4;
	buildCity( city, { bare: true, only: 'ground' } ).colliders.traverse( o => {

		if ( ! /^(roads|paths|)$/.test( o.name ) || ! o.isMesh ) return;
		const { array } = o.geometry.attributes.position, index = o.geometry.index?.array, count = index?.length ?? array.length / 3;
		for ( let i = 0; i < count; i += 3 ) {

			const t = [ 0, 1, 2 ].flatMap( k => { const v = ( index ? index[ i + k ] : i + k ) * 3; return [ - array[ v ], array[ v + 2 ], array[ v + 1 ] ]; } );
			for ( let c = Math.floor( Math.min( t[ 0 ], t[ 3 ], t[ 6 ] ) / S ); c <= Math.floor( Math.max( t[ 0 ], t[ 3 ], t[ 6 ] ) / S ); c ++ ) for ( let r = Math.floor( Math.min( t[ 1 ], t[ 4 ], t[ 7 ] ) / S ); r <= Math.floor( Math.max( t[ 1 ], t[ 4 ], t[ 7 ] ) / S ); r ++ ) { const key = c * 65536 + r; if ( ! cells.has( key ) ) cells.set( key, [] ); cells.get( key ).push( t ); }

		}

	} );
	return ( x, y, h ) => ( cells.get( Math.floor( x / S ) * 65536 + Math.floor( y / S ) ) ?? [] ).some( ( [ ax, ay, ah, bx, by, bh, cx, cy, ch ] ) => {

		const det = ( bx - ax ) * ( cy - ay ) - ( cx - ax ) * ( by - ay );
		if ( Math.abs( det ) < 1e-9 ) return false;
		const u = ( ( x - ax ) * ( cy - ay ) - ( cx - ax ) * ( y - ay ) ) / det, v = ( ( bx - ax ) * ( y - ay ) - ( x - ax ) * ( by - ay ) ) / det;
		return u > - 0.001 && v > - 0.001 && u + v < 1.001 && Math.abs( ah + ( bh - ah ) * u + ( ch - ah ) * v - h ) < 0.6;

	} );

}

// What stands in the lanes: a car's middle carried along each deck, a metre and a bit up, down the middle of it and
// just inside both its edges, and whatever drawn wall it meets. `hit`: down the middle; `edge`: only at an edge.
export function walled( city ) {

	const cells = new Map(), S = 6, wall = [], edge = [];
	buildCity( city, { bare: true, only: 'walls' } ).colliders.traverse( o => {

		if ( ! /^(buildings|parapets|roofs)$/.test( o.name ) || ! o.isMesh ) return;
		const { array } = o.geometry.attributes.position;
		for ( let i = 0; i + 8 < array.length; i += 9 ) {

			const t = [ 0, 3, 6 ].flatMap( k => [ - array[ i + k ], array[ i + k + 2 ], array[ i + k + 1 ] ] );
			for ( let c = Math.floor( Math.min( t[ 0 ], t[ 3 ], t[ 6 ] ) / S ); c <= Math.floor( Math.max( t[ 0 ], t[ 3 ], t[ 6 ] ) / S ); c ++ ) for ( let r = Math.floor( Math.min( t[ 1 ], t[ 4 ], t[ 7 ] ) / S ); r <= Math.floor( Math.max( t[ 1 ], t[ 4 ], t[ 7 ] ) / S ); r ++ ) { const key = c * 65536 + r; if ( ! cells.has( key ) ) cells.set( key, [] ); cells.get( key ).push( t ); }

		}

	} );
	const meets = ( [ ax, ay, ah ], [ bx, by, bh ], t ) => {

		// Möller and Trumbore's.
		const d = [ bx - ax, by - ay, bh - ah ], e = [ t[ 3 ] - t[ 0 ], t[ 4 ] - t[ 1 ], t[ 5 ] - t[ 2 ] ], f = [ t[ 6 ] - t[ 0 ], t[ 7 ] - t[ 1 ], t[ 8 ] - t[ 2 ] ];
		const x = ( u, v ) => [ u[ 1 ] * v[ 2 ] - u[ 2 ] * v[ 1 ], u[ 2 ] * v[ 0 ] - u[ 0 ] * v[ 2 ], u[ 0 ] * v[ 1 ] - u[ 1 ] * v[ 0 ] ], dot = ( u, v ) => u[ 0 ] * v[ 0 ] + u[ 1 ] * v[ 1 ] + u[ 2 ] * v[ 2 ];
		const h = x( d, f ), det = dot( e, h );
		if ( Math.abs( det ) < 1e-9 ) return false;
		const o = [ ax - t[ 0 ], ay - t[ 1 ], ah - t[ 2 ] ], u = dot( o, h ) / det, q = x( o, e ), v = dot( d, q ) / det, k = dot( f, q ) / det;
		return u >= 0 && v >= 0 && u + v <= 1 && k >= 0 && k <= 1;

	};
	for ( const [ line, width, kind, heights, , ramp, bored ] of city.roads ) if ( heights && ! ramp && ! bored && kind !== 'path' ) for ( let i = 0; i + 3 < line.length; i += 2 ) {

		const [ ax, ay, bx, by ] = [ 0, 1, 2, 3 ].map( k => line[ i + k ] / 10 ), long = Math.hypot( bx - ax, by - ay ), steps = Math.ceil( long / 3 ), h0 = heights[ i / 2 ] / 10 + 1.2, h1 = heights[ i / 2 + 1 ] / 10 + 1.2;
		for ( let s = 0; s < steps; s ++ ) {

			const spot = ( t, off ) => [ ax + ( bx - ax ) * t - ( by - ay ) / long * off, ay + ( by - ay ) * t + ( bx - ax ) / long * off, h0 + ( h1 - h0 ) * t ];
			const met = off => { const a = spot( s / steps, off ), b = spot( ( s + 1 ) / steps, off ); return ( cells.get( Math.floor( ( a[ 0 ] + b[ 0 ] ) / 2 / S ) * 65536 + Math.floor( ( a[ 1 ] + b[ 1 ] ) / 2 / S ) ) ?? [] ).some( t => meets( a, b, t ) ); };
			const [ x, y, h ] = spot( ( s + 0.5 ) / steps, 0 ), e = { x: + x.toFixed( 1 ), y: + y.toFixed( 1 ), deck: + ( h - 1.2 ).toFixed( 1 ), by: width };
			if ( met( 0 ) ) wall.push( e ); else if ( met( width / 2 - 0.7 ) || met( 0.7 - width / 2 ) ) edge.push( e );

		}

	}

	return { wall, edge };

}

export function faults( city, covered = null ) {

	const ends = new Map(), out = { decks: 0, km: 0, open: [], wedge: [], pinch: [], step: [], loose: [] }, { ground } = city;
	const at = ( x, y ) => Math.max( 0.81, groundHeight( ground, x, y ) );
	const roads = city.roads.map( ( [ line, width, kind, heights, , ramp, bored ], id ) => ( { id, line, width, kind, heights, ramp, bored, deck: !! heights && ! ramp && ! bored } ) ).filter( r => ! r.bored && r.line.length >= 4 );
	const all = new Map();
	for ( const r of roads ) for ( let k = 0; k < r.line.length; k += 2 ) { const key = `${ r.line[ k ] },${ r.line[ k + 1 ] }`; if ( ! all.has( key ) ) all.set( key, new Set() ); all.get( key ).add( r.id ); }
	for ( const r of roads ) {

		if ( r.deck ) { out.decks ++; for ( let k = 2; k < r.line.length; k += 2 ) out.km += Math.hypot( r.line[ k ] - r.line[ k - 2 ], r.line[ k + 1 ] - r.line[ k - 1 ] ) / 1e4; }
		const n = r.line.length;
		for ( const [ k, j, h ] of [ [ 0, 2, 0 ], [ n - 2, n - 4, n / 2 - 1 ] ] ) {

			const x = r.line[ k ], y = r.line[ k + 1 ], dx = r.line[ j ] - x, dy = r.line[ j + 1 ] - y, l = Math.hypot( dx, dy ) || 1, key = `${ x },${ y }`;
			if ( ! ends.has( key ) ) ends.set( key, [] );
			ends.get( key ).push( { r, x: x / 10, y: y / 10, ux: dx / l, uy: dy / l, h: r.heights ? r.heights[ h ] / 10 : at( x / 10, y / 10 ) } );

		}

	}

	for ( const [ key, list ] of ends ) {

		const { x, y } = list[ 0 ], decks = list.filter( e => e.r.deck );
		if ( ! decks.length || Math.max( Math.abs( x ), Math.abs( y ) ) > city.size[ 0 ] / 2 - 2 ) continue;
		if ( all.get( key ).size === 1 ) { if ( roads.some( r => r !== decks[ 0 ].r && r.heights && meets( r, x, y, decks[ 0 ].h ) ) ) continue; const up = decks[ 0 ].h - at( x, y ); if ( up > 1 ) out.loose.push( { x, y, by: + up.toFixed( 1 ), width: decks[ 0 ].r.width, kind: decks[ 0 ].r.kind } ); continue; }
		const up = Math.max( ...list.map( e => e.h ) ) - Math.min( ...list.map( e => e.h ) );
		if ( up > 0.4 ) out.step.push( { x, y, by: + up.toFixed( 1 ), kinds: list.map( e => `${ e.r.kind } ${ e.r.deck ? 'deck' : e.r.ramp ? 'ramp' : 'ground' } ${ e.h.toFixed( 1 ) }` ).join( ', ' ) } );
		if ( list.length !== 2 || list.some( e => e.r.kind === 'path' ) ) continue;
		const [ a, b ] = list, turn = Math.PI - Math.acos( Math.max( - 1, Math.min( 1, a.ux * b.ux + a.uy * b.uy ) ) ), half = Math.min( a.r.width, b.r.width ) / 2;
		const area = half * half * Math.sin( turn ) / 2;
		// (Out along the bend's outside, most of the way to the edge.)
		if ( covered && turn > 0.01 ) { const ox = - a.ux - b.ux, oy = - a.uy - b.uy, l = Math.hypot( ox, oy ); if ( ! [ 0.5, 0.8, 0.95 ].every( t => covered( x + ox / l * half * Math.cos( turn / 2 ) * t, y + oy / l * half * Math.cos( turn / 2 ) * t, ( a.h + b.h ) / 2 + 0.2 ) ) ) out.open.push( { x, y, by: + ( half * turn ).toFixed( 2 ) } ); }
		if ( area > 0.05 ) out.wedge.push( { x, y, by: + area.toFixed( 2 ), gap: + ( half * turn ).toFixed( 2 ) } );
		if ( Math.abs( a.r.width - b.r.width ) > 1 ) out.pinch.push( { x, y, by: Math.abs( a.r.width - b.r.width ), from: Math.max( a.r.width, b.r.width ), to: Math.min( a.r.width, b.r.width ) } );

	}

	return out;

}

if ( process.argv[ 1 ]?.endsWith( 'bridge-holes.mjs' ) ) {

	const asked = process.argv.slice( 2 );
	for ( const spot of asked.length ? asked : Object.keys( SPOTS ) ) {

		const [ name, at = SPOTS[ name ] ] = spot.split( '@' ), [ lat, lon ] = at.split( ':' ).map( Number );
		try {

			const { city, counts } = await buildPlace( { lat, lon, half: Number( process.env.HALF ) || 480, decodeElevation, site } ), f = Object.assign( faults( city, drawn( city ) ), walled( city ) );
			const worst = list => list.length ? `${ list.length } (worst ${ Math.max( ...list.map( e => e.by ) ) })` : '0';
			console.log( `${ name.padEnd( 13 ) } decks ${ f.decks }, ${ f.km.toFixed( 1 ) } km | wedge ${ worst( f.wedge ) } total ${ f.wedge.reduce( ( s, e ) => s + e.by, 0 ).toFixed( 1 ) } m2 | open ${ worst( f.open ) } | pinch ${ worst( f.pinch ) } | step ${ worst( f.step ) } | loose ${ worst( f.loose ) } | wall ${ f.wall.length } | edge ${ f.edge.length } | tight ${ counts.tight }` );
			if ( process.env.LIST ) for ( const kind of [ 'open', 'pinch', 'step', 'loose', 'wall', 'edge' ] ) for ( const e of f[ kind ].sort( ( a, b ) => b.by - a.by ).slice( 0, 12 ) ) console.log( '   ', kind, JSON.stringify( e ) );

		} catch ( err ) { console.log( name, 'failed', err.message ); }

	}
	process.exit( 0 );

}
