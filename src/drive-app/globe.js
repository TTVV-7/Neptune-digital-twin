import {
	AdditiveBlending,
	BackSide,
	MathUtils,
	Matrix4,
	Mesh,
	Quaternion,
	Ray,
	Raycaster,
	ShaderMaterial,
	SphereGeometry,
	Vector2,
	Vector3,
} from 'three';
import { CAMERA_FRAME, GlobeControls } from '3d-tiles-renderer';
import { levelFrame } from './level.js';

// The globe: Google's tiles (or the test globe) seen from space, turned with GlobeControls (drag
// to spin, wheel or pinch to zoom, right-drag or two fingers to tilt), slowly turning by itself
// while nobody touches it. A tap drops a pin. The camera flies between places in one smooth move:
// see flyTo.
//
// The scene's frame follows the place being driven (main.js recentres it), so the Earth's own
// frame, centred on the Earth with Z through the North Pole, is `earth`'s world matrix: the tiles'
// group, or the test globe. Poses are kept in that frame, so a recentre never moves the view.
//
// It's the Moon's and Mars's globe too (body.js): setBody swaps the Earth for another body, its
// frame, what's tapped, its ellipsoid and size, and whether it has air to glow round it, and in what
// colour. Everything below goes by the body's: "the Earth" in what follows is whichever it is.
//
// A small world far from round (Vesta, Ceres: level.js) has a `level`: its ground is level along a
// spheroid's surface, up to 12° off the sphere its places are on, and the scene's frame while
// dropping in and driving is turned to that (main.js). Seen from afar the globe is the sphere's, as
// any other; coming down to the ground, the view turns to the level's up (LEVEL_NEAR), so the last
// of a drop-in hands the camera to the car level with the scene, its horizon not rolled.

const DEG = MathUtils.DEG2RAD;
// The globe turns this fast (degrees a second) when it's left alone this long (s).
const SPIN = 3;
const SPIN_AFTER = 25;
// A tap is a press and release this close together, in pixels and milliseconds.
const TAP_MOVE = 8;
const TAP_TIME = 450;
// The atmosphere's glow: how far it reaches (a share of the Earth's radius past it), its colour, and
// from how high up (m) it shows, coming in over the next AIR_OVER m (a body's own air scaled to its
// size: setBody).
const AIR = { reach: 0.025, colour: [ 0.32, 0.62, 1.0 ] };
const AIR_FROM = 300000;
const AIR_OVER = 2e6;
const EARTH_RADIUS = 6371000;
// Heights (m above the ellipsoid) the ground can really be at. From far off only Google's coarsest
// tiles have loaded, whose big flat triangles cut kilometres under the curve of the Earth: a
// height found on one of those is no use for flying down to, or for a pin.
const LOWEST = - 500;
const HIGHEST = 9000;
// The body's size and those heights, as GlobeView starts: the Earth's.
const EARTH = { radius: EARTH_RADIUS, air: AIR, lowest: LOWEST, highest: HIGHEST };
// How often (s) the ground's height under a pin, or where a flight is headed, is looked at again
// as sharper tiles load.
const RECHECK = 0.25;
// On a world with a level: from this far (m) from the point looked at, the view's up is the sphere's,
// and from this near the level's, turned smoothly between (by the distance's logarithm). A drop-in
// comes down to 320 m before its last flight to the car (main.js), so that flight makes the turn.
const LEVEL_NEAR = [ 40, 320 ];

const _m = new Matrix4();
const _inverse = new Matrix4();
const _pos = new Vector3();
const _near = new Vector3();
const _forward = new Vector3();
const _up = new Vector3();
const _east = new Vector3();
const _north = new Vector3();
const _normal = new Vector3();
const _focus = new Vector3();
const _a = new Vector3();
const _b = new Vector3();
const _scale = new Vector3();
const _axis = new Vector3();
const _centre = new Vector3();
const _q = new Quaternion();
const _level = new Quaternion();
const _turn = new Matrix4();
const _ray = new Ray();
const _ndc = new Vector2();
const _carto = {};

export class GlobeView {

