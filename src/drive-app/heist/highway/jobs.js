import { hash } from './chance.js';

// Highway Heist's jobs, cars and upgrades (heist/highway/): plain data and the sums on it, no drawing.
// The highways are made up in the spirit of the real ones between those places, and much shorter.

// Every job by where it is and what it's like; how hard it is comes from its place in the list (jobFrom), so
// one can go in anywhere. After the last there's no end of them (jobAt), each a little worse.
// id, from, to, road, haul, land, hour, lanes your way, lanes the other, then: s a barrier between (a painted
// line without), l they drive on the left there, w rain (less grip), f fog (less to see).
const PLACES = `
vegas|Los Angeles|Las Vegas|I-15|Casino chips|desert|day|3|3|s
tahoe|San Francisco|Lake Tahoe|I-80|A ski lodge's safe|forest|day|3|2|s
keywest|Miami|Key West|US-1|A yacht's silver|sea|day|2|2|
brighton|London|Brighton|M23|The pier's takings|farm|day|3|3|sl
whistler|Vancouver|Whistler|Highway 99|Gallery paintings|forest|day|2|1|w
naples|Rome|Naples|A1|A marble bust|farm|day|3|3|s
goldcoast|Brisbane|Gold Coast|M1|A surf king's trophies|sea|dusk|3|3|sl
nice|Paris|Nice|A6|A jeweller's window|farm|dusk|3|3|s
nashville|Memphis|Nashville|I-40|Forty gold records|farm|night|2|2|
banff|Calgary|Banff|Highway 1|Dinosaur bones|snow|day|2|2|s
osaka|Tokyo|Osaka|E1|Prototype chips|city|night|3|3|sl
marrakesh|Casablanca|Marrakesh|A7|A crate of saffron|desert|dusk|2|2|
porto|Lisbon|Porto|A1|A very old port|sea|dusk|3|3|sf
innsbruck|Munich|Innsbruck|A8|Bearer bonds|snow|day|2|2|w
rio|São Paulo|Rio|BR-116|The carnival crown|city|night|3|3|s
edinburgh|Glasgow|Edinburgh|M8|Whisky, sixty years old|farm|day|2|2|slf
phoenix|Tucson|Phoenix|I-10|A bag of turquoise|desert|night|3|3|s
boston|New York|Boston|I-95|The federal reserve van|city|dusk|3|3|s
bergen|Oslo|Bergen|E16|A Viking hoard|snow|night|2|1|
busan|Seoul|Busan|Route 1|A pallet of new phones|city|dusk|4|3|s
goa|Mumbai|Goa|NH 66|A film star's rubies|sea|day|2|2|lw
zurich|Milan|Zurich|A2|A banker's briefcase|forest|dusk|2|2|f
abudhabi|Dubai|Abu Dhabi|E11|Forty gold bars|desert|night|4|0|s
capetown|George|Cape Town|N2|Uncut diamonds|farm|dusk|2|2|l
orlando|Miami|Orlando|The Turnpike|A theme park's Saturday|sea|night|3|3|sw
berlin|Hamburg|Berlin|A24|A stolen masterpiece|forest|night|3|3|s
singapore|Kuala Lumpur|Singapore|E2|A tower's worth of cash|city|dusk|3|3|slw
detroit|Chicago|Detroit|I-94|The whole vault|city|night|3|3|sw
alice|Darwin|Alice Springs|Stuart Highway|A tonne of opal|desert|dusk|2|1|l
geneva|Lyon|Geneva|A42|Watches, all ticking|snow|day|2|2|sf
cusco|Lima|Cusco|Route 26|An idol, probably cursed|forest|day|2|2|w
cairo|Alexandria|Cairo|The Desert Road|A pharaoh's mask|desert|night|4|3|s
anchorage|Fairbanks|Anchorage|Parks Highway|A gold miner's teeth|snow|night|2|1|w
barcelona|Valencia|Barcelona|AP-7|A football club's cups|sea|dusk|3|3|s
istanbul|Ankara|Istanbul|O-4|A sultan's emeralds|city|day|4|3|sf
taipei|Kaohsiung|Taipei|Freeway 1|A chip factory's secrets|city|night|3|3|sw
mexicocity|Acapulco|Mexico City|95D|A silver mine's month|forest|dusk|2|2|w
denver|Salt Lake City|Denver|I-70|The mint's new plates|snow|dusk|3|3|sf
shanghai|Nanjing|Shanghai|G42|A jade dragon|city|night|4|3|s
washington|New York|Washington|I-95|The gold reserve|city|night|3|3|sw
`.trim().split( '\n' ).map( line => { const [ id, from, to, road, haul, land, hour, lanes, oncoming, more ] = line.split( '|' ); return { id, from, to, road, haul, land, hour, lanes: + lanes, oncoming: + oncoming, split: more.includes( 's' ), left: more.includes( 'l' ), wet: more.includes( 'w' ), fog: more.includes( 'f' ) }; } );
// Who the police send, besides the ordinary car that leans on you, and from which job (from 0). trap: parked on
// the shoulder till you go by; bike: up the shoulder and between the lanes, shooting; gun: somebody through
// the roof with a big one; sly: gets in front and stamps on the brakes; head: the wrong way up the road at you.
export const POLICE = [ { id: 'trap', from: 1 }, { id: 'bike', from: 2 }, { id: 'gun', from: 4 }, { id: 'sly', from: 6 }, { id: 'head', from: 8 } ];
// How hard the nth is (from 0). traffic: cars a lane every 100 m; trucks: how many of them are big; bends: how
// far the road swings (m); heat: how hard the police try (1 to 5); tough: what a knock takes off a car (yours and theirs), how much the police
// can take, and how many of them come; rivals: how many hijackers come after the haul at once; things: how many of each are on the way
// (roadblocks, spikes, roadworks, ramps, oil); stalls: metres between what's broken down on the shoulder; long: metres; pay: what the haul's worth; par: the seconds that
// count as quick.
function jobFrom( place, n ) {

	const past = Math.max( 0, n - PLACES.length + 1 ), k = Math.min( n, PLACES.length - 1 ), long = 3000 + k * 80, soon = 1 - Math.exp( - n / 14 ), windy = place.land === 'forest' || place.land === 'snow';
	return {
		...place, n, long, heat: Math.min( 5, 1 + Math.floor( n / 5 ) ), bends: ( windy ? 34 : 17 ) + k * 0.35 + ( n * 7 % 9 ),
		traffic: ( place.lanes < 3 ? 0.95 : 1.15 ) * ( 1 - 0.22 * Math.exp( - n / 3 ) ) + soon * 0.38 + Math.min( 0.3, past * 0.008 ), trucks: 0.2 + k * 0.004, tough: 1 + soon * 0.42 + n * 0.0012, stalls: 210 + 170 * Math.exp( - n / 9 ), police: POLICE.filter( p => n >= p.from ).map( p => p.id ), rivals: n < 3 ? 0 : Math.min( 3, 1 + Math.floor( ( n - 3 ) / 13 ) ),
		things: { block: 1 + Math.floor( Math.min( n, 60 ) / 8 ), spikes: 1 + Math.floor( k / 10 ), works: 3 + Math.floor( k / 13 ), ramp: 2 + n % 2 + Math.floor( k / 20 ), oil: 1 + Math.floor( k / 10 ) },
		pay: Math.round( 3200 * 1.12 ** k * ( 1 + Math.min( 50, past ) * 0.02 ) / 100 ) * 100, par: Math.round( long / ( 41 + Math.min( 30, k ) * 0.85 ) ),
	};

}
export const JOBS = PLACES.map( jobFrom );
// Any job by its place, past the last of them too: those are made up from the same towns, shuffled, and
// they're called w1, w2 and so on.
const LOOT = [ 'Everything that wasn\'t nailed down', 'The last vault\'s spare vault', 'A very heavy box', 'Unmarked, they said', 'Somebody else\'s haul' ];
export function jobAt( n ) {

	if ( n < JOBS.length ) return JOBS[ n ];
	const w = n - JOBS.length + 1, at = PLACES[ hash( `wanted${ w }` ) % PLACES.length ], sky = hash( `sky${ w }` );
	return jobFrom( { ...at, id: `w${ w }`, haul: LOOT[ w % LOOT.length ], hour: [ 'day', 'dusk', 'night' ][ sky % 3 ], wet: ( sky >> 3 ) % 2 > 0, fog: ( sky >> 5 ) % 4 === 0, wanted: w }, n );

}
export const placeOf = id => { const i = JOBS.findIndex( job => job.id === id ); return i >= 0 ? i : /^w[1-9]\d{0,3}$/.test( id ) ? JOBS.length - 1 + Number( id.slice( 1 ) ) : - 1; };
export const jobOf = id => jobAt( Math.max( 0, placeOf( id ) ) );
// Today's job: the same for the whole day, a little harder than wherever you've got to, for double the money
// and more for each day in a row.
export const dayOf = ( when = new Date() ) => `${ when.getFullYear() }-${ String( when.getMonth() + 1 ).padStart( 2, '0' ) }-${ String( when.getDate() ).padStart( 2, '0' ) }`;
const yesterday = day => { const [ y, m, d ] = day.split( '-' ).map( Number ); return dayOf( new Date( y, m - 1, d - 1, 12 ) ); };
export const streakOf = ( save, day ) => save.day === day || save.day === yesterday( day ) ? save.streak : 0;
export function todaysJob( save, day = dayOf() ) {

	const turn = hash( `day${ day }` ), row = Math.min( 9, Math.max( 0, streakOf( save, day ) - ( save.day === day ? 1 : 0 ) ) ), job = jobFrom( { ...PLACES[ turn % PLACES.length ], haul: 'Today only', wet: ( turn >> 4 ) % 3 === 0, fog: ( turn >> 7 ) % 4 === 0 }, reached( save ) + 1 );
	return { ...job, id: 'today', day, plain: job.pay, pay: Math.round( job.pay * ( 2 + row * 0.1 ) / 100 ) * 100 };

}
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

