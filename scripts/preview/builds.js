// What models.html can show, by name: each a function returning a Group (or a promise of one).
import { BoxGeometry, ConeGeometry, CylinderGeometry, Group, Mesh, MeshStandardMaterial, SphereGeometry } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { makePets } from '/src/drive-app/pets.js';
import { makeGarage } from '/src/drive-app/home-garage.js';
import { planeModel } from '/src/drive-app/planes.js';
import { loadPlaneArt, planeArt } from '/src/drive-app/plane-art.js';
import { planeKind, liveryOf } from '/src/drive-app/feeds-rules.js';
import { CARS, loadCar } from '/src/drive-app/cars.js';
import * as HW from '/src/drive-app/hardware.js';
import { loadArt } from '/src/drive-app/rides/art.js';
import { ICON_IDS } from '/src/drive-app/city/icons.js';
import { PAINT, shipModel } from '/src/drive-app/ships.js';

// A Moon or Mars piece as the code draws it, or (art) with its Blender art once that's loaded in.
const hw = ( build, id = null ) => async () => {

	if ( id ) await loadArt( id );
	const g = build();
	if ( id ) await new Promise( r => setTimeout( r, 50 ) );
	return g;

};
// A ship of a kind, its length and beam (m), on the water.
const SHIP_SIZES = { passenger: [ 170, 29 ], ferry: [ 35, 9 ], cargo: [ 140, 22 ], tanker: [ 150, 25 ], tug: [ 28, 10 ], pilot: [ 16, 5 ], rescue: [ 18, 6 ], icebreaker: [ 100, 24 ], fishing: [ 20, 6 ], sailing: [ 12, 4 ], pleasure: [ 10, 3.5 ], fast: [ 30, 8 ], navy: [ 60, 10 ], work: [ 40, 10 ], other: [ 40, 10 ] };
const ship = ( kind, art = false ) => async () => {

	const [ length, beam ] = SHIP_SIZES[ kind ];
	const spec = { kind, length, beam };
	let shape = null;
	if ( art ) {

		const { loadShipArt, shipArt } = await import( '/src/drive-app/ship-art.js' );
		await loadShipArt();
		shape = shipArt( spec, PAINT[ kind ] );

	}

	shape ??= shipModel( spec, 3 );
	const g = new Group();
	g.add( new Mesh( shape.geometry, new MeshStandardMaterial( { vertexColors: true, roughness: 0.6, metalness: 0.1 } ) ) );
	return g;

};

// A boat or ship at its own model's size, in one of the harbour's paints, or its far one.
const BOATS = { runabout: [ 6.2, 2.4 ], rib: [ 6.6, 2.5 ], pleasure: [ 11, 3.7 ], yacht: [ 26, 6.4 ], sailing: [ 12, 3.8 ], 'sailing-up': [ 12, 3.8 ], fishing: [ 13, 4.3 ], tug: [ 28, 10.4 ], pilot: [ 16, 5 ], ferry: [ 38, 11 ], fast: [ 34, 9.4 ], work: [ 44, 11 ], navy: [ 62, 10.4 ], icebreaker: [ 105, 24 ], cargo: [ 180, 28 ], tanker: [ 180, 30 ], passenger: [ 200, 29 ] };
const BOAT_PAINT = { runabout: { hull: 0xf4f4f2, band: 0xb3261e, top: 0xf6f6f3 }, rib: { hull: 0xf4f4f2, band: 0xe8641c, top: 0xf6f6f3 }, yacht: { hull: 0x1d2f4a, band: 0xf4f4f2, top: 0xf6f6f3 } };
const boat = ( kind, far = false ) => async () => {

	const { loadShipArt, shipArt, shipMaterial } = await import( '/src/drive-app/ship-art.js' );
	await loadShipArt();
	const [ length, beam ] = BOATS[ kind ];
	return new Group().add( new Mesh( shipArt( { kind, length, beam }, BOAT_PAINT[ kind ] ?? PAINT[ kind.split( '-' )[ 0 ] ], far ).geometry, shipMaterial() ) );

};
// One of City Drive's landmarks (kit/landmarks.glb), or an icon drawn in code (city/icons.js).
const landmark = name => async () => {

	const { loadLandmarks } = await import( '/src/drive-app/city/landmarks.js' );
	return new Group().add( ( await loadLandmarks( { landmarks: [ { id: name } ] } ) )[ name ] );

};
const icon = id => async () => {

	const { buildLandmarks, loadLandmarks } = await import( '/src/drive-app/city/landmarks.js' );
	const city = { landmarks: [ { id, code: true, at: [ 0, 0 ], heading: - 90, size: [ 50, 40 ] } ] };
	return buildLandmarks( city, await loadLandmarks( city ), { at: () => 0.5 } );

};

