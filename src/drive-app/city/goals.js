// City Drive's goals: one small thing to go for at a time while you drive, wherever you are, with no
// menu and nothing to lose. "Smash 6 parked cars", "Get 2 s in the air", "Lose the police", "Reach
// Stanley Park". One done pays points (so XP, coins and the City Drive board too) and the next comes
// up; each kind asks for more the more of it you've done. Plain rules here, no drawing and no page, so
// the tests run them in node: you.js shows them and tells them what happens.

// Points for a goal done, by its step (1 to 3).
export const PAY = [ 0, 500, 1000, 2000 ];
// How far off (m) a place to reach is picked, and how near counts as there.
export const REACH = { least: 350, most: 2200, near: 28 };
// The seconds a race to a beacon gives for each metre as the crow flies (streets go round), and the
// least it gives.
export const RACE = { each: 0.105, least: 30 };

// Flips and rolls in a trick's name: "Backflip!" 1, "Barrel roll ×2" 2, any other 0.
function turnsOver( name ) {

	return /flip|barrel roll/i.test( name ) ? Number( name.match( /×(\d+)/ )?.[ 1 ] ?? 1 ) : 0;

}

const s = n => n === 1 ? '' : 's';
// Each kind: what it says for its step's target, what counts toward it (add: how much an event adds;
// or best: the most of one thing in one go), and what the city needs for it to be asked (needs).
export const KINDS = {
	parked: { steps: [ 5, 12, 25 ], text: n => `Smash ${ n } parked cars`, add: e => e.kind === 'hit' && ( e.name === 'Parked car' || e.name === 'Parked truck' ) ? 1 : 0, needs: 'parked' },
	street: { steps: [ 8, 40, 90 ], text: n => `Knock over ${ n } things`, add: e => e.kind === 'hit' && ! /^(Wall|Window|Through)/.test( e.name ) ? 1 : 0, needs: 'things' },
	// With the wrecking ram on, lent or built (workshop.js).
	through: { steps: [ 1, 3, 8 ], text: n => n === 1 ? 'Drive through a building' : `Drive through ${ n } buildings`, add: e => e.kind === 'hit' && e.name === 'Through a building' ? 1 : 0, needs: 'ram' },
	// The Workshop's next fitting: `item` is { name, have, need, ready }, looked at as it's shown.
	build: { steps: [ 1, 1, 1 ], item: true, text: ( n, place, item ) => `Build a ${ item.name.toLowerCase() }`, add: e => e.kind === 'built' ? 1 : 0, needs: 'build' },
	air: { steps: [ 2, 3, 4.5 ], text: n => `Stay in the air for ${ n } seconds`, best: e => e.kind === 'air' ? e.seconds : 0, unit: 's' },
	flip: { steps: [ 1, 3, 6 ], text: n => `Land ${ n === 1 ? 'a flip or a roll' : `${ n } flips or rolls` }`, add: e => e.kind === 'trick' ? turnsOver( e.name ) : 0 },
	fast: { steps: [ 120, 160, 200 ], text: n => `Hit ${ n } km/h`, best: e => e.kind === 'speed' ? e.kmh : 0, unit: 'km/h' },
	// The real 3D Earth's made-up cars and buses (traffic.js), knocked flying.
	traffic: { steps: [ 3, 8, 20 ], text: n => `Smash ${ n } cars in traffic`, add: e => e.kind === 'smashed' ? 1 : 0, needs: 'traffic' },
	stunt: { steps: [ 1, 2, 4 ], text: n => `Jump ${ n } stunt ramp${ s( n ) } (the yellow beams)`, add: e => e.kind === 'stunt' ? 1 : 0, needs: 'stunts' },
	lose: { steps: [ 1, 2, 3 ], text: n => n === 1 ? 'Get chased, then lose the police' : `Lose the police at ${ '★'.repeat( n ) }`, best: e => e.kind === 'lost' ? e.level : 0, needs: 'police' },
	wreck: { steps: [ 1, 2, 4 ], text: n => `Wreck ${ n } police car${ s( n ) }`, add: e => e.kind === 'wreck' ? 1 : 0, needs: 'police' },
	drive: { steps: [ 2, 5, 10 ], text: n => `Drive ${ n } km`, add: e => e.kind === 'drove' ? e.km : 0, unit: 'km' },
	reach: { steps: [ 1, 1, 1 ], place: true, text: ( n, place ) => place.name ? `Find ${ place.name }` : 'Drive to the blue beam', add: e => e.kind === 'there' ? 1 : 0, needs: 'places' },
	race: { steps: [ 1, 1, 1 ], place: true, timed: true, text: ( n, place ) => `Race to ${ place.name || 'the blue beam' }`, add: e => e.kind === 'there' ? 1 : 0, needs: 'places' },
};
// The order they come in the first time, which is what City Drive is: go through a wall with the ram
// that's lent, knock things over, build your own from them, and then somewhere to go.
const FIRST = [ 'through', 'street', 'build', 'parked', 'reach', 'air', 'race', 'fast', 'lose' ];

