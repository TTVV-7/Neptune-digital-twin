// Highway Heist's jobs, cars and upgrades (heist/highway/): plain data and the sums on it, no drawing.
// The highways are made up in the spirit of the real ones between those places, and much shorter.

// lanes: your side's; oncoming: the other side's, with a barrier between when `split`, a painted line when
// not; left: they drive on the left there; bends: how far the road swings (m); traffic: cars a lane every
// 100 m; trucks: how many of them are big; heat: how hard the police try (1 to 5); wet: rain, less grip;
// things: how many of each there are on the way (roadblocks, spikes, roadworks, ramps, oil); long: metres;
// pay: what the haul's worth.
export const JOBS = [
	{ id: 'vegas', from: 'Los Angeles', to: 'Las Vegas', road: 'I-15', haul: 'Casino chips', land: 'desert', hour: 'day', lanes: 3, oncoming: 3, split: true, bends: 16, traffic: 1.15, trucks: 0.2, heat: 1, long: 3000, pay: 2500, things: { block: 1, spikes: 1, works: 3, ramp: 2, oil: 1 } },
	{ id: 'keywest', from: 'Miami', to: 'Key West', road: 'US-1', haul: 'A yacht\'s silver', land: 'sea', hour: 'day', lanes: 2, oncoming: 2, bends: 18, traffic: 0.85, trucks: 0.15, heat: 2, long: 3400, pay: 4000, things: { block: 1, spikes: 1, works: 2, ramp: 2, oil: 2 } },
	{ id: 'whistler', from: 'Vancouver', to: 'Whistler', road: 'Highway 99', haul: 'Gallery paintings', land: 'forest', hour: 'day', lanes: 2, oncoming: 1, bends: 40, traffic: 0.9, trucks: 0.28, heat: 2, wet: true, long: 3600, pay: 6500, things: { block: 2, spikes: 1, works: 2, ramp: 2, oil: 2 } },
	{ id: 'nice', from: 'Paris', to: 'Nice', road: 'A6', haul: 'A jeweller\'s window', land: 'farm', hour: 'dusk', lanes: 3, oncoming: 3, split: true, bends: 26, traffic: 1.15, trucks: 0.25, heat: 3, long: 4000, pay: 9500, things: { block: 2, spikes: 2, works: 4, ramp: 3, oil: 2 } },
	{ id: 'osaka', from: 'Tokyo', to: 'Osaka', road: 'E1', haul: 'Prototype chips', land: 'city', hour: 'night', lanes: 3, oncoming: 3, split: true, left: true, bends: 26, traffic: 1.35, trucks: 0.22, heat: 3, long: 4200, pay: 14000, things: { block: 2, spikes: 2, works: 4, ramp: 3, oil: 3 } },
	{ id: 'innsbruck', from: 'Munich', to: 'Innsbruck', road: 'A8', haul: 'Bearer bonds', land: 'snow', hour: 'day', lanes: 2, oncoming: 2, bends: 38, traffic: 1.05, trucks: 0.3, heat: 4, wet: true, long: 4500, pay: 21000, things: { block: 3, spikes: 3, works: 3, ramp: 3, oil: 3 } },
	{ id: 'boston', from: 'New York', to: 'Boston', road: 'I-95', haul: 'The federal reserve van', land: 'city', hour: 'dusk', lanes: 3, oncoming: 3, split: true, bends: 30, traffic: 1.5, trucks: 0.3, heat: 4, long: 4800, pay: 32000, things: { block: 3, spikes: 3, works: 5, ramp: 4, oil: 3 } },
	{ id: 'abudhabi', from: 'Dubai', to: 'Abu Dhabi', road: 'E11', haul: 'Forty gold bars', land: 'desert', hour: 'night', lanes: 4, oncoming: 0, split: true, bends: 26, traffic: 1.5, trucks: 0.22, heat: 5, long: 5400, pay: 50000, things: { block: 4, spikes: 4, works: 5, ramp: 4, oil: 4 } },
	// (Made for a car with a crew and something bolted under it.)
	{ id: 'detroit', from: 'Chicago', to: 'Detroit', road: 'I-94', haul: 'The whole vault', land: 'city', hour: 'night', lanes: 3, oncoming: 3, split: true, bends: 34, traffic: 1.6, trucks: 0.34, heat: 5, wet: true, long: 6400, pay: 75000, things: { block: 8, spikes: 6, works: 5, ramp: 3, oil: 4 } },
];
export const jobOf = id => JOBS.find( job => job.id === id ) ?? JOBS[ 0 ];
// A job done before pays this much of its haul.
export const AGAIN = 0.6;

