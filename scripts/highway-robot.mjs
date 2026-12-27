import { chance } from '../src/drive-app/heist/highway/chance.js';
import { createRoad } from '../src/drive-app/heist/highway/road.js';
import { createRun, steerTo } from '../src/drive-app/heist/highway/run.js';
import { bank, buyCar, buyUpgrade, CARS, carOf, countMedals, doneBefore, freshSave, haulOf, jobAt, jobOf, JOBS, nextBuy, reached, rigOf, UPGRADES } from '../src/drive-app/heist/highway/jobs.js';

// A robot that plays Highway Heist with no picture, to see how hard it is and how long the garage takes to
// fill. It looks at the road only every so often (wait) and sees its places a bit wrong (blur), as a
// person does. node scripts/highway-robot.mjs careers [ordinary|sharp] [how many] plays whole careers;
// node scripts/highway-robot.mjs vegas [ordinary|sharp] [how many] one job, over and over.

export function drive( run, { wait = 0.28, blur = 0.5, luck = Math.random } = {} ) {

	const { road, you } = run;
	let next = 0, to = you.off, brake = false, nitro = false, jump = false, blast = false;
	const places = [ ...road.lanes, ...road.lanes.slice( 1 ).map( ( o, i ) => ( o + road.lanes[ i ] ) / 2 ), road.side * ( road.mine + 0.9 ) ];
	return dt => {

		if ( ( next -= dt ) < 0 ) {

			next = wait * ( 0.6 + luck() * 0.8 );
			let best = Infinity;
			const cost = off => {

				let c = Math.abs( off - you.off ) * 0.35 + ( road.lanes.includes( off ) ? 0 : 1 ) + ( Math.abs( off ) > road.mine ? 3 : 0 );
				const look = o => { const rel = you.vy - o.vy, d = o.y - you.y - ( o.l + you.l ) / 2; if ( d < - ( o.l + you.l ) || d > 55 ) return; const t = Math.max( 0, d ) / Math.max( 3, rel ); if ( t > 2.4 ) return; const wide = ( o.wide + you.wide ) / 2 + 0.35, at = o.off + ( o.vo ?? 0 ) * t; if ( Math.abs( at - off ) < wide ) c += 40 / ( 0.3 + t ); else if ( d < 3 && ( at - you.off ) * ( at - off ) < 0 ) c += 60; };
				for ( const o of run.cars ) look( o );
				for ( const o of run.cops ) if ( o.dead || o.head || o.y > you.y + 4 ) look( o );
				for ( const t of run.things ) if ( t.kind === 'stall' ) for ( const p of t.parts ) if ( p.car ) look( p.car );
				for ( const l of run.logs ) look( { ...l, l: 3, wide: 2.6 } );
				for ( const t of run.things ) { const d = t.y - you.y; if ( d < - 45 || d > 65 ) continue; if ( t.kind === 'oil' && d > 0 && Math.abs( road.lanes[ t.lane ] - off ) < 2.5 ) c += 8; if ( t.kind === 'spikes' && d > 0 ) for ( let k = 0; k < t.wide; k ++ ) if ( Math.abs( road.lanes[ t.lane + k ] - off ) < 2.9 ) c += 25; if ( t.kind === 'block' && d > - 3 && Math.abs( road.lanes[ t.lane ] - off ) > 1 ) c += 80; if ( t.kind === 'works' && t.y + t.long > you.y && Math.abs( road.lanes[ t.lane ] - off ) < 3 ) c += 45; }
				for ( const g of run.goodies ) if ( ! g.gone && g.y > you.y && g.y - you.y < 45 && Math.abs( g.off - off ) < 1.5 ) c -= 4;
				return c;

			};
			for ( const off of places ) { const c = cost( off ); if ( c < best ) { best = c; to = off; } }
			to += ( luck() - 0.5 ) * 2 * blur;
			// (Its gadgets when there's no way round, or the police have it between them.)
			jump = best > 34; blast = best > 40 && ! jump || run.cops.filter( c => ! c.dead && Math.hypot( c.off - you.off, c.y - you.y ) < 8 ).length > 1;
			brake = best > 45; nitro = best < 3 && run.state.nitro > 0.8 && luck() < 0.5 || nitro && best < 8;

		}
		return { steer: steerTo( run, to ), gas: brake ? - 1 : 1, nitro: nitro && ! brake, jump, blast, fire: true };

	};

}