// has( need ): whether the city here has what a kind needs ('parked', 'stunts', 'police',
// 'places', 'things', 'ram', 'build'); nextBuild(): what 'build' is for, or null; pickPlace( { timed } ): somewhere to go, { name, east, north, away (m) }, or null;
// saved: what save() gave, from an earlier visit; random: 0 to 1; first: the kinds to go through first.
export function createGoals( { has = () => true, pickPlace = () => null, nextBuild = () => null, saved = null, random = Math.random, first = FIRST } = {} ) {

	const done = {};
	for ( const id of Object.keys( KINDS ) ) done[ id ] = Math.max( 0, Math.floor( Number( saved?.done?.[ id ] ) || 0 ) );
	let total = Object.values( done ).reduce( ( sum, n ) => sum + n, 0 );
	let goal = null;
	let last = [];
	// How often each has come up this visit, done or skipped, so skipping goes through them all.
	const asked = {};

	function make( id ) {

		const kind = KINDS[ id ];
		if ( kind.needs && ! has( kind.needs ) ) return null;
		const step = Math.min( 3, done[ id ] + 1 );
		const place = kind.place ? pickPlace( { timed: !! kind.timed } ) : null;
		if ( kind.place && ! place ) return null;
		const item = kind.item ? nextBuild() : null;
		if ( kind.item && ! item ) return null;
		const target = kind.steps[ step - 1 ];
		return {
			id, step, target, place, item, count: 0, pay: PAY[ step ], unit: kind.unit ?? '', text: kind.text( target, place, item ),
			left: kind.timed ? Math.max( RACE.least, Math.round( place.away * RACE.each ) ) : null,
		};

	}

	// The next goal: down the first list (once each), then any kind, not one of the last three and rather one done
	// less often.
	function next() {

		const ids = Object.keys( KINDS );
		const fresh = first.filter( id => ! done[ id ] && ! asked[ id ] );
		const rest = ids.filter( id => ! last.includes( id ) ).map( id => [ id, done[ id ] + ( asked[ id ] ?? 0 ) + random() * 2 ] ).sort( ( a, b ) => a[ 1 ] - b[ 1 ] ).map( ( [ id ] ) => id );
		goal = null;
		for ( const id of new Set( [ ...fresh, ...rest, ...ids ] ) ) if ( goal = make( id ) ) break;
		if ( goal ) {

			last = [ goal.id, ...last ].slice( 0, 3 );
			asked[ goal.id ] = ( asked[ goal.id ] ?? 0 ) + 1;

		}

		return goal;

	}

	// Something happened: { kind, ... } (KINDS says which). { done: goal } if that did it.
	function tell( event ) {

		if ( ! goal ) return null;
		const kind = KINDS[ goal.id ];
		if ( kind.add ) goal.count += kind.add( event );
		else goal.count = Math.max( goal.count, kind.best( event ) );
		if ( goal.count < goal.target ) return null;
		const was = goal;
		was.count = was.target;
		done[ was.id ] ++;
		total ++;
		goal = null;
		return { done: was };

	}

	// dt seconds driven, at ( east, north ): a race's clock, and whether you're there. { done } or
	// { missed } (a race run out of time), or null.
	function drive( dt, { east, north } ) {

		if ( ! goal?.place ) return null;
		if ( Math.hypot( goal.place.east - east, goal.place.north - north ) < REACH.near ) return tell( { kind: 'there' } );
		if ( goal.left === null ) return null;
		goal.left -= dt;
		if ( goal.left > 0 ) return null;
		const missed = goal;
		goal = null;
		return { missed };

	}

	return {
		next, tell, drive,
		// Another one instead of this.
		skip: next,
		// None, till the next (another city's opened).
		clear() {

			goal = null;

		},
		get goal() {

			return goal;

		},
		get total() {

			return total;

		},
		save: () => ( { done: { ...done } } ),
	};

}

// How far along a goal is, in words: "3 / 12", "1.4 / 2 s", "0:42", "640 m".
export function progressText( goal, away = null ) {

	if ( goal.place ) {

		const far = away === null ? '' : away >= 1000 ? `${ ( away / 1000 ).toFixed( 1 ) } km` : `${ Math.round( away / 10 ) * 10 } m`;
		if ( goal.left === null ) return far;
		const left = Math.max( 0, Math.ceil( goal.left ) );
		return `${ Math.floor( left / 60 ) }:${ String( left % 60 ).padStart( 2, '0' ) }${ far ? ` · ${ far }` : '' }`;

	}

	if ( goal.item ) return goal.item.ready ? 'ready' : `${ goal.item.have } / ${ goal.item.need }`;
	// (Once is once: no count.)
	if ( goal.target === 1 ) return '';
	const shown = Number.isInteger( goal.target ) && goal.unit !== 'km' ? Math.floor( goal.count ) : Math.floor( goal.count * 10 ) / 10;
	return `${ shown } / ${ goal.target }${ goal.unit ? ` ${ goal.unit }` : '' }`;

}
