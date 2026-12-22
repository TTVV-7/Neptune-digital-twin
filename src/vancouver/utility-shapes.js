// What's buried under a tile, as pipes: water, sewers and drains, street lighting's ducts, tunnels
// and what the open map has of pipelines and power cables, from the cities' own open data
// (scripts/vancouver/tiles.py).
//
// Vancouver publishes where each main runs, a water main's size, material and year, and a manhole
// cover's level; not how deep anything is, nor a sewer's size. Burnaby, New Westminster and the
// District of North Vancouver publish sewers' sizes and inverts too, so theirs are drawn at their own
// levels; and Surrey those and each water and storm connection. Whatever isn't published is drawn at a usual depth and size, and every one says so
// ("assumed"). They're for planning around, never for digging by.

import { TILE } from './frame.js';
import { groundOf } from './tile-data.js';
import { MeshBuilder, rgb } from './mesh-builder.js';
import { pointsOf } from './paint.js';

// By system: what it's called, its colour (the ones locators paint: blue water, green sewers, red
// electrical, yellow gas and oil, here with a shade for each), the cover assumed over it (m) and
// the size assumed where none is published (mm).
export const SYSTEMS = {
	water: { name: 'Water mains', one: 'Water main', colour: 0x2b7de0, cover: 1.2, mm: 150, group: 'water' },
	transmission: { name: 'Water transmission mains', one: 'Water transmission main', colour: 0x1450a8, cover: 1.5, mm: 600, group: 'water' },
	fire: { name: 'Fire protection mains', one: 'Dedicated fire protection main', colour: 0x7a3fd0, cover: 1.5, mm: 600, group: 'water' },
	sanitary: { name: 'Sanitary sewers', one: 'Sanitary sewer', colour: 0x2f9e44, cover: 2.8, mm: 250, group: 'sewer' },
	storm: { name: 'Storm sewers', one: 'Storm sewer', colour: 0x37b9a4, cover: 2.1, mm: 375, group: 'sewer' },
	forced: { name: 'Sewage force mains', one: 'Sewage force main', colour: 0x5cb85c, cover: 1.5, mm: 200, group: 'sewer' },
	stormforced: { name: 'Storm force mains', one: 'Storm force main', colour: 0x2f9d93, cover: 1.5, mm: 200, group: 'sewer' },
	culvert: { name: 'Culverts', one: 'Culvert', colour: 0x6fd0c0, cover: 0.4, mm: 450, group: 'sewer' },
	combined: { name: 'Combined sewers', one: 'Combined sewer', colour: 0x8a9a2c, cover: 2.7, mm: 450, group: 'sewer' },
	trunk: { name: 'Metro Vancouver trunk sewers', one: 'Metro Vancouver trunk sewer', colour: 0x14662b, cover: 4.2, mm: 1200, group: 'sewer' },
	duct: { name: 'Street lighting ducts', one: 'Street lighting duct', colour: 0xe0393e, cover: 0.6, mm: 53, group: 'electrical' },
	power: { name: 'Power cables', one: 'Underground power cable', colour: 0xa8141c, cover: 1.1, mm: 200, group: 'electrical' },
	pipeline: { name: 'Pipelines', one: 'Pipeline', colour: 0xf2c230, cover: 1.5, mm: 600, group: 'pipeline' },
	service: { name: 'Connections', one: 'Connection', colour: 0x8ec5ff, cover: 1.0, mm: 25, group: 'service' },
	dead: { name: 'Abandoned mains and ducts', one: 'Abandoned main', colour: 0x9a9a9a, cover: 1.2, mm: 150, group: 'dead' },
	tunnel: { name: 'Tunnels', one: 'Tunnel', colour: 0xb9a58c, cover: 9, mm: 6000, group: 'tunnel' },
};
export const GROUPS = { water: 'Water', sewer: 'Sewers and drains', electrical: 'Electrical ducts', pipeline: 'Pipelines', service: 'Connections to mains', dead: 'Abandoned', tunnel: 'Tunnels' };
const SEWER = { Sanitary: 'sanitary', Storm: 'storm', Combined: 'combined', Forced: 'forced', Culvert: 'culvert',
	// Surrey's other kinds, told by their own names.
	'Low pressure sewer': 'forced', 'Vacuum sewer': 'forced', 'Storm force main': 'stormforced', 'Perforated drain': 'storm', 'Foundation drain': 'storm', 'Flood box': 'storm', 'Sea dam': 'storm', 'Irrigation line': 'stormforced',
};
// What a connection's type means: its name, and its usual cover (m) and size (mm) where it's not published.
export const SERVICES = {
	Water: { one: 'Water service', colour: 0x7fb6f2, cover: 1.0, mm: 19 },
	Hydrant: { one: 'Hydrant connection', colour: 0x5a9be8, cover: 1.0, mm: 150 },
	Storm: { one: 'Storm service', colour: 0x7fd4c6, cover: 1.2, mm: 150 },
	Basin: { one: 'Catch basin lead', colour: 0x5fc2b2, cover: 0.9, mm: 200 },
};
// Whose data an item is, by its number in the file (none: Vancouver's own).
export const CITIES = [ 'City of Vancouver', 'City of Burnaby', 'City of New Westminster', 'District of North Vancouver', 'City of Surrey' ];
const COVERS = [ 'Manhole', 'Sanitary manhole', 'Storm manhole', 'Combined manhole' ];
// Pipes thinner than this are drawn this thick (m), to be seen at all.
const LEAST = 0.09;
// A pipe follows the ground, looked at this often (m) along it.
const RUN = 12;
const SIDES = 8;