export function play( job, rig, { seed = 1, haul, ...how } = {} ) { const luck = chance( seed ), road = createRoad( job, seed ), run = createRun( { road, job, rig, haul, luck } ), hands = drive( run, { luck, ...how } ); const dt = 1 / 80; for ( let t = 0; t < 400 && ! run.state.over; t += dt ) run.step( dt, hands( dt ) ); return run; }

if ( globalThis.process?.argv[ 1 ]?.endsWith( 'highway-robot.mjs' ) ) {

	// ordinary: about how a person does on their first evening. sharp: somebody good at it.
	const [ what = 'careers', who = 'ordinary', count = '3', from = '0', most = '60' ] = process.argv.slice( 2 ), how = who === 'sharp' ? { wait: 0.28, blur: 0.5 } : { wait: 0.5, blur: 0.95 };
	if ( what === 'careers' ) for ( let n0 = 1 + Number( from ); n0 <= Number( from ) + Number( count ); n0 ++ ) {

		// (As far as it gets in so many runs. A job lost three times running, it goes back and does easier ones.)
		const save = freshSave(), line = [], tries = [];
		let stuck = 0;
		for ( let r = 1; r <= Number( most ); r ++ ) {

			const n = Math.max( 0, reached( save ) - ( stuck > 2 ? 1 + r % 3 : 0 ) ), job = jobAt( n ), rig = rigOf( carOf( save.car ), save.ups ), run = play( job, rig, { seed: n0 * 1000 + n * 77 + r, haul: haulOf( { job, rig, before: doneBefore( save, job ) } ), ...how } ), take = bank( save, { job, rig, state: run.state } );
			if ( n === reached( save ) || take.next ) { stuck = take.next ? 0 : stuck + 1; tries[ n ] = ( tries[ n ] ?? 0 ) + 1; } else stuck = 1;
			if ( take.next && n % 5 === 0 ) line.push( `${ n + 1 }@${ r }` );
			for ( const car of CARS.slice( 1 ) ) if ( ! save.cars.includes( car.id ) && save.cash >= car.price ) buyCar( save, car.id );
			while ( nextBuy( save ) && buyUpgrade( save, nextBuy( save ).up.id ) );

		}
		console.log( `${ who } ${ n0 }: job ${ reached( save ) + 1 } of ${ JOBS.length } after ${ save.runs } runs. ${ line.join( ' ' ) } | tries ${ tries.join( '' ) } | $${ save.cash }, ${ save.cars.at( - 1 ) }, ${ Object.values( save.ups ).join( '' ) }, ${ Object.values( save.medals ).reduce( ( a, m ) => a + countMedals( m ), 0 ) } medals` );

	} else {

		// One job, by its id: how often it's made, with what.
		const job = jobOf( what ), ups = n => Object.fromEntries( UPGRADES.map( u => [ u.id, n ] ) );
		for ( const [ car, n ] of [ [ 'banger', 0 ], [ 'banger', 1 ], [ 'estate', 2 ], [ 'muscle', 4 ] ] ) { const runs = Array.from( { length: Number( count ) }, ( _, i ) => play( job, rigOf( carOf( car ), ups( n ) ), { seed: i + 1, ...how } ) ), mean = f => Math.round( runs.reduce( ( a, r ) => a + f( r ), 0 ) / runs.length ); console.log( job.id.padEnd( 10 ), who, `${ car } ${ n }`.padEnd( 9 ), `made ${ mean( r => r.state.over === 'MADE IT' ? 100 : 0 ) }%, busted ${ mean( r => r.state.over === 'BUSTED' ? 100 : 0 ) }%, got ${ mean( r => Math.min( 100, r.you.y / job.long * 100 ) ) }% of the way, ${ mean( r => r.state.time ) }s, home with ${ mean( r => r.state.over === 'MADE IT' ? r.state.loot / r.state.full * 100 : 0 ) }% of the haul` ); }

	}

}
