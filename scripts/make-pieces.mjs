// The standard pieces of a ready-made city (Vancouver, Los Angeles) that a place built on the spot finds for itself: churches and
// mosques, gates over the lanes, pylons, substations, graveyards and running tracks. Looked up in the world map, fitted to the city's own buildings and
// streets, and kept in its plan. Run it again after anything that remakes the city's buildings, streets or ground.
//   node scripts/make-pieces.mjs [vancouver|losangeles] [--dry]
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { highOf, isGate, planGates } from '../src/drive-app/city/gates-plan.js';
import { planGraves, planSubstations } from '../src/drive-app/city/grounds-plan.js';
import { drivesOn } from '../src/drive-app/city/driving-side.js';
import { heapRings, planBreakwaters } from '../src/drive-app/city/breakwaters-plan.js';
import { gradePitches, planSports } from '../src/drive-app/city/sports-plan.js';
import { onPathOf, planPlots, wayTo } from '../src/drive-app/city/plots-plan.js';
import { armsOf, barredBy, kindOf, planFinds } from '../src/drive-app/city/kerb-finds-plan.js';
import { planGolf } from '../src/drive-app/city/golf-plan.js';
import { planStatues } from '../src/drive-app/city/statues-plan.js';
import { OPEN_ROOF, planRoof } from '../src/drive-app/city/roofs-plan.js';
import { planPower } from '../src/drive-app/city/power-plan.js';
import { faithOf, planWorship, wallOf, zoneOf } from '../src/drive-app/city/worship-plan.js';
import { areaOf, dm, inside, openCity } from './ready-map.mjs';

const id = process.argv.slice( 2 ).find( a => ! a.startsWith( '-' ) ) ?? 'vancouver', dry = process.argv.includes( '--dry' );
// (What its churches were before they were churches, to begin again from.)
const kept = new URL( `./data/${ id }-churches.json`, import.meta.url );
{

	const { city, save } = openCity( id );
	if ( city.worship && existsSync( kept ) ) {

		const { count, was } = JSON.parse( readFileSync( kept ) );
		city.buildings.length = count;
		for ( const [ i, one ] of was ) city.buildings[ i ] = one;
		delete city.worship;
		if ( ! dry ) save();

	}

}

const place = openCity( id ), { city, lat, lon, half, over, wet, toWay, toStreet, modelled, here, mapped, lie } = place, d = v => Math.round( v * 10 ), h = v => Math.round( v * 100 );
const free = ( x, y ) => here( x, y ) && ! modelled( x, y ), open = ( x, y, by = 0 ) => free( x, y ) && ! wet( x, y ) && toWay( x, y ) > by && ! over( x, y ).length;
const [ things, lands, holy ] = await Promise.all( [
	mapped( 'base', 'infrastructure', 13, p => isGate( p ) || p.subtype === 'power' ),
	mapped( 'base', 'land_use', 13, ( p, type ) => type === 3 && ( p.subtype === 'cemetery' || p.class === 'cemetery' || p.class === 'grave_yard' ) ),
	mapped( 'buildings', 'building', 14, ( p, type ) => type === 3 && ( p.subtype === 'religious' || /^(church|chapel|cathedral|mosque|temple|shrine|pagoda)$/.test( p.class ?? '' ) ) ),
] );

// The gates.
{

	const list = planGates( things.filter( ( [ type, at, p ] ) => type === 1 && isGate( p ) && free( ...at ) ).map( ( [ , at, p ] ) => [ ...at, p.class, highOf( p ) ] ), city.roads.filter( ( [ , , , deck ] ) => ! Array.isArray( deck ) ), { hand: drivesOn( city.origin ), plain: true, half, free: ( x, y ) => open( x, y ) } );
	if ( list.length ) city.gates = list; else delete city.gates;
	console.log( `${ id }: ${ list.length } gates` );

}

// The pylons and their wires.
{

	const plan = planPower( things.filter( ( [ , , p ] ) => p.subtype === 'power' ), { half, free } );
	delete city.power;
	if ( plan ) {

		const pylon = ( [ x, y, high, turn ] ) => [ d( x ), d( y ), Math.round( high * 10 ) / 10, h( turn ) ];
		city.power = { turbines: plan.turbines.map( ( [ x, y, hub, rotor, pick ] ) => [ d( x ), d( y ), Math.round( hub ), Math.round( rotor ), pick % 997 ] ), pylons: plan.pylons.map( pylon ), spans: plan.spans.map( ( [ a, b ] ) => [ ...pylon( a ), ...pylon( b ) ] ), panels: plan.panels.flatMap( ( [ x, y ] ) => [ d( x ), d( y ) ] ), facing: h( plan.panels[ 0 ]?.[ 2 ] ?? 0 ) };

	}
	console.log( `  ${ plan?.turbines.length ?? 0 } turbines, ${ plan?.pylons.length ?? 0 } pylons, ${ plan?.spans.length ?? 0 } spans, ${ plan?.panels.length ?? 0 } panels` );

}

