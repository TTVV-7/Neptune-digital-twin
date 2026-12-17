import {
	AdditiveBlending,
	BoxGeometry,
	BufferGeometry,
	CanvasTexture,
	CircleGeometry,
	Color,
	CylinderGeometry,
	DoubleSide,
	Float32BufferAttribute,
	Group,
	Mesh,
	MeshBasicMaterial,
	MeshStandardMaterial,
	PlaneGeometry,
	Quaternion,
	RepeatWrapping,
	SRGBColorSpace,
	SphereGeometry,
	Vector3,
} from 'three';
import './ball-bowl.css';
import { BALL, BOWL, GOAL, MATCH, clockText, edgeRing, goalOf, goalTricks, heightAt, hitByCar, hitTricks, latLonOf, localOf, newBall, newMatch, onBowl, outside, stepBall } from './ball-rules.js';
import { placeOn } from './world-hardware.js';
import { WORLDS } from './worlds.js';

// The Ball Bowl on Ceres (docs/world-drive.md, "The Ball Bowl"; ball-rules.js has its shape, the
// ball's physics and the points): built once the car is within BOWL.near m of it, let go past
// BOWL.far. Its floor, banks and berm are one mesh the car drives on (a collider: main.js adds
// `colliders` to what the Driver raycasts), and so are the goals' frames; the ball is our own,
// stepped here each frame against the bowl, the goals and the car. On the bowl, gravity is the
// Moon's and the floor grips (main.js asks gravity() and surface()). A match runs from the first
// touch for MATCH.seconds; hits, air touches and goals are paid as stunt tricks (driver.payTricks),
// so they go on the run's score and the boards like any trick. Nothing here talks to the Worker:
// it costs nothing to run. The best match (goals) is kept in this browser.

const KEY = 'world-drive.ball-best';
// Team colours of the two ends (east, west), and the rim's glow.
const EAST = 0x2fe6c8;
const WEST = 0xffb23f;
const RIM = 0x9fd8ff;
// Ball still this long (s) off the floor (on a goal's roof, say): back to the middle.
const STUCK = 6;
const _q = new Quaternion();
const _axis = new Vector3();

function bestSaved() {

	try {

		return Number( localStorage.getItem( KEY ) ) || 0;

	} catch {

		return 0;

	}

}

function saveBest( goals ) {

	try {

		localStorage.setItem( KEY, String( goals ) );

	} catch {}

}