// A streetcar a city's known by (city/streetcars.js), in one of its colours.
const streetcar = ( name, colour = 0xffffff ) => async () => new Group().add( new Mesh( ( await import( '/src/drive-app/city/streetcars.js' ) ).streetcar( name ).geometry, new MeshStandardMaterial( { vertexColors: true, color: colour, roughness: 0.7 } ) ) );

const pets = ( level, wear, art = false ) => async () => {

	const { petsArt } = await import( '/src/drive-app/pets.js' );
	let scene = null;
	if ( art ) {

		petsArt( () => {} );
		scene = await loadArt( 'pets' );

	}

	localStorage.setItem( 'world-drive.pets', JSON.stringify( wear ? { pup: { wear }, cat: { wear }, bot: { wear } } : {} ) );
	const owned = new Set( [ 'pet-pup', 'pet-cat', 'pet-bot', ...( wear ? [ wear ] : [] ) ] );
	const { group } = makePets( owned, level, { W: 12, D: 14, H: 0, roof: [ 0, 0, - 11 ] }, scene );
	// Side by side: pup, cat, bot.
	const g = new Group();
	[ ...group.children ].forEach( ( holder, i ) => {

		holder.position.set( ( i - 1 ) * 1.6, 0, 0 );
		holder.rotation.y = Math.PI;
		holder.traverse( o => { if ( o.isSprite ) o.visible = false; } );
		g.add( holder );

	} );
	return g;

};
const plane = ( type, call, art = false ) => async () => {

	if ( art ) await loadPlaneArt();
	const spec = planeKind( 'A3', type ), livery = liveryOf( call );
	const { geometry } = ( art && planeArt( spec, livery ) ) || planeModel( spec, livery );
	const g = new Group();
	const m = new Mesh( geometry, new MeshStandardMaterial( { vertexColors: true, roughness: 0.5, metalness: 0.1 } ) );
	m.position.y = 8;
	g.add( m );
	return g;

};
const loader = new GLTFLoader().setMeshoptDecoder( MeshoptDecoder );
const car = id => async () => {

	const list = await ( await fetch( '/cars/cars.json' ) ).json();
	return loadCar( loader, CARS.find( c => c.id === id ), list.find( e => e.id === id ) );

};

// The rocket as rocket.js drew it in code (its makeRocket, but the flame), for the 'before'.
const codeRocket = () => {

	const rocket = new Group();
	const white = new MeshStandardMaterial( { color: 0xf2f2f0, roughness: 0.45, metalness: 0.2 } );
	const red = new MeshStandardMaterial( { color: 0xe0342b, roughness: 0.5, metalness: 0.1 } );
	const glass = new MeshStandardMaterial( { color: 0x6fc3ff, roughness: 0.15, metalness: 0.5, emissive: 0x15405e } );
	const nose = new Mesh( new ConeGeometry( 0.62, 1.5, 20 ), red );
	nose.position.y = 2.35;
	const porthole = new Mesh( new SphereGeometry( 0.26, 16, 12 ), glass );
	porthole.position.set( 0, 0.7, 0.58 );
	porthole.scale.z = 0.5;
	rocket.add( new Mesh( new CylinderGeometry( 0.62, 0.72, 3.2, 20 ), white ), nose, porthole );
	for ( let i = 0; i < 3; i ++ ) {

		const fin = new Mesh( new BoxGeometry( 0.1, 1.2, 0.9 ), red );
		const turn = i / 3 * Math.PI * 2;
		fin.position.set( Math.sin( turn ) * 0.85, - 1.2, Math.cos( turn ) * 0.85 );
		fin.rotation.y = turn;
		rocket.add( fin );

	}

	rocket.position.y = 2.4;
	return rocket;

};

