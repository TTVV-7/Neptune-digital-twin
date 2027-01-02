import { AdditiveBlending, BoxGeometry, BufferAttribute, CanvasTexture, Color, InstancedMesh, Matrix4, MeshLambertMaterial, NormalBlending, Quaternion, SRGBColorSpace, Sprite, SpriteMaterial, Vector3 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createCrashFx } from '../crash-fx.js';
import { createCarDamage } from './car-damage.js';

// How a bad crash looks in City Drive, on top of what it leaves on the wall (damage.js).
//
// - A plane flown into something (src/plane.js's flownInto): glancing, it scrapes along it and flies on.
//   With the ram it goes through, as the car does (workshop.js). Without, its wings are torn off in a
//   fireball and what's left is the car: into the building on that floor, stopped in its rubble, or
//   thrown back off what doesn't break (a landmark, a bridge, a hillside) to roll over down on the street.
// - A hit dents the car where it's met, and a hard one knocks parts off it (car-damage.js): its own doors,
//   hood, bumpers and wheels, which it then does without till it's mended. Its wheels roll away.
// - A wipeout rolls on over and over (drive.js's `tumbles`), shedding parts as it goes.
// - Wrecked, it's blown into the air and burns black, then it's put back together.
//
// The worst are slowed down for a moment (pace()), unless less motion's asked for.

// Flown into a wall at this (m/s) or more, and this square on (the sine of it), it's a crash; slower is a bonk.
export const CRASH = { least: 8, square: 0.6, most: 32 };
// Hit at this (m/s) or more a car loses bits, and at `slow` it's shown slowed down.
const LOOSE = 7.5, BITS = 11, SLOW = 18;
const GRAVITY = 9.81, LIE = 13, EACH = 24;
const PACE = { slow: 0.3, hold: 0.45, back: 0.35 };

// The plane's wings.
const SKIN = new Color( 0xdde3ea );

/** What a plane met at ( ve, vn ) m/s, `into` of that into the wall, does: 'bonk', 'slide' or 'crash'. */
export function meets( ve, vn, into ) {

	const speed = Math.hypot( ve, vn );
	if ( speed < CRASH.least || into <= 0 ) return 'bonk';
	if ( into >= CRASH.least && into >= speed * CRASH.square ) return 'crash';
	return 'slide';

}

/** The share of its usual speed the world runs at, `t` s after a crash worth seeing. */
export const paceAt = t => t < 0 || t >= PACE.hold + PACE.back ? 1 : t < PACE.hold ? PACE.slow : PACE.slow + ( 1 - PACE.slow ) * ( t - PACE.hold ) / PACE.back;

function painted( geometry, hex ) {

	const hue = new Color( hex ), list = new Float32Array( geometry.attributes.position.count * 3 );
	for ( let i = 0; i < list.length; i += 3 ) hue.toArray( list, i );
	geometry.setAttribute( 'color', new BufferAttribute( list, 3 ) );
	return geometry;

}

const SHAPES = {
	// (Bent across the middle.)
	panel: () => mergeGeometries( [ painted( new BoxGeometry( 1.05, 0.04, 0.5 ).rotateX( 0.28 ).translate( 0, 0, 0.24 ), 0xffffff ), painted( new BoxGeometry( 0.95, 0.04, 0.45 ).rotateX( - 0.3 ).translate( 0.03, 0, - 0.2 ), 0xffffff ) ] ),
};

// Fire boiling over: soft lumps, not one round glow.
function blazeTexture() {

	const canvas = document.createElement( 'canvas' );
	canvas.width = canvas.height = 128;
	const c = canvas.getContext( '2d' );
	let seed = 7;
	const random = () => ( seed = ( seed * 16807 ) % 2147483647 ) / 2147483647;
	for ( let i = 0; i < 34; i ++ ) {

		const a = random() * Math.PI * 2, off = Math.sqrt( random() ) * 38, r = 10 + random() * 16, x = 64 + Math.cos( a ) * off, y = 64 + Math.sin( a ) * off;
		const g = c.createRadialGradient( x, y, 0, x, y, r );
		g.addColorStop( 0, `rgba(255,255,255,${ 0.25 + random() * 0.3 })` );
		g.addColorStop( 1, 'rgba(255,255,255,0)' );
		c.fillStyle = g;
		c.fillRect( 0, 0, 128, 128 );

	}

	return new CanvasTexture( canvas );

}

