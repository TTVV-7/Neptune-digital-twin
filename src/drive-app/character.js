import { AdditiveBlending, CapsuleGeometry, ConeGeometry, CylinderGeometry, DoubleSide, Group, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, Box3, TorusGeometry, Vector3 } from 'three';
import { OUTFITS, coinText } from './coins-rules.js';
import { owns } from './coins.js';
import { SWATCHES } from './paint.js';
import { walker } from './rides/figure.js';

// Your character (docs/world-drive.md, "On foot"): who gets out of the ride and walks, dressed in the
// Garage's "You" tab and kept in this browser. The colours are free; the extras (coins-rules.js's
// OUTFITS: sunglasses, a top hat, a chrome jetpack, a cape, rainbow flames, a crown, a gold suit) are
// bought once with coins, and tried on in the Garage before. "Your ride's" (the start) wears what
// the ride's own driver does, as walking always did.

const KEY = 'world-drive.character';

const swatch = id => {

	const found = SWATCHES.find( s => s.id === id );
	return { id, name: found.name, hex: found.hex };

};

const RIDES = { id: 'ride', name: 'Your ride\'s' };
export const SUITS = [ RIDES, ...[ 'white', 'black', 'red', 'blaze', 'sunburst', 'lime', 'forest', 'teal', 'electric', 'navy', 'violet', 'pink' ].map( swatch ), { id: 'gold', name: 'Gold', hex: 0xe8b030, item: 'outfit-gold' } ];
export const HEADS = [
	RIDES,
	{ id: 'helmet', name: 'Helmet' },
	{ id: 'road', name: 'Bike helmet' },
	{ id: 'cap', name: 'Cap' },
	{ id: 'none', name: 'No hat' },
	{ id: 'tophat', name: 'Top hat', item: 'outfit-tophat' },
	{ id: 'crown', name: 'Crown', item: 'outfit-crown' },
];
export const HELMETS = [ RIDES, ...[ 'white', 'black', 'red', 'sunburst', 'electric', 'pink', 'gunmetal' ].map( swatch ) ];
export const SKINS = [
	{ id: 'fair', name: 'Fair', hex: 0xf3d2b6 },
	{ id: 'light', name: 'Light', hex: 0xe3b48f },
	{ id: 'tan', name: 'Tan', hex: 0xc68e5e },
	{ id: 'brown', name: 'Brown', hex: 0x8d5a36 },
	{ id: 'dark', name: 'Dark', hex: 0x5a3822 },
];
export const PACKS = [
	{ id: 'steel', name: 'Steel', hex: 0x3a3f47 },
	...[ 'red', 'white', 'sunburst', 'electric', 'forest' ].map( swatch ),
	{ id: 'chrome', name: 'Chrome', hex: 0xdfe4ea, item: 'outfit-chrome' },
];
export const JET_FLAMES = [
	{ id: 'orange', name: 'Orange', hex: 0xffa040 },
	{ id: 'blue', name: 'Blue', hex: 0x4aa8ff },
	{ id: 'green', name: 'Green', hex: 0x48ff78 },
	{ id: 'purple', name: 'Purple', hex: 0xb067ff },
	{ id: 'pink', name: 'Pink', hex: 0xff4fa8 },
	{ id: 'rainbow', name: 'Rainbow', css: 'conic-gradient( #ff3d3d, #ffd23d, #3dff6e, #3dc8ff, #8f3dff, #ff3d98, #ff3d3d )', item: 'outfit-rainbow' },
];
export const EXTRAS = [
	{ id: 'shades', name: 'Sunglasses', item: 'outfit-shades' },
	{ id: 'cape', name: 'Cape', item: 'outfit-cape' },
];

