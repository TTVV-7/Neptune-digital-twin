import { BufferAttribute, BufferGeometry, Color, Mesh, MeshBasicMaterial, Vector3 } from 'three';

// Tyre tracks on the far worlds' dust (World Drive's Moon, Mars, Vesta, Ceres: drive.js lays them
// where worlds.js gives a `surface`): a strip pressed into the ground behind each rear wheel, a
// segment every STEP m, darker and wider while it slides, fading out over the surface's `life` s
// (longer where there's no air to blow them away). Each wheel's strip is a ring of at most
// MOST × detail segments, the oldest given up for the newest, all in one mesh laid in `root`: the
// group that moves with the ground, so a track stays where it was laid as the frame follows the car.

const STEP = 0.4;
const MOST = 1500;
// How strong a track is: this much, plus `dark` (0..1, how hard it slides) times DARKER.
const ALPHA = 0.35;
const DARKER = 0.4;
// Lifted off the ground (m), so it isn't lost in it.
const LIFT = 0.02;
// How often (s) the fading is repainted.
const REPAINT = 0.1;

const _side = new Vector3();
const _dir = new Vector3();
const _a = new Vector3();
const _b = new Vector3();
const _c = new Vector3();
const _d = new Vector3();

// root: the group to lay them in; life: s a track lasts; colour: the dust's, the track a shade of it;
// detail: the share of MOST segments kept (fewer on a phone).
export function createTyreTracks( root, { life, colour, detail = 1 } ) {

	const most = Math.max( 1, Math.round( MOST * detail ) );
	// Two wheels, each `most` segments of two triangles (6 points), with a colour and alpha each.
	const segments = most * 2;
	const positions = new Float32Array( segments * 6 * 3 );
	const colours = new Float32Array( segments * 6 * 4 );
	const geometry = new BufferGeometry();
	geometry.setAttribute( 'position', new BufferAttribute( positions, 3 ) );
	geometry.setAttribute( 'color', new BufferAttribute( colours, 4 ) );
	const material = new MeshBasicMaterial( {
		vertexColors: true, transparent: true, depthWrite: false,
		polygonOffset: true, polygonOffsetFactor: - 2, polygonOffsetUnits: - 2,
	} );
	const mesh = new Mesh( geometry, material );
	mesh.name = 'tyre-tracks';
	mesh.frustumCulled = false;
	mesh.renderOrder = 1;
	root.add( mesh );
	const shade = new Color( colour ).multiplyScalar( 0.55 );

	// Per wheel: its last point and edges, where its ring writes next, and each segment's age and
	// strength (age Infinity: none there).
	const wheels = [ 0, 1 ].map( n => ( {
		base: n * most, last: null, left: new Vector3(), right: new Vector3(), next: 0,
		age: new Float32Array( most ).fill( Infinity ), strength: new Float32Array( most ),
	} ) );
	let live = 0;
	// How long (s) since the fade was last painted.
	let since = 0;

	// The edges of a track `width` wide at `at`, going `dir`, on ground facing `up`.
	function edges( at, dir, up, width, left, right ) {

		_side.crossVectors( dir, up ).normalize().multiplyScalar( width / 2 );
		left.copy( at ).addScaledVector( up, LIFT ).sub( _side );
		right.copy( at ).addScaledVector( up, LIFT ).add( _side );

	}

	function lay( wheel, at, up, width, dark ) {

		if ( ! wheel.last ) {

			wheel.last = at.clone();
			wheel.pending = true;
			return;

		}

		_dir.subVectors( at, wheel.last );
		if ( _dir.length() < STEP ) return;
		_dir.normalize();
		const w = width * ( 1 + dark );
		// The first segment's start edges are worked out now, its way known.
		if ( wheel.pending ) {

			edges( wheel.last, _dir, up, w, wheel.left, wheel.right );
			wheel.pending = false;

		}

		edges( at, _dir, up, w, _c, _d );
		const n = wheel.next;
		const s = wheel.base + n;
		const p = s * 18;
		// (left, right, new left) and (right, new right, new left).
		for ( const [ k, v ] of [ wheel.left, wheel.right, _c, wheel.right, _d, _c ].entries() ) {

			positions[ p + k * 3 ] = v.x;
			positions[ p + k * 3 + 1 ] = v.y;
			positions[ p + k * 3 + 2 ] = v.z;

		}

		if ( wheel.age[ n ] === Infinity ) live ++;
		wheel.age[ n ] = 0;
		wheel.strength[ n ] = ALPHA + DARKER * dark;
		wheel.next = ( n + 1 ) % most;
		// Only this segment sent to the GPU (its points and its colour), not the whole ring.
		colour( s, wheel.strength[ n ] );
		geometry.attributes.position.addUpdateRange( p, 18 );
		geometry.attributes.color.addUpdateRange( s * 24, 24 );
		wheel.left.copy( _c );
		wheel.right.copy( _d );
		wheel.last.copy( at );
		geometry.attributes.position.needsUpdate = true;
		geometry.attributes.color.needsUpdate = true;

	}

	// Segment s's six points' colour, at `alpha`.
	function colour( s, alpha ) {

		const c = s * 24;
		for ( let k = 0; k < 6; k ++ ) {

			colours[ c + k * 4 ] = shade.r;
			colours[ c + k * 4 + 1 ] = shade.g;
			colours[ c + k * 4 + 2 ] = shade.b;
			colours[ c + k * 4 + 3 ] = alpha;

		}

	}

	function paint() {

		for ( const wheel of wheels ) {

			for ( let n = 0; n < most; n ++ ) {

				const age = wheel.age[ n ];
				colour( wheel.base + n, age === Infinity ? 0 : wheel.strength[ n ] * Math.max( 0, 1 - age / life ) );

			}

		}

		// (All of it: whatever single segments were waiting go with it.)
		geometry.attributes.color.clearUpdateRanges();
		geometry.attributes.color.needsUpdate = true;
		since = 0;

	}

	return {
		life,
		mesh,
		// Each frame on the ground: the rear wheels' contact points and the ground's up (in `root`'s
		// frame), the tyres' width (m), and how hard it's sliding (0..1).
		add( left, right, up, width, dark = 0 ) {

			lay( wheels[ 0 ], _a.copy( left ), up, width, dark );
			lay( wheels[ 1 ], _b.copy( right ), up, width, dark );

		},
		// The frame moved by `matrix` (in root's frame: the asteroids' recentre): every track and the
		// wheels' last points carried with it.
		transform( matrix ) {

			geometry.attributes.position.applyMatrix4( matrix );
			geometry.attributes.position.clearUpdateRanges();
			geometry.attributes.position.needsUpdate = true;
			for ( const wheel of wheels ) {

				wheel.last?.applyMatrix4( matrix );
				wheel.left.applyMatrix4( matrix );
				wheel.right.applyMatrix4( matrix );

			}

		},
		// Off the ground: the next track starts afresh where it comes down.
		lift() {

			for ( const wheel of wheels ) wheel.last = null;

		},
		update( dt ) {

			// Nothing laid, nothing to fade: no work (standing still, or not on the dust); and where they
			// never fade (no air), none ever.
			if ( live === 0 || life === Infinity ) return;
			// (One going, painted at once: with none left there'd be no later paint to clear it.)
			let gone = false;
			for ( const wheel of wheels ) {

				for ( let n = 0; n < most; n ++ ) {

					if ( wheel.age[ n ] === Infinity ) continue;
					wheel.age[ n ] += dt;
					if ( wheel.age[ n ] >= life ) {

						wheel.age[ n ] = Infinity;
						live --;
						gone = true;

					}

				}

			}

			// Repainted only a few times a second as they fade, or at once for a new segment.
			since += dt;
			if ( gone || since >= REPAINT ) paint();

		},
		clear() {

			for ( const wheel of wheels ) {

				wheel.age.fill( Infinity );
				wheel.last = null;
				wheel.next = 0;

			}

			live = 0;
			paint();

		},
		dispose() {

			mesh.removeFromParent();
			geometry.dispose();
			material.dispose();

		},
		// How many segments each wheel's track has now.
		get count() {

			return live / 2;

		},
	};

}
