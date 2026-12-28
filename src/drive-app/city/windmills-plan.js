// The old windmills, wherever the world map has one: which building is one, of what kind, how big and which way it looks. The map has no word
// for them but their names ("Nederwaard Molen No.5"), so it's the name and the outline together that tell: a mill's is small, and round or eight-sided.
// scripts/blender/windmills.py has the shapes, windmills.js draws them and turns their sails. Plain sums.

const hash = ( a, b ) => ( Math.sin( a * 12.9898 + b * 78.233 ) * 43758.5453 % 1 + 1 ) % 1;
// Each kind as it's modelled (m): how far its foot reaches from its middle, how high its hub is, the plain column hidden inside it that a car runs into, and its
// sails: whose, how far out in front, and how big.
export const MILLS = {
	polder: { r: 5, hub: 14.9, solid: [ 3.2, 12 ], sails: [ 'dutch', 4.45, 1 ] },
	brick: { r: 5, hub: 14.9, solid: [ 3.6, 12 ], sails: [ 'dutch', 4.45, 1 ] },
	zaan: { r: 5.6, hub: 16.7, solid: [ 3.4, 15 ], sails: [ 'dutch', 3.85, 0.78 ] },
	stage: { r: 5.4, hub: 22.4, solid: [ 3.4, 19 ], sails: [ 'dutch', 4.45, 1 ] },
	tower: { r: 4.4, hub: 16, solid: [ 2.85, 12.5 ], sails: [ 'english', 4.1, 1 ] },
	post: { r: 3.6, hub: 11, solid: [ 0.45, 11 ], sails: [ 'dutch', 3.8, 0.72 ] },
	greek: { r: 3.1, hub: 8.1, solid: [ 2.75, 7 ], sails: [ 'greek', 4, 1 ] },
	mancha: { r: 3.3, hub: 8.2, solid: [ 3, 7 ], sails: [ 'spain', 4.45, 1 ] },
};
export const KINDS = Object.keys( MILLS );

// Names that can only be a windmill's, and names that a watermill may have too.
const WIND = /windmill|windm(ü|ue)hle|bockm(ü|ue)hle|holl(ä|ae)nderm(ü|ue)hle|turmholl(ä|ae)nder|paltrock|windmolen|standerdmolen|stellingmolen|poldermolen|korenmolen|vindm(ø|o)lle|stubm(ø|ö)lla|väderkvarn|moulin (à|a) vent|molinos? de viento|mol(í|i) de vent|moinho de vento|mulino a vento|wiatrak|větrný mlýn|veterný mlyn|вітряк|ветр\p{L}+ мельниц|вятърна|tuulik|tuulimylly|tuuleveski|vējdzirnav|malūnas|yel değirmeni|szélmalom|moară de vânt|ανεμόμυλο|風車|风车|풍차/iu;
const MILL = /(?<!\p{L})(\p{L}*molens?|\p{L}*m(ü|ue)hle|moulins?|molinos?|mol(í|i)|moinhos?|mulin[oi]|\p{L}*m(ø|ö)ll[ae]|\p{L}*kvarn|młyn|mlýn|mlyn|мельниця?|мельница|μύλος|mill)(?!\p{L})/iu;
const WATER = /water|wasser|\beau\b|\bagua\b|\baigua\b|acqua|vatten|vand|woda|wodny|vodní|водян|tide|tidal|marée|paper|papier|stoom|dampf|steam|saw ?mill|sägem|zaagmolen|gemaal|pumping|pepper|treadmill|rolling|flour mill|cotton|textile/i;
// (Called after one, and something else.)
const NOT = /pub\b|public house|inn\b|hotel|h(ô|o)stel|restaurant|caf(é|e)|bistro|tearoom|\bbar\b|haus\b|huis\b|house|cottage|school|schule|church|theatre|theater|court|lodge|farm|street|road|lane|center|centre|centro|parking|apartment|residen|villa|makelaar|bakker|shop|store/i;
const LIVED = /^(residential|commercial|industrial|education|medical|religious|transportation|civic|agricultural|outbuilding|military)$/;
// Zaandam's, that stand up through the roofs of their own workshops: by the names on the map.
const ZAAN = { box: [ 52.465, 52.483, 4.805, 4.825 ], name: /^(.*\s)?(de bleeke dood|de gekroonde poelenburg|het jonge schaap|de bonte hen|de kat|de zoeker|de huisman|de os)$/i };
const within = ( [ south, north, west, east ], lat, lon ) => lat > south && lat < north && lon > west && lon < east;
const LANDS = [
	[ 'greece', [ 34.4, 41.6, 19.5, 36.5 ] ], [ 'spain', [ 35.8, 43.4, - 9.7, 4.4 ] ], [ 'england', [ 49.8, 59.5, - 11, 1.85 ] ],
	[ 'belgium', [ 49.4, 51.37, 2.5, 5.9 ] ], [ 'holland', [ 50.7, 53.7, 3.3, 7.1 ] ], [ 'france', [ 43.4, 51.1, - 5, 2.6 ] ], [ 'france', [ 43.4, 49.4, 2.5, 7.8 ] ],
];
export const landOf = ( lat, lon ) => LANDS.find( ( [ , box ] ) => within( box, lat, lon ) )?.[ 0 ] ?? 'north';
// Where the rows of white ones are drawn on the map with no name to them, or a name like Sancho: the Aegean's islands and La Mancha. A small round house there is a mill.
const ROUND = [ [ 35.2, 38.2, 24.2, 27.6 ], [ 38.6, 39.9, - 4.2, - 2 ] ];

