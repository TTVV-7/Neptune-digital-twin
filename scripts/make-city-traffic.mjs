// City Drive's traffic: the cars, vans, buses and people that move about its streets, packed from
// three models on Sketchfab (all CC BY 4.0, credited in drive/public/cities/kit/traffic.json):
//   - "Generic passenger car pack" and "Generic civil service vehicles pack" by comrade1280
//   - "Low Detail Animated Crowd" by shahriyarshahrabi
// Download each as GLB and point at them:
//
//   node scripts/make-city-traffic.mjs <cars.glb> <service.glb> <crowd.glb>
//
// Into drive/public/cities/kit/: traffic.glb (every vehicle twice, close up and thinned, front along
// +z, standing on y = 0), traffic.webp and traffic-small.webp (the one picture they all share),
// crowd.glb (the people, thinned to what's needed, with their walk) and traffic.json (credits).
//
// A vehicle is one mesh with, on each point, what it's part of (_PART: see PART) and which wheel
// it's on (_WHEEL: 0 for none, else the node's extras.wheels[ n - 1 ] = [ x, y, z, radius, front ]),
// so fleet.js can roll its wheels, paint its body and light its lamps in one draw. The points are
// whole millimetres (the loader scales them).

import { writeFile, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { Document, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions';
import { dedup, meshopt, prune, resample, textureCompress } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';

const PART = { plain: 0, paint: 1, decal: 2, glass: 3, lamp: 4 };
// [ name, its nodes' start in the pack, painted any colour, triangles close up, thinned ]
const CARS = [
	[ 'compact', 'Compact Body', true ], [ 'coupe', 'Coupe Body', true ], [ 'hatchback', 'Hatchback Body', true ],
	[ 'minivan', 'minivan body', true ], [ 'offroad', 'Offroad Body', true ], [ 'pickup', 'Pickup Body', true ],
	[ 'sedan', 'Sedan Body', true ], [ 'sport', 'Sport body', true ], [ 'suv', 'SUV Body', false ], [ 'wagon', 'Wagon Body', true ],
];
const SERVICE = [
	[ 'taxi', 'taxi' ], [ 'police', 'police_sedan' ], [ 'postvan', 'postvan' ], [ 'citybus', 'citybus' ],
	[ 'ambulance', 'ambulance' ], [ 'garbage', 'garbage_truck' ], [ 'schoolbus', 'school_bus' ], [ 'firetruck', 'fire_truck' ],
];
const FULL = { car: 6500, big: 9000 }, THIN = { car: 2600, big: 3000 };
// Their real lengths (m), which the packs keep only roughly.
const LONG = { compact: 3.75, coupe: 4.45, hatchback: 4.05, minivan: 4.9, offroad: 4.2, pickup: 5.5, sedan: 4.75, sport: 4.45, suv: 4.85, wagon: 4.7, taxi: 5.2, police: 5.2, postvan: 5.4, citybus: 12, ambulance: 6.4, garbage: 8.6, schoolbus: 10.8, firetruck: 9.4 };

const root = join( import.meta.dirname, '..' ), kit = join( root, 'drive/public/cities/kit' );
const [ carsFile, serviceFile, crowdFile ] = process.argv.slice( 2 );
await Promise.all( [ MeshoptEncoder.ready, MeshoptDecoder.ready, MeshoptSimplifier.ready ] );
const io = new NodeIO().registerExtensions( ALL_EXTENSIONS ).registerDependencies( { 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder } );

// --- the shared picture ----------------------------------------------------------------
// 4 x 6 squares of 512: a body each, then the lamps, the wheels (a quarter square each) and decals.
const ATLAS = [ 2048, 3072 ], tiles = [];
let bodies = 0, quarters = 0;
const squareAt = i => [ i % 4 * 512, Math.floor( i / 4 ) * 512 ];
const bodySquare = () => [ ...squareAt( bodies ++ ), 512 ];
const quarter = () => { const [ x, y ] = squareAt( 19 + Math.floor( quarters / 4 ) ), k = quarters ++ % 4; return [ x + k % 2 * 256, y + Math.floor( k / 2 ) * 256, 256 ]; };
const lampSquare = [ ...squareAt( 18 ), 512 ];
const raw = async ( image, size ) => ( await sharp( Buffer.from( image ) ).ensureAlpha().resize( size, size, { fit: 'fill', kernel: 'lanczos3' } ).raw().toBuffer() );
const lay = ( data, [ x, y, size ] ) => tiles.push( { input: data, raw: { width: size, height: size, channels: 4 }, left: x, top: y } );

// A body's picture for painting: its own colour taken out (grey, as bright as its shade), and how
// much of each point is paint in its alpha.
function paintable( data ) {

	// The paint: the commonest strong colour in it.
	const bins = new Map();
	for ( let i = 0; i < data.length; i += 4 ) {

		const r = data[ i ], g = data[ i + 1 ], b = data[ i + 2 ], hi = Math.max( r, g, b ), lo = Math.min( r, g, b );
		if ( hi - lo < 24 ) continue;
		const key = `${ Math.round( r / hi * 6 ) },${ Math.round( g / hi * 6 ) },${ Math.round( b / hi * 6 ) }`;
		const bin = bins.get( key ) ?? { n: 0, r: 0, g: 0, b: 0, all: [] };
		bin.n ++; bin.r += r / hi; bin.g += g / hi; bin.b += b / hi; bin.all.push( hi );
		bins.set( key, bin );

	}

	const top = [ ...bins.values() ].sort( ( a, b ) => b.n - a.n )[ 0 ];
	const hue = [ top.r / top.n, top.g / top.n, top.b / top.n ];
	const bright = top.all.sort( ( a, b ) => a - b )[ Math.floor( top.all.length * 0.85 ) ];
	for ( let i = 0; i < data.length; i += 4 ) {

		const r = data[ i ], g = data[ i + 1 ], b = data[ i + 2 ], hi = Math.max( r, g, b, 1 );
		const off = Math.hypot( r / hi - hue[ 0 ], g / hi - hue[ 1 ], b / hi - hue[ 2 ] );
		const paint = Math.max( 0, Math.min( 1, ( 0.5 - off ) / 0.2 ) ) * Math.min( 1, hi / ( bright * 0.2 ) );
		const shade = Math.min( 255, hi / bright * 225 );
		for ( let k = 0; k < 3; k ++ ) data[ i + k ] = Math.round( data[ i + k ] * ( 1 - paint ) + shade * paint );
		data[ i + 3 ] = Math.round( paint * 255 );

	}

	return data;

}

// --- the vehicles ----------------------------------------------------------------------
const multiply = ( m, x, y, z, w = 1 ) => [ m[ 0 ] * x + m[ 4 ] * y + m[ 8 ] * z + m[ 12 ] * w, m[ 1 ] * x + m[ 5 ] * y + m[ 9 ] * z + m[ 13 ] * w, m[ 2 ] * x + m[ 6 ] * y + m[ 10 ] * z + m[ 14 ] * w ];
const opaqueLamps = { done: false };

async function vehicle( name, prims, painted ) {

	// Every triangle's corners in the world's frame, by part.
	const P = [], N = [], T = [], part = [], wheel = [], piece = [];
	const pictures = new Map();
	for ( const { prim, matrix, wheelNumber } of prims ) {

		const material = prim.getMaterial(), called = material.getName(), texture = material.getBaseColorTexture();
		const kind = /glass/i.test( called ) ? 'glass' : /optics/i.test( called ) ? 'lamp' : /decal/i.test( called ) ? 'decal' : /whee[lk]/i.test( called ) ? 'plain' : painted ? 'paint' : 'plain';
		let box = null;
		if ( kind === 'lamp' ) {

			box = lampSquare;
			if ( ! opaqueLamps.done && serviceFile && /optics_tex/.test( called ) ) { opaqueLamps.done = true; lay( await raw( texture.getImage(), 512 ), lampSquare ); }

		} else if ( kind !== 'glass' && texture ) {

			const key = kind === 'plain' && /whee[lk]/i.test( called ) ? 'wheel' : kind === 'decal' ? 'decal' : 'body';
			box = pictures.get( key );
			if ( ! box ) {

				box = key === 'body' ? bodySquare() : quarter();
				pictures.set( key, box );
				const data = await raw( texture.getImage(), box[ 2 ] );
				if ( kind === 'paint' ) paintable( data );
				else if ( kind === 'plain' ) for ( let i = 3; i < data.length; i += 4 ) data[ i ] = 255;
				lay( data, box );

			}

		}

		const p = prim.getAttribute( 'POSITION' ), n = prim.getAttribute( 'NORMAL' ), t = prim.getAttribute( 'TEXCOORD_0' ), index = prim.getIndices();
		const a = [], count = index ? index.getCount() : p.getCount();
		for ( let k = 0; k < count; k ++ ) {

			const i = index ? index.getScalar( k ) : k;
			P.push( multiply( matrix, ...p.getElement( i, a ).slice( 0, 3 ) ) );
			N.push( multiply( matrix, ...n.getElement( i, a ).slice( 0, 3 ), 0 ) );
			let uv = [ 0, 0 ];
			if ( box && t ) {

				t.getElement( i, uv );
				// (Kept a point inside its square, so its neighbours don't bleed in.)
				const inset = v => Math.min( 1 - 1 / box[ 2 ], Math.max( 1 / box[ 2 ], v >= 0 && v <= 1 ? v : ( v % 1 + 1 ) % 1 ) );
				uv = [ ( box[ 0 ] + inset( uv[ 0 ] ) * box[ 2 ] ) / ATLAS[ 0 ], ( box[ 1 ] + inset( uv[ 1 ] ) * box[ 2 ] ) / ATLAS[ 1 ] ];

			}

			T.push( uv );
			part.push( PART[ kind ] );
			wheel.push( wheelNumber ?? 0 );
			piece.push( kind );

		}

	}

	// Square to the axes: turned by its body's own frame, then so its long way is z and its
	// headlamps (the lamps' picture is clear glass on its left) are at the front.
	const body = prims.find( q => ! q.wheelNumber ).matrix;
	const axes = [ [ 1, 0, 0 ], [ 0, 1, 0 ], [ 0, 0, 1 ] ].map( v => multiply( body, ...v, 0 ) ).filter( v => Math.abs( v[ 1 ] ) < 0.5 * Math.hypot( ...v ) );
	let yaw = Math.atan2( axes[ 0 ][ 0 ], axes[ 0 ][ 2 ] );
	// (Where its wheels are nodes of their own, by its axles instead: the longest line between two on
	// the same side.)
	if ( wheel.some( Boolean ) ) {

		const spots = [ 1, 2, 3, 4 ].map( w => { const c = [ 0, 0 ]; let n = 0; wheel.forEach( ( v, i ) => { if ( v === w ) c[ 0 ] += P[ i ][ 0 ], c[ 1 ] += P[ i ][ 2 ], n ++; } ); return c.map( v => v / n ); } );
		const gaps = spots.slice( 1 ).map( s => [ s[ 0 ] - spots[ 0 ][ 0 ], s[ 1 ] - spots[ 0 ][ 1 ] ] ).sort( ( a, b ) => Math.hypot( ...a ) - Math.hypot( ...b ) );
		yaw = Math.atan2( gaps[ 1 ][ 0 ], gaps[ 1 ][ 1 ] );

	}
	const spin = ( list, by ) => { const c = Math.cos( by ), s = Math.sin( by ); for ( const v of list ) { const x = v[ 0 ] * c - v[ 2 ] * s, z = v[ 0 ] * s + v[ 2 ] * c; v[ 0 ] = x; v[ 2 ] = z; } };
	const bounds = () => { const lo = [ 1e9, 1e9, 1e9 ], hi = [ - 1e9, - 1e9, - 1e9 ]; for ( const v of P ) for ( let k = 0; k < 3; k ++ ) { lo[ k ] = Math.min( lo[ k ], v[ k ] ); hi[ k ] = Math.max( hi[ k ], v[ k ] ); } return { lo, hi }; };
	spin( P, yaw ); spin( N, yaw );
	let b = bounds();
	if ( b.hi[ 0 ] - b.lo[ 0 ] > b.hi[ 2 ] - b.lo[ 2 ] ) { spin( P, Math.PI / 2 ); spin( N, Math.PI / 2 ); b = bounds(); }
	const middle = ( b.lo[ 2 ] + b.hi[ 2 ] ) / 2;
	let clear = 0, red = 0, clears = 0, reds = 0;
	P.forEach( ( v, i ) => {

		if ( piece[ i ] !== 'lamp' ) return;
		const u = ( T[ i ][ 0 ] * ATLAS[ 0 ] - lampSquare[ 0 ] ) / 512, w = ( T[ i ][ 1 ] * ATLAS[ 1 ] - lampSquare[ 1 ] ) / 512;
		if ( u < 0.4 ) clear += v[ 2 ] - middle, clears ++;
		else if ( u > 0.63 && w > 0.6 ) red += v[ 2 ] - middle, reds ++;

	} );
	// (The lamps on these two mislead it.)
	if ( name === 'schoolbus' || name === 'offroad' ) { spin( P, Math.PI ); spin( N, Math.PI ); b = bounds(); }
	if ( clears && reds ? clear / clears < red / reds : clears ? clear < 0 : red > 0 ) { spin( P, Math.PI ); spin( N, Math.PI ); b = bounds(); }
	const size = LONG[ name ] / ( b.hi[ 2 ] - b.lo[ 2 ] );
	for ( const v of P ) { v[ 0 ] = ( v[ 0 ] - ( b.lo[ 0 ] + b.hi[ 0 ] ) / 2 ) * size; v[ 1 ] = ( v[ 1 ] - b.lo[ 1 ] ) * size; v[ 2 ] = ( v[ 2 ] - ( b.lo[ 2 ] + b.hi[ 2 ] ) / 2 ) * size; }
	for ( const v of N ) { const l = Math.hypot( ...v ) || 1; v[ 0 ] /= l; v[ 1 ] /= l; v[ 2 ] /= l; }

	// The wheels: their own nodes in the car pack; in the other, found as the round pieces standing
	// on the ground, with whatever's inside them.
	const wheels = [];
	const measure = ids => {

		const lo = [ 1e9, 1e9, 1e9 ], hi = [ - 1e9, - 1e9, - 1e9 ];
		for ( const i of ids ) for ( let k = 0; k < 3; k ++ ) { lo[ k ] = Math.min( lo[ k ], P[ i ][ k ] ); hi[ k ] = Math.max( hi[ k ], P[ i ][ k ] ); }
		return { lo, hi };

	};

	if ( wheel.some( Boolean ) ) for ( let w = 1; w <= Math.max( ...wheel ); w ++ ) wheels.push( measure( wheel.flatMap( ( v, i ) => v === w ? [ i ] : [] ) ) );
	else {

		const parent = new Map(), find = k => { while ( parent.get( k ) !== k ) { parent.set( k, parent.get( parent.get( k ) ) ); k = parent.get( k ); } return k; };
		const key = v => `${ Math.round( v[ 0 ] * 500 ) },${ Math.round( v[ 1 ] * 500 ) },${ Math.round( v[ 2 ] * 500 ) }`, keys = P.map( key );
		for ( const k of keys ) parent.set( k, k );
		for ( let i = 0; i < P.length; i += 3 ) { parent.set( find( keys[ i ] ), find( keys[ i + 1 ] ) ); parent.set( find( keys[ i + 1 ] ), find( keys[ i + 2 ] ) ); }
		const groups = new Map();
		keys.forEach( ( k, i ) => { const r = find( k ); if ( ! groups.has( r ) ) groups.set( r, [] ); groups.get( r ).push( i ); } );
		const parts = [ ...groups.values() ].map( ids => ( { ids, ...measure( ids ) } ) );
		for ( const g of parts ) {

			const tall = g.hi[ 1 ] - g.lo[ 1 ], long = g.hi[ 2 ] - g.lo[ 2 ], wide = g.hi[ 0 ] - g.lo[ 0 ];
			if ( g.lo[ 1 ] < 0.12 && tall > 0.45 && tall < 1.3 && Math.abs( tall / long - 1 ) < 0.12 && wide < 1.05 && ! wheels.some( w => Math.abs( ( w.lo[ 2 ] + w.hi[ 2 ] - g.lo[ 2 ] - g.hi[ 2 ] ) / 2 ) < 0.2 && Math.sign( w.lo[ 0 ] + w.hi[ 0 ] ) === Math.sign( g.lo[ 0 ] + g.hi[ 0 ] ) && w.hi[ 1 ] - w.lo[ 1 ] >= tall ) ) wheels.push( { lo: g.lo, hi: g.hi } );

		}

		if ( process.env.LIST === name ) console.log( parts.filter( g => g.lo[ 1 ] < 0.3 && g.hi[ 1 ] < 1.5 ).map( g => [ ...g.lo, ...g.hi ].map( v => v.toFixed( 2 ) ).join( ' ' ) + ' n' + g.ids.length / 3 ).join( '\n' ) );
		for ( const [ w, m ] of wheels.entries() ) for ( const g of parts ) if ( g.lo[ 1 ] >= m.lo[ 1 ] - 0.03 && g.hi[ 1 ] <= m.hi[ 1 ] + 0.03 && g.lo[ 2 ] >= m.lo[ 2 ] - 0.03 && g.hi[ 2 ] <= m.hi[ 2 ] + 0.03 && Math.sign( g.lo[ 0 ] + g.hi[ 0 ] ) === Math.sign( m.lo[ 0 ] + m.hi[ 0 ] ) && Math.min( Math.abs( g.lo[ 0 ] ), Math.abs( g.hi[ 0 ] ) ) > 0.3 ) for ( const i of g.ids ) wheel[ i ] = w + 1;

	}

	const spots = wheels.map( ( { lo, hi } ) => [ ( lo[ 0 ] + hi[ 0 ] ) / 2, ( lo[ 1 ] + hi[ 1 ] ) / 2, ( lo[ 2 ] + hi[ 2 ] ) / 2, ( hi[ 1 ] - lo[ 1 ] ) / 2, 0 ] );
	const front = Math.max( ...spots.map( s => s[ 2 ] ) );
	for ( const s of spots ) s[ 4 ] = s[ 2 ] > front - 0.3 ? 1 : 0;

	// One point for each different corner.
	const seen = new Map(), index = [], points = [];
	P.forEach( ( v, i ) => {

		const k = `${ v.map( c => Math.round( c * 1000 ) ) }|${ N[ i ].map( c => Math.round( c * 40 ) ) }|${ T[ i ].map( c => Math.round( c * 8192 ) ) }|${ part[ i ] }|${ wheel[ i ] }`;
		if ( ! seen.has( k ) ) { seen.set( k, points.length ); points.push( i ); }
		index.push( seen.get( k ) );

	} );
	const position = new Float32Array( points.flatMap( i => P[ i ] ) ), normal = new Float32Array( points.flatMap( i => N[ i ] ) ), uv = new Float32Array( points.flatMap( i => T[ i ] ) );
	const parts = Uint8Array.from( points, i => part[ i ] ), on = Uint8Array.from( points, i => wheel[ i ] );
	const whole = new Uint32Array( index );
	const extra = new Float32Array( points.length * 5 );
	for ( let i = 0; i < points.length; i ++ ) extra.set( [ normal[ i * 3 ], normal[ i * 3 + 1 ], normal[ i * 3 + 2 ], uv[ i * 2 ] * 4, uv[ i * 2 + 1 ] * 6 ], i * 5 );
	// Thinned: the body and each kind of part by itself, so a wheel stays round and a lamp stays.
	const thin = ( budget, loose ) => {

		const by = new Map();
		for ( let i = 0; i < whole.length; i += 3 ) {

			const k = on[ whole[ i ] ] ? 'wheels' : [ 'body', 'body', 'decal', 'glass', 'lamp' ][ parts[ whole[ i ] ] ];
			if ( ! by.has( k ) ) by.set( k, [] );
			by.get( k ).push( whole[ i ], whole[ i + 1 ], whole[ i + 2 ] );

		}

		const out = [];
		const share = { wheels: 0.3, body: 0.52, glass: 0.08, lamp: 0.1, decal: 0 };
		for ( const [ k, list ] of by ) {

			const want = Math.floor( Math.max( 24, budget * share[ k ] ) ) * 3;
			if ( k === 'decal' ? true : list.length <= want ) { if ( k !== 'decal' || ! loose ) out.push( ...list ); continue; }
			const [ made ] = MeshoptSimplifier.simplifyWithAttributes( new Uint32Array( list ), position, 3, extra, 5, loose ? [ 0.25, 0.25, 0.25, 1.5, 1.5 ] : [ 0.4, 0.4, 0.4, 0.6, 0.6 ], null, want, loose ? 0.06 : 0.02, loose ? [ 'Permissive', 'Prune' ] : [] );
			out.push( ...made );

		}

		return new Uint32Array( out );

	};

	const big = LONG[ name ] > 5.6 ? 'big' : 'car';
	const b2 = bounds();
	console.log( name, 'triangles', whole.length / 3, 'wheels', spots.map( s => s.map( v => + v.toFixed( 2 ) ).join( ' ' ) ).join( ' | ' ), 'size', b2.hi.map( ( v, k ) => ( v - b2.lo[ k ] ).toFixed( 2 ) ).join( ' x ' ) );
	return { position, normal, uv, parts, on, spots, size: b2.hi.map( ( v, k ) => + ( v - b2.lo[ k ] ).toFixed( 3 ) ), full: thin( FULL[ big ], false ), thin: thin( THIN[ big ], true ) };

}

const primsOf = ( node, wheelNumber ) => { const list = []; node.traverse( n => n.getMesh()?.listPrimitives().forEach( prim => list.push( { prim, matrix: n.getWorldMatrix(), wheelNumber } ) ) ); return list; };
const out = new Document();
const buffer = out.createBuffer(), scene = out.createScene( 'traffic' ), material = out.createMaterial( 'traffic' );
const add = ( name, v, index, extras ) => {

	// (Only the points this one uses.)
	const at = new Map(), order = [];
	const indices = index.map( i => { if ( ! at.has( i ) ) { at.set( i, order.length ); order.push( i ); } return at.get( i ); } );
	const make = ( type, array, normalized = false ) => out.createAccessor().setType( type ).setArray( array ).setNormalized( normalized ).setBuffer( buffer );
	const pick = ( from, n, Type, by ) => { const a = new Type( order.length * n ); order.forEach( ( i, k ) => { for ( let c = 0; c < n; c ++ ) a[ k * n + c ] = Math.round( from[ i * n + c ] * by ); } ); return a; };
	const prim = out.createPrimitive().setMaterial( material )
		.setIndices( make( 'SCALAR', order.length < 65536 ? new Uint16Array( indices ) : indices ) )
		.setAttribute( 'POSITION', make( 'VEC3', pick( v.position, 3, Int16Array, 1000 ) ) )
		.setAttribute( 'NORMAL', make( 'VEC3', pick( v.normal, 3, Int8Array, 127 ), true ) )
		.setAttribute( 'TEXCOORD_0', make( 'VEC2', pick( v.uv, 2, Uint16Array, 65535 ), true ) )
		.setAttribute( '_PART', make( 'SCALAR', pick( v.parts, 1, Uint8Array, 1 ) ) )
		.setAttribute( '_WHEEL', make( 'SCALAR', pick( v.on, 1, Uint8Array, 1 ) ) );
	scene.addChild( out.createNode( name ).setMesh( out.createMesh( name ).addPrimitive( prim ) ).setExtras( extras ) );
	return index.length / 3;

};

const cars = await io.read( carsFile ), service = await io.read( serviceFile );
const nodes = doc => doc.getRoot().listNodes();
// The car pack's wheels: each belongs to the body it's nearest.
const bodyNodes = CARS.map( ( [ , start ] ) => nodes( cars ).find( n => n.getName() === start ) );
const centre = node => { const c = [ 0, 0, 0 ]; let n = 0; for ( const { prim, matrix } of primsOf( node ) ) { const p = prim.getAttribute( 'POSITION' ), e = []; for ( let i = 0; i < p.getCount(); i += 7 ) { const w = multiply( matrix, ...p.getElement( i, e ) ); c[ 0 ] += w[ 0 ]; c[ 1 ] += w[ 1 ]; c[ 2 ] += w[ 2 ]; n ++; } } return c.map( v => v / n ); };
const middles = bodyNodes.map( centre );
const wheelNodes = nodes( cars ).filter( n => /^Wheel_/.test( n.getName() ) && ! n.getMesh() );
const owned = CARS.map( () => [] );
for ( const node of wheelNodes ) { const c = centre( node ); const far = middles.map( m => Math.hypot( m[ 0 ] - c[ 0 ], m[ 2 ] - c[ 2 ] ) ); owned[ far.indexOf( Math.min( ...far ) ) ].push( node ); }
let totals = [ 0, 0 ];
for ( const [ i, [ name, , painted ] ] of CARS.entries() ) {

	const v = await vehicle( name, [ ...primsOf( bodyNodes[ i ] ), ...owned[ i ].flatMap( ( node, k ) => primsOf( node, k + 1 ) ) ], painted );
	const extras = { wheels: v.spots.map( s => s.map( c => + c.toFixed( 3 ) ) ), size: v.size, painted };
	totals[ 0 ] += add( name, v, v.full, extras ); totals[ 1 ] += add( `${ name }-thin`, v, v.thin, extras );

}

for ( const [ name, start ] of SERVICE ) {

	const v = await vehicle( name, primsOf( nodes( service ).find( n => n.getName() === start ) ), false );
	const extras = { wheels: v.spots.map( s => s.map( c => + c.toFixed( 3 ) ) ), size: v.size };
	totals[ 0 ] += add( name, v, v.full, extras ); totals[ 1 ] += add( `${ name }-thin`, v, v.thin, extras );

}

out.createExtension( EXTMeshoptCompression ).setRequired( true ).setEncoderOptions( { method: EXTMeshoptCompression.EncoderMethod.QUANTIZE } );
await out.transform( dedup() );
await io.write( join( kit, 'traffic.glb' ), out );
console.log( 'squares', bodies, 'quarters', quarters, 'triangles close up and thinned', totals );
const atlas = await sharp( { create: { width: ATLAS[ 0 ], height: ATLAS[ 1 ], channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } } ).composite( tiles.map( t => ( { ...t, blend: 'dest-over' } ) ) ).raw().toBuffer();
// (Laid by hand, not blended: a square's alpha is its paint, and its colours stand whatever that is.)
for ( const { input, raw: { width }, left, top } of tiles ) for ( let y = 0; y < width; y ++ ) input.copy( atlas, ( ( top + y ) * ATLAS[ 0 ] + left ) * 4, y * width * 4, ( y + 1 ) * width * 4 );
const picture = () => sharp( atlas, { raw: { width: ATLAS[ 0 ], height: ATLAS[ 1 ], channels: 4 } } );
await picture().webp( { quality: 82, alphaQuality: 80, exact: true } ).toFile( join( kit, 'traffic.webp' ) );
{

	// (Halved a channel at a time: a resize would weigh the colours by the alpha.)
	const [ w, h ] = ATLAS.map( v => v / 2 ), half = Buffer.alloc( w * h * 4 );
	for ( let y = 0; y < h; y ++ ) for ( let x = 0; x < w; x ++ ) for ( let k = 0; k < 4; k ++ ) { const i = ( y * 2 * ATLAS[ 0 ] + x * 2 ) * 4 + k; half[ ( y * w + x ) * 4 + k ] = ( atlas[ i ] + atlas[ i + 4 ] + atlas[ i + ATLAS[ 0 ] * 4 ] + atlas[ i + ATLAS[ 0 ] * 4 + 4 ] ) / 4; }
	await sharp( half, { raw: { width: w, height: h, channels: 4 } } ).webp( { quality: 80, alphaQuality: 80, exact: true } ).toFile( join( kit, 'traffic-small.webp' ) );

}

// --- the people ------------------------------------------------------------------------
const crowd = await io.read( crowdFile );
for ( const mesh of crowd.getRoot().listMeshes() ) for ( const prim of mesh.listPrimitives() ) for ( const name of prim.listSemantics() ) if ( ! /^(POSITION|NORMAL|TEXCOORD_0|JOINTS_0|WEIGHTS_0)$/.test( name ) ) prim.setAttribute( name, null );
await crowd.transform( resample(), dedup(), prune(), textureCompress( { encoder: sharp, targetFormat: 'webp', resize: [ 512, 512 ], quality: 85 } ), meshopt( { encoder: MeshoptEncoder, level: 'medium' } ) );
await io.write( join( kit, 'crowd.glb' ), crowd );
await writeFile( join( kit, 'traffic.json' ), JSON.stringify( [
	{ name: 'cars', title: 'Generic passenger car pack', author: 'comrade1280', url: 'https://sketchfab.com/3d-models/generic-passenger-car-pack-20f9af9b8a404d5cb022ac6fe87f21f5', license: 'CC Attribution' },
	{ name: 'service', title: 'Generic civil service vehicles pack', author: 'comrade1280', url: 'https://sketchfab.com/3d-models/generic-civil-service-vehicles-pack-8ff2a13f30914932a70c7950cfa58465', license: 'CC Attribution' },
	{ name: 'crowd', title: 'Low Detail Animated Crowd', author: 'shahriyarshahrabi', url: 'https://sketchfab.com/3d-models/low-detail-animated-crowd-4fe76fdec12d456f9b0db06b45cc53d6', license: 'CC Attribution' },
] ) );
for ( const file of [ 'traffic.glb', 'traffic.webp', 'traffic-small.webp', 'crowd.glb' ] ) console.log( file, Math.round( ( await stat( join( kit, file ) ) ).size / 1024 ), 'KB' );
