import { MathUtils, Matrix4, Raycaster, Vector2, Vector3 } from 'three';
import './colony.css';
import { cellMiddle, districtOf, openPlots, plotAt, offPlan, movable, farShown as farOpen, siteAt, supplyPay, surveyCost, buildMs, eventAt, wishNow, PLOTS, EXPLORE_PAY, GOALS, goalNow, goalKinds, opens, RESOURCES, TECHS, digCost, ZONES, suggestedZones, canPaint, BIOMES, AID, HQ, KINDS, QUARRY, REFUND, aidFrom, stuck, affords, placeCost, upgradeCost, jobText, homesOf, nextShip, buildBlock, cellAt, costText, kindOf, levelOf, onHQ, placeAt, rangeOf, ratesOf } from './colony-rules.js';
import { claimGoal, exploreDistrict, replanColony, restartColony, meetMartian, zoneCells, askAid, build, upgrade, colonyNow, loadNow, nowMs, onColonyChange, refreshColony, fill, remove, orderImport, sell } from './colony.js';
import { plotInfo, growStep, cellPreview, showPreview, placeInfo, placeStatus, sourcesInfo, waitText, lockedAt, market, nextStep, ordersBoard, rateText, shown, sold_, why } from './colony-panel.js';
import { growBoard, grown } from './colony-grow.js';
import { fillIcon } from './art-icons.js';

// Your Mars colony from above (docs/world-drive.md, "Your Mars colony"), the way a city builder is
// played: the drive paused, the camera up over the real colony, moved by dragging (or WASD), turned
// by a right-drag (or Q/E, or two fingers twisting) and zoomed by the wheel (or a pinch) toward
// where you point. A bar along the bottom has the buildings: pick one and its ghost follows the
// pointer over the grid, green where it fits and red where it doesn't; click to build. Click a
// building to see it and take it down. The stores (and Mars dollars), power and next step along the
// top; 💵 Market handles sales and imports.
//
// The 2D planner (colony-panel.js) is a button away; 🚗 Drive goes back to the car.

// Kept once the guide's been closed, so it opens by itself only the first time.
const GUIDE_SEEN = 'world-drive.colony-guide';

// How far the camera may be from what it looks at (m), how steep it may look (° down from level),
// and how far from the lander the middle may go (the quarry's in reach).
const NEAR = 28;
const FAR = 900;
const LOW = 22;
const STEEP = 88;
const REACH = 2400;
// A press that moves less than this (px) is a click.
const CLICK = 7;
// Turns (°/s), pans (shares of the distance a second), zooms (a share a second) by key.
const TURN = 70;
const PAN = 0.9;
const ZOOM = 1.6;

