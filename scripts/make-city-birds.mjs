// The long-necked birds of City Drive's wildlife, made here from nothing (no download): ibises,
// egrets, herons, flamingos, swans and pelicans. Each is a few smooth tubes and sheets in plain
// colours on a small rig, one file with all it does: stand, walk, graze (its beak down to the
// ground) and fly. Its open wings are folded away to nothing while it stands, and its folded ones
// while it flies.
//
//   node scripts/make-city-birds.mjs <folder>
//   node scripts/make-city-wildlife.mjs <the same folder> ibis whiteibis egret heron flamingo swan pelican brownpelican
//
// All face +z, on y = 0, in metres.

import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { Document, NodeIO } from '@gltf-transform/core';

const WHITE = 0xf1efe8, BLACK = 0x1c1b1c;

// legs: how long; body: [ length, how deep, how wide, how far its front's raised (degrees) ]; neck: which
// way each of its lengths goes, up from level (degrees), standing; low: grazing; out: flying; each: a
// length's own; thick: at its foot and at its head; head: its size; bill: [ long, deep, how far it bends down (degrees) ];
// pouch: a pelican's; span: its wings, tip to tip; chord: how wide; colours.
const BIRDS = {
	ibis: { legs: 0.27, body: [ 0.44, 0.17, 0.16, 12 ], neck: [ 70, 84, 70, 40 ], low: [ 10, - 30, - 55, - 62 ], out: [ 12, 4, 0, - 6 ], each: 0.062, thick: [ 0.05, 0.026 ], head: 0.036, bill: [ 0.17, 0.02, 52 ], span: 1.15, chord: 0.24, coat: WHITE, wing: WHITE, tips: BLACK, neckCoat: BLACK, headCoat: BLACK, billCoat: BLACK, legCoat: 0x3a2a2a, tail: BLACK },
	whiteibis: { legs: 0.24, body: [ 0.38, 0.15, 0.14, 12 ], neck: [ 70, 84, 70, 40 ], low: [ 10, - 30, - 55, - 62 ], out: [ 12, 4, 0, - 6 ], each: 0.056, thick: [ 0.045, 0.026 ], head: 0.034, bill: [ 0.15, 0.02, 50 ], span: 0.96, chord: 0.2, coat: WHITE, wing: WHITE, tips: BLACK, neckCoat: WHITE, headCoat: WHITE, billCoat: 0xd2603f, legCoat: 0xd2603f, tail: WHITE },
	egret: { legs: 0.4, body: [ 0.42, 0.14, 0.12, 24 ], neck: [ 30, 96, 118, 84, 40 ], low: [ 20, 0, - 30, - 58, - 60 ], out: [ 60, 118, 40, - 30, 0 ], each: 0.1, thick: [ 0.042, 0.018 ], head: 0.03, bill: [ 0.12, 0.02, 0 ], span: 1.4, chord: 0.3, coat: WHITE, wing: WHITE, tips: WHITE, neckCoat: WHITE, headCoat: WHITE, billCoat: 0xe0a92c, legCoat: BLACK, tail: WHITE },
	heron: { legs: 0.4, body: [ 0.48, 0.17, 0.15, 26 ], neck: [ 30, 98, 116, 86, 36 ], low: [ 20, 0, - 30, - 55, - 55 ], out: [ 60, 118, 40, - 30, 0 ], each: 0.1, thick: [ 0.048, 0.022 ], head: 0.034, bill: [ 0.14, 0.028, 0 ], span: 1.75, chord: 0.34, coat: 0x8b949c, wing: 0x7d8790, tips: 0x33373d, neckCoat: 0xd6d3cb, headCoat: 0x3a3e46, billCoat: 0xd29a3a, legCoat: 0x6b5a45, tail: 0x767f88 },
	flamingo: { legs: 0.72, body: [ 0.44, 0.2, 0.17, 14 ], neck: [ 20, 74, 110, 104, 78, 40 ], low: [ 0, - 40, - 72, - 86, - 88, - 100 ], out: [ 8, 2, 0, 0, 0, - 6 ], each: 0.12, thick: [ 0.045, 0.024 ], head: 0.042, bill: [ 0.11, 0.042, 78 ], span: 1.5, chord: 0.26, coat: 0xeda7a4, wing: 0xe88f90, tips: 0x2a2022, neckCoat: 0xf0b3ae, headCoat: 0xf0b3ae, billCoat: 0x43333a, legCoat: 0xd9777c, tail: 0xeda7a4 },
	swan: { legs: 0.14, body: [ 0.92, 0.34, 0.36, 6 ], neck: [ 58, 96, 108, 92, 62 ], low: [ 30, 8, - 24, - 50, - 60 ], out: [ 8, 2, 0, 0, - 4 ], each: 0.16, thick: [ 0.085, 0.042 ], head: 0.056, bill: [ 0.11, 0.042, 8 ], span: 2.3, chord: 0.42, coat: WHITE, wing: 0xe9e7df, tips: WHITE, neckCoat: WHITE, headCoat: WHITE, billCoat: 0xd9682a, legCoat: BLACK, tail: WHITE },
	pelican: { legs: 0.15, body: [ 0.8, 0.32, 0.32, 8 ], neck: [ 48, 100, 112, 70 ], low: [ 30, 6, - 20, - 40 ], out: [ 60, 130, 40, 0 ], each: 0.14, thick: [ 0.08, 0.045 ], head: 0.06, bill: [ 0.42, 0.045, 4 ], pouch: 0.07, span: 2.4, chord: 0.42, coat: WHITE, wing: 0x35312f, tips: 0x232021, neckCoat: WHITE, headCoat: WHITE, billCoat: 0xe3a48c, legCoat: 0x4d5560, tail: 0x35312f },
	brownpelican: { legs: 0.12, body: [ 0.62, 0.26, 0.26, 8 ], neck: [ 48, 100, 112, 70 ], low: [ 30, 6, - 20, - 40 ], out: [ 60, 130, 40, 0 ], each: 0.12, thick: [ 0.066, 0.038 ], head: 0.05, bill: [ 0.32, 0.038, 4 ], pouch: 0.05, span: 2, chord: 0.36, coat: 0x6d6055, wing: 0x7c6f62, tips: 0x3a332e, neckCoat: 0x5b3a28, headCoat: 0xe6dcb8, billCoat: 0x8d7f6b, legCoat: 0x2e2c2b, tail: 0x5f544b },
};

