import {
	BufferGeometry,
	CanvasTexture,
	ConeGeometry,
	CylinderGeometry,
	DoubleSide,
	Float32BufferAttribute,
	Group,
	InstancedMesh,
	Matrix4,
	Mesh,
	MeshBasicMaterial,
	MeshStandardMaterial,
	Object3D,
	SRGBColorSpace,
} from 'three';
import './arenas.css';
import { getArena, postArena } from './api.js';
import { ARENAS, DRIFT, GATE_REACH, MAX_SECONDS, OFF_COURSE, arenaOf, conesOf, driftScore, jumpPoints, latLonOf, localOf, nearest, pointAt, scoreText, startOf, trackOf } from './arena-rules.js';
import { placeOn } from './world-hardware.js';
import { WORLDS } from './worlds.js';

// Planet courses (docs/world-drive.md, "Planet courses"; arena-rules.js has the courses and their
// scoring): the drift and jump courses on Mars, the Moon and Enceladus. Each is built on its world's
// ground once the car is within NEAR m of it (cones along its edges, numbered gates, a jump course's
// ramps and bullseyes) and let go past FAR. Driving through its start gate starts a run: the HUD
// keeps the score as it's driven, gates must be gone through in order, and through the finish its
// score goes on the course's all-time board (worker/drive/arenas.js) under the leaderboard name.
// While the car is on a course its physics are the course's own (arena-rules.js's `surface`, which
// main.js hands the Driver), and in a run there are no upgrades or buffs, as in the challenges.
//
// The ramps are colliders (main.js adds them to what the Driver raycasts), so they're driven up and
// launch the car as any slope does; the cones aren't: one hit is seen by how near the car comes,
// and it's knocked over.

const NEAR = 3500;
const FAR = 5000;
// The start's hint shows within HINT m of the start gate.
const HINT = 160;
const CONE_HIT = 1.7;
const RAMP_WIDTH = 10;
const COLOURS = { mars: 0xff7a1a, moon: 0xffd23f, enceladus: 0x5fe3ff };
const NEXT = 0x46ff9a;
const LATER = 0xdfe6f0;
const PASSED = 0x2c6b4a;
const _zero = new Matrix4().makeScale( 0, 0, 0 );
const dummy = new Object3D();