// app: bodyOf( id ), driver, root (#drive-ui), toast( text, ms ), stats, busy() (a challenge's run:
// no ball then).
export function createBallBowl( { bodyOf, driver, root, toast = () => {}, stats = null, busy = () => false } ) {

	let world = null;
	// What's built: { body, frame, floorH, ball (mesh), shadow, goals, beacon }.
	let built = null;
	// Whether the car's on the bowl (its gravity and grip).
	let on = false;
	let ball = newBall();
	let match = newMatch();
	let best = bestSaved();
	// After a goal: s until the ball's put back.
	let resetIn = 0;
	let still = 0;
	// The car last frame (for its speed), in the bowl's frame.
	let last = null;
	const colliders = new Group();
	colliders.name = 'ball-bowl-colliders';
	const hud = makeHud( root );

	function setWorld( id ) {

		if ( id === world ) return;
		drop();
		world = id;

	}

	// Every frame: car { lat, lon, above } while driving on the world (else null).
	function update( dt, car, { paused = false } = {} ) {

		if ( paused ) return;
		dt = Math.min( dt, 0.1 );
		if ( world !== BOWL.world ) {

			on = false;
			hud.hide();
			return;

		}
		const body = bodyOf( world );
		const radius = WORLDS[ world ].radius;
		if ( ! body || ! car ) {

			on = false;
			last = null;
			hud.hide();
			if ( ! car && match.clock != null ) endMatch();
			return;

		}
		const { x, y } = localOf( radius, car.lat, car.lon );
		const d = Math.hypot( x, y );
		if ( built && d > BOWL.far ) drop();
		if ( ! built && d < BOWL.near && body.heightAt( BOWL.anchor.lat, BOWL.anchor.lon ) != null ) build( body );
		if ( ! built ) {

			on = false;
			return;

		}
		const ground = body.heightAt( car.lat, car.lon );
		const z = ( ground ?? 0 ) + car.above - built.floorH;
		on = onBowl( x, y ) && ! busy();
		// The car's velocity, from where it was (none on a jump of more than 30 m: a drop-in, a reset).
		const carNow = { x, y, z, heading: driver.heading ?? 0, half: driver.half?.z ?? 2, vx: 0, vy: 0, vz: 0 };
		if ( last && Math.hypot( x - last.x, y - last.y, z - last.z ) < 30 ) {

			const k = 1 / Math.max( dt, 1e-3 );
			carNow.vx = ( x - last.x ) * k;
			carNow.vy = ( y - last.y ) * k;
			carNow.vz = ( z - last.z ) * k;

		}
		last = { x, y, z };

		match.time += dt;
		if ( match.clock != null ) {

			match.clock -= dt;
			if ( match.clock <= 0 ) endMatch();

		}

		// The ball.
		if ( resetIn > 0 ) {

			resetIn -= dt;
			// Caught in the net.
			ball.vx *= 0.9;
			ball.vy *= 0.9;
			stepBall( ball, dt );
			// (Held in the goal: not out through its back.)
			const deepest = GOAL.line + GOAL.depth - BALL.radius;
			if ( Math.abs( ball.x ) > deepest ) {

				ball.x = Math.sign( ball.x ) * deepest;
				ball.vx = 0;

			}
			if ( resetIn <= 0 ) {

				ball = newBall( MATCH.drop );
				built.flash( 0 );

			}

		} else {

			stepBall( ball, dt );
			if ( on && driver.active && ! driver.aircraft?.on ) {

				const hit = hitByCar( ball, carNow );
				if ( hit && hit.speed > 0 ) touched( hit, carNow );

			}
			const end = goalOf( ball );
			if ( end ) scored( end );

		}

		// Stuck still off the floor: back to the middle.
		const moving = Math.hypot( ball.vx, ball.vy, ball.vz ) > 0.2;
		still = moving || ( ball.z < BALL.radius + 0.3 && outside( ball.x, ball.y ) <= 0 ) ? 0 : still + dt;
		if ( still > STUCK ) {

			still = 0;
			ball = newBall( MATCH.drop );

		}

		draw( dt );
		// The beacon's for finding the bowl: not in the way once on it.
		built.beacon.visible = ! on;
		hud.show( match, best, on || d < BOWL.near * 0.15 );

	}

	function touched( hit, car ) {

		// The car loses some of its speed into the ball.
		if ( hit.carSlow > 0 && Math.abs( driver.speed ) > 0 ) driver.speed = Math.sign( driver.speed ) * Math.max( 0, Math.abs( driver.speed ) - hit.carSlow );
		if ( match.clock == null && hit.speed >= 1 ) startMatch();
		const tricks = hitTricks( match, ball, hit, ! driver.grounded && car.z > 0.5 );
		if ( tricks.length ) driver.payTricks?.( tricks );
		built?.bump( Math.min( 1, hit.speed / 15 ) );

	}

	function startMatch() {

		match = { ...newMatch(), clock: MATCH.seconds, time: match.time };
		stats?.add?.( 'ball', 'match' );
		hud.flash( 'Kick-off! 2 minutes' );

	}

	function scored( end ) {

		resetIn = MATCH.reset;
		built.flash( end );
		if ( match.clock == null ) {

			// A goal before the first touch (it rolled in): no points, no match.
			hud.flash( 'In it goes!' );
			return;

		}
		const tricks = goalTricks( match );
		driver.payTricks?.( tricks );
		stats?.add?.( 'ball', 'goal' );

	}

	function endMatch() {

		const { goals, touches } = match;
		const newBest = goals > best;
		if ( newBest ) {

			best = goals;
			saveBest( best );

		}
		stats?.add?.( 'ball', 'finish' );
		toast( `🏁 Full time! ${ goals } goal${ goals === 1 ? '' : 's' } from ${ touches } touch${ touches === 1 ? '' : 'es' }.${ newBest ? ' A new best!' : best ? ` Your best: ${ best }.` : '' } Hit the ball to play again.`, 6000 );
		match = { ...newMatch(), time: match.time };

	}

	// --- drawing ---

	function draw( dt ) {

		const { ball: mesh, shadow } = built;
		mesh.position.set( ball.x, ball.z, - ball.y );
		// Rolling: turned about the ground's axis across its way.
		const speed = Math.hypot( ball.vx, ball.vy );
		if ( speed > 0.01 ) {

			_axis.set( - ball.vy, 0, - ball.vx ).normalize();
			_q.setFromAxisAngle( _axis, speed * dt / BALL.radius );
			mesh.quaternion.premultiply( _q );

		}
		// Its shadow on the floor (or the bank) under it, fainter the higher it is.
		const d = outside( ball.x, ball.y );
		const under = heightAt( Math.min( d, BOWL.bank.width ) );
		const up = Math.max( 0, ball.z - BALL.radius - under );
		shadow.position.set( ball.x, under + 0.06, - ball.y );
		shadow.scale.setScalar( 1 + up * 0.04 );
		shadow.material.opacity = 0.55 / ( 1 + up * 0.12 );
		built.tick( dt );

	}

	function build( body ) {

		drop();
		const radius = WORLDS[ BOWL.world ].radius;
		// The floor: a little over the highest ground under the floor and banks.
		let top = - Infinity;
		for ( let x = - BOWL.half.x - BOWL.bank.width; x <= BOWL.half.x + BOWL.bank.width; x += 6 ) for ( let y = - BOWL.half.y - BOWL.bank.width; y <= BOWL.half.y + BOWL.bank.width; y += 6 ) {

			const h = body.heightAt( ...latLonOf( radius, x, y ) );
			if ( h != null ) top = Math.max( top, h );

		}
		const floorH = top + 0.4;
		const groundZ = ( x, y ) => ( body.heightAt( ...latLonOf( radius, x, y ) ) ?? floorH ) - floorH;
		const frame = new Group();
		frame.name = 'ball-bowl';
		const anchorGround = body.heightAt( BOWL.anchor.lat, BOWL.anchor.lon ) ?? floorH;
		placeOn( body, frame, BOWL.anchor.lat, BOWL.anchor.lon, 0, floorH - anchorGround );
		const solid = new Group();
		solid.name = 'ball-bowl-solid';
		solid.position.copy( frame.position );
		solid.quaternion.copy( frame.quaternion );
		solid.updateMatrix();

		// Floor, banks and berm.
		const surface = makeSurface( groundZ );
		frame.add( surface.floor, surface.walls );
		solid.add( surface.floor.clone(), surface.walls.clone() );
		frame.add( makeRimGlow() );

		// The goals.
		const goals = [ 1, - 1 ].map( end => makeGoal( end ) );
		for ( const goal of goals ) {

			frame.add( goal.group );
			solid.add( ...goal.boxes );

		}

		// The ball and its shadow.
		const ballMesh = new Mesh( new SphereGeometry( BALL.radius, 48, 32 ), ballMaterial() );
		ballMesh.name = 'ball-bowl-ball';
		const shadow = new Mesh( new CircleGeometry( BALL.radius * 0.95, 32 ).rotateX( - Math.PI / 2 ), new MeshBasicMaterial( { map: blobPicture(), transparent: true, depthWrite: false, color: 0x000000 } ) );
		shadow.name = 'ball-bowl-shadow';
		frame.add( ballMesh, shadow );

		// A column of light over the middle, seen from afar.
		const beacon = new Mesh( new CylinderGeometry( 2.5, 2.5, 300, 24, 1, true ).translate( 0, 150, 0 ), new MeshBasicMaterial( { map: beamPicture(), color: EAST, transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide } ) );
		beacon.name = 'ball-bowl-beacon';
		frame.add( beacon );

		frame.updateMatrixWorld( true );
		solid.updateMatrixWorld( true );
		body.group.add( frame );
		colliders.add( solid );
		body.group.add( colliders );
		colliders.updateMatrixWorld( true );

		let flashing = 0;
		let flashEnd = 0;
		let bumping = 0;
		built = {
			body, frame, solid, floorH, ball: ballMesh, shadow, goals, beacon,
			flash( end ) {

				flashEnd = end;
				flashing = end ? MATCH.reset : 0;

			},
			bump( amount ) {

				bumping = Math.max( bumping, amount );

			},
			tick( dt ) {

				flashing = Math.max( 0, flashing - dt );
				bumping = Math.max( 0, bumping - dt * 3 );
				for ( const goal of goals ) goal.glow( goal.end === flashEnd && flashing > 0 ? 0.6 + 0.4 * Math.sin( flashing * 18 ) : 0 );
				ballMesh.material.emissiveIntensity = 0.35 + bumping * 1.2;

			},
		};
		ball = newBall();
		match = { ...newMatch(), time: match.time };

	}

	function drop() {

		if ( ! built ) return;
		built.frame.removeFromParent();
		built.frame.traverse( child => {

			child.geometry?.dispose();
			child.material?.map?.dispose();
			child.material?.emissiveMap?.dispose();
			child.material?.dispose?.();

		} );
		colliders.traverse( child => child.geometry?.dispose() );
		colliders.clear();
		colliders.removeFromParent();
		built = null;
		on = false;
		last = null;
		hud.hide();

	}

	return {
		colliders,
		setWorld,
		update,
		// On the bowl: its gravity (a share of the Earth's) and grip, else null (the world's own).
		gravity() {

			return on ? BOWL.gravity / 9.81 : null;

		},
		surface() {

			return on ? BOWL.surface : null;

		},
		// The tests: what's built, the ball and the match.
		get state() {

			return {
				built: !! built, on, floorH: built?.floorH ?? null, car: last && { ...last },
				ball: { ...ball }, match: { clock: match.clock, goals: match.goals, touches: match.touches }, best,
			};

		},
		// The tests: the ball put somewhere, going some way.
		place( at ) {

			ball = { ...newBall(), ...at, grounded: false };
			resetIn = 0;

		},
	};

}

