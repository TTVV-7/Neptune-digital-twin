// Highway Heist's rules (src/drive-app/heist/highway/), with no picture: node --test scripts/test-highway.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { chance } from '../src/drive-app/heist/highway/chance.js';
import { AGAIN, bank, dent, doneBefore, FALLS, buyCar, buyUpgrade, CARS, carOf, countMedals, CREW, freshSave, GADGETS, jobAt, JOBS, jobOf, MEDALS, medalsOf, MOST, mostOf, openJob, placeOf, priceOf, POLICE, reached, readSave, rigOf, streakOf, takeOf, todaysJob, UPGRADES, WEAPONS, ARMS } from '../src/drive-app/heist/highway/jobs.js';
import { createRoad } from '../src/drive-app/heist/highway/road.js';
import { createRun, steerTo } from '../src/drive-app/heist/highway/run.js';
import { play } from './highway-robot.mjs';

const HZ = 1 / 80;
// A job with an empty road: no traffic, no police, nothing on it, but what a test puts there.
function empty( { hp, ups, ...more } = {} ) {

	const job = { ...jobOf( 'vegas' ), traffic: 0, heat: - 9, things: {}, stalls: 0, ...more }, road = createRoad( job, 3 ), rig = rigOf( carOf( 'banger' ), ups ), said = [];
	const run = createRun( { road, job, rig: { ...rig, hp: hp ?? rig.hp }, luck: chance( 4 ), say: s => said.push( s ) } );
	run.goodies.length = 0;
	const go = ( secs, input = {} ) => { for ( let t = 0; t < secs && ! run.state.over; t += HZ ) run.step( HZ, { steer: 0, gas: 1, nitro: false, ...( typeof input === 'function' ? input() : input ) } ); };
	return { run, road, job, said, go };

}
const other = ( run, road, off, ahead, vy = 0 ) => { const c = { kind: 'taxi', l: 4.6, wide: 1.96, m: 1.2, off, y: run.you.y + ahead, x: road.xAt( run.you.y + ahead ) + off, vx: 0, vy, vo: 0, w: 0, a: Math.PI / 2, hp: 90, way: 1, lane: 0, pace: vy, think: 99, blink: 0 }; run.cars.push( c ); return c; };

test( 'every job has a road that joins up, with lanes on your own side of it', () => {

	assert.equal( JOBS.length, 40 ); assert.equal( new Set( JOBS.map( job => job.id ) ).size, 40 );
	for ( const job of [ ...JOBS, jobAt( 40 ), jobAt( 90 ) ] ) {

		const road = createRoad( job, 7 );
		assert.equal( road.lanes.length, job.lanes ); assert.equal( road.coming.length, job.oncoming );
		for ( let y = 0; y < job.long; y += 5 ) assert.ok( Math.abs( road.xAt( y + 5 ) - road.xAt( y ) ) < 4, `${ job.id } jumps at ${ y } m` );
		for ( const off of road.lanes ) assert.equal( Math.sign( off ), job.left ? - 1 : 1, job.id );

	}

} );

test( 'A to B: getting there pays the haul and opens the next job', () => {

	const { run, job, go } = empty();
	go( 200, () => ( { steer: steerTo( run, run.road.lanes[ 1 ] ) } ) );
	assert.equal( run.state.over, 'MADE IT' );
	const save = freshSave();
	assert.ok( ! openJob( save, 'tahoe' ) );
	const take = bank( save, { job: jobOf( 'vegas' ), rig: run.rig, state: run.state } );
	assert.equal( take.haul, job.pay ); assert.equal( take.tidy, Math.round( job.pay * 0.25 / 10 ) * 10 );
	assert.equal( save.cash, take.total ); assert.equal( take.total, take.run + take.extra ); assert.ok( openJob( save, 'tahoe' ) && save.at === 'tahoe' && ! openJob( save, 'keywest' ) );
	assert.equal( bank( save, { job: jobOf( 'vegas' ), rig: run.rig, state: run.state } ).haul, Math.round( job.pay * AGAIN ), 'less the next time' );

} );

test( 'a car ahead costs you health and nothing else; enough of them wreck you: the haul is gone, half the cash is kept', () => {

	const { run, road, go } = empty( { hp: 40 } );
	go( 3 ); run.state.cash = 500;
	other( run, road, run.you.off, 30 );
	go( 1.5 );
	assert.ok( run.state.hp < 40, 'the bump hurt' ); assert.equal( run.state.cash, 500 );
	for ( let i = 0; i < 9 && ! run.state.over; i ++ ) { other( run, road, run.you.off, 60 ); go( 3 ); }
	assert.equal( run.state.over, 'WRECKED' );
	assert.deepEqual( takeOf( { job: run.job, rig: run.rig, state: { ...run.state, cash: 500 } } ), { haul: 0, grabbed: 250, tidy: 0, total: 250 } );

} );

