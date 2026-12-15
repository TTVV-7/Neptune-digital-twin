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

const pets = ( level, wear ) => () => {

	localStorage.setItem( 'world-drive.pets', JSON.stringify( wear ? { pup: { wear }, cat: { wear }, bot: { wear } } : {} ) );
	const owned = new Set( [ 'pet-pup', 'pet-cat', 'pet-bot', ...( wear ? [ wear ] : [] ) ] );
	const { group } = makePets( owned, level, { W: 12, D: 14, H: 0, roof: [ 0, 0, - 11 ] } );
	// Side by side: pup, cat, bot.
	const g = new Group();
	group.children.forEach( ( holder, i ) => {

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
	'rocket-code': codeRocket,
	'art-rocket': async () => {

		const g = ( await loadArt( 'rocket' ) ).clone();
		g.position.y = 2.4;
		return g;

	},
	'pets-baby': pets( 1 ),
	'pets-grown': pets( 30 ),
	'pets-hats': pets( 30, 'wear-party' ),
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
	'apollo-11': () => HW.apollo11Site(),
	'art-apollo-11': async () => { await loadArt( 'apollo-lm' ); const g = HW.apollo11Site(); await new Promise( r => setTimeout( r, 50 ) ); return g; },
	'lunokhod': () => HW.lunokhod(),
	'lrv': () => HW.lrv(),
	'change-4': () => HW.change4Lander(),
};