// --- the pieces ---

// The floor (a fan from the middle, painted) and the walls: the bank up, the rim, the berm down to
// a little under the ground outside (groundZ( x, y ): the ground's height over the floor there).
function makeSurface( groundZ ) {

	const ring = edgeRing();
	const n = ring.length;
	const { width, height } = BOWL.bank;
	// Fixed rings (m out from the floor's edge): up the bank, the rim; then the berm in four steps
	// to each point's own foot.
	const fixed = [ 0, 1, 2, 3, 4.5, 6, 7.5, 8.5, 9.5, 10.5, 11.3, width, width + BOWL.rim ];
	const feet = ring.map( p => {

		const far = width + BOWL.rim + ( height + 8 ) / BOWL.outside;
		return Math.min( - 1, groundZ( p.x + p.nx * far, p.y + p.ny * far ) - 1.5, groundZ( p.x + p.nx * far * 0.75, p.y + p.ny * far * 0.75 ) - 1.5 );

	} );
	const positions = [];
	const colours = [];
	const bankColour = new Color( 0x3a4656 );
	const rimColour = new Color( 0xc7d3dd );
	const bermColour = new Color( 0xb4b6b8 );
	const rows = fixed.length + 4;
	for ( let i = 0; i < n; i ++ ) {

		const p = ring[ i ];
		const run = ( height - feet[ i ] ) / BOWL.outside;
		const ds = [ ...fixed, ...[ 1, 2, 3, 4 ].map( k => width + BOWL.rim + run * k / 4 ) ];
		ds.forEach( ( d, j ) => {

			const z = j < fixed.length ? heightAt( d ) : height - ( d - width - BOWL.rim ) * BOWL.outside;
			positions.push( p.x + p.nx * d, z, - ( p.y + p.ny * d ) );
			const c = d <= width ? bankColour.clone().lerp( new Color( 0x55657a ), d / width ) : d <= width + BOWL.rim ? rimColour : bermColour;
			colours.push( c.r, c.g, c.b );

		} );

	}

	const index = [];
	for ( let i = 0; i < n; i ++ ) {

		const a = i * rows;
		const b = ( ( i + 1 ) % n ) * rows;
		for ( let j = 0; j < rows - 1; j ++ ) index.push( a + j, b + j, a + j + 1, b + j, b + j + 1, a + j + 1 );

	}

	const walls = new BufferGeometry();
	walls.setAttribute( 'position', new Float32BufferAttribute( positions, 3 ) );
	walls.setAttribute( 'color', new Float32BufferAttribute( colours, 3 ) );
	walls.setIndex( index );
	walls.computeVertexNormals();
	const wallMesh = new Mesh( walls, new MeshStandardMaterial( { vertexColors: true, roughness: 0.85, metalness: 0.05, side: DoubleSide } ) );
	wallMesh.name = 'ball-bowl-walls';

	// The floor: a fan, its picture across the whole floor.
	const fp = [ 0, 0, 0 ];
	const uv = [ 0.5, 0.5 ];
	const fi = [];
	ring.forEach( ( p, i ) => {

		fp.push( p.x, 0, - p.y );
		uv.push( ( p.x + BOWL.half.x ) / ( 2 * BOWL.half.x ), ( p.y + BOWL.half.y ) / ( 2 * BOWL.half.y ) );
		fi.push( 0, i + 1, ( ( i + 1 ) % n ) + 1 );

	} );
	const floor = new BufferGeometry();
	floor.setAttribute( 'position', new Float32BufferAttribute( fp, 3 ) );
	floor.setAttribute( 'uv', new Float32BufferAttribute( uv, 2 ) );
	floor.setIndex( fi );
	floor.computeVertexNormals();
	const floorMesh = new Mesh( floor, new MeshStandardMaterial( { map: floorPicture(), roughness: 0.7, metalness: 0.05, emissive: 0xffffff, emissiveMap: floorPicture( true ), emissiveIntensity: 0.6, side: DoubleSide } ) );
	floorMesh.name = 'ball-bowl-floor';
	return { floor: floorMesh, walls: wallMesh };

}

