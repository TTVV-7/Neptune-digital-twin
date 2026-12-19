import './colony.css';
import { POINTS, districtOf, plotEffects, IMPORTS, SHIP_CAP, booked, storeOf, ZONES, zoneAt, AID, COLONY, HQ, KINDS, LEVELS, aidFrom, flowsOf, stuck, MKS, ORDER_LEVEL, PRICES, REFUND, RESOURCES, SMASH, TECHS, affords, jobText, homesOf, ordersAt, effectsOf, placementEffects, buildBlock, costText, litAt, depositAt, foundDeposit, kindOf, missingBuilding, levelOf, powerOf, nextShip, onHQ, rangeOf, placeCost, ratesOf, upgradeCost } from './colony-rules.js';
import { build, upgrade, buyLand, colonyNow, exportMetals, growOutpost, haulNow, loadNow, nowMs, onColonyChange, refreshColony, fill, remove, research, orderImport, sell, sendCargo, terraform, truckNow } from './colony.js';
import { growBoard, growWhy, grown } from './colony-grow.js';
import { fillIcon } from './art-icons.js';

// Your Mars colony's planner (docs/world-drive.md, "Your Mars colony"): the grid seen from above,
// north up, with the lander in the middle and the ice pale; the stores, the power (and a storm's
// cut), what's made and used an hour, and why a smelter stands; the buildings to place, each with
// its cost in Mars dollars and steel, and the market, where steel, water and ore sell to Earth for
// more dollars. Pick a building, then a cell; pick a building on the grid to take it down. A line at the
// top says what to do next, so a new colony knows where to start.
//
// From the drive (the HUD's 🏗️ Build button near the colony), and from Account & settings' Mini
// games card (renderColonySummary).