// How tall you stand (m, in your shoes), free to pick: the figure as made is a 1.75 m adult, scaled to it.
export const FIGURE_HEIGHT = 1.75;
const feet = m => { const inches = Math.round( m / 0.0254 ); return `${ Math.floor( inches / 12 ) }′${ inches % 12 }″`; };
export const HEIGHTS = [ 1.5, 1.6, 1.7, 1.75, 1.8, 1.9, 2.0 ].map( m => ( { id: m.toFixed( 2 ), name: `${ m.toFixed( 2 ) } m · ${ feet( m ) }`, metres: m } ) );

export const DEFAULT_CHARACTER = { height: '1.75', suit: 'ride', head: 'ride', helmet: 'ride', skin: 'light', pack: 'steel', flame: 'orange', shades: false, cape: false };

// The Garage's sections, in order: [ part, title, list, kind ].
export const CHARACTER_PARTS = [
	[ 'height', 'Height', HEIGHTS, 'word' ],
	[ 'suit', 'Suit', SUITS, 'swatch' ],
	[ 'head', 'On your head', HEADS, 'word' ],
	[ 'helmet', 'Helmet colour', HELMETS, 'swatch' ],
	[ 'skin', 'Skin', SKINS, 'swatch' ],
	[ 'pack', 'Jetpack', PACKS, 'swatch' ],
	[ 'flame', 'Jetpack flames', JET_FLAMES, 'swatch' ],
	[ 'extras', 'Extras', EXTRAS, 'word' ],
];

const listeners = new Set();

export function savedCharacter() {

	let kept = null;
	try {

		kept = JSON.parse( localStorage.getItem( KEY ) );

	} catch {

		kept = null;

	}

	const character = { ...DEFAULT_CHARACTER };
	if ( kept && typeof kept === 'object' ) {

		for ( const [ part, , list ] of CHARACTER_PARTS ) if ( part !== 'extras' && list.some( c => c.id === kept[ part ] ) ) character[ part ] = kept[ part ];
		for ( const { id } of EXTRAS ) character[ id ] = kept[ id ] === true;

	}

	return character;

}

export function saveCharacter( character ) {

	try {

		localStorage.setItem( KEY, JSON.stringify( character ) );

	} catch {

		// (Kept for this visit only.)

	}

	for ( const fn of listeners ) fn( character );

}

export function onCharacterChange( fn ) {

	listeners.add( fn );
	return () => listeners.delete( fn );

}

// The choice `id` of `part` ('extras': an extra's id), with its coin item if it has one.
export function choiceOf( part, id ) {

	return CHARACTER_PARTS.find( p => p[ 0 ] === part )?.[ 2 ].find( c => c.id === id ) ?? null;

}

export function outfitOf( item ) {

	return OUTFITS.find( o => o.id === item ) ?? null;

}

// What's worn: `character` (as kept) on the ride's driver's `dress` ({ suit, helmet, visor, cap }),
// a coin extra not bought falling back to the start's, unless `trying` (the Garage, trying it on).
export function wearOf( character = savedCharacter(), dress = {}, { trying = false, has = owns } = {} ) {

	const ok = choice => !! choice && ( ! choice.item || trying || has( choice.item ) );
	const pick = ( part, list ) => {

		const choice = list.find( c => c.id === character[ part ] );
		return ok( choice ) ? choice : list.find( c => c.id === DEFAULT_CHARACTER[ part ] );

	};

	const suit = pick( 'suit', SUITS );
	const head = pick( 'head', HEADS );
	const helmet = pick( 'helmet', HELMETS );
	const pack = pick( 'pack', PACKS );
	const flame = pick( 'flame', JET_FLAMES );
	const headWorn = head.id === 'ride' ? ( dress.cap ? 'cap' : 'helmet' ) : head.id;
	return {
		suit: suit.id === 'ride' ? dress.suit : suit.hex,
		gold: suit.id === 'gold',
		head: [ 'tophat', 'crown' ].includes( headWorn ) ? 'none' : headWorn,
		hat: [ 'tophat', 'crown' ].includes( headWorn ) ? headWorn : null,
		helmet: helmet.id === 'ride' ? dress.helmet : helmet.hex,
		visor: dress.visor,
		skin: pick( 'skin', SKINS ).hex,
		pack: pack.hex,
		chrome: pack.id === 'chrome',
		flame: flame.id === 'rainbow' ? 'rainbow' : flame.hex,
		shades: character.shades && ok( EXTRAS[ 0 ] ),
		cape: character.cape && ok( EXTRAS[ 1 ] ),
		// How much bigger than the figure as made (1 for 1.75 m).
		scale: pick( 'height', HEIGHTS ).metres / FIGURE_HEIGHT,
	};

}