// top: m/s; push: how quickly it gets there; body: what it can take; grip; boot: what it carries, of the haul; m: weight; seat: how
// far up from its middle the crew sit (m).
export const CARS = [
	{ id: 'banger', name: 'Old Banger', price: 0, line: 'It was somebody\'s aunt\'s.', top: 40, push: 9, body: 100, grip: 1, boot: 1, m: 1.1, l: 4.3, wide: 1.9 },
	{ id: 'estate', name: 'Long Estate', price: 12000, line: 'Room for more in the back.', top: 41, push: 9, body: 125, grip: 0.95, boot: 1.4, m: 1.4, l: 5, wide: 2 },
	{ id: 'muscle', name: 'Red Stripe', price: 32000, line: 'The one from Hometown Heist.', top: 46, push: 12, body: 130, grip: 1.05, boot: 1.4, m: 1.35, l: 4.6, wide: 2.05 },
	{ id: 'wedge', name: 'The Wedge', price: 80000, line: 'Low, loud and in a hurry.', top: 52, push: 15, body: 120, grip: 1.25, boot: 1.6, m: 1.2, l: 4.5, wide: 2.05 },
	{ id: 'tank', name: 'Bank Van', price: 150000, line: 'They won\'t miss it. Yes they will.', top: 46, push: 12, body: 220, grip: 1, boot: 2.2, seat: 0.95, m: 2.6, l: 5.6, wide: 2.3 },
];
export const carOf = id => CARS.find( car => car.id === id ) ?? CARS[ 0 ];

export const MOST = 5;
export const UPGRADES = [
	{ id: 'engine', name: 'Engine', line: 'Faster, sooner', price: 900 },
	{ id: 'armour', name: 'Armour', line: 'Takes more damage', price: 800 },
	{ id: 'tyres', name: 'Tyres', line: 'Turns quicker, grips in the wet', price: 750 },
	{ id: 'nitro', name: 'Nitro', line: 'A bigger tank', price: 700 },
	{ id: 'ram', name: 'Ram bar', line: 'Hits hurt them, not you', price: 850 },
	{ id: 'boot', name: 'Boot', line: 'Carries more of the haul', price: 1000 },
];
// Who comes along, and what's bolted on. lines: what each level brings, the next one's on its card. The crew
// only help at first; from their second level they lean out of their own side and shoot at the police (GUNS).
export const CREW = [
	{ id: 'dot', name: 'Dot', side: - 1, price: 3500, times: 2.6, lines: [ 'Grabs cash from further off', 'Shoots out of the left', 'Reloads quicker', 'Never misses much' ] },
	{ id: 'mack', name: 'Mack', side: 1, price: 4500, times: 2.6, lines: [ 'Patches the car as you go', 'Shoots out of the right', 'Reloads quicker', 'Brought a bigger one' ] },
];
export const GADGETS = [
	{ id: 'springs', name: 'Springs', price: 6000, times: 2.6, lines: [ 'Jump clean over trouble', 'Higher, and ready sooner', 'Higher, and ready sooner' ] },
	{ id: 'blast', name: 'Shockwave', price: 8000, times: 2.6, lines: [ 'Shoves everyone off you', 'Reaches further, more often', 'Reaches further, more often' ] },
];
const EXTRAS = [ ...UPGRADES, ...CREW, ...GADGETS ];
export const extraOf = id => EXTRAS.find( up => up.id === id );
export const mostOf = id => extraOf( id ).lines?.length ?? MOST;
// How the crew shoot at each level: seconds between shots, what a hit does (a police car has 62), how often it hits.
export const GUNS = [ null, null, { every: 1.1, hit: 12, sure: 0.7 }, { every: 0.75, hit: 13, sure: 0.75 }, { every: 0.55, hit: 17, sure: 0.85 } ];
// The springs: seconds in the air; the shockwave: metres it reaches; both: seconds till the next.
export const SPRINGS = [ null, { air: 0.8, again: 17 }, { air: 0.95, again: 14 }, { air: 1.1, again: 11 } ];
export const BLAST = [ null, { reach: 9, again: 22 }, { reach: 11.5, again: 18 }, { reach: 14, again: 14 } ];
// What the next level of any of them costs, or null when it has them all.
export function priceOf( id, level ) { const up = extraOf( id ); return level >= mostOf( id ) ? null : Math.round( up.price * ( up.times ?? 2.1 ) ** level / 50 ) * 50; }
// The cheapest thing the garage has left to sell: { up, price }, or null.
export function nextBuy( save ) { return EXTRAS.map( up => ( { up, price: priceOf( up.id, save.ups[ up.id ] ?? 0 ) } ) ).filter( u => u.price !== null ).sort( ( a, b ) => a.price - b.price )[ 0 ] ?? null; }

