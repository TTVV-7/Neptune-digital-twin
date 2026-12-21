import { BufferGeometry, Color, CylinderGeometry, Float32BufferAttribute, Group, LineBasicMaterial, LineSegments, WireframeGeometry } from 'three';

// The overhead wires: along the street poles where OpenStreetMap has the line (power=minor_line),
// between the poles it has no line for (each to its nearest neighbours, as a back lane's run), and
// the transmission lines on their lattice towers (power=line, power=tower). scripts/make-wires.py
// makes <city>.wires.json; the poles themselves are features.js's.
// All of it is one mesh of thin lines: cheap, and nothing to drive into.

// Where the wires sit on features.js's pole (m across its arm, and up), and on a tower.
const ARM = [ [ - 1, 8.9 ], [ - 0.5, 8.9 ], [ 0.5, 8.9 ], [ 1, 8.9 ], [ 0, 7.2 ] ];
const TOWER = [ [ - 4.2, 20 ], [ 4.2, 20 ], [ - 4.2, 24.5 ], [ 4.2, 24.5 ], [ 0, 29.5 ] ];
const TALL = [ [ - 1, 9.3 ], [ 0, 9.5 ], [ 1, 9.3 ] ];
// A lone pole joins the nearest ones within this (m).
const REACH = 68;
const PIECES = 6;
const key = ( e10, n10 ) => e10 * 100003 + n10;

/**
 * What hangs where, before anything's drawn: features.js turns each pole's arm square to its wires.
 * @param wires make-wires.py's file (or null)
 * @param poles features.json's poles, [ east, north ] in decimetres
 * @returns { spans: [ ax, ay, aTurn, bx, by, bTurn, set ], turn( e10, n10 ) => heading or undefined, towers }
 */
export function planWires( wires, poles = [] ) {

	const spans = [], turns = new Map();
	const towers = new Set();
	for ( let i = 0; i + 1 < ( wires?.towers?.length ?? 0 ); i += 2 ) towers.add( key( wires.towers[ i ], wires.towers[ i + 1 ] ) );
	for ( const [ kind, flat ] of wires?.lines ?? [] ) {

		const count = flat.length / 2, heading = [];
		for ( let i = 0; i < count; i ++ ) {

			const a = Math.max( 0, i - 1 ), b = Math.min( count - 1, i + 1 );
			heading.push( Math.atan2( flat[ b * 2 ] - flat[ a * 2 ], flat[ b * 2 + 1 ] - flat[ a * 2 + 1 ] ) );
			if ( kind === 0 ) turns.set( key( flat[ i * 2 ], flat[ i * 2 + 1 ] ), heading[ i ] );

		}

		const set = i => ( kind === 0 ? ARM : towers.has( key( flat[ i * 2 ], flat[ i * 2 + 1 ] ) ) ? TOWER : TALL );
		for ( let i = 0; i + 1 < count; i ++ ) {

			const length = Math.hypot( flat[ i * 2 + 2 ] - flat[ i * 2 ], flat[ i * 2 + 3 ] - flat[ i * 2 + 1 ] ) / 10;
			if ( length < 2 || length > ( kind === 0 ? 160 : 700 ) ) continue;
			spans.push( [ flat[ i * 2 ] / 10, flat[ i * 2 + 1 ] / 10, heading[ i ], set( i ), flat[ i * 2 + 2 ] / 10, flat[ i * 2 + 3 ] / 10, heading[ i + 1 ], set( i + 1 ) ] );

		}

	}

	// The poles no line's mapped for: each to its nearest one or two, the second only if it's off
	// the other way (a run of poles, not a web).
	const grid = new Map();
	const cell = v => Math.floor( v / 10 / REACH );
	for ( const [ e, n ] of poles ) {

		const k = `${ cell( e ) },${ cell( n ) }`;
		if ( ! grid.has( k ) ) grid.set( k, [] );
		grid.get( k ).push( [ e, n ] );

	}

	const linked = new Set(), links = new Map();
	const more = k => { links.set( k, ( links.get( k ) ?? 0 ) + 1 ); };
	for ( const [ e, n ] of poles ) {

		const own = key( e, n );
		if ( turns.has( own ) ) continue;
		const near = [];
		for ( let dx = - 1; dx <= 1; dx ++ ) for ( let dy = - 1; dy <= 1; dy ++ ) for ( const [ oe, on ] of grid.get( `${ cell( e ) + dx },${ cell( n ) + dy }` ) ?? [] ) {

			const d = Math.hypot( oe - e, on - n ) / 10;
			if ( d > 8 && d < REACH ) near.push( [ d, oe, on ] );

		}

		near.sort( ( a, b ) => a[ 0 ] - b[ 0 ] );
		let first = null;
		for ( const [ , oe, on ] of near.slice( 0, 4 ) ) {

			const way = Math.atan2( oe - e, on - n );
			if ( first !== null && Math.cos( way - first ) > - 0.3 ) continue;
			const other = key( oe, on ), pair = own < other ? `${ own }|${ other }` : `${ other }|${ own }`;
			if ( ! linked.has( pair ) ) {

				if ( ( links.get( own ) ?? 0 ) >= 2 || ( links.get( other ) ?? 0 ) >= 2 ) continue;
				linked.add( pair );
				more( own ); more( other );
				const there = turns.get( other ) ?? way;
				spans.push( [ e / 10, n / 10, way, ARM, oe / 10, on / 10, Math.cos( there - way ) < 0 ? there + Math.PI : there, ARM ] );

			}

			if ( first === null ) { first = way; turns.set( own, way ); } else break;

		}

	}

	// (A tower's arms square to its line.)
	const towerTurns = new Map();
	for ( const [ kind, flat ] of wires?.lines ?? [] ) if ( kind === 1 ) for ( let i = 0; i < flat.length / 2; i ++ ) {

		const a = Math.max( 0, i - 1 ), b = Math.min( flat.length / 2 - 1, i + 1 );
		towerTurns.set( key( flat[ i * 2 ], flat[ i * 2 + 1 ] ), Math.atan2( flat[ b * 2 ] - flat[ a * 2 ], flat[ b * 2 + 1 ] - flat[ a * 2 + 1 ] ) );

	}

	// (A street line's own nodes are poles too, where the map has the line but not each pole.)
	const known = new Set( poles.map( ( [ e, n ] ) => key( e, n ) ) ), unmapped = [];
	for ( const [ kind, flat ] of wires?.lines ?? [] ) if ( kind === 0 ) for ( let i = 0; i + 1 < flat.length; i += 2 ) {

		const k = key( flat[ i ], flat[ i + 1 ] );
		if ( ! known.has( k ) ) { known.add( k ); unmapped.push( [ flat[ i ], flat[ i + 1 ] ] ); }

	}

	return { spans, unmapped, turn: ( e10, n10 ) => turns.get( key( e10, n10 ) ), towerTurn: ( e10, n10 ) => towerTurns.get( key( e10, n10 ) ), towers: wires?.towers ?? [] };

}

