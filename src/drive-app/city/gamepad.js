// A game controller (Xbox, PlayStation, Switch: the browser's Gamepad API) for City Drive: driving,
// flying the plane, walking, and the menu, so a drive can be started, driven, paused and carried on
// with nothing else touched. Read once a frame (update, after steer-stick.js's and before the
// Driver's), and only while a controller's connected.
//
// Its buttons go through driver.press() and release() as the keys and the touch buttons do, and what
// each of those holds is told apart: letting go of A doesn't let go of a Space the keyboard is still
// holding, nor the other way about. The sticks and triggers are shares: driver.steerStick,
// gasShare, brakeShare and, as a plane, driver.stick.
//
// It also says which of the three was used last, for whatever shows hints:
// document.body.dataset.input is 'pad', 'keys' or 'touch', with an 'inputchange' event on window
// when it changes, and dataset.pad is the kind of controller ('xbox', 'playstation' or 'switch').

// The standard layout's buttons (https://w3c.github.io/gamepad/#remapping), by where they are: A is
// the lowest of the four, whatever's printed on it.
export const BUTTON = { a: 0, b: 1, x: 2, y: 3, lb: 4, rb: 5, lt: 6, rt: 7, view: 8, start: 9, ls: 10, rs: 11, up: 12, down: 13, left: 14, right: 15 };

// A stick's no push at all inside DEAD (one at rest is never quite at 0), and all of it from FULL
// on (a worn one never quite gets to 1). CURVE is how much gentler it is near the middle: 0 for even.
export const DEAD = 0.16;
const FULL = 0.96;
const STEER_CURVE = 0.4;
const LOOK_CURVE = 0.6;
const TRIGGER_DEAD = 0.05;
// How fast the right stick turns the view, all the way over (° a second), and how quickly it gets
// to that speed (1/s).
const LOOK_RATE = { yaw: 170, pitch: 90 };
const LOOK_EASE = 14;
// Past this a stick or a trigger counts as a key down, and under KEY_UP as let go.
const KEY_DOWN = 0.5;
const KEY_UP = 0.35;
// The plane loops when its stick is held at its very edge (plane.js's STICK_FLIP). A thumb on a
// controller is at the edge whenever it's climbing, so it stops short of that: X loops it.
const PLANE_REACH = 0.88;
// The D-pad held in the menu: the wait before it repeats, and between repeats (s).
const REPEAT = { first: 0.4, next: 0.13 };

// --- the sums (no page needed: tested on their own) ---

// A stick's { x, y } past its dead zone: measured from the middle, so it's round, and scaled, so the
// push starts from nothing at the zone's edge.
export function deadZone( x, y, dead = DEAD, full = FULL ) {

	const length = Math.hypot( x, y );
	if ( ! ( length > dead ) ) return { x: 0, y: 0 };
	const share = Math.min( 1, ( length - dead ) / ( full - dead ) ) / length;
	return { x: x * share, y: y * share };

}

// Gentler near the middle, still all the way at the end.
export function curve( v, amount ) {

	return v * ( 1 - amount ) + v * v * v * amount;

}

export function trigger( value ) {

	return value > TRIGGER_DEAD ? Math.min( 1, ( value - TRIGGER_DEAD ) / ( 1 - TRIGGER_DEAD ) ) : 0;

}

// Which buttons went down and came up between two looks at them ([ true, false ... ] each).
export function edges( before, now ) {

	const down = [], up = [];
	for ( let i = 0; i < Math.max( before.length, now.length ); i ++ ) {

		if ( now[ i ] && ! before[ i ] ) down.push( i );
		else if ( before[ i ] && ! now[ i ] ) up.push( i );

	}

	return { down, up };

}

// A stick's axis as a pair of keys: -1, 0 or 1, not flickering at the threshold.
export function asKey( v, was = 0 ) {

	if ( was && Math.sign( v ) === was && Math.abs( v ) > KEY_UP ) return was;
	return Math.abs( v ) >= KEY_DOWN ? Math.sign( v ) : 0;

}

// Only one whose buttons are where they're expected to be: the standard layout, or enough buttons
// to be it unsaid. (Wheels, flight sticks and odd USB things are left alone.)
export function usable( pad ) {

	return !! pad && pad.connected !== false && ( pad.mapping === 'standard' || pad.buttons.length >= 16 );

}