test( 'armour and a ram bar take the sting out of the same crash', () => {

	const left = ups => { const job = { ...jobOf( 'vegas' ), traffic: 0, heat: - 9, things: {}, stalls: 0 }, road = createRoad( job, 3 ), run = createRun( { road, job, rig: rigOf( carOf( 'banger' ), ups ), luck: chance( 4 ) } ); run.you.vy = 38; other( run, road, run.you.off, 20 ); for ( let t = 0; t < 1.2; t += HZ ) run.step( HZ, { steer: 0, gas: 1 } ); return run.rig.hp - run.state.hp; };
	assert.ok( left( {} ) > 3 );
	assert.ok( left( { ram: 5 } ) < left( {} ) * 0.8 );
	assert.ok( rigOf( carOf( 'banger' ), { armour: 3 } ).hp > rigOf( carOf( 'banger' ) ).hp );

} );

test( 'a close pass pays and tops up the nitro; a wide one is nothing', () => {

	for ( const [ gap, close ] of [ [ 2.5, 1 ], [ 6, 0 ] ] ) {

		const { run, road, go } = empty();
		go( 3 ); run.state.nitro = 0;
		other( run, road, run.you.off + ( run.you.off > road.lanes[ 1 ] ? - gap : gap ), 25, 12 );
		go( 2 );
		assert.equal( run.state.close, close ); assert.equal( run.state.cash > 0, !! close ); assert.equal( run.state.nitro > 0, !! close );

	}

} );

test( 'nitro is quicker, and runs out', () => {

	const plain = empty(), hot = empty();
	plain.go( 4 ); hot.go( 4, { nitro: true } );
	assert.ok( hot.run.you.y > plain.run.you.y + 15 );
	assert.ok( hot.run.state.nitro < 0.2 );

} );

test( 'the crew each shoot out of their own side, from the day they\'re hired', () => {

	// (A police car kept alongside, on one side or the other: what's left of it after four seconds.)
	const left = ( ups, side ) => { const { run, road, go } = empty( { ups } ); go( 3, () => ( { steer: steerTo( run, road.lanes[ 1 ] ) } ) ); const cop = { ...other( run, road, run.you.off, 0 ), kind: 'cop0', cop: true, flank: side, mood: 99, ramming: 0, hp: 500 }; run.cars.length = 0; run.cops.push( cop ); go( 4, () => { cop.off = run.you.off + side * 5; cop.y = run.you.y - 3; cop.x = road.xAt( cop.y ) + cop.off; cop.vy = run.you.vy; cop.vo = 0; return { steer: steerTo( run, road.lanes[ 1 ] ) }; } ); return [ cop.hp, run.state.shot ]; };
	assert.ok( left( { dot: 1 }, - 1 )[ 0 ] < 500 ); assert.equal( left( { dot: 1 }, 1 )[ 1 ], 0, 'Dot has the left' );
	assert.ok( left( { mack: 1 }, 1 )[ 0 ] < 500 ); assert.equal( left( { mack: 1 }, - 1 )[ 1 ], 0, 'Mack has the right' );
	assert.ok( left( { dot: 4 }, - 1 )[ 0 ] < left( { dot: 1 }, - 1 )[ 0 ] );

} );

test( 'springs jump clean over a car, then need a while', () => {

	const over = ups => { const { run, road, go } = empty( { ups } ); go( 3 ); other( run, road, run.you.off, 14, 0 ); go( 1.4, { jump: true } ); return run; };
	const flat = over( {} ), up = over( { springs: 1 } );
	assert.ok( flat.state.hp < flat.rig.hp, 'without them, straight into it' );
	assert.equal( up.state.hp, up.rig.hp ); assert.ok( up.state.jumpIn > 10 && ! up.state.air, 'held down, it only jumps once' );

} );

test( 'the shockwave throws what\'s near off to the side, and leaves the rest', () => {

	const { run, road, go } = empty( { ups: { blast: 1 } } );
	go( 3 );
	const near = other( run, road, run.you.off + 3.4, 2, run.you.vy ), far = other( run, road, run.you.off, 40, run.you.vy ), was = near.off;
	go( 0.3, { blast: true } );
	assert.ok( near.loose && near.off > was + 1.5 ); assert.ok( ! far.loose ); assert.ok( run.state.blastIn > 15 );

} );

