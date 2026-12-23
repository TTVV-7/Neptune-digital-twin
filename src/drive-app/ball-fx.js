import { AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, DoubleSide, Group, Mesh, MeshBasicMaterial, Points, PointsMaterial, Quaternion, RingGeometry } from 'three';

// What the ball's hits look and sound like in the arena on Ceres (ball-roll.js runs it; since
// 2026-12-23: a hit was silent and showed nothing, so a big one felt like a small one). A thump
// that's deeper, longer and louder the harder the hit, with a flash of sparks where the car met the
// ball; a softer knock off a wall; a trail behind a fast ball, in the colour of whoever hit it last;
// and a ring on the floor where a ball in the air will come down. All made here (no files), our own.

const SPARKS = 48;
const TRAIL = 26;
// A ball under this (m/s) leaves no trail; at `full` it's at its brightest.
const FAST = { from: 22, full: 60 };
const NO_RAY = () => {};
const _group = new Quaternion();
const _camera = new Quaternion();

// `parent`: the arena's group (y up). Places are in its frame.
export function createBallFx( parent ) {

	const group = new Group();
	group.name = 'ball-fx';
	parent.add( group );
	const dot = dotPicture();

	// The sparks: one set, used again for each hit.
	const sparkAt = new Float32Array( SPARKS * 3 );
	const sparkSpeed = new Float32Array( SPARKS * 3 );
	const sparkShape = new BufferGeometry();
	sparkShape.setAttribute( 'position', new BufferAttribute( sparkAt, 3 ) );
	const sparkLook = new PointsMaterial( { map: dot, size: 1.1, transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false } );
	const sparks = new Points( sparkShape, sparkLook );
	sparks.visible = false;
	let sparkTime = 0;
	let sparkLast = 0.5;

	// And a ring of light, opening where they met.
	const waveLook = new MeshBasicMaterial( { transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false, side: DoubleSide } );
	const wave = new Mesh( new RingGeometry( 0.82, 1, 40 ), waveLook );
	wave.visible = false;
	let waveSize = 0;

	// The trail: soft dots where the ball's been, each smaller and fainter than the one after it.
	const trailAt = new Float32Array( TRAIL * 3 );
	const trailLit = new Float32Array( TRAIL * 3 );
	const trailShape = new BufferGeometry();
	trailShape.setAttribute( 'position', new BufferAttribute( trailAt, 3 ) );
	trailShape.setAttribute( 'color', new BufferAttribute( trailLit, 3 ) );
	const trailLook = new PointsMaterial( { map: dot, size: 4.6, vertexColors: true, transparent: true, opacity: 0.55, blending: AdditiveBlending, depthWrite: false } );
	const trail = new Points( trailShape, trailLook );
	const been = [];
	let trailWait = 0;
	const colour = [ 1, 1, 1 ];

	// Where it'll land.
	const markLook = new MeshBasicMaterial( { color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, side: DoubleSide } );
	const mark = new Mesh( new RingGeometry( 0.86, 1, 48 ).rotateX( - Math.PI / 2 ), markLook );
	mark.visible = false;

	group.add( sparks, wave, trail, mark );
	group.traverse( o => {

		o.raycast = NO_RAY;
		o.frustumCulled = false;

	} );

	return {

		// A car met the ball at `at` (Vector3), `speed` m/s into it; `hex`: that car's colour.
		hit( at, speed, hex ) {

			const power = Math.min( 1, speed / 45 );
			colour[ 0 ] = ( hex >> 16 & 255 ) / 255;
			colour[ 1 ] = ( hex >> 8 & 255 ) / 255;
			colour[ 2 ] = ( hex & 255 ) / 255;
			sparks.position.copy( at );
			sparkLook.color.setHex( hex );
			for ( let i = 0; i < SPARKS; i ++ ) {

				const a = Math.random() * Math.PI * 2;
				const rise = Math.random() * 1.2 - 0.2;
				const flat = Math.sqrt( Math.max( 0, 1 - rise * rise ) );
				const v = ( 5 + Math.random() * 16 ) * ( 0.4 + power );
				sparkSpeed.set( [ Math.cos( a ) * flat * v, rise * v, Math.sin( a ) * flat * v ], i * 3 );

			}
			sparkTime = 0;
			sparkLast = 0.3 + power * 0.35;
			sparks.visible = true;
			wave.position.copy( at );
			waveLook.color.setHex( hex );
			waveSize = 2 + power * 7;
			wave.visible = power > 0.2;

		},

		// A frame on: `ball` { at (Vector3), speed (m/s) } or null (none to see), `landing` where it'll
		// come down ({ x, z, wait (s) }) or null, `camera` the ring of light faces.
		step( dt, ball, landing, camera ) {

			if ( sparks.visible ) {

				sparkTime += dt;
				const k = Math.min( 1, sparkTime / sparkLast );
				for ( let i = 0; i < SPARKS; i ++ ) {

					sparkAt[ i * 3 ] = sparkSpeed[ i * 3 ] * sparkTime;
					sparkAt[ i * 3 + 1 ] = sparkSpeed[ i * 3 + 1 ] * sparkTime - 9 * sparkTime * sparkTime;
					sparkAt[ i * 3 + 2 ] = sparkSpeed[ i * 3 + 2 ] * sparkTime;

				}
				sparkShape.attributes.position.needsUpdate = true;
				sparkLook.opacity = 1 - k * k;
				waveLook.opacity = 0.8 * ( 1 - k );
				wave.scale.setScalar( 0.6 + waveSize * ( 1 - ( 1 - k ) ** 2 ) );
				if ( camera ) wave.quaternion.copy( group.getWorldQuaternion( _group ).invert().multiply( camera.getWorldQuaternion( _camera ) ) );
				if ( k >= 1 ) sparks.visible = wave.visible = false;

			}
			trailWait -= dt;
			if ( ! ball ) been.length = 0;
			else if ( trailWait <= 0 ) {

				trailWait = 0.022;
				been.unshift( { x: ball.at.x, y: ball.at.y, z: ball.at.z, lit: Math.max( 0, Math.min( 1, ( ball.speed - FAST.from ) / ( FAST.full - FAST.from ) ) ) } );
				if ( been.length > TRAIL ) been.length = TRAIL;

			}
			trail.visible = been.some( one => one.lit > 0 );
			if ( trail.visible ) {

				for ( let i = 0; i < TRAIL; i ++ ) {

					const one = been[ i ] ?? been[ been.length - 1 ];
					const lit = been[ i ] ? one.lit * ( 1 - i / TRAIL ) ** 1.5 : 0;
					trailAt.set( [ one.x, one.y, one.z ], i * 3 );
					trailLit.set( colour.map( c => c * lit ), i * 3 );

				}
				trailShape.attributes.position.needsUpdate = trailShape.attributes.color.needsUpdate = true;

			}
			mark.visible = !! landing;
			if ( landing ) {

				// (Closing in as it comes down, so when to be there is seen too.)
				mark.position.set( landing.x, 0.12, landing.z );
				mark.scale.setScalar( 2.6 + Math.min( 2.5, landing.wait ) * 2.4 );
				markLook.opacity = Math.min( 0.75, 0.25 + landing.wait * 0.4 );

			}

		},

		// The ball's back at the kickoff: nothing trails across the hall.
		clear() {

			been.length = 0;
			trail.visible = mark.visible = false;

		},

		// (The tests.)
		get state() {

			return { sparks: sparks.visible, trail: trail.visible, mark: mark.visible };

		},

	};

}