// player(): the leaderboard player; go( where ): 'colony' or 'quarry', a drop-in there; count( key ):
// a play stat; toast( text ).
export function createColonyPanel( { player, go = () => {}, count = () => {}, toast = () => {}, onBuilt = () => {} } ) {

	let dialog = null;
	let picked = null;
	let chosen = null;
	let timer = 0;
	let busy = false;
	let drawn = '';
	let shop = null;
	let board = null;
	let later = null;

	function make() {

		dialog = document.createElement( 'dialog' );
		dialog.id = 'colony-panel';
		dialog.setAttribute( 'aria-labelledby', 'colony-title' );
		dialog.innerHTML = `
			<header>
				<h2 id="colony-title">🔴 Your Mars colony</h2>
				<button type="button" class="close" aria-label="Close">×</button>
			</header>
			<p class="colony-next" role="status"></p>
			<div class="colony-stores"></div>
			<p class="colony-power small"></p>
			<p class="colony-note small" role="status" hidden></p>
			<div class="colony-main">
				<div class="colony-grid" role="grid" aria-label="Your colony's grid, north up"></div>
				<div class="colony-side">
					<div class="colony-kinds" role="listbox" aria-label="Buildings"></div>
					<div class="colony-info small" hidden></div>
					<div class="colony-market small"></div>
					<div class="colony-market colony-orders small"></div>
					<div class="colony-market colony-grow small"></div>
				</div>
			</div>
			<p class="small muted colony-how">Ore comes from the ⛏️ quarry, 600 m south-east: drive into its rocks at ${ Math.round( SMASH * 3.6 ) } km/h or more to smash them (your truck holds ${ truckNow() } cargo units), then drive into the green ring round the lander to unload. Everything keeps working while you're away until its store is full.</p>
			<div class="colony-buttons">
				<button type="button" class="primary go-colony">🛬 Drive to my colony</button>
				<button type="button" class="go-quarry">⛏️ Drive to the quarry</button>
			</div>`;
		document.body.append( dialog );
		dialog.querySelector( '.close' ).addEventListener( 'click', () => dialog.close() );
		dialog.addEventListener( 'click', event => {

			const r = dialog.getBoundingClientRect();
			if ( event.target === dialog && ( event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom ) ) dialog.close();

		} );
		dialog.addEventListener( 'keydown', event => {

			event.stopPropagation();
			if ( event.key === 'Escape' && ( picked || chosen ) ) {

				event.preventDefault();
				picked = chosen = null;
				render();

			}

		} );
		dialog.addEventListener( 'close', () => {

			clearInterval( timer );
			picked = chosen = null;

		} );
		for ( const [ cls, where ] of [ [ '.go-colony', 'colony' ], [ '.go-quarry', 'quarry' ] ] ) {

			dialog.querySelector( cls ).addEventListener( 'click', () => {

				count( `go_${ where }` );
				dialog.close();
				go( where );

			} );

		}

		onColonyChange( () => dialog?.open && render() );

	}

	function open( { near = false } = {} ) {

		if ( ! dialog ) make();
		count( 'open' );
		drawn = '';
		dialog.querySelector( '.colony-buttons' ).hidden = near;
		render();
		if ( ! dialog.open ) dialog.showModal();
		refreshColony( player() ).catch( () => {} );
		clearInterval( timer );
		// The stores tick up as it works.
		timer = setInterval( () => dialog.open && render(), 2000 );

	}

	function note( text ) {

		const line = dialog.querySelector( '.colony-note' );
		line.textContent = text;
		line.hidden = ! text;

	}

	function render() {

		const colony = colonyNow();
		const head = dialog.querySelector( '#colony-title' );
		const level = levelOf( colony );
		head.textContent = `${ level.icon } Your Mars colony · ${ level.name }`;
		if ( ! colony ) {

			dialog.querySelector( '.colony-next' ).textContent = player()?.id ? 'Landing…' : 'Pick a nickname to start your colony: it\'s kept with it.';
			dialog.querySelector( '.colony-grid' ).replaceChildren();
			drawn = '';
			return;

		}

		const now = nowMs();
		const rates = ratesOf( colony, now );
		dialog.querySelector( '.colony-next' ).innerHTML = `<b>Next:</b> ${ nextStep( colony, rates ) }`;
		// The stores.
		const stores = dialog.querySelector( '.colony-stores' );
		const cash = element( 'div', 'store cash' );
		cash.title = 'Mars dollars: sell steel, water or ore to Earth for more';
		cash.append( element( 'b', '', `💵 $${ Math.floor( colony.stock.cash ) }` ), element( 'span', 'small muted', ' Mars dollars' ) );
		const people = homesOf( colony ) ? [ ( () => {

			const node = element( 'div', 'store people' );
			node.title = 'Colonists: each pays $24/h employed or $12/h between jobs, and breathes and eats';
			node.append( element( 'b', '', `👩‍🚀 ${ Math.floor( colony.people ) }` ), element( 'span', 'small muted', ` / ${ homesOf( colony ) } homes` ) );
			return node;

		} )() ] : [];
		if ( people.length || colony.places.some( p => kindOf( p.k ).crew ) ) people.push( element( 'div', 'store', jobText( colony ) ) );
		stores.replaceChildren( cash, ...people, ...shown( colony ).map( res => {

			const have = Math.floor( colony.stock[ res.id ] * 10 ) / 10;
			const rate = Math.round( rates[ res.id ] );
			const cap = rates.store[ res.id ];
			const node = element( 'div', `store${ have >= cap ? ' full' : '' }` );
			node.append( element( 'b', '', `${ res.icon } ${ have }` ), element( 'span', 'small muted', ` / ${ cap }` ),
				element( 'span', `small rate${ rate < 0 ? ' down' : rate > 0 ? ' up' : '' }`, rate ? rateText( rate ) : '' ) );
			node.title = res.name;
			const bar = element( 'i' );
			bar.style.width = `${ Math.min( 100, have / cap * 100 ) }%`;
			node.append( bar );
			return node;

		} ), ( () => {

			const node = element( 'div', 'store truck' );
			node.append( element( 'b', '', `🚚 ${ loadNow() }` ), element( 'span', 'small muted', ` / ${ truckNow() } cargo units` ), element( 'span', 'small', haulNow().length ? 'on the truck' : '' ) );
			return node;

		} )() );
		// The power.
		const p = rates.power;
		const storm = p.storm > 0.05 ? ` · 🌪️ Dust storm: solar at ${ Math.round( ( 1 - 0.85 * p.storm ) * 100 ) }%` : '';
		const power = dialog.querySelector( '.colony-power' );
		power.className = `colony-power small${ p.share < 1 ? ' short' : '' }`;
		power.textContent = `⚡ Power: ${ Math.round( p.made * 10 ) / 10 } made, ${ p.used } used${ p.share < 1 ? ` · everything at ${ Math.round( p.share * 100 ) }%` : '' }${ storm }${ rates.why ? ` · 🏭 Smelting stopped: ${ { ore: 'no ore', water: 'no water', full: 'steel store full' }[ rates.why ] }` : '' }`;
		// The grid and the list redrawn only when what they show changes (not each tick of the stores,
		// which would swap a button out from under a tap).
		// The market.
		if ( ! shop ) {

			shop = market( colonyNow, sellSome );
			dialog.querySelector( '.colony-market' ).replaceChildren( ...shop.nodes );

		}

		shop.refresh( colony );
		if ( ! board ) {

			board = ordersBoard( fillOne );
			dialog.querySelector( '.colony-orders' ).replaceChildren( ...board.nodes );

		}

		board.refresh( colony );
		if ( ! later ) {

			later = growBoard( { run: grow } );
			dialog.querySelector( '.colony-grow' ).replaceChildren( ...later.nodes );

		}

		later.refresh( colony );
		const place = chosen && colony.places.find( one => one.x === chosen.x && one.y === chosen.y );
		const shape = JSON.stringify( [ colony.zones, colony.places, picked, chosen, levelOf( colony ).n, colony.land, colony.friendship, colony.people, colony.techs, KINDS.map( kind => affords( colony, kind.cost ) ), place && affords( colony, upgradeCost( place.k, place.mk ?? 1 ) ?? {} ) ] );
		if ( shape === drawn ) return;
		drawn = shape;
		drawGrid( colony );
		drawKinds( colony );
		drawInfo( colony );

	}

	function drawGrid( colony ) {

		const grid = dialog.querySelector( '.colony-grid' );
		// (Only as far as the light reaches, since the redesign: the plain's wider than a phone.)
		const world = rangeOf();
		let lo = Infinity, hi = - Infinity;
		for ( let x = world.lo; x <= world.hi; x ++ ) for ( let y = world.lo; y <= world.hi; y ++ ) if ( litAt( colony, x, y ) ) {

			lo = Math.min( lo, x, y );
			hi = Math.max( hi, x, y );

		}
		const size = hi - lo + 1;
		const shows = ( x, y ) => {

			const one = depositAt( x, y );
			return one && foundDeposit( colony, one ) ? one.res : '';

		};
		const line = element( 'div', 'build-preview small' );
		let armed = null;
		grid.style.setProperty( '--n', size );
		const cells = [];
		// (Columns and rows counted from the grid's north-west corner, land and all.)
		const col = x => x - lo + 1, row = y => hi - y + 1;
		for ( let y = hi; y >= lo; y -- ) for ( let x = lo; x <= hi; x ++ ) {

			if ( onHQ( x, y ) ) {

				// The lander's four cells as one, drawn at its top-left (north-west) cell.
				if ( x === HQ.x && y === HQ.y + HQ.h - 1 ) {

					const hq = element( 'div', 'cell hq', '🏠' );
					hq.title = 'Your lander (the HQ): drive into its ring to unload ore';
					hq.style.gridColumn = `${ col( x ) } / span ${ HQ.w }`;
					hq.style.gridRow = `${ row( y ) } / span ${ HQ.h }`;
					cells.push( hq );

				}

				continue;

			}

			const place = colony.places.find( one => one.x === x && one.y === y );
			const kind = place ? kindOf( place.k ) : null;
			const under = shows( x, y );
			const button = element( 'button', `cell${ under === 'ice' ? ' ice' : under === 'ore' ? ' ore' : '' }${ place ? ' built' : '' }${ litAt( colony, x, y ) ? '' : ' dark' }`, kind?.icon ?? '' );
			button.type = 'button';
			button.style.gridColumn = `${ col( x ) }`;
			button.style.gridRow = `${ row( y ) }`;
			const zone = ZONES[ zoneAt( colony, x, y ) ];
			if ( zone ) {

				button.style.backgroundImage = `linear-gradient( ${ zone.color }55, ${ zone.color }55 )`;
				button.title = zone.name;

			}
			button.dataset.x = x;
			button.dataset.y = y;
			if ( chosen && chosen.x === x && chosen.y === y ) button.classList.add( 'chosen' );
			button.setAttribute( 'aria-label', place ? kind.name : `${ under === 'ice' ? 'Ice' : under === 'ore' ? 'Ore vein' : litAt( colony, x, y ) ? 'Empty' : 'Dark' } cell` );
			if ( picked && ! place ) {

				const block = buildBlock( colony, picked, x, y );
				const preview = cellPreview( colony, picked, x, y, block );
				if ( ! block ) button.classList.add( 'fits' );
				const show = touch => {

					line.style.top = row( y ) > size / 2 ? '4px' : 'auto';
					line.style.bottom = row( y ) > size / 2 ? 'auto' : '4px';
					showPreview( line, preview, touch );

				};
				const { look } = preview;
				button.style.borderColor = { bad: '#fa6868', warn: '#ffbd54', ok: '#70de92' }[ look ];
				button.addEventListener( 'pointerenter', event => {

					if ( event.pointerType === 'mouse' ) show( false );

				} );
				button.addEventListener( 'pointerleave', event => {

					if ( event.pointerType === 'mouse' ) line.textContent = '';

				} );
				let touch = false;
				button.addEventListener( 'pointerdown', event => { touch = event.pointerType === 'touch'; } );
				button.addEventListener( 'click', () => {

					if ( ! touch || block || armed === button ) return tap( x, y );
					armed?.classList.remove( 'chosen' );
					armed = button;
					button.classList.add( 'chosen' );
					show( true );

				} );

			} else button.addEventListener( 'click', () => tap( x, y ) );
			cells.push( button );

		}

		grid.replaceChildren( ...cells, line );

	}

	function drawKinds( colony ) {

		const list = dialog.querySelector( '.colony-kinds' );
		list.replaceChildren( ...KINDS.map( kind => {

			const button = element( 'button', `kind${ picked === kind.id ? ' picked' : '' }` );
			button.type = 'button';
			button.setAttribute( 'role', 'option' );
			button.setAttribute( 'aria-selected', String( picked === kind.id ) );
			if ( ! affords( colony, kind.cost ) ) button.classList.add( 'dear' );
			const locked = lockedAt( colony, kind );
			if ( locked ) button.classList.add( 'locked' );
			const cost = locked ? `🔒 at ${ locked }` : costText( kind.cost );
			button.append( fillIcon( element( 'span', 'icon', '' ), kind.id, kind.icon ), element( 'span', 'words', '' ) );
			button.lastChild.append( element( 'b', '', kind.name ), element( 'span', 'small cost', cost ), element( 'span', 'small muted', kind.does ) );
			button.addEventListener( 'click', () => {

				picked = picked === kind.id ? null : kind.id;
				chosen = null;
				note( picked ? `Now pick a cell for your ${ kind.name.toLowerCase() }${ kind.ice ? ' (only the pale ice ones)' : '' }.` : '' );
				render();

			} );
			return button;

		} ) );

	}

	function drawInfo( colony ) {

		const info = dialog.querySelector( '.colony-info' );
		const place = chosen && colony.places.find( one => one.x === chosen.x && one.y === chosen.y );
		info.hidden = ! place;
		if ( ! place ) return;
		const kind = kindOf( place.k );
		const back = costText( placeCost( place ), REFUND );
		info.replaceChildren( ...placeInfo( colony, place, async () => {

			if ( busy ) return;
			busy = true;
			const result = await upgrade( player(), place.x, place.y );
			busy = false;
			if ( result.ok ) {

				count( 'upgrade' );
				note( `${ kind.icon } ${ kind.name } upgraded to Mk ${ result.mk }.` );
				onBuilt();

			} else note( why( result.reason, kind ) );
			drawn = '';
			render();

		} ) );
		const take = element( 'button', 'danger', `Take it down (get back ${ back })` );
		take.type = 'button';
		take.addEventListener( 'click', async () => {

			if ( busy ) return;
			busy = true;
			const result = await remove( player(), place.x, place.y );
			busy = false;
			chosen = null;
			if ( result.ok ) {

				count( 'remove' );
				note( `${ kind.name } taken down.` );
				onBuilt();

			} else note( why( result.reason ) );
			render();

		} );
		info.append( take );

	}

	async function grow( what, arg ) {

		if ( busy ) return;
		busy = true;
		const result = await growStep( player(), what, arg );
		busy = false;
		if ( result.ok ) {

			count( what );
			note( grown( what, result ) );
			onBuilt();

		} else note( why( result.reason ) );
		render();

	}

	async function fillOne( order ) {

		if ( busy ) return;
		busy = true;
		const result = await fill( player(), order.id );
		busy = false;
		if ( result.ok ) {

			count( 'order' );
			note( `Sent to Earth: paid $${ result.got }.` );

		} else note( why( result.reason ) );
		render();

	}

	async function sellSome( [ res, n ], buying = false ) {

		if ( busy ) return;
		busy = true;
		const result = buying ? await orderImport( player(), res, n ) : await sell( player(), res, n );
		busy = false;
		if ( result.ok ) {

			if ( ! buying ) count( 'sell' );
			note( buying ? 'Booked on the next Earth ship.' : sold_( res, result ) );

		} else note( why( result.reason ) );
		render();

	}

	async function tap( x, y ) {

		const colony = colonyNow();
		if ( ! colony || busy ) return;
		const place = colony.places.find( one => one.x === x && one.y === y );
		if ( ! picked ) {

			chosen = place ? { x, y } : null;
			note( place ? '' : 'Pick a building on the right, then a cell for it.' );
			return render();

		}

		if ( place ) {

			chosen = { x, y };
			picked = null;
			return render();

		}

		const kind = kindOf( picked );
		const block = buildBlock( colony, picked, x, y );
		if ( block ) {

			note( why( block, kind ) );
			return;

		}

		busy = true;
		const result = await build( player(), picked, x, y );
		busy = false;
		if ( result.ok ) {

			count( `build_${ picked }` );
			note( `${ kind.icon } ${ kind.name } built.` );
			toast?.( `${ kind.icon } ${ kind.name } built` );
			// Keep the building picked while there's steel for another (solar arrays come in rows).
			if ( ! Object.entries( kind.cost ).every( ( [ id, n ] ) => ( colonyNow()?.stock[ id ] ?? 0 ) >= n ) ) picked = null;
			onBuilt();

		} else note( why( result.reason, kind ) );
		render();

	}

	return {
		open,
		close: () => dialog?.open && dialog.close(),
		get isOpen() {

			return !! dialog?.open;

		},
	};

}