// app: bodyOf( id ), driver, root (#drive-ui), player(), pickName( name, say ), visit(), vehicle()
// (the ride's id), busy() (a challenge's run going: no course run starts), worker (there's one to
// post to), onGo( place ) (a drop-in at a course's start), toast( text, ms ), stats.
export function createArenas( { bodyOf, driver, root, player, pickName, visit, vehicle, busy = () => false, worker = true, onGo, toast = () => {}, stats = null } ) {

	let world = null;
	// The course built near the car: { arena, track, body, group, cones, coneInstances, gates, pads }.
	let built = null;
	// The run going: { arena, track, clock, gate, s, index, prevS, score (drift), jumps, ... }.
	let run = null;
	let lastResult = null;
	const colliders = new Group();
	colliders.name = 'arena-colliders';
	// Where the car is in the course's frame (m east and north of its anchor), this frame.
	const lastXY = { x: 0, y: 0 };
	const hud = makeHud( root );

	function setWorld( id ) {

		if ( id === world ) return;
		if ( run ) end( null );
		drop();
		world = id;

	}

	// The course nearest the car on this world, if one's within `within` m: { arena, x, y, d }.
	function courseNear( car, within ) {

		for ( const arena of ARENAS ) {

			if ( arena.world !== world ) continue;
			const { x, y } = localOf( arena, WORLDS[ world ].radius, car.lat, car.lon );
			const d = Math.hypot( x, y );
			if ( d < within ) return { arena, x, y, d };

		}
		return null;

	}

	// Every frame: car { lat, lon, above } while driving on the world (else null); paused: the drive's
	// paused (a run waits).
	function update( dt, car, { paused = false } = {} ) {

		if ( paused ) return;
		if ( ! car ) {

			if ( run ) end( null, 'Run ended' );
			hud.hint( null );
			return;

		}
		const near = courseNear( car, built ? FAR : NEAR );
		if ( ! near ) {

			if ( built ) drop();
			if ( run ) end( null, 'Run ended: you left the course' );
			hud.hint( null );
			return;

		}
		const body = bodyOf( world );
		if ( body?.heightAt( near.arena.anchor.lat, near.arena.anchor.lon ) == null ) return;
		if ( ! built || built.arena !== near.arena ) build( body, near.arena );
		const { x, y } = near;
		lastXY.x = x;
		lastXY.y = y;
		if ( run ) step( dt, x, y );
		else idle( x, y );

	}

	// Not in a run: the start's hint near it, and a run started going through its line.
	function idle( x, y ) {

		const { arena, track } = built;
		const first = pointAt( track.samples, 0 );
		const r = first.heading * Math.PI / 180;
		const [ fx, fy ] = [ Math.sin( r ), Math.cos( r ) ];
		const along = ( x - first.x ) * fx + ( y - first.y ) * fy;
		const across = Math.abs( ( x - first.x ) * fy - ( y - first.y ) * fx );
		const d = Math.hypot( x - first.x, y - first.y );
		if ( d < HINT ) hud.hint( arena, bestOf( arena.id ) );
		else hud.hint( null );
		const wasBehind = built.behind;
		built.behind = along < 0 && along > - 60 && across < arena.width / 2 + 4;
		if ( wasBehind && along >= 0 && across < arena.width / 2 + 4 && canRun() ) start();

	}

	function canRun() {

		return driver.active && ! driver.flying && ! driver.aircraft?.on && ! busy();

	}

	function start() {

		const { arena, track } = built;
		run = {
			arena, track, clock: 0, gate: 0, s: 0, index: 0, edge: false,
			drift: arena.kind === 'drift' ? driftScore() : null,
			jumps: track.ramps.map( () => null ), jump: null, total: 0, wasGrounded: !! driver.grounded,
		};
		hud.hint( null );
		hud.start( arena, track );
		paintGates( 0 );
		stats?.add?.( 'arena', `start:${ arena.id }` );
		resetCones();

	}

	// A frame of the run: where it is on the track, its gates, its score, and how it ends.
	function step( dt, x, y ) {

		if ( ! driver.active || driver.flying || driver.aircraft?.on ) return end( null, 'Run ended' );
		const { arena, track } = run;
		run.clock += dt;
		const at = nearest( track, x, y, run.index );
		if ( ! at ) return;
		const prevS = run.s;
		run.index = at.index;
		run.s = at.s;
		if ( Math.abs( at.offset ) > OFF_COURSE ) return end( null, 'Off course: the run\'s over' );
		if ( run.clock > MAX_SECONDS ) return end( null, 'Out of time' );

		// Gates, in order.
		const gates = track.gates;
		if ( run.gate < gates.length ) {

			const g = gates[ run.gate ];
			if ( at.s >= g && at.s < g + GATE_REACH * 3 && Math.abs( at.offset ) < arena.width / 2 + 6 ) {

				run.gate ++;
				paintGates( run.gate );
				hud.flash( `Gate ${ run.gate }/${ gates.length }` );

			} else if ( at.s > g + GATE_REACH * 3 + 40 && ! ( track.closed && at.s > track.length - 80 ) ) return end( null, `Missed gate ${ run.gate + 1 }` );

		}

		// The score.
		if ( run.drift ) driftStep( dt, at );
		else jumpStep( at, x, y );

		// The finish: a loop's start line again, a line's end.
		const done = run.gate >= gates.length && ( track.closed ? prevS > track.length - 80 && at.s < 60 : at.s >= track.length - 6 );
		if ( done ) return end( finish() );
		hud.tick( run );

	}

	function driftStep( dt, at ) {

		const { arena } = run;
		const wide = Math.abs( ( ( ( driver.heading ?? 0 ) - ( driver.course ?? driver.heading ?? 0 ) ) % 360 + 540 ) % 360 - 180 );
		const score = run.drift;
		score.step( dt, { speed: driver.speed ?? 0, angle: wide, grounded: !! driver.grounded } );
		const out = Math.abs( at.offset ) > arena.width / 2 + DRIFT.edge;
		if ( out && ! run.edge ) score.offTrack();
		run.edge = out;
		// Cones near the car.
		for ( const cone of built.cones ) {

			if ( cone.down || Math.abs( cone.s - at.s ) > 12 ) continue;
			if ( Math.hypot( cone.x - lastXY.x, cone.y - lastXY.y ) < CONE_HIT ) knock( cone );

		}
		for ( const said of score.state.said.splice( 0 ) ) {

			if ( said.what === 'bank' ) hud.pop( `+${ scoreText( said.points ) }${ said.mult > 1 ? ` ×${ said.mult }` : '' }`, 'bank' );
			else if ( said.what === 'lost' ) hud.pop( said.why, 'lost' );
			else if ( said.what === 'chain' ) hud.pop( `×${ said.mult }`, 'chain' );

		}
		run.total = score.state.total;

	}

	function knock( cone ) {

		cone.down = true;
		built.coneMesh.setMatrixAt( cone.i, _zero );
		built.coneMesh.instanceMatrix.needsUpdate = true;
		run.drift?.cone();

	}

	function resetCones() {

		if ( ! built ) return;
		for ( const cone of built.cones ) {

			if ( ! cone.down ) continue;
			cone.down = false;
			built.coneMesh.setMatrixAt( cone.i, cone.matrix );

		}
		built.coneMesh.instanceMatrix.needsUpdate = true;

	}

	function jumpStep( at, x, y ) {

		const grounded = !! driver.grounded && ! driver.air;
		const { track } = run;
		if ( run.wasGrounded && ! grounded ) {

			// Off the ground: off a ramp (from its foot to a little past its lip), or a bump.
			const i = track.ramps.findIndex( ( ramp, k ) => ! run.jumps[ k ] && at.s > ramp.at - ramp.length / 2 - 6 && at.s < ramp.lip + 15 && Math.abs( at.offset ) < RAMP_WIDTH / 2 + 3 );
			run.jump = i < 0 ? null : { i, t0: run.clock, score0: driver.score ?? 0, wipe: false };

		}
		if ( run.jump && driver.air?.wipeout ) run.jump.wipe = true;
		if ( ! run.wasGrounded && grounded && run.jump ) {

			const { i, t0, score0, wipe } = run.jump;
			const ramp = track.ramps[ i ];
			const miss = Math.hypot( x - ramp.pad.x, y - ramp.pad.y );
			const air = run.clock - t0;
			const stunts = Math.max( 0, ( driver.score ?? 0 ) - score0 );
			const got = jumpPoints( { air, miss: miss < 60 ? miss : null, stunts, wipeout: wipe } );
			run.jumps[ i ] = { ...got, air, miss };
			run.total += got.points;
			const ring = got.ring === 0 ? 'Bullseye! ' : got.ring === 1 ? 'Inner ring ' : got.ring === 2 ? 'Outer ring ' : '';
			hud.pop( wipe ? 'Wipeout: no points' : `${ ring }+${ scoreText( got.points ) } · ${ air.toFixed( 1 ) } s air`, wipe ? 'lost' : got.ring === 0 ? 'chain' : 'bank' );
			paintPad( i, got.ring );
			run.jump = null;

		}
		run.wasGrounded = grounded;

	}

	function finish() {

		const total = run.drift ? run.drift.finish() : run.total;
		return { arena: run.arena, score: Math.round( total / 10 ) * 10, seconds: run.clock, gates: run.track.gates.length, jumps: run.jumps };

	}

	// The run's over: `result` a finished run's (posted), or null (given up, `why`).
	function end( result, why = '' ) {

		const was = run;
		run = null;
		hud.stop();
		paintGates( - 1 );
		if ( ! result ) {

			if ( was && why ) toast( why, 3500 );
			return;

		}
		stats?.add?.( 'arena', `finish:${ result.arena.id }` );
		lastResult = result;
		keepBest( result.arena.id, result.score );
		hud.result( result, { post: () => post( result ), again: () => again( result.arena ), board: () => showBoard( result.arena ), pickName } );
		post( result );

	}

	async function post( result ) {

		const me = player();
		if ( ! worker || ! me || result.score < 10 ) {

			hud.posted( result, null, ! me && worker && result.score >= 10 ? 'name' : null );
			return;

		}
		hud.posted( result, null, 'posting' );
		const answer = await postArena( { id: me.id, secret: me.secret, visit: visit(), course: result.arena.id, score: result.score, seconds: Math.round( result.seconds * 100 ) / 100, gates: result.gates, vehicle: vehicle() } );
		if ( lastResult !== result ) return;
		if ( answer.ok ) hud.posted( result, answer.body, null );
		else hud.posted( result, null, answer.status === 429 ? 'wait' : 'failed' );

	}

	function again( arena ) {

		hud.closeResult();
		const at = startOf( arena );
		const [ lat, lon ] = latLonOf( arena, WORLDS[ arena.world ].radius, at.x, at.y );
		onGo?.( { world: arena.world, lat, lon, heading: at.heading, name: arena.name, region: `${ arena.place } · ${ WORLDS[ arena.world ].name }`, arena: arena.id } );

	}

	// --- building it ---

	function build( body, arena ) {

		drop();
		const track = trackOf( arena );
		const radius = WORLDS[ arena.world ].radius;
		const group = new Group();
		group.name = `arena-${ arena.id }`;
		const colour = COLOURS[ arena.world ] ?? 0xffffff;
		const place = ( object, x, y, heading, lift = 0 ) => {

			const [ lat, lon ] = latLonOf( arena, radius, x, y );
			placeOn( body, object, lat, lon, heading, lift );

		};

		// Cones.
		const list = conesOf( arena );
		const coneGeo = new ConeGeometry( 0.42, 1, 10 ).translate( 0, 0.5, 0 );
		const coneMat = new MeshStandardMaterial( { color: colour, emissive: colour, emissiveIntensity: 0.55, roughness: 0.6 } );
		const coneMesh = new InstancedMesh( coneGeo, coneMat, list.length );
		coneMesh.name = 'arena-cones';
		const cones = list.map( ( cone, i ) => {

			place( dummy, cone.x, cone.y, 0, - 0.05 );
			const matrix = dummy.matrix.clone();
			coneMesh.setMatrixAt( i, matrix );
			return { ...cone, i, matrix, down: false };

		} );
		coneMesh.instanceMatrix.needsUpdate = true;
		coneMesh.computeBoundingSphere();
		group.add( coneMesh );

		// Gates: the start (a loop's finish too), each numbered one, a line's finish.
		const gates = [];
		const gateAt = ( s, label, checker ) => {

			const p = pointAt( track.samples, Math.min( s, track.length - 0.5 ) );
			const gate = makeGate( arena.width + 2, label, checker );
			place( gate.group, p.x, p.y, p.heading, - 0.1 );
			group.add( gate.group );
			return gate;

		};
		const startGate = gateAt( 0, track.closed ? 'START · FINISH' : 'START', true );
		track.gates.forEach( ( s, i ) => gates.push( gateAt( s, String( i + 1 ), false ) ) );
		const finishGate = track.closed ? null : gateAt( track.length - 6, 'FINISH', true );

		// Ramps and their bullseyes.
		const pads = [];
		const ramps = new Group();
		ramps.name = 'arena-ramps';
		for ( const ramp of track.ramps ) {

			const mesh = makeRamp( RAMP_WIDTH, ramp.length, ramp.rise );
			place( mesh, ramp.x, ramp.y, ramp.heading, - 0.15 );
			ramps.add( mesh );
			const sign = makeSign( `${ ramp.speed } km/h`, 'for the bullseye' );
			const r = ramp.heading * Math.PI / 180;
			place( sign, ramp.x - Math.cos( r ) * ( RAMP_WIDTH / 2 + 4 ), ramp.y + Math.sin( r ) * ( RAMP_WIDTH / 2 + 4 ), ramp.heading, 0 );
			group.add( sign );
			const pad = makePad( arena, radius, body, ramp.pad );
			group.add( pad.group );
			pads.push( pad );

		}
		group.add( ramps );
		colliders.add( ramps );

		body.group.add( group );
		body.group.add( colliders );
		built = { arena, track, body, group, coneMesh, cones, gates, startGate, finishGate, pads, ramps, behind: false };
		paintGates( - 1 );

	}

	function drop() {

		if ( ! built ) return;
		built.group.removeFromParent();
		built.group.traverse( child => {

			child.geometry?.dispose();
			child.material?.map?.dispose();
			child.material?.dispose?.();

		} );
		colliders.clear();
		colliders.removeFromParent();
		built = null;

	}

	// The gates' colours: passed, the next, later; -1: none in a run (all as later).
	function paintGates( next ) {

		if ( ! built ) return;
		built.gates.forEach( ( gate, i ) => gate.paint( next < 0 ? LATER : i < next ? PASSED : i === next ? NEXT : LATER ) );
		const finishing = next >= built.gates.length;
		built.startGate.paint( next < 0 || finishing ? NEXT : LATER );
		built.finishGate?.paint( finishing ? NEXT : LATER );
		if ( next < 0 ) built.pads.forEach( pad => pad.paint( null ) );

	}

	function paintPad( i, ring ) {

		built?.pads[ i ]?.paint( ring );

	}

	// --- the course list and boards, in the Challenges dialog ---

	let section = null;
	function attach( dialog ) {

		if ( ! dialog || ! worker ) return;
		if ( ! section || ! dialog.contains( section ) ) {

			section = document.createElement( 'section' );
			section.className = 'ar-courses';
			section.setAttribute( 'aria-label', 'Planet courses' );
			// After the list, as the last of its Courses (challenges.js's render).
			const list = dialog.querySelector( '.ch-list' );
			list.after( section );
			// Out of the way while a challenge's board is up.
			const board = dialog.querySelector( '.ch-board' );
			if ( board ) new MutationObserver( () => { section.hidden = ! board.hidden; } ).observe( board, { attributes: true, attributeFilter: [ 'hidden' ] } );

		}
		showList();

	}

	async function showList() {

		if ( ! section ) return;
		section.innerHTML = `<h3 class="ar-title">Planet courses</h3><p class="ar-intro">Scored on style, not time: slide the drifts, fly the jumps, in each world's own gravity.</p><div class="ar-cards">${ ARENAS.map( cardHtml ).join( '' ) }</div>`;
		section.querySelectorAll( '[data-go]' ).forEach( button => button.addEventListener( 'click', () => {

			button.closest( 'dialog' )?.close();
			again( arenaOf( button.dataset.go ) );

		} ) );
		section.querySelectorAll( '[data-board]' ).forEach( button => button.addEventListener( 'click', () => showBoard( arenaOf( button.dataset.board ) ) ) );
		const answer = await getArena( { id: player()?.id ?? null } );
		if ( ! answer.ok || ! section ) return;
		for ( const course of answer.body.courses ?? [] ) {

			const top = section.querySelector( `[data-course="${ course.id }"] .ar-top` );
			if ( ! top ) continue;
			top.innerHTML = course.top.length ? course.top.map( row => `<li><b>${ row.rank }.</b> ${ escape( row.name ) }${ row.supporter ? ' ⭐' : '' } <span>${ scoreText( row.score ) }</span></li>` ).join( '' ) : '<li class="ar-empty">No scores yet: be the first.</li>';
			const mine = section.querySelector( `[data-course="${ course.id }"] .ar-mine` );
			if ( mine ) mine.textContent = course.me ? `Your best: ${ scoreText( course.me.score ) } (#${ course.me.rank } of ${ course.total })` : course.total ? `${ course.total } on the board` : '';

		}

	}

	async function showBoard( arena ) {

		if ( ! section ) {

			// From a run's result card, with Challenges not opened yet: the card says it instead.
			hud.board( arena, await getArena( { course: arena.id, id: player()?.id ?? null } ) );
			return;

		}
		section.innerHTML = `<button type="button" class="link ar-back">&lsaquo; All courses</button><h3 class="ar-title">${ escape( arena.name ) }</h3><p class="ar-intro">${ escape( arena.place )}, ${ WORLDS[ arena.world ].name } · all-time best scores</p><ol class="ar-rows"><li class="ar-empty">Loading…</li></ol><p class="ar-mine"></p>`;
		section.querySelector( '.ar-back' ).addEventListener( 'click', showList );
		const answer = await getArena( { course: arena.id, id: player()?.id ?? null } );
		if ( ! section ) return;
		const rows = section.querySelector( '.ar-rows' );
		if ( ! rows ) return;
		rows.innerHTML = answer.ok ? boardRows( answer.body ) : '<li class="ar-empty">The board didn\'t load. Try again in a moment.</li>';
		const me = answer.ok ? answer.body.me : null;
		section.querySelector( '.ar-mine' ).textContent = me ? `You: #${ me.rank } of ${ answer.body.total }, ${ scoreText( me.score ) }` : '';

	}

	return {
		setWorld,
		update,
		colliders,
		attach,
		// Whether a run's going (main.js: no upgrades, buffs, realistic driving or real physics then).
		get running() {

			return !! run;

		},
		// The course's physics while the car's on it (arena-rules.js's `surface`), else null (the
		// world's own).
		surface() {

			return built?.arena.surface ?? null;

		},
		// A drop-in somewhere else (main.js): a run going ends.
		dropping() {

			if ( run ) end( null );

		},
		// The tests: what's built and the run.
		get state() {

			return {
				built: built && { id: built.arena.id, cones: built.cones.length, gates: built.gates.length, ramps: built.track.ramps.length },
				run: run && { id: run.arena.id, gate: run.gate, total: run.drift ? run.drift.state.total : run.total, slide: run.drift?.state.slide ?? 0, s: run.s, clock: run.clock, jumps: run.jumps },
				last: lastResult && { id: lastResult.arena.id, score: lastResult.score, seconds: lastResult.seconds, jumps: lastResult.jumps },
			};

		},
	};

	function cardHtml( arena ) {

		const kind = arena.kind === 'drift' ? 'Drift' : 'Jumps';
		const g = ( WORLDS[ arena.world ].gravity * 9.81 ).toFixed( arena.world === 'enceladus' ? 2 : 1 );
		const physics = arena.surface ? `${ Math.round( arena.surface.grip * 100 ) }% of the Earth's grip` : `${ g } m/s² gravity`;
		return `<article class="ar-card" data-course="${ arena.id }" data-world="${ arena.world }">
			<header><span class="ar-kind">${ kind }</span><span class="ar-world">${ WORLDS[ arena.world ].name }${ arena.pass ? ' · Supporter Pass' : '' }</span></header>
			<h4>${ escape( arena.name ) }</h4>
			<p class="ar-blurb">${ escape( arena.blurb ) }</p>
			<p class="ar-physics">${ physics }</p>
			<ol class="ar-top"><li class="ar-empty">Loading…</li></ol>
			<p class="ar-mine"></p>
			<div class="ar-buttons"><button type="button" class="primary small" data-go="${ arena.id }">Go</button><button type="button" class="small" data-board="${ arena.id }">Board</button></div>
		</article>`;

	}

}