// --- the jetpack ---

// The jetpack on the back, flames under it ({ group, flames }), as `wear` has it.
export function buildPack( wear = {} ) {

	const group = new Group();
	const metal = new MeshStandardMaterial( { color: 0x3a3f47, metalness: 0.6, roughness: 0.4 } );
	const pack = new Mesh( new CapsuleGeometry( 0.11, 0.2, 4, 10 ), metal );
	pack.scale.set( 1.2, 1, 0.6 );
	pack.position.set( 0, 1.2, 0.17 );
	pack.castShadow = true;
	group.add( pack );
	const flame = new MeshBasicMaterial( { color: 0xffa040, transparent: true, opacity: 0.85, blending: AdditiveBlending, depthWrite: false } );
	const flames = [];
	for ( const x of [ - 0.1, 0.1 ] ) {

		const nozzle = new Mesh( new ConeGeometry( 0.05, 0.1, 10 ), metal );
		nozzle.position.set( x, 0.98, 0.18 );
		group.add( nozzle );
		const fire = new Mesh( new ConeGeometry( 0.06, 0.6, 10 ), flame );
		fire.rotation.x = Math.PI;
		fire.position.set( x, 0.63, 0.18 );
		fire.visible = false;
		group.add( fire );
		flames.push( fire );

	}

	const api = {
		group,
		flames,
		rainbow: false,
		// Its colours, as `wear` has them.
		dress( wear ) {

			metal.color.setHex( wear.pack ?? 0x3a3f47 );
			metal.metalness = wear.chrome ? 0.9 : 0.6;
			metal.roughness = wear.chrome ? 0.12 : 0.4;
			metal.emissive.setHex( wear.chrome ? 0x2a3038 : 0x000000 );
			api.rainbow = wear.flame === 'rainbow';
			if ( ! api.rainbow ) flame.color.setHex( wear.flame ?? 0xffa040 );

		},
		// Lit or not, flickering; a rainbow's colour going round.
		burn( on, time ) {

			const flicker = 0.8 + Math.random() * 0.4;
			for ( const fire of flames ) {

				fire.visible = on;
				fire.scale.set( 1, flicker, 1 );

			}

			if ( api.rainbow ) flame.color.setHSL( ( time * 0.6 ) % 1, 1, 0.6 );

		},
	};
	api.dress( wear );
	return api;

}

// --- the figure ---

const _a = new Vector3();
const _m = new Matrix4();
const _box = new Box3();
let capeGeometry = null;