// What to do next, by what's built and how it's doing.
export function nextStep( colony, rates ) {

	const has = id => colony.places.some( place => place.k === id );
	if ( stuck( colony ) ) return aidFrom( colony ) > nowMs()
		? `Out of steel and dollars: smash rocks at the ⛏️ <b>quarry</b> and sell the ore (💵), or wait ${ waitText( aidFrom( colony ) - nowMs() ) } for Earth's next aid.`
		: 'Out of steel and dollars? Ask Earth for <b>aid</b> (🆘): enough to get going again.';
	if ( ! has( 'solar' ) ) return 'Build a 🔆 <b>solar array</b>: your lander only makes a little power.';
	if ( ! has( 'drill' ) ) return 'Build an 🧊 <b>ice drill</b> on the pale ice for water.';
	if ( ! has( 'smelter' ) ) return 'Build a 🏭 <b>smelter</b>: it turns ore and water into steel, and steel builds everything.';
	if ( colony.stock.cash < 60 ) return `Low on Mars dollars: <b>sell</b> some steel to Earth (💵, $${ PRICES.steel } each), or ore and water, to build more.`;
	if ( rates.power.share < 1 ) return `Not enough power (everything's at ${ Math.round( rates.power.share * 100 ) }%): build 🔆 solar arrays${ colony.stock.steel >= 100 ? ' or a ☢️ reactor' : '' }.`;
	if ( rates.ore < 0 && colony.stock.ore > 1 && colony.stock.ore / - rates.ore < 1.5 ) return `Ore runs out in ${ Math.max( 1, Math.round( colony.stock.ore / - rates.ore * 60 ) ) } min: drive to the ⛏️ <b>quarry</b>, smash rocks fast and bring them to the lander's green ring (or build a ⛏️ digger).`;
	if ( rates.why === 'ore' || colony.stock.ore < 30 ) return 'Drive to the ⛏️ <b>quarry</b>, smash rocks fast, and bring the ore to the lander\'s green ring.';
	if ( rates.why === 'water' ) return 'Your smelter is out of water: build another 🧊 ice drill on the ice.';
	const full = RESOURCES.find( res => ( colony.stock[ res.id ] ?? 0 ) >= rates.store[ res.id ] - 0.5 && ( rates[ res.id ] ?? 0 ) >= 0 && colony.stock[ res.id ] > 0 );
	if ( full ) {

		const store = KINDS.find( kind => ! kind.retired && kind.holds?.[ full.id ] );
		return `Your ${ full.name.toLowerCase() } is full: build a ${ store.icon } <b>${ store.name.toLowerCase() }</b> to hold more.`;

	}
	if ( ! has( 'beacon' ) ) return 'Put up a 📡 <b>beacon</b> near the edge of the light: it lights more ground to build on.';
	if ( ! has( 'digger' ) ) return 'Build a ⛏️ <b>regolith digger</b>: it mines ore while you\'re away.';
	if ( colony.places.filter( place => place.k === 'smelter' ).length < 2 ) return 'A second 🏭 smelter doubles your steel (it needs the power and water for it).';
	const level = levelOf( colony );
	if ( level.n >= 2 ) {

		if ( ! has( 'habitat' ) ) return 'You\'re an Outpost: build a 🏠 <b>habitat</b>. Supply ships bring colonists, and each pays $24/h employed or $12/h between jobs.';
		if ( ! has( 'electrolyser' ) ) return 'Colonists breathe: build a 🫧 <b>oxygen plant</b> (it needs water and 2 crew).';
		if ( ! has( 'greenhouse' ) ) return 'Colonists eat: build a 🥬 <b>greenhouse</b>.';
		if ( rates.oxygen < 0 && colony.stock.oxygen < 30 ) return 'Oxygen is running low: another 🫧 oxygen plant, or more 🧊 water for it.';
		if ( rates.food < 0 && colony.stock.food < 30 ) return 'Food is running low: another 🥬 greenhouse.';
		if ( rates.crew < 1 ) return `Your plants need more crew (at ${ Math.round( rates.crew * 100 ) }%): another 🏠 habitat brings more colonists.`;
		if ( ( colony.orders ?? 0 ) < 1 ) return 'Fill one of <b>Earth\'s orders</b> (📋) for more than the market pays.';

	}

	if ( ! has( 'reactor' ) ) return 'Save up for a ☢️ <b>fission reactor</b>: power no dust storm can cut.';
	if ( level.n >= 6 ) {

		if ( ! has( 'lab' ) ) return 'You\'re a Settlement: build a 🔬 <b>research lab</b> (it needs 3 crew) and open the research tree (🔬 Grow).';
		if ( ! colony.techs?.length ) return colony.stock.science >= 40 ? 'Research your first upgrade: open <b>🔬 Grow</b>.' : 'Your lab is making research points: spend them in <b>🔬 Grow</b>.';
		if ( ! colony.techs.includes( 'sabatier' ) ) return 'Research the <b>Sabatier process</b> for rocket fuel: the outposts and spaceport need it.';

	}

	if ( level.n >= 4 && ! colony.outposts?.polar ) return 'Set up the 🧊 <b>polar ice camp</b> (🔬 Grow, Outposts): water by the cargo load.';
	if ( level.n >= 6 && ! colony.outposts?.canyon ) return 'Set up the 🏜️ <b>canyon mine</b> in Valles Marineris: ore and 💎 rare metals.';
	if ( level.n >= 11 && ! has( 'spaceport' ) ) return 'Build the 🚀 <b>spaceport</b>: launch rare metals to Earth for coins for your garage.';
	if ( level.n >= 12 && ! has( 'terraformer' ) ) return 'Research <b>atmosphere engineering</b> and build 🌍 terraformers: every colony warms the same Mars.';
	if ( level.n >= 12 && colony.stock.terra >= 1 ) return 'Release your 🌍 terraforming gas (🔬 Grow) into the sky everyone shares.';
	if ( level.n >= 3 && colony.places.every( place => ( place.mk ?? 1 ) < 2 ) ) return 'Click a building to <b>upgrade</b> it to Mk 2: it makes half as much again (and so does everything it does).';
	return level.next ? `Keep building: ${ Math.ceil( level.next.from - level.spent ).toLocaleString( 'en-US' ) } more spent makes it a ${ level.next.icon } ${ level.next.name }.` : 'You\'re the Capital of Mars. Keep terraforming: the whole planet changes as the meter fills.';

}