test( 'stopped with the police on you is busted', () => {

	const { run, road, go } = empty();
	go( 2 );
	run.cops.push( { ...other( run, road, run.you.off, - 6 ), kind: 'cop0', cop: true, flank: 1, mood: 99, ramming: 0, hp: 9999 } ); run.cars.length = 0;
	go( 12, { gas: - 1 } );
	assert.equal( run.state.over, 'BUSTED' );

} );

test( 'the garage: prices climb, no money no sale, and the boot carries more home', () => {

	const save = freshSave();
	assert.equal( buyUpgrade( save, 'engine' ), false ); assert.equal( buyCar( save, 'wedge' ), false ); assert.equal( save.car, 'banger' );
	save.cash = 1e7;
	for ( const { id } of UPGRADES ) { let last = 0; for ( let i = 0; i < MOST; i ++ ) { const price = priceOf( id, i ); assert.ok( price > last ); last = price; assert.ok( buyUpgrade( save, id ) ); } assert.equal( buyUpgrade( save, id ), false ); }
	for ( const { id } of [ ...CREW, ...GADGETS, ...WEAPONS ] ) { for ( let i = 0; i < mostOf( id ); i ++ ) assert.ok( buyUpgrade( save, id ) ); assert.equal( buyUpgrade( save, id ), false ); }
	assert.ok( buyCar( save, 'tank' ) ); assert.equal( save.car, 'tank' );
	const cash = save.cash; assert.ok( buyCar( save, 'banger' ) && buyCar( save, 'tank' ) ); assert.equal( save.cash, cash, 'a car is paid for once' );
	assert.ok( rigOf( carOf( 'tank' ), save.ups ).boot > 3 );
	for ( const car of CARS ) assert.ok( rigOf( car ).hp >= 100 );

} );

test( 'a save comes back as it was, and a broken or cheating one comes back sane', () => {

	const save = { ...freshSave(), cash: 1234, car: 'estate', cars: [ 'banger', 'estate' ], done: { vegas: 80, tahoe: 90 }, medals: { vegas: 3, tahoe: 1 }, day: '2026-12-27', streak: 4, runs: 3, at: 'keywest' };
	for ( const { id } of [ ...UPGRADES, ...CREW, ...GADGETS, ...WEAPONS ] ) save.ups[ id ] = 2;
	assert.deepEqual( readSave( JSON.stringify( save ) ), save );
	for ( const bad of [ null, '', '{', '7', '[]' ] ) assert.equal( readSave( bad ).car, 'banger' );
	const odd = readSave( JSON.stringify( { cash: - 5, car: 'tank', cars: 'tank', ups: { engine: 99, dot: 99 }, at: 'boston' } ) );
	assert.deepEqual( [ odd.cash, odd.car, odd.ups.engine, odd.ups.dot, odd.at ], [ 0, 'banger', MOST, 6, 'vegas' ] );

} );

test( 'the first job can be made in the first car; the last one can\'t, yet', () => {

	const made = ( id, how ) => Array.from( { length: 20 }, ( _, i ) => i + 1 ).filter( seed => play( jobOf( id ), rigOf( carOf( 'banger' ) ), { seed, ...how } ).state.over === 'MADE IT' ).length;
	const ordinary = { wait: 0.5, blur: 0.95 };
	assert.ok( made( 'vegas', ordinary ) >= 9, 'vegas is a fair start' );
	assert.ok( made( 'abudhabi', ordinary ) <= 5, 'abudhabi needs the garage' );

} );

test( 'with everything there is, the last jobs are still no sure thing', () => {

	const all = Object.fromEntries( [ ...UPGRADES, ...CREW, ...GADGETS, ...WEAPONS ].map( up => [ up.id, mostOf( up.id ) ] ) );
	for ( const id of [ 'washington', 'w20' ] ) {

		const made = Array.from( { length: 16 }, ( _, i ) => i + 1 ).filter( seed => play( jobOf( id ), rigOf( carOf( 'tank' ), all ), { seed, wait: 0.28, blur: 0.5 } ).state.over === 'MADE IT' ).length;
		assert.ok( made >= 1 && made <= 12, `${ id }: made ${ made } of 16` );

	}

} );

