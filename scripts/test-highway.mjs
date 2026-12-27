// Highway Heist's rules (src/drive-app/heist/highway/), with no picture: node --test scripts/test-highway.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { chance } from '../src/drive-app/heist/highway/chance.js';
import { AGAIN, bank, buyCar, buyUpgrade, CARS, carOf, countMedals, CREW, freshSave, GADGETS, jobAt, JOBS, jobOf, MEDALS, medalsOf, MOST, mostOf, openJob, placeOf, priceOf, reached, readSave, rigOf, streakOf, takeOf, todaysJob, UPGRADES } from '../src/drive-app/heist/highway/jobs.js';
import { createRoad } from '../src/drive-app/heist/highway/road.js';
import { createRun, steerTo } from '../src/drive-app/heist/highway/run.js';
import { play } from './highway-robot.mjs';

const HZ = 1 / 80;
// A job with an empty road: no traffic, no police, nothing on it, but what a test puts there.
function empty( { hp, ups, ...more } = {} ) {

	const job = { ...jobOf( 'vegas' ), traffic: 0, heat: - 9, things: {}, ...more }, road = createRoad( job, 3 ), rig = rigOf( carOf( 'banger' ), ups ), said = [];
	const run = createRun( { road, job, rig: { ...rig, hp: hp ?? rig.hp }, luck: chance( 4 ), say: s => said.push( s ) } );
	run.goodies.length = 0;
	const go = ( secs, input = {} ) => { for ( let t = 0; t < secs && ! run.state.over; t += HZ ) run.step( HZ, { steer: 0, gas: 1, nitro: false, ...( typeof input === 'function' ? input() : input ) } ); };
	return { run, road, job, said, go };

}
const other = ( run, road, off, ahead, vy = 0 ) => { const c = { kind: 'taxi', l: 4.6, wide: 1.96, m: 1.2, off, y: run.you.y + ahead, x: road.xAt( run.you.y + ahead ) + off, vx: 0, vy, vo: 0, w: 0, a: Math.PI / 2, hp: 55, way: 1, lane: 0, pace: vy, think: 99, blink: 0 }; run.cars.push( c ); return c; };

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
	assert.equal( bank( save, { job: jobOf( 'vegas' ), rig: run.rig, state: run.state } ).haul, Math.round( job.pay * AGAIN ) );

} );

test( 'a car ahead costs you, and enough of them wreck you: the haul is gone, half the cash is kept', () => {

	const { run, road, go } = empty( { hp: 40 } );
	go( 3 );
	other( run, road, run.you.off, 30 );
	go( 1.5 );
	assert.ok( run.state.hp < 40, 'the bump hurt' );
	for ( let i = 0; i < 9 && ! run.state.over; i ++ ) { other( run, road, run.you.off, 60 ); go( 3 ); }
	assert.equal( run.state.over, 'WRECKED' );
	run.state.cash = 500;
	assert.deepEqual( takeOf( { job: run.job, rig: run.rig, state: run.state } ), { haul: 0, grabbed: 250, tidy: 0, total: 250 } );

} );

test( 'armour and a ram bar take the sting out of the same crash', () => {

	const left = ups => { const job = { ...jobOf( 'vegas' ), traffic: 0, heat: - 9, things: {} }, road = createRoad( job, 3 ), run = createRun( { road, job, rig: rigOf( carOf( 'banger' ), ups ), luck: chance( 4 ) } ); run.you.vy = 38; other( run, road, run.you.off, 20 ); for ( let t = 0; t < 1.2; t += HZ ) run.step( HZ, { steer: 0, gas: 1 } ); return run.rig.hp - run.state.hp; };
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
	const near = other( run, road, run.you.off - 3.4, 2, run.you.vy ), far = other( run, road, run.you.off, 40, run.you.vy ), was = near.off;
	go( 0.3, { blast: true } );
	assert.ok( near.loose && near.off < was - 1.5 ); assert.ok( ! far.loose ); assert.ok( run.state.blastIn > 15 );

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
	for ( const { id } of [ ...CREW, ...GADGETS ] ) { for ( let i = 0; i < mostOf( id ); i ++ ) assert.ok( buyUpgrade( save, id ) ); assert.equal( buyUpgrade( save, id ), false ); }
	assert.ok( buyCar( save, 'tank' ) ); assert.equal( save.car, 'tank' );
	const cash = save.cash; assert.ok( buyCar( save, 'banger' ) && buyCar( save, 'tank' ) ); assert.equal( save.cash, cash, 'a car is paid for once' );
	assert.ok( rigOf( carOf( 'tank' ), save.ups ).boot > 3 );
	for ( const car of CARS ) assert.ok( rigOf( car ).hp >= 100 );

} );