// How long `ms` is, in words: "2 h 10 min", "25 min".
export function waitText( ms ) {

	const min = Math.max( 1, Math.ceil( ms / 60000 ) );
	return min >= 60 ? `${ Math.floor( min / 60 ) } h${ min % 60 ? ` ${ min % 60 } min` : '' }` : `${ min } min`;

}

// Where each thing comes from, in words, for a store's explainer (sourcesInfo).
const GET = {
	cash: 'Sell steel, water or ore to Earth (💵 Market), fill Earth\'s orders (📋), and from Outpost on, each colonist pays $24/h employed or $12/h between jobs.',
	steel: 'A 🏭 smelter turns ore and water into steel. Every building costs steel, so keep some: don\'t sell it all.',
	ore: 'Drive into the rocks at the ⛏️ quarry fast to smash them, then bring the ore to your lander\'s green ring. A ⛏️ regolith digger mines a little by itself.',
	water: '🧊 Ice drills make it, only on the pale ice cells.',
	oxygen: '🫧 Oxygen plants split water into it. Colonists breathe it.',
	food: '🥬 Greenhouses grow it from water. Colonists eat it.',
	fuel: '⛽ Methane stills and plants make it from water.',
	glass: 'Glassworks melt ore into glass.',
	parts: 'Parts workshops machine steel.',
	plastics: 'Plastics plants use methane and water.',
	electronics: 'Fabs combine parts, plastics and imported chips.',
	chips: 'Import chips from Earth in Market.',
	seeds: 'Import seeds in Market for 8 extra food per seed.',
	metals: 'The 🏜️ canyon mine outpost digs them.',
	science: '🔬 Research labs make research points.',
	terra: '🌍 Terraformers make it.',
};