test( 'the jobs get harder all the way, and there\'s always another', () => {

	for ( let n = 1; n < 120; n ++ ) { const a = jobAt( n - 1 ), b = jobAt( n ); assert.ok( b.tough > a.tough && b.pay >= a.pay && b.heat >= a.heat, b.id ); assert.equal( placeOf( b.id ), n ); }
	const save = freshSave(), last = JOBS.at( - 1 ), rig = rigOf( carOf( 'tank' ) ), won = { over: 'MADE IT', cash: 0, hp: rig.hp, time: 999 };
	save.done.detroit = 80; assert.ok( openJob( save, 'boston' ) && openJob( save, 'alice' ) && ! openJob( save, 'geneva' ), 'an old save keeps its place' );
	save.done.washington = 80; bank( save, { job: last, rig, state: won } );
	assert.ok( openJob( save, 'w1' ) && ! openJob( save, 'w2' ) ); bank( save, { job: jobOf( 'w1' ), rig, state: won } ); assert.equal( save.at, 'w2' );
	assert.equal( readSave( JSON.stringify( save ) ).at, 'w2' );
	for ( const bad of [ 'w0', 'w01', 'w99999', 'nowhere', '' ] ) assert.equal( placeOf( bad ), - 1 );
	assert.equal( readSave( JSON.stringify( { done: { vegas: 80 }, at: 'nice' } ) ).at, 'tahoe', 'at a locked job: the furthest open one' );

} );

test( 'medals: got there, tidy and quick, each paid once', () => {

	const save = freshSave(), job = jobOf( 'vegas' ), rig = rigOf( carOf( 'banger' ) ), end = ( hp, time ) => bank( save, { job, rig, state: { over: 'MADE IT', cash: 0, hp, time } } ), prize = Math.round( job.pay * 0.03 ) * 10;
	assert.equal( MEDALS.length, 3 ); assert.equal( medalsOf( { job, rig, state: { over: 'WRECKED', hp: 0, time: 9 } } ), 0 );
	assert.equal( end( 10, 999 ).extra, 0 ); assert.equal( countMedals( save.medals.vegas ), 1 );
	assert.equal( end( 100, 999 ).extra, prize ); assert.equal( end( 100, 999 ).extra, 0 );
	assert.equal( end( 10, job.par ).extra, prize ); assert.equal( save.medals.vegas, 7 );

} );

test( 'today\'s job is the same all day, pays more once, and counts days in a row', () => {

	const save = freshSave(), rig = rigOf( carOf( 'banger' ) ), state = { over: 'MADE IT', cash: 0, hp: 1, time: 99 }, a = todaysJob( save, '2026-12-31' );
	assert.equal( a.from, todaysJob( save, '2026-12-31' ).from );
	const take = bank( save, { job: a, rig, state } );
	assert.ok( take.run < take.haul ); assert.equal( save.streak, 1 ); assert.equal( reached( save ), 0, 'it opens nothing' );
	assert.ok( doneBefore( save, a ) ); bank( save, { job: a, rig, state } ); assert.equal( save.streak, 1 );
	const b = todaysJob( save, '2027-01-01' ); assert.ok( b.pay > b.plain * 2 );
	bank( save, { job: b, rig, state } ); assert.equal( save.streak, 2 ); assert.equal( streakOf( save, '2027-01-03' ), 0, 'a day missed' );

} );

test( 'hijackers shoot back, and the crew can take them out', () => {

	const at = ups => { const { run, road, go } = empty( { rivals: 1, n: 20, ups } ); go( 3 ); run.cars.length = 0; let hits = 0; go( 34, () => { if ( run.cops.some( c => c.rival ) ) hits = 1; return { steer: steerTo( run, road.lanes[ 1 ] ) }; } ); return { hits, lost: run.rig.hp - run.state.hp }; };
	const alone = at( {} ), armed = at( { dot: 6, mack: 6 } );
	assert.ok( alone.hits && alone.lost > 3, `lost ${ alone.lost }` ); assert.ok( armed.lost < alone.lost, `${ armed.lost } against ${ alone.lost }` );

} );

test( 'the crew fall out as the car gets hurt, the better one first, and don\'t shoot any more', () => {

	const { run, said, go } = empty( { ups: { dot: 1, mack: 3 } } ), full = run.rig.hp;
	go( 1 ); run.hurt( full * ( 1 - FALLS[ 0 ] ) - 2 ); assert.deepEqual( run.state.fell, [] );
	run.hurt( 5 ); assert.deepEqual( run.state.fell, [ 'mack' ] ); assert.ok( said.includes( 'MACK FELL OUT' ) );
	run.hurt( full * 0.27 ); assert.deepEqual( run.state.fell, [ 'mack', 'dot' ] ); assert.ok( ! run.state.over );
	run.cops.push( { ...other( run, run.road, run.you.off + 5, 0 ), kind: 'cop0', cop: true, flank: 1, mood: 99, ramming: 0, hp: 500 } ); run.cars.length = 0;
	go( 3 ); assert.equal( run.state.shot, 0 );

} );