// camera: the scene's; canvas: the renderer's; colony3d: mars-colony.js's; player(): the leaderboard
// player; onDrive(): back to driving; openPlan(): the 2D planner; count( key ): a play stat;
// onBuilt(): something built or taken down.
export function createColonyView( { camera, canvas, colony3d, player, onDrive = () => {}, openPlan = () => {}, count = () => {}, onBuilt = () => {} } ) {

	let root = null;
	const labels = new Map();
	const bubbles = [];
	let welcomed = false;
	let projects = [];

	function welcome() {

		if ( welcomed || ! root.querySelector( '.cv-guide' ).hidden ) return;
		welcomed = true;
		const key = 'world-drive.siltbell.' + colonyNow().seed;
		try {

			if ( localStorage.getItem( key ) ) return;
			localStorage.setItem( key, '1' );

		} catch {}
		card( 'Meet the Siltbells!', 'These Martians follow your roads. Tap a bubble to share supplies for a gift and friendship. They love greenhouses and quiet homes. Each can ask again after 20 minutes.' );

	}

	function card( title, message, give, action ) {

		const box = element( 'dialog', 'cv-siltbell' );
		const close = element( 'button', '', give ? 'Later' : 'Got it' );
		close.onclick = () => box.close();
		box.onclose = () => box.remove();
		box.append( element( 'strong', '', title ), element( 'p', '', message ), close );
		if ( give ) {

			const button = element( 'button', 'primary', give );
			button.onclick = () => {

				box.close();
				action();

			};
			box.append( button );

		}
		root.append( box );
		box.showModal();

	}

	function visit( i ) {

		const need = colony3d.visitors()[ i ]?.need;
		if ( ! need || busy ) return;
		const colony = colonyNow();
		const { icon, resource, amount, cash, slot } = need;
		const message = `You have ${ Math.floor( colony.stock[ resource ] ) } ${ resource }. Gift +$${ cash } and +1 friendship. Greenhouses gain 5% at 5, 15 and 40 friendship.`;
		card( `${ icon } Siltbell · Martian friendship ${ colony.friendship }`, message, `Give ${ amount } ${ resource }`, async () => {

			if ( busy ) return;
			busy = true;
			const result = await meetMartian( player(), i, slot );
			busy = false;
			render();
			if ( ! result.ok ) return note( result.reason === 'gone' ? 'This request has expired.' : why( result.reason ) );
			const bonus = result.milestone ? ` · Greenhouses now grow +${ result.milestone }% forever!` : '';
			const after = colonyNow();
			const revealed = BIOMES.find( site => after.found.includes( site.id ) && ! colony.found.includes( site.id ) );
			const learned = TECHS.find( tech => after.techs.includes( tech.id ) && ! colony.techs.includes( tech.id ) );
			const reward = revealed?.name ?? learned?.name ?? ( after.friendship === 30 ? 'Trading post unlocked' : result.given ? '+500 terraforming' : '' );
			const toast = `+$${ result.cash } · Martian friendship ${ after.friendship }${ bonus }${ reward ? ' · ' + reward : '' }`;
			note( toast );
			setTimeout( () => {

				if ( root.querySelector( '.cv-note' ).textContent === toast ) note( '' );

			}, 6000 );

		} );

	}

	function showVisitors( anchor ) {

		const visitors = colony3d.visitors();
		while ( bubbles.length < visitors.length ) {

			const i = bubbles.length;
			const bubble = element( 'button', 'cv-need' );
			bubble.onclick = () => visit( i );
			root.prepend( bubble );
			bubbles.push( bubble );

		}
		bubbles.forEach( ( bubble, i ) => {

			const v = visitors[ i ];
			bubble.hidden = true;
			if ( ! v || view.dist > 210 || brush || picked ) return;
			const point = _at.copy( v.position );
			point.y += 3.4;
			anchor.localToWorld( point ).project( camera );
			if ( Math.abs( point.x ) > 0.9 || Math.abs( point.y ) > 0.65 || Math.abs( point.z ) > 1 ) return;
			welcome();
			if ( ! v.need ) return;
			bubble.hidden = false;
			if ( bubble.textContent !== v.need.icon ) {

				bubble.textContent = v.need.icon;
				bubble.title = 'Siltbell wants ' + v.need.resource;

			}
			bubble.style.left = ( 1 + point.x ) * 50 + '%';
			bubble.style.top = ( 1 - point.y ) * 50 + '%';

		} );

	}

	let found;
	let open = false;
	let brush = null;
	let picked = null;
	let chosen = null;
	let hover = null;
	let busy = false;
	let drawn = '';
	// The market ('sell'), Earth's orders ('orders') or the later chapters ('grow', colony-grow.js)
	// open in the info box, or null.
	let selling = null;
	let shop = null;
	const marketTab = {};
	// The store whose explainer is open in the info box (a store's chip tapped: 'cash', 'ore'…), or null.
	let explaining = null;
	// Every store along the top, not just the main ones (the ⋯ chip).
	let allChips = false;
	let timer = 0;
	// What the camera looks at (m east and north of the lander), its heading (° from north), its
	// steepness and distance; the distance eased toward `aim`.
	const view = { east: 0, north: -10, heading: 20, pitch: 50, dist: 150, aim: 150 };
	const keys = new Set();
	const pointers = new Map();
	let press = null;
	let pinch = null;
	const savedUp = new Vector3();
	const _up = new Vector3();
	const _at = new Vector3();
	const _from = new Vector3();
	const _inverse = new Matrix4();
	const ray = new Raycaster();
	const _ndc = new Vector2();

	function make() {

		root = document.createElement( 'div' );
		root.id = 'colony-view';
		root.hidden = true;
		root.innerHTML = `
			<div class="cv-top">
				<b class="cv-level"></b>
				<div class="cv-stores"></div>
				<button class="cv-store cv-power" data-res="power"></button>
			</div>
			<div class="cv-goal small" role="status" hidden></div>
			<p class="cv-next small" role="status"></p>
			<p class="cv-note small" role="status" hidden></p>
			<div class="cv-info small" hidden></div>
			<div class="cv-info cv-preview small" hidden></div>
			<div class="cv-bottom">
				<div class="cv-fix small" role="status" hidden></div>
				<div class="cv-news small" hidden></div>
				<div class="build-preview small"></div>
				<div class="cv-kinds" role="listbox" aria-label="Buildings"></div>
				<div class="cv-go">
					<button type="button" class="cv-aid" title="Earth's aid: enough to get going again when you're out of steel and dollars" hidden>🆘 Aid</button>
					<button type="button" class="cv-guide-open" title="How your colony works"><span class="hud-icon" data-hud-icon="help">❓</span></button>
					<button type="button" class="cv-orders" title="Earth's orders: send what they want for more than the market pays"><span class="hud-icon" data-hud-icon="orders">📋</span> Orders</button>
					<button type="button" class="cv-sell" title="Sell goods or import supplies from Earth"><span class="hud-icon" data-hud-icon="sell">💵</span> Market</button>
					<button type="button" class="cv-grow" title="Research, land, outposts, the spaceport and terraforming"><span class="hud-icon" data-hud-icon="grow">🔬</span> Grow</button>
					<button type="button" class="cv-home" title="Back over your lander"><span class="hud-icon" data-hud-icon="home">🏠</span></button>
					<button type="button" class="cv-quarry" title="Over to the quarry"><span class="hud-icon" data-hud-icon="quarry">⛏️</span></button>
					<button type="button" class="cv-plan" title="The flat plan"><span class="hud-icon" data-hud-icon="map">🗺️</span> Plan</button>
					<button type="button" class="cv-drive primary" title="Back to driving (Esc)"><span class="hud-icon" data-hud-icon="car">🚗</span> Drive</button>
				</div>
			</div>
			<div class="cv-guide" role="dialog" aria-labelledby="cv-guide-title" hidden>
				<h3 id="cv-guide-title">How your colony works</h3>
				<ol>
					<li><span class="chain">🎯</span><span><b>Follow the goal</b> at the top. It always says what to do next, and pays you for doing it.</span></li>
					<li><span class="chain">⭕ → 🏗️</span><span><b>Build</b> by tapping a ring on the ground, or a card along the bottom. Each building has its own spot.</span></li>
					<li><span class="chain">🪨 + 💧 → 🔩</span><span><b>Steel</b> builds everything. A smelter makes it from ore and water.</span></li>
					<li><span class="chain">🚗</span><span><b>Drive</b> out to smash rocks for ore and to find new places.</span></li>
				</ol>
				<p class="small">Tap any building, or anything along the top, to see what it does.</p>
				<button type="button" class="primary cv-guide-close">Got it</button>
			</div>
			<p class="cv-help small">Drag to move · right-drag to turn · wheel to zoom · WASD, Q/E, R/F</p>`;
		for ( const site of BIOMES ) {

			const label = element( 'button', '', '⛏️ ' + site.name );
			label.onclick = () => {

				const colony = colonyNow();
				if ( ! colony || busy ) return;
				if ( site.level > levelOf( colony ).n ) return card( site.name, `Mining opens at level ${ site.level }.` );
				const pit = colony.digs?.[ site.id ];
				const mk = pit?.mk ?? 0;
				const price = digCost( mk );
				const stock = pit ? `Mk ${ mk } · ${ Math.floor( pit.stock ) }/${ site.amount * 3 } stored. ` : '';
				const offer = price ? `${ mk ? 'Upgrade' : 'Stake' } Mk ${ mk + 1 } · ${ costText( price ) }` : '';
				card( site.name, stock + `Mk ${ Math.min( 3, mk + 1 ) } mines ${ site.amount * Math.min( 3, mk + 1 ) } ${ site.resource }/h. Drive over the rig for a crate of ${ site.amount }.`, offer, () => grow( 'outpost', 'dig-' + site.id ) );

			};
			label.hidden = true;
			label.style.cssText = 'position:absolute;transform:translate(-50%,-100%);pointer-events:auto;background:#382225;color:white;text-shadow:0 1px 4px black';
			labels.set( site, label );
			root.prepend( label );

		}
		document.body.append( root );
		root.querySelector( '.cv-drive' ).addEventListener( 'click', () => onDrive() );
		root.querySelector( '.cv-plan' ).addEventListener( 'click', () => openPlan() );
		for ( const which of [ 'sell', 'orders', 'grow' ] ) root.querySelector( `.cv-${ which }` ).addEventListener( 'click', () => {

			selling = selling === which ? null : which;
			if ( selling ) { brush = chosen = null; picked = null; explaining = null; }
			drawn = '';
			render();

		} );
		root.querySelector( '.cv-home' ).addEventListener( 'click', () => flyTo( 0, -10, 150 ) );
		// The guide: from ❓ (the goal card leads a new colony; a page of help first put players off).
		root.querySelector( '.cv-guide-open' ).addEventListener( 'click', () => guide( true ) );
		root.querySelector( '.cv-guide-close' ).addEventListener( 'click', () => guide( false ) );
		root.querySelector( '.cv-aid' ).addEventListener( 'click', getAid );
		// A store's chip along the top: its explainer, where it comes from and goes.
		// (On the press, not the click: the chips are drawn again as the numbers tick, and a click whose
		// press and release land on two drawings of a chip goes to neither. A key's click has no press.)
		const explain = event => {

			if ( event.type === 'click' && event.detail !== 0 ) return;
			if ( event.type === 'pointerdown' && event.button !== 0 ) return;
			const res = event.target.closest( '[data-res]' )?.dataset.res;
			if ( ! res ) return;
			explaining = explaining === res ? null : res;
			if ( explaining ) {

				brush = chosen = picked = selling = null;
				count( `explain_${ res }` );

			}

			drawn = '';
			render();

		};
		const top = root.querySelector( '.cv-top' );
		const preview = root.querySelector( '.cv-preview' );
		top.addEventListener( 'pointerdown', event => {

			preview.hidden = true;
			explain( event );

		} );
		top.addEventListener( 'click', explain );
		top.addEventListener( 'pointerover', event => {

			if ( event.pointerType !== 'mouse' ) return;
			const res = event.target.closest( '[data-res]' )?.dataset.res;
			const colony = colonyNow();
			preview.hidden = ! res || ! colony || res === explaining;
			if ( ! preview.hidden ) preview.replaceChildren( ...sourcesInfo( colony, res ) );

		} );
		top.addEventListener( 'pointerleave', () => preview.hidden = true );
		root.querySelector( '.cv-quarry' ).addEventListener( 'click', () => {

			count( 'view_quarry' );
			flyTo( QUARRY.east, QUARRY.north, 170 );

		} );
		if ( document.body.classList.contains( 'touch' ) ) root.querySelector( '.cv-help' ).textContent = 'Drag to move · pinch to zoom · twist two fingers to turn';
		onColonyChange( () => open && render() );
		canvas.addEventListener( 'pointerdown', down );
		canvas.addEventListener( 'pointermove', move );
		canvas.addEventListener( 'pointerup', up );
		canvas.addEventListener( 'pointercancel', up );
		canvas.addEventListener( 'contextmenu', event => open && event.preventDefault() );
		canvas.addEventListener( 'wheel', wheel, { passive: false } );
		window.addEventListener( 'keyup', event => keys.delete( event.code ) );
		window.addEventListener( 'blur', () => keys.clear() );

	}

	function show() {

		if ( ! root ) make();
		if ( open ) return;
		open = true;
		savedUp.copy( camera.up );
		brush = picked = chosen = hover = null;
		drawn = '';
		root.hidden = false;
		document.body.classList.add( 'colony-viewing' );
		count( 'view' );
		render();
		refreshColony( player() ).catch( () => {} );
		clearInterval( timer );
		timer = setInterval( () => open && render(), 2000 );

	}

	function hide() {

		if ( ! open ) return;
		open = false;
		root.querySelector( '.cv-siltbell' )?.close();
		root.hidden = true;
		document.body.classList.remove( 'colony-viewing' );
		clearInterval( timer );
		keys.clear();
		pointers.clear();
		press = pinch = null;
		colony3d.markCell( null );
		camera.up.copy( savedUp );

	}

	function guide( on ) {

		root.querySelector( '.cv-guide' ).hidden = ! on;
		if ( on ) {

			count( 'guide' );
			root.querySelector( '.cv-guide-close' ).focus();

		} else {

			try {

				localStorage.setItem( GUIDE_SEEN, '1' );

			} catch {}

		}

	}

	async function getAid() {

		if ( busy ) return;
		busy = true;
		const result = await askAid( player() );
		busy = false;
		if ( result.ok ) {

			count( 'aid' );
			note( `🆘 Earth sent $${ AID.cash } and 🔩${ AID.steel } steel. Build a 🔆 solar array and an 🧊 ice drill, and keep some steel.` );

		} else note( result.reason === 'soon' ? `Earth's next aid can come in ${ waitText( aidFrom( colonyNow() ) - nowMs() ) }.` : result.reason === 'fine' ? 'You can still build: sell something (💵) if you\'re short of dollars.' : why( result.reason ) );
		drawn = '';
		render();

	}

	function flyTo( east, north, dist = null ) {

		fly = { east, north, dist };

	}

	let fly = null;

	// Every frame while open: the keys' moves, the camera placed. True when it was.
	function update( dt ) {

		if ( ! open ) return false;
		const anchor = colony3d.anchor();
		if ( ! anchor ) return false;
		// Keys.
		const turn = ( keys.has( 'KeyE' ) ? 1 : 0 ) - ( keys.has( 'KeyQ' ) ? 1 : 0 );
		view.heading += turn * TURN * dt;
		const tilt = ( keys.has( 'KeyR' ) ? 1 : 0 ) - ( keys.has( 'KeyF' ) ? 1 : 0 );
		view.pitch = MathUtils.clamp( view.pitch + tilt * 40 * dt, LOW, STEEP );
		const zoom = ( keys.has( 'Minus' ) || keys.has( 'NumpadSubtract' ) || keys.has( 'PageDown' ) ? 1 : 0 ) - ( keys.has( 'Equal' ) || keys.has( 'NumpadAdd' ) || keys.has( 'PageUp' ) ? 1 : 0 );
		if ( zoom ) view.aim = MathUtils.clamp( view.aim * Math.exp( zoom * ZOOM * dt ), NEAR, FAR );
		const forward = ( keys.has( 'KeyW' ) || keys.has( 'ArrowUp' ) ? 1 : 0 ) - ( keys.has( 'KeyS' ) || keys.has( 'ArrowDown' ) ? 1 : 0 );
		const right = ( keys.has( 'KeyD' ) || keys.has( 'ArrowRight' ) ? 1 : 0 ) - ( keys.has( 'KeyA' ) || keys.has( 'ArrowLeft' ) ? 1 : 0 );
		if ( forward || right ) {

			fly = null;
			const step = view.dist * PAN * dt;
			const h = view.heading * MathUtils.DEG2RAD;
			moveBy( ( Math.sin( h ) * forward + Math.cos( h ) * right ) * step, ( Math.cos( h ) * forward - Math.sin( h ) * right ) * step );

		}

		if ( fly ) {

			const k = 1 - Math.exp( - dt * 4 );
			view.east += ( fly.east - view.east ) * k;
			view.north += ( fly.north - view.north ) * k;
			if ( fly.dist ) view.aim += ( fly.dist - view.aim ) * k;
			if ( Math.hypot( fly.east - view.east, fly.north - view.north ) < 0.5 ) fly = null;

		}

		view.dist += ( view.aim - view.dist ) * ( 1 - Math.exp( - dt * 10 ) );
		place( anchor );
		return true;

	}

	// The camera over the colony's frame (x east, y up, z south).
	function place( anchor ) {

		anchor.updateWorldMatrix( true, false );
		const h = view.heading * MathUtils.DEG2RAD;
		const p = view.pitch * MathUtils.DEG2RAD;
		const ground = colony3d.groundAt( view.east, view.north );
		_at.set( view.east, ground, - view.north );
		_from.set( view.east - Math.sin( h ) * Math.cos( p ) * view.dist, ground + Math.sin( p ) * view.dist, - view.north + Math.cos( h ) * Math.cos( p ) * view.dist );
		// Never under the ground (a low look over a rise).
		_from.y = Math.max( _from.y, colony3d.groundAt( _from.x, - _from.z ) + 6 );
		anchor.localToWorld( _at );
		anchor.localToWorld( _from );
		_up.set( 0, 1, 0 ).transformDirection( anchor.matrixWorld );
		camera.up.copy( _up );
		camera.position.copy( _from );
		camera.lookAt( _at );
		camera.updateMatrixWorld();
		showVisitors( anchor );
		for ( const [ site, label ] of labels ) {

			label.hidden = true;
			if ( ! found?.includes( site.id ) ) continue;
			const point = _at.set( site.east, colony3d.groundAt( site.east, site.north ) + 5, - site.north );
			anchor.localToWorld( point ).project( camera );
			if ( Math.max( Math.abs( point.x ), Math.abs( point.y ), Math.abs( point.z ) ) > 1 ) continue;
			label.hidden = false;
			label.style.left = ( 1 + point.x ) * 50 + '%';
			label.style.top = ( 1 - point.y ) * 50 + '%';

		}

	}

	function moveBy( east, north ) {

		view.east += east;
		view.north += north;
		const d = Math.hypot( view.east, view.north );
		if ( d > REACH ) {

			view.east *= REACH / d;
			view.north *= REACH / d;

		}

	}

	// Where on the ground ( east, north ) the screen point ( x, y ) px is, or null (over the sky).
	function groundUnder( x, y ) {

		const anchor = colony3d.anchor();
		if ( ! anchor ) return null;
		const rect = canvas.getBoundingClientRect();
		_ndc.set( ( x - rect.left ) / rect.width * 2 - 1, - ( y - rect.top ) / rect.height * 2 + 1 );
		ray.setFromCamera( _ndc, camera );
		_inverse.copy( anchor.matrixWorld ).invert();
		ray.ray.applyMatrix4( _inverse );
		const { origin, direction } = ray.ray;
		if ( direction.y > - 1e-3 ) return null;
		// Onto the plane at the ground's height under the first guess, twice (the plain's nearly flat).
		let level = 0;
		let east = 0, north = 0;
		for ( let i = 0; i < 3; i ++ ) {

			const t = ( level - origin.y ) / direction.y;
			if ( t < 0 ) return null;
			east = origin.x + direction.x * t;
			north = - ( origin.z + direction.z * t );
			level = colony3d.groundAt( east, north );

		}

		return { east, north };

	}

	function cellUnder( x, y ) {

		const at = groundUnder( x, y );
		if ( ! at ) return null;
		return cellAt( at.east, at.north, colonyNow() );

	}

	// --- pointer: drag to pan, right-drag to turn, two fingers to pinch and twist; a click picks ---

	function down( event ) {

		if ( ! open ) return;
		canvas.setPointerCapture?.( event.pointerId );
		pointers.set( event.pointerId, { x: event.clientX, y: event.clientY } );
		fly = null;
		if ( pointers.size === 1 ) {

			const turning = event.button === 2 || event.button === 1 || event.shiftKey;
			press = { x: event.clientX, y: event.clientY, turning, grab: turning ? null : groundUnder( event.clientX, event.clientY ), moved: 0, id: event.pointerId };
			if ( ! turning && brush !== null ) {

				press.cells = new Map();
				press.colony = colonyNow();
				strokeTo( event );

			}

		} else if ( pointers.size === 2 ) {

			press = null;
			pinch = twoFingers();

		}

	}

	function move( event ) {

		if ( ! open ) return;
		const was = pointers.get( event.pointerId );
		if ( ! was ) {

			// A mouse over the grid: the picked building's ghost, or a cell lit.
			if ( event.pointerType === 'mouse' ) {

				hover = cellUnder( event.clientX, event.clientY );
				marks();

			}

			return;

		}

		const dx = event.clientX - was.x, dy = event.clientY - was.y;
		was.x = event.clientX;
		was.y = event.clientY;
		if ( pinch && pointers.size === 2 ) {

			const now = twoFingers();
			view.aim = view.dist = MathUtils.clamp( view.dist * pinch.gap / Math.max( now.gap, 1 ), NEAR, FAR );
			view.heading -= ( now.angle - pinch.angle ) * MathUtils.RAD2DEG;
			view.pitch = MathUtils.clamp( view.pitch + ( now.y - pinch.y ) * 0.25, LOW, STEEP );
			pinch = now;
			return;

		}

		if ( ! press || press.id !== event.pointerId ) return;
		if ( press.cells ) return strokeTo( event );
		press.moved += Math.abs( dx ) + Math.abs( dy );
		if ( press.moved < CLICK ) return;
		if ( press.turning ) {

			view.heading += dx * 0.3;
			view.pitch = MathUtils.clamp( view.pitch + dy * 0.25, LOW, STEEP );

		} else if ( press.grab ) {

			// The ground grabbed stays under the pointer.
			const at = groundUnder( event.clientX, event.clientY );
			if ( at ) {

				moveBy( press.grab.east - at.east, press.grab.north - at.north );
				place( colony3d.anchor() );

			}

		}

		if ( event.pointerType === 'mouse' ) {

			hover = null;
			marks();

		}

	}

	function up( event ) {

		if ( ! open || ! pointers.has( event.pointerId ) ) return;
		pointers.delete( event.pointerId );
		if ( pointers.size < 2 ) pinch = null;
		if ( press?.id === event.pointerId ) {

			if ( press.cells ) {

				if ( event.type === 'pointerup' && brush !== null ) {

					strokeTo( event );
					paint( [ ...press.cells.values() ] );

				}
				press = null;
				return;

			}
			const click = press.moved < CLICK && ! press.turning;
			press = null;
			if ( click && event.type === 'pointerup' ) {

				const cell = cellUnder( event.clientX, event.clientY );
				if ( cell && picked && event.pointerType === 'touch' && colonyNow() && ! buildBlock( colonyNow(), picked, cell.x, cell.y ) ) {

					if ( ! hover?.touch || hover.x !== cell.x || hover.y !== cell.y ) {

						hover = { ...cell, touch: true };
						return marks();

					}
					hover = null;
					marks();

				}
				if ( cell ) tap( cell.x, cell.y );

			}

		}

	}

	function twoFingers() {

		const [ a, b ] = [ ...pointers.values() ];
		return { gap: Math.hypot( b.x - a.x, b.y - a.y ), angle: Math.atan2( b.y - a.y, b.x - a.x ), y: ( a.y + b.y ) / 2 };

	}

	function wheel( event ) {

		if ( ! open ) return;
		event.preventDefault();
		const before = view.aim;
		view.aim = MathUtils.clamp( view.aim * Math.exp( MathUtils.clamp( event.deltaY, - 300, 300 ) * 0.001 ), NEAR, FAR );
		// Toward where the pointer is, as a map zooms.
		const at = groundUnder( event.clientX, event.clientY );
		if ( at && view.aim < before ) {

			const share = 1 - view.aim / before;
			moveBy( ( at.east - view.east ) * share, ( at.north - view.north ) * share );

		}

	}

	// Keys while open (main.js's handler asks first). True when taken.
	function key( event ) {

		if ( ! open ) return false;
		if ( event.code === 'Escape' ) {

			if ( brush !== null || picked || chosen ) {

				brush = picked = chosen = null;
				note( '' );
				render();

			} else onDrive();
			return true;

		}

		if ( [ 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyE', 'KeyR', 'KeyF', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Minus', 'Equal', 'NumpadAdd', 'NumpadSubtract', 'PageUp', 'PageDown' ].includes( event.code ) ) {

			keys.add( event.code );
			return true;

		}

		// 1-9: the buildings.
		const n = Number( event.key );
		if ( n >= 1 && n <= projects.length ) {

			pick( n - 1 );
			return true;

		}

		return event.code === 'KeyP' || event.code === 'Enter';

	}

	// --- picking and building ---

	// A project chosen from the bar (or by its number): fly to its plot and open its card.
	function pick( i ) {

		const plot = projects[ i ]?.plot;
		if ( ! plot ) return;
		hover = brush = picked = explaining = selling = null;
		chosen = chosen?.plot === plot.id ? null : { x: plot.x, y: plot.y, plot: plot.id };
		if ( chosen ) {

			// (On a phone the card fills the lower half: the plot goes in the upper one.)
			const at = cellMiddle( plot.x, plot.y ), dist = Math.min( view.aim, 130 );
			const back = innerWidth < 720 ? dist * 0.3 : 0, h = view.heading * MathUtils.DEG2RAD;
			flyTo( at.east - Math.sin( h ) * back, at.north - Math.cos( h ) * back, dist );

		}
		note( '' );
		render();

	}

	// Builds what the plan has for the plot chosen.
	async function buildPlot() {

		const colony = colonyNow();
		const plot = chosen?.plot && plotAt( chosen.x, chosen.y );
		if ( ! colony || ! plot || busy ) return;
		const kind = kindOf( plot.k );
		busy = true;
		const result = await build( player(), plot.k, plot.x, plot.y );
		busy = false;
		if ( result.ok ) {

			count( `build_${ plot.k }` );
			if ( result.wish ) count( 'wish' );
			const thanks = result.wish ? ` ${ result.wish.who } chipped in $${ result.wish.pay }.` : '';
			note( result.due ? `🚧 ${ kind.name } going up at ${ districtOf( plot.d ).name }: ready in ${ clockText( result.due - nowMs() ) }. Tap Drive and take materials out to finish it now.${ thanks }` : `${ kind.icon } ${ kind.name } built at ${ districtOf( plot.d ).name }.${ thanks }` );
			// (The card goes, so the new building and the goal's reward are in plain view.)
			chosen = null;
			onBuilt();

		} else note( why( result.reason, kind ) );
		drawn = '';
		render();

	}

	async function grow( what, arg ) {

		if ( busy ) return;
		busy = true;
		const result = await growStep( player(), what, arg );
		busy = false;
		if ( result.ok ) {

			count( what );
			note( grown( what, result ) );
			onBuilt();

		} else note( why( result.reason ) );
		render();

	}

	async function fillOne( order ) {

		if ( busy ) return;
		busy = true;
		const result = await fill( player(), order.id );
		busy = false;
		if ( result.ok ) {

			count( 'order' );
			note( `Sent to Earth: paid $${ result.got }.` );

		} else note( why( result.reason ) );
		render();

	}

	async function sellSome( [ res, n ], buying = false ) {

		if ( busy ) return;
		busy = true;
		const result = buying ? await orderImport( player(), res, n ) : await sell( player(), res, n );
		busy = false;
		if ( result.ok ) {

			if ( ! buying ) count( 'sell' );
			note( buying ? 'Booked on the next Earth ship.' : sold_( res, result ) );

		} else note( why( result.reason ) );
		drawn = '';
		render();

	}

	async function tap( x, y ) {

		const colony = colonyNow();
		if ( ! colony || busy ) return;
		if ( onHQ( x, y ) ) {

			picked = explaining = null;
			chosen = { x, y, hq: true };
			return render();

		}

		const place = colony.places.find( one => one.x === x && one.y === y );
		// The plan: a tap on an open plot shows what goes there and what it'll make.
		const plot = ! place && openPlots( colony ).find( one => one.x === x && one.y === y );
		// A building site, or a far place's flag.
		const site = siteAt( colony, x, y );
		const far = ! place && ! plot && ! site && farOpen( colony ).find( one => Math.hypot( x - one.x, y - one.y ) <= 1.6 );
		if ( site || far ) {

			explaining = selling = picked = null;
			chosen = site ? { x, y, site: true } : { x, y, far: far.id };
			note( '' );
			return render();

		}
		if ( ! picked || place || plot ) {

			explaining = selling = null;
			chosen = place ? { x, y } : plot ? { x, y, plot: plot.id } : null;
			picked = null;
			note( place || plot ? '' : plotAt( x, y ) ? 'That plot opens later, as your colony grows.' : 'Tap a ringed plot to build there, or a project along the bottom.' );
			return render();

		}

		const kind = kindOf( picked );
		const block = buildBlock( colony, picked, x, y );
		if ( block ) {

			note( why( block, kind ) );
			return;

		}

		busy = true;
		const result = await build( player(), picked, x, y );
		busy = false;
		if ( result.ok ) {

			count( `build_${ picked }` );
			note( `${ kind.icon } ${ kind.name } built.` );
			if ( ! colonyNow() || ! affords( colonyNow(), kind.cost ) ) picked = null;
			onBuilt();

		} else note( why( result.reason, kind ) );
		render();

	}

	function note( text ) {

		const line = root.querySelector( '.cv-note' );
		line.textContent = text;
		line.hidden = ! text;

	}

	// The marks on the grid: the cell under the mouse (with the picked building's ghost), or the
	// building chosen.
	function marks() {

		const colony = colonyNow();
		const line = root.querySelector( '.build-preview' );
		if ( ! hover || ! colony || ! picked ) line.textContent = '';
		if ( hover && colony && brush !== null ) {

			const valid = canPaint( colony, hover.x, hover.y, brush );
			line.textContent = valid ? ( ZONES[ brush ]?.name ?? 'Erase' ) + ' · ' + ( press?.cells?.size ?? 1 ) : 'Cannot paint here';
			colony3d.markCell( hover, valid ? brush || 'chosen' : 'bad' );

		} else if ( hover && colony && picked ) {

			const block = buildBlock( colony, picked, hover.x, hover.y );
			const preview = cellPreview( colony, picked, hover.x, hover.y, block );
			showPreview( line, preview, hover.touch );
			colony3d.markCell( hover, preview.look, block === 'taken' || block === 'hq' ? null : picked );

		} else if ( chosen?.plot && colony ) colony3d.markCell( chosen, buildBlock( colony, plotAt( chosen.x, chosen.y ).k, chosen.x, chosen.y ) ? 'warn' : 'ok', plotAt( chosen.x, chosen.y ).k );
		else if ( chosen && ! chosen.hq && chosen.x != null ) colony3d.markCell( chosen, 'chosen' );
		else if ( hover && colony && ! onHQ( hover.x, hover.y ) && colony.places.some( one => one.x === hover.x && one.y === hover.y ) ) colony3d.markCell( hover, 'chosen' );
		else colony3d.markCell( null );

	}

	function render() {

		const colony = colonyNow();
		found = colony?.found;
		const level = levelOf( colony );
		root.querySelector( '.cv-level' ).textContent = `${ level.icon } ${ level.name }${ level.next ? ` · ${ Math.ceil( level.next.from - level.spent ) } to ${ level.next.icon }` : '' }`;
		root.querySelector( '.cv-level' ).title = level.next ? `Spend ${ Math.ceil( level.next.from - level.spent ) } more on buildings to become a ${ level.next.name }` : 'Top level';
		if ( ! colony ) {

			root.querySelector( '.cv-next' ).textContent = player()?.id ? 'Landing…' : 'Pick a nickname to start your colony: it\'s kept with it.';
			return;

		}

		const rates = ratesOf( colony, nowMs() );
		const goal = goalNow( colony );
		drawGoal( colony, goal );
		root.querySelector( '.cv-next' ).hidden = !! goal;
		if ( ! goal ) root.querySelector( '.cv-next' ).innerHTML = `<b>Next:</b> ${ nextStep( colony, rates ) }`;
		const cash = element( 'button', `cv-store cash${ explaining === 'cash' ? ' on' : '' }` );
		cash.type = 'button';
		cash.dataset.res = 'cash';
		cash.title = 'Mars dollars: where they come from';
		cash.append( element( 'b', '', `💵 $${ Math.floor( colony.stock.cash ) }` ) );
		const homes = homesOf( colony );
		const people = homes ? [ element( 'button', 'cv-store people', `👩‍🚀 ${ Math.floor( colony.people ) }/${ homes }` ) ] : [];
		if ( homes ) people[ 0 ].dataset.res = 'people';
		if ( homes ) people[ 0 ].title = `Colonists / homes: each pays $24/h employed or $12/h between jobs, and breathes and eats. Next ship in ${ Math.ceil( ( nextShip( nowMs() ) - nowMs() ) / 60000 ) } min`;
		if ( homes || colony.places.some( p => kindOf( p.k ).crew ) ) people.push( element( 'span', 'cv-store', jobText( colony ) ) );
		// (On a phone the bar holds four: the dollars and the three that matter now, the rest behind ⋯.)
		const main = homes ? [ 'steel', 'oxygen', 'food' ] : [ 'steel', 'ore', 'water' ];
		const listed = shown( colony ).filter( res => ! res.goods && ( allChips || main.includes( res.id ) ) );
		const chips = [ cash, ...allChips ? people : [], ...listed.map( res => {

			const have = Math.floor( colony.stock[ res.id ] );
			const cap = rates.store[ res.id ];
			const rate = Math.round( rates[ res.id ] );
			const node = element( 'button', `cv-store${ have >= cap ? ' full' : '' }${ explaining === res.id ? ' on' : '' }` );
			node.type = 'button';
			node.dataset.res = res.id;
			node.title = `${ res.name }: ${ have } of ${ cap }. Tap to see where it comes from`;
			node.append( element( 'b', '', `${ res.icon } ${ have }` ), element( 'small', 'cap', `/${ cap }` ), element( 'small', rate < 0 ? 'down' : rate > 0 ? 'up' : '', rate ? ` ${ rateText( rate ) }` : '' ) );
			return node;

		} ) ];
		const more = element( 'button', 'cv-store cv-more', allChips ? '✕' : '⋯' );
		more.type = 'button';
		more.title = allChips ? 'Fewer' : 'Everything in store, power and colonists';
		more.onclick = () => {

			allChips = ! allChips;
			drawn = '';
			render();

		};
		if ( allChips && shown( colony ).some( res => res.goods ) ) {

			const goods = element( 'button', 'cv-store', '📦 Goods' );
			goods.dataset.res = 'goods';
			chips.splice( 1, 0, goods );

		}
		if ( loadNow() ) {

			const cargo = element( 'button', 'cv-store', `🚚 ${ loadNow() }` );
			cargo.dataset.res = 'cargo';
			chips.push( cargo );

		}
		chips.push( more );
		// (Put in only when what they say changes, so a chip isn't swapped under a tap.)
		const stores = root.querySelector( '.cv-stores' );
		const said = chips.map( chip => `${ chip.className }:${ chip.title }:${ chip.textContent }` ).join( '|' );
		if ( stores.dataset.said !== said ) {

			stores.dataset.said = said;
			stores.replaceChildren( ...chips );

		}
		const p = rates.power;
		const power = root.querySelector( '.cv-power' );
		power.hidden = ! allChips && p.share >= 1;
		power.classList.toggle( 'short', p.share < 1 );
		const short = p.share < 1 ? ` · short ${ Math.ceil( ( p.used - p.made ) * 10 ) / 10 } · production at ${ Math.floor( p.share * 100 ) }%` : '';
		power.textContent = `⚡ ${ Math.round( p.made * 10 ) / 10 } made / ${ p.used } used${ short }${ p.storm > 0.05 ? ' 🌪️' : '' }`;
		const place = chosen && ! chosen.hq && colony.places.find( one => one.x === chosen.x && one.y === chosen.y );
		const broke = stuck( colony );
		const aidButton = root.querySelector( '.cv-aid' );
		aidButton.hidden = ! broke;
		aidButton.classList.toggle( 'ready', broke && aidFrom( colony ) <= nowMs() );
		// (What's explained changes as the colony works: drawn again when its numbers do.)
		const live = explaining ? sourcesInfo( colony, explaining ).map( node => node.textContent ).join( '|' ) : place ? placeStatus( colony, place ).join( '|' ) : '';
		const shape = JSON.stringify( [ colony.sites, colony.explored, drawNews( colony ), openPlots( colony ).map( plot => plot.id + ( buildBlock( colony, plot.k, plot.x, plot.y ) ?? '' ) ), allChips, goal?.id, live, explaining, brush, colony.zones, colony.places, picked, chosen, selling, levelOf( colony ).n, colony.friendship, colony.people, colony.techs, KINDS.map( kind => affords( colony, kind.cost ) ), place && affords( colony, upgradeCost( place.k, place.mk ?? 1 ) ?? {} ) ] );
		root.querySelector( '.cv-sell' ).hidden = ! opens( colony, 'market' );
		root.querySelector( '.cv-orders' ).hidden = ! opens( colony, 'orders' );
		root.querySelector( '.cv-grow' ).hidden = ! opens( colony, 'grow' );
		colony3d.showLines?.( !! picked );
		root.querySelector( '.cv-sell' ).classList.toggle( 'on', selling === 'sell' );
		root.querySelector( '.cv-orders' ).classList.toggle( 'on', selling === 'orders' );
		root.querySelector( '.cv-grow' ).classList.toggle( 'on', selling === 'grow' );
		marks();
		shop?.refresh( colony );
		if ( shape === drawn ) return;
		drawn = shape;
		drawKinds( colony );
		drawInfo( colony );

	}

	// The guide's goal now (colony-rules.js's GOALS): what, why, how, and a button to claim its pay
	// once done (or to go and do it, for the driving ones).
	function drawGoal( colony, goal ) {

		const box = root.querySelector( '.cv-goal' );
		box.hidden = ! goal || selling || explaining || picked || brush !== null;
		if ( ! goal ) return;
		const done = goal.done( colony );
		const key = `${ goal.id }:${ done }`;
		if ( box.dataset.key === key ) return;
		box.dataset.key = key;
		const step = GOALS.indexOf( goal ) + 1;
		const head = element( 'div', 'cv-goal-head' );
		head.append( element( 'span', 'cv-goal-icon', goal.icon ), element( 'b', '', goal.text ), element( 'span', 'cv-goal-step', `${ step }/${ GOALS.length }` ) );
		const kinds = goalKinds( colony );
		const body = element( 'p', '', done ? `Done! ${ goal.why }` : kinds.length ? goal.why : `${ goal.why } ${ goal.how }` );
		box.replaceChildren( head, body );
		box.classList.toggle( 'done', done );
		if ( done ) {

			const claim = element( 'button', 'primary', `Collect ${ costText( goal.pay ) }` );
			claim.type = 'button';
			claim.onclick = async () => {

				if ( busy ) return;
				busy = true;
				const result = await claimGoal( player(), goal.id );
				busy = false;
				if ( result.ok ) {

					count( 'goal' );
					note( `${ goal.icon } ${ costText( result.pay ) } collected.` );

				} else note( why( result.reason ) );
				box.dataset.key = '';
				drawn = '';
				render();

			};
			box.append( claim );

		} else if ( kinds.length ) {

			// One tap to the plot it goes on, its Build button under it.
			const show = element( 'button', 'primary', '👉 Show me where' );
			show.type = 'button';
			show.onclick = () => {

				const i = projects.findIndex( one => kinds.includes( one.plot.k ) && ! one.block );
				const any = i >= 0 ? i : projects.findIndex( one => kinds.includes( one.plot.k ) );
				if ( any < 0 ) return note( 'Its spot isn’t in the light yet. Put up a beacon first.' );
				if ( chosen?.plot !== projects[ any ].plot.id ) pick( any );

			};
			box.append( show );

		} else if ( [ 'haul', 'scout', 'explore' ].includes( goal.id ) ) {

			// (The rocks are 600 m out with nothing pointing at them: the truck starts beside them.)
			const go = element( 'button', 'primary', goal.id === 'haul' ? '🚗 Drive to the rocks' : '🚗 Drive' );
			go.type = 'button';
			go.onclick = () => onDrive( goal.id === 'haul' ? 'quarry' : undefined );
			box.append( go );

		}

	}

	function chooseZone( id ) {

		brush = id;
		picked = chosen = hover = explaining = selling = null;
		root.querySelector( '.cv-kinds' ).scrollLeft = 0;
		note( id === null ? '' : 'Tap or drag to paint free · +10% for a match · Industry next to homes costs 10% tax' );
		render();

	}

	function strokeTo( event ) {

		const cell = cellUnder( event.clientX, event.clientY );
		const start = press.last ?? cell;
		press.last = hover = cell;
		if ( ! cell ) return;
		const dx = cell.x - start.x, dy = cell.y - start.y;
		const steps = Math.max( 1, Math.abs( dx ), Math.abs( dy ) );
		for ( let i = 1; i <= steps; i ++ ) {

			const x = Math.round( start.x + dx * i / steps ), y = Math.round( start.y + dy * i / steps );
			if ( canPaint( press.colony, x, y, brush ) ) press.cells.set( `${ x },${ y }`, [ x, y, brush ] );

		}
		marks();

	}

	async function paint( cells ) {

		if ( ! cells.length ) return note( 'No cells to paint. Existing buildings need a matching zone.' );
		if ( busy ) return note( 'Saving, try again in a moment.' );
		busy = true;
		const result = await zoneCells( player(), cells );
		busy = false;
		note( result.ok ? `${ cells.length } cells updated · free` : why( result.reason ) );
		render();

	}

	function zoneButton( label, icon, action, active = false ) {

		const button = element( 'button', active ? 'cv-kind picked' : 'cv-kind' );
		button.append( element( 'span', 'icon', icon ), element( 'span', '', label ) );
		button.onclick = action;
		return button;

	}

	// What's going on, in a row of chips over the bar: who's asking for what, what's happened out on
	// the plain, the sites going up, the places still to find. Answers what it shows (for render).
	// A colony from before the plan: one plain offer to tidy it onto the plan, or to start again. Only
	// while something can move, and not once it's been waved away.
	let sure = 0, fixing = false;
	const LEFT = 'world-drive.colony-left-as-is';
	function drawFix( colony ) {

		const box = root.querySelector( '.cv-fix' );
		let left = null;
		try {

			left = localStorage.getItem( LEFT );

		} catch {}
		const off = left === String( colony.seed ) ? 0 : movable( colony ).length;
		const stay = offPlan( colony ).length - off;
		const key = off + '|' + stay + '|' + ( sure > nowMs() ) + '|' + fixing;
		box.hidden = ! off || !! selling || !! explaining || brush !== null || ! root.querySelector( '.cv-info' ).hidden;
		if ( box.dataset.key === key ) return;
		box.dataset.key = key;
		if ( ! off ) return box.replaceChildren();
		const text = element( 'p', '', `${ off } of your older buildings can move to a proper spot on the streets, upgrades and all.${ stay ? ` The other ${ stay } stay where they are and keep working.` : '' }` );
		const move = element( 'button', 'cv-fix-move', off > 1 ? `Move those ${ off }` : 'Move it' );
		const leave = element( 'button', 'cv-fix-leave', 'Leave it as it is' );
		const fresh = element( 'button', 'cv-fix-fresh', sure > nowMs() ? 'Tap again: this wipes the colony' : 'Start a new colony' );
		move.type = fresh.type = leave.type = 'button';
		move.disabled = fresh.disabled = leave.disabled = fixing;
		leave.addEventListener( 'click', () => {

			try {

				localStorage.setItem( LEFT, String( colony.seed ) );

			} catch {}
			drawn = '';
			render();

		} );
		const run = async ( job, done ) => {

			fixing = true;
			drawFix( colonyNow() );
			const result = await job( player() ).catch( () => null );
			fixing = false;
			sure = 0;
			note( result?.ok ? done( result ) : 'That didn’t go through. Try again in a moment.' );
			drawFix( colonyNow() );

		};
		move.addEventListener( 'click', () => run( replanColony, result => `Moved ${ result.moved ?? 0 } onto the streets. Nothing was taken down.` ) );
		fresh.addEventListener( 'click', () => {

			if ( sure > nowMs() ) return run( restartColony, () => 'A new colony. Your lander is down and waiting.' );
			sure = nowMs() + 6000;
			drawFix( colonyNow() );
			setTimeout( () => drawFix( colonyNow() ), 6100 );

		} );
		box.replaceChildren( text, move, leave, fresh );

	}
	function drawNews( colony ) {

		drawFix( colony );
		const row = root.querySelector( '.cv-news' );
		const now = nowMs();
		const chips = [];
		const wish = wishNow( colony, now );
		if ( wish ) chips.push( { key: 'wish' + wish.id, cls: 'wish', text: `💬 ${ wish.who.split( ' ' )[ 0 ] } wants ${ aName( kindOf( wish.k ).name ) } · +$${ wish.pay }`, title: `${ wish.who }: “${ wish.why }”`, tap: () => {

			const i = projects.findIndex( one => one.plot.k === wish.k );
			note( `${ wish.who }: “${ wish.why }”` );
			if ( i >= 0 && chosen?.plot !== projects[ i ].plot.id ) pick( i );
			note( `${ wish.who }: “${ wish.why }”` );

		} } );
		const event = eventAt( colony, now );
		if ( event ) chips.push( { key: 'event' + event.id, cls: 'event', text: `${ event.icon } ${ event.name } · ${ Math.max( 1, Math.ceil( ( event.until - now ) / 60000 ) ) } min`, title: event.text, tap: () => choose( { event: true } ) } );
		const sites = colony.sites ?? [];
		if ( sites.length ) {

			const next = sites.reduce( ( a, b ) => a.due < b.due ? a : b );
			chips.push( { key: 'site' + sites.length + Math.ceil( ( next.due - now ) / 60000 ), cls: 'site', text: `🚧 ${ sites.length > 1 ? sites.length + ' sites' : kindOf( next.k ).name } · ${ Math.max( 1, Math.ceil( ( next.due - now ) / 60000 ) ) } min`, title: 'Going up. Drive materials out to finish it now', tap: () => {

				const at = cellMiddle( next.x, next.y );
				flyTo( at.east, at.north, Math.min( view.aim, 130 ) );
				choose( { x: next.x, y: next.y, site: true } );

			} } );

		}
		const far = farOpen( colony );
		if ( far.length ) chips.push( { key: 'far' + far.map( one => one.id ), cls: 'far', text: `🚩 ${ far.length > 1 ? far.length + ' places to find' : far[ 0 ].name }`, title: 'A place out on the plain to drive to and claim', tap: () => {

			const one = far[ 0 ], at = cellMiddle( one.x, one.y );
			flyTo( at.east, at.north, Math.min( view.aim, 160 ) );
			choose( { x: Math.round( one.x ), y: Math.round( one.y ), far: one.id } );

		} } );
		chips.length = Math.min( chips.length, 2 );
		const key = chips.map( chip => chip.key + chip.text ).join( '|' );
		row.hidden = ! chips.length || ! root.querySelector( '.cv-fix' ).hidden || !! selling || !! explaining || brush !== null || ! root.querySelector( '.cv-info' ).hidden;
		if ( row.dataset.key !== key ) {

			row.dataset.key = key;
			row.replaceChildren( ...chips.map( chip => {

				const button = element( 'button', 'cv-news-chip ' + chip.cls, chip.text );
				button.type = 'button';
				button.title = chip.title;
				button.addEventListener( 'click', chip.tap );
				return button;

			} ) );

		}
		return key;

	}
	function choose( what ) {

		hover = brush = picked = explaining = selling = null;
		chosen = what;
		note( '' );
		drawn = '';
		render();

	}

	function drawKinds( colony ) {

		const bar = root.querySelector( '.cv-kinds' );
		bar.classList.toggle( 'zoning', brush !== null );
		if ( brush !== null ) {

			const buttons = Object.entries( ZONES ).map( ( [ id, zone ] ) => {

				const button = zoneButton( zone.name, zone.icon, () => chooseZone( id ), brush === id );
				button.style.color = zone.color;
				button.title = zone.kinds.map( k => kindOf( k ).name ).join( ', ' );
				return button;

			} );
			bar.replaceChildren( ...buttons, zoneButton( 'Eraser', '⌫', () => chooseZone( '' ), brush === '' ),
				zoneButton( 'Suggested layout', '🗺️', () => paint( suggestedZones( colony ) ) ), zoneButton( 'Done', '✓', () => chooseZone( null ) ) );
			return;

		}
		// The projects (the plan, 2026-12-19): the open plots, one chip for each kind at each place,
		// what can be built now first. A tap flies to the plot and opens its card.
		const groups = new Map();
		for ( const plot of openPlots( colony ) ) {

			const key = plot.k + ':' + plot.d;
			if ( ! groups.has( key ) ) groups.set( key, { plot, n: 0, block: buildBlock( colony, plot.k, plot.x, plot.y ) } );
			groups.get( key ).n ++;

		}
		// (What the guide's goal asks for comes first.)
		const wanted = goalKinds( colony );
		const order = one => ( wanted.includes( one.plot.k ) ? - 1e7 : 0 ) + ( one.block ? one.block === 'cost' ? 1 : 2 : 0 ) * 1e6 + ( kindOf( one.plot.k ).cost.cash ?? 0 );
		projects = [ ...groups.values() ].sort( ( a, b ) => order( a ) - order( b ) ).slice( 0, 14 );
		bar.replaceChildren( ...projects.map( ( { plot, n, block }, i ) => {

			const kind = kindOf( plot.k );
			const button = element( 'button', `cv-kind${ chosen?.plot && plotAt( chosen.x, chosen.y ).k === plot.k && plotAt( chosen.x, chosen.y ).d === plot.d ? ' picked' : '' }` );
			button.type = 'button';
			button.setAttribute( 'role', 'option' );
			if ( block === 'cost' ) button.classList.add( 'dear' );
			else if ( block ) button.classList.add( 'locked' );
			const locked = block && block !== 'cost' ? lockedAt( colony, kind ) ?? why( block, kind ) : null;
			button.title = `${ kind.name } (${ i + 1 }): ${ kind.does }`;
			button.append( fillIcon( element( 'span', 'icon', '' ), kind.id, kind.icon ), element( 'b', '', kind.name + ( n > 1 ? ` ×${ n }` : '' ) ),
				element( 'span', 'cost', locked ? `🔒 ${ locked }` : costText( kind.cost ) ), element( 'small', 'where', districtOf( plot.d ).name ) );
			button.addEventListener( 'click', () => pick( i ) );
			return button;

		} ) );

	}

	function drawInfo( colony ) {

		const info = root.querySelector( '.cv-info' );
		const place = chosen && ! chosen.hq && colony.places.find( one => one.x === chosen.x && one.y === chosen.y );
		const plot = ! place && chosen?.plot ? openPlots( colony ).find( one => one.id === chosen.plot ) : null;
		if ( chosen?.plot && ! plot && ! place ) chosen = null;
		// The driving jobs' cards: a site going up, a far place to find, what's happened on the plain.
		const site = chosen?.site && siteAt( colony, chosen.x, chosen.y );
		const far = chosen?.far && farOpen( colony ).find( one => one.id === chosen.far );
		const event = chosen?.event && eventAt( colony, nowMs() );
		if ( ( chosen?.site && ! site && ! place ) || ( chosen?.far && ! far ) || ( chosen?.event && ! event ) ) chosen = null;
		const job = ! place && ( site || far || event );
		info.hidden = ! place && ! plot && ! job && ! chosen?.hq && ! selling && ! explaining;
		info.classList.toggle( 'plot', !! plot || !! job );
		const drive = text => {

			const go = element( 'button', 'primary plot-build', text );
			go.type = 'button';
			go.addEventListener( 'click', () => onDrive() );
			return go;

		};
		if ( job ) {

			shop = null;
			info.classList.remove( 'market' );
			const head = element( 'div', 'plot-head' );
			if ( site ) {

				const kind = kindOf( site.k );
				head.append( element( 'b', '', `🚧 ${ kind.name } going up` ), element( 'span', 'plot-place', `ready in ${ clockText( site.due - nowMs() ) }` ) );
				info.replaceChildren( head, element( 'p', 'plot-where', 'The crew builds it by themselves, and it starts work when it\'s done.' ),
					element( 'p', 'plot-makes', `Or finish it now: drive to your lander for materials, then out to the site. +$${ supplyPay( site.k ) }` ), drive( '🚗 Drive the materials out' ) );

			} else if ( far ) {

				head.append( element( 'b', '', `🚩 ${ far.name }` ), element( 'span', 'plot-place', 'not explored' ) );
				const plots = [ ...new Set( PLOTS_OF( far.id ).map( k => kindOf( k ).icon ) ) ].join( ' ' );
				const send = element( 'button', 'plot-survey', `Send a survey team · $${ surveyCost( far ) }` );
				send.type = 'button';
				send.disabled = colony.stock.cash < surveyCost( far );
				send.addEventListener( 'click', async () => {

					if ( busy ) return;
					busy = true;
					const result = await exploreDistrict( player(), far.id, true );
					busy = false;
					if ( result.ok ) {

						count( 'survey' );
						note( `🚩 ${ far.name } surveyed: its plots are open.` );
						chosen = null;
						onBuilt();

					} else note( why( result.reason ) );
					drawn = '';
					render();

				} );
				info.replaceChildren( head, element( 'p', 'plot-where', far.does + '.' ), element( 'p', 'plot-makes', `Room for ${ plots }` ),
					element( 'p', 'plot-uses', `Drive out to its flag to claim it (+$${ EXPLORE_PAY }), or pay a survey team to go.` ), drive( '🚗 Drive there' ), send );

			} else {

				const metres = Math.round( Math.hypot( event.east, event.north ) / 10 ) * 10;
				head.append( element( 'b', '', `${ event.icon } ${ event.name }` ), element( 'span', 'plot-place', `${ clockText( event.until - nowMs() ) } left` ) );
				info.replaceChildren( head, element( 'p', 'plot-where', event.text ), element( 'p', 'plot-makes', `${ event.place ? 'In your colony' : `${ metres } m ${ compass( event.east, event.north ) } of your lander` } · pays ${ costText( event.pay ) }` ),
					element( 'p', 'plot-uses', 'Follow the blue beam.' ), drive( '🚗 Drive out' ) );

			}
			return;

		}
		if ( plot ) {

			shop = null;
			info.classList.remove( 'market' );
			const nodes = plotInfo( colony, plot, buildBlock( colony, plot.k, plot.x, plot.y ), buildPlot );
			// (How long it takes to go up, and who's asked for it.)
			const extra = [];
			const wish = wishNow( colony, nowMs() );
			if ( wish?.k === plot.k ) extra.push( element( 'p', 'plot-wish', `💬 ${ wish.who } asked for this: +$${ wish.pay } if you build it in the next ${ clockText( wish.until - nowMs() ) }` ) );
			if ( buildMs( plot.k ) ) extra.push( element( 'p', 'plot-uses', `🚧 Takes ${ Math.round( buildMs( plot.k ) / 60000 ) } min to go up. Drive materials out to finish it at once (+$${ supplyPay( plot.k ) }).` ) );
			nodes.splice( nodes.findIndex( node => node.classList.contains( 'plot-build' ) ), 0, ...extra );
			info.replaceChildren( ...nodes );
			return;

		}
		shop = null;
		if ( explaining && ! place && ! chosen?.hq ) {

			info.classList.toggle( 'market', explaining === 'goods' );
			info.replaceChildren( ...sourcesInfo( colony, explaining ) );
			return;

		}
		info.classList.toggle( 'market', selling && ! place && ! chosen?.hq );
		if ( selling && ! place && ! chosen?.hq ) {

			shop = selling === 'sell' ? market( colonyNow, sellSome, marketTab ) : selling === 'grow' ? growBoard( { run: grow } ) : ordersBoard( fillOne );
			info.replaceChildren( ...shop.nodes );
			shop.refresh( colony );
			return;

		}
		if ( chosen?.hq ) {

			info.replaceChildren( element( 'b', '', '🛬 Your lander (HQ)' ), element( 'p', '', `It makes ${ HQ.power } power and holds ${ HQ.store } of each thing: build stores for more. Drive ore into its green ring to unload it.` ) );
			return;

		}

		if ( ! place ) return;
		const kind = kindOf( place.k );
		const back = costText( placeCost( place ), REFUND );
		info.replaceChildren( ...placeInfo( colony, place, async () => {

			if ( busy ) return;
			busy = true;
			const result = await upgrade( player(), place.x, place.y );
			busy = false;
			if ( result.ok ) {

				count( 'upgrade' );
				note( `${ kind.icon } ${ kind.name } upgraded to Mk ${ result.mk }.` );
				onBuilt();

			} else note( why( result.reason, kind ) );
			drawn = '';
			render();

		} ) );
		const take = element( 'button', 'danger', `Take it down (get back ${ back })` );
		take.type = 'button';
		take.addEventListener( 'click', async () => {

			if ( busy ) return;
			busy = true;
			const result = await remove( player(), place.x, place.y );
			busy = false;
			chosen = null;
			if ( result.ok ) {

				count( 'remove' );
				note( `${ kind.name } taken down.` );
				onBuilt();

			} else note( why( result.reason ) );
			render();

		} );
		info.append( take );

	}

	return {
		open: show,
		close: hide,
		update,
		key,
		// The view's middle as { lat, lon } (mars-colony.js builds round it).
		focus: () => open ? placeAt( view.east, view.north ) : null,
		get isOpen() {

			return open;

		},
		// For tests and clips: where it looks, and the cell under a screen point.
		view,
		clear: () => choose( null ),
		cellUnder,
		groundUnder,
	};

}

// A while as m:ss (or "1 h 5 min"), and a compass point for ( east, north ).
function clockText( ms ) {

	const s = Math.max( 0, Math.ceil( ms / 1000 ) );
	return s >= 3600 ? `${ Math.floor( s / 3600 ) } h ${ Math.floor( s % 3600 / 60 ) } min` : `${ Math.floor( s / 60 ) }:${ String( s % 60 ).padStart( 2, '0' ) }`;

}
const compass = ( east, north ) => [ 'north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west' ][ Math.round( ( ( Math.atan2( east, north ) * 180 / Math.PI + 360 ) % 360 ) / 45 ) % 8 ];
const aName = name => ( /s$/.test( name ) ? '' : /^[aeiou]/i.test( name ) ? 'an ' : 'a ' ) + name.toLowerCase();
const PLOTS_OF = id => PLOTS.filter( plot => plot.d === id ).map( plot => plot.k );

function element( tag, className = '', text = '' ) {

	const node = document.createElement( tag );
	if ( className ) node.className = className;
	if ( text ) node.textContent = text;
	return node;

}