// The figure (figure.js's walker) in `wear`, with the extras it has on: a hat, sunglasses, a cape.
// `moves`: figure-moves.js's loadMoves(), to walk as real people do.
// { group, pose( state, dt ), height }.
export function buildCharacter( art, wear = {}, moves = null ) {

	const figure = walker( art, { ...wear, moves } );
	const { group } = figure;
	// Where the head is, from the art's helmet (in the art's frame, as bound): hats and glasses go
	// on the figure's head bone in the same place relative to it.
	art.updateMatrixWorld( true );
	const helmet = art.getObjectByName( 'helmet' );
	const artHead = art.getObjectByName( 'head' );
	const onHead = [];
	if ( helmet && artHead ) {

		_box.setFromObject( helmet );
		const top = _box.max.y;
		const center = _box.getCenter( new Vector3() );
		const radius = ( _box.max.x - _box.min.x ) / 2;
		if ( wear.hat === 'tophat' ) onHead.push( Object.assign( topHat( center, top, radius ), { name: 'outfit-tophat' } ) );
		if ( wear.hat === 'crown' ) onHead.push( Object.assign( crown( center, top, radius ), { name: 'outfit-crown' } ) );
		if ( wear.shades ) onHead.push( Object.assign( shades( center, radius ), { name: 'outfit-shades' } ) );
		_m.copy( artHead.matrixWorld ).invert();
		for ( const part of onHead ) {

			part.applyMatrix4( _m );
			figure.head.add( part );

		}

	}

	// The cape: from the shoulders (as the figure stands now), out over the jetpack, as fast as it's
	// going flying out behind.
	let cape = null;
	if ( wear.cape ) {

		cape = capeMesh( wear );
		cape.name = 'outfit-cape';
		group.updateWorldMatrix( true, true );
		const shoulder = group.worldToLocal( figure.bone( 'upperarm_L' ).getWorldPosition( new Vector3() ) );
		const chest = group.worldToLocal( figure.chest.getWorldPosition( new Vector3() ) );
		cape.position.set( 0, shoulder.y + 0.03, chest.z + 0.17 );
		group.add( cape );
		figure.chest.attach( cape );

	}

	let time = 0;
	let flow = 0;
	return {
		group,
		height: figure.height,
		// What the jetpack is strapped to.
		chest: figure.chest,
		// Strides a second at a speed, if its moves have a say in it.
		strideRate: figure.strideRate,
		// state: figure.js's pose's, and `speed` through the air (m/s) for the cape.
		pose( state = {}, dt = 0 ) {

			figure.pose( state, dt );
			if ( ! cape ) return;
			time += dt;
			const want = Math.min( 1.25, ( state.airSpeed ?? state.speed ?? 0 ) / 7 ) * ( 1 - ( state.fly ?? 0 ) * 0.85 ) + ( state.air ?? 0 ) * 0.15 + ( state.tuck ?? 0 ) * 0.3;
			flow += ( want - flow ) * Math.min( 1, dt * 5 );
			waveCape( cape, flow, time, ( state.airSpeed ?? state.speed ?? 0 ) );

		},
	};

}

const hatBlack = new MeshStandardMaterial( { color: 0x15161a, roughness: 0.55 } );
const hatBand = new MeshStandardMaterial( { color: 0x8c1a26, roughness: 0.5 } );
const gold = new MeshStandardMaterial( { color: 0xf0bc2e, metalness: 0.6, roughness: 0.25, emissive: 0x3a2600 } );
const gem = new MeshStandardMaterial( { color: 0xd0102c, roughness: 0.2, emissive: 0x300008 } );
const lens = new MeshStandardMaterial( { color: 0x0c0d10, metalness: 0.4, roughness: 0.1 } );
for ( const material of [ hatBlack, hatBand, gold, gem, lens ] ) material.userData.shared = true;

// (Each in the art's frame: `center` the helmet's middle, `top` its top, `radius` its half-width.)
function topHat( center, top, radius ) {

	const hat = new Group();
	const head = radius * 0.82;
	const brim = new Mesh( new CylinderGeometry( head * 1.5, head * 1.5, 0.012, 28 ), hatBlack );
	const crownPart = new Mesh( new CylinderGeometry( head * 0.95, head * 0.9, 0.2, 28 ), hatBlack );
	crownPart.position.y = 0.1;
	const band = new Mesh( new CylinderGeometry( head * 0.92, head * 0.91, 0.035, 28 ), hatBand );
	band.position.y = 0.03;
	hat.add( brim, crownPart, band );
	hat.position.set( center.x, top - radius * 0.42, center.z );
	return finish( hat );

}