const RAD = Math.PI / 180, { sin, cos, PI } = Math;
const mix = ( a, b, t ) => a + ( b - a ) * t;
const along = degrees => [ 0, sin( degrees * RAD ), cos( degrees * RAD ) ];
const nodAt = degrees => [ sin( - degrees * RAD / 2 ), 0, 0, cos( - degrees * RAD / 2 ) ]; // up, its front raised
const bankAt = angle => [ 0, 0, sin( angle / 2 ), cos( angle / 2 ) ];

function make( id, b ) {

	const doc = new Document(), buffer = doc.createBuffer(), scene = doc.createScene( id ), root = doc.createNode( id );
	scene.addChild( root );
	const [ long, deep, wide, tilt ] = b.body, middle = b.legs + deep * 0.42;

	// --- its bones: where each is, and what it hangs from
	const bones = [], where = [];
	const bone = ( name, at, parent = 0 ) => {

		const node = doc.createNode( name ), k = bones.length, from = k ? where[ parent ] : [ 0, 0, 0 ];
		node.setTranslation( at.map( ( x, i ) => x - from[ i ] ) );
		if ( k ) bones[ parent ].addChild( node ); else root.addChild( node );
		bones.push( node ); where.push( at );
		return k;

	};

	const body = bone( 'body', [ 0, middle, 0 ] );
	// (The neck from the chest, up along its lengths.)
	const chest = [ 0, middle + sin( tilt * RAD ) * long * 0.4 + deep * 0.08, cos( tilt * RAD ) * long * 0.4 ], points = [ chest ], neck = [];
	for ( const [ i, way ] of b.neck.entries() ) {

		neck.push( bone( `neck${ i }`, points[ i ], i ? neck[ i - 1 ] : body ) );
		const [ , y, z ] = along( way ), [ , py, pz ] = points[ i ];
		points.push( [ 0, py + y * b.each, pz + z * b.each ] );

	}

	const last = b.neck.at( - 1 ), head = bone( 'head', points.at( - 1 ), neck.at( - 1 ) );
	const legs = [ - 1, 1 ].map( side => bone( `leg${ side }`, [ side * wide * 0.24, b.legs + deep * 0.06, - long * 0.02 ], body ) );
	const root0 = [ wide * 0.36, middle + deep * 0.3, long * 0.1 ], half = b.span / 2 - root0[ 0 ];
	const wings = [ - 1, 1 ].map( side => { const inner = bone( `wing${ side }`, [ side * root0[ 0 ], root0[ 1 ], root0[ 2 ] ], body ); return [ inner, bone( `tip${ side }`, [ side * ( root0[ 0 ] + half * 0.46 ), root0[ 1 ], root0[ 2 ] ], inner ) ]; } );
	const folded = [ - 1, 1 ].map( side => bone( `folded${ side }`, [ side * wide * 0.4, middle + deep * 0.1, 0 ], body ) );

	// --- its shape: a sheet of points for each colour
	const skins = new Map();
	const sheet = ( colour, rings, close = true ) => {

		const skin = skins.get( colour ) ?? skins.set( colour, { at: [], joints: [], weights: [], index: [] } ).get( colour ), start = skin.at.length / 3, n = rings[ 0 ].length;
		for ( const ring of rings ) for ( const { at, by } of ring ) {

			skin.at.push( ...at );
			const four = [ ...by, [ 0, 0 ], [ 0, 0 ], [ 0, 0 ] ].slice( 0, 4 );
			skin.joints.push( ...four.map( one => one[ 0 ] ) );
			skin.weights.push( ...four.map( one => one[ 1 ] ) );

		}

		for ( let r = 0; r < rings.length - 1; r ++ ) for ( let k = 0; k < ( close ? n : n - 1 ); k ++ ) {

			const a = start + r * n + k, c = start + r * n + ( k + 1 ) % n;
			skin.index.push( a, a + n, c, c, a + n, c + n );

		}

	};

	// A tube along points: [ at, half wide, half deep, by (bones and shares), way it goes (degrees) ].
	const tube = ( colour, stops, sides = 8 ) => sheet( colour, stops.map( ( [ [ x, y, z ], w, d, by, way = 0 ] ) => Array.from( { length: sides }, ( _, k ) => { const a = k / sides * 2 * PI, up = sin( a ) * d; return { at: [ x + cos( a ) * w, y + up * cos( way * RAD ), z - up * sin( way * RAD ) ], by }; } ) ) );
	const only = k => [ [ k, 1 ] ];
	const SHAPE = [ [ - 0.5, 0.02 ], [ - 0.42, 0.3 ], [ - 0.28, 0.66 ], [ - 0.08, 0.95 ], [ 0.12, 1 ], [ 0.28, 0.86 ], [ 0.4, 0.6 ], [ 0.47, 0.32 ], [ 0.5, 0.02 ] ];
	tube( b.coat, SHAPE.map( ( [ at, full ] ) => { const [ , y, z ] = along( tilt ); return [ [ 0, middle + y * at * long, z * at * long ], wide / 2 * full, deep / 2 * full, only( body ), tilt ]; } ), 10 );
	// (The tail, a flat wedge.)
	{

		const [ , y, z ] = along( tilt ), end = s => [ 0, middle - y * long * s + deep * 0.05, - z * long * s ];
		tube( b.tail, [ [ end( 0.36 ), wide * 0.22, deep * 0.16, only( body ), tilt ], [ end( 0.5 ), wide * 0.24, deep * 0.08, only( body ), tilt ], [ end( 0.64 ), wide * 0.2, deep * 0.02, only( body ), tilt ] ], 6 );

	}

	// (The neck bends evenly: each ring shared by the two lengths it's between.)
	const steps = 3, rings = [];
	for ( let i = 0; i < b.neck.length; i ++ ) for ( let s = i ? 1 : 0; s <= steps; s ++ ) {

		const t = s / steps, share = ( i + t ) / b.neck.length, [ , ay, az ] = points[ i ], [ , by, bz ] = points[ i + 1 ];
		const r = mix( b.thick[ 0 ], b.thick[ 1 ], Math.min( 1, share * 1.5 ) );
		const blend = t < 0.5 ? i ? [ [ neck[ i - 1 ], 0.5 - t ], [ neck[ i ], 0.5 + t ] ] : [ [ body, 0.5 - t ], [ neck[ 0 ], 0.5 + t ] ] : [ [ neck[ i ], 1.5 - t ], [ neck[ i + 1 ] ?? head, t - 0.5 ] ];
		const before = b.neck[ i - 1 ] ?? b.neck[ i ], after = b.neck[ i + 1 ] ?? b.neck[ i ], way = t < 0.5 ? mix( ( before + b.neck[ i ] ) / 2, b.neck[ i ], t * 2 ) : mix( b.neck[ i ], ( after + b.neck[ i ] ) / 2, t * 2 - 1 );
		rings.push( [ [ 0, mix( ay, by, t ), mix( az, bz, t ) ], r, r, blend, way ] );

	}

	tube( b.neckCoat, rings );
	// (Its head level, looking ahead; its bill on from there.)
	const [ , hy, hz ] = points.at( - 1 ), h = b.head, look = - 8, [ , ly, lz ] = along( look );
	const onHead = ( s, up = 0 ) => [ 0, hy + ly * s + up, hz + lz * s ];
	tube( b.headCoat, [ [ - 1, 0.1 ], [ - 0.7, 0.66 ], [ 0, 1 ], [ 0.75, 0.8 ], [ 1.3, 0.42 ], [ 1.5, 0.1 ] ].map( ( [ s, r ] ) => [ onHead( s * h, h * 0.25 ), h * r * 0.86, h * r, only( head ), look ] ) );
	const [ billLong, billDeep, bend ] = b.bill, bill = [];
	let by = hy + ly * h * 1.05 + h * 0.2, bz = hz + lz * h * 1.05;
	for ( let s = 0; s <= 6; s ++ ) {

		const t = s / 6, way = look - bend * t, r = billDeep / 2 * ( 1 - t * 0.82 );
		bill.push( [ [ 0, by, bz ], r * ( b.pouch ? 1.5 : 0.8 ), r, only( head ), way ] );
		by += sin( way * RAD ) * billLong / 6; bz += cos( way * RAD ) * billLong / 6;

	}

	tube( b.billCoat, bill, 6 );
	if ( b.pouch ) tube( b.billCoat, bill.map( ( [ [ x, y, z ], w, , on, way ], s ) => { const d = b.pouch / 2 * sin( Math.min( 1, ( s + 0.6 ) / 6.6 ) * PI ) + 0.004; return [ [ x, y - d * 0.9, z ], w * 0.9, d, on, way ]; } ), 6 );
	for ( const side of [ - 1, 1 ] ) tube( BLACK, [ - 1, - 0.5, 0.5, 1 ].map( s => [ [ side * h * 0.7, hy + h * 0.42, hz + h * ( 0.45 + s * 0.17 ) ], h * 0.17 * Math.sqrt( 1.01 - s * s ), h * 0.17 * Math.sqrt( 1.01 - s * s ), only( head ) ] ), 5 );

	// Legs: thin, a knobble at the knee, and three toes on the ground.
	for ( const [ i, side ] of [ - 1, 1 ].entries() ) {

		const x = side * wide * 0.24, top = b.legs + deep * 0.06, z = - long * 0.02, thin = Math.max( 0.0065, long * 0.014 ), on = only( legs[ i ] );
		tube( b.coat, [ [ [ x, top, z ], thin * 4.4, thin * 4.4, on, - 90 ], [ [ x, top - b.legs * 0.22, z ], thin * 1.6, thin * 1.6, on, - 90 ] ], 6 );
		tube( b.legCoat, [ [ top - b.legs * 0.16, 1.1 ], [ b.legs * 0.56, 1 ], [ b.legs * 0.5, 1.6 ], [ b.legs * 0.44, 1 ], [ 0.012, 0.9 ] ].map( ( [ y, r ] ) => [ [ x, y, z ], thin * r, thin * r, on, - 90 ] ), 5 );
		const toe = Math.min( 0.11, b.legs * 0.3 ), webbed = b.legs < 0.2;
		for ( const turn of webbed ? [ 0 ] : [ - 0.5, 0, 0.5 ] ) tube( b.legCoat, [ [ [ x, 0.01, z - toe * 0.2 ], thin, thin, on ], [ [ x + sin( turn ) * toe, 0.006, z + cos( turn ) * toe ], webbed ? toe * 0.5 : thin * 0.7, thin * 0.6, on ] ], 5 );

	}

	// Its folded wings: long drops down its sides, dark at the end.
	for ( const [ i, side ] of [ - 1, 1 ].entries() ) {

		const [ , y, z ] = along( tilt - 2 ), at = s => [ side * wide * ( 0.4 - Math.max( 0, - s - 0.2 ) * 0.5 ), middle + deep * 0.12 + y * s * long, z * s * long ];
		const drop = ( colour, list ) => tube( colour, list.map( ( [ s, r ] ) => [ at( s ), wide * 0.16 * r, deep * 0.36 * r, only( folded[ i ] ), tilt ] ), 7 );
		drop( b.wing, [ [ 0.34, 0.05 ], [ 0.26, 0.6 ], [ 0.08, 1 ], [ - 0.16, 0.94 ], [ - 0.36, 0.62 ] ] );
		drop( b.tips, [ [ - 0.36, 0.62 ], [ - 0.48, 0.4 ], [ - 0.6, 0.06 ] ] );

	}

	// Its open wings: a sheet, a little arched, seen from both sides; feathers' ends as a ragged edge.
	for ( const [ i, side ] of [ - 1, 1 ].entries() ) {

		const [ inner, tip ] = wings[ i ], N = 11, rows = [];
		for ( let s = 0; s <= N; s ++ ) {

			const t = s / N, x = side * ( root0[ 0 ] * ( 1 - t * 0 ) + half * t ), chord = b.chord * ( t < 0.5 ? 1 : 1 - ( t - 0.5 ) ** 1.6 * 2.1 ), front = root0[ 2 ] + b.chord * ( 0.32 + 0.16 * sin( Math.min( 1, t * 2 ) * PI ) - 0.42 * t * t );
			const share = Math.min( 1, Math.max( 0, ( t - 0.38 ) / 0.16 ) ), by = [ [ inner, 1 - share ], [ tip, share ] ].filter( one => one[ 1 ] > 0 ), ragged = t > 0.5 && s % 2 ? 0.9 : 1;
			rows.push( { t, list: [ 0, 0.18, 0.6, 1 ].map( c => ( { at: [ x, root0[ 1 ] + b.chord * 0.11 * sin( Math.min( 1, c * 1.5 ) * PI ), front - Math.max( 0.03, chord ) * c * ( c === 1 ? ragged : 1 ) ], by } ) ) } );

		}

		for ( const back of [ false, true ] ) {

			const turned = rows.map( ( { list } ) => back === side > 0 ? list : [ ...list ].reverse() ), dark = b.tips === b.wing ? N : 7;
			sheet( b.wing, turned.slice( 0, dark + 1 ), false );
			if ( dark < N ) sheet( b.tips, turned.slice( dark ), false );

		}

	}

	// --- one mesh, a part for each colour, smooth all over
	const accessor = ( type, array ) => doc.createAccessor().setType( type ).setArray( array ).setBuffer( buffer ), mesh = doc.createMesh( id );
	for ( const [ colour, { at, joints, weights, index } ] of skins ) {

		const normal = new Float32Array( at.length );
		for ( let k = 0; k < index.length; k += 3 ) {

			const [ p, q, r ] = [ index[ k ], index[ k + 1 ], index[ k + 2 ] ].map( v => [ at[ v * 3 ], at[ v * 3 + 1 ], at[ v * 3 + 2 ] ] ), u = q.map( ( x, j ) => x - p[ j ] ), v = r.map( ( x, j ) => x - p[ j ] );
			const n = [ u[ 1 ] * v[ 2 ] - u[ 2 ] * v[ 1 ], u[ 2 ] * v[ 0 ] - u[ 0 ] * v[ 2 ], u[ 0 ] * v[ 1 ] - u[ 1 ] * v[ 0 ] ];
			for ( let c = 0; c < 3; c ++ ) for ( let j = 0; j < 3; j ++ ) normal[ index[ k + c ] * 3 + j ] += n[ j ];

		}

		for ( let k = 0; k < normal.length; k += 3 ) { const l = Math.hypot( normal[ k ], normal[ k + 1 ], normal[ k + 2 ] ) || 1; normal[ k ] /= l; normal[ k + 1 ] /= l; normal[ k + 2 ] /= l; if ( l === 1 && ! normal[ k ] && ! normal[ k + 1 ] ) normal[ k + 1 ] = 1; }
		const line = shift => ( ( colour >> shift & 255 ) / 255 ) ** 2.2;
		mesh.addPrimitive( doc.createPrimitive().setMaterial( doc.createMaterial( colour.toString( 16 ) ).setBaseColorFactor( [ line( 16 ), line( 8 ), line( 0 ), 1 ] ).setMetallicFactor( 0 ).setRoughnessFactor( 0.9 ) )
			.setIndices( accessor( 'SCALAR', new Uint16Array( index ) ) ).setAttribute( 'POSITION', accessor( 'VEC3', new Float32Array( at ) ) ).setAttribute( 'NORMAL', accessor( 'VEC3', normal ) )
			.setAttribute( 'JOINTS_0', accessor( 'VEC4', new Uint16Array( joints ) ) ).setAttribute( 'WEIGHTS_0', accessor( 'VEC4', new Float32Array( weights ) ) ) );

	}

	const undo = new Float32Array( bones.length * 16 );
	for ( const [ k, [ x, y, z ] ] of where.entries() ) undo.set( [ 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, - x, - y, - z, 1 ], k * 16 );
	const skin = doc.createSkin( id ).setInverseBindMatrices( accessor( 'MAT4', undo ) ).setSkeleton( bones[ 0 ] );
	for ( const one of bones ) skin.addJoint( one );
	scene.addChild( doc.createNode( 'bird' ).setMesh( mesh ).setSkin( skin ) );

	// --- what it does
	const clip = ( name, seconds, pose, frames = 12 ) => {

		const animation = doc.createAnimation( name ), times = accessor( 'SCALAR', new Float32Array( Array.from( { length: frames + 1 }, ( _, k ) => k / frames * seconds ) ) );
		const poses = Array.from( { length: frames + 1 }, ( _, k ) => pose( k / frames ) );
		for ( const [ k, node ] of bones.entries() ) for ( const [ path, type ] of [ [ 'rotation', 'VEC4' ], [ 'scale', 'VEC3' ] ] ) {

			const list = poses.map( all => all[ k ]?.[ path ] ?? ( path === 'scale' ? [ 1, 1, 1 ] : [ 0, 0, 0, 1 ] ) );
			const sampler = doc.createAnimationSampler().setInput( times ).setOutput( accessor( type, new Float32Array( list.flat() ) ) );
			animation.addSampler( sampler ).addChannel( doc.createAnimationChannel().setTargetNode( node ).setTargetPath( path ).setSampler( sampler ) );

		}

	};

	const AWAY = [ 0.001, 0.001, 0.001 ];
	// The neck by the ways its lengths go; the head looking where it should.
	const bent = ( ways, front, up = 0 ) => {

		const all = {};
		let turned = up;
		for ( const [ i, way ] of ways.entries() ) { const by = way - b.neck[ i ]; all[ neck[ i ] ] = { rotation: nodAt( by - turned ) }; turned = by; }
		all[ head ] = { rotation: nodAt( front - turned ) };
		return all;

	};

	const hide = open => ( { ...Object.fromEntries( wings.map( ( [ inner ] ) => [ inner, { scale: open ? undefined : AWAY } ] ) ), ...Object.fromEntries( folded.map( k => [ k, { scale: open ? AWAY : undefined } ] ) ) } );
	clip( 'stand', 5, t => ( { ...hide( false ), ...bent( b.neck.map( ( way, i ) => way + sin( t * 2 * PI + i * 0.5 ) * 2.5 ), sin( t * 4 * PI ) * 4 ) } ) );
	clip( 'graze', 1.6, t => ( { ...hide( false ), ...bent( b.low.map( ( way, i ) => way + sin( t * 2 * PI ) * ( 3 + i * 1.5 ) ), - 42 + sin( t * 2 * PI ) * 8 ) } ) );
	clip( 'walk', 1.3, t => ( { ...hide( false ), ...bent( b.neck.map( ( way, i ) => way - 5 + sin( t * 4 * PI ) * 5 * ( i + 1 ) / b.neck.length ), 0 ), ...Object.fromEntries( legs.map( ( k, i ) => [ k, { rotation: nodAt( sin( ( t + i / 2 ) * 2 * PI ) * 21 ) } ] ) ) } ) );
	const beat = 0.42 + b.span * 0.24;
	clip( 'fly', beat, t => {

		const level = - tilt + 4, flap = sin( t * 2 * PI ), all = { ...hide( true ), ...bent( b.out, 0, level ) };
		all[ body ] = { rotation: nodAt( level ) };
		for ( const k of legs ) all[ k ] = { rotation: nodAt( - 86 - level ) };
		for ( const [ i, side ] of [ - 1, 1 ].entries() ) {

			all[ wings[ i ][ 0 ] ] = { rotation: bankAt( side * ( 0.08 + flap * 0.52 ) ) };
			all[ wings[ i ][ 1 ] ] = { rotation: bankAt( side * ( - 0.1 + sin( t * 2 * PI - 0.9 ) * 0.42 ) ) };

		}

		return all;

	}, 16 );
	return doc;

}

const [ folder, ...ids ] = process.argv.slice( 2 );
if ( ! folder ) throw new Error( 'node scripts/make-city-birds.mjs <folder> [bird ...]' );
await mkdir( folder, { recursive: true } );
for ( const id of ids.length ? ids : Object.keys( BIRDS ) ) await writeFile( join( folder, `${ id }.glb` ), await new NodeIO().writeBinary( make( id, BIRDS[ id ] ) ) );