// The substations and the graves.
{

	const station = planSubstations( things, { half, free: open } ), graves = planGraves( lands, { half, lat, lon, free: open } );
	delete city.grounds;
	if ( station || graves.length ) city.grounds = {
		...graves.length && { graves: graves.map( ( { style, list } ) => ( { style, list: list.map( ( v, i ) => i % 4 < 2 ? d( v ) : i % 4 === 2 ? h( v ) : v ) } ) ) },
		...station && { parts: station.parts.map( ( [ kind, x, y, turn, size ] ) => [ kind, d( x ), d( y ), h( turn ), h( size ) ] ), fences: station.fences.flatMap( ( [ x, y, turn, long ] ) => [ d( x ), d( y ), h( turn ), d( long ) ] ), rings: station.rings.map( dm ) },
	};
	console.log( `  ${ station?.rings.length ?? 0 } substations with ${ station?.parts.length ?? 0 } parts, ${ graves.reduce( ( sum, g ) => sum + g.list.length / 4, 0 ) } pieces of graves` );

}

// The running tracks, among the pitches it has already, and what those are laid with.
{

	const file = new URL( `../drive/public/cities/${ id }.extras.json`, import.meta.url ), extras = JSON.parse( readFileSync( file ) ), { pitches } = planSports( await mapped( 'base', 'land_use', 13, ( p, type ) => type === 3 ), half );
	const tracks = pitches.filter( p => p[ 5 ] === 'track' && free( p[ 0 ] / 10, p[ 1 ] / 10 ) );
	// (The ground under one that was there last time is even already.)
	const fresh = tracks.filter( p => ! extras.pitches.some( q => q[ 5 ] === 'track' && Math.hypot( q[ 0 ] - p[ 0 ], q[ 1 ] - p[ 1 ] ) < 20 ) );
	extras.pitches = [ ...tracks, ...extras.pitches.filter( p => p[ 5 ] !== 'track' ).map( p => { const own = p.length < 7 && pitches.find( q => q[ 5 ] === p[ 5 ] && q[ 6 ] && Math.hypot( q[ 0 ] - p[ 0 ], q[ 1 ] - p[ 1 ] ) < 150 ); return own ? [ ...p, own[ 6 ] ] : p; } ) ];
	// (A track's flat: the ground under it is made even, as in a place built on the spot.)
	const { columns, rows, spacing, west, north, file: under } = city.ground, where = new URL( `../drive/public/cities/${ under }`, import.meta.url ), bytes = readFileSync( where ), raw = new Int16Array( bytes.buffer.slice( bytes.byteOffset, bytes.byteOffset + columns * rows * 2 ) );
	const heights = Float32Array.from( raw, v => v / 10 ), across = ( columns - 1 ) * spacing / 2, up = ( rows - 1 ) * spacing / 2, middle = [ west + across, north - up ];
	if ( fresh.length ) gradePitches( fresh.map( ( [ x, y, ...more ] ) => [ x - middle[ 0 ] * 10, y - middle[ 1 ] * 10, ...more ] ), { heights, columns, rows, spacing, half: across, north: up, wet: i => wet( west + i % columns * spacing, north - Math.floor( i / columns ) * spacing ) } );
	let moved = 0;
	if ( fresh.length ) heights.forEach( ( v, i ) => { const to = Math.round( v * 10 ); if ( to !== raw[ i ] ) { raw[ i ] = to; moved ++; } } );
	if ( ! dry && moved ) writeFileSync( where, Buffer.concat( [ Buffer.from( raw.buffer ), bytes.subarray( columns * rows * 2 ) ] ) );
	console.log( `  ${ moved } spots of ground made even under them` );
	if ( ! dry ) writeFileSync( file, JSON.stringify( extras ) );
	console.log( `  ${ tracks.length } running tracks, ${ extras.pitches.filter( p => p[ 6 ] ).length } of ${ extras.pitches.length } pitches with what's underfoot` );

}

