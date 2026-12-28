// Statues, busts, urns and plain sculptures, where the map has a work of art out in the open and City Drive no model of its own for it.
// Nobody in particular: what kind of figure stands there goes by what the map calls it (scripts/blender/statues.py has the shapes, statues.js draws them).

import { facingOf } from './kerb-finds-plan.js';

const hash = ( a, b ) => ( Math.sin( a * 12.9898 + b * 78.233 ) * 43758.5453 % 1 + 1 ) % 1;
const MOST = 220;
// The figures, and how much room each needs round its middle (m).
export const ROOM = { coat: 1.1, speaks: 1.5, dress: 1.1, saint: 1.1, soldier: 1.2, sits: 1.3, bust: 0.6, rider: 2.3, urn: 0.6, ring: 1, blades: 1.1, stones: 0.8, lion: 1.7, lionlies: 1.7, bear: 1.4, stag: 1.4, elephant: 1.6, horse: 1.6 };
export const STATUES = Object.keys( ROOM );
// Bronze as it's kept, as it goes green, and nearly black; stone; and what newer ones are made of.
const BRONZE = [ 0x57462f, 0x647f70, 0x4c4a42, 0x5a7466 ], STONE = [ 0xd9d3c6, 0xcbc4b4, 0xe4e0d6 ], NEW = [ 0xb4babd, 0x8c4e30, 0xc9c2b4, 0x3b3f42 ];
const MATERIAL = [ [ /marble|marmur|marmor/, 0xe8e5de ], [ /stone|granite|concrete/, STONE[ 1 ] ], [ /bronze|copper/, BRONZE[ 0 ] ], [ /wood/, 0x8a6a45 ], [ /corten|iron/, NEW[ 1 ] ], [ /steel|metal|alumin/, NEW[ 0 ] ] ];
const RIDER = /zu pferde|na koniu|a cavallo|equest|équest|ecuest|\breiter|\bkonn[ya]|horse|cavall|cheval|騎馬|black prince|jeanne d.arc|joan of arc|louis xiv|bol[ií]var|el cid|garibaldi/i, REINS = /\b(king|prince|roi|könig|kaiser|re|rey|król|general|marshal|maréchal|louis x)\b/i;
const HOLY = /\b(saint|sainte|san|santa|santo|sankt|św\.?|święt\w*|virgin|virgen|vierge|madonna|maria|marie|christ\w*|jes[uú]s|jésus|buddha|kannon|apost\w+|angel|ange|engel|venus|vénus|minerv\w+|mars|apollo\w*|diana|neptun\w*|mercury|hercules|personifi\w+|alleg\w+)\b|観音|地蔵|菩薩|如来/i;
const WOMAN = /\b(queen|lady|princess|reine|königin|reina|regina|królowa|mrs|madame|mother|woman|frau|mujer|femme|mère|elizabeth|victoria|anna|emmeline|florence|marta|katharina|jeanne)\b/i;
const ARMS = /\b(soldier|sergeant|colonel|captain|admiral|general|marshal|maréchal|soldat|kapitan|pułkownik|coronel|capitán|oberst|warrior)\b/i;