	// earth: the object whose world matrix is the Earth's frame. surface: what a tap or a height
	// check hits (the tiles, or the test globe). pin: the pin's element, positioned over the view.
	constructor( { camera, canvas, earth, surface, ellipsoid, pin } ) {

		this.camera = camera;
		this.canvas = canvas;
		this.earth = earth;
		this.surface = surface;
		this.ellipsoid = ellipsoid;
		this.pinElement = pin;
		this.pin = null;
		this.flight = null;
		this.enabled = true;
		// A tap: onTap( x, y ) first (true if it took it: a dot of who's driving now), else onPick
		// with the place tapped.
		this.onTap = null;
		this.onPick = null;
		this.raycaster = new Raycaster();
		this.raycaster.firstHitOnly = true;
		this.ecef = new Matrix4();
		this.lastTouch = - Infinity;
		this.pinCheck = 0;

		this.controls = new GlobeControls( surface, camera, canvas );
		this.controls.setEllipsoid( ellipsoid, earth );
		this.controls.enableDamping = true;
		// GlobeControls never puts the near plane under 1 km once the camera is a quarter of the world's
		// radius off it: Bennu, 0.5 km across, is all nearer than that and would be clipped away. Held
		// to half the way to the highest ground, which changes nothing on a world bigger than ~10 km.
		const adjust = this.controls.adjustCamera.bind( this.controls );
		this.controls.adjustCamera = camera => {

			adjust( camera );
			if ( ! camera.isPerspectiveCamera ) return;
			const off = _near.setFromMatrixPosition( this.controls.ellipsoidFrame ).distanceTo( camera.position ) - this.body.radius - Math.max( 0, this.body.highest ?? 0 );
			const most = Math.max( 0.1, off / 2 );
			if ( camera.near <= most ) return;
			camera.near = most;
			camera.updateProjectionMatrix();

		};
		this.body = EARTH;
		this.controls.addEventListener( 'start', () => this.touched() );

		this.air = makeAtmosphere();
		this.air.visible = false;

		// Taps, told apart from drags and pinches.
		let press = null;
		canvas.addEventListener( 'pointerdown', e => {

			this.touched();
			press = press || ! e.isPrimary ? null : { id: e.pointerId, x: e.clientX, y: e.clientY, time: performance.now() };

		} );
		canvas.addEventListener( 'pointerup', e => {

			const tap = press && press.id === e.pointerId && Math.hypot( e.clientX - press.x, e.clientY - press.y ) < TAP_MOVE && performance.now() - press.time < TAP_TIME;
			press = null;
			if ( ! tap || ! this.controls.enabled || e.button > 0 ) return;
			if ( this.onTap?.( e.clientX, e.clientY ) ) return;
			const place = this.pick( e.clientX, e.clientY );
			if ( place ) this.onPick?.( place );

		} );
		canvas.addEventListener( 'pointercancel', () => press = null );
		canvas.addEventListener( 'wheel', () => this.touched(), { passive: true } );

	}

	get active() {

		return this.controls.enabled || !! this.flight;

	}

	// Turn to another body: `earth` its frame (the object whose world matrix is it), `surface` what's
	// tapped and looked at, its ellipsoid, and { radius (m), air (true for the Earth's glow, false
	// for none, or { reach, colour } for a body's own: how far it reaches as a share of its radius,
	// and [ r, g, b ]), lowest and highest (m, the heights its ground can be at), heightAt( lat, lon )
	// (m, its ground's height worked out, for a body that can: the Moon's and Mars's; else it's looked
	// for on what has loaded), level (the world's id if it has a level, level.js: see LEVEL_NEAR; else
	// null) }. Any flight is dropped, and the pin; the camera is where it was in the scene, so put it
	// somewhere.
	setBody( { earth, surface, ellipsoid, radius = EARTH_RADIUS, air = true, lowest = LOWEST, highest = HIGHEST, heightAt = null, level = null } ) {

		this.cancelFlight();
		this.setPin( null );
		this.earth = earth;
		this.surface = surface;
		this.ellipsoid = ellipsoid;
		this.body = { radius, air: air === true ? AIR : air || null, lowest, highest, heightAt, level };
		if ( this.body.air ) this.air.material.uniforms.colour.value.set( ...this.body.air.colour );
		this.controls.setEllipsoid( ellipsoid, earth );
		// GlobeControls' far plane is at the sphere's horizon: on a small lumpy world its peaks, tens of
		// kilometres over the sphere, show from further than that (as far again as the horizon from
		// the highest of them, half Vesta's radius).
		this.controls.farMargin = level ? Math.sqrt( highest * ( 2 * radius + highest ) ) / radius : 0;
		this.controls.setScene( surface );
		// Whatever it was doing (a drag, the inertia of a spin) was on the other body.
		this.controls.setCamera( this.camera );

	}