function crown( center, top, radius ) {

	const group = new Group();
	const head = radius * 0.78;
	const ring = new Mesh( new CylinderGeometry( head, head * 0.96, 0.06, 24, 1, true ), gold );
	ring.material.side = DoubleSide;
	group.add( ring );
	for ( let i = 0; i < 6; i ++ ) {

		const a = i / 6 * Math.PI * 2;
		const point = new Mesh( new ConeGeometry( 0.025, 0.07, 4 ), gold );
		point.position.set( Math.sin( a ) * head * 0.97, 0.06, Math.cos( a ) * head * 0.97 );
		group.add( point );
		const stone = new Mesh( new CylinderGeometry( 0.012, 0.012, 0.01, 8 ), gem );
		stone.rotation.x = Math.PI / 2;
		stone.rotation.y = a;
		stone.position.set( Math.sin( a ) * head * 1.0, 0.0, Math.cos( a ) * head * 1.0 );
		group.add( stone );

	}

	group.position.set( center.x, top - radius * 0.45, center.z );
	return finish( group );

}

function shades( center, radius ) {

	const group = new Group();
	const face = radius * 0.86;
	for ( const s of [ - 1, 1 ] ) {

		const glass = new Mesh( new CylinderGeometry( 0.026, 0.026, 0.008, 16 ), lens );
		glass.rotation.x = Math.PI / 2;
		glass.scale.set( 1.25, 1, 0.85 );
		glass.position.set( s * 0.034, 0, 0 );
		group.add( glass );

	}

	const bridge = new Mesh( new TorusGeometry( 0.012, 0.003, 4, 8, Math.PI ), lens );
	bridge.position.y = 0.006;
	group.add( bridge );
	for ( const s of [ - 1, 1 ] ) {

		const arm = new Mesh( new CylinderGeometry( 0.003, 0.003, face * 0.95, 4 ), lens );
		arm.rotation.x = Math.PI / 2;
		arm.position.set( s * 0.066, 0.004, face * 0.45 );
		group.add( arm );

	}

	group.position.set( center.x, center.y - radius * 0.12, center.z - face );
	return finish( group );

}

function finish( group ) {

	group.traverse( o => {

		if ( o.isMesh ) o.castShadow = true;

	} );
	group.updateMatrix();
	return group;

}

// A cape, its top edge along its origin, hanging down -y, behind (+z) the back.
const CAPE = { width: 0.4, length: 0.8 };
function capeMesh() {

	capeGeometry ??= new PlaneGeometry( CAPE.width, CAPE.length, 6, 12 ).translate( 0, - CAPE.length / 2, 0 );
	const geometry = capeGeometry.clone();
	geometry.userData.rest = Float32Array.from( geometry.attributes.position.array );
	const material = new MeshStandardMaterial( { color: 0xc8102e, roughness: 0.75, side: DoubleSide } );
	const mesh = new Mesh( geometry, material );
	mesh.castShadow = true;
	mesh.frustumCulled = false;
	return mesh;

}

// Out behind by `flow` (0 hanging, about 1.2 flat out), rippling as fast as it goes: close to the
// back at the top, wrapped round it a little, and the further down, the more it's blown out.
function waveCape( cape, flow, time, speed ) {

	const position = cape.geometry.attributes.position;
	const rest = cape.geometry.userData.rest;
	const ripple = 0.012 + Math.min( 0.05, speed * 0.004 );
	const steps = 12;
	const piece = CAPE.length / steps;
	// Down the cape a row at a time, each bent a little more than the one over it.
	for ( let i = 0; i < position.count; i ++ ) {

		const x = rest[ i * 3 ];
		const d = - rest[ i * 3 + 1 ];
		const row = Math.round( d / piece );
		let y = 0, z = 0;
		for ( let r = 0; r < row; r ++ ) {

			const along = ( r + 0.5 ) / steps;
			const bend = 0.05 + flow * ( 0.3 + 1.1 * along * along ) + Math.sin( time * ( 5 + speed * 0.5 ) - along * 6 + x * 5 ) * ripple * along * 4;
			y -= piece * Math.cos( bend );
			z += piece * Math.sin( bend );

		}

		// (Out over the jetpack straight away.)
		z += 0.09 * Math.min( 1, d / 0.12 );
		const wide = 1 + d * 0.5;
		position.setXYZ( i, x * wide, y, z - ( x * x ) * 1.2 * ( 1 - d / CAPE.length * 0.5 ) );

	}

	position.needsUpdate = true;
	cape.geometry.computeVertexNormals();

}