// Animals, by what they're called in the languages of the places that have them.
const BEASTS = [
	[ 'lion', /(?<!\p{L})(lions?|lwy?|lew|löwen?|leeuw(en)?|leone|leoni|león|leones|leão|leões|lejon|løve|lev|oroszlán(ok)?|leijona)(?!\p{L})|ライオン|狮|獅/iu ],
	[ 'bear', /(?<!\p{L})(bears?|grizzly|bär(en)?|beer|ours|oso|orso|niedźwied[zź]\p{L}*|medvěd|medve|björn|bjørn|karhu)(?!\p{L})/iu ],
	[ 'stag', /(?<!\p{L})(stags?|deer|elk|hirsch\p{L}*|hert|cerf|ciervo|cervo|jeleń|jelen|hjort|kronhjort|szarvas)(?!\p{L})/iu ],
	[ 'elephant', /(?<!\p{L})(elephants?|elefant\p{L}*|éléphants?|elefantes?|olifant|słoń|slon)(?!\p{L})/iu ],
	[ 'horse', /(?<!\p{L})(horses?|pferde?|cheval|chevaux|caballos?|cavall[oi]|cavalos?|paard(en)?|koń|konie|kůň|hästar?|hest|hevonen)(?!\p{L})/iu ],
];
// (Somebody's on that horse; or it's a name, or not an animal at all.)
const NOT_BEAST = /equest|équest|ecuest|\b(reiter\w*|rider|rutter|ryttar\w*|zu pferde?|à cheval|a caballo|na koniu|teddy|paddington|welcome\S*|madame|tamer|gate|buddy|love|heart|saint|samson|hercules|daniel|androcles|man|woman|boy|girl|knight|king|and the|et le|et la|mit)\b/i;
// (Any other beast's none of these figures.)
const BEAST = /\b(lion|lwy?|lew|löwe|elch|bison|bear|grizzly|slugs?|bär|bull|stier|dog|hund|cat|deer|hirsch|elephant|eagle|adler|wolf|owl|frog|fish|bird|dragon|sphinx|león|toro|chien|chat|cerf|taureau|aigle|pegaso|dinosaur\w*|mammoth)\b|狛犬|ライオン/i;

/** Which figure stands for one of the map's works of art, or null for a mural and other things that don't stand. roll: 0 to 1, its own. */
export function figureOf( tags, roll ) {

	const kind = tags.artwork_type ?? '', name = tags.name ?? tags[ 'name:en' ] ?? '', said = `${ name } ${ tags[ 'name:en' ] ?? '' } ${ tags.description ?? '' } ${ tags.artwork_subject ?? '' }`;
	if ( tags.indoor === 'yes' || tags.level && tags.level !== '0' || tags[ 'building:part' ] || tags.location === 'indoor' || tags.min_height || tags.amenity === 'bench' ) return null;
	if ( kind !== 'bust' && /^(statue|sculpture|)$/.test( kind ) && ! NOT_BEAST.test( name ) ) {

		const beast = BEASTS.find( ( [ , called ] ) => called.test( `${ name } ${ tags.artwork_subject ?? '' }` ) )?.[ 0 ];
		if ( beast ) return beast === 'lion' && roll < 0.5 ? 'lionlies' : beast;

	}
	if ( BEAST.test( name ) || BEASTS.slice( 0, 4 ).some( ( [ , called ] ) => called.test( name ) ) ) return null;
	if ( kind === 'bust' || /\b(bust|buste|büste|popiersie|busto)\b/i.test( name ) ) return 'bust';
	if ( ! /^(statue|sculpture|vase|stone|architecture)$/.test( kind ) ) return null;
	if ( kind === 'vase' || /\b(vase|vaso|waza|wazon|urn|urne|urna)\b/i.test( name ) ) return 'urn';
	if ( RIDER.test( said ) || kind === 'statue' && REINS.test( name ) && roll < 0.6 ) return 'rider';
	if ( kind === 'statue' ) {

		if ( HOLY.test( said ) ) return 'saint';
		if ( WOMAN.test( name ) ) return 'dress';
		if ( ARMS.test( said ) ) return 'soldier';
		if ( ! name ) return roll < 0.6 ? 'saint' : roll < 0.8 ? 'dress' : 'coat';
		return [ 'coat', 'speaks', 'coat', 'sits', 'soldier', 'speaks' ][ Math.floor( roll * 6 ) ];

	}
	return HOLY.test( name ) ? 'saint' : [ 'blades', 'stones', 'ring' ][ Math.floor( roll * 3 ) ];

}

