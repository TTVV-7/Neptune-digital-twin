import { BoxGeometry, BufferGeometry, Color, Float32BufferAttribute, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial, DoubleSide, Euler, Quaternion, Raycaster, Vector3 } from 'three';
import './workshop.css';
import { isTyping } from '../../walk.js';
import { useFastRaycast } from '../../raycast.js';
import { storage } from '../places.js';
import { dropFitting, makeFitting } from './fittings.js';
import { breakable, clearHoles, holeCount, inHole, isBuilding, openHole, showHoles } from './holes.js';
import { LENGTH, WIDTH, rampShape } from './stunts.js';
import { insideRing } from './inside-plan.js';
import { BREAK_IN, FITTINGS, MATERIALS, RAMP, createStore } from './workshop-rules.js';

// The Workshop (O, or its button): what you smash in City Drive gives wood, metal and stone, and that
// builds a bull bar, then a bulldozer blade, then a wrecking ram for the front of whatever you drive
// (workshop-rules.js), and jump ramps on the street ahead. With the ram on, buildings are gone
// through: a hole is opened in the wall as it's hit (holes.js). Without it a car that hits one hard breaks
// part of the way in, and stops against the rubble. Kept in this browser.

const KEY = 'world-drive.city-workshop';
// Into a building's wall at this (m/s) or more goes through it. Slower, the ram stops like any car,
// except by a hole it's already made: caught on its edge, it breaks out more.
const THROUGH = 7;
// The share of the speed a wall costs the ram.
const WALL_COST = 0.1;
// Without the ram, how fast (m/s) and how square on (the sine of it) a wall's to be met to break in; far enough in to
// stand there, at the least (shares of the car's length); and how many heaps of rubble are kept.
const BREAK = 8, SQUARE = 0.6, LEAST = 1.15, HEAPS = 12, BLOCKS = 16;
const RUBBLE = [ 0x9a968e, 0x8a857c, 0xb3ada2, 0x7d5a4a, 0xa3725c, 0xc9c2b4 ];
const RAMPS = 6, AHEAD = 16;
// How long the word of what's been gained stays (ms).
const SHOWN = 2600;

/**
 * @param driver, hud, damage, game, stats the page's
 * @param ride () => { entry }, the ride that's out there
 * @param scene where the rubble's put
 * @param city () => the city open, or null
 * @param colliders () => what the car's rays may hit
 * @param outskirts () => the squares past a built place's own, or null
 * @param groundAt ( east, north, from ) => { y }, the ground looked for down from a height
 * @param built ( east, north ) => in a building
 * @param afloat () => it's a boat now
 * @param onWall ( into ) => void, a wall gone through
 * @param onBuilt () => void, a fitting built
 * @param insides what's in the buildings gone into (insides.js)
 * @param resume () => void, on with the drive
 */