// --- this browser's bests (for the start's hint) ---

const BESTS = 'world-drive.arena-bests';
function bestOf( id ) {

	try {

		return JSON.parse( localStorage.getItem( BESTS ) ?? '{}' )[ id ] ?? 0;

	} catch {

		return 0;

	}

}
function keepBest( id, score ) {

	try {

		const all = JSON.parse( localStorage.getItem( BESTS ) ?? '{}' );
		if ( score > ( all[ id ] ?? 0 ) ) all[ id ] = score;
		localStorage.setItem( BESTS, JSON.stringify( all ) );

	} catch {

		// (No storage: no hint of it.)

	}

}

function boardRows( body ) {

	if ( ! body.rows?.length ) return '<li class="ar-empty">No scores yet: be the first.</li>';
	return body.rows.map( row => `<li${ body.me && row.rank === body.me.rank && row.name === body.me.name ? ' class="ar-me"' : '' }><b>${ row.rank }.</b> ${ escape( row.name ) }${ row.supporter ? ' ⭐' : '' } <span>${ scoreText( row.score ) }</span><small>${ row.date }</small></li>` ).join( '' );

}

function escape( text ) {

	return String( text ).replace( /[&<>"']/g, c => ( { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', '\'': '&#39;' } )[ c ] );

}

// --- the course's pieces ---

// A gate: two posts and a banner over the track, `width` m apart, its label on the banner both ways;
// paint( colour ) colours its posts and banner's frame.
function makeGate( width, label, checker ) {

	const group = new Group();
	group.name = `arena-gate-${ label }`;
	const frame = new MeshStandardMaterial( { color: LATER, emissive: LATER, emissiveIntensity: 0.4 } );
	const post = new CylinderGeometry( 0.3, 0.35, 7, 10 ).translate( 0, 3.5, 0 );
	for ( const side of [ - 1, 1 ] ) {

		const mesh = new Mesh( post, frame );
		mesh.position.x = side * width / 2;
		group.add( mesh );

	}
	const canvas = document.createElement( 'canvas' );
	canvas.width = 512;
	canvas.height = 64;
	const c = canvas.getContext( '2d' );
	if ( checker ) {

		for ( let i = 0; i < 32; i ++ ) for ( let j = 0; j < 4; j ++ ) {

			c.fillStyle = ( i + j ) % 2 ? '#111' : '#f4f4f4';
			c.fillRect( i * 16, j * 16, 16, 16 );

		}
		c.fillStyle = 'rgba( 0, 0, 0, 0.55 )';
		c.fillRect( 96, 8, 320, 48 );

	} else {

		c.fillStyle = '#0b1322';
		c.fillRect( 0, 0, 512, 64 );

	}
	c.fillStyle = '#fff';
	c.font = 'bold 40px system-ui, sans-serif';
	c.textAlign = 'center';
	c.textBaseline = 'middle';
	c.fillText( label, 256, 34 );
	const map = new CanvasTexture( canvas );
	map.colorSpace = SRGBColorSpace;
	const banner = new Mesh( new BufferGeometry(), new MeshBasicMaterial( { map, side: DoubleSide, toneMapped: false } ) );
	banner.geometry = planeGeometry( width, 1.6 );
	banner.position.y = 6.2;
	group.add( banner );
	const bar = new Mesh( new CylinderGeometry( 0.18, 0.18, width, 8 ).rotateZ( Math.PI / 2 ), frame );
	bar.position.y = 7.1;
	group.add( bar );
	return {
		group,
		paint( colour ) {

			frame.color.setHex( colour );
			frame.emissive.setHex( colour );
			frame.emissiveIntensity = colour === NEXT ? 1 : 0.35;

		},
	};

}

function planeGeometry( w, h ) {

	const geometry = new BufferGeometry();
	geometry.setAttribute( 'position', new Float32BufferAttribute( [ - w / 2, - h / 2, 0, w / 2, - h / 2, 0, w / 2, h / 2, 0, - w / 2, h / 2, 0 ], 3 ) );
	geometry.setAttribute( 'uv', new Float32BufferAttribute( [ 0, 0, 1, 0, 1, 1, 0, 1 ], 2 ) );
	geometry.setIndex( [ 0, 1, 2, 0, 2, 3 ] );
	geometry.computeVertexNormals();
	return geometry;

}

// A ramp: a wedge `width` wide and `length` long rising `rise` m toward its lip (forward is −z, as
// placeOn turns it), down into the ground SKIRT m under its foot and lip so no gap shows on uneven
// ground. Its slope is striped yellow and black, pointing up it.
const SKIRT = 3;
function makeRamp( width, length, rise ) {

	const [ w, l, h, b ] = [ width / 2, length / 2, rise, - SKIRT ];
	const A = [ - w, 0, l ], B = [ w, 0, l ], C = [ w, h, - l ], D = [ - w, h, - l ];
	const E = [ - w, b, l ], F = [ w, b, l ], G = [ w, b, - l ], H = [ - w, b, - l ];
	const faces = [
		// The slope (its uv along it), then the lip's face, the foot's, the sides.
		[ A, B, C, D, true ], [ D, C, G, H ], [ F, B, A, E ], [ E, A, D, H ], [ B, F, G, C ],
	];
	const position = [];
	const uv = [];
	for ( const [ p, q, r, s, slope ] of faces ) {

		position.push( ...p, ...q, ...r, ...p, ...r, ...s );
		uv.push( ...( slope ? [ 0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1 ] : Array( 12 ).fill( 0.02 ) ) );

	}
	const geometry = new BufferGeometry();
	geometry.setAttribute( 'position', new Float32BufferAttribute( position, 3 ) );
	geometry.setAttribute( 'uv', new Float32BufferAttribute( uv, 2 ) );
	geometry.computeVertexNormals();
	const canvas = document.createElement( 'canvas' );
	canvas.width = 128;
	canvas.height = 256;
	const c = canvas.getContext( '2d' );
	c.fillStyle = '#1a1a1a';
	c.fillRect( 0, 0, 128, 256 );
	c.fillStyle = '#ffd23f';
	for ( let y = - 64; y < 256; y += 64 ) {

		c.beginPath();
		c.moveTo( 0, y + 48 );
		c.lineTo( 64, y );
		c.lineTo( 128, y + 48 );
		c.lineTo( 128, y + 72 );
		c.lineTo( 64, y + 24 );
		c.lineTo( 0, y + 72 );
		c.fill();

	}
	const map = new CanvasTexture( canvas );
	map.colorSpace = SRGBColorSpace;
	const mesh = new Mesh( geometry, new MeshStandardMaterial( { map, roughness: 0.7, emissive: 0x332a00, emissiveIntensity: 0.6 } ) );
	mesh.name = 'arena-ramp';
	return mesh;

}

// A sign beside a ramp: what speed to take it at.
function makeSign( big, small ) {

	const group = new Group();
	const canvas = document.createElement( 'canvas' );
	canvas.width = 256;
	canvas.height = 128;
	const c = canvas.getContext( '2d' );
	c.fillStyle = '#0b1322';
	c.fillRect( 0, 0, 256, 128 );
	c.strokeStyle = '#ffd23f';
	c.lineWidth = 8;
	c.strokeRect( 4, 4, 248, 120 );
	c.fillStyle = '#ffd23f';
	c.textAlign = 'center';
	c.font = 'bold 52px system-ui, sans-serif';
	c.fillText( big, 128, 66 );
	c.fillStyle = '#fff';
	c.font = '24px system-ui, sans-serif';
	c.fillText( small, 128, 104 );
	const map = new CanvasTexture( canvas );
	map.colorSpace = SRGBColorSpace;
	const board = new Mesh( planeGeometry( 4, 2 ), new MeshBasicMaterial( { map, side: DoubleSide, toneMapped: false } ) );
	board.position.y = 3.2;
	group.add( board );
	const pole = new Mesh( new CylinderGeometry( 0.12, 0.12, 2.2, 8 ).translate( 0, 1.1, 0 ), new MeshStandardMaterial( { color: 0x999999 } ) );
	group.add( pole );
	return group;

}

// A bullseye: rings laid over the ground's own bumps (each point lifted to the ground under it),
// and a beam of light up from its middle to aim at from the ramp. paint( ring ): the ring landed in
// lit (null: none).
function makePad( arena, radius, body, pad ) {

	const group = new Group();
	group.name = 'arena-pad';
	const [ lat0, lon0 ] = latLonOf( arena, radius, pad.x, pad.y );
	placeOn( body, group, lat0, lon0, 0, 0 );
	const h0 = body.heightAt( lat0, lon0 ) ?? 0;
	const bands = [ [ 0, 8, 0xffd23f ], [ 8, 18, 0xf4f7fb ], [ 18, 32, 0x3ec1ff ] ];
	const materials = bands.map( ( [ , , colour ] ) => new MeshBasicMaterial( { color: colour, transparent: true, opacity: 0.55, depthWrite: false, toneMapped: false } ) );
	bands.forEach( ( [ inner, outer ], k ) => {

		const segments = 64;
		const steps = Math.max( 1, Math.round( ( outer - inner ) / 3 ) );
		const position = [];
		const index = [];
		for ( let j = 0; j <= steps; j ++ ) {

			const r = inner + ( outer - inner ) * j / steps;
			for ( let i = 0; i <= segments; i ++ ) {

				const a = i / segments * Math.PI * 2;
				const [ x, z ] = [ Math.cos( a ) * r, Math.sin( a ) * r ];
				// (The group's x is east and z south: placeOn, heading 0.)
				const [ lat, lon ] = latLonOf( arena, radius, pad.x + x, pad.y - z );
				position.push( x, ( body.heightAt( lat, lon ) ?? h0 ) - h0 + 0.18, z );

			}

		}
		for ( let j = 0; j < steps; j ++ ) for ( let i = 0; i < segments; i ++ ) {

			const a = j * ( segments + 1 ) + i, b = a + segments + 1;
			index.push( a, b, a + 1, a + 1, b, b + 1 );

		}
		const geometry = new BufferGeometry();
		geometry.setAttribute( 'position', new Float32BufferAttribute( position, 3 ) );
		geometry.setIndex( index );
		const mesh = new Mesh( geometry, materials[ k ] );
		mesh.renderOrder = 2;
		group.add( mesh );

	} );
	const beam = new Mesh( new CylinderGeometry( 0.6, 0.6, 40, 12, 1, true ).translate( 0, 20, 0 ), new MeshBasicMaterial( { color: 0xffd23f, transparent: true, opacity: 0.25, depthWrite: false, side: DoubleSide, toneMapped: false } ) );
	group.add( beam );
	return {
		group,
		paint( ring ) {

			materials.forEach( ( material, k ) => { material.opacity = ring === null ? 0.55 : k === ring ? 0.95 : 0.3; } );

		},
	};

}

// --- the HUD ---

function makeHud( root ) {

	const box = document.createElement( 'div' );
	box.className = 'ar-hud';
	box.hidden = true;
	box.innerHTML = '<div class="ar-name"></div><div class="ar-score">0</div><div class="ar-slide"></div><div class="ar-meta"><span class="ar-gates"></span><span class="ar-clock">0:00.0</span></div>';
	const pops = document.createElement( 'div' );
	pops.className = 'ar-pops';
	pops.setAttribute( 'role', 'status' );
	const hint = document.createElement( 'div' );
	hint.className = 'ar-hint';
	hint.hidden = true;
	const card = document.createElement( 'div' );
	card.className = 'ar-result';
	card.hidden = true;
	card.setAttribute( 'role', 'dialog' );
	card.setAttribute( 'aria-label', 'Course result' );
	root.append( box, pops, hint, card );
	const $ = selector => box.querySelector( selector );
	let hinted = null;
	let shown = { score: - 1, slide: '', gates: '', clock: '' };
	let handlers = null;

	return {
		hint( arena, best = 0 ) {

			const key = arena ? `${ arena.id }:${ best }` : null;
			if ( key === hinted ) return;
			hinted = key;
			hint.hidden = ! arena;
			if ( ! arena ) return;
			hint.innerHTML = `<b>${ escape( arena.name ) }</b> · ${ arena.kind === 'drift' ? 'Drift course' : 'Jump course' }<br>Drive through the start gate to begin.${ best ? ` Your best: ${ scoreText( best ) }` : '' }`;

		},
		start( arena, track ) {

			card.hidden = true;
			box.hidden = false;
			box.dataset.kind = arena.kind;
			$( '.ar-name' ).textContent = arena.name;
			shown = { score: - 1, slide: '', gates: '', clock: '' };
			this.tick( { total: 0, gate: 0, clock: 0, track, drift: null, jumps: track.ramps.map( () => null ) } );
			document.body.classList.add( 'ar-running' );

		},
		tick( run ) {

			const total = run.drift ? run.drift.state.total : run.total;
			if ( total !== shown.score ) {

				shown.score = total;
				$( '.ar-score' ).textContent = scoreText( total );

			}
			let slide = '';
			if ( run.drift ) {

				const { slide: points, mult } = run.drift.state;
				slide = points > 0 ? `+${ scoreText( Math.round( points / 10 ) * 10 ) }${ mult > 1 ? ` ×${ mult }` : '' }` : '';

			} else {

				const done = run.jumps.filter( Boolean ).length;
				const next = run.track.ramps.find( ( ramp, i ) => ! run.jumps[ i ] && ramp.lip > ( run.s ?? 0 ) - 10 );
				slide = `Ramp ${ Math.min( done + 1, run.track.ramps.length ) }/${ run.track.ramps.length }${ next ? ` · ${ next.speed } km/h` : '' }`;

			}
			if ( slide !== shown.slide ) {

				shown.slide = slide;
				$( '.ar-slide' ).textContent = slide;

			}
			const gates = `Gate ${ run.gate }/${ run.track.gates.length }`;
			if ( gates !== shown.gates ) {

				shown.gates = gates;
				$( '.ar-gates' ).textContent = gates;

			}
			const clock = clockText( run.clock );
			if ( clock !== shown.clock ) {

				shown.clock = clock;
				$( '.ar-clock' ).textContent = clock;

			}

		},
		flash( text ) {

			this.pop( text, 'gate' );

		},
		pop( text, kind ) {

			const line = document.createElement( 'div' );
			line.className = `ar-pop ar-pop-${ kind }`;
			line.textContent = text;
			pops.append( line );
			while ( pops.children.length > 3 ) pops.firstChild.remove();
			setTimeout( () => line.remove(), 1800 );

		},
		stop() {

			box.hidden = true;
			document.body.classList.remove( 'ar-running' );

		},
		result( result, on ) {

			handlers = on;
			card.hidden = false;
			card.innerHTML = `<h3>${ escape( result.arena.name ) }</h3><p class="ar-big">${ scoreText( result.score ) }</p><p class="ar-sub">${ clockText( result.seconds ) }${ result.jumps.some( Boolean ) ? ` · ${ result.jumps.filter( jump => jump?.ring === 0 ).length } bullseye${ result.jumps.filter( jump => jump?.ring === 0 ).length === 1 ? '' : 's' }` : '' }</p><p class="ar-status" role="status"></p><form class="ar-name-form" hidden><label>Leaderboard name <input name="name" maxlength="16" autocomplete="nickname" required></label><button type="submit" class="primary small">Post it</button></form><div class="ar-buttons"><button type="button" class="primary small ar-again">Run it again</button><button type="button" class="small ar-board">Board</button><button type="button" class="small ar-close">Close</button></div><ol class="ar-rows" hidden></ol>`;
			card.querySelector( '.ar-again' ).addEventListener( 'click', () => handlers.again() );
			card.querySelector( '.ar-board' ).addEventListener( 'click', () => handlers.board() );
			card.querySelector( '.ar-close' ).addEventListener( 'click', () => this.closeResult() );
			card.querySelector( '.ar-name-form' ).addEventListener( 'submit', async e => {

				e.preventDefault();
				const status = card.querySelector( '.ar-status' );
				if ( await handlers.pickName?.( e.target.elements.name.value, text => status.textContent = text ) ) handlers.post();

			} );

		},
		posted( result, answer, state ) {

			const status = card.querySelector( '.ar-status' );
			if ( ! status ) return;
			const form = card.querySelector( '.ar-name-form' );
			form.hidden = state !== 'name';
			status.textContent = answer?.owner ? `Would be #${ answer.rank } of ${ answer.total + 1 } (your own runs stay off the board)` : answer ? `${ answer.isNewBest ? 'New best! ' : '' }#${ answer.rank } of ${ answer.total } on the all-time board${ answer.isNewBest ? '' : ` (your best: ${ scoreText( answer.best ) })` }`
				: state === 'posting' ? 'Posting your score…'
					: state === 'name' ? 'Pick a leaderboard name to put this on the board.'
						: state === 'wait' ? 'Scores are going up too fast: the next one will.'
							: state === 'failed' ? 'Your score couldn\'t be posted.' : result.score < 10 ? 'No points this time: slide more, or land the jumps.' : '';

		},
		board( arena, answer ) {

			const rows = card.querySelector( '.ar-rows' );
			if ( ! rows ) return;
			rows.hidden = false;
			rows.innerHTML = answer.ok ? boardRows( answer.body ) : '<li class="ar-empty">The board didn\'t load.</li>';

		},
		closeResult() {

			card.hidden = true;

		},
	};

}

function clockText( seconds ) {

	const m = Math.floor( seconds / 60 );
	const s = seconds - m * 60;
	return `${ m }:${ s.toFixed( 1 ).padStart( 4, '0' ) }`;

}
