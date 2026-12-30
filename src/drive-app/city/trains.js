import { BufferAttribute, BufferGeometry, Color, Euler, Group, InstancedMesh, Matrix4, Mesh, MeshLambertMaterial, Quaternion, Vector3 } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { along } from './roadnet.js';
import { box, drum } from './rooftops.js';
import { paint } from './models.js';
import { railcars } from './railcars.js';
import { createRails } from './rails.js';
import { HERITAGE, RUN, streetcar, streetcarsOf } from './streetcars.js';
import { tramDecks } from './tram-decks.js';

// The city's trains and streetcars: rails.js runs them, and this draws them, with the rails laid in
// the street for the streetcars (district.js lays the railways' tracks) and the signs at the level
// crossings, their lamps flashing as a train comes.

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
const REACH = TOUCH ? 260 : 520;
// How high a rail's top is over the ground (m): on its ballast, and in the street.
const TOP = { rail: 0.27, tram: 0.24 };
// And a bridge's asphalt over its deck's height (build.js's LIFT).
const ON_DECK = 0.24;
const LIVERIES = [ 0xb3202c, 0x1f5f9f, 0x2f7f4f, 0xe0a41c, 0x5a2f7f, 0xd8dcdc, 0x0f7f8a ];

/**
 * @param models loadModels()'s: the freight train's
 * @param net roadnet.js's streets
 * @param at the ground's height at (east, north)
 * @param rails, trams the city's tracks ([ east, north, ... ] in dm)
 * @param freight whether its trains are freight trains (else passenger ones)
 * @param city its record, for the streetcars it's known by (streetcars.js)
 * @param built whether a spot's in a building; skip whether it's another's to draw (Gastown's block); asphalt how high the road's top is (pavement.js's asphaltTop), where it's known
 */
