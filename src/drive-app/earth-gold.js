import { BufferGeometry, DoubleSide, DynamicDrawUsage, Float32BufferAttribute, Mesh, MeshBasicMaterial } from 'three';
import { createAreas } from './city/areas.js';
import { createLit, createStreets, gridOf, passed, shareOf } from './city/uncover-rules.js';
import { besideLit, chipText, flatMap, goldStrip } from './earth-gold-rules.js';

// The streets you've driven turn gold on the real 3D Earth too (docs/world-drive.md, "Gold streets on the
// 3D Earth"), as in City Drive and in the same memory: one driven there is gold here. The streets are the
// open map's (earth-roads.js), the gold a strip of ours laid on Google's ground, whose height's looked
// for a few spots a frame, and how much of the area you're in is driven is on a chip (city/areas.js).
// There's no map of it, as Google's terms allow no other map beside theirs. Part of earth-tour.js's chunk.

const TEST = import.meta.env?.DEV ? window.worldDriveAreasTest ?? null : null;
const KEPT = 'world-drive.lit.', DRIVEN = 'world-drive.driven.', ON_KEY = 'world-drive.gold-streets';
const GOLD = 0xffb31f;
// The strip's drawn this far off (m), and laid afresh once you're this much further on.
const REACH = 260, MOVED = 50;
// Its height over the ground (m); looks at the ground a frame; those this near are looked at again after
// this long (s), a few times, as Google's ground comes in finer.
const LIFT = 0.22, LOOKS = 6, CLOSE = 90, STALE = 3, AGAIN = 6;
// A square's streets are cut up once you're this near its middle (m).
const NEAR = 1900;
// As City Drive's (city/uncover.js): looked for under the car every so often, a longer jump's a drop-in.
const STEP = 4, JUMP = 60, WING = 30, FLOWN = 10;
const NAMED = 2500, STAY = 3, NAMELESS = 40;

const kept = prefix => ( {
	get( key ) { try { return localStorage.getItem( prefix + key ); } catch { return null; } },
	set( key, text ) { try { localStorage.setItem( prefix + key, text ); return true; } catch { return false; } },
	clear() { try { for ( const key of Object.keys( localStorage ) ) if ( key.startsWith( prefix ) ) localStorage.removeItem( key ); } catch { /* private mode */ } },
} );

/**
 * @param scene, driver, hud, stats: the page's; ground spawn.js's Ground
 * @param squares () => earth-tour.js's streets by square, { dx, dy, roads }, the same objects each time
 * @param whereIs ( east, north ) => { lat, lon }
 * @param boards driven.js's, the streets on their way to their boards; or null
 * @param chip the page's place for the words; toggle: the pause menu's switch
 */