/**
 * @param scene, driver, sfx ( name, level ) => void
 * @param small a phone
 * @param floorAt ( x, z ) => the height of what's under a spot of the scene
 * @param ride () => the group of what's driven
 * @param calm () => less motion's asked for
 * @param indoors () => in a building
 * @param afloat () => it's a boat now
 * @param hurt () => how hurt the car is, 0 to 1
 * @param ready ( object ) => makes the shaders it needs ahead of time
 */
export function createCrashes( { scene, driver, sfx, small = false, floorAt, ride, calm = () => false, indoors = () => false, afloat = () => false, hurt = () => 0, ready } ) {

	const fx = createCrashFx( { parent: scene, detail: () => small ? 0.5 : 1 } );
	const _m = new Matrix4(), _q = new Quaternion(), _v = new Vector3(), _s = new Vector3(), _axis = new Vector3(), _hue = new Color(), _still = new Quaternion(), _up = new Vector3( 0, 1, 0 );
	const worn = createCarDamage( { small, ready } );
	const state = { car: worn.state, get paint() { return paint; }, crashes: 0, slides: 0, tumbles: 0, wrecks: 0, since: Infinity, get bits() { return bits.length; }, get lying() { return bits.filter( b => b.still && b.flat ).map( b => [ b.part?.kind, +Math.abs( _axis.copy( b.flat ).applyQuaternion( b.q ).y ).toFixed( 2 ) ] ); }, get fires() { return fx.busy.fires; } };

	// --- bits of car, and wings ------------------------------------------------------------------------

	const pools = {}, stuff = new MeshLambertMaterial( { vertexColors: true } );
	for ( const [ name, shape ] of Object.entries( SHAPES ) ) {

		const mesh = new InstancedMesh( shape(), stuff, EACH );
		mesh.name = `crash-${ name }`;
		mesh.frustumCulled = false;
		mesh.castShadow = true;
		mesh.userData.noCollide = true;
		for ( let i = 0; i < EACH; i ++ ) { mesh.setMatrixAt( i, _m.makeScale( 0, 0, 0 ) ); mesh.setColorAt( i, _hue.set( 0xffffff ) ); }
		scene.add( mesh );
		pools[ name ] = { mesh, next: 0 };

	}

	// What's flying or lying about: { slot of a pool, or its own object }.
	const bits = [];
	const between = ( a, b ) => a + Math.random() * ( b - a );
	function letGo( bit ) {

		if ( bit.pool ) {

			bit.pool.mesh.setMatrixAt( bit.slot, _m.makeScale( 0, 0, 0 ) );
			bit.pool.mesh.instanceMatrix.needsUpdate = true;

		} else {

			bit.object.removeFromParent();
			if ( bit.kit && -- bit.kit.left === 0 ) bit.kit.dispose();

		}

	}

	function fling( bit ) {

		// (A part put back on the car and knocked off again.)
		const old = bit.object ? bits.findIndex( b => b.object === bit.object ) : - 1;
		if ( old >= 0 ) bits.splice( old, 1 );
		bits.push( Object.assign( bit, { age: 0, still: false } ) );

	}

	function shed( name, at, velocity, hex, scale ) {

		const pool = pools[ name ], slot = pool.next;
		pool.next = ( slot + 1 ) % EACH;
		const old = bits.findIndex( bit => bit.pool === pool && bit.slot === slot );
		if ( old >= 0 ) bits.splice( old, 1 );
		pool.mesh.setColorAt( slot, _hue.set( hex ) );
		pool.mesh.instanceColor.needsUpdate = true;
		fling( { pool, slot, half: 0.08, p: at.clone(), v: velocity, q: new Quaternion().random(), w: new Vector3( between( - 9, 9 ), between( - 9, 9 ), between( - 9, 9 ) ), size: scale * between( 0.6, 1.15 ) } );

	}

	// The car's own paint: the colour there's most of on it, or of the part that's named for its paint.
	// (Read as it's first driven, not in the middle of a crash.)
	let painter = null, paint = 0xb9bec4;
	function readPaint() {

		const group = ride();
		if ( ! group || painter === group ) return;
		painter = group;
		paint = 0xb9bec4;
		let best = 0;
		const seen = new Map();
		group.traverse( o => {

			for ( const m of o.isMesh && ! /^fitting/.test( o.parent?.name ) ? [ o.material ].flat() : [] ) {

				if ( ! m.color || m.transparent || /glass|tyre|tire|wheel|skin|trim|rim|light|lamp|interior|seat/i.test( `${ m.name } ${ o.name }` ) ) continue;
				const own = seen.get( m ) ?? { many: 0, hex: paintIn( o, m ) };
				seen.set( m, own );
				own.many += o.geometry.attributes.position.count;
				if ( own.hex === null ) continue;
				const { s, l } = _hue.set( own.hex ).getHSL( { h: 0, s: 0, l: 0 } ), score = own.many * ( /paint|body|shell|coat/i.test( m.name ) ? 20 : 1 ) * ( 0.3 + s ) * ( l < 0.05 ? 0.1 : 1 );
				if ( score > best ) { best = score; paint = own.hex; }

			}

		} );

	}

	// The colour there's most of in a mesh's picture (where its corners lie on it), tinted; null if it can't be read.
	function paintIn( { geometry: { attributes } }, { map, color } ) {

		if ( ! map ) return color.getHex();
		if ( ! attributes.uv || ! map.image ) return null;
		try {

			const size = 64, canvas = document.createElement( 'canvas' );
			canvas.width = canvas.height = size;
			const c = canvas.getContext( '2d', { willReadFrequently: true } );
			c.drawImage( map.image, 0, 0, size, size );
			const { data } = c.getImageData( 0, 0, size, size ), counts = new Map(), { uv } = attributes;
			for ( let i = 0, step = Math.max( 1, Math.floor( uv.count / 600 ) ); i < uv.count; i += step ) {

				const u = uv.getX( i ), v = map.flipY ? 1 - uv.getY( i ) : uv.getY( i );
				const at = 4 * ( Math.floor( ( u - Math.floor( u ) ) * size ) % size + size * ( Math.floor( ( v - Math.floor( v ) ) * size ) % size ) ), rgb = [ data[ at ], data[ at + 1 ], data[ at + 2 ] ];
				// (Black's its tyres and gaps.)
				if ( Math.max( ...rgb ) < 40 ) continue;
				const key = rgb.map( n => n >> 5 ).join(), one = counts.get( key ) ?? { many: 0, rgb };
				one.many ++;
				counts.set( key, one );

			}

			const most = [ ...counts.values() ].sort( ( a, b ) => b.many - a.many )[ 0 ];
			return most ? _hue.setRGB( ...most.rgb.map( n => n / 255 ), SRGBColorSpace ).multiply( color ).getHex() : null;

		} catch { return null; }

	}

	// The car's own parts thrown off it, along `way` (the scene's) at about `speed` m/s, each out to its own side.
	function throwParts( parts, way, speed ) {

		for ( const { object, kind, half, radius, flat, out, part } of parts ) {

			scene.add( object );
			_v.copy( out ).multiplyScalar( between( 2, 4.5 ) + speed * 0.15 ).addScaledVector( way, speed * between( 0.35, 0.9 ) );
			_v.y += kind === 'wheel' ? between( 1.5, 4 ) : kind === 'hood' ? between( 5, 8 ) : between( 2, 4.5 );
			// (Over and over the way it's going: a hood's flipped up over the roof, a bumper cartwheels.)
			const w = new Vector3( _v.z, 0, - _v.x ).normalize().multiplyScalar( between( 5, 11 ) ).add( _axis.set( between( - 2, 2 ), between( - 5, 5 ), between( - 2, 2 ) ) );
			fling( { object, part, half: Math.max( 0.04, half ), radius, flat, p: object.position, v: _v.clone(), q: object.quaternion, w, scale: object.scale.clone() } );

		}

	}

	// `many` parts off the car at `at` (the scene's), `wheels` of them wheels at most; what it hasn't left to lose
	// comes off as scraps of it.
	function shedBits( at, way, speed, many, wheels = 1 ) {

		many = Math.min( many, small ? 4 : 8 );
		const parts = worn.tear( at, many, wheels );
		throwParts( parts, way, speed );
		for ( let i = 0; i < Math.min( small ? 2 : 4, many + 1 - parts.length ); i ++ ) {

			_v.set( between( - 1, 1 ), 0, between( - 1, 1 ) ).normalize().multiplyScalar( speed * 0.45 ).addScaledVector( way, speed * between( 0.4, 1 ) );
			_v.y = between( 2.5, 4 + speed * 0.3 );
			shed( 'panel', _s.copy( at ).add( _axis.set( between( - 0.7, 0.7 ), between( 0.1, 0.7 ), between( - 0.7, 0.7 ) ) ), _v.clone(), paint, driver.width < 1.6 ? 0.22 : 0.34 );

		}

	}

	// A wheel bowling along on its own: upright, turning as it goes, wobbling as it slows, then over onto its side.
	const _side = new Vector3();
	function bowl( bit, dt ) {

		const { v, p, q } = bit, fast = Math.hypot( v.x, v.z ), floor = floorAt( p.x, p.z, p.y );
		p.x += v.x * dt;
		p.z += v.z * dt;
		v.y -= GRAVITY * dt;
		p.y += v.y * dt;
		if ( p.y < floor + bit.radius ) { p.y = floor + bit.radius; v.y = v.y < - 1.5 ? - v.y * 0.45 : 0; }
		const slower = Math.max( 0, 1 - dt * 1.6 / Math.max( 0.5, fast ) );
		v.x *= slower;
		v.z *= slower;
		// Its axle level, across the way it's going.
		_side.set( 1, 0, 0 ).applyQuaternion( q );
		if ( fast > 0.2 ) _axis.set( v.z, 0, - v.x ).divideScalar( fast ).multiplyScalar( _side.x * v.z - _side.z * v.x < 0 ? - 1 : 1 );
		else _axis.copy( _side ).setY( 0 ).normalize();
		_axis.y = Math.sin( bit.age * 9 ) * 0.28 * Math.max( 0, 1 - fast / 4 );
		q.premultiply( _q.setFromUnitVectors( _side, _axis.normalize() ).slerp( _still, Math.max( 0, 1 - dt * 12 ) ) );
		if ( fast > 0.05 ) q.premultiply( _q.setFromAxisAngle( _axis.set( v.z / fast, 0, - v.x / fast ), fast * dt / bit.radius ) );
		if ( fast < 1.2 ) { bit.bowling = false; bit.falling = 0.5; }

	}

	// Over onto its side, in half a second.
	function topple( bit, dt ) {

		bit.falling -= dt;
		_side.copy( bit.flat ).applyQuaternion( bit.q );
		_q.setFromUnitVectors( _side, _axis.set( 0, _side.y < 0 ? - 1 : 1, 0 ) ).slerp( _still, Math.max( 0, 1 - dt / Math.max( dt, bit.falling + dt ) ) );
		bit.q.premultiply( _q );
		const tip = Math.abs( _side.applyQuaternion( _q ).y );
		bit.p.y = floorAt( bit.p.x, bit.p.z, bit.p.y ) + bit.radius * Math.sqrt( Math.max( 0, 1 - tip * tip ) ) + bit.half * tip;
		if ( bit.falling <= 0 ) { bit.falling = 0; bit.still = true; }

	}

	function tearOff( kit, way, speed ) {

		if ( ! kit ) return;
		const pieces = kit.pieces(), owner = { left: pieces.length, dispose: kit.dispose };
		for ( const [ i, object ] of pieces.entries() ) {

			object.updateWorldMatrix( true, false );
			scene.attach( object );
			// (Each wing out to its own side, the fin up over the top.)
			const side = i < 2 ? ( i ? 1 : - 1 ) : 0;
			_v.copy( way ).multiplyScalar( speed * between( 0.25, 0.5 ) ).add( _axis.set( way.z, 0, - way.x ).multiplyScalar( - side * between( 3, 6 ) ) );
			_v.y = i < 2 ? between( 2, 5 ) : between( 5, 8 );
			fling( { object, kit: owner, half: 0.12, p: object.position, v: _v.clone(), q: object.quaternion, w: new Vector3( between( - 5, 5 ), between( - 7, 7 ), side * between( 4, 9 ) ), scale: object.scale.clone() } );

		}

		kit.group.removeFromParent();

	}

	function moveBits( dt ) {

		for ( let i = bits.length - 1; i >= 0; i -- ) {

			const bit = bits[ i ];
			bit.age += dt;
			if ( bit.age >= LIE ) { letGo( bit ); bits.splice( i, 1 ); continue; }
			const left = Math.min( 1, ( LIE - bit.age ) / 1.2 );
			if ( bit.bowling ) bowl( bit, dt );
			else if ( bit.falling > 0 ) topple( bit, dt );
			else if ( ! bit.still ) {

				bit.v.y -= GRAVITY * dt;
				bit.p.addScaledVector( bit.v, dt );
				const turn = bit.w.length();
				if ( turn > 0.01 ) bit.q.premultiply( _q.setFromAxisAngle( _axis.copy( bit.w ).divideScalar( turn ), turn * dt ) );
				const floor = floorAt( bit.p.x, bit.p.z, bit.p.y ) + bit.half;
				if ( bit.p.y < floor && bit.v.y < 0 ) {

					bit.p.y = floor;
					if ( bit.v.y < - 5 && ! small ) fx.scrape( bit.p, floor - bit.half );
					if ( bit.radius && Math.hypot( bit.v.x, bit.v.z ) > 1.5 ) { bit.bowling = true; bit.v.y *= - 0.5; } else if ( bit.radius ) bit.falling = 0.5;
					else if ( bit.v.y > - 1.6 ) {

						// Lying flat, the way it's fallen.
						bit.still = true;
						_axis.copy( bit.flat ?? _up ).applyQuaternion( bit.q );
						bit.q.premultiply( _q.setFromUnitVectors( _axis, _s.set( 0, _axis.y < 0 ? - 1 : 1, 0 ) ) );

					} else {

						bit.v.y *= - 0.36;
						bit.v.x *= 0.68;
						bit.v.z *= 0.68;
						bit.w.multiplyScalar( 0.6 );

					}

				}

			} else if ( left === 1 && bit.set ) continue;
			bit.set = bit.still;
			if ( bit.pool ) {

				bit.pool.mesh.setMatrixAt( bit.slot, _m.compose( bit.p, bit.q, _s.setScalar( bit.size * left ) ) );
				bit.pool.mesh.instanceMatrix.needsUpdate = true;

			} else {

				bit.object.scale.copy( bit.scale ).multiplyScalar( Math.max( 0.001, left ) );
				if ( bit.part ) worn.follow( bit.part, bit.object );

			}

		}

	}

	// --- the blast ---------------------------------------------------------------------------------------

	const blaze = blazeTexture(), BLASTS = small ? 14 : 30;
	const puffs = Array.from( { length: BLASTS }, () => {

		const sprite = new Sprite( new SpriteMaterial( { map: blaze, transparent: true, depthWrite: false, opacity: 0 } ) );
		sprite.visible = false;
		sprite.renderOrder = 3;
		scene.add( sprite );
		return { sprite, v: new Vector3(), age: 9, life: 1, from: 1, to: 1, hot: true, turn: 0, wait: 0 };

	} );
	let nextPuff = 0;
	function puff( at, v, { life, from, to, hot, wait = 0, floor = - Infinity } ) {

		const p = puffs[ nextPuff ];
		nextPuff = ( nextPuff + 1 ) % BLASTS;
		Object.assign( p, { life, from, to, hot, wait, floor, age: 0, turn: between( - 1, 1 ) } );
		p.v.copy( v );
		p.sprite.position.copy( at );
		p.sprite.material.rotation = Math.random() * 6;
		p.sprite.material.blending = hot ? AdditiveBlending : NormalBlending;
		p.sprite.visible = false;

	}

	// A fireball at `at`, `size` m across or so, its smoke rolling up after it.
	function blast( at, size, push = _v.set( 0, 0, 0 ) ) {

		const way = push.clone(), v = new Vector3(), spot = new Vector3(), many = small ? 5 : 11, floor = under( at );
		puff( at, v.set( 0, 0, 0 ), { life: 0.16, from: size * 1.2, to: size * 2.1, hot: true, floor } );
		for ( let i = 0; i < many; i ++ ) {

			v.set( between( - 1, 1 ), between( - 0.3, 1 ), between( - 1, 1 ) ).normalize();
			spot.copy( at ).addScaledVector( v, size * 0.16 );
			puff( spot, v.multiplyScalar( size * between( 0.5, 1.2 ) ).addScaledVector( way, 0.25 ), { life: between( 0.45, 0.85 ), from: size * 0.35, to: size * between( 0.7, 1.05 ), hot: true, floor } );

		}

		for ( let i = 0; i < ( small ? 3 : 7 ); i ++ ) {

			v.set( between( - 1, 1 ), 0, between( - 1, 1 ) ).multiplyScalar( size * 0.25 );
			spot.copy( at ).add( v );
			puff( spot, v.setY( between( 1.5, 3.5 ) ), { life: between( 1.6, 2.6 ), from: size * 0.5, to: size * between( 1.1, 1.6 ), hot: false, wait: between( 0.12, 0.4 ) } );

		}

	}

	function moveBlast( dt ) {

		for ( const p of puffs ) {

			if ( p.age >= p.life ) { p.sprite.visible = false; continue; }
			if ( p.wait > 0 ) { p.wait -= dt; continue; }
			p.age += dt;
			const t = Math.min( 1, p.age / p.life ), m = p.sprite.material;
			p.sprite.visible = true;
			p.sprite.position.addScaledVector( p.v, dt );
			p.v.multiplyScalar( Math.max( 0, 1 - 2.2 * dt ) );
			if ( ! p.hot ) p.v.y += 1.2 * dt;
			p.sprite.scale.setScalar( p.from + ( p.to - p.from ) * ( 1 - ( 1 - t ) ** 3 ) );
			m.rotation += p.turn * dt;
			// (Kept up off the ground: sunk in it, it's cut off along a straight line.)
			p.sprite.position.y = Math.max( p.sprite.position.y, p.floor + p.sprite.scale.y * 0.36 );
			// White hot, orange, then dull red as it goes.
			if ( p.hot ) m.color.setRGB( 1.25 - 0.7 * t, Math.max( 0.04, 0.62 - 0.75 * t ), Math.max( 0, 0.26 - 0.8 * t ) );
			else m.color.setScalar( 0.05 + 0.1 * t );
			m.opacity = p.hot ? ( 1 - t ) ** 0.8 : 0.75 * Math.min( 1, t * 7 ) * ( 1 - t );

		}

	}

	// --- what happens --------------------------------------------------------------------------------------

	const middle = new Vector3(), way = new Vector3(), burning = { at: new Vector3(), left: 0, next: 0 };
	const under = at => floorAt( at.x, at.z, at.y );
	const slowDown = () => { if ( ! calm() ) state.since = 0; };
	// What's left of it burns for `seconds`, wherever it goes.
	function burn( seconds ) {

		if ( burning.left <= 0 ) fx.ignite( burning.at, seconds );
		burning.left = Math.max( burning.left, seconds );

	}

	driver.tumbles = true;
	driver.flownInto = ( ve, vn, wall ) => {

		const into = - ( ve * wall.east + vn * wall.north ), speed = Math.hypot( ve, vn );
		if ( into <= 0 ) return null;
		// (Its wings are as wide again on each side.)
		wall.wings = driver.width * 1.35;
		if ( driver.power?.through && driver.goesThrough?.( ve, vn, wall ) ) return 'through';
		const what = meets( ve, vn, into );
		if ( what === 'bonk' ) return null;
		way.set( - ve / speed, 0, vn / speed );
		if ( what === 'slide' ) {

			// Turned along it, a little slower, in sparks.
			state.slides ++;
			const te = ve + wall.east * into, tn = vn + wall.north * into, along = Math.hypot( te, tn );
			driver.heading += Math.sign( vn * te - ve * tn ) * Math.asin( Math.min( 1, into / speed ) ) * 180 / Math.PI;
			driver.course = driver.heading;
			driver.speed = Math.max( 0, along - into * 0.4 );
			// (Held off it, so a wing's not left in it.)
			driver.east += wall.east * 0.35;
			driver.north += wall.north * 0.35;
			const { point } = driver.contact( wall );
			driver.scraping = 0.15;
			driver.scrapeAt.at.copy( point );
			driver.scrapeAt.normal.set( - wall.east, 0, wall.north );
			driver.scrapeAt.speed = along;
			if ( into > 4 ) { fx.scrape( point, point.y - 0.5 ); driver.shake = Math.max( driver.shake ?? 0, 0.1 ); driver.onWall?.( Math.min( into, 12 ), wall ); }
			return 'slid';

		}

		// The end of it as a plane.
		state.crashes ++;
		const { point } = driver.contact( wall ), at = point.clone(), hard = Math.min( 1, into / 45 );
		const normal = new Vector3( - wall.east, 0, wall.north );
		tearOff( driver.aircraft.breakApart(), normal, 8 + 10 * hard );
		// As fast as a car might come at it: in at that, or off it.
		const less = Math.min( 1, CRASH.most / speed );
		ve *= less;
		vn *= less;
		driver.setVelocity( ve, vn );
		driver.pitch = driver.roll = 0;
		driver.air?.q.setFromAxisAngle( _axis.set( 0, 1, 0 ), - driver.heading * Math.PI / 180 + Math.PI );
		blast( at, 5 + 4 * hard, normal );
		fx.burst( { at, push: _s.copy( normal ).multiplyScalar( 6 ), paint: SKIN, floor: under( at ), hard: false } );
		// (Burning on the outside of the hole: the camera's just within it, once the car's in there.)
		fx.ignite( at.clone().addScaledVector( normal, 0.6 ), 6 );
		sfx?.( 'building' );
		sfx?.( 'wreck' );
		slowDown();
		burn( 4 );
		if ( driver.goesThrough?.( ve, vn, wall ) ) {

			worn.burn( 0.5 );
			worn.dent( at, normal, 24 );
			shedBits( at, normal, 7, 3 );
			return 'crashed';

		}

		// (Nothing to go into: off it, and down.)
		driver.onWall?.( into * less, wall );
		driver.impact?.( into * less, point, wall );
		worn.burn( 0.5 );
		shedBits( at, normal, 9, 5 );
		const back = 3 + 6 * hard, te = ve + wall.east * into * less, tn = vn + wall.north * into * less;
		driver.setVelocity( te * 0.4 + wall.east * back, tn * 0.4 + wall.north * back );
		driver.sendTumbling( { vy: 3 + 2 * hard, bounces: 3 } );
		if ( driver.air ) driver.air.wall = { east: wall.east, north: wall.north, until: driver.clock + 0.6 };
		return 'crashed';

	};

	// What's down on the road of it, dented: a spot of its underside as it lies.
	const dentUnder = into => worn.dent( _s.copy( middle ).add( _axis.set( between( - 1, 1 ) * driver.half.x, - 3, between( - 1, 1 ) * driver.half.z ) ), _up, into );
	// Down on its roof or side at speed: bits of it off, and again at each bounce.
	driver.onWipeout = power => {

		if ( afloat() ) return;
		state.tumbles ++;
		driver.middle( middle );
		way.set( - Math.sin( driver.course * Math.PI / 180 ), 0, Math.cos( driver.course * Math.PI / 180 ) );
		dentUnder( 8 + Math.abs( driver.speed ) * 0.4 );
		if ( power > 0.45 || Math.abs( driver.speed ) > 12 ) shedBits( middle, way, 4 + Math.abs( driver.speed ) * 0.5, 2 + Math.round( power * 3 ) );
		sfx?.( 'wall', 0.4 + power * 0.6 );
		if ( driver.air?.tumble && Math.abs( driver.speed ) > SLOW ) slowDown();

	};
	driver.onTumble = ( power, ground ) => {

		driver.middle( middle );
		fx.scrape( middle, ground );
		way.set( - Math.sin( driver.course * Math.PI / 180 ), 0, Math.cos( driver.course * Math.PI / 180 ) );
		dentUnder( 6 + power * 14 );
		if ( power > 0.35 ) shedBits( middle, way, 3 + Math.abs( driver.speed ) * 0.4, 1 );
		sfx?.( 'bins', 0.4 + power * 0.5 );

	};

	let limit = 0, before = 0, grind = 0;
	const rubbing = [];
	// Put back together, and what was lying about's gone back on it.
	function mend() {

		if ( ! worn.mend() ) return;
		for ( const bit of bits ) if ( bit.part ) bit.age = Math.max( bit.age, LIE - 0.5 );
		sfx?.( 'trick', 0.7 );

	}

	return {
		mend,
		state, fx,
		// A ride about to be driven, before its materials are copied; and what they're given (ride-shine.js's dress).
		wear: pivot => worn.take( pivot ), worn,
		// How fast the world runs just now (1, or slower in the thick of a bad one). `dt`: the real time gone by.
		pace( dt ) {

			if ( state.since === Infinity ) return 1;
			state.since += dt;
			const pace = paceAt( state.since );
			if ( pace === 1 ) state.since = Infinity;
			return pace;

		},
		// The car stopped by a wall, `into` m/s into it at `at`: bits off its front, its tail kicked up.
		hit( at, normal, into, brokeIn ) {

			// Dented where it's met it; not so hard, and something's only knocked loose.
			worn.dent( at, normal, into );
			if ( into < BITS || state.since === 0 ) { if ( into > LOOSE ) worn.loosen( at ); return; }
			shedBits( at, normal, 3 + into * 0.22, Math.min( 5, Math.round( ( into - BITS ) / 5 ) + 1 ), into < SLOW ? 0 : 1 );
			// Something shaken loose at the other end of it too, and that bent: the end it's seen from.
			_v.copy( driver.middle( middle ) ).addScaledVector( normal, driver.half.z * 1.1 );
			worn.loosen( _v, 'trunk' );
			worn.dent( _v.add( _axis.set( normal.z, 0, - normal.x ).multiplyScalar( ( Math.random() < 0.5 ? - 1 : 1 ) * driver.half.x ) ), _axis.copy( normal ).negate().setY( - 0.5 ).normalize(), into * 0.55 );
			fx.scrape( at, under( at ) );
			if ( driver.body && driver.grounded ) driver.body.pitch.speed -= Math.min( 2.6, into * 0.1 );
			if ( into >= SLOW && ! brokeIn ) slowDown();

		},
		// Wrecked: blown up, over and down again, thrown the way `away` ({ east, north, speed }) if it's off a wall.
		wreck( away = null ) {

			state.wrecks ++;
			limit = Math.abs( driver.speed );
			if ( ! driver.active || afloat() || driver.aircraft?.on ) return;
			driver.middle( middle );
			const inside = indoors();
			blast( middle, inside ? 3 : 6 );
			fx.burst( { at: middle.clone(), push: _s.set( Math.random() - 0.5, 0, Math.random() - 0.5 ), paint: _hue.set( paint ).clone(), floor: under( middle ), hard: false } );
			dentUnder( 20 );
			shedBits( middle, way.set( 0, 0, 0 ), 9, 7, 3 );
			worn.burn( 1 );
			burn( 2.4 );
			slowDown();
			driver.shake = Math.max( driver.shake ?? 0, 0.3 );
			if ( away ) { driver.setVelocity( away.east * away.speed, away.north * away.speed ); limit = away.speed; }
			// (Under a ceiling, or already going over, there's no room for it.)
			if ( inside || driver.air?.wipeout || driver.physical ) return;
			const side = Math.random() < 0.5 ? - 1 : 1;
			driver.sendTumbling( { vy: 6.5, bounces: 1, spin: new Vector3( between( - 1.2, 1.2 ), between( - 1, 1 ), side * 5.2 ) } );
			if ( away && driver.air ) driver.air.wall = { east: away.east, north: away.north, until: driver.clock + 0.6 };

		},
		// While it's wrecked, what speed it had runs out.
		slow( dt ) {

			limit = Math.max( 0, limit - 11 * dt );
			if ( Math.abs( driver.speed ) > limit ) driver.speed = Math.sign( driver.speed ) * limit;

		},
		update( dt ) {

			if ( driver.active ) readPaint();
			if ( burning.left > 0 ) {

				burning.left -= dt;
				if ( driver.active ) driver.middle( burning.at ).y += driver.height * 0.35;
				// Flames off the top of it, over the sparks and smoke.
				burning.next -= dt;
				if ( burning.next <= 0 && ! indoors() ) {

					burning.next = small ? 0.14 : 0.06;
					_s.set( between( - 0.7, 0.7 ), between( - 0.2, 0.2 ), between( - 0.7, 0.7 ) ).add( burning.at );
					puff( _s, _v.set( 0, between( 1.5, 3 ), 0 ), { life: between( 0.3, 0.55 ), from: between( 0.9, 1.5 ), to: 0.4, hot: true } );

				}

			}

			if ( driver.active ) {

				// Mended, however that came about.
				const much = hurt();
				if ( much < 0.005 && before >= 0.005 ) mend();

				before = much;
				const off = worn.update( dt, { hurt: much, speed: driver.speed, grounded: driver.grounded && ! driver.air } );
				if ( off.length ) { way.set( - Math.sin( driver.course * Math.PI / 180 ), 0, Math.cos( driver.course * Math.PI / 180 ) ); for ( const part of off ) { part.hung.left = 1; throwParts( worn.tear( part.group.getWorldPosition( middle ), 1, 0 ), way, Math.abs( driver.speed ) * 0.6 ); } }
				// Sparks off a bare hub, or a bumper dragged along.
				grind -= dt;
				if ( grind <= 0 && driver.grounded && ! driver.air && Math.abs( driver.speed ) > 5 && ! afloat() ) {

					grind = small ? 0.1 : 0.05;
					const along = driver.course * Math.PI / 180;
					way.set( - Math.sin( along ), 0, Math.cos( along ) ).multiplyScalar( driver.speed );
					for ( const spot of worn.grinding( rubbing ) ) fx.grind( spot.setY( driver.y + 0.06 ), way );

				}

			}

			moveBits( dt );
			moveBlast( dt );
			fx.update( dt );

		},
		// The car made whole while it's measured (drive.js's start); what it returns has it as it was.
		whole: () => worn.whole(),
		// Another city: none of it left.
		clear() {

			for ( const bit of bits.splice( 0 ) ) letGo( bit );
			for ( const p of puffs ) { p.age = p.life; p.sprite.visible = false; }
			fx.clear();
			burning.left = 0;
			state.since = Infinity;
			painter = null;

		},
	};

}