export const MOST = 8;
export const UPGRADES = [
	{ id: 'engine', name: 'Engine', line: 'Faster, sooner', price: 900 },
	{ id: 'armour', name: 'Armour', line: 'Takes more damage', price: 800 },
	{ id: 'tyres', name: 'Tyres', line: 'Turns quicker, grips in the wet', price: 750 },
	{ id: 'nitro', name: 'Nitro', line: 'A bigger tank', price: 700 },
	{ id: 'ram', name: 'Ram bar', line: 'Hits hurt them, not you', price: 850 },
	{ id: 'boot', name: 'Boot', line: 'Carries more of the haul', price: 1000 },
];
// Who comes along, and what's bolted on. lines: what each level brings, the next one's on its card. The crew
// lean out of their own side from the day they're hired, and shoot at whoever's after you (GUNS).
export const CREW = [
	{ id: 'dot', name: 'Dot', side: - 1, price: 2500, times: 2.3, lines: [ 'Shoots out of the left', 'Reloads quicker', 'Has been practising', 'Never misses much', 'Brought a friend for it', 'Is a menace' ] },
	{ id: 'mack', name: 'Mack', side: 1, price: 3000, times: 2.3, lines: [ 'Shoots out of the right', 'Reloads quicker', 'Has read the manual', 'Brought a bigger one', 'Lost the manual', 'Should be stopped' ] },
];
export const GADGETS = [
	{ id: 'springs', name: 'Springs', price: 6000, times: 2.5, lines: [ 'Jump clean over trouble', ...Array( 4 ).fill( 'Higher, and ready sooner' ) ] },
	{ id: 'blast', name: 'Shockwave', price: 8000, times: 2.5, lines: [ 'Shoves everyone off you', ...Array( 4 ).fill( 'Reaches further, more often' ) ] },
];
// What you fire yourself (Tom's game from childhood had them): so many a job, and no more till the next.
export const WEAPONS = [
	{ id: 'rocket', name: 'Rockets', price: 3500, times: 2.2, lines: [ 'Clears what\'s in front', ...Array( 3 ).fill( 'Room for another' ) ] },
	{ id: 'slam', name: 'Side rams', price: 5000, times: 2.2, lines: [ 'Punches whoever\'s beside you', ...Array( 3 ).fill( 'More goes at it' ) ] },
	{ id: 'mines', name: 'Mines', price: 7000, times: 2.2, lines: [ 'For whoever\'s on your bumper', ...Array( 3 ).fill( 'Another lot of three' ) ] },
	{ id: 'oil', name: 'Oil', price: 3000, times: 2.1, lines: [ 'Spins whoever\'s on your bumper', ...Array( 3 ).fill( 'One more can of it' ) ] },
];
export const ARMS = { rocket: [ 0, 3, 4, 5, 7 ], slam: [ 0, 4, 5, 7, 9 ], mines: [ 0, 2, 3, 4, 5 ], oil: [ 0, 2, 3, 4, 5 ] };
const EXTRAS = [ ...UPGRADES, ...CREW, ...GADGETS, ...WEAPONS ];
export const extraOf = id => EXTRAS.find( up => up.id === id );
export const mostOf = id => extraOf( id ).lines?.length ?? MOST;
// How the crew shoot at each level: seconds between shots, what a hit does (a police car has 90, more later on), how often it hits.
export const GUNS = [ null, { every: 1.1, hit: 14, sure: 0.65 }, { every: 0.85, hit: 17, sure: 0.7 }, { every: 0.7, hit: 20, sure: 0.75 }, { every: 0.55, hit: 22, sure: 0.85 }, { every: 0.45, hit: 27, sure: 0.88 }, { every: 0.36, hit: 31, sure: 0.9 } ];
// How hurt the car is (of all it can take) when somebody falls out of it.
export const FALLS = [ 0.5, 0.25 ];
// On the shoulder's rumble strip, or in the dirt past it, the car shakes itself to bits: after so long (s), so
// much of it a second.
export const RATTLE = { after: 0.7, rough: 0.02, soft: 0.035 };
// What a knock takes off a car, by how hard it was (m/s), yours and theirs alike; and what a car straight from
// the shop can take, before armour. (Tom: "how easily my car is to destroy versus other people's".)
export const dent = hard => Math.min( 62, Math.max( 0, hard - 2 ) ), SOUND = 90;
// The springs: seconds in the air; the shockwave: metres it reaches; both: seconds till the next.
export const SPRINGS = [ null, { air: 0.8, again: 17 }, { air: 0.95, again: 14 }, { air: 1.05, again: 12 }, { air: 1.15, again: 10.5 }, { air: 1.25, again: 9 } ];
export const BLAST = [ null, { reach: 9, again: 22 }, { reach: 11.5, again: 18 }, { reach: 13, again: 15.5 }, { reach: 14.5, again: 13.5 }, { reach: 16, again: 12 } ];
// What the next level of any of them costs, or null when it has them all.
export function priceOf( id, level ) { const up = extraOf( id ); return level >= mostOf( id ) ? null : Math.round( up.price * ( up.times ?? 2.1 ) ** level / 50 ) * 50; }
// The cheapest thing the garage has left to sell: { up, price }, or null.
export function nextBuy( save ) { return EXTRAS.map( up => ( { up, price: priceOf( up.id, save.ups[ up.id ] ?? 0 ) } ) ).filter( u => u.price !== null ).sort( ( a, b ) => a.price - b.price )[ 0 ] ?? null; }