// A glowing line along the top of the bank.
function makeRimGlow() {

	const ring = edgeRing();
	const { width, height } = BOWL.bank;
	const positions = [];
	const index = [];
	ring.forEach( ( p, i ) => {

		for ( const [ d, z ] of [ [ width - 0.4, heightAt( width - 0.4 ) + 0.05 ], [ width + 0.2, height + 0.05 ] ] ) positions.push( p.x + p.nx * d, z, - ( p.y + p.ny * d ) );
		const a = i * 2;
		const b = ( ( i + 1 ) % ring.length ) * 2;
		index.push( a, b, a + 1, b, b + 1, a + 1 );

	} );
	const geometry = new BufferGeometry();
	geometry.setAttribute( 'position', new Float32BufferAttribute( positions, 3 ) );
	geometry.setIndex( index );
	const mesh = new Mesh( geometry, new MeshBasicMaterial( { color: RIM, side: DoubleSide } ) );
	mesh.name = 'ball-bowl-rim';
	return mesh;

}

// A goal at `end` (+1 east, -1 west): posts and bar in its colour, a see-through net, and the boxes
// the car hits (its back, sides and roof).
function makeGoal( end ) {

	const colour = end > 0 ? EAST : WEST;
	const group = new Group();
	group.name = `ball-bowl-goal-${ end > 0 ? 'east' : 'west' }`;
	const frameMat = new MeshStandardMaterial( { color: colour, emissive: colour, emissiveIntensity: 0.6, roughness: 0.4 } );
	const { width, height, depth, post, line } = GOAL;
	const mouth = end * line;
	const back = end * ( line + depth );
	const bar = ( length, x, y, z, along ) => {

		const mesh = new Mesh( new CylinderGeometry( post, post, length, 12 ), frameMat );
		mesh.position.set( x, z, - y );
		if ( along === 'y' ) mesh.rotation.x = Math.PI / 2;
		if ( along === 'x' ) mesh.rotation.z = Math.PI / 2;
		group.add( mesh );

	};
	// The mouth's posts and bar, and the back's.
	for ( const s of [ - 1, 1 ] ) {

		bar( height, mouth, s * width / 2, height / 2, 'z' );
		bar( height, back, s * width / 2, height / 2, 'z' );
		bar( depth, ( mouth + back ) / 2, s * width / 2, height, 'x' );
		bar( depth, ( mouth + back ) / 2, s * width / 2, post, 'x' );

	}
	bar( width, mouth, 0, height, 'y' );
	bar( width, back, 0, height, 'y' );
	// The net: back, sides, roof.
	const netMat = new MeshBasicMaterial( { map: netPicture(), color: colour, transparent: true, opacity: 0.85, depthWrite: false, side: DoubleSide } );
	const net = ( w, h, x, y, z, turn ) => {

		const mesh = new Mesh( new PlaneGeometry( w, h ), netMat );
		mesh.position.set( x, z, - y );
		turn( mesh );
		group.add( mesh );

	};
	net( width, height, back, 0, height / 2, m => m.rotation.y = Math.PI / 2 );
	for ( const s of [ - 1, 1 ] ) net( depth, height, ( mouth + back ) / 2, s * width / 2, height / 2, () => {} );
	net( depth, width, ( mouth + back ) / 2, 0, height, m => m.rotation.x = Math.PI / 2 );
	// The goal line, glowing on the floor.
	const lineMesh = new Mesh( new PlaneGeometry( 0.5, width ).rotateX( - Math.PI / 2 ), new MeshBasicMaterial( { color: colour } ) );
	lineMesh.position.set( mouth, 0.04, 0 );
	group.add( lineMesh );

	// What the car hits.
	const hidden = new MeshBasicMaterial( { visible: false } );
	const box = ( sx, sy, sz, x, y, z ) => {

		const mesh = new Mesh( new BoxGeometry( sx, sz, sy ), hidden );
		mesh.position.set( x, z, - y );
		mesh.updateMatrix();
		return mesh;

	};
	const boxes = [
		// (Thick, so a car coming down the bank behind can't slip through.)
		box( 2, width + 2, height + 1, back + end, 0, ( height + 1 ) / 2 ),
		...[ - 1, 1 ].map( s => box( depth, 1.2, height, ( mouth + back ) / 2, s * ( width / 2 + 0.6 ), height / 2 ) ),
		box( depth, width + 2.4, 0.8, ( mouth + back ) / 2, 0, height + 0.4 ),
	];

	return {
		end, group, boxes,
		glow( amount ) {

			frameMat.emissiveIntensity = 0.6 + amount * 2;
			netMat.opacity = 0.85 + amount * 0.15;

		},
	};

}

