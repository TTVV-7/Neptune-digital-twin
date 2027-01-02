import { CanvasTexture, DynamicDrawUsage, Group, InstancedBufferAttribute, InstancedMesh, Matrix4, PlaneGeometry, ShaderMaterial, Vector3, BufferAttribute, BufferGeometry, Points, SRGBColorSpace } from 'three';
import { buildCreatures, loadCreature, SEA } from './creatures.js';
import { createWild } from './wild-sim.js';
import { KINDS, livesAt, NAMES } from './wild-kinds.js';
import { pitchTest } from './sports-plan.js';
import { standsTest } from './stands-plan.js';
import { zooPens } from './zoo-plan.js';
import { buildingTest } from './district.js';
import { groundHeight } from './build.js';
import { REGIONS, regionAt } from './regions.js';

// City Drive's wildlife: fish, dolphins, whales, seals and turtles in the sea and the lakes, gulls and
// geese, pigeons on the squares, and herds out in the country, by where in the world the place is.
// wild-kinds.js says what there is, wild-sim.js moves it, creatures.js draws it; this loads each kind
// the first time one's near, makes the splashes, and keeps count of what's been spotted.
//
// Nothing's fetched till the drive has started, and an animal is let into the world only once its
// model's in, so the wait for a place to open is no longer for them.

const KEPT = 'city-wildlife';
const DROPS = 420, RINGS = 28;

const LIT = /* glsl */`
	gl_FragColor.rgb *= light;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>`;

function softSpot() {

	const canvas = Object.assign( document.createElement( 'canvas' ), { width: 32, height: 32 } ), c = canvas.getContext( '2d' ), g = c.createRadialGradient( 16, 16, 0, 16, 16, 16 );
	g.addColorStop( 0, 'rgba(255,255,255,1)' );
	g.addColorStop( 0.45, 'rgba(255,255,255,0.7)' );
	g.addColorStop( 1, 'rgba(255,255,255,0)' );
	c.fillStyle = g;
	c.fillRect( 0, 0, 32, 32 );
	const texture = new CanvasTexture( canvas );
	texture.colorSpace = SRGBColorSpace;
	return texture;

}