// Who a flow's from, in words.
const sourceName = id => id === 'people' ? '👩‍🚀 Colonists' : `${ kindOf( id )?.icon ?? '' } ${ kindOf( id )?.name ?? id }`;
export const rateText = n => Math.abs( n ) >= 60
	? `${ n > 0 ? '+' : '' }${ Math.round( n * 100 / 60 ) / 100 }/min`
	: `${ n > 0 ? '+' : '' }${ Math.round( n * 10 ) / 10 }/h`;

// A store's explainer (a store's chip tapped): what it is, what's making and using it an hour now,
// and how to get more. `res`: a resource's id or 'cash'.
export function sourcesInfo( colony, res, breakdown = null ) {

	if ( res === 'cargo' ) return [ element( 'b', '', `🚚 ${ loadNow() } / ${ truckNow() } cargo units on board` ),
		element( 'p', '', 'Smash rocks to fill the truck. Slow down inside the green HQ ring to unload. Find more mining sites in Grow.' ) ];
	if ( res === 'people' ) {

		const minutes = Math.ceil( ( nextShip( nowMs() ) - nowMs() ) / 60000 );
		return [ element( 'b', '', `👩‍🚀 ${ Math.floor( colony.people ) } of ${ homesOf( colony ) } homes filled` ),
			element( 'p', '', `Ships bring colonists to free homes. Next ship in ${ minutes } min. Each colonist pays $24/h employed or $12/h between jobs and uses food and oxygen. Shortages make them leave.` ) ];

	}

	if ( res === 'goods' ) {

		const all = flowsOf( colony, nowMs() ).flows;
		return shown( colony ).filter( one => one.goods ).flatMap( one => sourcesInfo( colony, one.id, all ) );

	}
	const info = res === 'cash' ? { icon: '💵', name: 'Mars dollars' } : [ ...RESOURCES, { id: 'science', icon: '🔬', name: 'Research' }, { id: 'terra', icon: '🌍', name: 'Terraforming gas' } ].find( one => one.id === res );
	const flows = res === 'power' ? {} : ( breakdown ?? flowsOf( colony, nowMs() ).flows )[ res ] ?? {};
	if ( res === 'power' ) powerOf( colony, nowMs(), undefined, flows );
	const lines = Object.entries( flows ).filter( ( [ , n ] ) => Math.abs( n ) >= 0.05 ).sort( ( a, b ) => b[ 1 ] - a[ 1 ] );
	const list = element( 'ul', 'cv-flows' );
	for ( const [ from, n ] of lines ) {

		const count = from === 'people' ? Math.floor( colony.people ?? 0 ) : colony.places.filter( place => place.k === from ).length;
		const row = element( 'li', n > 0 ? 'in' : 'out' );
		row.append( element( 'span', '', `${ from === 'hq' ? 'HQ' : sourceName( from ) }${ count > 1 ? ` ×${ count }` : '' }` ), element( 'b', '', res === 'power' ? `${ n > 0 ? '+' : '' }${ Math.round( n * 10 ) / 10 }` : rateText( n ) ) );
		list.append( row );

	}

	if ( res === 'power' ) return [ element( 'b', '', '⚡ Power supply and demand' ), list ];
	const have = Math.floor( colony.stock[ res ] ?? 0 );
	const out = [ element( 'b', '', `${ info?.icon ?? '' } ${ info?.name ?? res }: ${ res === 'cash' ? `$${ have }` : have }` ) ];
	out.push( lines.length ? list : element( 'p', 'cv-none', 'Nothing is making or using it right now.' ) );
	out.push( element( 'p', '', GET[ res ] ?? '' ) );
	return out;

}

// What's holding a building back now, in words, or null when it's running flat out.
const HELD = {
	power: share => `Slowed: not enough ⚡ power (everything's at ${ Math.round( share * 100 ) }%). Build 🔆 solar arrays.`,
	crew: () => 'Slowed: short of crew. Build 🏠 habitats so ships bring more colonists.',
	full: () => 'Stopped: that store is full. Build a 📦 storage depot, or sell some (💵).',
};

function effectText( effects ) {

	return [ ...new Set( effects.map( ( [ n, label ] ) => `${ n > 0 ? '+' : '' }${ n }% ${ label }` ) ) ].join( ' · ' );

}

export function cellPreview( colony, k, x, y, block ) {

	const effects = block ? [] : placementEffects( colony, { k, x, y } );
	const look = block ? 'bad' : effects.some( ( [ n ] ) => n < 0 ) ? 'warn' : 'ok';
	if ( block === 'zone' ) {

		const here = ZONES[ zoneAt( colony, x, y ) ].name;
		const allowed = Object.values( ZONES ).filter( zone => zone.kinds.includes( k ) ).map( zone => zone.name );
		return { look, text: here + ' · needs ' + allowed.join( ' or ' ) + ' or unzoned' };

	}
	return { look, text: block ? why( block ) : effectText( effects ) };

}

export function showPreview( line, { look, text }, touch ) {

	line.style.color = { bad: '#ff9595', warn: '#ffc164', ok: '#8affad' }[ look ];
	line.textContent = [ text, touch && look !== 'bad' ? 'Tap again to build' : '' ].filter( Boolean ).join( ' · ' );

}