// --- pictures ---

function canvasOf( w, h ) {

	const canvas = document.createElement( 'canvas' );
	canvas.width = w;
	canvas.height = h;
	return [ canvas, canvas.getContext( '2d' ) ];

}

function textureOf( canvas, colour = true ) {

	const texture = new CanvasTexture( canvas );
	if ( colour ) texture.colorSpace = SRGBColorSpace;
	texture.anisotropy = 4;
	return texture;

}

// The floor: deep blue-grey with a faint grid, halfway line, middle circle and goal boxes; `glow`:
// only the lines, for its emissive map.
function floorPicture( glow = false ) {

	const scale = 10;
	const [ w, h ] = [ BOWL.half.x * 2 * scale, BOWL.half.y * 2 * scale ];
	const [ canvas, g ] = canvasOf( w, h );
	g.fillStyle = glow ? '#000' : '#26303c';
	g.fillRect( 0, 0, w, h );
	if ( ! glow ) {

		// A soft tile grid.
		g.strokeStyle = 'rgba( 255, 255, 255, 0.05 )';
		g.lineWidth = 2;
		for ( let x = 0; x < w; x += 4 * scale ) {

			g.beginPath();
			g.moveTo( x, 0 );
			g.lineTo( x, h );
			g.stroke();

		}
		for ( let y = 0; y < h; y += 4 * scale ) {

			g.beginPath();
			g.moveTo( 0, y );
			g.lineTo( w, y );
			g.stroke();

		}
		// Each half tinted its end's colour.
		const shade = g.createLinearGradient( 0, 0, w, 0 );
		shade.addColorStop( 0, 'rgba( 255, 178, 63, 0.16 )' );
		shade.addColorStop( 0.5, 'rgba( 255, 255, 255, 0 )' );
		shade.addColorStop( 1, 'rgba( 47, 230, 200, 0.16 )' );
		g.fillStyle = shade;
		g.fillRect( 0, 0, w, h );

	}
	const line = glow ? 'rgba( 160, 200, 220, 0.5 )' : 'rgba( 235, 242, 248, 0.85 )';
	g.strokeStyle = line;
	g.lineWidth = 0.35 * scale;
	// Halfway line and the middle circle and spot.
	g.beginPath();
	g.moveTo( w / 2, 0 );
	g.lineTo( w / 2, h );
	g.stroke();
	g.beginPath();
	g.arc( w / 2, h / 2, 12 * scale, 0, Math.PI * 2 );
	g.stroke();
	g.fillStyle = line;
	g.beginPath();
	g.arc( w / 2, h / 2, 1.2 * scale, 0, Math.PI * 2 );
	g.fill();
	// A box in front of each goal.
	for ( const [ end, colour ] of [ [ 1, '#2fe6c8' ], [ - 1, '#ffb23f' ] ] ) {

		g.strokeStyle = glow ? colour : colour;
		const bx = ( BOWL.half.x + end * GOAL.line ) * scale;
		const depth = 14 * scale;
		const half = ( GOAL.width / 2 + 6 ) * scale;
		g.strokeRect( end > 0 ? bx - depth : bx, h / 2 - half, depth, half * 2 );

	}
	// (The picture's top is the floor's north: its v runs north; canvas y runs down.)
	return textureOf( canvas, ! glow );

}