/**
 * @param plan planWires()'s
 * @param at ( east, north ) => the ground's height
 */
export function buildWires( plan, at ) {

	const position = [], color = [];
	const wire = new Color( 0x14171b ), steel = new Color( 0x7d848b );
	const push = ( x, y, z, tint ) => { position.push( x, y, z ); color.push( tint.r, tint.g, tint.b ); };
	let wires = 0;
	for ( const [ ae, an, aTurn, aSet, be, bn, bTurn, bSet ] of plan.spans ) {

		const length = Math.hypot( be - ae, bn - an );
		// (Ends that face opposite ways along the line would cross the wires over: turn one about.)
		const flip = Math.cos( aTurn - bTurn ) < 0 ? - 1 : 1;
		const ay = at( ae, an ), by = at( be, bn );
		const count = Math.min( aSet.length, bSet.length );
		for ( let w = 0; w < count; w ++ ) {

			const [ ax, ah ] = aSet[ w ], [ bx, bh ] = bSet[ w ];
			const e0 = ae + Math.cos( aTurn ) * ax, n0 = an - Math.sin( aTurn ) * ax, e1 = be + Math.cos( bTurn ) * bx * flip, n1 = bn - Math.sin( bTurn ) * bx * flip;
			const sag = Math.min( aSet === TOWER || bSet === TOWER ? 9 : 1.6, length * ( w === 4 && aSet === ARM ? 0.03 : 0.018 ) );
			let last = null;
			for ( let i = 0; i <= PIECES; i ++ ) {

				const t = i / PIECES;
				const point = [ - ( e0 + ( e1 - e0 ) * t ), ay + ah + ( by + bh - ay - ah ) * t - sag * 4 * t * ( 1 - t ), n0 + ( n1 - n0 ) * t ];
				if ( last ) { push( ...last, wire ); push( ...point, wire ); }
				last = point;

			}

			wires ++;

		}

	}

	// The towers: a lattice of lines, tapering, with three arms.
	const lattice = new WireframeGeometry( new CylinderGeometry( 0.5, 3.4, 30, 4, 6, true ).rotateY( Math.PI / 4 ).translate( 0, 15, 0 ) ).attributes.position;
	for ( let i = 0; i + 1 < plan.towers.length; i += 2 ) {

		const e = plan.towers[ i ] / 10, n = plan.towers[ i + 1 ] / 10, y = at( e, n );
		const turn = plan.towerTurn?.( plan.towers[ i ], plan.towers[ i + 1 ] ) ?? 0;
		for ( let k = 0; k < lattice.count; k ++ ) push( - e + lattice.getX( k ), y + lattice.getY( k ), n + lattice.getZ( k ), steel );
		for ( const [ x, h ] of TOWER ) if ( x > 0 ) {

			const c = Math.cos( turn ) * x, s = Math.sin( turn ) * x;
			push( - ( e - c ), y + h, n + s, steel ); push( - ( e + c ), y + h, n - s, steel );
			push( - ( e - c ), y + h, n + s, steel ); push( - e, y + h + 2, n, steel );
			push( - ( e + c ), y + h, n - s, steel ); push( - e, y + h + 2, n, steel );

		}

	}

	const group = new Group();
	group.name = 'wires';
	if ( position.length ) {

		const geometry = new BufferGeometry();
		geometry.setAttribute( 'position', new Float32BufferAttribute( position, 3 ) );
		geometry.setAttribute( 'color', new Float32BufferAttribute( color, 3 ) );
		const lines = new LineSegments( geometry, new LineBasicMaterial( { vertexColors: true, transparent: true, opacity: 0.85 } ) );
		lines.name = 'wires';
		lines.frustumCulled = false;
		group.add( lines );

	}

	return { group, count: { spans: plan.spans.length, wires, towers: plan.towers.length / 2 } };

}