	// What a tap or a height check hits on the body shown now, changed without turning to another
	// (main.js: the Earth's own globe, then Google's tiles once the page has its Earth drive). The
	// frame, the pin and any flight stay as they are.
	setSurface( surface ) {

		this.surface = surface;
		this.controls.setScene( surface );

	}

	// On for the globe, off while driving (the drive moves the camera then).
	setEnabled( on ) {

		this.controls.enabled = on && ! this.flight;
		this.enabled = on;

	}

	touched() {

		this.lastTouch = performance.now();

	}

	update( dt ) {

		if ( this.flight ) this.fly( dt );
		else if ( this.controls.enabled ) {

			this.controls.update( dt );
			// Left alone with nothing picked, the globe turns as the Earth does: west to east.
			if ( ! this.pin && performance.now() - this.lastTouch > SPIN_AFTER * 1000 && this.altitude() > this.body.radius / 3 ) {

				_axis.set( 0, 0, 1 ).transformDirection( this.earth.matrixWorld );
				_centre.setFromMatrixPosition( this.earth.matrixWorld );
				_q.setFromAxisAngle( _axis, - SPIN * DEG * dt );
				this.camera.position.sub( _centre ).applyQuaternion( _q ).add( _centre );
				this.camera.quaternion.premultiply( _q );
				this.camera.updateMatrixWorld();

			}

		}

		// Sharper tiles keep loading under the pin: keep it on the ground.
		this.pinCheck += dt;
		if ( this.pin && this.pinCheck > RECHECK ) {

			this.pinCheck = 0;
			this.pin.height = this.surfaceHeight( this.pin.lat, this.pin.lon ) ?? this.pin.height;

		}

		this.updateAir();
		this.updatePin();

	}

	// Remember where the camera is on the Earth, or put it back there after the scene's frame moved
	// (a recentre, or the tiles' root arriving).
	capture() {

		this.camera.updateMatrixWorld();
		this.ecef.copy( this.camera.matrixWorld ).premultiply( _inverse.copy( this.earth.matrixWorld ).invert() );

	}

	restore() {

		_m.copy( this.ecef ).premultiply( this.earth.matrixWorld );
		_m.decompose( this.camera.position, this.camera.quaternion, _scale );
		this.camera.updateMatrixWorld();

	}

	// Where the camera is, as the point it looks at ({ lat, lon } in degrees, height in metres),
	// how far away that is (m), and its heading and pitch (degrees, pitch below 0 looks down). The
	// point is on whatever has loaded in front of the camera, else on the ellipsoid; the camera can
	// be below the ellipsoid (it's under sea level in many places), and then it's the point below it.
	pose() {

		const { ellipsoid, camera } = this;
		camera.updateMatrixWorld();
		_inverse.copy( this.earth.matrixWorld ).invert();
		_m.copy( camera.matrixWorld ).premultiply( _inverse );
		_pos.setFromMatrixPosition( _m );
		_forward.set( 0, 0, - 1 ).transformDirection( _m );
		_up.set( 0, 1, 0 ).transformDirection( _m );
		this.raycaster.set( camera.position, _a.set( 0, 0, - 1 ).transformDirection( camera.matrixWorld ) );
		this.raycaster.far = Infinity;
		let hit = this.raycaster.intersectObject( this.surface, true ).find( h => h.object.isMesh && h.object.visible );
		if ( hit && ! this.plausible( _focus.copy( hit.point ).applyMatrix4( _inverse ) ) ) hit = null;
		_ray.set( _pos, _forward );
		if ( hit ) _focus.copy( hit.point ).applyMatrix4( _inverse );
		else if ( ellipsoid.getPositionElevation( _pos ) < 0 ) ellipsoid.getPositionToSurfacePoint( _pos, _focus );
		else if ( ! ellipsoid.intersectRay( _ray, _focus ) ) ellipsoid.closestPointToRayEstimate( _ray, _focus );
		ellipsoid.getPositionToCartographic( _focus, _carto );
		ellipsoid.getEastNorthUpAxes( _carto.lat, _carto.lon, _east, _north, _normal );
		// Close to a world's ground with a level, the heading and pitch are against its level, as
		// place() turns them.
		if ( this.levelTurn( _carto.lat / DEG, _carto.lon / DEG, _pos.distanceTo( _focus ), _level ) ) for ( const axis of [ _east, _north, _normal ] ) axis.applyQuaternion( _level );
		const pitch = Math.asin( MathUtils.clamp( _forward.dot( _normal ), - 1, 1 ) );
		// Looking nearly straight down, which way is up the screen says the heading.
		const level = Math.abs( pitch ) > 80 * DEG ? _up : _forward;
		return {
			lat: _carto.lat / DEG,
			lon: _carto.lon / DEG,
			height: hit ? _carto.height : 0,
			distance: _pos.distanceTo( _focus ),
			heading: Math.atan2( level.dot( _east ), level.dot( _north ) ) / DEG,
			pitch: pitch / DEG,
		};

	}