// A building's status now: [ a line on what it's doing, a line on what's holding it back or null ].
export function placeStatus( colony, place ) {

	const kind = kindOf( place.k );
	const { flows, limits, running } = flowsOf( colony, nowMs() );
	const share = ratesOf( colony, nowMs() ).power.share;
	const same = colony.places.filter( one => one.k === place.k ).length;
	const icon = id => [ ...RESOURCES, { id: 'science', icon: '🔬' }, { id: 'terra', icon: '🌍' } ].find( one => one.id === id )?.icon ?? id;
	const parts = Object.entries( flows ).map( ( [ res, from ] ) => [ res, from[ place.k ] ] ).filter( ( [ , n ] ) => n && Math.abs( n ) >= 0.05 );
	let now;
	if ( kind.solar ) now = `All arrays make ⚡ ${ ratesOf( colony, nowMs() ).power.solar.toFixed( 1 ) } power.`;
	else if ( kind.power ) now = `Making ⚡ ${ kind.power } power.`;
	else if ( kind.store ) now = `Every store holds ${ kind.store } more.`;
	else if ( kind.holds ) now = `Holds ${ Object.entries( kind.holds ).map( ( [ res, n ] ) => `${ n } ${ RESOURCES.find( one => one.id === res )?.name.toLowerCase() ?? res }` ).join( ', ' ) } more (${ Object.keys( kind.holds ).slice( 0, 2 ).map( res => `${ RESOURCES.find( one => one.id === res )?.icon } ${ ratesOf( colony, nowMs() ).store[ res ] }` ).join( ', ' ) } now).`;
	else if ( kind.homes ) now = `${ Math.floor( colony.people ?? 0 ) } colonists live in your ${ homesOf( colony ) } homes.`;
	else now = parts.length ? `Now${ same > 1 ? ` (all ${ same })` : '' }: ${ parts.map( ( [ res, n ] ) => `${ icon( res ) } ${ rateText( n ) }` ).join( ' · ' ) }` : 'Not making anything right now.';
	const limit = limits[ place.k ];
	let held = null;
	if ( limit && HELD[ limit ] ) held = HELD[ limit ]( share );
	else if ( limit ) held = `${ ( running[ place.k ] ?? 0 ) < 0.02 ? 'Stopped' : 'Slowed' }: out of ${ icon( limit ) } ${ limit }. ${ GET[ limit ] ?? '' }`;
	return [ [ now, effectText( effectsOf( colony, place ) ) ].filter( Boolean ).join( ' ' ), held ];

}

// The stores shown: those open at the colony's level, or with something in.
export const shown = colony => RESOURCES.filter( res => ! res.from || levelOf( colony ).n >= res.from || colony.stock[ res.id ] >= 1 );

// A building not open yet at the colony's level: the level's name it opens at, or null.
// An open plot's card (the plan, 2026-12-19; Tom: "it doesn't tell you how much they make when
// you're dropping it down... oh, your solar panel, it's giving you this much more power"): what
// goes here and where, what it will make with the place's bonus and its neighbours', what the
// neighbours still to come will add, and the button to build it (`block`: why not, or null).
export function plotInfo( colony, plot, block, doBuild ) {

	const kind = kindOf( plot.k ), place = districtOf( plot.d );
	const { now, later } = plotEffects( colony, plot );
	const factor = 1 + now.reduce( ( sum, [ percent ] ) => sum + percent, 0 ) / 100;
	const icon = id => [ ...RESOURCES, ...POINTS ].find( res => res.id === id )?.icon ?? '';
	const each = n => n / 60 >= 10 ? Math.round( n / 60 ) : Math.round( n / 6 ) / 10;
	const gets = [];
	if ( kind.power ) gets.push( `⚡ +${ Math.round( kind.power * factor * 10 ) / 10 } power` );
	for ( const [ res, n ] of Object.entries( kind.makes ?? {} ) ) gets.push( `${ icon( res ) } +${ each( n * factor ) }/min` );
	if ( kind.homes ) gets.push( `👩‍🚀 homes for ${ kind.homes }` );
	for ( const [ res, n ] of Object.entries( kind.holds ?? {} ) ) gets.push( `${ icon( res ) } holds ${ n } more` );
	if ( kind.light ) gets.push( '💡 lights the ground round it' );
	const uses = [ ...Object.entries( kind.takes ?? {} ).map( ( [ res, n ] ) => `${ icon( res ) } ${ each( n ) }/min` ), ...kind.use ? [ `⚡ ${ kind.use }` ] : [], ...kind.crew ? [ `👩‍🚀 ${ kind.crew } crew` ] : [] ];
	const head = element( 'div', 'plot-head' );
	head.append( element( 'b', '', `${ kind.icon } ${ kind.name }` ), element( 'span', 'plot-place', `${ place.icon } ${ place.name }` ) );
	const out = [ head, element( 'p', 'plot-where', place.does + '.' ) ];
	const makes = element( 'p', 'plot-makes', gets.join( ' · ' ) || kind.does );
	out.push( makes );
	if ( uses.length ) out.push( element( 'p', 'plot-uses', 'Uses ' + uses.join( ' · ' ) ) );
	const sign = n => ( n > 0 ? '+' : '' ) + n + '%';
	// (Three arrays to come next door, each adding the same: one line.)
	const merged = [];
	for ( const [ percent, what, k ] of later ) {

		const same = merged.find( one => one[ 0 ] === percent && one[ 1 ] === what && one[ 2 ] === k );
		if ( same ) same[ 3 ] ++;
		else merged.push( [ percent, what, k, 1 ] );

	}
	const lines = [ ...now.map( ( [ percent, what ] ) => element( 'li', percent < 0 ? 'down' : 'up', `${ sign( percent ) } ${ what }` ) ),
		...merged.map( ( [ percent, what, k, n ] ) => element( 'li', 'later', n > 1
			? `${ sign( percent ) } each ${ what }: ${ n } more ${ kindOf( k ).name.toLowerCase() }s to come next door`
			: `${ sign( percent ) } ${ what }, once the ${ kindOf( k ).name.toLowerCase() } next door is built` ) ) ];
	if ( lines.length ) {

		const list = element( 'ul', 'plot-bonus' );
		list.append( ...lines );
		out.push( list );

	}
	const button = element( 'button', 'primary plot-build', `Build · ${ costText( kind.cost ) }` );
	button.type = 'button';
	button.disabled = !! block;
	button.addEventListener( 'click', doBuild );
	out.push( button );
	if ( block ) out.push( element( 'p', 'cv-held', why( block, kind ) ) );
	return out;

}

export function lockedAt( colony, kind ) {

	if ( kind.friendship > ( colony.friendship ?? 0 ) ) return '🤝 30 friendship';
	if ( kind.level && levelOf( colony ).n < kind.level ) {

		const at = LEVELS.find( level => level.n === kind.level );
		return `${ at.icon } ${ at.name }`;

	}

	if ( kind.tech && ! ( colony?.techs ?? [] ).includes( kind.tech ) ) return `🔬 ${ TECHS.find( tech => tech.id === kind.tech ).name }`;
	const missing = missingBuilding( colony, kind.id );
	return missing ? why( 'needs-' + missing ) : null;

}