// The car as it drives, with its upgrades: what run.js needs.
export function rigOf( car, ups = {} ) {

	const u = id => Math.max( 0, Math.min( mostOf( id ), ups[ id ] ?? 0 ) );
	return { dot: u( 'dot' ), mack: u( 'mack' ), springs: u( 'springs' ), blast: u( 'blast' ), seat: car.seat ?? 0, car: car.id, l: car.l, wide: car.wide, m: car.m * ( 1 + u( 'ram' ) * 0.12 ), top: car.top + u( 'engine' ) * 2.6, push: car.push + u( 'engine' ) * 1.7, hp: car.body + u( 'armour' ) * 28, side: ( 11.5 + u( 'tyres' ) * 1.3 ) * car.grip, bite: ( 4.6 + u( 'tyres' ) * 0.8 ) * car.grip, tyres: u( 'tyres' ), tank: 1.8 + u( 'nitro' ) * 0.8, ram: u( 'ram' ), boot: car.boot * ( 1 + u( 'boot' ) * 0.15 ) };

}

// What a run brings home. Made it: the haul (as much as the car carries), what was grabbed on the way, and a
// tidy-car bonus. Not made it: the haul's gone, and half of what was grabbed.
export function takeOf( { job, rig, state, before } ) {

	if ( state.over !== 'MADE IT' ) return { haul: 0, grabbed: Math.round( state.cash / 2 ), tidy: 0, total: Math.round( state.cash / 2 ) };
	const haul = Math.round( job.pay * rig.boot * ( before ? AGAIN : 1 ) / 10 ) * 10, tidy = Math.round( haul * 0.25 * Math.max( 0, state.hp / rig.hp ) / 10 ) * 10;
	return { haul, grabbed: state.cash, tidy, total: haul + state.cash + tidy };

}

// --- what's kept in the browser ---

export const freshSave = () => ( { cash: 0, car: 'banger', cars: [ 'banger' ], ups: {}, done: {}, runs: 0, at: 'vegas' } );
export function readSave( text ) {

	const save = freshSave();
	let was = null;
	try { was = JSON.parse( text ); } catch { return save; }
	if ( ! was || typeof was !== 'object' ) return save;
	const whole = ( v, most = 1e9 ) => Number.isFinite( v ) && v > 0 ? Math.min( most, Math.floor( v ) ) : 0;
	save.cash = whole( was.cash ); save.runs = whole( was.runs );
	save.cars = CARS.filter( car => ! car.price || Array.isArray( was.cars ) && was.cars.includes( car.id ) ).map( car => car.id );
	if ( save.cars.includes( was.car ) ) save.car = was.car;
	for ( const { id } of EXTRAS ) save.ups[ id ] = whole( was.ups?.[ id ], mostOf( id ) );
	for ( const { id } of JOBS ) if ( whole( was.done?.[ id ] ) ) save.done[ id ] = whole( was.done[ id ] );
	if ( openJob( save, was.at ) ) save.at = was.at;
	return save;

}
// A job's open once the one before it is done.
export function openJob( save, id ) { const i = JOBS.findIndex( job => job.id === id ); return i === 0 || i > 0 && !! save.done[ JOBS[ i - 1 ].id ]; }
// Buying: each gives whether it went through.
export function buyUpgrade( save, id ) { const price = priceOf( id, save.ups[ id ] ?? 0 ); if ( price === null || save.cash < price ) return false; save.cash -= price; save.ups[ id ] = ( save.ups[ id ] ?? 0 ) + 1; return true; }
export function buyCar( save, id ) { const car = CARS.find( c => c.id === id ); if ( ! car ) return false; if ( ! save.cars.includes( id ) ) { if ( save.cash < car.price ) return false; save.cash -= car.price; save.cars.push( id ); } save.car = id; return true; }
// A run's end, onto the save: its take. seconds: how long it took (a job's best is kept).
export function bank( save, { job, rig, state } ) {

	const take = takeOf( { job, rig, state, before: !! save.done[ job.id ] } );
	save.cash += take.total; save.runs ++;
	if ( state.over === 'MADE IT' ) { const t = Math.max( 1, Math.round( state.time ) ); take.first = ! save.done[ job.id ]; take.best = ! take.first && t < save.done[ job.id ]; save.done[ job.id ] = Math.min( t, save.done[ job.id ] ?? Infinity ); const next = JOBS[ JOBS.indexOf( job ) + 1 ]; if ( take.first && next ) { save.at = next.id; take.next = next; } }
	return take;

}