	// How high the camera is over the ellipsoid (m).
	altitude() {

		_pos.copy( this.camera.position ).applyMatrix4( _inverse.copy( this.earth.matrixWorld ).invert() );
		return this.ellipsoid.getPositionElevation( _pos );

	}

	// Put the camera `distance` metres from a point, looking at it along heading and pitch.
	place( { lat, lon, height = 0, distance, heading = 0, pitch = - 90 } ) {

		this.ellipsoid.getObjectFrame( lat * DEG, lon * DEG, height, heading * DEG, pitch * DEG, 0, _m, CAMERA_FRAME );
		// Close to a world's ground with a level, turned from the sphere's up to the level's about the
		// point looked at.
		if ( this.levelTurn( lat, lon, distance, _level ) ) {

			_pos.setFromMatrixPosition( _m );
			_m.setPosition( 0, 0, 0 ).premultiply( _turn.makeRotationFromQuaternion( _level ) ).setPosition( _pos );

		}

		_forward.set( 0, 0, - 1 ).transformDirection( _m );
		_pos.setFromMatrixPosition( _m ).addScaledVector( _forward, - distance );
		_m.setPosition( _pos ).premultiply( this.earth.matrixWorld );
		_m.decompose( this.camera.position, this.camera.quaternion, _scale );
		this.camera.updateMatrixWorld();
		this.clip( height + distance * Math.max( 0, - Math.sin( pitch * DEG ) ) );

	}

	// On a world with a level, `distance` m from ( lat, lon ) (degrees): the turn (into `target`) from
	// the sphere's up there toward the level's, by as much of it as LEVEL_NEAR has at that distance.
	// False with no turn: another world, or far enough off.
	levelTurn( lat, lon, distance, target ) {

		const { level } = this.body;
		if ( ! level ) return false;
		const share = MathUtils.smoothstep( Math.log( LEVEL_NEAR[ 1 ] / Math.max( 1e-3, distance ) ) / Math.log( LEVEL_NEAR[ 1 ] / LEVEL_NEAR[ 0 ] ), 0, 1 );
		if ( share <= 0 ) return false;
		this.ellipsoid.getCartographicToNormal( lat * DEG, lon * DEG, _a );
		_q.setFromUnitVectors( _a, _b.fromArray( levelFrame( level, lat, lon ).up ) );
		target.identity().slerp( _q, share );
		return true;

	}

	// The whole Earth in view, centred on ( lat, lon ), filling most of the screen's smaller side.
	orbit( lat, lon ) {

		const { camera } = this;
		const vertical = camera.fov * DEG;
		const horizontal = 2 * Math.atan( Math.tan( vertical / 2 ) * camera.aspect );
		const angle = Math.min( vertical, horizontal ) * ( camera.aspect < 1 ? 0.33 : 0.38 );
		const { radius } = this.body;
		return { lat, lon, height: 0, distance: radius / Math.sin( angle ) - radius, heading: 0, pitch: - 90 };

	}