// The ball: icy white with two curving seams in the east end's colour (glowing), and a band.
function ballMaterial() {

	const [ w, h ] = [ 1024, 512 ];
	const paint = glow => {

		const [ canvas, g ] = canvasOf( w, h );
		g.fillStyle = glow ? '#000' : '#e9eff3';
		g.fillRect( 0, 0, w, h );
		if ( ! glow ) {

			// Faint panels.
			g.fillStyle = 'rgba( 120, 140, 160, 0.12 )';
			for ( let i = 0; i < 8; i ++ ) g.fillRect( i * w / 8, 0, w / 16, h );

		}
		g.lineWidth = glow ? 14 : 18;
		g.strokeStyle = glow ? '#2fe6c8' : '#1a9e8a';
		for ( const shift of [ 0, Math.PI ] ) {

			g.beginPath();
			for ( let x = 0; x <= w; x += 8 ) {

				const y = h / 2 + Math.sin( x / w * Math.PI * 4 + shift ) * h * 0.18 + ( shift ? h * 0.12 : - h * 0.12 );
				if ( x === 0 ) g.moveTo( x, y );
				else g.lineTo( x, y );

			}
			g.stroke();

		}
		return textureOf( canvas, ! glow );

	};
	return new MeshStandardMaterial( { map: paint( false ), emissive: 0xffffff, emissiveMap: paint( true ), emissiveIntensity: 0.35, roughness: 0.45, metalness: 0.1 } );

}