test( 'the shoulder is no way through: it shakes the car to bits, and there\'s always somebody broken down on it', () => {

	const { run, road, go } = empty(), hug = () => ( { steer: steerTo( run, road.side * ( road.mine + 1 ) ) } );
	go( 12, hug ); assert.ok( run.state.hp < run.rig.hp * 0.9 );
	for ( const n of [ 0, 4, 9, 16 ] ) for ( let seed = 1; seed < 5; seed ++ ) {

		const job = jobAt( n ), luck = chance( seed ), on = createRoad( job, seed ), one = createRun( { road: on, job, rig: rigOf( carOf( 'muscle' ), { engine: 3, armour: 3 } ), luck } );
		for ( let t = 0; t < 200 && ! one.state.over; t += HZ ) one.step( HZ, { steer: steerTo( one, on.side * ( on.mine + 1 ) ), gas: 1, nitro: false } );
		assert.notEqual( one.state.over, 'MADE IT', `${ job.id } ${ seed }` );

	}

} );

test( 'police of every kind turn up: some shoot, one gets in front and brakes, one comes the wrong way', () => {

	for ( const { id } of POLICE.filter( p => p.id !== 'trap' ) ) {

		const { run, road, go } = empty( { heat: 5, police: [ id ], long: 9000 } );
		let seen = null, shot = false, front = false, wrong = false;
		go( 60, () => { run.cars.length = 0; run.state.hp = run.rig.hp; const c = run.cops.find( c => ! c.dead && c[ id ] ); if ( c ) { seen = c; shot ||= c.lit > 0; front ||= c.brake < 0 && c.y > run.you.y; wrong ||= c.vy < - 10; } return { steer: steerTo( run, road.lanes[ 1 ] ) }; } );
		assert.ok( seen, id ); assert.equal( shot, id === 'bike' || id === 'gun', `${ id } shoots` ); assert.equal( front, id === 'sly', `${ id } brakes in front` ); assert.equal( wrong, id === 'head', `${ id } the wrong way` );

	}
	const { run, road, said, go } = empty( { police: [ 'trap' ], stalls: 60 } );
	go( 25, () => ( { steer: steerTo( run, road.lanes[ 0 ] ) } ) ); assert.ok( said.includes( 'SPEED TRAP' ) );

} );

// A police car of the test's own, put where it's wanted.
const police = ( run, road, off, ahead, vy = run.you.vy, hp = 90 ) => { const c = { ...other( run, road, off, ahead, vy ), kind: 'cop0', cop: true, flank: 1, mood: 99, ramming: 0, hp }; run.cars.length = 0; run.cops.push( c ); return c; };

test( 'oil spins who\'s behind, a mine takes them out, a rocket what\'s ahead; only so many of each', () => {

	const at = ( ups, ahead, input ) => { const { run, road, go } = empty( { ups } ); go( 3 ); const c = police( run, road, run.you.off, ahead ); go( 1.6, () => ( { fire: input } ) ); return { run, c }; };
	const oil = at( { oil: 1 }, - 12, true ); assert.ok( oil.c.hp < 90 && ! oil.c.dead ); assert.equal( oil.run.state.oil, ARMS.oil[ 1 ] - 1, 'one press, one can: nobody left to use the other on' );
	const mine = at( { mines: 1 }, - 12, true ); assert.ok( mine.c.dead ); assert.equal( mine.run.state.mines, ARMS.mines[ 1 ] - 1 );
	const rocket = at( { rocket: 1 }, 30, true ); assert.ok( rocket.c.dead ); assert.equal( rocket.run.state.rocket, ARMS.rocket[ 1 ] - 1, 'one each' );
	assert.equal( at( { rocket: 1 }, - 12, true ).run.state.rocket, ARMS.rocket[ 1 ], 'the button keeps a rocket for somebody ahead' );
	assert.equal( at( {}, - 12, 'mines' ).run.dropped.length, 0, 'not bought, not there' );

} );