// The mains by name of the file's lists: [ system, its numbers as { mm, mat, year, ... } ].
export function mainsOf( buried ) {

	const all = [];
	const add = ( list, system, info ) => ( list ?? [] ).forEach( item => all.push( { system: typeof system === 'function' ? system( item ) : system, flat: item[ 0 ], ...info( item ) } ) );
	// more: { shape: 'box', 'arch' or 'ellipse', also: its other size (mm), owner } where a city's says so.
	const pipe = ( [ , mm, mat, year, by = 0, more ] ) => ( { mm, mat, year, by, ...more } );
	const sewer = ( [ , type, mat, mm, year, up = null, down = null, by = 0, more ] ) => ( { mat, type, mm, year, by, ...more, ...up === null ? {} : { up: up / 100, down: down / 100 } } );
	add( buried.water, 'water', pipe );
	add( buried.transmission, 'transmission', pipe );
	add( buried.fire, 'fire', pipe );
	add( buried[ 'dead-water' ], 'dead', pipe );
	add( buried.sewer, item => SEWER[ item[ 1 ] ] ?? 'sanitary', sewer );
	add( buried.trunk, 'trunk', sewer );
	add( buried[ 'dead-sewer' ], 'dead', item => ( { ...sewer( item ), sewer: true } ) );
	add( buried.service, 'service', ( [ , service, mm, mat, year, by, more ] ) => ( { service, mm, mat, year, by, ...more } ) );
	add( buried.duct, 'duct', ( [ , mat, mm, by = 0 ] ) => ( { mat, mm, by } ) );
	add( buried[ 'dead-duct' ], 'dead', ( [ , mat, mm, by = 0 ] ) => ( { mat, mm, by, duct: true } ) );
	add( buried.power, 'power', ( [ , voltage, by ] ) => ( { voltage, by } ) );
	add( buried.pipeline, 'pipeline', ( [ , substance, by ] ) => ( { substance, by } ) );
	for ( const [ kind, flat, width, name ] of buried.tunnel ?? [] ) all.push( { system: 'tunnel', flat, width: kind === 'rail' ? 5.5 : Math.max( width, 3 ), name, tunnel: kind } );
	return all;

}

// A line with a point at least every `run` metres: [ [ x, y ] ].
export function stepped( p, run ) {

	const out = [ [ p[ 0 ], p[ 1 ] ] ];
	for ( let k = 0; k + 3 < p.length; k += 2 ) {

		const dx = p[ k + 2 ] - p[ k ], dy = p[ k + 3 ] - p[ k + 1 ];
		const n = Math.max( 1, Math.ceil( Math.hypot( dx, dy ) / run ) );
		for ( let s = 1; s <= n; s ++ ) out.push( [ p[ k ] + dx * s / n, p[ k + 1 ] + dy * s / n ] );

	}

	return out;

}