// The car as it drives, with its upgrades: what run.js needs.
export function rigOf( car, ups = {} ) {

	// (An engine's last three levels are worth less each: nothing should outrun everybody.)
	const u = id => Math.max( 0, Math.min( mostOf( id ), ups[ id ] ?? 0 ) );
	return { dot: u( 'dot' ), mack: u( 'mack' ), springs: u( 'springs' ), blast: u( 'blast' ), oil: u( 'oil' ), mines: u( 'mines' ), rocket: u( 'rocket' ), slam: u( 'slam' ), seat: car.seat ?? 0, car: car.id, l: car.l, wide: car.wide, soak: 1 / ( 1 + u( 'ram' ) * 0.15 ), m: car.m * ( 1 + u( 'ram' ) * 0.12 ), top: car.top + Math.min( 5, u( 'engine' ) ) * 2.6 + Math.max( 0, u( 'engine' ) - 5 ) * 1.2, push: car.push + u( 'engine' ) * 1.7, hp: car.body + u( 'armour' ) * 28, side: ( 11.5 + u( 'tyres' ) * 1.3 ) * car.grip, bite: ( 4.6 + u( 'tyres' ) * 0.8 ) * car.grip, tyres: u( 'tyres' ), tank: 1.8 + u( 'nitro' ) * 0.8, ram: u( 'ram' ), boot: car.boot * ( 1 + u( 'boot' ) * 0.15 ) };

}

