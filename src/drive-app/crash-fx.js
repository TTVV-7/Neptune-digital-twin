import { AdditiveBlending, BoxGeometry, CanvasTexture, Color, DynamicDrawUsage, InstancedMesh, Matrix4, MeshBasicMaterial, MeshStandardMaterial, NormalBlending, Quaternion, SRGBColorSpace, Sprite, SpriteMaterial, Vector3 } from 'three';

// The made-up traffic's crashes (traffic.js): what flies when the player's car smashes into one.
// - Debris: chunks of its paint, glass and black trim, tumbling, bouncing on the road and shrinking
//   away.
// - Sparks: hot streaks thrown out from the hit, pulled down and gone in under a second.
// - Smoke: a grey puff that swells and drifts up.
// - A hard hit (`hard`): a fireball too, and the wreck burns, flames and black smoke rising from
//   it, while it lies there.
// All of it plain three.js (no particle library: the Earth doesn't load three.quarks), in a few
// draw calls: one instanced mesh each for the debris and the sparks, and a small pool of sprites
// for the smoke, the fireballs and the flames. Fewer on a slower machine (`detail()`).

const GRAVITY = 9.81;
const DEBRIS = { most: 140, count: 22, speed: [ 3, 11 ], life: [ 2.5, 4 ] };
const SPARKS = { most: 160, count: 34, speed: [ 6, 18 ], life: [ 0.25, 0.7 ] };
const PUFFS = 64;
const FIRE = { flames: 14, smoke: 3 };

function puffTexture() {

	const canvas = document.createElement( 'canvas' );
	canvas.width = canvas.height = 64;
	const c = canvas.getContext( '2d' );
	const g = c.createRadialGradient( 32, 32, 0, 32, 32, 32 );
	g.addColorStop( 0, 'rgba(255,255,255,1)' );
	g.addColorStop( 0.4, 'rgba(255,255,255,0.55)' );
	g.addColorStop( 1, 'rgba(255,255,255,0)' );
	c.fillStyle = g;
	c.fillRect( 0, 0, 64, 64 );
	const texture = new CanvasTexture( canvas );
	texture.colorSpace = SRGBColorSpace;
	return texture;

}

const between = ( [ a, b ] ) => a + Math.random() * ( b - a );
const HIDDEN = new Matrix4().makeScale( 0, 0, 0 );
const _m = new Matrix4();
const _q = new Quaternion();
const _v = new Vector3();
const _s = new Vector3();
const _axis = new Vector3();
const Z = new Vector3( 0, 0, 1 );
const DARK = new Color( 0x141414 );
const GLASS = new Color( 0x9fc4d8 );

