import { digCost, BIOMES, CARGO, EXPORT_COINS, EXPORT_DAY, launchFuel, EXPORT_LEAST, LAND, LEVELS, OUTPOSTS, OUTPOST_STORE, POINTS, RESOURCES, TECHS, affords, costText, hasTech, levelOf, nextLand, outpostCost, rangeOf, runFuel, runMs, terraStage } from './colony-rules.js';
import { nowMs, terraNow } from './colony.js';

// Your Mars colony's later chapters (docs/world-drive.md, "Your Mars colony"), one board for the
// planner (colony-panel.js) and the overhead view (colony-view.js): the research tree and land
// (chapter 3), the outposts and their cargo runs (chapter 4), and the spaceport's launches and the
// terraforming meter for all of Mars (chapter 5). Each part shows what it'll open at until then.
//
// growBoard( { run } ): { nodes, refresh( colony ) }. run( what, arg ) does it ('research' a tech
// id, 'land', 'outpost' and 'cargo' an outpost id, 'export' a number of metals, 'terraform') and
// says how it went. Redrawn only when what it offers changes, its numbers updated in place, so a
// button isn't swapped out under a tap.

const levelName = n => {

	const at = LEVELS[ n - 1 ];
	return `${ at.icon } ${ at.name }`;

};

const icon = id => [ ...RESOURCES, ...POINTS ].find( res => res.id === id )?.icon ?? id;