// What a run brings home. Made it: the haul (as much as the car carries), what was picked up on the way, and
// something for a car still in one piece. Not made it: the haul's gone, but half of what was picked up is yours.
export function takeOf( { job, rig, state, before } ) {

	if ( state.over !== 'MADE IT' ) return { haul: 0, grabbed: Math.round( state.cash / 2 ), tidy: 0, total: Math.round( state.cash / 2 ) };
	const haul = Math.round( job.pay * rig.boot * ( before ? AGAIN : 1 ) / 10 ) * 10, tidy = Math.round( haul * 0.25 * Math.max( 0, state.hp / rig.hp ) / 10 ) * 10;
	return { haul, grabbed: state.cash, tidy, total: haul + state.cash + tidy };

}

// --- what's kept in the browser ---

export const freshSave = () => ( { cash: 0, car: 'banger', cars: [ 'banger' ], ups: {}, done: {}, medals: {}, day: '', streak: 0, runs: 0, at: 'vegas' } );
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
	for ( const id of Object.keys( was.done ?? {} ) ) if ( placeOf( id ) >= 0 && whole( was.done[ id ] ) ) { save.done[ id ] = whole( was.done[ id ] ); save.medals[ id ] = whole( was.medals?.[ id ], 7 ) | 1; }
	if ( /^\d{4}-\d\d-\d\d$/.test( was.day ) ) { save.day = was.day; save.streak = whole( was.streak, 9999 ); }
	save.at = openJob( save, was.at ) ? was.at : jobAt( reached( save ) ).id;
	return save;

}
// How far you've got: the place of the next job after the furthest one done. Everything up to it is open.
export const reached = save => Math.max( 0, ...Object.keys( save.done ).map( id => placeOf( id ) + 1 ) );
export const openJob = ( save, id ) => { const n = placeOf( id ); return n >= 0 && n <= reached( save ); };
// Two saves that were once the same one (`since`), made one again: everything won or bought on either, and the
// money made on both. What was bought twice over is paid for once.
export function joinSaves( there, here, since = freshSave() ) {

	const save = freshSave();
	let cash = there.cash + here.cash - since.cash;
	for ( const { id } of EXTRAS ) {

		const a = there.ups[ id ] ?? 0, b = here.ups[ id ] ?? 0;
		save.ups[ id ] = Math.max( a, b );
		for ( let i = since.ups[ id ] ?? 0; i < Math.min( a, b ); i ++ ) cash += priceOf( id, i );

	}
	save.cars = CARS.filter( ( { id } ) => there.cars.includes( id ) || here.cars.includes( id ) ).map( car => car.id );
	for ( const { id, price } of CARS ) if ( there.cars.includes( id ) && here.cars.includes( id ) && ! since.cars.includes( id ) ) cash += price;
	save.cash = Math.max( 0, cash ); save.runs = Math.max( there.runs, here.runs, there.runs + here.runs - since.runs );
	for ( const id of new Set( [ ...Object.keys( there.done ), ...Object.keys( here.done ) ] ) ) { save.done[ id ] = Math.min( there.done[ id ] ?? Infinity, here.done[ id ] ?? Infinity ); save.medals[ id ] = ( there.medals[ id ] ?? 0 ) | ( here.medals[ id ] ?? 0 ); }
	save.day = there.day > here.day ? there.day : here.day;
	save.streak = Math.max( ...[ there, here ].filter( one => one.day === save.day ).map( one => one.streak ) );
	// In the car and at the job picked last: here, if it's changed here and the other one hasn't got further.
	save.car = here.car !== since.car && there.cars.every( id => here.cars.includes( id ) ) ? here.car : there.car;
	save.at = here.at !== since.at && reached( here ) >= reached( there ) ? here.at : there.at;
	return readSave( JSON.stringify( save ) );

}
const inOrder = v => v && typeof v === 'object' && ! Array.isArray( v ) ? Object.fromEntries( Object.keys( v ).sort().map( k => [ k, inOrder( v[ k ] ) ] ) ) : v;
export const sameSave = ( a, b ) => JSON.stringify( inOrder( readSave( JSON.stringify( a ) ) ) ) === JSON.stringify( inOrder( readSave( JSON.stringify( b ) ) ) );
// Buying: each gives whether it went through.
export function buyUpgrade( save, id ) { const price = priceOf( id, save.ups[ id ] ?? 0 ); if ( price === null || save.cash < price ) return false; save.cash -= price; save.ups[ id ] = ( save.ups[ id ] ?? 0 ) + 1; return true; }
export function buyCar( save, id ) { const car = CARS.find( c => c.id === id ); if ( ! car ) return false; if ( ! save.cars.includes( id ) ) { if ( save.cash < car.price ) return false; save.cash -= car.price; save.cars.push( id ); } save.car = id; return true; }
// A job's three medals, as bits: got there, with half the car left, inside its par. The first of each pays.
export const MEDALS = [ 'Got there', 'Tidy', 'Quick' ];
export const medalsOf = ( { job, rig, state } ) => state.over !== 'MADE IT' ? 0 : 1 | ( state.hp >= rig.hp / 2 ? 2 : 0 ) | ( state.time <= job.par ? 4 : 0 );
export const countMedals = bits => [ 1, 2, 4 ].filter( b => bits & b ).length;
// Whether this job's been done before, so its haul's a smaller one.
export const doneBefore = ( save, job ) => job.id === 'today' ? save.day === job.day : !! save.done[ job.id ];
// A run's end, onto the save: its take (`run` is what the road itself paid, for the board; the rest is medals).
export function bank( save, { job, rig, state } ) {

	const today = job.id === 'today', take = takeOf( { job, rig, state, before: doneBefore( save, job ) } ), made = state.over === 'MADE IT', won = medalsOf( { job, rig, state } );
	take.run = take.grabbed + Math.round( ( take.haul + take.tidy ) * ( job.plain ?? job.pay ) / job.pay ); // (Today's extra is left off the board, where everyone's day differs.)
	take.medals = won; take.extra = 0; take.won = 0; save.runs ++;
	if ( made && today ) { if ( save.day !== job.day ) { save.streak = streakOf( save, job.day ) + 1; save.day = job.day; take.streak = save.streak; } } else if ( made ) {

		const t = Math.max( 1, Math.round( state.time ) ), was = reached( save ), had = save.medals[ job.id ] ?? 0;
		take.first = ! save.done[ job.id ]; take.best = ! take.first && t < save.done[ job.id ];
		save.done[ job.id ] = Math.min( t, save.done[ job.id ] ?? Infinity ); save.medals[ job.id ] = had | won;
		// (Getting there is its own reward: that one's the haul.)
		take.won = won & ~ had; take.extra = Math.round( job.pay * 0.3 * countMedals( take.won & 6 ) / 10 ) * 10;
		if ( reached( save ) > was ) { take.next = jobAt( reached( save ) ); save.at = take.next.id; }

	}
	take.total += take.extra; save.cash += take.total;
	return take;

}