// The breakwaters and groynes: each its own heap of rock or wall, on sea bed where the city's coarse ground had a strip of land for it.
{

	const plan = planBreakwaters( await mapped( 'base', 'infrastructure', 13, p => /^(breakwater|groyne)$/.test( p.class ), { pieces: true } ), { sea: wet, half, free: ( x, y ) => ! modelled( x, y ) && here( x, y ) } );
	const { columns, rows, spacing, west, north, file: under } = city.ground, where = new URL( `../drive/public/cities/${ under }`, import.meta.url ), bytes = readFileSync( where ), count = columns * rows, raw = new Int16Array( bytes.buffer.slice( bytes.byteOffset, bytes.byteOffset + count * 2 ) ), sea = city.ground.kinds.indexOf( 'sea' );
	let dug = 0;
	for ( const ring of heapRings( plan ) ) for ( let i = 0; i < count; i ++ ) if ( bytes[ count * 2 + i ] !== sea && inside( ring, west + i % columns * spacing, north - Math.floor( i / columns ) * spacing ) ) { bytes[ count * 2 + i ] = sea; raw[ i ] = - 30; dug ++; }
	if ( ! dry && dug ) writeFileSync( where, Buffer.concat( [ Buffer.from( raw.buffer ), bytes.subarray( count * 2 ) ] ) );
	delete city.ground.mounds;
	delete city.breakwaters;
	if ( plan.mounds.length ) city.ground.mounds = plan.mounds;
	if ( plan.fences.length || plan.floats.length ) city.breakwaters = { fences: plan.fences, floats: plan.floats };
	console.log( `  ${ plan.mounds.length } breakwaters and groynes of rock or concrete, ${ plan.fences.length } of timber, ${ plan.floats.length } afloat; ${ dug } spots of land made sea under them` );

}

// The community gardens, the dog parks and the car chargers (its fences, walls and hedges it has: features.json).
{

	const own = JSON.parse( readFileSync( new URL( `../drive/public/cities/${ id }.features.json`, import.meta.url ) ) ).barriers ?? [];
	const plan = planPlots( await mapped( 'base', 'land_use', 13, ( p, type ) => type === 3 && /^(allotments|dog_park)$/.test( p.class ) ), await mapped( 'base', 'infrastructure', 13, p => p.class === 'charging_station' ), { half, lon, mapped: false, known: own.map( q => q[ 0 ] ), way: wayTo( city.roads ), onPath: onPathOf( city.roads ), free: ( x, y ) => open( x, y, 0.4 ) } );
	if ( plan ) city.plots = plan; else delete city.plots;
	const n = {};
	for ( let i = 0; i < ( plan?.things.length ?? 0 ); i += 6 ) n[ plan.things[ i ] ] = ( n[ plan.things[ i ] ] ?? 0 ) + 1;
	console.log( `  ${ plan?.rings.length ?? 0 } community gardens; things by kind ${ JSON.stringify( n ) }, ${ ( plan?.lines.length ?? 0 ) / 6 } pieces of fence` );

}

// The street's small things the map has: toilets, lockers, dumpsters, machines (its bicycle racks, post boxes and bins it has: features.json).
{

	const plan = planFinds( await mapped( 'base', 'infrastructure', 13, p => !! kindOf( p ) ), { half, americas: true, arms: armsOf( lat, lon ), skip: [ 'rack', 'post', 'bin', 'news', 'bollard', 'block' ], way: wayTo( city.roads ), land: lie, wet, trod: onPathOf( city.roads ), barred: barredBy( city.plots?.lines ), housed: ( x, y ) => over( x, y ).length > 0,
		free: ( x, y, by ) => ! wet( x, y ) && toWay( x, y ) > 0.3 && [ [ 0, 0 ], [ by, 0 ], [ - by, 0 ], [ 0, by ], [ 0, - by ] ].every( ( [ a, b ] ) => ! over( x + a, y + b ).length ) && ! modelled( x, y ) } );
	if ( plan ) city.finds = plan; else delete city.finds;
	console.log( `  small things of the street: ${ JSON.stringify( plan?.kinds ?? {} ) }` );

}