// --- the Garage's "You" tab ---

// Its choices in `options` (the Garage's list); on the turntable, `show( wear )`. coins: the
// Garage's { balance(), buy( id ) }; dress(): the ride's driver's, for "Your ride's".
export function createCharacterPanel( { options, coins, dress = () => ( {} ), show = () => {} } ) {

	let character = savedCharacter();
	// The coin extra being tried on (not yet bought): [ part, id ] or null.
	let trying = null;
	const root = document.createElement( 'div' );
	root.className = 'character-options';
	root.hidden = true;
	root.innerHTML = '<p class="note small">Who gets out and walks (G while driving). The colours are free; the extras are bought once with coins.</p><p class="level-note character-buy" hidden role="status"></p>';
	const note = root.querySelector( '.character-buy' );
	for ( const [ part, title, list, kind ] of CHARACTER_PARTS ) {

		const section = document.createElement( 'section' );
		section.dataset.part = `character-${ part }`;
		section.innerHTML = `<h3><span class="title">${ title }</span><span class="picked"></span></h3><div class="choices ${ kind === 'swatch' ? 'swatches' : 'words' }"></div>`;
		section.querySelector( '.choices' ).replaceChildren( ...list.map( choice => {

			const button = document.createElement( 'button' );
			button.type = 'button';
			button.className = `choice ${ kind }`;
			button.dataset.id = choice.id;
			button.dataset.name = choice.name;
			button.title = choice.name;
			if ( kind === 'swatch' ) {

				button.style.setProperty( '--swatch', choice.css ?? ( choice.hex !== undefined ? `#${ choice.hex.toString( 16 ).padStart( 6, '0' ) }` : 'conic-gradient( #888, #ddd, #888 )' ) );
				button.setAttribute( 'aria-label', choice.name );
				if ( choice.id === 'ride' ) button.textContent = '🚗';

			} else button.textContent = choice.name;
			button.append( Object.assign( document.createElement( 'i' ), { className: 'unlock' } ) );
			button.addEventListener( 'click', () => pick( part, choice ) );
			return button;

		} ) );
		root.append( section );

	}

	options.append( root );

	function pick( part, choice ) {

		const item = choice.item && ! owns( choice.item ) ? outfitOf( choice.item ) : null;
		if ( item ) {

			trying = [ part, choice.id ];
			offer( item, part, choice );

		} else {

			trying = null;
			note.hidden = true;
			if ( part === 'extras' ) character = { ...character, [ choice.id ]: ! character[ choice.id ] };
			else character = { ...character, [ part ]: choice.id };
			saveCharacter( character );

		}

		refresh();

	}

	// "Top hat: 🪙 100 (you have 🪙 340) [Buy]".
	function offer( item, part, choice ) {

		const have = coins?.balance() ?? 0;
		note.replaceChildren( `${ item.icon } ${ item.name }: ${ item.does }. 🪙 ${ coinText( item.price ) }${ have < item.price ? ` (you have 🪙 ${ coinText( have ) })` : '' } ` );
		const button = document.createElement( 'button' );
		button.type = 'button';
		button.className = 'link coin-buy';
		button.textContent = have >= item.price ? `Buy for 🪙 ${ coinText( item.price ) }` : 'How to earn coins';
		button.addEventListener( 'click', async () => {

			if ( have < item.price ) {

				note.textContent = 'Coins come with XP: drive, find new areas, start spots and Discoveries. 1 coin for every 5 XP.';
				return;

			}

			button.disabled = true;
			const result = await coins.buy( item.id, 'outfit' );
			if ( result.ok ) {

				trying = null;
				if ( part === 'extras' ) character = { ...character, [ choice.id ]: true };
				else character = { ...character, [ part ]: choice.id };
				saveCharacter( character );
				note.textContent = `${ item.name } is yours.`;
				refresh();

			} else {

				button.disabled = false;
				note.textContent = result.reason === 'nickname' ? 'Pick a nickname to spend your coins: what you buy is kept with it.' : result.reason === 'poor' ? 'Not enough coins yet.' : 'Couldn\'t buy it just now. Try again in a moment.';

			}

		} );
		note.append( button );
		note.hidden = false;

	}

	// What's shown: as kept, with what's being tried on.
	function shown() {

		if ( ! trying ) return character;
		const [ part, id ] = trying;
		return part === 'extras' ? { ...character, [ id ]: true } : { ...character, [ part ]: id };

	}

	function refresh() {

		const wearing = shown();
		for ( const section of root.querySelectorAll( 'section' ) ) {

			const part = section.dataset.part.replace( 'character-', '' );
			const worn = wearOf( wearing, dress(), { trying: true } );
			section.hidden = part === 'helmet' && ! [ 'helmet', 'road', 'cap' ].includes( worn.head );
			for ( const button of section.querySelectorAll( '.choice' ) ) {

				const choice = choiceOf( part, button.dataset.id );
				const on = part === 'extras' ? !! wearing[ choice.id ] : wearing[ part ] === choice.id;
				const shut = !! choice.item && ! owns( choice.item );
				button.classList.toggle( 'on', on );
				button.setAttribute( 'aria-pressed', String( on ) );
				button.classList.toggle( 'locked', shut );
				button.classList.toggle( 'level-only', shut );
				button.querySelector( '.unlock' ).textContent = shut ? `🪙 ${ coinText( outfitOf( choice.item ).price ) }` : '';

			}

			const picked = section.querySelector( '.choice.on' );
			section.querySelector( 'h3 .picked' ).textContent = section.querySelector( '.choices.swatches' ) ? picked?.dataset.name ?? '' : '';

		}

		show( wearOf( wearing, dress(), { trying: true } ) );

	}

	return {
		root,
		open() {

			character = savedCharacter();
			trying = null;
			note.hidden = true;
			root.hidden = false;
			refresh();

		},
		close() {

			root.hidden = true;
			trying = null;

		},
		// "Back to how it came": the start's.
		reset() {

			character = { ...DEFAULT_CHARACTER };
			trying = null;
			note.hidden = true;
			saveCharacter( character );
			refresh();

		},
		refresh,
		get character() {

			return shown();

		},
	};

}

// A character to stand on the Garage's turntable: the figure and its jetpack, standing at ease.
export function characterModel( art, wear, moves = null ) {

	const group = new Group();
	const built = buildCharacter( art, wear, moves );
	group.add( built.group );
	const pack = buildPack( wear );
	group.add( pack.group );
	// As tall as picked (the turntable frames a person the same whatever their height, so it shows).
	group.scale.setScalar( wear.scale ?? 1 );
	built.pose( {}, 0 );
	// (On its back, so it goes with it when it looks round or shakes a leg.)
	group.updateWorldMatrix( true, true );
	built.chest?.attach( pack.group );
	let t = 0;
	// (The turntable calls it each frame: a breath, the cape stirring, the flames shown off.)
	group.userData.onDrive = ( { dt = 0, throttle = false } ) => {

		t += dt;
		built.pose( { speed: 0, airSpeed: throttle ? 4 : 0.8 + Math.sin( t * 0.8 ) * 0.6, jet: throttle ? 1 : 0 }, dt );
		pack.burn( throttle, t );

	};

	group.userData.character = true;
	return group;

}