// A tube along [ x, y, z ] points: rings square to the way it runs there, half this wide and high, a
// box's with its corners pulled out square.
function tube( out, line, wide, high, box, colour ) {

	const first = out.count;
	const n = line.length;
	line.forEach( ( p, k ) => {

		const a = line[ Math.max( 0, k - 1 ) ], b = line[ Math.min( n - 1, k + 1 ) ];
		const l = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ) || 1;
		const [ sx, sy ] = [ - ( b[ 1 ] - a[ 1 ] ) / l, ( b[ 0 ] - a[ 0 ] ) / l ];
		for ( let s = 0; s <= SIDES; s ++ ) {

			const [ c, t ] = [ Math.cos( s / SIDES * 2 * Math.PI ), Math.sin( s / SIDES * 2 * Math.PI ) ];
			const f = box ? 1 / Math.max( Math.abs( c ), Math.abs( t ) ) : 1;
			out.corner( p[ 0 ] + sx * c * wide * f, p[ 1 ] + sy * c * wide * f, p[ 2 ] + t * high * f, sx * c, sy * c, t, colour );

		}

	} );
	for ( let k = 0; k < n - 1; k ++ ) for ( let s = 0; s < SIDES; s ++ ) {

		const a = first + k * ( SIDES + 1 ) + s, b = a + SIDES + 1;
		out.index.push( a, b + 1, a + 1, a, b, b + 1 );

	}

}

// { groups: { water: { mesh, items, starts }, ... }, marks: { water: mesh, ... } }: a mesh for each
// group with what each run of its triangles is (items[ k ] from triangle starts[ k ] on), and each
// group's lines to paint on the ground above.
export function utilitiesOf( data, buried ) {

	const ground = groundOf( data );
	const made = {};
	const group = name => made[ name ] ??= { out: new MeshBuilder(), marks: new MeshBuilder(), items: [], starts: [] };
	for ( const { system, flat, ...info } of mainsOf( buried ) ) {

		const kind = info.service ? { ...SYSTEMS.service, ...SERVICES[ info.service ] } : SYSTEMS[ system ];
		const { out, marks, items, starts } = group( kind.group );
		const mm = info.mm || ( info.width ? info.width * 1000 : info.duct ? 53 : kind.mm );
		// Not round: the wider side across, as most are laid (which is its width isn't published).
		const r = Math.max( LEAST, Math.min( mm, info.also || mm ) / 1000 ) / 2;
		const wide = Math.max( r, mm / 2000, ( info.also || 0 ) / 2000 );
		const line = stepped( pointsOf( flat ), RUN );
		const cover = info.duct ? SYSTEMS.duct.cover : info.sewer ? SYSTEMS.sanitary.cover : kind.cover;
		const whole = length( line );
		// At its published inverts where there are any, an even fall from the one to the other; else so far
		// under the ground above it.
		let run = 0;
		const placed = line.map( ( [ x, y ], k ) => {

			if ( k ) run += Math.hypot( x - line[ k - 1 ][ 0 ], y - line[ k - 1 ][ 1 ] );
			return [ x, y, info.up === undefined ? ground( x, y ) - cover - r : info.up + ( info.down - info.up ) * run / ( whole || 1 ) + r ];

		} );
		// How deep each end is, or null past this tile's edge, where its ground isn't known.
		const deep = info.up === undefined ? null : [ placed[ 0 ], placed.at( - 1 ) ].map( ( [ x, y, z ] ) => Math.min( x, y ) < - 2 || Math.max( x, y ) > TILE + 2 ? null : Math.round( ( ground( x, y ) - z + r ) * 100 ) / 100 );
		starts.push( out.index.length / 3 );
		items.push( { system, ...info, ...info.mm ? {} : { assumedMm: mm }, ...deep ? { deep } : { cover }, long: Math.round( whole * 10 ) / 10 } );
		tube( out, placed, wide, r, info.shape === 'box', rgb( kind.colour ) );
		if ( system !== 'tunnel' && system !== 'dead' ) ribbon( marks, stepped( pointsOf( flat ), 4 ), ground, rgb( kind.colour ) );

	}

	const sewers = made.sewer;
	if ( sewers ) for ( const [ x10, y10, type, level, depth = null, by = 0 ] of data.things.manhole ?? [] ) {

		const [ x, y ] = [ x10 / 10, y10 / 10 ];
		const g = ground( x, y );
		// The cover's level as published, unless it's plainly not of this ground.
		const top = level !== null && Math.abs( level / 100 - g ) < 1.5 ? level / 100 : g;
		const deep = depth !== null ? depth / 100 : type === 2 ? 2.5 : 3.1;
		sewers.starts.push( sewers.out.index.length / 3 );
		sewers.items.push( { manhole: COVERS[ type ], el: level === null ? null : level / 100, deep, told: depth !== null, by } );
		const colour = rgb( type === 2 ? SYSTEMS.storm.colour : type === 3 ? SYSTEMS.combined.colour : SYSTEMS.sanitary.colour );
		sewers.out.post( x, y, g - deep, Math.min( top, g ) - 0.5, 0.6, 0.6, 10, colour, false );
		sewers.out.post( x, y, Math.min( top, g ) - 0.5, Math.min( top, g ) - 0.03, 0.6, 0.36, 10, colour, true );

	}

	const result = { groups: {}, marks: {} };
	for ( const [ name, { out, marks, items, starts } ] of Object.entries( made ) ) {

		const mesh = out.done();
		if ( mesh ) result.groups[ name ] = { mesh, items, starts: new Uint32Array( starts ) };
		const painted = marks.done();
		if ( painted ) result.marks[ name ] = painted;

	}

	return result;

}