// A building's name, what it does, its Mk and a button to upgrade it (doUpgrade()), for the info box.
export function placeInfo( colony, place, doUpgrade ) {

	const kind = kindOf( place.k );
	const mk = place.mk ?? 1;
	const out = [ element( 'b', '', `${ kind.icon } ${ kind.name }${ mk > 1 ? ` · Mk ${ mk }` : '' }` ), element( 'p', '', `${ kind.does }${ mk > 1 ? ` (Mk ${ mk }: all ×${ MKS[ mk - 1 ].times })` : '' }.` ) ];
	if ( kind.crew ) out.push( element( 'b', '', jobText( colony, place ) ) );
	// What it's doing now, and what's holding it back (Tom, 2026-12-18: "if you could click the thing
	// to figure out what it is").
	const [ now, held ] = placeStatus( colony, place );
	out.push( element( 'p', 'cv-now', now ) );
	if ( held ) out.push( element( 'p', 'cv-held', held ) );
	const cost = upgradeCost( place.k, mk );
	if ( cost ) {

		const next = MKS[ mk ];
		const open = levelOf( colony ).n >= next.level;
		const button = element( 'button', 'upgrade', open ? `⬆️ Mk ${ mk + 1 }: ×${ next.times } · ${ costText( cost ) }` : `⬆️ Mk ${ mk + 1 } opens at ${ LEVELS[ next.level - 1 ].icon } ${ LEVELS[ next.level - 1 ].name }` );
		button.type = 'button';
		button.disabled = ! open || ! affords( colony, cost );
		button.addEventListener( 'click', doUpgrade );
		out.push( button );

	}

	return out;

}

// A chapter 3 to 5 step (colony-grow.js's run): 'research' a tech, 'land', 'outpost' or 'cargo' an
// outpost, 'export' metals, 'terraform'.
export function growStep( player, what, arg ) {

	return {
		research: () => research( player, arg ),
		land: () => buyLand( player ),
		outpost: () => growOutpost( player, arg ),
		cargo: () => sendCargo( player, arg ),
		export: () => exportMetals( player, arg ),
		terraform: () => terraform( player ),
	}[ what ]();

}

export function why( reason, kind = null ) {

	if ( reason?.startsWith( 'needs-' ) ) {

		const name = kindOf( reason.slice( 6 ) ).name.toLowerCase();
		return `Needs ${ /^[aeiou]/.test( name ) ? 'an' : 'a' } ${ name }`;

	}

	return {
		zone: 'Wrong zone. Erase it or choose a matching cell.',
		plan: 'The plan has something else for that spot. Tap one of the ringed plots.',
		far: 'That place hasn\'t been explored yet. Drive out to its flag first.',
		gone: 'Too late: that\'s over.',
		radiation: 'Leave one cell between reactors and habitats.',
		cost: kind ? `Not enough for a ${ kind.name.toLowerCase() } yet: it needs ${ costText( kind.cost ) }.${ ( colonyNow()?.stock.cash ?? 0 ) < ( kind.cost.cash ?? 0 ) ? ' Sell some steel to Earth for Mars dollars.' : '' }` : 'Not enough to build that yet.',
		short: 'Not that much in store.',
		level: kind ? `The ${ kind.name.toLowerCase() } opens when your colony is a ${ lockedAt( { spent: 0 }, kind ) ?? 'bigger colony' }.` : 'Your colony has to grow first.',
		tech: kind?.tech ? `Research ${ TECHS.find( tech => tech.id === kind.tech ).name } first (🔬 Grow).` : 'Research it first.',
		gone: 'That order\'s gone: Earth has new ones.',
		done: 'You\'ve filled that one already.',
		ice: 'Ice drills go on the ice: the pale patches.',
		vein: 'Diggers go on an ore vein: the dark rusty patches.',
		deposit: 'Keep the ice and ore for drills and diggers: build next to it.',
		dark: 'Too far out: you can only build on lit ground. Put up a 📡 beacon near the edge of the light to reach further.',
		retired: 'No new ones: build a store for each thing instead.',
		taken: 'Something\'s built there already.',
		hq: 'That\'s your lander.',
		grid: 'Too far from the colony.',
		nickname: 'Pick a nickname to build: your colony is kept with it.',
		offline: 'Couldn\'t reach the game just now. Try again.',
		slow: 'Too many at once: try again in a minute.',
		busy: 'That changed just now: try again.',
		none: 'Nothing there to take down.',
		...growWhy,
	}[ reason ] ?? 'Couldn\'t do that just now.';

}

// The Mini games card in Account & settings: the colony's level, stores and next step, and buttons.
export function renderColonySummary( root, { colony, plan, go } ) {

	root.replaceChildren();
	const level = levelOf( colony );
	const head = element( 'div', 'base-level-row' );
	head.append( element( 'span', 'base-badge', `${ level.icon } ${ level.name }` ), element( 'span', 'small muted', colony ? `${ colony.places.length } building${ colony.places.length === 1 ? '' : 's' }` : 'Not landed yet' ) );
	root.append( head );
	if ( colony ) {

		const rates = ratesOf( colony, nowMs() );
		root.append( element( 'p', 'small', `💵 $${ Math.floor( colony.stock.cash ) }   ${ homesOf( colony ) ? `👩‍🚀 ${ Math.floor( colony.people ) }   ` : '' }` + shown( colony ).map( res => `${ res.icon } ${ Math.floor( colony.stock[ res.id ] ) }` ).join( '   ' ) + `   ⚡ ${ Math.round( rates.power.made ) }/${ rates.power.used }` ) );
		const next = element( 'p', 'small base-next' );
		next.innerHTML = `Next: ${ nextStep( colony, rates ) }`;
		root.append( next );

	} else root.append( element( 'p', 'small', `Land on a plain by Jezero crater on ${ COLONY.world === 'mars' ? 'Mars' : COLONY.world }, place your own buildings, smash rocks for ore and grow a colony that works while you're away.` ) );

	const buttons = element( 'div', 'base-buttons' );
	const there = element( 'button', 'primary', '🔴 Go to my colony' );
	const open = element( 'button', '', '🏗️ Plan it' );
	there.type = open.type = 'button';
	there.addEventListener( 'click', go );
	open.addEventListener( 'click', plan );
	buttons.append( there, open );
	root.append( buttons );

}

// What a sale says: "Sold 20 🔩 steel for $120."
export function sold_( res, result ) {

	const one = RESOURCES.find( r => r.id === res );
	return `Sold ${ result.sold } ${ one.icon } ${ one.name.toLowerCase() } to Earth for $${ result.got }.`;

}