// --- the sounds ---

// The crowd, heard for as long as the car's in the hall: a murmur that swells to a roar. heard( loud,
// volume ): 0..1 each, every frame. Noise through filters, moving a little: no file, our own.
export function crowdSound( audio ) {

	const long = 4;
	const buffer = audio.createBuffer( 1, audio.sampleRate * long, audio.sampleRate );
	const data = buffer.getChannelData( 0 );
	let brown = 0;
	for ( let i = 0; i < data.length; i ++ ) {

		brown = brown * 0.97 + ( Math.random() * 2 - 1 ) * 0.2;
		// (Its ends brought together, so the loop has no click.)
		data[ i ] = brown * Math.min( 1, i / 4000, ( data.length - i ) / 4000 );

	}

	const out = audio.createGain();
	out.gain.value = 0;
	out.connect( audio.destination );
	const parts = [ [ 420, 0.9, 1, 0.6 ], [ 900, 1.4, 1.27, 0.5 ], [ 1700, 1.2, 0.83, 0.28 ] ].map( ( [ hz, q, rate, much ] ) => {

		const noise = audio.createBufferSource();
		noise.buffer = buffer;
		noise.loop = true;
		noise.playbackRate.value = rate;
		const band = audio.createBiquadFilter();
		band.type = 'bandpass';
		band.frequency.value = hz;
		band.Q.value = q;
		const gain = audio.createGain();
		gain.gain.value = much;
		noise.connect( band ).connect( gain ).connect( out );
		noise.start( 0, Math.random() * long );
		return { noise, band, hz };

	} );
	return {
		heard( loud, volume ) {

			const now = audio.currentTime;
			out.gain.setTargetAtTime( volume * ( 0.035 + loud * loud * 0.42 ), now, loud > 0.5 ? 0.12 : 0.5 );
			for ( const { band, hz } of parts ) band.frequency.setTargetAtTime( hz * ( 1 + loud * 0.45 ), now, 0.2 );

		},
		stop() {

			const now = audio.currentTime;
			out.gain.cancelScheduledValues( now );
			out.gain.setTargetAtTime( 0, now, 0.15 );
			for ( const { noise } of parts ) noise.stop( now + 1 );

		},
	};

}