/** An outline's middle, its area, how much of the circle round it it fills (0 to 1), and how many corners it has. */
export function outlineOf( ring ) {

	const n = ring.length - ( ring.length > 1 && ring[ 0 ][ 0 ] === ring[ ring.length - 1 ][ 0 ] && ring[ 0 ][ 1 ] === ring[ ring.length - 1 ][ 1 ] ? 1 : 0 );
	let x = 0, y = 0, twice = 0;
	for ( let i = 0; i < n; i ++ ) {

		const a = ring[ i ], b = ring[ ( i + 1 ) % n ], w = ( a[ 0 ] - ring[ 0 ][ 0 ] ) * ( b[ 1 ] - ring[ 0 ][ 1 ] ) - ( b[ 0 ] - ring[ 0 ][ 0 ] ) * ( a[ 1 ] - ring[ 0 ][ 1 ] );
		twice += w; x += w * ( a[ 0 ] + b[ 0 ] + ring[ 0 ][ 0 ] ) / 3; y += w * ( a[ 1 ] + b[ 1 ] + ring[ 0 ][ 1 ] ) / 3;

	}
	if ( ! twice ) return { x: ring[ 0 ][ 0 ], y: ring[ 0 ][ 1 ], area: 0, fill: 0, corners: n };
	x /= twice; y /= twice;
	const area = Math.abs( twice ) / 2, far = Math.max( ...ring.map( q => Math.hypot( q[ 0 ] - x, q[ 1 ] - y ) ) );
	return { x, y, area, fill: area / ( Math.PI * far * far ), corners: n };

}

/**
 * The windmill a building is, or null.
 * @param ring its outline (m); p the map's own properties; high its height on the map, if it has one
 * @return { kind, x, y, size, turn, colour, keeps }: size 1 as it's modelled, turn its heading (rad); keeps: its workshop's building stays under it
 */
export function millOf( ring, p, { lat, lon, high = null } ) {

	const name = p[ '@name' ] ?? '', shape = outlineOf( ring ), { x, y, area, fill, corners } = shape;
	if ( area < 16 || area > 420 ) return null;
	const roll = hash( Math.round( x ), Math.round( y ) ), land = landOf( lat, lon ), round = corners >= 7 && fill > 0.58, facing = { greece: 5.6, spain: 4.3 }[ land ] ?? 3.9, turn = facing + ( roll - 0.5 ) * 0.5;
	if ( within( ZAAN.box, lat, lon ) && ZAAN.name.test( name ) ) return { kind: 'zaan', x, y, size: 1, turn, colour: 0xffffff, keeps: true };
	const called = p.class === 'windmill' || ( WIND.test( name ) || MILL.test( name ) && ( round || /molen$/i.test( name ) && area < 45 && /holland|belgium/.test( land ) ) ) && ! WATER.test( name ) && ! NOT.test( name ) && ! LIVED.test( p.subtype ?? '' );
	const lone = round && corners <= 13 && area > 21 && area < 56 && ! p.class && ( ! p.subtype || p.subtype === 'entertainment' ) && ROUND.some( box => within( box, lat, lon ) ) && ( high === null || high > 3.5 && high < 14 );
	if ( ! called && ! lone || ! round && ( area > 130 || fill < 0.36 ) ) return null;
	// (Bruges' four are all on posts, whatever their mounds are drawn as.)
	const square = ! round || land === 'belgium' && area < 62;
	// (Montmartre's last two are of boards, on posts.)
	const kind = within( [ 48.8, 48.92, 2.2, 2.45 ], lat, lon ) ? 'post' : land === 'greece' ? 'greek' : land === 'spain' ? 'mancha' : square ? 'post' : land === 'france' ? 'mancha' : land === 'england' ? 'tower'
		: land === 'holland' && ! ( high > 17 ) && area < 115 ? /nederwaard/i.test( name ) || ! /overwaard/i.test( name ) && roll < 0.35 ? 'brick' : 'polder' : 'stage';
	const { r, hub } = MILLS[ kind ], bulk = Math.sqrt( area / Math.PI ) / r;
	const size = kind === 'post' ? 1 : high > 9 ? Math.max( 0.7, Math.min( 1.5, ( high / hub + bulk ) / 2 ) ) : Math.max( 0.7, Math.min( 1.3, bulk ) );
	return { kind, x, y, size, turn, colour: COLOURS[ kind ]?.[ TARRED.test( name ) ? 0 : Math.floor( roll * COLOURS[ kind ].length ) ] ?? 0xffffff, keeps: false };

}

// (What the plain walls are: tarred, whitewashed or left as brick. White's as it's modelled.)
const COLOURS = { tower: [ 0x34322f, 0xf1efe8, 0x9a6047 ], stage: [ 0x8f6650, 0x7d5a49, 0xe9e4d6 ], post: [ 0x7a6650, 0x5b4a3b, 0x8c8577 ] };

// (Known to be black.)
const TARRED = /brixton/i;

/** The mills as the place keeps them: [ kind, east, north (dm), turn (rad × 100), size (× 100), colour, ... ]. */
export const millsRecord = mills => mills.flatMap( m => [ KINDS.indexOf( m.kind ), Math.round( m.x * 10 ), Math.round( m.y * 10 ), Math.round( m.turn * 100 ), Math.round( m.size * 100 ), m.colour ] );