/** What it's made of: as the map says, or as such things mostly are. */
export function madeOf( tags, figure, roll ) {

	const said = MATERIAL.find( ( [ test ] ) => test.test( tags.material ?? '' ) );
	if ( said ) return said[ 1 ];
	if ( figure === 'urn' || figure === 'stones' ) return STONE[ Math.floor( roll * 3 ) ];
	if ( figure === 'lion' || figure === 'lionlies' ) return roll < 0.65 ? STONE[ Math.floor( roll * 5 ) % 3 ] : BRONZE[ Math.floor( roll * 97 ) % 4 ];
	if ( figure === 'ring' || figure === 'blades' ) return NEW[ Math.floor( roll * 4 ) ];
	if ( figure === 'saint' ) return roll < 0.75 ? STONE[ Math.floor( roll * 4 ) ] : BRONZE[ 1 ];
	return roll < 0.1 ? STONE[ 0 ] : BRONZE[ Math.floor( roll * 97 ) % 4 ];

}

// Tried in turn: the map's own spot, then a little way off it (at the kerb, or against a wall).
const NEAR = [ [ 0, 0 ], ...[ 0.8, 1.6, 2.6 ].flatMap( r => Array.from( { length: 8 }, ( _, i ) => [ r * Math.sin( i * Math.PI / 4 ), r * Math.cos( i * Math.PI / 4 ) ] ) ) ];

/**
 * @param things the map's infrastructure: [ type (1 a spot), point (m), properties ]
 * @param free( x, y, room ) whether something can stand there
 * @param way( x, y ) the nearest street: { far, turn (toward it, from north, clockwise) }, or null
 * @returns [ which of STATUES, x, y (dm), turn (hundredths), colour, size (hundredths), ... ]
 */
export function planStatues( things, { half = Infinity, free = () => true, way = () => null } = {} ) {

	const r = Math.round, out = [], stood = [], wanted = [];
	for ( const [ type, at, p ] of things ) {

		if ( type !== 1 || p.class !== 'artwork' ) continue;
		const [ x, y ] = Array.isArray( at[ 0 ] ) ? at[ 0 ] : at;
		if ( ! ( Math.abs( x ) < half && Math.abs( y ) < half ) ) continue;
		let tags = p;
		if ( p.source_tags ) try { tags = { ...JSON.parse( p.source_tags ), ...p }; } catch { /* (As it is.) */ }
		if ( p.names ) try { tags = { ...tags, name: JSON.parse( p.names ).primary ?? '' }; } catch { /* (No name.) */ }
		const roll = hash( x, y ), figure = figureOf( tags, roll );
		// (A pair of lions at a gate or a bridge are the same two.)
		const twin = /^lion/.test( figure ) && wanted.find( w => /^lion/.test( w[ 2 ] ) && Math.hypot( w[ 0 ] - x, w[ 1 ] - y ) < 70 );
		if ( figure ) wanted.push( [ x, y, twin ? twin[ 2 ] : figure, tags, roll, twin ? twin[ 5 ] : hash( y, x ) ] );

	}
	for ( const [ x0, y0, figure, tags, roll, made ] of wanted ) {

		if ( out.length / 6 >= MOST ) break;
		// (One with no name in a garden's a smaller one than a square's.)
		const size = ( tags.name || figure === 'bust' ? 0.95 : 0.78 ) + 0.1 * ( roll * 13 % 1 ), room = ROOM[ figure ] * size;
		const spot = NEAR.find( ( [ a, b ] ) => free( x0 + a, y0 + b, room ) && ! stood.some( q => Math.hypot( q[ 0 ] - x0 - a, q[ 1 ] - y0 - b ) < q[ 2 ] + room ) );
		if ( ! spot ) continue;
		const x = x0 + spot[ 0 ], y = y0 + spot[ 1 ], road = way( x, y );
		stood.push( [ x, y, room ] );
		out.push( STATUES.indexOf( figure ), r( x * 10 ), r( y * 10 ), r( ( facingOf( tags.direction ) ?? road?.turn ?? roll * 6.28 ) * 100 ), madeOf( tags, figure, made ), r( size * 100 ) );

	}
	return out;

}