export function createWorkshop( { driver, hud, damage, game, stats, ride, scene, city, colliders, outskirts, groundAt, built, afloat, onWall, onBuilt = () => {}, insides = null, resume } ) {

	const $ = id => document.getElementById( id );
	const sheet = $( 'workshop' ), line = $( 'haul' ), loanLine = $( 'loan' );
	const store = createStore( storage( () => JSON.parse( localStorage.getItem( KEY ) ) ), { lend: new URLSearchParams( location.search ).get( 'loan' ) !== '0' } );
	const keep = () => storage( () => localStorage.setItem( KEY, JSON.stringify( store.save() ) ) );
	const nameOf = id => MATERIALS.find( m => m.id === id ).name.toLowerCase();

	// --- what's on the car ---------------------------------------------------------------------------

	const fitting = { group: null, id: null, entry: null };
	function takeOff() {

		if ( fitting.group ) dropFitting( fitting.group );
		fitting.group = fitting.id = fitting.entry = null;

	}

	function dress() {

		// (On it parked too: the menu open, or out on foot.)
		const { entry } = ride(), wanted = entry && driver.width ? store.fitted?.id ?? null : null;
		if ( wanted !== fitting.id || fitting.group && fitting.entry !== entry ) {

			takeOff();
			if ( wanted ) {

				const { pivot, state } = entry, scale = state.scale || 1;
				const group = fitting.group = makeFitting( wanted, { wide: driver.width, high: driver.height } );
				group.scale.setScalar( 1 / scale );
				group.position.z = - driver.front / scale;
				pivot.add( group );
				fitting.id = wanted;
				fitting.entry = entry;

			}

		}

		if ( fitting.group ) fitting.group.visible = ! afloat();
		driver.power = fitting.group && ! afloat() ? store.fitted.power : null;

	}

	// --- through buildings -----------------------------------------------------------------------------

	// The walls' pictures learn to have holes.
	const ready = new WeakSet();
	// (A new square's, before it's seen: a program made then holds nothing up.)
	function prepare( group, shops = null ) {

		if ( group && ! ready.has( group ) ) {

			ready.add( group );
			group.traverse( o => { if ( o.isMesh && isBuilding( o.name ) && ! Array.isArray( o.material ) ) breakable( o.material ); } );

		}

		if ( shops && ! ready.has( shops ) ) {

			ready.add( shops );
			shops.group.traverse( o => { if ( o.isMesh && ! Array.isArray( o.material ) ) breakable( o.material ); } );

		}

	}

	function readyWalls() {

		if ( ! city() ) return;
		const groups = [ city().group, ...( outskirts()?.ready ?? [] ).map( tile => tile.group ) ];
		for ( const group of groups ) prepare( group );
		// (Shopfronts stand before the walls. Past the first square they come and go with the ride.)
		for ( const shops of [ city().shops, ...( outskirts()?.ready ?? [] ).map( tile => tile.near?.shops ) ] ) prepare( null, shops );

		if ( ! ready.has( city() ) ) {

			ready.add( city() );
			damage.group.traverse( o => { if ( /^wall-(marks|scuffs|holes|panes)$/.test( o.name ) ) breakable( o.material ); } );

		}

	}

	const UP = new Vector3( 0, 1, 0 ), across = new Vector3(), probe = new Raycaster(), normal = new Vector3(), from = new Vector3(), middle = new Vector3(), way = new Vector3();
	driver.goesThrough = ( ve, vn, wall ) => {

		// (A plane without the ram has lost its wings by now, and is a car: crashes.js.)
		const ram = !! driver.power?.through, plane = !! driver.aircraft?.on;
		if ( ! city() || plane && ! ram || afloat() ) return false;
		const into = - ( ve * wall.east + vn * wall.north ), speed = Math.hypot( ve, vn );
		const point = driver.contact( wall ).point;
		const heap = heaps.find( one => one.holds( point, wall ) );
		if ( heap ) {

			// (The ram goes through what stopped it before.)
			if ( ram ) clearHeap( heap );
			return ram;

		}

		const again = ram && inHole( point, 4 );
		if ( into < ( again ? 0.5 : ram ? THROUGH : BREAK ) || ! ram && into < speed * SQUARE ) return false;
		// What it is, looked for from the car's side: a landmark, a bridge or a tunnel holds.
		normal.set( - wall.east, 0, wall.north );
		probe.far = 4;
		way.copy( normal ).negate();
		let hit = null;
		// (Its corner that touched may be over the top of a wall its bumper's still under.)
		for ( const y of [ point.y, driver.y + 0.6 ] ) {

			probe.set( from.copy( point ).setY( y ).addScaledVector( normal, 1.2 ), way );
			hit ??= probe.intersectObjects( colliders(), true ).find( found => ! inHole( found.point ) );

		}

		if ( ! hit || ! isBuilding( hit.object.name ) ) return false;
		way.set( - ve / speed, 0, vn / speed );
		// On the car's own line, where that meets the wall, and long enough for both its corners.
		// (Tipped in the air it's felt wider and higher than it stands: drive.js's wallAhead.)
		const tipped = driver.air && ! driver.air.flight ? driver.air.q : null;
		const half = Math.max( driver.width / 2, tipped ? driver.extent( across.set( - way.z, 0, way.x ), tipped ) : 0, wall.wings ?? 0 ) + 0.55, slant = Math.min( 2.5, Math.sqrt( Math.max( 0, speed * speed - into * into ) ) / Math.max( 0.5, into ) );
		middle.set( - driver.east, driver.y, driver.north );
		middle.addScaledVector( way, from.copy( hit.point ).sub( middle ).dot( way ) );
		// (No higher than the ceiling inside, where the car's lower than that: the floor above stays shut.)
		// (Or where its corner met it: its middle may be going by the building's end.)
		const inside = insides?.open( middle, way.x, way.z ) ?? insides?.open( from.copy( hit.point ).setY( driver.y ), way.x, way.z ) ?? null, ceiling = inside?.ceiling ?? Infinity;
		// (There's nothing to break into in some: a landmark's part, one with a street under it.)
		if ( ! ram && ! inside ) return false;
		// Upstairs it's up on the floor there, and the wall under that floor stays.
		const upstairs = !! inside?.storey;
		// (And in under that floor's ceiling, however high it flew at it.)
		if ( upstairs ) driver.y = Math.max( inside.floor + 0.03, Math.min( driver.y, inside.ceiling - driver.height - 0.3 ) );
		const tall = tipped ? Math.max( driver.height, driver.centre.y + driver.extent( UP, tipped ) * 0.6 ) : driver.height;
		const top = Math.max( driver.y + tall + 0.4, Math.min( driver.y + Math.max( 3.3, driver.height + 1.5 ), ceiling + 0.15 ) );
		openHole( { at: middle, ux: way.x, uz: way.z, long: 1.4 + half * slant * 2, half, top, low: upstairs ? inside.floor - 0.25 : plane && ! inside ? driver.y - 1.2 : undefined, place: inside?.place } );
		if ( upstairs && ! insideRing( inside.p, driver.east, driver.north ) ) lifted = plane ? null : { floor: inside.floor + 0.03, p: inside.p, for: 1 };
		// (From inside it's the way out again, and there's nothing out there to stop it.)
		const leaving = !! inside && insideRing( inside.p, driver.east, driver.north ) && ! insideRing( inside.p, - hit.point.x - wall.east * 2, hit.point.z - wall.north * 2 );
		if ( ! ram && ! leaving ) {

			damage.through( hit.point, way, into );
			wall.brokeIn = true;
			driver.onWall?.( into, wall );
			// (Wrecked by it, it's blown back off the hole: crashes.js.)
			if ( damage.state.wrecked > 0 ) { lifted = null; return true; }
			stopIn( inside, hit.point, wall, half, into );
			return true;

		}

		if ( ! again ) {

			damage.through( hit.point, way, into );
			driver.speed *= 1 - WALL_COST;
			driver.shake = Math.max( driver.shake ?? 0, 0.16 );
			onWall( into );

		}

		return true;

	};

	// --- part of the way in ------------------------------------------------------------------------------

	// What a car without the ram stops against, inside: a flat wall across the way in, only for cars (held()), and the
	// heap of rubble that's seen there.
	const heaps = [], unseen = new MeshBasicMaterial( { side: DoubleSide } );
	let blocks = null, wedge = null;
	function clearHeap( heap ) {

		const at = heaps.indexOf( heap );
		if ( at >= 0 ) heaps.splice( at, 1 );
		if ( wedge?.heap === heap ) wedge = null;
		heap.mesh.geometry.dispose();
		heap.pile.removeFromParent();
		heap.pile.dispose();

	}

	// Stopped in there, further the faster it came and the better what's on its front.
	function stopIn( { p, floor, ceiling, storey }, at, wall, half, into ) {

		const ie = - wall.east, iN = - wall.north, e = - at.x, n = at.z, long = driver.front + driver.rear;
		let deep = long * Math.max( LEAST, ( driver.power?.into ?? BREAK_IN ) * Math.min( 1, 0.6 + ( into - BREAK ) / 20 ) * ( wall.wings ? 1.5 : 1 ) );
		// (Never out of the far side.)
		let room = 0.5;
		while ( room < deep + 0.6 && insideRing( p, e + ie * ( room + 0.25 ), n + iN * ( room + 0.25 ) ) ) room += 0.25;
		deep = Math.max( 0.4, Math.min( deep, room - 0.6 ) );
		const ce = e + ie * deep, cn = n + iN * deep, sides = [ - 1, 1 ].map( s => {

			let w = 0.5;
			while ( w < half + deep + 2 && insideRing( p, ce - iN * s * w, cn + ie * s * w ) ) w += 0.25;
			return s * w;

		} );
		const y0 = floor - 1.5, y1 = Math.max( ceiling, driver.y + driver.height ) + 1, corners = [];
		for ( const [ w, y ] of [ [ 0, y0 ], [ 1, y0 ], [ 1, y1 ], [ 0, y0 ], [ 1, y1 ], [ 0, y1 ] ] ) corners.push( - ( ce - iN * sides[ w ] ), y, cn + ie * sides[ w ] );
		const geometry = new BufferGeometry();
		geometry.setAttribute( 'position', new Float32BufferAttribute( corners, 3 ) );
		geometry.computeVertexNormals();
		const mesh = new Mesh( geometry, unseen );
		mesh.name = 'rubble';
		// The heap, on the floor before it and up against it.
		blocks ??= [ new BoxGeometry( 1, 1, 1 ), new MeshLambertMaterial() ];
		const pile = new InstancedMesh( ...blocks, BLOCKS ), m = new Matrix4(), q = new Quaternion(), turn = new Euler(), v = new Vector3(), s = new Vector3(), hue = new Color(), base = storey ? floor : driver.y;
		pile.name = 'rubble-heap';
		pile.castShadow = pile.receiveShadow = true;
		for ( let i = 0; i < BLOCKS; i ++ ) {

			const low = i < BLOCKS * 0.6, w = ( Math.random() - 0.5 ) * 2 * half * ( low ? 0.95 : 0.55 ), d = 0.1 + Math.random() * ( low ? 0.7 : 0.35 ), size = 0.35 + Math.random() * 0.4;
			v.set( - ( ce - iN * w + ie * d ), base + ( low ? size * 0.25 : 0.4 + Math.random() * 0.35 ), cn + ie * w + iN * d );
			pile.setMatrixAt( i, m.compose( v, q.setFromEuler( turn.set( Math.random() * 3, Math.random() * 3, Math.random() * 3 ) ), s.set( size * ( 0.8 + Math.random() * 0.8 ), size * ( 0.5 + Math.random() * 0.5 ), size ) ) );
			pile.setColorAt( i, hue.set( RUBBLE[ i % RUBBLE.length ] ) );

		}

		pile.computeBoundingSphere();
		scene.add( pile );
		const heap = { mesh, pile, holds: ( point, wall ) => wall.east * ie + wall.north * iN < - 0.98 && Math.abs( ( - point.x - ce ) * ie + ( point.z - cn ) * iN ) < 0.45 && Math.abs( point.y - y0 ) < y1 - y0 && Math.abs( - ( - point.x - ce ) * iN + ( point.z - cn ) * ie ) < 9 };
		heaps.push( heap );
		if ( heaps.length > HEAPS ) clearHeap( heaps[ 0 ] );
		// Slowed evenly from the wall to there.
		driver.boost = null;
		if ( driver.drifting ) driver.endDrift( false );
		wedge = { heap, e: ce, n: cn, ie, iN, pull: driver.speed ** 2 / 2 / deep };
		driver.shake = Math.max( driver.shake ?? 0, 0.25 );
		hud.flash?.( 'Crash!', 'crash' );

	}

	// Upstairs, on its way in: its front's on the floor there, so it doesn't drop down the wall before the rest of it is.
	let lifted = null;
	function holdUp( dt ) {

		if ( ! lifted ) return;
		if ( ! driver.active || ! driver.air && driver.grounded || ( lifted.for -= dt ) < 0 || Math.abs( driver.speed ) < 1 || insideRing( lifted.p, driver.east, driver.north ) ) { lifted = null; return; }
		if ( driver.y > lifted.floor ) return;
		driver.y = lifted.floor;
		driver.vy = Math.max( 0, driver.vy ?? 0 );

	}

	function slowIn() {

		if ( ! wedge ) return;
		const a = driver.heading * Math.PI / 180, forward = Math.sin( a ) * wedge.ie + Math.cos( a ) * wedge.iN, reach = forward > 0 ? driver.front : - driver.rear;
		const left = ( wedge.e - driver.east ) * wedge.ie + ( wedge.n - driver.north ) * wedge.iN - reach * forward;
		if ( ! driver.active || left < 0.08 || driver.speed * forward < 0.4 ) { wedge = null; return; }
		const most = Math.sqrt( 2 * wedge.pull * left ) + 0.3;
		if ( Math.abs( driver.speed ) > most ) driver.speed = Math.sign( driver.speed ) * most;

	}

	// --- the loan ----------------------------------------------------------------------------------------

	// The ram a new player has for a minute (workshop-rules.js's LOAN): its time runs as it's driven.
	let loanShown = '', loanKept = 0;
	function runLoan( dt ) {

		const on = store.lent && driver.active && !! fitting.group;
		if ( on ) {

			stats.once( 'city', 'loan' );
			if ( driver.power && Math.abs( driver.speed ) > 1 ) {

				// (Never taken back inside a building.)
				if ( store.use( dt, built( driver.east, driver.north ) ) ) {

					keep();
					hud.flash?.( 'Ram gone! Smash to build one' );

				} else if ( ( loanKept += dt ) > 5 ) {

					loanKept = 0;
					keep();

				}

			}

		}

		const text = on && store.lent ? `0:${ String( Math.min( 59, Math.ceil( store.loan ) ) ).padStart( 2, '0' ) }` : '';
		if ( text === loanShown ) return;
		loanShown = text;
		loanLine.hidden = ! text;
		loanLine.lastElementChild.textContent = text;

	}

	// --- ramps ------------------------------------------------------------------------------------------

	const ramps = [];
	let rampPaint = null, of = null;
	function clearRamp( mesh ) {

		mesh.removeFromParent();
		mesh.geometry.dispose();

	}

	// Built on the ground ahead, the way the car's facing. False (and why) if there's no room.
	function buildRamp() {

		const heading = driver.heading * Math.PI / 180, sin = Math.sin( heading ), cos = Math.cos( heading );
		const at = ( across, along ) => [ driver.east + sin * along + cos * across, driver.north + cos * along - sin * across ];
		const shape = rampShape( 0xc58a4a, 0xa9713a );
		const position = [], heights = new Map();
		for ( let along = 4; along <= AHEAD + LENGTH + 4; along += 2 ) for ( const across of [ - WIDTH / 2, 0, WIDTH / 2 ] ) if ( built( ...at( across, along ) ) ) return 'A building is in the way. Face down a street.';
		const ground = ( x, z ) => {

			const key = `${ x.toFixed( 2 ) },${ z.toFixed( 2 ) }`;
			if ( ! heights.has( key ) ) heights.set( key, groundAt( ...at( x, AHEAD + z ), driver.y + 5 )?.y ?? null );
			return heights.get( key );

		};

		for ( let i = 0; i < shape.position.length; i += 3 ) {

			const x = shape.position[ i ], y = shape.position[ i + 1 ], z = shape.position[ i + 2 ], under = ground( x, z );
			if ( under === null || Math.abs( under - driver.y ) > 4 ) return 'The ground ahead is too steep. Try somewhere flatter.';
			const [ e, n ] = at( x, AHEAD + z );
			position.push( - e, under + y, n );

		}

		const geometry = new BufferGeometry();
		geometry.setAttribute( 'position', new Float32BufferAttribute( position, 3 ) );
		geometry.setAttribute( 'color', new Float32BufferAttribute( shape.color, 3 ) );
		geometry.computeVertexNormals();
		rampPaint ??= new MeshLambertMaterial( { vertexColors: true, side: DoubleSide } );
		const mesh = new Mesh( geometry, rampPaint );
		mesh.name = 'built-ramp';
		mesh.castShadow = mesh.receiveShadow = true;
		// (Solid, as the stunt spots' are.)
		const group = new Group();
		group.add( mesh );
		city().colliders.add( group );
		group.updateMatrixWorld( true );
		useFastRaycast( group );
		ramps.push( mesh );
		if ( ramps.length > RAMPS ) clearRamp( ramps.shift() );
		return null;

	}

	// --- the sheet ---------------------------------------------------------------------------------------

	let wasDriving = false, atWheel = false, told = store.next && store.canBuild( store.next ) ? store.next.id : null;
	const make = ( tag, props = {}, ...children ) => { const e = Object.assign( document.createElement( tag ), props ); e.append( ...children ); return e; };
	const costOf = cost => {

		const list = make( 'ul', { className: 'cost' } );
		for ( const [ id, n ] of Object.entries( cost ) ) {

			const have = Math.min( n, store.have[ id ] ), item = make( 'li', { className: have >= n ? 'enough' : '' }, make( 'span', { textContent: `${ nameOf( id ) } ${ have } / ${ n }` } ), make( 'i' ) );
			item.dataset.material = id;
			item.lastChild.append( make( 'b' ) );
			item.lastChild.firstChild.style.width = `${ Math.round( have / n * 100 ) }%`;
			list.append( item );

		}

		return list;

	};

	function render() {

		$( 'workshop-have' ).replaceChildren( ...MATERIALS.map( ( { id, name, from: source } ) => {

			const box = make( 'li', {}, make( 'b', { textContent: store.have[ id ] } ), make( 'span', { textContent: name } ), make( 'small', { textContent: source } ) );
			box.dataset.material = id;
			return box;

		} ) );
		const cards = FITTINGS.map( ( item, i ) => {

			const done = i < store.built, next = i === store.built, best = i === store.built - 1;
			const card = make( 'li', { className: done ? 'done' : next ? 'next' : 'later' }, make( 'h3', { textContent: item.name } ), make( 'p', { textContent: item.does } ) );
			card.dataset.item = item.id;
			if ( best ) {

				const button = make( 'button', { type: 'button', textContent: store.on ? 'On your car' : 'Put it on' } );
				button.setAttribute( 'aria-pressed', String( store.on ) );
				button.title = store.on ? 'Take it off' : '';
				button.addEventListener( 'click', () => { store.fit( ! store.on ); keep(); render(); } );
				card.append( button );

			} else if ( done ) card.append( make( 'em', { textContent: 'Built, and since replaced' } ) );
			else {

				card.append( costOf( item.cost ) );
				if ( next ) {

					const button = make( 'button', { type: 'button', className: 'primary', textContent: 'Build it', disabled: ! store.canBuild( item ) } );
					button.addEventListener( 'click', () => build( item ) );
					card.append( button );

				} else card.append( make( 'em', { textContent: `After the ${ FITTINGS[ i - 1 ].name.toLowerCase() }` } ) );

			}

			return card;

		} );
		const ramp = make( 'li', { className: 'next' }, make( 'h3', { textContent: RAMP.name } ), make( 'p', { textContent: RAMP.does } ), costOf( RAMP.cost ) );
		ramp.dataset.item = RAMP.id;
		const button = make( 'button', { type: 'button', className: 'primary', textContent: atWheel ? 'Build it here' : 'Drive first', disabled: ! atWheel || ! store.canBuild( RAMP ) } );
		button.addEventListener( 'click', () => build( RAMP ) );
		ramp.append( button );
		$( 'workshop-list' ).replaceChildren( ...cards, ramp );

	}

	function build( item ) {

		const said = $( 'workshop-said' );
		said.textContent = '';
		if ( ! store.canBuild( item ) ) return;
		if ( item === RAMP ) {

			const why = buildRamp();
			if ( why ) return void ( said.textContent = why );
			store.build( RAMP );
			stats.add( 'city', 'ramp' );
			keep();
			return sheet.close();

		}

		store.build( item );
		stats.add( 'city', 'fitting' );
		onBuilt();
		keep();
		readyWalls();
		said.textContent = `${ item.name } built. It's on your car.`;
		render();

	}

	function open() {

		if ( sheet.open || document.querySelector( 'dialog[open]' ) ) return;
		atWheel = !! driver.active;
		wasDriving = !! game.here();
		if ( wasDriving ) game.pause();
		$( 'workshop-said' ).textContent = '';
		sheet.showModal();
		stats.add( 'city', 'workshop' );
		render();

	}

	// What opened over a drive (or a walk) goes back to it. From the menu, back to the menu.
	sheet.addEventListener( 'close', () => { if ( wasDriving ) resume(); wasDriving = false; } );
	sheet.querySelector( '.close' ).addEventListener( 'click', () => sheet.close() );
	sheet.addEventListener( 'click', e => {

		const box = sheet.getBoundingClientRect();
		if ( e.target === sheet && ( e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom ) ) sheet.close();

	} );
	for ( const button of document.querySelectorAll( '.to-workshop' ) ) button.addEventListener( 'click', () => { button.blur(); open(); } );
	window.addEventListener( 'keydown', e => {

		if ( e.code !== 'KeyO' || e.repeat || e.metaKey || e.ctrlKey || e.altKey || isTyping( e ) ) return;
		if ( sheet.open ) sheet.close();
		else if ( driver.active && $( 'bigmap' ).hidden && $( 'uncover' ).hidden && $( 'sights' ).hidden ) open();

	} );

	// --- what's gained --------------------------------------------------------------------------------------

	const gained = {};
	let since = 0, hideAt = 0;
	function hit( name ) {

		const got = store.gain( name );
		if ( ! got ) return;
		gained[ got.id ] = ( gained[ got.id ] ?? 0 ) + got.many;
		since ||= performance.now();

	}

	// A moment's worth together, as the points are.
	function tell( now ) {

		if ( since && now - since > 280 ) {

			since = 0;
			keep();
			line.replaceChildren( ...Object.entries( gained ).map( ( [ id, n ] ) => {

				const item = make( 'span', { textContent: `+${ n } ${ nameOf( id ) }` } );
				item.dataset.material = id;
				const need = store.next?.cost[ id ];
				if ( need ) item.append( make( 'small', { textContent: ` ${ Math.min( need, store.have[ id ] ) }/${ need }` } ) );
				return item;

			} ) );
			for ( const id of Object.keys( gained ) ) delete gained[ id ];
			line.hidden = false;
			hideAt = now + SHOWN;
			const { next } = store;
			if ( next && told !== next.id && store.canBuild( next ) ) {

				told = next.id;
				hud.flash?.( document.body.classList.contains( 'touch' ) ? `${ next.name } ready: tap ••• then Workshop` : `${ next.name } ready to build: press O` );

			}

		} else if ( hideAt && now > hideAt ) {

			hideAt = 0;
			line.hidden = true;

		}

	}

	return {
		open, hit, store, buildRamp, prepare,
		// What stops a car inside a building, for its rays: none of it for one with the ram, that breaks it as it meets it.
		held: () => heaps.map( heap => heap.mesh ),
		// Before the driver measures the car: it goes by the car's own size.
		takeOff,
		get fitting() { return fitting.group; },
		get holes() { return holeCount(); },
		get ramps() { return ramps.length; },
		update( camera, dt = 0 ) {

			// Another city: as it was built, and no ramps.
			if ( of !== city() ) {

				of = city();
				clearHoles();
				heaps.slice().forEach( clearHeap );
				insides?.clear();
				ramps.splice( 0 ).forEach( clearRamp );

			}

			dress();
			runLoan( dt );
			readyWalls();
			slowIn();
			holdUp( dt );
			showHoles( camera.position );
			tell( performance.now() );

		},
	};

}