// parent: where it's drawn (the traffic's group); detail(): 0 to 1.
export function createCrashFx( { parent, detail = () => 1 } ) {

	const debrisMesh = new InstancedMesh( new BoxGeometry( 1, 1, 1 ), new MeshStandardMaterial( { roughness: 0.5, metalness: 0.4 } ), DEBRIS.most );
	const sparkMesh = new InstancedMesh( new BoxGeometry( 0.05, 0.05, 1 ), new MeshBasicMaterial( { color: 0xffc061, blending: AdditiveBlending, transparent: true, depthWrite: false } ), SPARKS.most );
	for ( const mesh of [ debrisMesh, sparkMesh ] ) {

		mesh.frustumCulled = false;
		mesh.instanceMatrix.setUsage( DynamicDrawUsage );
		for ( let i = 0; i < mesh.count; i ++ ) mesh.setMatrixAt( i, HIDDEN );
		parent.add( mesh );

	}

	debrisMesh.name = 'crash-debris';
	sparkMesh.name = 'crash-sparks';
	for ( let i = 0; i < DEBRIS.most; i ++ ) debrisMesh.setColorAt( i, DARK );

	const texture = puffTexture();
	const puffs = Array.from( { length: PUFFS }, () => {

		const sprite = new Sprite( new SpriteMaterial( { map: texture, transparent: true, depthWrite: false } ) );
		sprite.visible = false;
		sprite.renderOrder = 2;
		parent.add( sprite );
		return { sprite, life: 0, age: 0, velocity: new Vector3(), size: [ 1, 1 ], opacity: 1, kind: null };

	} );

	const debris = [];
	const sparks = [];
	const fires = [];
	let debrisNext = 0, sparkNext = 0, puffNext = 0;

	function puff( kind, at, velocity, size, life ) {

		// (The oldest goes when they're all in use.)
		const p = puffs[ puffNext ];
		puffNext = ( puffNext + 1 ) % PUFFS;
		p.kind = kind;
		p.age = 0;
		p.life = life;
		p.size = size;
		p.velocity.copy( velocity );
		p.sprite.position.copy( at );
		const m = p.sprite.material;
		const hot = kind === 'fireball' || kind === 'flame';
		m.blending = hot ? AdditiveBlending : NormalBlending;
		m.color.set( kind === 'fireball' ? 0xffa040 : kind === 'flame' ? 0xff7a20 : kind === 'black' ? 0x1c1c1c : 0x8a8a8a );
		p.opacity = kind === 'smoke' ? 0.55 : kind === 'black' ? 0.6 : 1;
		m.opacity = p.opacity;
		m.needsUpdate = true;
		p.sprite.visible = true;

	}

	return {

		// A car smashed at `at` (scene, its middle), knocked along `push` (m/s), painted `paint`; a
		// hard hit (`hard`) bursts into a fireball. `floor`: the road's height there.
		burst( { at, push, paint, floor, hard = false, bus = false } ) {

			const many = Math.max( 0.3, Math.min( 1, detail() ) ) * ( bus ? 1.4 : 1 ) * ( hard ? 1.3 : 1 );
			const along = _v.copy( push ).normalize();
			for ( let i = 0; i < Math.round( DEBRIS.count * many ); i ++ ) {

				const slot = debrisNext;
				debrisNext = ( debrisNext + 1 ) % DEBRIS.most;
				const r = Math.random();
				// (Mostly its paint; some glass, some black trim and rubber.)
				debrisMesh.setColorAt( slot, r < 0.55 ? paint : r < 0.75 ? GLASS : DARK );
				const speed = between( DEBRIS.speed ) * ( hard ? 1.4 : 1 );
				const velocity = new Vector3( Math.random() - 0.5, 0, Math.random() - 0.5 ).normalize().multiplyScalar( speed * 0.6 )
					.addScaledVector( along, speed * 0.7 ).setY( 2 + Math.random() * ( hard ? 9 : 6 ) );
				const size = r < 0.55 ? new Vector3( between( [ 0.15, 0.55 ] ), between( [ 0.04, 0.12 ] ), between( [ 0.15, 0.6 ] ) ) : new Vector3().setScalar( between( [ 0.06, 0.18 ] ) );
				const old = debris.findIndex( d => d.slot === slot );
				if ( old >= 0 ) debris.splice( old, 1 );
				debris.push( {
					slot, size, velocity, floor,
					position: at.clone().add( new Vector3( Math.random() - 0.5, Math.random() * 0.6, Math.random() - 0.5 ) ),
					quaternion: new Quaternion().random(),
					spin: new Vector3( Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5 ).multiplyScalar( 18 ),
					age: 0, life: between( DEBRIS.life ),
				} );

			}

			debrisMesh.instanceColor.needsUpdate = true;
			for ( let i = 0; i < Math.round( SPARKS.count * many ); i ++ ) {

				const slot = sparkNext;
				sparkNext = ( sparkNext + 1 ) % SPARKS.most;
				const old = sparks.findIndex( s => s.slot === slot );
				if ( old >= 0 ) sparks.splice( old, 1 );
				const speed = between( SPARKS.speed );
				sparks.push( {
					slot,
					position: at.clone().setY( floor + 0.3 + Math.random() * 0.5 ),
					velocity: new Vector3( Math.random() - 0.5, Math.random() * 0.8, Math.random() - 0.5 ).normalize().multiplyScalar( speed ).addScaledVector( along, speed * 0.5 ),
					age: 0, life: between( SPARKS.life ),
				} );

			}

			for ( let i = 0; i < ( bus ? 7 : 5 ); i ++ ) {

				puff( 'smoke', _s.copy( at ).add( new Vector3( Math.random() - 0.5, Math.random() * 0.5, Math.random() - 0.5 ).multiplyScalar( 2 ) ),
					new Vector3( Math.random() - 0.5, 1 + Math.random(), Math.random() - 0.5 ).addScaledVector( along, 1.5 ), [ 1.5, 6 + Math.random() * 3 ], 1.6 + Math.random() );

			}

			if ( hard ) {

				for ( let i = 0; i < 6; i ++ ) {

					puff( 'fireball', _s.copy( at ).add( new Vector3( Math.random() - 0.5, Math.random(), Math.random() - 0.5 ).multiplyScalar( 2.5 ) ),
						new Vector3( Math.random() - 0.5, 2 + Math.random() * 2, Math.random() - 0.5 ).multiplyScalar( 1.5 ), [ 1.5, 6 + Math.random() * 4 ], 0.55 + Math.random() * 0.35 );

				}

				for ( let i = 0; i < 4; i ++ ) puff( 'black', _s.copy( at ).setY( at.y + 1 ), new Vector3( Math.random() - 0.5, 3 + Math.random() * 2, Math.random() - 0.5 ), [ 2, 9 ], 2.4 + Math.random() );

			}

		},

		// A knocked car hitting the road hard at `at`: a spray of sparks and a puff of dust.
		scrape( at, floor ) {

			for ( let i = 0; i < Math.round( 14 * Math.max( 0.3, Math.min( 1, detail() ) ) ); i ++ ) {

				const slot = sparkNext;
				sparkNext = ( sparkNext + 1 ) % SPARKS.most;
				const old = sparks.findIndex( s => s.slot === slot );
				if ( old >= 0 ) sparks.splice( old, 1 );
				const speed = between( SPARKS.speed ) * 0.7;
				sparks.push( {
					slot,
					position: at.clone().setY( floor + 0.15 ),
					velocity: new Vector3( Math.random() - 0.5, Math.random() * 0.6, Math.random() - 0.5 ).normalize().multiplyScalar( speed ),
					age: 0, life: between( SPARKS.life ),
				} );

			}

			puff( 'smoke', _s.copy( at ).setY( floor + 0.5 ), new Vector3( 0, 0.8, 0 ), [ 1, 4 ], 1.2 );

		},

		// Metal dragged along the road at `at`, its car going at `velocity`: a fan of fine sparks off it, left behind.
		grind( at, velocity ) {

			for ( let i = 0; i < Math.round( 9 * Math.max( 0.35, Math.min( 1, detail() ) ) ); i ++ ) {

				const slot = sparkNext;
				sparkNext = ( sparkNext + 1 ) % SPARKS.most;
				const old = sparks.findIndex( s => s.slot === slot );
				if ( old >= 0 ) sparks.splice( old, 1 );
				sparks.push( {
					slot, thin: 0.4,
					position: at.clone().addScaledVector( velocity, - Math.random() * 0.05 ),
					velocity: new Vector3( Math.random() - 0.5, Math.random() * 0.75, Math.random() - 0.5 ).multiplyScalar( 6 ).addScaledVector( velocity, 0.25 + Math.random() * 0.5 ),
					age: 0, life: between( SPARKS.life ) * 0.8,
				} );

			}

		},

		// The wreck at `at` (a Vector3 kept up to date by its owner) burns for `seconds`.
		ignite( at, seconds ) {

			fires.push( { at, left: seconds, flame: 0, smoke: 0 } );

		},

		update( dt ) {

			// Debris: tumbling, bouncing, then shrinking away.
			for ( let i = debris.length - 1; i >= 0; i -- ) {

				const d = debris[ i ];
				d.age += dt;
				if ( d.age > d.life ) {

					debrisMesh.setMatrixAt( d.slot, HIDDEN );
					debris.splice( i, 1 );
					continue;

				}

				d.velocity.y -= GRAVITY * dt;
				d.position.addScaledVector( d.velocity, dt );
				if ( d.position.y < d.floor + d.size.y / 2 ) {

					d.position.y = d.floor + d.size.y / 2;
					if ( d.velocity.y < - 1.5 ) {

						d.velocity.y *= - 0.35;
						d.velocity.x *= 0.6;
						d.velocity.z *= 0.6;
						d.spin.multiplyScalar( 0.5 );

					} else {

						d.velocity.set( d.velocity.x * Math.max( 0, 1 - 6 * dt ), 0, d.velocity.z * Math.max( 0, 1 - 6 * dt ) );
						d.spin.multiplyScalar( Math.max( 0, 1 - 6 * dt ) );

					}

				}

				const spin = d.spin.length();
				if ( spin > 1e-3 ) d.quaternion.premultiply( _q.setFromAxisAngle( _axis.copy( d.spin ).divideScalar( spin ), spin * dt ) );
				const fade = Math.min( 1, ( d.life - d.age ) / 0.6 );
				debrisMesh.setMatrixAt( d.slot, _m.compose( d.position, d.quaternion, _s.copy( d.size ).multiplyScalar( fade ) ) );

			}

			// Sparks: streaks along their way, cooling to nothing.
			for ( let i = sparks.length - 1; i >= 0; i -- ) {

				const s = sparks[ i ];
				s.age += dt;
				if ( s.age > s.life ) {

					sparkMesh.setMatrixAt( s.slot, HIDDEN );
					sparks.splice( i, 1 );
					continue;

				}

				s.velocity.y -= GRAVITY * dt;
				s.position.addScaledVector( s.velocity, dt );
				const speed = s.velocity.length();
				_q.setFromUnitVectors( Z, _v.copy( s.velocity ).divideScalar( Math.max( speed, 1e-3 ) ) );
				const left = 1 - s.age / s.life;
				sparkMesh.setMatrixAt( s.slot, _m.compose( s.position, _q, _s.set( left * ( s.thin ?? 1 ), left * ( s.thin ?? 1 ), Math.max( 0.05, speed * 0.04 * ( s.thin ?? 1 ) ) ) ) );

			}

			// Burning wrecks: flames licking up off them and black smoke over.
			for ( let i = fires.length - 1; i >= 0; i -- ) {

				const f = fires[ i ];
				f.left -= dt;
				if ( f.left <= 0 ) {

					fires.splice( i, 1 );
					continue;

				}

				const strength = Math.min( 1, f.left / 2 );
				f.flame += dt * FIRE.flames * strength * Math.max( 0.4, detail() );
				f.smoke += dt * FIRE.smoke * Math.max( 0.4, detail() );
				for ( ; f.flame >= 1; f.flame -- ) puff( 'flame', _s.copy( f.at ).add( new Vector3( Math.random() - 0.5, 0.4 + Math.random() * 0.5, Math.random() - 0.5 ).multiplyScalar( 1.6 ) ), new Vector3( 0, 1.8 + Math.random() * 1.5, 0 ), [ 0.9 * strength + 0.3, 0.2 ], 0.5 + Math.random() * 0.3 );
				for ( ; f.smoke >= 1; f.smoke -- ) puff( 'black', _s.copy( f.at ).setY( f.at.y + 1.5 ), new Vector3( Math.random() - 0.5, 2.5 + Math.random(), Math.random() - 0.5 ), [ 1.2, 6 ], 2.5 + Math.random() );

			}

			// Smoke, fireballs and flames: swelling (flames shrinking), rising and fading.
			for ( const p of puffs ) {

				if ( ! p.sprite.visible ) continue;
				p.age += dt;
				const t = p.age / p.life;
				if ( t >= 1 ) {

					p.sprite.visible = false;
					continue;

				}

				p.sprite.position.addScaledVector( p.velocity, dt );
				p.velocity.multiplyScalar( Math.max( 0, 1 - 1.2 * dt ) );
				const grow = 1 - ( 1 - t ) * ( 1 - t );
				p.sprite.scale.setScalar( p.size[ 0 ] + ( p.size[ 1 ] - p.size[ 0 ] ) * grow );
				const m = p.sprite.material;
				m.opacity = p.opacity * ( p.kind === 'fireball' ? 1 - t : p.kind === 'flame' ? 1 - t * t : Math.min( 1, t * 6 ) * ( 1 - t ) );
				if ( p.kind === 'fireball' ) m.color.setRGB( 1, 0.65 - 0.4 * t, 0.25 - 0.2 * t );

			}

			if ( debris.length || debrisMesh.userData.wasBusy ) debrisMesh.instanceMatrix.needsUpdate = true;
			if ( sparks.length || sparkMesh.userData.wasBusy ) sparkMesh.instanceMatrix.needsUpdate = true;
			debrisMesh.userData.wasBusy = debris.length > 0;
			sparkMesh.userData.wasBusy = sparks.length > 0;

		},

		// Everything gone at once (the traffic cleared).
		clear() {

			for ( const d of debris ) debrisMesh.setMatrixAt( d.slot, HIDDEN );
			for ( const s of sparks ) sparkMesh.setMatrixAt( s.slot, HIDDEN );
			debris.length = sparks.length = fires.length = 0;
			for ( const p of puffs ) p.sprite.visible = false;
			debrisMesh.instanceMatrix.needsUpdate = sparkMesh.instanceMatrix.needsUpdate = true;

		},

		// How busy it is (for tests): counts of each.
		get busy() {

			return { debris: debris.length, sparks: sparks.length, puffs: puffs.filter( p => p.sprite.visible ).length, fires: fires.length };

		},

	};

}