test( 'a rocket opens a roadblock', () => {

	const { run, road, go } = empty( { ups: { rocket: 1 }, things: { block: 1 }, lanes: 3 } ), block = run.things.find( t => t.kind === 'block' ), lane = road.lanes.findIndex( ( _, i ) => i !== block.lane );
	run.you.y = block.y - 70; run.you.off = road.lanes[ lane ];
	go( 2.4, () => ( { steer: steerTo( run, road.lanes[ lane ] ), gas: - 1, fire: true } ) );
	assert.ok( block.parts.filter( p => p.car ).length < 2 ); assert.ok( run.state.cash > 0 );

} );

test( 'police cars pay, ordinary ones pay nothing, and what\'s on the road is worth picking up', () => {

	const { run, road, go } = empty( { ups: { rocket: 4 } } );
	go( 3 ); police( run, road, run.you.off, 30 ); go( 1.5, { fire: true } );
	const paid = run.state.cash; assert.ok( paid > 0 );
	run.cops.length = 0; other( run, road, run.you.off, 30, run.you.vy ); go( 1.5, { fire: 'rocket' } );
	assert.equal( run.state.cash, paid );
	run.goodies.push( { kind: 'bag', off: run.you.off, y: run.you.y + 20, a: 0 } ); go( 1.5 );
	assert.ok( run.state.cash > paid ); assert.equal( run.state.bags, 1 );
	assert.ok( createRun( { road, job: jobOf( 'vegas' ), rig: run.rig } ).goodies.filter( g => g.kind === 'bag' ).length > 15 );

} );

test( 'the same knock takes the same off your car and theirs', () => {

	assert.ok( Math.abs( rigOf( carOf( 'banger' ) ).hp - 90 ) <= 10, 'and both start with about as much' );
	for ( const cop of [ false, true ] ) {

		const { run, road, go } = empty(); go( 3 );
		const c = cop ? police( run, road, run.you.off, 9, 12 ) : other( run, road, run.you.off, 9, 12 ); let once = 0;
		go( 3, () => { if ( c.hp < 90 && ! once ) once = 90 - c.hp; return once ? { gas: - 1 } : {}; } );
		const mine = run.rig.hp - run.state.hp;
		assert.ok( once > 3 && Math.abs( mine - once ) < 0.5, `yours ${ mine }, theirs ${ once }` );

	}
	assert.equal( dent( 1 ), 0 ); assert.ok( dent( 20 ) > dent( 10 ) );

} );

test( 'the side rams throw whoever\'s beside you, either side, and leave who\'s behind', () => {

	for ( const side of [ - 1, 1 ] ) {

		const { run, road, go } = empty( { ups: { slam: 1 } } ); go( 3, () => ( { steer: steerTo( run, road.lanes[ 1 ] ) } ) );
		const c = police( run, road, run.you.off + side * 3.2, 0 ), was = c.off; go( 0.3, { fire: true } );
		assert.ok( ( c.off - was ) * side > 1 && c.hp < 90 ); assert.equal( run.state.slam, ARMS.slam[ 1 ] - 1 );

	}
	const { run, road, go } = empty( { ups: { slam: 1 } } ); go( 3 ); police( run, road, run.you.off, - 15 ); go( 0.3, { fire: true } );
	assert.equal( run.state.slam, ARMS.slam[ 1 ] );

} );

test( 'the police catch you and stay: near you most of the time, whatever you drive', () => {

	let ahead = false;
	for ( const [ n, car, lv, seed ] of [ [ 5, 'estate', 2, 6 ], [ 16, 'wedge', 6, 6 ], [ 9, 'muscle', 4, 2 ], [ 9, 'muscle', 4, 3 ] ] ) {

		const { run, road, go } = empty( { heat: 4, long: 9000, n } ), fast = createRun( { road, job: { ...run.job, police: [] }, rig: { ...rigOf( carOf( car ), { engine: lv, nitro: lv } ), hp: 1e6 }, luck: chance( seed ) } ); let near = 0, all = 0;
		for ( let t = 0; t < 70; t += HZ ) { fast.step( HZ, { steer: steerTo( fast, road.lanes[ 1 ] ), gas: 1, nitro: true } ); fast.state.nitro = 9; const live = fast.cops.filter( c => ! c.dead && ! c.rival ); if ( live.some( c => c.y > fast.you.y + 40 ) ) ahead = true; if ( t > 20 ) { all ++; if ( live.some( c => Math.hypot( c.y - fast.you.y, c.off - fast.you.off ) < 40 ) ) near ++; } }
		assert.ok( near / all > 0.75, `${ car }: ${ near / all }` );

	}
	assert.ok( ahead, 'some of them from up the road' );

} );
