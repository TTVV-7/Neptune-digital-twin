// Highway Heist's rules (src/drive-app/heist/highway/), with no picture: node --test scripts/test-highway.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { chance } from '../src/drive-app/heist/highway/chance.js';
import { AGAIN, bank, buyCar, buyUpgrade, CARS, carOf, freshSave, JOBS, jobOf, MOST, openJob, priceOf, readSave, rigOf, takeOf, UPGRADES } from '../src/drive-app/heist/highway/jobs.js';
import { createRoad } from '../src/drive-app/heist/highway/road.js';
import { createRun, steerTo } from '../src/drive-app/heist/highway/run.js';
import { play } from './highway-robot.mjs';

const HZ = 1 / 80;
// A job with an empty road: no traffic, no police, nothing on it, but what a test puts there.
function empty( { hp, ...more } = {} ) {

	const job = { ...jobOf( 'vegas' ), traffic: 0, heat: - 9, things: {}, ...more }, road = createRoad( job, 3 ), rig = rigOf( carOf( 'banger' ) ), said = [];
	const run = createRun( { road, job, rig: { ...rig, hp: hp ?? rig.hp }, luck: chance( 4 ), say: s => said.push( s ) } );
	run.goodies.length = 0;
	const go = ( secs, input = {} ) => { for ( let t = 0; t < secs && ! run.state.over; t += HZ ) run.step( HZ, { steer: 0, gas: 1, nitro: false, ...( typeof input === 'function' ? input() : input ) } ); };
	return { run, road, job, said, go };

}
const other = ( run, road, off, ahead, vy = 0 ) => { const c = { kind: 'taxi', l: 4.6, wide: 1.96, m: 1.2, off, y: run.you.y + ahead, x: road.xAt( run.you.y + ahead ) + off, vx: 0, vy, vo: 0, w: 0, a: Math.PI / 2, hp: 55, way: 1, lane: 0, pace: vy, think: 99, blink: 0 }; run.cars.push( c ); return c; };

test( 'every job has a road that joins up, with lanes on your own side of it', () => {

	for ( const job of JOBS ) {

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
	assert.ok( ! openJob( save, 'keywest' ) );
	const take = bank( save, { job: jobOf( 'vegas' ), rig: run.rig, state: run.state } );
	assert.equal( take.haul, job.pay ); assert.equal( take.tidy, Math.round( job.pay * 0.25 / 10 ) * 10 );
	assert.equal( save.cash, take.total ); assert.ok( openJob( save, 'keywest' ) && save.at === 'keywest' );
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
	assert.ok( buyCar( save, 'tank' ) ); assert.equal( save.car, 'tank' );
	const cash = save.cash; assert.ok( buyCar( save, 'banger' ) && buyCar( save, 'tank' ) ); assert.equal( save.cash, cash, 'a car is paid for once' );
	assert.ok( rigOf( carOf( 'tank' ), save.ups ).boot > 3 );
	for ( const car of CARS ) assert.ok( rigOf( car ).hp >= 100 );

} );

test( 'a save comes back as it was, and a broken or cheating one comes back sane', () => {

	const save = { ...freshSave(), cash: 1234, car: 'estate', cars: [ 'banger', 'estate' ], done: { vegas: 80 }, runs: 3, at: 'keywest' };
	for ( const { id } of UPGRADES ) save.ups[ id ] = 2;
	assert.deepEqual( readSave( JSON.stringify( save ) ), save );
	for ( const bad of [ null, '', '{', '7', '[]' ] ) assert.equal( readSave( bad ).car, 'banger' );
	const odd = readSave( JSON.stringify( { cash: - 5, car: 'tank', cars: 'tank', ups: { engine: 99 }, at: 'boston' } ) );
	assert.deepEqual( [ odd.cash, odd.car, odd.ups.engine, odd.at ], [ 0, 'banger', MOST, 'vegas' ] );

} );

test( 'the first job can be made in the first car; the last one can\'t, yet', () => {

	const made = ( id, how ) => [ 1, 2, 3, 4, 5, 6, 7, 8 ].filter( seed => play( jobOf( id ), rigOf( carOf( 'banger' ) ), { seed, ...how } ).state.over === 'MADE IT' ).length;
	const ordinary = { wait: 0.5, blur: 0.95 };
	assert.ok( made( 'vegas', ordinary ) >= 5, 'vegas is a fair start' );
	assert.ok( made( 'abudhabi', ordinary ) <= 3, 'abudhabi needs the garage' );

} );