	// A pose like `to` (see pose()) but looking a little short of its point, so that the point shows
	// `lift` above the middle of the view (in the view's half-heights, 0 to 1) with a field of view of
	// `fov` degrees: on a phone the panel covers the bottom of the screen. `aside`: how far right of
	// the middle, in half-widths, beside a panel down the left. Ground taken as flat.
	lifted( to, lift, fov, aside = 0 ) {

		const down = - to.pitch * DEG;
		const above = Math.atan( lift * Math.tan( fov * DEG / 2 ) );
		if ( ! lift && ! aside || down - above < 5 * DEG ) return to;
		const shift = to.distance * ( Math.sin( down ) / Math.tan( down - above ) - Math.cos( down ) );
		const across = aside * to.distance * Math.tan( fov * DEG / 2 ) * this.camera.aspect;
		const heading = to.heading * DEG;
		// Metres in a degree of latitude and of longitude at the equator: on the Earth as geo.js has
		// them, on a round body (the Moon) the same.
		const earth = this.body.radius === EARTH_RADIUS;
		const north = earth ? 111132 : this.body.radius * DEG;
		const east = earth ? 111320 : north;
		return {
			...to,
			lat: to.lat - ( shift * Math.cos( heading ) - across * Math.sin( heading ) ) / north,
			lon: to.lon - ( shift * Math.sin( heading ) + across * Math.cos( heading ) ) / ( east * Math.max( 0.01, Math.cos( to.lat * DEG ) ) ),
		};

	}

	// Fly to a pose (see pose()): along the great circle, rising for a long way and coming down in
	// one smooth move. Resolves when it's there, or false if another flight took over. `ground`:
	// whether to come down onto the tiles' ground as sharper ones show where it is (see fly), which
	// isn't where the open sea's surface is (sea.js).
	flyTo( to, { duration, ground = true } = {} ) {

		const from = this.pose();
		to = { height: 0, heading: from.heading, pitch: - 60, ...to };
		this.ellipsoid.getCartographicToPosition( from.lat * DEG, from.lon * DEG, 0, _a );
		this.ellipsoid.getCartographicToPosition( to.lat * DEG, to.lon * DEG, 0, _b );
		const angle = _a.angleTo( _b );
		const arc = angle * this.body.radius;
		const near = Math.min( from.distance, to.distance );
		const far = Math.max( from.distance, to.distance );
		// Going far, the view climbs on the way so the trip is seen from high enough.
		const top = Math.min( Math.max( far, arc * 0.9 ), 4 * this.body.radius );
		const logs = [ Math.log( from.distance ), Math.log( to.distance ) ];
		const lift = top > far * 1.05 ? 2 * Math.log( top ) - ( logs[ 0 ] + logs[ 1 ] ) / 2 : ( logs[ 0 ] + logs[ 1 ] ) / 2;
		duration ??= MathUtils.clamp( 1.2 + arc / ( 0.47 * this.body.radius ) + Math.log( far / Math.max( near, 1 ) ) * 0.15, 1.2, 4.5 );

		this.flight?.resolve( false );
		return new Promise( resolve => {

			this.flight = { from, to, a: _a.clone(), b: _b.clone(), angle, logs, lift, time: 0, duration, resolve, check: 0, ground: null, onGround: ground };
			this.controls.enabled = false;

		} );

	}

	cancelFlight() {

		this.flight?.resolve( false );
		this.flight = null;
		this.controls.enabled = !! this.enabled;

	}

	fly( dt ) {

		const f = this.flight;
		f.time += dt;
		// Flying down to the ground, the height it's at is only known roughly until sharper tiles
		// load on the way: keep looking, and ease toward it. (Coming down to a guess that's too low
		// would end up under a mountain, where nothing shows.)
		f.check += dt;
		if ( f.onGround && f.to.distance < 1e5 && f.check > RECHECK ) {

			f.check = 0;
			f.ground = this.surfaceHeight( f.to.lat, f.to.lon ) ?? f.ground;

		}

		if ( f.ground !== null ) f.to.height += ( f.ground - f.to.height ) * Math.min( 1, dt * 3 );
		const t = Math.min( 1, f.time / f.duration );
		const e = t < 0.5 ? 4 * t * t * t : 1 - ( - 2 * t + 2 ) ** 3 / 2;
		// The point looked at moves along the ground a little ahead of the climb and descent.
		const g = Math.min( 1, e * 1.15 );
		slerp( f.a, f.b, f.angle, g, _pos );
		this.ellipsoid.getPositionToCartographic( _pos, _carto );
		const { from, to } = f;
		const log = ( 1 - e ) ** 2 * f.logs[ 0 ] + 2 * e * ( 1 - e ) * f.lift + e * e * f.logs[ 1 ];
		this.place( {
			lat: _carto.lat / DEG,
			lon: _carto.lon / DEG,
			height: MathUtils.lerp( from.height, to.height, e ),
			distance: Math.exp( log ),
			heading: from.heading + wrap( to.heading - from.heading ) * e,
			pitch: MathUtils.lerp( from.pitch, to.pitch, e ),
		} );
		if ( t < 1 ) return;
		this.flight = null;
		this.controls.enabled = !! this.enabled;
		// The controls pick up from here without a jolt.
		this.controls.setCamera( this.camera );
		f.resolve( true );

	}