export function growBoard( { run } ) {

	const box = element( 'div', 'grow' );
	let drawn = '';
	// Numbers to update each tick: [ node, colony => text ].
	let live = [];

	function button( text, what, arg, ok ) {

		const node = element( 'button', 'sell', text );
		node.type = 'button';
		node.disabled = ! ok;
		node.addEventListener( 'click', () => run( what, arg ) );
		return node;

	}

	function head( text, sub = '' ) {

		const node = element( 'b', 'market-head', text );
		return sub ? [ node, element( 'p', 'small muted', sub ) ] : [ node ];

	}

	function draw( colony ) {

		const level = levelOf( colony ).n;
		const parts = [];
		live = [];
		const rewards = [ [ 5, '+5% greenhouse' ], [ 10, 'Biome tip' ], [ 15, '+5% greenhouse' ], [ 20, 'Free tech' ], [ 30, 'Trading post' ], [ 40, '+5% greenhouse' ], [ 50, '+500 terraforming' ] ];
		const next = rewards.find( ( [ n ] ) => n > colony.friendship );
		parts.push( ...head( `🤝 Siltbells · ${ colony.friendship }`, next ? `Next at ${ next[ 0 ] } · ${ next[ 1 ] }` : 'All rewards earned' ),
			element( 'p', 'small', rewards.map( ( [ n, title ] ) => `${ n <= colony.friendship ? '✓' : '○' } ${ n } ${ title }` ).join( '   ' ) ) );
		parts.push( ...head( '🧭 Field guide', 'Drive from HQ to discover each site and earn $50. Drive over a rig for one crate per trip, or build an auto-hauler.' ) );
		for ( const site of BIOMES ) {

			const known = colony.found?.includes( site.id );
			const km = ( Math.hypot( site.east, site.north ) / 1000 ).toFixed( 1 );
			const goods = site.id === 'mesa' ? 'ore + occasional research' : site.resource;
			parts.push( element( 'p', 'small', `${ site.direction } · ${ km } km · ${ known ? site.name + ' · ' + goods : '???' }${ site.level ? ' · mining level ' + site.level : '' }` ) );
			if ( ! known ) continue;
			const mk = colony.digs?.[ site.id ]?.mk ?? 0;
			const price = digCost( mk );
			if ( mk ) {

				const store = element( 'p', 'small', '' );
				live.push( [ store, c => `Mk ${ mk } · ${ site.amount * mk }/h · ${ Math.floor( c.digs[ site.id ].stock ) }/${ site.amount * 3 } ${ site.resource } · ${ site.amount } per crate` ] );
				parts.push( store );

			}
			if ( price ) parts.push( button( `⛏️ ${ mk ? 'Upgrade' : 'Stake dig site' } Mk ${ mk + 1 } · ${ costText( price ) }`, 'outpost', 'dig-' + site.id, ! ( site.level > level ) && affords( colony, price ) ) );

		}

		// Chapter 3: research.
		if ( level < 6 ) parts.push( ...head( '🔬 Research and land', `Opens when your colony is a ${ levelName( 6 ) } (${ LEVELS[ 5 ].from.toLocaleString( 'en-US' ) } spent): build a research lab, research upgrades, and buy land to grow the grid.` ) );
		else {

			const points = element( 'span', 'small muted', '' );
			live.push( [ points, c => `🔬 ${ Math.floor( c.stock.science ) } research points` ] );
			parts.push( ...head( '🔬 Research' ), points );
			for ( const tech of TECHS ) {

				const done = hasTech( colony, tech.id );
				const row = element( 'div', `market-row tech${ done ? ' done' : '' }` );
				const locked = level < tech.level ? `🔒 ${ levelName( tech.level ) }` : tech.needs && ! hasTech( colony, tech.needs ) ? `After ${ TECHS.find( one => one.id === tech.needs ).name }` : '';
				const what = element( 'span', 'what', '' );
				what.append( element( 'b', '', `${ tech.icon } ${ tech.name }` ), element( 'span', 'small muted', ` ${ tech.does }` ) );
				row.append( what, done ? element( 'span', 'price', '✓ Done' ) : locked ? element( 'span', 'price muted', locked ) : button( costText( tech.cost ), 'research', tech.id, affords( colony, tech.cost ) ) );
				parts.push( row );

			}

			// Land.
			const ring = nextLand( colony );
			const { size } = rangeOf( colony );
			const row = element( 'div', 'market-row' );
			row.append( element( 'span', 'what', `🗺️ Land: ${ size } × ${ size } cells` ),
				! ring ? element( 'span', 'price', '✓ All bought' ) : level < ring.level ? element( 'span', 'price muted', `Next ring 🔒 ${ levelName( ring.level ) }` ) : button( `Buy a ring · ${ costText( ring.cost ) }`, 'land', null, affords( colony, ring.cost ) ) );
			parts.push( ...head( '🗺️ Land', `Each ring adds cells all round your grid (up to ${ 10 + 2 * LAND.length } × ${ 10 + 2 * LAND.length }), with new ice in it.` ), row );

		}

		// Chapter 4: outposts.
		{

			parts.push( ...head( '🚀 Expand', `Send up to ${ CARGO } home per flight. Make fuel with a methane still.` ) );
			const map = element( 'div', '', '' );
			map.style.cssText = 'position:relative;width:100%;height:115px;border-radius:50%;background:radial-gradient(ellipse at 45% 0%,#ffe4c6 0%,transparent 24%),linear-gradient(165deg,#c2603c 42%,#803f31 44%,#b95232 51%,#592b29);';
			for ( const site of OUTPOSTS ) {

				const pin = element( 'b', 'small', site.icon + ' ' + site.name );
				pin.style.cssText = `position:absolute;left:${ 50 + site.lon / 4 }%;top:${ 45 - site.lat * 0.37 }%;transform:translateX(-50%);background:#261c21;color:white;padding:3px 6px;border-radius:10px;white-space:nowrap`;
				map.append( pin );

			}
			parts.push( map );
			for ( const site of OUTPOSTS ) {

				const post = colony.outposts?.[ site.id ];
				const cost = outpostCost( colony, site.id );
				const card = element( 'div', 'outpost' );
				card.append( element( 'b', '', `${ site.icon } ${ site.name }${ post ? ` · Mk ${ post.mk }` : '' }` ), element( 'p', 'small muted', `${ site.where}. Makes ${ Object.entries( site.makes ).map( ( [ res, n ] ) => `${ icon( res ) }${ n * ( post?.mk ?? 1 ) }` ).join( ' ' ) } an hour.` ) );
				if ( post ) {

					const stock = element( 'p', 'small', '' );
					live.push( [ stock, c => {

						const p = c.outposts?.[ site.id ];
						return p ? `In its stores: ${ Object.keys( site.makes ).map( res => `${ icon( res ) } ${ Math.floor( p.stock[ res ] ?? 0 ) } / ${ OUTPOST_STORE * p.mk }` ).join( '   ' ) }` : '';

					} ] );
					const away = colony.cargo?.find( one => one.from === site.id );
					const buttons = element( 'div', 'outpost-buttons' );
					if ( away ) {

						const eta = element( 'span', 'small', '' );
						live.push( [ eta, () => `🚀 Cargo on its way: ${ Object.entries( away.load ).map( ( [ res, n ] ) => `${ icon( res ) }${ n }` ).join( ' ' ) }, lands in ${ minutes( away.due - nowMs() ) }` ] );
						buttons.append( eta );

					} else buttons.append( button( `🚀 Send cargo home · ⛽${ runFuel( colony, site.id ) } · ${ minutes( runMs( colony, site.id ) ) }`, 'cargo', site.id, colony.stock.fuel >= runFuel( colony, site.id ) && Object.keys( site.makes ).some( res => ( post.stock[ res ] ?? 0 ) >= 1 ) ) );
					if ( cost ) buttons.append( button( `⬆️ Mk ${ post.mk + 1 } · ${ costText( cost ) }`, 'outpost', site.id, affords( colony, cost ) ) );
					card.append( stock, buttons );

				} else if ( level < site.level ) card.append( element( 'p', 'small muted', `🔒 Level ${ site.level } · ${ costText( cost ) }` ) );
				else card.append( button( `Set it up · ${ costText( cost ) }`, 'outpost', site.id, affords( colony, cost ) ) );
				parts.push( card );

			}

		}

		// Chapter 5: the spaceport and terraforming.
		const port = colony.places.some( place => place.k === 'spaceport' );
		if ( level < 11 ) parts.push( ...head( '🚀 Spaceport', `Opens when your colony is a ${ levelName( 11 ) }: launch rare metals to Earth for coins for your garage.` ) );
		else if ( ! port ) parts.push( ...head( '🚀 Spaceport', 'Build the 🚀 spaceport (in the building list) to launch rare metals to Earth for coins.' ) );
		else {

			const row = element( 'div', 'market-row' );
			const have = Math.floor( colony.stock.metals );
			const most = Math.min( have, Math.floor( EXPORT_DAY / EXPORT_COINS ) );
			row.append( element( 'span', 'what', `💎 ${ have } rare metals` ), button( `Launch ${ EXPORT_LEAST } · ${ Math.floor( EXPORT_LEAST * EXPORT_COINS ) } coins`, 'export', EXPORT_LEAST, have >= EXPORT_LEAST && colony.stock.fuel >= launchFuel( colony ) ),
				button( `Launch ${ most } · ${ Math.floor( most * EXPORT_COINS ) } coins`, 'export', most, most >= EXPORT_LEAST && colony.stock.fuel >= launchFuel( colony ) ) );
			parts.push( ...head( '🚀 Launch to Earth', `${ EXPORT_COINS * 2 } coin for 2 metals, ⛽${ launchFuel( colony ) } fuel a launch, up to ${ EXPORT_DAY } coins a day. Coins go to your account, for the garage.` ), row );

		}

		const meter = element( 'div', 'terra' );
		const bar = element( 'i', '' );
		const words = element( 'p', 'small', '' );
		meter.append( element( 'span', 'terra-bar', '' ), words );
		meter.firstChild.append( bar );
		live.push( [ words, () => {

			const stage = terraStage( terraNow() );
			const span = stage.next ? stage.next.from - stage.from : 1;
			bar.style.width = `${ stage.next ? Math.min( 100, ( stage.total - stage.from ) / span * 100 ) : 100 }%`;
			return `${ stage.name } · ${ Math.floor( stage.total ).toLocaleString( 'en-US' ) } given${ stage.next ? `, ${ ( stage.next.from - stage.total ).toLocaleString( 'en-US' ) } to “${ stage.next.name }” (${ stage.next.does.toLowerCase() })` : '' }` ;

		} ] );
		parts.push( ...head( '🌍 Terraforming all of Mars', level < 12 ? `Every player's colony warms the same Mars. Terraformers open at ${ levelName( 12 ) }.` : 'Every player\'s colony gives to this one meter: the sky changes for everyone as it fills.' ), meter );
		if ( level >= 12 ) {

			const give = element( 'div', 'market-row' );
			const gas = element( 'span', 'what', '' );
			live.push( [ gas, c => `🌍 ${ Math.floor( c.stock.terra ) } gas ready${ c.terraformed ? ` · you've given ${ Math.floor( c.terraformed ).toLocaleString( 'en-US' ) }` : '' }` ] );
			give.append( gas, button( 'Release it', 'terraform', null, colony.stock.terra >= 1 ) );
			parts.push( give );

		}

		box.replaceChildren( ...parts );

	}

	return {
		nodes: [ box ],
		refresh( colony ) {

			if ( ! colony ) return;
			const level = levelOf( colony ).n;
			const key = JSON.stringify( [ level, colony.friendship, BIOMES.map( site => colony.digs?.[ site.id ]?.mk ), [ 0, 1, 2 ].map( mk => affords( colony, digCost( mk ) ) ), colony.found, colony.techs, colony.land, Object.entries( colony.outposts ?? {} ).map( ( [ id, p ] ) => [ id, p.mk, Object.values( p.stock ).some( n => n >= 1 ) ] ), colony.cargo?.map( one => one.from ), colony.places.some( place => place.k === 'spaceport' ),
				TECHS.map( tech => affords( colony, tech.cost ) ), nextLand( colony ) && affords( colony, nextLand( colony ).cost ), OUTPOSTS.map( site => outpostCost( colony, site.id ) && affords( colony, outpostCost( colony, site.id ) ) ),
				launchFuel( colony ), Math.floor( colony.stock.metals / EXPORT_LEAST ), colony.stock.fuel >= launchFuel( colony ), OUTPOSTS.map( site => colony.stock.fuel >= runFuel( colony, site.id ) ), colony.stock.terra >= 1 ] );
			if ( key !== drawn ) {

				drawn = key;
				draw( colony );

			}

			for ( const [ node, text ] of live ) node.textContent = text( colony );

		},
	};

}

const minutes = ms => {

	const mins = Math.max( 0, Math.round( ms / 60000 ) );
	return mins >= 60 ? `${ Math.floor( mins / 60 ) } h ${ mins % 60 } min` : `${ mins } min`;

};

// What a chapter 3 to 5 step says when it's done.
export function grown( what, result ) {

	return {
		research: () => `🔬 Researched: ${ TECHS.find( tech => tech.id === result.tech )?.name }.`,
		land: () => `🗺️ Land bought: your grid grows. Build on the new ring.`,
		outpost: () => result.dig ? `⛏️ Dig site Mk ${ result.mk } ready.` : result.mk === 1 ? '🛰️ Outpost set up: it fills its own stores. Send cargo home when they have something.' : `🛰️ Outpost upgraded to Mk ${ result.mk }.`,
		cargo: () => `🚀 Cargo run on its way: ${ Object.entries( result.load ).map( ( [ res, n ] ) => `${ icon( res ) }${ n }` ).join( ' ' ) }, landing in ${ minutes( result.due - nowMs() ) }.`,
		export: () => `🚀 Launched ${ result.sent } rare metals to Earth: +${ result.coins } coins for your garage.`,
		terraform: () => `🌍 Released ${ result.given } terraforming gas into the sky of Mars.`,
	}[ what ]?.() ?? 'Done.';

}

// Why a chapter 3 to 5 step can't be done.
export const growWhy = {
	needs: 'Research what it needs first.',
	done: 'Researched already.',
	all: 'All the land is yours.',
	top: 'That\'s its top Mk already.',
	away: 'A cargo run is already on its way from there.',
	fuel: 'Not enough ⛽ fuel: build a methane still or methane plant.',
	empty: 'Nothing in its stores yet: give it time.',
	port: 'Build the spaceport first.',
	cap: `That's today's ${ EXPORT_DAY } coins from launches: more tomorrow (midnight UTC).`,
	tech: 'Research it first (🔬 Grow).',
	one: 'One of those is enough.',
};

function element( tag, className = '', text = '' ) {

	const node = document.createElement( tag );
	if ( className ) node.className = className;
	if ( text ) node.textContent = text;
	return node;

}