function blobPicture() {

	const [ canvas, g ] = canvasOf( 128, 128 );
	const grad = g.createRadialGradient( 64, 64, 0, 64, 64, 64 );
	grad.addColorStop( 0, 'rgba( 255, 255, 255, 1 )' );
	grad.addColorStop( 1, 'rgba( 255, 255, 255, 0 )' );
	g.fillStyle = grad;
	g.fillRect( 0, 0, 128, 128 );
	return textureOf( canvas, false );

}

function netPicture() {

	const [ canvas, g ] = canvasOf( 128, 128 );
	g.strokeStyle = 'rgba( 255, 255, 255, 0.55 )';
	g.lineWidth = 3;
	for ( let i = 0; i <= 128; i += 16 ) {

		g.beginPath();
		g.moveTo( i, 0 );
		g.lineTo( i, 128 );
		g.moveTo( 0, i );
		g.lineTo( 128, i );
		g.stroke();

	}
	const texture = textureOf( canvas, false );
	texture.wrapS = texture.wrapT = RepeatWrapping;
	texture.repeat.set( 6, 3 );
	return texture;

}

function beamPicture() {

	const [ canvas, g ] = canvasOf( 4, 128 );
	const grad = g.createLinearGradient( 0, 0, 0, 128 );
	grad.addColorStop( 0, 'rgba( 255, 255, 255, 0 )' );
	grad.addColorStop( 1, 'rgba( 255, 255, 255, 0.35 )' );
	g.fillStyle = grad;
	g.fillRect( 0, 0, 4, 128 );
	return textureOf( canvas, false );

}