	// Near and far clipping for a camera this high (m): GlobeControls sets them while it drives the
	// camera; flights and drives call this. Out to the horizon and 200 km past it; on a world with a
	// level, past it as far as the horizon from its highest ground over its lowest (Vesta's peaks 84
	// km over Rheasilvia's floor are seen from 226 km off).
	clip( altitude ) {

		const h = Math.max( 2, altitude );
		const { radius, level, lowest, highest } = this.body;
		const relief = highest - lowest;
		this.camera.near = MathUtils.clamp( h / 1000, 0.1, 5000 );
		this.camera.far = Math.sqrt( h * ( 2 * radius + h ) ) + ( level ? Math.sqrt( relief * ( 2 * radius + relief ) ) : 2e5 );
		this.camera.updateProjectionMatrix();

	}

	// The place under a point on the screen: on the tiles (with their height), or on the bare
	// ellipsoid where none have loaded. Null off the edge of the Earth.
	pick( x, y ) {

		const rect = this.canvas.getBoundingClientRect();
		_ndc.set( ( x - rect.left ) / rect.width * 2 - 1, - ( y - rect.top ) / rect.height * 2 + 1 );
		this.raycaster.setFromCamera( _ndc, this.camera );
		this.raycaster.far = Infinity;
		_inverse.copy( this.earth.matrixWorld ).invert();
		const hit = this.raycaster.intersectObject( this.surface, true ).find( h => h.object.isMesh && h.object.visible );
		if ( hit ) _pos.copy( hit.point ).applyMatrix4( _inverse );
		else if ( ! this.ellipsoid.intersectRay( _ray.copy( this.raycaster.ray ).applyMatrix4( _inverse ), _pos ) ) return null;
		this.ellipsoid.getPositionToCartographic( _pos, _carto );
		return { lat: _carto.lat / DEG, lon: _carto.lon / DEG, height: hit && this.plausible( _pos ) ? _carto.height : null };

	}

	// Whether a point (in the Earth's frame) is at a height the ground can really be: see LOWEST (or
	// the body's).
	plausible( point ) {

		const height = this.ellipsoid.getPositionElevation( point );
		return height >= this.body.lowest && height <= this.body.highest;

	}

	// The height (m above the ellipsoid) of whatever has loaded at ( lat, lon ), or null (nothing
	// there, or only tiles too coarse to tell).
	surfaceHeight( lat, lon ) {

		if ( this.body.heightAt ) return this.body.heightAt( lat, lon );
		const { ellipsoid } = this;
		ellipsoid.getCartographicToPosition( lat * DEG, lon * DEG, 12000, _pos ).applyMatrix4( this.earth.matrixWorld );
		ellipsoid.getCartographicToNormal( lat * DEG, lon * DEG, _normal ).transformDirection( this.earth.matrixWorld ).negate();
		this.raycaster.set( _pos, _normal );
		this.raycaster.far = 24000;
		const hit = this.raycaster.intersectObject( this.surface, true ).find( h => h.object.isMesh && h.object.visible );
		if ( ! hit ) return null;
		ellipsoid.getPositionToCartographic( _pos.copy( hit.point ).applyMatrix4( _inverse.copy( this.earth.matrixWorld ).invert() ), _carto );
		return _carto.height >= this.body.lowest && _carto.height <= this.body.highest ? _carto.height : null;

	}

	setPin( place ) {

		this.pin = place;
		this.pinElement.hidden = ! place;
		this.updatePin();

	}

	updatePin() {

		const { pin, pinElement, camera } = this;
		if ( ! pin ) return;
		const { ellipsoid } = this;
		ellipsoid.getCartographicToPosition( pin.lat * DEG, pin.lon * DEG, pin.height ?? 0, _pos ).applyMatrix4( this.earth.matrixWorld );
		ellipsoid.getCartographicToNormal( pin.lat * DEG, pin.lon * DEG, _normal ).transformDirection( this.earth.matrixWorld );
		// Out of sight round the back of the Earth, or off the screen.
		const facing = _normal.dot( _up.subVectors( camera.position, _pos ) ) > 0;
		_pos.project( camera );
		const shown = facing && this.enabled && Math.abs( _pos.x ) < 1.1 && Math.abs( _pos.y ) < 1.1 && _pos.z < 1;
		pinElement.hidden = ! shown;
		if ( ! shown ) return;
		const rect = this.canvas.getBoundingClientRect();
		pinElement.style.transform = `translate( ${ ( ( _pos.x + 1 ) / 2 * rect.width ).toFixed( 1 ) }px, ${ ( ( 1 - _pos.y ) / 2 * rect.height ).toFixed( 1 ) }px )`;

	}