export function kindOf( id = '' ) {

	if ( /054c|playstation|dualshock|dualsense|^wireless controller/i.test( id ) ) return 'playstation';
	if ( /057e|nintendo|switch|joy-?con/i.test( id ) ) return 'switch';
	return 'xbox';

}

const STEPS = { up: [ 0, - 1 ], down: [ 0, 1 ], left: [ - 1, 0 ], right: [ 1, 0 ] };
const buttonName = Object.fromEntries( Object.entries( BUTTON ).map( ( [ name, i ] ) => [ i, name ] ) );

// driver; game: main-game.js's (getOut, pause, walking, onFoot, honk, toast); card: coach.js's card
// of all the controls. The menu, the map and
// the chips are the page's own, pressed as a click would.
export function createGamepad( { driver, game, card = { open: false } } ) {

	const $ = id => document.getElementById( id );
	const click = id => $( id )?.click();

	// --- which was used last ---

	let input = null;
	function used( by ) {

		if ( by === input ) return;
		input = by;
		document.body.dataset.input = by;
		window.dispatchEvent( new CustomEvent( 'inputchange', { detail: { input: by } } ) );

	}

	used( window.matchMedia?.( '(pointer: coarse)' ).matches ? 'touch' : 'keys' );
	window.addEventListener( 'keydown', () => used( 'keys' ), true );
	window.addEventListener( 'pointerdown', e => used( e.pointerType === 'touch' ? 'touch' : 'keys' ), true );

	// --- keys held by the controller, and by anything else ---

	// The controller's: what's holding it (a button's number, or a name for a stick or a trigger) and
	// the key it stands for, for the Driver or on foot. And the keys the keyboard or a touch button holds.
	const held = new Map();
	const others = new Set();
	const holds = ( code, to = 'drive' ) => [ ...held.values() ].some( key => key.code === code && key.to === to );
	const press = driver.press.bind( driver );
	const release = driver.release.bind( driver );
	// (Everything else calls these: the Driver's own key listeners, and the HUD's touch buttons.)
	driver.press = code => {

		if ( driver.active ) others.add( code );
		press( code );

	};
	driver.release = code => {

		others.delete( code );
		if ( ! holds( code ) ) release( code );

	};
	window.addEventListener( 'keydown', e => {

		// (A key held since before the drive began only comes as repeats, which skip press().)
		if ( e.repeat && driver.active && driver.keys.has( e.code ) ) others.add( e.code );

	}, true );
	window.addEventListener( 'blur', () => {

		others.clear();
		letGo();

	} );

	function hold( by, code, to = 'drive' ) {

		if ( held.has( by ) ) drop( by );
		// (RB with B already down is the same boost, not another.)
		const already = holds( code, to );
		held.set( by, { code, to } );
		if ( already ) return;
		if ( to === 'foot' ) game.onFoot.press?.( code );
		else press( code );

	}

	function drop( by ) {

		const key = held.get( by );
		if ( ! key ) return;
		held.delete( by );
		if ( holds( key.code, key.to ) ) return;
		if ( key.to === 'foot' ) game.onFoot.release?.( key.code );
		else if ( ! others.has( key.code ) ) release( key.code );

	}

	// An axis standing in for a pair of keys, or for none (0).
	const axisKeys = {};
	function holdAxis( name, dir, less, more ) {

		if ( dir === ( axisKeys[ name ] ?? 0 ) ) return;
		axisKeys[ name ] = dir;
		if ( dir ) hold( name, dir < 0 ? less : more );
		else drop( name );

	}

	// Everything the controller's doing, stopped.
	const looking = { on: false, yaw: 0, pitch: 0 };
	function stopLooking() {

		if ( looking.on ) driver.holdLook( document.body.classList.contains( 'looking' ) );
		looking.on = false;
		looking.yaw = looking.pitch = 0;

	}

	function letGo() {

		for ( const by of [ ...held.keys() ] ) drop( by );
		for ( const name of Object.keys( axisKeys ) ) axisKeys[ name ] = 0;
		driver.gasShare = driver.brakeShare = 0;
		if ( game.onFoot.pad ) Object.assign( game.onFoot.pad, { x: 0, y: 0, lookX: 0, lookY: 0, run: false } );
		running = false;
		stopLooking();

	}

	// --- connecting ---

	let index = null;
	let was = [];
	let running = false;
	driver.gasShare = driver.brakeShare = 0;

	const all = () => {

		try {

			return [ ...navigator.getGamepads?.() ?? [] ].filter( usable );

		} catch {

			// (Not allowed in this frame.)
			return [];

		}

	};
	const downOn = pad => pad.buttons.map( button => button.pressed || button.value > KEY_DOWN );
	const busy = pad => downOn( pad ).some( Boolean ) || pad.axes.slice( 0, 4 ).some( v => Math.abs( v ) > KEY_DOWN );

	function take( pad ) {

		if ( index !== null ) letGo();
		index = pad.index;
		// (The press that woke it isn't also a press of something.)
		was = downOn( pad );
		document.body.dataset.pad = kindOf( pad.id );

	}

	function lose() {

		index = null;
		letGo();
		delete document.body.dataset.pad;
		game.toast?.( 'Controller disconnected' );
		// Its batteries ran out mid-drive, say: waiting in the menu, not driving on into a wall.
		if ( input === 'pad' ) game.pause();
		const [ next ] = all();
		if ( next ) take( next );

	}

	const met = pad => {

		if ( index !== null || ! usable( pad ) ) return;
		take( pad );
		game.toast?.( 'Controller connected' );

	};
	window.addEventListener( 'gamepadconnected', e => met( e.gamepad ) );
	window.addEventListener( 'gamepaddisconnected', e => e.gamepad.index === index && lose() );
	// (One the page was told of before this was here: the city takes a while to load.)
	met( all()[ 0 ] );

	// --- rumble ---

	const shaken = { at: 0, strength: 0 };
	// strength 0 to 1, for ms. Off with the menu's "Camera effects" or reduced motion (driver.motion),
	// as the view's own shaking is, and when it isn't the controller that's being used.
	function rumble( strength, ms, sharp = 0.6 ) {

		if ( ! driver.motion || input !== 'pad' || index === null || ! ( strength > 0 ) ) return;
		// (Scraping along a wall hits it every frame: not started over but for a harder one.)
		const now = performance.now();
		if ( now < shaken.at && strength <= shaken.strength * 1.25 ) return;
		Object.assign( shaken, { at: now + ms, strength } );
		try {

			const motor = all().find( pad => pad.index === index )?.vibrationActuator;
			motor?.playEffect?.( 'dual-rumble', { duration: ms, startDelay: 0, strongMagnitude: Math.min( 1, strength ), weakMagnitude: Math.min( 1, strength * sharp ) } )?.catch?.( () => {} );

		} catch {

			// (No motors in it, or not that kind.)

		}

	}

	// Hits are heard of where City Drive's damage hears of them, after it.
	const onWall = driver.onWall;
	driver.onWall = ( into, wall ) => {

		onWall?.call( driver, into, wall );
		const hard = Math.min( 1, ( into - 2 ) / 22 );
		if ( hard > 0 ) rumble( 0.15 + 0.85 * hard, 100 + 260 * hard );

	};

	const felt = { grounded: true, vy: 0, level: 0, firing: false };
	function feel() {

		if ( ! driver.active ) return void Object.assign( felt, { grounded: true, vy: 0, level: 0, firing: false } );
		if ( driver.grounded && ! felt.grounded && felt.vy < - 3 ) rumble( Math.min( 0.8, - felt.vy / 22 ), 140, 0.4 );
		const level = driver.drifting ? driver.driftLevel ?? 0 : 0;
		if ( level > felt.level ) rumble( 0.12 + 0.08 * level, 70, 1.4 );
		if ( driver.firing && ! felt.firing ) rumble( 0.22, 130, 1.2 );
		// Rattling over gravel, in short bursts.
		if ( driver.rocky > 0.1 && driver.grounded && ( felt.rattle = ( felt.rattle ?? 0 ) + 1 ) % 6 === 0 ) rumble( 0.08 + 0.22 * driver.rocky, 110, 1.3 );
		// Soft ground's felt too: snow as a slow, low heave, turf as dull thumps.
		else if ( driver.soft > 0.15 && driver.tread?.heave && driver.grounded && ( felt.heave = ( felt.heave ?? 0 ) + 1 ) % driver.tread.heave[ 0 ] === 0 ) rumble( 0.05 + 0.2 * driver.soft, driver.tread.heave[ 1 ], 0.1 );
		// (The Driver moves after this in the frame, so on landing vy here is still the fall's.)
		Object.assign( felt, { grounded: driver.grounded, vy: driver.vy ?? 0, level, firing: !! driver.firing } );

	}

	// --- driving and flying ---

	const flying = () => !! driver.aircraft?.on;
	// Off a jump, where the keys flip and roll it.
	const tumbling = () => ! flying() && !! driver.air && ! driver.air.flight && ! driver.air.wipeout;
	const chips = { left: () => click( 'weather' ), down: () => click( 'time' ), view: () => click( 'map' ), start: () => game.pause() };
	const CAR = {
		a: 'Space', b: 'KeyB', x: 'KeyR', right: 'KeyT',
		y: () => game.getOut(),
		lb: () => tumbling() || flying() ? 'KeyQ' : game.honk?.(),
		rb: () => tumbling() || flying() ? 'KeyE' : 'KeyB',
		ls: () => game.honk?.(),
		// (On the water, where it can dive, up on the D-pad does: the right stick's click is the camera too.)
		rs: () => driver.toggleCamera(), up: () => { if ( ! game.dive?.() ) driver.toggleCamera(); },
		...chips,
	};
	const FOOT = {
		a: 'Space', b: 'ControlLeft', x: 'KeyF', y: 'KeyG', lb: 'KeyR', rs: 'KeyC', up: 'KeyC',
		ls: () => { running = ! running; },
		...chips,
	};

	// A button down: a key's code to hold while it's held, or something to do at once.
	function act( table, i, to ) {

		const does = table[ buttonName[ i ] ];
		const code = typeof does === 'function' ? does() : does;
		if ( typeof code === 'string' ) hold( i, code, to );

	}

	// Left alone in the middle since it left the ground: the stick, held over for a bend, isn't also
	// asking for a spin off the kerb (as KEY_GRACE has it for the keys in drive.js).
	let centred = false;

	function drive( pad, dt, down ) {

		const left = deadZone( pad.axes[ 0 ] ?? 0, pad.axes[ 1 ] ?? 0 );
		const steer = curve( left.x, STEER_CURVE );
		const gas = trigger( pad.buttons[ BUTTON.rt ]?.value ?? 0 );
		const brake = trigger( pad.buttons[ BUTTON.lt ]?.value ?? 0 );
		driver.gasShare = gas;
		driver.brakeShare = brake;
		// (steer-stick.js has just put its own there, or 0: only over it while this one's pushed.)
		if ( steer ) driver.steerStick = steer;
		for ( const i of down ) act( CAR, i, 'drive' );
		// (Got out, or paused, by one of those.)
		if ( ! driver.active ) return;
		if ( flying() ) {

			// All of it on the plane's stick: plane.js adds steerStick to it, which would double it. (It
			// was there for the buttons just now: X rolls the way it's steered.)
			if ( left.x || left.y ) {

				driver.stick = { x: steer, y: curve( - left.y, STEER_CURVE ) * PLANE_REACH };
				driver.steerStick = 0;

			}

		}

		// The plane goes by the keys for its thrust, not a share.
		const thrust = flying() ? asKey( gas - brake, axisKeys.thrust ) : 0;
		// And a car off a jump flips by them: forward and back, and round.
		const air = tumbling();
		if ( ! air ) centred = false;
		else if ( ! left.x && ! left.y ) centred = true;
		const spin = air && ( centred || axisKeys.pitch || axisKeys.yaw );
		holdAxis( 'thrust', thrust, 'KeyS', 'KeyW' );
		holdAxis( 'pitch', spin ? asKey( - left.y, axisKeys.pitch ) : 0, 'KeyS', 'KeyW' );
		holdAxis( 'yaw', spin ? asKey( left.x, axisKeys.yaw ) : 0, 'KeyA', 'KeyD' );
		const turn = lookTurn( pad, dt );
		if ( turn.pushed && ! looking.on ) {

			looking.on = true;
			driver.holdLook( true );

		} else if ( ! turn.pushed && looking.on ) {

			looking.on = false;
			driver.holdLook( document.body.classList.contains( 'looking' ) );

		}

		if ( turn.yaw || turn.pitch ) driver.lookBy( turn.yaw, turn.pitch );

	}

	// The right stick: the degrees to turn the view this frame, right and up, eased in and out.
	function lookTurn( pad, dt ) {

		const right = deadZone( pad.axes[ 2 ] ?? 0, pad.axes[ 3 ] ?? 0 );
		const pushed = !! ( right.x || right.y );
		const ease = 1 - Math.exp( - dt * LOOK_EASE );
		looking.yaw += ( curve( right.x, LOOK_CURVE ) * LOOK_RATE.yaw - looking.yaw ) * ease;
		looking.pitch += ( curve( - right.y, LOOK_CURVE ) * LOOK_RATE.pitch - looking.pitch ) * ease;
		if ( ! pushed && Math.hypot( looking.yaw, looking.pitch ) < 1 ) looking.yaw = looking.pitch = 0;
		return { pushed, yaw: looking.yaw * dt, pitch: looking.pitch * dt };

	}

	// --- walking (on-foot.js reads onFoot.pad each frame) ---

	function walk( pad, dt, down ) {

		const left = deadZone( pad.axes[ 0 ] ?? 0, pad.axes[ 1 ] ?? 0 );
		for ( const i of down ) act( FOOT, i, 'foot' );
		if ( ! game.walking ) return;
		// (Pressing the stick in runs until it's let go of.)
		if ( ! left.x && ! left.y ) running = false;
		const turn = lookTurn( pad, dt );
		const run = running || !! pad.buttons[ BUTTON.rb ]?.pressed || trigger( pad.buttons[ BUTTON.rt ]?.value ?? 0 ) > KEY_DOWN;
		if ( game.onFoot.pad ) Object.assign( game.onFoot.pad, { x: left.x, y: - left.y || 0, lookX: turn.yaw, lookY: turn.pitch, run } );

	}

	// --- the big map ---

	function map( down ) {

		if ( down.some( i => [ BUTTON.b, BUTTON.view, BUTTON.start ].includes( i ) ) ) click( 'mapclose' );
		else if ( down.includes( BUTTON.a ) && ! $( 'mapgo' ).hidden ) click( 'mapgo' );

	}

	// --- the card of all the controls ---

	function shut( down ) {

		if ( down.some( i => [ BUTTON.a, BUTTON.b, BUTTON.view, BUTTON.start ].includes( i ) ) ) card.toggle( false );

	}

	// --- the menu ---

	const visible = el => el.checkVisibility ? el.checkVisibility() : el.offsetParent !== null;
	// (Not the box to type a place in, nor its button: there's nothing to type with.)
	// The leaderboard and your account (you.js) are dialogs over the menu: gone through as it is.
	const dialog = () => document.querySelector( 'dialog[open]' );
	const list = () => dialog() ?? $( 'menu' );
	const controls = () => [ ...list().querySelectorAll( 'button, select, summary, input' ) ]
		.filter( el => ! el.disabled && ! el.closest( '#anywhere' ) && ( el.matches( 'summary' ) || ! el.closest( 'details:not( [open] )' ) ) && visible( el ) );
	const main = () => dialog() ? controls()[ 0 ] : $( 'resume' ).hidden ? $( 'go' ) : $( 'resume' );
	const focused = () => list().contains( document.activeElement ) && document.activeElement !== dialog() ? document.activeElement : null;

	// A list stepped through says it's changed once it's left or A is pressed, not at every step: the
	// city's is loaded when it changes, which takes a while.
	let changed = null;
	function settle() {

		const el = changed;
		changed = null;
		el?.dispatchEvent( new Event( 'change', { bubbles: true } ) );

	}

	function nudge( el, by ) {

		if ( el.matches( 'select' ) ) {

			const to = Math.max( 0, Math.min( el.options.length - 1, el.selectedIndex + by ) );
			if ( to === el.selectedIndex ) return;
			el.selectedIndex = to;
			if ( changed !== el ) el.addEventListener( 'blur', () => changed === el && settle(), { once: true } );
			changed = el;

		} else {

			el[ by > 0 ? 'stepUp' : 'stepDown' ]();
			el.dispatchEvent( new Event( 'input', { bubbles: true } ) );

		}

	}

	function step( [ x, y ] ) {

		const at = focused();
		if ( x && at?.matches( 'select, input[type="range"]' ) ) return nudge( at, x );
		const all = controls();
		const i = all.indexOf( at );
		const next = i < 0 ? main() : all[ Math.max( 0, Math.min( all.length - 1, i + ( x || y ) ) ) ];
		next?.focus();

	}

	const repeat = { name: null, wait: 0 };
	function menu( pad, dt, now, down ) {

		// The game played while the city loads (index.html): in once it's ready.
		const enter = $( 'enter' );
		const go = down.includes( BUTTON.start ), a = down.includes( BUTTON.a );
		if ( $( 'warmup' ) ) return void ( enter && ( go || a ) && enter.click() );
		const over = dialog();
		if ( over && down.some( i => [ BUTTON.b, BUTTON.view, BUTTON.start ].includes( i ) ) ) return void over.close();
		if ( ! over && $( 'menu' ).hidden ) return;
		// The D-pad or the left stick, held to go on.
		const left = deadZone( pad.axes[ 0 ] ?? 0, pad.axes[ 1 ] ?? 0 );
		const name = Object.keys( STEPS ).find( key => now[ BUTTON[ key ] ] )
			?? ( Math.abs( left.y ) > 0.6 ? left.y < 0 ? 'up' : 'down' : Math.abs( left.x ) > 0.6 ? left.x < 0 ? 'left' : 'right' : null );
		// (The stick still over from steering as it was paused isn't choosing anything: let go first.)
		if ( repeat.stale ) Object.assign( repeat, { name, wait: Infinity, stale: false } );
		else if ( name !== repeat.name ) Object.assign( repeat, { name, wait: name ? 0 : Infinity, first: true } );
		else repeat.wait -= dt;
		if ( name && repeat.wait <= 0 ) {

			step( STEPS[ name ] );
			repeat.wait = repeat.first ? REPEAT.first : REPEAT.next;
			repeat.first = false;

		}

		const at = focused();
		if ( go || a && ! at ) {

			settle();
			main().click();

		} else if ( a ) {

			if ( changed ) settle();
			else at.click();

		} else if ( down.includes( BUTTON.b ) && ! $( 'resume' ).hidden ) $( 'resume' ).click();

	}

	// --- each frame ---

	const where = () => card.open ? 'card' : dialog() ? 'menu' : ! $( 'bigmap' ).hidden ? 'map' : driver.active ? 'drive' : game.walking ? 'foot' : 'menu';
	let place = null;
	function update( dt ) {

		if ( index === null ) return;
		const pads = all();
		let pad = pads.find( one => one.index === index );
		if ( ! pad ) return lose();
		// Another one picked up while this one's lying there: that one from now on.
		if ( pads.length > 1 && ! busy( pad ) ) {

			const other = pads.find( one => one !== pad && busy( one ) );
			if ( other ) {

				take( other );
				pad = other;
				was = [];

			}

		}

		const now = downOn( pad );
		const { down, up } = edges( was, now );
		was = now;
		if ( down.length || busy( pad ) ) used( 'pad' );
		const next = where();
		if ( next !== place ) {

			// Between driving, walking and the menu, nothing's carried over: what's held must be
			// pressed again.
			letGo();
			if ( place === 'menu' ) document.activeElement?.blur?.();
			// (The card gives the menu back its place in the list.)
			const from = place;
			place = next;
			if ( place === 'menu' && from !== 'card' && input === 'pad' && ! $( 'menu' ).hidden ) main().focus();
			repeat.stale = true;

		}

		for ( const i of up ) drop( i );
		if ( place === 'drive' ) drive( pad, dt, down );
		else if ( place === 'foot' ) walk( pad, dt, down );
		else if ( place === 'map' ) map( down );
		else if ( place === 'card' ) shut( down );
		else menu( pad, dt, now, down );
		// Paused or got out this very frame: let go before the Driver or the menu sees any of it.
		if ( where() !== place ) letGo();
		feel();

	}

	return {
		update,
		get connected() {

			return index !== null;

		},
		get input() {

			return input;

		},
	};

}