// The golf courses: greens, tees, fairways and bunkers, and a flag to each hole (in place of features.json's flat ones).
{

	const own = JSON.parse( readFileSync( new URL( `../drive/public/cities/${ id }.features.json`, import.meta.url ) ) ), middle = ring => [ 0, 1 ].map( k => ring.reduce( ( sum, q ) => sum + q[ k ], 0 ) / ring.length );
	const had = Object.entries( { greens: 'green', tees: 'tee', bunkers: 'bunker', fairways: 'fairway' } ).flatMap( ( [ list, kind ] ) => ( own[ list ] ?? [] ).map( flat => [ 3, Array.from( { length: flat.length / 2 }, ( _, i ) => [ flat[ i * 2 ] / 10, flat[ i * 2 + 1 ] / 10 ] ), { class: kind } ] ) ), at = had.map( ( [ , ring, p ] ) => [ ...middle( ring ), p.class ] );
	const more = ( await mapped( 'base', 'land_use', 13, ( p, type ) => type === 3 && p.subtype === 'golf' ) ).filter( ( [ , ring, p ] ) => { const [ x, y ] = middle( ring ); return ! at.some( q => q[ 2 ] === p.class && Math.hypot( q[ 0 ] - x, q[ 1 ] - y ) < ( p.class === 'fairway' ? 40 : 9 ) ); } );
	const golf = planGolf( [ ...had, ...more ], { free: ( x, y ) => here( x, y ) && ! modelled( x, y ), half } );
	if ( golf ) city.golf = golf; else delete city.golf;
	console.log( `  ${ golf?.rings?.length ?? 0 } golf courses, ${ golf?.pins.length ?? 0 } holes, ${ golf?.laid.length ?? 0 } bits of mown grass and sand` );

}

// The statues, busts and urns, but where a model of the city's own has them. (Not a sculpture or a statue with a name: they're known here, and none looks like another.)
{

	const known = p => { try { return /^(sculpture|statue)$/.test( JSON.parse( p.source_tags ).artwork_type ) && !! p.names; } catch { return false; } };
	const list = planStatues( await mapped( 'base', 'infrastructure', 13, ( p, type ) => type === 1 && p.class === 'artwork' && ! known( p ) ), { half, way: wayTo( city.roads ), free: ( x, y, by ) => open( x, y, 0.3 ) && [ [ by, 0 ], [ - by, 0 ], [ 0, by ], [ 0, - by ] ].every( ( [ a, b ] ) => ! over( x + a, y + b ).length && ! modelled( x + a, y + b ) ) } );
	if ( list.length ) city.statues = list; else delete city.statues;
	console.log( `  ${ list.length / 6 } statues` );

}

// The roofs on posts it hasn't a building for (one it has stays the building it is).
{

	const cm = v => Math.round( v * 100 ) / 100, list = [], fuel = ( JSON.parse( readFileSync( new URL( `../drive/public/cities/${ id }.features.json`, import.meta.url ) ) ).fuel ?? [] );
	for ( const [ , ring, p ] of await mapped( 'buildings', 'building', 14, ( p, type ) => type === 3 && OPEN_ROOF.test( p.class ?? '' ) ) ) {

		const one = planRoof( ring, { high: p.height ?? null, free: ( x, y ) => toStreet( x, y ) > 3.5 && ! over( x, y ).length && ! wet( x, y ) } );
		if ( ! one ) continue;
		const { at: [ x, y ], ux, uy, halfL, halfS, full } = one.box;
		// (A gas station's is features.js's, a bridge's or a station's its own.)
		if ( ! free( x, y ) || wet( x, y ) || [ [ x, y ], ...ring ].some( q => over( ...q ).length ) || fuel.some( f => Math.hypot( f[ 0 ] / 10 - x, f[ 1 ] / 10 - y ) < 30 ) ) continue;
		list.push( { ring: dm( ring ), y: cm( Math.max( ...ring.map( q => lie( ...q ) ), ...one.posts.map( q => lie( ...q ) ) ) + one.up ), thick: one.thick, pick: Math.abs( Math.round( x + y * 7 ) ) % 64, posts: one.posts.map( q => [ ...q, lie( ...q ) ].map( cm ) ), box: { at: [ cm( x ), cm( y ) ], ux: cm( ux ), uy: cm( uy ), halfL: cm( halfL ), halfS: cm( halfS ), full: cm( full ) } } );

	}
	list.forEach( ( one, i ) => { const near = list.slice( 0, i ).find( other => Math.hypot( other.box.at[ 0 ] - one.box.at[ 0 ], other.box.at[ 1 ] - one.box.at[ 1 ] ) < 25 ); if ( near ) one.pick = near.pick; } );
	if ( list.length ) city.roofs = { rings: list.map( one => one.ring ), list }; else delete city.roofs;
	console.log( `  ${ list.length } roofs on posts` );

}