// Earth's orders ({ nodes, refresh( colony ) }): what each wants, pays and how long it's open, and a
// button to fill it. fillOne( order ) fills.
export function ordersBoard( fillOne ) {

	const box = element( 'div', 'orders' );
	let period = '';
	const draw = colony => {

		const level = levelOf( colony ).n;
		const now = nowMs();
		const orders = level >= ORDER_LEVEL ? ordersAt( now, level ) : [];
		const key = JSON.stringify( [ level >= ORDER_LEVEL, orders.map( one => one.id ), colony?.filled ] );
		if ( key !== period ) {

			period = key;
			if ( level < ORDER_LEVEL ) {

				box.replaceChildren( element( 'b', 'market-head', '📋 Orders from Earth' ), element( 'p', 'muted', `Earth starts ordering once your colony is a ⛺ Outpost (${ LEVELS[ 1 ].from } spent on buildings).` ) );
				return;

			}

			box.replaceChildren( element( 'b', 'market-head', '📋 Orders from Earth' ), ...orders.map( order => {

				const res = RESOURCES.find( one => one.id === order.res );
				const row = element( 'div', 'market-row order' );
				row.dataset.id = order.id;
				const button = element( 'button', 'sell', colony.filled?.includes( order.id ) ? '✓ Sent' : `Send · $${ order.pay }` );
				button.type = 'button';
				button.addEventListener( 'click', () => fillOne( order ) );
				row.append( element( 'span', 'what', `${ res.icon } ${ order.n } ${ res.name.toLowerCase() }` ), button );
				return row;

			} ), element( 'p', 'small muted when', '' ) );

		}

		for ( const row of box.querySelectorAll( '.order' ) ) {

			const order = orders.find( one => one.id === row.dataset.id );
			const button = row.querySelector( 'button' );
			button.disabled = ! order || colony.filled?.includes( order.id ) || Math.floor( colony.stock[ order.res ] + 1e-6 ) < order.n;

		}

		const when = box.querySelector( '.when' );
		if ( when && orders[ 0 ] ) {

			const mins = Math.max( 0, Math.round( ( orders[ 0 ].until - now ) / 60000 ) );
			when.textContent = `New orders in ${ mins >= 60 ? `${ Math.floor( mins / 60 ) } h ${ mins % 60 } min` : `${ mins } min` }. They pay 80% over the market.`;

		}

	};
	return { nodes: [ box ], refresh: draw };

}

// The market: each store's price on Earth and buttons to sell 10 or all of it ({ nodes, refresh(
// colony ) }, refreshed in place, so a button is never swapped out from under a tap). sellSome(
// [ res, n ] ) sells; colonyNow() is the colony when a button's pressed.
export function market( colonyNow, sellSome, tab = {} ) {

	const have = ( colony, res ) => Math.floor( ( colony?.stock[ res.id ] ?? 0 ) + 1e-6 );
	const tabs = element( 'div', 'market-head' );
	const sellTab = element( 'button', 'sell', 'Sell to Earth' );
	const buyTab = element( 'button', 'sell', 'Import from Earth' );
	tabs.append( sellTab, buyTab );
	const sales = element( 'div' ), imports = element( 'div' );
	const summary = element( 'p', 'muted' );
	imports.append( summary );
	function select( buying ) {

		tab.buying = buying;
		sales.hidden = sellTab.disabled = buying;
		imports.hidden = buyTab.disabled = ! buying;

	}
	sellTab.onclick = () => select( false );
	buyTab.onclick = () => select( true );
	select( tab.buying ?? false );
	const supplies = RESOURCES.filter( res => IMPORTS[ res.id ] ).map( res => {

		const row = element( 'div', 'market-row' );
		const label = element( 'span', 'what' );
		row.append( label, element( 'span', 'price', `$${ IMPORTS[ res.id ] } each` ) );
		const buttons = [ 1, 5 ].map( qty => {

			const button = element( 'button', 'sell', `Buy ${ qty }` );
			button.onclick = () => sellSome( [ res.id, qty ], true );
			row.append( button );
			return { qty, button };

		} );
		imports.append( row );
		return { res, label, buttons };

	} );
	const rows = RESOURCES.filter( res => PRICES[ res.id ] ).map( res => {

		const row = element( 'div', 'market-row' );
		row.dataset.res = res.id;
		const ten = element( 'button', 'sell', 'Sell 10' ), all = element( 'button', 'sell', 'Sell all' );
		ten.type = all.type = 'button';
		ten.addEventListener( 'click', () => sellSome( [ res.id, 10 ] ) );
		all.addEventListener( 'click', () => {

			const n = have( colonyNow(), res );
			if ( n >= 1 ) sellSome( [ res.id, n ] );

		} );
		row.append( element( 'span', 'what', `${ res.icon } ${ res.name } ` ), element( 'span', 'price', `$${ PRICES[ res.id ] } each` ), ten, all );
		return { res, row, ten, all };

	} );
	sales.append( ...rows.map( one => one.row ) );
	return {
		nodes: [ tabs, sales, imports ],
		refresh( colony ) {

			const open = new Set( shown( colony ?? { stock: {}, spent: 0 } ).map( res => res.id ) );
			if ( colony ) {

				const now = nowMs();
				summary.textContent = `Next ship in ${ waitText( nextShip( now ) - now ) } · ${ booked( colony ) }/${ SHIP_CAP } booked. Seeds boost greenhouses. Chips supply electronics fabs.`;
				for ( const { res, label, buttons } of supplies ) {

					const pending = colony.manifest?.[ res.id ] ?? 0;
					const locked = levelOf( colony ).n < res.from;
					label.textContent = `${ res.icon } ${ res.name } · ${ locked ? 'Level ' + res.from : pending + ' booked' }`;
					for ( const { qty, button } of buttons ) button.disabled = locked || booked( colony ) + qty > SHIP_CAP || colony.stock.cash < qty * IMPORTS[ res.id ] || colony.stock[ res.id ] + pending + qty > storeOf( colony )[ res.id ];

				}

			}
			for ( const { res, row, ten, all } of rows ) {

				row.hidden = ! open.has( res.id );

				const n = have( colony, res );
				ten.disabled = n < 10;
				all.disabled = n < 1;
				all.textContent = `Sell all ${ n }`;
				ten.title = `$${ 10 * PRICES[ res.id ] }`;
				all.title = n ? `$${ n * PRICES[ res.id ] }` : 'Nothing to sell';

			}

		},
	};

}

function element( tag, className = '', text = '' ) {

	const node = document.createElement( tag );
	if ( className ) node.className = className;
	if ( text ) node.textContent = text;
	return node;

}