// A car on the ball, `speed` m/s into it: a thump, and on a hard one a crack over it. `mine`: your
// own (the rival's are quieter).
export function hitSound( audio, speed, mine = true ) {

	const power = Math.min( 1, speed / 45 );
	const now = audio.currentTime;
	const out = audio.createGain();
	out.gain.value = ( mine ? 0.5 : 0.16 ) * ( 0.25 + power * 0.75 );
	out.connect( audio.destination );
	const long = 0.16 + power * 0.26;
	thump( audio, out, now, 190 - power * 60, 48, long );
	// A hollow ring of the ball itself.
	tone( audio, out, now, 'triangle', 340 + power * 120, 0.22, long * 0.7 );
	if ( power > 0.3 ) crack( audio, out, now, 0.5 * power, 1400 + power * 1200, 0.07 + power * 0.07 );

}

// The ball off a wall or the floor.
export function wallSound( audio, speed ) {

	const power = Math.min( 1, speed / 50 );
	const now = audio.currentTime;
	const out = audio.createGain();
	out.gain.value = 0.03 + power * 0.16;
	out.connect( audio.destination );
	thump( audio, out, now, 130, 55, 0.12 + power * 0.1 );

}

function thump( audio, out, now, from, to, long ) {

	const low = audio.createOscillator();
	const gain = audio.createGain();
	low.frequency.setValueAtTime( from, now );
	low.frequency.exponentialRampToValueAtTime( to, now + long );
	gain.gain.setValueAtTime( 1, now );
	gain.gain.exponentialRampToValueAtTime( 0.001, now + long );
	low.connect( gain ).connect( out );
	low.start( now );
	low.stop( now + long );

}

function tone( audio, out, now, type, pitch, loud, long ) {

	const note = audio.createOscillator();
	const gain = audio.createGain();
	note.type = type;
	note.frequency.setValueAtTime( pitch, now );
	gain.gain.setValueAtTime( loud, now );
	gain.gain.exponentialRampToValueAtTime( 0.001, now + long );
	note.connect( gain ).connect( out );
	note.start( now );
	note.stop( now + long );

}

let hiss = null;
function crack( audio, out, now, loud, pitch, long ) {

	if ( hiss?.sampleRate !== audio.sampleRate ) {

		hiss = audio.createBuffer( 1, Math.round( audio.sampleRate * 0.2 ), audio.sampleRate );
		const data = hiss.getChannelData( 0 );
		for ( let i = 0; i < data.length; i ++ ) data[ i ] = Math.random() * 2 - 1;

	}
	const source = audio.createBufferSource();
	source.buffer = hiss;
	const band = audio.createBiquadFilter();
	band.type = 'bandpass';
	band.frequency.value = pitch;
	const gain = audio.createGain();
	gain.gain.setValueAtTime( loud, now );
	gain.gain.exponentialRampToValueAtTime( 0.001, now + long );
	source.connect( band ).connect( gain ).connect( out );
	source.start( now );
	source.stop( now + long );

}

function dotPicture() {

	const canvas = document.createElement( 'canvas' );
	canvas.width = canvas.height = 64;
	const g = canvas.getContext( '2d' );
	const grad = g.createRadialGradient( 32, 32, 0, 32, 32, 32 );
	grad.addColorStop( 0, 'rgba( 255, 255, 255, 1 )' );
	grad.addColorStop( 0.4, 'rgba( 255, 255, 255, 0.45 )' );
	grad.addColorStop( 1, 'rgba( 255, 255, 255, 0 )' );
	g.fillStyle = grad;
	g.fillRect( 0, 0, 64, 64 );
	return new CanvasTexture( canvas );

}