// Spray and breath (soft dots that fly and fall), and rings spreading on the water.
function buildWater( small ) {

	const group = new Group(), light = { value: 1 }, tall = { value: 700 };
	const drops = Array.from( { length: small ? DROPS / 2 : DROPS }, () => ( { left: 0 } ) );
	const place = new Float32Array( drops.length * 3 ), look = new Float32Array( drops.length * 2 );
	const geometry = new BufferGeometry();
	geometry.setAttribute( 'position', new BufferAttribute( place, 3 ).setUsage( DynamicDrawUsage ) );
	geometry.setAttribute( 'look', new BufferAttribute( look, 2 ).setUsage( DynamicDrawUsage ) );
	const spray = new Points( geometry, new ShaderMaterial( {
		uniforms: { light, tall, map: { value: softSpot() } }, transparent: true, depthWrite: false,
		vertexShader: 'attribute vec2 look;\nuniform float tall;\nvarying float vShow;\nvoid main() {\n\tvec4 at = modelViewMatrix * vec4( position, 1.0 );\n\tgl_Position = projectionMatrix * at;\n\tgl_PointSize = clamp( look.x * tall / - at.z, 0.0, 160.0 );\n\tvShow = look.y;\n}',
		fragmentShader: `uniform sampler2D map;\nuniform float light;\nvarying float vShow;\nvoid main() {\n\tgl_FragColor = texture2D( map, gl_PointCoord );\n\tgl_FragColor.a *= vShow;\n\tgl_FragColor.rgb = vec3( 0.92, 0.96, 0.98 );${ LIT }\n}`,
	} ) );
	spray.frustumCulled = false;
	spray.renderOrder = 3;
	const rings = Array.from( { length: RINGS }, () => ( { left: 0 } ) ), show = new InstancedBufferAttribute( new Float32Array( RINGS ), 1 ).setUsage( DynamicDrawUsage );
	const flat = new PlaneGeometry( 2, 2 ).rotateX( - Math.PI / 2 );
	flat.setAttribute( 'show', show );
	const ripple = new InstancedMesh( flat, new ShaderMaterial( {
		uniforms: { light }, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: - 2, polygonOffsetUnits: - 2,
		vertexShader: 'attribute float show;\nvarying float vShow;\nvarying vec2 vAt;\nvoid main() {\n\tvAt = position.xz;\n\tvShow = show;\n\tgl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4( position, 1.0 );\n}',
		fragmentShader: `uniform float light;\nvarying float vShow;\nvarying vec2 vAt;\nvoid main() {\n\tfloat r = length( vAt );\n\tfloat a = atan( vAt.y, vAt.x );
	float ring = smoothstep( 0.5, 0.86, r ) * ( 1.0 - smoothstep( 0.84, 1.0, r ) ) * ( 0.6 + 0.4 * sin( a * 5.0 + r * 9.0 ) * sin( a * 3.0 - r * 14.0 ) ) + 0.5 * ( 1.0 - smoothstep( 0.0, 0.75, r ) ) * vShow;\n\tgl_FragColor = vec4( 0.9, 0.95, 0.97, ring * vShow * 0.55 );${ LIT }\n}`,
	} ), RINGS );
	ripple.frustumCulled = false;
	ripple.renderOrder = 2;
	group.add( spray, ripple );
	let nextDrop = 0, nextRing = 0;
	const m = new Matrix4(), v = new Vector3();
	const drop = ( e, y, n, ve, vy, vn, size, lasts, falls = 1, grow = 0 ) => { Object.assign( drops[ nextDrop ], { e, y, n, ve, vy, vn, size, lasts, left: lasts, falls, grow } ); nextDrop = ( nextDrop + 1 ) % drops.length; };
	const ring = ( e, n, size, lasts ) => { Object.assign( rings[ nextRing ], { e, n, size, lasts, left: lasts } ); nextRing = ( nextRing + 1 ) % RINGS; };
	return {
		group, light,
		splash( { e, n, size, heading = 0, speed = 0 } ) {

			const many = Math.round( Math.min( small ? 40 : 110, 10 + size * 22 ) ), high = Math.sqrt( size );
			for ( let i = 0; i < many; i ++ ) {

				const a = Math.random() * 6.283, out = Math.random() * high * 1.9;
				drop( e + Math.cos( a ) * size * 0.3, SEA.level.value, n + Math.sin( a ) * size * 0.3, Math.cos( a ) * out + Math.sin( heading ) * speed * 0.35, ( 1.2 + Math.random() * 2.6 ) * high, Math.sin( a ) * out + Math.cos( heading ) * speed * 0.35, ( 0.05 + Math.random() ** 3 * 0.2 ) * Math.min( high, 1.5 ), 0.5 + Math.random() * 0.6 * high );

			}

			ring( e, n, 1.1 + size * 1.7, 1.3 + size * 0.35 );

		},
		// A whale's breath: up fast, then a mist that hangs and drifts.
		spout( { e, n, size } ) {

			for ( let i = 0; i < ( small ? 18 : 36 ); i ++ ) {

				const a = Math.random() * 6.283, out = Math.random() * 0.7 * size, up = Math.random();
				drop( e, SEA.level.value + 0.3, n, Math.cos( a ) * out * 0.7, ( 2.5 + up * 4.5 ) * size, Math.sin( a ) * out * 0.7, ( 0.3 + up * 0.4 ) * size, 1.1 + up * 1.2, 0.55, 0.9 * size );

			}

			ring( e, n, 2.4 * size, 2 );

		},
		update( dt, height ) {

			tall.value = height;
			for ( const [ i, d ] of drops.entries() ) {

				if ( d.left > 0 ) {

					d.left -= dt;
					d.vy -= 9.8 * d.falls * dt;
					const drag = Math.exp( - dt * ( d.grow ? 2.2 : 0.4 ) );
					d.ve *= drag; d.vn *= drag;
					if ( d.grow ) d.vy = Math.max( d.vy * drag, - 0.35 );
					d.e += d.ve * dt; d.y += d.vy * dt; d.n += d.vn * dt; d.size += d.grow * dt;
					if ( d.y < SEA.level.value - 0.05 ) d.left = 0;

				}

				const share = Math.max( 0, d.left / ( d.lasts || 1 ) );
				place[ i * 3 ] = - ( d.e ?? 0 ); place[ i * 3 + 1 ] = d.y ?? - 50; place[ i * 3 + 2 ] = d.n ?? 0;
				look[ i * 2 ] = share > 0 ? d.size : 0;
				look[ i * 2 + 1 ] = Math.min( 1, share * 2 ) * ( d.grow ? 0.32 : 0.8 );

			}

			geometry.attributes.position.needsUpdate = geometry.attributes.look.needsUpdate = true;
			spray.visible = drops.some( d => d.left > 0 );
			ripple.visible = false;
			for ( const [ i, r ] of rings.entries() ) {

				r.left -= dt;
				const share = Math.max( 0, r.left / ( r.lasts || 1 ) ), size = share > 0 ? r.size * ( 0.25 + 0.95 * ( 1 - share ) ) : 0;
				if ( share > 0 ) ripple.visible = true;
				ripple.setMatrixAt( i, m.makeScale( size, 1, size ).setPosition( v.set( - ( r.e ?? 0 ), SEA.level.value + 0.04, r.n ?? 0 ) ) );
				show.setX( i, share );

			}

			ripple.instanceMatrix.needsUpdate = show.needsUpdate = true;

		},
		dispose() { for ( const o of [ spray, ripple ] ) o.geometry.dispose(), o.material.dispose(); },
	};

}

