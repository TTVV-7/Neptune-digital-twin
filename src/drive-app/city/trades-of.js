import { roadGrid } from './build.js';
import { buildingTest, squareTest } from './district.js';
import { serviceZone } from './services-plan.js';
import { planTrades } from './trade-plan.js';

/** Which buildings are a dealer's, a garage's and so on (trade-plan.js), by the records of businesses there; each is marked `trade`.
 * @param built { footprints, heightAt }; data the square's record; taken( e, n ) spoken for; big a ready-made city; limits { most, cars } */
export function tradesOf( trades, built, data, { shops, small, big, taken, limits = null } ) {

	if ( ! trades?.length ) return null;
	const flat = road => road[ 2 ] !== 'path' && ! Array.isArray( road[ 3 ] ) && road[ 1 ] > 3.5, streets = [];
	for ( const [ line, wide ] of data.roads.filter( flat ) ) for ( let i = 0; i + 3 < line.length; i += 2 ) streets.push( [ line[ i ] / 10, line[ i + 1 ] / 10, line[ i + 2 ] / 10, line[ i + 3 ] / 10, wide / 2 ] );
	// (Town ground with nothing said of it is paved round a dealer's.)
	const { columns, rows, spacing, west, north, kinds } = data.ground, onHard = squareTest( data.hard ), townAt = ( e, n ) => kinds[ Math.min( rows - 1, Math.max( 0, Math.round( ( north - n ) / spacing ) ) ) * columns + Math.min( columns - 1, Math.max( 0, Math.round( ( e - west ) / spacing ) ) ) ] === 0;
	const inBuilding = buildingTest( built.footprints ), onRoad = roadGrid( data ), ground = built.footprints.filter( f => ! f.raised && ! f.wet );
	const plan = planTrades( trades, ground.map( f => ( { ring: f.p.map( v => [ v.x, v.y ] ), area: f.area, high: f.top - f.foot, house: f.house } ) ), {
		streets, shops: shops ?? [], bays: data.bays ?? [], style: serviceZone( ...data.origin ).style, lie: built.heightAt, half: Math.max( ...data.size ) / 2 - 20,
		free: ( e, n ) => ! inBuilding( e, n ) && ! onRoad( e, n, 0.3 ) && ! taken( e, n ), paved: ( e, n ) => onHard( e, n ) || townAt( e, n ), ...small ? { most: big ? 150 : 45, cars: 160 } : big ? { most: 700, cars: 1300 } : {}, ...limits,
	} );
	for ( const { index, over } of plan.list ) if ( index !== undefined ) ground[ index ][ over ? 'doored' : 'trade' ] = true;
	return plan.list.length ? plan : null;

}