// The churches: each in place of the city's own building there, on its own outline and as high as it is.
{

	const zone = zoneOf( lat, lon ), was = [], count = city.buildings.length, worship = { shapes: [], list: [] }, plain = city.styles.includes( 'plain' ) ? city.styles.indexOf( 'plain' ) : city.styles.push( 'plain' ) - 1, taken = new Set();
	const hex = c => `#${ c.toString( 16 ).padStart( 6, '0' ) }`, r = Math.round;
	const largest = holy.sort( ( a, b ) => areaOf( b[ 1 ] ) - areaOf( a[ 1 ] ) ), built = [];
	for ( const [ , ring, p ] of largest ) {

		const x = ring.reduce( ( sum, q ) => sum + q[ 0 ], 0 ) / ring.length, y = ring.reduce( ( sum, q ) => sum + q[ 1 ], 0 ) / ring.length, name = p[ '@name' ] ?? '';
		// (One the map has in parts is a great one: it stays as it's built. Nor is every hall called a church one to look at.)
		if ( p.has_parts || /labyrinth/i.test( name ) || ! name && ! /^(church|chapel|cathedral|mosque)$/.test( p.class ) || ! faithOf( p, zone ) || ! free( x, y ) ) continue;
		const spots = [ [ x, y ], ...ring.map( q => [ ( q[ 0 ] + x ) / 2, ( q[ 1 ] + y ) / 2 ] ) ].filter( q => inside( ring, ...q ) ), own = spots.flatMap( q => over( ...q ) ).sort( ( a, b ) => a.floor - b.floor || b.area - a.area )[ 0 ];
		// (Its hall or its chapel by it's an ordinary building.)
		if ( built.some( q => Math.hypot( q[ 0 ] - x, q[ 1 ] - y ) < 75 ) ) continue;
		const size = own ? own.area / areaOf( ring ) : 0;
		if ( ! own || own.floor > 0 || taken.has( own.index ) || size < 0.55 || size > 1.7 ) { console.log( `  left: ${ name || p.class } at ${ r( x ) },${ r( y ) } (${ size.toFixed( 2 ) } of it)` ); continue; }
		// (Other bits of the city's standing on it: a tower or a higher roof, which the plan has its own of.)
		const plan = planWorship( own.ring, p, zone, { high: own.top, street: toStreet } );
		if ( ! plan ) continue;
		const bits = [ ...new Set( spots.flatMap( q => over( ...q ) ) ) ].filter( one => one !== own );
		if ( bits.some( one => one.floor <= 0 || one.top > own.top + 14 ) ) { console.log( `  left: ${ name || p.class } at ${ r( x ) },${ r( y ) } (in ${ bits.length + 1 } bits)` ); continue; }
		plan.masses.forEach( ( [ ring_, floor, high, paint, roof ], i ) => {

			const one = [ dm( ring_ ), i ? Math.max( 1, r( floor * 10 ) ) : 0, r( high * 10 ), hex( paint ), plain, roof ? [ roof[ 0 ], r( roof[ 1 ] * 10 ), hex( roof[ 2 ] ), 0 ] : 0, - 1, { c: roof?.[ 3 ] ? roof[ 3 ].map( v => r( v * 1000 ) / 1000 ) : 1, k: wallOf( paint, plan.kind, plan.style ) } ];
			if ( i ) { const spare = bits.pop(); if ( spare ) { was.push( [ spare.index, city.buildings[ spare.index ] ] ); city.buildings[ spare.index ] = one; } else city.buildings.push( one ); return; }
			was.push( [ own.index, city.buildings[ own.index ] ] );
			city.buildings[ own.index ] = one;
			taken.add( own.index );

		} );
		if ( bits.length ) console.log( `  ${ bits.length } bits of the old one left on ${ name || p.class } at ${ r( x ) },${ r( y ) }` );
		built.push( [ x, y ] );
		worship.list.push( [ dm( own.ring ), plan.things.flatMap( ( [ shape, a, b, up, turn, sx, sy, sz, paint ] ) => { let k = worship.shapes.indexOf( shape ); if ( k < 0 ) k = worship.shapes.push( shape ) - 1; return [ k, r( a * 10 ), r( b * 10 ), r( up * 100 ), r( turn * 1000 ), r( sx * 100 ), r( sy * 100 ), r( sz * 100 ), paint ]; } ) ] );
		console.log( `  ${ plan.kind } (${ plan.style }): ${ name } at ${ r( x ) },${ r( y ) }, ${ own.top } m` );

	}
	if ( worship.list.length ) city.worship = worship;
	if ( ! dry && was.length ) writeFileSync( kept, JSON.stringify( { count, was } ) );

}
if ( ! dry ) place.save();