/**
 * What wild-sim.js asks of the open city: its water (a drawn shore dips the ground under 0; the sea's
 * own height never says), its ground's kinds, buildings and roads, past its first square too.
 */
export function landOf( city, outskirtsNow = () => null ) {

	const built = buildingTest( city.footprints );
	// (No deer in a skate park, nor on a tennis court.)
	const onCourt = pitchTest( city.data?.pitches?.filter( p => /^(skateboard|bmx|splash|slides|tennis|basketball|multi)$/.test( p[ 5 ] ) ) );
	// (Nor inside a stadium.)
	const inGround = standsTest( city.data?.stands );
	const at = ( e, n ) => {

		const out = outskirtsNow()?.under( e, n ), ground = out?.tile.ground ?? city.data.ground;
		return { out, ground, e: out?.east ?? e, n: out?.north ?? n };

	};

	// (The dog parks' own rings, dm: plots-plan.js.)
	const runs = new Map();
	const penned = ( list, e, n ) => {

		if ( ! list?.length ) return false;
		if ( ! runs.has( list ) ) runs.set( list, list.map( ring => Array.from( { length: ring.length / 2 }, ( _, i ) => [ ring[ i * 2 ] / 10, ring[ i * 2 + 1 ] / 10 ] ) ) );
		return runs.get( list ).some( ring => {

			let within = false;
			for ( let i = 0, j = ring.length - 1; i < ring.length; j = i ++ ) if ( ring[ i ][ 1 ] > n !== ring[ j ][ 1 ] > n && e < ( ring[ j ][ 0 ] - ring[ i ][ 0 ] ) * ( n - ring[ i ][ 1 ] ) / ( ring[ j ][ 1 ] - ring[ i ][ 1 ] ) + ring[ i ][ 0 ] ) within = ! within;
			return within;

		} );

	};

	// (A zoo's pens, zoo-plan.js: each a ground of its own, so what's in one stays in it.)
	const zoos = new Map(), zooAt = out => { const own = out ? out.tile.zoo : city.data.zoo; if ( ! own ) return null; if ( ! zoos.has( own ) ) zoos.set( own, zooPens( own ) ); return zoos.get( own ); };

	const nameAt = ( { out, ground, e, n } ) => {

		const pen = zooAt( out )?.at( e, n );
		if ( pen ) return pen.name;
		if ( penned( out ? out.tile.dogRuns : city.data.plots?.runs, e, n ) ) return 'dogpark';

		const { columns, rows, spacing, west, north, kinds, kinds_names: names } = ground;
		const column = Math.round( ( e - west ) / spacing ), row = Math.round( ( north - n ) / spacing );
		return column < 0 || row < 0 || column >= columns || row >= rows ? null : names[ kinds[ row * columns + column ] ];

	};

	// (A spot well inside each: the middle of it, or of a corner of it where it's bent round something.)
	const middles = new Map();
	const middleOf = ring => {

		if ( ! middles.has( ring ) ) {

			const n = ring.length / 2, x = i => ring[ ( i % n ) * 2 ] / 10, y = i => ring[ ( i % n ) * 2 + 1 ] / 10;
			let sum = [ 0, 0 ];
			for ( let i = 0; i < n; i ++ ) sum = [ sum[ 0 ] + x( i ) / n, sum[ 1 ] + y( i ) / n ];
			for ( let i = 0; i < n && ! penned( [ ring ], ...sum ); i ++ ) sum = [ ( x( i ) + x( i + 1 ) + x( i + 2 ) ) / 3, ( y( i ) + y( i + 1 ) + y( i + 2 ) ) / 3 ];
			middles.set( ring, sum );

		}

		return middles.get( ring );

	};

	return {
		pens( e, n, reach ) {

			const here = at( e, n ), list = here.out ? here.out.tile.dogRuns : city.data.plots?.runs;
			return list ? list.map( middleOf ).map( ( [ x, y ] ) => [ x + e - here.e, y + n - here.n ] ).filter( ( [ x, y ] ) => Math.hypot( x - e, y - n ) < reach ) : [];

		},
		zoo( e, n, reach ) {

			const here = at( e, n );
			return ( zooAt( here.out )?.all ?? [] ).map( pen => ( { who: pen.who, name: pen.name, area: pen.area, e: pen.mid[ 0 ] + e - here.e, n: pen.mid[ 1 ] + n - here.n } ) ).filter( pen => Math.hypot( pen.e - e, pen.n - n ) < reach ).sort( ( a, b ) => Math.hypot( a.e - e, a.n - n ) - Math.hypot( b.e - e, b.n - n ) );

		},
		kindAt: ( e, n ) => nameAt( at( e, n ) ),
		waterAt( e, n ) {

			const spot = at( e, n ), name = nameAt( spot );
			return ( name === 'sea' || name === 'lake' ) && groundHeight( spot.ground, spot.e, spot.n ) < - 0.6 ? name : null;

		},
		heightAt: ( e, n ) => city.heightAt( e, n ),
		// (Past the first square nothing says where the buildings are; the animals there keep to open ground.)
		blocked: ( e, n, room = 0 ) => built( e, n, null, room ) || ! outskirtsNow()?.under( e, n ) && ( onCourt( e, n ) || !! inGround?.( e, n ) ),
		roadAt: ( e, n, room = 0 ) => !! ( outskirtsNow()?.under( e, n ) ? outskirtsNow().roadsNear( e, n, room ) : city.roadsNear?.( e, n, room ) ),
	};

}

