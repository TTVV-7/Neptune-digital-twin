import { BufferAttribute, BufferGeometry, Matrix4, Points, Vector3 } from 'three';
import { now } from './daylight.js';
import { drawRatio } from './pixels.js';

// The spacecraft really going round Mars and the Moon now (docs/world-drive.md, "Spacecraft round Mars
// and the Moon"), for everyone: on that world's globe, each a point of light (as the Earth's satellites
// are, satellites.js) with its name beside it, where NASA JPL's Horizons says it is (the Worker's GET
// /api/orbiters?world=, orbiters.js: a point every 2 minutes for the next hours, gone between here in
// straight lines). Those round the back of the world aren't drawn.

export const ORBITER_WORLDS = [ 'mars', 'moon' ];
// Asked again after nothing came back, after this long (s).
const AGAIN_EMPTY = 10 * 60;
// Their size (as satellites.js's: px over 3) and colour.
const SIZE = 5.5;
const SHINE = [ 1, 0.95, 0.85 ];
const MOST = 16;
const KM = 1000;
const TEST = import.meta.env?.DEV ? window.worldDriveOrbitersTest ?? null : null;

// scene; camera; labels: the element their names go in, or null; material: the satellites' own
// (satellites.js's points' material), copied.
export function createOrbiters( { scene, camera, labels = null, material } ) {

	const positions = new Float32Array( MOST * 3 );
	const colours = new Float32Array( Array.from( { length: MOST }, () => SHINE ).flat() );
	const sizes = new Float32Array( MOST ).fill( SIZE );
	const geometry = new BufferGeometry();
	geometry.setAttribute( 'position', new BufferAttribute( positions, 3 ) );
	geometry.setAttribute( 'colour', new BufferAttribute( colours, 3 ) );
	geometry.setAttribute( 'size', new BufferAttribute( sizes, 1 ) );
	const lights = material.clone();
	const points = new Points( geometry, lights );
	points.frustumCulled = false;
	points.name = 'spacecraft';
	points.renderOrder = 2;

	// Each world's: { orbiters: [ { name, orbit: [ [ t, x, y, z ] ] } ], until (ms) }; asking: the world
	// being asked for; again: when (clock s) a world with nothing may be asked again.
	const known = {};
	const again = {};
	let asking = null;
	let clock = 0;
	let drawn = [];

	async function ask( world ) {

		asking = world;
		let answer = null;
		try {

			answer = TEST?.[ world ] ? { orbiters: TEST[ world ], until: Infinity } : await fetch( `/api/orbiters?world=${ world }`, { credentials: 'same-origin' } ).then( res => res.status === 200 ? res.json() : null );

		} catch {

			answer = null;

		}

		if ( Array.isArray( answer?.orbiters ) && answer.orbiters.length ) known[ world ] = { orbiters: answer.orbiters, until: answer.until ?? now() + 3600e3 };
		else again[ world ] = clock + AGAIN_EMPTY;
		asking = null;

	}

	// Where an orbit puts its spacecraft at `ms`: [ x, y, z ] km, or null past its ends.
	function placeAt( orbit, ms ) {

		if ( ! orbit?.length || ms < orbit[ 0 ][ 0 ] || ms > orbit[ orbit.length - 1 ][ 0 ] ) return null;
		let i = 1;
		while ( i < orbit.length - 1 && orbit[ i ][ 0 ] < ms ) i ++;
		const [ a, b ] = [ orbit[ i - 1 ], orbit[ i ] ];
		const f = b[ 0 ] > a[ 0 ] ? ( ms - a[ 0 ] ) / ( b[ 0 ] - a[ 0 ] ) : 0;
		return [ 1, 2, 3 ].map( k => a[ k ] + ( b[ k ] - a[ k ] ) * f );

	}

	const named = {};
	const _inverse = new Matrix4();
	const _cam = new Vector3();
	const _p = new Vector3();
	const _d = new Vector3();

	function hideNames() {

		for ( const element of Object.values( named ) ) if ( ! element.hidden ) element.hidden = true;

	}

	function nameAt( name, at ) {

		if ( ! labels ) return;
		let element = named[ name ];
		if ( ! element ) {

			element = named[ name ] = Object.assign( document.createElement( 'span' ), { className: 'station-name orbiter-name', textContent: name } );
			labels.append( element );

		}

		_p.copy( at ).project( camera );
		const shown = _p.z < 1 && Math.abs( _p.x ) < 1.05 && Math.abs( _p.y ) < 1.05;
		element.hidden = ! shown;
		if ( shown ) element.style.transform = `translate( ${ ( ( _p.x + 1 ) / 2 * window.innerWidth ).toFixed( 1 ) }px, ${ ( ( 1 - _p.y ) / 2 * window.innerHeight ).toFixed( 1 ) }px )`;

	}

	function hide() {

		if ( points.parent ) points.removeFromParent();
		hideNames();
		drawn = [];

	}

	return {

		points,

		// Every frame. dt (s); world: the world shown; body: its body.js world ({ group, radius }), or
		// null; globe: whether it's its globe.
		update( dt, { world, body, globe } ) {

			clock += dt;
			if ( ! globe || ! body || ! ORBITER_WORLDS.includes( world ) ) {

				hide();
				return;

			}

			const ms = now();
			const have = known[ world ];
			if ( ! asking && ( ! have || ms > have.until ) && clock >= ( again[ world ] ?? 0 ) ) ask( world );
			if ( ! have ) {

				hide();
				return;

			}

			if ( ! points.parent ) scene.add( points );
			body.group.updateMatrixWorld();
			camera.updateMatrixWorld();
			lights.uniforms.ratio.value = drawRatio();
			_inverse.copy( body.group.matrixWorld ).invert();
			_cam.setFromMatrixPosition( camera.matrixWorld );
			const from = _p.copy( _cam ).applyMatrix4( _inverse ).divideScalar( KM ).toArray();
			const radius = body.radius / KM;
			hideNames();
			drawn = [];
			let n = 0;
			for ( const { name, orbit } of have.orbiters ) {

				const p = placeAt( orbit, ms );
				if ( ! p || n >= MOST ) continue;
				// (Round the back of the world: not drawn.)
				const v = [ p[ 0 ] - from[ 0 ], p[ 1 ] - from[ 1 ], p[ 2 ] - from[ 2 ] ];
				const t = Math.min( 1, Math.max( 0, - ( from[ 0 ] * v[ 0 ] + from[ 1 ] * v[ 1 ] + from[ 2 ] * v[ 2 ] ) / ( v[ 0 ] ** 2 + v[ 1 ] ** 2 + v[ 2 ] ** 2 ) ) );
				if ( Math.hypot( from[ 0 ] + t * v[ 0 ], from[ 1 ] + t * v[ 1 ], from[ 2 ] + t * v[ 2 ] ) < radius * 0.998 ) continue;
				// (Past the view's far plane, along the way to it, just inside.)
				_d.set( p[ 0 ] * KM, p[ 1 ] * KM, p[ 2 ] * KM ).applyMatrix4( body.group.matrixWorld ).sub( _cam );
				const far = _d.length();
				_d.multiplyScalar( Math.min( far, camera.far * 0.85 ) / far ).add( _cam );
				positions.set( [ _d.x, _d.y, _d.z ], n * 3 );
				nameAt( name, _d );
				drawn.push( name );
				n ++;

			}

			geometry.attributes.position.needsUpdate = true;
			geometry.setDrawRange( 0, n );

		},

		// For tests: the names of those drawn now.
		get drawn() {

			return drawn;

		},

	};

}