export const BUILDS = {
	'cable-car': streetcar( 'cable' ), 'pcc': streetcar( 'pcc', 0x2f6b45 ),
	'rocket-code': codeRocket,
	'art-rocket': async () => {

		const g = ( await loadArt( 'rocket' ) ).clone();
		g.position.y = 2.4;
		return g;

	},
	'pets-baby': pets( 1 ),
	'pets-grown': pets( 30 ),
	'pets-hats': pets( 30, 'wear-party' ),
	'art-pets-grown': pets( 30, null, true ),
	'art-pets-baby': pets( 1, null, true ),
	'art-pets-hats': pets( 30, 'wear-party', true ),
	'garage-shed': () => makeGarage( new Set(), 'Tom' ).model,
	'garage-shed-red': () => makeGarage( new Set( [ 'decor-paint-red', 'decor-gold', 'decor-sign', 'decor-dish', 'decor-flag' ] ), 'Tom' ).model,
	'art-shed': async () => makeGarage( new Set(), 'Tom', null, ( await loadArt( 'home-shed' ) ).clone() ).model,
	'art-shed-red': async () => makeGarage( new Set( [ 'decor-paint-red', 'decor-gold', 'decor-sign', 'decor-dish', 'decor-flag' ] ), 'Tom', null, ( await loadArt( 'home-shed' ) ).clone() ).model,
	'plane-a320': plane( 'A320', 'ACA123' ),
	'plane-b777': plane( 'B77W', 'UAL97' ),
	'plane-b744': plane( 'B744', 'BAW1' ),
	'plane-e175': plane( 'E75L', 'SKW12' ),
	'plane-dh8d': plane( 'DH8D', 'JZA1' ),
	'plane-c172': plane( 'C172', 'N123' ),
	'plane-heli': plane( 'EC35', 'N9' ),
	'art-a320': plane( 'A320', 'ACA123', true ),
	'art-b777': plane( 'B77W', 'UAL97', true ),
	'art-b744': plane( 'B744', 'BAW1', true ),
	'art-a388': plane( 'A388', 'UAE1', true ),
	'art-e175': plane( 'CRJ9', 'SKW12', true ),
	'art-dh8d': plane( 'DH8D', 'JZA1', true ),
	'art-c172': plane( 'C172', 'N123', true ),
	'art-heli': plane( 'EC35', 'N9', true ),
	'sport-bike': car( 'sport-bike' ),
	'chopper': car( 'chopper' ),
	'dirt-bike': car( 'dirt-bike' ),
	'delivery-moped': car( 'delivery-moped' ),
	'e-scooter': car( 'e-scooter' ),
	'trail-scooter': car( 'trail-scooter' ),
	'electric-dirt-bike': car( 'electric-dirt-bike' ),
	'apollo-11': () => HW.apollo11Site(),
	'art-apollo-11': async () => { await loadArt( 'apollo-lm' ); const g = HW.apollo11Site(); await new Promise( r => setTimeout( r, 50 ) ); return g; },
	'lunokhod': hw( HW.lunokhod ),
	'art-lunokhod': hw( HW.lunokhod, 'hw-lunokhod' ),
	'lrv': hw( HW.lrv ),
	'art-lrv': hw( HW.lrv, 'hw-lrv' ),
	'change-4': hw( HW.change4Lander ),
	'art-change-4': hw( HW.change4Lander, 'hw-change-4' ),
	'yutu-2': hw( HW.yutu2 ),
	'art-yutu-2': hw( HW.yutu2, 'hw-yutu-2' ),
	'vikram': hw( HW.vikram ),
	'art-vikram': hw( HW.vikram, 'hw-vikram' ),
	'pragyan': hw( HW.pragyan ),
	'art-pragyan': hw( HW.pragyan, 'hw-pragyan' ),
	'slim': hw( HW.slim ),
	'art-slim': hw( HW.slim, 'hw-slim' ),
	'surveyor': hw( HW.surveyor ),
	'art-surveyor': hw( HW.surveyor, 'hw-surveyor' ),
	'luna-9': hw( HW.lunaLander ),
	'art-luna-9': hw( HW.lunaLander, 'hw-luna-9' ),
	'luna-16': hw( HW.lunaSampleReturn ),
	'art-luna-16': hw( HW.lunaSampleReturn, 'hw-luna-16' ),
	'luna-17': hw( HW.lunaLunokhodLander ),
	'art-luna-17': hw( HW.lunaLunokhodLander, 'hw-luna-17' ),
	'change-5': hw( HW.change5Lander ),
	'art-change-5': hw( HW.change5Lander, 'hw-change-5' ),
	...Object.fromEntries( Object.keys( BOATS ).flatMap( kind => [ [ `boat-${ kind }`, boat( kind ) ], [ `boat-${ kind }-far`, boat( kind, true ) ] ] ) ),
	'ship-passenger': ship( 'passenger' ),
	'art-ship-passenger': ship( 'passenger', true ),
	'ship-ferry': ship( 'ferry' ),
	'art-ship-ferry': ship( 'ferry', true ),
	'ship-cargo': ship( 'cargo' ),
	'art-ship-cargo': ship( 'cargo', true ),
	'ship-tanker': ship( 'tanker' ),
	'art-ship-tanker': ship( 'tanker', true ),
	'ship-tug': ship( 'tug' ),
	'art-ship-tug': ship( 'tug', true ),
	'ship-pilot': ship( 'pilot' ),
	'art-ship-pilot': ship( 'pilot', true ),
	'ship-rescue': ship( 'rescue' ),
	'art-ship-rescue': ship( 'rescue', true ),
	'ship-icebreaker': ship( 'icebreaker' ),
	'art-ship-icebreaker': ship( 'icebreaker', true ),
	'ship-fishing': ship( 'fishing' ),
	'art-ship-fishing': ship( 'fishing', true ),
	'ship-sailing': ship( 'sailing' ),
	'art-ship-sailing': ship( 'sailing', true ),
	'ship-pleasure': ship( 'pleasure' ),
	'art-ship-pleasure': ship( 'pleasure', true ),
	'ship-fast': ship( 'fast' ),
	'art-ship-fast': ship( 'fast', true ),
	'ship-navy': ship( 'navy' ),
	'art-ship-navy': ship( 'navy', true ),
	'ship-work': ship( 'work' ),
	'art-ship-work': ship( 'work', true ),
	...Object.fromEntries( [ 'lions_gate_tower', 'harbour_centre', 'canada_place', 'science_world', 'bc_place' ].map( name => [ `landmark-${ name }`, landmark( name ) ] ) ),
	...Object.fromEntries( [ ...ICON_IDS, 'bloedel-conservatory', 'burrard-bridge', 'convention-centre', 'dominion-building', 'marine-building', 'planetarium', 'public-library', 'rogers-arena', 'sun-tower', 'vancouver-city-hall', 'vancouver-house', 'coit-tower', 'dragon-gate', 'ferry-building', 'grace-cathedral', 'palace-of-fine-arts', 'saints-peter-and-paul', 'salesforce-tower', 'sentinel-building', 'sf-city-hall', 'sutro-tower', 'transamerica-pyramid', 'grand-palais', 'invalides-dome', 'july-column', 'louvre-pyramid', 'luxor-obelisk', 'madeleine', 'notre-dame', 'opera-garnier', 'paris-pantheon', 'sacre-coeur', 'vendome-column' ].map( id => [ `icon-${ id }`, icon( id ) ] ) ),
};