// --- the HUD ---

function makeHud( root ) {

	const box = document.createElement( 'div' );
	box.className = 'bb-hud';
	box.hidden = true;
	box.setAttribute( 'role', 'status' );
	box.innerHTML = '<div class="bb-name">Ball Bowl</div><div class="bb-clock"></div><div class="bb-meta"></div><div class="bb-flash"></div>';
	root?.append( box );
	const $ = selector => box.querySelector( selector );
	let shown = '';
	let flashTimer = null;
	return {
		show( match, best, near ) {

			if ( ! near ) return this.hide();
			box.hidden = false;
			const clock = match.clock == null ? 'Hit the ball!' : clockText( match.clock );
			const meta = match.clock == null ? `Score in either goal · 2-minute match${ best ? ` · Best ${ best }` : '' }` : `Goals ${ match.goals } · Touches ${ match.touches }${ best ? ` · Best ${ best }` : '' }`;
			const key = `${ clock }|${ meta }`;
			if ( key === shown ) return;
			shown = key;
			box.dataset.live = match.clock == null ? 'no' : 'yes';
			$( '.bb-clock' ).textContent = clock;
			$( '.bb-meta' ).textContent = meta;

		},
		hide() {

			box.hidden = true;

		},
		flash( text ) {

			const el = $( '.bb-flash' );
			el.textContent = text;
			el.classList.remove( 'on' );
			void el.offsetWidth;
			el.classList.add( 'on' );
			clearTimeout( flashTimer );
			flashTimer = setTimeout( () => el.classList.remove( 'on' ), 1800 );

		},
	};

}