export function createEarthGold( { scene, driver, hud, stats, ground, squares, whereIs, boards = null, chip = null, toggle = null, areas = TEST ?? createAreas() } ) {

	const lit = createLit( kept( KEPT ) ), drove = createLit( kept( DRIVEN ) );
	// The squares cut up so far: { square, dx, dy, streets }.
	let made = new Map(), of = null, clock = 0, unsaved = 0, fresh = 0, freshFor = 0;

	// --- what's driven -------------------------------------------------------------------------------

	function cut( square ) {

		const { dx, dy, roads } = square, where = flatMap( whereIs, dx, dy ), known = new Set();
		const streets = createStreets( {
			roads, whereIs: where, areaOf: () => '',
			lit: { has: piece => besideLit( lit, piece ), add: piece => lit.add( piece ) },
			// (One driven in City Drive before isn't driven for the first time here, on its boards.)
			driven: { add: piece => ! known.has( `${ piece.block }:${ piece.cell }` ) && drove.add( piece ) },
			onDriven( pieces ) {

				for ( const p of pieces ) nameless.push( { ...where( ( p.ax + p.bx ) / 2, ( p.ay + p.by ) / 2 ), since: clock, piece: { block: p.block, cell: p.cell, length: p.length } } );

			},
		} );
		for ( const piece of streets.pieces ) if ( besideLit( drove, piece ) ) known.add( `${ piece.block }:${ piece.cell }` );
		boards?.want( streets.blocks );
		return { square, dx, dy, streets };

	}

	const last = { east: 0, north: 0, known: false };
	function mark( dt ) {

		if ( ! driver.active ) return void ( last.known = false );
		const flying = driver.flying || !! driver.aircraft?.on, { east, north, heading } = driver, step = flying ? FLOWN : STEP;
		const gone = last.known ? Math.hypot( east - last.east, north - last.north ) : Infinity;
		if ( gone < step ) return;
		const near = gone < JUMP + Math.abs( driver.speed ) * dt * 2, steps = near ? Math.ceil( gone / step ) : 0;
		// (The way it's going, not the way it's pointing: a drift is still down the street.)
		const way = near ? Math.atan2( east - last.east, north - last.north ) * 180 / Math.PI : heading;
		const lighted = [];
		for ( let k = 1; k <= steps; k ++ ) {

			const e = last.east + ( east - last.east ) * k / steps, n = last.north + ( north - last.north ) * k / steps;
			for ( const { streets, dx, dy } of made.values() ) lighted.push( ...flying ? streets.fly( e - dx, n - dy, WING, 0, 0 ) : streets.drive( e - dx, n - dy, way ) );

		}

		Object.assign( last, { east, north, known: true } );
		if ( ! lighted.length ) return;
		const length = lighted.reduce( ( sum, piece ) => sum + piece.length, 0 );
		lit.count( length );
		unsaved ||= 3;
		fresh += length;
		freshFor = 3;
		strip.late ||= 0.15;
		const wholes = areas.held.map( ( { area, whole } ) => [ area, whole, shareOf( whole ) ] );
		areas.light( lighted.map( gridOf ) );
		for ( const [ area, whole, was ] of wholes ) reached( area, was, shareOf( whole ), whole.total );

	}

	// A quarter, a half, three quarters or all of an area: a word, and points, as in City Drive.
	function reached( area, was, now, total ) {

		const done = passed( was, now );
		if ( ! done || total < 2000 ) return;
		hud.flash?.( now >= 1 ? `All of ${ area.name } driven!` : `${ area.name }: ${ Math.round( done[ 0 ] * 100 ) }% driven` );
		stats.add( 'earth', 'gold' );
		driver.payTricks( [ { name: 'Gold streets', points: done[ 1 ] } ], { boost: false } );

	}

	const save = () => { lit.save(); drove.save(); };
	const leave = () => { save(); for ( const one of nameless ) one.since = - Infinity; name( 0 ); boards?.keep(); };
	addEventListener( 'pagehide', leave );
	document.addEventListener( 'visibilitychange', () => { if ( document.hidden ) leave(); } );

	// Someone else is driving in this browser now; or more was driven, on another device.
	boards?.listen( {
		forget: () => drove.clear(),
		onDriven( found ) {

			for ( const [ block, cells ] of found ) for ( const cell of cells ) { lit.add( { block, cell } ); drove.add( { block, cell } ); }
			for ( const [ block, cells ] of found ) areas.light( [ ...cells ].map( cell => gridOf( { block, cell } ) ) );
			for ( const { streets } of made.values() ) lit.count( streets.again().reduce( ( sum, piece ) => sum + piece.length, 0 ) );
			strip.late ||= 0.4;
			unsaved ||= 3;

		},
	} );

	// --- the areas' names ----------------------------------------------------------------------------

	let nameless = [];
	const naming = { at: null, busy: false, wait: 0 };
	const now = { area: null, stayed: 0, wait: 0, shown: '' };
	function name( dt ) {

		if ( nameless.length ) {

			const by = new Map();
			nameless = nameless.filter( one => {

				if ( ! areas.knows( one.lat, one.lon ) && clock - one.since < NAMELESS ) return true;
				const area = areas.at( one.lat, one.lon ), list = by.get( area?.id );
				if ( list ) list.pieces.push( one.piece );
				else by.set( area?.id, { area, pieces: [ one.piece ] } );
				return false;

			} );
			for ( const { area, pieces } of by.values() ) boards?.drove( area, pieces );

		}

		// (Read once there's some street driven here: not for a look round and off again.)
		if ( ! dt || naming.busy || ! last.known || ( naming.wait -= dt ) > 0 ) return;
		if ( naming.at && Math.hypot( last.east - naming.at.east, last.north - naming.at.north ) < NAMED / 2 ) return;
		const { lat, lon } = whereIs( last.east, last.north );
		naming.busy = true;
		naming.at = { east: last.east, north: last.north };
		areas.near( lat, lon, NAMED ).catch( err => {

			// (No connection: tried again further on.)
			console.info( 'No area names', err?.message ?? err );
			naming.at = null;
			naming.wait = 60;

		} ).finally( () => naming.busy = false );

	}

	function say( dt, on ) {

		if ( ! chip ) return;
		if ( on && ( now.wait -= dt ) <= 0 ) {

			now.wait = 0.5;
			const { lat, lon } = whereIs( driver.east, driver.north ), area = areas.at( lat, lon );
			now.stayed = area && area.id === now.area?.id ? now.stayed + 0.5 : 0;
			now.area = area;
			if ( area?.id && now.stayed >= STAY ) areas.whole( area, lat, lon, lit );

		}

		if ( ( freshFor -= dt ) <= 0 ) fresh = 0;
		const whole = now.area?.id ? areas.whole( now.area ) : null;
		// (A country road's area may be too big to have a percent, or its streets not read yet: nothing said then.)
		const text = on && toggle?.checked !== false ? chipText( { area: whole?.whole ? now.area : null, share: whole?.whole ? shareOf( whole.whole ) : null, lit: 0, fresh } ) : null;
		const shown = text ? `${ text.figure }|${ text.words }` : '';
		if ( shown === now.shown ) return;
		now.shown = shown;
		chip.hidden = ! text;
		if ( ! text ) return;
		chip.querySelector( 'b' ).textContent = text.figure;
		chip.querySelector( 'i' ).textContent = text.words;
		chip.classList.toggle( 'fresh', text.fresh );

	}

	// --- the gold on the road ------------------------------------------------------------------------

	if ( toggle ) {

		try { toggle.checked = localStorage.getItem( ON_KEY ) !== 'off'; } catch { /* private mode */ }
		toggle.addEventListener( 'change', () => { try { localStorage.setItem( ON_KEY, toggle.checked ? 'on' : 'off' ); } catch { /* private mode */ } } );

	}

	const mesh = new Mesh( new BufferGeometry(), new MeshBasicMaterial( { color: GOLD, transparent: true, opacity: 0.52, vertexColors: true, depthWrite: false, side: DoubleSide, polygonOffset: true, polygonOffsetFactor: - 2, polygonOffsetUnits: - 2 } ) );
	mesh.name = 'gold-streets';
	mesh.frustumCulled = false;
	mesh.renderOrder = 2;
	mesh.visible = false;
	scene.add( mesh );
	const strip = { at: null, late: 0, near: [], wanted: [], next: 0 };
	// The ground's height at the pieces' ends, by where they are: { h, seen, times }.
	const heights = new Map();
	const spotKey = ( east, north ) => `${ Math.round( east * 2 ) },${ Math.round( north * 2 ) }`;

	// Which pieces are to be drawn, nearest first, and which spots under them to look at.
	function gather() {

		strip.at = { east: driver.east, north: driver.north };
		const spots = new Map();
		strip.near = [];
		for ( const { streets, dx, dy } of made.values() ) {

			const e = driver.east - dx, n = driver.north - dy, off = p => Math.hypot( ( p.ax + p.bx ) / 2 - e, ( p.ay + p.by ) / 2 - n );
			const pieces = streets.near( e, n, REACH ).filter( p => p.on && off( p ) < REACH );
			if ( ! pieces.length ) continue;
			strip.near.push( { pieces, dx, dy } );
			for ( const p of pieces ) {

				const a = [ p.ax + dx, p.ay + dy ], b = [ p.bx + dx, p.by + dy ], ka = spotKey( ...a ), kb = spotKey( ...b );
				if ( ! spots.has( ka ) ) spots.set( ka, { key: ka, east: a[ 0 ], north: a[ 1 ], beside: kb, away: off( p ) } );
				if ( ! spots.has( kb ) ) spots.set( kb, { key: kb, east: b[ 0 ], north: b[ 1 ], beside: ka, away: off( p ) } );

			}

		}

		strip.wanted = [ ...spots.values() ].sort( ( a, b ) => a.away - b.away );
		strip.next = 0;
		if ( heights.size > 6000 ) for ( const key of heights.keys() ) if ( ! spots.has( key ) ) heights.delete( key );

	}

	// A few looks down at the ground: from just over the height next to it (or the ride's own), so that it
	// stays under a bridge or a tree; from the sky where that finds nothing.
	function feel() {

		let changed = false;
		for ( let looks = LOOKS, n = strip.wanted.length; looks > 0 && n > 0; n -- ) {

			const spot = strip.wanted[ strip.next ++ % strip.wanted.length ], had = heights.get( spot.key );
			if ( had && ( had.times >= AGAIN || spot.away > CLOSE || clock - had.seen < STALE ) ) continue;
			looks --;
			const from = heights.get( spot.beside )?.h ?? ( driver.grounded ? driver.y : null );
			const h = ( from === null ? null : ground.heightAt( - spot.east, spot.north, from + 4, 14 ) ) ?? ground.heightAt( - spot.east, spot.north, 4000, 9000 );
			if ( h === null ) continue;
			if ( ! had || Math.abs( had.h - h ) > 0.05 ) changed = true;
			heights.set( spot.key, { h, seen: clock, times: ( had?.times ?? 0 ) + 1 } );

		}

		return changed;

	}

	function draw() {

		const { position, alpha, index } = goldStrip( strip.near, ( p, dx, dy ) => {

			const a = heights.get( spotKey( p.ax + dx, p.ay + dy ) ), b = heights.get( spotKey( p.bx + dx, p.by + dy ) );
			// (One on a roof or a tree beside one on the street: neither's drawn, till it's looked at again.)
			return a && b && Math.abs( a.h - b.h ) < p.length * 0.45 + 0.4 ? [ a.h + LIFT, b.h + LIFT ] : null;

		} );
		mesh.geometry.dispose();
		mesh.geometry = new BufferGeometry();
		mesh.visible = index.length > 0;
		if ( ! index.length ) return;
		const colour = new Float32Array( alpha.length * 4 ).fill( 1 );
		alpha.forEach( ( a, i ) => colour[ i * 4 + 3 ] = a );
		mesh.geometry.setAttribute( 'position', new Float32BufferAttribute( position, 3 ).setUsage( DynamicDrawUsage ) );
		mesh.geometry.setAttribute( 'color', new Float32BufferAttribute( colour, 4 ) );
		mesh.geometry.setIndex( index );

	}

	let redraw = 0;
	return {
		lit, areas, mesh, heights,
		get made() { return [ ...made.values() ]; },
		get area() { return now.area; },
		// Each frame. place: the scene's middle (another object each time it's moved), or null off the
		// Earth; on: there's driving to be marked just now (not paused, not in a challenge's run).
		update( dt, place, on ) {

			clock += dt;
			if ( of !== place ) {

				of = place;
				made = new Map();
				heights.clear();
				last.known = false;
				strip.at = naming.at = now.area = null;
				strip.near = strip.wanted = [];
				mesh.visible = false;

			}

			if ( unsaved > 0 && ( unsaved -= dt ) <= 0 ) { unsaved = 0; save(); }
			name( place ? dt : 0 );
			say( dt, !! place && on );
			if ( ! place || ! on ) {

				last.known = false;
				if ( ! place || toggle?.checked === false ) mesh.visible = false;
				return;

			}

			// (One square a frame.)
			for ( const square of squares() ) if ( ! made.has( square ) && Math.hypot( square.dx - driver.east, square.dy - driver.north ) < NEAR ) {

				made.set( square, cut( square ) );
				strip.at = null;
				break;

			}

			mark( dt );
			if ( toggle?.checked === false ) return void ( mesh.visible = false );
			const moved = ! strip.at || Math.hypot( strip.at.east - driver.east, strip.at.north - driver.north ) > MOVED;
			if ( moved || strip.late > 0 && ( strip.late -= dt ) <= 0 ) {

				strip.late = 0;
				gather();
				redraw ||= 0.01;

			}

			if ( feel() ) redraw ||= 0.2;
			if ( redraw > 0 && ( redraw -= dt ) <= 0 ) {

				redraw = 0;
				draw();

			}

		},
	};

}