/**
 * @param place { lat, lon, raised, dry }
 * @param land wild-sim.js's
 * @param onSpot( name, found, of ) the first time a kind's seen near enough to tell what it is
 * @param ready( mesh ) => a promise: its shaders are made (arrivals.js), before a kind's first seen
 */
export function startWildlife( { place, land, small = false, onSpot = null, ready = null } ) {

	const group = new Group();
	group.name = 'wildlife';
	const lives = livesAt( place.lat, place.lon, { ...place, river: !! REGIONS[ regionAt( place.lat, place.lon ) ]?.bank } ), wild = createWild( { lives, land, small } );
	const water = buildWater( small ), herds = new Map(), waiting = new Set(), ahead = new Vector3();
	group.add( water.group );
	let gone = false, look = 0, still = 0;
	let found = [];
	try { found = JSON.parse( localStorage.getItem( KEPT ) ) ?? []; } catch { /* none kept */ }
	found = Array.isArray( found ) ? [ ...new Set( found.map( name => name === 'Street dogs' ? 'Dogs' : name ) ) ] : [];

	// A kind's model, fetched the first time there's one to draw.
	const herdOf = id => {

		if ( herds.has( id ) ) return herds.get( id );
		if ( ! waiting.has( id ) ) {

			waiting.add( id );
			loadCreature( id ).then( async creature => {

				if ( gone ) return;
				const spec = KINDS[ id ], most = { shoal: 5, pod: 2, soar: 2, flock: 4, skein: 1, herd: 5 }[ spec.does ] * spec.many, flown = Object.values( KINDS ).find( one => one.flies === id );
				const herd = buildCreatures( id, creature, flown ? flown.many * 4 + spec.many : most, { small } );
				await ready?.( herd.mesh );
				if ( gone ) return;
				group.add( herd.mesh );
				wild.know( id, Object.fromEntries( Object.entries( herd.clips ).map( ( [ name, clip ] ) => [ name, clip.seconds ] ) ) );
				herds.set( id, herd );

			} ).catch( err => { console.warn( 'City Drive: no', id, err?.message ?? err ); herds.set( id, null ); } );

		}

		return null;

	};

	// With somebody in the water with them (submarine.js) the fish and whales go down off the top of it, each
	// shoal to a depth of its own, clear of the floor. How far the going's got, 0 to 1, and how much lower one is.
	let sunk = 0, bed = null;
	function sinkOf( one, does, seed ) {

		if ( sunk <= 0 || ! bed || does !== 'shoal' && does !== 'pod' ) return 0;
		const want = does === 'pod' ? 6 * Math.min( 1, Math.max( 0, ( - 0.4 - one.y ) / 1.6 ) ) : 3 + 13 * seed;
		return sunk * Math.min( want, Math.max( 0, - bed( one.e, one.n ) - 3 + Math.min( 0, one.y ) ) );

	}

	// Which animals are near and in view, a couple of times a second.
	function spot( camera ) {

		camera.getWorldDirection( ahead );
		for ( const { kind, folk, does } of wild.groups ) {

			if ( found.includes( kind.name ) || ! herds.get( folk[ 0 ].id ) ) continue;
			const far = 14 + kind.length * 9;
			const seen = folk.some( one => {

				const x = - one.e - camera.position.x, y = one.y - sinkOf( one, does, folk[ 0 ].seed ) - camera.position.y, z = one.n - camera.position.z, d = Math.hypot( x, y, z );
				return d < Math.min( far, sunk > 0.5 ? 45 : far ) && ( one.y > - 1.4 || sunk > 0.5 ) && ( x * ahead.x + y * ahead.y + z * ahead.z ) / d > 0.86;

			} );
			if ( ! seen ) continue;
			found.push( kind.name );
			try { localStorage.setItem( KEPT, JSON.stringify( found ) ); } catch { /* private mode */ }
			onSpot?.( kind.name, found.filter( name => NAMES.includes( name ) ).length, NAMES.length );
			return;

		}

	}

	return {
		group, wild, lives, herds, land,
		get count() { return wild.groups.reduce( ( sum, { folk } ) => sum + folk.length, 0 ); },
		// tide: the sea's height; night: 0 to 1; height: the picture's (px)
		// under: { floor( east, north ) } while the camera's under the sea
		// ( `here`: main-game.js's here(), the car or the walker; heading in degrees.)
		update( dt, { camera, here, driver, afloat = false, tide = 0, night = 0, height = 800, under = null } ) {

			const player = here ? {
				east: here.east, north: here.north, heading: here.heading * Math.PI / 180, speed: here.speed ?? 0, afloat, active: true,
				low: here.y < Math.max( 0, land.heightAt( here.east, here.north ) ) + 5,
				long: driver.active ? driver.length || 4.5 : 0.6, wide: driver.active ? driver.width || 1.9 : 0.6,
			} : { east: - camera.position.x, north: camera.position.z, heading: 0, speed: 0, afloat: false, active: false, low: false, long: 0, wide: 0 };
			SEA.level.value = tide;
			bed = under?.floor ?? bed;
			sunk = Math.min( 1, Math.max( 0, sunk + ( under ? dt / 5 : - dt / 5 ) ) );
			SEA.time.value += dt;
			water.light.value = 1 - 0.86 * night;
			wild.update( Math.min( dt, 0.1 ), player );
			for ( const event of wild.events ) if ( event.what === 'splash' ) water.splash( event ); else if ( event.what === 'spout' ) water.spout( event );
			for ( const herd of herds.values() ) herd?.begin();
			for ( const { kind, folk, does } of wild.groups ) for ( const one of folk ) {

				// (A goose is one model on the ground or the water, and another in the air.)
				const flying = does === 'flock' && one.off && one.lift > 0.02, id = flying && kind.flies ? kind.flies : one.id;
				const herd = herdOf( id );
				if ( kind.flies && does === 'flock' ) herdOf( kind.flies );
				if ( ! herd ) continue;
				const swims = does === 'shoal' || does === 'pod';
				still = one.y;
				if ( swims ) one.y += tide - sinkOf( one, does, folk[ 0 ].seed );
				else if ( does === 'flock' && ! flying && ! kind.flies && ! kind.both ) { const was = one.phase; one.phase = 0; herd.put( one ); one.phase = was; continue; }
				herd.put( one );
				one.y = still;

			}

			for ( const herd of herds.values() ) herd?.end();
			water.update( dt, height );
			look -= dt;
			if ( look <= 0 && player.active ) look = 0.5, spot( camera );

		},
		dispose() {

			gone = true;
			group.removeFromParent();
			water.dispose();
			for ( const herd of herds.values() ) herd?.dispose();

		},
	};

}

// Who made the animals, for the card that says who built this world.
export const wildCredits = () => fetch( 'cities/kit/wild/wild.json' ).then( file => file.json() ).then( ( { models } ) => ` · Animals: ${ [ ...new Set( models.map( model => model.author ) ) ].join( ', ' ) } (Sketchfab, CC BY 4.0, thinned, some recoloured)` ).catch( () => '' );