	// The glow round the Earth from space, fading out on the way down (the heights it shows from, the
	// Earth's, scaled to the body's size).
	updateAir() {

		const { air, camera } = this;
		const { radius: size, air: glow } = this.body;
		_centre.setFromMatrixPosition( this.earth.matrixWorld );
		const altitude = camera.position.distanceTo( _centre ) - size;
		const scale = size / EARTH_RADIUS;
		air.visible = !! glow && this.enabled && altitude > AIR_FROM * scale;
		if ( ! air.visible ) return;
		const radius = this.ellipsoid.radius;
		const reach = 1 + glow.reach;
		air.matrix.makeScale( radius.x * reach, radius.y * reach, radius.z * reach ).premultiply( this.earth.matrixWorld );
		air.matrixWorldNeedsUpdate = true;
		air.material.uniforms.strength.value = MathUtils.clamp( ( altitude - AIR_FROM * scale ) / ( AIR_OVER * scale ), 0, 1 );

	}

}

function makeAtmosphere() {

	const material = new ShaderMaterial( {
		// sun: the way to the sun in the scene, and lit: how much the glow goes by it (main.js's day and
		// night on the Earth, daylight.js: the night side's glow faint), none for the other worlds.
		uniforms: { strength: { value: 1 }, colour: { value: new Vector3( ...AIR.colour ) }, sun: { value: new Vector3( 0, 1, 0 ) }, lit: { value: 0 } },
		vertexShader: /* glsl */`
			#include <common>
			#include <logdepthbuf_pars_vertex>
			varying vec3 vNormal;
			varying vec3 vView;
			varying vec3 vWorldNormal;
			void main() {
				vec4 mv = modelViewMatrix * vec4( position, 1.0 );
				vNormal = normalize( normalMatrix * normal );
				vWorldNormal = normalize( mat3( modelMatrix ) * normal );
				vView = normalize( - mv.xyz );
				gl_Position = projectionMatrix * mv;
				#include <logdepthbuf_vertex>
			}`,
		fragmentShader: /* glsl */`
			#include <logdepthbuf_pars_fragment>
			uniform float strength;
			uniform vec3 colour;
			uniform vec3 sun;
			uniform float lit;
			varying vec3 vNormal;
			varying vec3 vView;
			varying vec3 vWorldNormal;
			void main() {
				#include <logdepthbuf_fragment>
				// Seen from inside its far side, the shell is brightest just off the Earth's edge.
				float glow = pow( clamp( abs( dot( vNormal, vView ) ) / 0.24, 0.0, 1.0 ), 1.6 );
				// Over the night side, faint.
				glow *= mix( 1.0, 0.12 + 0.88 * smoothstep( - 0.3, 0.25, dot( normalize( vWorldNormal ), sun ) ), lit );
				gl_FragColor = vec4( colour * glow * strength, 1.0 );
			}`,
		side: BackSide,
		blending: AdditiveBlending,
		transparent: true,
		depthWrite: false,
	} );
	const air = new Mesh( new SphereGeometry( 1, 96, 48 ), material );
	air.name = 'atmosphere';
	air.matrixAutoUpdate = false;
	air.frustumCulled = false;
	air.raycast = () => {};
	return air;

}

// Spherical interpolation between the points a and b (angle apart, seen from the Earth's centre),
// with their lengths lerped.
function slerp( a, b, angle, t, target ) {

	if ( angle < 1e-6 ) return target.lerpVectors( a, b, t );
	const sa = Math.sin( ( 1 - t ) * angle ) / Math.sin( angle );
	const sb = Math.sin( t * angle ) / Math.sin( angle );
	const length = MathUtils.lerp( a.length(), b.length(), t );
	return target.copy( a ).multiplyScalar( sa ).addScaledVector( b, sb ).setLength( length );

}

function wrap( degrees ) {

	return MathUtils.euclideanModulo( degrees + 180, 360 ) - 180;

}