export function buildTrains( models, net, at, { rails = [], trams = [], freight = true, city = null, built = () => false, skip = null, asphalt = null } = {} ) {

	const group = new Group();
	group.name = 'trains';
	const kinds = { ...railcars() };
	for ( const name of [ 'locomotive', 'gondola', 'centerbeam' ] ) if ( models?.kinds?.[ name ] ) kinds[ name ] = models.kinds[ name ];
	if ( kinds.locomotive ) {

		// The locomotive in the railway's own colour, its underneath dark grey (it's nearly all black).
		const geometry = kinds.locomotive.geometry.clone(), from = geometry.attributes.color, color = new Uint8Array( from.count * 3 );
		for ( let i = 0; i < from.count; i ++ ) {

			const r = from.getX( i ), g = from.getY( i ), b = from.getZ( i ), body = b > 0.01 && b > r * 1.6 && b > g * 1.3;
			for ( const [ k, v ] of [ r, g, b ].entries() ) color[ i * 3 + k ] = body ? 255 : Math.min( 240, Math.round( v * 255 ) + 14 );

		}

		geometry.setAttribute( 'color', new BufferAttribute( color, 3, true ) );
		kinds.locomotive = { ...kinds.locomotive, geometry };

	}

	const goods = freight && kinds.locomotive && kinds.gondola;
	const set = names => names.map( ( [ name, turned ] ) => ( { name, turned: !! turned, length: kinds[ name ].length + ( name.startsWith( 'tra' ) ? 0.25 : 0.9 ) } ) );
	const sets = {
		tram: set( [ [ 'tramend' ], [ 'trammiddle' ], [ 'tramend', true ] ] ),
		rail: goods ? set( [ [ 'locomotive' ], ...Array.from( { length: TOUCH ? 5 : 8 }, ( _, i ) => [ i % 5 < 3 || ! kinds.centerbeam ? 'gondola' : 'centerbeam' ] ) ] ) : set( [ [ 'trainend' ], [ 'trainmiddle' ], [ 'trainmiddle' ], [ 'trainend', true ] ] ),
	};
	const own = trams.length ? streetcarsOf( city ) : null, decked = trams.length ? tramDecks( city?.roads ?? [] ) : () => null;
	if ( own ) for ( const name of own.names ) { kinds[ name ] = streetcar( name ); sets[ name ] = [ { name, length: kinds[ name ].length } ]; }
	let seed = 4711;
	const random = () => ( ( seed = ( seed * 1664525 + 1013904223 ) >>> 0 ) / 4294967296 );
	const run = createRails( net, { rails, trams, sets, own: own && { ...own, run: RUN }, blocked: ( e, n ) => built( e, n ) || !! skip?.( e, n ), random } );
	const livery = own?.livery ?? LIVERIES[ Math.floor( random() * LIVERIES.length ) ];

	const { material } = paint( { value: new Vector3( 0, 0, 0 ) } ), meshes = {};
	for ( const train of run.trains ) for ( const { name } of train.cars ) meshes[ name ] = ( meshes[ name ] ?? 0 ) + 1;
	for ( const name in meshes ) {

		// (Never more in sight than this.)
		const mesh = new InstancedMesh( kinds[ name ].geometry, material, Math.min( meshes[ name ], 80 ) );
		mesh.setColorAt( 0, new Color() );
		mesh.castShadow = ! TOUCH;
		mesh.receiveShadow = true;
		mesh.frustumCulled = false;
		mesh.count = 0;
		group.add( mesh );
		meshes[ name ] = mesh;

	}

	// The streetcars' rails: two strips of steel in a dark groove, just proud of the street.
	const lines = run.lines.filter( line => line.kind === 'tram' );
	if ( lines.length ) {

		const position = [], color = [], a = {}, b = {}, c = {};
		const strip = ( off, half, lift, hex ) => {

			for ( const [ p, s ] of [ [ a, - 1 ], [ b, 1 ], [ b, - 1 ], [ a, - 1 ], [ a, 1 ], [ b, 1 ] ] ) {

				position.push( - ( p.e + p.un * ( off + s * half ) ), ( off < 0 ? p.yLeft : off > 0 ? p.yRight : ( p.yLeft + p.yRight ) / 2 ) + lift, p.n - p.ue * ( off + s * half ) );
				color.push( hex >> 16, hex >> 8 & 255, hex & 255 );

			}

		};

		for ( const { way, make } of lines ) {

			// As high as the street is there: its edges come up to the ground beside them where that's
			// higher (build.js), and it's flat from one edge to the other.
			// (Or as the street's laid, where that's known: 3 cm over it with what the strips below add.)
			const top = p => {

				const deck = decked( p.e, p.n, p.ue, p.un );
				if ( deck !== null ) return Math.max( deck, at( p.e, p.n ) ) + ON_DECK - 0.185;
				const laid = asphalt?.( p.e, p.n ) ?? null;
				if ( laid !== null ) return laid - 0.185;
				const spot = net.nearest( p.e, p.n, 14 ), here = at( p.e, p.n ), half = spot?.edge.width / 2;
				if ( ! spot || Math.abs( spot.off ) > half + 0.5 ) return here;
				along( spot.edge.middle, spot.d, c );
				const middle = at( c.e, c.n ), left = Math.max( middle, at( c.e - c.un * half, c.n + c.ue * half ) ), right = Math.max( middle, at( c.e + c.un * half, c.n - c.ue * half ) );
				return left + ( right - left ) * ( 0.5 + spot.off / half / 2 ) + ( spot.edge.kind === 'major' ? 0.045 : 0 ) + 0.02;

			};

			let done = - 2;
			const steps = Math.ceil( way.length / ( asphalt ? 1.5 : 3 ) );
			for ( let i = 0; i < steps; i ++ ) {

				along( way, way.length * i / steps, a );
				along( way, way.length * ( i + 1 ) / steps, b );
				if ( skip?.( a.e, a.n ) ) continue;
				// (Each rail by the road under it: that isn't always level across.)
				const half = ( RUN[ make ]?.gauge ?? 1.44 ) / 2;
				if ( done === i - 1 ) { a.yLeft = b.yLeft; a.yRight = b.yRight; }
				for ( const p of done === i - 1 ? [ b ] : [ a, b ] ) if ( asphalt ) [ p.yLeft, p.yRight ] = [ - half, half ].map( off => top( { e: p.e + p.un * off, n: p.n - p.ue * off, ue: p.ue, un: p.un } ) ); else p.yLeft = p.yRight = top( p );
				done = i;
				// (A cable car's slot, between its rails.)
				if ( RUN[ make ]?.slot ) { strip( 0, 0.075, 0.224, 0x2b2d2f ); strip( 0, 0.018, 0.235, 0x020202 ); }
				for ( const side of [ - half, half ] ) {

					strip( side, 0.07, 0.225, 0x060607 );
					strip( side, 0.034, 0.235, 0x34383b );

				}

			}

		}

		const g = new BufferGeometry();
		g.setAttribute( 'position', new BufferAttribute( new Float32Array( position ), 3 ) );
		g.setAttribute( 'normal', new BufferAttribute( new Float32Array( position.length ).map( ( _, i ) => ( i % 3 === 1 ? 1 : 0 ) ), 3 ) );
		g.setAttribute( 'color', new BufferAttribute( new Uint8Array( color ), 3, true ) );
		const tracks = new Mesh( g, new MeshLambertMaterial( { vertexColors: true, polygonOffset: true, polygonOffsetFactor: asphalt ? - 6 : - 2, polygonOffsetUnits: asphalt ? - 6 : - 2 } ) );
		tracks.name = 'tramrails';
		tracks.receiveShadow = true;
		group.add( tracks );

	}

	// The level crossings' signs: a white cross and two red lamps, on the side they drive on, each way over.
	const signs = [];
	for ( const line of run.lines ) if ( line.kind === 'rail' ) for ( const crossing of line.crossings ) {

		const p = along( line.way, ( crossing.from + crossing.to ) / 2, {} ), spot = net.nearest( p.e, p.n, 12 );
		if ( ! spot || spot.edge.width < 6 ) continue;
		const { edge } = spot, q = along( edge.middle, spot.d, {} );
		// (How far along the street the track is from side to side of it, at its slant.)
		const slant = Math.min( 3, Math.abs( q.ue * p.ue + q.un * p.un ) / Math.max( 0.3, Math.abs( q.ue * p.un - q.un * p.ue ) ) );
		for ( const way of [ 1, - 1 ] ) {

			const back = 4.2 + slant * edge.width / 2, out = ( edge.width / 2 + 0.8 ) * ( net.hand ?? 1 );
			const e = q.e - q.ue * way * back + q.un * way * out, n = q.n - q.un * way * back - q.ue * way * out;
			if ( ! built( e, n ) ) signs.push( { crossing, e, n, heading: Math.atan2( q.ue * way, q.un * way ) } );

		}

	}

	const q = new Quaternion(), v = new Vector3(), one = new Vector3( 1, 1, 1 ), m = new Matrix4(), euler = new Euler( 0, 0, 0, 'YXZ' ), colour = new Color();
	let lamps = null;
	if ( signs.length ) {

		// (Its face towards +z, turned to those coming.)
		const cross = mergeGeometries( [ drum( 0.05, 3.3, 0x9aa0a4, 0, 0, 0, 6 ), ...[ 0.78, - 0.78 ].map( tilt => { const g = box( 1.25, 0.2, 0.03, 0xf4f4f0, 0, - 0.1, 0 ); return g.rotateZ( tilt ).translate( 0, 3, 0.06 ); } ), box( 0.95, 0.1, 0.08, 0x202326, 0, 2.2, 0.02 ), box( 0.34, 0.34, 0.06, 0x202326, - 0.33, 2.08, 0.05 ), box( 0.34, 0.34, 0.06, 0x202326, 0.33, 2.08, 0.05 ) ] );
		const posts = new InstancedMesh( cross, new MeshLambertMaterial( { vertexColors: true } ), signs.length );
		const lamp = drum( 0.12, 0.03, 0xffffff, 0, 0, 0, 12 ).rotateX( Math.PI / 2 );
		lamps = new InstancedMesh( lamp, new MeshLambertMaterial( { emissive: 0xffffff, emissiveIntensity: 0 } ), signs.length * 2 );
		lamps.material.onBeforeCompile = shader => { shader.fragmentShader = shader.fragmentShader.replace( '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n\ttotalEmissiveRadiance = diffuseColor.rgb;' ); };
		signs.forEach( ( sign, i ) => {

			const y = at( sign.e, sign.n ) + 0.1;
			q.setFromEuler( euler.set( 0, - sign.heading + Math.PI, 0 ) );
			posts.setMatrixAt( i, m.compose( v.set( - sign.e, y, sign.n ), q, one ) );
			for ( const s of [ 0, 1 ] ) {

				v.set( s ? 0.33 : - 0.33, 2.25, 0.1 ).applyQuaternion( q );
				lamps.setMatrixAt( i * 2 + s, m.compose( v.add( { x: - sign.e, y, z: sign.n } ), q, one ) );
				lamps.setColorAt( i * 2 + s, colour.setHex( 0x3a0808 ) );

			}

		} );
		posts.castShadow = ! TOUCH;
		for ( const mesh of [ posts, lamps ] ) { mesh.computeBoundingSphere(); group.add( mesh ); }

	}

	let clock = 0, blinked = - 1;
	return {
		group, rails: run, count: run.trains.length,
		update( camera, dt, driver = null, traffic = null, walkers = null ) {

			if ( ! run.trains.length ) return;
			clock += dt;
			const east = - camera.x, north = camera.z, player = driver?.active && Number.isFinite( driver.east + driver.north ) ? driver : null;
			run.update( Math.min( dt, 0.1 ), { east, north, reach: REACH, clock: traffic?.clock ?? 0, cars: traffic?.cars, player, folk: walkers?.near } );
			for ( const name in meshes ) meshes[ name ].count = 0;
			for ( const train of run.trains ) {

				if ( ! train.near ) continue;
				for ( const car of train.cars ) {

					if ( Math.hypot( car.e - east, car.n - north ) > REACH || skip?.( car.e, car.n ) ) continue;
					const mesh = meshes[ car.name ];
					if ( mesh.count >= mesh.instanceMatrix.count ) continue;
					const long = Math.hypot( car.fe - car.be, car.fn - car.bn ) || 1, high = ( e, n ) => {

						const deck = train.kind === 'tram' ? decked( e, n, ( car.fe - car.be ) / long, ( car.fn - car.bn ) / long ) : null;
						return deck === null ? at( e, n ) : Math.max( deck, at( e, n ) ) + ON_DECK - 0.18;

					};
					const yf = high( car.fe, car.fn ), yb = high( car.be, car.bn ), pitch = Math.atan2( yf - yb, long );
					const y = ( yf + yb ) / 2 + TOP[ train.kind ], i = mesh.count ++;
					q.setFromEuler( euler.set( car.turned ? pitch : - pitch, - car.heading + ( car.turned ? Math.PI : 0 ), 0 ) );
					mesh.setMatrixAt( i, m.compose( v.set( - car.e, y, car.n ), q, one ) );
					mesh.setColorAt( i, colour.setHex( train.make === 'pcc' ? HERITAGE[ train.id % HERITAGE.length ] : RUN[ train.make ] ? RUN[ train.make ].hex ?? 0xffffff : train.kind === 'tram' ? livery : LIVERIES[ ( train.id * 5 + 1 ) % LIVERIES.length ] ) );
					if ( player && Math.abs( player.y - y ) < 5 ) bump( player, car );

				}

			}

			for ( const name in meshes ) {

				const mesh = meshes[ name ];
				mesh.visible = mesh.count > 0;
				if ( mesh.visible ) mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true;

			}

			// The crossings' lamps, one then the other.
			const beat = Math.floor( clock * 2 );
			if ( lamps && beat !== blinked ) {

				blinked = beat;
				signs.forEach( ( { crossing }, i ) => { for ( const s of [ 0, 1 ] ) lamps.setColorAt( i * 2 + s, colour.setHex( crossing.shut && ( beat + s ) % 2 ? 0xff2a1a : 0x3a0808 ) ); } );
				lamps.instanceColor.needsUpdate = true;

			}

		},
	};

	// The player's car against the side of one: put back out beside it, most of its speed gone.
	function bump( player, car ) {

		const { width = 2.8 } = kinds[ car.name ], de = player.east - car.e, dn = player.north - car.n;
		const ue = Math.sin( car.heading ), un = Math.cos( car.heading ), ahead = de * ue + dn * un, across = de * un - dn * ue;
		const turn = player.heading * Math.PI / 180, square = Math.abs( Math.sin( turn ) * ue + Math.cos( turn ) * un );
		const half = width / 2 + ( player.width || 1.9 ) / 2 * square + ( player.length || 4.4 ) / 2 * ( 1 - square );
		const long = car.length / 2 + 0.5;
		if ( Math.abs( ahead ) > long || Math.abs( across ) > half ) return;
		const side = across < 0 ? - 1 : 1, out = half - Math.abs( across ) + 0.05;
		player.east += un * side * out;
		player.north -= ue * side * out;
		const into = - ( Math.sin( turn ) * un * side - Math.cos( turn ) * ue * side ) * player.speed;
		if ( into > 0.5 ) player.speed *= Math.abs( into ) > 6 ? - 0.18 : 0.5;

	}

}