test( 'a save comes back as it was, and a broken or cheating one comes back sane', () => {

	const save = { ...freshSave(), cash: 1234, car: 'estate', cars: [ 'banger', 'estate' ], done: { vegas: 80, tahoe: 90 }, medals: { vegas: 3, tahoe: 1 }, day: '2026-12-27', streak: 4, runs: 3, at: 'keywest' };
	for ( const { id } of [ ...UPGRADES, ...CREW, ...GADGETS ] ) save.ups[ id ] = 2;
	assert.deepEqual( readSave( JSON.stringify( save ) ), save );
	for ( const bad of [ null, '', '{', '7', '[]' ] ) assert.equal( readSave( bad ).car, 'banger' );
	const odd = readSave( JSON.stringify( { cash: - 5, car: 'tank', cars: 'tank', ups: { engine: 99, dot: 99 }, at: 'boston' } ) );
	assert.deepEqual( [ odd.cash, odd.car, odd.ups.engine, odd.ups.dot, odd.at ], [ 0, 'banger', MOST, 6, 'vegas' ] );

} );

test( 'the first job can be made in the first car; the last one can\'t, yet', () => {

	const made = ( id, how ) => [ 1, 2, 3, 4, 5, 6, 7, 8 ].filter( seed => play( jobOf( id ), rigOf( carOf( 'banger' ) ), { seed, ...how } ).state.over === 'MADE IT' ).length;
	const ordinary = { wait: 0.5, blur: 0.95 };
	assert.ok( made( 'vegas', ordinary ) >= 5, 'vegas is a fair start' );
	assert.ok( made( 'abudhabi', ordinary ) <= 3, 'abudhabi needs the garage' );

} );

test( 'with everything there is, the last jobs are still no sure thing', () => {

	const all = Object.fromEntries( [ ...UPGRADES, ...CREW, ...GADGETS ].map( up => [ up.id, mostOf( up.id ) ] ) );
	for ( const id of [ 'washington', 'w20' ] ) {

		const made = [ 1, 2, 3, 4, 5, 6, 7, 8 ].filter( seed => play( jobOf( id ), rigOf( carOf( 'tank' ), all ), { seed, wait: 0.28, blur: 0.5 } ).state.over === 'MADE IT' ).length;
		assert.ok( made >= 1 && made <= 6, `${ id }: made ${ made } of 8` );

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

	const save = freshSave(), job = jobOf( 'vegas' ), rig = rigOf( carOf( 'banger' ) ), end = ( hp, time ) => bank( save, { job, rig, state: { over: 'MADE IT', cash: 0, hp, time } } );
	assert.equal( MEDALS.length, 3 ); assert.equal( medalsOf( { job, rig, state: { over: 'WRECKED', hp: 0, time: 9 } } ), 0 );
	assert.equal( end( 10, 999 ).extra, 0 ); assert.equal( countMedals( save.medals.vegas ), 1 );
	assert.equal( end( rig.hp, 999 ).extra, 750 ); assert.equal( end( rig.hp, 999 ).extra, 0 );
	assert.equal( end( 10, job.par ).extra, 750 ); assert.equal( save.medals.vegas, 7 );

} );

test( 'today\'s job is the same all day, pays more once, and counts days in a row', () => {

	const save = freshSave(), rig = rigOf( carOf( 'banger' ) ), state = { over: 'MADE IT', cash: 0, hp: 1, time: 99 }, a = todaysJob( save, '2026-12-31' );
	assert.equal( a.from, todaysJob( save, '2026-12-31' ).from );
	const take = bank( save, { job: a, rig, state } );
	assert.ok( take.run < take.haul ); assert.equal( save.streak, 1 ); assert.equal( reached( save ), 0, 'it opens nothing' );
	assert.equal( bank( save, { job: a, rig, state } ).haul, Math.round( a.pay * AGAIN ) ); assert.equal( save.streak, 1 );
	const b = todaysJob( save, '2027-01-01' ); assert.ok( b.pay > b.plain * 2 );
	bank( save, { job: b, rig, state } ); assert.equal( save.streak, 2 ); assert.equal( streakOf( save, '2027-01-03' ), 0, 'a day missed' );

} );

test( 'hijackers shoot back, and the crew can take them out', () => {

	const at = ups => { const { run, road, go } = empty( { rivals: 1, n: 20, ups } ); go( 3 ); run.cars.length = 0; let hits = 0; go( 34, () => { if ( run.cops.some( c => c.rival ) ) hits = 1; return { steer: steerTo( run, road.lanes[ 1 ] ) }; } ); return { hits, lost: run.rig.hp - run.state.hp }; };
	const alone = at( {} ), armed = at( { dot: 6, mack: 6 } );
	assert.ok( alone.hits && alone.lost > 3, `lost ${ alone.lost }` ); assert.ok( armed.lost < alone.lost, `${ armed.lost } against ${ alone.lost }` );

} );