const length = line => line.reduce( ( sum, p, k ) => k ? sum + Math.hypot( p[ 0 ] - line[ k - 1 ][ 0 ], p[ 1 ] - line[ k - 1 ][ 1 ] ) : 0, 0 );

// Streets' centre lines on the ground, by class: lines: [ { line: [ x, y, ... ] (m in the tile), colour } ].
export function classLinesOf( data, lines ) {

	const ground = groundOf( data );
	const out = new MeshBuilder();
	for ( const { line, colour } of lines ) {

		const all = stepped( line, 6 );
		for ( let k = 0; k + 1 < all.length; k ++ ) {

			const [ ax, ay ] = all[ k ], [ bx, by ] = all[ k + 1 ];
			const l = Math.hypot( bx - ax, by - ay );
			if ( l < 0.05 || Math.min( ax, bx ) > TILE || Math.min( ay, by ) > TILE || Math.max( ax, bx ) < 0 || Math.max( ay, by ) < 0 ) continue;
			const [ sx, sy ] = [ - ( by - ay ) / l * 0.4, ( bx - ax ) / l * 0.4 ];
			const za = ground( ax, ay ) + 0.06, zb = ground( bx, by ) + 0.06;
			out.quad( [ ax - sx, ay - sy, za ], [ bx - sx, by - sy, zb ], [ bx + sx, by + sy, zb ], [ ax + sx, ay + sy, za ], rgb( colour ) );

		}

	}

	return out.done();

}

// A line of paint on the ground, in dashes, as a locator sprays it.
function ribbon( out, line, ground, colour ) {

	for ( let k = 0; k + 1 < line.length; k ++ ) {

		const [ ax, ay ] = line[ k ], [ bx, by ] = line[ k + 1 ];
		const l = Math.hypot( bx - ax, by - ay );
		if ( l < 0.2 ) continue;
		const [ sx, sy ] = [ - ( by - ay ) / l * 0.07, ( bx - ax ) / l * 0.07 ];
		const end = l > 2.5 ? 0.72 : 1;
		const [ cx, cy ] = [ ax + ( bx - ax ) * end, ay + ( by - ay ) * end ];
		const za = ground( ax, ay ) + 0.05, zc = ground( cx, cy ) + 0.05;
		out.quad( [ ax - sx, ay - sy, za ], [ cx - sx, cy - sy, zc ], [ cx + sx, cy + sy, zc ], [ ax + sx, ay + sy, za ], colour );

	}

}
